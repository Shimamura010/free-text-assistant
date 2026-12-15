(() => {
  const fta = globalThis.FTA;
  if (fta.windowListenerInstalled) return;
  fta.windowListenerInstalled = true;
  const platform = fta.windowHost ?? {
    listen: (callback) => chrome.runtime.onMessage.addListener(callback),
    sendMessage: (message) => chrome.runtime.sendMessage(message),
    async loadCss(name) {
      const response = await fetch(chrome.runtime.getURL(name));
      if (!response.ok) throw new Error('Unable to load extension styles');
      return response.text();
    },
  };

  fta.addMessages({
    zh: {
      'window.title': '自由文本助手',
      'window.open': '打开自由文本助手',
      'window.close': '收起窗口',
      'window.pin': '允许操作当前网页',
      'window.dock': '贴边收起',
      'window.dockTab': '文本助手',
      'window.restore': '展开文本助手',
      'window.move': '拖动标题栏移动窗口，聚焦后也可使用方向键',
      'window.resize': '拖动右下角调整窗口大小，聚焦后也可使用方向键',
      'window.settingsError': '无法打开设置，请重试。',
    },
    en: {
      'window.title': 'Free Text Assistant',
      'window.open': 'Open Free Text Assistant',
      'window.close': 'Hide window',
      'window.pin': 'Allow interaction with the page',
      'window.dock': 'Collapse to the edge',
      'window.dockTab': 'Text assistant',
      'window.restore': 'Expand the text assistant',
      'window.move': 'Drag the title bar to move the window, or use the arrow keys when focused',
      'window.resize': 'Drag the bottom corner to resize the window, or use the arrow keys when focused',
      'window.settingsError': 'Could not open settings. Try again.',
    },
  });

  const t = (key, variables) => fta.t(key, variables);
  const padding = 12;
  const preferredSize = { width: 684, height: 476 };
  const minSize = { width: 344, height: 304 };
  const arrows = 'ArrowUp ArrowDown ArrowLeft ArrowRight';
  let view;
  let languageVersion = 0;
  let dockingVersion = 0;
  let edgeDocking = false;
  let copyVersion = 0;
  let copyFormat = 'plain';
  let action = Promise.resolve();

  platform.listen((message, _sender, respond) => {
    if (message?.type === 'ping') {
      respond({ ok: true });
      return false;
    }
    if (message?.type === 'languageChanged') {
      languageVersion += 1;
      fta.setLanguage(message.language);
      view?.refreshLanguage();
      respond({ ok: true });
      return false;
    }
    if (message?.type === 'dockingChanged') {
      dockingVersion += 1;
      edgeDocking = message.edgeDocking === true;
      view?.refreshDocking();
      respond({ ok: true });
      return false;
    }
    if (message?.type === 'copyFormatChanged') {
      copyVersion += 1;
      copyFormat = message.copyFormat;
      view?.refreshLanguage();
      respond({ ok: true });
      return false;
    }
    if (message?.type !== 'toggle' && message?.type !== 'showLauncher') return false;

    const toggle = action.then(async () => {
      view ??= await createWindow();
      if (message.type === 'toggle') view.toggle();
    });
    action = toggle.catch(() => {});
    toggle.then(
      () => respond({ ok: true }),
      () => respond({ ok: false, error: 'windowUnavailable' }),
    );
    return true;
  });

  async function loadStyles(name) {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(await platform.loadCss(name));
    return sheet;
  }

  function icon(paths) {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"
      stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${paths}</svg>`;
  }

  const noteIcon = icon('<path d="M6 3.75h8.7L19 8.05V19a1.25 1.25 0 0 1-1.25 1.25H6A1.25 1.25 0 0 1 4.75 19V5A1.25 1.25 0 0 1 6 3.75Z"/><path d="M14.25 3.8V8.5H19M8.5 12h6.75m-6.75 4h5"/>');
  const pinIcon = icon('<path d="m14.5 3.5 6 6-2.7.8-3.5 3.5.2 3.05-1.2 1.2-7.35-7.35 1.2-1.2 3.05.2 3.5-3.5zM5 19l4.6-4.6"/>');
  const dockIcon = icon('<path d="M19.5 5v14M4.5 12h11m-4-4 4 4-4 4"/>');
  const restoreIcon = icon('<path d="m10 6 6 6-6 6"/>');
  const closeIcon = icon('<path d="m6 6 12 12M18 6 6 18"/>');
  const resizeIcon = icon('<path d="m9 19 10-10m-4 10 4-4"/>');

  async function createWindow() {
    const startLanguage = languageVersion;
    const startDocking = dockingVersion;
    const startCopy = copyVersion;
    const [windowStyles, editorStyles, preferences] = await Promise.all([
      loadStyles('window.css'),
      loadStyles('editor.css'),
      platform.sendMessage({ type: 'preferences' }).catch(() => null),
    ]);
    if (startLanguage === languageVersion && preferences?.ok) {
      fta.setLanguage(preferences.language);
    }
    if (startDocking === dockingVersion && preferences?.ok) {
      edgeDocking = preferences.edgeDocking === true;
    }
    if (startCopy === copyVersion && preferences?.ok) copyFormat = preferences.copyFormat;

    const host = document.createElement('div');
    host.setAttribute('data-free-text-assistant', '');
    const root = host.attachShadow({ mode: 'closed' });
    root.adoptedStyleSheets = [windowStyles, editorStyles];
    root.innerHTML = `
      <div class="window-stage">
        <button type="button" class="window-launcher" hidden>${noteIcon}</button>
        <div class="window-backdrop" aria-hidden="true" hidden></div>
        <div class="window-dock-guide" aria-hidden="true" hidden></div>
        <button type="button" class="window-edge-tab" hidden>
          ${restoreIcon}<span class="window-edge-label"></span>
        </button>
        <section class="text-window" role="dialog" aria-labelledby="fta-window-title" tabindex="-1" hidden>
          <header class="window-header" tabindex="0" aria-keyshortcuts="${arrows}">
            <span class="window-mark">${noteIcon}</span>
            <h2 id="fta-window-title" class="window-title"></h2>
            <div class="window-controls">
              <button type="button" class="window-button window-pin" aria-pressed="false">${pinIcon}</button>
              <button type="button" class="window-button window-dock" hidden>${dockIcon}</button>
              <button type="button" class="window-button window-close">${closeIcon}</button>
            </div>
          </header>
          <div class="editor-mount"></div>
          <div class="window-toast" role="status" aria-live="polite" aria-atomic="true"></div>
          <div class="window-resize" role="group" tabindex="0" aria-keyshortcuts="${arrows}">${resizeIcon}</div>
        </section>
      </div>`;

    const stage = root.querySelector('.window-stage');
    const launcher = root.querySelector('.window-launcher');
    const backdrop = root.querySelector('.window-backdrop');
    const guide = root.querySelector('.window-dock-guide');
    const edgeTab = root.querySelector('.window-edge-tab');
    const edgeLabel = root.querySelector('.window-edge-label');
    const panel = root.querySelector('.text-window');
    const header = root.querySelector('.window-header');
    const title = root.querySelector('.window-title');
    const pin = root.querySelector('.window-pin');
    const dock = root.querySelector('.window-dock');
    const close = root.querySelector('.window-close');
    const grip = root.querySelector('.window-resize');
    const toast = root.querySelector('.window-toast');
    const viewport = window.visualViewport;
    const geometry = { left: null, top: null, ...preferredSize };
    let shown;
    let bounds;
    let mode = 'hidden';
    let pinned = false;
    let side = 'right';
    let dockTop = 0;
    let operation;
    let resizeFrame = 0;
    let toastTimer;
    let pageFocus = null;
    let editor;

    async function openSettings() {
      try {
        const response = await platform.sendMessage({ type: 'openSettings' });
        if (response?.ok) return response;
      } catch {
        // The extension may have reloaded while this page was open.
      }
      notify(t('window.settingsError'));
      return { ok: false };
    }

    function notify(message) {
      clearTimeout(toastTimer);
      toast.textContent = message;
      toast.dataset.visible = 'true';
      toastTimer = setTimeout(clearNotice, 2600);
    }

    function clearNotice() {
      clearTimeout(toastTimer);
      toast.textContent = '';
      delete toast.dataset.visible;
    }

    function refreshLanguage() {
      const language = fta.getLanguage();
      host.lang = language;
      stage.lang = language;
      title.textContent = t('window.title');
      edgeLabel.textContent = t('window.dockTab');
      [
        [launcher, 'window.open'],
        [pin, 'window.pin'],
        [dock, 'window.dock'],
        [close, 'window.close'],
        [edgeTab, 'window.restore'],
        [header, 'window.move'],
        [grip, 'window.resize'],
      ].forEach(([element, key]) => {
        const label = t(key);
        element.title = label;
        element.setAttribute('aria-label', label);
      });
      editor?.refreshLanguage();
      if (mode === 'docked') layout();
    }

    function clamp(value, low, high) {
      return Math.min(Math.max(value, low), high);
    }

    function layout() {
      const width = viewport?.width || document.documentElement.clientWidth || window.innerWidth;
      const height = viewport?.height || document.documentElement.clientHeight || window.innerHeight;
      const horizontal = Math.min(padding, Math.floor(width / 4));
      const vertical = Math.min(padding, Math.floor(height / 4));
      bounds = {
        left: horizontal,
        top: vertical,
        right: width - horizontal,
        bottom: height - vertical,
      };
      bounds.width = bounds.right - bounds.left;
      bounds.height = bounds.bottom - bounds.top;
      stage.style.left = `${viewport?.offsetLeft ?? 0}px`;
      stage.style.top = `${viewport?.offsetTop ?? 0}px`;
      stage.style.width = `${width}px`;
      stage.style.height = `${height}px`;

      const panelWidth = Math.min(geometry.width, bounds.width);
      const panelHeight = Math.min(geometry.height, bounds.height);
      shown = {
        left: clamp(geometry.left ?? (width - panelWidth) / 2, bounds.left, bounds.right - panelWidth),
        top: clamp(geometry.top ?? (height - panelHeight) / 2, bounds.top, bounds.bottom - panelHeight),
        width: panelWidth,
        height: panelHeight,
      };
      panel.style.left = `${shown.left}px`;
      panel.style.top = `${shown.top}px`;
      panel.style.width = `${shown.width}px`;
      panel.style.height = `${shown.height}px`;

      if (mode === 'docked') {
        const tabHeight = edgeTab.getBoundingClientRect().height;
        const lastTop = Math.max(0, height - tabHeight - vertical);
        edgeTab.style.top = `${clamp(dockTop, Math.min(vertical, lastTop), lastTop)}px`;
      }
    }

    function scheduleLayout() {
      if (resizeFrame) return;
      resizeFrame = requestAnimationFrame(() => {
        resizeFrame = 0;
        layout();
      });
    }

    function rememberPageFocus(element) {
      if (element instanceof Element && element !== host
        && element !== document.body && element !== document.documentElement
        && typeof element.focus === 'function') {
        pageFocus = element;
      }
    }

    function currentPageFocus() {
      let element = document.activeElement;
      while (element?.shadowRoot?.activeElement) element = element.shadowRoot.activeElement;
      return element;
    }

    function restorePageFocus() {
      const current = document.activeElement;
      if (current === host || current === document.body || current === document.documentElement) {
        pageFocus?.isConnected && pageFocus.focus({ preventScroll: true });
      }
    }

    function render() {
      const isOpen = mode === 'panel';
      panel.hidden = !isOpen;
      launcher.hidden = mode !== 'hidden';
      backdrop.hidden = !isOpen || pinned;
      dock.hidden = !edgeDocking;
      edgeTab.hidden = mode !== 'docked';
      edgeTab.dataset.side = side;
      panel.setAttribute('aria-modal', String(isOpen && !pinned));
      pin.setAttribute('aria-pressed', String(pinned));
      layout();
    }

    function refreshDocking() {
      const focused = root.activeElement;
      if (!edgeDocking) {
        if (operation) operation.edge = null;
        guide.hidden = true;
        if (mode === 'docked') mode = 'hidden';
      }
      render();
      if (focused === dock && dock.hidden) panel.focus({ preventScroll: true });
      if (focused === edgeTab && edgeTab.hidden) launcher.focus({ preventScroll: true });
    }

    function show() {
      editor ??= fta.createEditor({
        mount: root.querySelector('.editor-mount'), t, openSettings, notify,
        getCopyFormat: () => copyFormat,
        sendMessage: platform.sendMessage,
        writeClipboard: platform.writeClipboard,
      });
      rememberPageFocus(currentPageFocus());
      mode = 'panel';
      render();
      panel.focus({ preventScroll: true });
      editor.focus();
    }

    function hide(nextMode = 'hidden', nextSide = side) {
      finishOperation();
      editor.suspend();
      clearNotice();
      side = nextSide;
      dockTop = shown.top + 18;
      mode = nextMode;
      render();
      restorePageFocus();
    }

    function toggle() {
      if (mode === 'panel') hide();
      else show();
    }

    function moveTo(left, top) {
      geometry.left = clamp(left, bounds.left, bounds.right - shown.width);
      geometry.top = clamp(top, bounds.top, bounds.bottom - shown.height);
      layout();
    }

    function resizeTo(start, dx, dy, initialGeometry = geometry) {
      geometry.left = start.left;
      geometry.top = start.top;
      const maxWidth = bounds.right - start.left;
      const maxHeight = bounds.bottom - start.top;
      geometry.width = dx
        ? clamp(start.width + dx, Math.min(minSize.width, maxWidth), maxWidth)
        : initialGeometry.width;
      geometry.height = dy
        ? clamp(start.height + dy, Math.min(minSize.height, maxHeight), maxHeight)
        : initialGeometry.height;
      layout();
    }

    function startOperation(event, kind) {
      if (operation || !event.isPrimary || event.button !== 0) return;
      if (kind === 'move' && event.target.closest('button')) return;
      event.preventDefault();
      const target = event.currentTarget;
      target.setPointerCapture(event.pointerId);
      operation = {
        kind,
        target,
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        initial: shown,
        initialGeometry: { ...geometry },
        edge: null,
        moved: false,
      };
      panel.dataset.operation = kind;
    }

    function trackOperation(event) {
      if (operation?.id !== event.pointerId) return;
      const dx = event.clientX - operation.x;
      const dy = event.clientY - operation.y;
      if (!operation.moved && Math.hypot(dx, dy) < 3) return;
      operation.moved = true;

      const start = operation.initial;
      if (operation.kind === 'resize') {
        resizeTo(start, dx, dy, operation.initialGeometry);
        return;
      }
      const left = start.left + dx;
      moveTo(left, start.top + dy);
      if (!edgeDocking) return;
      let edge = null;
      if (dx < -24 && left < bounds.left - 14) edge = 'left';
      if (dx > 24 && left > bounds.right - shown.width + 14) edge = 'right';
      operation.edge = edge;
      guide.hidden = edge === null;
      guide.dataset.side = edge ?? '';
    }

    function finishOperation(event) {
      if (!operation || (event && event.pointerId !== operation.id)) return;
      const { target, id, edge } = operation;
      operation = null;
      delete panel.dataset.operation;
      guide.hidden = true;
      if (target.hasPointerCapture(id)) target.releasePointerCapture(id);
      if (event?.type === 'pointerup' && edge) hide('docked', edge);
    }

    function handleGeometryKey(event) {
      if (event.target !== event.currentTarget || event.ctrlKey || event.altKey || event.metaKey) return;
      const distance = event.shiftKey ? 48 : 16;
      const delta = {
        ArrowLeft: [-distance, 0],
        ArrowRight: [distance, 0],
        ArrowUp: [0, -distance],
        ArrowDown: [0, distance],
      }[event.key];
      if (!delta) return;
      event.preventDefault();
      event.stopPropagation();
      const [dx, dy] = delta;
      if (event.currentTarget === header) {
        moveTo(shown.left + dx, shown.top + dy);
      } else {
        resizeTo(shown, dx, dy);
      }
    }

    function handleWindowKey(event) {
      if (mode !== 'panel' || event.isComposing) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        if (!event.repeat && !editor.handleEscape()) hide();
        return;
      }
      if (pinned || event.key !== 'Tab' || event.ctrlKey || event.altKey || event.metaKey) return;
      const focusOrder = [...panel.querySelectorAll('button, select, textarea, input, a[href], [tabindex], [contenteditable], summary')]
        .filter(element => !element.matches(':disabled') && !element.closest('[inert]')
          && (element.tabIndex >= 0 || (element.isContentEditable && !element.hasAttribute('tabindex')))
          && element.getClientRects().length && getComputedStyle(element).visibility === 'visible');
      if (!focusOrder.length) return;
      const first = focusOrder[0];
      const last = focusOrder.at(-1);
      const focused = root.activeElement;
      if (!focusOrder.includes(focused) || (event.shiftKey ? focused === first : focused === last)) {
        event.preventDefault();
        event.stopPropagation();
        (event.shiftKey ? last : first).focus();
      }
    }

    launcher.addEventListener('click', show);
    edgeTab.addEventListener('click', show);
    for (const control of [launcher, edgeTab, pin, dock, close, backdrop]) {
      control.addEventListener('pointerdown', event => {
        if (event.isPrimary && event.button === 0) event.preventDefault();
      });
    }
    close.addEventListener('click', () => hide());
    backdrop.addEventListener('click', () => hide());
    pin.addEventListener('click', () => {
      pinned = !pinned;
      render();
    });
    dock.addEventListener('click', () => {
      const leftGap = shown.left - bounds.left;
      const rightGap = bounds.right - shown.left - shown.width;
      hide('docked', leftGap < rightGap ? 'left' : 'right');
    });
    header.addEventListener('pointerdown', event => startOperation(event, 'move'));
    grip.addEventListener('pointerdown', event => startOperation(event, 'resize'));
    for (const handle of [header, grip]) {
      handle.addEventListener('pointermove', trackOperation);
      handle.addEventListener('pointerup', finishOperation);
      handle.addEventListener('pointercancel', finishOperation);
      handle.addEventListener('lostpointercapture', finishOperation);
      handle.addEventListener('keydown', handleGeometryKey);
    }
    root.addEventListener('keydown', handleWindowKey, { capture: true });

    refreshLanguage();
    render();
    document.documentElement.append(host);
    document.addEventListener('focusin', event => {
      if (event.target !== host) rememberPageFocus(event.composedPath()[0]);
    }, { capture: true });
    window.addEventListener('resize', scheduleLayout);
    viewport?.addEventListener('resize', scheduleLayout);
    viewport?.addEventListener('scroll', scheduleLayout);

    return { toggle, refreshLanguage, refreshDocking };
  }
})();
