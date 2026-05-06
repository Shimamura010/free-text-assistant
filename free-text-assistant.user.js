// ==UserScript==
// @name         自由文本助手 - AI 处理版
// @namespace    http://tampermonkey.net/
// @version      2.0.0
// @description  悬浮富文本编辑器 + 钉子模式 + 内置 AI 润色/扩写/摘要
// @author       吴江市场监管青年队
// @match        *://*/*
// @grant        GM_addStyle
// @grant        GM_xmlhttpRequest
// @connect      api.deepseek.com
// @connect      dashscope.aliyuncs.com
// ==/UserScript==

(function() {
    'use strict';

    // ========== 默认 API 服务商配置 ==========
    const API_PROVIDERS = {
        deepseek: {
            name: 'DeepSeek',
            url: 'https://api.deepseek.com/chat/completions',
            model: 'deepseek-chat',
            prompt: (text, action) => {
                const actions = {
                    polish: `请润色以下文本，保持原意不变，使表达更流畅、专业、简洁。只返回润色后的文本，不要加任何解释。\n\n${text}`,
                    expand: `请将以下文本扩写为更详细、更正式的版本，适当补充细节，但保持核心信息不变。只返回扩写后的文本，不要加任何解释。\n\n${text}`,
                    summarize: `请用一段话概括以下文本的核心要点，要求简洁、准确。只返回摘要，不要加任何解释。\n\n${text}`
                };
                return actions[action] || actions.polish;
            }
        },
        qwen: {
            name: '通义千问 (OpenAI兼容)',
            url: 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions',
            model: 'qwen-turbo',
            prompt: (text, action) => {
                // 与DeepSeek相同
                const actions = {
                    polish: `请润色以下文本，保持原意不变，使表达更流畅、专业、简洁。只返回润色后的文本，不要加任何解释。\n\n${text}`,
                    expand: `请将以下文本扩写为更详细、更正式的版本，适当补充细节，但保持核心信息不变。只返回扩写后的文本，不要加任何解释。\n\n${text}`,
                    summarize: `请用一段话概括以下文本的核心要点，要求简洁、准确。只返回摘要，不要加任何解释。\n\n${text}`
                };
                return actions[action] || actions.polish;
            }
        }
    };

    // ========== 全局样式 ==========
    GM_addStyle(`
        /* ---------- 原有悬浮样式 ---------- */
        #floating-btn {
            position: fixed;
            right: 24px;
            bottom: 80px;
            width: 48px;
            height: 48px;
            border-radius: 50%;
            background: #1e293b;
            color: #f1f5f9;
            font-size: 20px;
            border: none;
            cursor: pointer;
            z-index: 99999;
            box-shadow: 0 2px 12px rgba(0,0,0,0.08);
            display: flex;
            align-items: center;
            justify-content: center;
            transition: background 0.15s, box-shadow 0.15s, transform 0.15s;
            line-height: 1;
            user-select: none;
        }
        #floating-btn:hover {
            background: #334155;
            box-shadow: 0 4px 16px rgba(0,0,0,0.12);
            transform: scale(1.05);
        }

        #floating-overlay {
            position: fixed;
            top: 0; left: 0; right: 0; bottom: 0;
            background: rgba(15, 23, 42, 0.3);
            z-index: 99998;
            display: none;
            backdrop-filter: blur(2px);
        }

        #floating-panel {
            position: fixed;
            width: 600px;
            height: 400px;
            background: #ffffff;
            border-radius: 10px;
            box-shadow: 0 12px 40px rgba(0,0,0,0.12), 0 0 0 1px rgba(0,0,0,0.04);
            z-index: 99999;
            display: none;
            flex-direction: column;
            overflow: hidden;
            min-width: 300px;
            min-height: 220px;
        }

        .panel-header {
            height: 42px;
            background: #f8fafc;
            border-bottom: 1px solid #e2e8f0;
            color: #1e293b;
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 0 12px;
            font-size: 14px;
            font-weight: 500;
            cursor: move;
            user-select: none;
            flex-shrink: 0;
        }
        .panel-header .header-title {
            flex: 1;
            margin-left: 4px;
        }
        .panel-header .close-btn,
        .panel-header .pin-btn {
            background: none;
            border: none;
            color: #64748b;
            font-size: 18px;
            cursor: pointer;
            padding: 0 6px;
            line-height: 1;
            border-radius: 4px;
            transition: background 0.15s, color 0.15s;
            display: flex;
            align-items: center;
            justify-content: center;
        }
        .panel-header .close-btn:hover,
        .panel-header .pin-btn:hover {
            background: #e2e8f0;
            color: #0f172a;
        }
        .panel-header .pin-btn.pinned {
            color: #2563eb;
            background: #dbeafe;
        }

        .panel-body {
            flex: 1;
            display: flex;
            flex-direction: column;
            background: #ffffff;
            overflow: hidden;
        }

        /* 工具栏 */
        .rich-toolbar {
            display: flex;
            align-items: center;
            gap: 2px;
            padding: 6px 12px;
            background: #f8fafc;
            border-bottom: 1px solid #e2e8f0;
            flex-shrink: 0;
            flex-wrap: wrap;
        }
        .rich-toolbar button {
            background: transparent;
            border: 1px solid transparent;
            border-radius: 4px;
            padding: 4px 8px;
            font-size: 15px;
            cursor: pointer;
            color: #334155;
            transition: background 0.1s, border-color 0.1s;
            line-height: 1;
            min-width: 28px;
            text-align: center;
            white-space: nowrap;
        }
        .rich-toolbar button:hover {
            background: #e2e8f0;
            border-color: #cbd5e1;
        }
        .rich-toolbar button.active {
            background: #dbeafe;
            border-color: #93c5fd;
            color: #1e40af;
        }
        .rich-toolbar button:disabled {
            opacity: 0.5;
            cursor: not-allowed;
            background: transparent;
            border-color: transparent;
        }
        .rich-toolbar .separator {
            width: 1px;
            height: 20px;
            background: #cbd5e1;
            margin: 0 4px;
        }
        .rich-toolbar .ai-btn {
            color: #2563eb;
            font-weight: 500;
        }

        /* 编辑区 */
        .rich-editor {
            flex: 1;
            padding: 16px 20px;
            overflow-y: auto;
            font-size: 15px;
            line-height: 1.6;
            color: #1e293b;
            outline: none;
            min-height: 0;
        }
        .rich-editor[placeholder]:empty::before {
            content: attr(placeholder);
            color: #94a3b8;
            pointer-events: none;
        }

        .resize-handle {
            position: absolute;
            right: 0;
            bottom: 0;
            width: 18px;
            height: 18px;
            cursor: nwse-resize;
            z-index: 2;
        }
        .resize-handle::after {
            content: '';
            position: absolute;
            right: 4px;
            bottom: 4px;
            width: 10px;
            height: 10px;
            border-right: 2px solid #94a3b8;
            border-bottom: 2px solid #94a3b8;
            transition: border-color 0.15s;
        }
        .resize-handle:hover::after {
            border-color: #475569;
        }

        /* ---------- 设置面板 ---------- */
        #ai-settings-panel {
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            width: 360px;
            background: white;
            border-radius: 10px;
            box-shadow: 0 8px 30px rgba(0,0,0,0.2);
            z-index: 100000;
            display: none;
            flex-direction: column;
            padding: 20px;
        }
        #ai-settings-panel h3 {
            margin-top: 0;
            color: #1e293b;
            font-size: 16px;
        }
        #ai-settings-panel label {
            display: block;
            font-size: 13px;
            color: #475569;
            margin-bottom: 4px;
        }
        #ai-settings-panel select,
        #ai-settings-panel input {
            width: 100%;
            padding: 8px;
            margin-bottom: 12px;
            border: 1px solid #cbd5e1;
            border-radius: 4px;
            font-size: 14px;
            box-sizing: border-box;
        }
        #ai-settings-panel .btn-row {
            display: flex;
            justify-content: flex-end;
            gap: 8px;
        }
        #ai-settings-panel button {
            padding: 6px 16px;
            border-radius: 4px;
            border: 1px solid #cbd5e1;
            background: white;
            cursor: pointer;
            font-size: 13px;
        }
        #ai-settings-panel button.primary {
            background: #2563eb;
            color: white;
            border-color: #2563eb;
        }

        /* ---------- 结果预览弹窗 ---------- */
        #ai-result-dialog {
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            width: 500px;
            max-height: 60vh;
            background: white;
            border-radius: 10px;
            box-shadow: 0 8px 30px rgba(0,0,0,0.2);
            z-index: 100001;
            display: none;
            flex-direction: column;
        }
        #ai-result-dialog .dialog-header {
            padding: 12px 16px;
            border-bottom: 1px solid #e2e8f0;
            font-weight: 500;
            display: flex;
            justify-content: space-between;
        }
        #ai-result-dialog .dialog-body {
            padding: 16px;
            overflow-y: auto;
            white-space: pre-wrap;
            font-size: 14px;
            line-height: 1.6;
            color: #1e293b;
        }
        #ai-result-dialog .dialog-footer {
            padding: 12px 16px;
            border-top: 1px solid #e2e8f0;
            display: flex;
            justify-content: flex-end;
            gap: 8px;
        }
        #ai-result-dialog button {
            padding: 6px 16px;
            border-radius: 4px;
            border: 1px solid #cbd5e1;
            background: white;
            cursor: pointer;
            font-size: 13px;
        }
        #ai-result-dialog button.primary {
            background: #2563eb;
            color: white;
            border-color: #2563eb;
        }
    `);

    // ========== 全局状态 ==========
    let panelVisible = false;
    let isPinned = false;
    let panelLeft = (window.innerWidth - 600) / 2;
    let panelTop = (window.innerHeight - 400) / 2;
    let panelWidth = 600;
    let panelHeight = 400;

    let isDragging = false;
    let dragStartX, dragStartY, startLeft, startTop;
    let isResizing = false;
    let resizeStartX, resizeStartY, startWidth, startHeight;

    // AI 相关
    let apiKey = localStorage.getItem('texthelper_apikey') || '';
    let apiProvider = localStorage.getItem('texthelper_provider') || 'deepseek';

    // ========== 创建 DOM ==========
    const body = document.body;

    // 悬浮按钮
    const btn = document.createElement('div');
    btn.id = 'floating-btn';
    btn.innerHTML = '✎';
    btn.title = '自由文本助手';
    body.appendChild(btn);

    // 遮罩
    const overlay = document.createElement('div');
    overlay.id = 'floating-overlay';
    body.appendChild(overlay);

    // 主面板
    const panel = document.createElement('div');
    panel.id = 'floating-panel';
    panel.innerHTML = `
        <div class="panel-header" id="panel-header">
            <span class="header-title">文本助手</span>
            <button class="pin-btn" id="pin-btn" title="切换钉子模式">📌</button>
            <button class="close-btn" id="panel-close" title="关闭">×</button>
        </div>
        <div class="panel-body">
            <div class="rich-toolbar" id="rich-toolbar">
                <button data-cmd="bold" title="加粗 (Ctrl+B)"><b>B</b></button>
                <button data-cmd="italic" title="斜体 (Ctrl+I)"><i>I</i></button>
                <button data-cmd="underline" title="下划线 (Ctrl+U)"><u>U</u></button>
                <span class="separator"></span>
                <button data-cmd="insertOrderedList" title="有序列表">1.</button>
                <button data-cmd="insertUnorderedList" title="无序列表">•</button>
                <span class="separator"></span>
                <button data-cmd="removeFormat" title="清除格式">⎚</button>
                <span class="separator"></span>
                <button class="ai-btn" id="ai-polish" title="AI润色">润色</button>
                <button class="ai-btn" id="ai-expand" title="AI扩写">扩写</button>
                <button class="ai-btn" id="ai-summarize" title="AI摘要">摘要</button>
                <span class="separator"></span>
                <button id="ai-settings-btn" title="API设置">⚙️</button>
            </div>
            <div class="rich-editor" id="rich-editor" contenteditable="true" placeholder="输入文本，支持自由排版..."></div>
        </div>
        <div class="resize-handle" id="resize-handle"></div>
    `;
    body.appendChild(panel);

    // 设置面板
    const settingsPanel = document.createElement('div');
    settingsPanel.id = 'ai-settings-panel';
    settingsPanel.innerHTML = `
        <h3>AI 接口设置</h3>
        <label>服务商</label>
        <select id="provider-select">
            <option value="deepseek">DeepSeek</option>
            <option value="qwen">通义千问 (OpenAI兼容)</option>
        </select>
        <label>API Key</label>
        <input type="password" id="apikey-input" placeholder="sk-...">
        <div class="btn-row">
            <button id="settings-cancel">取消</button>
            <button class="primary" id="settings-save">保存</button>
        </div>
    `;
    body.appendChild(settingsPanel);

    // 结果预览弹窗
    const resultDialog = document.createElement('div');
    resultDialog.id = 'ai-result-dialog';
    resultDialog.innerHTML = `
        <div class="dialog-header">
            <span>AI 处理结果</span>
            <button id="result-close">×</button>
        </div>
        <div class="dialog-body" id="result-body"></div>
        <div class="dialog-footer">
            <button id="result-replace" class="primary">替换原内容</button>
            <button id="result-append">追加到末尾</button>
            <button id="result-copy">复制结果</button>
        </div>
    `;
    body.appendChild(resultDialog);

    // 元素引用
    const panelHeader = panel.querySelector('#panel-header');
    const closeBtn = panel.querySelector('#panel-close');
    const pinBtn = panel.querySelector('#pin-btn');
    const resizeHandle = panel.querySelector('#resize-handle');
    const editor = panel.querySelector('#rich-editor');
    const toolbar = panel.querySelector('#rich-toolbar');
    const aiPolishBtn = panel.querySelector('#ai-polish');
    const aiExpandBtn = panel.querySelector('#ai-expand');
    const aiSummarizeBtn = panel.querySelector('#ai-summarize');
    const aiSettingsBtn = panel.querySelector('#ai-settings-btn');
    const providerSelect = settingsPanel.querySelector('#provider-select');
    const apikeyInput = settingsPanel.querySelector('#apikey-input');
    const settingsSaveBtn = settingsPanel.querySelector('#settings-save');
    const settingsCancelBtn = settingsPanel.querySelector('#settings-cancel');
    const resultBody = resultDialog.querySelector('#result-body');
    const resultReplaceBtn = resultDialog.querySelector('#result-replace');
    const resultAppendBtn = resultDialog.querySelector('#result-append');
    const resultCopyBtn = resultDialog.querySelector('#result-copy');
    const resultCloseBtn = resultDialog.querySelector('#result-close');

    // ========== 工具函数 ==========
    function execCmd(command, value = null) {
        document.execCommand(command, false, value);
        editor.focus();
        updateToolbarState();
    }

    function updateToolbarState() {
        toolbar.querySelectorAll('button[data-cmd]').forEach(btn => {
            const cmd = btn.dataset.cmd;
            if (cmd === 'removeFormat' || cmd === 'insertOrderedList' || cmd === 'insertUnorderedList') return;
            const state = document.queryCommandState(cmd);
            btn.classList.toggle('active', state);
        });
    }

    function applyPanelLayout() {
        panel.style.left = panelLeft + 'px';
        panel.style.top = panelTop + 'px';
        panel.style.width = panelWidth + 'px';
        panel.style.height = panelHeight + 'px';
    }

    function clampPosition() {
        const maxLeft = window.innerWidth - 100;
        const maxTop = window.innerHeight - 60;
        panelLeft = Math.min(Math.max(panelLeft, -panelWidth + 120), maxLeft);
        panelTop = Math.min(Math.max(panelTop, 0), maxTop);
    }

    function clampSize() {
        panelWidth = Math.min(Math.max(panelWidth, 300), window.innerWidth - 40);
        panelHeight = Math.min(Math.max(panelHeight, 220), window.innerHeight - 80);
    }

    function setPinned(pinned) {
        isPinned = pinned;
        if (isPinned) {
            pinBtn.classList.add('pinned');
            overlay.style.display = 'none';
        } else {
            pinBtn.classList.remove('pinned');
            if (panelVisible) overlay.style.display = 'block';
        }
    }

    // ========== 面板开关 ==========
    function openPanel() {
        clampPosition();
        clampSize();
        applyPanelLayout();
        panel.style.display = 'flex';
        overlay.style.display = isPinned ? 'none' : 'block';
        btn.style.display = 'none';
        panelVisible = true;
        setTimeout(() => editor.focus(), 0);
    }

    function closePanel() {
        panel.style.display = 'none';
        overlay.style.display = 'none';
        btn.style.display = 'flex';
        panelVisible = false;
        isDragging = false;
        isResizing = false;
        setPinned(false);
    }

    // ========== 事件绑定 ==========
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && panelVisible) {
            if (document.activeElement === editor) {
                editor.blur();
            } else {
                closePanel();
            }
        }
    });

    btn.addEventListener('click', openPanel);
    closeBtn.addEventListener('click', closePanel);
    overlay.addEventListener('click', () => { if (!isPinned) closePanel(); });

    toolbar.addEventListener('click', (e) => {
        const btnTarget = e.target.closest('button');
        if (!btnTarget) return;
        const cmd = btnTarget.dataset.cmd;
        if (cmd) execCmd(cmd);
    });

    editor.addEventListener('keyup', updateToolbarState);
    editor.addEventListener('mouseup', updateToolbarState);
    toolbar.addEventListener('mousedown', (e) => e.preventDefault());

    // 拖拽
    panelHeader.addEventListener('mousedown', (e) => {
        if (e.target === closeBtn || e.target === pinBtn) return;
        e.preventDefault();
        isDragging = true;
        dragStartX = e.clientX;
        dragStartY = e.clientY;
        startLeft = panelLeft;
        startTop = panelTop;
        panelHeader.setPointerCapture(e.pointerId || 1);
    });

    document.addEventListener('mousemove', (e) => {
        if (!isDragging) return;
        panelLeft = startLeft + e.clientX - dragStartX;
        panelTop = startTop + e.clientY - dragStartY;
        clampPosition();
        applyPanelLayout();
    });

    document.addEventListener('mouseup', () => {
        if (isDragging) {
            isDragging = false;
            if (panelHeader.hasPointerCapture) panelHeader.releasePointerCapture(1);
        }
    });

    panelHeader.addEventListener('dragstart', (e) => e.preventDefault());

    // 缩放
    resizeHandle.addEventListener('mousedown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        isResizing = true;
        resizeStartX = e.clientX;
        resizeStartY = e.clientY;
        startWidth = panelWidth;
        startHeight = panelHeight;
        resizeHandle.setPointerCapture(e.pointerId || 1);
    });

    document.addEventListener('mousemove', (e) => {
        if (!isResizing) return;
        panelWidth = startWidth + e.clientX - resizeStartX;
        panelHeight = startHeight + e.clientY - resizeStartY;
        clampSize();
        applyPanelLayout();
    });

    document.addEventListener('mouseup', () => {
        if (isResizing) {
            isResizing = false;
            if (resizeHandle.hasPointerCapture) resizeHandle.releasePointerCapture(1);
        }
    });

    window.addEventListener('resize', () => {
        if (panelVisible) {
            clampPosition();
            clampSize();
            applyPanelLayout();
        } else {
            clampPosition();
            clampSize();
        }
    });

    pinBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        setPinned(!isPinned);
    });

    // ========== AI 设置 ==========
    function openSettings() {
        providerSelect.value = apiProvider;
        apikeyInput.value = apiKey;
        settingsPanel.style.display = 'flex';
    }

    function closeSettings() {
        settingsPanel.style.display = 'none';
    }

    function saveSettings() {
        apiProvider = providerSelect.value;
        apiKey = apikeyInput.value.trim();
        localStorage.setItem('texthelper_provider', apiProvider);
        localStorage.setItem('texthelper_apikey', apiKey);
        closeSettings();
        alert('API 设置已保存');
    }

    aiSettingsBtn.addEventListener('click', openSettings);
    settingsCancelBtn.addEventListener('click', closeSettings);
    settingsSaveBtn.addEventListener('click', saveSettings);

    // ========== AI 调用 ==========
    function disableAiButtons(disabled) {
        [aiPolishBtn, aiExpandBtn, aiSummarizeBtn].forEach(b => b.disabled = disabled);
    }

    function callAI(action) {
        const text = editor.innerText.trim();
        if (!text) {
            alert('编辑器没有内容，请先输入文本。');
            return;
        }
        if (!apiKey) {
            alert('请先配置 API Key（点击⚙️按钮）。');
            openSettings();
            return;
        }

        const provider = API_PROVIDERS[apiProvider];
        if (!provider) {
            alert('未知服务商，请重新设置。');
            return;
        }

        const prompt = provider.prompt(text, action);

        disableAiButtons(true);
        // 简单状态提示：按钮文字变“处理中...”
        const btnMap = { polish: aiPolishBtn, expand: aiExpandBtn, summarize: aiSummarizeBtn };
        const btn = btnMap[action];
        if (btn) btn.textContent = '⏳处理中...';

        GM_xmlhttpRequest({
            method: 'POST',
            url: provider.url,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            data: JSON.stringify({
                model: provider.model,
                messages: [
                    { role: 'user', content: prompt }
                ],
                temperature: 0.7,
                max_tokens: 2048
            }),
            onload: function(response) {
                disableAiButtons(false);
                if (btn) btn.textContent = { polish: '✨润色', expand: '📏扩写', summarize: '📝摘要' }[action];

                if (response.status === 200) {
                    try {
                        const data = JSON.parse(response.responseText);
                        const result = data.choices[0].message.content.trim();
                        showResultDialog(result);
                    } catch (e) {
                        alert('解析 AI 返回结果失败，请重试或检查 API 兼容性。');
                    }
                } else {
                    let errMsg = `AI 请求失败 (HTTP ${response.status})`;
                    try {
                        const errData = JSON.parse(response.responseText);
                        if (errData.error && errData.error.message) errMsg += ': ' + errData.error.message;
                    } catch(e) {}
                    alert(errMsg);
                }
            },
            onerror: function(err) {
                disableAiButtons(false);
                if (btn) btn.textContent = { polish: '✨润色', expand: '📏扩写', summarize: '📝摘要' }[action];
                alert('网络错误，无法连接 AI 服务。');
            }
        });
    }

    aiPolishBtn.addEventListener('click', () => callAI('polish'));
    aiExpandBtn.addEventListener('click', () => callAI('expand'));
    aiSummarizeBtn.addEventListener('click', () => callAI('summarize'));

    // ========== 结果展示 ==========
    let lastResult = '';

    function showResultDialog(result) {
        lastResult = result;
        resultBody.textContent = result;
        resultDialog.style.display = 'flex';
    }

    function hideResultDialog() {
        resultDialog.style.display = 'none';
    }

    resultCloseBtn.addEventListener('click', hideResultDialog);
    resultReplaceBtn.addEventListener('click', () => {
        // 替换编辑器全部内容（保留纯文本，如果需要格式可扩展为 HTML）
        editor.innerText = lastResult;
        hideResultDialog();
        editor.focus();
    });
    resultAppendBtn.addEventListener('click', () => {
        editor.innerText += '\n' + lastResult;
        hideResultDialog();
        editor.focus();
    });
    resultCopyBtn.addEventListener('click', () => {
        navigator.clipboard.writeText(lastResult).then(() => {
            alert('结果已复制到剪贴板');
        });
    });
})();
