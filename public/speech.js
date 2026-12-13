// Speech in and out. Two engines behind one interface:
//  - 'chrome': the browser's own SpeechRecognition + speechSynthesis (free, no key)
//  - 'sarvam': audio recorded here, recognised/synthesised by Sarvam via this app's server
import { SPEECH_LOCALE, BULBUL_LANGS } from './languages.js';

const Recognition = globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;

export const capabilities = {
  chromeListen: !!Recognition,
  chromeSpeak: 'speechSynthesis' in globalThis,
  record: !!(globalThis.MediaRecorder && navigator.mediaDevices?.getUserMedia)
};

export class SpeechError extends Error {
  constructor(message, code) { super(message); this.code = code; }
}

let voicesReady;
function loadVoices() {
  if (!capabilities.chromeSpeak) return Promise.resolve([]);
  voicesReady ||= new Promise(resolve => {
    const have = speechSynthesis.getVoices();
    if (have.length) return resolve(have);
    const done = () => resolve(speechSynthesis.getVoices());
    speechSynthesis.addEventListener('voiceschanged', done, { once: true });
    setTimeout(done, 1500);
  });
  return voicesReady;
}

export async function browserVoiceFor(lang) {
  const locale = SPEECH_LOCALE[lang];
  // Offline, only voices installed on the device can speak; online ones fail silently.
  const voices = (await loadVoices()).filter(v => navigator.onLine !== false || v.localService);
  return voices.find(v => v.lang === locale) || voices.find(v => v.lang?.startsWith(lang)) || null;
}

// ---------- on-device recognition (Chrome's offline speech) ----------
// Newer Chrome can recognise speech on the device once a language pack is installed.
// Older versions name the API differently; both are feature-detected, and typing is the fallback.
let preferLocal = false;
export const setPreferLocal = on => { preferLocal = !!on; };
const wantLocal = () => preferLocal || navigator.onLine === false;

/** 'available' | 'downloadable' | 'downloading' | 'unavailable' for on-device speech in this language. */
export async function offlineSpeechStatus(lang) {
  const locale = SPEECH_LOCALE[lang];
  try {
    if (typeof Recognition?.available === 'function') return await Recognition.available({ langs: [locale], processLocally: true });
    if (typeof Recognition?.availableOnDevice === 'function') return await Recognition.availableOnDevice(locale);
  } catch { /* fall through */ }
  return 'unavailable';
}

/** Download the on-device language pack while online. Resolves true when it is installed or on its way. */
export async function prepareOfflineSpeech(lang) {
  const locale = SPEECH_LOCALE[lang];
  try {
    if (typeof Recognition?.install === 'function') return !!(await Recognition.install({ langs: [locale], processLocally: true }));
    if (typeof Recognition?.installOnDevice === 'function') return !!(await Recognition.installOnDevice(locale));
  } catch { /* not supported */ }
  return false;
}

function keyHeader(key) { return key ? { 'x-sarvam-key': key } : {}; }

// Once Sarvam rejects the key (expired, wrong, out of credit), stop using it for this visit, so the
// microphone and voice fall back to the browser's own speech instead of failing on every turn.
let keyRejected = false;
export const sarvamKeyRejected = () => keyRejected;

async function api(path, init) {
  let res;
  try { res = await fetch(path, init); } catch { throw new SpeechError('Could not reach the app server.', 'network'); }
  const body = await res.json().catch(() => ({}));
  if (!res.ok && body.code === 'bad-key') keyRejected = true;
  if (!res.ok) throw new SpeechError(body.error || `Server error ${res.status}`, body.code || 'server');
  return body;
}

/** JSON call to the server's Sarvam LLM routes (/api/ask, /api/understand). */
export function aiRequest(path, body, key) {
  return api(path, { method: 'POST', headers: { 'Content-Type': 'application/json', ...keyHeader(key) }, body: JSON.stringify(body),
    signal: AbortSignal.timeout(path === '/api/ask' ? 65000 : path === '/api/meeting-turn' ? 45000 : 25000) });
}

