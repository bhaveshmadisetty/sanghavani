// Bank loan file: a 6-month grading self-check against the Panchasutra, and a first-year
// loan estimate, worked out from the group's sealed meetings. It is designed to match what
// banks already ask for (grading, ledger, member history); no bank has accepted it yet.
// Pure ES module, shared by the browser and the Node tests. No network, no keys.
import { verifyChain, expectedCount, finalSeal, shortSeal } from './ledger.js';
import { rulesOf } from './insights.js';
import { BANK, CHECK_LABEL as SOUTH_CHECKS } from './lines-south.js';

const DAY = 864e5;
const days = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / DAY);
const pct = (a, b) => (b ? Math.round(a / b * 100) : 0);

// One bank's published first-year norm (IOB SHG FAQ): cash credit of 6x the corpus, capped at ₹4 lakh.
// Both are group rules so a branch's own norm can be used instead.
export const BANK_DEFAULTS = { corpusMultiple: 6, firstLoanCap: 400000, monthsNeeded: 6 };

/**
 * Grade the last 6 months. meetings: newest first. Returns
 * { checks: [{ key, label, status: 'green'|'amber'|'red', detail }], months, ready, corpus, estimate, ... }.
 */
export function bankFile(group, meetings, today = new Date().toISOString().slice(0, 10)) {
  const rules = { ...BANK_DEFAULTS, ...rulesOf(group) };
  const from = new Date(Date.parse(today) - 183 * DAY).toISOString().slice(0, 10);
  const window = meetings.filter(m => m.closed && m.date >= from && m.date <= today);
  const oldest = meetings.filter(m => m.closed).at(-1);
  const months = oldest ? Math.floor(days(oldest.date, today) / 30.4) : 0;
  const checks = [];
  const add = (key, label, status, detail) => checks.push({ key, label, status, detail });

  // 1. Regular meetings: how many, and the longest gap between them.
  const dates = window.map(m => m.date).sort();
  const gaps = dates.slice(1).map((d, i) => days(dates[i], d));
  if (dates.length) gaps.push(days(dates.at(-1), today));
  const longest = gaps.length ? Math.max(...gaps) : null;
  add('meetings', 'Regular meetings',
    !window.length ? 'red' : longest <= 35 ? 'green' : longest <= 60 ? 'amber' : 'red',
    window.length ? `${window.length} meetings in 6 months · longest gap ${longest} days` : 'No sealed meeting in the last 6 months');

  // 2. Attendance.
  let seats = 0, came = 0;
  for (const m of window) for (const mem of group.members) {
    if (!m.attendance[mem.id]) continue;
    seats++; if (m.attendance[mem.id] === 'present') came++;
  }
  const att = pct(came, seats);
  add('attendance', 'Attendance', !seats ? 'red' : att >= 80 ? 'green' : att >= 60 ? 'amber' : 'red', seats ? `${att}% of members present` : 'No attendance recorded');

  // 3. Regular savings: present members who saved at least the fixed amount.
  let due = 0, saved = 0;
  for (const m of window) for (const mem of group.members) {
    if (m.attendance[mem.id] !== 'present') continue;
    due++; if ((m.entries[mem.id]?.fields.savings || 0) >= rules.fixedSavings) saved++;
  }
  const sv = pct(saved, due);
  add('savings', 'Regular savings', !due ? 'red' : sv >= 90 ? 'green' : sv >= 70 ? 'amber' : 'red', due ? `${sv}% of turns saved ${rules.fixedSavings} or more` : 'No savings recorded');

  // 4. Internal lending: the group's own money is being lent out.
  const corpus = group.members.reduce((s, m) => s + m.savings, 0);
  const lent = group.members.reduce((s, m) => s + m.loan, 0);
  const use = pct(lent, corpus);
  add('lending', 'Internal lending', lent > 0 ? (use >= 50 ? 'green' : 'amber') : 'red', `₹${lent.toLocaleString('en-IN')} lent of ₹${corpus.toLocaleString('en-IN')} saved (${use}%)`);

  // 5. Timely repayment: borrowers present who paid an instalment.
  let owed = 0, paid = 0;
  for (const m of window) for (const mem of group.members) {
    if (m.attendance[mem.id] !== 'present') continue;
    const e = m.entries[mem.id]?.fields || {};
    const borrower = (e.repayment || 0) > 0 || (e.interest || 0) > 0 || mem.loan > 0;
    if (!borrower) continue;
    owed++; if ((e.repayment || 0) > 0) paid++;
  }
  const rp = pct(paid, owed);
  add('repayment', 'Timely repayment', !owed ? 'amber' : rp >= 90 ? 'green' : rp >= 70 ? 'amber' : 'red', owed ? `${rp}% of borrower turns had an instalment` : 'No borrowers in the period');

  // 6. Books up to date: every meeting's seal chain verifies and the cash count matched.
  const sealed = window.filter(m => verifyChain(m)).length;
  const matched = window.filter(m => m.cashCounted === expectedCount(m)).length;
  add('books', 'Books sealed and cash matched',
    !window.length ? 'red' : sealed === window.length && matched === window.length ? 'green' : sealed === window.length ? 'amber' : 'red',
    window.length ? `${sealed} of ${window.length} sealed · cash matched at ${matched}` : 'No sealed books');

  // 7. Age of the group's record: banks usually look for about 6 months of activity.
  add('age', 'Six months of records', months >= rules.monthsNeeded ? 'green' : 'amber',
    oldest ? `${months} month${months === 1 ? '' : 's'} on record (since ${oldest.date})` : 'No records yet');

  const estimate = Math.min(Math.round(corpus * rules.corpusMultiple / 1000) * 1000, rules.firstLoanCap);
  const ready = checks.every(c => c.status === 'green');
  return {
    checks, ready, months, corpus, lent, estimate, multiple: rules.corpusMultiple, cap: rules.firstLoanCap,
    meetings: window.length, lastSeal: window[0] ? shortSeal(finalSeal(window[0])) : null,
    greens: checks.filter(c => c.status === 'green').length
  };
}

