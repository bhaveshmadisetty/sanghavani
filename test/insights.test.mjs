import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SEED_GROUPS, seedHistory } from '../public/data.js';
import { dues, dueTotal, loanLimit, meetingsOf, usualEntry, entryChecks, memberFlags, groupFlags, groupHealth, interestDue } from '../public/insights.js';
import { answerQuestion, isQuestion, dontKnow, ledgerContext } from '../public/assistant.js';
import { verifyChain } from '../public/ledger.js';

const today = new Date('2026-11-28T12:00:00Z');
const history = seedHistory(today);
const ta = SEED_GROUPS.find(g => g.id === 'thamarai');
const hi = SEED_GROUPS.find(g => g.id === 'ujala');
const mt = meetingsOf(history, 'thamarai');
const mh = meetingsOf(history, 'ujala');
const byName = (g, n) => g.members.find(m => m.name === n);

test('seeded past meetings are sealed, newest first, with balances before each meeting', () => {
  assert.deepEqual(mt.map(m => m.date), ['2026-11-14', '2026-10-31']);
  assert.ok(mt.every(verifyChain));
  const h = history.find(x => x.groupId === 'thamarai' && x.date === '2026-11-14');
  assert.deepEqual(h.before.find(b => b.id === 't1'), { id: 't1', savings: 2300, loan: 5500 });
});

test('dues, interest and the new-loan limit follow the group rules', () => {
  const lakshmi = byName(ta, 'Lakshmi');
  assert.equal(interestDue(lakshmi, ta), 50);
  assert.deepEqual(dues(lakshmi, ta), { savings: 100, interest: 50 });
  assert.equal(dueTotal(byName(ta, 'Meena'), ta), 100);
  assert.equal(loanLimit(byName(ta, 'Meena'), ta), 3600);
  assert.equal(loanLimit(byName(ta, 'Selvi'), ta), 0);
});

test('"the usual" is her last entry with interest on today\'s loan, or the dues', () => {
  assert.deepEqual(usualEntry(byName(ta, 'Lakshmi'), ta, mt), { savings: 100, repayment: 500, interest: 50 });
  assert.deepEqual(usualEntry(byName(ta, 'Meena'), ta, mt), { savings: 100 });
  const newcomer = { id: 'x', name: 'Anita', savings: 0, loan: 1000 };
  assert.deepEqual(usualEntry(newcomer, ta, mt), { savings: 100, interest: 10 });
});

test('entry checks catch a misheard amount and missing interest', () => {
  const lakshmi = byName(ta, 'Lakshmi');
  assert.deepEqual(entryChecks(lakshmi, ta, mt, { savings: 1000, interest: 50 }), [{ key: 'unusualSavings', args: [100, 1000] }]);
  assert.deepEqual(entryChecks(lakshmi, ta, mt, { savings: 100 }), [{ key: 'interestMissing', args: [50] }]);
  assert.deepEqual(entryChecks(byName(ta, 'Meena'), ta, mt, { savings: 100 }), []);
});

test('reminders: repeated absence, no instalment twice, low savings', () => {
  assert.deepEqual(groupFlags(ta, mt).map(f => `${f.memberId}:${f.kind}`), ['t2:absent', 't3:noRepay', 't5:lowSavings']);
  assert.deepEqual(groupFlags(hi, mh).map(f => `${f.memberId}:${f.kind}`), ['u4:noRepay']);
  assert.deepEqual(memberFlags(byName(ta, 'Lakshmi'), ta, mt), []);
  assert.deepEqual(groupFlags(ta, []), []);
});

test('Panchasutra health check', () => {
  const h = groupHealth(ta, mt, '2026-11-28');
  assert.equal(h.score, 3);
  assert.deepEqual(h.checks.map(c => `${c.key}:${c.ok}`), ['meetings:true', 'savings:false', 'lending:true', 'repayment:false', 'books:true']);
  assert.equal(h.corpus, 11950);
  assert.equal(groupHealth(ta, [], '2026-11-28').score, 1);   // only "lending" holds with no meetings
  assert.equal(groupHealth(ta, mt, '2027-01-28').checks[0].ok, false, 'no meeting for two months');
});

test('ask the ledger in Tamil, Hindi and English', () => {
  const q = (g, ms, text, opts) => answerQuestion(text, { group: g, meetings: ms, today: '2026-11-28', ...opts });
  assert.match(q(ta, mt, 'லட்சுமிக்கு எவ்வளவு கடன்?').say, /5000/);
  assert.equal(q(ta, mt, 'Selvi ku kadan kidaikkuma').intent, 'eligible');
  assert.match(q(ta, mt, 'Meena can get loan?').gloss, /3600/);
  assert.match(q(ta, mt, 'யார் தவணை கட்டல?').say, /செல்வி/);
  assert.match(q(ta, mt, 'குழுவின் மொத்த சேமிப்பு எவ்வளவு').say, /11950/);
  assert.match(q(ta, mt, 'group health score').gloss, /3 out of 5/);
  assert.match(q(hi, mh, 'किसने किस्त नहीं दी').say, /पूजा/);
  assert.match(q(hi, mh, 'पिछली बैठक').say, /2026-11-14/);
  assert.match(q(ta, mt, 'எனக்கு எவ்வளவு கடன் பாக்கி?', { self: byName(ta, 'Selvi') }).say, /செல்வி.*8000/);
  assert.equal(q(ta, mt, 'what is the weather'), null);
  assert.match(dontKnow(hi).say, /सुनीता/);
  assert.equal(isQuestion('லட்சுமி சேமிப்பு நூறு'), false);
  assert.equal(isQuestion('मेरा कितना कर्ज़ है'), true);
  const ctx = JSON.parse(ledgerContext(ta, mt, '2026-11-28'));
  assert.equal(ctx.members.find(m => m.name === 'Selvi').reminders[0], 'noRepay');
});
