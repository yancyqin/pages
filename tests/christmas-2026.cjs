// 圣诞佳音（public/christmas-2026/）的检查：每一页都能翻到、没有报错、文字不出框；歌词每页 2–4 行，
// 下方的衔接字和下一页对得上；英文歌每一句都有中文翻译，同一句的翻译处处一样；
// 公开版只显示示例信息，钥匙不对也一样；三种特效的两层画布都在画、没有 WebGL 错误，文字前面那层不挡点击。
// 截图在 tests/out/christmas-2026/。各部分同时跑，最多五个页面一起开。
// 用 Chrome 直接打开 index.html（file://），和双击打开一样。
//
//   node tests/christmas-2026.cjs                         全部检查 + 每首歌截标题页和几页歌词
//   node tests/christmas-2026.cjs shot 1 3 12             只截这几页（每首歌各自的风格）
//   node tests/christmas-2026.cjs shot 1 3 12 --fx gold   只截这几页，全场固定金尘
//   CAROLS_PRIVATE=<私有信息.json> node tests/christmas-2026.cjs
//       再用旁边 .key 文件里的钥匙打开，检查真实信息都换上了、翻页和刷新后还在，公开版里一项也没有。
//       私有信息和钥匙放在仓库外面；带真实信息的截图存成 tests/out/christmas-2026/private-*.png（tests/out/ 不进仓库）。
//
// 和别的检查一样，PLAYWRIGHT_DIR 指向装有 playwright 包的目录，CHROME_PATH 指向 Chrome。
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');

const ROOT = path.resolve(__dirname, '../public/christmas-2026');
const OUT = path.join(__dirname, 'out', 'christmas-2026');
fs.mkdirSync(OUT, { recursive: true });
const CHROME = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

function playwright() {
  for (const t of [process.env.PLAYWRIGHT_DIR, 'playwright'].filter(Boolean)) { try { return require(t); } catch (e) { /* next */ } }
  throw new Error('找不到 Playwright。把 PLAYWRIGHT_DIR 指向装有 playwright 包的目录。');
}

async function open(browser, size, query, hash) {
  const page = await browser.newPage({ viewport: size, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text().slice(0, 300)); });
  await page.goto(pathToFileURL(path.join(ROOT, 'index.html')).href + (query || '') + (hash || ''));
  await page.waitForTimeout(500);
  await page.evaluate(() => document.body.classList.add('idle'));   // 截图里不要控制条
  return { page, errors };
}

// 页面上显示的封面信息、节目单的表演者、每首歌标题页的表演者
const shownInfo = () => ({
  church: (document.querySelector('.t-cover .cv-church') || {}).textContent || '',
  cover: [...document.querySelectorAll('.t-cover .cv-info p:not(.cv-church)')].map(p => [...p.childNodes].filter(n => !(n.classList && n.classList.contains('cv-emcee'))).map(n => n.textContent).join('')),
  emcee: [...document.querySelectorAll('.t-cover .cv-emcee, .t-program .pg-emcee')].map(e => e.textContent),
  program: [...document.querySelectorAll('.pg-by')].map(e => e.textContent),
  songs: [...document.querySelectorAll('.t-intro .in-by')].map(e => e.textContent)
});
// 按 content.js（和私有信息）算出应该显示什么。封面一行里用两个以上空格隔开的几段，显示时中间是一个点（CSS 画的，不在文字里）
function expectedInfo(overlay) {
  const window = {};
  eval(fs.readFileSync(path.join(ROOT, 'js/content.js'), 'utf8'));
  const c = window.CAROLS, o = overlay || {};
  const lines = (o.cover && o.cover.lines) || c.cover.lines;
  return {
    church: c.cover.church || '',
    cover: lines.map(l => l.split(/\s{2,}/).join('')),
    emcee: c.cover.emcee ? [0, 0].map(() => (o.cover && o.cover.emcee) || c.cover.emcee) : [],   // 封面一次，节目单一次
    program: c.program.map((p, i) => (o.program && o.program[i].by) || p.by),
    songs: c.songs.map((s, i) => (o.songs && o.songs[i].by) || s.by)
  };
}
function strings(v, out) {
  if (typeof v === 'string') out.push(v);
  else if (v && typeof v === 'object') Object.values(v).forEach(x => strings(x, out));
  return out;
}

