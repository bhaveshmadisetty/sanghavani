// Sanghavani app: a group's voice ledger.
// Groups -> group ledger (health, reminders, "ask the ledger", past meetings) -> a meeting run by voice:
// attendance -> one spoken entry per present member (read back with checks, confirmed) -> cash count -> sealed summary.
import { parseEntry, parseAttendance, parseAmount, needsPaymentClarification, asksExpectedCash, asksRepeat, rollCallAnswer, formatINR, FIELDS, unclearMember } from './parser.js';
import { newMeeting, preview, commitEntry, correctEntry, totals, closeMeeting, finalSeal, shortSeal, verifyChain, toCSV, summaryText, cashBreakdown, paymentTotal, expectedCount } from './ledger.js';
import { line, readback, fieldLabel } from './i18n.js';
import { listen, speak, stopSpeaking, capabilities, browserVoiceFor, aiRequest, setPreferLocal, offlineSpeechStatus, prepareOfflineSpeech, sarvamKeyRejected } from './speech.js';
import { SEED_GROUPS, DEMO_SCRIPTS, seedHistory, showcaseGroup, showcaseScript } from './data.js';
import { rulesOf, dueTotal, loanLimit, meetingsOf, usualEntry, entryChecks, memberFlags, groupFlags, groupHealth, DEFAULT_RULES } from './insights.js';
import { answerQuestion, dontKnow, isQuestion, ledgerContext, CHECK_LABEL } from './assistant.js';
import { toTanglish, hasTamil } from './translit.js';
import { LANG_NAME, SPEECH_LOCALE, BULBUL_LANGS, NATIVE_LANGS } from './languages.js';
import { startDemoAudio, stopDemoAudio, speakDemoLine } from './demo-audio/player.js';
import { initPageLanguage } from './ui-text.js';
import { passbookLine, passbookText } from './passbook.js';
import { bankFile, bankFileSummary } from './bankfile.js';
import { parseOutsideLoans, debtCheck, debtSummary, kindLabel } from './debt.js';
import { createGroupKey, keyFingerprint, passportRecord, signPassport, verifyUrl } from './passport.js';
initPageLanguage();

// ---------- offline ----------
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { /* works online without it */ });
function renderNet() {
  const off = navigator.onLine === false;
  document.getElementById('netPill').hidden = !off;
  if (!off) setPreferLocal(false);
}
addEventListener('online', renderNet);
addEventListener('offline', renderNet);
renderNet();

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sleep = ms => new Promise(r => setTimeout(r, ms));
$('editorForm').elements.lang.replaceChildren(...Object.entries(LANG_NAME).map(([code,name]) => new Option(name, code)));
const meetingLanguage = $('meetingLanguage');
meetingLanguage.add(new Option('Meeting language', ''));
for (const [code, name] of Object.entries(LANG_NAME)) meetingLanguage.add(new Option(name, code));
let nextLanguage = '';
const RECOVERY = 'sanghavani:active:v1';
let promptVersion = 0;

// ---------- storage (best effort: the app works without it) ----------
const STORE = 'sanghavani:v2';
const SETTINGS_KEY = 'sanghavani:v1:settings';
const TAB_KEY = 'sanghavani:v1:key';
const freshStore = () => ({ groups: structuredClone(SEED_GROUPS), history: seedHistory(), seeded: SEED_GROUPS.map(g => g.id) });
function loadStore() {
  try { const s = JSON.parse(localStorage.getItem(STORE)); if (Array.isArray(s?.groups) && Array.isArray(s.history)) return addNewSeeds(s); } catch { /* private mode */ }
  return freshStore();
}
// Demo groups added after a browser first saved its books (the Kannada group) are added once;
// a group the user deleted later is not brought back.
function addNewSeeds(s) {
  s.seeded ||= s.groups.map(g => g.id);
  const fresh = SEED_GROUPS.filter(g => !s.seeded.includes(g.id) && !s.groups.some(x => x.id === g.id));
  if (!fresh.length) return s;
  const ids = new Set(fresh.map(g => g.id));
  s.groups.push(...structuredClone(fresh));
  s.history.push(...seedHistory().filter(h => ids.has(h.groupId)));
  s.seeded.push(...ids);
  return s;
}
function saveStore() { try { localStorage.setItem(STORE, JSON.stringify(store)); return true; } catch { return false; } }
function loadSettings() {
  const base = { engine: 'auto', rate: 0.95, tanglish: false };
  try { return { ...base, ...JSON.parse(localStorage.getItem(SETTINGS_KEY)) }; } catch { return base; }
}
function saveSettings() { try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch { /* ignore */ } }
function tabKey() { try { return sessionStorage.getItem(TAB_KEY) || ''; } catch { return ''; } }
function setTabKey(k) { try { k ? sessionStorage.setItem(TAB_KEY, k) : sessionStorage.removeItem(TAB_KEY); } catch { /* ignore */ } }

let store = loadStore();
const settings = loadSettings();

// Another tab saved: take its books, so this tab neither hides new groups nor overwrites them with a stale copy.
// A meeting in progress keeps its own state; it is merged into the fresh books when it closes.
window.addEventListener('storage', e => {
  if (e.key === STORE || e.key === null) {
    store = loadStore();
    if (!inMeeting() && S.phase !== 'done') render();
  }
  if (e.key === SETTINGS_KEY) { Object.assign(settings, loadSettings()); if (!inMeeting()) render(); }
});
const server = { sarvam: false, keyFromUi: true, reachable: false };

// ---------- state ----------
const S = {
  phase: 'setup',            // setup | group | attendance | entries | close | done
  viewId: null,              // group shown on the ledger page
  group: null, meeting: null, meetings: [],
  pending: null,             // { kind: 'attendance' } | { kind: 'entry', memberId, fields, assumed, notes }
  currentId: null,
  listening: null, speaking: false,
  demo: null,                // { script, i }
  busy: false
};

const sarvamReady = () => !sarvamKeyRejected() && (server.sarvam || (server.keyFromUi && !!tabKey()));
function engine() {
  if (settings.engine === 'auto') return sarvamReady() ? 'sarvam' : 'chrome';
  return settings.engine;
}
const inMeeting = () => ['attendance', 'entries', 'close'].includes(S.phase);
const lang = () => (inMeeting() || S.phase === 'done' ? S.group?.lang : groupById(S.viewId)?.lang) || 'ta';
const groupById = id => store.groups.find(g => g.id === id);
const member = id => S.group.members.find(m => m.id === id);
const present = () => S.group.members.filter(m => S.meeting.attendance[m.id] === 'present');
const nameOf = m => m.native || m.name;
// Display only: with Tanglish on, Tamil script on screen is shown in English letters. Speech and parsing are unchanged.
const show = (text, displayLang = lang()) =>
  displayLang === 'ta' && settings.tanglish && hasTamil(text) ? toTanglish(text) : text ?? '';

// ---------- log + speaking ----------
function addBubble(kind, who, text, gloss = '', log = $('log')) {
  const div = document.createElement('div');
  div.className = `bubble ${kind}`;
  div.innerHTML = `<div class="who">${esc(who)}</div><div class="txt" data-raw="${esc(text)}">${esc(show(text))}</div>${gloss ? `<div class="gloss">${esc(gloss)}</div>` : ''}`;
  log.append(div);
  log.scrollTop = log.scrollHeight;
  return div;
}

// Notes describe one moment ("nothing was heard"); drop them once the conversation has moved past them.
function clearStaleNotes(log = $('log')) {
  log.querySelectorAll('.bubble.transient').forEach(n => { if (n !== log.lastElementChild) n.remove(); });
}

async function say({ say: text, gloss, translate }, log) {
  let voiceLang = lang();
  if (translate) {
    gloss = '';
    const meeting = S.meeting, wasMeeting = inMeeting();
    if (sarvamReady()) {
      try {
        const reply = await aiRequest('/api/translate', { text, target: SPEECH_LOCALE[voiceLang] }, tabKey());
        // Drop the line if the meeting moved on, or the ledger page was left, while it was being translated.
        if ((wasMeeting ? S.meeting !== meeting || !inMeeting() : inMeeting()) || lang() !== voiceLang) return;
        gloss = text;
        text = reply.text;
      } catch { voiceLang = 'en'; }
    } else voiceLang = 'en';
  }
  if (inMeeting()) render();   // show the read-back card while it is being spoken
  clearStaleNotes(log);
  addBubble('app', 'Sanghavani', text, gloss, log);
  S.speaking = true; renderMic();
  const how = S.demo && S.group?.id === 'showcase' ? await speakDemoLine('Sanghavani', text)
    : await speak(text, voiceLang, { engine: engine(), key: tabKey(), sarvamReady: sarvamReady(), rate: settings.rate });
  if (how === 'none') await readPause(Math.min(3500, 900 + text.length * 25));   // give people time to read
  S.speaking = false; renderMic();
}

// A member may answer before the read-back ends: hush() cuts the voice (or the reading pause) short,
// and an answer given while the previous turn is still finishing runs as soon as it has.
let skipRead = null, queuedAnswer = null;
const readPause = ms => new Promise(resolve => {
  const t = setTimeout(resolve, ms);
  skipRead = () => { clearTimeout(t); resolve(); };
});
function hush() { stopSpeaking(); skipRead?.(); skipRead = null; }
function answerNow(fn) {
  if (!S.speaking) return fn();
  stopDemo(); hush();
  if (S.busy) queuedAnswer = fn;
  else setTimeout(fn, 30);   // let the spoken line finish settling first
}

// ---------- turn driver ----------
async function ask(lineObj) {
  ++promptVersion;
  S.lastPrompt = lineObj;   // "what did you ask?" repeats this
  if (inMeeting()) render();
  await say(lineObj);
  if (!inMeeting()) return;
  // Run the next turn after the current one has finished handling (it may still hold S.busy).
  setTimeout(() => {
    if (S.busy || !inMeeting()) return;
    if (S.demo) demoStep();
  }, 0);
}

function canListen() {
  return engine() === 'sarvam' ? capabilities.record : capabilities.chromeListen;
}

async function startListening() {
  if (S.listening || S.speaking || S.busy) return;
  const version = promptVersion;
  if (S.demo) stopDemo();
  let handle;
  try {
    handle = listen(engine(), lang(), { key: tabKey(), onInterim: t => { $('interim').textContent = t; } });
  } catch (e) { return notice(e.message); }
  S.listening = handle; renderMic();
  $('log').querySelectorAll('.bubble.transient').forEach(n => n.remove());
  try {
    const { text, alternatives } = await handle.promise;
    if (S.listening !== handle) return;
    S.listening = null; renderMic();
    $('interim').textContent = '';
    if (version !== promptVersion || !inMeeting()) return;
    if (!text.trim()) return recoverEmptyRecording('The recording contained no words.');
    await heard(text, alternatives);
  } catch (e) {
    if (S.listening !== handle) return;
    S.listening = null; renderMic();
    $('interim').textContent = '';
    if (['no-speech', 'silent-input'].includes(e.code)) return recoverEmptyRecording(e.message);
    notice(e.message);
    // No internet for Chrome speech, a blocked or missing mic: carry on by typing the same words.
    if (e.code === 'network') setPreferLocal(true);   // the next tap tries on-device speech
    if (['network', 'not-allowed', 'audio-capture', 'unsupported', 'service-not-allowed', 'language-not-supported'].includes(e.code)) {
      notice('You can keep going: type the same words below. The read-back and seal work the same way.');
      $('typeInput').focus();
    }
  }
}

function recoverEmptyRecording(message) {
  notice(message);
  if (S.phase !== 'attendance') return;
  if (S.pending?.kind === 'attendance') return ask(attendanceBack());
  return askNextAttendance();
}

function discardRecording() {
  S.listening?.cancel();
  S.listening = null;
  $('interim').textContent = '';
}

function notice(msg, log) { addBubble('sys', 'Note', msg, '', log).classList.add('transient'); }

// Pick the alternative transcript that yields the most ledger information.
function best(alts, score) {
  let top = alts[0], topScore = -1;
  for (const a of alts) { const s = score(a); if (s > topScore) { top = a; topScore = s; } }
  return top;
}

