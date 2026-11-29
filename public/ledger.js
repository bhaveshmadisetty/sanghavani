// Meeting ledger: balances, totals, the tamper-evident seal chain and exports.
import { sha256 } from './sha256.js';
import { FIELDS, formatINR } from './parser.js';

export function newMeeting(group, date = new Date().toISOString().slice(0, 10)) {
  return { id: `${group.id}-${date}-${Date.now().toString(36)}`, groupId: group.id, lang: group.lang, date,
    attendance: {}, entries: {}, chain: [], cashCounted: null, closed: false };
}

/** Balances after applying an entry, without changing anything. */
export function preview(member, fields) {
  const savings = member.savings + (fields.savings || 0);
  const repay = fields.repayment || 0;
  return { savings, loan: Math.max(0, member.loan - repay), loanBefore: member.loan, overpaid: repay > member.loan };
}

const GENESIS = '0'.repeat(64);

function sealInput(prev, meeting, memberId, fields, at) {
  const parts = [prev, meeting.groupId, meeting.date, memberId, ...FIELDS.map(f => fields[f] || 0), at];
  if (fields.digital) parts.push('digital', fields.digital);
  return parts.join('|');
}

/**
 * Confirm an entry. Each seal hashes the previous seal, so changing any earlier
 * amount afterwards changes every later seal and the final one read out to the group.
 */
export function commitEntry(meeting, memberId, fields, at = new Date().toISOString()) {
  if (meeting.closed) throw new Error('This meeting is closed.');
  if (meeting.entries[memberId]) throw new Error('This member already has a confirmed entry in this meeting.');
  return appendEntry(meeting, memberId, fields, at);
}

export function correctEntry(meeting, memberId, fields, at = new Date().toISOString()) {
  if (meeting.closed || !meeting.entries[memberId] || !verifyChain(meeting)) throw new Error('This entry cannot be revised.');
  validatePayment(fields);
  const old = meeting.chain.findLast(link => link.memberId === memberId);
  old.previousEntry = meeting.entries[memberId];
  meeting.cashCounted = null;
  return appendEntry(meeting, memberId, fields, at);
}

function appendEntry(meeting, memberId, fields, at) {
  validatePayment(fields);
  const prev = meeting.chain.length ? meeting.chain[meeting.chain.length - 1].seal : GENESIS;
  const clean = Object.fromEntries(FIELDS.filter(f => fields[f] > 0).map(f => [f, Math.round(fields[f])]));
  if (fields.digital) clean.digital = fields.digital;
  const seal = sha256(sealInput(prev, meeting, memberId, clean, at));
  meeting.entries[memberId] = { fields: clean, at, seal };
  meeting.chain.push({ memberId, seal });
  return seal;
}

export function verifyChain(meeting) {
  let prev = GENESIS;
  const latest = new Set();
  for (const { memberId, seal, previousEntry } of meeting.chain) {
    if (latest.has(memberId)) return false;
    if (!previousEntry) latest.add(memberId);
    const e = previousEntry || meeting.entries[memberId];
    if (!e || sha256(sealInput(prev, meeting, memberId, e.fields, e.at)) !== seal) return false;
    prev = seal;
  }
  return latest.size === Object.keys(meeting.entries).length && meeting.chain.every(link => latest.has(link.memberId));
}

export function finalSeal(meeting) {
  return meeting.chain.length ? meeting.chain[meeting.chain.length - 1].seal : GENESIS;
}
export const shortSeal = seal => seal.slice(0, 4).toUpperCase() + '-' + seal.slice(4, 8).toUpperCase();

export function totals(meeting) {
  const t = Object.fromEntries(FIELDS.map(f => [f, 0]));
  for (const e of Object.values(meeting.entries)) for (const f of FIELDS) t[f] += e.fields[f] || 0;
  t.total = FIELDS.reduce((s, f) => s + t[f], 0);
  return t;
}

export const paymentTotal = fields => FIELDS.reduce((sum, key) => sum + (fields[key] ?? 0), 0);

