// HTTP server: static app + optional Sarvam speech proxy.
// Starts with no secrets. SARVAM_API_KEY (env) or an x-sarvam-key header enables Sarvam.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createSarvam, ServiceError } from './sarvam.mjs';
import { LANG_NAME, SPEECH_LOCALE, BULBUL_LANGS } from './public/languages.js';
import { unclearMember } from './public/parser.js';

const PUBLIC_DIR = join(fileURLToPath(new URL('.', import.meta.url)), 'public');
const TYPES = {
  '.wav': 'audio/wav',
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json'
};
const SECURITY_HEADERS = {
  'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; media-src 'self' data: blob:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'microphone=(self), camera=(), geolocation=()'
};
const MAX_AUDIO = 5 * 1024 * 1024;
const MAX_JSON = 48 * 1024;   // ledger context in Tamil script is ~3 bytes a character
const LOCALES = new Set(Object.values(SPEECH_LOCALE));
const AMOUNT_FIELDS = ['savings', 'repayment', 'interest', 'fine'];

/** Keep only well-formed fields from the model's JSON; anything else is dropped, never trusted. */
export function cleanUnderstanding(text, names) {
  let j;
  try { j = JSON.parse(String(text).match(/\{[\s\S]*\}/)?.[0] || ''); } catch { return { fields: {}, member: null, confirm: null }; }
  const fields = {};
  for (const f of AMOUNT_FIELDS) {
    const v = Number(j?.[f]);
    if (Number.isFinite(v) && v > 0 && v <= 1_000_000) fields[f] = Math.round(v);
  }
  return {
    fields,
    member: names.includes(j?.member) ? j.member : null,
    confirm: ['yes', 'no'].includes(j?.confirm) ? j.confirm : null
  };
}

