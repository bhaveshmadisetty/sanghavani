// Karz Kavach (debt shield): a member privately speaks her loans from outside the group
// ("Asirvad la 30 ஆயிரம், வாரம் 600. வட்டிக்காரன் கிட்ட 10 ஆயிரம், மாசம் 500 வட்டி").
// The rules work out what each loan really costs a year, what she pays out a month, and
// how much she would save if the group lent her the money to close the costliest one.
// Nothing here stores or sends anything: the result lives on screen until it is closed.
// Pure ES module, shared by the browser and the Node tests. No network, no keys.
import { tokenize, readNumber, isArticle } from './parser.js';
import { rulesOf, loanLimit } from './insights.js';
import { DEBT, DEBT_KIND } from './lines-south.js';

const has = (t, list) => list.some(w => t === w || (/[^\x00-\x7f]/.test(w) && w.length >= 3 && t.startsWith(w)));

const LENDERS = {
  mfi: ['asirvad', 'asirvadh', 'ashirvad', 'aashirvad', 'bandhan', 'ujjivan', 'spandana', 'satin', 'fusion', 'annapurna', 'muthoot',
    'grameen', 'svatantra', 'belstar', 'creditaccess', 'arohan', 'sonata', 'equitas', 'midland', 'microfinance', 'finance', 'mfi',
    'ஆசிர்வாத்', 'பந்தன்', 'உஜ்ஜீவன்', 'பைனான்ஸ்', 'ஃபைனான்ஸ்', 'फाइनेंस', 'फायनेंस', 'बंधन', 'उज्जीवन', 'आशीर्वाद', 'माइक्रोफाइनेंस'],
  moneylender: ['moneylender', 'lender', 'vattikaran', 'vattikkaran', 'vattikarar', 'sahukar', 'saahukar', 'sahukaar', 'mahajan', 'seth', 'sethji',
    'வட்டிக்காரன்', 'வட்டிக்காரர்', 'வட்டிக்கார', 'கந்துவட்டி', 'kanduvatti', 'साहूकार', 'महाजन', 'सेठ', 'सूदखोर'],
  bank: ['bank', 'வங்கி', 'பேங்க்', 'बैंक'],
  gold: ['gold', 'nagai', 'நகை', 'gehna', 'gahna', 'गहना', 'sona', 'सोना'],
  informal: ['relative', 'relatives', 'friend', 'neighbour', 'neighbor', 'rishtedar', 'padosi', 'sondham', 'sondhakaarar',
    'சொந்தம்', 'சொந்தக்காரர்', 'நண்பர்', 'रिश्तेदार', 'पड़ोसी', 'दोस्त']
};
const PERIOD = {
  week: ['week', 'weeks', 'weekly', 'vaaram', 'varam', 'vaarathukku', 'வாரம்', 'வாரத்துக்கு', 'வாரா', 'hafta', 'hafte', 'हफ्ता', 'हफ्ते', 'हफ़्ता', 'हफ़्ते', 'साप्ताहिक'],
  month: ['month', 'months', 'monthly', 'maasam', 'masam', 'maadham', 'மாசம்', 'மாதம்', 'மாசத்துக்கு', 'மாதத்துக்கு', 'mahina', 'mahine', 'महीना', 'महीने', 'मासिक'],
  day: ['day', 'days', 'daily', 'dinam', 'thinamum', 'தினம்', 'தினமும்', 'நாள்', 'roz', 'rozana', 'रोज़', 'रोज', 'दिन', 'रोजाना']
};
const PER_YEAR = { week: 52, month: 12, day: 365 };
const YEARS = ['year', 'years', 'varusham', 'varudam', 'வருஷம்', 'வருடம்', 'saal', 'sal', 'varsh', 'साल', 'वर्ष',
  'ವರ್ಷ', 'ವರುಷ', 'varsha', 'సంవత్సరం', 'సంవత్సరాలు', 'ఏడాది', 'samvatsaram', 'വർഷം', 'കൊല്ലം', 'varsham'];
