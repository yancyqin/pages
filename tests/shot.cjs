// Screenshots for looking at a slide: the checks only prove that things run, not that they look right.
//
//   node tests/shot.cjs 10            slide 10, first step            -> tests/out/s10.png
//   node tests/shot.cjs 10.3 12.1 5   several at once (slide.step)
//   node tests/shot.cjs --dsf 2 10    at retina scale
//   node tests/shot.cjs --wait 7600 12   wait longer before the shot (slide 12 blooms over ~7 s)
const path = require('path');
const { OUT, openChrome, fps } = require('./lib.cjs');

(async () => {
  const args = process.argv.slice(2);
  let dsf = 1, wait = 3000;
  const jobs = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--dsf') dsf = Number(args[++i]);
    else if (args[i] === '--wait') wait = Number(args[++i]);
    else jobs.push(args[i]);
  }
  if (!jobs.length) { console.log('usage: node tests/shot.cjs [--dsf 2] [--wait ms] <slide[.step]> ...'); return; }
  const { browser, page, errors } = await openChrome({ dsf });
  for (const j of jobs) {
    const [s, st] = j.split('.').map(Number);
    await page.evaluate(g => Deck.go(g[0], g[1]), [s - 1, (st || 1) - 1]);
    await page.waitForTimeout(wait);
    const file = path.join(OUT, 's' + j + '.png');
    await page.screenshot({ path: file });
    console.log(file + '  ' + (await fps(page)) + ' fps');
  }
  if (errors.length) console.log('page errors:\n' + errors.join('\n'));
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
