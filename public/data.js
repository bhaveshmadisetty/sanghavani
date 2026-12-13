import { newMeeting, commitEntry } from './ledger.js';

// Opening balances as [id, savings, loan]; kept here so the demo data does not depend on a newer ledger.js.
const openingOf = members => members.map(m => [m.id, m.savings, m.loan]);

// Demo groups. Names, places and balances are illustrative, not real people.
// aliases cover the spellings a speech engine or a typist may produce.
export const SEED_GROUPS = [
  {
    id: 'thamarai',
    name: 'Thamarai Magalir Suya Udhavi Kuzhu',
    nativeName: 'தாமரை மகளிர் சுய உதவிக் குழு',
    place: 'Vallam, Thanjavur (demo)',
    lang: 'ta',
    rules: { fixedSavings: 100, interestRate: 1, loanRatio: 2 },
    members: [
      { id: 't1', name: 'Lakshmi', native: 'லட்சுமி', aliases: ['Letchumi', 'Laxmi', 'Latchumi', 'லட்சுமி', 'லக்ஷ்மி', 'லச்சுமி', 'लक्ष्मी'], savings: 2400, loan: 5000 },
      { id: 't2', name: 'Meena', native: 'மீனா', aliases: ['Mina', 'மீனா', 'मीना'], savings: 1800, loan: 0 },
      { id: 't3', name: 'Selvi', native: 'செல்வி', aliases: ['Selvy', 'செல்வி', 'सेल्वी'], savings: 3100, loan: 8000 },
      { id: 't4', name: 'Kavitha', native: 'கவிதா', aliases: ['Kavita', 'Kavidha', 'கவிதா', 'கவிதை', 'कविता'], savings: 2050, loan: 3000 },
      { id: 't5', name: 'Fathima', native: 'பாத்திமா', aliases: ['Fatima', 'Pathima', 'பாத்திமா', 'ஃபாத்திமா', 'फ़ातिमा', 'फातिमा'], savings: 2600, loan: 0 }
    ]
  },
  {
    id: 'ujala',
    name: 'Ujala Mahila Swayam Sahayata Samooh',
    nativeName: 'उजाला महिला स्वयं सहायता समूह',
    place: 'Sitapur, Uttar Pradesh (demo)',
    lang: 'hi',
    rules: { fixedSavings: 100, interestRate: 1, loanRatio: 2 },
    members: [
      { id: 'u1', name: 'Sunita', native: 'सुनीता', aliases: ['Sunitha', 'सुनीता', 'सुनिता'], savings: 1500, loan: 4000 },
      { id: 'u2', name: 'Rekha', native: 'रेखा', aliases: ['Rekhaa', 'रेखा'], savings: 1200, loan: 0 },
      { id: 'u3', name: 'Geeta', native: 'गीता', aliases: ['Gita', 'Geetha', 'गीता'], savings: 1750, loan: 6000 },
      { id: 'u4', name: 'Pooja', native: 'पूजा', aliases: ['Puja', 'पूजा'], savings: 900, loan: 2000 },
      { id: 'u5', name: 'Shabana', native: 'शबाना', aliases: ['Sabana', 'शबाना'], savings: 1300, loan: 0 }
    ]
  },
  {
    id: 'kaveri',
    name: 'Kaveri Mahila Swasahaya Sangha',
    nativeName: 'ಕಾವೇರಿ ಮಹಿಳಾ ಸ್ವಸಹಾಯ ಸಂಘ',
    place: 'Mandya, Karnataka (demo)',
    lang: 'kn',
    rules: { fixedSavings: 100, interestRate: 1, loanRatio: 2 },
    members: [
      { id: 'k1', name: 'Lakshmamma', native: 'ಲಕ್ಷ್ಮಮ್ಮ', aliases: ['Lakshmama', 'Laxmamma', 'ಲಕ್ಷ್ಮಮ್ಮ', 'ಲಕ್ಷ್ಮಮ'], savings: 2200, loan: 4000 },
      { id: 'k2', name: 'Gowramma', native: 'ಗೌರಮ್ಮ', aliases: ['Gauramma', 'Gowrama', 'ಗೌರಮ್ಮ'], savings: 1900, loan: 0 },
      { id: 'k3', name: 'Shobha', native: 'ಶೋಭಾ', aliases: ['Sobha', 'Shoba', 'ಶೋಭಾ', 'ಶೋಭ'], savings: 2600, loan: 6000 },
      { id: 'k4', name: 'Nagarathna', native: 'ನಾಗರತ್ನ', aliases: ['Nagaratna', 'ನಾಗರತ್ನ', 'ನಾಗರತ್ನಾ'], savings: 1500, loan: 2000 },
      { id: 'k5', name: 'Yashoda', native: 'ಯಶೋದಾ', aliases: ['Yashodha', 'Yasoda', 'ಯಶೋದಾ', 'ಯಶೋದ'], savings: 2100, loan: 0 }
    ]
  },
  {
    id: 'godavari',
    name: 'Godavari Mahila Podupu Sangham',
    nativeName: 'గోదావరి మహిళా పొదుపు సంఘం',
    place: 'Rajahmundry, Andhra Pradesh (demo)',
    lang: 'te',
    rules: { fixedSavings: 100, interestRate: 1, loanRatio: 2 },
    members: [
      { id: 'd1', name: 'Varalakshmi', native: 'వరలక్ష్మి', aliases: ['Varalaxmi', 'Vara Lakshmi', 'Varalakshmy', 'వరలక్ష్మి', 'వరలక్ష్మీ', 'వరలక్ష్మ'], savings: 2500, loan: 5000 },
      { id: 'd2', name: 'Padmavathi', native: 'పద్మావతి', aliases: ['Padmavati', 'Padma', 'పద్మావతి', 'పద్మావతీ', 'పద్మ'], savings: 1800, loan: 0 },
      { id: 'd3', name: 'Sujatha', native: 'సుజాత', aliases: ['Sujata', 'సుజాత', 'సుజాతా'], savings: 2300, loan: 6000 },
      { id: 'd4', name: 'Ramadevi', native: 'రమాదేవి', aliases: ['Rama Devi', 'Ramadevy', 'రమాదేవి', 'రమ'], savings: 1400, loan: 2000 },
      { id: 'd5', name: 'Kavitha', native: 'కవిత', aliases: ['Kavita', 'కవిత', 'కవితా'], savings: 2000, loan: 0 }
    ]
  }
];