// 文字有没有超出自己的区域或舞台
const overflow = () => {
  document.getAnimations().forEach(a => { try { a.finish(); } catch (e) { /* 循环动画不能跳到结尾 */ } });   // 量的是动画结束后的位置
  const cur = Deck.slides[Deck.cur], bad = [];
  const fits = (el, pad) => {
    const r = el.getBoundingClientRect(), s = document.querySelector('#stage').getBoundingClientRect();
    return r.left >= s.left - pad && r.right <= s.right + pad && r.top >= s.top - pad && r.bottom <= s.bottom + pad;
  };
  cur.node.querySelectorAll('h1, h2, p, li, .pg-col button, .near').forEach(el => { if (el.offsetWidth && !fits(el, 1)) bad.push(el.className + ': ' + el.textContent.slice(0, 30)); });
  // 封面的教会名：紧跟在 Sing-along 那行下面，一行
  const church = cur.node.querySelector('.cv-church');
  if (church) {
    if (!church.previousElementSibling || !church.previousElementSibling.classList.contains('cv-tag')) bad.push('教会名不在 Sing-along 下面');
    if (church.getBoundingClientRect().height > parseFloat(getComputedStyle(church).lineHeight) * 1.5) bad.push('教会名折行');
  }
  // 封面的 Host、Director、主持人那一行不折行
  cur.node.querySelectorAll('.cv-row').forEach(r => { if (r.offsetHeight > parseFloat(getComputedStyle(r).lineHeight) * 1.5) bad.push('封面一行折行: ' + r.textContent.slice(0, 20)); });
  // 节目单的主持人：在大标题下面，不碰两栏
  const emcee = cur.node.querySelector('.pg-emcee'), hit = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
  if (emcee) {
    const e = emcee.getBoundingClientRect();
    if (e.top < cur.node.querySelector('.pg-head').getBoundingClientRect().bottom) bad.push('主持人碰到大标题');
    cur.node.querySelectorAll('.pg-col li').forEach(li => { if (hit(e, li.getBoundingClientRect())) bad.push('主持人碰到节目: ' + li.textContent.slice(0, 20)); });
  }
  // 节目单：歌名一行，两栏不碰大标题
  cur.node.querySelectorAll('.pg-title').forEach(t => { if (t.offsetHeight > parseFloat(getComputedStyle(t).lineHeight) * 1.1 || t.scrollWidth > t.clientWidth + 1) bad.push('节目单歌名折行或太宽: ' + t.textContent.slice(0, 20)); });
  const head = cur.node.querySelector('.pg-head');
  if (head) cur.node.querySelectorAll('.pg-col li:first-child').forEach(li => { if (li.getBoundingClientRect().top < head.getBoundingClientRect().bottom) bad.push('节目单碰到大标题'); });
  const lyr = cur.node.querySelector('.lyr');
  if (lyr && (lyr.scrollHeight > lyr.clientHeight + 1 || lyr.scrollWidth > lyr.clientWidth + 1)) bad.push('歌词超出: ' + lyr.scrollWidth + 'x' + lyr.scrollHeight);
  if (lyr) {
    const lh = parseFloat(getComputedStyle(lyr).lineHeight);
    if (lyr.classList.contains('bi')) {
      // 对照：每页 1–4 对，唱的那句一共 1–4 行；对照那一行不折行；唱的那句是中文时也不折行
      const pairs = lyr.querySelectorAll('p.bi');
      if (pairs.length < 1 || pairs.length > 4 || pairs.length !== lyr.querySelectorAll('p').length) bad.push('对照有 ' + pairs.length + ' 对');
      let rows = 0;
      pairs.forEach(p => {
        const main = p.querySelector('.main'), sub = p.querySelector('.sub');
        rows += Math.round(main.offsetHeight / lh);
        if (/[\u3400-\u9fff]/.test(main.textContent) && main.offsetHeight > lh * 1.1) bad.push('中文折行: ' + main.textContent.slice(0, 12));
        if (sub.offsetHeight > parseFloat(getComputedStyle(sub).lineHeight) * 1.1 || sub.scrollWidth > lyr.clientWidth + 1) bad.push('对照折行或太宽: ' + sub.textContent.slice(0, 20));
      });
      if (rows > 4) bad.push('唱的那句有 ' + rows + ' 行');
    } else {
      // 每页 2–4 行（折成两行的长句算两行）
      let rows = 0;
      lyr.querySelectorAll('p').forEach(p => { rows += Math.round(p.offsetHeight / lh); });
      if (rows < 2 || rows > 4) bad.push('歌词有 ' + rows + ' 行');
    }
    // 下方的衔接字：只在同一段里才有，而且就是下一页唱的第一句（不带对照）；上面没有衔接字。
    // 第一句不碰十字架，衔接字不碰页脚
    const stage = document.querySelector('#stage').getBoundingClientRect(), k = stage.height / 900, i = Deck.cur;
    const same = j => { const o = Deck.slides[j]; return o && o.type === 'lyrics' && o.song === cur.song && o.verse === cur.verse ? o.node.querySelectorAll('.lyr p') : null; };
    const after = same(i + 1), down = lyr.querySelector('.near.down');
    const sung = p => (p.querySelector('.main') || p).textContent;
    if (lyr.querySelectorAll('.near').length !== 1) bad.push('衔接字有 ' + lyr.querySelectorAll('.near').length + ' 行');
    if (down.textContent !== (after ? sung(after[0]) : '')) bad.push('下方的衔接字不对: ' + down.textContent);
    if ((lyr.querySelector('p').getBoundingClientRect().top - stage.top) / k < 134) bad.push('第一句碰到十字架');
    if (down.textContent && (down.getBoundingClientRect().bottom - stage.top) / k > 854) bad.push('下方的衔接字碰到页脚');
    if (down.scrollWidth > lyr.clientWidth) bad.push('衔接字太宽');
  }
  return bad;
};

