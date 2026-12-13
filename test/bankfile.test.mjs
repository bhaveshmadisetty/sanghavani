import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bankFile, bankFileSummary } from '../public/bankfile.js';
import { answerQuestion } from '../public/assistant.js';
import { newMeeting, commitEntry } from '../public/ledger.js';
import { SEED_GROUPS, seedHistory } from '../public/data.js';
import { meetingsOf } from '../public/insights.js';

const TODAY = '2026-12-13';
const ujala = SEED_GROUPS.find(g => g.id === 'ujala');
const seeded = () => meetingsOf(seedHistory(new Date(TODAY)), ujala.id);

test('grades the seeded group and estimates 6x the corpus', () => {
  const f = bankFile(ujala, seeded(), TODAY);
  assert.equal(f.checks.length, 7);
  assert.equal(f.corpus, ujala.members.reduce((s, m) => s + m.savings, 0));
  assert.equal(f.estimate, Math.round(f.corpus * 6 / 1000) * 1000);
  assert.equal(f.checks.find(c => c.key === 'books').status, 'green');
  assert.equal(f.checks.find(c => c.key === 'age').status, 'amber');   // only weeks of records so far
  assert.equal(f.ready, false);
});

test('the estimate is capped and follows the group rules', () => {
  const rich = { ...ujala, members: ujala.members.map(m => ({ ...m, savings: 50000 })) };
  assert.equal(bankFile(rich, seeded(), TODAY).estimate, 400000);
  const custom = { ...ujala, rules: { corpusMultiple: 4, firstLoanCap: 100000 } };
  const f = bankFile(custom, seeded(), TODAY);
  assert.equal(f.estimate, Math.min(Math.round(f.corpus * 4 / 1000) * 1000, 100000));
});

test('six months of regular, fully paid, sealed meetings make the group ready', () => {
  const g = { ...ujala, members: ujala.members.map(m => ({ ...m, loan: 1000, savings: 2000 })) };
  const ms = [];
  for (let k = 0; k < 15; k++) {   // fortnightly for 28 weeks
    const date = new Date(Date.parse(TODAY) - k * 14 * 864e5).toISOString().slice(0, 10);
    const m = newMeeting(g, date);
    g.members.forEach((mem, i) => { m.attendance[mem.id] = 'present'; commitEntry(m, mem.id, { savings: 100, repayment: 100 }, `${date}T10:0${i}:00.000Z`); });
    m.cashCounted = g.members.length * 200; m.closed = true;
    ms.push(m);
  }
  const f = bankFile(g, ms, TODAY);
  assert.deepEqual(f.checks.filter(c => c.status !== 'green').map(c => c.key), []);
  assert.equal(f.ready, true);
  assert.match(bankFileSummary(f, 'en').say, /ready to apply/);
});

test('a broken seal turns the books check red', () => {
  const ms = seeded();
  Object.values(ms[0].entries)[0].fields.savings += 1;
  assert.equal(bankFile(ujala, ms, TODAY).checks.find(c => c.key === 'books').status, 'red');
});

test('"bank se kitna loan milega?" is answered from the bank file', () => {
  const a = answerQuestion('bank se kitna loan milega?', { group: ujala, meetings: seeded(), today: TODAY });
  assert.equal(a.intent, 'bank');
  assert.match(a.say, /बैंक फ़ाइल/);
  assert.match(a.gloss, /Estimated first bank loan/);
  // A loan question about a member still gets her own answer.
  assert.equal(answerQuestion('Sunita ko kitna loan mil sakta hai', { group: ujala, meetings: seeded(), today: TODAY }).intent, 'eligible');
});