// ---------- listening ----------
function listenChrome(lang, { onInterim } = {}) {
  const rec = new Recognition();
  rec.lang = SPEECH_LOCALE[lang];
  if (wantLocal()) { rec.processLocally = true; rec.mode = 'ondevice-only'; }   // ignored by browsers without it
  rec.interimResults = true;
  rec.continuous = true;
  rec.maxAlternatives = 3;
  let previous = '', alternatives = [], ending = false, active = false, failed = false, restart;
  let finish;
  const promise = new Promise((resolve, reject) => {
    finish = () => {
      const choices = (alternatives.length ? alternatives : ['']).map(t => [previous, t].filter(Boolean).join(' '));
      resolve({ text: choices[0], alternatives: choices });
    };
    const start = () => {
      try { rec.start(); active = true; }
      catch (e) { failed = true; reject(e); }
    };
    rec.onresult = e => {
      const results = Array.from(e.results);
      const last = results.pop();
      if (!last) return;
      const prefix = results.map(r => r[0].transcript.trim());
      alternatives = Array.from(last, a => [...prefix, a.transcript.trim()].filter(Boolean).join(' '));
      onInterim?.([previous, alternatives[0]].filter(Boolean).join(' '));
    };
    rec.onerror = e => {
      if (e.error === 'no-speech' || (ending && e.error === 'aborted')) return;
      failed = true;
      const messages = {
        'not-allowed': 'Microphone permission was blocked. Allow it in the address bar or type below.',
        'audio-capture': 'Microphone disconnected or unavailable.',
        'network': 'No internet for speech recognition. Tap the mic to try on-device speech, or type below.',
        'service-not-allowed': 'Offline speech is not installed for this language. Type below; everything else works offline.',
        'language-not-supported': 'This language cannot be heard here (offline speech may not be installed). Type below, or try another speech engine.'
      };
      reject(new SpeechError(messages[e.error] || `Speech recognition stopped (${e.error}).`, e.error));
    };
    rec.onend = () => {
      active = false;
      if (failed) return;
      if (ending) return finish();
      // Chrome can end a session during silence. Keep the user’s turn open across sessions.
      previous = [previous, alternatives[0]].filter(Boolean).join(' ');
      alternatives = [];
      restart = setTimeout(start, 120);
    };
    start();
  });
  function stop() {
    if (ending) return;
    ending = true;
    clearTimeout(restart);
    if (active) rec.stop();
    else finish();
  }
  return { promise, stop, cancel: stop };
}

async function prepareSarvamAudio(recording) {
  // Decode the browser's actual recording, downmix and resample before uploading.
  // Some browsers can record a codec they cannot decode; keep the original in that case.
  let samples;
  try {
    const decoder = new OfflineAudioContext(1, 1, 16000);
    const audio = await decoder.decodeAudioData(await recording.arrayBuffer());
    const renderer = new OfflineAudioContext(1, audio.length, 16000);
    const source = renderer.createBufferSource();
    source.buffer = audio;
    source.connect(renderer.destination);
    source.start();
    samples = (await renderer.startRendering()).getChannelData(0);
  } catch { return recording; }
  let peak = 0;
  for (const sample of samples) peak = Math.max(peak, Math.abs(sample));
  if (peak < 0.0001) throw new SpeechError('The microphone recorded silence. Check the selected input in your browser’s microphone settings.', 'silent-input');
  if (44 + samples.length * 2 > 5 * 1024 * 1024) return recording;
  const wav = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(wav);
  const label = (offset, value) => { for (let i = 0; i < value.length; i++) view.setUint8(offset + i, value.charCodeAt(i)); };
  label(0, 'RIFF'); view.setUint32(4, wav.byteLength - 8, true); label(8, 'WAVE'); label(12, 'fmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, 16000, true); view.setUint32(28, 32000, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  label(36, 'data'); view.setUint32(40, samples.length * 2, true);
  const gain = Math.min(4, Math.max(1, 0.5 / peak));
  for (let i = 0; i < samples.length; i++) view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, samples[i] * gain)) * 32767, true);
  return new Blob([wav], { type: 'audio/wav' });
}

