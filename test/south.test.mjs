// Kannada, Telugu and Malayalam work key-free: numbers, keywords, names, every spoken line.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseEntry, parseAttendance, parseAmount, findMember } from '../public/parser.js';
import { line, readback } from '../public/i18n.js';
import { MEETING, ANSWERS, PASSBOOK, DEBT, BANK } from '../public/lines-south.js';
import { answerQuestion } from '../public/assistant.js';
import { passbookLine } from '../public/passbook.js';
import { parseOutsideLoans, debtCheck, debtSummary } from '../public/debt.js';
import { bankFile, bankFileSummary } from '../public/bankfile.js';
import { SEED_GROUPS, seedHistory } from '../public/data.js';
import { meetingsOf } from '../public/insights.js';
import { newMeeting, commitEntry } from '../public/ledger.js';
import { NATIVE_LANGS } from '../public/languages.js';

const kaveri = SEED_GROUPS.find(g => g.id === 'kaveri');
const fields = (text, lang) => parseEntry(text, { members: kaveri.members, lang }).fields;

test('spoken numbers and payment words in each language', () => {
  const cases = [
    ['kn', 'ಉಳಿತಾಯ ನೂರು, ಸಾಲ ಐನೂರು', { savings: 100, repayment: 500 }],
    ['kn', 'ಉಳಿತಾಯ ನೂರ ಐವತ್ತು ದಂಡ ಹತ್ತು', { savings: 150, fine: 10 }],
    ['kn', 'ಕಂತು ಸಾವಿರದ ಐನೂರು ಬಡ್ಡಿ ಅರವತ್ತು', { repayment: 1500, interest: 60 }],
    ['kn', 'ಕಂತು ಒಂದೂವರೆ ಸಾವಿರ', { repayment: 1500 }],
    ['kn', 'ಉಳಿತಾಯಕ್ಕೆ ನೂರು ಸಾಲಕ್ಕೆ ಐನೂರು', { savings: 100, repayment: 500 }],
    ['kn', 'ulitaaya nooru saala ainooru', { savings: 100, repayment: 500 }],
    ['te', 'పొదుపు వంద, అప్పు ఐదు వందలు', { savings: 100, repayment: 500 }],
    ['te', 'పొదుపు రెండొందలు వాయిదా వెయ్యిన్నర', { savings: 200, repayment: 1500 }],
    ['te', 'పొదుపు ఐదు వందల యాభై జరిమానా పది', { savings: 550, fine: 10 }],
    ['te', 'podupu vanda appu aidondalu', { savings: 100, repayment: 500 }],
    ['ml', 'സമ്പാദ്യം നൂറ്, വായ്പ അഞ്ഞൂറ്', { savings: 100, repayment: 500 }],
    ['ml', 'സമ്പാദ്യം നൂറ്റി അമ്പത് പിഴ പത്ത്', { savings: 150, fine: 10 }],
    ['ml', 'ഗഡു രണ്ടായിരത്തി അഞ്ഞൂറ് പലിശ അമ്പത്', { repayment: 2500, interest: 50 }],
    ['ml', 'sampaadyam nooru vaaypa anjooru', { savings: 100, repayment: 500 }]
  ];
  for (const [lang, text, want] of cases) assert.deepEqual(fields(text, lang), want, `${lang}: ${text}`);
  for (const [lang, text] of [['kn', 'ಡಬ್ಬದಲ್ಲಿ ಎರಡು ಸಾವಿರದ ಐನೂರ ನಲವತ್ತು ರೂಪಾಯಿ'], ['te', 'పెట్టెలో రెండు వేల ఐదు వందల నలభై'], ['ml', 'പെട്ടിയിൽ രണ്ടായിരത്തി അഞ്ഞൂറ്റി നാൽപ്പത് രൂപ']]) {
    assert.equal(parseAmount(text, lang), 2540, text);
  }
});

test('yes, no, "same as usual", loan requests and absence', () => {
  const r = (t, l) => parseEntry(t, { members: kaveri.members, lang: l });
  for (const [l, y, n] of [['kn', 'ಹೌದು', 'ಇಲ್ಲ'], ['te', 'అవును', 'కాదు'], ['ml', 'ശരി', 'ഇല്ല']]) {
    assert.equal(r(y, l).confirm, 'yes'); assert.equal(r(n, l).confirm, 'no');
  }
  for (const [l, t] of [['kn', 'ಎಂದಿನಂತೆ'], ['kn', 'ಹಿಂದಿನ ಸಲ ಹಾಗೆ'], ['te', 'ఎప్పటిలాగే'], ['te', 'పోయిన సారి లాగే'], ['ml', 'പതിവുപോലെ'], ['ml', 'കഴിഞ്ഞ തവണ പോലെ']]) assert.equal(r(t, l).usual, true, t);
  const ask = r('ಶೋಭಾಗೆ ಐದು ಸಾವಿರ ಸಾಲ ಬೇಕು', 'kn');
  assert.equal(ask.request, true); assert.deepEqual(ask.fields, {});
  assert.equal(r('ಗೌರಮ್ಮ ಬಂದಿಲ್ಲ', 'kn').absent, true);
  const att = parseAttendance('ಎಲ್ಲರೂ ಬಂದಿದ್ದಾರೆ, ಯಶೋದಾ ಬಿಟ್ಟು', { members: kaveri.members });
  assert.deepEqual(Object.entries(att).filter(([, s]) => s === 'absent').map(([id]) => id), ['k5']);
});