const INTEREST = ['interest', 'vatti', 'vaddi', 'வட்டி', 'byaj', 'byaaj', 'ब्याज', 'sood', 'सूद', 'ಬಡ್ಡಿ', 'baddi', 'వడ్డీ', 'പലിശ', 'palisha'];
const PER_HUNDRED = ['percent', 'sekda', 'saikda', 'sainkda', 'सैकड़ा', 'सैकडा', 'सेकड़ा', 'pratishat', 'प्रतिशत', 'nooruku', 'நூறுக்கு', 'சதவீதம்',
  'ಶೇಕಡಾ', 'ಶೇಕಡ', 'ನೂರಕ್ಕೆ', 'శాతం', 'వందకు', 'ശതമാനം', 'നൂറിന്'];
const INCOME = ['income', 'earn', 'earning', 'earnings', 'kamai', 'kamaai', 'aamdani', 'कमाई', 'आमदनी', 'आय', 'varumanam', 'sambalam', 'வருமானம்', 'சம்பளம்',
  'ಆದಾಯ', 'ಸಂಪಾದನೆ', 'ಸಂಬಳ', 'ఆదాయం', 'సంపాదన', 'జీతం', 'വരുമാനം', 'ശമ്പളം'];
// Kannada, Telugu, Malayalam lender and period words, merged into LENDERS and PERIOD below.
const SOUTH_LENDERS = {
  mfi: ['ಸ್ಪಂದನ', 'ಬಂಧನ್', 'ಉಜ್ಜೀವನ್', 'ಫೈನಾನ್ಸ್', 'ಮೈಕ್ರೋಫೈನಾನ್ಸ್', 'స్పందన', 'బంధన్', 'ఉజ్జీవన్', 'ఫైనాన్స్', 'మైక్రోఫైనాన్స్', 'ബന്ധൻ', 'ബന്ധന', 'ഉജ്ജീവൻ', 'ഉജ്ജീവന', 'സ്പന്ദന', 'ഫിനാൻസ്', 'മൈക്രോഫിനാൻസ്', 'മുത്തൂറ്റ്'],
  moneylender: ['ಬಡ್ಡಿ ವ್ಯಾಪಾರಿ', 'ಲೇವಾದೇವಿ', 'ಸಾಹುಕಾರ', 'ವ್ಯಾಪಾರಿ', 'వడ్డీ వ్యాపారి', 'వ్యాపారి', 'సాహుకారు', 'പലിശക്കാരൻ', 'പലിശക്കാരന്', 'ബ്ലേഡ്', 'blade'],
  bank: ['ಬ್ಯಾಂಕ್', 'ಬ್ಯಾಂಕಿನಲ್ಲಿ', 'బ్యాంక్', 'బ్యాంకు', 'ബാങ്ക്', 'ബാങ്കിൽ'],
  gold: ['ಚಿನ್ನ', 'ಬಂಗಾರ', 'బంగారం', 'బంగారు', 'സ്വർണ്ണം', 'സ്വർണ്ണ'],
  informal: ['ಸಂಬಂಧಿ', 'ನೆರೆಹೊರೆ', 'బంధువు', 'బంధువులు', 'ബന്ധു', 'അയൽക്കാരൻ']
};
const SOUTH_PERIOD = {
  week: ['ವಾರ', 'ವಾರಕ್ಕೆ', 'ವಾರದ', 'వారం', 'వారానికి', 'ആഴ്ച', 'ആഴ്ചയിൽ'],
  month: ['ತಿಂಗಳು', 'ತಿಂಗಳಿಗೆ', 'ತಿಂಗಳ', 'నెల', 'నెలకు', 'నెలలు', 'മാസം', 'മാസത്തിൽ'],
  day: ['ದಿನ', 'ದಿನಕ್ಕೆ', 'ರೋಜು', 'రోజు', 'రోజుకు', 'ദിവസം', 'ദിവസവും']
};
for (const k of Object.keys(SOUTH_LENDERS)) LENDERS[k].push(...SOUTH_LENDERS[k]);
for (const k of Object.keys(SOUTH_PERIOD)) PERIOD[k].push(...SOUTH_PERIOD[k]);

