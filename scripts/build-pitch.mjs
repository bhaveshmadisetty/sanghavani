// Prints docs/pitch/pitch.html to output/pdf/Sanghavani-Pitch.pdf (text-based, one 1920×1080 page per slide).
// Uses the Playwright install in ../.runtime, like browser-check.mjs.
import { launchSilent } from './silent-browser.mjs';
import { fileURLToPath } from 'node:url';

const runtime = new URL('../../.runtime/', import.meta.url);
process.env.PLAYWRIGHT_BROWSERS_PATH ||= fileURLToPath(new URL('browsers/', runtime));
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || new URL('tools/node_modules/playwright/index.mjs', runtime).href);

const src = new URL('../docs/pitch/pitch.html', import.meta.url);
const out = fileURLToPath(new URL('../output/pdf/Sanghavani-Pitch.pdf', import.meta.url));

const browser = await launchSilent(chromium);
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
await page.goto(src.href);
await page.pdf({ path: out, width: '1920px', height: '1080px', printBackground: true, preferCSSPageSize: true });
await browser.close();
console.log('wrote', out);