function validatePayment(fields) {
  if ([...FIELDS, 'digital'].some(key => fields[key] != null && (!Number.isSafeInteger(fields[key]) || fields[key] < 0))
      || (fields.digital || 0) > paymentTotal(fields)) throw new Error('Invalid payment amounts.');
}

export function cashBreakdown(meeting) {
  const collected = totals(meeting).total;
  const digital = Object.values(meeting.entries).reduce((sum, entry) => sum + (entry.fields.digital || 0), 0);
  const opening = meeting.openingCash || 0;
  return { collected, digital, opening, expected: opening + collected - digital };
}

export function expectedCount(meeting) {
  const cash = cashBreakdown(meeting);
  return meeting.countScope === 'receipts' ? cash.expected - cash.opening : cash.expected;
}

/** New member balances once the meeting is closed. */
export function closeMeeting(group, meeting) {
  meeting.closed = true;
  return { ...group, members: group.members.map(m => {
    const e = meeting.entries[m.id];
    if (!e) return m;
    const p = preview(m, e.fields);
    return { ...m, savings: p.savings, loan: p.loan };
  }) };
}

const csvCell = v => /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v);

/** Register-style CSV: one row per member, ready to map onto a bookkeeping system's import. */
export function toCSV(group, meeting) {
  const head = ['date', 'group', 'member', 'attendance', ...FIELDS, 'savings_balance', 'loan_outstanding', 'seal'];
  const split = Object.values(meeting.entries).some(e => e.fields.digital);
  if (split) head.push('digital_paid', 'cash_paid');
  const rows = group.members.map(m => {
    const e = meeting.entries[m.id];
    const p = e ? preview(m, e.fields) : { savings: m.savings, loan: m.loan };
    const row = [meeting.date, group.name, m.name, meeting.attendance[m.id] || 'unmarked',
      ...FIELDS.map(f => e?.fields[f] || 0), p.savings, p.loan, e ? e.seal.slice(0, 16) : ''];
    if (split) row.push(e?.fields.digital || 0, paymentTotal(e?.fields || {}) - (e?.fields.digital || 0));
    return row;
  });
  return [head, ...rows].map(r => r.map(csvCell).join(',')).join('\n') + '\n';
}

/** Plain-text summary for the group's WhatsApp, so every member keeps a copy. */
export function summaryText(group, meeting) {
  const t = totals(meeting);
  const lines = [`*${group.nativeName || group.name}*`, `${group.name} · ${meeting.date}`, ''];
  for (const m of group.members) {
    const e = meeting.entries[m.id];
    if (meeting.attendance[m.id] === 'absent') { lines.push(`${m.native || m.name}: absent`); continue; }
    if (!e) continue;
    const p = preview(m, e.fields);
    const bits = FIELDS.filter(f => e.fields[f]).map(f => `${f} ${formatINR(e.fields[f])}`);
    if (e.fields.digital) bits.push(`paid digitally ${formatINR(e.fields.digital)}`);
    lines.push(`${m.native || m.name}: ${bits.join(', ')} → savings ${formatINR(p.savings)}, loan ${formatINR(p.loan)}`);
  }
  lines.push('', `Total collected: ${formatINR(t.total)}`);
  const cash = cashBreakdown(meeting);
  if (cash.digital || cash.opening) lines.push(`Digital: ${formatINR(cash.digital)} · Opening cash: ${formatINR(cash.opening)} · Expected box: ${formatINR(cash.expected)}`);
  if (meeting.cashCounted !== null) lines.push(`${meeting.countScope === 'receipts' ? 'Today’s cash counted' : 'Cash counted'}: ${formatINR(meeting.cashCounted)}${meeting.cashCounted === expectedCount(meeting) ? ' ✓' : ' ✗'}`);
  lines.push(`Meeting seal: ${shortSeal(finalSeal(meeting))}`, '— recorded by voice with Sanghavani');
  return lines.join('\n');
}