test('names said in Kannada, Telugu or Malayalam match a roster typed in English', () => {
  const roster = ['Lakshmamma', 'Gowramma', 'Nagarathna', 'Padma', 'Kavitha', 'Saraswathi', 'Sunitha', 'Sreeja', 'Bindu'].map(n => ({ id: n, name: n }));
  for (const [spoken, name] of [['ಲಕ್ಷ್ಮಮ್ಮ', 'Lakshmamma'], ['ಗೌರಮ್ಮ', 'Gowramma'], ['ನಾಗರತ್ನ', 'Nagarathna'], ['పద్మ', 'Padma'],
    ['కవిత', 'Kavitha'], ['సరస్వతి', 'Saraswathi'], ['സുനിത', 'Sunitha'], ['ശ്രീജ', 'Sreeja'], ['ബിന്ദു', 'Bindu']]) {
    assert.equal(findMember(spoken, roster)?.name, name, spoken);
  }
  assert.equal(findMember('ಲಕ್ಷ್ಮಮ್ಮನವರು', kaveri.members)?.id, 'k1');   // with a respectful ending
});

test('every sentence English has also exists in Kannada, Telugu and Malayalam', () => {
  const englishMeeting = Object.keys(MEETING.kn);
  for (const l of ['te', 'ml']) assert.deepEqual(Object.keys(MEETING[l]).sort(), englishMeeting.sort(), `meeting lines ${l}`);
  for (const key of englishMeeting) for (const l of ['kn', 'te', 'ml']) {
    const out = key === 'attendanceBack' ? line(l, key, ['X'], ['Y']) : line(l, key, 'X', 'Y', 'Z');
    assert.equal(out.translate, false, `${l}.${key} must not need translation`);
    assert.ok(out.say && !/undefined/.test(out.say), `${l}.${key}`);
  }
  for (const set of [ANSWERS, PASSBOOK, DEBT]) for (const l of ['te', 'ml']) assert.deepEqual(Object.keys(set[l]).sort(), Object.keys(set.kn).sort());
  for (const l of ['kn', 'te', 'ml']) assert.equal(typeof BANK[l], 'function');
  assert.deepEqual(NATIVE_LANGS, ['ta', 'hi', 'en', 'kn', 'te', 'ml']);
});

test('read-back, answers, passbook, debt check and bank file speak the meeting language', () => {
  const rb = readback('kn', 'ಲಕ್ಷ್ಮಮ್ಮ', { savings: 100, repayment: 500 }, { savings: 2300, loan: 3500 });
  assert.match(rb.say, /^ಲಕ್ಷ್ಮಮ್ಮ: ಉಳಿತಾಯ 100 ರೂಪಾಯಿ, ಒಟ್ಟು ಉಳಿತಾಯ 2300 ರೂಪಾಯಿ\. ಸಾಲದ ಕಂತು 500 ರೂಪಾಯಿ, ಬಾಕಿ ಸಾಲ 3500 ರೂಪಾಯಿ\. ಸರಿನಾ\?$/);
  assert.match(rb.gloss, /^ಲಕ್ಷ್ಮಮ್ಮ: Savings 100 rupees/);
  const ms = meetingsOf(seedHistory(new Date('2026-12-13')), 'kaveri');
  const a = answerQuestion('ಶೋಭಾ ಸಾಲ ಎಷ್ಟು?', { group: kaveri, meetings: ms, lang: 'kn' });
  assert.match(a.say, /^ಶೋಭಾ: ಉಳಿತಾಯ 2600 ರೂಪಾಯಿ, ಬಾಕಿ ಸಾಲ 6000 ರೂಪಾಯಿ/);
  assert.match(answerQuestion('ಬ್ಯಾಂಕ್ ಸಾಲ ಎಷ್ಟು ಸಿಗುತ್ತದೆ?', { group: kaveri, meetings: ms, lang: 'kn' }).say, /^ಬ್ಯಾಂಕ್ ಫೈಲ್/);
  const m = newMeeting(kaveri, '2026-12-13');
  kaveri.members.forEach(x => { m.attendance[x.id] = 'present'; });
  commitEntry(m, 'k1', { savings: 100, repayment: 500, interest: 40 });
  for (const [l, re] of [['kn', /ಇಂದು ನೀವು ಕಟ್ಟಿದ್ದು/], ['te', /ఈరోజు మీరు కట్టింది/], ['ml', /ഇന്ന് നിങ്ങൾ അടച്ചത്/]]) {
    assert.match(passbookLine(kaveri.members[0], kaveri, m, l).say, re);
  }
  const d = debtCheck(parseOutsideLoans('ಸ್ಪಂದನದಲ್ಲಿ ಮೂವತ್ತು ಸಾವಿರ, ವಾರಕ್ಕೆ 600. ಬಡ್ಡಿ ವ್ಯಾಪಾರಿ ಹತ್ತು ಸಾವಿರ, ತಿಂಗಳಿಗೆ 500 ಬಡ್ಡಿ', 'kn'), kaveri.members[1], kaveri);
  assert.deepEqual(d.loans.map(l => l.kind), ['mfi', 'moneylender']);
  assert.equal(d.loans[1].cost.yearlyRate, 60);
  assert.match(debtSummary(d, 'kn').say, /60 ಶೇಕಡಾ/);
  assert.match(bankFileSummary(bankFile(kaveri, ms, '2026-12-13'), 'kn').say, /^ಬ್ಯಾಂಕ್ ಫೈಲ್/);
});
