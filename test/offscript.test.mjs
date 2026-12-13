// Off-script turns: what a first-time user says when nobody has shown her the demo lines.
// The rule is that a turn either books the right rupees or books nothing and asks again.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseEntry, parseAttendance, parseAmount } from '../public/parser.js';
import { answerQuestion } from '../public/assistant.js';
import { SEED_GROUPS } from '../public/data.js';

const thamarai = SEED_GROUPS.find(g => g.id === 'thamarai');
const ujala = SEED_GROUPS.find(g => g.id === 'ujala');
const id = (group, name) => group.members.find(m => m.name === name).id;
const ta = text => parseEntry(text, { members: thamarai.members, lang: 'ta' });
const hi = text => parseEntry(text, { members: ujala.members, lang: 'hi' });
const en = text => parseEntry(text, { members: ujala.members, lang: 'en' });

test('natural sentences book the amounts said, in each language', () => {
  const cases = [
    [hi('Sunita ne sau rupaye jama kiye'), 'Sunita', { savings: 100 }],
    [hi('सुनीता ने दो सौ बचत और पाँच सौ लोन वापस किया'), 'Sunita', { savings: 200, repayment: 500 }],
    [hi('Geeta ne teen sau bachat di aur hazaar vapas kiye'), 'Geeta', { savings: 300, repayment: 1000 }],
    [hi('पूजा पाँच सौ लौटाए'), 'Pooja', { repayment: 500 }],
    [en('Sunita saved 150 and paid back 300'), 'Sunita', { savings: 150, repayment: 300 }],
    [en('Rekha deposit 200, fine 10'), 'Rekha', { savings: 200, fine: 10 }],
    [en('Geeta gave back 2000 on the loan'), 'Geeta', { repayment: 2000 }],
    [ta('Lakshmi hundred rupees savings, two hundred loan repay'), 'Lakshmi', { savings: 100, repayment: 200 }],
    [ta('லட்சுமி சேமிப்பு நூறு, கடன் ஐநூறு'), 'Lakshmi', { savings: 100, repayment: 500 }],
    [ta('Selvi semippu nooru, vatti embathu'), 'Selvi', { savings: 100, interest: 80 }]
  ];
  for (const [r, name, fields] of cases) {
    const group = r.memberId && ujala.members.some(m => m.id === r.memberId) ? ujala : thamarai;
    assert.equal(r.memberId, id(group, name), JSON.stringify(r));
    assert.deepEqual(r.fields, fields, JSON.stringify(r));
    assert.equal(r.request, false);
  }
});

test('asking for a new loan never books a repayment', () => {
  for (const r of [hi('Geeta ko 5000 ka loan chahiye'), hi('गीता को पाँच हज़ार का लोन चाहिए'), en('Rekha needs a loan of 3000'),
    en('Rekha wants 3000 loan'), ta('Meena ku 5000 kadan venum'), ta('மீனாவுக்கு ஐயாயிரம் கடன் வேணும்')]) {
    assert.equal(r.request, true, JSON.stringify(r));
    assert.equal(r.fields.repayment, undefined, JSON.stringify(r));
    assert.equal(r.assumed, false);
  }
  // Savings said in the same breath are still heard; only the loan amount is held back.
  assert.deepEqual(hi('Rekha sau bachat, aur use 2000 loan chahiye').fields, { savings: 100 });
});

test('a loan request is answered with her limit from the books', () => {
  const a = answerQuestion('Geeta ko 5000 ka loan chahiye', { group: ujala, lang: 'hi' });
  assert.equal(a.intent, 'eligible');
  const b = answerQuestion('Rekha needs a loan of 3000', { group: ujala, lang: 'en' });
  assert.match(b.say, /Rekha can take a new loan of up to 2400 rupees/);
});

test('"same as last time" in any language proposes her usual entry', () => {
  for (const r of [hi('Sunita ne pichli baar jitna hi diya'), hi('पिछली बार जैसा'), en('same as last time'), en('Rekha last time amount'),
    ta('போன தடவை மாதிரி'), ta('pona thadava maadhiri')]) assert.equal(r.usual, true, JSON.stringify(r));
});

