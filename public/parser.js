// Sanghavani parser: turns one spoken SHG meeting turn into ledger fields.
// Pure ES module, shared by the browser and the Node tests. No network, no keys.
// Handles Tamil (script and romanised), Hindi (Devanagari and romanised) and
// English, including mixed speech such as "Lakshmi savings nooru, loan 500".
import { toTanglish } from './translit.js';
import { SOUTH } from './lexicon-south.js';

// ---------- number lexicons ----------
// kind 'add' adds to the running value; 'hundred' and 'big' multiply.
const EN = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
  ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16,
  seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50,
  sixty: 60, seventy: 70, eighty: 80, ninety: 90
};
const EN_MULT = { hundred: 100, thousand: 1000, k: 1000, lakh: 100000, lakhs: 100000, lac: 100000 };

const TA_ADD = {
  'பூஜ்யம்': 0, 'பூஜ்ஜியம்': 0, 'பூஜ்ஜியம': 0,
  // romanised (as people type Tanglish)
  oru: 1, onnu: 1, ondru: 1, rendu: 2, irandu: 2, moonu: 3, moondru: 3, naalu: 4, naangu: 4,
  anju: 5, ainthu: 5, aaru: 6, ezhu: 7, elu: 7, ettu: 8, onbadhu: 9, ombodhu: 9, pathu: 10, padhu: 10,
  pathinanju: 15, irubathu: 20, iruvathu: 20, irupathu: 20, muppathu: 30, naarpathu: 40, narpathu: 40,
  aimbathu: 50, ambathu: 50, arubathu: 60, ezhubathu: 70, embathu: 80, enpathu: 80, thonnooru: 90,
  // spoken forms: naappathu (40), aruvathu (60), embathu (80), iruvathu (20)
  naappathu: 40, napathu: 40, aruvathu: 60, ezhuvathu: 70,
  irunooru: 200, munnooru: 300, naanooru: 400, ainooru: 500, anjooru: 500, arunooru: 600,
  ezhunooru: 700, ennooru: 800, thollayiram: 900,
  rendaayiram: 2000, moovaayiram: 3000, naalaayiram: 4000, aiyaayiram: 5000, anjaayiram: 5000,
  aaraayiram: 6000, ezhaayiram: 7000, ettaayiram: 8000, onbadhaayiram: 9000, pathaayiram: 10000,
  // Tamil script
  'ஒரு': 1, 'ஒன்று': 1, 'ஒன்னு': 1, 'இரண்டு': 2, 'ரெண்டு': 2, 'மூன்று': 3, 'மூணு': 3,
  'நான்கு': 4, 'நாலு': 4, 'ஐந்து': 5, 'அஞ்சு': 5, 'ஆறு': 6, 'ஏழு': 7, 'எட்டு': 8, 'ஒன்பது': 9,
  'பத்து': 10, 'பதினைந்து': 15, 'இருபது': 20, 'முப்பது': 30, 'நாற்பது': 40, 'ஐம்பது': 50, 'அம்பது': 50,
  'அறுபது': 60, 'எழுபது': 70, 'எண்பது': 80, 'தொண்ணூறு': 90,
  'நாப்பது': 40, 'இருவது': 20, 'அறுவது': 60, 'எழுவது': 70, 'எம்பது': 80, 'ஐம்பத்தி': 50,
  'இருநூறு': 200, 'முந்நூறு': 300, 'முன்னூறு': 300, 'நானூறு': 400, 'ஐநூறு': 500, 'ஐந்நூறு': 500,
  'அஞ்சுநூறு': 500, 'அறுநூறு': 600, 'எழுநூறு': 700, 'எண்ணூறு': 800, 'தொள்ளாயிரம்': 900,
  'இரண்டாயிரம்': 2000, 'ரெண்டாயிரம்': 2000, 'மூவாயிரம்': 3000, 'மூணாயிரம்': 3000,
  'நாலாயிரம்': 4000, 'நான்காயிரம்': 4000, 'ஐயாயிரம்': 5000, 'ஐந்தாயிரம்': 5000, 'அஞ்சாயிரம்': 5000,
  'ஆறாயிரம்': 6000, 'ஏழாயிரம்': 7000, 'எட்டாயிரம்': 8000, 'ஒன்பதாயிரம்': 9000, 'பத்தாயிரம்': 10000
};
const TA_MULT = {
  nooru: 100, aayiram: 1000, ayiram: 1000, latcham: 100000, latsam: 100000, laksham: 100000,
  'நூறு': 100, 'ஆயிரம்': 1000, 'லட்சம்': 100000, 'இலட்சம்': 100000
};

