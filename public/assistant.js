// Ask the ledger by voice: "லட்சுமிக்கு எவ்வளவு கடன்?", "Geeta ko kitna loan mil sakta hai?",
// "who has not repaid?". Rule-based and key-free; app.js falls back to Sarvam's LLM
// (grounded in ledgerContext) only when these rules find no answer.
import { tokenize, findMember } from './parser.js';
import { loanLimit, dueTotal, groupFlags, groupHealth, rulesOf, interestDue } from './insights.js';
import { totals, cashBreakdown, expectedCount } from './ledger.js';

const has = (tokens, words) => tokens.some(t => words.some(w => t === w || (/[^\x00-\x7f]/.test(w) && w.length >= 3 && t.startsWith(w))));

const WORDS = {
  question: ['how', 'what', 'who', 'whom', 'which', 'when', 'can', 'is', 'does', 'much', 'evvalavu', 'evlo', 'ethana', 'yaar', 'yaaru',
    'yarukku', 'enna', 'eppo', 'எவ்வளவு', 'எவ்ளோ', 'எத்தனை', 'யார்', 'யாரு', 'யாருக்கு', 'என்ன', 'எப்போ', 'எப்போது',
    'kitna', 'kitni', 'kitne', 'kaun', 'kya', 'kab', 'kaise', 'कितना', 'कितनी', 'कितने', 'कौन', 'क्या', 'कब', 'कैसे', 'कैसी'],
  eligible: ['eligible', 'eligibility', 'limit', 'borrow', 'get', 'milega', 'milegi', 'mil', 'sakti', 'sakta', 'मिलेगा', 'मिलेगी', 'मिल',
    'सकती', 'सकता', 'kidaikkum', 'kidaikkuma', 'vaangalaam', 'vaanga', 'கிடைக்கும்', 'கிடைக்குமா', 'வாங்கலாம்', 'வாங்க', 'புதிய', 'new', 'naya', 'नया'],
  overdue: ['overdue', 'pending', 'paid', 'pay', 'repaid', 'default', 'defaulter', 'kattala', 'kattalai', 'kattavillai', 'கட்டல',
    'கட்டலை', 'கட்டவில்லை', 'கட்டாதவர்', 'कटौती', 'diya', 'di', 'दिया', 'दी', 'chukaya', 'चुकाया', 'bhara', 'भरा'],
  absent: ['absent', 'missed', 'miss', 'varala', 'varalai', 'வரல', 'வரலை', 'வரவில்லை', 'வராதவர்', 'aayi', 'aai', 'आई', 'gairhazir', 'गैरहाज़िर', 'गैरहाजिर'],
  last: ['last', 'previous', 'pona', 'kadantha', 'போன', 'கடந்த', 'pichhli', 'pichli', 'pichle', 'पिछली', 'पिछले', 'पिछला'],
  meeting: ['meeting', 'koottam', 'kootam', 'கூட்டம்', 'கூட்டத்தில்', 'baithak', 'बैठक', 'mitting', 'மீட்டிங்', 'मीटिंग'],
  loan: ['loan', 'loans', 'owe', 'owes', 'outstanding', 'balance', 'kadan', 'meethi', 'baaki', 'baki', 'கடன்', 'மீதி', 'பாக்கி', 'லோன்',
    'karz', 'karza', 'कर्ज', 'कर्ज़', 'बाकी', 'बकाया', 'लोन', 'udhaar', 'उधार'],
  savings: ['savings', 'saving', 'saved', 'semippu', 'சேமிப்பு', 'bachat', 'बचत', 'jama', 'जमा'],
  group: ['group', 'total', 'all', 'everyone', 'corpus', 'kuzhu', 'motham', 'mothama', 'குழு', 'குழுவின்', 'மொத்தம்', 'மொத்த', 'எல்லாரும்',
    'samooh', 'samuh', 'kul', 'sab', 'sabka', 'समूह', 'कुल', 'सब', 'सबका'],
  due: ['due', 'next', 'pay', 'kattanum', 'katta', 'கட்டணும்', 'கட்ட', 'அடுத்த', 'dena', 'dene', 'देना', 'देने', 'agli', 'अगली'],
  health: ['health', 'score', 'panchasutra', 'rating', 'status', 'nilai', 'நிலை', 'பஞ்சசூத்திரம்', 'हालत', 'स्थिति', 'पंचसूत्र', 'halat']
};

