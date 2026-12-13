// Bugs found by the finale-day QA pass, kept fixed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { answerQuestion } from '../public/assistant.js';
import { parseOutsideLoans, loanCost } from '../public/debt.js';
import { parseEntry } from '../public/parser.js';
import { SEED_GROUPS, seedHistory } from '../public/data.js';
import { meetingsOf } from '../public/insights.js';

const ujala = SEED_GROUPS.find(g => g.id === 'ujala');
const meetings = meetingsOf(seedHistory(), 'ujala');

test('a group-wide question after a member question is about the group, a "why?" stays on the member', () => {
  const previous = answerQuestion('Rekha ko kitna loan mil sakta hai?', { group: ujala, meetings, lang: 'en' });
  assert.match(answerQuestion('who has not repaid?', { group: ujala, meetings, lang: 'en', previous }).say, /Pooja/);
  assert.doesNotMatch(answerQuestion('how much was collected last meeting?', { group: ujala, meetings, lang: 'en', previous }).say, /Rekha/);
  assert.match(answerQuestion('why?', { group: ujala, meetings, lang: 'en', previous }).say, /Rekha/);
});

test('no bank-loan estimate before any meeting is sealed', () => {
  const a = answerQuestion('bank se kitna loan milega?', { group: ujala, meetings: [], lang: 'hi' });
  assert.doesNotMatch(a.say, /\d{4,}/);
});

test('"one" before a unit of time is one year / month / week, not an article', () => {
  assert.equal(parseOutsideLoans('Bandhan se 30 hazaar, hafte 600, ek saal', 'hi').loans[0].tenureMonths, 12);
  assert.equal(parseOutsideLoans('బంధన్ 20000, వారానికి 500, ఒక సంవత్సరం', 'te').loans[0].tenureMonths, 12);
  assert.deepEqual(parseEntry('లోన్ వచ్చి ఒక 3500', { members: [], lang: 'te' }).fields, { repayment: 3500 });
});

test('the interest word belongs to the amount it touches', () => {
  const [a] = parseOutsideLoans('Moneylender 3000, 300 interest a month', 'en').loans;
  assert.deepEqual([a.principal, a.interest, loanCost(a).yearlyRate], [3000, 300, 120]);
  const [b] = parseOutsideLoans('moneylender 10000 interest 3 percent a month', 'en').loans;
  assert.deepEqual([b.principal, b.ratePct, loanCost(b).yearlyRate], [10000, 3, 36]);
});

test('meeting speech found by QA: "दो" as give, corrections, Telugu hundreds and polite words, attendance lists', async () => {
  const { parseAttendance } = await import('../public/parser.js');
  const U = ujala.members, G = SEED_GROUPS.find(g => g.id === 'godavari').members;
  const hi = t => parseEntry(t, { members: U, lang: 'hi' }), te = t => parseEntry(t, { members: G, lang: 'te' });
  assert.deepEqual([hi('हाँ ठीक है, लिख दो').fields, hi('हाँ ठीक है, लिख दो').confirm], [{}, 'yes']);
  assert.deepEqual(hi('बचत दो सौ').fields, { savings: 200 });
  assert.deepEqual(hi('पांच सौ दो').fields, { savings: 502 });
  assert.deepEqual(hi('सौ नहीं दो सौ').fields, { savings: 200 });
  assert.deepEqual(hi('बचत सौ नहीं दो सौ').fields, { savings: 200 });
  assert.deepEqual(te('పొదుపు నూట యాభై').fields, { savings: 150 });
  assert.deepEqual(te('సుజాత పొదుపు వంద లోన్ ఐదువందలు').fields, { savings: 100, repayment: 500 });
  assert.deepEqual(['అవునండి', 'కరెక్ట్', 'ఔను', 'లేదండి'].map(t => te(t).confirm), ['yes', 'yes', 'yes', 'no']);
  const id = n => U.find(m => m.name === n).id;
  const a = parseAttendance('सुनीता और रेखा आई हैं, गीता पूजा शबाना नहीं आईं', { members: U });
  assert.deepEqual(['Sunita', 'Rekha', 'Geeta', 'Pooja', 'Shabana'].map(n => a[id(n)]), ['present', 'present', 'absent', 'absent', 'absent']);
  assert.equal(parseAttendance('सब आए हैं सिवाय रेखा के', { members: U })[id('Rekha')], 'absent');
  assert.equal(parseAttendance('అందరూ వచ్చారు, పద్మావతి లేరు', { members: G })[G.find(m => m.name === 'Padmavathi').id], 'absent');
});