const HI_ADD = {
  'शून्य': 0, 'जीरो': 0, 'ज़ीरो': 0,
  ek: 1, do: 2, teen: 3, char: 4, chaar: 4, paanch: 5, panch: 5, chhe: 6, che: 6, chhah: 6, saat: 7,
  aath: 8, nau: 9, das: 10, gyarah: 11, barah: 12, terah: 13, chaudah: 14, pandrah: 15, solah: 16,
  satrah: 17, atharah: 18, unnis: 19, bees: 20, pachees: 25, pachchis: 25, tees: 30, paintees: 35,
  chalis: 40, chaalis: 40, paintalis: 45, pachas: 50, pachaas: 50, pachpan: 55, saath: 60, painsath: 65,
  sattar: 70, pachattar: 75, assi: 80, nabbe: 90, dedh: 1.5, dhai: 2.5, dhaai: 2.5,
  'एक': 1, 'दो': 2, 'तीन': 3, 'चार': 4, 'पांच': 5, 'पाँच': 5, 'छह': 6, 'छः': 6, 'छे': 6, 'सात': 7,
  'आठ': 8, 'नौ': 9, 'दस': 10, 'ग्यारह': 11, 'बारह': 12, 'तेरह': 13, 'चौदह': 14, 'पंद्रह': 15,
  'सोलह': 16, 'सत्रह': 17, 'अठारह': 18, 'उन्नीस': 19, 'बीस': 20, 'पच्चीस': 25, 'तीस': 30,
  'पैंतीस': 35, 'चालीस': 40, 'पैंतालीस': 45, 'पचास': 50, 'पचपन': 55, 'साठ': 60, 'पैंसठ': 65,
  'सत्तर': 70, 'पचहत्तर': 75, 'अस्सी': 80, 'नब्बे': 90, 'डेढ़': 1.5, 'डेढ': 1.5, 'ढाई': 2.5
};
const HI_MULT = {
  sau: 100, so: 100, hazaar: 1000, hazar: 1000, hajar: 1000,
  'सौ': 100, 'हज़ार': 1000, 'हजार': 1000, 'लाख': 100000
};
// "saadhe teen sau" = 350, "sava do hazaar" = 2250, "paune paanch sau" = 475
const HI_FRACTION = { sade: 0.5, saade: 0.5, saadhe: 0.5, sava: 0.25, savaa: 0.25, paune: -0.25,
  'साढ़े': 0.5, 'साढे': 0.5, 'सवा': 0.25, 'पौने': -0.25 };

// Tamil joins a following number with oblique forms: நூற்றி ஐம்பது (150), ஆயிரத்து ஐநூறு (1,500).
function withOblique(table) {
  const out = { ...table };
  for (const [word, value] of Object.entries(table)) {
    if (word.endsWith('று')) { const s = word.slice(0, -2); out[s + 'ற்றி'] = value; out[s + 'ற்று'] = value; out[s + 'த்தி'] = value; out[s + 'த்து'] = value; }
    if (word.endsWith('ம்')) { const s = word.slice(0, -2); out[s + 'த்து'] = value; out[s + 'த்தி'] = value; }
    if (word.endsWith('ooru')) { const s = word.slice(0, -4); out[s + 'ootri'] = value; out[s + 'ootru'] = value; out[s + 'oothi'] = value; out[s + 'oothu'] = value; }
    if (word.endsWith('iram')) { const s = word.slice(0, -4); out[s + 'irathu'] = value; out[s + 'irathi'] = value; }
    if (word.endsWith('cham')) { const s = word.slice(0, -4); out[s + 'chathu'] = value; }
  }
  return out;
}

const LEX = {
  ta: { add: { ...EN, ...withOblique(TA_ADD) }, mult: { ...EN_MULT, ...withOblique(TA_MULT) }, frac: {} },
  hi: { add: { ...EN, ...HI_ADD }, mult: { ...EN_MULT, ...HI_MULT }, frac: HI_FRACTION },
  en: { add: EN, mult: EN_MULT, frac: {} },
  ...Object.fromEntries(Object.entries(SOUTH).map(([l, x]) => [l, { add: { ...EN, ...x.add }, mult: { ...EN_MULT, ...x.mult }, frac: {} }]))
};

// Endings that ride on a number or keyword in speech: ரூபாய், -க்கு, -உம், रुपये...
const TA_SUFFIXES = ['ரூபாய்', 'ரூபா', 'ரூவா', 'க்கு', 'உம்', 'ும்', 'ம்'];

// ---------- keyword lexicons ----------
const FIELD_WORDS = {
  savings: ['savings', 'saving', 'save', 'saved', 'semippu', 'semipu', 'chemippu', 'சேமிப்பு', 'சேமிப்பா',
    'சிறுசேமிப்பு', 'bachat', 'bachaat', 'बचत', 'सेविंग्स', 'सेविंग', 'सेविंग्ज़', 'सेविंगस', 'jama', 'जमा', 'deposit'],
  repayment: ['repayment', 'repay', 'repaid', 'loan', 'emi', 'installment', 'instalment', 'kadan', 'kadanu',
    'கடன்', 'கடனுக்கு', 'லோன்', 'தவணை', 'thavanai', 'thirupi', 'திருப்பி', 'kisht', 'kist', 'किस्त', 'क़िस्त',
    'karz', 'karza', 'कर्ज', 'कर्ज़', 'लोन', 'rin', 'ऋण', 'रीपेमेंट', 'रिपेमेंट', 'रीपेमेन्ट', 'किश्त', 'ईएमआई',
    'vapas', 'vaapas', 'wapas', 'वापस', 'lautaya', 'lautaye', 'लौटाया', 'लौटाए', 'returned'],
  interest: ['interest', 'vatti', 'vaddi', 'வட்டி', 'byaj', 'byaaj', 'ब्याज', 'sood', 'सूद', 'इंटरेस्ट', 'इन्टरेस्ट', 'इंट्रेस्ट'],
  fine: ['fine', 'penalty', 'abaradham', 'abaratham', 'அபராதம்', 'தண்டம்', 'jurmana', 'जुर्माना', 'dand', 'दंड', 'फाइन', 'फ़ाइन', 'पेनल्टी']
};
// English money words as people say them in Tamil, Telugu, Kannada and Malayalam script ("ఇంట్రెస్ట్", "ரீபேமெண்ட்").
FIELD_WORDS.savings.push('சேவிங்ஸ்', 'சேவிங்', 'ಸೇವಿಂಗ್ಸ್', 'ಸೇವಿಂಗ್', 'സേവിംഗ്സ്', 'സേവിങ്സ്');
FIELD_WORDS.repayment.push('ரீபேமெண்ட்', 'ரிபேமெண்ட்', 'రీపేమెంట్', 'రిపేమెంట్', 'ರೀಪೇಮೆಂಟ್', 'ರಿಪೇಮೆಂಟ್', 'റീപേമെന്റ്', 'റിപേമെന്റ്');
FIELD_WORDS.interest.push('இன்ட்ரஸ்ட்', 'இன்ட்ரெஸ்ட்', 'இண்டரெஸ்ட்', 'ఇంట్రెస్ట్', 'ఇంటరెస్ట్', 'ఇంట్రస్ట్', 'ಇಂಟರೆಸ್ಟ್', 'ಇಂಟ್ರೆಸ್ಟ್', 'ഇന്ററസ്റ്റ്', 'ഇന്ററെസ്റ്റ്', 'ഇന്റ്രസ്റ്റ്');
FIELD_WORDS.fine.push('பைன்', 'ఫైన్', 'ಫೈನ್', 'ഫൈൻ');
export const FIELDS = ['savings', 'repayment', 'interest', 'fine'];