// "काजल से", "Murugan kitta", "Lakshmi daggara", "from Kajal": a person named as the lender, in any position.
const FROM_AFTER = ['से', 'se', 'kitta', 'கிட்ட', 'கிட்டே', 'கிட்டருந்து', 'దగ్గర', 'నుంచి', 'నుండి', 'daggara', 'ಹತ್ರ', 'ಕಡೆಯಿಂದ', 'hatra', 'കയ്യിൽ', 'കയ്യിൽനിന്ന്', 'kayyil'];
const NOT_A_NAME = ['मैंने', 'हमने', 'मैं', 'हम', 'उस', 'इस', 'किस', 'जिस', 'कब', 'पहले', 'अब', 'तब', 'घर', 'गाँव', 'गांव', 'लोन', 'कर्ज़', 'कर्ज', 'पैसे', 'पैसा',
  'रुपये', 'रुपए', 'उन', 'इन', 'आप', 'तुम', 'कहाँ', 'the', 'a', 'my', 'her', 'him', 'them', 'last', 'next', 'loan', 'money', 'me', 'us', 'there', 'here'];
// "500 दे रहे हैं", "kattuven 600", "I pay 500": the amount she pays, even with no "a month" after it.
const PAY = ['दे', 'देते', 'देती', 'देता', 'भरते', 'भरती', 'भर', 'चुकाते', 'चुकाती', 'कटता', 'कटती', 'de', 'dete', 'deti', 'bharte', 'bharti', 'chukate',
  'pay', 'paying', 'pays', 'paid', 'give', 'giving', 'kattuven', 'katturen', 'கட்டுறேன்', 'கட்டுகிறேன்', 'கட்டணும்', 'கட்டுவேன்',
  'కడుతున్నా', 'కడుతున్నాను', 'కడతాను', 'కట్టాలి', 'ಕಟ್ಟುತ್ತೇನೆ', 'ಕಟ್ಟುತ್ತಿದ್ದೇನೆ', 'ಕಟ್ಟಬೇಕು', 'അടയ്ക്കുന്നു', 'അടയ്ക്കണം', 'കൊടുക്കുന്നു'];
const periodOf = t => Object.keys(PERIOD).find(p => has(t, PERIOD[p]));
const lenderOf = t => Object.keys(LENDERS).find(k => has(t, LENDERS[k]));

/**
 * Parse her spoken loans. Returns { loans: [{ lender, kind, principal, instalment, period,
 * interest, ratePct, tenureMonths }], income } — only what was heard.
 */
export function parseOutsideLoans(text, lang = 'ta') {
  const tokens = tokenize(String(text).replace(/%/g, ' percent '));
  const segments = [];
  let seg = null, income = null;
  const fresh = (lender = null, kind = null) => ({ lender, kind, tokens: [] });
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (has(t, INCOME)) {
      for (let j = i + 1; j < Math.min(tokens.length, i + 5); j++) {
        const n = readNumber(tokens, j, lang);
        if (n) { income = n.value; i = n.end - 1; break; }
      }
      continue;
    }
    const named = !lenderOf(t) && nameLike(tokens, i, lang)
      && ((tokens[i + 1] && FROM_AFTER.includes(tokens[i + 1])) || tokens[i - 1] === 'from');
    const kind = lenderOf(t) || (named ? 'other' : null);
    if (kind) {
      // "Asirvad finance": a second lender word right after the first names the same lender.
      if (seg && seg.kind && seg.tokens.length === 0) continue;
      if (seg && !seg.kind) { seg.lender = t; seg.kind = kind; continue; }
      // "ಬಡ್ಡಿ ವ್ಯಾಪಾರಿ", "వడ్డీ వ్యాపారి" (interest trader = moneylender): the interest word is part of
      // this lender's name, not the previous loan's interest.
      if (seg?.tokens.length && has(seg.tokens.at(-1), INTEREST)) seg.tokens.pop();
      seg = fresh(t, kind); segments.push(seg); continue;
    }
    if (!seg) { seg = fresh(); segments.push(seg); }
    seg.tokens.push(t);
  }
  const loans = segments.map(s => readLoan(s, lang)).filter(l => l.principal || l.instalment || l.interest || l.ratePct);
  return { loans, income };
}

