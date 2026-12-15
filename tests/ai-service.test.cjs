const assert = require('node:assert/strict');

const values = {};
const session = {};
const grants = new Set();
const options = { id: 'extension', url: 'chrome-extension://extension/options.html', documentId: 'options' };
const content = { id: 'extension', url: 'https://example.test/editor', documentId: 'page', tab: { id: 10 }, frameId: 0 };
let trusted = false;
let fetchResponse;
let requests = [];
let testTimer;
const realSetTimeout = globalThis.setTimeout;

globalThis.chrome = {
  runtime: { id: 'extension', getURL: name => 'chrome-extension://extension/' + name },
  storage: {
    session: {
      get: async key => ({ [key]: session[key] }),
      set: async changes => Object.assign(session, changes),
      remove: async key => { delete session[key]; }
    },
    local: {
      setAccessLevel: async ({ accessLevel }) => { trusted = accessLevel === 'TRUSTED_CONTEXTS'; },
      get: async keys => {
        assert.ok(trusted);
        return Object.fromEntries(keys.map(key => [key, structuredClone(values[key])]));
      },
      set: async changes => Object.assign(values, structuredClone(changes))
    }
  },
  permissions: { contains: async ({ origins: [pattern] }) => grants.has(pattern) }
};

globalThis.fetch = async (url, init) => {
  requests.push({ url, ...init, body: JSON.parse(init.body) });
  return fetchResponse(url, init);
};
globalThis.setTimeout = (callback, delay) => {
  if (delay === 25_000 && testTimer) {
    assert.equal(delay, 25_000);
    return realSetTimeout(callback, 5);
  }
  return realSetTimeout(callback, delay);
};

require('../extension/ai-service.js');

const handle = (type, data = {}, sender = options) => FTAAI.handle({ type, ...data }, sender);
const result = (text, finish_reason = 'stop') => Response.json({
  choices: [{ message: { content: text }, finish_reason }]
});
const model = {
  provider: 'deepseek', baseUrl: 'https://api.deepseek.com', model: 'deepseek-flash', apiKey: 'generated-test-credential'
};
const custom = {
  provider: 'custom', baseUrl: 'http://localhost:9999/v1/chat/completions/', model: 'editor model', apiKey: ''
};
let id = 0;
const draft = '原文 120 元。';
const run = (changes = {}, sender = content) => handle('aiRun', {
  id: String(++id), action: 'polish', text: draft, ...changes
}, sender);

