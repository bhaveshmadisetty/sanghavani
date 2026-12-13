// verify.html: checks a credit passport in the browser. The signed record is the URL
// fragment, which the browser never sends to a server.
import { verifyPassport, tamperToken } from './passport.js';
import { formatINR } from './parser.js';

const T = {
  en: {
    checking: 'Checking…',
    ok: 'Genuine', okLine: k => `These numbers are exactly as the group signed them, with group key ${k}.`,
    bad: 'Not genuine', badLine: 'A number was changed after the group signed this passport, or the link is damaged.',
    none: 'No passport in this link', noneLine: 'Scan the QR code on a member’s Sanghavani credit passport.',
    title: 'Credit passport', group: 'Group',
    savings: 'Savings with the group', loan: 'Loan outstanding', attended: 'Meetings attended', saved: 'Meetings she saved at',
    repaid: 'Repaid at meetings', interest: 'Interest paid', fines: 'Fines', period: 'Meetings on record',
    seal: 'Last meeting seal', issued: 'Issued', key: 'Signed by group key',
    of: (a, b) => `${a} of ${b}`, times: (amt, n) => `${amt} over ${n}`,
    fake: 'Try to fake it: add ₹1,000 to her savings', restore: 'Show the real passport',
    notes: 'This check ran on this phone. The record is inside the link; nothing was sent to a server. Match the group key with the one on the group’s books or bank file, and the last meeting seal with the one shared in the group’s WhatsApp after that meeting.'
  },
  hi: {
    checking: 'जाँच हो रही है…',
    ok: 'असली है', okLine: k => `ये आँकड़े वैसे ही हैं जैसे समूह ने अपनी कुंजी ${k} से हस्ताक्षर किए।`,
    bad: 'असली नहीं है', badLine: 'हस्ताक्षर के बाद कोई आँकड़ा बदला गया है, या लिंक ख़राब है।',
    none: 'इस लिंक में पासपोर्ट नहीं है', noneLine: 'सदस्य के संघवाणी क्रेडिट पासपोर्ट का QR कोड स्कैन करें।',
    title: 'क्रेडिट पासपोर्ट', group: 'समूह',
    savings: 'समूह में बचत', loan: 'बाकी कर्ज़', attended: 'बैठकों में हाज़िरी', saved: 'जिन बैठकों में बचत की',
    repaid: 'बैठकों में चुकाया', interest: 'ब्याज दिया', fines: 'जुर्माना', period: 'दर्ज बैठकें',
    seal: 'पिछली बैठक की मुहर', issued: 'जारी', key: 'समूह की कुंजी',
    of: (a, b) => `${b} में से ${a}`, times: (amt, n) => `${n} बार में ${amt}`,
    fake: 'नकली बनाकर देखें: बचत में ₹1,000 जोड़ें', restore: 'असली पासपोर्ट दिखाएँ',
    notes: 'यह जाँच इसी फ़ोन पर हुई। रिकॉर्ड लिंक के अंदर है; किसी सर्वर को कुछ नहीं भेजा गया। समूह की कुंजी को समूह की किताब या बैंक फ़ाइल वाली कुंजी से मिलाएँ, और मुहर को उस बैठक के बाद व्हाट्सऐप पर आई मुहर से।'
  },
  ta: {
    checking: 'சரிபார்க்கிறது…',
    ok: 'உண்மையானது', okLine: k => `குழு தன் சாவி ${k} கொண்டு கையொப்பமிட்ட அதே எண்கள் இவை.`,
    bad: 'உண்மையானது அல்ல', badLine: 'கையொப்பத்திற்குப் பிறகு ஒரு எண் மாற்றப்பட்டுள்ளது, அல்லது இணைப்பு சேதமடைந்துள்ளது.',
    none: 'இந்த இணைப்பில் பாஸ்போர்ட் இல்லை', noneLine: 'உறுப்பினரின் சங்கவாணி கடன் பாஸ்போர்ட் QR குறியீட்டை ஸ்கேன் செய்யுங்கள்.',
    title: 'கடன் பாஸ்போர்ட்', group: 'குழு',
    savings: 'குழுவில் சேமிப்பு', loan: 'மீதி கடன்', attended: 'வந்த கூட்டங்கள்', saved: 'சேமித்த கூட்டங்கள்',
    repaid: 'கூட்டங்களில் திருப்பியது', interest: 'கட்டிய வட்டி', fines: 'அபராதம்', period: 'பதிவான கூட்டங்கள்',
    seal: 'கடைசி கூட்ட முத்திரை', issued: 'வழங்கியது', key: 'குழுவின் சாவி',
    of: (a, b) => `${b}-ல் ${a}`, times: (amt, n) => `${n} முறை, ${amt}`,
    fake: 'போலியாக்கிப் பாருங்கள்: சேமிப்பில் ₹1,000 சேர்', restore: 'உண்மையான பாஸ்போர்ட்டைக் காட்டு',
    notes: 'இந்தச் சரிபார்ப்பு இந்த ஃபோனிலேயே நடந்தது. பதிவு இணைப்புக்குள்ளேயே உள்ளது; எந்த சர்வருக்கும் அனுப்பப்படவில்லை. குழுவின் சாவியை குழுப் புத்தகம் அல்லது வங்கிக் கோப்பில் உள்ளதுடன் ஒப்பிடுங்கள்.'
  }
};

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let lang = (() => { try { return localStorage.getItem('sv-verify-lang') || 'en'; } catch { return 'en'; } })();
if (!T[lang]) lang = 'en';
let original = location.hash.slice(1);
let current = original;
let result = null;

