import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGroupKey, keyFingerprint, passportRecord, signPassport, verifyPassport, tamperToken, verifyUrl } from '../public/passport.js';
import { SEED_GROUPS, seedHistory } from '../public/data.js';
import { meetingsOf } from '../public/insights.js';

const group = SEED_GROUPS.find(g => g.id === 'ujala');
const meetings = () => meetingsOf(structuredClone(seedHistory(new Date('2026-12-13'))), group.id);
const sunita = group.members.find(m => m.name === 'Sunita');

test('the record is worked out from the sealed meetings', () => {
  const ms = meetings();
  const r = passportRecord(sunita, group, ms, '2026-12-13');
  assert.equal(r.n, 'Sunita');
  assert.equal(r.s, sunita.savings);
  assert.equal(r.l, sunita.loan);
  assert.equal(r.h, ms.length);
  assert.ok(r.a <= r.h && r.sv <= r.a);
  assert.match(r.z, /^[0-9A-F]{4}-[0-9A-F]{4}$/);
  assert.equal(r.f <= r.d, true);
});

test('a signed passport verifies, and names the group key that signed it', async () => {
  const key = await createGroupKey();
  const token = await signPassport(passportRecord(sunita, group, meetings(), '2026-12-13'), key);
  const v = await verifyPassport(token);
  assert.equal(v.ok, true);
  assert.equal(v.record.n, 'Sunita');
  assert.equal(v.fingerprint, keyFingerprint(key.publicKey));
  assert.equal(await verifyPassport('#' + token).then(x => x.ok), true);   // pasted with the fragment mark
});

test('changing any number, or swapping in another key, fails the check', async () => {
  const key = await createGroupKey();
  const token = await signPassport(passportRecord(sunita, group, meetings(), '2026-12-13'), key);
  for (const field of ['s', 'l', 'r', 'a']) {
    const v = await verifyPassport(tamperToken(token, field, 1));
    assert.equal(v.ok, false, field);
    assert.equal(v.reason, 'signature');
  }
  // A forger who re-signs with her own key gets a different fingerprint from the group's.
  const other = await createGroupKey();
  const forged = await signPassport({ ...passportRecord(sunita, group, meetings(), '2026-12-13'), s: 99999 }, other);
  const v = await verifyPassport(forged);
  assert.equal(v.ok, true);
  assert.notEqual(v.fingerprint, keyFingerprint(key.publicKey));
});

test('garbage tokens are rejected without throwing', async () => {
  for (const t of ['', 'abc', 'a.b.c', 'not-json.sig', '%%%.%%%']) assert.equal((await verifyPassport(t)).ok, false, t);
});

test('tampered books cannot issue a passport', () => {
  const ms = meetings();
  const entry = Object.values(ms[0].entries)[0];
  entry.fields.savings = (entry.fields.savings || 0) + 500;
  assert.throws(() => passportRecord(sunita, group, ms), /seal check/);
});

test('the QR link keeps the record in the fragment, so no server sees it', () => {
  assert.equal(verifyUrl('https://example.org/', 'AB.CD'), 'https://example.org/verify.html#AB.CD');
});
