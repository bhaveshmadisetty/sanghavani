// Voice passbook: after the meeting each member hears her own record in her language,
// so a member who cannot read the register still knows her numbers.
// Pure ES module, shared by the browser and the Node tests. No network, no keys.
import { preview } from './ledger.js';
import { dueTotal } from './insights.js';
import { formatINR } from './parser.js';
import { PASSBOOK } from './lines-south.js';

const RS = { ta: 'ரூபாய்', hi: 'रुपये', en: 'rupees' };
const P = {
  ta: {
    paid: (n, s, r, i, f) => `${n}, இன்று நீங்கள் கட்டியது: சேமிப்பு ${s} ${RS.ta}${r ? `, கடன் தவணை ${r} ${RS.ta}` : ''}${i ? `, வட்டி ${i} ${RS.ta}` : ''}${f ? `, அபராதம் ${f} ${RS.ta}` : ''}.`,
    absent: n => `${n}, இன்று நீங்கள் கூட்டத்திற்கு வரவில்லை.`,
    none: n => `${n}, இன்று உங்கள் பெயரில் எதுவும் பதிவாகவில்லை.`,
    balance: (sv, ln) => `மொத்த சேமிப்பு ${sv} ${RS.ta}.${ln ? ` மீதி கடன் ${ln} ${RS.ta}.` : ' கடன் இல்லை.'}`,
    due: d => `அடுத்த கூட்டத்தில் கட்ட வேண்டியது ${d} ${RS.ta}.`,
    seal: z => `கூட்ட முத்திரை ${z}.`
  },
  hi: {
    paid: (n, s, r, i, f) => `${n}, आज आपने जमा किया: बचत ${s} ${RS.hi}${r ? `, किस्त ${r} ${RS.hi}` : ''}${i ? `, ब्याज ${i} ${RS.hi}` : ''}${f ? `, जुर्माना ${f} ${RS.hi}` : ''}।`,
    absent: n => `${n}, आज आप बैठक में नहीं आईं।`,
    none: n => `${n}, आज आपके नाम पर कुछ दर्ज नहीं हुआ।`,
    balance: (sv, ln) => `कुल बचत ${sv} ${RS.hi}।${ln ? ` बाकी कर्ज़ ${ln} ${RS.hi}।` : ' कोई कर्ज़ बाकी नहीं।'}`,
    due: d => `अगली बैठक में देना है ${d} ${RS.hi}।`,
    seal: z => `बैठक की मुहर ${z}।`
  },
  en: {
    paid: (n, s, r, i, f) => `${n}, today you paid savings of ${s} ${RS.en}${r ? `, a loan repayment of ${r} ${RS.en}` : ''}${i ? `, interest of ${i} ${RS.en}` : ''}${f ? `, a fine of ${f} ${RS.en}` : ''}.`,
    absent: n => `${n}, you were absent from today's meeting.`,
    none: n => `${n}, nothing was recorded in your name today.`,
    balance: (sv, ln) => `Your total savings are ${sv} ${RS.en}.${ln ? ` Loan left: ${ln} ${RS.en}.` : ' You have no loan.'}`,
    due: d => `Due at the next meeting: ${d} ${RS.en}.`,
    seal: z => `Meeting seal ${z}.`
  }
};
Object.assign(P, PASSBOOK);

function build(L, member, group, meeting, name, seal) {
  const t = P[L];
  const e = meeting.entries[member.id];
  const after = e ? preview(member, e.fields) : { savings: member.savings, loan: member.loan };
  const head = meeting.attendance[member.id] === 'absent' ? t.absent(name)
    : e ? t.paid(name, e.fields.savings || 0, e.fields.repayment || 0, e.fields.interest || 0, e.fields.fine || 0) : t.none(name);
  const due = dueTotal({ ...member, savings: after.savings, loan: after.loan }, group);
  return [head, t.balance(after.savings, after.loan), t.due(due), seal ? t.seal(seal) : ''].filter(Boolean).join(' ');
}

/**
 * One member's passbook line, from her balances before the meeting and her sealed entry.
 * Returns { say, gloss, lang } with say in the meeting language (English for others) and an English gloss.
 */
export function passbookLine(member, group, meeting, lang = group.lang, seal = '') {
  const L = P[lang] ? lang : 'en';
  const say = build(L, member, group, meeting, L === 'en' ? member.name : member.native || member.name, seal);
  return { say, gloss: L === 'en' ? '' : build('en', member, group, meeting, member.name, seal), lang: L };
}

/** Text for her own WhatsApp: the same words plus the amounts in ₹ figures. */
export function passbookText(member, group, meeting, lang = group.lang, seal = '') {
  const line = passbookLine(member, group, meeting, lang, seal);
  const e = meeting.entries[member.id];
  const after = e ? preview(member, e.fields) : member;
  return `*${group.nativeName || group.name}* · ${meeting.date}\n${line.say}\n\n${formatINR(after.savings)} savings · ${formatINR(after.loan)} loan\n— Sanghavani voice passbook`;
}
