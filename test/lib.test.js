'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../lib.js');

test('cleanTopic trims and collapses spaces', () => {
  assert.equal(L.cleanTopic('   التخطيط   المالي  '), 'التخطيط المالي');
});

test('cleanTopic rejects empty topic with an Arabic message', () => {
  assert.throws(() => L.cleanTopic('   '), /اكتب موضوع/);
  assert.throws(() => L.cleanTopic(undefined), /اكتب موضوع/);
});

test('cleanTopic caps long topics', () => {
  const long = 'أ'.repeat(300);
  assert.equal(L.cleanTopic(long).length, L.MAX_TOPIC_LENGTH);
});

test('template gives 7 scenes that all use the topic and have narration', () => {
  const scenes = L.templateScenes('الذكاء الاصطناعي');
  assert.equal(scenes.length, 7);
  scenes.forEach((s, i) => {
    assert.equal(s.id, i + 1);
    assert.ok(s.narration.length > 0);
    assert.ok(s.seconds >= 4);
  });
  const withTopic = scenes.filter((s) => s.narration.includes('الذكاء الاصطناعي'));
  assert.ok(withTopic.length >= 3);
});

test('estimateSeconds has a floor of 4 seconds', () => {
  assert.equal(L.estimateSeconds('كلمة'), 4);
  const long = Array(40).fill('كلمة').join(' ');
  assert.ok(L.estimateSeconds(long) > 15);
});

test('parseScenes reads JSON wrapped in extra text', () => {
  const text = 'هذا الرد:\n```json\n{"scenes":[{"title":"أ","narration":"نص أول","visual":"ش"},{"title":"ب","narration":"نص ثانٍ","visual":""}]}\n```';
  const scenes = L.parseScenes(text);
  assert.equal(scenes.length, 2);
  assert.equal(scenes[0].narration, 'نص أول');
  assert.equal(scenes[1].title, 'ب');
});

test('parseScenes rejects bad replies', () => {
  assert.throws(() => L.parseScenes('no json here'), /الشكل المطلوب/);
  assert.throws(() => L.parseScenes('{bad json}'), /JSON صالح/);
  assert.throws(() => L.parseScenes('{"scenes":[]}'), /ما فيهوش مشاهد/);
  assert.throws(() => L.parseScenes('{"scenes":[{"title":"x","narration":""}]}'), /ما فيهاش نص/);
});

test('buildScript without a key uses the template and no warning', async () => {
  const script = await L.buildScript('الصحة النفسية', {});
  assert.equal(script.source, 'template');
  assert.equal(script.warning, null);
  assert.equal(script.scenes.length, 7);
  assert.equal(script.topic, 'الصحة النفسية');
  assert.ok(script.totalSeconds > 0);
});

test('buildScript with a key uses the model reply when it works', async () => {
  const fakeFetch = async (url, opts) => {
    assert.equal(url, 'https://example.test/v1/chat/completions');
    assert.equal(opts.headers.Authorization, 'Bearer SECRET-KEY-123');
    const body = JSON.parse(opts.body);
    assert.equal(body.messages[0].role, 'system');
    assert.ok(body.messages[1].content.includes('الفضاء'));
    return {
      ok: true,
      status: 200,
      json: async () => ({
        choices: [{ message: { content: '{"scenes":[{"title":"مقدمة","narration":"أهلاً بكم في الفضاء.","visual":"نجوم"}]}' } }]
      })
    };
  };
  const script = await L.buildScript('الفضاء', {
    llm: { endpoint: 'https://example.test/v1/chat/completions', apiKey: 'SECRET-KEY-123', model: 'm' },
    fetch: fakeFetch
  });
  assert.equal(script.source, 'llm');
  assert.equal(script.scenes.length, 1);
  assert.equal(script.warning, null);
});

test('buildScript falls back to template on HTTP error without leaking the key', async () => {
  const fakeFetch = async () => ({ ok: false, status: 401, json: async () => ({}) });
  const script = await L.buildScript('الفضاء', {
    llm: { endpoint: 'https://example.test/x', apiKey: 'SECRET-KEY-123' },
    fetch: fakeFetch
  });
  assert.equal(script.source, 'template');
  assert.match(script.warning, /401/);
  assert.ok(!JSON.stringify(script).includes('SECRET-KEY-123'));
});

test('buildScript falls back on network error with a clean Arabic message', async () => {
  const fakeFetch = async () => {
    throw new TypeError('Failed to fetch SECRET-KEY-123');
  };
  const script = await L.buildScript('الفضاء', {
    llm: { endpoint: 'https://example.test/x', apiKey: 'SECRET-KEY-123' },
    fetch: fakeFetch
  });
  assert.equal(script.source, 'template');
  assert.match(script.warning, /الاتصال/);
  assert.ok(!JSON.stringify(script).includes('SECRET-KEY-123'));
});

test('buildScript falls back when the model reply is unusable', async () => {
  const fakeFetch = async () => ({
    ok: true,
    status: 200,
    json: async () => ({ choices: [{ message: { content: 'لا أعرف' } }] })
  });
  const script = await L.buildScript('الفضاء', {
    llm: { endpoint: 'https://example.test/x', apiKey: 'k' },
    fetch: fakeFetch
  });
  assert.equal(script.source, 'template');
  assert.ok(script.warning);
});

test('toJSON has the topic, source and every scene field', () => {
  return L.buildScript('الفضاء', {}).then((s) => {
    const parsed = JSON.parse(L.toJSON(s));
    assert.equal(parsed.topic, 'الفضاء');
    assert.equal(parsed.source, 'template');
    assert.equal(parsed.scenes.length, 7);
    assert.ok(parsed.scenes[0].narration && parsed.scenes[0].visual && parsed.scenes[0].seconds);
  });
});

test('toText contains each scene and the Arabic narration', () => {
  return L.buildScript('الفضاء', {}).then((s) => {
    const txt = L.toText(s);
    assert.ok(txt.startsWith('سيناريو: الفضاء'));
    assert.ok(txt.includes('مشهد 7: الخلاصة'));
    assert.ok(txt.includes('الصوت: '));
  });
});
