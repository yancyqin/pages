// Shared setup for the deck checks. The deck itself never loads anything in tests/.
//
// Needs Playwright (any recent version) and Google Chrome. Nothing is installed here:
//   PLAYWRIGHT_DIR  folder of an installed `playwright` package
//   CHROME_PATH     Chrome binary (default: /Applications/Google Chrome.app)
//   WEBKIT_PATH     Playwright WebKit launcher, only for webkit.cjs (default: the newest one in ~/Library/Caches/ms-playwright)
//   DECK_URL        optional URL to the hosted presentation folder with trailing slash
const path = require('path');
const fs = require('fs');
const http = require('http');
const { pathToFileURL } = require('url');

const ROOT = path.resolve(__dirname, '../public/ai-innovation-lab');
const OUT = path.join(__dirname, 'out');
fs.mkdirSync(OUT, { recursive: true });

function playwright() {
  const tries = [process.env.PLAYWRIGHT_DIR, 'playwright'].filter(Boolean);
  for (const t of tries) { try { return require(t); } catch (e) { /* next */ } }
  throw new Error('Playwright not found. Set PLAYWRIGHT_DIR to a folder that holds the playwright package.');
}

const CHROME = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const FILE_URL = pathToFileURL(path.join(ROOT, 'index.html')).href;

// Every slide and step, in → order. Update this when a slide gains or loses a step.
const SWEEP = '1.1 1.2 1.3 1.4 1.5 2.1 3.1 4.1 5.1 6.1 6.2 6.3 6.4 6.5 7.1 8.1 9.1 9.2 9.3 9.4 9.5 9.6 9.7 10.1 10.2 10.3 10.4 10.5 10.6 11.1 12.1 12.2 12.3 13.1 13.2 14.1 15.1 16.1';

function watch(page, errors) {
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => {
    if (m.type() === 'error' || /THREE\.|shader|WebGL/i.test(m.text())) errors.push(m.type() + ': ' + m.text().slice(0, 300) + ' @' + (m.location().url || '').slice(-60));
  });
}

// Chrome over file://, the way the deck is really opened (double-click). dsf 2 = a retina projector laptop.
async function openChrome(opts) {
  const o = opts || {};
  const { chromium } = playwright();
  const browser = await chromium.launch({ executablePath: fs.existsSync(CHROME) ? CHROME : undefined, headless: true, args: process.platform === 'darwin' ? ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] : [] });
  const page = await browser.newPage({ viewport: { width: 1600, height: 952 }, deviceScaleFactor: o.dsf || 1 });
  const errors = [];
  watch(page, errors);
  await page.goto((process.env.DECK_URL || FILE_URL) + (o.hash || ''));
  await page.waitForTimeout(1200);
  return { browser, page, errors };
}

function newestWebKit() {
  if (process.env.WEBKIT_PATH) return process.env.WEBKIT_PATH;
  const dir = path.join(process.env.HOME || '', 'Library/Caches/ms-playwright');
  let found = null;
  try {
    for (const d of fs.readdirSync(dir).filter(n => /^webkit-\d+$/.test(n)).sort()) {
      const p = path.join(dir, d, 'pw_run.sh');
      if (fs.existsSync(p)) found = p;
    }
  } catch (e) { /* none */ }
  return found;
}

// A throwaway static server on 127.0.0.1, because WebKit under a sandbox cannot open file://.
function serve() {
  const types = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json', svg: 'image/svg+xml',
    jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', mp3: 'audio/mpeg', ogg: 'audio/ogg', wav: 'audio/wav', m4a: 'audio/mp4', woff2: 'font/woff2' };
  const server = http.createServer((req, res) => {
    let rel = decodeURIComponent(req.url.split('?')[0].split('#')[0]);
    if (rel.endsWith('/')) rel += 'index.html';
    const file = path.join(ROOT, rel);
    if (!file.startsWith(ROOT + path.sep)) { res.writeHead(403); res.end(); return; }
    fs.readFile(file, (err, data) => {
      if (err) { res.writeHead(404); res.end('not found'); return; }
      res.writeHead(200, { 'content-type': types[path.extname(file).slice(1).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-store' });
      res.end(data);
    });
  });
  return new Promise((resolve, reject) => {
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => resolve({ url: 'http://127.0.0.1:' + server.address().port + '/', close: () => new Promise(r => server.close(r)) }));
  });
}

const pos = page => page.evaluate(() => (Deck.cur + 1) + '.' + (Deck.step + 1));
const state = (page, id) => page.evaluate(i => Deck.ctrls[i]._state(), id);
const frames = page => page.evaluate(() => document.querySelectorAll('iframe').length);

async function sweep(page, gap) {
  await page.evaluate(() => Deck.go(0, 0));
  await page.waitForTimeout(500);
  const seq = [];
  for (let k = 0; k < 80; k++) {
    const p = await pos(page);
    if (seq[seq.length - 1] === p) break;
    seq.push(p);
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(gap || 260);
  }
  return seq.join(' ');
}

const fps = page => page.evaluate(() => new Promise(r => {
  let k = 0; const t0 = performance.now();
  (function f() { k++; if (performance.now() - t0 < 1500) requestAnimationFrame(f); else r(Math.round(k / 1.5)); })();
}));

// Collects named checks; report() prints them and sets the exit code.
function checks() {
  const list = [];
  return {
    ok(name, pass, detail) { list.push({ name, pass: !!pass, soft: false, detail }); },
    // soft: reported, never fails the run (things that need the network)
    soft(name, pass, detail) { list.push({ name, pass: !!pass, soft: true, detail }); },
    report(errors) {
      let failed = 0;
      for (const c of list) {
        const tag = c.pass ? 'ok  ' : c.soft ? 'WARN' : 'FAIL';
        if (!c.pass && !c.soft) failed++;
        console.log(tag + ' ' + c.name + (c.detail === undefined || c.pass ? '' : '  -> ' + (typeof c.detail === 'string' ? c.detail : JSON.stringify(c.detail))));
      }
      if (errors && errors.length) { failed++; console.log('FAIL page errors\n' + errors.map(e => '     ' + e).join('\n')); }
      else console.log('ok   no page errors');
      console.log(failed ? '\n' + failed + ' FAILED' : '\nall passed');
      process.exitCode = failed ? 1 : 0;
    },
  };
}

module.exports = { ROOT, OUT, FILE_URL, SWEEP, playwright, openChrome, newestWebKit, serve, watch, pos, state, frames, sweep, fps, checks };