async function heard(text, alternatives = [text], who) {
  if (S.busy || !inMeeting()) return;
  S.busy = true;
  renderMic();
  try {
    const members = S.group.members;
    const L = lang();
    let meaning, shown = false;
    if (S.lastPrompt && asksRepeat(text) && !Object.keys(parseEntry(text, { members, lang: L }).fields).length) {
      addBubble('member', who || (S.phase === 'entries' ? member(S.currentId)?.name : 'Leader'), text);
      return await ask(S.lastPrompt);
    }
    if (S.phase !== 'attendance' && unclearMember(text, members)) {
      addBubble('member', who || 'Leader', text);
      return await clarifyPayment('oneMember');
    }
    // A plain "yes" / "no" ("सही है", "హా", "ok") with no names or amounts is settled by the rules.
    // Sent to the AI, it can come back as attendance marks or a fresh entry and loop the question.
    const quick = parseEntry(text, { members, lang: L });
    const plainAnswer = quick.confirm && !Object.keys(quick.fields).length && !quick.memberId && !quick.usual
      && !Object.keys(parseAttendance(text, { members })).length;
    if (sarvamReady() && !S.isDemo && !who?.startsWith('Tapped') && !plainAnswer) {
      const meeting = S.meeting;
      const phase = S.phase;
      addBubble('member', who || (phase === 'entries' ? member(S.currentId)?.name : 'Leader'), text);
      try {
        meaning = await aiRequest('/api/meeting-turn', { phase, text, lang: L,
          roster: members.map(({id,name,native}) => ({id,name,native})),
          current: S.currentId, pending: S.pending }, tabKey());
      } catch (error) {
        if (S.meeting !== meeting || S.phase !== phase) return;
        if (error.code !== 'no-answer') notice(error.message);
        if (phase !== 'attendance' && error.code !== 'no-answer') return;
        // Preserve confirmed attendance and offer named yes/no buttons even during an outage.
        meaning = { intent: 'clarify', marks: {}, fields: {} };
      }
      if (S.meeting !== meeting || S.phase !== phase) return;
      if (meaning?.intent === 'repeat' && S.lastPrompt) return await ask(S.lastPrompt);
      // An empty "clarify" means the AI could not read the turn: let the tested rule parser try it.
      if (meaning?.intent === 'clarify' && !Object.keys(meaning.fields || {}).length && !Object.keys(meaning.marks || {}).length) {
        meaning = null; shown = true;
      }
    }
    if (S.phase === 'attendance') {
      if (!meaning) text = best(alternatives, a => Object.keys(parseAttendance(a, { members })).length);
      if (!meaning && !shown) addBubble('member', who || 'Leader', text);
      await onAttendance(text, meaning);
    } else if (S.phase === 'entries') {
      if (!meaning && !needsPaymentClarification(text)) text = best(alternatives, a => { const r = parseEntry(a, { members, lang: L }); return Object.keys(r.fields).length * 2 + (r.confirm || r.usual ? 1 : 0); });
      if (!meaning && !shown) addBubble('member', who || member(S.currentId)?.name || 'Member', text);
      await onEntry(text, meaning);
    } else if (S.phase === 'close') {
      if (!meaning && !shown) addBubble('member', who || 'Leader', text);
      await onCash(text, meaning);
    }
  } finally {
    S.busy = false;
    render();
    const next = queuedAnswer;
    queuedAnswer = null;
    if (next && inMeeting()) next();
  }
}

// ---------- phase handlers ----------
async function onAttendance(text, meaning) {
  const members = S.group.members;
  const r = meaning ? { confirm: ['yes','no'].includes(meaning.intent) ? meaning.intent : null } : parseEntry(text, { members, lang: lang() });
  const marks = meaning ? (meaning.intent === 'attendance' ? meaning.marks : {}) : parseAttendance(text, { members });
  if (S.pending?.kind === 'rollCall') {
    // The AI may only mark people the speaker actually named ("सब आ गए", "Meena absent"). From a
    // misheard answer ("साबित कागज़") it must not invent the whole register: ask the same name again.
    const named = meaning ? Object.keys(parseAttendance(text, { members })).length > 0 : true;
    if (Object.keys(marks).length && named) Object.assign(S.meeting.attendance, marks);
    else if (r.confirm) S.meeting.attendance[S.pending.memberId] = r.confirm === 'yes' ? 'present' : 'absent';
    else if (rollCallAnswer(text)) S.meeting.attendance[S.pending.memberId] = rollCallAnswer(text);   // "आई है", "हाज़िर", "छुट्टी पर है"
    else return ask(line(lang(), 'rollCall', nameOf(member(S.pending.memberId)), true));
    return askNextAttendance();
  }
  if (S.pending?.kind === 'attendance') {
    const named = meaning ? Object.keys(parseAttendance(text, { members })).length > 0 : true;
    const changes = Object.entries(marks).some(([id, v]) => S.meeting.attendance[id] !== v);
    if (Object.keys(marks).length && named && changes) { Object.assign(S.meeting.attendance, marks); return ask(attendanceBack()); }
    if (Object.keys(marks).length && !changes && !r.confirm) return beginEntries();   // the same register said again = agreement
    if (r.confirm === 'yes') return beginEntries();
    if (r.confirm === 'no') { S.meeting.attendance = {}; return askNextAttendance(); }
    return ask(line(lang(), 'yesOrNo'));
  }
  Object.assign(S.meeting.attendance, marks);
  return askNextAttendance(!Object.keys(marks).length);
}

function askNextAttendance(explain = false) {
  const next = S.group.members.find(m => !S.meeting.attendance[m.id]);
  if (!next) {
    S.pending = { kind: 'attendance' };
    return ask(attendanceBack());
  }
  S.pending = { kind: 'rollCall', memberId: next.id };
  return ask(line(lang(), 'rollCall', nameOf(next), explain));
}

function attendanceBack() {
  const p = present().map(nameOf);
  const a = S.group.members.filter(m => S.meeting.attendance[m.id] === 'absent').map(nameOf);
  return line(lang(), 'attendanceBack', p, a);
}

async function beginEntries() {
  S.pending = null;
  S.phase = 'entries';
  if (!present().length) return beginClose();
  return nextMember();
}

async function nextMember() {
  S.resumeNext = false;
  const next = present().find(m => !S.meeting.entries[m.id]);
  if (!next) return beginClose();
  S.currentId = next.id;
  S.pending = S.drafts.get(next.id) || null;
  S.drafts.delete(next.id);
  render();
  if (S.pending) return ask(entryBack());
  return ask(line(lang(), 'ask', nameOf(next)));
}

function clarifyPayment(key = 'clarifyPayment') {
  if (S.pending?.kind === 'entry') S.pending.restate = true;
  return ask(line(lang(), key));
}

async function onEntry(text, meaning) {
  let fromRules = false;
  // If the AI heard no amount but the rule parser reads one ("मेरा रकम है 10,000"), trust the rules.
  // The read-back still asks her to confirm, and the rule path keeps its own owed/future-payment checks.
  if (meaning && !Object.keys(meaning.fields || {}).length && ['entry', 'edit', 'no', 'clarify'].includes(meaning.intent)) {
    const rules = parseEntry(text, { members: S.group.members, lang: lang() });
    if (Object.keys(rules.fields).length) { meaning = null; fromRules = true; }
  }
  const r = meaning ? { ...meaning, confirm: ['yes','no'].includes(meaning.intent) ? meaning.intent : null, usual: meaning.intent === 'usual' }
    : parseEntry(text, { members: S.group.members, lang: lang() });
  let fields = r.fields;
  const hasFields = Object.keys(fields).length > 0;
  const edit = meaning ? meaning.intent === 'edit' : r.memberId && S.meeting.entries[r.memberId] && hasFields;
  const question = meaning ? meaning.intent === 'question' : isQuestion(text);
  // "Meena ko 5000 ka loan chahiye": a loan request is answered from the lending rules, never booked.
  if (!meaning && r.request && !hasFields) {
    await answer(text, { self: member(r.memberId || S.currentId) });
    return ask(S.pending ? entryBack() : line(lang(), 'ask', nameOf(member(S.currentId))));
  }
  // "Meena is absent" / "Meena aayi nahi" during the payment round: mark her absent and move on.
  if (!meaning && r.absent && !S.meeting.entries[r.memberId || S.currentId]) {
    const id = r.memberId || S.currentId;
    S.meeting.attendance[id] = 'absent';
    S.drafts.delete(id);
    if (S.pending?.memberId === id) S.pending = null;
    render();
    await say(line(lang(), 'markedAbsent', nameOf(member(id))));
    if (!inMeeting()) return;
    return nextMember();
  }
  if (!meaning && !fromRules && r.assumed && r.unparsed.length && !r.confirm &&
    r.unparsed.some(word => !['rupees','rs','रुपये','रुपए','ரூபாய்'].includes(word))) return clarifyPayment();
  if (!meaning && (r.leftover.length || /\b(?:more|additional|extra|upi|digital|change|owe|tomorrow)\b|और जोड़|ज़्यादा जोड़|यूपीआई|कल दूँ|சில்லறை|கூடுதலாக/i.test(text))) return clarifyPayment();
  if (meaning && !['yes','no','entry','edit','usual','question'].includes(meaning.intent)) {
    return clarifyPayment();
  }
  if (question && (meaning || (!hasFields && !r.confirm))) {
    await answer(text, { self: member(r.memberId || S.currentId) });
    return ask(S.pending ? entryBack() : line(lang(), 'ask', nameOf(member(S.currentId))));
  }
  if (edit && !r.memberId && !S.pending && !S.meeting.entries[S.currentId]) return ask(line(lang(), 'whichMember'));
  if (r.memberId && (hasFields || edit || !question)) {
    if (S.meeting.attendance[r.memberId] !== 'present') return ask(line(lang(), 'memberAbsent', nameOf(member(r.memberId))));
    if (r.memberId !== S.currentId) {
      if (S.pending) S.drafts.set(S.currentId, S.pending);
      S.currentId = r.memberId;
      S.pending = S.drafts.get(r.memberId) || null;
      S.drafts.delete(r.memberId);
    }
  }
  const notes = [];
  // "2000 डालने वाला हूँ" is often how people speak while handing money over. With clear amounts,
  // read them back and let her confirm they are paid today; with no amounts, ask what was paid.
  if (!meaning && needsPaymentClarification(text)) {
    if (!hasFields || r.assumed) return clarifyPayment('actualPayment');
    notes.push({ key: 'spokenAsFuture' });
  }
  const m = member(S.currentId);
  const previous = S.meeting.entries[m.id];

  if (previous && !S.pending && r.confirm === 'no' && !hasFields) return nextMember();
  if (S.pending?.kind === 'entry') {
    // After "the repayment exceeds her balance" there is nothing to accept: the prompt asked for amounts.
    const overpaid = preview(m, S.pending.fields).overpaid;
    if (r.confirm === 'yes' && !hasFields && !overpaid) return confirmEntry();
    if (hasFields) {
      // "illa, semippu 100" corrects only what was said; a fresh full sentence replaces the entry.
      // A repayment the balance rejected is dropped unless she says it again.
      const { repayment: _rejected, ...kept } = S.pending.fields;
      const base = overpaid ? kept : S.pending.fields;
      // Memory: an amount said while confirming ("₹40 interest too") is added to what she already said.
      // Start fresh only when she asks to, or when either turn's amounts were placed by register order.
      const fresh = meaning?.replace || S.pending.assumed || (!meaning && r.assumed);
      const merged = fresh ? fields : { ...base, ...fields };
      S.pending = { ...S.pending, restate:false, fields: merged, assumed: r.confirm === 'no' ? S.pending.assumed && r.assumed : r.assumed, notes: [] };
      return ask(entryBack());
    }
    if (r.confirm === 'no') { S.pending = null; return previous ? nextMember() : ask(line(lang(), 'sayAgain')); }
    // Only a read-back is a yes/no question; after an amount request, ask for the amounts again.
    if (S.pending.restate) return clarifyPayment();
    if (overpaid) return ask(entryBack());
    return ask(line(lang(), 'yesOrNo'));
  }

  if (edit && !hasFields) return ask(line(lang(), 'askCorrection', nameOf(m)));

  if (r.usual) {
    fields = { ...usualEntry(m, S.group, S.meetings), ...fields };
    notes.push({ key: 'usualUsed' });
  } else if (!Object.keys(fields).length && question) {
    // A member can ask about her own account in the middle of the meeting.
    await answer(text, { self: m });
    return ask(line(lang(), 'ask', nameOf(m)));
  }
  if (!Object.keys(fields).length) return ask(line(lang(), 'notHeard'));
  if (previous && !meaning?.replace) fields = { ...previous.fields, ...fields };
  S.pending = { kind: 'entry', memberId: S.currentId, fields, assumed: r.assumed && !r.usual, notes };
  return ask(entryBack());
}

