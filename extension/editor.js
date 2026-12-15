(() => {
  'use strict';

  const api = globalThis.FTA ??= {};
  api.addMessages({
    zh: {
      'editor.format': '正文工具栏',
      'editor.bold': '加粗 (Ctrl+B)',
      'editor.italic': '斜体 (Ctrl+I)',
      'editor.underline': '下划线 (Ctrl+U)',
      'editor.ordered': '有序列表',
      'editor.unordered': '无序列表',
      'editor.clear': '清除格式',
      'editor.undo': '撤销',
      'editor.ai': 'AI 处理',
      'editor.scopeSelection': '处理选区',
      'editor.scopeAll': '处理全文',
      'editor.polish': '润色',
      'editor.expand': '扩写',
      'editor.summarize': '摘要',
      'editor.settings': '设置',
      'editor.label': '正文',
      'editor.placeholder': '在这里撰写或粘贴文本…',
      'editor.copyAll': '复制全文',
      'editor.copyPlainHint': '普通换行',
      'editor.copyEscapedBreaks': '\\n',
      'editor.copyBreaks': '<br>',
      'editor.copied': '已复制到剪贴板',
      'editor.copyFailed': '复制失败，请重试。',
      'editor.empty': '请先输入文字。',
      'editor.emptySelection': '选区内没有可处理的文字。',
      'editor.running': 'AI 正在处理…',
      'editor.cancel': '取消',
      'editor.cancelled': '已取消 AI 处理。',
      'editor.preview': 'AI 结果预览',
      'editor.previewReady': 'AI 结果已生成。',
      'editor.replaceAll': '替换全文',
      'editor.replaceSelection': '替换选区',
      'editor.append': '追加到末尾',
      'editor.copyResult': '复制结果',
      'editor.discardResult': '放弃',
      'editor.stale': '正文已修改。可追加或复制此结果。重新处理可替换正文。',
      'editor.applyFailed': '写入失败，请重试或复制结果。',
      'editor.applied': '已写入正文，可撤销。',
      'editor.draftFound': '此页面有一份未恢复的草稿。',
      'editor.restoreDraft': '恢复草稿',
      'editor.discardDraft': '丢弃',
      'editor.draftRestored': '已恢复草稿。',
      'editor.draftDiscarded': '已丢弃草稿。',
      'editor.draftReadFailed': '暂时无法读取草稿。',
      'editor.draftWriteFailed': '暂时无法保存草稿。',
      'editor.draftClearFailed': '暂时无法丢弃草稿，请重试。'
    },
    en: {
      'editor.format': 'Editor toolbar',
      'editor.bold': 'Bold (Ctrl+B)',
      'editor.italic': 'Italic (Ctrl+I)',
      'editor.underline': 'Underline (Ctrl+U)',
      'editor.ordered': 'Ordered list',
      'editor.unordered': 'Bulleted list',
      'editor.clear': 'Clear formatting',
      'editor.undo': 'Undo',
      'editor.ai': 'AI actions',
      'editor.scopeSelection': 'Selection',
      'editor.scopeAll': 'Full text',
      'editor.polish': 'Polish',
      'editor.expand': 'Expand',
      'editor.summarize': 'Summarize',
      'editor.settings': 'Settings',
      'editor.label': 'Editor',
      'editor.placeholder': 'Write or paste text here…',
      'editor.copyAll': 'Copy all',
      'editor.copyPlainHint': 'Regular line break',
      'editor.copyEscapedBreaks': '\\n',
      'editor.copyBreaks': '<br>',
      'editor.copied': 'Copied to the clipboard',
      'editor.copyFailed': 'Copy failed. Try again.',
      'editor.empty': 'Enter some text first.',
      'editor.emptySelection': 'The selection contains no text to process.',
      'editor.running': 'AI is working…',
      'editor.cancel': 'Cancel',
      'editor.cancelled': 'AI request cancelled.',
      'editor.preview': 'AI preview',
      'editor.previewReady': 'The AI result is ready.',
      'editor.replaceAll': 'Replace all',
      'editor.replaceSelection': 'Replace selection',
      'editor.append': 'Append',
      'editor.copyResult': 'Copy result',
      'editor.discardResult': 'Discard',
      'editor.stale': 'The text has changed. You can append or copy this result. Run the action again to replace text.',
      'editor.applyFailed': 'Could not apply the result. Try again or copy it.',
      'editor.applied': 'Result applied. You can undo this change.',
      'editor.draftFound': 'A saved draft is available for this page.',
      'editor.restoreDraft': 'Restore draft',
      'editor.discardDraft': 'Discard',
      'editor.draftRestored': 'Draft restored.',
      'editor.draftDiscarded': 'Draft discarded.',
      'editor.draftReadFailed': 'Could not load the draft.',
      'editor.draftWriteFailed': 'Could not save the draft.',
      'editor.draftClearFailed': 'Could not discard the draft. Try again.'
    }
  });

  const draftTags = new Set(['B', 'STRONG', 'I', 'EM', 'U', 'OL', 'UL', 'LI', 'DIV', 'P', 'BR', 'SPAN']);
  const discardedTags = new Set(['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'TEMPLATE', 'NOSCRIPT']);
  const plainCopy = { hint: 'editor.copyPlainHint' };
  const copyFormats = new Map([
    ['plain', plainCopy],
    ['escaped', { hint: 'editor.copyEscapedBreaks', lineBreak: '\\n' }],
    ['html', { hint: 'editor.copyBreaks', lineBreak: '<br>' }]
  ]);
  const draftStyles = {
    'font-weight': /^(normal|bold|bolder|lighter|[1-9]00)$/,
    'font-style': /^(normal|italic|oblique)$/,
    'text-decoration-line': /^(none|underline)$/,
    'white-space': /^(normal|pre|pre-wrap|break-spaces)$/
  };

  function sanitizeDraft(html) {
    const template = document.createElement('template');
    template.innerHTML = html;
    const clean = document.createDocumentFragment();

    function copyNodes(source, target) {
      for (const node of source.childNodes) {
        if (node.nodeType === Node.TEXT_NODE) {
          target.append(document.createTextNode(node.data));
        } else if (node.nodeType === Node.ELEMENT_NODE && !discardedTags.has(node.tagName)) {
          if (!draftTags.has(node.tagName)) {
            copyNodes(node, target);
            continue;
          }
          const child = document.createElement(node.tagName.toLowerCase());
          for (const [property, allowed] of Object.entries(draftStyles)) {
            const value = node.style.getPropertyValue(property);
            if (allowed.test(value)) child.style.setProperty(property, value);
          }
          if (child.tagName === 'OL') {
            const start = node.getAttribute('start');
            if (/^-?\d{1,9}$/.test(start ?? '')) child.setAttribute('start', start);
            if (node.hasAttribute('reversed')) child.setAttribute('reversed', '');
          }
          copyNodes(node, child);
          target.append(child);
        }
      }
    }

    copyNodes(template.content, clean);
    return clean;
  }

  api.createEditor = function createEditor({
    mount, t, openSettings, notify, getCopyFormat,
    sendMessage = message => chrome.runtime.sendMessage(message), writeClipboard
  }) {
    const root = mount.getRootNode();
    const labels = [];
    const commandButtons = new Map();
    const aiButtons = [];
    let lastRange = null;
    let toolbarRangeAvailable = false;
    let revision = 0;
    let request = null;
    let preview = null;
    let focusRequested = false;
    let draftPhase = 'loading';
    let draftEnabled = false;
    let restoreContent = null;
    let draftTimestamp = 0;
    let pendingDraft = null;
    let draftTimer;
    let draftSaveFailed = false;

    function element(tag, className, parent, attrs = {}) {
      const node = document.createElement(tag);
      node.className = className;
      for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
      parent?.append(node);
      return node;
    }

    function localize(node, key, attr) {
      labels.push({ node, key, attr });
    }

    function button(parent, key, { glyph, className = '', action, toggle = false } = {}) {
      const node = element('button', `fta-ed-button ${className}`.trim(), parent, { type: 'button' });
      if (glyph !== undefined) {
        node.textContent = glyph;
        localize(node, key, 'aria-label');
        localize(node, key, 'title');
      } else {
        localize(node, key);
      }
      if (toggle) node.setAttribute('aria-pressed', 'false');
      if (action) node.addEventListener('click', action);
      return node;
    }

    const wrapper = element('div', 'fta-ed', mount);
    const toolbar = element('div', 'fta-ed-toolbar', wrapper, { role: 'group' });
    localize(toolbar, 'editor.format', 'aria-label');
    const formatting = element('div', 'fta-ed-tools', toolbar);
    const formats = [
      ['bold', 'bold', 'B', 'fta-ed-bold'],
      ['italic', 'italic', 'I', 'fta-ed-italic'],
      ['underline', 'underline', 'U', 'fta-ed-underline'],
      ['insertOrderedList', 'ordered', '⒈', 'fta-ed-list'],
      ['insertUnorderedList', 'unordered', '☷', 'fta-ed-list'],
      ['removeFormat', 'clear', 'Tₓ', 'fta-ed-clear'],
      ['undo', 'undo', '↶', 'fta-ed-undo']
    ];
    for (const [command, key, glyph, className] of formats) {
      commandButtons.set(command, button(formatting, `editor.${key}`, {
        glyph,
        className,
        action: () => format(command),
        toggle: command !== 'removeFormat' && command !== 'undo'
      }));
    }
    const aiActions = element('div', 'fta-ed-tools fta-ed-ai-tools', toolbar, { role: 'group' });
    localize(aiActions, 'editor.ai', 'aria-label');
    for (const action of ['polish', 'expand', 'summarize']) {
      aiButtons.push(button(aiActions, `editor.${action}`, { className: 'fta-ed-ai-button', action: () => runAI(action) }));
    }
    const scopeLabel = element('span', 'fta-ed-scope', aiActions, { 'aria-live': 'polite' });
    button(toolbar, 'editor.settings', { className: 'fta-ed-settings', action: openSettings });

    const draftBar = element('div', 'fta-ed-draft', wrapper);
    draftBar.hidden = true;
    localize(element('span', '', draftBar), 'editor.draftFound');
    const restoreButton = button(draftBar, 'editor.restoreDraft', { className: 'fta-ed-primary', action: restoreDraft });
    const discardDraftButton = button(draftBar, 'editor.discardDraft', { action: discardDraft });

    const surface = element('div', 'fta-ed-surface', wrapper);
    const editor = element('div', 'fta-ed-input', surface, {
      contenteditable: 'false', role: 'textbox', 'aria-multiline': 'true', dir: 'auto', spellcheck: 'true'
    });
    localize(editor, 'editor.label', 'aria-label');
    localize(editor, 'editor.placeholder', 'data-placeholder');

    const busyBar = element('div', 'fta-ed-busy', wrapper);
    busyBar.hidden = true;
    const busyText = element('span', '', busyBar, { role: 'status' });
    localize(busyText, 'editor.running');
    button(busyBar, 'editor.cancel', { action: () => cancelAI(true) });

    const previewBox = element('section', 'fta-ed-preview', wrapper);
    previewBox.hidden = true;
    localize(previewBox, 'editor.preview', 'aria-label');
    const previewHeader = element('div', 'fta-ed-preview-header', previewBox);
    localize(element('h3', '', previewHeader), 'editor.preview');
    const staleText = element('p', 'fta-ed-stale', previewBox, { role: 'status' });
    staleText.hidden = true;
    localize(staleText, 'editor.stale');
    const previewText = element('div', 'fta-ed-preview-text', previewBox, { tabindex: '0', dir: 'auto' });
    const previewActions = element('div', 'fta-ed-preview-actions', previewBox);
    const replaceButton = button(previewActions, 'editor.replaceAll', {
      className: 'fta-ed-primary', action: () => applyResult('replace')
    });
    button(previewActions, 'editor.append', { action: () => applyResult('append') });
    button(previewActions, 'editor.copyResult', { action: () => copyText(preview?.text ?? '') });
    button(previewActions, 'editor.discardResult', { action: () => closePreview(true) });

    const footer = element('div', 'fta-ed-footer', wrapper);
    const copyAllButton = button(footer, 'editor.copyAll', {
      className: 'fta-ed-copy-all', action: copyDocument
    });
    localize(copyAllButton, 'editor.copyAll', 'aria-label');

    function activeElement() {
      return root.activeElement;
    }

    function selection() {
      return root.getSelection?.() ?? document.getSelection();
    }

    function inEditor(range) {
      return range && editor.contains(range.startContainer) && editor.contains(range.endContainer);
    }

    function currentEditorRange() {
      const selected = selection();
      const range = selected?.rangeCount ? selected.getRangeAt(0) : null;
      return inEditor(range) ? range.cloneRange() : null;
    }

    function rememberRange() {
      if (activeElement() !== editor) return;
      const range = currentEditorRange();
      if (range) lastRange = range;
    }

    function actionRange() {
      if (activeElement() === editor) return currentEditorRange();
      if (toolbarRangeAvailable && activeElement() && inEditor(lastRange)) {
        const selected = selection();
        if (selected?.rangeCount && !selected.isCollapsed) return currentEditorRange();
        return lastRange.cloneRange();
      }
      return null;
    }

    function endRange() {
      const range = document.createRange();
      range.selectNodeContents(editor);
      range.collapse(false);
      return range;
    }

    function placeRange(range) {
      editor.focus({ preventScroll: true });
      const selected = selection();
      selected.removeAllRanges();
      selected.addRange(range);
      rememberRange();
    }

    function focus() {
      focusRequested = true;
      if (draftPhase === 'ready') placeRange(inEditor(lastRange) ? lastRange : endRange());
      if (draftPhase === 'choice') restoreButton.focus({ preventScroll: true });
    }

    function updateToolbar() {
      const ready = draftPhase === 'ready';
      for (const [command, node] of commandButtons) {
        node.disabled = !ready;
        if (node.hasAttribute('aria-pressed')) {
          node.setAttribute('aria-pressed', String(Boolean(activeElement() === editor && document.queryCommandState(command))));
        }
      }
      for (const node of aiButtons) node.disabled = !ready || Boolean(request);
      copyAllButton.disabled = !ready;
      const range = request ? request.range : actionRange();
      const scope = t(range && !range.collapsed ? 'editor.scopeSelection' : 'editor.scopeAll');
      if (scopeLabel.textContent !== scope) scopeLabel.textContent = scope;
    }

    function stale(result) {
      return result.revision !== revision || result.html !== editor.innerHTML;
    }

    function render() {
      draftBar.hidden = draftPhase !== 'choice' && draftPhase !== 'clearing';
      restoreButton.disabled = discardDraftButton.disabled = draftPhase === 'clearing';
      const editable = draftPhase === 'ready' ? 'true' : 'false';
      if (editor.contentEditable !== editable) editor.contentEditable = editable;
      editor.setAttribute('aria-disabled', String(draftPhase !== 'ready'));
      editor.toggleAttribute('data-empty', !editor.textContent && !editor.querySelector('ol, ul, div, p'));
      busyBar.hidden = !request;
      previewBox.hidden = !preview;
      if (preview) {
        if (previewText.textContent !== preview.text) previewText.textContent = preview.text;
        replaceButton.textContent = t(preview.range ? 'editor.replaceSelection' : 'editor.replaceAll');
        const expired = stale(preview);
        replaceButton.disabled = expired;
        staleText.hidden = !expired;
      }
      updateToolbar();
    }

    function refreshLanguage() {
      for (const { node, key, attr } of labels) {
        const value = t(key);
        if (attr) node.setAttribute(attr, value);
        else node.textContent = value;
      }
      copyAllButton.title = t(currentCopyFormat().hint);
      render();
    }

    function markChanged() {
      revision += 1;
      rememberRange();
      scheduleDraft();
      render();
    }

    function editingCommand(command, value = null) {
      const before = editor.innerHTML;
      const previousRevision = revision;
      const worked = document.execCommand(command, false, value);
      if (revision === previousRevision && editor.innerHTML !== before) markChanged();
      rememberRange();
      updateToolbar();
      return worked || editor.innerHTML !== before;
    }

    function format(command) {
      if (draftPhase !== 'ready') return;
      placeRange(actionRange() ?? endRange());
      editingCommand(command);
    }

    async function copyText(text) {
      if (!text.trim()) {
        notify(t('editor.empty'));
        return;
      }
      if (typeof writeClipboard === 'function') {
        try {
          await writeClipboard(text);
          notify(t('editor.copied'));
          return;
        } catch {
          // Try the browser clipboard when the injected writer fails.
        }
      }
      try {
        await navigator.clipboard.writeText(text);
      } catch {
        const priorFocus = activeElement();
        const range = actionRange();
        const temp = element('textarea', 'fta-ed-clipboard', wrapper, { 'aria-hidden': 'true', tabindex: '-1' });
        temp.value = text;
        temp.focus({ preventScroll: true });
        temp.select();
        let success = false;
        try {
          success = document.execCommand('copy');
        } catch {
          success = false;
        } finally {
          temp.remove();
          if (priorFocus === editor && range) placeRange(range);
          else priorFocus?.focus({ preventScroll: true });
        }
        if (!success) {
          notify(t('editor.copyFailed'));
          return;
        }
      }
      notify(t('editor.copied'));
    }

    function currentCopyFormat() {
      const format = typeof getCopyFormat === 'function' ? getCopyFormat() : null;
      return copyFormats.get(format) ?? plainCopy;
    }

    function copyDocument() {
      const text = editor.innerText;
      const { lineBreak } = currentCopyFormat();
      void copyText(lineBreak ? text.replace(/\r\n?|\n/g, lineBreak) : text);
    }

    async function send(message) {
      try {
        return await sendMessage(message);
      } catch {
        return { ok: false, code: 'aiNetwork' };
      }
    }

    async function runAI(action) {
      if (request || draftPhase !== 'ready') return;
      const candidate = actionRange();
      const range = candidate && !candidate.collapsed ? candidate : null;
      if (range) placeRange(range);
      const text = (range ? selection().toString() : editor.innerText).trim();
      if (!text) {
        notify(t(range ? 'editor.emptySelection' : 'editor.empty'));
        return;
      }
      const id = globalThis.crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const operation = { id, range, revision, html: editor.innerHTML };
      request = operation;
      preview = null;
      render();
      const result = await send({ type: 'aiRun', id, action, text });
      if (request !== operation) return;
      request = null;
      if (result?.ok && typeof result.text === 'string' && result.text.trim()) {
        preview = { ...operation, text: result.text };
        render();
        notify(t('editor.previewReady'));
        return;
      }
      render();
      const error = `error.${result?.code ?? 'unknown'}`;
      const message = t(error);
      notify(message === error ? t('error.unknown') : message);
    }

    function cancelAI(announce) {
      if (!request) return false;
      const { id } = request;
      request = null;
      render();
      void send({ type: 'aiCancel', id });
      if (announce) {
        focus();
        notify(t('editor.cancelled'));
      }
      return true;
    }

    function closePreview(returnFocus) {
      if (!preview) return false;
      preview = null;
      render();
      if (returnFocus) focus();
      return true;
    }

    function applyResult(mode) {
      const result = preview;
      if (!result || (mode === 'replace' && stale(result))) return;
      const range = mode === 'append' ? endRange() : result.range ?? document.createRange();
      if (mode === 'replace' && !result.range) range.selectNodeContents(editor);
      if (!inEditor(range)) return;
      const separator = mode === 'append' && editor.textContent ? '\n' : '';
      placeRange(range);
      preview = null;
      if (editingCommand('insertText', separator + result.text)) {
        render();
        notify(t('editor.applied'));
      } else {
        preview = result;
        render();
        notify(t('editor.applyFailed'));
      }
    }

    function nextTimestamp() {
      draftTimestamp = Math.max(Date.now(), draftTimestamp + 1);
      return draftTimestamp;
    }

    function scheduleDraft() {
      if (!draftEnabled) return;
      const updatedAt = nextTimestamp();
      pendingDraft = editor.textContent
        ? { type: 'draftSet', draft: { html: editor.innerHTML, updatedAt } }
        : { type: 'draftClear', updatedAt };
      clearTimeout(draftTimer);
      draftTimer = setTimeout(flushDraft, 240);
    }

    function flushDraft() {
      clearTimeout(draftTimer);
      if (!pendingDraft) return;
      const snapshot = pendingDraft;
      pendingDraft = null;
      void send(snapshot).then(result => {
        if (result?.ok) {
          draftSaveFailed = false;
          return;
        }
        const timestamp = snapshot.draft?.updatedAt ?? snapshot.updatedAt;
        if (timestamp !== draftTimestamp) return;
        pendingDraft = snapshot;
        if (!draftSaveFailed) notify(t('editor.draftWriteFailed'));
        draftSaveFailed = true;
      });
    }

    async function loadDraft() {
      const result = await send({ type: 'draftGet' });
      draftEnabled = Boolean(result?.ok);
      draftPhase = 'ready';
      if (typeof result?.draft?.html === 'string') {
        try {
          const content = sanitizeDraft(result.draft.html);
          if (content.textContent) {
            restoreContent = content;
            draftTimestamp = Number(result.draft.updatedAt) || 0;
            draftPhase = 'choice';
          }
        } catch {
          draftEnabled = false;
        }
      }
      render();
      if (focusRequested) focus();
      if (!draftEnabled) notify(t('editor.draftReadFailed'));
    }

    function restoreDraft() {
      if (draftPhase !== 'choice' || !restoreContent) return;
      editor.replaceChildren(restoreContent);
      restoreContent = null;
      draftPhase = 'ready';
      render();
      focus();
      notify(t('editor.draftRestored'));
    }

    async function discardDraft() {
      if (draftPhase !== 'choice') return;
      draftPhase = 'clearing';
      render();
      const result = await send({ type: 'draftClear', updatedAt: nextTimestamp() });
      draftPhase = result?.ok ? 'ready' : 'choice';
      if (result?.ok) restoreContent = null;
      render();
      if (focusRequested) focus();
      notify(t(result?.ok ? 'editor.draftDiscarded' : 'editor.draftClearFailed'));
    }

    function suspend() {
      rememberRange();
      focusRequested = false;
      flushDraft();
      cancelAI(false);
    }

    function handleEscape() {
      return cancelAI(true) || closePreview(true);
    }

    toolbar.addEventListener('mousedown', event => {
      if (event.button === 0 && event.target.closest('button') && activeElement() === editor) event.preventDefault();
    });
    editor.addEventListener('input', markChanged);
    root.addEventListener('focusin', event => {
      if (event.target === editor) toolbarRangeAvailable = true;
      updateToolbar();
    });
    root.addEventListener('focusout', event => {
      if (event.relatedTarget?.getRootNode() !== root) {
        toolbarRangeAvailable = false;
        queueMicrotask(updateToolbar);
      }
    });
    editor.addEventListener('paste', event => {
      event.preventDefault();
      const text = event.clipboardData?.getData('text/plain');
      if (text) editingCommand('insertText', text);
    });
    editor.addEventListener('drop', event => event.preventDefault());
    document.addEventListener('selectionchange', () => {
      if (!activeElement()) return;
      rememberRange();
      updateToolbar();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') flushDraft();
    });
    window.addEventListener('pagehide', flushDraft);

    refreshLanguage();
    void loadDraft();
    return { focus, suspend, handleEscape, refreshLanguage };
  };
})();
