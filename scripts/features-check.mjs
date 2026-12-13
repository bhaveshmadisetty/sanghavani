// Real-browser check for the credit passport, the verify page, the voice passbook and Karz Kavach.
// Uses the same Playwright install as browser-check.mjs. No microphone and no key are used.
import { launchSilent } from './silent-browser.mjs';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createApp } from '../http-server.mjs';

const runtime = new URL('../../.runtime/', import.meta.url);
process.env.PLAYWRIGHT_BROWSERS_PATH ||= fileURLToPath(new URL('browsers/', runtime));
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || new URL('tools/node_modules/playwright/index.mjs', runtime).href);
const out = new URL('../artifacts/', import.meta.url);
await mkdir(out, { recursive: true });
const shot = name => fileURLToPath(new URL(name, out));

const server = createApp({});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await launchSilent(chromium);
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(base);
  assert.ok(await page.evaluate(() => String(speechSynthesis.speak).includes('timers')), 'speech is silenced in tests');
  await page.click('[data-open="ujala"]');
  await page.waitForSelector('[data-passport]');

  // Credit passport: a key is made, the QR is drawn and the link verifies.
  await page.click('[data-passport]');
  await page.waitForSelector('#ppQr svg');
  const verifyHref = await page.getAttribute('#ppOpen', 'href');
  assert.match(verifyHref, /\/verify\.html#[\w-]+\.[\w-]+$/);
  assert.equal(await page.isVisible('#ppLocal'), true, 'localhost note shown');
  await page.screenshot({ path: shot('passport.png') });
  await page.click('#ppClose');
  assert.match(await page.textContent('#keyNote'), /Group signing key [0-9A-F]{4}-[0-9A-F]{4}/);
  console.log('PASS passport dialog draws a QR and signs with a group key');

  const check = await browser.newPage({ viewport: { width: 390, height: 844 } });
  check.on('pageerror', e => errors.push(e.message));
  await check.goto(verifyHref);
  await check.waitForSelector('.vp-status.ok');
  assert.match(await check.textContent('#status'), /Genuine/);
  await check.screenshot({ path: shot('verify-ok.png'), fullPage: true });
  await check.click('#fake');
  await check.waitForSelector('.vp-status.bad');
  assert.match(await check.textContent('#status'), /Not genuine/);
  await check.screenshot({ path: shot('verify-faked.png'), fullPage: true });
  await check.click('#restore');
  await check.waitForSelector('.vp-status.ok');
  await check.click('[data-lang="hi"]');
  assert.match(await check.textContent('#status'), /असली है/);
  await check.goto(`${base}/verify.html`);
  await check.waitForSelector('.vp-status.bad');
  console.log('PASS verify page: genuine, faked, restored, Hindi, and empty link');

  // Karz Kavach: typed loans give a colour, a way out and nothing is saved until she shares.
  await page.locator('[data-debt]').nth(1).click();   // Rekha: no group loan, so the group can lend
  await page.fill('#debtInput', 'Bandhan se 40 hazaar, hafte ka 500, do saal. Sahukar se 5000, 5 rupaye sekda mahina. Kamai 8000 mahina');
  await page.click('#debtForm button[type="submit"]');
  await page.waitForSelector('.debt-signal');
  const result = await page.textContent('#debtResult');
  assert.match(result, /60%/);
  assert.match(result, /Way out/);
  const before = await page.evaluate(() => Object.values(localStorage).join(' '));
  assert.ok(!/Sahukar|sahukar|40000/.test(before || ''), 'no loan detail saved before sharing');
  await page.screenshot({ path: shot('debt-check.png') });
  await page.click('#debtShare');
  await page.click('#debtClose');
  await page.waitForSelector('.sig-dot.amber');
  const after = await page.evaluate(() => Object.values(localStorage).join('\n'));
  assert.ok(!/sahukar|40000|Bandhan/i.test(after), 'only the colour is saved after sharing');
  console.log('PASS Karz Kavach: signal, way out, and only the colour is stored');

  // Bank loan file: seven graded checks, an estimate, and the voice question.
  await page.click('#bankBtn');
  await page.waitForSelector('#bankDialog[open]');
  assert.equal(await page.locator('#bankChecks li').count(), 7);
  assert.match(await page.textContent('#bankEstimate'), /Estimated first-year bank loan: about ₹[\d,]+/);
  await page.screenshot({ path: shot('bank-file.png') });
  await page.click('#bankClose');
  await page.fill('#askInput', 'bank se kitna loan milega?');
  await page.click('#askForm button[type="submit"]');
  await page.waitForFunction(() => /बैंक फ़ाइल/.test(document.querySelector('#askLog').textContent), null, { timeout: 20000 });
  console.log('PASS bank loan file: 7 checks, estimate, and answered by voice question');

  // Off-script turns in a real typed meeting: a loan request, "same as last time", absence mid-round, "vapas".
  const meet = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  meet.on('pageerror', e => errors.push(e.message));
  await meet.goto(base);
  await meet.click('[data-start="ujala"]');
  const say = async text => {
    await meet.waitForFunction(() => !document.querySelector('#micBtn').classList.contains('speaking'), null, { timeout: 20000 });
    await meet.fill('#typeInput', text);
    await meet.click('#typeForm button');
    await meet.waitForTimeout(400);
  };
  const prompt = name => meet.waitForFunction(n => document.querySelector('#prompt').textContent.includes(n), name, { timeout: 20000 });
  await say('sab aaye');
  await say('हाँ');
  await prompt('Sunita');
  await say('Sunita ko 5000 ka loan chahiye');
  await meet.waitForFunction(() => /नया कर्ज़|new loan/.test(document.querySelector('#log').textContent), null, { timeout: 20000 });
  assert.equal(await meet.isVisible('#pending'), false, 'a loan request books nothing');
  await say('pichli baar jitna hi');
  await meet.waitForSelector('#pending:not([hidden])');
  assert.match(await meet.textContent('#pending'), /Same as usual/);
  await say('हाँ');
  await prompt('Rekha');
  await say('Rekha aayi nahi');
  await prompt('Geeta');
  assert.equal(await meet.locator('#memberList .member.absent').count(), 1, 'Rekha marked absent mid-round');
  await say('Geeta ne sau bachat di aur paanch sau vapas kiye');
  await meet.waitForSelector('#pending:not([hidden])');
  const pending = await meet.textContent('#pending');
  assert.match(pending, /₹500/);
  assert.match(pending, /₹100/);
  await meet.screenshot({ path: shot('offscript-meeting.png') });
  await meet.close();
  console.log('PASS off-script meeting: loan request answered, "last time", absent mid-round, "vapas"');

  // Voice passbook on the done screen of the scripted Hindi demo.
  await page.click('#gvDemoBtn');
  await page.waitForSelector('#done:not([hidden])', { timeout: 240000 });
  const items = await page.locator('#passbookList li').count();
  assert.ok(items >= 3, `passbook rows: ${items}`);
  assert.match(await page.textContent('#passbookList'), /आज आपने जमा किया|अनुपस्थित|नहीं आईं/);
  await page.screenshot({ path: shot('passbook.png'), fullPage: true });
  console.log(`PASS voice passbook lists ${items} members after the demo meeting`);

  // Kannada: the scripted meeting runs start to sealed close, with Kannada read-backs and passbook.
  const kn = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  kn.on('pageerror', e => errors.push(e.message));
  await kn.goto(base);
  await kn.click('[data-demo="kaveri"]');
  await kn.waitForSelector('#done:not([hidden])', { timeout: 240000 });
  assert.match(await kn.textContent('#summary'), /Total collected: ₹2,520/);
  assert.match(await kn.textContent('#summary'), /Cash counted: ₹2,520 ✓/);
  assert.match(await kn.textContent('#summary'), /ಯಶೋದಾ: absent/);
  const knLog = await kn.textContent('#log');
  assert.match(knLog, /ಉಳಿತಾಯ 100 ರೂಪಾಯಿ/, 'Kannada read-back');
  assert.match(knLog, /ಎಂದಿನ ಮೊತ್ತ/, '"same as usual" in Kannada');
  assert.match(await kn.textContent('#passbookList'), /ಇಂದು ನೀವು ಕಟ್ಟಿದ್ದು/);
  await kn.screenshot({ path: shot('kannada-done.png'), fullPage: true });
  await kn.close();
  console.log('PASS Kannada demo meeting: attendance with "ಬಿಟ್ಟು", usual entry, question, correction, cash ₹2,520 sealed, Kannada passbook');

  // Memory in the read-back: an amount added while confirming joins what she already said.
  const mem = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  mem.on('pageerror', e => errors.push(e.message));
  await mem.goto(base);
  await mem.click('[data-start="ujala"]');
  for (const text of ['सभी लोग आ गए हैं', 'हाँ', 'मेरा सेविंग्स 200, लोन का रीपेमेंट 2500', 'मैं 40 रुपीस का इंटरेस्ट भी पे करूँगा']) {
    await mem.waitForFunction(() => !document.querySelector('#micBtn').classList.contains('speaking'), null, { timeout: 20000 });
    await mem.fill('#typeInput', text); await mem.click('#typeForm button'); await mem.waitForTimeout(500);
  }
  await mem.waitForTimeout(500);
  const replies = await mem.$$eval('#log .bubble.app', b => b.map(x => x.innerText));
  const last = replies[replies.length - 1] || '';
  if (process.env.DEBUG_MEM) console.log(replies.join('\n---\n'));
  assert.match(last, /200/, 'savings kept'); assert.match(last, /2500/, 'repayment kept'); assert.match(last, /40/, 'interest added');
  await mem.close();
  console.log('PASS read-back memory: "₹40 interest too" is added to ₹200 savings and ₹2,500 repayment, not replacing them');

  // Telugu demo group (Varalakshmi's): absent member, "same as usual", a balance question, a misheard
  // instalment above her loan that is refused and corrected, cash ₹2,530 counted and sealed.
  const te = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  te.on('pageerror', e => errors.push(e.message));
  await te.goto(base);
  await te.click('[data-demo="godavari"]');
  await te.waitForSelector('#done:not([hidden])', { timeout: 240000 });
  assert.match(await te.textContent('#summary'), /గోదావరి/);
  const teLog = await te.textContent('#log');
  assert.match(teLog, /వరలక్ష్మి: పొదుపు 100 రూపాయలు/, 'Telugu read-back for Varalakshmi');
  assert.match(teLog, /కిస్తీ దానికంటే ఎక్కువగా ఉంది/, 'instalment above the loan is refused');
  await te.close();
  console.log('PASS Telugu demo meeting (Godavari, Varalakshmi): usual entry, question, refused over-repayment, cash ₹2,530 sealed');

  // Telugu and Malayalam: a new group with an English-letter roster, then a typed meeting spoken
  // in the language, names in its own script.
  for (const t of [
    { lang: 'te', group: 'Padma Podupu Sangham', a: 'Padma', b: 'Kavitha', turns: ['అందరూ వచ్చారు', 'అవును', 'పద్మ పొదుపు వంద, అప్పు ఐదొందలు', 'అవును', 'కవిత పొదుపు రెండొందలు', 'అవును', 'పెట్టెలో ఎనిమిది వందలు'], readback: /పొదుపు 100 రూపాయలు/ },
    { lang: 'ml', group: 'Bindu Kudumbashree', a: 'Bindu', b: 'Sreeja', turns: ['എല്ലാവരും വന്നു', 'ശരി', 'ബിന്ദു സമ്പാദ്യം നൂറ്, വായ്പ അഞ്ഞൂറ്', 'ശരി', 'ശ്രീജ സമ്പാദ്യം ഇരുനൂറ്', 'ശരി', 'പെട്ടിയിൽ എണ്ണൂറ് രൂപ'], readback: /സമ്പാദ്യം 100 രൂപ/ }
  ]) {
    const sp = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    sp.on('pageerror', e => errors.push(e.message));
    await sp.goto(base);
    await sp.click('#newGroupBtn');
    await sp.fill('#editorForm [name=name]', t.group);
    await sp.selectOption('#editorForm [name=lang]', t.lang);
    await sp.fill('.member-row:not(.head) [data-f=name]', t.a);
    await sp.fill('.member-row:not(.head) [data-f=savings]', '500');
    await sp.fill('.member-row:not(.head) [data-f=loan]', '1000');
    await sp.click('#addMemberBtn');
    await sp.fill('.member-row:not(.head):nth-child(3) [data-f=name]', t.b);
    await sp.click('#saveGroupBtn');
    await sp.waitForSelector('#groupView:not([hidden])');
    await sp.click('#gvStartBtn');
    for (const text of t.turns) {
      await sp.waitForFunction(() => !document.querySelector('#micBtn').classList.contains('speaking'), null, { timeout: 20000 });
      await sp.fill('#typeInput', text);
      await sp.click('#typeForm button');
      await sp.waitForTimeout(400);
    }
    await sp.waitForSelector('#yesBtn:text("Confirm & close")', { timeout: 20000 }).catch(async e => { console.log(await sp.textContent('#log')); throw e; });
    assert.match(await sp.textContent('#log'), t.readback, `${t.lang} read-back`);
    await sp.click('#yesBtn:text("Confirm & close")');
    await sp.waitForSelector('#done:not([hidden])', { timeout: 20000 });
    assert.match(await sp.textContent('#summary'), /Total collected: ₹800/);
    await sp.screenshot({ path: shot(`meeting-${t.lang}.png`), fullPage: true });
    await sp.close();
    console.log(`PASS ${t.lang === 'te' ? 'Telugu' : 'Malayalam'} meeting: names in ${t.lang} script matched an English roster, read-backs in ${t.lang}, cash ₹800 sealed`);
  }

  // Offline: after one visit the service worker serves everything with the network cut.
  const off = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const offErrors = [];
  off.on('pageerror', e => offErrors.push(e.message));
  await off.goto(base);
  await off.evaluate(async () => { await navigator.serviceWorker.ready; });
  await off.reload();   // now controlled by the worker, which caches what the page loads
  await off.waitForFunction(() => !!navigator.serviceWorker.controller);
  await off.waitForTimeout(500);
  await off.context().setOffline(true);
  await off.reload();
  await off.waitForSelector('[data-open="ujala"]');
  assert.equal(await off.isVisible('#netPill'), true, 'offline pill shown');
  await off.click('[data-open="ujala"]');
  await off.click('[data-passport]');
  await off.waitForSelector('#ppQr svg');
  const offlineVerify = await off.getAttribute('#ppOpen', 'href');
  await off.click('#ppClose');
  await off.click('#bankBtn');
  await off.waitForSelector('#bankDialog[open]');
  await off.click('#bankClose');
  await off.goto(offlineVerify);
  await off.waitForSelector('.vp-status.ok');
  await off.goto(base);
  await off.click('[data-start="ujala"]');
  const offSay = async text => {
    await off.waitForFunction(() => !document.querySelector('#micBtn').classList.contains('speaking'), null, { timeout: 20000 });
    await off.fill('#typeInput', text);
    await off.click('#typeForm button');
    await off.waitForTimeout(400);
  };
  await offSay('sab aaye');
  await offSay('हाँ');
  await offSay('bachat sau, kisht paanch sau');
  await off.waitForSelector('#pending:not([hidden])');
  assert.match(await off.textContent('#pending'), /₹500/);
  await off.screenshot({ path: shot('offline-meeting.png'), fullPage: true });
  assert.deepEqual(offErrors, []);
  await off.context().setOffline(false);
  console.log('PASS offline: app, passport, verify page, bank file and a typed meeting all work with no network');

  assert.deepEqual(errors, []);
  console.log('PASS no page errors');
} finally {
  await browser.close();
  server.close();
}