function entryBack() {
  const m = member(S.pending.memberId);
  if ((S.pending.fields.digital || 0) > paymentTotal(S.pending.fields)) return line(lang(), 'clarifyPayment');
  const checks = entryChecks(m, S.group, S.meetings, S.pending.fields);
  if (preview(m, S.pending.fields).overpaid) return line(lang(), 'fixRepayment', nameOf(m), m.loan);
  if (S.meeting.entries[m.id]) checks.unshift({ key: 'revision', args: [] });
  const reply = readback(lang(), nameOf(m), S.pending.fields, preview(m, S.pending.fields),
    { assumed: S.pending.assumed, notes: [...(S.pending.notes || []), ...checks] });
  if (S.pending.fields.digital) {
    const split = line(lang(), 'split', S.pending.fields.digital, paymentTotal(S.pending.fields) - S.pending.fields.digital);
    reply.say += ' ' + split.say;
    if (reply.gloss) reply.gloss += ' ' + split.gloss;
  }
  return reply;
}

async function confirmEntry() {
  if ($('paymentDetails').open && $('paymentForm').dataset.changed) return notice('Check the payment details before confirming this entry.');
  if (S.pending.restate) return clarifyPayment();
  const m = member(S.pending.memberId);
  if (preview(m, S.pending.fields).overpaid) return ask(entryBack());
  if ((S.pending.fields.digital || 0) > paymentTotal(S.pending.fields)) return ask(entryBack());
  if (S.meeting.entries[m.id]) correctEntry(S.meeting, m.id, S.pending.fields);
  else commitEntry(S.meeting, m.id, S.pending.fields);
  S.pending = null;
  S.justSealed = m.id;   // plays the stamp on her card once
  setTimeout(() => { if (S.justSealed === m.id) S.justSealed = null; }, 2500);
  S.resumeNext = true;
  render();
  await say(line(lang(), 'saved', nameOf(m)));
  if (!inMeeting() || !S.resumeNext) return;
  return nextMember();
}

async function beginClose() {
  S.phase = 'close';
  S.pending = null;
  $('closeAnywayBtn').hidden = true;
  S.currentId = null;
  render();
  return ask(cashPrompt());
}

function cashPrompt() {
  const {expected,opening,digital} = cashBreakdown(S.meeting);
  if (S.meeting.countScope === 'receipts') return line(lang(), 'cashReceipts', expectedCount(S.meeting));
  return opening || digital ? line(lang(), 'boxExpected', expected) : line(lang(), 'expectedCash', expected);
}

async function onCash(text, meaning) {
  const local = meaning ? null : parseEntry(text, { members: S.group.members, lang: lang() });
  if (meaning?.intent === 'edit' || local?.memberId && !isQuestion(text)) {
    const memberId = meaning?.memberId || local?.memberId;
    if (!memberId) return ask(line(lang(), 'whichMember'));
    if (!S.meeting.entries[memberId]) return ask(line(lang(), 'memberAbsent', nameOf(member(memberId))));
    S.phase = 'entries';
    S.currentId = memberId;
    S.pending = null;
    $('closeAnywayBtn').hidden = true;
    if (!meaning && !Object.keys(local.fields).length) return ask(line(lang(), 'askCorrection', nameOf(member(memberId))));
    return onEntry(text, meaning);
  }
  if (S.pending?.kind === 'review') {
    if (meaning ? meaning.intent === 'yes' : local.confirm === 'yes' && !Object.keys(local.fields).length && !local.usual && !local.memberId) return finish();
    if (meaning ? meaning.intent !== 'cash' : parseAmount(text, lang()) === null) return ask(line(lang(), 'review'));
  }
  const expected = expectedCount(S.meeting);
  if (meaning ? meaning.intent !== 'cash' : asksExpectedCash(text)) return ask(cashPrompt());
  const amount = meaning ? meaning.cashCount : parseAmount(text, lang());
  if (amount === null) return ask(cashPrompt());
  S.meeting.cashCounted = amount;
  const diff = amount - expected;
  if (diff === 0) return reviewMeeting();
  S.pending = null;
  $('closeAnywayBtn').hidden = false;
  return ask(line(lang(), diff < 0 ? 'cashShort' : 'cashExtra', Math.abs(diff)));
}

function reviewMeeting() {
  $('closeAnywayBtn').hidden = true;
  S.pending = { kind: 'review' };
  return ask(line(lang(), 'review'));
}

function finish() {
  stopDemo();
  const previousStore = store;
  const before = S.group.members.map(({ id, savings, loan }) => ({ id, savings, loan }));
  const updated = closeMeeting(S.group, S.meeting);
  if (!S.isDemo) {
    store = {...store, groups:store.groups.map(g => g.id === updated.id ? updated : g), history:[...store.history]};
    store.history.unshift({ groupId: S.group.id, groupName: S.group.name, date: S.meeting.date,
      total: totals(S.meeting).total, seal: finalSeal(S.meeting), cash: S.meeting.cashCounted, meeting: S.meeting, before });
    const keep = new Map();
    store.history = store.history.filter(h => { const n = (keep.get(h.groupId) || 0) + 1; keep.set(h.groupId, n); return n <= 60; });
    if (!saveStore()) {
      store = previousStore;
      S.meeting.closed = false;
      notice('The browser could not save the closed meeting. Your review is still open. Free storage and confirm again.');
      return;
    }
  }
  S.phase = 'done';
  clearRecovery();
  renderDone();
  render();
}

// ---------- questions ----------
/** Keep preset lookups deterministic and use the local model for open-ended ledger questions. */
let lastAnswer = null;   // { groupId, memberId, intent } of the last rule answer, for follow-ups like "why?"
async function answer(question, { self = null, log } = {}) {
  const group = inMeeting() ? S.group : groupById(S.viewId);
  const meetings = inMeeting() ? S.meetings : meetingsOf(store.history, group.id);
  const previous = lastAnswer?.groupId === group.id ? lastAnswer : null;
  // The rules read and write Hindi, Tamil, English, Kannada, Telugu and Malayalam. Any other language is bridged through
  // English with Sarvam: the question is translated in, the rule's answer is translated back out.
  // Without a key the rules still try (names and digits work in any script) and answer in English.
  const native = NATIVE_LANGS.includes(group.lang);
  let asked = question;
  if (!native && sarvamReady() && /[^\x00-\x7f]/.test(question)) {
    try { asked = (await aiRequest('/api/translate', { text: question, source: SPEECH_LOCALE[group.lang], target: 'en-IN' }, tabKey())).text || question; }
    catch { /* keep the original words */ }
  }
  const reply = r => native ? r : { say: r.say, translate: true };
  const rule = answerQuestion(asked, { group, meetings, lang: native ? group.lang : 'en', self, previous });
  if (rule) lastAnswer = { groupId: group.id, memberId: rule.memberId, intent: rule.intent };
  const preset = (ASK_EXAMPLES[group.lang] || ASK_EXAMPLES.en)(group).includes(question);
  if (rule && (!server.localAI || preset)) return say(reply(rule), log);
  if (server.localAI || sarvamReady()) {
    const status = document.createElement('p');
    status.setAttribute('role', 'status');
    status.textContent = ({ ta: 'கணக்கைப் பார்க்கிறேன்…', hi: 'हिसाब देख रही हूँ…', en: 'Checking the ledger…' })[group.lang] || 'Checking the ledger…';
    (log || $('log')).append(status);
    try {
      const { answer: text, source } = await aiRequest('/api/ask', { question, lang: group.lang, context: ledgerContext(group, meetings, undefined, self) }, tabKey());
      return say({ say: text, gloss: source === 'local' ? 'Local AI answer from the group’s ledger.' : 'Answered by Sarvam AI from this group’s ledger.' }, log);
    } catch (e) { notice(e.message, log); }
    finally { status.remove(); }
  }
  return say(reply(dontKnow(group, native ? group.lang : 'en')), log);
}

const ASK_EXAMPLES = {
  ta: g => [`${nameOf(g.members[0] || { name: 'Lakshmi' })}க்கு எவ்வளவு கடன்?`, 'யார் தவணை கட்டல?', 'குழுவின் மொத்த சேமிப்பு எவ்வளவு?', 'போன கூட்டம் எப்படி?', 'குழு நிலை என்ன?'],
  hi: g => [`${nameOf(g.members[0] || { name: 'Sunita' })} को कितना कर्ज़ मिल सकता है?`, 'किसने किस्त नहीं दी?', 'समूह की कुल बचत कितनी है?', 'पिछली बैठक कैसी रही?'],
  en: g => [`How much loan does ${g.members[0]?.name || 'Lakshmi'} have?`, 'Who has not repaid?', 'What is the group total?', 'How was the last meeting?', 'Group health score?']
};

let asking = null;
function cancelQuestion() {
  asking?.cancel();
  asking = null;
  $('askMic').setAttribute('aria-pressed', 'false');
  $('askMic').setAttribute('aria-label', 'Ask by voice');
}
async function askFromView(text) {
  const log = $('askLog');
  addBubble('member', 'Question', text, '', log);
  await answer(text, { log });
}
async function askByVoice() {
  if (asking) { asking.stop(); return; }
  const g = groupById(S.viewId);
  try { asking = listen(engine(), g.lang, { key: tabKey(), onInterim: t => { $('askInput').value = t; } }); } catch (e) { return notice(e.message, $('askLog')); }
  $('askMic').setAttribute('aria-pressed', 'true');
  $('askMic').setAttribute('aria-label', 'Finish question');
  const handle = asking;
  try {
    const { text } = await handle.promise;
    if (asking !== handle) return;
    $('askInput').value = '';
    if (text.trim()) await askFromView(text);
  } catch (e) { if (asking === handle) notice(e.message, $('askLog')); }
  finally { if (asking === handle) cancelQuestion(); }
}

// ---------- demo meeting ----------
async function demoStep() {
  if (!S.demo) return;
  const demo = S.demo;
  const step = demo.script[demo.i++];
  if (!step) return stopDemo();
  await sleep(500);
  if (S.demo !== demo) return;
  $('interim').textContent = `🗣 ${step.who} (simulated): ${show(step.text)}`;
  // A different pitch so viewers can tell the "member" from the app.
  const spoke = S.group.id === 'showcase' ? await speakDemoLine(step.who,step.text)
    : await speak(step.text, lang(), { engine: 'chrome', sarvamReady: false, rate: 1.0, pitch: 1.25 });
  if (spoke === 'none') await sleep(1100);
  if (S.demo !== demo) return;
  $('interim').textContent = '';
  await heard(step.text, [step.text], `${step.who} · demo`);
}

function stopDemo() {
  if (!S.demo) return;
  stopDemoAudio();
  S.demo = null;
  $('demoStopBtn').hidden = true;
}

// ---------- navigation ----------
async function startMeeting(groupId, { demo = false } = {}) {
  if (demo && groupId === 'showcase') startDemoAudio();
  cancelQuestion();
  hush();
  if (demo) {   // demo meetings start from the illustrative books and never change the saved ones
    S.group = structuredClone(groupId === 'showcase' ? showcaseGroup : SEED_GROUPS.find(g => g.id === groupId));
    S.meetings = meetingsOf(seedHistory(), groupId);
  } else {
    applyNextLanguage(groupId);
    S.group = structuredClone(groupById(groupId));
    S.meetings = meetingsOf(store.history, groupId);
  }
  S.isDemo = demo;
  S.resumeNext = false;
  S.meeting = newMeeting(S.group);
  S.drafts = new Map();
  S.phase = 'attendance'; S.pending = null; S.currentId = null;
  S.demo = demo ? { script: groupId === 'showcase' ? showcaseScript : DEMO_SCRIPTS[groupId], i: 0 } : null;
  $('log').innerHTML = '';
  $('closeAnywayBtn').hidden = true;
  $('demoStopBtn').hidden = !demo;
  render();
  if (groupId === 'showcase') $('banner').hidden = true;
  else await voiceWarning();
  if (demo) addBubble('sys', 'Demo', 'Simulated meeting: the member lines are scripted transcripts. Everything after that is the real app logic. Saved books are not changed.');
  const flags = groupFlags(S.group, S.meetings);
  if (flags.length) addBubble('sys', 'Reminders', flags.map(f => flagText(S.group, f)).join(' · '));
  return ask(line(lang(), 'attendance'));
}

