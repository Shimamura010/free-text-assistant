(() => {
  const { FTA } = globalThis;
  const service = FTA.userscriptService;
  let listener;
  let settings;
  const draft = service.createDraftService();
  const ai = service.createAIService();
  const storageError = { ok: false, code: 'settingsUnavailable' };

  function openSettings() {
    settings ??= FTA.createUserscriptSettings(ai);
    settings.show();
  }

  async function sendMessage(message) {
    try {
      switch (message.type) {
        case 'preferences':
          return { ok: true, ...service.readPreferences() };
        case 'openSettings':
          openSettings();
          return { ok: true };
        case 'draftGet':
        case 'draftSet':
        case 'draftClear':
          return await draft(message);
        case 'aiRun':
        case 'aiCancel':
          return await ai.handleAI(message);
        default:
          return { ok: false, code: 'invalidRequest' };
      }
    } catch {
      return storageError;
    }
  }

  FTA.windowHost = {
    sendMessage,
    listen: callback => { listener = callback; },
    loadCss: name => userscriptStyles[name],
    writeClipboard: text => GM.setClipboard(text, 'text')
  };

  FTA.startUserscript = function startUserscript() {
    try {
      FTA.setLanguage(service.readPreferences().language);
    } catch {
      FTA.setLanguage('auto');
    }
    const updateMenus = FTA.registerUserscriptMenus(openSettings, () => settings?.credentialsChanged());
    updateMenus();
    service.watchPreferences(message => {
      if (message.type === 'languageChanged') {
        const previous = FTA.getLanguage();
        FTA.setLanguage(message.language);
        if (previous !== FTA.getLanguage()) updateMenus();
      }
      listener(message, {}, () => {});
      settings?.refresh();
    });
    listener({ type: 'showLauncher' }, {}, () => {});
    window.addEventListener('pagehide', () => {
      service.clearPageKeys();
      ai.cancel();
      settings?.credentialsChanged();
    });
  };
})();
