import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createApp, cleanUnderstanding } from '../http-server.mjs';
import { LANG_NAME, SPEECH_LOCALE, BULBUL_LANGS } from '../public/languages.js';
import { line, readback } from '../public/i18n.js';

test('all meeting languages route a final-review correction to the named member', async () => {
  let lang, calls;
  const fixture = await start({key:'test', fetcher: async (url, init) => {
    const body = JSON.parse(init.body);
    if (url.endsWith('/translate')) {
      assert.equal(body.source_language_code, SPEECH_LOCALE[lang]);
      assert.equal(body.target_language_code, 'en-IN');
      calls.push('translate');
      return Response.json({translated_text:'Change Anita savings to 200'});
    }
    calls.push('chat');
    return Response.json({choices:[{message:{content:JSON.stringify({intent:'edit', memberId:'a', fields:{savings:200}})}}]});
  }});
  try {
    for (lang of Object.keys(LANG_NAME)) {
      calls = [];
      assert.ok(line(lang, 'review').say);
      assert.ok(readback(lang, 'Anita', {savings:200}, {savings:200}).say.includes('200'));
      const response = await fetch(fixture.base + '/api/meeting-turn', {method:'POST',body:JSON.stringify({
        lang, phase:'close', pending:{kind:'review'}, roster:[{id:'a',name:'Anita'}], text:'Anita 200'
      })});
      assert.equal((await response.json()).memberId, 'a', lang);
      assert.deepEqual(calls, BULBUL_LANGS.has(lang) ? ['chat'] : ['translate','chat']);
    }
  } finally { fixture.server.close(); }
});

let calls = [];
const fakeFetch = async (url, init) => {
  calls.push({ url, init });
  if (new Headers(init.headers).get('api-subscription-key') === 'bad') return new Response('{"error":"secret detail"}', { status: 403 });
  if (url.endsWith('chat/completions')) {
    const user = JSON.parse(init.body).messages[1].content;
    const content = user.startsWith('Members') ? '<think>hmm</think>{"member":"Lakshmi","savings":"100","repayment":500,"interest":-3,"fine":null,"confirm":"maybe"}' : '<think>reasoning</think>லட்சுமிக்கு 5000 ரூபாய் கடன் உள்ளது.';
    return Response.json({ choices: [{ message: { content } }] });
  }
  if (url.endsWith('speech-to-text')) return Response.json({ transcript: 'லட்சுமி சேமிப்பு நூறு' });
  return Response.json({ audios: ['UklGRiQAAABXQVZF'] });
};

function start(opts) {
  const server = createApp({ fetcher: fakeFetch, ...opts });
  return new Promise(r => server.listen(0, '127.0.0.1', () => r({ server, base: `http://127.0.0.1:${server.address().port}` })));
}

let noKey, withKey;
test('a cash note and returned change must reconcile with the categorized payment', async () => {
  let change = 300;
  const fixture = await start({key:'test',fetcher:async () => Response.json({choices:[{message:{
    content:JSON.stringify({intent:'entry',fields:{savings:200},received:500,change})
  }}]})});
  try {
    const request = async () => (await fetch(fixture.base + '/api/meeting-turn',{method:'POST',body:JSON.stringify({
      phase:'entries',text:'I gave 500 for my savings and received change',roster:[{id:'s',name:'Sunita'}]
    })})).json();
    assert.equal((await request()).intent,'entry');
    change = 200;
    assert.equal((await request()).intent,'clarify');
  } finally { fixture.server.close(); }
});
test('meeting turns request JSON with thinking disabled and distinguish empty output from a decision', async () => {
  const fixture = await start({ key:'mock', fetcher: async (_url, init) => {
    const body = JSON.parse(init.body);
    assert.equal(body.reasoning_effort, null);
    assert.deepEqual(body.response_format, {type:'json_object'});
    return Response.json({choices:[{finish_reason:'length', message:{content:null, reasoning_content:'unfinished'}}]});
  } });
  try {
    const res = await fetch(fixture.base + '/api/meeting-turn', {method:'POST',body:JSON.stringify({phase:'attendance',text:'कुमारी आई है',roster:[{id:'k',name:'Kumari'}]})});
    assert.equal((await res.json()).code, 'no-answer');
  } finally { fixture.server.close(); }
});
test('Sarvam interprets a named replacement and rejects an unrecognized target', async () => {
  let memberId = 'k';
  const fixture = await start({ key:'mock', fetcher: async () => Response.json({
    choices:[{message:{content:JSON.stringify({intent:'edit', memberId, replace:true, fields:{savings:2000}})}}]
  }) });
  try {
    const ask = async () => (await fetch(fixture.base + '/api/meeting-turn', { method:'POST', body:JSON.stringify({
      phase:'entries', current:'n', roster:[{id:'k',name:'Kumari'},{id:'n',name:'Naveena'}], text:'Update Kumari. She only paid 2000 in savings.'
    }) })).json();
    assert.deepEqual((await ask()).fields, {savings:2000});
    assert.equal((await ask()).memberId, 'k');
    memberId = 'unknown';
    assert.equal((await ask()).intent,'clarify');
  } finally { fixture.server.close(); }
});
test('local ledger Q&A works without a Sarvam key and keeps provider keys out of local inference', async () => {
  const local = await start({ localModelUrl: 'http://127.0.0.1:18181', fetcher: async (url, init) => {
    assert.equal(String(url), 'http://127.0.0.1:18181/v1/chat/completions');
    assert.equal(init.headers['api-subscription-key'], undefined);
    assert.match(JSON.parse(init.body).messages[1].content, /Geeta/);
    return Response.json({ choices: [{ finish_reason: 'stop', message: { content: 'Geeta owes 6000.' } }] });
  } });
  try {
    const response = await fetch(local.base + '/api/ask', { method: 'POST', body: JSON.stringify({
      question: 'Compare the loans.', context: '{"members":[{"name":"Geeta","loanOutstanding":6000}]}', lang: 'en'
    }) });
    assert.deepEqual(await response.json(), { answer: 'Geeta owes 6000.', source: 'local' });
  } finally { local.server.close(); }
});
before(async () => { noKey = await start({}); withKey = await start({ key: 'server-key' }); });
after(() => { noKey.server.close(); withKey.server.close(); });