export function isQuestion(text) {
  if (/[?？]/.test(text)) return true;
  const tokens = tokenize(text);
  return has(tokens, WORDS.question) || has(tokens, WORDS.eligible.filter(w => w.length > 4));
}

const RS = { ta: 'ரூபாய்', hi: 'रुपये', en: 'rupees' };
const list = (names, lang) => names.join(lang === 'en' ? ', ' : ', ');

const A = {
  ta: {
    balance: (n, s, l, d) => `${n}: சேமிப்பு ${s} ${RS.ta}, மீதி கடன் ${l} ${RS.ta}. அடுத்த கூட்டத்தில் கட்ட வேண்டியது ${d} ${RS.ta}.`,
    canBorrow: (n, lim, r) => `${n} ${lim} ${RS.ta} வரை புதிய கடன் பெறலாம். இது சேமிப்பின் ${r} மடங்கு, மீதி கடனைக் கழித்து.`,
    cannotBorrow: (n, l) => `${n} இப்போது புதிய கடன் பெற முடியாது. மீதி கடன் ${l} ${RS.ta}.`,
    group: (c, l, b) => `குழுவின் மொத்த சேமிப்பு ${c} ${RS.ta}. கடனாக வெளியே ${l} ${RS.ta}, ${b} பேருக்கு கடன் உள்ளது.`,
    overdue: names => `கடந்த இரண்டு கூட்டங்களில் தவணை கட்டாதவர்: ${names}.`,
    noOverdue: () => 'எல்லா கடன்காரர்களும் தவணை கட்டியிருக்கிறார்கள்.',
    absent: names => `தொடர்ந்து வராதவர்: ${names}.`,
    noAbsent: () => 'யாரும் தொடர்ந்து வராமல் இல்லை.',
    last: (d, p, t) => `கடந்த கூட்டம் ${d}: ${p} பேர் வந்தார்கள், வசூல் ${t} ${RS.ta}.`,
    noMeeting: () => 'இன்னும் கூட்டம் பதிவாகவில்லை.',
    health: (s, miss) => `பஞ்சசூத்திர மதிப்பெண் 5-க்கு ${s}.` + (miss.length ? ` கவனிக்க வேண்டியது: ${miss}.` : ' எல்லாம் சரியாக உள்ளது.'),
    dontKnow: ex => `இதற்கு பதில் தெரியவில்லை. உதாரணமாக இப்படிக் கேளுங்கள்: "${ex}க்கு எவ்வளவு கடன்?"`
  },
  hi: {
    balance: (n, s, l, d) => `${n}: बचत ${s} ${RS.hi}, बाकी कर्ज़ ${l} ${RS.hi}। अगली बैठक में देय ${d} ${RS.hi}।`,
    canBorrow: (n, lim, r) => `${n} ${lim} ${RS.hi} तक नया कर्ज़ ले सकती हैं। यह बचत का ${r} गुना है, बाकी कर्ज़ घटाकर।`,
    cannotBorrow: (n, l) => `${n} अभी नया कर्ज़ नहीं ले सकतीं। बाकी कर्ज़ ${l} ${RS.hi} है।`,
    group: (c, l, b) => `समूह की कुल बचत ${c} ${RS.hi}। कर्ज़ में बाहर ${l} ${RS.hi}, ${b} सदस्यों पर कर्ज़ है।`,
    overdue: names => `पिछली दो बैठकों में किस्त नहीं दी: ${names}।`,
    noOverdue: () => 'सभी कर्ज़दारों ने किस्त दी है।',
    absent: names => `लगातार नहीं आईं: ${names}।`,
    noAbsent: () => 'कोई लगातार गैरहाज़िर नहीं है।',
    last: (d, p, t) => `पिछली बैठक ${d}: ${p} सदस्य आईं, कुल जमा ${t} ${RS.hi}।`,
    noMeeting: () => 'अभी कोई बैठक दर्ज नहीं हुई।',
    health: (s, miss) => `पंचसूत्र स्कोर 5 में से ${s}।` + (miss.length ? ` ध्यान दें: ${miss}।` : ' सब ठीक है।'),
    dontKnow: ex => `इसका जवाब नहीं मिला। ऐसे पूछिए: "${ex} का कितना कर्ज़ है?"`
  },
  en: {
    balance: (n, s, l, d) => `${n}: savings ${s} rupees, loan outstanding ${l} rupees. Due at the next meeting: ${d} rupees.`,
    canBorrow: (n, lim, r) => `${n} can take a new loan of up to ${lim} rupees. That is ${r} times her savings, minus her loan outstanding.`,
    cannotBorrow: (n, l) => `${n} cannot take a new loan yet. Her loan outstanding is ${l} rupees.`,
    group: (c, l, b) => `The group's total savings are ${c} rupees. ${l} rupees are out on loan to ${b} members.`,
    overdue: names => `No repayment in the last two meetings: ${names}.`,
    noOverdue: () => 'Every borrower has been repaying.',
    absent: names => `Absent at the last meetings in a row: ${names}.`,
    noAbsent: () => 'Nobody has missed meetings in a row.',
    last: (d, p, t) => `Last meeting ${d}: ${p} members came, ${t} rupees collected.`,
    noMeeting: () => 'No meeting has been recorded yet.',
    health: (s, miss) => `Panchasutra score ${s} out of 5.` + (miss.length ? ` Needs attention: ${miss}.` : ' Everything is on track.'),
    dontKnow: ex => `I could not find that. Try asking: "How much loan does ${ex} have?"`
  }
};

