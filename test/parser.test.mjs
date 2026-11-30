import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseEntry, parseAttendance, parseAmount, needsPaymentClarification, asksExpectedCash, asksRepeat, tokenize, readNumber, formatINR } from '../public/parser.js';
import { SEED_GROUPS, DEMO_SCRIPTS } from '../public/data.js';
import { isQuestion } from '../public/assistant.js';
import { toTanglish } from '../public/translit.js';

const ta = SEED_GROUPS.find(g => g.id === 'thamarai').members;
const hi = SEED_GROUPS.find(g => g.id === 'ujala').members;
const num = (text, lang = 'ta') => readNumber(tokenize(text), 0, lang)?.value;

test('distinguishes promised payments and expected-cash questions from actual collections', () => {
  for (const t of ['हां कुमारी का तो अभी बचत कुछ नहीं है मैं अभी आईएस 1000 डालने वाला हूं और लोन कुछ नहीं नहीं करवाना है', 'I will pay 1000', 'நாளை கட்டுவேன்']) assert.ok(needsPaymentClarification(t));
  assert.equal(needsPaymentClarification('आज बचत 1000 जमा किए'), false);
  for (const t of ['हां पर मतलब कितना होना चाहिए', 'Should it be 1000?', 'எவ்வளவு இருக்க வேண்டும்']) assert.ok(asksExpectedCash(t));
  assert.equal(asksExpectedCash('डिब्बे में 2970'), false);
  for (const [lang, zero] of [['hi','शून्य'], ['ta','பூஜ்ஜியம்'], ['en','zero']]) assert.equal(parseEntry(zero, { lang }).fields.savings, 0);
});

test('Tamil and English roll calls match across scripts and skip unmatched or ambiguous names', () => {
  const members = ['Kumari', 'Naveen', 'Rekha', 'Kavitha'].map(name => ({ id: name, name }));
  assert.deepEqual(parseAttendance('குமாரி நவீன் ரேகா கவிதா', { members }), Object.fromEntries(members.map(m => [m.id, 'present'])));
  assert.deepEqual(parseAttendance('அமுதா மற்றும் ரேகா', { members }), { Rekha: 'present' });
  assert.deepEqual(parseAttendance('Amudha', { members }), {});
  const native = [{ id: 'r', name: 'ரேகா' }, { id: 'n', name: 'नवीन' }];
  assert.deepEqual(parseAttendance('Rekha and Naveen', { members: native }), { r: 'present', n: 'present' });
  assert.deepEqual(parseAttendance('ரேகா', { members: [...members, { id: 'other', name: 'Rega' }] }), {});
});

test('Hindi attendance matches registered names across scripts without inventing members', () => {
  const members = ['Kumari', 'Nagina', 'Naveen', 'Rekha'].map(name => ({ id: name, name }));
  assert.deepEqual(parseAttendance('कुमारी आई है नगीना', { members }), { Kumari: 'present', Nagina: 'present' });
  assert.deepEqual(parseAttendance('कुमारी नवीन और रेखा', { members }), { Kumari: 'present', Naveen: 'present', Rekha: 'present' });
  assert.deepEqual(parseAttendance('कुमारी आई है नगीना', { members: hi }), {});
  assert.deepEqual(parseAttendance('कुमारी नवीन और रेखा', { members: hi }), { u2: 'present' });
  assert.deepEqual(parseAttendance('रेखा', { members: [{ id: 'r', name: 'R', native: 'रेखा' }] }), { r: 'present' });
});

test('Tamil spoken numbers, script and romanised', () => {
  assert.equal(num('நூறு'), 100);
  assert.equal(num('ஐநூறு'), 500);
  assert.equal(num('நூற்றி ஐம்பது'), 150);
  assert.equal(num('ஆயிரத்து ஐநூறு'), 1500);
  assert.equal(num('இரண்டாயிரத்து ஐநூற்றி நாற்பது'), 2540);
  assert.equal(num('rendu aayiram ainooru'), 2500);
  assert.equal(num('irunootri aimbathu'), 250);
  assert.equal(num('anju nooru'), 500);
  assert.equal(num('pathaayiram'), 10000);
  assert.equal(num('rendu latcham'), 200000);
});

