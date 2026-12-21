// Run with Chrome or WebKit. Optional SITE is the home page URL, including its trailing slash.
const { playwright, newestWebKit, FILE_URL, watch, state, pos, OUT } = require('./lib.cjs');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');

(async () => {
  const site = process.env.SITE;
  const engine = process.env.ENGINE || 'chromium';
  const options = { headless: true };
  if (engine === 'webkit') options.executablePath = newestWebKit() || undefined;
  else {
    const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
    options.executablePath = process.env.CHROME_PATH || (fs.existsSync(chrome) ? chrome : undefined);
    options.args = ['--enable-gpu', '--ignore-gpu-blocklist'];
  }
  const browser = await playwright()[engine].launch(options);
  try {
    const page = await browser.newPage({ viewport: { width: 1600, height: 952 } });
    const errors = [];
    watch(page, errors);
    page.setDefaultTimeout(9000);
    page.on('response', r => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()); });
    const click = sel => page.locator(sel).click();
    const shot = async name => {
      await page.waitForTimeout(600);
      await page.screenshot({ path: path.join(OUT, engine + '-' + name + '.png') });
    };
    const go = async n => {
      await page.evaluate(n => Deck.go(n - 1, 0), n);
      await page.waitForTimeout(500);
    };
    if (site) {
      await page.goto(site);
      assert.equal(await page.locator('.card').count(), 2);
      assert.deepEqual(await page.locator('.card h2').allInnerTexts(), ['AI 创客实验室', '圣诞佳音']);
      for (const img of await page.locator('.art img').all()) assert(await img.evaluate(i => i.complete && i.naturalWidth > 0));
      await click('.card[href="./ai-innovation-lab/"]');
    } else {
      await page.goto(FILE_URL);
    }
    await page.waitForSelector('.s1.active');
    assert.equal(await pos(page), '1.1');
    assert.equal(await page.locator('#ch-home').isVisible(), !!site);
    for (const n of [0, 1]) {
      await click('#evo-line [data-era="' + n + '"]');
      const img = page.locator('.era.on img');
      await img.evaluate(i => i.decode());
      assert.equal(await img.getAttribute('src'), 'assets/art/' + (n ? 'slide-show-nci-1940.webp' : 'papyrus-29822063.webp'));
      const credit = page.locator('.evo-credit:visible');
      assert.match(await credit.innerText(), n ? /National Cancer Institute/ : /Pexels/);
    }
    console.log('ok  entry and both opening photos');
    await click('#ch-contents');
    await click('#ct-list li:nth-child(15) button');
    await page.waitForTimeout(550);
    const game = () => state(page, 'starchess');
    const move = (r, c) => click('.legal[data-r="' + r + '"][data-c="' + c + '"]');
    assert.equal(await pos(page), '15.1');
    assert.equal(await page.locator('.cell').count(), 49);
    assert.equal(await page.locator('.cell.legal').count(), 2);
    assert.equal(await page.locator('.has-star').count(), 9);
    assert.equal(await page.locator('.pc .ship').count(), 2);
    await shot('board');
    const setup = () => page.evaluate(() => Deck.ctrls.starchess._setup({
      stars: [[6,1], [6,2], [6,3], [6,4], [6,5], [3,2], [2,2], [4,4], [5,4]]
    }));
    await setup();
    for (let i = 1; i <= 5; i++) {
      await move(6, i);
      if (i < 5) await page.keyboard.press(i % 2 ? 's' : 'w');
    }
    assert((await game()).over);
    assert.deepEqual((await game()).score, [5,0]);
    assert.equal(await page.locator('.p0 .progress .lit').count(), 5);
    await click('#sc-again');
    assert.equal((await game()).turn, 1);
    await click('#sc-swap');
    for (const v of [1,2]) {
      await click('[data-v="' + v + '"]');
      await setup();
      await move(6,1);
      await move(0,5);
      await move(6,2);
      assert((await game()).grant[1]);
      if (v === 2) {
        assert.equal((await game()).stepsLeft, 1);
        await shot('boost');
        await click('#sc-use');
      }
      assert.equal((await game()).stepsLeft, 2);
      assert((await game()).used[1]);
      await move(0,4);
      assert.equal((await game()).turn, 1);
      await move(0,3);
      assert.equal((await game()).turn, 0);
      await click('.sc-chance .p1');
      assert.match(await page.locator('#sc-log').innerText(), /我觉得还有机会/);
    }
    await click('[data-o="bot"]');
    await move(6,1);
    await page.waitForFunction(() => Deck.ctrls.starchess._state().turn === 0);
    assert.equal(await page.locator('#sc-moves').innerText(), '2 步');
    await click('#sc-new');
    assert.equal(await page.locator('#sc-moves').innerText(), '0 步');
    console.log('ok  spaceships, goal, move history, swaps, both boosts and bot');
    await go(16);
    const spots = { sun: [.15,.15], girl: [.215,.78], arm: [.79,.77], pop: [.52,.31] };
    for (const real of [false, true]) {
      if (real) { spots.arm = [.82,.755]; spots.pop = [.375,.69]; }
      for (const [key, [x,y]] of Object.entries(spots)) {
        await click('#ps-reset');
        if (real) await click('#ps-real');
        const rect = await page.locator('#ps-art').boundingBox();
        await page.mouse.click(rect.x + rect.width*x, rect.y + rect.height*y);
        assert.equal((await state(page, 'popsicle')).pick, key);
        const note = '我的联想 <想一想> & "两美元"';
        await page.fill('#ps-note', note);
        await click('#ps-go');
        await click('#ps-back');
        assert.match(await page.locator('#ps-box').innerText(), /我的联想 <想一想> & "两美元"/);
        assert.equal(await page.locator('.hot.sel').getAttribute('data-k'), key);
        if (key === 'pop' && !real) await shot('drawing');
      }
    }
    await click('#ps-reset');
    await click('.s9 [data-tab=embed]');
    assert(await page.locator('.s9 .embed-load').isVisible());
    await click('.s9 [data-tab=art]');
    console.log('ok  all eight picture targets, story, return, reset and museum tab');
    await go(11);
    for (const card of await page.locator('.loot-card').all()) {
      await card.click();
      assert.equal(await card.getAttribute('aria-expanded'), 'true');
      await card.locator('.loot-reward').evaluate(img => img.decode());
    }
    await page.waitForTimeout(2350);
    await shot('rewards');
    assert(await page.evaluate(() => Deck.stars.has('goals')));
    const before = await page.locator('#star-count').innerText();
    await page.locator('.loot-card').first().click();
    assert.equal(await page.locator('.loot-card.open').count(), 2);
    await page.locator('.loot-card').first().click();
    assert.equal(before, await page.locator('#star-count').innerText());
    console.log('ok  all rewards and one-time award');

    const step = async (to, key = 'ArrowRight') => {
      await page.keyboard.press(key);
      assert.equal(await pos(page), to);
    };
    await step('12.1');
    await page.evaluate(() => Deck.ctrls.start._set(1));
    await page.waitForFunction(() => document.querySelector('#bloom-b2').style.opacity === '1');
    assert.equal(await page.locator('#bloom-b2').innerText(), '还能带走什么？');
    await step('12.2');
    assert.equal(await page.locator('.question-heading').innerText(), '带走问题，带走思考。');
    await click('#p2w-pay');
    await page.waitForFunction(() => document.querySelectorAll('.q-flight .taken').length === 3);
    const bars = () => page.locator('.p2w-bar i').evaluateAll(els => els.map(el => el.style.width));
    assert.deepEqual(await bars(), ['100%', '6%']);
    await click('#p2w-think');
    await click('#p2w-think');
    assert.deepEqual(await bars(), ['26%', '52%']);
    await page.waitForFunction(() => document.querySelectorAll('.q-flight .taken').length === 1);
    await shot('questions');
    await step('12.3');
    await click('#press-start');
    assert.equal(await pos(page), '12.3');
    assert.equal((await state(page, 'start')).started, true);
    await shot('bloom');
    await click('#press-start');
    assert.equal(await pos(page), '13.1');
    await step('13.2');
    assert.equal((await state(page, 'thanks')).shape, 'q');
    await step('14.1');
    await click('.slot[data-d="3"][data-t="5:30–6:30"]');
    assert.match(await page.locator('#myweek .ev.g').innerText(), /5:30–6:30/);
    await click('.cp-tabs [data-c="1"]');
    assert.match(await page.locator('#cp-addr').innerText(), /Diamond Bar/);
    await click('.cp-tabs [data-c="0"]');
    assert.match(await page.locator('#cp-addr').innerText(), /Irvine/);
    await step('15.1');
    await step('14.1', 'ArrowLeft');
    await step('13.2', 'ArrowLeft');
    await step('14.1');
    assert.equal(await page.locator('.slot.on').getAttribute('data-d'), '3');
    console.log('ok  reflection, flight, bloom, Q&A and final enrollment with persistent schedule');
    if (site) {
      for (const [width,height] of [[320,568],[390,844],[844,390],[1024,768],[1280,800]]) {
        await page.setViewportSize({width,height});
        await page.waitForTimeout(180);
        assert(await page.evaluate(() => {
          const nav = document.querySelector('#chrome');
          return nav.scrollWidth <= nav.clientWidth + 1;
        }), 'navigation overflow at ' + width);
        await click('#ch-contents');
        await click('#ct-list li:nth-child(9) button');
        assert.equal(await pos(page), '9.1');
      }
      await click('#ch-home');
      await page.waitForSelector('.card');
      await page.waitForLoadState('load');
      for (const width of [320,390,768,844,1200,1440]) {
        await page.setViewportSize({width,height:800});
        await page.waitForFunction(w => innerWidth === w, width);
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'homepage overflow ' + width);
      }
      console.log('ok  mobile navigation, return and homepage sizes');
    }
    assert.deepEqual(errors, []);
    console.log('ok  no page errors');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode=1; });