function send(res, status, body, headers = {}) {
  const isJson = typeof body !== 'string' && !Buffer.isBuffer(body);
  res.writeHead(status, { ...SECURITY_HEADERS, ...(isJson ? { 'Content-Type': 'application/json' } : {}), ...headers });
  res.end(isJson ? JSON.stringify(body) : body);
}

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = []; let size = 0;
    req.on('data', c => {
      size += c.length;
      if (size > limit) { reject(new ServiceError('Request too large. Speak one short sentence at a time.', 413)); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

export function createApp({ key = '', localModelUrl = '', allowKeyFromUi = true, fetcher = fetch, maxRequests = 500 } = {}) {
  let used = 0;
  function provider(req) {
    const headerKey = allowKeyFromUi ? String(req.headers['x-sarvam-key'] || '').trim() : '';
    const k = headerKey || key;
    if (!k) throw new ServiceError('Sarvam key not set. Use the Chrome engine, or add a key in Voice settings.', 503, 'no-key');
    if (!headerKey && ++used > maxRequests) throw new ServiceError('This demo server has used its speech budget. Use the Chrome engine.', 429, 'budget');
    return createSarvam({ key: k, fetcher });
  }

  async function api(req, res, url) {
    if (url.pathname === '/api/config' && req.method === 'GET') {
      return send(res, 200, { sarvam: !!key, keyFromUi: allowKeyFromUi, localAI: !!localModelUrl });
    }
    if (url.pathname === '/api/stt' && req.method === 'POST') {
      const locale = url.searchParams.get('lang');
      if (!LOCALES.has(locale)) throw new ServiceError('Unsupported language.', 400);
      const type = String(req.headers['content-type'] || 'audio/webm').split(';')[0];
      if (!/^audio\/(webm|ogg|wav|mp4|mpeg|x-wav)$/.test(type)) throw new ServiceError('Unsupported audio format.', 415);
      const sarvam = provider(req);
      const audio = await readBody(req, MAX_AUDIO);
      if (audio.length < 1000) throw new ServiceError('The recording was empty. Hold the phone closer and try again.', 422);
      return send(res, 200, await sarvam.transcribe(audio, type, locale));
    }
    if (url.pathname === '/api/translate' && req.method === 'POST') {
      const b = await jsonBody(req);
      if (!LOCALES.has(b.target) || typeof b.text !== 'string' || !b.text.trim() || b.text.length > 2000) throw new ServiceError('Invalid translation request.', 400);
      const source = LOCALES.has(b.source) ? b.source : 'en-IN';   // the ledger chat also translates questions into English
      return send(res, 200, { text: await provider(req).translate(b.text, source, b.target) });
    }
    if (url.pathname === '/api/tts' && req.method === 'POST') {
      const sarvam = provider(req);
      let body;
      try { body = JSON.parse(await readBody(req, MAX_JSON)); } catch { throw new ServiceError('Invalid request.', 400); }
      if (typeof body.text !== 'string' || !body.text.trim() || body.text.length > 1500) throw new ServiceError('Text must be 1–1500 characters.', 400);
      if (!LOCALES.has(body.lang) || !BULBUL_LANGS.has(body.lang.split('-')[0])) throw new ServiceError('Unsupported voice language.', 400);
      return send(res, 200, { audio: await sarvam.synthesize(body.text, body.lang) });
    }
    if (url.pathname === '/api/ask' && req.method === 'POST') {
      const body = await jsonBody(req);
      if (typeof body.question !== 'string' || !body.question.trim() || body.question.length > 500) throw new ServiceError('Question must be 1–500 characters.', 400);
      if (typeof body.context !== 'string' || body.context.length > 8000) throw new ServiceError('Invalid ledger context.', 400);
      const instructions = `You are Sanghavani, the bookkeeping assistant of a women's self-help group in India. Answer the question using ONLY the ledger data given. ` +
        `Reply in ${LANG_NAME[body.lang] || 'English'} in at most two short sentences, writing amounts as digits. ` +
        'If the data does not answer the question, respond only that this information is not recorded, in the requested language. ' +
        'Balances do not explain motivations. For example, if asked why a member borrowed or missed a payment, the correct answer is that the reason is not recorded. ' +
        'Do not predict payments or invent reasons. You cannot change the books.';
      const prompt = `Ledger data (JSON):\n${body.context}\n\nQuestion: ${body.question}`;
      if (localModelUrl) {
        try {
          const response = await fetcher(new URL('/v1/chat/completions', localModelUrl), {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(60000),
            body: JSON.stringify({ model: 'ledger', temperature: 0, max_tokens: 192,
              chat_template_kwargs: { enable_thinking: false },
              messages: [{ role: 'system', content: instructions }, { role: 'user', content: prompt }] })
          });
          if (!response.ok) throw new Error('Inference failed');
          const choice = (await response.json()).choices?.[0];
          const answer = choice?.message?.content?.trim();
          if (!answer || choice.finish_reason === 'length') throw new Error('Incomplete answer');
          return send(res, 200, { answer, source: 'local' });
        } catch {
          throw new ServiceError('The local ledger model could not finish this answer. Try again or ask a shorter question.', 503, 'local-ai');
        }
      }
      // sarvam-105b reasons before answering; a small budget can be used up before any answer is written.
      return send(res, 200, { answer: await provider(req).chat(instructions, prompt, { maxTokens: 2048 }), source: 'sarvam' });
    }
    if (url.pathname === '/api/understand' && req.method === 'POST') {
      const body = await jsonBody(req);
      if (typeof body.text !== 'string' || !body.text.trim() || body.text.length > 500) throw new ServiceError('Text must be 1–500 characters.', 400);
      const names = Array.isArray(body.members) ? body.members.filter(n => typeof n === 'string').slice(0, 40).map(n => n.slice(0, 40)) : [];
      const sarvam = provider(req);
      const out = await sarvam.chat(
        'You extract self-help-group meeting ledger amounts from one spoken sentence. It may be Tamil, Hindi or English, mixed, ' +
        'and possibly mis-transcribed by speech recognition. "repayment" is a loan instalment paid back. Reply with ONLY a JSON object: ' +
        '{"member": one of the given names or null, "savings": integer or null, "repayment": integer or null, "interest": integer or null, ' +
        '"fine": integer or null, "confirm": "yes" | "no" | null}. Amounts are in rupees. Do not guess amounts that were not said.',
        `Members: ${names.join(', ')}\nSentence: ${body.text}`, { maxTokens: 2048 });
      return send(res, 200, cleanUnderstanding(out, names));
    }
    if (url.pathname === '/api/meeting-turn' && req.method === 'POST') {
      const b = await jsonBody(req);
      if (!['attendance','entries','close'].includes(b.phase) || typeof b.text !== 'string' || !b.text.trim() || b.text.length > 1500
          || !Array.isArray(b.roster) || b.roster.some(m => !m || typeof m.id !== 'string' || typeof m.name !== 'string' || (m.native != null && typeof m.native !== 'string'))) throw new ServiceError('Invalid meeting turn.', 400);
      const language = b.lang ?? 'en';
      if (b.phase !== 'attendance' && unclearMember(b.text, b.roster.map(({id,name,native}) => ({id,name,native})))) return send(res, 200, {intent:'clarify', fields:{}, marks:{}, memberId:null});
      if (!Object.hasOwn(LANG_NAME, language)) throw new ServiceError('Unsupported meeting language.', 400);
      const service = provider(req);
      const utterance = BULBUL_LANGS.has(language) ? b.text : await service.translate(b.text, SPEECH_LOCALE[language], 'en-IN');
      const out = await service.chat(
        `Interpret one self-help-group meeting utterance in ${LANG_NAME[language]}, English or a mix. Return JSON only. ` +
        'intent is one of attendance, yes, no, entry, edit, usual, question, cash, repeat, clarify. ' +
        'Use repeat when the speaker asks to hear the last prompt again or did not hear or understand it ("say it again", "repeat", "once more") and gives no amount. ' +
        'memberId is the exact roster ID of the person explicitly named, otherwise null. Use both scripts. If a named person is unclear, choose clarify; never substitute the current speaker. ' +
        'For attendance return marks as an object of roster IDs to present or absent. Leave unknown people unmarked. In individual roll call an affirmative/negative answer is yes/no. ' +
        'For entry/edit return fields with only explicitly paid amounts, integer rupees, in savings, repayment, interest or fine. Only repayments actually made count. ' +
        'Money owed, future payments, requests for loans or ambiguous payments need clarification. For corrections choose edit, even when the utterance starts with no. ' +
        'For multiple members, proxy payments or ambiguous names, return clarify. For unclear additive versus replacement edits ask for the final category total. ' +
        'Speech recognition may add a stray minus sign or commas to numbers: "-10,000" means 10000. "Loan nothing" or "लोन कुछ नहीं" means repayment 0, not a rejection. ' +
        'When the current member answers the savings-and-repayment prompt with one amount and no category, treat it as savings. ' +
        'Members often use future tense for money they are handing over now ("2000 डालने वाला हूँ", "100 कर दूँगा", "I will pay 500"): that is an entry for today unless a later day is named (कल, next week, அடுத்த வாரம்). ' +
        'Ignore incidental numbers such as one minute.Separate paid money from owed or promised money. If the category of an actual payment is missing, clarify. ' +
        'For digital payments include fields.digital as the digital portion of the entry, in addition to the category amounts. For a cash note with change include received and change as integer rupees and record only the net categorized contribution. If unclear return clarify. ' +
        'Set replace=true only if the speaker explicitly replaces the whole entry or says a single category was all they paid. Otherwise change only the named fields. ' +
        'Only a plain acceptance/rejection of the pending prompt is yes/no. During final review (pending.kind=review), naming a member to revisit, even just their name, is edit. ' +
        'For the cash phase return cashCount for an actual count; questions about expected cash are question, never cash. Never change an amount to fit balances.',
        JSON.stringify({phase:b.phase, roster:b.roster, current:b.current, pending:b.pending, utterance, original:b.text}),
        {maxTokens:Math.min(4096, 2048 + 24 * b.roster.length), json:true});
      let j;
      try { j = JSON.parse(out.match(/\{[\s\S]*\}/)?.[0] || ''); } catch { j = null; }
      if (!j) console.warn('meeting-turn: unreadable model reply', JSON.stringify(out.slice(0, 300)));
      const unclear = () => send(res, 200, { intent: 'clarify', fields: {}, marks: {}, memberId: null });
      const validAmount = v => Number.isSafeInteger(v) && v >= 0 && v <= 1000000;
      const ids = new Set(b.roster.map(m => m.id));
      if (!j || !['attendance','yes','no','entry','edit','usual','question','cash','repeat','clarify'].includes(j.intent)
          || (j.memberId != null && !ids.has(j.memberId))) return unclear();
      const fields = Object.entries(j.fields || {}).filter(([,v]) => v != null);
      const marks = Object.entries(j.marks || {});
      if (fields.some(([k,v]) => !(AMOUNT_FIELDS.includes(k) || k === 'digital') || !validAmount(v)) ||
          ((j.received != null || j.change != null) && (!validAmount(j.received) || !validAmount(j.change) || j.change > j.received ||
            j.received - j.change + (j.fields?.digital || 0) !== fields.reduce((sum,[k,v]) => sum + (k === 'digital' ? 0 : v), 0))) ||
          marks.some(([id,v]) => !ids.has(id) || !['present','absent'].includes(v)) ||
          (j.intent === 'cash' && !validAmount(j.cashCount)) ||
          (['yes','no','repeat'].includes(j.intent) && (fields.length || marks.length))) return unclear();
      return send(res, 200, {intent:j.intent, memberId:j.memberId ?? null, fields:Object.fromEntries(fields), marks:Object.fromEntries(marks),
        replace:j.replace === true, cashCount:j.intent === 'cash' ? j.cashCount : null});
    }
    throw new ServiceError('Not found.', 404);
  }

  async function jsonBody(req) {
    try { return JSON.parse(await readBody(req, MAX_JSON)); } catch (e) {
      if (e instanceof ServiceError) throw e;
      throw new ServiceError('Invalid request.', 400);
    }
  }

  async function serveStatic(req, res, url) {
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, { error: 'Method not allowed.' });
    let path;
    try { path = decodeURIComponent(url.pathname); } catch { return send(res, 400, { error: 'Bad path.' }); }
    if (path.endsWith('/')) path += 'index.html';
    const file = normalize(join(PUBLIC_DIR, path));
    if (!file.startsWith(PUBLIC_DIR + sep)) return send(res, 403, { error: 'Forbidden.' });
    try {
      const data = await readFile(file);
      send(res, 200, req.method === 'HEAD' ? '' : data, {
        'Content-Type': TYPES[extname(file)] || 'application/octet-stream',
        'Cache-Control': extname(file) === '.html' ? 'no-cache' : 'public, max-age=300'
      });
    } catch {
      send(res, 404, 'Not found', { 'Content-Type': 'text/plain; charset=utf-8' });
    }
  }

  return createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    try {
      if (url.pathname === '/healthz') return send(res, 200, { ok: true });
      if (url.pathname.startsWith('/api/')) return await api(req, res, url);
      return await serveStatic(req, res, url);
    } catch (e) {
      const status = e instanceof ServiceError ? e.status : 500;
      if (!(e instanceof ServiceError)) console.error(e);
      if (!res.headersSent) send(res, status, { error: e instanceof ServiceError ? e.message : 'Internal error.', code: e.code });
    }
  });
}