function nameLike(tokens, i, lang) {
  const t = tokens[i];
  return Boolean(t) && !readNumber(tokens, i, lang) && !NOT_A_NAME.includes(t) && !periodOf(t) && !has(t, YEARS) && !has(t, INTEREST)
    && !has(t, INCOME) && !has(t, PER_HUNDRED) && !has(t, PAY) && !FROM_AFTER.includes(t) && t !== 'from';
}

function readLoan(seg, lang) {
  const t = seg.tokens;
  const loan = { lender: seg.lender, kind: seg.kind || 'other', principal: null, instalment: null, period: null, interest: null, ratePct: null, tenureMonths: null };
  const near = (i, end, test) => [t[i - 1], t[i - 2], t[end], t[end + 1]].some(x => x && test(x));
  // "300 interest" or "interest 300": the interest word touches this amount. In "3000, 300 interest" or
  // "10000 interest 3 percent" the interest belongs to the next number, so this one stays the loan.
  const interestOf = (i, end) => (t[end] && has(t[end], INTEREST) && !(t[end + 1] && readNumber(t, end + 1, lang))) || (t[i - 1] && has(t[i - 1], INTEREST));
  const periodNear = (i, end) => [t[end], t[end + 1], t[i - 1], t[i - 2]].map(x => x && periodOf(x)).find(Boolean) || null;
  const amounts = [];
  for (let i = 0; i < t.length;) {
    if (isArticle(t, i, lang)) { i++; continue; }
    const n = readNumber(t, i, lang);
    if (!n) { i++; continue; }
    const v = n.value, end = n.end;
    if (t[end] && has(t[end], PER_HUNDRED)) {
      loan.ratePct = v; loan.ratePeriod = near(i, end + 1, x => has(x, YEARS)) ? 'year' : periodNear(i, end) || 'month';
    } else if (t[end] && has(t[end], YEARS) && v <= 10) {
      loan.tenureMonths = v * 12;
    } else if (t[end] && has(t[end], YEARS)) {
      loan.tenureUnclear = true;   // "100 साल": surely misheard; ask how long instead of guessing
    } else if (t[end] && periodOf(t[end]) && v <= 120 && !interestOf(i, end)) {
      // "52 vaaram", "12 mahine": a count of instalments when it is small; resolved after all amounts are read.
      amounts.push({ v, tenure: { n: v, period: periodOf(t[end]) } });
    } else if (interestOf(i, end)) {
      loan.interest = v; loan.period = periodNear(i, end) || 'month';
    } else {
      const p = periodNear(i, end);
      amounts.push({ v, period: p, paid: [t[end], t[end + 1], t[i - 1], t[i - 2]].some(x => x && has(x, PAY)) });
    }
    i = end;
  }
  // The biggest plain amount is what she borrowed; an amount with a period is the instalment.
  // A period word between two amounts ("30 ஆயிரம், வாரம் 600") touches both: the larger is the loan.
  const plain = amounts.filter(a => !a.tenure && !a.period);
  const periodic = amounts.filter(a => a.period && !a.tenure).sort((a, b) => a.v - b.v);
  const tenures = amounts.filter(a => a.tenure);
  if (plain.length) loan.principal = Math.max(...plain.map(a => a.v));
  else if (periodic.length && (periodic.length > 1 || loan.interest != null || loan.ratePct != null)) loan.principal = periodic.pop().v;
  if (periodic.length) { loan.instalment = periodic[0].v; loan.period = periodic[0].period; }
  else if (plain.length >= 2 && loan.interest == null && loan.ratePct == null) {
    // Two plain amounts in any order: the larger is the loan, the one she says she pays (or else the
    // small one) is her instalment. With no "a week" / "a month", a month is assumed and shown as such.
    const rest = plain.filter(a => a.v < loan.principal);
    const inst = rest.find(a => a.paid) || rest.filter(a => a.v <= loan.principal / 2).sort((a, b) => a.v - b.v)[0];
    if (inst) { loan.instalment = inst.v; loan.period = 'month'; loan.periodAssumed = true; }
  }
  for (const a of tenures) {
    if (loan.instalment || loan.interest) {
      loan.tenureMonths = Math.round(a.tenure.n * 12 / PER_YEAR[a.tenure.period]);
    } else if (!loan.principal || a.v > 120) loan.principal = Math.max(loan.principal || 0, a.v);
    else { loan.instalment = a.v; loan.period = a.tenure.period; }
  }
  // "600 weekly" said with no principal but a larger plain amount elsewhere is already handled; a lone
  // periodic amount larger than the plain one means the words came in the other order.
  if (loan.principal && loan.instalment && loan.instalment > loan.principal) [loan.principal, loan.instalment] = [loan.instalment, loan.principal];
  return loan;
}

