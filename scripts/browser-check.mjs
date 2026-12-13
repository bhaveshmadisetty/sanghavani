// Real-browser check: plays the Tamil demo meeting end to end and runs a typed Hindi meeting.
// Uses the Playwright install in ../.runtime (shared with the sibling project). No microphone is used.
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
  await page.waitForSelector('[data-demo="thamarai"]');
  await page.screenshot({ path: shot('home.png'), fullPage: true });
  console.log('PASS home renders with no key');

  // Tamil demo meeting, start to sealed summary.
  await page.click('[data-demo="thamarai"]');
  await page.waitForFunction(() => document.querySelectorAll('.member.done').length >= 2, null, { timeout: 120000 });
  await page.screenshot({ path: shot('meeting-tamil.png'), fullPage: true });
  await page.waitForSelector('#done:not([hidden])', { timeout: 240000 });
  const summary = await page.textContent('#summary');
  assert.match(summary, /லட்சுமி: savings ₹100, repayment ₹500, interest ₹50 → savings ₹2,500, loan ₹4,500/, '"same as usual" entry');
  assert.match(summary, /கவிதா: savings ₹100, repayment ₹500/, 'Kavitha correction applied');
  assert.match(summary, /மீனா: absent/);
  assert.match(summary, /பாத்திமா: savings ₹150, fine ₹20/);
  assert.match(summary, /Total collected: ₹2,600/);
  assert.match(summary, /Cash counted: ₹2,600 ✓/);
  assert.match(await page.textContent('#log'), /செல்வி: சேமிப்பு 3100 ரூபாய், மீதி கடன் 8000/, 'mid-meeting question answered');
  assert.match(await page.textContent('#sealNote'), /verified ✓/);
  await page.screenshot({ path: shot('done-tamil.png'), fullPage: true });
  console.log('PASS Tamil demo meeting: attendance, usual entry, a question, a correction, cash match, verified seal');

  // Group ledger: health, reminders and a question answered from the books.
  await page.click('#newBtn');
  await page.waitForSelector('#groupView:not([hidden])');
  assert.match(await page.textContent('#healthBox'), /3\/5/);
  assert.match(await page.textContent('#flagList'), /Selvi: no instalment/);
  await page.fill('#askInput', 'யார் தவணை கட்டல?');
  await page.click('#askForm button[type=submit]');
  await page.waitForFunction(() => /செல்வி/.test(document.querySelector('#askLog').textContent), null, { timeout: 15000 });
  await page.screenshot({ path: shot('ledger-tamil.png'), fullPage: true });
  console.log('PASS group ledger: Panchasutra 3/5, reminders, question answered');

  // Tanglish: the same screen in English letters, and back.
  await page.click('#engineBtn');
  await page.click('#scriptBtn');
  await page.click('#settings button[value=save]');
  assert.match(await page.textContent('#gvTitle'), /thaamarai magalir suya udhavik kuzhu/);
  assert.match(await page.textContent('#askLog'), /selvi/, 'existing answers are converted too');
  await page.screenshot({ path: shot('ledger-tanglish.png'), fullPage: true });
  await page.click('#engineBtn');
  await page.click('#scriptBtn');
  await page.click('#settings button[value=save]');
  assert.match(await page.textContent('#gvTitle'), /தாமரை/);
  console.log('PASS Tanglish toggle: Tamil shown in English letters and back');

  // A new group of our own, then a typed English meeting using "same as usual".
  await page.click('#backBtn');
  await page.click('#newGroupBtn');
  await page.fill('#editorForm [name=name]', 'Test Kuzhu');
  await page.selectOption('#editorForm [name=lang]', 'en');
  await page.fill('.member-row:not(.head) [data-f=name]', 'Anita');
  await page.fill('.member-row:not(.head) [data-f=savings]', '500');
  await page.fill('.member-row:not(.head) [data-f=loan]', '1000');
  await page.click('#addMemberBtn');
  await page.fill('.member-row:not(.head):nth-child(3) [data-f=name]', 'Banu');
  await page.click('#saveGroupBtn');
  await page.waitForSelector('#groupView:not([hidden])');
  assert.match(await page.textContent('#memberRows'), /Anita.*₹500.*₹1,000/s);
  await page.click('#gvStartBtn');
  const typeIn = async (p, text) => {
    await p.waitForFunction(() => !document.querySelector('#micBtn').classList.contains('speaking'), null, { timeout: 20000 });
    await p.fill('#typeInput', text);
    await p.click('#typeForm button');
    await p.waitForTimeout(300);
  };
  await typeIn(page, 'Anita Banu present');
  await typeIn(page, 'yes');
  await typeIn(page, 'same as usual');
  await page.waitForSelector('#pending:not([hidden])', { timeout: 8000 }).catch(async e => { console.log(await page.textContent('#log')); throw e; });
  assert.match(await page.textContent('#pending'), /Interest₹10/);
  await typeIn(page, 'yes');
  await typeIn(page, 'savings 100');
  await typeIn(page, 'yes');
  await typeIn(page, '210 in the box');
  await page.waitForSelector('#yesBtn:text("Confirm & close")');
  await page.locator('.member.done').filter({hasText:'Banu'}).click();
  await typeIn(page, 'savings 200');
  await typeIn(page, 'yes');
  await typeIn(page, '310 in the box');
  await page.click('#yesBtn:text("Confirm & close")');
  await page.waitForSelector('#done:not([hidden])', { timeout: 20000 });
  await page.click('#newBtn');
  await page.waitForSelector('#groupView:not([hidden])');
  assert.match(await page.textContent('#memberRows'), /Anita.*₹600/s, 'balances carried forward');
  assert.match(await page.textContent('#pastList'), /collected ₹310/);
  await page.reload();
  await page.waitForSelector('[data-open]');
  assert.match(await page.textContent('#groupCards'), /Test Kuzhu/, 'saved across reloads');
  console.log('PASS own group: created, typed meeting with usual entry, balances and history saved');

  // Typed Hindi meeting (the no-microphone path), on a phone-sized screen.
  const phone = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true });
  phone.on('pageerror', e => errors.push(e.message));
  await phone.goto(base);
  assert.equal(await phone.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'home: no horizontal scroll');
  await phone.click('[data-start="ujala"]');
  const type = async text => {
    await phone.waitForFunction(() => !document.querySelector('#micBtn').classList.contains('speaking'), null, { timeout: 20000 });
    await phone.fill('#typeInput', text);
    await phone.click('#typeForm button');
    await phone.waitForTimeout(300);
  };
  await type('Sunita Rekha haazir');
  assert.equal(await phone.locator('#memberList .member.absent').count(), 0, 'unmentioned members remain unconfirmed');
  for (const name of ['गीता', 'पूजा', 'शबाना']) {
    await phone.waitForFunction(n => document.querySelector('#prompt').textContent.includes(n), name);
    await type('नहीं');
  }
  await type('हाँ');
  await type('bachat sau, kisht dedh hazaar');
  await phone.waitForSelector('#pending:not([hidden])');
  assert.match(await phone.textContent('#pending'), /₹1,500/);
  assert.equal(await phone.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'no horizontal scroll');
  await phone.screenshot({ path: shot('phone-hindi.png'), fullPage: true });
  await type('हाँ');
  await type('रेखा बचत 100');
  await type('हाँ');
  await type('डिब्बे में सोलह सौ रुपये');   // 1600 = 100 + 1500 + 100? no: 1700 expected -> mismatch
  await phone.waitForSelector('#closeAnywayBtn:not([hidden])');
  await type('सत्रह सौ');
  await phone.click('#yesBtn:text("Confirm & close")');
  await phone.waitForSelector('#done:not([hidden])', { timeout: 20000 });
  assert.match(await phone.textContent('#summary'), /Total collected: ₹1,700/);
  console.log('PASS typed Hindi meeting on phone: correction-free entries, cash mismatch caught, then matched');

  await phone.click('#newBtn');
  await phone.waitForSelector('#groupView:not([hidden])');
  assert.equal(await phone.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'ledger page: no horizontal scroll');
  await phone.screenshot({ path: shot('phone-ledger.png'), fullPage: true });
  await phone.click('#gvEditBtn');
  await phone.waitForSelector('#editor[open]');
  await phone.screenshot({ path: shot('phone-editor.png') });
  console.log('PASS phone: ledger page and group editor fit a 390px screen');

  assert.deepEqual(errors, [], 'no page errors');
  console.log('PASS no console or page errors');
} finally {
  await browser.close();
  server.close();
}
