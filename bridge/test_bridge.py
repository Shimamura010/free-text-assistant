"""Offline checks. Both registry lookup and upstream HTTPS use synthetic fixtures."""
from contextlib import nullcontext
import http.client
import json
import os
from pathlib import Path
import ssl
import subprocess
import sys
import tempfile
import threading
from types import SimpleNamespace
import unittest
from unittest.mock import patch

import bridge


def payload():
    return {
        "provider": "deepseek",
        "scope": "auto",
        "baseUrl": "https://api.deepseek.com",
        "request": {
            "model": "deepseek-flash",
            "stream": False,
            "messages": [{"role": "user", "content": "Write one line."}],
            "max_tokens": 64,
            "thinking": {"type": "disabled"},
        },
    }


class EnvironmentTests(unittest.TestCase):
    @unittest.skipUnless(sys.platform == "win32", "The launcher uses cmd.exe")
    def test_launcher_from_unicode_folder(self):
        # Exercise the downloaded script as if double-clicked. The placeholder
        # verifies interpreter flags and never opens a port or reads a key.
        root = Path(__file__).resolve().parent
        with tempfile.TemporaryDirectory(prefix="启动 测试 & (!)", dir=root) as temp:
            folder = Path(temp)
            launcher = folder / "start.cmd"
            launcher.write_bytes((root / "start.cmd").read_bytes())
            (folder / "bridge.py").write_text(
                "import sys\n"
                "assert sys.flags.isolated and sys.flags.no_site and sys.flags.utf8_mode\n"
                "print('LAUNCH_OK')\n", encoding="ascii",
            )
            system = os.environ["SystemRoot"]
            cmd = Path(system) / "System32" / "cmd.exe"
            result = subprocess.run(
                f'"{cmd}" /d /s /c ""{launcher}""', cwd=folder, timeout=10,
                env={"SystemRoot": system, "PATH": str(Path(sys.executable).parent)},
                input=b"\r\n", capture_output=True, creationflags=subprocess.CREATE_NO_WINDOW,
            )
            self.assertEqual(result.returncode, 0, (result.stdout, result.stderr))
            self.assertEqual(result.stdout.strip(), b"LAUNCH_OK")

    def test_only_named_user_or_system_value_is_read(self):
        values = {"user": "synthetic-user", "system": "synthetic-system"}
        queries = []

        def query(source, name):
            queries.append((source, name))
            if source not in values:
                raise FileNotFoundError
            return values[source], 1

        registry = SimpleNamespace(
            HKEY_CURRENT_USER="user", HKEY_LOCAL_MACHINE="system", KEY_QUERY_VALUE=1,
            REG_SZ=1, REG_EXPAND_SZ=2,
            OpenKey=lambda source, path, *args: nullcontext(source), QueryValueEx=query,
        )
        variable = "DEEPSEEK_API_KEY"
        with patch.dict(sys.modules, {"winreg": registry}):
            self.assertEqual(bridge.read_key(variable, "auto"), "synthetic-user")
            self.assertEqual(queries, [("user", variable)])
            self.assertEqual(bridge.read_key(variable, "system"), "synthetic-system")
            del values["user"]
            with self.assertRaises(bridge.RequestFailure) as missing:
                bridge.read_key(variable, "user")
            self.assertEqual(missing.exception.status, 424)
            self.assertEqual(bridge.read_key(variable, "auto"), "synthetic-system")
            self.assertEqual(queries[-2:], [("user", variable), ("system", variable)])
            values["user"] = "test\nheader"
            with self.assertRaises(bridge.RequestFailure):
                bridge.read_key(variable, "auto")

    def test_configuration_pins_remote_endpoint_and_variable_locally(self):
        example = bridge.load_profiles(Path(__file__).with_name("config.example.json"))
        self.assertEqual(example["custom"], ("https://api.example.com/v1", "CUSTOM_API_KEY"))
        for invalid in (
            {"custom": {"baseUrl": "http://example.com/v1", "variable": "TEST_API_KEY"}},
            {"custom": {"baseUrl": "https://example.com/v1", "variable": "PATH"}},
            {"deepseek": {"baseUrl": "https://another.example"}},
        ):
            with self.subTest(invalid=invalid), patch.object(Path, "read_text", return_value=json.dumps(invalid)):
                with self.assertRaises(ValueError):
                    bridge.load_profiles(Path(__file__))

    def test_only_https_base_urls_without_credentials_or_ambiguous_paths(self):
        self.assertTrue(bridge.valid_base_url("https://api.example.com:8443/vendor/v1"))
        for bad in ("http://example.com", "https://user@example.com", "https://example.com:99999",
                    "https://example.com:0", "https://example.com:443/", "https://example.com/v1?a=b",
                    "https://example.com/#fragment", "https://example.com\\x", "https://example.com//x",
                    "https://example.com/../v1", "https://example.com/chat/completions",
                    "https://a..example.com", "https://[broken", "https://example.com\r\nX-Header:x"):
            with self.subTest(bad=bad):
                self.assertFalse(bridge.valid_base_url(bad))


