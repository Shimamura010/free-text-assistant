(() => {
  const app = globalThis.FTA ||= {};
  if (app.t) return;
  const messages = {
    "zh": {
      "error.invalidRequest": "这个请求无法处理。请重开助手再试。",
      "error.forbidden": "当前页面无权执行这个操作。",
      "error.settingsUnavailable": "无法读取扩展设置。请重新加载扩展。",
      "error.invalidBaseUrl": "请输入有效的 HTTPS 接口地址。本机服务可使用 HTTP。",
      "error.invalidModel": "请填写模型 ID。",
      "error.invalidKey": "请检查 API Key 的格式。",
      "error.envPairing": "请在本机助手窗口复制当前配对码，再到设置中配对。",
      "error.envUnavailable": "连接不到本机助手。请运行 start.cmd，保持窗口打开并重新配对。",
      "error.envMissing": "所选范围中找不到可用的 API Key。请核对 Windows 环境变量名和范围。",
      "error.envTarget": "服务地址与本机助手配置不一致。请核对接口地址和 config.json。",
      "error.envDenied": "服务商拒绝了请求。请检查环境变量中的密钥和模型权限。",
      "error.aiNotConfigured": "请先打开设置，配置服务商、模型和密钥。",
      "error.aiPermission": "请在设置中允许扩展连接这个服务地址。",
      "error.aiInputTooLong": "文字超过 18,000 字符。请选取较短的段落再试。",
      "error.aiCanceled": "请求已取消。",
      "error.aiTimeout": "服务响应超时。可以重试，原稿仍在。",
      "error.aiNetwork": "无法连接服务。请检查网络和接口地址。",
      "error.aiInvalidResponse": "服务返回了无法读取的结果。请核对模型和接口格式。",
      "error.aiTruncated": "结果超过输出限制。请选较短的段落再试。",
      "error.aiFiltered": "服务商未返回可用文本。请调整所选内容。",
      "error.aiUnauthorized": "密钥验证失败。请在设置中更换或核对密钥。",
      "error.aiForbidden": "服务商拒绝了请求。请检查密钥权限和模型访问权限。",
      "error.aiNotFound": "找不到模型或接口。请在设置中核对模型 ID 和地址。",
      "error.aiRateLimited": "请求太频繁，请稍后重试。",
      "error.aiBilling": "额度或余额不足。请检查服务商账户。",
      "error.aiBadRequest": "服务商不接受当前请求，请检查模型配置。",
      "error.aiServer": "服务商暂时不可用，请稍后重试。",
      "error.aiHttp": "服务商返回错误，请检查接口设置后重试。",
      "error.aiRedirect": "地址发生了重定向。请在设置中填写最终接口地址。",
      "error.unknown": "操作未完成，请再试一次。"
    },
    "en": {
      "error.invalidRequest": "This request could not be processed. Reopen the assistant and try again.",
      "error.forbidden": "This page cannot perform this action.",
      "error.settingsUnavailable": "Settings are unavailable. Reload the extension.",
      "error.invalidBaseUrl": "Enter a valid HTTPS base URL. Local servers can use HTTP.",
      "error.invalidModel": "Enter a model ID.",
      "error.invalidKey": "Check the API key format.",
      "error.envPairing": "Copy the current pairing code from the local helper and pair in Settings.",
      "error.envUnavailable": "Cannot reach the local helper. Run start.cmd, keep it open and pair again.",
      "error.envMissing": "No usable API key in this scope. Check the Windows variable name and scope.",
      "error.envTarget": "The provider URL does not match the local helper configuration. Check the URL and config.json.",
      "error.envDenied": "Access denied. Check the key in the environment variable and your model permissions.",
      "error.aiNotConfigured": "Open settings and configure a provider, model, and API key.",
      "error.aiPermission": "Open settings and allow access to this provider address.",
      "error.aiInputTooLong": "Text exceeds 18,000 characters. Select a shorter passage.",
      "error.aiCanceled": "Request canceled.",
      "error.aiTimeout": "The provider timed out. Your draft is safe to edit or retry.",
      "error.aiNetwork": "Could not connect. Check your network and base URL.",
      "error.aiInvalidResponse": "Could not read the response. Check the model and API format.",
      "error.aiTruncated": "The result reached the output limit. Try a shorter passage.",
      "error.aiFiltered": "The provider filtered the result. Adjust the selected text.",
      "error.aiUnauthorized": "Authentication failed. Check or replace the key in settings.",
      "error.aiForbidden": "Access denied. Check key permissions and model access.",
      "error.aiNotFound": "Model or endpoint not found. Check the model ID and URL.",
      "error.aiRateLimited": "Rate limit reached. Try again shortly.",
      "error.aiBilling": "Check the billing status or credit balance at your provider.",
      "error.aiBadRequest": "The provider rejected the request. Check the model settings.",
      "error.aiServer": "The provider is unavailable. Try again later.",
      "error.aiHttp": "The provider returned an error. Check your settings and try again.",
      "error.aiRedirect": "This endpoint redirects. Enter its final base URL in settings.",
      "error.unknown": "The operation could not be completed. Please try again."
    }
  };
  let language;
  app.addMessages = (translations) => {
    for (const locale of ["en", "zh"]) Object.assign(messages[locale], translations[locale]);
  };
  app.setLanguage = (value) => {
    const fallback = globalThis.chrome?.i18n?.getUILanguage?.() || navigator.language;
    language = value === "zh" || value === "en" ? value : /^zh/i.test(fallback) ? "zh" : "en";
    return language;
  };
  app.getLanguage = () => language;
  app.t = (key, values = {}) => {
    const label = messages[language][key] ?? messages.en[key] ?? key;
    return label.replace(/\{(\w+)\}/g, (placeholder, name) => values[name] ?? placeholder);
  };
  app.setLanguage("auto");
})();
