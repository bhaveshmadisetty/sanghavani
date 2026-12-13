import { MEETING, FIELD_LABEL as SOUTH_FIELDS } from './lines-south.js';
// What the app says aloud, per meeting language. Each line also has an English
// gloss shown on screen so a judge or an NGO staffer can follow a Tamil meeting.
// Amounts are spoken as plain digits: every supported voice reads them natively.

const FIELD_LABEL = {
  ta: { savings: 'சேமிப்பு', repayment: 'கடன் தவணை', interest: 'வட்டி', fine: 'அபராதம்' },
  hi: { savings: 'बचत', repayment: 'कर्ज़ किस्त', interest: 'ब्याज', fine: 'जुर्माना' },
  en: { savings: 'Savings', repayment: 'Loan repayment', interest: 'Interest', fine: 'Fine' }
};
Object.assign(FIELD_LABEL, SOUTH_FIELDS);
const RS = { ta: 'ரூபாய்', hi: 'रुपये', en: 'rupees' };

const LINES = {
  ta: {
    whichMember: () => 'யாருடைய பதிவை மாற்ற வேண்டும்? உறுப்பினரின் பெயரையும் சரியான தொகையையும் சொல்லுங்கள்.',
    markedAbsent: n => `${n} இன்று வரவில்லை என்று பதிவு செய்தேன்.`,
    memberAbsent: n => `${n} வராதவர் என்று பதிவாகியுள்ளது. வந்த உறுப்பினரின் பெயரைச் சொல்லுங்கள்.`,
    askCorrection: n => `${n} பதிவில் எந்தத் தொகையை மாற்ற வேண்டும்?`,
    review: () => 'அனைவரின் பதிவுகளையும் எண்ணிய பணத்தையும் சரிபாருங்கள். மாற்ற வேண்டுமெனில் உறுப்பினரின் பெயரைச் சொல்லுங்கள் அல்லது தொடுங்கள். அனைத்தும் சரி என்றால் ஆம் என்று சொல்லி கூட்டத்தை முடிக்கவும்.',
    fixRepayment: (n, loan) => `${n}: மீதிக் கடன் ${loan} ரூபாய். அதைவிட அதிக தவணையை பதிவு செய்ய முடியாது. இன்று செலுத்திய சரியான தொகையைச் சொல்லுங்கள்.`,
    revision: () => 'இது இன்றைய முந்தைய பதிவை மாற்றும்.',
    oneMember: () => 'எந்த உறுப்பினரின் பதிவு? ஒருவரைத் தேர்ந்தெடுத்து அவருடைய தொகையை மட்டும் சொல்லுங்கள்.',
    clarifyPayment: () => 'சேமிப்பு எவ்வளவு, தவணை எவ்வளவு என்று சொல்லுங்கள். உதாரணம்: “சேமிப்பு நூறு, தவணை ஐநூறு”.',
    split: (d,c) => `டிஜிட்டல் ${d} ரூபாய், ரொக்கம் ${c} ரூபாய். சரியா?`,
    boxExpected: n => `தொடக்க இருப்பையும் இன்றைய ரொக்கத்தையும் சேர்த்து பெட்டியில் ${n} ரூபாய் இருக்க வேண்டும். எண்ணிச் சொல்லுங்கள்.`,
    cashReceipts: n => `இன்று பெற்ற ரொக்கம் மட்டும் ${n} ரூபாய். அதை எண்ணிச் சொல்லுங்கள்.`,
    actualPayment: () => 'இன்று உண்மையாகச் செலுத்திய தொகையை மட்டும் சொல்லுங்கள். எதுவும் செலுத்தவில்லை என்றால் “பூஜ்ஜியம்” என்று சொல்லுங்கள்.',
    expectedCash: total => `இன்றைய பதிவுகளின்படி வசூல் ${total} ரூபாய். இன்று வசூலித்த பணத்தை எண்ணித் தொகையைச் சொல்லுங்கள்.`,
    rollCall: (name, explain) => (explain ? 'கேட்ட பெயர்கள் குழுப் பட்டியலில் பொருந்தவில்லை. ' : '') + `${name} வந்திருக்கிறாரா? ஆம் அல்லது இல்லை என்று சொல்லுங்கள்.`,
    attendance: () => 'வணக்கம். கூட்டம் தொடங்குகிறது. யார் யார் வந்திருக்கிறார்கள்?',
    attendanceBack: (present, absent) => absent.length
      ? `வந்தவர்கள்: ${present.join(', ') || 'யாரும் இல்லை'}. வராதவர்கள்: ${absent.join(', ')}. சரியா?`
      : `எல்லா ${present.length} பேரும் வந்திருக்கிறார்கள். சரியா?`,
    ask: name => `${name}, உங்கள் சேமிப்பு, கடன் தவணை சொல்லுங்கள்.`,
    savingsBack: (amt, after) => `சேமிப்பு ${amt} ${RS.ta}, மொத்த சேமிப்பு ${after} ${RS.ta}`,
    loanBack: (amt, after) => `கடன் தவணை ${amt} ${RS.ta}, மீதி கடன் ${after} ${RS.ta}`,
    otherBack: (label, amt) => `${label} ${amt} ${RS.ta}`,
    assumed: () => 'எந்தத் தொகை எதற்கு என்று சொல்லவில்லை, பதிவேட்டு வரிசையில் எடுத்தேன்.',
    confirm: () => 'சரியா?',
    saved: name => `${name} பதிவு ஆனது.`,
    notHeard: () => 'தொகை கேட்கவில்லை. மீண்டும் மெதுவாகச் சொல்லுங்கள்.',
    sayAgain: () => 'சரி, மீண்டும் சொல்லுங்கள்.',
    yesOrNo: () => 'சரி அல்லது இல்லை என்று சொல்லுங்கள்.',
    close: total => `எல்லா பதிவும் முடிந்தது. இன்று மொத்த வசூல் ${total} ${RS.ta}. பெட்டியில் உள்ள பணத்தை எண்ணிச் சொல்லுங்கள்.`,
    cashMatch: () => 'பணம் சரியாக உள்ளது. கூட்டம் முடிந்தது. நன்றி.',
    cashShort: d => `${d} ${RS.ta} குறைவாக உள்ளது. தயவுசெய்து மீண்டும் எண்ணுங்கள்.`,
    cashExtra: d => `${d} ${RS.ta} அதிகமாக உள்ளது. தயவுசெய்து மீண்டும் எண்ணுங்கள்.`,
    unusualSavings: (t, s) => `கவனிக்கவும்: வழக்கமாக சேமிப்பு ${t} ${RS.ta}, இன்று ${s}.`,
    interestMissing: d => `வட்டி ${d} ${RS.ta} சொல்லவில்லை.`,
    savingsMissing: d => `சேமிப்பு ${d} ${RS.ta} சொல்லவில்லை.`,
    usualUsed: () => "வழக்கமான தொகை எடுத்தேன்.",
    aiUsed: () => "AI புரிந்துகொண்டது, சரிபாருங்கள்.",
    reminders: n => `இன்று ${n} நினைவூட்டல்கள் உள்ளன, திரையில் பாருங்கள்.`,
    overpaid: (amt, loan) => `கவனிக்கவும்: தவணை ${amt}, ஆனால் மீதி கடன் ${loan} மட்டுமே.`
  },
  hi: {
    whichMember: () => 'किस सदस्य की एंट्री बदलनी है? नाम और सही रकम बताइए।',
    markedAbsent: n => `${n} को आज अनुपस्थित दर्ज किया।`,
    memberAbsent: n => `${n} अनुपस्थित दर्ज हैं। उपस्थित सदस्य का नाम बताइए।`,
    askCorrection: n => `${n} की एंट्री में कौन सी रकम बदलनी है?`,
    review: () => 'सभी सदस्यों की एंट्री और गिनी हुई नकदी देख लें। बदलाव के लिए सदस्य का नाम बोलें या उस पर टैप करें। सब सही है तो बैठक बंद करने के लिए हाँ कहें।',
    fixRepayment: (n, loan) => `${n} का बकाया कर्ज़ ${loan} रुपये है। इससे ज़्यादा किस्त दर्ज नहीं हो सकती। आज सच में कितनी बचत और किस्त जमा हुई, फिर बताइए।`,
    revision: () => 'इससे आज की पिछली एंट्री बदल जाएगी।',
    oneMember: () => 'किस सदस्य की एंट्री है? एक सदस्य चुनें और उनकी रकम फिर से बताएं।',
    clarifyPayment: () => 'बचत कितनी और किस्त कितनी, बताइए। जैसे: “बचत सौ, किस्त पाँच सौ”।',
    split: (d,c) => `डिजिटल ${d} रुपये, नकद ${c} रुपये। सही है?`,
    boxExpected: n => `पहले की नकदी और आज की नकद जमा मिलाकर डिब्बे में ${n} रुपये होने चाहिए। गिनकर बताएं।`,
    cashReceipts: n => `आज की नकद जमा ${n} रुपये होनी चाहिए। सिर्फ आज मिली नकदी गिनें।`,
    actualPayment: () => 'आज आपने सच में कितने रुपये जमा किए? अगर अभी कुछ नहीं दिया है, तो “शून्य” कहें।',
    expectedCash: total => `आज की दर्ज रकम के हिसाब से ${total} रुपये होने चाहिए। आज जमा हुए पैसे गिनकर रकम बताइए।`,
    rollCall: (name, explain) => (explain ? 'बोले गए नाम समूह की सूची से नहीं मिले। ' : '') + `क्या ${name} आई हैं? हाँ या नहीं कहें।`,
    attendance: () => 'नमस्ते। बैठक शुरू हो रही है। कौन कौन आया है?',
    attendanceBack: (present, absent) => absent.length
      ? `उपस्थित: ${present.join(', ') || 'कोई नहीं'}। अनुपस्थित: ${absent.join(', ')}। सही है?`
      : `सभी ${present.length} सदस्य आई हैं। सही है?`,
    ask: name => `${name}, अपनी बचत और किस्त बताइए।`,
    savingsBack: (amt, after) => `बचत ${amt} ${RS.hi}, कुल बचत ${after} ${RS.hi}`,
    loanBack: (amt, after) => `किस्त ${amt} ${RS.hi}, बाकी कर्ज़ ${after} ${RS.hi}`,
    otherBack: (label, amt) => `${label} ${amt} ${RS.hi}`,
    assumed: () => 'किस रकम का क्या है यह नहीं बताया, रजिस्टर के क्रम में लिया है।',
    confirm: () => 'सही है?',
    saved: name => `${name} का हिसाब दर्ज हुआ।`,
    notHeard: () => 'रकम सुनाई नहीं दी। धीरे से फिर बोलिए।',
    sayAgain: () => 'ठीक है, फिर से बोलिए।',
    yesOrNo: () => 'हाँ या नहीं बोलिए।',
    close: total => `सबका हिसाब हो गया। आज कुल जमा ${total} ${RS.hi}। डिब्बे के पैसे गिनकर बताइए।`,
    cashMatch: () => 'पैसे पूरे हैं। बैठक समाप्त। धन्यवाद।',
    cashShort: d => `${d} ${RS.hi} कम हैं। कृपया फिर से गिनिए।`,
    cashExtra: d => `${d} ${RS.hi} ज़्यादा हैं। कृपया फिर से गिनिए।`,
    unusualSavings: (t, s) => `ध्यान दें: आम तौर पर बचत ${t} ${RS.hi} होती है, आज ${s}।`,
    interestMissing: d => `ब्याज ${d} ${RS.hi} नहीं बताया।`,
    savingsMissing: d => `बचत ${d} ${RS.hi} नहीं बताई।`,
    usualUsed: () => "हमेशा वाली रकम ली है।",
    aiUsed: () => "AI ने समझा है, जाँच लीजिए।",
    reminders: n => `आज ${n} याद दिलाने वाली बातें हैं, स्क्रीन पर देखिए।`,
    overpaid: (amt, loan) => `ध्यान दें: किस्त ${amt} है, पर बाकी कर्ज़ सिर्फ़ ${loan} है।`
  },
  en: {
    whichMember: () => 'Whose entry should change? Say the member’s name and corrected amount.',
    markedAbsent: n => `Marked ${n} absent today.`,
    memberAbsent: n => `${n} is marked absent. Please name a present member.`,
    askCorrection: n => `Which amount should change in ${n}’s entry?`,
    review: () => 'Check everyone’s entries and the counted cash. Say or tap a member’s name to make a correction. If everything is correct, say yes to close the meeting.',
    fixRepayment: (n, loan) => `${n} has ${loan} rupees outstanding. The repayment exceeds that balance. Say the savings and repayment actually paid today.`,
    revision: () => 'This replaces today’s previous entry.',
    oneMember: () => 'Whose entry is this? Select one member and restate their payment.',
    clarifyPayment: () => 'Please say how much is savings and how much is loan repayment. For example: “savings 100, repayment 500”.',
    split: (d,c) => `Digital payment ${d} rupees, cash ${c} rupees. Correct?`,
    boxExpected: n => `Including opening cash and today’s cash receipts, the box should hold ${n} rupees. Count the whole box.`,
    cashReceipts: n => `Count only today’s cash receipts. The expected amount is ${n} rupees.`,
    actualPayment: () => 'How much did you actually pay today? Say zero if you haven’t paid anything yet.',
    expectedCash: total => `Today’s confirmed entries total ${total} rupees. Count the money collected today and say the amount.`,
    rollCall: (name, explain) => (explain ? 'I could not match those names to this group. ' : '') + `Is ${name} present? Say yes or no.`,
    attendance: () => 'Welcome. The meeting is starting. Who is present?',
    attendanceBack: (present, absent) => absent.length
      ? `Present: ${present.join(', ') || 'nobody'}. Absent: ${absent.join(', ')}. Correct?`
      : `All ${present.length} members present. Correct?`,
    ask: name => `${name}, please say your savings and loan repayment.`,
    savingsBack: (amt, after) => `Savings ${amt} rupees, total savings ${after} rupees`,
    loanBack: (amt, after) => `Loan repayment ${amt} rupees, loan remaining ${after} rupees`,
    otherBack: (label, amt) => `${label} ${amt} rupees`,
    assumed: () => 'You did not say which amount is which, so I used the register order.',
    confirm: () => 'Correct?',
    saved: name => `${name} recorded.`,
    notHeard: () => 'I did not hear an amount. Please say it again slowly.',
    sayAgain: () => 'Okay, please say it again.',
    yesOrNo: () => 'Please say yes or no.',
    close: total => `All entries are done. Total collected today is ${total} rupees. Please count the cash box and say the amount.`,
    cashMatch: () => 'The cash matches. The meeting is closed. Thank you.',
    cashShort: d => `The box is ${d} rupees short. Please count again.`,
    cashExtra: d => `The box has ${d} rupees extra. Please count again.`,
    unusualSavings: (t, s) => `Note: usual savings are ${t} rupees; today ${s}.`,
    interestMissing: d => `Interest of ${d} rupees is due but was not said.`,
    savingsMissing: d => `Savings of ${d} rupees were not said.`,
    usualUsed: () => "I used her usual amounts.",
    aiUsed: () => "Understood by AI, please check.",
    reminders: n => `There are ${n} reminders today; see the screen.`,
    overpaid: (amt, loan) => `Note: repayment is ${amt}, but only ${loan} is outstanding.`
  }
};
Object.assign(LINES, MEETING);   // Kannada, Telugu, Malayalam