class HandlerTests(unittest.TestCase):
    def setUp(self):
        self.bridge = bridge.BridgeServer(bridge.DEFAULTS, "synthetic-pair", 0)
        self.addCleanup(self.bridge.server_close)
        self.worker = threading.Thread(target=self.bridge.serve_forever, args=(0.01,), daemon=True)
        self.worker.start()
        self.addCleanup(self.bridge.shutdown)
        reader = patch.object(bridge, "read_key", return_value="fake-upstream-value")
        self.read_key = reader.start()
        self.addCleanup(reader.stop)
        certificates = patch.object(ssl.SSLContext, "load_default_certs")
        self.load_certs = certificates.start()
        self.addCleanup(certificates.stop)
        upstream = patch.object(bridge.http.client, "HTTPSConnection")
        self.upstream = upstream.start()
        self.addCleanup(upstream.stop)
        self.response = self.upstream.return_value.getresponse.return_value
        self.response.status = 200
        self.response.read.return_value = json.dumps({
            "choices": [{"message": {"content": "ok"}}], "private": "fake-upstream-value",
        }).encode()

    def send(self, data=None, headers=None, path=bridge.ROUTE):
        fields = {"Content-Type": "application/json", "Authorization": "Bearer synthetic-pair"}
        fields.update(headers or {})
        connection = http.client.HTTPConnection(*self.bridge.server_address, timeout=3)
        try:
            connection.request("POST", path, json.dumps(payload() if data is None else data), fields)
            response = connection.getresponse()
            self.assertIsNone(response.getheader("Access-Control-Allow-Origin"))
            body = response.read()
            self.assertNotIn(b"fake-upstream-value", body)
            return response.status, json.loads(body)
        finally:
            connection.close()

    def test_valid_requests_use_only_pinned_endpoint_and_authorized_scope(self):
        for scope in ("auto", "user", "system"):
            data = payload()
            data["scope"] = scope
            status, result = self.send(data, headers={"Origin": "chrome-extension://" + "a" * 32})
            self.assertEqual(status, 200)
            self.assertEqual(result["choices"][0]["message"]["content"], "ok")
            self.read_key.assert_called_with("DEEPSEEK_API_KEY", scope)
            context = self.upstream.call_args.kwargs["context"]
            self.upstream.assert_called_with("api.deepseek.com", None, timeout=22, context=context)
            self.assertTrue(context.check_hostname)
            self.assertEqual(context.verify_mode, ssl.CERT_REQUIRED)
            self.assertIsNone(context.keylog_filename)
            self.load_certs.assert_called()
            args, kwargs = self.upstream.return_value.request.call_args
            self.assertEqual(args, ("POST", "/chat/completions"))
            self.assertEqual(kwargs["headers"]["Authorization"], "Bearer fake-upstream-value")
            self.assertEqual(json.loads(kwargs["body"]), data["request"])

    def test_bad_request_is_rejected_before_any_key_lookup(self):
        for fields, status in (
            ({"Authorization": "Bearer wrong"}, 401),
            ({"Origin": "https://web.example"}, 403),
            ({"Origin": "null"}, 403),
            ({"Host": "public.example"}, 403),
            ({"Transfer-Encoding": "chunked"}, 400),
            ({"Content-Type": "text/plain"}, 400),
            ({"Content-Length": "999999"}, 413),
        ):
            self.assertEqual(self.send(headers=fields), (status, {}))
        self.assertEqual(self.send(path="/"), (404, {}))
        self.assertEqual(self.send({**payload(), "baseUrl": "https://unapproved.example"}), (409, {}))
        self.assertEqual(self.send({**payload(), "variable": "OTHER_API_KEY"}), (400, {}))
        self.assertEqual(self.send({**payload(), "scope": "process"}), (400, {}))
        self.assertEqual(self.send({**payload(), "request": {"stream": True}}), (400, {}))
        self.read_key.assert_not_called()
        self.upstream.assert_not_called()

    def test_no_redirects_error_echo_or_key_echo(self):
        for upstream, expected in ((307, 502), (401, 403), (403, 403), (429, 429), (404, 404)):
            self.response.status = upstream
            self.assertEqual(self.send(), (expected, {}))
        self.assertEqual(self.upstream.call_count, 5)
        self.response.status = 200
        self.response.read.return_value = b'{"choices":[{"message":{"content":"fake-upstream-value"}}]}'
        self.assertEqual(self.send(), (502, {}))
        self.read_key.side_effect = bridge.RequestFailure(424)
        self.assertEqual(self.send(), (424, {}))


if __name__ == "__main__":
    unittest.main()