const YES = ['yes', 'ok', 'okay', 'correct', 'right', 'sari', 'seri', 'saree', 'aamaa', 'aama', 'aamam',
  'சரி', 'சரிதான்', 'ஆம்', 'ஆமா', 'ஆமாம்', 'ஓகே', 'கரெக்ட்', 'haan', 'han', 'theek', 'thik', 'sahi',
  'हाँ', 'हां', 'ठीक', 'सही', 'बिल्कुल', 'बिलकुल', 'bilkul', 'ओके', 'ओक', 'हांजी', 'हाँजी', 'haanji'];   // not "ji": "Sunita ji" is a name, not a yes
const NO = ['no', 'wrong', 'illa', 'illai', 'ille', 'thappu', 'venda', 'இல்லை', 'இல்ல', 'தப்பு', 'வேண்டாம்',
  'nahi', 'nahin', 'nai', 'galat', 'नहीं', 'नही', 'गलत', 'ग़लत'];
// "Same as usual": her last entry (or the group's dues) is proposed and read back for confirmation.
const USUAL = ['usual', 'same', 'regular', 'vazhakkam', 'vazhakkampola', 'vazhakkama', 'athe', 'adhe', 'வழக்கம்', 'வழக்கமா',
  'வழக்கமான', 'அதே', 'hamesha', 'wahi', 'vahi', 'jaisa', 'हमेशा', 'वही', 'जैसा'];
// Asking for a new loan ("Meena ko 5000 ka loan chahiye") is not a repayment: nothing is booked and
// app.js answers it from the lending rules.
const REQUEST = ['chahiye', 'chaahiye', 'chahie', 'चाहिए', 'चाहिये', 'want', 'wants', 'need', 'needs', 'venum', 'venam',
  'வேணும்', 'வேண்டும்', 'lena', 'लेना', 'kudunga', 'kodunga', 'குடுங்க', 'கொடுங்க'];
// Absence said during the payment round. "nahi" alone stays a "no", so it only counts next to "came".
const ABSENT_ENTRY = ['absent', 'varala', 'varalai', 'varalla', 'varavillai', 'வரல', 'வரலை', 'வரவில்லை', 'லீவு',
  'gairhazir', 'गैरहाज़िर', 'गैरहाजिर', 'अनुपस्थित', 'chutti', 'छुट्टी'];
const CAME = ['came', 'come', 'aayi', 'aai', 'आई', 'आयी', 'आए'];
const NOT = ['not', 'nahi', 'nahin', 'नहीं', 'नही', 'didnt'];
// "loan nothing" / "लोन कुछ नहीं" / "లోన్ ఏం లేదు": that column is zero, and the "no" is not a rejection.
const NOTHING = ['nothing', 'nil', 'none',
  // "సేవింగ్స్ ఏమీ లేవు" (none), "ఏం కట్టట్లేదు" / "கட்டல" / "ಕಟ್ಟಿಲ್ಲ" / "അടച്ചില്ല" (not paying): that column is ₹0.
  'లేవు', 'లేదండి', 'కట్టట్లేదు', 'కట్టలేదు', 'కట్టడంలేదు', 'వేయట్లేదు', 'వేయలేదు', 'వేస్తలేను',
  'கட்டல', 'கட்டலை', 'கட்டவில்லை', 'ಕಟ್ಟಿಲ್ಲ', 'ಕಟ್ಟುತ್ತಿಲ್ಲ', 'അടച്ചില്ല', 'അടയ്ക്കുന്നില്ല'];
const FILLER = ['kuch', 'कुछ', 'onnum', 'ஒன்னும்', 'ஒன்றும்', 'ఏం', 'ఏమీ', 'ఏమి', 'em', 'emi', 'ಏನೂ', 'ഒന്നും'];
// Two-word phrases folded into one keyword: "paid back" -> repay, "last time" / "pichli baar" -> same.
const LAST = ['last', 'pichli', 'pichhli', 'pichle', 'पिछली', 'पिछले', 'pona', 'போன'];
const TIME = ['time', 'baar', 'bar', 'बार', 'thadava', 'thadavai', 'தடவை', 'தடவ', 'vaaram', 'வாரம்', 'maadhiri', 'mathiri', 'மாதிரி'];
const PRESENT = ['present', 'here', 'came', 'vandhachu', 'vanthachu', 'vandhanga', 'vanthanga', 'vandhiruka',
  'வந்தாச்சு', 'வந்தாங்க', 'வந்திருக்காங்க', 'வந்திருக்கேன்', 'வந்துட்டாங்க', 'உள்ளேன்', 'இருக்காங்க', 'இருக்கேன்',
  'hazir', 'haazir', 'हाज़िर', 'हाजिर', 'उपस्थित', 'aayi', 'aai', 'आई', 'आयी', 'आ'];
