export const LANG_NAME = {
  ta: 'Tamil', hi: 'Hindi', en: 'English', as: 'Assamese', bn: 'Bengali',
  brx: 'Bodo', doi: 'Dogri', gu: 'Gujarati', kn: 'Kannada', ks: 'Kashmiri',
  kok: 'Konkani', mai: 'Maithili', ml: 'Malayalam', mni: 'Manipuri',
  mr: 'Marathi', ne: 'Nepali', od: 'Odia', pa: 'Punjabi', sa: 'Sanskrit',
  sat: 'Santali', sd: 'Sindhi', te: 'Telugu', ur: 'Urdu'
};
export const SPEECH_LOCALE = Object.fromEntries(Object.keys(LANG_NAME).map(lang => [lang, lang + '-IN']));
export const BULBUL_LANGS = new Set(['bn','en','gu','hi','kn','ml','mr','od','pa','ta','te']);
// Languages with their own key-free parser vocabulary and spoken sentences (Tamil, Hindi and English,
// plus Kannada, Telugu and Malayalam). Others are bridged through English with a Sarvam key.
export const NATIVE_LANGS = ['ta', 'hi', 'en', 'kn', 'te', 'ml'];
