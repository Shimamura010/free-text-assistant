(() => {
  'use strict';

  const { t, addMessages, setLanguage } = FTA;
  addMessages({
    en: {
      'options.appName': 'Free Text Assistant',
      'options.title': 'Settings',
      'options.appearance': 'Interface',
      'options.languageHint': 'Applies to the editor and this page.',
      'options.language': 'Language',
      'options.auto': 'Follow browser',
      'options.copyFormat': 'Line breaks when copying all text',
      'options.copyPlain': 'Regular line break',
      'options.copyEscaped': '\\n',
      'options.copyHtml': '<br>',
      'options.edgeDocking': 'Allow the window to collapse at the edge',
      'options.edgeDockingHint': 'Drag the editor to either side of the page to collapse it.',
      'options.shortcut': 'Editor shortcut',
      'options.shortcutHint': 'Change the shortcut in your browser’s extension settings.',
      'options.openShortcuts': 'Open shortcut settings',
      'options.shortcutFallback': 'Enter {url} in the browser’s address bar to change the shortcut.',
      'options.ai': 'AI provider',
      'options.aiHint': 'AI actions send your text to the selected provider. Connection tests send a short sample.',
      'options.provider': 'Provider',
      'options.activeProvider': 'Editor currently uses {provider}.',
      'options.qwen': 'Qwen (China, Beijing)',
      'options.custom': 'Custom (OpenAI compatible)',
      'options.baseUrl': 'Base URL',
      'options.baseUrlHint': 'Use HTTPS. Local servers at localhost or 127.0.0.1 can use HTTP, for example http://localhost:11434/v1.',
      'options.fixedUrlHint': 'The helper uses this preset URL. Choose Custom to use a different address.',
      'options.customUrlHint': 'Enter the HTTPS base URL configured in the local helper’s config.json.',
      'options.model': 'Model ID',
      'options.authMode': 'Key source',
      'options.manual': 'Manual entry',
      'options.environment': 'Windows environment variable',
      'options.scope': 'Variable scope',
      'options.scopeAuto': 'User, then system',
      'options.scopeUser': 'Current user only',
      'options.scopeSystem': 'System only',
      'options.envVariable': 'The helper reads your API key from {name} by default.',
      'options.customVariable': 'Set the variable name in the helper’s config.json. Store your API key in that Windows environment variable.',
      'options.pairCode': 'Helper pairing code',
      'options.pairingHint': 'Unzip the local helper download and run start.cmd. Keep the window open and paste the 32-character code here.',
      'options.pairedHint': 'Leave blank to reuse the code for this browser session. Enter a new code if the helper restarts.',
      'options.manualKeyRetained': 'Your manual key stays saved. To remove it, switch to Manual entry and clear the key.',
      'options.unpair': 'Unpair all providers',
      'options.unpaired': 'Pairing code cleared for all providers.',
      'options.helperPermission': 'Allow browser access to the local helper at 127.0.0.1:17653.',
      'options.savedWithoutHelper': 'Settings saved. Run a connection test and allow access to the local helper at 127.0.0.1:17653.',
      'options.key': 'API key',
      'options.keyMissing': 'Enter the key from your provider.',
      'options.keyOptional': 'Leave blank if your local server accepts requests without a key.',
      'options.keySaved': 'A key is saved for this address. Leave blank to keep it.',
      'options.keyOtherOrigin': 'Your saved key belongs to another address. Enter a key for this address.',
      'options.clearKey': 'Clear saved key',
      'options.save': 'Save settings',
      'options.test': 'Test connection',
      'options.cancel': 'Cancel test',
      'options.saved': 'Settings saved.',
      'options.savedWithoutHost': 'Settings saved. To enable AI at this address, run a connection test and allow browser access.',
      'options.cleared': 'Saved key cleared.',
      'options.testing': 'Testing connection…',
      'options.connected': 'Connection succeeded.'
    },
    zh: {
      'options.appName': '自由文本助手',
      'options.title': '设置',
      'options.appearance': '界面',
      'options.languageHint': '应用于编辑器和设置页。',
      'options.language': '界面语言',
      'options.auto': '跟随浏览器',
      'options.copyFormat': '复制全文的换行格式',
      'options.copyPlain': '普通换行',
      'options.copyEscaped': '\\n',
      'options.copyHtml': '<br>',
      'options.edgeDocking': '允许窗口贴边收起',
      'options.edgeDockingHint': '将编辑器拖到页面左侧或右侧即可收起。',
      'options.shortcut': '编辑器快捷键',
      'options.shortcutHint': '可在浏览器的扩展设置中修改快捷键。',
      'options.openShortcuts': '打开快捷键设置',
      'options.shortcutFallback': '在浏览器地址栏输入 {url} 即可修改快捷键。',
      'options.ai': 'AI 服务',
      'options.aiHint': '使用 AI 功能时，文本会发送给所选服务商。连接测试只发送一段简短的示例。',
      'options.provider': '服务商',
      'options.activeProvider': '编辑器当前使用 {provider}。',
      'options.qwen': '通义千问（中国北京）',
      'options.custom': '自定义（OpenAI 兼容）',
      'options.baseUrl': '接口地址（Base URL）',
      'options.baseUrlHint': '请使用 HTTPS。本机的 localhost 和 127.0.0.1 支持 HTTP，例如 http://localhost:11434/v1。',
      'options.fixedUrlHint': '本机助手使用此预设地址。如需更换地址，请选择自定义服务商。',
      'options.customUrlHint': '请填写本机助手 config.json 中配置的 HTTPS 接口地址。',
      'options.model': '模型 ID',
      'options.authMode': '密钥来源',
      'options.manual': '手动输入',
      'options.environment': 'Windows 环境变量',
      'options.scope': '环境变量范围',
      'options.scopeAuto': '自动（先用户，后系统）',
      'options.scopeUser': '仅当前用户',
      'options.scopeSystem': '仅系统',
      'options.envVariable': '默认从 Windows 环境变量 {name} 读取 API Key。',
      'options.customVariable': '请在本机助手的 config.json 中指定变量名，再将 API Key 存入同名的 Windows 环境变量。',
      'options.pairCode': '本机助手配对码',
      'options.pairingHint': '解压下载的本机助手，运行 start.cmd 并保持窗口打开。将窗口中的 32 位配对码粘贴到这里。',
      'options.pairedHint': '留空可沿用本次浏览器会话的配对码。重启本机助手后，请输入新的配对码。',
      'options.manualKeyRetained': '已保存的手动密钥会保留。如需清除，请切回“手动输入”。',
      'options.unpair': '取消所有服务商的配对',
      'options.unpaired': '已清除所有服务商共用的配对码。',
      'options.helperPermission': '请允许浏览器访问本机助手（127.0.0.1:17653）。',
      'options.savedWithoutHelper': '设置已保存。请测试连接并允许浏览器访问本机助手（127.0.0.1:17653）。',
      'options.key': 'API Key',
      'options.keyMissing': '输入服务商提供的密钥。',
      'options.keyOptional': '如果本地服务无需密钥，可留空。',
      'options.keySaved': '此地址已保存密钥。留空可继续使用已有密钥。',
      'options.keyOtherOrigin': '已有密钥属于另一个地址。请为此地址输入密钥。',
      'options.clearKey': '清除已保存的密钥',
      'options.save': '保存设置',
      'options.test': '测试连接',
      'options.cancel': '取消测试',
      'options.saved': '设置已保存。',
      'options.savedWithoutHost': '设置已保存。要在此地址使用 AI，请测试连接并允许浏览器授权。',
      'options.cleared': '已清除保存的密钥。',
      'options.testing': '正在测试连接…',
      'options.connected': '连接测试通过。'
    }
  });

  const form = document.querySelector('#provider-form');
  const language = document.querySelector('#language');
  const copyFormatSelect = document.querySelector('#copy-format');
  const dockingSwitch = document.querySelector('#edge-docking');
  const shortcutButton = document.querySelector('#shortcut-settings');
  const preferencesStatus = document.querySelector('#preferences-status');
  const provider = document.querySelector('#provider');
  const activeProvider = document.querySelector('#active-provider');
  const baseUrl = document.querySelector('#base-url');
  const baseUrlHint = document.querySelector('#base-url-hint');
  const model = document.querySelector('#model');
  const authMode = document.querySelector('#auth-mode');
  const scopeField = document.querySelector('#scope-field');
  const envScope = document.querySelector('#env-scope');
  const manualField = document.querySelector('#manual-field');
  const apiKey = document.querySelector('#api-key');
  const keyHint = document.querySelector('#key-hint');
  const clearButton = document.querySelector('#clear-key');
  const environmentField = document.querySelector('#environment-field');
  const environmentHint = document.querySelector('#environment-hint');
  const pairCode = document.querySelector('#pair-code');
  const pairingHint = document.querySelector('#pairing-hint');
  const unpairButton = document.querySelector('#unpair');
  const saveButton = document.querySelector('#save');
  const testButton = document.querySelector('#test');
  const status = document.querySelector('#status');
  const fields = [baseUrl, model, authMode, envScope, apiKey, pairCode];
  const variableNames = { deepseek: 'DEEPSEEK_API_KEY', qwen: 'DASHSCOPE_API_KEY' };
  let manualBaseUrl;
  let settings;
  let pending;
  let feedback;
  let preferencesFeedback;
  let dockingEnabled = false;
  let dockingVersion = 0;
  let copyFormat = 'plain';
  let copyFormatVersion = 0;

  function normalizeCopyFormat(value) {
    return value === 'escaped' || value === 'html' ? value : 'plain';
  }

  function setStatus(key, kind = '') {
    feedback = { key, kind };
    status.dataset.kind = kind;
    status.textContent = key ? t(key) : '';
  }

  function showError(code = 'unknown') {
    const key = 'error.' + code;
    setStatus(t(key) === key ? 'error.unknown' : key, 'error');
  }

  function setPreferencesError(key, values) {
    preferencesFeedback = key ? { key, values } : null;
    preferencesStatus.dataset.kind = key ? 'error' : '';
    preferencesStatus.textContent = key ? t(key, values) : '';
  }

  function selectedProfile() {
    return settings?.profiles[provider.value];
  }

  function updateKeyHint() {
    const profile = selectedProfile();
    if (!profile) return;
    if (authMode.value === 'environment') {
      const name = variableNames[provider.value];
      baseUrlHint.textContent = t(name ? 'options.fixedUrlHint' : 'options.customUrlHint');
      environmentHint.textContent = name ? t('options.envVariable', { name }) : t('options.customVariable');
      if (profile.keyStatus !== 'missing') environmentHint.textContent += ' ' + t('options.manualKeyRetained');
      pairingHint.textContent = t(settings.paired ? 'options.pairedHint' : 'options.pairingHint');
      return;
    }
    baseUrlHint.textContent = t('options.baseUrlHint');
    const current = FTAAI.parseBaseUrl(baseUrl.value);
    const saved = FTAAI.parseBaseUrl(profile.baseUrl);
    let keyStatus = profile.keyStatus;
    if (keyStatus === 'saved' && current?.origin !== saved?.origin) keyStatus = 'otherOrigin';
    const label = {
      saved: 'options.keySaved',
      otherOrigin: 'options.keyOtherOrigin',
      missing: current?.local ? 'options.keyOptional' : 'options.keyMissing'
    };
    keyHint.textContent = t(label[keyStatus]);
  }

  function updateControls() {
    const locked = !settings || Boolean(pending);
    const environment = authMode.value === 'environment';
    for (const field of [provider, ...fields, saveButton]) field.disabled = locked;
    manualField.hidden = environment;
    environmentField.hidden = scopeField.hidden = !environment;
    apiKey.disabled = clearButton.disabled = locked || environment;
    envScope.disabled = pairCode.disabled = unpairButton.disabled = locked || !environment;
    clearButton.hidden = !settings || selectedProfile()?.keyStatus === 'missing';
    unpairButton.hidden = !settings?.paired;
    pairCode.required = environment && !settings?.paired;
    testButton.disabled = !settings || Boolean(pending && pending.kind !== 'test');
    testButton.textContent = t(pending?.kind === 'test' ? 'options.cancel' : 'options.test');
    language.disabled = !settings;
  }

  function localize(preference) {
    document.documentElement.lang = setLanguage(preference) === 'zh' ? 'zh-CN' : 'en';
    document.title = t('options.appName') + ' · ' + t('options.title');
    for (const element of document.querySelectorAll('[data-i18n]')) {
      element.textContent = t(element.dataset.i18n);
    }
    if (settings) {
      const option = Array.from(provider.options).find(element => element.value === settings.activeProvider);
      activeProvider.textContent = t('options.activeProvider', { provider: option.textContent });
    }
    updateKeyHint();
    updateControls();
    if (feedback) setStatus(feedback.key, feedback.kind);
    if (preferencesFeedback) setPreferencesError(preferencesFeedback.key, preferencesFeedback.values);
  }

  function updateAuthMode() {
    const fixed = authMode.value === 'environment' && provider.value !== 'custom';
    if (fixed) {
      manualBaseUrl = baseUrl.value;
      baseUrl.value = FTAAI.core.providers[provider.value].baseUrl;
    } else if (baseUrl.readOnly) {
      baseUrl.value = manualBaseUrl;
    }
    baseUrl.readOnly = fixed;
    apiKey.value = '';
    pairCode.value = '';
    for (const field of [baseUrl, apiKey, pairCode]) field.removeAttribute('aria-invalid');
    updateKeyHint();
    updateControls();
  }

  function fillProfile() {
    const profile = selectedProfile();
    baseUrl.readOnly = false;
    baseUrl.value = profile.baseUrl;
    model.value = profile.model;
    model.removeAttribute('aria-invalid');
    authMode.value = profile.authMode || 'manual';
    envScope.value = profile.envScope || 'auto';
    updateAuthMode();
  }

  function receiveSettings(value, selected = value.activeProvider) {
    settings = value;
    provider.value = selected;
    language.value = value.language;
    fillProfile();
    localize(value.language);
  }

  async function send(type, payload = {}) {
    try {
      return await chrome.runtime.sendMessage({ type, ...payload }) ?? { ok: false, code: 'unknown' };
    } catch {
      return { ok: false, code: 'settingsUnavailable' };
    }
  }

  function askForHost(url) {
    try {
      return chrome.permissions.request({ origins: [url.permission] }).catch(() => false);
    } catch {
      return Promise.resolve(false);
    }
  }

  function markInvalid(field, code) {
    field.setAttribute('aria-invalid', 'true');
    field.focus();
    showError(code);
    return null;
  }

  function readDraft() {
    const environment = authMode.value === 'environment';
    const data = {
      provider: provider.value,
      baseUrl: baseUrl.value,
      model: model.value.trim(),
      authMode: authMode.value,
      envScope: envScope.value,
      apiKey: environment ? '' : apiKey.value,
      pairCode: environment ? pairCode.value.trim() : ''
    };
    const draft = FTAAI.core.parseDraft(data);
    if (!draft.ok) {
      const invalid = {
        invalidBaseUrl: baseUrl,
        envTarget: baseUrl,
        invalidModel: model,
        invalidKey: apiKey,
        envPairing: pairCode
      };
      return markInvalid(invalid[draft.code] || authMode, draft.code);
    }
    if (environment && !data.pairCode && !settings.paired) return markInvalid(pairCode, 'envPairing');
    data.baseUrl = draft.url.baseUrl;
    return { url: environment ? FTAAI.core.bridgeUrl : draft.url, data };
  }

  for (const field of fields) {
    field.addEventListener('input', () => {
      field.removeAttribute('aria-invalid');
      if (field === baseUrl) updateKeyHint();
      if (feedback?.kind) setStatus('');
    });
  }

  provider.addEventListener('change', () => {
    fillProfile();
    setStatus('');
  });

  authMode.addEventListener('change', () => {
    updateAuthMode();
    setStatus('');
  });

  language.addEventListener('change', async () => {
    const previous = settings.language;
    const value = language.value;
    settings.language = value;
    localize(value);
    try {
      await chrome.storage.local.set({ language: value });
    } catch {
      settings.language = previous;
      language.value = previous;
      localize(previous);
      setPreferencesError('error.settingsUnavailable');
    }
  });

  dockingSwitch.addEventListener('change', async () => {
    setPreferencesError();
    const value = dockingSwitch.checked;
    try {
      await chrome.storage.local.set({ edgeDocking: value });
    } catch {
      if (dockingSwitch.checked === value) dockingSwitch.checked = dockingEnabled;
      setPreferencesError('error.settingsUnavailable');
    }
  });

  copyFormatSelect.addEventListener('change', async () => {
    setPreferencesError();
    const value = normalizeCopyFormat(copyFormatSelect.value);
    copyFormatSelect.value = value;
    try {
      await chrome.storage.local.set({ copyFormat: value });
    } catch {
      if (copyFormatSelect.value === value) copyFormatSelect.value = copyFormat;
      setPreferencesError('error.settingsUnavailable');
    }
  });

  shortcutButton.addEventListener('click', async () => {
    const edge = navigator.userAgentData?.brands.some(entry => entry.brand === 'Microsoft Edge') ||
      /\bEdg\//.test(navigator.userAgent);
    const url = (edge ? 'edge:' : 'chrome:') + '//extensions/shortcuts';
    setPreferencesError();
    try {
      await chrome.tabs.create({ url });
    } catch {
      setPreferencesError('options.shortcutFallback', { url });
    }
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'session' && changes.bridgePairCode && settings) {
      settings.paired = Boolean(changes.bridgePairCode.newValue);
      updateKeyHint();
      updateControls();
    }
    if (area !== 'local') return;
    if (changes.edgeDocking) {
      dockingVersion++;
      dockingEnabled = changes.edgeDocking.newValue === true;
      dockingSwitch.checked = dockingEnabled;
    }
    if (changes.copyFormat) {
      copyFormatVersion++;
      copyFormat = normalizeCopyFormat(changes.copyFormat.newValue);
      copyFormatSelect.value = copyFormat;
    }
    if (changes.language && settings) {
      const preference = changes.language.newValue;
      settings.language = ['zh', 'en'].includes(preference) ? preference : 'auto';
      language.value = settings.language;
      localize(settings.language);
    }
  });

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (pending) return;
    const draft = readDraft();
    if (!draft) return;
    const hostApproval = askForHost(draft.url);
    pending = { kind: 'save' };
    updateControls();
    setStatus('');
    const allowed = await hostApproval;
    const result = await send('settings.save', draft.data);
    pending = null;
    if (result.ok) {
      receiveSettings({ ...result.settings, language: settings.language });
      const denied = draft.data.authMode === 'environment' ? 'options.savedWithoutHelper' : 'options.savedWithoutHost';
      setStatus(allowed ? 'options.saved' : denied, allowed ? 'success' : '');
    } else {
      updateControls();
      showError(result.code);
    }
  });

  testButton.addEventListener('click', async () => {
    if (pending?.kind === 'test') {
      const { id } = pending;
      pending = null;
      updateControls();
      setStatus('error.aiCanceled');
      void send('settings.cancelTest', { id });
      return;
    }
    if (pending) return;
    const draft = readDraft();
    if (!draft) return;
    const hostApproval = askForHost(draft.url);
    const test = { kind: 'test', id: crypto.randomUUID() };
    pending = test;
    updateControls();
    setStatus('options.testing');
    const allowed = await hostApproval;
    if (pending !== test) return;
    const result = allowed
      ? await send('settings.test', { ...draft.data, id: test.id })
      : { ok: false, code: 'aiPermission' };
    if (pending !== test) return;
    pending = null;
    updateControls();
    if (result.ok) {
      setStatus('options.connected', 'success');
    } else if (result.code === 'aiPermission' && draft.data.authMode === 'environment') {
      setStatus('options.helperPermission', 'error');
    } else {
      showError(result.code);
    }
  });

  async function clearCredential(unpair) {
    if (pending) return;
    pending = { kind: 'clear' };
    updateControls();
    const result = unpair
      ? await send('settings.unpair')
      : await send('settings.clearKey', { provider: provider.value });
    pending = null;
    if (result.ok) {
      settings.activeProvider = result.settings.activeProvider;
      settings.profiles = result.settings.profiles;
      settings.paired = result.settings.paired;
      const field = unpair ? pairCode : apiKey;
      field.value = '';
      field.removeAttribute('aria-invalid');
      localize(settings.language);
      setStatus(unpair ? 'options.unpaired' : 'options.cleared', 'success');
    } else {
      showError(result.code);
    }
    updateControls();
  }

  clearButton.addEventListener('click', () => clearCredential(false));
  unpairButton.addEventListener('click', () => clearCredential(true));

  localize('auto');
  const initialDockingVersion = dockingVersion;
  const initialCopyFormatVersion = copyFormatVersion;
  void chrome.storage.local.get(['edgeDocking', 'copyFormat']).then(value => {
    if (dockingVersion === initialDockingVersion) {
      dockingEnabled = value.edgeDocking === true;
      dockingSwitch.checked = dockingEnabled;
    }
    if (copyFormatVersion === initialCopyFormatVersion) {
      copyFormat = normalizeCopyFormat(value.copyFormat);
      copyFormatSelect.value = copyFormat;
    }
    dockingSwitch.disabled = false;
    copyFormatSelect.disabled = false;
  }).catch(() => {
    setPreferencesError('error.settingsUnavailable');
  });
  void send('settings.get').then(result => {
    if (result.ok) receiveSettings(result.settings);
    else showError(result.code);
  });
})();
