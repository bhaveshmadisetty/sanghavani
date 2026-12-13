// Credit passport: one member's record from the group's sealed books, signed with the
// group's own key (ECDSA P-256, WebCrypto) so a bank can check it was not changed.
// The signed record travels in the URL fragment of verify.html: it never reaches a
// server, so verification works on a static host and nothing is stored by us.
// Pure ES module, shared by the browser and the Node tests. No network, no keys of ours.
import { sha256 } from './sha256.js';
import { verifyChain, finalSeal, shortSeal } from './ledger.js';

const ALGO = { name: 'ECDSA', namedCurve: 'P-256' };
const SIGN = { name: 'ECDSA', hash: 'SHA-256' };
const subtle = () => {
  if (!globalThis.crypto?.subtle) throw new Error('Signing needs a secure page (https or localhost).');
  return globalThis.crypto.subtle;
};

const b64u = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const encodeJSON = obj => b64u(new TextEncoder().encode(JSON.stringify(obj)));
const decodeJSON = s => JSON.parse(new TextDecoder().decode(unb64u(s)));

/** A new signing key pair for a group, as JWKs so it fits in the books and the backup file. */
export async function createGroupKey() {
  const pair = await subtle().generateKey(ALGO, true, ['sign', 'verify']);
  const [publicKey, privateKey] = await Promise.all([subtle().exportKey('jwk', pair.publicKey), subtle().exportKey('jwk', pair.privateKey)]);
  return { publicKey: { kty: publicKey.kty, crv: publicKey.crv, x: publicKey.x, y: publicKey.y }, privateKey, created: new Date().toISOString().slice(0, 10) };
}

/** Short, speakable fingerprint of a group's public key, printed on its books and bank file. */
export const keyFingerprint = pub => shortSeal(sha256(`${pub.crv}|${pub.x}|${pub.y}`));

/**
 * The member's record, worked out from the meetings on this device (newest first).
 * Refuses when any meeting fails the seal check: tampered books cannot issue a passport.
 */
export function passportRecord(member, group, meetings, today = new Date().toISOString().slice(0, 10)) {
  const held = meetings.filter(m => m.closed);
  if (held.some(m => !verifyChain(m))) throw new Error('The books fail the seal check, so no passport can be issued.');
  const mine = held.map(m => ({ present: m.attendance[member.id] === 'present', fields: m.entries[member.id]?.fields || {} }));
  const sum = key => mine.reduce((s, x) => s + (x.fields[key] || 0), 0);
  return {
    v: 1,
    g: group.name, gn: group.nativeName || '',
    n: member.name, nn: member.native || '',
    s: member.savings, l: member.loan,                                          // balances today
    h: held.length, a: mine.filter(x => x.present).length,                      // meetings held / attended
    sv: mine.filter(x => x.fields.savings > 0).length,                          // meetings she saved at
    r: sum('repayment'), i: sum('interest'), fn: sum('fine'),                   // paid back, interest, fines
    p: mine.filter(x => x.fields.repayment > 0).length,                       // meetings she repaid at
    f: held.length ? held[held.length - 1].date : null, d: held[0]?.date || null,
    z: held[0] ? shortSeal(finalSeal(held[0])) : null,                          // last meeting seal, as read out and shared
    t: today
  };
}

/** Sign a record with the group's private key. Returns `<payload>.<signature>`, both base64url. */
export async function signPassport(record, key) {
  const body = encodeJSON({ ...record, k: [key.publicKey.x, key.publicKey.y] });
  const priv = await subtle().importKey('jwk', key.privateKey, ALGO, false, ['sign']);
  const sig = new Uint8Array(await subtle().sign(SIGN, priv, new TextEncoder().encode(body)));
  return `${body}.${b64u(sig)}`;
}

/**
 * Check a passport token. ok means the numbers are exactly what the key holder signed;
 * the fingerprint says which group key that was (match it to the group's books or bank file).
 */
export async function verifyPassport(token) {
  const [body, sig, extra] = String(token || '').trim().replace(/^#/, '').split('.');
  if (!body || !sig || extra !== undefined) return { ok: false, reason: 'format' };
  let record;
  try { record = decodeJSON(body); } catch { return { ok: false, reason: 'format' }; }
  if (!Array.isArray(record.k) || record.k.length !== 2) return { ok: false, reason: 'format', record };
  const pub = { kty: 'EC', crv: 'P-256', x: record.k[0], y: record.k[1] };
  let ok = false;
  try {
    const key = await subtle().importKey('jwk', pub, ALGO, false, ['verify']);
    ok = await subtle().verify(SIGN, key, unb64u(sig), new TextEncoder().encode(body));
  } catch { ok = false; }
  return { ok, reason: ok ? null : 'signature', record, fingerprint: keyFingerprint(pub) };
}

/** The same token with one number changed and the old signature kept: for the "try to fake it" check. */
export function tamperToken(token, field = 's', delta = 1000) {
  const [body, sig] = token.split('.');
  const record = decodeJSON(body);
  record[field] = (record[field] || 0) + delta;
  return `${encodeJSON(record)}.${sig}`;
}

export const verifyUrl = (base, token) => `${String(base).replace(/\/+$/, '')}/verify.html#${token}`;
