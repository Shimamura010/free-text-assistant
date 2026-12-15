'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const scripts = [
  'extension/i18n.js', 'extension/ai-service.js', 'userscript/service.js', 'userscript/settings.js', 'userscript/main.js'
].map(name => {
  const source = fs.readFileSync(path.join(__dirname, '..', name), 'utf8');
  return new vm.Script(source, { filename: name });
});

function createManager(respond) {
  const values = new Map();
  const listeners = new Map();
  const requests = [];

  function setValue(key, value, source) {
    const previous = values.get(key);
    values.set(key, structuredClone(value));
    for (const listener of listeners.get(key) ?? []) {
      listener.callback(key, structuredClone(previous), structuredClone(value), listener.source !== source);
    }
  }

  function open({ url = 'https://example.test/draft', tab = {}, sandboxMode = 'raw', ui } = {}) {
    const source = Symbol('userscript instance');
    const menus = new Map();
    const window = new EventTarget();
    const context = vm.createContext({
      AbortController,
      TextEncoder,
      URL,
      setTimeout,
      clearTimeout,
      FTA: {},
      location: new URL(url),
      navigator: { language: 'en' },
      window,
      GM_info: { scriptHandler: 'Tampermonkey', version: '5.4.6226', sandboxMode },
      GM_registerMenuCommand(label, callback, options) {
        const id = options.id ?? menus.size + 1;
        menus.set(id, { label, callback });
        return id;
      },
      GM_getValue: key => structuredClone(values.get(key)),
      GM_setValue: (key, value) => setValue(key, value, source),
      GM_addValueChangeListener(key, callback) {
        if (!listeners.has(key)) listeners.set(key, []);
        listeners.get(key).push({ callback, source });
      },
      GM: {
        async getTab() {
          return structuredClone(tab.state ?? {});
        },
        async saveTab(state) {
          tab.state = structuredClone(state);
        }
      },
      GM_xmlhttpRequest(details) {
        if (!respond) throw new Error('Unexpected request in offline test');
        requests.push(details);
        const response = respond(details);
        queueMicrotask(() => response.error ? details.onerror(response) : details.onload(response));
        return { abort() {} };
      }
    });
    for (const script of scripts) script.runInContext(context);
    if (ui) {
      ui.alerts = [];
      ui.answers = [];
      ui.labels = () => Array.from(menus.values(), command => command.label);
      ui.invoke = label => Array.from(menus.values()).find(command => command.label === label).callback();
      ui.leave = () => window.dispatchEvent(new Event('pagehide'));
      ui.t = context.FTA.t;
      window.alert = text => ui.alerts.push(text);
      window.prompt = () => ui.answers.shift() ?? null;
      window.confirm = () => true;
      context.FTA.windowHost.listen(() => {});
      context.FTA.startUserscript();
    }
    return context.FTA.userscriptService;
  }

  return { open, requests, setValue, values };
}

test('copy format defaults, persists and notifies watchers in another instance', () => {
  const manager = createManager();
  const writer = manager.open();
  const viewer = manager.open();
  const notifications = [];
  const storageKey = 'fta.preferences.copyFormat';
  const notification = copyFormat => ({ type: 'copyFormatChanged', copyFormat });

  assert.equal(writer.readPreferences().copyFormat, 'plain');
  viewer.watchPreferences(message => notifications.push(structuredClone(message)));

  for (const format of ['escaped', 'html', 'plain']) {
    writer.writePreference('copyFormat', format);
    assert.equal(manager.values.get(storageKey), format);
    assert.equal(viewer.readPreferences().copyFormat, format);
    assert.equal(manager.open().readPreferences().copyFormat, format);
  }
  assert.deepEqual(notifications, ['escaped', 'html', 'plain'].map(notification));

  writer.writePreference('copyFormat', 'html');
  manager.setValue(storageKey, 'unknown legacy value');
  assert.equal(viewer.readPreferences().copyFormat, 'plain');
  assert.deepEqual(notifications.slice(-2), ['html', 'plain'].map(notification));
  writer.writePreference('copyFormat', '<br>');
  assert.equal(manager.values.get(storageKey), 'plain');
});

test('drafts recover on refresh and clearing one tab preserves another tab', async () => {
  const manager = createManager();
  const firstTab = {};
  const secondTab = {};
  const firstDraft = { html: '<p>First tab<br>Second line</p>', updatedAt: 10 };
  const secondDraft = { html: '<p>Second tab</p>', updatedAt: 20 };
  const get = { type: 'draftGet' };

  const first = manager.open({ tab: firstTab }).createDraftService();
  await first({ type: 'draftSet', draft: firstDraft });
  const otherUrl = manager.open({ tab: firstTab, url: 'https://example.test/another-draft' }).createDraftService();
  assert.equal((await otherUrl(get)).draft, null);
  const second = manager.open({ tab: secondTab }).createDraftService();
  assert.equal((await second(get)).draft, null);
  await second({ type: 'draftSet', draft: secondDraft });

  const refreshed = manager.open({ tab: firstTab }).createDraftService();
  assert.deepEqual(structuredClone(await refreshed(get)), { ok: true, draft: firstDraft });
  await refreshed({ type: 'draftClear', updatedAt: 30 });
  const cleared = manager.open({ tab: firstTab }).createDraftService();
  assert.equal((await cleared(get)).draft, null);
  const other = manager.open({ tab: secondTab }).createDraftService();
  assert.deepEqual(structuredClone(await other(get)), { ok: true, draft: secondDraft });
});