function leaveMeeting() {
  ++promptVersion;
  clearRecovery();
  stopDemo();
  discardRecording();
  hush();
  const back = S.group?.id && groupById(S.group.id) ? S.group.id : null;
  S.group = null; S.meeting = null;
  S.phase = back ? 'group' : 'setup'; S.viewId = back;
  $('banner').hidden = true;
  render();
}

function openGroup(id) {
  hush();
  applyNextLanguage(id);
  S.phase = 'group'; S.viewId = id;
  $('askLog').innerHTML = '';
  render();
  window.scrollTo(0, 0);
}

function applyNextLanguage(id) {
  if (!nextLanguage) return;
  groupById(id).lang = nextLanguage;
  nextLanguage = '';
  saveStore();
}

function repeatCurrentPrompt() {
  const L = lang();
  if (S.pending?.kind === 'entry') return S.pending.restate ? clarifyPayment() : ask(entryBack());
  if (S.pending?.kind === 'attendance') return ask(attendanceBack());
  if (S.pending?.kind === 'rollCall') return ask(line(L, 'rollCall', nameOf(member(S.pending.memberId)), false));
  if (S.phase === 'attendance') return ask(line(L, 'attendance'));
  if (S.phase === 'entries') return ask(line(L, S.meeting.entries[S.currentId] ? 'askCorrection' : 'ask', nameOf(member(S.currentId))));
  if (S.pending?.kind === 'review') return ask(line(L, 'review'));
  return ask(cashPrompt());
}

meetingLanguage.addEventListener('change', () => {
  const code = meetingLanguage.value;
  if (S.phase === 'setup') { nextLanguage = code; render(); return; }
  if (!Object.hasOwn(LANG_NAME, code)) return;
  const g = groupById(inMeeting() ? S.group.id : S.viewId);
  if (!g) return;
  cancelQuestion();
  g.lang = code;
  saveStore();
  if (inMeeting()) {
    S.group.lang = code;
    S.meeting.lang = code;
    voiceWarning();
    repeatCurrentPrompt();
  }
  render();
});
function goHome() { hush(); cancelQuestion(); S.phase = 'setup'; S.viewId = null; render(); }

async function voiceWarning() {
  const msgs = [];
  if (!NATIVE_LANGS.includes(lang()) && !sarvamReady()) msgs.push(`Add a Sarvam key in Voice settings to interpret ${LANG_NAME[lang()]} turns and translate meeting prompts. English input is available now.`);
  if (sarvamReady() && !BULBUL_LANGS.has(lang()) && !(await browserVoiceFor(lang()))) msgs.push(`Read-backs appear as ${LANG_NAME[lang()]} text on this device.`);
  if (!capabilities.chromeListen && !sarvamReady()) msgs.push('This browser has no built-in speech recognition. Use Chrome or Edge for voice, or type below.');
  if (!(await browserVoiceFor(lang())) && !sarvamReady()) {
    msgs.push(`This device has no ${LANG_NAME[lang()]} voice, so read-backs are shown as text. Add a Sarvam key in Voice settings, or use Chrome on Android.`);
  }
  showBanner(msgs.join(' '));
}

// A small, dismissible notice. Once dismissed, the same message stays hidden on this device.
const BANNER_KEY = 'sanghavani:v1:banner';
let dismissedBanner = (() => { try { return localStorage.getItem(BANNER_KEY) || ''; } catch { return ''; } })();
function showBanner(msg) {
  $('bannerText').textContent = msg;
  $('banner').hidden = !msg || msg === dismissedBanner;
}
$('verifyBtn').addEventListener('click', () => {
  const hist = store.history.filter(x => x.groupId === S.viewId && x.meeting);
  const bad = hist.filter(x => !verifyChain(x.meeting));
  const entries = hist.reduce((n, x) => n + Object.keys(x.meeting.entries).length, 0);
  const out = $('verifyResult');
  out.hidden = false;
  out.className = `verify-result ${bad.length ? 'bad' : 'ok'}`;
  out.textContent = bad.length
    ? `✗ ${bad.length} meeting${bad.length === 1 ? '' : 's'} changed after sealing: ${bad.map(x => x.date).join(', ')}`
    : `✓ All ${hist.length} meetings verified · ${entries} entries · no amount changed since it was confirmed`;
});
$('bannerClose').addEventListener('click', () => {
  dismissedBanner = $('bannerText').textContent;
  try { localStorage.setItem(BANNER_KEY, dismissedBanner); } catch { /* ignore */ }
  $('banner').hidden = true;
});

// ---------- rendering ----------
function flagText(group, f) {
  const m = group.members.find(x => x.id === f.memberId);
  if (f.kind === 'absent') return `${m.name} missed the last ${f.n} meetings`;
  if (f.kind === 'noRepay') return `${m.name}: no instalment in the last ${f.n} meetings (loan ${formatINR(m.loan)})`;
  return `${m.name} saved ${formatINR(f.n)} last time (fixed ${formatINR(rulesOf(group).fixedSavings)})`;
}

function checkDetail(c) {
  const v = c.value;
  switch (c.key) {
    case 'meetings': return v === null ? 'No meeting recorded yet' : `Last meeting ${v} day${v === 1 ? '' : 's'} ago`;
    case 'savings': return v[1] ? `${v[0]} of ${v[1]} present members saved the fixed amount` : 'No meeting yet';
    case 'lending': return `${formatINR(v[0])} lent out · ${formatINR(v[1])} saved`;
    case 'repayment': return v[1] ? `${v[0]} of ${v[1]} borrowers repaid at the last meeting` : 'No borrowers at the last meeting';
    case 'books': return v ? (c.ok ? 'Last meeting sealed and cash matched' : 'Last meeting: seal or cash count does not match') : 'No sealed meeting yet';
  }
  return '';
}

function render() {
  if (inMeeting() && !S.isDemo) {
    try {
      sessionStorage.setItem(RECOVERY, JSON.stringify({group:S.group, meeting:S.meeting, phase:S.phase,
        currentId:S.currentId, pending:S.pending, drafts:[...S.drafts], resumeNext:S.resumeNext === true}));
    } catch { showBanner('This tab cannot save the current turn for refresh recovery.'); }
  }
  $('setup').hidden = S.phase !== 'setup';
  $('groupView').hidden = S.phase !== 'group';
  $('meeting').hidden = !inMeeting();
  $('done').hidden = S.phase !== 'done';
  renderEngine();
  if (S.phase === 'setup') return renderSetup();
  if (S.phase === 'group') return renderGroup();
  if (S.phase === 'done') return;

  $('groupTitle').textContent = show(S.group.nativeName || S.group.name);
  $('groupSub').textContent = `${S.group.name} · ${S.group.place || ''} · ${S.meeting.date}${S.isDemo ? ' · demo' : ''}`;
  const order = ['attendance', 'entries', 'close'];
  document.querySelectorAll('#stepper li').forEach(li => {
    const k = order.indexOf(li.dataset.step), now = order.indexOf(S.phase);
    li.className = k === now ? 'now' : k < now ? 'past' : '';
  });

  $('memberList').innerHTML = S.group.members.map(m => {
    const att = S.meeting.attendance[m.id];
    const e = S.meeting.entries[m.id];
    const p = e ? preview(m, e.fields) : { savings: m.savings, loan: m.loan };
    const cls = ['member', e ? 'done' : '', att === 'absent' ? 'absent' : '', m.id === S.currentId ? 'current' : '', e && m.id === S.justSealed ? 'just-sealed' : ''].join(' ');
    const tag = att === 'absent' ? 'absent' : e ? 'Edit entry' : att === 'present' ? (m.id === S.currentId ? 'speaking' : 'waiting') : 'unconfirmed';
    return `<li><button class="${cls}" data-member="${m.id}" type="button" ${S.busy ? 'disabled' : ''}>
      <span class="nm">${esc(m.name)}<small>${esc(show(m.native))}</small></span><span class="tag">${tag}</span>${e && m.id === S.justSealed ? '<span class="stamp" aria-hidden="true">SEALED</span>' : ''}
      ${S.pending?.kind === 'review' && e ? `<span class="bal">${FIELDS.map(f => fieldLabel(lang(), f) + ' ' + formatINR(e.fields[f] || 0)).join(' · ')}</span>` : ''}
      <span class="bal">Savings ${formatINR(p.savings)} · Loan ${formatINR(p.loan)}${e ? ` · <span class="seal-chip">🔒 ${esc(e.seal.slice(0, 6))}</span>` : ` · due ${formatINR(dueTotal(m, S.group))}`}</span>
    </button></li>`;
  }).join('');

  const t = totals(S.meeting);
  const cash = cashBreakdown(S.meeting);
  const here = present().length, done = present().filter(m => S.meeting.entries[m.id]).length;
  $('progress').innerHTML = S.phase === 'attendance' ? `<span>Taking attendance</span>`
    : `<span><b>${done}</b> of ${here} entries sealed</span><span>Cash expected <b>${formatINR(cash.expected)}</b></span>`
      + (S.currentId && S.phase === 'entries' ? `<span>Now: <b>${esc(member(S.currentId)?.name || '')}</b></span>` : '');
  $('totalsBox').innerHTML = FIELDS.map(f => `<div><span>${fieldLabel('en', f)}</span><span>${formatINR(t[f])}</span></div>`).join('')
    + `<div><span>Digital payments</span><span>${formatINR(cash.digital)}</span></div><div class="grand"><span>Cash expected in box</span><span>${formatINR(cash.expected)}</span></div>`
    + (S.meeting.cashCounted !== null ? `<div><span>Cash counted</span><span>${formatINR(S.meeting.cashCounted)}</span></div>` : '');
  const flags = groupFlags(S.group, S.meetings);
  $('remindersBox').hidden = !flags.length;
  $('remindersBox').innerHTML = `<strong>Reminders</strong><ul>${flags.map(f => `<li>${esc(flagText(S.group, f))}</li>`).join('')}</ul>`;

  renderTurn();
  $('openingForm').hidden = S.isDemo;
  $('cashScopeLabel').hidden = S.phase !== 'close' || !S.meeting.openingCash;
  $('cashScope').value = S.meeting.countScope || 'box';
  $('cashScope').disabled = S.busy || !!S.listening;
  if (document.activeElement !== $('openingForm').elements.amount) $('openingForm').elements.amount.value = S.meeting.openingCash || 0;
  renderMic();
}