export const showcaseGroup = {
  ...SEED_GROUPS[1], id:'showcase', name:'Sunita and Rekha', nativeName:'सुनीता और रेखा',
  place:'Demo meeting', members:SEED_GROUPS[1].members.slice(0,2).map(m => ({...m,savings:0,loan:0}))
};
export const showcaseScript = [
  {who:'Leader',text:'सुनीता और रेखा दोनों आई हैं'},
  {who:'Leader',text:'हाँ'},
  {who:'Sunita',text:'सुनीता की बचत सौ रुपये है'},
  {who:'Sunita',text:'हाँ'},
  {who:'Rekha',text:'रेखा की बचत सौ रुपये है'},
  {who:'Sunita',text:'सुनीता की पिछली एंट्री बदलनी है। उसकी बचत कुल दो सौ रुपये है'},
  {who:'Sunita',text:'हाँ'},
  {who:'Rekha',text:'हाँ'},
  {who:'Leader',text:'डिब्बे में तीन सौ रुपये हैं'},
  {who:'Leader',text:'हाँ'}
];

// A scripted meeting: what each speaker says, in the form a speech engine returns it.
// It includes one misheard amount that the member corrects, to show the confirm step,
// a "same as usual" entry and a member asking her own balance mid-meeting.
export const DEMO_SCRIPTS = {
  thamarai: [
    { who: 'Leader', text: 'எல்லாரும் வந்தாச்சு, மீனா மட்டும் வரல' },
    { who: 'Leader', text: 'சரி' },
    { who: 'Lakshmi', text: 'லட்சுமி, வழக்கம் போல' },
    { who: 'Lakshmi', text: 'சரி' },
    { who: 'Selvi', text: 'எனக்கு இன்னும் எவ்வளவு கடன் பாக்கி?' },
    { who: 'Selvi', text: 'Selvi savings 100, loan thavanai ஆயிரம், வட்டி 80' },
    { who: 'Selvi', text: 'சரி' },
    { who: 'Kavitha', text: 'கவிதா சேமிப்பு இருநூறு, கடன் தவணை 5000' },
    { who: 'Kavitha', text: 'இல்லை, சேமிப்பு நூறு, கடன் ஐநூறு' },
    { who: 'Kavitha', text: 'சரி' },
    { who: 'Fathima', text: 'பாத்திமா சேமிப்பு நூற்றி ஐம்பது, அபராதம் பத்து' },
    { who: 'Fathima', text: 'சரி' },
    { who: 'Leader', text: 'பெட்டியில் இரண்டாயிரத்து ஐநூற்றி தொண்ணூறு ரூபாய்' },
    { who: 'Leader', text: 'பாத்திமா பதிவில் அபராதம் 20 ரூபாய்' },
    { who: 'Fathima', text: 'சரி' },
    { who: 'Leader', text: 'மீண்டும் எண்ணினேன், பெட்டியில் 2600 ரூபாய்' },
    { who: 'Leader', text: 'சரி' }
  ],
  kaveri: [
    { who: 'Leader', text: 'ಎಲ್ಲರೂ ಬಂದಿದ್ದಾರೆ, ಯಶೋದಾ ಬಿಟ್ಟು' },
    { who: 'Leader', text: 'ಹೌದು' },
    { who: 'Lakshmamma', text: 'ಲಕ್ಷ್ಮಮ್ಮ ಉಳಿತಾಯ ನೂರು, ಸಾಲ ಐನೂರು, ಬಡ್ಡಿ ನಲವತ್ತು' },
    { who: 'Lakshmamma', text: 'ಹೌದು' },
    { who: 'Gowramma', text: 'ಗೌರಮ್ಮ, ಎಂದಿನಂತೆ' },
    { who: 'Gowramma', text: 'ಹೌದು' },
    { who: 'Shobha', text: 'ನನ್ನ ಸಾಲ ಎಷ್ಟು ಬಾಕಿ ಇದೆ?' },
    { who: 'Shobha', text: 'ಶೋಭಾ ಉಳಿತಾಯ ನೂರು, ಕಂತು ಸಾವಿರ, ಬಡ್ಡಿ ಅರವತ್ತು' },
    { who: 'Shobha', text: 'ಹೌದು' },
    { who: 'Nagarathna', text: 'ನಾಗರತ್ನ ಉಳಿತಾಯ ಇನ್ನೂರು, ಕಂತು ಐದು ಸಾವಿರ' },
    { who: 'Nagarathna', text: 'ಇಲ್ಲ, ಉಳಿತಾಯ ನೂರು, ಕಂತು ಐನೂರು, ಬಡ್ಡಿ ಇಪ್ಪತ್ತು' },
    { who: 'Nagarathna', text: 'ಹೌದು' },
    { who: 'Leader', text: 'ಡಬ್ಬದಲ್ಲಿ ಎರಡು ಸಾವಿರದ ಐನೂರ ಇಪ್ಪತ್ತು ರೂಪಾಯಿ' },
    { who: 'Leader', text: 'ಹೌದು' }
  ],
  godavari: [
    { who: 'Leader', text: 'అందరూ వచ్చారు, కవిత తప్ప' },
    { who: 'Leader', text: 'అవును' },
    { who: 'Varalakshmi', text: 'వరలక్ష్మి పొదుపు వంద, అప్పు ఐదొందలు, వడ్డీ యాభై' },
    { who: 'Varalakshmi', text: 'అవును' },
    { who: 'Padmavathi', text: 'పద్మావతి, ఎప్పటిలాగే' },
    { who: 'Padmavathi', text: 'అవును' },
    { who: 'Sujatha', text: 'నా అప్పు ఇంకా ఎంత ఉంది?' },
    { who: 'Sujatha', text: 'సుజాత పొదుపు వంద, కిస్తీ వెయ్యి, వడ్డీ అరవై' },
    { who: 'Sujatha', text: 'అవును' },
    { who: 'Ramadevi', text: 'రమాదేవి పొదుపు రెండొందలు, కిస్తీ ఐదు వేలు' },
    { who: 'Ramadevi', text: 'కాదు, పొదుపు వంద, కిస్తీ ఐదొందలు, వడ్డీ ఇరవై' },
    { who: 'Ramadevi', text: 'అవును' },
    { who: 'Leader', text: 'డబ్బాలో రెండు వేల ఐదొందల ముప్పై రూపాయలు' },
    { who: 'Leader', text: 'అవును' }
  ],
  // The hero "Start demo": all five members, mostly smooth. Two things go wrong and are caught:
  // Sunita's instalment is misheard as more than she owes, and the cash box is ₹100 short until recounted.
  ujala: [
    { who: 'Leader', text: 'सब आ गई हैं' },
    { who: 'Leader', text: 'हाँ' },
    { who: 'Sunita', text: 'सुनीता बचत सौ, किस्त पांच हज़ार' },
    { who: 'Sunita', text: 'माफ़ कीजिए, किस्त पांच सौ' },
    { who: 'Sunita', text: 'हाँ' },
    { who: 'Rekha', text: 'रेखा बचत सौ' },
    { who: 'Rekha', text: 'हाँ' },
    { who: 'Geeta', text: 'गीता बचत सौ, किस्त हज़ार, ब्याज साठ' },
    { who: 'Geeta', text: 'हाँ' },
    { who: 'Pooja', text: 'पूजा बचत सौ, किस्त पांच सौ, ब्याज बीस' },
    { who: 'Pooja', text: 'हाँ' },
    { who: 'Shabana', text: 'शबाना, हमेशा जैसा' },
    { who: 'Shabana', text: 'हाँ' },
    { who: 'Leader', text: 'डिब्बे में दो हज़ार चार सौ अस्सी रुपये हैं' },
    { who: 'Leader', text: 'फिर से गिना, डिब्बे में दो हज़ार पांच सौ अस्सी रुपये हैं' },
    { who: 'Leader', text: 'हाँ' }
  ]
};