export function fieldLabel(lang, field) { return (FIELD_LABEL[lang] || FIELD_LABEL.en)[field]; }

/** Returns { say, gloss }: the line in the meeting language and its English gloss. */
export function line(lang, key, ...args) {
  const say = (LINES[lang] || LINES.en)[key](...args);
  const gloss = lang === 'en' ? '' : LINES.en[key](...args);
  return { say, gloss, translate: !LINES[lang] };
}

/** The read-back for one member's entry, built from the fields actually heard. */
export function readback(lang, name, fields, after, { assumed = false, notes = [] } = {}) {
  if (!LINES[lang]) return { ...readback('en', name, fields, after, { assumed, notes }), translate: true };
  const parts = [], gloss = [];
  const push = (key, ...args) => { parts.push(LINES[lang][key](...args)); gloss.push(LINES.en[key](...args)); };
  if ('savings' in fields) push('savingsBack', fields.savings, after.savings);
  if ('repayment' in fields) push('loanBack', fields.repayment, after.loan);
  for (const f of ['interest', 'fine']) if (f in fields) {
    parts.push(LINES[lang].otherBack(fieldLabel(lang, f), fields[f]));
    gloss.push(LINES.en.otherBack(fieldLabel('en', f), fields[f]));
  }
  let say = `${name}: ${parts.join('. ')}.`;
  let en = `${name}: ${gloss.join('. ')}.`;
  if (assumed) { say += ' ' + LINES[lang].assumed(); en += ' ' + LINES.en.assumed(); }
  for (const n of notes) { say += " " + LINES[lang][n.key](...(n.args || [])); en += " " + LINES.en[n.key](...(n.args || [])); }
  if (after.overpaid) { say += ' ' + LINES[lang].overpaid(fields.repayment, after.loanBefore); en += ' ' + LINES.en.overpaid(fields.repayment, after.loanBefore); }
  say += ' ' + LINES[lang].confirm();
  en += ' ' + LINES.en.confirm();
  return { say, gloss: lang === 'en' ? '' : en };
}

