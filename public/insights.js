// Ledger intelligence: dues, loan limits, member reminders, the group's Panchasutra
// health check and "the usual" entry. Pure functions over the group and its past
// meetings, shared by the browser and the Node tests. No network, no keys.
import { FIELDS } from './parser.js';
import { verifyChain, expectedCount } from './ledger.js';

export const DEFAULT_RULES = { fixedSavings: 100, interestRate: 1, loanRatio: 2 };
export const rulesOf = group => ({ ...DEFAULT_RULES, ...(group?.rules || {}) });

/** Interest due this meeting: the group's monthly rate on the loan outstanding. */
export function interestDue(member, group) {
  return Math.round(member.loan * rulesOf(group).interestRate / 100);
}

/** What a member is expected to pay at a meeting (repayment is her choice, so it is not included). */
export function dues(member, group) {
  const d = { savings: rulesOf(group).fixedSavings };
  const i = interestDue(member, group);
  if (i) d.interest = i;
  return d;
}
export const dueTotal = (member, group) => Object.values(dues(member, group)).reduce((a, b) => a + b, 0);

/** Internal-lending limit: loanRatio x savings, minus what she already owes. */
export function loanLimit(member, group) {
  return Math.max(0, Math.round(member.savings * rulesOf(group).loanRatio - member.loan));
}

/** Past meetings of one group, newest first. */
export function meetingsOf(history, groupId) {
  return history.filter(h => h.groupId === groupId && h.meeting)
    .map(h => h.meeting)
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

const median = xs => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : null; };

/** "The usual": her last confirmed entry, with interest recomputed on today's loan; else the dues. */
export function usualEntry(member, group, meetings) {
  const last = meetings.find(m => m.entries[member.id])?.entries[member.id].fields;
  const fields = last ? { ...last } : dues(member, group);
  const i = interestDue(member, group);
  if (i) fields.interest = i; else delete fields.interest;
  if (fields.repayment) fields.repayment = Math.min(fields.repayment, member.loan);
  delete fields.fine;   // a fine is never "usual"
  for (const f of FIELDS) if (!fields[f]) delete fields[f];
  return fields;
}

/** Her typical savings, used to catch a misheard amount (nooru vs aayiram). */
export function typicalSavings(member, group, meetings) {
  const past = meetings.map(m => m.entries[member.id]?.fields.savings).filter(v => v > 0);
  return median(past) ?? rulesOf(group).fixedSavings;
}

/**
 * Soft checks on an entry before it is read back. Returns [{ key, args }] for i18n.
 * The member still decides: these are spoken as "please check", never blocking.
 */
export function entryChecks(member, group, meetings, fields) {
  const out = [];
  const typical = typicalSavings(member, group, meetings);
  if (fields.savings && typical && fields.savings >= typical * 5) out.push({ key: 'unusualSavings', args: [typical, fields.savings] });
  const due = interestDue(member, group);
  if (due && !('interest' in fields)) out.push({ key: 'interestMissing', args: [due] });
  if (!('savings' in fields) && rulesOf(group).fixedSavings) out.push({ key: 'savingsMissing', args: [rulesOf(group).fixedSavings] });
  return out;
}

/** Reminders for one member, from her recent meetings. Returns [{ kind, n }]. */
export function memberFlags(member, group, meetings) {
  const flags = [];
  let absent = 0;
  for (const m of meetings) { if (m.attendance[member.id] === 'absent') absent++; else break; }
  if (absent >= 2) flags.push({ kind: 'absent', n: absent });
  const attended = meetings.filter(m => m.attendance[member.id] === 'present').slice(0, 2);
  if (member.loan > 0 && attended.length >= 2 && attended.every(m => !m.entries[member.id]?.fields.repayment)) {
    flags.push({ kind: 'noRepay', n: attended.length });
  }
  const last = attended[0]?.entries[member.id];
  if (attended.length && (!last || (last.fields.savings || 0) < rulesOf(group).fixedSavings)) {
    flags.push({ kind: 'lowSavings', n: last?.fields.savings || 0 });
  }
  return flags;
}

export function groupFlags(group, meetings) {
  return group.members.flatMap(m => memberFlags(m, group, meetings).map(f => ({ ...f, memberId: m.id })));
}

const daysBetween = (a, b) => Math.round((new Date(b) - new Date(a)) / 86400000);

/**
 * The five Panchasutra norms of DAY-NRLM, checked against the books:
 * regular meetings, regular savings, internal lending, timely repayment, up-to-date books.
 */
export function groupHealth(group, meetings, today = new Date().toISOString().slice(0, 10)) {
  const corpus = group.members.reduce((s, m) => s + m.savings, 0);
  const lent = group.members.reduce((s, m) => s + m.loan, 0);
  const borrowersNow = group.members.filter(m => m.loan > 0).length;
  const last = meetings[0];
  const checks = [];

  const gap = last ? daysBetween(last.date, today) : null;
  checks.push({ key: 'meetings', ok: gap !== null && gap <= 35, value: gap });

  const present = last ? group.members.filter(m => last.attendance[m.id] === 'present') : [];
  const saved = present.filter(m => (last.entries[m.id]?.fields.savings || 0) >= rulesOf(group).fixedSavings).length;
  checks.push({ key: 'savings', ok: !!present.length && saved / present.length >= 0.9, value: [saved, present.length] });

  checks.push({ key: 'lending', ok: lent > 0, value: [lent, corpus] });

  const borrowers = present.filter(m => m.loan > 0 || last.entries[m.id]?.fields.repayment);
  const repaid = borrowers.filter(m => last.entries[m.id]?.fields.repayment).length;
  checks.push({ key: 'repayment', ok: !!last && (!borrowers.length || repaid / borrowers.length >= 0.8), value: [repaid, borrowers.length] });

  const booksOk = !!last && verifyChain(last) && last.cashCounted === expectedCount(last);
  checks.push({ key: 'books', ok: booksOk, value: last ? last.date : null });

  return { score: checks.filter(c => c.ok).length, checks, corpus, lent, borrowers: borrowersNow, meetings: meetings.length };
}
