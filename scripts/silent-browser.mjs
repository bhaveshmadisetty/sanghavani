// Launch the test browser without making any sound. Headless Chromium on Windows still speaks
// speechSynthesis lines through the system voice, so speak() is replaced with a silent stand-in
// that keeps the timing (onstart, then onend) the app waits for. Audio elements are muted too.
const SILENCE = () => {
  const synth = window.speechSynthesis;
  if (!synth) return;
  const timers = new Set();
  synth.speak = u => {
    const t = setTimeout(() => { timers.delete(t); u.onstart?.(new Event('start')); u.onend?.(new Event('end')); },
      Math.min(1200, 150 + String(u.text || '').length * 10));
    timers.add(t);
  };
  synth.cancel = () => { timers.forEach(clearTimeout); timers.clear(); };
};

export async function launchSilent(chromium, options = {}) {
  const browser = await chromium.launch({ headless: true, ...options, args: [...(options.args || []), '--mute-audio'] });
  const newPage = browser.newPage.bind(browser);
  browser.newPage = async (...args) => {
    const page = await newPage(...args);
    await page.addInitScript(SILENCE);
    return page;
  };
  return browser;
}