const ABSENT = ['absent', 'leave', 'varala', 'varalai', 'varalla', 'varavillai', 'வரல', 'வரலை', 'வரவில்லை',
  'வரலே', 'லீவு', 'gairhazir', 'गैरहाज़िर', 'गैरहाजिर', 'अनुपस्थित', 'chutti', 'छुट्टी', 'nahi', 'नहीं'];
const EXCEPT = ['except', 'besides', 'siwa', 'sivay', 'sivaay', 'सिवा', 'सिवाय', 'chhodkar', 'chodkar', 'छोड़कर', 'छोडकर', 'अलावा', 'alawa', 'alava', 'thavira', 'தவிர'];
const SOUTH_WORDS = key => Object.values(SOUTH).flatMap(x => x[key] || []);
const ALL = ['all', 'everyone', 'everybody', 'ellarum', 'ellaarum', 'எல்லாரும்', 'எல்லோரும்', 'அனைவரும்',
  'sab', 'sabhi', 'सब', 'सभी'];

// Kannada, Telugu and Malayalam meeting words (lexicon-south.js).
for (const f of Object.keys(FIELD_WORDS)) FIELD_WORDS[f].push(...Object.values(SOUTH).flatMap(x => x.fields[f] || []));
YES.push(...SOUTH_WORDS('yes'));
NO.push(...SOUTH_WORDS('no'));
USUAL.push(...SOUTH_WORDS('usual'));
PRESENT.push(...SOUTH_WORDS('present'));
ABSENT.push(...SOUTH_WORDS('absent'));
ABSENT_ENTRY.push(...SOUTH_WORDS('absent'));
ALL.push(...SOUTH_WORDS('all'));
EXCEPT.push(...SOUTH_WORDS('except'));
REQUEST.push(...SOUTH_WORDS('request'));
LAST.push(...SOUTH_WORDS('last'));
TIME.push(...SOUTH_WORDS('time'));
const RUPEE_WORDS = ['rupees', 'rupee', 'rupaye', 'rupaiya', 'रुपये', 'रुपए', 'रुपया', 'ரூபாய்', 'ரூபா', 'ரூவா', ...SOUTH_WORDS('rupee')];

// ---------- text helpers ----------
const SCRIPT_DIGITS = { '೦': 0, '೧': 1, '೨': 2, '೩': 3, '೪': 4, '೫': 5, '೬': 6, '೭': 7, '೮': 8, '೯': 9,
  '౦': 0, '౧': 1, '౨': 2, '౩': 3, '౪': 4, '౫': 5, '౬': 6, '౭': 7, '౮': 8, '౯': 9,
  '൦': 0, '൧': 1, '൨': 2, '൩': 3, '൪': 4, '൫': 5, '൬': 6, '൭': 7, '൮': 8, '൯': 9, '௦': 0, '௧': 1, '௨': 2, '௩': 3, '௪': 4, '௫': 5, '௬': 6, '௭': 7, '௮': 8, '௯': 9,
  '०': 0, '१': 1, '२': 2, '३': 3, '४': 4, '५': 5, '६': 6, '७': 7, '८': 8, '९': 9 };

export function tokenize(text) {
  return String(text || '')
    .normalize('NFC')
    .replace(/[௦-௯०-९೦-೯౦-౯൦-൯]/g, d => SCRIPT_DIGITS[d])
    .replace(/(\d),(?=\d)/g, '$1')                 // 1,500 -> 1500
    .replace(/₹|\brs\.?|\binr\b/gi, ' ')
    .replace(/(\d)(?=[^\d\s.k])/gi, '$1 ')          // 500ரூபாய் -> 500 ரூபாய்
    .replace(/([^\d\s.])(?=\d)/g, '$1 ')
    .toLowerCase()
    .replace(/[.,!?;:"'()[\]{}|।…\-–—/]+(?!\d)/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .filter(t => !RUPEE_WORDS.includes(t));
}

function isTamil(s) { return /[஀-௿]/.test(s); }
// Tamil, Telugu, Kannada and Malayalam: words take case endings, so a known word may start a longer token.
function isDravidian(s) { return /[஀-ൿ]/.test(s); }
const SUFFIXES = { ta: null, te: /[ఀ-౿]/, kn: /[ಀ-೿]/, ml: /[ഀ-ൿ]/ };
function suffixesFor(token) {
  if (isTamil(token)) return TA_SUFFIXES;
  const l = ['te', 'kn', 'ml'].find(k => SUFFIXES[k].test(token));
  return l ? SOUTH[l].suffixes : [];
}

// Look a token up, peeling a spoken Tamil ending when the bare form is not found.
function lookup(table, token) {
  if (token in table) return table[token];
  if (isDravidian(token)) {
    for (const suffix of suffixesFor(token)) {
      if (token.endsWith(suffix) && token.length > suffix.length + 1) {
        const base = token.slice(0, -suffix.length);
        if (base in table) return table[base];
      }
    }
  }
  return undefined;
}

function matchesWord(token, list) {
  return list.some(w => token === w || (isDravidian(w) && w.length >= 3 && token.startsWith(w)));
}

// Romanised names drift ("Lakshmi", "Laxmi", "Letchumi"); compare a folded form.
export function foldLatin(s) {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/ksh|x/g, 'ks').replace(/aa/g, 'a').replace(/ee|ii/g, 'i').replace(/oo|uu/g, 'u')
    .replace(/th/g, 't').replace(/dh/g, 'd').replace(/sh/g, 's').replace(/zh/g, 'l').replace(/ph/g, 'f')
    .replace(/w/g, 'v').replace(/y$/, 'i').replace(/(.)\1+/g, '$1');
}

function editDistance(a, b) {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0]; row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cur = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
  }
  return row[b.length];
}