function renderTurn() {
  const L = lang();
  const examples = {
    ta: { attendance: '“எல்லாரும் வந்தாச்சு, மீனா மட்டும் வரல” (everyone came, only Meena is absent)',
      entries: '“சேமிப்பு நூறு, கடன் ஐநூறு”, “வழக்கம் போல” (same as usual) or “எனக்கு எவ்வளவு கடன்?” (ask)', close: '“பெட்டியில் 2540 ரூபாய்” (2540 in the box)' },
    hi: { attendance: '“सब आ गई, शबाना नहीं आई” (all came, Shabana did not)',
      entries: '“बचत सौ, किस्त पांच सौ”, “हमेशा जैसा” (same as usual) or “मेरा कितना कर्ज़ है?” (ask)', close: '“डिब्बे में 2970 रुपये” (2970 in the box)' },
    en: { attendance: '“Everyone is present, only Meena is absent”', entries: '“Savings 100, loan 500”, “same as usual”, or “how much loan do I have?”', close: '“2540 in the box”' },
    kn: { attendance: '“ಎಲ್ಲರೂ ಬಂದಿದ್ದಾರೆ, ಯಶೋದಾ ಬಿಟ್ಟು” (everyone came except Yashoda)',
      entries: '“ಉಳಿತಾಯ ನೂರು, ಸಾಲ ಐನೂರು”, “ಎಂದಿನಂತೆ” (same as usual) or “ನನ್ನ ಸಾಲ ಎಷ್ಟು?” (ask)', close: '“ಡಬ್ಬದಲ್ಲಿ 2520 ರೂಪಾಯಿ” (2520 in the box)' },
    te: { attendance: '“అందరూ వచ్చారు, పద్మ తప్ప” (everyone came except Padma)',
      entries: '“పొదుపు వంద, అప్పు ఐదొందలు”, “ఎప్పటిలాగే” (same as usual) or “నా అప్పు ఎంత?” (ask)', close: '“పెట్టెలో 2540 రూపాయలు” (2540 in the box)' },
    ml: { attendance: '“എല്ലാവരും വന്നു, ബിന്ദു ഒഴികെ” (everyone came except Bindu)',
      entries: '“സമ്പാദ്യം നൂറ്, വായ്പ അഞ്ഞൂറ്”, “പതിവുപോലെ” (same as usual) or “എന്റെ വായ്പ എത്ര?” (ask)', close: '“പെട്ടിയിൽ 2540 രൂപ” (2540 in the box)' }
  }[L] || {};
  let prompt = '', hint = examples[S.phase] || '';
  if (S.phase === 'attendance') prompt = S.pending ? 'Is the attendance right?' : 'Attendance: who is present?';
  if (S.pending?.kind === 'rollCall') {
    prompt = line(L, 'rollCall', nameOf(member(S.pending.memberId)), false).say;
    hint = '';
  }
  if (S.phase === 'entries') {
    const m = S.currentId && member(S.currentId);
    prompt = S.pending ? `${m.name}, is this right?` : m ? `${m.name}'s turn: savings, repayment, interest, fine` : '';
    if (S.pending) hint = L === 'ta' ? 'Say “சரி” (yes) or correct it: “இல்லை, சேமிப்பு நூறு”' : L === 'hi' ? 'Say “हाँ” (yes) or correct it: “नहीं, बचत सौ”' : 'Say “yes” or correct it: “no, savings 100”';
    if (S.pending?.restate) { prompt = line(L, 'clarifyPayment').say; hint = ''; }
  }
  if (S.phase === 'close') {
    prompt = S.pending?.kind === 'review' ? line(L, 'review').say : cashPrompt().say;
    hint = '';
  }
  $('prompt').textContent = prompt;
  $('hint').textContent = hint ? `Example: ${show(hint)}` : '';

  const pend = S.pending?.kind === 'entry' ? S.pending : null;
  $('pending').hidden = !pend;
  $('paymentDetails').hidden = !pend;
  if ($('paymentForm').draft !== pend) {
    $('paymentDetails').open = false;
    $('paymentForm').reset();
    delete $('paymentForm').dataset.changed;
    $('paymentForm').elements.digital.value = pend?.fields.digital || 0;
    $('paymentForm').draft = pend;
  }
  if (pend) {
    const m = member(pend.memberId);
    const after = preview(m, pend.fields);
    const checks = entryChecks(m, S.group, S.meetings, pend.fields);
    const previous = S.meeting.entries[m.id]?.fields;
    const checkText = { unusualSavings: (t, s) => `Usual savings are ${formatINR(t)}; ${formatINR(s)} heard. Misheard?`,
      interestMissing: d => `Interest of ${formatINR(d)} is due (${rulesOf(S.group).interestRate}% of ${formatINR(m.loan)}) but was not said.`,
      savingsMissing: d => `Fixed savings of ${formatINR(d)} not said.` };
    $('pending').innerHTML = `<strong>${esc(m.name)}</strong> — heard:
      ${previous ? `<p>Previously recorded: ${FIELDS.filter(f => previous[f]).map(f => fieldLabel('en', f) + ' ' + formatINR(previous[f])).join(' · ') || formatINR(0)}</p>` : ''}
      <div class="chips">${FIELDS.filter(f => f in pend.fields).map(f => `<span class="chip">${fieldLabel('en', f)}<b>${formatINR(pend.fields[f])}</b></span>`).join('')}
      <span class="chip after">Savings after<b>${formatINR(after.savings)}</b></span>
      <span class="chip after">Loan after<b>${formatINR(after.loan)}</b></span></div>
      ${pend.fields.digital ? `<p>Digital ${formatINR(pend.fields.digital)} · Cash ${formatINR(paymentTotal(pend.fields) - pend.fields.digital)}</p>` : ''}
      ${(pend.notes || []).some(n => n.key === 'spokenAsFuture') ? '<p class="flag">Said as a future payment. Confirm only if this money is being paid today.</p>' : ''}
      ${(pend.notes || []).some(n => n.key === 'usualUsed') ? '<p class="note">“Same as usual”: her last entry, with interest worked out on today’s loan.</p>' : ''}
      ${(pend.notes || []).some(n => n.key === 'aiUsed') ? '<p class="note">Understood by Sarvam AI. Please check before confirming.</p>' : ''}
      ${pend.assumed ? '<p class="flag">No keyword heard: amounts placed in register order (savings, repayment…). Please check.</p>' : ''}
      ${checks.map(c => `<p class="flag">${esc(checkText[c.key](...c.args))}</p>`).join('')}
      ${after.overpaid ? `<p class="flag">Repayment is more than the ${formatINR(after.loanBefore)} outstanding.</p>` : ''}`;
  }
  const confirming = !!S.pending;
  $('yesBtn').textContent = S.pending?.kind === 'review' ? 'Confirm & close' : '✓ Correct';
  $('yesBtn').hidden = !confirming;
  const choosingCorrection = !S.pending && S.phase === 'entries' && S.meeting.entries[S.currentId];
  $('noBtn').textContent = choosingCorrection ? 'Keep existing entry' : '✗ Change';
  $('noBtn').hidden = (!confirming && !choosingCorrection) || S.pending?.kind === 'review';
}

function renderMic() {
  meetingLanguage.disabled = S.phase === 'done' || (inMeeting() && (S.isDemo || S.busy || S.speaking || !!S.listening));
  const mic = $('micBtn');
  if (!mic) return;
  const listening = !!S.listening;
  const waiting = S.busy && !S.speaking;   // a read-back can be answered; working out a turn cannot
  const entry = S.pending?.kind === 'entry' ? S.pending : null;
  $('yesBtn').disabled = waiting || listening || !!(entry && (entry.restate || preview(member(entry.memberId), entry.fields).overpaid || (entry.fields.digital || 0) > paymentTotal(entry.fields)));
  $('noBtn').disabled = waiting || listening;
  $('typeInput').disabled = S.busy;
  $('closeAnywayBtn').disabled = listening || S.busy;
  $('openingForm').querySelector('button').disabled = S.busy || listening;
  $('paymentForm').querySelector('button').disabled = S.busy || listening;
  mic.setAttribute('aria-pressed', String(listening));
  const processing = !!S.listening?.finishing;
  mic.classList.toggle('speaking', S.speaking && !listening);
  mic.classList.toggle('processing', processing);
  const who = inMeeting() && S.currentId ? member(S.currentId)?.name || '' : '';
  $('micLabel').textContent = processing ? 'Understanding…' : listening ? 'Listening…' : S.speaking ? 'Sanghavani is speaking' : canListen() ? 'Tap to speak' : 'Voice unavailable — type below';
  $('micSub').textContent = processing ? 'checking the amounts' : listening ? 'tap again when done' : S.speaking ? (canListen() ? 'tap to answer now' : 'please listen') : canListen() && who ? `${who}'s turn` : '';
  mic.disabled = waiting || !!S.listening?.finishing || (!canListen() && !listening);
  $('askMic').disabled = !canListen() && !asking;
}

function renderScript() {
  const tamilOnScreen = S.phase === 'setup' ? store.groups.some(g => (nextLanguage || g.lang) === 'ta') : lang() === 'ta';
  $('scriptBtn').hidden = !tamilOnScreen;
  $('scriptBtn').textContent = settings.tanglish ? 'Tamil text: English letters' : 'Tamil text: native';
  $('scriptBtn').setAttribute('aria-pressed', String(settings.tanglish));
}

function renderEngine() {
  meetingLanguage.value = S.phase === 'setup' ? nextLanguage : lang();
  meetingLanguage.options[0].hidden = S.phase !== 'setup';
  renderMic();
  renderScript();
  const e = engine();
  $('engineBtn').textContent = e === 'sarvam' ? 'Voice: Sarvam AI' : capabilities.chromeListen ? 'Voice: Chrome built-in' : 'Voice: typing only';
}

const dots = score => `<span class="dots" aria-label="${score} of 5">${[0, 1, 2, 3, 4].map(i => `<i class="${i < score ? 'on' : ''}"></i>`).join('')}</span>`;

function renderSetup() {
  $('groupCards').innerHTML = store.groups.map(g => {
    const ms = meetingsOf(store.history, g.id);
    const h = groupHealth(g, ms);
    const flags = groupFlags(g, ms).length;
    return `
    <article class="card">
      <h3>${esc(g.name)}</h3>
      <p class="native">${esc(show(g.nativeName, nextLanguage || g.lang))}</p>
      <p class="place">${esc(g.place)} · ${LANG_NAME[g.lang] || 'English'}${g.lang !== 'en' ? ' + English' : ''}</p>
      <p class="names">${g.members.map(m => esc(m.name)).join(', ') || 'No members yet'}</p>
      <p class="health-line">${dots(h.score)} <span>Panchasutra ${h.score}/5 · ${ms.length} meeting${ms.length === 1 ? '' : 's'}${flags ? ` · <b>${flags} reminder${flags === 1 ? '' : 's'}</b>` : ''}</span></p>
      <div class="row">
        <button class="btn primary" data-open="${g.id}" type="button">Open ledger</button>
        <button class="btn" data-start="${g.id}" type="button" ${g.members.length ? '' : 'disabled'}>Start meeting</button>
        ${DEMO_SCRIPTS[g.id] ? `<button class="btn ghost" data-demo="${g.id}" type="button">▶ Play demo meeting</button>` : ''}
      </div>
    </article>`;
  }).join('') || '<p class="muted">No groups yet. Create one with “+ New group”.</p>';
}

function renderGroup() {
  const g = groupById(S.viewId);
  if (!g) return goHome();
  const ms = meetingsOf(store.history, g.id);
  const h = groupHealth(g, ms);
  const r = rulesOf(g);
  $('gvTitle').textContent = show(g.nativeName || g.name);
  $('gvSub').textContent = `${g.name}${g.place ? ' · ' + g.place : ''} · ${g.members.length} members · ${LANG_NAME[g.lang]}`;
  $('gvDemoBtn').hidden = !DEMO_SCRIPTS[g.id];
  $('gvStartBtn').disabled = !g.members.length;

  $('healthBox').innerHTML = `<p class="score">${dots(h.score)} <b>${h.score}/5</b></p>
    <ul class="checks">${h.checks.map(c => `<li class="${c.ok ? 'ok' : 'bad'}"><span>${c.ok ? '✓' : '✗'}</span>
      <div><b>${CHECK_LABEL.en[c.key]}</b> <small lang="${g.lang}">${esc(show(CHECK_LABEL[g.lang]?.[c.key] || ''))}</small><br><small>${esc(checkDetail(c))}</small></div></li>`).join('')}</ul>`;
  const flags = groupFlags(g, ms);
  $('flagList').innerHTML = flags.length ? flags.map(f => `<li>${esc(flagText(g, f))}</li>`).join('') : '<li class="muted">Nothing to follow up.</li>';

  $('memberRows').innerHTML = g.members.map(m => {
    const mf = memberFlags(m, g, ms);
    return `<tr><td><b>${esc(m.name)}</b> <small>${esc(show(m.native))}</small>${mf.length ? ' <span class="warn-dot" title="Has reminders">●</span>' : ''}</td>
      <td>${formatINR(m.savings)}</td><td>${formatINR(m.loan)}</td><td>${formatINR(loanLimit(m, g))}</td><td>${formatINR(dueTotal(m, g))}</td>
      <td><button class="link" data-passport="${esc(m.id)}" type="button">Passport</button>
        <button class="link" data-debt="${esc(m.id)}" type="button">Debt check</button>${m.debtSignal ? ` <span class="sig-dot ${esc(m.debtSignal.signal)}" title="Debt check colour she shared on ${esc(m.debtSignal.date)}"></span>` : ''}</td></tr>`;
  }).join('') || '<tr><td colspan="6" class="muted">No members. Use “Edit group” to add them.</td></tr>';
  $('rulesNote').textContent = `Group rules: fixed savings ${formatINR(r.fixedSavings)} a meeting · interest ${r.interestRate}% a month on the loan · new loans up to ${r.loanRatio}× savings minus the loan outstanding. “Due next” is savings plus interest.`;

  $('keyNote').textContent = g.signingKey
    ? `Group signing key ${keyFingerprint(g.signingKey.publicKey)}: credit passports signed by this group show this key. It is saved in the backup file.`
    : 'A signing key for credit passports is created on this device when the first passport is issued.';

  const hist = store.history.filter(x => x.groupId === g.id);
  $('pastList').innerHTML = hist.length ? hist.map(x => {
    const ok = x.meeting ? verifyChain(x.meeting) : true;
    return `<li class="block ${ok ? 'ok' : 'bad'}"><span class="block-seal">🔒 <code>${esc(shortSeal(x.seal))}</code></span>
    <span><button class="link" data-past="${esc(x.meeting.id)}" type="button">${esc(x.date)}</button>
    · collected ${formatINR(x.total)} · cash ${x.cash === (x.meeting ? expectedCount(x.meeting) : x.total) ? '✓' : `${formatINR(x.cash ?? 0)} ✗`}</span>
    <span class="block-badge">${ok ? 'verified' : 'tampered'}</span></li>`;
  }).join('')
    : '<li class="muted">No meetings yet. Tap “Start meeting”.</li>';
  $('verifyBtn').hidden = !hist.length;
  for (const id of ['toolPassMember', 'toolDebtMember']) {
    const keep = $(id).value;
    $(id).replaceChildren(...g.members.map(m => new Option(`${m.name}${m.native ? ' · ' + show(m.native) : ''}`, m.id)));
    if (g.members.some(m => m.id === keep)) $(id).value = keep;
  }
  $('toolBank').disabled = !hist.length;
  $('toolBank').title = hist.length ? '' : 'Hold a meeting first: the bank file is built from sealed meetings.';
  $('bankBtn').hidden = !hist.length;
  $('verifyResult').hidden = true;

  $('askHint').textContent = `Ask by voice in ${LANG_NAME[g.lang]} or type. Answers come from these books${server.localAI ? '; local AI answers questions on this computer' : sarvamReady() ? '; Sarvam AI helps with questions the rules do not cover' : ''}.`;
  $('askChips').innerHTML = (ASK_EXAMPLES[g.lang] || ASK_EXAMPLES.en)(g).map(q => `<button class="chip-btn" type="button" data-q="${esc(q)}">${esc(show(q))}</button>`).join('');
  renderMic();
}