const RS = { ta: 'ரூபாய்', hi: 'रुपये', en: 'rupees' };
const SAY = {
  en: (f, miss) => `Bank file: ${f.greens} of ${f.checks.length} checks are green. Estimated first bank loan: about ${f.estimate} ${RS.en}.${miss ? ` To improve: ${miss}.` : ' The group looks ready to apply.'}`,
  hi: (f, miss) => `बैंक फ़ाइल: ${f.checks.length} में से ${f.greens} जाँच ठीक हैं। पहला बैंक कर्ज़ लगभग ${f.estimate} ${RS.hi}।${miss ? ` सुधारना है: ${miss}।` : ' समूह आवेदन के लिए तैयार लगता है।'}`,
  ta: (f, miss) => `வங்கிக் கோப்பு: ${f.checks.length}-ல் ${f.greens} சரி. முதல் வங்கிக் கடன் சுமார் ${f.estimate} ${RS.ta}.${miss ? ` மேம்படுத்த வேண்டியது: ${miss}.` : ' குழு விண்ணப்பிக்கத் தயார்.'}`
};
Object.assign(SAY, BANK);
const LABEL = {
  hi: { meetings: 'नियमित बैठक', attendance: 'हाज़िरी', savings: 'नियमित बचत', lending: 'आंतरिक कर्ज़', repayment: 'समय पर वापसी', books: 'सही हिसाब', age: 'छह महीने का रिकॉर्ड' },
  ta: { meetings: 'தவறாத கூட்டம்', attendance: 'வருகை', savings: 'தவறாத சேமிப்பு', lending: 'உள் கடன்', repayment: 'சரியான தவணை', books: 'சரியான கணக்கு', age: 'ஆறு மாதப் பதிவு' }
};
Object.assign(LABEL, SOUTH_CHECKS);

/** One sentence to read aloud: how many checks are green, the estimate, and what to fix. */
export function bankFileSummary(f, lang = 'en') {
  const L = SAY[lang] ? lang : 'en';
  const miss = f.checks.filter(c => c.status !== 'green').map(c => (LABEL[L]?.[c.key]) || c.label.toLowerCase()).join(', ');
  return { say: SAY[L](f, miss), lang: L };
}