export const CHECK_LABEL = {
  ta: { meetings: 'தவறாத கூட்டம்', savings: 'தவறாத சேமிப்பு', lending: 'உள் கடன்', repayment: 'சரியான தவணை', books: 'சரியான கணக்கு' },
  hi: { meetings: 'नियमित बैठक', savings: 'नियमित बचत', lending: 'आंतरिक कर्ज़', repayment: 'समय पर वापसी', books: 'सही हिसाब' },
  en: { meetings: 'Regular meetings', savings: 'Regular savings', lending: 'Internal lending', repayment: 'Timely repayment', books: 'Books up to date' }
};

function build(lang, key, ...args) {
  const L = A[lang] ? lang : 'en';
  return { say: A[L][key](...args.map(a => typeof a === 'function' ? a(L) : a)), gloss: L === 'en' ? '' : A.en[key](...args.map(a => typeof a === 'function' ? a('en') : a)) };
}

/**
 * Answer a question from the books. Returns { say, gloss, intent } or null when no rule applies.
 * self: the member whose turn it is, for questions that name nobody.
 * Names are given as functions of the output language so the gloss uses the Latin spelling.
 */
export function answerQuestion(text, { group, meetings = [], lang = group.lang, today, self = null } = {}) {
  const tokens = tokenize(text);
  let m = null;
  for (const t of tokens) { m = findMember(t, group.members); if (m) break; }
  // In a meeting, "how much loan do I have?" is about the member whose turn it is.
  if (!m && self && ![WORDS.group, WORDS.overdue, WORDS.absent, WORDS.last, WORDS.health, WORDS.meeting].some(w => has(tokens, w))) m = self;
  const nm = mem => L => (L === 'en' ? mem.name : mem.native || mem.name);
  const names = mems => L => list(mems.map(x => nm(x)(L)), L);
  const out = (intent, key, ...args) => ({ ...build(lang, key, ...args), intent });

  if (has(tokens, WORDS.health)) {
    const h = groupHealth(group, meetings, today);
    const miss = L => h.checks.filter(c => !c.ok).map(c => CHECK_LABEL[L][c.key]).join(', ');
    return out('health', 'health', h.score, miss);
  }
  if (m && has(tokens, WORDS.eligible)) {
    const lim = loanLimit(m, group);
    return lim > 0 ? out('eligible', 'canBorrow', nm(m), lim, rulesOf(group).loanRatio) : out('eligible', 'cannotBorrow', nm(m), m.loan);
  }
  if (m) return out('balance', 'balance', nm(m), m.savings, m.loan, dueTotal(m, group));

  const flags = groupFlags(group, meetings);
  const pick = kind => group.members.filter(x => flags.some(f => f.memberId === x.id && f.kind === kind));
  if (has(tokens, WORDS.absent)) {
    const a = pick('absent');
    return a.length ? out('absent', 'absent', names(a)) : out('absent', 'noAbsent');
  }
  if (has(tokens, WORDS.overdue) && !has(tokens, WORDS.group.filter(w => !['all', 'sab', 'सब'].includes(w)))) {
    const o = pick('noRepay');
    return o.length ? out('overdue', 'overdue', names(o)) : out('overdue', 'noOverdue');
  }
  if (has(tokens, WORDS.last) || (has(tokens, WORDS.meeting) && !has(tokens, WORDS.loan))) {
    const last = meetings[0];
    if (!last) return out('last', 'noMeeting');
    const present = Object.values(last.attendance).filter(v => v === 'present').length;
    return out('last', 'last', last.date, present, totals(last).total);
  }
  if (has(tokens, WORDS.group) || has(tokens, WORDS.loan) || has(tokens, WORDS.savings)) {
    const h = groupHealth(group, meetings, today);
    return out('group', 'group', h.corpus, h.lent, h.borrowers);
  }
  return null;
}