function nameMatches(token, alias) {
  const a = alias.toLowerCase();
  if (token === a) return true;
  if (!/[a-z]/.test(a)) return a.length >= 2 && token.startsWith(a);   // Tamil/Devanagari: allow case endings
  if (!/^[a-z]+$/.test(token)) return false;
  const ft = foldLatin(token), fa = foldLatin(a);
  if (ft === fa || (fa.length >= 4 && ft.startsWith(fa))) return true;
  const limit = fa.length >= 7 ? 2 : fa.length >= 4 ? 1 : 0;
  return limit > 0 && editDistance(ft, fa) <= limit;
}

// Compare a Hindi recognition result with a roster saved in Latin letters.
// Keep this fallback exact after vowel folding so similar names stay distinct.
function hindiNameKey(word) {
  const letters = 'क ख ग घ ङ च छ ज झ ञ ट ठ ड ढ ण त थ द ध न प फ ब भ म य र ल व श ष स ह ळ ऴ ऱ'.split(' ');
  const sounds = 'k kh g gh n ch chh j jh n t th d dh n t th d dh n p ph b bh m y r l v sh sh s h l zh r'.split(' ');
  const vowels = { 'अ':'a', 'आ':'aa', 'इ':'i', 'ई':'ee', 'उ':'u', 'ऊ':'oo', 'ए':'e', 'ऐ':'ai', 'ओ':'o', 'औ':'au', 'ा':'aa', 'ि':'i', 'ी':'ee', 'ु':'u', 'ू':'oo', 'े':'e', 'ै':'ai', 'ो':'o', 'ौ':'au', '्':'', 'ं':'n', 'ँ':'n', 'ऎ':'e', 'ऒ':'o', 'ॆ':'e', 'ॊ':'o', 'ृ':'ri', 'ऋ':'ri', 'ॕ':'', 'ॖ':'', 'ॗ':'au' };
  let out = '';
  const chars = [...word.normalize('NFD')];
  for (let i = 0; i < chars.length; i++) {
    const index = letters.indexOf(chars[i]);
    if (index < 0) {
      if (!(chars[i] in vowels)) return '';
      out += vowels[chars[i]];
    } else {
      out += sounds[index];
      if (i + 1 < chars.length && !(chars[i + 1] in vowels)) out += 'a';
    }
  }
  return foldLatin(out);
}

// Kannada, Telugu and Malayalam share the Indic Unicode layout with Devanagari, so a name in those
// scripts is moved letter by letter into Devanagari and compared with the same key as Hindi names.
const INDIC_BASE = [0x0C00, 0x0C80, 0x0D00];   // Telugu, Kannada, Malayalam
const CHILLU = { 'ൺ': 'ण्', 'ൻ': 'न्', 'ർ': 'र्', 'ൽ': 'ल्', 'ൾ': 'ळ्', 'ൿ': 'क्' };
function toDevanagari(word) {
  return [...word.normalize('NFC')].map(ch => {
    if (CHILLU[ch]) return CHILLU[ch];
    const c = ch.codePointAt(0);
    const base = INDIC_BASE.find(b => c >= b && c < b + 0x80);
    return base ? String.fromCodePoint(c - base + 0x0900) : ch;
  }).join('');
}

function crossScriptNameMatch(token, alias) {
  const isLatin = word => /^[a-z]+$/i.test(word);
  if (isLatin(token) === isLatin(alias)) return false;
  const [latin, native] = isLatin(token) ? [token, alias] : [alias, token];
  if (/^[\u0900-\u097f]+$/.test(native)) return hindiNameKey(native) === foldLatin(latin);
  if (/^[\u0c00-\u0d7f]+$/.test(native)) {
    // Southern spellings drift the same way Tamil ones do (Shobha/Sobha, Gowramma/Gauramma).
    const loose = w => w.replace(/kh|g/g, 'k').replace(/d/g, 't').replace(/au|ov(?![aeiou])/g, 'o');
    // Southern names keep their final vowel (కవిత is Kavitha), unlike Hindi's dropped final "a".
    const dev = toDevanagari(native);
    const key = hindiNameKey(dev) + (/[क-हळऴऱ]$/.test(dev) ? 'a' : '');
    return !!key && (key === foldLatin(latin) || loose(key) === loose(foldLatin(latin)));
  }
  if (!/^[\u0b80-\u0bff]+$/.test(native)) return false;
  // Tamil க and த have different common Latin spellings (Rega/Rekha, Kavitha/Kavidha).
  const tamilKey = word => foldLatin(word).replace(/kh|g/g, 'k').replace(/d/g, 't');
  return tamilKey(toTanglish(native)) === tamilKey(latin);
}

export function findMember(token, members) {
  const matches = memberCandidates(token, members);
  return matches.length === 1 ? matches[0] : undefined;
}

function memberCandidates(token, members) {
  const names = m => [m.name, m.native, ...(m.aliases || [])].filter(Boolean);
  const exact = members.filter(m => names(m).some(a => a.toLowerCase().normalize('NFC') === token));
  if (exact.length) return exact;
  const matches = members.filter(m => names(m).some(a => nameMatches(token, a)));
  if (matches.length) return matches;
  const crossScript = members.filter(m => names(m).some(a => crossScriptNameMatch(token, a)));
  return crossScript;
}

export function unclearMember(text, members) {
  const tokens = tokenize(text);
  const ids = new Set(tokens.flatMap(token => memberCandidates(token, members).map(m => m.id)));
  for (const token of tokens) {
    const shared = members.filter(m => [m.name,m.native].some(n => n && tokenize(n)[0] === token));
    if (shared.length > 1) return true;
  }
  return ids.size > 1;
}

