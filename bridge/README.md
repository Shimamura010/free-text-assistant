# Free Text Assistant · Windows helper

[简体中文](README.zh.md)

Run this helper only when using Windows environment variables. It uses the Python 3.10+ standard library and needs no extra packages.

Before entering a key or pairing code in the userscript, open Tampermonkey Settings, select Advanced configuration mode, choose **Security → Sandbox Mode → All**, click **Save** in that section and refresh your page. Editing and anonymous local models work with the default manager settings.

## Windows environment variables

1. In Windows, search for **Edit environment variables for your account**. Add a user or system variable with the API key as its value. The defaults are `DEEPSEEK_API_KEY` for DeepSeek and `DASHSCOPE_API_KEY` for Qwen. Prefer a user variable for a personal key.
2. Install Python 3.10 or later. Extract `free-text-assistant-bridge-windows.zip`, double-click `start.cmd`, and leave the window open. From a source checkout, run `bridge/start.cmd`. The helper generates a new 32-character pairing code each time it starts.
3. In the assistant settings, select the provider and choose **Windows environment variable** as the key source. The default checks the current user first, then the system if the user variable is missing or empty. You can also restrict lookup to one scope.
4. **Standalone extension** — Paste the pairing code in Settings, test the connection, allow access to `127.0.0.1:17653`, then save. The code lasts for this browser session. **Userscript** — Save the provider first, then choose **Pair local helper** in Tampermonkey’s menu and enter the code. Pair again after leaving or reloading the page.

The next request reads changes to the saved Windows value. A variable set only in a terminal is outside these two scopes. Switching to environment variables preserves any manual key. A failed lookup reports an error. To delete the saved key, switch back to **Manual entry** and clear it.

For a custom provider, copy `config.example.json` to `config.json` in the helper folder. Change `custom.baseUrl` to a trusted HTTPS base URL and `custom.variable` to a variable name such as `OPENAI_API_KEY`. Keep the actual key in Windows. Restart the helper, pair again, and use the same base URL in the editor.

## Configuration and checks

- The local `config.json` is optional. Keep only entries you need. Override `variable` for either preset if necessary. Use uppercase letters, digits and underscores, beginning with a letter and ending in `_API_KEY`.
- Replace the sample URL `https://api.example.com/v1` with your trusted HTTPS base URL, including the required port or path. Omit the trailing slash, `/chat/completions`, query parameters and fragments. Keep keys out of the configuration file.
- Run `python -I -B bridge.py --check` in this folder to validate the configuration without reading keys or contacting a provider. The helper connects directly over HTTPS and rejects redirects.
- The helper listens only on `127.0.0.1:17653`. Keep the pairing code private because it authorizes requests to configured providers. Press Ctrl+C to stop the helper and invalidate that code.