function renderDone() {
  const seal = finalSeal(S.meeting);
  $('sealCode').textContent = shortSeal(seal);
  const ok = verifyChain(S.meeting);
  const t = totals(S.meeting);
  $('sealNote').textContent = `${Object.keys(S.meeting.entries).length} entries · ${formatINR(t.total)} collected · chain ${ok ? 'verified ✓' : 'BROKEN ✗'}. Changing any amount later changes this seal.${S.isDemo ? ' Demo: saved books were not changed.' : ''}`;
  const text = show(summaryText(S.group, S.meeting));
  $('summary').textContent = text;
  $('waBtn').href = `https://wa.me/?text=${encodeURIComponent(text)}`;
  // S.group still holds the balances from before this meeting; the passbook applies her entry.
  const z = shortSeal(seal);
  $('passbookList').innerHTML = S.group.members.map(m => {
    const pb = passbookLine(m, S.group, S.meeting, lang(), z);
    const wa = `https://wa.me/?text=${encodeURIComponent(show(passbookText(m, S.group, S.meeting, lang(), z)))}`;
    return `<li><b>${esc(m.name)} <small>${esc(show(m.native))}</small></b>
      <span class="row"><button class="btn" data-hear="${esc(m.id)}" type="button">▶ Hear</button>
      <a class="btn ghost" href="${esc(wa)}" target="_blank" rel="noopener">WhatsApp</a></span>
      <p lang="${esc(pb.lang)}">${esc(show(pb.say))}</p></li>`;
  }).join('');
}

/** Play one member's passbook line in the meeting language. */
async function hearPassbook(memberId) {
  const m = S.group?.members.find(x => x.id === memberId);
  if (!m || S.phase !== 'done') return;
  const pb = passbookLine(m, S.group, S.meeting, lang(), shortSeal(finalSeal(S.meeting)));
  await speak(pb.say, pb.lang, { engine: engine(), key: tabKey(), sarvamReady: sarvamReady(), rate: settings.rate });
}

