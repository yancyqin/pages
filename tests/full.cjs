// The whole deck in headless Chrome over file:// (the way it is really opened), driven with the real mouse and keyboard:
// the four playable cards on slide 5, the scoring solid on slide 8, the room coming apart on slide 9, a dot on slide 10, the slider and PRESS START on slide 12, Q&A and enrollment, then the two backup slides and → through everything.
// Takes about two minutes. The lucasacademy.org card needs the network; when it is unreachable that one check is a WARN, not a failure.
//
//   node tests/full.cjs
const path = require('path');
const { OUT, SWEEP, openChrome, pos, state, frames, sweep, checks } = require('./lib.cjs');

(async () => {
  const c = checks();
  const { browser, page, errors } = await openChrome();
  const esc = () => page.evaluate(() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })));
  const clickCentre = async sel => { const b = await page.locator(sel).boundingBox(); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); };

  // ---- slide 5: eight cards, four playable
  await page.evaluate(() => Deck.go(4, 0));
  await page.waitForTimeout(900);
  const cards = await page.evaluate(() => [...document.querySelectorAll('.gcard')].map(e => e.classList.contains('playable')));
  c.ok('slide 5 has 8 cards, 4 of them playable', cards.length === 8 && cards.filter(Boolean).length === 4, cards);

  const plays = { 2: 'coaster', 4: 'site', 5: 'bible', 6: 'kerr' };
  for (const i of [2, 4, 5, 6]) {
    const id = plays[i];
    await page.locator('.gcard').nth(i).click();
    await page.waitForTimeout(1300);
    await clickCentre('.gcard.drawn .g-play');
    await page.waitForTimeout(id === 'site' ? 9000 : 4500);
    const s = await state(page, 'topics');
    c.ok(id + ': ▶ opens it inside the slide (one iframe)', s.open === id && (await frames(page)) === 1, s);
    c.ok(id + ': has its own "单独打开" link', await page.evaluate(() => !!document.querySelector('.demo-pane:not([hidden]) .embed-link')));
    const fr = page.frames().find(f => f !== page.mainFrame() && f.url() !== 'about:blank');
    let inside = null;
    try {
      if (!fr) inside = 'no frame';
      else if (id === 'site') inside = await fr.evaluate(() => document.title + ' | video ' + [...document.querySelectorAll('video')].map(v => (v.paused ? 'paused' : 'playing')).join(','));
      else if (id === 'bible') inside = await fr.evaluate(() => innerWidth + 'px | ' + document.body.innerText.slice(0, 80).replace(/\n+/g, ' | '));
      else inside = await fr.evaluate(() => 'canvases=' + document.querySelectorAll('canvas').length);
    } catch (e) { inside = 'ERR ' + e.message.slice(0, 120); }
    if (id === 'site') c.soft('site: lucasacademy.org loads and its hero video plays (needs network)', /Lucas Academy/.test(inside) && /playing/.test(inside), inside);
    else if (id === 'bible') c.ok('bible: phone-width Bible Memory at 约翰福音 3:16', /^(3\d\d|4[01]\d)px/.test(inside) && /3:16/.test(inside), inside);
    else c.ok(id + ': draws a canvas', inside === 'canvases=1', inside);
    await page.screenshot({ path: path.join(OUT, 'full-s5-' + id + '.png') });
    if (id === 'bible' && fr) {
      await fr.evaluate(() => { const b = [...document.querySelectorAll('button')].find(e => e.innerText.trim() === 'Start recall'); if (b) b.click(); });
      await page.waitForTimeout(1300);
      const recall = await fr.evaluate(() => document.body.innerText.slice(0, 60).replace(/\n+/g, ' | '));
      c.ok('bible: playable inside the deck (reaches the recall round)', /RECALL|Rebuild/i.test(await fr.evaluate(() => document.body.innerText.slice(0, 200))), recall);
    }
    await page.evaluate(() => window.focus());
    await esc();
    await page.waitForTimeout(400);
    const s1 = await state(page, 'topics');
    c.ok(id + ': Esc closes the demo and unloads it', s1.open === null && s1.drawn === i && (await frames(page)) === 0, s1);
    await esc();
    await page.waitForTimeout(900);
    c.ok(id + ': Esc again sends the card home', (await state(page, 'topics')).drawn === null);
  }
  await page.locator('.gcard').nth(1).click();
  await page.waitForTimeout(1300);
  c.ok('a card that is not playable has no ▶', !(await page.evaluate(() => !!document.querySelector('.gcard.drawn .g-play'))));
  await page.screenshot({ path: path.join(OUT, 'full-s5-card.png') });
  await esc();
  await page.waitForTimeout(900);
  // leave with a demo open: nothing may keep running
  await page.locator('.gcard').nth(6).click();
  await page.waitForTimeout(1200);
  await clickCentre('.gcard.drawn .g-play');
  await page.waitForTimeout(2500);
  await page.evaluate(() => { window.focus(); Deck.next(); });
  await page.waitForTimeout(700);
  c.ok('leaving slide 5 with a demo open unloads it', (await pos(page)) === '6.1' && (await frames(page)) === 0);

  // ---- slide 8: the eight-pointed solid in the crystal ball — a pip, an axis name, hover turns a point into profile, a click on a point
  await page.evaluate(() => Deck.go(7, 0));
  await page.waitForTimeout(1500);
  const ax = i => page.locator('.s8r .rate-axes li').nth(i);
  let r8 = await state(page, 'rate');
  const pre = await page.$$eval('.s8r .rate-axes li', ls => ls.map(l => +l.dataset.score));
  const lo8 = Math.min(...pre);
  c.ok('slide 8: eight axes (4 工程 + 4 游戏设计), each with a leader line, opening on the scores in index.html',
    r8.ready && r8.scores.length === 8 && r8.lines === 8 && (await page.locator('.s8r .rate-col').count()) === 2 &&
    pre.every(v => v >= 1 && v <= 5) && JSON.stringify(r8.scores) === JSON.stringify(pre), { r8, pre });
  c.ok('slide 8: the opening scores are spread out, with exactly one shortest point', Math.max(...pre) - lo8 >= 2 && pre.filter(v => v === lo8).length === 1, pre);
  c.ok('slide 8: the solid is the hull of the 8 points, 3 points a face: 12 faces, 18 edges, and the readout says so',
    r8.solid === 'hull' && r8.faces === 12 && r8.edges === 18 && r8.q === '8 个点 · 12 个面 · 18 条棱', r8);
  await ax(5).locator('.pip').nth(0).click();
  await ax(3).locator('.ax-name').click();
  await ax(1).hover();
  await page.waitForTimeout(1800);
  r8 = await state(page, 'rate');
  c.ok('slide 8: a pip and an axis name each set a score', r8.scores[5] === 1 && r8.scores[3] === (pre[3] >= 5 ? 1 : pre[3] + 1), r8);
  c.ok('slide 8: hovering an axis turns its point sideways towards its label and shows its question', r8.active === 1 && r8.facing > 0.95 && r8.q.indexOf(r8.names[1]) === 0, r8);
  await page.mouse.move(800, 850);
  await page.waitForTimeout(300);
  // the corner nearest the camera, clicked just inside its tip (a hull face picks its nearest corner)
  const near = (await state(page, 'rate')).front.reduce((b, z, i, a) => (z > a[b] ? i : b), 0);
  const tip = await page.evaluate(i => Deck.ctrls.rate._tipScreen(i, 0.9), near);
  await page.mouse.move(tip.x, tip.y);
  await page.waitForTimeout(200);
  const tip2 = await page.evaluate(i => Deck.ctrls.rate._tipScreen(i, 0.9), near);
  await page.mouse.click(tip2.x, tip2.y);
  await page.waitForTimeout(300);
  r8 = await state(page, 'rate');
  c.ok('slide 8: clicking a corner in the ball picks its axis', r8.focus === near, { near, r8 });
  await page.screenshot({ path: path.join(OUT, 'full-s8.png') });
  await page.locator('#rate-reset').click();
  c.ok('slide 8: 重新打分 puts every axis back to its score in index.html', JSON.stringify((await state(page, 'rate')).scores) === JSON.stringify(pre));

  // ---- slide 9: the Van Gogh room comes apart, one note per step
  await page.evaluate(() => Deck.go(8, 0));
  await page.waitForTimeout(900);
  let a9 = await state(page, 'anatomy');
  c.ok('slide 9: starts whole, with no notes', a9.ready && a9.step === 0 && a9.seen === 0 && a9.lines === 0, a9);
  for (let k = 0; k < 6; k++) { await page.keyboard.press('ArrowRight'); await page.waitForTimeout(500); }
  await page.waitForTimeout(2000);
  a9 = await state(page, 'anatomy');
  c.ok('slide 9: six steps open six notes, each with a leader line', a9.step === 6 && a9.seen === 6 && a9.lines === 6 && a9.ceiling > 0.9, a9);
  c.ok('slide 9: the colour note carries swatches read from the murals', a9.swatches >= 3, a9);
  await page.screenshot({ path: path.join(OUT, 'full-s9.png') });
  await page.locator('#an-notes li').nth(1).click();
  await page.waitForTimeout(400);
  c.ok('slide 9: clicking a note goes back to its step', (await pos(page)) === '9.3' && (await state(page, 'anatomy')).seen === 2);
  for (let k = 0; k < 5; k++) { await page.keyboard.press('ArrowRight'); await page.waitForTimeout(300); }
  c.ok('slide 9: → after the last note goes to slide 10', (await pos(page)) === '10.1');

  // ---- slide 10: an outer dot shows its text only when clicked
  await page.evaluate(() => Deck.go(9, 0));
  await page.waitForTimeout(1800);
  let dp = await page.evaluate(() => Deck.ctrls.teaching._dotScreen(8));
  await page.mouse.move(dp.x, dp.y);
  await page.waitForTimeout(250);
  dp = await page.evaluate(() => Deck.ctrls.teaching._dotScreen(8));
  await page.mouse.click(dp.x, dp.y);
  await page.waitForTimeout(900);
  let t = await state(page, 'teaching');
  c.ok('slide 10: clicking an outer dot shows its text', t.sel === 8 && !!t.text && t.dots === 27, t);
  // The outer ring moves. A fixed offset from dot 8 can hit a different dot.
  const blank = await page.evaluate(() => {
    const c = Deck.ctrls.teaching;
    const dots = Array.from({ length: c._state().dots }, (_, i) => c._dotScreen(i));
    const rect = document.querySelector('#att-canvas').getBoundingClientRect();
    return [0.3, 0.5, 0.7, 0.8].map(f => ({ x: rect.left + 28, y: rect.top + f * rect.height }))
      .find(pt => dots.every(d => Math.hypot(pt.x - d.x, pt.y - d.y) > 55));
  });
  await page.mouse.click(blank.x, blank.y);
  await page.waitForTimeout(400);
  t = await state(page, 'teaching');
  c.ok('slide 10: clicking away hides it', t.sel === -1 && t.text === null, t);
  for (let k = 0; k < 6; k++) { await page.keyboard.press('ArrowRight'); await page.waitForTimeout(500); }
  c.ok('slide 10: five focus steps, then slide 11', (await pos(page)) === '11.1');

  // ---- slide 12: slider, then PRESS START twice
  await page.evaluate(() => Deck.go(11, 0));
  await page.waitForTimeout(1500);
  const auto = await state(page, 'start');
  c.ok('slide 12: the flower blooms by itself', auto.auto === true && auto.m > 0.05, auto);
  const sl = await page.locator('#bloom-range').boundingBox();
  await page.mouse.click(sl.x + sl.width * 0.5, sl.y + sl.height / 2);
  await page.waitForTimeout(900);
  const dragged = await state(page, 'start');
  c.ok('slide 12: the slider takes over', dragged.auto === false && Math.abs(dragged.m - 0.5) < 0.06, dragged);
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(700);
  await page.screenshot({ path: path.join(OUT, 'full-s12-questions.png') });
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(900);
  // the button pulses, so click it by position
  await clickCentre('#press-start');
  await page.waitForTimeout(1500);
  const started = await state(page, 'start');
  c.ok('slide 12: PRESS START starts (stays on 12.3)', started.started === true && (await pos(page)) === '12.3', started);
  await clickCentre('#press-start');
  await page.waitForTimeout(2600);
  c.ok('slide 12: the second press goes to the thank-you slide', (await pos(page)) === '13.1');

  // ---- slide 13
  await page.mouse.click(800, 380);
  await page.waitForTimeout(2200);
  const q = await state(page, 'thanks');
  c.ok('slide 13: a click turns 谢谢 into ?', q.shape === 'q' && (await pos(page)) === '13.2', q);
  for (let k = 0; k < 14; k++) { await page.mouse.click(800, 380); await page.waitForTimeout(2300); }
  const many = await state(page, 'thanks');
  c.ok('slide 13: each answer adds a "!", capped at 12', many.marks === 12, many);
  await page.screenshot({ path: path.join(OUT, 'full-s13.png') });
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(300);
  c.ok('slide 14: enrollment follows Q&A', (await pos(page)) === '14.1' && await page.locator('[data-id="signup"]').isVisible());
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(300);
  c.ok('slides 15–16: the two backups follow enrollment', (await pos(page)) === '15.1' && await page.locator('[data-id="starchess"]').isVisible());
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(300);
  c.ok('slide 16 is the popsicle backup', (await pos(page)) === '16.1' && await page.locator('[data-id="popsicle"]').isVisible());
  await page.keyboard.press('ArrowRight');
  c.ok('the last slide stays put on →', (await pos(page)) === '16.1');

  // ---- every slide and step
  const seq = await sweep(page);
  c.ok('→ walks every slide and step', seq === SWEEP, seq);
  c.ok('16 slides', (await page.evaluate(() => document.querySelector('#ch-count').textContent)) === '16 / 16');

  c.report(errors);
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