(async () => {
  const args = process.argv.slice(2);
  const { chromium } = playwright();
  const browser = await chromium.launch({ executablePath: fs.existsSync(CHROME) ? CHROME : undefined, headless: true,
    args: process.platform === 'darwin' ? ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] : [] });
  let failed = 0;
  const fail = m => { failed++; console.log('  ✗ ' + m); };

  // 歌词数据：英文标题的歌每一句都是 [唱的那句, 对照]；一首歌要么句句有对照，要么一句也没有；
  // 英文歌的同一句，翻译处处一样
  if (args[0] !== 'shot') {
    const window = {};
    eval(fs.readFileSync(path.join(ROOT, 'js/content.js'), 'utf8'));
    const latin = s => /^[\x00-\u024f\u2000-\u206f]*$/.test(s), seen = {};
    let pairs = 0;
    window.CAROLS.songs.forEach(song => {
      const name = song.title.join(' '), lines = song.verses.flat().flatMap(pg => pg.refrain || pg);
      const n = lines.filter(Array.isArray).length;
      if (n && n !== lines.length) fail(name + '：' + (lines.length - n) + ' 句没有对照');
      if (song.title.every(latin) && n !== lines.length) fail(name + '：英文歌没有中文翻译');
      lines.filter(Array.isArray).forEach(([a, b]) => {
        if (!a || !b) fail(name + '：有一句对照是空的');
        if (latin(a)) { if (seen[a] != null && seen[a] !== b) fail('同一句翻译不一样：' + a); seen[a] = b; }
        pairs++;
      });
    });
    console.log('歌词数据：' + pairs + ' 句带对照');
  }

  if (args[0] === 'shot') {
    const fxAt = args.indexOf('--fx'), fx = fxAt > 0 ? args[fxAt + 1] : 'mix';
    const { page, errors } = await open(browser, { width: 1600, height: 900 }, fx === 'mix' ? '' : '?fx=' + fx);
    for (const a of args.slice(1)) {
      if (!/^\d+$/.test(a)) continue;
      await page.evaluate(n => Deck.go(n - 1), +a);
      await page.waitForTimeout(2600);
      const file = path.join(OUT, fx + '-' + String(a).padStart(2, '0') + '.png');
      await page.screenshot({ path: file });
      console.log(file);
    }
    if (errors.length) console.log(errors.join('\n'));
    await browser.close();
    return;
  }

  const parts = [];                                                 // 每一部分各开各的页面，互不影响
  for (const size of [{ width: 1600, height: 900 }, { width: 1440, height: 900 }, { width: 1024, height: 768 }]) parts.push(async () => {
    const { page, errors } = await open(browser, size, '');
    const n = await page.evaluate(() => Deck.slides.length);
    const gl = await page.evaluate(() => FX.ok);
    console.log(size.width + 'x' + size.height + ': ' + n + ' 页, WebGL ' + (gl ? '正常' : '没有启动'));
    if (!gl) fail('WebGL 没有启动');
    for (let i = 0; i < n; i++) {
      await page.evaluate(k => Deck.go(k), i);
      const bad = await page.evaluate(overflow);
      bad.forEach(b => fail('第 ' + (i + 1) + ' 页 ' + b));
    }
    // 连按右方向键（比页数多 5 次）：不能排队，最后停在最后一页
    await page.evaluate(() => Deck.go(0));
    for (let k = 0; k < n + 5; k++) await page.keyboard.press('ArrowRight');
    const at = await page.evaluate(() => Deck.cur);
    if (at !== n - 1) fail('连按方向键后停在第 ' + (at + 1) + ' 页');
    const shown = await page.evaluate(() => document.querySelectorAll('.slide.on').length);
    if (shown !== 1) fail('同时显示了 ' + shown + ' 页');
    errors.forEach(e => fail(e));
    await page.close();
  });

  // 特效：三种风格在标题页和歌词页上，文字后面、前面两层都画出了东西；特效关掉时前面那层是空的；前面那层不挡点击
  parts.push(async () => {
    const { page, errors } = await open(browser, { width: 1600, height: 900 }, '');
    if (await page.evaluate(() => FX.layers()) !== 2) fail('特效：文字前面那层画布没有启动');
    const ink = () => {                                             // 画一帧，马上数前面那层有多少个像素有东西
      Deck.manual(16, 240);
      const g = document.querySelector('#fx-front').getContext('webgl'), w = g.drawingBufferWidth, h = g.drawingBufferHeight, px = new Uint8Array(w * h * 4);
      g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, px);
      let n = 0;
      for (let i = 3; i < px.length; i += 4) if (px[i] > 24) n++;
      return { n, err: [...document.querySelectorAll('#fx, #fx-front')].map(c => c.getContext('webgl').getError()).join() };
    };
    for (const m of [0, 1, 2]) for (const at of [2, 3]) {
      await page.evaluate(([m, at]) => { Deck.go(at); Deck.setStyle(m, true); }, [m, at]);
      const r = await page.evaluate(ink), name = await page.evaluate(m => FX.MODES[m].name, m);
      if (r.n < 1500) fail('特效：' + name + ' 第 ' + (at + 1) + ' 页，文字前面几乎没有粒子（' + r.n + ' 个像素）');
      if (r.err !== '0,0') fail('特效：' + name + ' 有 WebGL 错误 ' + r.err);
    }
    await page.evaluate(() => Deck.setLevel(2, true));
    if ((await page.evaluate(ink)).n) fail('特效：关掉以后，文字前面还有粒子');
    await page.evaluate(() => { Deck.setLevel(0, true); Deck.setStyle(-1, true); Deck.go(1); });
    await page.locator('.t-program .pg-col button').nth(4).click();
    if (await page.evaluate(() => Deck.slides[Deck.cur].song) !== 4) fail('特效：点节目单没有跳到那首歌');
    errors.forEach(e => fail(e));
    await page.close();
    console.log('特效：三种风格的两层都在画，关得掉，不挡点击');
  });

  // 公开版：显示的都是示例；钥匙不对或缺字时也一样；翻页后地址里没有钥匙
  parts.push(async () => {
  for (const hash of ['', '#k=AAAAAAAAAAAAAAAAAAAAAA', '#3&k=short']) {
    const { page, errors } = await open(browser, { width: 1600, height: 900 }, '', hash);
    const shown = await page.evaluate(shownInfo);
    if (JSON.stringify(shown) !== JSON.stringify(expectedInfo())) fail('公开版（' + (hash || '不带钥匙') + '）显示的信息和 content.js 不一样');
    await page.keyboard.press('ArrowRight');
    if (/k=/.test(await page.evaluate(() => location.hash))) fail('公开版翻页后地址里还有 k=');
    errors.forEach(e => fail(e));
    await page.close();
  }
  console.log('公开版：只显示示例信息');
  });

  // 私有版：用仓库外面的私有信息和钥匙检查
  if (process.env.CAROLS_PRIVATE) parts.push(async () => {
    const file = path.resolve(process.env.CAROLS_PRIVATE), overlay = JSON.parse(fs.readFileSync(file, 'utf8'));
    const key = fs.readFileSync(file.replace(/\.json$/, '') + '.key', 'utf8').trim();
    const want = JSON.stringify(expectedInfo(overlay));
    const { page, errors } = await open(browser, { width: 1600, height: 900 }, '', '#k=' + key);
    if (JSON.stringify(await page.evaluate(shownInfo)) !== want) fail('带钥匙打开：真实信息没有全部换上');
    for (let k = 0; k < 3; k++) await page.keyboard.press('ArrowRight');
    const hash = await page.evaluate(() => location.hash);
    if (hash !== '#4&k=' + key) fail('翻页后地址里的钥匙没了');
    await page.reload();
    await page.waitForTimeout(500);
    if (await page.evaluate(() => Deck.cur) !== 3 || JSON.stringify(await page.evaluate(shownInfo)) !== want) fail('刷新后没有停在原来那页，或者真实信息没了');
    await page.evaluate(() => document.body.classList.add('idle'));
    for (const [name, at] of [['cover', 0], ['program', 1], ['intro', 2]]) {
      await page.evaluate(k => Deck.go(k), at);
      await page.waitForTimeout(2200);
      await page.screenshot({ path: path.join(OUT, 'private-' + name + '.png') });
    }
    errors.forEach(e => fail(e));
    await page.close();
    // 公开版里一项真实信息都不能有（整页文字和网页源文件都查）
    const secret = strings(overlay, []).filter(t => !strings(expectedInfo(), []).includes(t));
    const pub = await open(browser, { width: 1600, height: 900 }, '', '');
    const text = await pub.page.evaluate(() => document.documentElement.textContent);
    const files = ['index.html', 'js/content.js', 'js/deck.js', 'js/sealed.js'].map(f => fs.readFileSync(path.join(ROOT, f), 'utf8')).join('\n');
    secret.forEach(t => { if (text.includes(t) || files.includes(t)) fail('公开版里出现了一项真实信息（' + t.length + ' 个字符）'); });
    await pub.page.close();
    console.log('私有版：' + secret.length + ' 项真实信息都换上了，翻页、刷新后还在；公开版里一项也没有');
  });

  // 每首歌：标题页 + 三种歌词页（第一页、后面最满的一页、副歌或最后一页），大小两种窗口各截一遍
  for (const size of [{ width: 1600, height: 900 }, { width: 1024, height: 768 }]) for (const half of [0, 1]) parts.unshift(async () => {   // 单数、双数的歌分开，最慢的先跑
    const tag = size.width === 1600 ? '' : '-' + size.width;
    const { page, errors } = await open(browser, size, '');
    const jobs = await page.evaluate(() => {
      const out = [];
      Deck.slides.forEach((s, i) => {
        if (s.type !== 'intro') return;
        const job = { n: s.song + 1, intro: i };
        let rows = 0;
        for (let k = i + 1; k < Deck.slides.length && Deck.slides[k].type === 'lyrics'; k++) {
          const o = Deck.slides[k], n = o.node.querySelectorAll('.lyr p').length + (o.down ? 1 : 0);
          if (job.first == null) job.first = k;
          if (k > job.first && n > rows) { rows = n; job.full = k; }
          if (o.refrain && job.refrain == null) job.refrain = k;
          job.last = k;
        }
        out.push(job);
      });
      return out;
    });
    for (const j of jobs.filter(j => j.n % 2 === half)) {
      for (const [kind, at] of [['intro', j.intro], ['first', j.first], ['full', j.full], ['refrain', j.refrain != null ? j.refrain : j.last]]) {
        if (at == null || (tag && kind === 'intro')) continue;
        await page.evaluate(k => Deck.go(k), at);
        await page.waitForTimeout(2200);
        await page.screenshot({ path: path.join(OUT, 'song' + j.n + '-' + kind + tag + '.png') });
      }
    }
    for (const [name, at] of tag || half ? [] : [['cover', 0], ['program', 1], ['ending', -1]]) {
      await page.evaluate(k => Deck.go(k < 0 ? Deck.slides.length - 1 : k), at);
      await page.waitForTimeout(2200);
      await page.screenshot({ path: path.join(OUT, name + '.png') });
    }
    errors.forEach(e => fail(e));
    await page.close();
  });
  await Promise.all([0, 1, 2, 3, 4].map(async () => { while (parts.length) await parts.shift()(); }));
  await browser.close();
  console.log(failed ? failed + ' 处问题' : '全部通过，截图在 ' + OUT);
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
