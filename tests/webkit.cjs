// Safari's engine (Playwright WebKit): every slide renders, the WebGL slides draw, the card flip shows the front, → walks the whole deck.
// WebKit under a sandbox cannot open file://, so this goes through a throwaway local server (or DECK_URL if one is already running).
// A real Safari window is still a separate thing to try by hand.
//
//   node tests/webkit.cjs
const path = require('path');
const { OUT, SWEEP, playwright, newestWebKit, serve, watch, state, sweep, checks } = require('./lib.cjs');

(async () => {
  const c = checks();
  const srv = process.env.DECK_URL ? { url: process.env.DECK_URL, close: async () => {} } : await serve();
  const exe = newestWebKit();
  const { webkit } = playwright();
  const browser = await webkit.launch(exe ? { headless: true, executablePath: exe } : { headless: true });
  const page = await browser.newPage({ viewport: { width: 1600, height: 952 } });
  const errors = [];
  watch(page, errors);
  await page.goto(srv.url + 'index.html');
  await page.waitForTimeout(1500);

  c.ok('WebGL is available', await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2')));

  // slide 10: the dust and sheet shaders are the heaviest GLSL in the deck
  await page.evaluate(() => Deck.go(9, 0));
  await page.waitForTimeout(3500);
  await page.screenshot({ path: path.join(OUT, 'webkit-s10.png') });
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(4000);
  const t = await state(page, 'teaching');
  c.ok('slide 10 focuses the first method', t.focus === 0 && !!t.note, t);
  c.ok('slide 10 shows its one-line note', await page.evaluate(() => document.querySelector('#att-note').classList.contains('on')));
  await page.screenshot({ path: path.join(OUT, 'webkit-s10-focus.png') });

  // slide 5: WebKit ignores backface-visibility on <button> cards, so the faces swap visibility mid-flip
  await page.evaluate(() => Deck.go(4, 0));
  await page.waitForTimeout(900);
  await page.locator('.gcard').nth(5).click();
  await page.waitForTimeout(1500);
  const face = await page.evaluate(() => {
    const d = document.querySelector('.gcard.drawn');
    return d ? { front: getComputedStyle(d.querySelector('.g-front')).visibility, back: getComputedStyle(d.querySelector('.g-back')).visibility } : null;
  });
  c.ok('slide 5 drawn card shows its front, not a mirrored back', face && face.front === 'visible' && face.back === 'hidden', face);
  await page.screenshot({ path: path.join(OUT, 'webkit-s5-card.png') });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(900);

  // the other WebGL slides: a screenshot each to look at
  for (const [i, name, wait] of [[3, 's4', 2500], [5, 's6', 2500], [11, 's12', 7600], [12, 's13', 3500], [13, 's14', 500]]) {
    await page.evaluate(g => Deck.go(g, 0), i);
    await page.waitForTimeout(wait);
    await page.screenshot({ path: path.join(OUT, 'webkit-' + name + '.png') });
  }

  const seq = await sweep(page, 320);
  c.ok('→ walks every slide and step', seq === SWEEP, seq);
  c.report(errors);
  console.log('screenshots: ' + OUT + '/webkit-*.png');
  await browser.close();
  await srv.close();
})().catch(e => { console.error(String(e && e.stack || e).slice(0, 900)); process.exit(1); });
