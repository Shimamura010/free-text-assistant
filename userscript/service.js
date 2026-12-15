(() => {
  const { FTA, FTAAI } = globalThis;
  const core = FTAAI.core;
  const { providers, parseBaseUrl, parseDraft, parseApiKey } = core;
  const credentialsAvailable = GM_info.sandboxMode === 'dom';
  // Tampermonkey's raw fallback can mirror persistent GM values through the page.
  const pageKeys = new Map();
  let pagePairCode = '';
  const knownHosts = new Set(['api.deepseek.com', 'dashscope.aliyuncs.com', 'localhost', '127.0.0.1']);
  const preferenceTypes = {
    language: 'languageChanged',
    edgeDocking: 'dockingChanged',
    copyFormat: 'copyFormatChanged'
  };
  const prefKey = name => 'fta.preferences.' + name;
  const profileKey = provider => 'fta.ai.profile.' + provider;
  const activeKey = 'fta.ai.activeProvider';
  const preferences = {
    language: value => value === 'zh' || value === 'en' ? value : 'auto',
    edgeDocking: value => value === true,
    copyFormat: value => value === 'escaped' || value === 'html' ? value : 'plain'
  };
  const failure = code => ({ ok: false, code });

  function readPreferences() {
    return Object.fromEntries(Object.entries(preferences).map(([name, normalize]) => [name, normalize(GM_getValue(prefKey(name)))]));
  }

  function writePreference(name, value) {
    GM_setValue(prefKey(name), preferences[name](value));
  }

  function watchPreferences(callback) {
    for (const [name, type] of Object.entries(preferenceTypes)) {
      GM_addValueChangeListener(prefKey(name), (_key, _previous, value) => {
        callback({ type, [name]: preferences[name](value) });
      });
    }
  }

  function readConfiguration() {
    const profiles = {};
    for (const provider of Object.keys(providers)) {
      const profile = GM_getValue(profileKey(provider));
      profiles[provider] = {
        baseUrl: profile?.baseUrl,
        model: profile?.model,
        authMode: profile?.authMode,
        envScope: profile?.envScope
      };
    }
    return core.readSettingsValue({ activeProvider: GM_getValue(activeKey), profiles });
  }

  function publicConfiguration() {
    return core.publicSettings(readConfiguration(), readPreferences().language);
  }

  function watchConfiguration(callback) {
    const keys = [activeKey, ...Object.keys(providers).map(profileKey)];
    for (const key of keys) GM_addValueChangeListener(key, callback);
  }

  function saveConfiguration(data) {
    const draft = parseDraft({ ...data, apiKey: '', pairCode: '' });
    if (!draft.ok) return draft;
    const { provider, url, model, authMode, envScope } = draft;
    GM_setValue(profileKey(provider), { baseUrl: url.baseUrl, model, authMode, envScope });
    GM_setValue(activeKey, provider);
    return { ok: true };
  }

  function permissionHint(url) {
    if (!url) return '';
    const host = new URL(url.origin).hostname;
    return knownHosts.has(host) ? '' : host;
  }

  function activeKeyTarget() {
    const settings = readConfiguration();
    const provider = settings.activeProvider;
    const profile = settings.profiles[provider];
    const url = parseBaseUrl(profile.baseUrl);
    return { provider, origin: url?.origin, hasKey: pageKeys.has(provider), authMode: profile.authMode };
  }

  function keyStatus(provider, url) {
    if (!credentialsAvailable) return 'unavailable';
    const secret = pageKeys.get(provider);
    if (!secret) return 'missing';
    return secret.keyOrigin === url?.origin ? 'saved' : 'otherOrigin';
  }

  function keyFor(provider, url) {
    if (!credentialsAvailable) return '';
    const secret = pageKeys.get(provider);
    return secret?.keyOrigin === url.origin ? secret.apiKey : '';
  }

  function saveKey({ provider, origin }, value) {
    if (!credentialsAvailable) return failure('aiIsolation');
    const apiKey = parseApiKey(value);
    if (!origin || !apiKey) return failure('invalidKey');
    pageKeys.set(provider, { apiKey, keyOrigin: origin });
    return { ok: true };
  }

  function clearKey(provider) {
    pageKeys.delete(provider);
  }

  function savePairCode(value) {
    if (!credentialsAvailable) return failure('aiIsolation');
    const code = core.parsePairCode(value);
    if (!code) return failure('envPairing');
    pagePairCode = code;
    return { ok: true };
  }

  function clearPairCode() {
    pagePairCode = '';
  }

  function clearPageKeys() {
    pageKeys.clear();
    clearPairCode();
  }

  function createDraftService() {
    let pageKey;
    let tab;
    let loading;
    let clearedAt = 0;
    let writes = Promise.resolve();

    function getKey() {
      if (pageKey) return pageKey;
      const url = new URL(location.href);
      url.hash = '';
      pageKey = url.href;
      return pageKey;
    }

    function loadTab() {
      return GM.getTab().then(value => { tab = value ?? {}; });
    }

    async function access(message) {
      const key = getKey();
      if (!tab) await (loading ??= loadTab().finally(() => { loading = null; }));
      const drafts = tab.freeTextAssistantDrafts ?? {};
      const draft = drafts[key] ?? null;
      if (message.type === 'draftGet') return { ok: true, draft };
      const clear = message.type === 'draftClear';
      const updatedAt = clear ? message.updatedAt : message.draft?.updatedAt;
      if (!Number.isFinite(updatedAt) || (!clear && typeof message.draft?.html !== 'string')) {
        return failure('invalidRequest');
      }
      if (updatedAt < Math.max(draft?.updatedAt || 0, clearedAt)) return { ok: true };
      const next = { ...drafts };
      if (clear) {
        delete next[key];
      } else {
        next[key] = { html: message.draft.html, updatedAt };
      }
      const state = { ...tab, freeTextAssistantDrafts: next };
      await GM.saveTab(state);
      tab = state;
      if (clear) clearedAt = updatedAt;
      return { ok: true };
    }

    window.addEventListener('pageshow', event => {
      if (event.persisted && tab) {
        const operation = writes.then(loadTab);
        writes = operation.catch(() => { tab = null; });
      }
    });

    return message => {
      const operation = writes.then(() => access(message));
      writes = operation.catch(() => {});
      return operation;
    };
  }

  function complete(profile, messages, signal, isTest = false) {
    const useEnvironment = profile.authMode === 'environment';
    if (!credentialsAvailable && (useEnvironment || !profile.url.local)) return Promise.resolve(failure('aiIsolation'));
    const route = core.routeRequest({
      ...profile, messages, isTest,
      apiKey: useEnvironment ? '' : keyFor(profile.provider, profile.url),
      pairCode: useEnvironment ? pagePairCode : ''
    });
    if (!route.ok) return Promise.resolve(route);
    const { url, apiKey, body, environment } = route;
    const networkFailure = environment ? 'envUnavailable' : 'aiNetwork';
    if (signal.aborted) return Promise.resolve(failure('aiCanceled'));
    const version = /^(\d+)\./.exec(GM_info.version ?? '');
    if (!version || Number(version[1]) < 5) return Promise.resolve(failure('aiManagerUpdate'));

    return new Promise(resolve => {
      let settled = false;
      let request;
      function finish(result, abort = false) {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        signal.removeEventListener('abort', cancel);
        resolve(result);
        if (abort) request?.abort();
      }
      const cancel = () => finish(failure('aiCanceled'), true);
      const timer = setTimeout(() => finish(failure('aiTimeout'), true), core.TIMEOUT_MS);
      signal.addEventListener('abort', cancel, { once: true });
      const headers = { 'Content-Type': 'application/json' };
      if (apiKey) headers.Authorization = 'Bearer ' + apiKey;
      try {
        request = GM_xmlhttpRequest({
          method: 'POST',
          url: url.endpoint,
          headers,
          data: JSON.stringify(body),
          anonymous: true,
          nocache: true,
          redirect: 'manual',
          onload(response) {
            const redirected = (response.finalUrl && response.finalUrl !== url.endpoint) || (!environment && response.status === 0);
            finish(core.responseFailure(response.status, redirected, environment) ?? core.parseCompletion(response.responseText, apiKey));
          },
          onprogress(response) {
            if (response.loaded > core.RESPONSE_LIMIT) finish(failure('aiTruncated'), true);
          },
          onerror(response) {
            const details = String(response?.error?.message ?? response?.error ?? response?.statusText ?? '');
            const denied = /denied|not permitted|not allow|@connect|permission|whitelist/i.test(details);
            finish(failure(denied ? 'aiPermission' : networkFailure));
          },
          ontimeout: () => finish(failure('aiTimeout'), true),
          onabort: () => finish(failure('aiCanceled'))
        });
      } catch {
        finish(failure(networkFailure));
      }
    });
  }

  function createAIService() {
    let running;
    function testConfiguration(data, signal) {
      const draft = parseDraft({ ...data, apiKey: '', pairCode: '' });
      if (!draft.ok) return Promise.resolve(draft);
      return complete(draft, core.testMessages, signal, true).then(result => result.ok ? { ok: true } : result);
    }

    async function handleAI(message) {
      if (message.type === 'aiCancel') {
        if (running?.id === message.id) running.controller.abort();
        return { ok: true };
      }
      const { id, action, text } = message;
      if (typeof text !== 'string' || !text.trim()) return failure('invalidRequest');
      if (text.length > core.INPUT_LIMIT) return failure('aiInputTooLong');
      const messages = core.makeMessages(action, text);
      if (!messages) return failure('invalidRequest');
      const { activeProvider, profiles } = readConfiguration();
      const profile = profiles[activeProvider];
      const url = parseBaseUrl(profile.baseUrl);
      if (!url || !profile.model) return failure('aiNotConfigured');
      running?.controller.abort();
      const operation = { id, controller: new AbortController() };
      running = operation;
      try {
        return await complete({ ...profile, provider: activeProvider, url }, messages, operation.controller.signal);
      } finally {
        if (running === operation) running = null;
      }
    }

    return { handleAI, testConfiguration, cancel: () => running?.controller.abort() };
  }

  FTA.userscriptService = {
    readPreferences, writePreference, watchPreferences, publicConfiguration, watchConfiguration,
    saveConfiguration, permissionHint, credentialsAvailable, activeKeyTarget, keyStatus, saveKey, clearKey,
    savePairCode, clearPairCode, hasPairCode: () => Boolean(pagePairCode), clearPageKeys,
    createDraftService, createAIService
  };
})();