test('Hindi spoken numbers including fractions', () => {
  assert.equal(num('सौ', 'hi'), 100);
  assert.equal(num('पांच सौ', 'hi'), 500);
  assert.equal(num('साढ़े तीन सौ', 'hi'), 350);
  assert.equal(num('डेढ़ हज़ार', 'hi'), 1500);
  assert.equal(num('dhai hazaar', 'hi'), 2500);
  assert.equal(num('sava do hazaar', 'hi'), 2250);
  assert.equal(num('paune paanch sau', 'hi'), 475);
  assert.equal(num('दो हज़ार नौ सौ सत्तर', 'hi'), 2970);
});

test('digits, Indian grouping, script digits and English', () => {
  assert.equal(num('1,500'), 1500);
  assert.equal(num('1,00,000'), 100000);
  assert.equal(num('₹500'), 500);
  assert.equal(num('௫௦௦'), 500);
  assert.equal(num('५००', 'hi'), 500);
  assert.equal(num('5k'), 5000);
  assert.equal(num('two thousand five hundred'), 2500);
  assert.equal(num('one hundred and fifty'), 150);
});

test('separate amounts are not glued together', () => {
  const r = parseEntry('100 500', { members: ta });
  assert.deepEqual(r.fields, { savings: 100, repayment: 500 });
  assert.equal(r.assumed, true);
});

test('entry: keyword before or after the amount, mixed scripts', () => {
  assert.deepEqual(parseEntry('Lakshmi savings nooru, loan 500', { members: ta }).fields, { savings: 100, repayment: 500 });
  assert.deepEqual(parseEntry('நூறு ரூபாய் சேமிப்பு, ஆயிரத்து ஐநூறு கடன்', { members: ta }).fields, { savings: 100, repayment: 1500 });
  assert.deepEqual(parseEntry('Selvi savings 100, loan thavanai ஆயிரம், வட்டி 80', { members: ta }).fields,
    { savings: 100, repayment: 1000, interest: 80 });
  assert.deepEqual(parseEntry('पूजा बचत 100, किस्त 500, जुर्माना 10', { members: hi, lang: 'hi' }).fields,
    { savings: 100, repayment: 500, fine: 10 });
});

test('entry: member names in any script and common spellings', () => {
  assert.equal(parseEntry('லட்சுமி சேமிப்பு நூறு', { members: ta }).memberId, 't1');
  assert.equal(parseEntry('Letchumi semippu 100', { members: ta }).memberId, 't1');
  assert.equal(parseEntry('லட்சுமிக்கு கடன் 500', { members: ta }).memberId, 't1');
  assert.equal(parseEntry('Kavita savings 100', { members: ta }).memberId, 't4');
  assert.equal(parseEntry('सुनीता जी बचत सौ', { members: hi, lang: 'hi' }).memberId, 'u1');
});

test('confirmations and corrections', () => {
  assert.equal(parseEntry('சரி', { members: ta }).confirm, 'yes');
  assert.equal(parseEntry('हाँ सही है', { members: hi, lang: 'hi' }).confirm, 'yes');
  const c = parseEntry('இல்லை, சேமிப்பு நூறு', { members: ta });
  assert.equal(c.confirm, 'no');
  assert.deepEqual(c.fields, { savings: 100 });
  assert.equal(parseEntry('सुनीता जी बचत सौ', { members: hi, lang: 'hi' }).confirm, null, '"ji" is not a yes');
});

test('attendance: all present with exceptions, roll call, absent words', () => {
  assert.deepEqual(parseAttendance('எல்லாரும் வந்தாச்சு, மீனா மட்டும் வரல', { members: ta }),
    { t1: 'present', t2: 'absent', t3: 'present', t4: 'present', t5: 'present' });
  assert.deepEqual(parseAttendance('सब आ गई, शबाना नहीं आई', { members: hi }),
    { u1: 'present', u2: 'present', u3: 'present', u4: 'present', u5: 'absent' });
  assert.deepEqual(parseAttendance('Lakshmi Meena absent', { members: ta }), { t1: 'present', t2: 'absent' });
});

test('cash count and rupee formatting', () => {
  assert.equal(parseAmount('பெட்டியில் இரண்டாயிரத்து ஐநூற்றி நாற்பது ரூபாய்'), 2540);
  assert.equal(parseAmount('பெட்டியில் இரண்டாயிரத்து ஐநூற்றி தொண்ணூறு ரூபாய்'), 2590);
  assert.equal(parseAmount('box la 3,450 irukku'), 3450);
  assert.equal(parseAmount('nothing here'), null);
  assert.equal(formatINR(1234567), '₹12,34,567');
  assert.equal(formatINR(450), '₹450');
});

