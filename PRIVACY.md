# 自由文本助手隐私说明 · Privacy notice

## 简体中文

独立扩展在用户主动打开的网页中加载。油猴版在匹配的网页上显示入口，点击后打开编辑器。独立扩展在浏览器扩展存储中保存草稿、偏好、服务商配置和手动输入的密钥。油猴版在 Tampermonkey 中保存界面语言、复制格式和服务商配置，草稿使用标签页存储，手动输入的密钥只在当前页面的隔离内存中使用。

点击润色、扩写或摘要时，助手将编辑区的选段或全文、操作指令和模型 ID 发给配置的服务商。测试连接只发送简短的测试文字。手动模式使用 HTTPS 直连，本机服务也支持 HTTP。服务商按各自条款处理请求。助手不收集遥测数据。

使用 Windows 环境变量时，浏览器向本机助手（`127.0.0.1:17653`）发送上述内容、服务商、地址、变量范围和配对码。助手只查询预设或本地配置中指定的变量，用取得的密钥向已批准的 HTTPS 地址发送请求。环境变量中的密钥保留在本机助手与服务商之间。配对码在扩展中保留到浏览器会话结束，在油猴版仅保留在当前页面的隔离内存中。切换来源会保留之前手动保存的密钥。

使用恢复提示中的「丢弃」可删除对应草稿，清空正文也会清除当前草稿。独立扩展在设置页清除密钥，油猴版从 Tampermonkey 脚本菜单管理密钥。从旧油猴版升级后，可在以前使用过的站点清除旧版写入 Local Storage 的 `texthelper_apikey`。

## English

The standalone extension loads on pages where you invoke it. The userscript displays a launcher on matching pages and opens the editor when clicked. The standalone extension stores drafts, preferences, provider settings and manually entered keys in browser extension storage. The userscript stores preferences and provider settings with Tampermonkey and keeps drafts in per-tab storage. Its manually entered keys stay in isolated memory for the current page.

Choosing Polish, Expand, or Summarize sends the selected passage or whole draft, instructions and model ID to the configured provider. Connection tests send a short sample. Manual mode uses HTTPS directly, with HTTP also available for local services. The provider handles requests under its own terms. The assistant collects no telemetry.

In Windows environment mode the browser sends this content, the provider, URL, scope and pairing code to the helper at `127.0.0.1:17653`. The helper reads only the variable specified by the preset or local configuration. It authenticates to the approved HTTPS endpoint without returning the environment key to the browser. Pairing codes stay in extension session storage or isolated memory on the current userscript page. Changing the key source preserves previously saved manual keys.

Discarding a draft from the recovery prompt removes it. Clearing the editor clears the current draft. Manage provider keys in the extension settings or in the userscript’s Tampermonkey menu. If upgrading from the old userscript, remove its `texthelper_apikey` entry from Local Storage on sites where you used it.