test('a local OpenAI-compatible provider can run with no API key', async () => {
  const manager = createManager(successfulReply);
  const service = manager.open();
  const configuration = { provider: 'custom', baseUrl: 'http://localhost:11434/v1', model: 'local-test-model' };
  assert.equal(service.saveConfiguration(configuration).ok, true);
  assert.equal(service.publicConfiguration().profiles.custom.keyStatus, 'missing');

  const ai = service.createAIService();
  const source = 'Source copy.';
  const outcome = await ai.handleAI({ type: 'aiRun', id: 'local-test', action: 'polish', text: source });
  assert.deepEqual(structuredClone(outcome), { ok: true, text: 'Edited copy.' });
  assert.equal(manager.requests.length, 1);
  const [request] = manager.requests;
  assert.equal(request.method, 'POST');
  assert.equal(request.url, 'http://localhost:11434/v1/chat/completions');
  assert.equal(request.headers.Authorization, undefined);
  assert.equal(request.redirect, 'manual');
  const body = JSON.parse(request.data);
  assert.equal(body.model, configuration.model);
  assert.equal(body.stream, false);
  assert.deepEqual(body.messages.at(-1), { role: 'user', content: source });
});

const envProvider = {
  provider: 'deepseek', baseUrl: 'https://api.deepseek.com', model: 'deepseek-flash',
  authMode: 'environment', envScope: 'user'
};
const fakePairCode = 'ABcd_0123456789-'.repeat(2);
const edit = { type: 'aiRun', id: 'edit', action: 'polish', text: 'Offline sample' };
function successfulReply(details) {
  return {
    status: 200, finalUrl: details.url,
    responseText: JSON.stringify({ choices: [{ message: { content: 'Edited copy.' } }] })
  };
}

test('copy options have concise labels in both languages', () => {
  const ui = {};
  const service = createManager().open({ ui });
  const labels = () => ['us.plain', 'us.escaped', 'us.html'].map(key => ui.t(key));
  assert.deepEqual(labels(), ['Regular line break', '\\n', '<br>']);
  service.writePreference('language', 'zh');
  assert.deepEqual(labels(), ['普通换行', '\\n', '<br>']);
});