export function dontKnow(group, lang = group.lang) {
  const ex = group.members[0];
  return { ...build(lang, 'dontKnow', L => (L === 'en' ? ex?.name : ex?.native || ex?.name) || 'Lakshmi'), intent: 'unknown' };
}

/** Compact, bounded ledger summary that grounds the LLM fallback. */
export function ledgerContext(group, meetings, today, self = null) {
  const h = groupHealth(group, meetings, today);
  const flags = groupFlags(group, meetings);
  const context = {
    currentSpeaker: self?.name,
    availableRecords: 'Balances, group rules, meeting attendance and recorded collections only. Loan purposes, personal circumstances, and reasons for missed payments or absences are not recorded.',
    group: group.name, place: group.place, rules: rulesOf(group),
    health: { score: h.score, checks: h.checks.map(c => ({ norm: c.key, ok: c.ok })) },
    members: group.members.map(m => ({
      name: m.name, nativeName: m.native, savings: m.savings, loanOutstanding: m.loan,
      newLoanLimit: loanLimit(m, group), interestDueNextMeeting: interestDue(m, group),
      reminders: flags.filter(f => f.memberId === m.id).map(f => f.kind)
    })),
    recentMeetings: meetings.slice(0, 4).map(mt => ({
      date: mt.date, ...cashBreakdown(mt), countScope:mt.countScope || 'box', expectedCount:expectedCount(mt), cashCounted: mt.cashCounted,
      absent: group.members.filter(m => mt.attendance[m.id] === 'absent').map(m => m.name),
      entries: Object.fromEntries(Object.entries(mt.entries).map(([id, e]) => [group.members.find(m => m.id === id)?.name || id, e.fields]))
    }))
  };
  while (JSON.stringify(context).length > 7800 && context.recentMeetings.length) {
    context.recentMeetings.pop();
    context.historyLimited = true;
  }
  if (JSON.stringify(context).length > 8000) throw new Error('This group is too large for the local question context.');
  return JSON.stringify(context);
}
