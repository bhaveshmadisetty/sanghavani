// Hindi, said the way a member or leader actually talks at a meeting, not the way the demo script
// says it. Every line must either book exactly the right thing or book nothing.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseEntry, parseAttendance, parseAmount, asksRepeat, rollCallAnswer } from '../public/parser.js';
import { parseOutsideLoans } from '../public/debt.js';
import { SEED_GROUPS } from '../public/data.js';

const ujala = SEED_GROUPS.find(g => g.id === 'ujala');
const members = ujala.members;
const id = name => members.find(m => m.name === name).id;
const entry = text => parseEntry(text, { members, lang: 'hi' });
const all = status => Object.fromEntries(members.map(m => [m.id, status]));

test('attendance said many ways', () => {
  const absentShabana = { ...all('present'), [id('Shabana')]: 'absent' };
  const cases = [
    ['सब आ गए', all('present')],
    ['सब लोग आ गए हैं', all('present')],
    ['सभी हाज़िर हैं', all('present')],
    ['सब आ गई, शबाना नहीं आई', absentShabana],
    ['शबाना को छोड़कर सब आए हैं', absentShabana],
    ['शबाना के अलावा सब आ गए', absentShabana],
    ['शबाना नहीं आई बाकी सब आ गए', absentShabana],
  ];
  for (const [text, want] of cases) assert.deepEqual(parseAttendance(text, { members }), want, text);
});

test('yes and no, the way people say them', () => {
  for (const t of ['हाँ', 'हां', 'हाँ जी', 'जी हाँ', 'हाँ सही है', 'सही है', 'ठीक है', 'हाँ ठीक है', 'बिल्कुल', 'बिलकुल सही', 'ओके', 'हाँ, सही है, सही है, यस'])
    assert.equal(entry(t).confirm, 'yes', t);
  for (const t of ['नहीं', 'ना', 'नहीं जी', 'गलत है', 'नहीं, गलत है', 'नहीं आई'])
    assert.equal(entry(t).confirm, 'no', t);
});

test('roll call answered with a word, not yes or no', () => {
  for (const t of ['आई है', 'हाज़िर', 'हाजिर है', 'आ गई', 'उपस्थित']) assert.equal(rollCallAnswer(t), 'present', t);
  for (const t of ['नहीं आई', 'छुट्टी पर है', 'गैरहाज़िर', 'अनुपस्थित']) assert.equal(rollCallAnswer(t), 'absent', t);
  assert.equal(rollCallAnswer('साबित कागज़'), null);
});

test('savings and loan entries in natural Hindi', () => {
  const cases = [
    ['सौ रुपये बचत', { savings: 100 }],
    ['बचत सौ, किस्त पांच सौ', { savings: 100, repayment: 500 }],
    ['पचास रुपये जमा किए', { savings: 50 }],
    ['दो सौ बचत और तीन सौ किस्त', { savings: 200, repayment: 300 }],
    ['बचत 100 और लोन का 500', { savings: 100, repayment: 500 }],
    ['डेढ़ सौ बचत', { savings: 150 }],
    ['ढाई सौ बचत', { savings: 250 }],
    ['साढ़े तीन सौ किस्त', { repayment: 350 }],
    ['हज़ार रुपये बचत', { savings: 1000 }],
    ['बचत एक हजार पांच सौ', { savings: 1500 }],
    ['पंद्रह सौ किस्त', { repayment: 1500 }],
    ['ब्याज चालीस रुपये', { interest: 40 }],
    ['जुर्माना दस रुपये', { fine: 10 }],
    ['मेरी बचत सौ है और किस्त दो सौ', { savings: 100, repayment: 200 }],
    ['सौ बचत, ब्याज चालीस, किस्त पांच सौ', { savings: 100, interest: 40, repayment: 500 }],
    ['सौ रुपये बचत और लोन कुछ नहीं', { savings: 100, repayment: 0 }],
    ['आज सौ रुपये और लोन नहीं', { savings: 100, repayment: 0 }],
  ];
  for (const [text, want] of cases) assert.deepEqual(entry(text).fields, want, text);
  assert.equal(entry('सुनीता की बचत सौ').memberId, id('Sunita'));
  assert.ok(entry('हमेशा जैसा').usual);
  assert.ok(entry('पिछली बार जितना').usual);
});

test('the cash count', () => {
  for (const [t, v] of [['डिब्बे में 2500 हैं', 2500], ['पच्चीस सौ', 2500], ['ढाई हज़ार', 2500], ['कुल दो हजार चार सौ रुपये', 2400]])
    assert.equal(parseAmount(t, 'hi'), v, t);
});

test('asking to hear it again', () => {
  for (const t of ['क्या बोला', 'फिर से बोलो', 'दोबारा बताइए', 'समझ नहीं आया', 'सुनाई नहीं दिया', 'एक बार और बोलिए', 'ज़रा फिर से बताओ', 'रिपीट करो', 'फिर से'])
    assert.ok(asksRepeat(t), t);
  for (const t of ['सौ रुपये बचत', 'हाँ', 'सब आ गए']) assert.equal(asksRepeat(t), false, t);
});

test('Karz Kavach in Hindi, any order', () => {
  const cases = [
    ['बंधन से चालीस हज़ार लिया, हर हफ्ते पांच सौ देती हूँ', ['बंधन', 40000, 500, 'week']],
    ['हर महीने 1000 देती हूँ, साहूकार से 20000 लिया', ['साहूकार', 20000, 1000, 'month']],
    ['काजल से 20000 लिया, 500 देती हूँ', ['काजल', 20000, 500, 'month']],
  ];
  for (const [text, [lender, principal, instalment, period]] of cases) {
    const [l] = parseOutsideLoans(text, 'hi').loans;
    assert.deepEqual([l.lender, l.principal, l.instalment, l.period], [lender, principal, instalment, period], text);
  }
});