// ---------- numbers ----------
// "ఒక 3500", "ஒரு 500", "ഒരു 200", "एक 500", "ఒక లోన్": the word for "one" used as "a" / "about".
// It is a number only when a hundred / thousand / lakh follows ("ఒక వెయ్యి" = 1000).
const TIME_UNITS = ['year', 'years', 'month', 'months', 'week', 'weeks', 'saal', 'sal', 'mahina', 'mahine', 'hafta', 'hafte', 'साल', 'वर्ष',
  'महीना', 'महीने', 'हफ्ता', 'हफ्ते', 'हफ़्ता', 'వారం', 'నెల', 'సంవత్సరం', 'ఏడాది', 'வருடம்', 'வருஷம்', 'மாதம்', 'வாரம்', 'ವರ್ಷ', 'ತಿಂಗಳು', 'ವಾರ',
  'വർഷം', 'മാസം', 'ആഴ്ച'];
const ONE_AS_ARTICLE = ['ఒక', 'oka', 'ஒரு', 'oru', 'ഒരു', 'ಒಂದು', 'ಒಂದ್', 'ondu', 'एक', 'ek',
  // "लिख दो", "बंद कर दो": दो (give) is a verb, not ₹2, unless सौ / हज़ार / साल follows.
  'दो', 'do'];
export function isArticle(tokens, i, lang = 'ta') {
  if (!ONE_AS_ARTICLE.includes(tokens[i])) return false;
  const lex = LEX[lang] || LEX.en, next = tokens[i + 1];
  // ...or a unit of time: "ఒక సంవత్సరం", "ek saal", "ಒಂದು ವರ್ಷ" is one year.
  return !(next && (lookup(lex.mult, next) !== undefined || lookup(lex.frac, next) !== undefined || TIME_UNITS.includes(next)));
}

// Reads number words/digits starting at tokens[i]. Returns { value, end } or null.
export function readNumber(tokens, i, lang = 'ta') {
  const lex = LEX[lang] || LEX.en;
  let total = 0, current = 0, used = false, lastAdd = Infinity, frac = 0, end = i;
  for (let j = i; j < tokens.length; j++) {
    const t = tokens[j];
    const digit = /^(\d+(?:\.\d+)?)(k)?$/.exec(t);
    const f = lookup(lex.frac, t);
    const add = lookup(lex.add, t);
    const mult = lookup(lex.mult, t);
    if (digit) {
      if (used) break;                              // "100 500" are two amounts
      current = Number(digit[1]) * (digit[2] ? 1000 : 1);
      used = true; lastAdd = 0; end = j + 1;      // digits may only be followed by a multiplier
      continue;
    }
    if (f !== undefined && !used) { frac = f; end = j + 1; continue; }
    if (t === 'and' && used && lastAdd >= 100 && j + 1 < tokens.length && lookup(lex.add, tokens[j + 1]) !== undefined) continue;   // one hundred and fifty
    if (mult !== undefined && !(t === 'k' && !used)) {
      if (mult === 100) {
        current = (current || 1) + frac; current *= 100; frac = 0;
      } else {
        total += ((current || 1) + frac) * mult; current = 0; frac = 0;
      }
      used = true; lastAdd = mult; end = j + 1;
      continue;
    }
    if (add !== undefined) {
      if (used && add >= lastAdd) break;           // "aimbathu nooru" ok; "50 50" is two amounts
      current += add; used = true; lastAdd = add < 10 ? 1 : add; end = j + 1;
      continue;
    }
    break;
  }
  if (!used) return null;
  return { value: Math.round(total + current), end };
}

// ---------- turns ----------
function fieldOf(token) {
  return FIELDS.find(f => matchesWord(token, FIELD_WORDS[f]));
}

/**
 * Parse one ledger turn for a member.
 * Returns { memberId, fields, assumed, confirm, unparsed }.
 *  - fields: amounts keyed by savings/repayment/interest/fine (only those heard)
 *  - assumed: true when amounts were heard without a keyword and placed in register order
 *  - confirm: 'yes' | 'no' | null when the turn also accepts or rejects a read-back
 *  - usual: true for "same as usual" (வழக்கம் போல, हमेशा जैसा, "last time"): app.js proposes her usual entry
 *  - request: true when she asks for a new loan; nothing is booked, app.js answers her loan limit
 *  - absent: true for "Meena is absent" / "Meena aayi nahi" with no amounts
 */
function foldPhrases(tokens) {
  const out = [];
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i], next = tokens[i + 1];
    if (['paid', 'pay', 'pays', 'gave', 'given'].includes(t) && next === 'back') { out.push('repay'); i++; continue; }
    if (matchesWord(t, LAST) && next && matchesWord(next, TIME)) { out.push('same'); i++; continue; }
    out.push(t);
  }
  return out;
}

