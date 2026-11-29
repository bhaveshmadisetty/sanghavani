import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { sha256 } from '../public/sha256.js';
import { newMeeting, preview, commitEntry, correctEntry, verifyChain, totals, closeMeeting, toCSV, summaryText, finalSeal } from '../public/ledger.js';
import { readback } from '../public/i18n.js';
import { SEED_GROUPS } from '../public/data.js';

test('sha256 matches Node crypto, including Tamil text and multi-block input', () => {
  for (const s of ['', 'abc', 'லட்சுமி சேமிப்பு நூறு', 'x'.repeat(1000)]) {
    assert.equal(sha256(s), createHash('sha256').update(s, 'utf8').digest('hex'));
  }
});

test('a confirmed correction replaces the member’s collection and keeps both seals verifiable', () => {
  const mt = newMeeting(SEED_GROUPS[0]);
  commitEntry(mt, 't1', { savings: 500, repayment: 500 });
  commitEntry(mt, 't3', { savings: 100 });
  correctEntry(mt, 't1', { savings: 2000 });
  assert.equal(totals(mt).total, 2100);
  assert.equal(totals(mt).repayment, 0);
  assert.equal(verifyChain(mt), true);
  mt.chain[0].previousEntry.fields.savings = 501;
  assert.equal(verifyChain(mt), false);
});

const group = () => structuredClone(SEED_GROUPS[0]);

test('preview computes balances and flags overpayment', () => {
  const m = group().members[0];   // savings 2400, loan 5000
  assert.deepEqual(preview(m, { savings: 100, repayment: 500 }), { savings: 2500, loan: 4500, loanBefore: 5000, overpaid: false });
  assert.equal(preview(m, { repayment: 6000 }).overpaid, true);
  assert.equal(preview(m, { repayment: 6000 }).loan, 0);
});

test('seal chain detects a changed amount', () => {
  const g = group();
  const mt = newMeeting(g, '2026-11-29');
  commitEntry(mt, 't1', { savings: 100, repayment: 500 }, 'a');
  commitEntry(mt, 't3', { savings: 100, repayment: 1000, interest: 80 }, 'b');
  assert.equal(verifyChain(mt), true);
  const before = finalSeal(mt);
  mt.entries.t1.fields.repayment = 50;   // someone edits the record later
  assert.equal(verifyChain(mt), false);
  mt.entries.t1.fields.repayment = 500;
  assert.equal(finalSeal(mt), before);
  assert.throws(() => commitEntry(mt, 't1', { savings: 1 }), /already/);
});

test('totals, close and exports', () => {
  const g = group();
  const mt = newMeeting(g, '2026-11-29');
  mt.attendance = { t1: 'present', t2: 'absent', t3: 'present' };
  commitEntry(mt, 't1', { savings: 100, repayment: 500 });
  commitEntry(mt, 't3', { savings: 100, repayment: 1000, interest: 80, fine: 0 });
  assert.deepEqual(totals(mt), { savings: 200, repayment: 1500, interest: 80, fine: 0, total: 1780 });
  const after = closeMeeting(g, mt);
  assert.equal(after.members[0].savings, 2500);
  assert.equal(after.members[0].loan, 4500);
  assert.equal(after.members[1].savings, g.members[1].savings);
  const csv = toCSV(g, mt).trim().split('\n');
  assert.equal(csv.length, 1 + g.members.length);
  assert.match(csv[1], /^2026-11-29,Thamarai .*,Lakshmi,present,100,500,0,0,2500,4500,[0-9a-f]{16}$/);
  const text = summaryText(g, mt);
  assert.match(text, /மீனா: absent/);
  assert.match(text, /Total collected: ₹1,780/);
  assert.match(text, /Meeting seal: [0-9A-F]{4}-[0-9A-F]{4}/);
});

test('read-back speaks only what was heard, with new balances', () => {
  const m = group().members[0];
  const fields = { savings: 100, repayment: 500 };
  const r = readback('ta', m.native, fields, preview(m, fields));
  assert.match(r.say, /சேமிப்பு 100 ரூபாய், மொத்த சேமிப்பு 2500/);
  assert.match(r.say, /மீதி கடன் 4500/);
  assert.match(r.say, /சரியா\?$/);
  assert.match(r.gloss, /Loan repayment 500 rupees, loan remaining 4500 rupees/);
  assert.doesNotMatch(r.say, /வட்டி/);
  const h = readback('hi', 'सुनीता', { savings: 100 }, preview(m, { savings: 100 }), { assumed: true });
  assert.match(h.say, /रजिस्टर के क्रम/);
});
import { cashBreakdown, expectedCount } from '../public/ledger.js';

test('cash reconciliation survives revisions and legacy cash-only records', () => {
  const g = group();
  const mt = newMeeting(g);
  mt.openingCash = 1200;
  commitEntry(mt, 't1', {savings:300, repayment:700, digital:700});
  assert.equal(expectedCount(mt), 1500);
  assert.equal(cashBreakdown(mt).collected, 1000);
  mt.cashCounted = 1500;
  assert.throws(() => correctEntry(mt,'t1',{savings:100, digital:101}));
  assert.equal(mt.cashCounted, 1500);
  assert.ok(verifyChain(mt));
  correctEntry(mt, 't1', {savings:200, repayment:700, digital:500});
  assert.equal(mt.cashCounted, null);
  assert.equal(expectedCount(mt), 1600);
  mt.countScope = 'receipts';
  assert.equal(expectedCount(mt), 400);
  assert.ok(verifyChain(mt));
  mt.entries.t1.fields.digital++;
  assert.equal(verifyChain(mt), false);
});