/** Yearly cost in percent for an instalment loan, solving the instalment formula by bisection. */
export function instalmentRate(principal, instalment, periods, perYear) {
  if (!(principal > 0 && instalment > 0 && periods > 0) || instalment * periods <= principal) return instalment * periods === principal ? 0 : null;
  const pv = r => instalment * (1 - (1 + r) ** -periods) / r;
  let lo = 1e-9, hi = 1;
  for (let k = 0; k < 100; k++) { const mid = (lo + hi) / 2; if (pv(mid) > principal) lo = mid; else hi = mid; }
  return Math.round(((lo + hi) / 2) * perYear * 1000) / 10;
}

/** What one loan costs: { yearlyRate (percent or null), monthly (₹ paid out a month), basis }. */
export function loanCost(loan) {
  const perYear = PER_YEAR[loan.period] || 12;
  if (loan.ratePct != null) {
    const yearly = loan.ratePeriod === 'year' ? loan.ratePct : loan.ratePct * (PER_YEAR[loan.ratePeriod] || 12);
    const monthly = loan.principal ? Math.round(loan.principal * yearly / 100 / 12) : null;
    return { yearlyRate: yearly, monthly: loan.instalment ? Math.round(loan.instalment * perYear / 12) : monthly, basis: 'rate' };
  }
  if (loan.interest != null) {
    const monthly = Math.round(loan.interest * perYear / 12);
    return { yearlyRate: loan.principal ? Math.round(loan.interest * perYear / loan.principal * 1000) / 10 : null, monthly, basis: 'interest' };
  }
  if (loan.instalment != null) {
    const monthly = Math.round(loan.instalment * perYear / 12);
    const periods = loan.tenureMonths ? Math.round(loan.tenureMonths * perYear / 12) : null;
    // ₹500 a month for 2 years can never repay ₹20,000: what she pays is interest, the loan stays.
    if (periods && loan.principal && loan.instalment * periods < loan.principal) {
      return { yearlyRate: Math.round(loan.instalment * perYear / loan.principal * 1000) / 10, monthly, basis: 'interest' };
    }
    return { yearlyRate: periods && loan.principal ? instalmentRate(loan.principal, loan.instalment, periods, perYear) : null, monthly, basis: periods ? 'instalments' : 'needTenure' };
  }
  return { yearlyRate: null, monthly: null, basis: 'needInstalment' };
}

/**
 * The private check. Returns { loans: [...with cost], monthlyOut, lenders, groupRate, canLend,
 * swap: { loan, saving } | null, signal: 'green' | 'amber' | 'red', reasons: [key] }.
 * The group sees only `signal`, and only if she agrees.
 */
