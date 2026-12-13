import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseOutsideLoans, debtCheck, debtSummary, instalmentRate, loanCost } from '../public/debt.js';
import { SEED_GROUPS } from '../public/data.js';

const thamarai = SEED_GROUPS.find(g => g.id === 'thamarai');
const ujala = SEED_GROUPS.find(g => g.id === 'ujala');
const fathima = thamarai.members.find(m => m.name === 'Fathima');   // savings 2600, no loan: group can lend 5200
const rekha = ujala.members.find(m => m.name === 'Rekha');           // savings 1200, no loan: group can lend 2400

test('Tamil: a microfinance loan and a moneylender, with the period word between amounts', () => {
  const p = parseOutsideLoans('Asirvad la 30 ஆயிரம், வாரம் 600 கட்டணும். வட்டிக்காரன் கிட்ட 10 ஆயிரம், மாசம் 500 வட்டி', 'ta');
  assert.equal(p.loans.length, 2);
  assert.deepEqual([p.loans[0].kind, p.loans[0].principal, p.loans[0].instalment, p.loans[0].period], ['mfi', 30000, 600, 'week']);
  assert.deepEqual([p.loans[1].kind, p.loans[1].principal, p.loans[1].interest, p.loans[1].period], ['moneylender', 10000, 500, 'month']);
  const c = debtCheck(p, fathima, thamarai);
  assert.equal(c.monthlyOut, 2600 + 500);
  assert.equal(c.loans[1].cost.yearlyRate, 60);
  assert.equal(c.loans[0].cost.yearlyRate, null);          // no tenure said: the rate is not guessed
  assert.ok(c.reasons.includes('needTenure'));
  // The group can lend 5200 of the 10000 at 12% instead of 60%: 5200 x 48% / 12 = 208 a month.
  assert.deepEqual([c.swap.amount, c.swap.full, c.swap.saving], [5200, false, 208]);
  assert.equal(c.signal, 'amber');
});

test('Hindi: tenure in years, "5 rupaye sekda" rates and income', () => {
  const p = parseOutsideLoans('Bandhan se 40 hazaar, hafte ka 500, do saal ke liye. Sahukar se 5000, 5 rupaye sekda mahina. Kamai 8000 mahina', 'hi');
  assert.equal(p.income, 8000);
  const [mfi, sahukar] = p.loans;
  assert.deepEqual([mfi.principal, mfi.instalment, mfi.period, mfi.tenureMonths], [40000, 500, 'week', 24]);
  assert.deepEqual([sahukar.principal, sahukar.ratePct, sahukar.ratePeriod], [5000, 5, 'month']);
  const c = debtCheck(p, rekha, ujala);
  assert.equal(c.loans[1].cost.yearlyRate, 60);
  assert.ok(c.loans[0].cost.yearlyRate > 25 && c.loans[0].cost.yearlyRate < 30, String(c.loans[0].cost.yearlyRate));
  assert.equal(c.signal, 'amber');
  assert.match(debtSummary(c, 'hi').say, /साहूकार का कर्ज़ आपको साल में लगभग 60 प्रतिशत/);
});

test('red only on many lenders or repayments above half her income', () => {
  const many = debtCheck(parseOutsideLoans('Bandhan 20000, 500 weekly. Ujjivan 15000, 400 weekly. Spandana 10000, 300 weekly', 'en'), rekha, ujala);
  assert.equal(many.lenders, 3);
  assert.equal(many.signal, 'red');
  assert.ok(many.reasons.includes('manyLenders'));
  const heavy = debtCheck(parseOutsideLoans('Bandhan 40000, 1000 weekly. Income 6000 a month', 'en'), rekha, ujala);
  assert.equal(heavy.signal, 'red');
  assert.ok(heavy.reasons.includes('overHalfIncome'));
  const ok = debtCheck(parseOutsideLoans('bank 20000, 1000 monthly for 2 years. income 15000 a month', 'en'), rekha, ujala);
  assert.equal(ok.signal, 'green');
  assert.equal(ok.swap, null);
});

test('instalment rates match the loan formula', () => {
  // 25,000 repaid as 24 monthly instalments of 1,200 is about 14% a year.
  assert.equal(Math.round(instalmentRate(25000, 1200, 24, 12)), 14);
  assert.equal(instalmentRate(12000, 1000, 12, 12), 0);
  assert.equal(instalmentRate(12000, 900, 12, 12), null);   // pays back less than she borrowed: not a loan formula
  assert.equal(loanCost({ instalment: 600, period: 'week' }).monthly, 2600);
});

test('speech with no loan in it gives no loans', () => {
  for (const t of ['', 'no loans outside', 'कोई कर्ज़ नहीं', 'வெளியே கடன் இல்லை']) assert.equal(parseOutsideLoans(t, 'hi').loans.length, 0, t);
});

test('any word order: a named person as lender, a payment with no period, a misheard tenure', () => {
  const said = [
    'हमने 20,000 लेके रखा है काजल से और 500 दे रहे हैं 100 साल के लिए।',
    '500 देती हूँ, काजल से 20000 लिया',
    'काजल से 20000 लिया, 500 देती हूँ',
  ];
  for (const text of said) {
    const [loan] = parseOutsideLoans(text, 'hi').loans;
    assert.deepEqual([loan.lender, loan.principal, loan.instalment, loan.period, loan.periodAssumed], ['काजल', 20000, 500, 'month', true], text);
    assert.equal(loan.tenureMonths, null, `${text}: "100 years" is not believed`);
    assert.equal(debtCheck(parseOutsideLoans(text, 'hi'), rekha, ujala).monthlyOut, 500, text);
  }
  const en = parseOutsideLoans('I took 20000 from Kajal and pay 500 every month for 2 years', 'en').loans[0];
  assert.deepEqual([en.lender, en.principal, en.instalment, en.period, en.tenureMonths], ['kajal', 20000, 500, 'month', 24]);
  // ₹500 a month for 2 years cannot repay ₹20,000: it is interest, 30% a year.
  assert.equal(loanCost(en).yearlyRate, 30);
});

test('no payment heard: no colour is given, and she is asked what she pays', () => {
  const c = debtCheck(parseOutsideLoans('काजल से 20000 लिया', 'hi'), rekha, ujala);
  assert.equal(c.signal, 'incomplete');
  assert.ok(c.reasons.includes('needInstalment'));
  assert.match(debtSummary(c, 'hi').say, /कितना और कितने समय पर/);
  assert.match(debtSummary(c, 'te').say, /ఎంత/);
});
