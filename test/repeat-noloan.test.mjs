// "Say it again" must repeat the last prompt in every meeting language, and "100, no loan" must book
// 100 savings with a zero repayment, never a 100 repayment. Both came from a live Telugu meeting.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseEntry, parseAmount, asksRepeat } from '../public/parser.js';

const members = [{ id: 'n', name: 'Nivedhya' }, { id: 's', name: 'Sithara' }];
const parse = (text, lang) => parseEntry(text, { members, lang });

test('"no loan" is a zero repayment and leaves the amount for savings', () => {
  const cases = [
    ['ఈరోజు ₹100 అండ్ లోన్ ఏం లేదు', 'te'],
    ['ఈరోజు ₹100 అండ్ లోన్ సున్నా', 'te'],
    ['आज 100 और लोन कुछ नहीं', 'hi'],
    ['100 rupees and no loan', 'en'],
    ['இன்று 100 லோன் இல்லை', 'ta'],
    ['ಇವತ್ತು 100 ಸಾಲ ಏನೂ ಇಲ್ಲ', 'kn'],
    ['ഇന്ന് 100 ലോൺ ഒന്നും ഇല്ല', 'ml'],
  ];
  for (const [text, lang] of cases) {
    const r = parse(text, lang);
    assert.deepEqual(r.fields, { savings: 100, repayment: 0 }, text);
    assert.equal(r.confirm, null, `${text}: "no loan" is not a rejection`);
    assert.equal(r.assumed, true, `${text}: an unlabelled amount is read back for confirmation`);
  }
});

test('labelled amounts and corrections are unchanged', () => {
  assert.deepEqual(parse('savings 100 loan 50', 'en').fields, { savings: 100, repayment: 50 });
  assert.deepEqual(parse('100 savings 50 loan', 'en').fields, { savings: 100, repayment: 50 });
  assert.deepEqual(parse('సితార పొదుపు ₹500 అండ్ లోన్ ₹10.', 'te').fields, { savings: 500, repayment: 10 });
  const no = parse('no, loan 50', 'en');
  assert.deepEqual([no.fields, no.confirm], [{ repayment: 50 }, 'no']);
  assert.deepEqual(parse('loan nil, savings 200', 'en').fields, { repayment: 0, savings: 200 });
});

test('asking to hear the prompt again is recognised in every script', () => {
  for (const text of ['ఇంకోసారి రిపీట్ చేయండి.', 'ఇంకొకసారి మీతో వింతి చెప్పండి.', 'మళ్ళీ చెప్పండి', 'ಮತ್ತೊಮ್ಮೆ ಹೇಳಿ',
    'ഒന്നുകൂടി പറയൂ', 'மறுபடி சொல்லுங்க', 'फिर से बोलिए', 'repeat please', 'আবার বলুন', 'पुन्हा सांगा',
    'ફરીથી બોલો', 'ਦੁਬਾਰਾ ਦੱਸੋ', 'ପୁଣି ଥରେ କୁହନ୍ତୁ', 'دوبارہ بتائیں', 'फेरि भन्नुहोस्']) {
    assert.ok(asksRepeat(text), text);
  }
  assert.equal(asksRepeat('సేవింగ్స్ 100'), false);
  assert.equal(asksRepeat('Nivedhya savings 100'), false);
});

test('Telugu "no savings this time" / "not paying" books ₹0 for that column, not a missing amount', () => {
  const te = text => parseEntry(text, { members, lang: 'te' }).fields;
  assert.deepEqual(te('ఈసారి సేవింగ్స్ ఏమీ లేవు. లోన్ రీపేమెంట్ వచ్చి 200 రూపీస్ వేస్తున్నాను.'), { savings: 0, repayment: 200 });
  assert.deepEqual(te('నేను 5000 లోన్ కట్టేస్తున్నాను, సేవింగ్స్ ఏం కట్టట్లేదు.'), { repayment: 5000, savings: 0 });
  assert.deepEqual(te('పొదుపు వంద, అప్పు కట్టలేదు'), { savings: 100, repayment: 0 });
  assert.deepEqual(te('సేవింగ్స్ 100 అప్పు 500'), { savings: 100, repayment: 500 });
});

test('"one" used as "a / about" ("ఒక 3500", "ఒక లోన్", "ஒரு 500") is not the number 1', () => {
  const te = text => parseEntry(text, { members, lang: 'te' });
  for (const [text, want] of [
    ['పొదుపు వచ్చి 100 రూపాయలు, లోన్ వచ్చి ఒక లోన్ పే రీపేమెంట్ వచ్చి 3500 చేస్తున్నారు.', { savings: 100, repayment: 3500 }],
    ['పొదుపు వచ్చి 200, లోన్ వచ్చి ఒక 3500.', { savings: 200, repayment: 3500 }],
    ['పొదుపు ఒక వెయ్యి', { savings: 1000 }],
  ]) {
    const r = te(text);
    assert.deepEqual(r.fields, want, text);
    assert.deepEqual(r.leftover, [], `${text}: nothing left over to ask about`);
  }
  assert.deepEqual(parseEntry('बचत पांच सौ एक', { members, lang: 'hi' }).fields, { savings: 501 });
  assert.deepEqual(parseEntry('சேமிப்பு ஒரு 500', { members, lang: 'ta' }).fields, { savings: 500 });
  assert.equal(parseAmount('డబ్బాలో ఒక 2500 ఉన్నాయి', 'te'), 2500);
});

test('English money words in Telugu script, with "ఒక" before the amount', () => {
  assert.deepEqual(parseEntry('సేవింగ్స్ 350, లోన్ రీపేమెంట్ 3500, ఇంట్రెస్ట్ ఒక 50 రూపీస్ పడుతుంది.', { members, lang: 'te' }).fields, { savings: 350, repayment: 3500, interest: 50 });
  const r = parseEntry('సరే, ఇంట్రెస్ట్ ఒక ఇంట్రెస్ట్ ₹50.', { members, lang: 'te' });
  assert.deepEqual([r.fields, r.confirm, r.assumed], [{ interest: 50 }, 'yes', false]);
});