export function debtCheck(parsed, member, group) {
  const loans = parsed.loans.map(l => ({ ...l, cost: loanCost(l) }));
  const monthlyOut = loans.reduce((s, l) => s + (l.cost.monthly || 0), 0);
  const lenders = new Set(loans.map(l => l.lender || `${l.kind}-${loans.indexOf(l)}`)).size;
  const groupRate = rulesOf(group).interestRate * 12;
  const canLend = member ? loanLimit(member, group) : 0;
  // Pay off the costliest loan dearer than the group's rate, in full or as far as her group limit goes.
  // Only worth suggesting when the outside loan is clearly dearer: at least 10 points a year above the group.
  const dearest = loans.filter(l => l.principal && l.cost.yearlyRate != null && l.cost.yearlyRate >= groupRate + 10)
    .sort((a, b) => b.cost.yearlyRate - a.cost.yearlyRate)[0];
  const amount = dearest ? Math.min(dearest.principal, canLend) : 0;
  const swap = amount > 0 ? { loan: dearest, amount, full: amount === dearest.principal,
    saving: Math.round(amount * (dearest.cost.yearlyRate - groupRate) / 100 / 12) } : null;
  // Red only on the two documented over-indebtedness signs: many lenders, or repayments above half
  // of household income (RBI's 2022 microfinance framework caps repayments at 50% of income).
  const reasons = [];
  const share = parsed.income ? monthlyOut / parsed.income : null;
  const maxRate = Math.max(0, ...loans.map(l => l.cost.yearlyRate || 0));
  if (lenders >= 3) reasons.push('manyLenders');
  if (share != null && share > 0.5) reasons.push('overHalfIncome');
  const red = reasons.length > 0;
  if (lenders === 2) reasons.push('twoLenders');
  if (maxRate > 36) reasons.push('costly');
  if (share != null && share > 0.35 && share <= 0.5) reasons.push('highShare');
  if (loans.some(l => l.cost.basis === 'needTenure')) reasons.push('needTenure');
  // Nothing she pays was heard: no colour can be honest yet, so ask for the missing detail.
  const unknown = loans.some(l => l.cost.basis === 'needInstalment');
  if (unknown) reasons.push('needInstalment');
  const signal = red ? 'red' : reasons.some(r => ['twoLenders', 'costly', 'highShare'].includes(r)) ? 'amber'
    : unknown ? 'incomplete' : 'green';
  return { loans, monthlyOut, lenders, income: parsed.income, share, groupRate, canLend, swap, dearest: dearest || null, signal, reasons };
}

const KIND = {
  en: { mfi: 'microfinance', moneylender: 'moneylender', bank: 'bank', gold: 'gold loan', informal: 'relative or friend', other: 'loan' },
  hi: { mfi: 'माइक्रोफाइनेंस', moneylender: 'साहूकार', bank: 'बैंक', gold: 'गहना कर्ज़', informal: 'रिश्तेदार', other: 'कर्ज़' },
  ta: { mfi: 'மைக்ரோஃபைனான்ஸ்', moneylender: 'வட்டிக்காரர்', bank: 'வங்கி', gold: 'நகைக் கடன்', informal: 'சொந்தம்', other: 'கடன்' }
};
Object.assign(KIND, DEBT_KIND);
export const kindLabel = (kind, lang = 'en') => (KIND[lang] || KIND.en)[kind] || kind;

