(() => {
  const { FTA, FTAAI } = globalThis;
  const { t, userscriptService: service } = FTA;
  const { parseBaseUrl, providers } = FTAAI.core;
  const variableNames = { deepseek: 'DEEPSEEK_API_KEY', qwen: 'DASHSCOPE_API_KEY' };
  FTA.addMessages({
    zh: {
      'us.settings': '打开文本助手设置',
      'us.close': '关闭设置',
      'us.interface': '界面',
      'us.language': '界面语言',
      'us.auto': '跟随浏览器',
      'us.copyFormat': '复制全文的换行格式',
      'us.plain': '普通换行',
      'us.escaped': '\\n',
      'us.html': '<br>',
      'us.edgeDocking': '允许窗口贴边收起',
      'us.ai': 'AI 服务',
      'us.aiHint': 'AI 操作会将所处理的文本发送给服务商。连接测试发送一条简短的示例。',
      'us.provider': '服务商',
      'us.active': '编辑器当前使用 {provider}。',
      'us.qwen': '通义千问（中国北京）',
      'us.custom': '自定义（OpenAI 兼容）',
      'us.baseUrl': '接口地址（Base URL）',
      'us.baseHint': '请使用 HTTPS。localhost 和 127.0.0.1 支持 HTTP，例如 http://localhost:11434/v1。',
      'us.hostHint': '请在 Tampermonkey 的授权提示或此脚本的域名白名单中单独允许 {host}。',
      'us.model': '模型 ID',
      'us.authMode': '密钥来源',
      'us.manual': '手动输入',
      'us.environment': 'Windows 环境变量',
      'us.scope': '环境变量范围',
      'us.scopeAuto': '自动（先用户，后系统）',
      'us.scopeUser': '仅当前用户',
      'us.scopeSystem': '仅系统',
      'us.envVariable': '默认从 Windows 环境变量 {name} 读取 API Key。',
      'us.envCustom': '在本机助手的 config.json 中指定环境变量名，并将 HTTPS 地址设为上方的接口地址。',
      'us.pairMenu': '配对本机助手',
      'us.clearPairMenu': '清除本机助手配对码',
      'us.pairHelp': '保存服务商，运行本机助手的 start.cmd 并保持窗口打开。在 Tampermonkey 菜单中选择「配对本机助手」。',
      'us.pairPrompt': '请输入本机助手窗口中的 32 位配对码。配对码仅用于当前页面。',
      'us.pairSaved': '本页已录入配对码。刷新页面或重启本机助手后，请重新配对。',
      'us.pairCleared': '已清除本页所有服务商共用的配对码。',
      'us.setKeyMenu': '设置当前服务商的 API Key',
      'us.clearKeyMenu': '清除当前服务商的 API Key',
      'us.keyMenuHelp': '请先保存服务商设置，再从 Tampermonkey 菜单录入密钥。密钥仅用于当前页面，刷新后需重新录入。',
      'us.keyUnavailable': '录入密钥或配对码前，请在 Tampermonkey 设置中开启高级模式，在安全设置中将沙箱模式设为「全部」，保存后刷新页面。',
      'us.keySaved': '当前页面已为此接口设置密钥。',
      'us.keyOther': '当前页面的密钥绑定到另一个接口来源。',
      'us.keyMissing': '此接口需要密钥。',
      'us.keyOptional': '本机服务可使用无密钥模式。',
      'us.keyBound': '为 {provider}（{origin}）录入 API Key。旧版站点密钥需重新录入。',
      'us.confirmClearKey': '清除当前页面中 {provider} 的 API Key？',
      'us.configureFirst': '请先在文本助手设置中保存服务商、接口地址和模型。',
      'us.noKey': '当前页面未设置此服务商的密钥。',
      'us.keySuccess': '已为当前页面设置 API Key。',
      'us.keyCleared': '已清除 API Key。',
      'us.save': '保存服务商',
      'us.saved': '已保存服务商设置。',
      'us.test': '测试连接',
      'us.testing': '正在测试连接…',
      'us.cancel': '取消测试',
      'us.connected': '连接测试通过。',
      'error.settingsUnavailable': '无法访问 Tampermonkey 存储。请重新加载页面后重试。',
      'error.aiPermission': '请在 Tampermonkey 中允许访问设置里的接口主机。',
      'error.aiIsolation': '使用密钥或配对码需要 Tampermonkey 的 DOM 沙箱。请查看文本助手设置。',
      'error.envPairing': '请保存服务商，在 Tampermonkey 菜单中选择「配对本机助手」，输入当前 32 位配对码。',
      'error.aiManagerUpdate': '请更新到 Tampermonkey 5.0 或更高版本以使用 AI 服务。'
    },
    en: {
      'us.settings': 'Open assistant settings',
      'us.close': 'Close settings',
      'us.interface': 'Interface',
      'us.language': 'Language',
      'us.auto': 'Follow browser',
      'us.copyFormat': 'Line breaks when copying all text',
      'us.plain': 'Regular line break',
      'us.escaped': '\\n',
      'us.html': '<br>',
      'us.edgeDocking': 'Allow the window to collapse at the edge',
      'us.ai': 'AI provider',
      'us.aiHint': 'AI actions send the text being processed to your provider. Connection tests send a short sample.',
      'us.provider': 'Provider',
      'us.active': 'The editor currently uses {provider}.',
      'us.qwen': 'Qwen (China, Beijing)',
      'us.custom': 'Custom (OpenAI compatible)',
      'us.baseUrl': 'Base URL',
      'us.baseHint': 'Use HTTPS. Localhost and 127.0.0.1 can use HTTP, for example http://localhost:11434/v1.',
      'us.hostHint': 'Allow {host} in the Tampermonkey access prompt or in this script’s domain whitelist.',
      'us.model': 'Model ID',
      'us.authMode': 'Key source',
      'us.manual': 'Manual entry',
      'us.environment': 'Windows environment variable',
      'us.scope': 'Variable scope',
      'us.scopeAuto': 'User, then system',
      'us.scopeUser': 'Current user only',
      'us.scopeSystem': 'System only',
      'us.envVariable': 'By default, the helper reads the API key from the Windows environment variable {name}.',
      'us.envCustom': 'In the helper’s config.json, specify the variable name and the same HTTPS base URL you entered above.',
      'us.pairMenu': 'Pair local helper',
      'us.clearPairMenu': 'Clear helper pairing code',
      'us.pairHelp': 'Save the provider, run start.cmd in the local helper folder and keep it open. Choose “Pair local helper” in the Tampermonkey menu.',
      'us.pairPrompt': 'Enter the 32-character code from the local helper window. The code is for this page only.',
      'us.pairSaved': 'Pairing code set for this page. Pair again if you reload the page or restart the helper.',
      'us.pairCleared': 'Pairing code cleared for all providers on this page.',
      'us.setKeyMenu': 'Set API key for current provider',
      'us.clearKeyMenu': 'Clear API key for current provider',
      'us.keyMenuHelp': 'Save the provider, then set its key from the Tampermonkey menu. The key lasts until you reload or leave this page.',
      'us.keyUnavailable': 'For keys or pairing codes, switch Tampermonkey to Advanced config mode. Select All under Security → Sandbox Mode, save the setting, and reload this page.',
      'us.keySaved': 'A key is set for this endpoint on this page.',
      'us.keyOther': 'The key entered on this page belongs to a different origin.',
      'us.keyMissing': 'This endpoint requires a key.',
      'us.keyOptional': 'A local server can run without a key.',
      'us.keyBound': 'Enter the API key for {provider} ({origin}). Re-enter any key you used with an older version.',
      'us.confirmClearKey': 'Clear the API key for {provider} on this page?',
      'us.configureFirst': 'Save a provider, base URL and model in the assistant settings first.',
      'us.noKey': 'This provider has no API key on this page.',
      'us.keySuccess': 'API key set for this page.',
      'us.keyCleared': 'API key cleared.',
      'us.save': 'Save provider',
      'us.saved': 'Provider settings saved.',
      'us.test': 'Test connection',
      'us.testing': 'Testing connection…',
      'us.cancel': 'Cancel test',
      'us.connected': 'Connection succeeded.',
      'error.settingsUnavailable': 'Tampermonkey storage is unavailable. Reload the page and try again.',
      'error.aiPermission': 'Allow the configured endpoint host in Tampermonkey.',
      'error.aiIsolation': 'Keys and pairing codes require Tampermonkey’s DOM sandbox. See the assistant settings.',
      'error.envPairing': 'Save the provider, choose “Pair local helper” in the Tampermonkey menu and enter the current 32-character code.',
      'error.aiManagerUpdate': 'Update to Tampermonkey 5.0 or later to use AI.'
    }
  });

  const markup = `
    <dialog class="fta-us-settings-surface" aria-labelledby="fta-us-title">
      <main class="settings">
        <header class="page-header">
          <h1 id="fta-us-title" data-i18n="editor.settings"></h1>
          <button id="close-settings" type="button" class="secondary" data-i18n="us.close"></button>
        </header>
        <section class="settings-card" aria-labelledby="interface-heading">
          <h2 id="interface-heading" data-i18n="us.interface"></h2>
          <div class="preference preference-select">
            <label for="language" data-i18n="us.language"></label>
            <select id="language">
              <option value="auto" data-i18n="us.auto"></option>
              <option value="zh">简体中文</option>
              <option value="en">English</option>
            </select>
          </div>
          <div class="preference preference-select">
            <label for="copy-format" data-i18n="us.copyFormat"></label>
            <select id="copy-format">
              <option value="plain" data-i18n="us.plain"></option>
              <option value="escaped" data-i18n="us.escaped"></option>
              <option value="html" data-i18n="us.html"></option>
            </select>
          </div>
          <div class="preference">
            <label for="edge-docking" data-i18n="us.edgeDocking"></label>
            <input id="edge-docking" class="switch" type="checkbox" role="switch">
          </div>
          <p id="preferences-status" class="status" role="status"></p>
        </section>
        <section class="settings-card" aria-labelledby="ai-heading">
          <h2 id="ai-heading" data-i18n="us.ai"></h2>
          <p class="hint section-intro" data-i18n="us.aiHint"></p>
          <form id="provider-form" autocomplete="off" novalidate>
            <div class="field">
              <label for="provider" data-i18n="us.provider"></label>
              <select id="provider" aria-describedby="active-provider">
                <option value="deepseek">DeepSeek</option>
                <option value="qwen" data-i18n="us.qwen"></option>
                <option value="custom" data-i18n="us.custom"></option>
              </select>
              <p id="active-provider" class="hint"></p>
            </div>
            <div class="field">
              <label for="base-url" data-i18n="us.baseUrl"></label>
              <input id="base-url" type="url" inputmode="url" spellcheck="false" maxlength="2048" aria-describedby="base-hint host-hint" required>
              <p id="base-hint" class="hint" data-i18n="us.baseHint"></p>
              <p id="host-hint" class="hint"></p>
            </div>
            <div class="field">
              <label for="model" data-i18n="us.model"></label>
              <input id="model" type="text" spellcheck="false" maxlength="160" required>
            </div>
            <div class="field credentials">
              <div>
                <label for="auth-mode" data-i18n="us.authMode"></label>
                <select id="auth-mode" aria-describedby="key-hint key-menu-hint">
                  <option value="manual" data-i18n="us.manual"></option>
                  <option value="environment" data-i18n="us.environment"></option>
                </select>
              </div>
              <div id="scope-field" hidden>
                <label for="env-scope" data-i18n="us.scope"></label>
                <select id="env-scope">
                  <option value="auto" data-i18n="us.scopeAuto"></option>
                  <option value="user" data-i18n="us.scopeUser"></option>
                  <option value="system" data-i18n="us.scopeSystem"></option>
                </select>
              </div>
            </div>
            <div class="field">
              <p id="key-hint" class="hint"></p>
              <p id="key-menu-hint" class="hint"></p>
            </div>
            <div class="actions">
              <button id="save" class="primary" type="submit" data-i18n="us.save"></button>
              <button id="test" class="secondary" type="button"></button>
            </div>
          </form>
          <p id="status" class="status" role="status"></p>
        </section>
      </main>
    </dialog>`;

  const layout = `
    :host { all: initial !important; direction: ltr !important; }
    dialog.fta-us-settings-surface {
      width: min(720px, calc(100% - 24px));
      max-width: none;
      max-height: calc(100dvh - 24px);
      padding: 0;
      margin: auto;
      border: 1px solid var(--divider);
      border-radius: 16px;
      box-shadow: 0 16px 48px #10192d52;
      overflow: auto;
      overscroll-behavior: contain;
    }
    dialog::backdrop { background: #15213b80; }
    .fta-us-settings-surface .settings { margin: 22px auto 16px; }
    .fta-us-settings-surface .page-header { justify-content: space-between; gap: 8px; margin-bottom: 16px; }
    .fta-us-settings-surface h1 { font-size: 24px; }
    #host-hint:empty, .fta-us-settings-surface [hidden] { display: none; }
  `;

  function providerName(provider) {
    return provider === 'deepseek' ? 'DeepSeek' : t('us.' + provider);
  }

  FTA.createUserscriptSettings = function createUserscriptSettings({ testConfiguration }) {
    const host = document.createElement('div');
    host.setAttribute('data-free-text-assistant-settings', '');
    const root = host.attachShadow({ mode: 'closed' });
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(userscriptStyles['options.css'].replaceAll(':root', '.fta-us-settings-surface')
      .replace(/^body\s*\{/m, '.fta-us-settings-surface {') + layout);
    root.adoptedStyleSheets = [sheet];
    root.innerHTML = markup;
    document.documentElement.append(host);

    const dialog = root.querySelector('dialog');
    const field = id => root.getElementById(id);
    const language = field('language');
    const copyFormat = field('copy-format');
    const docking = field('edge-docking');
    const provider = field('provider');
    const baseUrl = field('base-url');
    const model = field('model');
    const authMode = field('auth-mode');
    const envScope = field('env-scope');
    const save = field('save');
    const test = field('test');
    const status = field('status');
    const preferencesStatus = field('preferences-status');
    let configuration;
    let manualBaseUrl;
    let pending;
    let currentStatus = '';
    let preferenceError = false;

    function setStatus(key = '', kind = '') {
      currentStatus = key;
      status.textContent = key ? t(key) : '';
      status.dataset.kind = kind;
    }

    function showError(code = 'unknown') {
      const key = 'error.' + code;
      setStatus(t(key) === key ? 'error.unknown' : key, 'error');
    }

    function refreshPreferences() {
      const values = service.readPreferences();
      language.value = values.language;
      docking.checked = values.edgeDocking;
      copyFormat.value = values.copyFormat;
    }

    function refreshProvider() {
      field('active-provider').textContent = t('us.active', { provider: providerName(configuration.activeProvider) });
      const environment = authMode.value === 'environment';
      field('scope-field').hidden = !environment;
      field('base-hint').hidden = environment;
      baseUrl.readOnly = environment && provider.value !== 'custom';
      if (environment) {
        field('host-hint').textContent = '';
        const name = variableNames[provider.value];
        field('key-hint').textContent = name ? t('us.envVariable', { name }) : t('us.envCustom');
        const pairHint = service.hasPairCode() ? 'us.pairSaved' : 'us.pairHelp';
        field('key-menu-hint').textContent = t(service.credentialsAvailable ? pairHint : 'us.keyUnavailable');
        return;
      }
      const url = parseBaseUrl(baseUrl.value);
      const hostName = service.permissionHint(url);
      const status = service.keyStatus(provider.value, url);
      const keyLabel = status === 'saved' ? 'us.keySaved' : status === 'otherOrigin' ? 'us.keyOther'
        : url?.local ? 'us.keyOptional' : 'us.keyMissing';
      field('key-hint').textContent = t(keyLabel);
      field('key-menu-hint').textContent = t(service.credentialsAvailable ? 'us.keyMenuHelp' : 'us.keyUnavailable');
      field('host-hint').textContent = hostName ? t('us.hostHint', { host: hostName }) : '';
    }

    function fillProvider() {
      const profile = configuration.profiles[provider.value];
      authMode.value = profile.authMode;
      envScope.value = profile.envScope;
      manualBaseUrl = profile.baseUrl;
      baseUrl.value = authMode.value === 'environment' && provider.value !== 'custom'
        ? providers[provider.value].baseUrl : manualBaseUrl;
      model.value = profile.model;
      refreshProvider();
    }

    function updateControls() {
      for (const input of [provider, baseUrl, model, authMode, envScope, save]) input.disabled = Boolean(pending);
      test.textContent = t(pending ? 'us.cancel' : 'us.test');
    }

    function localize() {
      host.lang = FTA.getLanguage();
      for (const element of root.querySelectorAll('[data-i18n]')) element.textContent = t(element.dataset.i18n);
      if (currentStatus) status.textContent = t(currentStatus);
      preferencesStatus.textContent = preferenceError ? t('error.settingsUnavailable') : '';
      refreshProvider();
      updateControls();
    }

    function readDraft() {
      return {
        provider: provider.value, baseUrl: baseUrl.value, model: model.value,
        authMode: authMode.value, envScope: envScope.value
      };
    }

    function cancelTest(announce) {
      if (!pending) return;
      const controller = pending;
      pending = null;
      controller.abort();
      updateControls();
      if (announce) setStatus('error.aiCanceled');
    }

    for (const [name, input] of Object.entries({ language, copyFormat, edgeDocking: docking })) {
      input.addEventListener('change', () => {
        preferenceError = false;
        try {
          service.writePreference(name, input.type === 'checkbox' ? input.checked : input.value);
        } catch {
          preferenceError = true;
          refreshPreferences();
        }
        preferencesStatus.dataset.kind = preferenceError ? 'error' : '';
        preferencesStatus.textContent = preferenceError ? t('error.settingsUnavailable') : '';
      });
    }

    provider.addEventListener('change', () => {
      fillProvider();
      setStatus();
    });
    authMode.addEventListener('change', () => {
      if (provider.value !== 'custom') {
        if (authMode.value === 'environment') {
          manualBaseUrl = baseUrl.value;
          baseUrl.value = providers[provider.value].baseUrl;
        } else {
          baseUrl.value = manualBaseUrl;
        }
      }
      refreshProvider();
      setStatus();
    });
    envScope.addEventListener('change', () => setStatus());
    model.addEventListener('input', () => setStatus());
    baseUrl.addEventListener('input', () => {
      refreshProvider();
      setStatus();
    });
    field('provider-form').addEventListener('submit', event => {
      event.preventDefault();
      if (pending) return;
      try {
        const result = service.saveConfiguration(readDraft());
        if (!result.ok) return showError(result.code);
        configuration = service.publicConfiguration();
        fillProvider();
        setStatus('us.saved', 'success');
      } catch {
        showError('settingsUnavailable');
      }
    });

    test.addEventListener('click', async () => {
      if (pending) return cancelTest(true);
      const controller = new AbortController();
      pending = controller;
      updateControls();
      setStatus('us.testing');
      let result;
      try {
        result = await testConfiguration(readDraft(), controller.signal);
      } catch {
        result = { ok: false, code: 'settingsUnavailable' };
      }
      if (pending !== controller) return;
      pending = null;
      updateControls();
      if (result.ok) setStatus('us.connected', 'success');
      else showError(result.code);
    });

    field('close-settings').addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => cancelTest(false));
    service.watchConfiguration(() => {
      if (!dialog.open) return;
      configuration = service.publicConfiguration();
      refreshProvider();
    });

    return {
      show() {
        if (dialog.open) return;
        configuration = service.publicConfiguration();
        refreshPreferences();
        provider.value = configuration.activeProvider;
        fillProvider();
        setStatus();
        localize();
        dialog.showModal();
      },
      refresh() {
        if (!dialog.open) return;
        refreshPreferences();
        localize();
      },
      credentialsChanged() {
        cancelTest(false);
        if (!dialog.open) return;
        setStatus();
        refreshProvider();
      }
    };
  };

  FTA.registerUserscriptMenus = function registerUserscriptMenus(openSettings, refreshSettings) {
    const prompt = window.prompt.bind(window);
    const confirm = window.confirm.bind(window);
    const alert = window.alert.bind(window);
    let menuIds = [];

    function setKey() {
      const target = service.activeKeyTarget();
      const { provider, origin } = target;
      if (!origin || target.authMode !== 'manual') return alert(t('us.configureFirst'));
      const value = prompt(t('us.keyBound', { provider: providerName(provider), origin }), '');
      if (value === null) return;
      const result = service.saveKey(target, value);
      refreshSettings();
      alert(t(result.ok ? 'us.keySuccess' : 'error.' + result.code));
    }

    function clearKey() {
      const { provider, hasKey } = service.activeKeyTarget();
      if (!hasKey) return alert(t('us.noKey'));
      if (!confirm(t('us.confirmClearKey', { provider: providerName(provider) }))) return;
      service.clearKey(provider);
      refreshSettings();
      alert(t('us.keyCleared'));
    }

    function pair() {
      if (service.activeKeyTarget().authMode !== 'environment') return alert(t('us.configureFirst'));
      const value = prompt(t('us.pairPrompt'), '');
      if (value === null) return;
      const result = service.savePairCode(value);
      refreshSettings();
      alert(t(result.ok ? 'us.pairSaved' : 'error.' + result.code));
    }

    function clearPair() {
      service.clearPairCode();
      refreshSettings();
      alert(t('us.pairCleared'));
    }

    function safely(callback) {
      return () => {
        try {
          callback();
        } catch {
          alert(t('error.settingsUnavailable'));
        }
      };
    }

    function updateMenus() {
      const commands = [['us.settings', openSettings]];
      if (service.credentialsAvailable) {
        if (service.activeKeyTarget().authMode === 'environment') {
          commands.push(['us.pairMenu', pair], ['us.clearPairMenu', clearPair]);
        } else {
          commands.push(['us.setKeyMenu', setKey], ['us.clearKeyMenu', clearKey]);
        }
      }
      menuIds = commands.map(([label, callback], i) => GM_registerMenuCommand(t(label), safely(callback),
        menuIds[i] === undefined ? {} : { id: menuIds[i] }));
    }

    if (service.credentialsAvailable) service.watchConfiguration(updateMenus);
    return updateMenus;
  };
})();