export function parseEntry(text, { members = [], lang = 'ta' } = {}) {
  const raw = tokenize(text);
  const tokens = foldPhrases(raw);
  const request = raw.some(t => matchesWord(t, REQUEST));
  const absent = raw.some(t => matchesWord(t, ABSENT_ENTRY))
    || raw.some((t, i) => matchesWord(t, CAME) && [raw[i - 1], raw[i + 1]].some(n => n && matchesWord(n, NOT)));
  const fields = {};
  const loose = [];
  const unparsed = [];
  let memberId = null, field = null, fieldFilledAfterKeyword = false, pending = null, confirm = null, usual = false;
  let confirmBeforeNo = null, lastFilled = null;

  for (let i = 0; i < tokens.length;) {
    const t = tokens[i];
    if (isArticle(tokens, i, lang)) { i++; continue; }
    const num = readNumber(tokens, i, lang);
    if (num) {
      if (field && !(field in fields) && !fieldFilledAfterKeyword) { fields[field] = num.value; fieldFilledAfterKeyword = true; lastFilled = field; }
      else { if (pending !== null) loose.push(pending); pending = num.value; }
      i = num.end; continue;
    }
    const f = fieldOf(t);
    if (f) {
      // "no loan", "loan nothing", "loan illa", "లోన్ ఏం లేదు": zero for that column; a number said
      // before it stays free for the next column instead of becoming this one's amount.
      let k = i + 1;
      while (k < tokens.length && (fieldOf(tokens[k]) === f || matchesWord(tokens[k], FILLER))) k++;
      const after = tokens[k];
      const numAfter = after ? readNumber(tokens, k, lang) : null;
      const zeroAfter = after && (matchesWord(after, NOTHING) || matchesWord(after, NO) || matchesWord(after, NOT) || numAfter?.value === 0);
      const zeroBefore = i > 0 && tokens[i - 1] === 'no' && !numAfter;   // "no, loan 50" is a correction
      if ((zeroAfter || zeroBefore) && !(f in fields)) {
        fields[f] = 0;
        if (zeroBefore) confirm = confirmBeforeNo;
        field = null; fieldFilledAfterKeyword = false;
        i = numAfter?.value === 0 ? numAfter.end : zeroAfter ? k + 1 : k; continue;
      }
      if (f === field && !fieldFilledAfterKeyword) { i++; continue; }   // "loan repayment", "kadan thavanai"
      field = f; fieldFilledAfterKeyword = false;
      if (pending !== null && !(f in fields)) { fields[f] = pending; pending = null; fieldFilledAfterKeyword = true; }
      i++; continue;
    }
    if (!memberId) { const m = findMember(t, members); if (m) { memberId = m.id; i++; continue; } }
    if (matchesWord(t, USUAL)) { usual = true; i++; continue; }
    if (matchesWord(t, YES)) { confirm = confirm || 'yes'; i++; continue; }
    if (matchesWord(t, NO) && i + 1 < tokens.length && readNumber(tokens, i + 1, lang) && (pending !== null || lastFilled)) {
      if (pending !== null) pending = null;
      else { delete fields[lastFilled]; field = lastFilled; fieldFilledAfterKeyword = false; }
      i++; continue;
    }
    if (matchesWord(t, NO)) { confirmBeforeNo = confirm; confirm = 'no'; i++; continue; }
    unparsed.push(t); i++;
  }
  if (pending !== null) loose.push(pending);

  // Amounts with no keyword at all follow the register's column order; the read-back must confirm them.
  // Columns already said to be zero ("100, no loan") are skipped.
  let assumed = false;
  if (loose.length && Object.values(fields).every(v => v === 0)) {
    const open = FIELDS.filter(f => !(f in fields));
    const n = Math.min(loose.length, open.length);
    loose.slice(0, n).forEach((v, k) => { fields[open[k]] = v; });
    assumed = n > 0;
    loose.splice(0, n);
  }
  if (request) {
    delete fields.repayment;
    if (assumed) { for (const f of FIELDS) delete fields[f]; assumed = false; }
  }
  // A bare "ना" / "ना जी" is a no; inside a sentence ("है ना") it is only a tag.
  if (!confirm && raw.length <= 2 && raw[0] === 'ना') confirm = 'no';
  return { memberId, fields, assumed, confirm, usual, leftover: loose, unparsed,
    request, absent: absent && !Object.keys(fields).length };
}

/** Attendance turn: "Lakshmi present, Meena varala" or "ellarum vandhachu, Meena mattum varala". */
const CONJ = ['और', 'aur', 'and', 'व', 'మరియు', 'ಮತ್ತು', 'மற்றும்', 'ഉം'];
export function parseAttendance(text, { members = [] } = {}) {
  const tokens = tokenize(text);
  const status = {};
  const statusNear = i => {
    const window = tokens.slice(i + 1, i + 4);
    // Stop the window at the next name so "Lakshmi Meena absent" marks only Meena absent.
    const cut = window.findIndex(t => findMember(t, members));
    const scope = cut === -1 ? window : window.slice(0, cut);
    if (scope.some(t => matchesWord(t, ABSENT))) return 'absent';
    if (scope.some(t => matchesWord(t, PRESENT))) return 'present';
    if (cut === -1) return null;
    // A run of names shares one status only when joined by "और / and" or three or more long;
    // "Lakshmi Meena absent" still reads as Lakshmi called present, Meena absent.
    const inRun = t => t && (findMember(t, members) || CONJ.includes(t));
    let s0 = i; while (s0 > 0 && inRun(tokens[s0 - 1])) s0--;
    let j = i + 1; while (inRun(tokens[j])) j++;
    const runTokens = tokens.slice(s0, j);
    const joined = runTokens.some(t => CONJ.includes(t)), run = runTokens.filter(t => !CONJ.includes(t)).length;
    if (!joined && run < 3) return null;
    const after = tokens.slice(j, j + 3);
    if (after.some(t => matchesWord(t, ABSENT))) return 'absent';
    if (after.some(t => matchesWord(t, PRESENT))) return 'present';
    return null;
  };
  if (tokens.some(t => matchesWord(t, ALL))) {
    const allIdx = tokens.findIndex(t => matchesWord(t, ALL));
    const s = statusNear(allIdx) || 'present';
    members.forEach(m => { status[m.id] = s; });
  }
  // "everyone except Meena", "शबाना के सिवाय", "Shabana ko chhodkar", "மீனா தவிர": those names are absent.
  // English puts the name after the word; Hindi and Tamil put it before.
  const excepted = new Set();
  tokens.forEach((t, k) => {
    if (!matchesWord(t, EXCEPT)) return;
    const after = ['except', 'besides'].includes(t);
    for (let j = after ? k + 1 : k - 1; after ? j <= k + 3 : j >= k - 3; j += after ? 1 : -1) if (tokens[j]) excepted.add(j);
    if (['सिवाय', 'सिवा', 'siwa', 'sivay', 'sivaay'].includes(t)) for (let j = k + 1; j <= k + 3; j++) if (tokens[j]) excepted.add(j);
  });
  tokens.forEach((t, i) => {
    const m = findMember(t, members);
    if (m) status[m.id] = excepted.has(i) ? 'absent' : statusNear(i) || 'present';   // a name read out alone is a roll-call "present"
  });
  return status;
}