test('the isolated menu switches from a page key to a page-only helper code and back', async () => {
  const manager = createManager(successfulReply);
  const ui = {};
  const service = manager.open({ sandboxMode: 'dom', ui });
  const ai = service.createAIService();
  const manual = { ...envProvider, authMode: 'manual' };
  const fakeKey = 'offline-test-key';
  assert.equal(service.saveConfiguration(manual).ok, true);
  ui.answers.push(fakeKey);
  ui.invoke('Set API key for current provider');
  assert.equal((await ai.handleAI(edit)).ok, true);
  assert.equal(manager.requests[0].headers.Authorization, 'Bearer ' + fakeKey);
  assert.equal(manager.requests[0].url, manual.baseUrl + '/chat/completions');

  const untrusted = { ...envProvider, pairCode: fakePairCode, apiKey: fakeKey };
  assert.equal(service.saveConfiguration(untrusted).ok, true);
  assert.deepEqual(ui.labels(), ['Open assistant settings', 'Pair local helper', 'Clear helper pairing code']);
  const profile = service.publicConfiguration().profiles.deepseek;
  assert.equal(profile.authMode, 'environment');
  assert.equal(profile.envScope, 'user');
  assert.equal((await ai.testConfiguration(untrusted, new AbortController().signal)).code, 'envPairing');
  ui.answers.push('invalid');
  ui.invoke('Pair local helper');
  assert.equal(service.hasPairCode(), false);
  assert.equal((await ai.handleAI(edit)).code, 'envPairing');
  assert.equal(manager.requests.length, 1);

  ui.answers.push(' ' + fakePairCode + ' ');
  ui.invoke('Pair local helper');
  assert.equal(service.hasPairCode(), true);
  assert.equal((await ai.testConfiguration(envProvider, new AbortController().signal)).ok, true);
  assert.equal((await ai.handleAI(edit)).text, 'Edited copy.');
  const [, sample, actual] = manager.requests;
  for (const request of [sample, actual]) {
    assert.equal(request.url, 'http://127.0.0.1:17653/v1/chat/completions');
    assert.equal(request.headers.Authorization, 'Bearer ' + fakePairCode);
    assert.equal(request.anonymous, true);
    assert.equal(request.redirect, 'manual');
    assert.equal(request.data.includes(fakeKey), false);
    assert.equal(request.data.includes(fakePairCode), false);
    const body = JSON.parse(request.data);
    assert.equal(body.scope, 'user');
    assert.equal(body.provider, envProvider.provider);
    assert.equal(body.baseUrl, envProvider.baseUrl);
    assert.equal(body.request.model, envProvider.model);
    assert.equal(body.request.stream, false);
  }
  assert.equal(JSON.parse(sample.data).request.max_tokens, 64);
  assert.equal(sample.data.includes(edit.text), false);
  assert.equal(JSON.parse(actual.data).request.messages.at(-1).content, edit.text);
  const visible = JSON.stringify([[...manager.values], service.publicConfiguration(), ui.alerts]);
  assert.equal(visible.includes(fakeKey), false);
  assert.equal(visible.includes(fakePairCode), false);
  const other = manager.open({ sandboxMode: 'dom' });
  assert.equal((await other.createAIService().handleAI(edit)).code, 'envPairing');

  service.writePreference('language', 'zh');
  ui.invoke('清除本机助手配对码');
  assert.equal((await ai.handleAI(edit)).code, 'envPairing');
  ui.answers.push(fakePairCode);
  ui.invoke('配对本机助手');
  assert.equal(service.hasPairCode(), true);
  service.saveConfiguration(manual);
  assert.equal((await ai.handleAI(edit)).ok, true);
  assert.equal(manager.requests.at(-1).headers.Authorization, 'Bearer ' + fakeKey);
  assert.equal(manager.requests.at(-1).url, manual.baseUrl + '/chat/completions');
  ui.leave();
  assert.equal(service.hasPairCode(), false);
  assert.equal((await ai.handleAI(edit)).code, 'aiNotConfigured');
});

test('a raw sandbox never accepts credentials or starts environment requests', async () => {
  const manager = createManager(successfulReply);
  const ui = {};
  const service = manager.open({ ui });
  assert.equal(service.saveConfiguration(envProvider).ok, true);
  assert.deepEqual(ui.labels(), ['Open assistant settings']);
  assert.equal(service.savePairCode(fakePairCode).code, 'aiIsolation');
  assert.equal(service.saveKey(service.activeKeyTarget(), 'fake-key').code, 'aiIsolation');
  assert.equal((await service.createAIService().handleAI(edit)).code, 'aiIsolation');
  assert.equal(manager.requests.length, 0);
});

test('environment targets and scopes are validated and helper errors stay distinguishable', async () => {
  let reply;
  const manager = createManager(() => reply);
  const service = manager.open({ sandboxMode: 'dom' });
  const ai = service.createAIService();
  assert.equal(service.savePairCode(fakePairCode).ok, true);
  const custom = { ...envProvider, provider: 'custom', baseUrl: 'https://model.example.test/v1', envScope: 'system' };
  assert.equal(service.saveConfiguration({ ...envProvider, baseUrl: custom.baseUrl }).code, 'envTarget');
  assert.equal(service.saveConfiguration({ ...custom, baseUrl: 'http://localhost:11434/v1' }).code, 'envTarget');
  assert.equal(service.saveConfiguration({ ...custom, envScope: 'other' }).code, 'invalidRequest');
  assert.equal(manager.requests.length, 0);
  const { baseUrl, model } = service.publicConfiguration().profiles.qwen;
  assert.equal(service.saveConfiguration({ provider: 'qwen', baseUrl, model, authMode: 'environment' }).ok, true);
  reply = successfulReply({ url: 'http://127.0.0.1:17653/v1/chat/completions' });
  assert.equal((await ai.handleAI(edit)).ok, true);
  const qwen = JSON.parse(manager.requests[0].data);
  assert.equal(qwen.scope, 'auto');
  assert.equal(qwen.provider, 'qwen');
  assert.equal(qwen.baseUrl, baseUrl);
  assert.equal(service.saveConfiguration(custom).ok, true);
  for (const [response, expected] of [
    [{ error: 'connection refused' }, 'envUnavailable'], [{ status: 0 }, 'envUnavailable'],
    [{ status: 401 }, 'envPairing'], [{ status: 403 }, 'envDenied'], [{ status: 409 }, 'envTarget'],
    [{ status: 424 }, 'envMissing'], [{ status: 200, finalUrl: custom.baseUrl }, 'aiRedirect']
  ]) {
    reply = response;
    assert.equal((await ai.handleAI(edit)).code, expected);
    assert.equal(JSON.parse(manager.requests.at(-1).data).scope, 'system');
  }
});