test('absence said during the payment round is recognised, "no" alone is not absence', () => {
  for (const r of [en('Rekha is absent today'), en('Rekha did not come'), hi('Rekha aayi nahi'), hi('रेखा नहीं आई'), ta('மீனா வரல'), ta('Meena leave varala')]) {
    assert.equal(r.absent, true, JSON.stringify(r));
    assert.deepEqual(r.fields, {});
  }
  assert.equal(hi('नहीं').absent, false);
  assert.equal(en('no, savings 200').absent, false);
});

test('chatter and unrelated questions book nothing', () => {
  for (const r of [en('what is the weather'), en('hello how are you'), hi('chai piyoge'), ta('வணக்கம்'), en('wait a minute')]) {
    assert.deepEqual(r.fields, {}, JSON.stringify(r));
    assert.equal(r.usual, false);
  }
});

test('amounts said in a mix of digits, words and lakh/hazaar forms', () => {
  assert.equal(hi('Sunita bachat dedh hazaar').fields.savings, 1500);
  assert.equal(hi('Geeta kisht saadhe teen sau').fields.repayment, 350);
  assert.equal(en('Rekha savings 1,500').fields.savings, 1500);
  assert.equal(en('Rekha savings 2k').fields.savings, 2000);
  assert.equal(ta('Kavitha kadan rendaayiram').fields.repayment, 2000);
});

test('Chrome-style transcripts: digits, ₹, रुपए and mixed scripts', () => {
  const cases = [
    [hi('सुनीता 100 बचत 500 किस्त'), { savings: 100, repayment: 500 }],
    [hi('बचत ₹100 किस्त ₹500'), { savings: 100, repayment: 500 }],
    [hi('बचत 5 सौ'), { savings: 500 }],
    [hi('किस्त 1.5 हजार'), { repayment: 1500 }],
    [hi('हां तो बचत सौ है और लोन का पांच सौ'), { savings: 100, repayment: 500 }],
    [hi('सेविंग 100 और लोन 500'), { savings: 100, repayment: 500 }],
    [ta('சேமிப்புக்கு 100 கடனுக்கு 500'), { savings: 100, repayment: 500 }],
    [ta('சேமிப்பு நூறு, கடன் ஆயிரத்து ஐநூறு'), { savings: 100, repayment: 1500 }],
    [en('Rs. 100 savings, Rs. 500 loan'), { savings: 100, repayment: 500 }],
    [en('saving is 100 and installment is 500'), { savings: 100, repayment: 500 }]
  ];
  for (const [r, fields] of cases) assert.deepEqual(r.fields, fields, JSON.stringify(r));
});

test('spoken Tamil number forms used when counting cash', () => {
  for (const [t, v] of [['ரெண்டாயிரத்து ஐநூத்தி நாப்பது', 2540], ['ஐநூத்தி அம்பது', 550], ['ஆயிரத்து நூத்தி இருவது', 1120], ['ainoothi naappathu', 540]]) {
    assert.equal(parseAmount(t, 'ta'), v, t);
  }
});

test('"everyone except Meena" marks only the named members absent, in each language', () => {
  const absent = (text, group) => Object.entries(parseAttendance(text, { members: group.members }))
    .filter(([, s]) => s === 'absent').map(([mid]) => group.members.find(m => m.id === mid).name);
  assert.deepEqual(absent('everyone is present except Meena', thamarai), ['Meena']);
  assert.deepEqual(absent('everyone except Meena and Selvi', thamarai), ['Meena', 'Selvi']);
  assert.deepEqual(absent('மீனா தவிர எல்லாரும் வந்தாச்சு', thamarai), ['Meena']);
  assert.deepEqual(absent('सब आए हैं शबाना के सिवाय', ujala), ['Shabana']);
  assert.deepEqual(absent('sab aaye Shabana ko chhodkar', ujala), ['Shabana']);
});
