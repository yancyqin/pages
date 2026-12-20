// 把圣诞佳音的私有信息加密成 public/christmas-2026/js/sealed.js。
//
//   node tools/christmas-2026/seal.cjs <私有信息.json>
//
// 这个仓库是公开的，所以 js/content.js 里的主持人、地点、时间和表演者都是示例。
// 真实的那几项写在一个 JSON 里：结构和 js/content.js 一样，只写要换掉的项（封面的 lines、每个节目和每首歌的 by）。
// 这个 JSON 和钥匙都不要放进仓库，也不要放进 public/。钥匙存在 JSON 旁边的同名 .key 文件里，第一次运行时自动生成。
// 仓库里只有加密后的结果（AES-128-GCM）。钥匙写在链接的 # 后面，浏览器不会把这一段发给服务器。
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { pathToFileURL } = require('url');

const DECK = path.resolve(__dirname, '../../public/christmas-2026');
const src = process.argv[2];
if (!src) { console.error('用法：node tools/christmas-2026/seal.cjs <私有信息.json>'); process.exit(1); }
const inside = path.relative(path.resolve(__dirname, '../..'), path.resolve(src));
if (!inside.startsWith('..')) { console.error('私有信息不能放在这个仓库里（' + inside + '）。挪到仓库外面再运行。'); process.exit(1); }

const text = fs.readFileSync(src, 'utf8');
const overlay = JSON.parse(text);

// 只能换掉 content.js 里已经有的项，写错名字或多写一个节目时直接报错
const window = {};
eval(fs.readFileSync(path.join(DECK, 'js/content.js'), 'utf8'));
(function same(base, over, where) {
  Object.keys(over).forEach(k => {
    const at = where + '.' + k, b = base[k], v = over[k];
    if (b === undefined) throw new Error('content.js 里没有 ' + at);
    if (Array.isArray(v) && v.length && typeof v[0] === 'object') {
      if (v.length !== b.length) throw new Error(at + ' 有 ' + v.length + ' 项，content.js 里是 ' + b.length + ' 项');
      v.forEach((item, i) => same(b[i], item, at + '[' + i + ']'));
    } else if (v && typeof v === 'object' && !Array.isArray(v)) same(b, v, at);
  });
})(window.CAROLS, overlay, 'CAROLS');

const keyFile = src.replace(/\.json$/, '') + '.key';
let key;
if (fs.existsSync(keyFile)) key = fs.readFileSync(keyFile, 'utf8').trim();
else { key = crypto.randomBytes(16).toString('base64url'); fs.writeFileSync(keyFile, key + '\n', { mode: 0o600 }); }
const raw = Buffer.from(key, 'base64url');
if (raw.length !== 16) throw new Error(keyFile + ' 里的钥匙不对：应该是 16 个字节（22 个字符）');

const iv = crypto.randomBytes(12);
const cipher = crypto.createCipheriv('aes-128-gcm', raw, iv);
const sealed = Buffer.concat([iv, cipher.update(JSON.stringify(overlay), 'utf8'), cipher.final(), cipher.getAuthTag()]).toString('base64url');
fs.writeFileSync(path.join(DECK, 'js/sealed.js'),
  '/* 加密的私有信息，由 tools/christmas-2026/seal.cjs 生成，不要手改。没有钥匙解不开。 */\nwindow.CAROLS_SEALED = "' + sealed + '";\n');

console.log('已写入 public/christmas-2026/js/sealed.js');
console.log('私有链接（网站，合并并发布之后）：https://pages.lucasacademy.org/christmas-2026/#k=' + key);
console.log('私有链接（这台电脑，不用联网）：    ' + pathToFileURL(path.join(DECK, 'index.html')).href + '#k=' + key);
