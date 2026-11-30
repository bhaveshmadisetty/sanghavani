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

// The longer brief around the steps: who needs what (before), then the numbers and the safeguards (after).
// Formulas follow insights.js and ledger.js with DEFAULT_RULES; groups can change the rules in "Edit group".
const MORE = {
  en: { stepsTitle: 'The meeting, step by step', sections: [
    { h: 'Who needs what', items: [
      'One phone or laptop per group, used by the leader or bookkeeper. Members install nothing; they just speak.',
      'Open the website in Chrome or Edge and allow the microphone. There is no app to install and no account.',
      'Speech works free with the browser’s built-in voice. If whoever runs the server adds a Sarvam API key, Sarvam’s speech and AI are used instead.'] },
    { h: 'How the numbers are worked out', items: [
      'Savings after = her savings so far + what she saves today.',
      'Loan after = her loan − today’s repayment.',
      'Interest due = 1% a month of the loan still outstanding.',
      'Due at the next meeting = fixed savings (₹100) + interest due.',
      'She can borrow up to 2 × her savings − the loan she already has.',
      'Cash expected in the box = cash before the meeting + everything paid today − digital payments.',
      'These are the default rules. Each group sets its own fixed savings, interest rate and loan limit in “Edit group”.'] },
    { h: 'Group health and safety', items: [
      'Health score: the five Panchasutra norms of DAY-NRLM, checked against the books: regular meetings, regular savings, internal lending, timely repayment and books up to date.',
      'Every confirmed entry gets a SHA-256 seal that also covers the seal before it, so changing any old amount breaks every later seal. “Verify books” checks this.',
      'The books stay in this browser. Voice settings → Save backup moves them to another phone.'] }
  ] },
  hi: { stepsTitle: 'बैठक, एक-एक कदम', sections: [
    { h: 'किसे क्या चाहिए', items: [
      'हर समूह के लिए एक फ़ोन या लैपटॉप, जिसे लीडर या हिसाब रखने वाली चलाती हैं। सदस्यों को कुछ इंस्टॉल नहीं करना, बस बोलना है।',
      'वेबसाइट Chrome या Edge में खोलें और माइक की अनुमति दें। कोई ऐप या अकाउंट नहीं चाहिए।',
      'ब्राउज़र की अपनी आवाज़ से यह मुफ़्त चलता है। सर्वर चलाने वाला Sarvam API key जोड़े, तो Sarvam की आवाज़ और AI इस्तेमाल होते हैं।'] },
    { h: 'हिसाब कैसे लगता है', items: [
      'नई बचत = अब तक की बचत + आज की बचत।',
      'बाकी कर्ज़ = कर्ज़ − आज की किस्त।',
      'ब्याज = बाकी कर्ज़ का 1% हर महीने।',
      'अगली बैठक में देना = तय बचत (₹100) + ब्याज।',
      'नया कर्ज़ इतने तक = बचत का 2 गुना − पहले से बाकी कर्ज़।',
      'डिब्बे में होने चाहिए = बैठक से पहले की नकदी + आज का कुल भुगतान − डिजिटल भुगतान।',
      'ये डिफ़ॉल्ट नियम हैं। हर समूह “Edit group” में अपनी तय बचत, ब्याज दर और कर्ज़ सीमा रख सकता है।'] },
    { h: 'समूह की सेहत और सुरक्षा', items: [
      'हेल्थ स्कोर: DAY-NRLM के पाँच पंचसूत्र हिसाब से जाँचे जाते हैं: नियमित बैठक, नियमित बचत, आपसी कर्ज़, समय पर वापसी और अद्यतन हिसाब।',
      'हर पक्की एंट्री पर SHA-256 सील लगती है जिसमें पिछली सील भी शामिल होती है, इसलिए कोई पुरानी रकम बदलने से आगे की सब सीलें टूट जाती हैं। “Verify books” यही जाँचता है।',
      'हिसाब इसी ब्राउज़र में रहता है। Voice settings → Save backup से दूसरे फ़ोन पर ले जा सकते हैं।'] }
  ] },
  ta: { stepsTitle: 'கூட்டம், படிப்படியாக', sections: [
    { h: 'யாருக்கு என்ன தேவை', items: [
      'ஒரு குழுவுக்கு ஒரு போன் அல்லது லேப்டாப், தலைவி அல்லது கணக்கர் பயன்படுத்துவார். உறுப்பினர்கள் எதையும் நிறுவ வேண்டாம்; பேசினால் போதும்.',
      'Chrome அல்லது Edge-ல் இணையதளத்தைத் திறந்து மைக்கை அனுமதியுங்கள். செயலியோ கணக்கோ தேவையில்லை.',
      'உலாவியின் சொந்தக் குரலுடன் இலவசமாக வேலை செய்யும். சர்வரை இயக்குபவர் Sarvam API key சேர்த்தால், Sarvam குரலும் AI-யும் பயன்படும்.'] },
    { h: 'கணக்கீடுகள் எப்படி', items: [
      'புதிய சேமிப்பு = இதுவரை சேமிப்பு + இன்றைய சேமிப்பு.',
      'மீதி கடன் = கடன் − இன்றைய தவணை.',
      'வட்டி = மீதி கடனில் மாதம் 1%.',
      'அடுத்த கூட்டத்தில் செலுத்த வேண்டியது = நிலையான சேமிப்பு (₹100) + வட்டி.',
      'புதிய கடன் வரம்பு = சேமிப்பின் 2 மடங்கு − ஏற்கனவே உள்ள கடன்.',
      'பெட்டியில் இருக்க வேண்டியது = கூட்டத்துக்கு முன் இருந்த பணம் + இன்று செலுத்தியது − டிஜிட்டல் தொகை.',
      'இவை இயல்பு விதிகள். ஒவ்வொரு குழுவும் “Edit group”-ல் தன் சேமிப்பு, வட்டி விகிதம், கடன் வரம்பை அமைக்கலாம்.'] },
    { h: 'குழு நலமும் பாதுகாப்பும்', items: [
      'நல மதிப்பெண்: DAY-NRLM-ன் ஐந்து பஞ்சசூத்திரங்கள் கணக்குடன் சரிபார்க்கப்படுகின்றன: முறையான கூட்டம், முறையான சேமிப்பு, உள் கடன், சரியான நேரத் தவணை, புதுப்பித்த கணக்கு.',
      'உறுதி செய்த ஒவ்வொரு பதிவுக்கும் முந்தைய முத்திரையையும் உள்ளடக்கிய SHA-256 முத்திரை கிடைக்கும்; பழைய தொகையை மாற்றினால் பின் வரும் எல்லா முத்திரைகளும் உடையும். “Verify books” இதைச் சரிபார்க்கிறது.',
      'கணக்குகள் இந்த உலாவியிலேயே இருக்கும். Voice settings → Save backup மூலம் வேறு போனுக்கு மாற்றலாம்.'] }
  ] },
  bn: { stepsTitle: 'সভা, ধাপে ধাপে', sections: [
    { h: 'কার কী লাগবে', items: [
      'প্রতি গোষ্ঠীর জন্য একটি ফোন বা ল্যাপটপ, নেত্রী বা হিসাবরক্ষক চালাবেন। সদস্যদের কিছু ইনস্টল করতে হয় না, শুধু বলতে হয়।',
      'Chrome বা Edge-এ ওয়েবসাইট খুলে মাইক্রোফোনের অনুমতি দিন। কোনো অ্যাপ বা অ্যাকাউন্ট লাগে না।',
      'ব্রাউজারের নিজস্ব কণ্ঠে বিনামূল্যে চলে। সার্ভার যিনি চালান তিনি Sarvam API key দিলে Sarvam-এর কণ্ঠ ও AI ব্যবহার হয়।'] },
    { h: 'হিসাব কীভাবে হয়', items: [
      'নতুন সঞ্চয় = এ পর্যন্ত সঞ্চয় + আজকের সঞ্চয়।',
      'বাকি ঋণ = ঋণ − আজকের কিস্তি।',
      'সুদ = বাকি ঋণের মাসে 1%।',
      'পরের সভায় দেয় = নির্দিষ্ট সঞ্চয় (₹100) + সুদ।',
      'নতুন ঋণের সীমা = সঞ্চয়ের 2 গুণ − আগের বাকি ঋণ।',
      'বাক্সে থাকার কথা = সভার আগের নগদ + আজকের মোট জমা − ডিজিটাল পেমেন্ট।',
      'এগুলো ডিফল্ট নিয়ম। প্রতিটি গোষ্ঠী “Edit group”-এ নিজের সঞ্চয়, সুদের হার ও ঋণসীমা ঠিক করতে পারে।'] },
    { h: 'গোষ্ঠীর স্বাস্থ্য ও নিরাপত্তা', items: [
      'স্বাস্থ্য স্কোর: DAY-NRLM-এর পাঁচটি পঞ্চসূত্র হিসাবের সঙ্গে মিলিয়ে দেখা হয়: নিয়মিত সভা, নিয়মিত সঞ্চয়, অভ্যন্তরীণ ঋণ, সময়মতো ফেরত আর হালনাগাদ খাতা।',
      'প্রতিটি নিশ্চিত এন্ট্রিতে SHA-256 সিল পড়ে, যাতে আগের সিলও থাকে; পুরনো কোনো অঙ্ক বদলালে পরের সব সিল ভেঙে যায়। “Verify books” এটাই যাচাই করে।',
      'হিসাব এই ব্রাউজারেই থাকে। Voice settings → Save backup দিয়ে অন্য ফোনে নেওয়া যায়।'] }
  ] },
  te: { stepsTitle: 'సమావేశం, దశలవారీగా', sections: [
    { h: 'ఎవరికి ఏమి కావాలి', items: [
      'ప్రతి సంఘానికి ఒక ఫోన్ లేదా ల్యాప్‌టాప్, నాయకురాలు లేదా లెక్కలు రాసేవారు వాడతారు. సభ్యులు ఏమీ ఇన్‌స్టాల్ చేయనక్కర్లేదు; మాట్లాడితే చాలు.',
      'Chrome లేదా Edgeలో వెబ్‌సైట్ తెరిచి మైక్‌కు అనుమతి ఇవ్వండి. యాప్ గానీ ఖాతా గానీ అవసరం లేదు.',
      'బ్రౌజర్ సొంత గొంతుతో ఉచితంగా పనిచేస్తుంది. సర్వర్ నడిపేవారు Sarvam API key జోడిస్తే, Sarvam గొంతు, AI వాడతారు.'] },
    { h: 'లెక్కలు ఎలా వేస్తారు', items: [
      'కొత్త పొదుపు = ఇప్పటి వరకు పొదుపు + ఈరోజు పొదుపు.',
      'మిగిలిన రుణం = రుణం − ఈరోజు వాయిదా.',
      'వడ్డీ = మిగిలిన రుణంపై నెలకు 1%.',
      'తర్వాతి సమావేశంలో కట్టాల్సింది = నిర్ణీత పొదుపు (₹100) + వడ్డీ.',
      'కొత్త రుణ పరిమితి = పొదుపుకు 2 రెట్లు − ఇప్పటికే ఉన్న రుణం.',
      'పెట్టెలో ఉండాల్సింది = సమావేశానికి ముందు నగదు + ఈరోజు చెల్లించినది − డిజిటల్ చెల్లింపులు.',
      'ఇవి డిఫాల్ట్ నియమాలు. ప్రతి సంఘం “Edit group”లో తన పొదుపు, వడ్డీ రేటు, రుణ పరిమితి పెట్టుకోవచ్చు.'] },
    { h: 'సంఘం ఆరోగ్యం, భద్రత', items: [
      'ఆరోగ్య స్కోరు: DAY-NRLM ఐదు పంచసూత్రాలను లెక్కలతో సరిచూస్తారు: క్రమమైన సమావేశాలు, క్రమమైన పొదుపు, అంతర్గత రుణాలు, సకాలంలో తిరిగి చెల్లింపు, తాజా లెక్కలు.',
      'నిర్ధారించిన ప్రతి ఎంట్రీకి ముందటి ముద్రను కూడా కలిపిన SHA-256 ముద్ర పడుతుంది; పాత మొత్తం ఏది మార్చినా తర్వాతి ముద్రలన్నీ విరిగిపోతాయి. “Verify books” దీన్ని సరిచూస్తుంది.',
      'లెక్కలు ఈ బ్రౌజర్‌లోనే ఉంటాయి. Voice settings → Save backup తో వేరే ఫోన్‌కు మార్చవచ్చు.'] }
  ] },
  mr: { stepsTitle: 'बैठक, टप्प्याटप्प्याने', sections: [
    { h: 'कोणाला काय लागते', items: [
      'प्रत्येक गटासाठी एक फोन किंवा लॅपटॉप, प्रमुख किंवा हिशोब ठेवणारी वापरते. सदस्यांना काहीही इन्स्टॉल करायचे नाही; फक्त बोलायचे.',
      'Chrome किंवा Edge मध्ये वेबसाइट उघडा आणि मायक्रोफोनला परवानगी द्या. ॲप किंवा खाते लागत नाही.',
      'ब्राउझरच्या स्वतःच्या आवाजाने मोफत चालते. सर्व्हर चालवणाऱ्याने Sarvam API key जोडल्यास Sarvam चा आवाज आणि AI वापरले जातात.'] },
    { h: 'हिशोब कसा होतो', items: [
      'नवी बचत = आजवरची बचत + आजची बचत.',
      'उरलेले कर्ज = कर्ज − आजचा हप्ता.',
      'व्याज = उरलेल्या कर्जावर दरमहा 1%.',
      'पुढच्या बैठकीत द्यायचे = ठरलेली बचत (₹100) + व्याज.',
      'नव्या कर्जाची मर्यादा = बचतीच्या 2 पट − आधीचे उरलेले कर्ज.',
      'पेटीत असायला हवे = बैठकीपूर्वीची रोख + आज भरलेले सर्व − डिजिटल पेमेंट.',
      'हे मूळ नियम आहेत. प्रत्येक गट “Edit group” मध्ये आपली बचत, व्याजदर आणि कर्जमर्यादा ठरवू शकतो.'] },
    { h: 'गटाचे आरोग्य आणि सुरक्षा', items: [
      'आरोग्य गुण: DAY-NRLM ची पाच पंचसूत्रे हिशोबाशी तपासली जातात: नियमित बैठका, नियमित बचत, अंतर्गत कर्ज, वेळेवर परतफेड आणि अद्ययावत हिशोब.',
      'प्रत्येक पक्क्या नोंदीवर आधीच्या शिक्क्यासह SHA-256 शिक्का बसतो; कोणतीही जुनी रक्कम बदलली तर पुढचे सर्व शिक्के तुटतात. “Verify books” हेच तपासते.',
      'हिशोब याच ब्राउझरमध्ये राहतो. Voice settings → Save backup ने दुसऱ्या फोनवर नेता येतो.'] }
  ] }
};

function renderSections(el, sections) {
  if (!el) return;
  el.replaceChildren(...sections.flatMap(s => [
    Object.assign(document.createElement('h4'), { className: 'how-h', textContent: s.h }),
    Object.assign(document.createElement('ul'), { className: 'how-list' })
  ]));
  el.querySelectorAll('ul').forEach((ul, k) => ul.replaceChildren(
    ...sections[k].items.map(t => Object.assign(document.createElement('li'), { textContent: t }))));
}

const KEY = 'sanghavani.pageLang';

function stored() {
  try { const v = localStorage.getItem(KEY); return TEXT[v] ? v : 'en'; } catch { return 'en'; }
}

export function applyPageLanguage(code) {
  const lang = TEXT[code] ? code : 'en';
  const t = TEXT[lang];
  document.documentElement.lang = lang;
  const more = MORE[lang];
  document.querySelectorAll('[data-ui]').forEach(el => { el.textContent = t[el.dataset.ui] ?? more[el.dataset.ui] ?? TEXT.en[el.dataset.ui]; });
  renderSections(document.getElementById('howBefore'), more.sections.slice(0, 1));
  renderSections(document.getElementById('howAfter'), more.sections.slice(1));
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
