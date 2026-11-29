// Tamil script -> Tanglish (Tamil written in English letters, the way people type it on WhatsApp):
// "லட்சுமி சேமிப்பு நூறு" -> "latchumi semippu nooru". Display only: speech and parsing keep Tamil script.
// Consonant sounds follow spoken Tamil: க is k at a word start or doubled, g between vowels or after ங்;
// த is th at a start, dh between vowels or after ந்/ன்; and so on.

const VOWELS = { 'அ': 'a', 'ஆ': 'aa', 'இ': 'i', 'ஈ': 'ee', 'உ': 'u', 'ஊ': 'oo', 'எ': 'e', 'ஏ': 'e', 'ஐ': 'ai', 'ஒ': 'o', 'ஓ': 'o', 'ஔ': 'au' };
const SIGNS = { 'ா': 'aa', 'ி': 'i', 'ீ': 'ee', 'ு': 'u', 'ூ': 'oo', 'ெ': 'e', 'ே': 'e', 'ை': 'ai', 'ொ': 'o', 'ோ': 'o', 'ௌ': 'au', 'ௗ': 'au' };
const PULLI = '்';
const BASE = { 'ங': 'ng', 'ஞ': 'nj', 'ண': 'n', 'ந': 'n', 'ம': 'm', 'ய': 'y', 'ர': 'r', 'ல': 'l', 'வ': 'v', 'ழ': 'zh', 'ள': 'l',
  'ன': 'n', 'ஜ': 'j', 'ஷ': 'sh', 'ஸ': 's', 'ஹ': 'h', 'ஶ': 'sh', 'ப': 'p', 'ற': 'r' };

// prev: the consonant before this one when it carried a pulli (else null); between: true between vowels.
function consonant(c, prev, between) {
  switch (c) {
    case 'க': return between || 'ஙரலழளய'.includes(prev) ? 'g' : 'k';
    case 'ச': return prev === 'ஞ' ? 'j' : prev ? 'ch' : 's';
    case 'ட': return prev === 'ட' ? 't' : prev === 'ண' || between ? 'd' : 't';
    case 'த': return prev === 'ந' || prev === 'ன' || between ? 'dh' : 'th';
    case 'ப': return prev === 'ம' ? 'b' : 'p';
    case 'ற': return prev === 'ன' ? 'dr' : 'r';
    default: return BASE[c] ?? c;
  }
}

// A pulli consonant that is about to be doubled is written once: த்த -> th, ச்ச -> ch, ட்ட -> tt, ற்ற -> tr.
function dead(c, next) {
  if (c === next && (c === 'த' || c === 'ச')) return '';
  if (c === 'ற') return next === 'ற' ? 't' : 'r';
  if (c === 'ட') return 't';
  if (c === 'ச') return 'ch';
  if (c === 'த') return 'th';
  if (c === 'ங' && next === 'க') return 'n';   // ங்க -> ng
  if (c === 'ஞ' && (next === 'ச' || next === 'ஜ')) return 'n';   // ஞ்ச -> nj
  if (c === 'க') return 'k';
  return BASE[c] ?? c;
}

const isConsonant = c => /[க-ஹ]/.test(c) && !(c in VOWELS);

export function toTanglish(text) {
  const s = String(text ?? '').normalize('NFC');
  let out = '', prevDead = null, afterVowel = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c in VOWELS) { out += VOWELS[c]; prevDead = null; afterVowel = true; continue; }
    if (c === 'ஃ') { out += 'h'; prevDead = null; afterVowel = false; continue; }
    if (isConsonant(c)) {
      const next = s[i + 1];
      if (next === PULLI) {
        out += dead(c, s[i + 2]);
        prevDead = c; afterVowel = false; i++;
        continue;
      }
      out += consonant(c, prevDead, afterVowel);
      if (next in SIGNS) { out += SIGNS[next]; i++; } else out += 'a';
      prevDead = null; afterVowel = true;
      continue;
    }
    if (c in SIGNS || c === PULLI) continue;   // stray mark
    out += c;
    prevDead = null; afterVowel = false;
  }
  return out;
}

export const hasTamil = text => /[஀-௿]/.test(String(text ?? ''));
