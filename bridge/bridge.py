"""Run a paired, loopback-only text completion service for Free Text Assistant."""

import argparse
import http.client
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import re
import secrets
import socket
import ssl
import sys
from urllib.parse import urlsplit


HOST = "127.0.0.1"
PORT = 17653
ROUTE = "/v1/chat/completions"
DEFAULTS = {
    "deepseek": ("https://api.deepseek.com", "DEEPSEEK_API_KEY"),
    "qwen": ("https://dashscope.aliyuncs.com/compatible-mode/v1", "DASHSCOPE_API_KEY"),
}
MAX_BODY = 128_000
MAX_RESPONSE = 512_000


class RequestFailure(Exception):
    """Only a numeric status crosses the local HTTP boundary on failure."""

    def __init__(self, status):
        self.status = status


def valid_base_url(value):
    if not isinstance(value, str) or not value.isascii() or re.search(r"[\s\\?#\x00-\x1f\x7f]", value):
        return False
    try:
        url = urlsplit(value)
        port = url.port
    except ValueError:
        return False
    if url.scheme != "https" or not url.hostname or port == 0:
        return False
    if not re.fullmatch(r"[A-Za-z0-9.-]+(?::[0-9]{1,5})?", url.netloc):
        return False
    if any(not re.fullmatch(r"[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?", label)
           for label in url.hostname.split(".")):
        return False
    return (
        not url.path.endswith(("/", "/chat/completions"))
        and all(part not in ("", ".", "..") for part in url.path.split("/")[1:])
    )


def load_profiles(path):
    profiles = DEFAULTS.copy()
    if not path.is_file():
        return profiles
    raw = json.loads(path.read_text(encoding="utf-8-sig"))
    if not isinstance(raw, dict) or raw.keys() - {"deepseek", "qwen", "custom"}:
        raise ValueError("Unknown provider")
    for name, settings in raw.items():
        if not isinstance(settings, dict) or settings.keys() - {"baseUrl", "variable"}:
            raise ValueError("Unknown field")
        default_url, default_variable = DEFAULTS.get(name, (None, None))
        base_url = settings.get("baseUrl", default_url)
        variable = settings.get("variable", default_variable)
        if not valid_base_url(base_url) or (default_url and base_url != default_url):
            raise ValueError("Invalid or mismatched provider address")
        if not isinstance(variable, str) or not re.fullmatch(r"[A-Z][A-Z0-9_]{0,110}_API_KEY", variable):
            raise ValueError("Invalid API key variable name")
        profiles[name] = (base_url, variable)
    return profiles


def read_key(variable, scope):
    # A process environment merges accounts and scopes at startup. Query just the
    # approved name from persistent user/machine settings on each request.
    import winreg

    locations = {
        "user": (winreg.HKEY_CURRENT_USER, "Environment"),
        "system": (winreg.HKEY_LOCAL_MACHINE, r"SYSTEM\CurrentControlSet\Control\Session Manager\Environment"),
    }
    for source in (("user", "system") if scope == "auto" else (scope,)):
        try:
            with winreg.OpenKey(*locations[source], 0, winreg.KEY_QUERY_VALUE) as environment:
                value, kind = winreg.QueryValueEx(environment, variable)
        except FileNotFoundError:
            continue
        except OSError:
            raise RequestFailure(424) from None
        if kind not in (winreg.REG_SZ, winreg.REG_EXPAND_SZ):
            raise RequestFailure(424)
        key = value.strip()
        if not key:
            continue
        if not re.fullmatch(r"[!-~]{1,4096}", key):
            raise RequestFailure(424)
        return key
    raise RequestFailure(424)


def validate_completion(request):
    allowed = {"model", "messages", "stream", "max_tokens", "thinking", "enable_thinking"}
    if not isinstance(request, dict) or request.keys() - allowed or request.get("stream") is not False:
        raise RequestFailure(400)
    model = request.get("model")
    if not isinstance(model, str) or not model.strip() or len(model) > 160:
        raise RequestFailure(400)
    messages = request.get("messages")
    if not isinstance(messages, list) or len(messages) not in (1, 2):
        raise RequestFailure(400)
    roles = ("user",) if len(messages) == 1 else ("system", "user")
    for item, role in zip(messages, roles):
        if not isinstance(item, dict) or item.keys() != {"role", "content"} or item["role"] != role:
            raise RequestFailure(400)
        text = item["content"]
        if not isinstance(text, str) or not text.strip() or len(text) > (18_000 if role == "user" else 2048):
            raise RequestFailure(400)
    limit = request.get("max_tokens", 4096)
    if type(limit) is not int or not 1 <= limit <= 4096:
        raise RequestFailure(400)
    if request.get("enable_thinking", False) is not False or request.get("thinking", {"type": "disabled"}) != {"type": "disabled"}:
        raise RequestFailure(400)


def completion_result(data, key):
    try:
        choice = data["choices"][0]
        reason = choice.get("finish_reason", "stop")
        text = choice["message"]["content"] if reason == "stop" else ""
    except (KeyError, IndexError, TypeError, AttributeError):
        raise RequestFailure(502) from None
    if reason not in ("stop", "length", "content_filter", "sensitive"):
        raise RequestFailure(502)
    if not isinstance(text, str) or key in text or (reason == "stop" and not text.strip()):
        raise RequestFailure(502)
    # Never proxy upstream headers, diagnostics or arbitrary response fields.
    return {"choices": [{"finish_reason": reason, "message": {"content": text}}]}