const SAY = {
  en: {
    out: m => `Outside the group, you pay about ${m} rupees a month.`,
    rate: (k, r, g) => `The ${k} loan costs you about ${r} percent a year. The group charges ${g} percent.`,
    swap: (k, p, s, full) => `If the group lends you ${p} rupees to ${full ? 'close' : 'pay off part of'} the ${k} loan, you save about ${s} rupees a month.`,
    red: () => 'This is a heavy load. Please talk to your group leader or the bank sakhi before taking any new loan.',
    amber: () => 'Be careful before taking another loan.',
    green: () => 'Your outside loans look manageable.'
  },
  hi: {
    out: m => `समूह के बाहर आप हर महीने लगभग ${m} रुपये चुकाती हैं।`,
    rate: (k, r, g) => `${k} का कर्ज़ आपको साल में लगभग ${r} प्रतिशत पड़ता है। समूह ${g} प्रतिशत लेता है।`,
    swap: (k, p, s, full) => `अगर समूह आपको ${p} रुपये देकर ${k} का कर्ज़ ${full ? 'बंद करवा दे' : 'कुछ चुकवा दे'}, तो आप हर महीने लगभग ${s} रुपये बचाएँगी।`,
    red: () => 'यह भारी बोझ है। नया कर्ज़ लेने से पहले समूह की लीडर या बैंक सखी से बात करें।',
    amber: () => 'नया कर्ज़ लेने से पहले सोच लें।',
    green: () => 'आपके बाहर के कर्ज़ संभलने लायक हैं।'
  },
  ta: {
    out: m => `குழுவுக்கு வெளியே மாதம் சுமார் ${m} ரூபாய் கட்டுகிறீர்கள்.`,
    rate: (k, r, g) => `${k} கடன் வருடத்திற்கு சுமார் ${r} சதவீதம் ஆகிறது. குழு ${g} சதவீதம் தான் வாங்குகிறது.`,
    swap: (k, p, s, full) => `குழு உங்களுக்கு ${p} ரூபாய் கொடுத்து ${k} கடனை${full ? '' : ' ஓரளவு'} அடைத்தால், மாதம் சுமார் ${s} ரூபாய் மிச்சம்.`,
    red: () => 'இது பெரிய சுமை. புதிய கடன் வாங்கும் முன் குழுத் தலைவி அல்லது பேங்க் சகியிடம் பேசுங்கள்.',
    amber: () => 'இன்னொரு கடன் வாங்கும் முன் யோசியுங்கள்.',
    green: () => 'உங்கள் வெளிக் கடன்கள் சமாளிக்கக்கூடியவை.'
  }
};
Object.assign(SAY, DEBT);
const INCOMPLETE = {
  en: 'Tell me how much you pay and how often, so the cost can be worked out.',
  hi: 'आप कितना और कितने समय पर चुकाती हैं, यह बताइए, तब खर्च निकाला जा सकेगा।',
  ta: 'எவ்வளவு, எத்தனை நாளுக்கு ஒருமுறை கட்டுகிறீர்கள் என்று சொல்லுங்கள், அப்போது செலவைக் கணக்கிடலாம்.',
  te: 'ఎంత, ఎన్ని రోజులకొకసారి కడుతున్నారో చెప్పండి, అప్పుడు ఖర్చు లెక్కించవచ్చు.',
  kn: 'ಎಷ್ಟು, ಎಷ್ಟು ದಿನಕ್ಕೊಮ್ಮೆ ಕಟ್ಟುತ್ತೀರಿ ಎಂದು ಹೇಳಿ, ಆಗ ಖರ್ಚು ಲೆಕ್ಕ ಹಾಕಬಹುದು.',
  ml: 'എത്ര, എത്ര ദിവസം കൂടുമ്പോൾ അടയ്ക്കുന്നു എന്ന് പറയൂ, അപ്പോൾ ചെലവ് കണക്കാക്കാം.'
};
for (const [l, line] of Object.entries(INCOMPLETE)) if (SAY[l]) SAY[l].incomplete = () => line;

/** A short summary to read to her only, in her language, when she asks to hear it. */
export function debtSummary(check, lang = 'en') {
  const L = SAY[lang] ? lang : 'en', t = SAY[L];
  if (check.signal === 'incomplete') return { say: (t.incomplete || SAY.en.incomplete)(), lang: t.incomplete ? L : 'en' };
  const parts = [t.out(check.monthlyOut)];
  const dearest = check.loans.filter(l => l.cost.yearlyRate != null).sort((a, b) => b.cost.yearlyRate - a.cost.yearlyRate)[0];
  if (dearest && dearest.cost.yearlyRate > check.groupRate) parts.push(t.rate(kindLabel(dearest.kind, L), dearest.cost.yearlyRate, check.groupRate));
  if (check.swap) parts.push(t.swap(kindLabel(check.swap.loan.kind, L), check.swap.amount, check.swap.saving, check.swap.full));
  parts.push(t[check.signal]());
  return { say: parts.join(' '), lang: L };
}

