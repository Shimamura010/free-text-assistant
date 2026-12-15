# Free Text Assistant

[简体中文](README.zh.md)

Open a movable writing pad over the current web page. Format text, recover local drafts, and optionally send a passage to an AI provider you configure.

## Install and open

Choose one edition for each browser profile. Both use the same writing pad. Each edition keeps its own settings and drafts.

### Chrome / Edge extension

1. Extract the extension ZIP and locate the directory that directly contains `manifest.json`. For a Git checkout, use the repository’s `extension/` directory.
2. Open `chrome://extensions` in Chrome or `edge://extensions` in Edge. Turn on **Developer mode**, choose **Load unpacked**, and select that directory.
3. On a regular HTTP or HTTPS page, click the extension icon. Pin it to the browser toolbar for quick access, or assign your own shortcut.

This standalone Manifest V3 extension loads directly into the browser. Browser settings and extension stores restrict script injection. To update a local build, replace the files under the same directory, reload the extension in the extensions manager, then refresh the web page.

### Tampermonkey userscript

Install Tampermonkey and import the supplied `free-text-assistant.user.js` through **Dashboard → Utilities → Import from file**. If you use a Git checkout, the installable script is at the repository root. In Chrome or Edge, enable user scripts for Tampermonkey in the browser’s extension settings if prompted. Refresh a regular web page and click the floating button at its bottom right. The editor’s **Settings** button opens the script’s preferences.

If upgrading from the 2.0 userscript, confirm the update in Tampermonkey. If you used a cloud AI provider, configure it again. The old version kept keys in each site's local storage. To remove a site's old key, delete `texthelper_apikey` from that site's Local Storage in browser developer tools.

## Editing and window controls

| Action | How it works |
| --- | --- |
| Paragraphs and line breaks | Enter starts a paragraph. Shift+Enter adds a soft break. The toolbar supports bold, italic, underline, lists, clear formatting, and undo. |
| Copy the document | **Copy all** copies the editor in one click. Choose the line-break format in **Settings**. The default keeps real line breaks. `\n` and `<br>` turn actual breaks into the corresponding literal text. Existing backslashes are preserved. **Copy result** in the AI preview copies only the model output with its original line breaks. |
| Move and resize | Drag the title bar to move the window or its bottom corner to resize. Focus either control and use the arrow keys for keyboard adjustments. |
| Pin | Use the pin to interact with the web page while the editor stays open. |
| Dock and restore | Docking starts off. Enable it in Settings to dock by dragging to either edge or clicking the dock button. Click the edge tab to return to the draft. Turning docking off while docked restores the ordinary floating launcher. |
| Hide and reopen | The toolbar icon or a shortcut you assign toggles the editor. Inside the editor, Escape first dismisses the current preview or request, then hides the window. You can also reopen it using the floating launcher after hiding it. |

The extension leaves the toggle command unassigned by default. Assign, change, or remove its shortcut at `chrome://extensions/shortcuts` or `edge://extensions/shortcuts`. After refreshing a page, invoke the extension again to open the editor.

## Drafts

Both editions can restore drafts when you refresh the same tab. Two open tabs at the same address keep independent drafts. URL matching includes the query string and ignores the fragment after `#`.

The standalone extension can also recover the most recent available draft when you close a tab and reopen the same URL. The userscript keeps drafts in Tampermonkey's per-tab storage until that tab closes. Copy any text you want to keep before closing it.

## AI and language

Writing, copying, and draft recovery work without an API key. To use AI, open **Settings** from the editor toolbar. Choose the browser language, Simplified Chinese, or English. AI writing actions preserve the language of the source text when you switch the interface language.

Choose DeepSeek, Qwen (China, Beijing), or a custom OpenAI-compatible service. Each provider has its own base URL, model ID, and key source. Remote services must support HTTPS and `/chat/completions`. **Test connection** sends a short sample which may incur charges. **Save settings** selects the configuration for the editor.

Before entering a key or pairing code in the userscript, open Tampermonkey Settings, select Advanced configuration mode, choose **Security → Sandbox Mode → All**, click **Save** in that section and refresh your page. Editing and anonymous local models work with the default manager settings.

### Manual entry

The extension can save an API key in Settings. In the userscript, save the provider first and choose **Set API key for current provider** from Tampermonkey’s menu. That key stays in isolated memory for the current page and must be entered again after a refresh. Allow access to the selected host when prompted.

### Windows environment variables

1. In Windows, search for **Edit environment variables for your account**. Add a user or system variable with the API key as its value. The defaults are `DEEPSEEK_API_KEY` for DeepSeek and `DASHSCOPE_API_KEY` for Qwen. Prefer a user variable for a personal key.
2. Install Python 3.10 or later. Extract `free-text-assistant-bridge-windows.zip`, double-click `start.cmd`, and leave the window open. From a source checkout, run `bridge/start.cmd`. The helper generates a new 32-character pairing code each time it starts.
3. In the assistant settings, select the provider and choose **Windows environment variable** as the key source. The default checks the current user first, then the system if the user variable is missing or empty. You can also restrict lookup to one scope.
4. **Standalone extension** — Paste the pairing code in Settings, test the connection, allow access to `127.0.0.1:17653`, then save. The code lasts for this browser session. **Userscript** — Save the provider first, then choose **Pair local helper** in Tampermonkey’s menu and enter the code. Pair again after leaving or reloading the page.

The next request reads changes to the saved Windows value. A variable set only in a terminal is outside these two scopes. Switching to environment variables preserves any manual key. A failed lookup reports an error. To delete the saved key, switch back to **Manual entry** and clear it.

For a custom provider, copy `config.example.json` to `config.json` in the helper folder. Change `custom.baseUrl` to a trusted HTTPS base URL and `custom.variable` to a variable name such as `OPENAI_API_KEY`. Keep the actual key in Windows. Restart the helper, pair again, and use the same base URL in the editor.

### Edit with AI

Select a passage and choose **Polish**, **Expand**, or **Summarize**. Without a selection the action uses the whole draft. Preview the result, then replace, append, copy, or discard it. You can keep writing or cancel while waiting. After an edit, the result can still be copied or appended, and replacement is disabled. Undo an applied change in one step.

### Connect a local model

Start a server that supports OpenAI-compatible Chat Completions, then choose **Custom**. For local Ollama, use `http://localhost:11434/v1` as the base URL and the name of an installed chat model from `ollama list` as the model ID. Leave the key blank if the service accepts anonymous requests. The extension posts non-streaming text to `/v1/chat/completions` and reads `choices[0].message.content`. You can also use `127.0.0.1` and a different port. If the model takes a while to load, warm it up before the first request. [Ollama compatibility guide](https://docs.ollama.com/api/openai-compatibility)

## Data and credits

Editing, draft recovery, and copying run locally. In manual mode, the browser sends AI requests to the selected provider. In environment mode, the helper reads the configured key, sends the request, and returns the result to the browser. See the [privacy notice](PRIVACY.md).

## Local checks

The userscript at the repository root is generated from the shared editor and the `userscript/` sources. Run `node scripts/build-userscript.cjs` after editing those sources. `node scripts/build-userscript.cjs --check` verifies the checked-in script matches the source.

From a source checkout, run `node --test` with Node.js 22 or later and `python -I -B -m unittest discover -s bridge` with Python 3.10 or later for offline checks. AI requests time out after 25 seconds. A maintainer with a provider account can test the live connection, editing, and preview before release.

The original prototype is [Shimamura010/free-text-assistant](https://github.com/Shimamura010/free-text-assistant).