def forward(base_url, request, key):
    target = urlsplit(base_url)
    # HTTP(S)_PROXY must not reroute a key. Use a direct, verified TLS connection
    # without enabling session key logging from SSLKEYLOGFILE.
    context = ssl.SSLContext(ssl.PROTOCOL_TLS_CLIENT)
    try:
        context.load_default_certs()
    except OSError:
        raise RequestFailure(502) from None
    connection = http.client.HTTPSConnection(target.hostname, target.port, timeout=22, context=context)
    try:
        connection.request("POST", target.path + "/chat/completions",
                           body=json.dumps(request).encode("utf-8"),
                           headers={"Content-Type": "application/json", "Authorization": "Bearer " + key})
        response = connection.getresponse()
        if response.status != 200:
            if response.status in (401, 403):
                raise RequestFailure(403)
            if response.status in (400, 402, 404, 408, 422, 429, 500, 503, 504):
                raise RequestFailure(response.status)
            # HTTPConnection returns redirects as responses and never follows them.
            raise RequestFailure(502)
        body = response.read(MAX_RESPONSE + 1)
        if len(body) > MAX_RESPONSE:
            raise RequestFailure(502)
        return completion_result(json.loads(body.decode("utf-8")), key)
    except TimeoutError:
        raise RequestFailure(408) from None
    except (http.client.HTTPException, OSError, ValueError, RecursionError):
        raise RequestFailure(502) from None
    finally:
        connection.close()


def dispatch(data, profiles):
    if not isinstance(data, dict) or data.keys() != {"provider", "scope", "baseUrl", "request"}:
        raise RequestFailure(400)
    scope = data["scope"]
    if scope not in ("user", "system", "auto"):
        raise RequestFailure(400)
    name = data["provider"]
    if not isinstance(name, str) or name not in profiles:
        raise RequestFailure(409)
    base_url, variable = profiles[name]
    if data["baseUrl"] != base_url:
        raise RequestFailure(409)
    validate_completion(data["request"])
    return forward(base_url, data["request"], read_key(variable, scope))


class BridgeHandler(BaseHTTPRequestHandler):
    timeout = 6

    def log_message(self, *args):
        pass

    def check_headers(self):
        if self.path != ROUTE:
            raise RequestFailure(404)
        if self.headers.get_all("Host") != [f"{HOST}:{self.server.server_port}"]:
            raise RequestFailure(403)
        origins = self.headers.get_all("Origin", [])
        if origins and (len(origins) != 1 or not re.fullmatch(r"chrome-extension://[a-p]{32}", origins[0])):
            raise RequestFailure(403)
        authorization = self.headers.get_all("Authorization", [])
        expected = "Bearer " + self.server.pair_code
        if len(authorization) != 1 or not secrets.compare_digest(authorization[0].encode("latin-1"), expected.encode()):
            raise RequestFailure(401)
        if len(self.headers.get_all("Content-Type", [])) != 1 or self.headers.get_content_type() != "application/json":
            raise RequestFailure(400)
        if self.headers.get_all("Transfer-Encoding"):
            raise RequestFailure(400)
        lengths = self.headers.get_all("Content-Length", [])
        if len(lengths) != 1 or not re.fullmatch(r"[0-9]{1,7}", lengths[0]):
            raise RequestFailure(400)
        size = int(lengths[0])
        if size < 1 or size > MAX_BODY:
            raise RequestFailure(413)
        return size

    def do_POST(self):
        size = None
        try:
            size = self.check_headers()
            payload = json.loads(self.rfile.read(size).decode("utf-8"))
            content = json.dumps(dispatch(payload, self.server.profiles), ensure_ascii=False).encode("utf-8")
            status = 200
        except RequestFailure as exc:
            status, content = exc.status, b"{}"
        except (ValueError, RecursionError):
            status, content = 400, b"{}"
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(content)))
        self.end_headers()
        self.wfile.write(content)
        if size is None:
            # Closing a Windows socket with an unread POST can reset it and
            # erase the error response. Discard a bounded amount without parsing.
            self.close_connection = True
            try:
                self.connection.shutdown(socket.SHUT_WR)
                self.connection.settimeout(0.2)
                self.rfile.read(MAX_BODY)
            except OSError:
                pass


class BridgeServer(ThreadingHTTPServer):
    allow_reuse_address = False

    def __init__(self, profiles, pair_code, port=PORT):
        self.profiles = profiles
        self.pair_code = pair_code
        super().__init__((HOST, port), BridgeHandler)

    def server_bind(self):
        if hasattr(socket, "SO_EXCLUSIVEADDRUSE"):
            self.socket.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
        super().server_bind()

    def handle_error(self, request, client_address):
        # A browser may close its local connection while an edit is in flight.
        # Avoid printing tracebacks with provider data to the terminal.
        pass


def serve(profiles, pair_code, port=PORT):
    with BridgeServer(profiles, pair_code, port) as server:
        print(f"Free Text Assistant | http://{HOST}:{server.server_port}")
        print(f"Pairing code / 配对码   {pair_code}", flush=True)
        print("Leave this window open. Press Ctrl+C to stop. / 保持此窗口运行，按 Ctrl+C 退出。")
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


def main():
    if sys.version_info < (3, 10):
        sys.exit("Python 3.10 or newer is required.")
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Validate local configuration without reading keys or making requests")
    options = parser.parse_args()
    try:
        profiles = load_profiles(Path(__file__).with_name("config.json"))
    except (OSError, ValueError, RecursionError):
        sys.exit("Invalid bridge/config.json. Check the file against config.example.json.")
    if options.check:
        print("Configuration OK. Enabled providers: " + ", ".join(profiles))
        return
    if sys.platform != "win32":
        sys.exit("The environment bridge requires Windows.")
    try:
        serve(profiles, secrets.token_urlsafe(24))
    except OSError:
        sys.exit(f"Could not listen on {HOST}:{PORT}. Close any existing bridge before starting another one.")


if __name__ == "__main__":
    main()