function download(name, text, type) {
  const blob = new Blob([text], { type });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// Past meetings are shown with the balances the group had before that meeting.
function groupAsBefore(g, h) {
  if (!h.before) return g;
  const b = new Map(h.before.map(x => [x.id, x]));
  return { ...g, members: g.members.map(m => b.has(m.id) ? { ...m, savings: b.get(m.id).savings, loan: b.get(m.id).loan } : m) };
}
let pastShown = null;
function showPast(meetingId) {
  const h = store.history.find(x => x.meeting.id === meetingId);
  const g = groupById(h?.groupId);
  if (!h || !g) return;
  const gb = groupAsBefore(g, h);
  pastShown = { g: gb, m: h.meeting };
  $('pastTitleD').textContent = `${g.name} · ${h.date}`;
  $('pastSeal').textContent = `Seal ${shortSeal(h.seal)} · chain ${verifyChain(h.meeting) ? 'verified ✓' : 'BROKEN ✗'}`;
  const text = show(summaryText(gb, h.meeting), h.meeting.lang || gb.lang);
  $('pastSummary').textContent = text;
  $('pastWa').href = `https://wa.me/?text=${encodeURIComponent(text)}`;
  $('pastDialog').showModal();
}

// ---------- credit passport ----------
const isLocalHost = host => host === 'localhost' || host === '[::1]' || host === '0.0.0.0' || host.startsWith('127.');
const publicBase = () => settings.publicUrl || new URL('.', location.href).href;

async function showPassport(memberId) {
  const g = groupById(S.viewId);
  const m = g?.members.find(x => x.id === memberId);
  if (!m) return;
  $('ppTitle').textContent = `Credit passport · ${m.name}${m.native ? ' · ' + show(m.native) : ''}`;
  $('ppError').hidden = true;
  $('ppQr').innerHTML = ''; $('ppFacts').innerHTML = '';
  $('passportDialog').showModal();
  try {
    if (!g.signingKey) { g.signingKey = await createGroupKey(); saveStore(); renderGroup(); }
    const r = passportRecord(m, g, meetingsOf(store.history, g.id));
    const url = verifyUrl(publicBase(), await signPassport(r, g.signingKey));
    if (typeof qrcode === 'function') {
      const qr = qrcode(0, 'L'); qr.addData(url); qr.make();
      $('ppQr').innerHTML = qr.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
    }
    const facts = [['Savings', formatINR(r.s)], ['Loan outstanding', formatINR(r.l)], ['Meetings attended', `${r.a} of ${r.h}`],
      ['Saved at', `${r.sv} of ${r.h} meetings`], ['Repaid', `${formatINR(r.r)} at ${r.p} meetings`],
      ['Last seal', r.z || '—'], ['Group key', keyFingerprint(g.signingKey.publicKey)]];
    $('ppFacts').innerHTML = facts.map(([k, v]) => `<dt>${esc(k)}</dt><dd${/seal|key/i.test(k) ? ' class="pp-key"' : ''}>${esc(v)}</dd>`).join('');
    $('ppOpen').href = url;
    $('ppWa').href = `https://wa.me/?text=${encodeURIComponent(`${m.name}: Sanghavani credit passport, signed by ${g.name}. Check it here: ${url}`)}`;
    $('ppLocal').hidden = !isLocalHost(new URL(publicBase()).hostname);
  } catch (e) {
    $('ppError').textContent = e.message;
    $('ppError').hidden = false;
  }
}

// ---------- bank loan file ----------
const BANK_DOT = { green: '🟢', amber: '🟡', red: '🔴' };
let bankShown = null;

function openBankFile() {
  const g = groupById(S.viewId);
  if (!g) return;
  const ms = meetingsOf(store.history, g.id);
  const f = bankFile(g, ms);
  bankShown = { g, f };
  $('bankTitle').textContent = `Bank loan file · ${g.name}`;
  $('bankChecks').innerHTML = f.checks.map(c => `<li><span aria-label="${c.status}">${BANK_DOT[c.status]}</span><b>${esc(c.label)}</b><small>${esc(c.detail)}</small></li>`).join('');
  $('bankEstimate').innerHTML = `<b>${f.greens} of ${f.checks.length} checks green.</b> Estimated first-year bank loan: <b>about ${formatINR(f.estimate)}</b>
    (${formatINR(f.corpus)} saved × ${f.multiple}, capped at ${formatINR(f.cap)}: one bank’s published norm; check with the branch).
    ${f.ready ? 'The group looks ready to apply.' : 'Fix the amber and red items first.'}`;
  $('bankMembers').innerHTML = '<thead><tr><th>Member</th><th class="num">Savings</th><th class="num">Loan</th><th class="num">Meetings attended</th></tr></thead><tbody>' +
    g.members.map(m => `<tr><td>${esc(m.name)} ${esc(show(m.native || ''))}</td><td class="num">${formatINR(m.savings)}</td><td class="num">${formatINR(m.loan)}</td>
      <td class="num">${ms.filter(x => x.attendance[m.id] === 'present').length} of ${ms.length}</td></tr>`).join('') + '</tbody>';
  $('bankSeal').textContent = `Last meeting seal ${f.lastSeal || '—'}${g.signingKey ? ` · group signing key ${keyFingerprint(g.signingKey.publicKey)}` : ''} · prepared ${new Date().toISOString().slice(0, 10)} with Sanghavani`;
  $('bankDialog').showModal();
}

// ---------- Karz Kavach: private debt check ----------
const DEBT_HINT = {
  ta: 'For example: “Asirvad la 30 ஆயிரம், வாரம் 600, 1 வருஷம். வட்டிக்காரன் கிட்ட 10 ஆயிரம், மாசம் 500 வட்டி”',
  hi: 'For example: “Bandhan se 40 hazaar, hafte ka 500, do saal. Sahukar se 5000, 5 rupaye sekda mahina. Kamai 8000 mahina”',
  en: 'For example: “Ujjivan 25000, 1200 monthly for 24 months. Moneylender 3000, 300 interest a month. Income 9000 a month”',
  kn: 'For example: “ಸ್ಪಂದನದಲ್ಲಿ ಮೂವತ್ತು ಸಾವಿರ, ವಾರಕ್ಕೆ 600, ಒಂದು ವರ್ಷ. ಬಡ್ಡಿ ವ್ಯಾಪಾರಿ ಹತ್ತು ಸಾವಿರ, ತಿಂಗಳಿಗೆ 500 ಬಡ್ಡಿ”',
  te: 'For example: “స్పందనలో ముప్పై వేలు, వారానికి 600, ఒక సంవత్సరం. వడ్డీ వ్యాపారి దగ్గర పది వేలు, నెలకు 500 వడ్డీ”',
  ml: 'For example: “ബന്ധനിൽ മുപ്പതിനായിരം, ആഴ്ചയിൽ 600, ഒരു വർഷം. പലിശക്കാരന് പതിനായിരം, മാസം 500 പലിശ”'
};
const DEBT_REASON = {
  manyLenders: 'Loans from 3 or more lenders: often a sign of borrowing to repay.',
  overHalfIncome: 'Repayments are more than half her monthly income. RBI caps microfinance repayments at 50% of household income.',
  twoLenders: 'Loans from 2 lenders outside the group.',
  costly: 'At least one loan costs more than 36% a year.',
  highShare: 'Repayments are more than a third of her income.',
  needTenure: 'Say how long the instalment loan runs (for example “2 years”) to work out its yearly cost.',
  needInstalment: 'Say what she pays and how often (for example “500 a month”): without it no colour can be given.'
};
const SIGNAL_LABEL = { green: 'Green: manageable', amber: 'Amber: be careful before a new loan', red: 'Red: heavy load, talk before any new loan', incomplete: 'Not enough to judge yet' };
const PERIOD_WORD = { week: 'a week', month: 'a month', day: 'a day' };
let debt = null;   // { memberId, check, listening } while the dialog is open; cleared on close

function openDebt(memberId) {
  const g = groupById(S.viewId);
  const m = g?.members.find(x => x.id === memberId);
  if (!m) return;
  debt = { memberId, check: null, listening: null };
  $('debtTitle').textContent = `Karz Kavach · private debt check · ${m.name}`;
  $('debtInput').value = '';
  $('debtHint').textContent = DEBT_HINT[g.lang] || DEBT_HINT.en;
  $('debtResult').innerHTML = '';
  $('debtHear').hidden = $('debtShare').hidden = true;
  $('debtDialog').showModal();
}

function runDebt() {
  const g = groupById(S.viewId);
  const m = g?.members.find(x => x.id === debt?.memberId);
  if (!m) return;
  const text = $('debtInput').value.trim();
  if (!text) return;
  const c = debtCheck(parseOutsideLoans(text, g.lang), m, g);
  debt.check = c;
  if (!c.loans.length) {
    $('debtResult').innerHTML = '<p class="flag">No loan amounts heard. Name the lender and the amount, for example “Bandhan 20000, 500 a week”.</p>';
    $('debtHear').hidden = $('debtShare').hidden = true;
    return;
  }
  const pays = l => l.instalment ? `${formatINR(l.instalment)} ${PERIOD_WORD[l.period] || ''}${l.periodAssumed ? ' (assumed)' : ''}`
    : l.interest ? `${formatINR(l.interest)} interest ${PERIOD_WORD[l.period] || ''}`
    : l.ratePct != null ? `${l.ratePct}% ${l.ratePeriod === 'year' ? 'a year' : PERIOD_WORD[l.ratePeriod] || ''}` : '—';
  const who = l => `${esc(l.lender && /^[a-z]/.test(l.lender) ? l.lender[0].toUpperCase() + l.lender.slice(1) : show(l.lender || ''))} <small class="muted">${esc(kindLabel(l.kind))}</small>`;
  const rows = c.loans.map(l => `<tr><td>${who(l)}</td><td class="num">${l.principal ? formatINR(l.principal) : '—'}</td>
    <td class="num">${esc(pays(l))}</td><td class="num">${l.cost.yearlyRate != null ? `<b>${l.cost.yearlyRate}%</b>` : '<small>say how long</small>'}</td></tr>`).join('');
  $('debtResult').innerHTML = `<div class="debt-signal ${c.signal}"><span class="sig-dot ${c.signal}"></span>${SIGNAL_LABEL[c.signal]}</div>
    <table class="debt-table"><thead><tr><th>Lender</th><th class="num">Borrowed</th><th class="num">She pays</th><th class="num">Yearly cost</th></tr></thead><tbody>${rows}</tbody></table>
    <p>Outside the group she pays about <b>${formatINR(c.monthlyOut)} a month</b>${c.income ? `: ${Math.round(c.share * 100)}% of her ${formatINR(c.income)} income` : ''}. The group charges <b>${c.groupRate}% a year</b>.</p>
    ${c.swap ? `<p class="debt-swap">Way out: the group lends her <b>${formatINR(c.swap.amount)}</b> (her limit is ${formatINR(c.canLend)}) to ${c.swap.full ? 'close' : 'pay down'} the ${esc(kindLabel(c.swap.loan.kind))} loan at ${c.swap.loan.cost.yearlyRate}%. She saves about <b>${formatINR(c.swap.saving)} a month</b>.</p>` : ''}
    ${!c.swap && c.dearest ? `<p class="note">The ${esc(kindLabel(c.dearest.kind))} loan at ${c.dearest.cost.yearlyRate}% is the one to close first, but the group cannot lend her more until her group loan comes down (limit ${formatINR(c.canLend)}).</p>` : ''}
    ${c.reasons.length ? `<ul class="debt-reasons">${c.reasons.map(r => `<li>${esc(DEBT_REASON[r])}</li>`).join('')}</ul>` : ''}`;
  $('debtHear').hidden = false;
  $('debtShare').hidden = c.signal === 'incomplete';   // no colour to share until she says what she pays
  $('debtShare').textContent = 'Share only the colour with the group';
}

async function debtByVoice() {
  if (debt?.listening) { debt.listening.stop(); return; }
  const g = groupById(S.viewId);
  if (!debt || !g) return;
  let handle;
  try { handle = listen(engine(), g.lang, { key: tabKey(), onInterim: t => { $('debtInput').value = t; } }); }
  catch (e) { $('debtResult').innerHTML = `<p class="flag">${esc(e.message)}</p>`; return; }
  debt.listening = handle;
  $('debtMic').setAttribute('aria-pressed', 'true');
  try {
    const { text } = await handle.promise;
    if (debt?.listening !== handle) return;
    $('debtInput').value = text;
    if (text.trim()) runDebt();
  } catch (e) { if (debt?.listening === handle) $('debtResult').innerHTML = `<p class="flag">${esc(e.message)}</p>`; }
  finally {
    if (debt?.listening === handle) debt.listening = null;
    $('debtMic').setAttribute('aria-pressed', 'false');
  }
}

function closeDebt() {
  debt?.listening?.stop();
  stopSpeaking();
  debt = null;
  $('debtInput').value = '';
  $('debtResult').innerHTML = '';
  $('debtDialog').close();
}

// ---------- group editor ----------
let editing = null;   // { id | null, members: [...] }
const uid = p => `${p}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

function openEditor(id = null) {
  const g = id ? groupById(id) : null;
  const f = $('editorForm');
  editing = { id, members: g ? structuredClone(g.members) : [{ id: uid('m'), name: '', native: '', savings: 0, loan: 0 }] };
  const r = rulesOf(g);
  f.name.value = g?.name || ''; f.nativeName.value = g?.nativeName || ''; f.place.value = g?.place || '';
  f.lang.value = g?.lang || nextLanguage || 'ta';
  f.fixedSavings.value = r.fixedSavings; f.interestRate.value = r.interestRate; f.loanRatio.value = r.loanRatio;
  $('editorTitle').textContent = g ? `Edit ${g.name}` : 'New group';
  $('deleteGroupBtn').hidden = !g;
  $('editorError').textContent = '';
  renderMemberEditor();
  $('editor').showModal();
}

function readMemberEditor() {
  $('memberEditor').querySelectorAll('.member-row[data-id]').forEach(row => {
    const m = editing.members.find(x => x.id === row.dataset.id);
    m.name = row.querySelector('[data-f="name"]').value.trim();
    m.native = row.querySelector('[data-f="native"]').value.trim();
    m.savings = Math.max(0, Math.round(Number(row.querySelector('[data-f="savings"]').value) || 0));
    m.loan = Math.max(0, Math.round(Number(row.querySelector('[data-f="loan"]').value) || 0));
  });
}

function renderMemberEditor() {
  $('memberEditor').innerHTML = `<div class="member-row head" aria-hidden="true"><span>Name</span><span>Spoken name</span><span>Savings ₹</span><span>Loan ₹</span><span></span></div>`
    + editing.members.map(m => `<div class="member-row" data-id="${m.id}">
      <input data-f="name" value="${esc(m.name)}" placeholder="Name" aria-label="Name" maxlength="40">
      <span class="with-mic"><input data-f="native" value="${esc(m.native)}" placeholder="Local script" aria-label="Member name in the meeting language" maxlength="40">
        <button class="icon-btn" type="button" data-voice="${m.id}" title="Say the name">🎤</button></span>
      <input data-f="savings" type="number" min="0" step="10" value="${m.savings}" aria-label="Savings balance" inputmode="numeric">
      <input data-f="loan" type="number" min="0" step="100" value="${m.loan}" aria-label="Loan outstanding" inputmode="numeric">
      <button class="icon-btn" type="button" data-remove="${m.id}" title="Remove member" aria-label="Remove member">✕</button>
    </div>`).join('');
}

let nameRecording = null;
function cancelName() {
  nameRecording?.handle.cancel();
  nameRecording = null;
}

async function voiceName(id) {
  if (nameRecording?.id === id) return nameRecording.handle.stop();
  cancelName();
  readMemberEditor();
  const L = $('editorForm').lang.value;
  const btn = $('memberEditor').querySelector(`[data-voice="${id}"]`);
  btn.textContent = '■';
  btn.title = 'Finish recording name';
  let handle;
  try {
    handle = listen(engine(), L, { key: tabKey() });
    nameRecording = { id, handle };
    const { text } = await handle.promise;
    if (nameRecording?.handle !== handle) return;
    const clean = text.replace(/[.,!?।]/g, '').trim().split(/\s+/).slice(0, 3).join(' ');
    const m = editing.members.find(x => x.id === id);
    readMemberEditor();
    if (clean && m) m.native = clean;
  } catch (e) { if (handle && nameRecording?.handle !== handle) return; $('editorError').textContent = e.message; }
  nameRecording = null;
  renderMemberEditor();
}

function saveEditor() {
  readMemberEditor();
  const f = $('editorForm');
  const members = editing.members.filter(m => m.name);
  const names = members.map(m => m.name.toLowerCase());
  const err = !f.name.value.trim() ? 'Give the group a name.'
    : !members.length ? 'Add at least one member.'
    : new Set(names).size !== names.length ? 'Two members have the same name. Add an initial, e.g. “Lakshmi R”.' : '';
  $('editorError').textContent = err;
  if (err) return;
  const old = editing.id ? groupById(editing.id) : null;
  const num = (v, d) => (v === '' || !Number.isFinite(Number(v)) ? d : Math.max(0, Number(v)));
  const g = {
    ...(old || {}),
    id: old?.id || uid('g'),
    name: f.name.value.trim(), nativeName: f.nativeName.value.trim(), place: f.place.value.trim(), lang: f.lang.value,
    rules: { fixedSavings: num(f.fixedSavings.value, DEFAULT_RULES.fixedSavings), interestRate: num(f.interestRate.value, DEFAULT_RULES.interestRate),
      loanRatio: num(f.loanRatio.value, DEFAULT_RULES.loanRatio) },
    members: members.map(m => {
      const prev = old?.members.find(x => x.id === m.id);
      const aliases = [...new Set([...(prev?.aliases || []).filter(a => a !== prev?.native), m.native].filter(Boolean))];
      return { ...prev, id: m.id, name: m.name, native: m.native, aliases, savings: m.savings, loan: m.loan };
    })
  };
  store.groups = old ? store.groups.map(x => x.id === g.id ? g : x) : [...store.groups, g];
  saveStore();
  $('editor').close();
  nextLanguage = '';
  openGroup(g.id);
}

function deleteGroup() {
  const g = groupById(editing?.id);
  if (!g || !confirm(`Delete ${g.name} and its ${store.history.filter(h => h.groupId === g.id).length} saved meetings from this browser? This cannot be undone.`)) return;
  store.groups = store.groups.filter(x => x.id !== g.id);
  store.history = store.history.filter(h => h.groupId !== g.id);
  saveStore();
  $('editor').close();
  goHome();
}

// ---------- backup ----------
function exportBackup() {
  download(`sanghavani-backup-${new Date().toISOString().slice(0, 10)}.json`,
    JSON.stringify({ app: 'sanghavani', version: 2, exported: new Date().toISOString(), ...store }, null, 1), 'application/json');
}
async function importBackup(file) {
  try {
    const data = JSON.parse(await file.text());
    const ok = data?.app === 'sanghavani' && Array.isArray(data.groups) && Array.isArray(data.history)
      && data.groups.every(g => typeof g.id === 'string' && typeof g.name === 'string' && Array.isArray(g.members)
        && g.members.every(m => typeof m.id === 'string' && typeof m.name === 'string' && Number.isFinite(m.savings) && Number.isFinite(m.loan)));
    if (!ok) throw new Error('This is not a Sanghavani backup file.');
    if (!confirm(`Replace the books in this browser with ${data.groups.length} groups and ${data.history.length} meetings from the backup?`)) return;
    store = { groups: data.groups, history: data.history.filter(h => h?.meeting?.entries && h.meeting.attendance) };
    saveStore();
    $('settings').close();
    goHome();
  } catch (e) { $('keyStatus').textContent = e.message; }
}

// ---------- settings ----------
const OFFLINE_STATUS = { available: 'ready offline ✓', downloadable: 'not downloaded', downloading: 'downloading…', unavailable: 'not offered by this browser: type when offline' };
async function renderOfflineSpeech() {
  const langs = NATIVE_LANGS;
  const status = await Promise.all(langs.map(offlineSpeechStatus));
  $('offlineList').innerHTML = langs.map((l, i) => `<li><span>${esc(LANG_NAME[l])} speech: <b>${esc(OFFLINE_STATUS[status[i]] || status[i])}</b></span>
    ${status[i] === 'downloadable' ? `<button class="btn" type="button" data-offline="${l}">Download</button>` : ''}</li>`).join('');
}
async function downloadOfflineSpeech(l) {
  const btn = document.querySelector(`[data-offline="${l}"]`);
  if (btn) { btn.disabled = true; btn.textContent = 'Downloading…'; }
  await prepareOfflineSpeech(l);
  renderOfflineSpeech();
}

function openSettings() {
  $('offlineList').innerHTML = '<li><button class="btn" type="button" data-offline-check="1">Check offline speech</button></li>';
  const f = $('settings').querySelector('form');
  f.engine.value = settings.engine;
  $('keyInput').value = tabKey();
  $('rateInput').value = settings.rate;
  $('publicUrlInput').value = settings.publicUrl || '';
  $('keyStatus').textContent = !server.reachable ? 'App server not reachable: Sarvam is unavailable.'
    : server.sarvam ? 'A Sarvam key is set on the server: Sarvam voice and AI answers are on.'
    : 'No Sarvam key on the server. Chrome built-in speech and the built-in rules are used unless you add a key here.';
  $('keyInput').closest('label').hidden = !server.keyFromUi;
  $('settings').showModal();
}
function saveSettingsForm() {
  const f = $('settings').querySelector('form');
  settings.engine = f.engine.value;
  settings.rate = Number($('rateInput').value);
  const publicUrl = $('publicUrlInput').value.trim();
  settings.publicUrl = publicUrl.startsWith('https://') || publicUrl.startsWith('http://') ? publicUrl : '';
  setTabKey($('keyInput').value.trim());
  saveSettings();
  render();
  if (inMeeting()) voiceWarning();
}

// ---------- events ----------
document.addEventListener('click', e => {
  const t = e.target.closest('button, a');
  if (!t) return;
  if (t.dataset.open) openGroup(t.dataset.open);
  if (t.dataset.start) startMeeting(t.dataset.start);
  if (t.dataset.demo) startMeeting(t.dataset.demo, { demo: true });
  if (t.dataset.past) showPast(t.dataset.past);
  if (t.dataset.passport) showPassport(t.dataset.passport);
  if (t.dataset.hear) hearPassbook(t.dataset.hear);
  if (t.dataset.debt) openDebt(t.dataset.debt);
  if (t.dataset.offline) downloadOfflineSpeech(t.dataset.offline);
  if (t.dataset.offlineCheck) renderOfflineSpeech();
  if (t.dataset.q) askFromView(t.dataset.q);
  if (t.dataset.voice) voiceName(t.dataset.voice);
  if (t.dataset.remove) { readMemberEditor(); editing.members = editing.members.filter(m => m.id !== t.dataset.remove); renderMemberEditor(); }
  if (t.dataset.member && ['entries','close'].includes(S.phase) && !S.busy) {
    const m = member(t.dataset.member);
    if (S.meeting.attendance[m.id] === 'present' && !(S.currentId === m.id && S.pending)) {
      stopDemo(); hush(); discardRecording();
      if (S.pending?.kind === 'entry') S.drafts.set(S.currentId, S.pending);
      S.phase = 'entries';
      S.currentId = m.id;
      S.pending = S.drafts.get(m.id) || null;
      S.drafts.delete(m.id);
      $('closeAnywayBtn').hidden = true;
      ask(S.pending ? entryBack() : line(lang(), S.meeting.entries[m.id] ? 'askCorrection' : 'ask', nameOf(m)));
    }
  }
});
$('micBtn').addEventListener('click', () => {
  if (S.listening) { S.listening.finishing = true; S.listening.stop(); renderMic(); return; }
  answerNow(startListening);   // tapping during a read-back interrupts it and listens straight away
});
$('yesBtn').addEventListener('click', () => answerNow(() => heard(lang() === 'ta' ? 'சரி' : lang() === 'hi' ? 'हाँ' : 'yes', undefined, 'Tapped ✓')));
$('noBtn').addEventListener('click', () => answerNow(() => heard(lang() === 'ta' ? 'இல்லை' : lang() === 'hi' ? 'नहीं' : 'no', undefined, 'Tapped ✗')));
$('closeAnywayBtn').addEventListener('click', () => { if (S.phase === 'close' && !S.pending) reviewMeeting(); });
$('typeForm').addEventListener('submit', e => {
  e.preventDefault();
  if (S.busy) return;
  const v = $('typeInput').value.trim();
  if (!v) return;
  $('typeInput').value = '';
  stopDemo(); discardRecording();
  heard(v, [v], 'Typed');
});
$('paymentForm').addEventListener('input', e => { e.currentTarget.dataset.changed = 'true'; });
$('paymentForm').addEventListener('submit', e => {
  e.preventDefault();
  if (S.busy || S.pending?.kind !== 'entry') return;
  const {digital,received,changeBack} = e.currentTarget.elements;
  const total = paymentTotal(S.pending.fields);
  const electronic = Number(digital.value);
  if (electronic > total || ((received.value || changeBack.value) &&
    (!received.value || Number(received.value) - Number(changeBack.value) !== total - electronic))) {
    return notice('Cash handed over minus change, plus digital payment, must equal the categorized entry total of ' + formatINR(total) + '.');
  }
  discardRecording();
  S.pending = {...S.pending, fields:{...S.pending.fields, digital:electronic}};
  ask(entryBack());
});
$('openingForm').addEventListener('submit', e => {
  e.preventDefault();
  if (!inMeeting() || S.busy) return;
  const amount = Number(e.currentTarget.elements.amount.value);
  if (amount === (S.meeting.openingCash || 0)) return;
  S.meeting.openingCash = amount;
  S.meeting.cashCounted = null;
  if (S.phase === 'close') return beginClose();
  render();
});
$('cashScope').addEventListener('change', e => {
  if (S.phase !== 'close' || S.busy) return;
  S.meeting.countScope = e.currentTarget.value;
  S.meeting.cashCounted = null;
  beginClose();
});
$('askForm').addEventListener('submit', e => {
  e.preventDefault();
  const v = $('askInput').value.trim();
  if (!v) return;
  cancelQuestion();
  $('askInput').value = '';
  askFromView(v);
});
$('askMic').addEventListener('click', askByVoice);
$('demoStopBtn').addEventListener('click', () => { stopDemo(); hush(); notice('Demo stopped. Carry on by voice or typing.'); });
$('exitBtn').addEventListener('click', leaveMeeting);
$('newBtn').addEventListener('click', leaveMeeting);
$('backBtn').addEventListener('click', goHome);
$('gvStartBtn').addEventListener('click', () => startMeeting(S.viewId));
$('gvDemoBtn').addEventListener('click', () => startMeeting(S.viewId, { demo: true }));
$('gvEditBtn').addEventListener('click', () => openEditor(S.viewId));
$('newGroupBtn').addEventListener('click', () => openEditor(null));
$('addMemberBtn').addEventListener('click', () => { readMemberEditor(); editing.members.push({ id: uid('m'), name: '', native: '', savings: 0, loan: 0 }); renderMemberEditor(); });
$('saveGroupBtn').addEventListener('click', saveEditor);
$('deleteGroupBtn').addEventListener('click', deleteGroup);
$('csvBtn').addEventListener('click', () => download(`${S.group.id}-${S.meeting.date}.csv`, '﻿' + toCSV(S.group, S.meeting), 'text/csv;charset=utf-8'));
$('pastCsv').addEventListener('click', () => pastShown && download(`${pastShown.g.id}-${pastShown.m.date}.csv`, '﻿' + toCSV(pastShown.g, pastShown.m), 'text/csv;charset=utf-8'));
$('pastClose').addEventListener('click', () => $('pastDialog').close());
$('ppClose').addEventListener('click', () => $('passportDialog').close());
$('bankBtn').addEventListener('click', openBankFile);
$('toolBank').addEventListener('click', openBankFile);
$('toolPass').addEventListener('click', () => $('toolPassMember').value && showPassport($('toolPassMember').value));
$('toolDebt').addEventListener('click', () => $('toolDebtMember').value && openDebt($('toolDebtMember').value));
$('bankClose').addEventListener('click', () => { stopSpeaking(); $('bankDialog').close(); });
$('bankPrint').addEventListener('click', () => window.print());
$('bankHear').addEventListener('click', () => {
  if (!bankShown) return;
  const sum = bankFileSummary(bankShown.f, bankShown.g.lang);
  speak(sum.say, sum.lang, { engine: engine(), key: tabKey(), sarvamReady: sarvamReady(), rate: settings.rate });
});
$('debtForm').addEventListener('submit', e => { e.preventDefault(); runDebt(); });
$('debtMic').addEventListener('click', debtByVoice);
$('debtClose').addEventListener('click', closeDebt);
$('debtDialog').addEventListener('cancel', e => { e.preventDefault(); closeDebt(); });
// Read the result to her. If this device has no voice for her language, say so on screen, read it in
// English if an English voice exists, and keep the sentence visible so a helper can read it out.
$('debtHear').addEventListener('click', async () => {
  if (!debt?.check) return;
  const btn = $('debtHear');
  const lang = groupById(S.viewId)?.lang;
  const sum = debtSummary(debt.check, lang);
  const opts = { engine: engine(), key: tabKey(), sarvamReady: sarvamReady(), rate: settings.rate };
  $('debtSpoken')?.remove();
  btn.disabled = true; btn.textContent = '🔊 Speaking…';
  let how = await speak(sum.say, sum.lang, opts);
  if (how === 'none' && sum.lang !== 'en') how = (await speak(debtSummary(debt.check, 'en').say, 'en', opts)) === 'none' ? 'none' : 'english';
  btn.disabled = false; btn.textContent = '▶ Read it to her';
  if (how === 'sarvam' || how === 'browser') return;
  const note = document.createElement('div');
  note.id = 'debtSpoken';
  note.className = 'note debt-spoken';
  note.innerHTML = `<p>${how === 'english'
    ? `This device has no ${esc(LANG_NAME[lang] || '')} voice, so it was read in English.`
    : 'This device has no voice to read this aloud.'} Add a Sarvam key in Voice settings to hear it in her language, or read this to her:</p>
    <p lang="${esc(sum.lang)}"><b>${esc(show(sum.say))}</b></p>`;
  $('debtResult').append(note);
});
$('debtShare').addEventListener('click', () => {
  const g = groupById(S.viewId);
  const m = g?.members.find(x => x.id === debt?.memberId);
  if (!m || !debt.check) return;
  // Only the colour and the date leave this dialog: no lender, amount or income is kept.
  m.debtSignal = { signal: debt.check.signal, date: new Date().toISOString().slice(0, 10) };
  saveStore();
  renderGroup();
  $('debtShare').textContent = 'Colour shared ✓';
});
$('engineBtn').addEventListener('click', openSettings);
$('scriptBtn').addEventListener('click', () => {
  settings.tanglish = !settings.tanglish;
  saveSettings();
  document.querySelectorAll('.bubble .txt[data-raw]').forEach(el => { el.textContent = show(el.dataset.raw); });
  render();
  if (S.phase === 'done') renderDone();
});
$('settings').addEventListener('close', () => { if ($('settings').returnValue === 'save') saveSettingsForm(); });
$('editor').addEventListener('close', cancelName);
window.addEventListener('pagehide', () => { discardRecording(); cancelQuestion(); cancelName(); });
$('exportBtn').addEventListener('click', exportBackup);
$('importInput').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (f) importBackup(f); });
$('resetBtn').addEventListener('click', () => {
  if (!confirm('Reset to the two demo groups? Groups and meetings you added in this browser will be removed.')) return;
  store = freshStore();
  saveStore();
  $('settings').close();
  leaveMeeting();
  goHome();
});

function clearRecovery() {
  try { sessionStorage.removeItem(RECOVERY); } catch { /* storage may be unavailable */ }
}

function recoverMeeting() {
  let saved;
  try { saved = JSON.parse(sessionStorage.getItem(RECOVERY)); } catch { return false; }
  if (!saved || !['attendance','entries','close'].includes(saved.phase) || !groupById(saved.group?.id) ||
      saved.meeting?.groupId !== saved.group.id || saved.meeting.closed ||
      store.history.some(h => h.meeting?.id === saved.meeting.id) || !Array.isArray(saved.drafts) || !verifyChain(saved.meeting)) return false;
  Object.assign(S, { group:saved.group, meeting:saved.meeting, phase:saved.phase, currentId:saved.currentId,
    pending:saved.pending, drafts:new Map(saved.drafts), meetings:meetingsOf(store.history,saved.group.id), isDemo:false });
  $('demoStopBtn').hidden = true;
  $('closeAnywayBtn').hidden = !(S.phase === 'close' && !S.pending && S.meeting.cashCounted !== null);
  notice('Meeting restored. Confirmed entries are saved and the current turn is ready to review.');
  if (saved.resumeNext) nextMember();
  else { render(); repeatCurrentPrompt(); }
  return true;
}

// ---------- boot ----------
(async () => {
  try {
    const r = await fetch('/api/config');
    if (r.ok) Object.assign(server, await r.json(), { reachable: true });
  } catch { /* static hosting: Chrome engine only */ }
  if (!recoverMeeting()) render();
})();
$('editorForm').addEventListener('submit', e => {
  if (e.submitter?.value === 'cancel') return;
  e.preventDefault();   // Enter in a field saves instead of silently closing the dialog
  saveEditor();
});
