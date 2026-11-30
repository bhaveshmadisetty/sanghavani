// Page language for the home screen and the "How it works" brief. English by default.
// This only changes what people read; the meeting language (top menu) decides what is spoken and heard.
// Elements opt in with data-ui="key"; the brief is rendered into #howList.

export const UI_LANGS = {
  en: 'English', hi: 'हिंदी', ta: 'தமிழ்', bn: 'বাংলা', te: 'తెలుగు', mr: 'मराठी'
};

const TEXT = {
  en: {
    tagline: 'Voice ledger for self-help groups',
    h1a: 'Speak the meeting.',
    h1b: 'Every woman hears her own record.',
    heroP: 'Members report savings and loan repayments in the group’s meeting language. Each member reviews her entry and new balance, and the group can make corrections before closing the register.',
    demo: '▶ Start demo',
    demoNote: 'Full Hindi meeting of the Ujala group, five members, plays by itself',
    groups: 'Your groups',
    newGroup: '+ New group',
    howTitle: 'How it works',
    pageLang: 'Page language',
    steps: [
      'Pick a group and tap “Start meeting”. The meeting runs in the group’s own language: choose it from the menu at the top.',
      'Attendance: the leader says who came, for example “everyone came, only Meena is absent”.',
      'Each member says her savings and loan repayment in one sentence. Typing works too.',
      'Sanghavani reads the entry back with her new balance. She says “yes”, or corrects only what was wrong.',
      'Confirmed entries are sealed. If an amount is changed later, the seal no longer matches.',
      'At the end, the leader says the cash in the box. The app checks it and shares a summary on WhatsApp.'
    ],
    note: 'No account or API key is needed. The books stay in this browser.'
  },
  hi: {
    tagline: 'स्वयं सहायता समूहों का आवाज़ वाला खाता',
    h1a: 'बैठक बोलकर चलाइए।',
    h1b: 'हर महिला अपना हिसाब खुद सुने।',
    heroP: 'सदस्य अपनी बचत और कर्ज़ की किस्त समूह की भाषा में बोलती हैं। हर सदस्य अपनी एंट्री और नया बैलेंस सुनकर जाँचती है, और रजिस्टर बंद होने से पहले समूह गलती सुधार सकता है।',
    demo: '▶ डेमो शुरू करें',
    demoNote: 'उजाला समूह की पूरी हिंदी बैठक, पाँच सदस्य, अपने-आप चलती है',
    groups: 'आपके समूह',
    newGroup: '+ नया समूह',
    howTitle: 'यह कैसे काम करता है',
    pageLang: 'पेज की भाषा',
    steps: [
      'समूह चुनें और “Start meeting” दबाएँ। बैठक समूह की अपनी भाषा में चलती है: ऊपर के मेन्यू से चुनें।',
      'हाज़िरी: लीडर बताती हैं कौन आया, जैसे “सब आए हैं, सिर्फ़ मीना नहीं आई”।',
      'हर सदस्य एक वाक्य में अपनी बचत और किस्त बताती है। टाइप भी कर सकते हैं।',
      'संघवाणी एंट्री और नया बैलेंस पढ़कर सुनाता है। सदस्य “हाँ” कहती है, या सिर्फ़ गलत हिस्सा ठीक करती है।',
      'पक्की एंट्री सील हो जाती है। बाद में कोई रकम बदली जाए तो सील मेल नहीं खाती।',
      'आख़िर में लीडर डिब्बे की नकदी बताती हैं। ऐप उसे मिलाता है और WhatsApp पर सारांश भेजता है।'
    ],
    note: 'कोई अकाउंट या API key नहीं चाहिए। हिसाब इसी ब्राउज़र में रहता है।'
  },
  ta: {
    tagline: 'சுய உதவிக் குழுக்களுக்கான குரல் கணக்கேடு',
    h1a: 'கூட்டத்தைப் பேசியே நடத்துங்கள்.',
    h1b: 'ஒவ்வொரு பெண்ணும் தன் கணக்கைத் தானே கேட்கிறாள்.',
    heroP: 'உறுப்பினர்கள் தங்கள் சேமிப்பையும் கடன் தவணையையும் குழுவின் மொழியில் சொல்கிறார்கள். ஒவ்வொருவரும் தன் பதிவையும் புதிய இருப்பையும் கேட்டுச் சரிபார்க்கிறார்; பதிவேட்டை மூடும் முன் குழு திருத்தங்கள் செய்யலாம்.',
    demo: '▶ டெமோவைத் தொடங்கு',
    demoNote: 'உஜாலா குழுவின் முழு இந்தி கூட்டம், ஐந்து உறுப்பினர்கள், தானாக ஓடும்',
    groups: 'உங்கள் குழுக்கள்',
    newGroup: '+ புதிய குழு',
    howTitle: 'இது எப்படி வேலை செய்கிறது',
    pageLang: 'பக்கத்தின் மொழி',
    steps: [
      'ஒரு குழுவைத் தேர்ந்தெடுத்து “Start meeting” அழுத்துங்கள். கூட்டம் குழுவின் மொழியில் நடக்கும்: மேலே உள்ள பட்டியலில் தேர்வு செய்யுங்கள்.',
      'வருகை: தலைவி யார் வந்தார்கள் என்று சொல்கிறார், எ.கா. “எல்லாரும் வந்தாச்சு, மீனா மட்டும் வரல”.',
      'ஒவ்வொரு உறுப்பினரும் ஒரே வாக்கியத்தில் சேமிப்பையும் தவணையையும் சொல்கிறார். தட்டச்சும் செய்யலாம்.',
      'சங்கவாணி பதிவையும் புதிய இருப்பையும் படித்துக் காட்டுகிறது. அவர் “சரி” என்கிறார், அல்லது தவறான பகுதியை மட்டும் திருத்துகிறார்.',
      'உறுதி செய்த பதிவுகள் முத்திரையிடப்படுகின்றன. பிறகு ஒரு தொகை மாற்றப்பட்டால் முத்திரை பொருந்தாது.',
      'இறுதியில் தலைவி பெட்டியில் உள்ள பணத்தைச் சொல்கிறார். செயலி அதைச் சரிபார்த்து WhatsApp-ல் சுருக்கத்தைப் பகிர்கிறது.'
    ],
    note: 'கணக்கு அல்லது API key தேவையில்லை. கணக்குகள் இந்த உலாவியிலேயே இருக்கும்.'
  },
  bn: {
    tagline: 'স্বনির্ভর গোষ্ঠীর জন্য কণ্ঠস্বরের খাতা',
    h1a: 'কথা বলেই সভা চালান।',
    h1b: 'প্রত্যেক নারী নিজের হিসাব নিজে শোনেন।',
    heroP: 'সদস্যরা গোষ্ঠীর ভাষায় তাঁদের সঞ্চয় ও ঋণের কিস্তি বলেন। প্রত্যেকে নিজের এন্ট্রি আর নতুন ব্যালান্স শুনে যাচাই করেন, আর খাতা বন্ধের আগে গোষ্ঠী ভুল শুধরে নিতে পারে।',
    demo: '▶ ডেমো শুরু করুন',
    demoNote: 'উজালা গোষ্ঠীর পুরো হিন্দি সভা, পাঁচজন সদস্য, নিজে থেকেই চলে',
    groups: 'আপনার গোষ্ঠী',
    newGroup: '+ নতুন গোষ্ঠী',
    howTitle: 'এটি কীভাবে কাজ করে',
    pageLang: 'পাতার ভাষা',
    steps: [
      'একটি গোষ্ঠী বেছে “Start meeting” চাপুন। সভা চলে গোষ্ঠীর নিজের ভাষায়: ওপরের মেনু থেকে বেছে নিন।',
      'হাজিরা: নেত্রী বলেন কে কে এসেছেন, যেমন “সবাই এসেছে, শুধু মীনা আসেনি”।',
      'প্রত্যেক সদস্য এক বাক্যে সঞ্চয় আর কিস্তি বলেন। টাইপও করা যায়।',
      'সংঘবাণী এন্ট্রি আর নতুন ব্যালান্স পড়ে শোনায়। সদস্য “হ্যাঁ” বলেন, বা শুধু ভুল অংশটি ঠিক করেন।',
      'নিশ্চিত এন্ট্রি সিল হয়ে যায়। পরে কোনো অঙ্ক বদলালে সিল আর মেলে না।',
      'শেষে নেত্রী বাক্সের নগদ টাকার পরিমাণ বলেন। অ্যাপ তা মিলিয়ে দেখে এবং WhatsApp-এ সারাংশ পাঠায়।'
    ],
    note: 'কোনো অ্যাকাউন্ট বা API key লাগে না। হিসাব এই ব্রাউজারেই থাকে।'
  },
  te: {
    tagline: 'స్వయం సహాయక సంఘాల కోసం గొంతుతో నడిచే ఖాతా పుస్తకం',
    h1a: 'మాట్లాడుతూనే సమావేశం నడపండి.',
    h1b: 'ప్రతి మహిళ తన లెక్కను తానే వింటుంది.',
    heroP: 'సభ్యులు సంఘం భాషలో తమ పొదుపు, రుణ వాయిదా చెబుతారు. ప్రతి సభ్యురాలు తన ఎంట్రీ, కొత్త నిల్వ విని సరిచూసుకుంటుంది; రిజిస్టర్ మూసే ముందు సంఘం తప్పులు సరిదిద్దవచ్చు.',
    demo: '▶ డెమో ప్రారంభించండి',
    demoNote: 'ఉజాలా సంఘం పూర్తి హిందీ సమావేశం, ఐదుగురు సభ్యులు, తనంతట తానే నడుస్తుంది',
    groups: 'మీ సంఘాలు',
    newGroup: '+ కొత్త సంఘం',
    howTitle: 'ఇది ఎలా పనిచేస్తుంది',
    pageLang: 'పేజీ భాష',
    steps: [
      'ఒక సంఘాన్ని ఎంచుకుని “Start meeting” నొక్కండి. సమావేశం సంఘం భాషలోనే జరుగుతుంది: పైన ఉన్న మెనూ నుండి ఎంచుకోండి.',
      'హాజరు: నాయకురాలు ఎవరు వచ్చారో చెబుతారు, ఉదా. “అందరూ వచ్చారు, మీనా ఒక్కరే రాలేదు”.',
      'ప్రతి సభ్యురాలు ఒకే వాక్యంలో పొదుపు, వాయిదా చెబుతుంది. టైప్ కూడా చేయవచ్చు.',
      'సంఘవాణి ఎంట్రీని, కొత్త నిల్వను చదివి వినిపిస్తుంది. ఆమె “అవును” అంటుంది, లేదా తప్పున్న భాగాన్ని మాత్రమే సరిచేస్తుంది.',
      'నిర్ధారించిన ఎంట్రీలకు ముద్ర పడుతుంది. తర్వాత ఏ మొత్తం మార్చినా ముద్ర సరిపోలదు.',
      'చివరగా నాయకురాలు పెట్టెలోని నగదు చెబుతారు. యాప్ దాన్ని సరిచూసి WhatsAppలో సారాంశం పంపుతుంది.'
    ],
    note: 'ఖాతా లేదా API key అవసరం లేదు. లెక్కలు ఈ బ్రౌజర్‌లోనే ఉంటాయి.'
  },
  mr: {
    tagline: 'बचत गटांसाठी आवाजावर चालणारी वही',
    h1a: 'बोलून बैठक चालवा.',
    h1b: 'प्रत्येक स्त्री स्वतःचा हिशोब स्वतः ऐकते.',
    heroP: 'सदस्य गटाच्या भाषेत आपली बचत आणि कर्जाचा हप्ता सांगतात. प्रत्येक सदस्य आपली नोंद आणि नवी शिल्लक ऐकून तपासते, आणि रजिस्टर बंद करण्यापूर्वी गट चुका दुरुस्त करू शकतो.',
    demo: '▶ डेमो सुरू करा',
    demoNote: 'उजाला गटाची पूर्ण हिंदी बैठक, पाच सदस्य, आपोआप चालते',
    groups: 'तुमचे गट',
    newGroup: '+ नवा गट',
    howTitle: 'हे कसे काम करते',
    pageLang: 'पानाची भाषा',
    steps: [
      'गट निवडा आणि “Start meeting” दाबा. बैठक गटाच्या स्वतःच्या भाषेत चालते: वरच्या मेनूतून निवडा.',
      'हजेरी: प्रमुख सांगतात कोण आले, उदा. “सगळे आले, फक्त मीना आली नाही”.',
      'प्रत्येक सदस्य एका वाक्यात बचत आणि हप्ता सांगते. टाइपही करता येते.',
      'संघवाणी नोंद आणि नवी शिल्लक वाचून दाखवते. ती “हो” म्हणते, किंवा फक्त चुकलेला भाग दुरुस्त करते.',
      'पक्क्या नोंदींवर शिक्का बसतो. नंतर कोणतीही रक्कम बदलली तर शिक्का जुळत नाही.',
      'शेवटी प्रमुख पेटीतील रोख रक्कम सांगतात. ॲप ती पडताळते आणि WhatsApp वर सारांश पाठवते.'
    ],
    note: 'खाते किंवा API key लागत नाही. हिशोब याच ब्राउझरमध्ये राहतो.'
  }
};

const KEY = 'sanghavani.pageLang';

function stored() {
  try { const v = localStorage.getItem(KEY); return TEXT[v] ? v : 'en'; } catch { return 'en'; }
}

export function applyPageLanguage(code) {
  const lang = TEXT[code] ? code : 'en';
  const t = TEXT[lang];
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-ui]').forEach(el => { el.textContent = t[el.dataset.ui] ?? TEXT.en[el.dataset.ui]; });
  const list = document.getElementById('howList');
  if (list) list.replaceChildren(...t.steps.map(s => Object.assign(document.createElement('li'), { textContent: s })));
  const pick = document.getElementById('pageLang');
  if (pick) { pick.value = lang; pick.setAttribute('aria-label', t.pageLang); pick.title = t.pageLang; }
}

export function initPageLanguage() {
  const pick = document.getElementById('pageLang');
  if (!pick) return;
  for (const [code, name] of Object.entries(UI_LANGS)) pick.add(new Option(name, code));
  pick.addEventListener('change', () => {
    try { localStorage.setItem(KEY, pick.value); } catch { /* private mode: still applies for this visit */ }
    applyPageLanguage(pick.value);
  });
  applyPageLanguage(stored());
}