test('starts with no key and serves the main screen with security headers', async () => {
  const r = await fetch(noKey.base + '/');
  assert.equal(r.status, 200);
  assert.match(await r.text(), /Sanghavani/);
  assert.match(r.headers.get('content-security-policy'), /default-src 'self'/);
  assert.deepEqual(await (await fetch(noKey.base + '/api/config')).json(), { sarvam: false, keyFromUi: true, localAI: false });
  assert.equal((await fetch(noKey.base + '/healthz')).status, 200);
});

test('without a key, speech endpoints say "key not set" instead of failing', async () => {
  const r = await fetch(noKey.base + '/api/tts', { method: 'POST', body: JSON.stringify({ text: 'சரி', lang: 'ta-IN' }) });
  assert.equal(r.status, 503);
  assert.equal((await r.json()).code, 'no-key');
});

test('blocks path traversal', async () => {
  const r = await fetch(noKey.base + '/%2e%2e/server.mjs');
  assert.ok([403, 404].includes(r.status));
});

test('server key: STT and TTS go to Sarvam with the key, not from the browser', async () => {
  calls = [];
  assert.equal((await (await fetch(withKey.base + '/api/config')).json()).sarvam, true);
  const stt = await fetch(withKey.base + '/api/stt?lang=ta-IN', { method: 'POST', headers: { 'Content-Type': 'audio/webm' }, body: new Uint8Array(2000) });
  assert.equal(stt.status, 200);
  assert.equal((await stt.json()).text, 'லட்சுமி சேமிப்பு நூறு');
  const tts = await fetch(withKey.base + '/api/tts', { method: 'POST', body: JSON.stringify({ text: 'சரியா?', lang: 'ta-IN' }) });
  assert.equal((await tts.json()).audio, 'UklGRiQAAABXQVZF');
  assert.equal(calls.length, 2);
  assert.equal(new Headers(calls[0].init.headers).get('api-subscription-key'), 'server-key');
  const form = await new Request(calls[0].url, calls[0].init).formData();
  assert.equal(form.get('file').size, 2000);
  assert.equal(form.get('language_code'), 'ta-IN');
  assert.equal(form.get('model'), 'saaras:v4');
  assert.equal(form.get('mode'), 'transcribe');
  assert.equal(JSON.parse(calls[1].init.body).target_language_code, 'ta-IN');
});

test('a key from the Voice settings header works and upstream error details are hidden', async () => {
  const ok = await fetch(noKey.base + '/api/tts', { method: 'POST', headers: { 'x-sarvam-key': 'tab-key' }, body: JSON.stringify({ text: 'हाँ', lang: 'hi-IN' }) });
  assert.equal(ok.status, 200);
  const bad = await fetch(noKey.base + '/api/tts', { method: 'POST', headers: { 'x-sarvam-key': 'bad' }, body: JSON.stringify({ text: 'हाँ', lang: 'hi-IN' }) });
  const body = await bad.json();
  assert.equal(body.code, 'bad-key');
  assert.doesNotMatch(JSON.stringify(body), /secret detail/);
});

test('rejects bad input', async () => {
  assert.equal((await fetch(withKey.base + '/api/stt?lang=xx', { method: 'POST', body: 'x' })).status, 400);
  assert.equal((await fetch(withKey.base + '/api/stt?lang=ta-IN', { method: 'POST', headers: { 'Content-Type': 'text/html' }, body: 'x' })).status, 415);
  assert.equal((await fetch(withKey.base + '/api/tts', { method: 'POST', body: 'not json' })).status, 400);
});

test('AI routes: grounded answer and sanitised extraction through Sarvam chat', async () => {
  calls = [];
  const ask = await fetch(withKey.base + '/api/ask', { method: 'POST', body: JSON.stringify({ question: 'லட்சுமிக்கு எவ்வளவு கடன்?', lang: 'ta', context: '{"members":[]}' }) });
  assert.equal(ask.status, 200);
  assert.equal((await ask.json()).answer, 'லட்சுமிக்கு 5000 ரூபாய் கடன் உள்ளது.');
  const sent = JSON.parse(calls[0].init.body);
  assert.equal(sent.model, 'sarvam-105b');
  assert.match(sent.messages[0].content, /ONLY the ledger data/);
  const u = await fetch(withKey.base + '/api/understand', { method: 'POST', body: JSON.stringify({ text: 'lakshmi nooru kattinen', lang: 'ta', members: ['Lakshmi', 'Meena'] }) });
  assert.deepEqual(await u.json(), { fields: { savings: 100, repayment: 500 }, member: 'Lakshmi', confirm: null });
  const none = await fetch(noKey.base + '/api/ask', { method: 'POST', body: JSON.stringify({ question: 'x', lang: 'ta', context: '{}' }) });
  assert.equal((await none.json()).code, 'no-key');
  assert.deepEqual(cleanUnderstanding('not json', []), { fields: {}, member: null, confirm: null });
  assert.equal(cleanUnderstanding('{"member":"Someone Else","savings":5}', ['Lakshmi']).member, null);
});
