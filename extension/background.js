importScripts("ai-service.js");

const trustedStorage = FTAAI.secureStorage();
const contentFiles = ["i18n.js", "editor.js", "window.js"];
const tabQueues = new Map();
let draftQueue = Promise.resolve();

function queueDraft(operation) {
  const pending = draftQueue.then(operation);
  draftQueue = pending.catch(() => {});
  return pending;
}

function pageSender(sender) {
  return sender.id === chrome.runtime.id && Number.isInteger(sender.tab?.id) &&
    sender.frameId === 0 && /^https?:\/\//i.test(sender.url || "");
}

async function draftRecordKey(url) {
  const page = new URL(url);
  page.hash = "";
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(page.href));
  return "draft." + Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

// A tab keeps its own copy. Closed tabs leave recoverable drafts for the same URL.
// Session ownership disappears on browser exit. The drafts themselves live on disk.
async function accessDraft(message, sender) {
  const tabKey = "draftOwner." + sender.tab.id;
  const session = await chrome.storage.session.get(null);
  let owner = session[tabKey];
  if (!owner) {
    owner = crypto.randomUUID();
    await chrome.storage.session.set({ [tabKey]: owner });
  }
  const key = await draftRecordKey(sender.url);
  const records = (await chrome.storage.local.get(key))[key] || {};
  if (message.type === "draftGet") {
    if (!records[owner]) {
      const active = new Set(Object.entries(session)
        .filter(([entry]) => entry.startsWith("draftOwner.")).map(([, value]) => value));
      const previous = Object.entries(records)
        .filter(([id]) => !active.has(id)).sort((a, b) => b[1].updatedAt - a[1].updatedAt)[0];
      if (previous) {
        records[owner] = previous[1];
        delete records[previous[0]];
        await chrome.storage.local.set({ [key]: records });
      }
    }
    return { ok: true, draft: records[owner] || null };
  }
  const clearing = message.type === "draftClear";
  const updatedAt = clearing ? (message.updatedAt ?? Date.now()) : message.draft?.updatedAt;
  if (!Number.isFinite(updatedAt) || (!clearing && typeof message.draft?.html !== "string")) {
    return { ok: false, code: "invalidRequest" };
  }
  const clearedKey = "draftCleared." + owner + "." + key;
  if (updatedAt < Math.max(records[owner]?.updatedAt || 0, session[clearedKey] || 0)) return { ok: true };
  if (clearing) {
    delete records[owner];
    await chrome.storage.session.set({ [clearedKey]: updatedAt });
  } else {
    records[owner] = { html: message.draft.html, updatedAt };
  }
  if (Object.keys(records).length) await chrome.storage.local.set({ [key]: records });
  else await chrome.storage.local.remove(key);
  return { ok: true };
}

chrome.tabs.onRemoved.addListener((tabId) => {
  void queueDraft(async () => {
    const key = "draftOwner." + tabId;
    const data = await chrome.storage.session.get(null);
    const markers = Object.keys(data).filter((name) => name.startsWith("draftCleared." + data[key] + "."));
    await chrome.storage.session.remove([key, ...markers]);
  }).catch(() => {});
});

async function sendToPage(tabId, type) {
  return chrome.tabs.sendMessage(tabId, { type }, { frameId: 0 });
}

async function toggleEditor(tabId) {
  try {
    const ready = await sendToPage(tabId, "ping").catch(() => null);
    if (!ready?.ok) {
      await chrome.scripting.executeScript({ target: { tabId }, files: contentFiles });
    }
    const result = await sendToPage(tabId, "toggle");
    if (!result?.ok) throw new Error("Editor unavailable");
    await chrome.action.setBadgeText({ tabId, text: "" });
    await chrome.action.setTitle({ tabId, title: chrome.i18n.getMessage("toggle") });
  } catch {
    await chrome.action.setBadgeText({ tabId, text: "!" }).catch(() => {});
    await chrome.action.setTitle({ tabId, title: chrome.i18n.getMessage("unavailable") }).catch(() => {});
  }
}

function toggle(tab) {
  if (!Number.isInteger(tab?.id)) return;
  const id = tab.id;
  const operation = (tabQueues.get(id) || Promise.resolve()).then(() => toggleEditor(id));
  tabQueues.set(id, operation);
  void operation.finally(() => { if (tabQueues.get(id) === operation) tabQueues.delete(id); });
}

chrome.action.onClicked.addListener(toggle);
chrome.commands.onCommand.addListener((command, tab) => {
  if (command !== "toggle-editor") return;
  if (tab?.id != null) toggle(tab);
  else void chrome.tabs.query({ active: true, lastFocusedWindow: true }).then(([active]) => toggle(active));
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "local") return;
  const messages = [];
  if (changes.language) messages.push({ type: "languageChanged", language: changes.language.newValue || "auto" });
  if (changes.edgeDocking) messages.push({ type: "dockingChanged", edgeDocking: changes.edgeDocking.newValue === true });
  if (changes.copyFormat) messages.push({ type: "copyFormatChanged", copyFormat: changes.copyFormat.newValue || "plain" });
  if (!messages.length) return;
  void chrome.tabs.query({}).then((tabs) => Promise.all(tabs.filter((tab) => tab.id != null)
    .flatMap((tab) => messages.map((message) =>
      chrome.tabs.sendMessage(tab.id, message, { frameId: 0 }).catch(() => {})))));
});

async function handleMessage(message, sender) {
  if (!(await trustedStorage)) return { ok: false, code: "settingsUnavailable" };
  if (message.type.startsWith("settings.")) return FTAAI.handle(message, sender);
  if (!pageSender(sender)) return { ok: false, code: "forbidden" };
  switch (message.type) {
    case "preferences": {
      const { language, edgeDocking, copyFormat } = await chrome.storage.local.get(["language", "edgeDocking", "copyFormat"]);
      return { ok: true, language: language || "auto", edgeDocking: edgeDocking === true, copyFormat: copyFormat || "plain" };
    }
    case "openSettings":
      await chrome.runtime.openOptionsPage();
      return { ok: true };
    case "draftGet":
    case "draftSet":
    case "draftClear":
      return queueDraft(() => accessDraft(message, sender));
    case "aiRun":
    case "aiCancel":
      return FTAAI.handle(message, sender);
    default:
      return { ok: false, code: "invalidRequest" };
  }
}

chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (!message || typeof message.type !== "string") return false;
  void handleMessage(message, sender).then(respond, () => respond({ ok: false, code: "settingsUnavailable" }));
  return true;
});
