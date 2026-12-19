// Slide 10 (the gravity field) at retina scale in headless Chrome over file://: frame rate, the five focus steps, the one-line note,
// a dot click with the real mouse. It is the heaviest slide (about 120k particles), so run this after touching js/s10-teaching.js.
//
//   node tests/slide10.cjs
const path = require('path');
const { OUT, openChrome, state, fps, checks } = require('./lib.cjs');

(async () => {
  const c = checks();
  const { browser, page, errors } = await openChrome({ dsf: 2 });
  await page.evaluate(() => Deck.go(9, 0));
  await page.waitForTimeout(3000);

  // owner 2026-12-18: no caption block on this slide. The only words are the title, the chips, the hint and the note beside the method in focus.
  c.ok('no caption block (#att-cap) on the slide', !(await page.evaluate(() => !!document.querySelector('#att-cap'))));
  const rest = await state(page, 'teaching');
  c.ok('27 outer dots, nothing in focus at rest', rest.dots === 27 && rest.focus === -1 && rest.note === '', rest);
  const f0 = await fps(page);
  // 60 is this Mac's refresh cap, not headroom. Below 30 on a laptop means the projector machine will stutter.
  c.ok('overview holds 30 fps or better at 2x (measured ' + f0 + ')', f0 >= 30);
  await page.screenshot({ path: path.join(OUT, 'slide10-overview.png') });

  for (let k = 1; k <= 5; k++) {
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(3600);
    const s = await state(page, 'teaching');
    const on = await page.evaluate(() => document.querySelector('#att-note').classList.contains('on'));
    c.ok('step ' + (k + 1) + ': method ' + k + ' in focus with its one-line note', s.focus === k - 1 && !!s.note && on, s);
    if (k === 1) { const f1 = await fps(page); c.ok('focus view holds 30 fps or better at 2x (measured ' + f1 + ')', f1 >= 30); }
    await page.screenshot({ path: path.join(OUT, 'slide10-focus' + k + '.png') });
  }

  await page.evaluate(() => Deck.go(9, 0));
  await page.waitForTimeout(3200);
  let dp = await page.evaluate(() => Deck.ctrls.teaching._dotScreen(12));
  await page.mouse.move(dp.x, dp.y);
  await page.waitForTimeout(300);
  dp = await page.evaluate(() => Deck.ctrls.teaching._dotScreen(12));
  await page.mouse.click(dp.x, dp.y);
  await page.waitForTimeout(1000);
  const d = await state(page, 'teaching');
  c.ok('a dot shows its text on click', d.sel === 12 && !!d.text, d);
  await page.screenshot({ path: path.join(OUT, 'slide10-dot.png') });

  c.report(errors);
  console.log('screenshots: ' + OUT + '/slide10-*.png');
  await browser.close();
})().catch(e => { console.error(String(e && e.stack || e).slice(0, 900)); process.exit(1); });