(async () => {
  assert.deepEqual((await handle('settings.get')).settings.profiles.deepseek, {
    baseUrl: model.baseUrl, model: model.model, authMode: 'manual', envScope: 'auto', keyStatus: 'missing'
  });
  assert.equal((await handle('settings.get')).settings.profiles.qwen.model, 'qwen3.8-flash');
  assert.equal((await handle('settings.test', model, content)).code, 'forbidden');
  assert.equal((await handle('settings.save', { ...model, baseUrl: 'https://*' })).code, 'invalidBaseUrl');
  for (const url of ['javascript:alert(1)', 'http://example.test', 'https://a:b@example.test', 'https://a.test/#path', 'https://a.test/?secret=123']) {
    assert.equal(FTAAI.parseBaseUrl(url), null);
  }
  assert.equal((await run()).code, 'aiNotConfigured');

  const saved = await handle('settings.save', model);
  assert.equal(saved.settings.profiles.deepseek.keyStatus, 'saved');
  assert.ok(!JSON.stringify(saved).includes(model.apiKey));
  assert.equal((await run()).code, 'aiPermission');
  grants.add('https://api.deepseek.com:443/*');
  fetchResponse = async () => result('润色后的原文 120 元。');
  assert.deepEqual(await run(), { ok: true, text: '润色后的原文 120 元。' });
  assert.equal(requests[0].url, 'https://api.deepseek.com/chat/completions');
  assert.equal(requests[0].redirect, 'manual');
  assert.equal(requests[0].body.thinking.type, 'disabled');
  assert.equal(requests[0].body.messages[1].content, draft);
  assert.equal(requests[0].headers.Authorization, 'Bearer ' + model.apiKey);

  assert.equal((await handle('settings.test', { ...model, apiKey: '', id: 'test' })).text, undefined);
  assert.equal(requests.at(-1).body.messages[0].content, 'Reply with the single word OK.');
  assert.equal(requests.at(-1).headers.Authorization, 'Bearer ' + model.apiKey);

  for (const status of [400, 401, 402, 403, 404, 408, 422, 429, 500, 303]) {
    const expected = {
      400: 'aiBadRequest', 401: 'aiUnauthorized', 402: 'aiBilling', 403: 'aiForbidden',
      404: 'aiNotFound', 408: 'aiTimeout', 422: 'aiBadRequest', 429: 'aiRateLimited', 500: 'aiServer', 303: 'aiRedirect'
    };
    fetchResponse = async () => new Response('upstream body', { status });
    assert.deepEqual(await run(), { ok: false, code: expected[status] });
  }
  fetchResponse = async () => result('partial', 'length');
  assert.equal((await run()).code, 'aiTruncated');
  fetchResponse = async () => result('', 'content_filter');
  assert.equal((await run()).code, 'aiFiltered');
  fetchResponse = async () => new Response('not valid JSON');
  assert.equal((await run()).code, 'aiInvalidResponse');
  fetchResponse = async () => result('provider echoes ' + model.apiKey);
  assert.equal((await run()).code, 'aiInvalidResponse');
  fetchResponse = async () => result('X'.repeat(520_000));
  assert.equal((await run()).code, 'aiTruncated');
  fetchResponse = async () => { throw new TypeError('offline'); };
  assert.equal((await run()).code, 'aiNetwork');
  assert.equal((await run({ text: 'x'.repeat(18_001) })).code, 'aiInputTooLong');

  const move = await handle('settings.save', { ...model, baseUrl: 'https://new.test/v1', apiKey: '' });
  assert.equal(move.settings.profiles.deepseek.keyStatus, 'otherOrigin');
  assert.equal((await run()).code, 'aiNotConfigured');

  grants.add('http://localhost:9999/*');
  const saveCustom = await handle('settings.save', custom);
  assert.equal(saveCustom.settings.profiles.custom.baseUrl, 'http://localhost:9999/v1');
  assert.equal(saveCustom.settings.profiles.deepseek.keyStatus, 'otherOrigin');
  fetchResponse = async () => result('A local result.');
  assert.equal((await run()).text, 'A local result.');
  assert.equal(requests.at(-1).url, 'http://localhost:9999/v1/chat/completions');
  assert.equal(requests.at(-1).headers.Authorization, undefined);
  assert.deepEqual(Object.keys(requests.at(-1).body), ['model', 'messages', 'stream']);

  let onFetch;
  const sendAndWait = (id, sender = content) => {
    const seen = new Promise(resolve => { onFetch = resolve; });
    const request = run({ id }, sender);
    return seen.then(() => ({ request }));
  };
  fetchResponse = (_url, { signal }) => new Promise((resolve, reject) => {
    signal.addEventListener('abort', () => reject(new Error('aborted')), { once: true });
    onFetch(resolve);
  });
  const { request: older } = await sendAndWait('older');
  const { request: newer } = await sendAndWait('newer');
  assert.equal((await older).code, 'aiCanceled');
  assert.ok((await handle('aiCancel', { id: 'newer' }, { ...content, frameId: 1 })).ok);
  assert.ok(!requests.at(-1).signal.aborted);
  assert.ok((await handle('aiCancel', { id: 'newer' }, content)).ok);
  assert.equal((await newer).code, 'aiCanceled');
  testTimer = true;
  const { request: timeout } = await sendAndWait('timeout');
  assert.equal((await timeout).code, 'aiTimeout');
  testTimer = false;

  const pairCode = 'fta_test_pair_code_0123456789abc';
  const env = { ...model, apiKey: '', authMode: 'environment', envScope: 'user' };
  const withCode = { ...env, pairCode };
  assert.equal((await handle('settings.save', env)).code, 'envPairing');
  assert.equal((await handle('settings.save', { ...env, pairCode: 'bad' })).code, 'envPairing');
  assert.equal((await handle('settings.save', { ...withCode, envScope: 'process' })).code, 'invalidRequest');
  assert.equal((await handle('settings.save', { ...withCode, baseUrl: 'https://example.test' })).code, 'envTarget');
  assert.equal((await handle('settings.save', { ...withCode, ...custom })).code, 'envTarget');
  assert.equal((await handle('settings.test', { ...withCode, id: 'bridge' })).code, 'aiPermission');
  grants.add('http://127.0.0.1:17653/*');
  fetchResponse = async () => result('OK');
  assert.deepEqual(await handle('settings.test', { ...withCode, id: 'bridge' }), { ok: true });
  assert.equal(session.bridgePairCode, undefined);
  assert.equal(requests.at(-1).body.request.messages[0].content, 'Reply with the single word OK.');
  const paired = await handle('settings.save', withCode);
  assert.equal(paired.settings.paired, true);
  assert.equal(session.bridgePairCode, pairCode);
  assert.ok(!JSON.stringify([paired, values]).includes(pairCode));
  assert.equal((await run()).text, 'OK');
  const request = requests.at(-1);
  assert.equal(request.url, 'http://127.0.0.1:17653/v1/chat/completions');
  assert.equal(request.headers.Authorization, 'Bearer ' + pairCode);
  assert.equal(request.body.request.messages[1].content, draft);
  assert.equal(request.body.scope, 'user');
  assert.equal(request.body.provider, 'deepseek');
  assert.equal(request.body.baseUrl, model.baseUrl);
  assert.ok(!JSON.stringify(request).includes(model.apiKey));
  for (const envScope of ['system', 'auto']) {
    assert.ok((await handle('settings.save', { ...env, envScope })).ok);
    assert.equal((await run()).text, 'OK');
    assert.equal(requests.at(-1).body.scope, envScope);
  }
  for (const [status, code] of [[401, 'envPairing'], [403, 'envDenied'], [409, 'envTarget'], [424, 'envMissing'], [302, 'aiRedirect']]) {
    fetchResponse = async () => new Response('upstream body', { status });
    assert.deepEqual(await run(), { ok: false, code });
  }
  fetchResponse = async () => result(pairCode);
  assert.equal((await run()).code, 'aiInvalidResponse');
  fetchResponse = async () => { throw new TypeError('offline'); };
  assert.equal((await run()).code, 'envUnavailable');
  assert.equal((await handle('settings.unpair', {}, content)).code, 'forbidden');
  assert.equal(session.bridgePairCode, pairCode);
  assert.equal((await handle('settings.unpair')).settings.paired, false);
  assert.equal(session.bridgePairCode, undefined);
  const count = requests.length;
  assert.equal((await run()).code, 'envPairing');
  assert.equal(requests.length, count);
  assert.ok((await handle('settings.save', { ...model, apiKey: '' })).ok);
  fetchResponse = async () => result('Restored manual profile');
  assert.equal((await run()).text, 'Restored manual profile');
  assert.equal(requests.at(-1).headers.Authorization, 'Bearer ' + model.apiKey);

  const clear = await handle('settings.clearKey', { provider: 'deepseek' });
  assert.equal(clear.settings.profiles.deepseek.keyStatus, 'missing');
  assert.equal(values.aiSettings.profiles.deepseek.apiKey, '');
  console.log('AI service mocked checks passed.');
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
