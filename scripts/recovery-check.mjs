import { launchSilent } from './silent-browser.mjs';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createApp } from '../http-server.mjs';

const runtime = new URL('../../.runtime/', import.meta.url);
process.env.PLAYWRIGHT_BROWSERS_PATH ||= fileURLToPath(new URL('browsers/', runtime));
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || new URL('tools/node_modules/playwright/index.mjs', runtime).href);
const server = createApp({});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const browser = await launchSilent(chromium);
try {
  const page = await browser.newPage();
  await page.addInitScript(() => {
    const timer = window.setTimeout;
    window.setTimeout = (fn, ms, ...args) => timer(fn, Math.min(ms, 30), ...args);
  });
  await page.route('**/speech.js', async route => {
    const response = await route.fetch();
    const body = (await response.text()).replace('export function listen(engine, lang, opts)', 'function realListen(engine, lang, opts)');
    await route.fulfill({response, body:body + `
      capabilities.chromeListen = true;
      export function listen() {
        return {promise:new Promise(resolve => { window.deliverOldYes = () => resolve({text:'yes',alternatives:['yes']}); }),
          stop(){}, cancel(){}};
      }`});
  });
  await page.goto('http://127.0.0.1:' + server.address().port);
  await page.selectOption('#meetingLanguage', 'en');
  await page.click('[data-start="ujala"]');
  const turn = async text => {
    await page.fill('#typeInput', text);
    await page.click('#typeForm button');
    await page.waitForFunction(() => !document.querySelector('#typeInput').disabled);
  };
  await turn('Sunita Rekha present');
  for (let i = 0; i < 3; i++) await turn('no');
  await turn('yes');
  await turn('Sunita savings 200 Rekha savings 300');
  assert.equal(await page.locator('#pending').isVisible(), false);
  await turn('savings 300 repayment 700');
  await page.locator('#paymentDetails summary').click();
  await page.fill('#paymentForm [name=digital]', '700');
  await page.fill('#paymentForm [name=received]', '500');
  await page.fill('#paymentForm [name=changeBack]', '200');
  await page.click('#paymentForm button');
  await page.waitForFunction(() => !document.querySelector('#micBtn').classList.contains('speaking'));
  await page.click('#micBtn');
  await turn('yes');
  await turn('savings 50');
  await page.evaluate(() => window.deliverOldYes());
  assert.equal(await page.locator('.member.done').count(), 1);
  await page.fill('#openingForm input', '1200');
  await page.click('#openingForm button');
  await page.reload();
  await page.waitForSelector('#pending:not([hidden])');
  assert.match(await page.locator('#pending').innerText(), /Rekha/);
  assert.equal(await page.locator('.member.done').count(), 1);
  await turn('yes');
  await page.selectOption('#cashScope','receipts');
  await turn('350');
  assert.equal(await page.locator('#yesBtn').innerText(), 'Confirm & close');
  await page.selectOption('#cashScope','box');
  assert.equal(await page.locator('#yesBtn').isVisible(), false);
  await turn('1550');
  await page.click('#yesBtn:text("Confirm & close")');
  const summary = await page.locator('#summary').innerText();
  assert.match(summary, /Total collected: ₹1,050/);
  assert.match(summary, /Digital: ₹700 · Opening cash: ₹1,200 · Expected box: ₹1,550/);
  assert.match(summary, /Cash counted: ₹1,550 ✓/);
  assert.match(await page.locator('#sealNote').innerText(), /verified ✓/);
  console.log('Passed mixed tender, change, opening cash, ambiguous names, draft recovery and final reconciliation.');
} finally {
  await browser.close();
  server.close();
}