function listenSarvam(lang, { onInterim, key } = {}) {
  let recorder, ending = false, cancelled = false;
  const controller = new AbortController();
  function stop() {
    ending = true;
    if (recorder?.state === 'recording') recorder.stop();
  }
  const promise = (async () => {
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); }
    catch { throw new SpeechError('Microphone permission was blocked. Allow it in the address bar, or type instead.', 'not-allowed'); }
    const chunks = [];
    try {
      if (ending) return { text: '', alternatives: [] };
      const type = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg', 'audio/mp4'].find(t => MediaRecorder.isTypeSupported?.(t));
      recorder = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
      recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
      await new Promise((resolve, reject) => {
        recorder.onerror = e => reject(e.error || new SpeechError('Recording failed.', 'recording'));
        recorder.onstop = () => ending ? resolve() : reject(new SpeechError('Microphone recording was interrupted. Tap to try again.', 'interrupted'));
        recorder.start(1000);
        onInterim?.(`Listening on ${stream.getAudioTracks()[0]?.label || 'microphone'}… tap to finish`);
      });
    } finally { stream.getTracks().forEach(t => t.stop()); }
    if (cancelled || !chunks.length) return { text: '', alternatives: [] };
    onInterim?.('Recognising…');
    const blob = await prepareSarvamAudio(new Blob(chunks, { type: recorder.mimeType || 'audio/webm' }));
    if (cancelled) return { text: '', alternatives: [] };
    const body = await api(`/api/stt?lang=${encodeURIComponent(SPEECH_LOCALE[lang])}`, {
      method: 'POST', headers: { 'Content-Type': blob.type, ...keyHeader(key) }, body: blob, signal: controller.signal
    });
    return { text: body.text, alternatives: [body.text] };
  })();
  return { promise, stop, cancel() { cancelled = true; controller.abort(); stop(); } };
}

export function listen(engine, lang, opts) {
  if (engine === 'sarvam') {
    if (!capabilities.record) throw new SpeechError('This browser cannot record audio. Type instead.', 'unsupported');
    return listenSarvam(lang, opts);
  }
  if (!capabilities.chromeListen) throw new SpeechError('This browser has no built-in speech recognition. Use Chrome or Edge, type, or set a Sarvam key.', 'unsupported');
  return listenChrome(lang, opts);
}

// ---------- speaking ----------
let current = null;
// Stopping ends the line at once: a paused <audio> never fires "ended", so its wait is settled here.
let settle = null, generation = 0;
export function stopSpeaking() {
  generation++;
  if (current) { current.pause(); current = null; }
  settle?.(); settle = null;
  if (capabilities.chromeSpeak) speechSynthesis.cancel();
}

async function speakSarvam(text, lang, key) {
  const token = generation;
  const { audio } = await api('/api/tts', {
    method: 'POST', headers: { 'Content-Type': 'application/json', ...keyHeader(key) },
    body: JSON.stringify({ text, lang: SPEECH_LOCALE[lang] })
  });
  if (token !== generation) return;   // stopped while the audio was being fetched
  const el = new Audio(`data:audio/wav;base64,${audio}`);
  current = el;
  await new Promise(resolve => { settle = resolve; el.onended = el.onerror = resolve; el.play().catch(resolve); });
  if (current === el) { current = null; settle = null; }
}

async function speakBrowser(text, lang, { rate = 0.95, pitch = 1 } = {}) {
  const token = generation;
  const voice = await browserVoiceFor(lang);
  if (!voice) return false;
  if (token !== generation) return true;   // stopped before it began
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.voice = voice; u.lang = voice.lang; u.rate = rate; u.pitch = pitch;
  await new Promise(resolve => {
    settle = resolve;
    u.onend = u.onerror = resolve;
    // Chrome sometimes never fires onend; do not hang the meeting on it.
    setTimeout(resolve, 2500 + text.length * 110);
    speechSynthesis.speak(u);
  });
  return true;
}

/**
 * Speak a line. Returns 'sarvam' | 'browser' | 'none' (no voice for this language:
 * the line stays on screen and the meeting carries on).
 */
export async function speak(text, lang, { engine, key, sarvamReady, rate, pitch } = {}) {
  sarvamReady = sarvamReady && BULBUL_LANGS.has(lang);
  stopSpeaking();
  if (engine === 'sarvam' && sarvamReady) {
    try { await speakSarvam(text, lang, key); return 'sarvam'; } catch { /* fall back to the browser voice */ }
  }
  if (await speakBrowser(text, lang, { rate, pitch })) return 'browser';
  if (engine !== 'sarvam' && sarvamReady) {
    try { await speakSarvam(text, lang, key); return 'sarvam'; } catch { /* nothing else to try */ }
  }
  return 'none';
}