// Two earlier meetings per demo group (14 and 28 days ago), so reminders and the health
// check have something to read: in Thamarai, Meena missed both, Selvi paid interest but no
// instalment twice and Fathima saved less than the fixed 100; in Ujala, Pooja paid no
// instalment twice and Shabana missed the last one.
const PAST = {
  thamarai: [
    { absent: ['t2'], entries: { t1: { savings: 100, repayment: 500, interest: 55 }, t3: { savings: 100, interest: 80 },
      t4: { savings: 100, repayment: 500, interest: 35 }, t5: { savings: 100 } } },
    { absent: ['t2'], entries: { t1: { savings: 100, repayment: 500, interest: 50 }, t3: { savings: 100, interest: 80 },
      t4: { savings: 100, repayment: 500, interest: 30 }, t5: { savings: 50 } } }
  ],
  kaveri: [
    { absent: [], entries: { k1: { savings: 100, repayment: 500, interest: 45 }, k2: { savings: 100 },
      k3: { savings: 100, repayment: 1000, interest: 70 }, k4: { savings: 100, repayment: 500, interest: 25 }, k5: { savings: 100 } } },
    { absent: ['k5'], entries: { k1: { savings: 100, repayment: 500, interest: 40 }, k2: { savings: 100 },
      k3: { savings: 100, repayment: 1000, interest: 60 }, k4: { savings: 100, interest: 20 } } }
  ],
  godavari: [
    { absent: [], entries: { d1: { savings: 100, repayment: 500, interest: 55 }, d2: { savings: 100 },
      d3: { savings: 100, repayment: 1000, interest: 70 }, d4: { savings: 100, interest: 20 }, d5: { savings: 100 } } },
    { absent: ['d5'], entries: { d1: { savings: 100, repayment: 500, interest: 50 }, d2: { savings: 100 },
      d3: { savings: 100, repayment: 1000, interest: 65 }, d4: { savings: 100, interest: 20 } } }
  ],
  ujala: [
    { absent: [], entries: { u1: { savings: 100, repayment: 500, interest: 45 }, u2: { savings: 100 },
      u3: { savings: 100, repayment: 1000, interest: 70 }, u4: { savings: 100, interest: 20 }, u5: { savings: 100 } } },
    { absent: ['u5'], entries: { u1: { savings: 100, repayment: 500, interest: 40 }, u2: { savings: 100 },
      u3: { savings: 100, repayment: 500, interest: 60 }, u4: { savings: 100, interest: 20 } } }
  ]
};