async function check() {
  $('status').className = 'vp-status';
  $('status').innerHTML = `<h1>${esc(T[lang].checking)}</h1>`;
  result = current ? await verifyPassport(current) : null;
  render();
}

function render() {
  const t = T[lang];
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-lang]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
  const r = result?.record;
  if (!result || (!result.ok && !r)) {
    const empty = !current;
    $('status').className = 'vp-status bad';
    $('status').innerHTML = `<h1>${empty ? '—' : '❌'} ${esc(empty ? t.none : t.bad)}</h1><p>${esc(empty ? t.noneLine : t.badLine)}</p>`;
    $('card').hidden = true; $('fake').hidden = true; $('restore').hidden = true;
    $('notes').textContent = t.notes;
    return;
  }
  $('status').className = `vp-status ${result.ok ? 'ok' : 'bad'}`;
  $('status').innerHTML = result.ok
    ? `<h1>✅ ${esc(t.ok)}</h1><p>${esc(t.okLine(result.fingerprint))}</p>`
    : `<h1>❌ ${esc(t.bad)}</h1><p>${esc(t.badLine)}</p>`;
  const name = lang !== 'en' && r.nn ? `${r.nn} · ${r.n}` : r.n;
  const groupName = lang !== 'en' && r.gn ? `${r.gn} · ${r.g}` : r.g;
  const rows = [
    [t.savings, formatINR(r.s)], [t.loan, formatINR(r.l)],
    [t.attended, t.of(r.a, r.h)], [t.saved, t.of(r.sv, r.h)],
    [t.repaid, t.times(formatINR(r.r), r.p)], [t.interest, formatINR(r.i)],
    ...(r.fn ? [[t.fines, formatINR(r.fn)]] : []),
    [t.period, r.f && r.d ? `${r.f} → ${r.d}` : '—'],
    [t.seal, r.z ? `<span class="vp-key">${esc(r.z)}</span>` : '—'],
    [t.key, `<span class="vp-key">${esc(result.fingerprint)}</span>`],
    [t.issued, esc(r.t)]
  ];
  $('card').hidden = false;
  $('card').innerHTML = `<p class="vp-note">${esc(t.title)} · ${esc(t.group)}: ${esc(groupName)}</p><h2>${esc(name)}</h2>
    <dl>${rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${String(v).startsWith('<span') ? v : esc(v)}</dd>`).join('')}</dl>`;
  const faked = current !== original;
  $('fake').hidden = faked || !result.ok; $('fake').textContent = t.fake;
  $('restore').hidden = !faked; $('restore').textContent = t.restore;
  $('notes').textContent = t.notes;
}

document.querySelectorAll('[data-lang]').forEach(b => b.addEventListener('click', () => {
  lang = b.dataset.lang;
  try { localStorage.setItem('sv-verify-lang', lang); } catch { /* private mode */ }
  render();
}));
$('fake').addEventListener('click', () => { current = tamperToken(original, 's', 1000); check(); });
$('restore').addEventListener('click', () => { current = original; check(); });
addEventListener('hashchange', () => { original = current = location.hash.slice(1); check(); });
check();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { /* works online without it */ });