test('every demo-script line parses into something the flow can use', () => {
  for (const [gid, script] of Object.entries(DEMO_SCRIPTS)) {
    const g = SEED_GROUPS.find(x => x.id === gid);
    for (const { text } of script) {
      const r = parseEntry(text, { members: g.members, lang: g.lang });
      const att = parseAttendance(text, { members: g.members });
      const useful = Object.keys(r.fields).length || r.confirm || r.usual || isQuestion(text) || Object.keys(att).length || parseAmount(text, g.lang) !== null;
      assert.ok(useful, `${gid}: "${text}" yields nothing`);
    }
  }
});

test('"same as usual" in Tamil, Hindi and English', () => {
  assert.equal(parseEntry('லட்சுமி, வழக்கம் போல', { members: ta }).usual, true);
  assert.equal(parseEntry('लक्ष्मी हमेशा जैसा', { members: hi, lang: 'hi' }).usual, true);
  assert.equal(parseEntry('same as usual', { members: ta }).usual, true);
  assert.equal(parseEntry('savings 100', { members: ta }).usual, false);
});

test('Tamil shown as Tanglish, the way people type it', () => {
  assert.equal(toTanglish('லட்சுமி சேமிப்பு நூறு, கடன் ஐநூறு'), 'latchumi semippu nooru, kadan ainooru');
  assert.equal(toTanglish('எல்லாரும் வந்தாச்சு, மீனா மட்டும் வரல'), 'ellaarum vandhaachu, meenaa mattum varala');
  assert.equal(toTanglish('வணக்கம். கூட்டம் தொடங்குகிறது.'), 'vanakkam. koottam thodangugiradhu.');
  assert.equal(toTanglish('இரண்டாயிரத்து ஐநூற்றி தொண்ணூறு ரூபாய்'), 'irandaayirathu ainootri thonnooru roopaay');
  assert.equal(toTanglish('Selvi savings 100, ₹500'), 'Selvi savings 100, ₹500');
});

test('reads Hindi amounts with commas, a stray minus sign and no category word', () => {
  const a = parseEntry('मेरा तो बचत है इस महीने का -10,000 और लोन तो कुछ भी नहीं ले रहा हूँ।', { members: hi, lang: 'hi' });
  assert.equal(a.fields.savings, 10000);
  const b = parseEntry('मेरा रकम है 10,000।', { members: hi, lang: 'hi' });
  assert.deepEqual(b.fields, { savings: 10000 });
  assert.equal(b.assumed, true);   // read back for her to confirm
});

test('Hindi loanwords name the category, and "what did you ask?" is a repeat request', () => {
  const r = parseEntry('हाँ तो मैं आज सेविंग्स में 2000 डालने वाला हूँ और रीपेमेंट तो कुछ नहीं है। हाँ रीपेमेंट 100 का कर दूँगा और इंटरेस्ट तो 50 पे करूँगा।', { lang: 'hi' });
  assert.deepEqual(r.fields, { savings: 2000, repayment: 100, interest: 50 });
  assert.equal(r.assumed, false);
  for (const t of ['क्या चीज़? आपने क्या पूछा मेरे से?', 'sorry, what did you say?', 'மறுபடி சொல்லுங்க', 'kya bola aapne']) assert.ok(asksRepeat(t), t);
  for (const t of ['बचत सौ', 'Lakshmi savings 100', 'repeatedly 100']) assert.equal(asksRepeat(t), false, t);
});

test('ledger chat explains why a member can or cannot borrow, and follows up on the last member', async () => {
  const { answerQuestion } = await import('../public/assistant.js');
  const g = SEED_GROUPS.find(x => x.id === 'ujala');
  const first = answerQuestion('गीता को कितना कर्जा मिल सकता है?', { group: g });
  assert.equal(first.intent, 'eligible');
  const why = answerQuestion('क्यों नहीं ले सकती है?', { group: g, previous: { memberId: first.memberId, intent: first.intent } });
  assert.match(why.say, /गीता/);
  assert.match(why.say, /3500/);
  assert.match(why.say, /6000/);
  assert.equal(answerQuestion('शबाना क्यों नहीं आई?', { group: g }).intent, 'why');
});