export function seedHistory(today = new Date()) {
  const out = [];
  for (const g of SEED_GROUPS) {
    // Opening balances, worked back from today's balances through every past entry.
    const bal = g.members.map(mem => {
      const paid = key => PAST[g.id].reduce((s, p) => s + (p.entries[mem.id]?.[key] || 0), 0);
      return { id: mem.id, savings: mem.savings - paid('savings'), loan: mem.loan + paid('repayment') };
    });
    PAST[g.id].forEach((p, k) => {
      const before = bal.map(b => ({ ...b }));
      for (const b of bal) { b.savings += p.entries[b.id]?.savings || 0; b.loan -= p.entries[b.id]?.repayment || 0; }
      const d = new Date(today); d.setDate(d.getDate() - 28 + 14 * k);
      const date = d.toISOString().slice(0, 10);
      const m = newMeeting(g, date);
      m.id = `${g.id}-${date}-seed`;
      m.opening = openingOf(before);
      for (const mem of g.members) m.attendance[mem.id] = p.absent.includes(mem.id) ? 'absent' : 'present';
      Object.entries(p.entries).forEach(([id, fields], i) => commitEntry(m, id, fields, `${date}T10:${String(10 + i).padStart(2, '0')}:00.000Z`));
      const total = Object.values(m.entries).reduce((s, e) => s + Object.values(e.fields).reduce((a, b) => a + b, 0), 0);
      m.cashCounted = total; m.closed = true;
      out.unshift({ groupId: g.id, groupName: g.name, date, total, seal: m.chain[m.chain.length - 1].seal, cash: total, meeting: m, before });
    });
  }
  return out;
}
