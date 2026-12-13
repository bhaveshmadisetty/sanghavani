// Spoken-number and meeting vocabulary for Kannada, Telugu and Malayalam, in native script and
// in the romanised spellings people type. Tamil lives in parser.js. Pure data, no imports.
// Kannada and Telugu join numbers with oblique forms (ನೂರ ಐವತ್ತು, ఐదు వందల యాభై); Malayalam
// with -റ്റി / -ത്തി (നൂറ്റി അമ്പത്, ആയിരത്തി അഞ്ഞൂറ്). "½" forms (ಒಂದೂವರೆ, ఒకటిన్నర, ഒന്നര) are 1.5.

export const SOUTH = {
  kn: {
    add: {
      'ಸೊನ್ನೆ': 0, 'ಒಂದು': 1, 'ಒಂದ್': 1, 'ಎರಡು': 2, 'ಮೂರು': 3, 'ನಾಲ್ಕು': 4, 'ಐದು': 5, 'ಆರು': 6, 'ಏಳು': 7, 'ಎಂಟು': 8,
      'ಒಂಬತ್ತು': 9, 'ಹತ್ತು': 10, 'ಹನ್ನೊಂದು': 11, 'ಹನ್ನೆರಡು': 12, 'ಹದಿನೈದು': 15, 'ಇಪ್ಪತ್ತು': 20, 'ಇಪ್ಪತ್ತೈದು': 25,
      'ಮೂವತ್ತು': 30, 'ನಲವತ್ತು': 40, 'ನಲ್ವತ್ತು': 40, 'ಐವತ್ತು': 50, 'ಅರವತ್ತು': 60, 'ಎಪ್ಪತ್ತು': 70, 'ಎಪ್ಪತ್ತೈದು': 75,
      'ಎಂಬತ್ತು': 80, 'ತೊಂಬತ್ತು': 90,
      'ಇನ್ನೂರು': 200, 'ಮುನ್ನೂರು': 300, 'ನಾನೂರು': 400, 'ನಾನ್ನೂರು': 400, 'ಐನೂರು': 500, 'ಆರುನೂರು': 600, 'ಆರ್ನೂರು': 600,
      'ಏಳುನೂರು': 700, 'ಎಂಟುನೂರು': 800, 'ಒಂಬೈನೂರು': 900, 'ಒಂಬತ್ತುನೂರು': 900,
      'ಇನ್ನೂರ': 200, 'ಮುನ್ನೂರ': 300, 'ನಾನೂರ': 400, 'ಐನೂರ': 500,
      'ಒಂದೂವರೆ': 1.5, 'ಎರಡೂವರೆ': 2.5, 'ಮೂರೂವರೆ': 3.5,
      sonne: 0, ondu: 1, eradu: 2, mooru: 3, naalku: 4, nalku: 4, aidu: 5, aaru: 6, elu: 7, eelu: 7, entu: 8, ombattu: 9,
      hattu: 10, hadinaidu: 15, ippattu: 20, moovattu: 30, nalavattu: 40, aivattu: 50, aravattu: 60, eppattu: 70,
      embattu: 80, tombattu: 90, innooru: 200, munnooru: 300, naanooru: 400, ainooru: 500, aarunooru: 600,
      elunooru: 700, entunooru: 800, ombainooru: 900, ondoovare: 1.5, eradoovare: 2.5
    },
    mult: {
      'ನೂರು': 100, 'ನೂರ': 100, 'ಸಾವಿರ': 1000, 'ಸಾವಿರದ': 1000, 'ಸಾವಿರಾ': 1000, 'ಲಕ್ಷ': 100000, 'ಲಕ್ಷದ': 100000,
      nooru: 100, noora: 100, saavira: 1000, savira: 1000, saavirada: 1000, laksha: 100000
    },
    suffixes: ['ರೂಪಾಯಿ', 'ರೂಪಾಯ', 'ಕ್ಕೆ', 'ಗೆ', 'ದು', 'ವನ್ನು', 'ನ್ನು', 'ಉ'],
    rupee: ['ರೂಪಾಯಿ', 'ರೂಪಾಯಿಗಳು', 'ರೂ', 'rupaayi', 'roopaayi', 'rupayi'],
    fields: {
      savings: ['ಉಳಿತಾಯ', 'ಉಳಿತಾಯದ', 'ಸೇವಿಂಗ್ಸ್', 'ಸೇವಿಂಗ್', 'ಜಮೆ', 'ulitaaya', 'ulitaya', 'jame'],
      repayment: ['ಸಾಲ', 'ಸಾಲದ', 'ಕಂತು', 'ಮರುಪಾವತಿ', 'ಲೋನ್', 'ಇಎಂಐ', 'saala', 'kantu', 'marupaavati'],
      interest: ['ಬಡ್ಡಿ', 'baddi'],
      fine: ['ದಂಡ', 'ಜುಲ್ಮಾನೆ', 'danda']
    },
    yes: ['ಹೌದು', 'ಸರಿ', 'ಹೂಂ', 'ಹೂ', 'ಓಕೆ', 'haudu', 'hoon'],
    no: ['ಇಲ್ಲ', 'ಬೇಡ', 'ತಪ್ಪು', 'ಅಲ್ಲ', 'beda', 'tappu', 'alla'],
    usual: ['ಎಂದಿನಂತೆ', 'ಮಾಮೂಲಿ', 'ಮಾಮೂಲು', 'ಯಾವಾಗಲೂ', 'ಅದೇ', 'endinante', 'maamuli', 'mamuli', 'yaavaagaloo'],
    last: ['ಹಿಂದಿನ', 'ಕಳೆದ', 'hindina', 'kaleda'],
    time: ['ಸಲ', 'ಬಾರಿ', 'ವಾರ', 'ತರ', 'ಹಾಗೆ', 'sala', 'baari', 'taara'],
    present: ['ಬಂದಿದ್ದಾರೆ', 'ಬಂದಿದ್ದಾಳೆ', 'ಬಂದಿದ್ದೀನಿ', 'ಬಂದಿದ್ದೇನೆ', 'ಬಂದ', 'ಹಾಜರ್', 'ಹಾಜರು', 'ಇದ್ದಾರೆ', 'bandiddaare', 'bandaru', 'haajar'],
    absent: ['ಬಂದಿಲ್ಲ', 'ಬರಲಿಲ್ಲ', 'ಗೈರು', 'ಗೈರುಹಾಜರ್', 'ರಜೆ', 'bandilla', 'baralilla', 'gairu', 'raje'],
    all: ['ಎಲ್ಲರೂ', 'ಎಲ್ಲರು', 'ಎಲ್ಲಾ', 'ellaroo', 'ellaru', 'ella'],
    except: ['ಬಿಟ್ಟು', 'ಹೊರತು', 'bittu'],
    request: ['ಬೇಕು', 'ಬೇಕಾಗಿದೆ', 'ಕೊಡಿ', 'beku', 'kodi']
  },

  te: {
    add: {
      'సున్నా': 0, 'ఒకటి': 1, 'ఒక': 1, 'రెండు': 2, 'మూడు': 3, 'నాలుగు': 4, 'ఐదు': 5, 'అయిదు': 5, 'ఆరు': 6, 'ఏడు': 7,
      'ఎనిమిది': 8, 'తొమ్మిది': 9, 'పది': 10, 'పదిహేను': 15, 'ఇరవై': 20, 'ఇరవైఐదు': 25, 'పాతిక': 25, 'ముప్పై': 30,
      'నలభై': 40, 'యాభై': 50, 'అరవై': 60, 'డెబ్బై': 70, 'ఎనభై': 80, 'తొంభై': 90,
      'రెండొందలు': 200, 'మూడొందలు': 300, 'నాలుగొందలు': 400, 'ఐదొందలు': 500, 'అయిదొందలు': 500, 'ఆరొందలు': 600,
      'ఏడొందలు': 700, 'ఎనిమిదొందలు': 800, 'తొమ్మిదొందలు': 900,
      'రెండొందల': 200, 'మూడొందల': 300, 'నాలుగొందల': 400, 'ఐదొందల': 500, 'ఆరొందల': 600,
      'ఒకటిన్నర': 1.5, 'రెండున్నర': 2.5, 'మూడున్నర': 3.5, 'వెయ్యిన్నర': 1500,
      sunna: 0, okati: 1, oka: 1, rendu: 2, moodu: 3, mudu: 3, naalugu: 4, nalugu: 4, aidu: 5, ayidu: 5, aaru: 6, edu: 7,
      enimidi: 8, tommidi: 9, padi: 10, padihenu: 15, iravai: 20, paathika: 25, muppai: 30, nalabhai: 40, yaabhai: 50,
      yabhai: 50, aravai: 60, debbai: 70, enabhai: 80, tombhai: 90, rendondalu: 200, moodondalu: 300, aidondalu: 500,
      okatinnara: 1.5, rendunnara: 2.5, veyyinnara: 1500
    },
    mult: {
      'వంద': 100, 'వందలు': 100, 'వందల': 100, 'నూరు': 100, 'వెయ్యి': 1000, 'వేయి': 1000, 'వేలు': 1000, 'వేల': 1000,
      'లక్ష': 100000, 'లక్షలు': 100000, 'లక్షల': 100000,
      vanda: 100, vandalu: 100, vandala: 100, veyyi: 1000, velu: 1000, vela: 1000, laksha: 100000, lakshalu: 100000
    },
    suffixes: ['రూపాయలు', 'రూపాయి', 'రూపాయల', 'కి', 'కు', 'లు', 'ని'],
    rupee: ['రూపాయలు', 'రూపాయి', 'రూపాయల', 'రూ', 'rupaayalu', 'rupayalu', 'roopaayalu'],
    fields: {
      savings: ['పొదుపు', 'సేవింగ్స్', 'సేవింగ్', 'జమ', 'podupu', 'podhupu'],
      repayment: ['అప్పు', 'రుణం', 'రుణ', 'కిస్తీ', 'వాయిదా', 'లోన్', 'ఈఎంఐ', 'appu', 'runam', 'kisti', 'vaayidaa', 'vayida'],
      interest: ['వడ్డీ', 'vaddee'],
      fine: ['జరిమానా', 'అపరాధ', 'jarimaana', 'jarimana']
    },
    yes: ['అవును', 'సరే', 'సరి', 'ఓకే', 'హా', 'avunu', 'sare'],
    no: ['కాదు', 'లేదు', 'వద్దు', 'తప్పు', 'kaadu', 'ledu', 'vaddu'],
    usual: ['ఎప్పటిలాగే', 'మామూలుగా', 'మామూలు', 'అదే', 'eppatilaage', 'eppatilage', 'maamoolugaa', 'mamuluga'],
    last: ['పోయిన', 'గత', 'క్రితం', 'poyina', 'gata'],
    time: ['సారి', 'సారీ', 'వారం', 'లాగే', 'saari', 'vaaram'],
    present: ['వచ్చారు', 'వచ్చింది', 'వచ్చాను', 'హాజరు', 'ఉన్నారు', 'vachaaru', 'vachchaaru', 'vachindi', 'haajaru'],
    absent: ['రాలేదు', 'గైర్హాజరు', 'సెలవు', 'raaledu', 'raledu', 'selavu'],
    all: ['అందరూ', 'అందరు', 'అందరం', 'andaroo', 'andaru'],
    except: ['తప్ప', 'tappa'],
    request: ['కావాలి', 'ఇవ్వండి', 'kaavaali', 'kavali', 'ivvandi']
  },

  ml: {
    add: {
      'പൂജ്യം': 0, 'ഒന്ന്': 1, 'ഒരു': 1, 'രണ്ട്': 2, 'മൂന്ന്': 3, 'നാല്': 4, 'അഞ്ച്': 5, 'ആറ്': 6, 'ഏഴ്': 7, 'എട്ട്': 8,
      'ഒമ്പത്': 9, 'ഒൻപത്': 9, 'പത്ത്': 10, 'പതിനഞ്ച്': 15, 'ഇരുപത്': 20, 'ഇരുപത്തഞ്ച്': 25, 'മുപ്പത്': 30,
      'നാൽപ്പത്': 40, 'നാല്പത്': 40, 'അമ്പത്': 50, 'അൻപത്': 50, 'അറുപത്': 60, 'എഴുപത്': 70, 'എഴുപത്തഞ്ച്': 75,
      'എൺപത്': 80, 'തൊണ്ണൂറ്': 90,
      'ഇരുനൂറ്': 200, 'മുന്നൂറ്': 300, 'നാനൂറ്': 400, 'അഞ്ഞൂറ്': 500, 'അറുനൂറ്': 600, 'എഴുനൂറ്': 700, 'എണ്ണൂറ്': 800,
      'തൊള്ളായിരം': 900, 'രണ്ടായിരം': 2000, 'മൂവായിരം': 3000, 'നാലായിരം': 4000, 'അയ്യായിരം': 5000, 'ആറായിരം': 6000,
      'പതിനായിരം': 10000, 'ഇരുപതിനായിരം': 20000, 'മുപ്പതിനായിരം': 30000, 'നാൽപതിനായിരം': 40000, 'നാല്പതിനായിരം': 40000, 'അമ്പതിനായിരം': 50000,
      'ഇരുനൂറ്റി': 200, 'മുന്നൂറ്റി': 300, 'നാനൂറ്റി': 400, 'അഞ്ഞൂറ്റി': 500, 'അറുനൂറ്റി': 600, 'എണ്ണൂറ്റി': 800,
      'രണ്ടായിരത്തി': 2000, 'മൂവായിരത്തി': 3000, 'അയ്യായിരത്തി': 5000,
      'ഒന്നര': 1.5, 'രണ്ടര': 2.5, 'മൂന്നര': 3.5,
      poojyam: 0, onnu: 1, oru: 1, randu: 2, moonnu: 3, naalu: 4, anchu: 5, aaru: 6, ezhu: 7, ettu: 8, ombathu: 9,
      pathu: 10, irupathu: 20, muppathu: 30, naalpathu: 40, ambathu: 50, anpathu: 50, arupathu: 60, ezhupathu: 70,
      enpathu: 80, thonnooru: 90, irunooru: 200, munnooru: 300, naanooru: 400, anjooru: 500, arunooru: 600,
      ezhunooru: 700, ennooru: 800, thollaayiram: 900, randaayiram: 2000, ayyaayiram: 5000, onnara: 1.5, randara: 2.5
    },
    mult: {
      'നൂറ്': 100, 'നൂറ്റി': 100, 'നൂറു': 100, 'ആയിരം': 1000, 'ആയിരത്തി': 1000, 'ലക്ഷം': 100000, 'ലക്ഷത്തി': 100000,
      nooru: 100, nootti: 100, aayiram: 1000, aayirathi: 1000, laksham: 100000
    },
    suffixes: ['രൂപ', 'ക്ക്', 'ഉം', 'ും', 'ന്', 'യും'],
    rupee: ['രൂപ', 'രൂപയും', 'roopa', 'rupa'],
    fields: {
      savings: ['സമ്പാദ്യം', 'നിക്ഷേപം', 'ത്രിഫ്റ്റ്', 'സേവിംഗ്സ്', 'മിച്ചം', 'sampaadyam', 'sambadyam', 'nikshepam', 'thrift'],
      repayment: ['വായ്പ', 'കടം', 'തിരിച്ചടവ്', 'ലോൺ', 'ഗഡു', 'vaaypa', 'vaypa', 'kadam', 'thirichadavu', 'gadu'],
      interest: ['പലിശ', 'palisha', 'palisa'],
      fine: ['പിഴ', 'pizha', 'piza']
    },
    yes: ['അതെ', 'ശരി', 'ഉവ്വ്', 'ഓക്കെ', 'ആ', 'shari', 'uvvu'],
    no: ['ഇല്ല', 'അല്ല', 'വേണ്ട', 'തെറ്റ്', 'thettu'],
    usual: ['പതിവ്', 'പതിവുപോലെ', 'സാധാരണ', 'അതേ', 'pathivu', 'pathivupole', 'saadhaarana'],
    last: ['കഴിഞ്ഞ', 'kazhinja'],
    time: ['തവണ', 'പ്രാവശ്യം', 'ആഴ്ച', 'thavana', 'praavashyam'],
    present: ['വന്നു', 'വന്നിട്ടുണ്ട്', 'ഹാജർ', 'ഉണ്ട്', 'vannu', 'vannittundu', 'haajar'],
    absent: ['വന്നില്ല', 'ഹാജരില്ല', 'ലീവ്', 'അവധി', 'vannilla', 'avadhi'],
    all: ['എല്ലാവരും', 'എല്ലാരും', 'ellaavarum', 'ellaarum'],
    except: ['ഒഴികെ', 'ഒഴിച്ച്', 'ozhike', 'ozhichu'],
    request: ['വേണം', 'തരണം', 'tharanam']
  }
};