// A promised or explicitly unpaid amount needs a new statement of today's payment.
export function needsPaymentClarification(text) {
  const words = tokenize(text).join(' ');
  return /(?:डालने|देने|भरने|चुकाने|करने|जमा करने) वाल[ाीे]|(?:डालू|दू|करू|भरू|चुकाऊ)[ंँ]?ग[ाी]|नहीं (?:दिया|दी|दिए|जमा किय[ाे])|\b(?:will (?:pay|deposit|save)|going to (?:pay|deposit)|did not pay|haven't paid|not paid)\b|கட்டவில்லை|செலுத்தவில்லை|கட்டுவேன்|செலுத்துவேன்|போடப்போறேன்/i.test(words);
}

// "What did you ask?" / "say it again": the speaker wants the last prompt repeated, not a clarification.
export function asksRepeat(text) {
  const words = tokenize(text).join(' ');
  // Every meeting language: "repeat" as a loanword in each script, then native "again / once more / didn't hear".
  return /रिपीट|ரிப்பீட்|রিপিট|રિપીટ|ਰਿਪੀਟ|ରିପିଟ|ریپیٹ|আবার বলুন|আবার বলো|আকৌ কওক|আকৌ কোৱা|पुन्हा सांगा|पुन्हा बोला|परत सांगा|ફરીથી|ફરી બોલો|ਦੁਬਾਰਾ|ਫਿਰ ਤੋਂ|ପୁଣି ଥରେ|ପୁଣିଥରେ|ପୁଣି କୁହ|دوبارہ|پھر سے|سمجھ نہیں|फेरि भन्नुहोस्|फेरि भन|फेर कहू|फेर सँ|परत सांग|ꯑꯃꯨꯛ ꯍꯟꯅ|ᱟᱨᱦᱚᱸ|ఇంకోసారి|ఇంకొకసారి|ఇంకో సారి|ఇంకొక సారి|మళ్ళీ|మళ్లీ|రిపీట్|అర్థం కాలేదు|అర్ధం కాలేదు|వినపడలేదు|వినబడలేదు|వినిపించలేదు|ఏమన్నారు|ఏం అడిగారు|ಮತ್ತೊಮ್ಮೆ|ಇನ್ನೊಮ್ಮೆ|ಇನ್ನೊಂದ್ಸಲ|ರಿಪೀಟ್|ಅರ್ಥ ಆಗಲಿಲ್ಲ|ಕೇಳಿಸಲಿಲ್ಲ|വീണ്ടും|ഒന്നുകൂടി|ഒന്നൂടെ|റിപ്പീറ്റ്|മനസ്സിലായില്ല|കേട്ടില്ല|\b(?:inkosari|inkokasari|malli cheppandi|artham kaledu|innomme|mattomme|veendum|onnukoodi)\b|एक बार (?:और|फिर)|^फिर से$|^phir se$|क्या (?:पूछा|बोला|बोले|कहा|कहे|चीज़|चीज)|फिर से (?:बोल|पूछ|कह|बता)|दोबारा|समझ नहीं|सुनाई नहीं|\b(?:what did you (?:say|ask)|repeat|say (?:that |it )?again|pardon|come again|didn ?t (?:hear|understand)|kya (?:poocha|pucha|bola|kaha)|phir se|dobara|enna (?:sonneenga|ketteenga|sonninga|kettinga)|marupadi|puriyala)\b|என்ன (?:கேட்ட|சொன்ன)|மறுபடி|திரும்ப(?:ச்)? சொல்|புரியல|புரியவில்லை|கேட்கல/i.test(words);
}

// Roll call answered with a word, not a yes/no: "आई है", "हाज़िर", "नहीं आई", "छुट्टी पर है".
export function rollCallAnswer(text) {
  const tokens = tokenize(text);
  if (tokens.some(t => matchesWord(t, ABSENT)) || tokens.some((t, i) => matchesWord(t, CAME) && [tokens[i - 1], tokens[i + 1]].some(n => n && matchesWord(n, NOT)))) return 'absent';
  if (tokens.some(t => matchesWord(t, PRESENT))) return 'present';
  return null;
}

export function asksExpectedCash(text) {
  const words = tokenize(text).join(' ');
  return /कितन[ाीे]|होना चाहिए|\b(?:how much|expected|should (?:it|there) be|kitna|kitne|evlo|evvalavu)\b|எவ்வளவு|எவ்ளோ|இருக்க வேண்டும்/i.test(words);
}

/** Cash-box count at the close: returns the first amount heard, or null. */
export function parseAmount(text, lang = 'ta') {
  const tokens = tokenize(text);
  for (let i = 0; i < tokens.length; i++) {
    if (isArticle(tokens, i, lang)) continue;
    const n = readNumber(tokens, i, lang);
    if (n) return n.value;
  }
  return null;
}

export function formatINR(n) {
  const neg = n < 0; n = Math.abs(Math.round(n));
  const s = String(n);
  const head = s.slice(0, -3), tail = s.slice(-3);
  const grouped = head ? head.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + tail : tail;
  return (neg ? '-₹' : '₹') + grouped;
}
