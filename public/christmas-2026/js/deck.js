/* 翻页：按 js/content.js 生成每一页，处理按键、缩放、歌词字号和底部控制条。
   普通脚本（不用模块），双击 index.html 就能打开。 */
(function () {
  "use strict";
  var W = 1600, H = 900;
  var Deck = (window.Deck = { cur: -1, slides: [] });
  var $ = function (s, r) { return (r || document).querySelector(s); };
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  /* 每种页面上十字架的位置（舞台坐标 1600 x 900）、高度、亮度；calm = 1 是歌词页，特效最轻 */
  var SCENES = {
    cover:   { x: 800,  y: 356, h: 420, glow: 1.0,  calm: 0,    hush: 0.55 },
    program: { x: 800,  y: 505, h: 330, glow: 0.72, calm: 0.45, hush: 0.7 },
    intro:   { x: 1175, y: 425, h: 500, glow: 1.0,  calm: 0,    hush: 0.55 },
    lyrics:  { x: 800,  y: 82,  h: 90,  glow: 0.8,  calm: 1,    hush: 1 },
    ending:  { x: 800,  y: 340, h: 430, glow: 1.12, calm: 0,    hush: 0 }
  };
  /* 每种页面里要保护的文字：粒子在这一块里变少变暗（程度是上面的 hush），四周照常 */
  var WORDS = { cover: ".cv-info p", program: ".pg-col li, .pg-emcee", intro: "h1, p", lyrics: ".lyr p" };
  var LEVELS = [{ v: 1, name: "标准" }, { v: 0.5, name: "轻" }, { v: 0, name: "关" }];

  /* 背景图的不透明度：标题页看得清，歌词页压得很淡 */
  var ART = { intro: 0.58, lyrics: 0.17 };

  var stage, nodes = [], slides = Deck.slides, level = 0, cssCross = null, last = 0;
  var lock = -1;                      // -1 = 每首歌用自己的风格；0 1 2 = 全场固定一种
  var artEls = [], artFront = 0, artName = "";

  function isLatin(s) { return /^[\x00-\u024f\u2000-\u206f]*$/.test(s); }
  function joinTitle(lines) { return lines.join(lines.every(isLatin) ? " " : ""); }
  function norm(s) { return s.toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff]/g, ""); }

  /* ---------- 生成页面 ---------- */
  /* 一句歌词：普通的一句是文字；对照的一句是 [唱的那句, 对照]，唱的那句照常大小，对照小一号在下面。
     对照是中文（英文歌的中文翻译）时再小一点、淡一点，class 多一个 zh */
  var CJK = /[\u3400-\u9fff]/;
  function sung(line) { return Array.isArray(line) ? line[0] : line; }
  function lineEl(tag, cls, line) {
    if (!Array.isArray(line)) return el(tag, cls, line);
    var e = el(tag, (cls ? cls + " " : "") + "bi");
    e.appendChild(el("span", "main", line[0]));
    e.appendChild(el("span", "sub" + (CJK.test(line[1]) ? " zh" : ""), line[1]));
    return e;
  }
  function page(type, title) {
    var s = el("section", "slide t-" + type);
    s.setAttribute("aria-hidden", "true");
    stage.appendChild(s);
    nodes.push(s);
    var info = { type: type, title: title, node: s };
    slides.push(info);
    return info;
  }

  function buildCover(c) {
    var p = page("cover", c.titles[0]).node;
    p.appendChild(el("h1", "cv-zh shine", c.titles[0]));
    var en = el("p", "cv-en");
    (c.titles[1] || "").split(" ").forEach(function (w, r) { en.appendChild(el("span", "shine", w + " ")).style.setProperty("--i", r); });
    p.appendChild(en);
    var box = el("div", "cv-info");
    c.lines.forEach(function (line, k) {
      if (k === 0) {
        box.appendChild(el("p", "cv-tag", line));
        if (c.church) box.appendChild(el("p", "cv-church", c.church));   // 教会的名字在 Sing-along 那行下面
        return;
      }
      if (k === c.lines.length - 1 && c.lines.length > 2) { box.appendChild(el("p", "cv-welcome", line)); return; }
      var row = el("p", "cv-row");
      line.split(/\s{2,}/).forEach(function (part) { row.appendChild(el("span", "", part)); });
      if (k === 1 && c.emcee) row.appendChild(el("span", "cv-emcee", c.emcee));   // 主持人接在 Host、Director 那一行后面
      box.appendChild(row);
    });
    p.appendChild(box);
  }

  function buildProgram(data) {
    var info = page("program", "节目单");
    var p = info.node;
    p.appendChild(el("h2", "pg-head", data.heading));
    if (data.cover.emcee) p.appendChild(el("p", "pg-emcee", data.cover.emcee));   // 大标题下面写主持人
    var half = Math.ceil(data.program.length / 2);
    var cols = [el("ol", "pg-col pg-left"), el("ol", "pg-col pg-right")];
    cols[1].start = half + 1;
    cols[1].style.counterReset = "n " + half;   // 右栏的编号接着左栏
    data.program.forEach(function (item, k) {
      var li = el("li"), b = el("button");
      b.type = "button";
      item.pieces.forEach(function (pc) {
        var t = el("span", "pg-title", pc.title);
        b.appendChild(t);
        if (pc.zh) b.appendChild(el("span", "pg-zh", pc.zh));
      });
      b.appendChild(el("span", "pg-by", item.by));
      b.dataset.piece = norm(item.pieces[0].title);
      li.appendChild(b);
      li.style.setProperty("--i", k);
      cols[k < half ? 0 : 1].appendChild(li);
    });
    p.appendChild(cols[0]);
    p.appendChild(cols[1]);
    info.links = p.querySelectorAll("button");
  }

  function buildSong(song, n) {
    var name = joinTitle(song.title);
    var intro = page("intro", name);
    intro.song = n;
    var p = intro.node, box = el("div", "in-box");
    var h = el("h2", "in-title");
    song.title.forEach(function (line, r) { h.appendChild(el("span", "shine", line)).style.setProperty("--i", r); });
    box.appendChild(h);
    if (song.zh) box.appendChild(el("p", "in-zh", song.zh));
    box.appendChild(el("p", "in-by", song.by));
    if (song.note) box.appendChild(el("p", "in-note", song.note));
    p.appendChild(box);

    /* 歌词：一段（verse）分成几页。同一段里相邻的两页是连着唱的，
       所以页面下方淡淡地放下一页的第一句（只放唱的那句，不放对照）；段和段之间不放。 */
    var verses = (song.verses || (song.pages || []).map(function (pg) { return [pg]; })).map(function (pages) {
      return pages.map(function (pg) { return pg.refrain ? { lines: pg.refrain, rf: true } : { lines: pg, rf: false }; });
    });
    var lyr = [], bi = verses.some(function (pages) { return pages.some(function (pg) { return pg.lines.some(Array.isArray); }); });
    verses.forEach(function (pages, v) {
      pages.forEach(function (pg, k) {
        var info = page("lyrics", name);
        info.song = n; info.verse = v; info.refrain = pg.rf;
        var after = pages[k + 1];
        info.down = after ? sung(after.lines[0]) : "";
        var q = info.node, block = el("div", "lyr" + (pg.rf ? " rf" : "") + (bi ? " bi" : ""));
        pg.lines.forEach(function (line, r) { block.appendChild(lineEl("p", "", line)).style.setProperty("--i", r); });
        block.appendChild(el("div", "near down" + (after && after.rf ? " rf" : ""), info.down));
        q.appendChild(block);
        var foot = el("div", "foot");
        foot.appendChild(el("span", "ft-title", name));
        var dots = el("span", "ft-dots");                           // 页脚的圆点：一段一组
        verses.forEach(function (vp, vv) {
          var g = el("b");
          vp.forEach(function (x, kk) { g.appendChild(el("i", vv === v && kk === k ? "on" : "")); });
          dots.appendChild(g);
        });
        foot.appendChild(dots);
        q.appendChild(foot);
        lyr.push(block);
      });
    });
    return { intro: intro, blocks: lyr };
  }

  /* ---------- 歌词字号：同一首歌每页一样大；太长的句子自动对半换行，不再缩小 ---------- */
  var MAXW = 1440, MAXH = 712, LINE = 1.2, BIG = 104, WRAP = 80, NEAR = 1.1;   // NEAR：下方一行衔接字占的高度（以正文字号为 1）
  /* 对照那一行的字号（以唱的那句为 1）、行高、和上一句的距离，两对之间的空隙；和 carols.css 里 .lyr p.bi 那几条一致 */
  var SUB = { en: 0.58, zh: 0.5 }, SUBLINE = 1.25, SUBTOP = 0.06, GAP = 0.42;
  function fitLyrics(blocks) {
    if (!blocks.length) return;
    var probe = el("p", "probe");
    blocks[0].appendChild(probe);
    var size = BIG;
    function width(text) { probe.textContent = text; return probe.offsetWidth; }   // 100px 字号下的宽度
    blocks.forEach(function (b) {
      var widths = [], subs = [];
      for (var k = 0; k < b.children.length; k++) {
        var c = b.children[k];
        if (c === probe || c.tagName !== "P") continue;
        if (c.classList.contains("bi")) {
          var r = c.children[1].classList.contains("zh") ? SUB.zh : SUB.en;
          widths.push(width(c.children[0].textContent));
          subs.push({ w: width(c.children[1].textContent) * r, r: r });
        } else widths.push(width(c.textContent));
      }
      var widest = Math.max.apply(null, widths);
      var s = Math.min(BIG, Math.max(WRAP, MAXW / widest * 100));
      /* 对照那一行不折行：放不下就整首歌一起缩小 */
      subs.forEach(function (x) { s = Math.min(s, MAXW / x.w * 100 * 0.98); });
      var rows = 0;
      widths.forEach(function (w) { rows += Math.max(1, Math.ceil(w * s / 100 / MAXW)); });
      if (rows > 4) {                                                       // 折行后超过 4 行：不折了，整首歌一起缩小
        s = Math.min(s, MAXW / widest * 100 * 0.98);
        rows = widths.length;
      }
      var h = rows * LINE + NEAR;                                           // 以字号为 1 的总高度
      subs.forEach(function (x, n) { h += x.r * SUBLINE + SUBTOP + (n ? GAP : 0); });
      size = Math.min(size, s, MAXH / h);
    });
    probe.remove();
    size = Math.floor(size);
    for (var tries = 0; tries < 4; tries++) {
      var over = 1;
      blocks.forEach(function (b) { b.style.fontSize = size + "px"; over = Math.max(over, b.scrollHeight / MAXH, b.scrollWidth / (MAXW + 2)); });
      if (over <= 1.001) break;
      size = Math.floor(size / over);
    }
    return size;
  }

  function fitIntro(node) {
    var h = $(".in-title", node), max = 850, size = h.children.length >= 3 ? 96 : 108;   // 三行的标题小一号，给下面的说明留地方
    h.style.fontSize = size + "px";
    var widest = 0;
    for (var k = 0; k < h.children.length; k++) widest = Math.max(widest, h.children[k].offsetWidth);
    if (widest > max) h.style.fontSize = Math.floor(size * max / widest) + "px";
  }

  /* 这一页的文字占了哪一块（舞台坐标，中心和半宽半高）。量一次就记住：窗口缩放不影响舞台坐标 */
  function wordsBox(s) {
    if (s.box !== undefined || !WORDS[s.type]) return s.box;
    var st = stage.getBoundingClientRect(), z = st.width / W, l = 1e9, r = -1e9, t = 1e9, b = -1e9, range = document.createRange();
    s.node.querySelectorAll(WORDS[s.type]).forEach(function (e) {
      range.selectNodeContents(e);
      var q = range.getBoundingClientRect();
      if (!q.width || !z) return;
      l = Math.min(l, q.left); r = Math.max(r, q.right); t = Math.min(t, q.top); b = Math.max(b, q.bottom);
    });
    if (r < l) return null;
    return (s.box = { x: ((l + r) / 2 - st.left) / z, y: ((t + b) / 2 - st.top) / z, w: (r - l) / 2 / z, h: (b - t) / 2 / z });
  }

  /* ---------- 翻页 ---------- */
  function go(i) {
    i = Math.max(0, Math.min(slides.length - 1, i));
    if (i === Deck.cur) return;
    var first = Deck.cur < 0, old = nodes[Deck.cur];
    if (old) { old.classList.remove("on"); old.setAttribute("aria-hidden", "true"); }
    Deck.cur = i;
    var s = slides[i];
    s.node.classList.add("on");
    s.node.removeAttribute("aria-hidden");
    var sc = SCENES[s.type];
    var asleep = performance.now() - last > 500;                    // 画面循环没在跑（比如页面在后台）：直接画到位
    FX.scene(sc, first || asleep, wordsBox(s));
    if (!first && !asleep) FX.pulse(s.type === "lyrics" ? 0.05 : s.type === "ending" ? 0.45 : 0.2);
    FX.setMode(lock >= 0 ? lock : s.fx, first || asleep);
    setArt(s.art, s.type);
    if (asleep) FX.tick(0);
    if (cssCross) {
      cssCross.style.left = sc.x + "px"; cssCross.style.top = sc.y + "px";
      cssCross.style.height = sc.h + "px"; cssCross.style.opacity = sc.glow > 1 ? 1 : sc.glow;
    }
    document.body.dataset.type = s.type;
    $("#b-count").textContent = i + 1 + " / " + slides.length;
    var items = document.querySelectorAll("#toc-list button");
    for (var k = 0; k < items.length; k++) items[k].classList.toggle("on", +items[k].dataset.from <= i && i < +items[k].dataset.to);
    try { history.replaceState(null, "", "#" + (i + 1) + (Deck.key ? "&k=" + Deck.key : "")); } catch (e) {}   // 钥匙留在地址里，刷新后还在
  }
  Deck.go = go;
  Deck.next = function () { go(Deck.cur + 1); };
  Deck.prev = function () { go(Deck.cur - 1); };
  /* 跳到下一首 / 上一首（或本首开头） */
  Deck.song = function (dir) {
    var i = Deck.cur;
    if (dir > 0) { for (i++; i < slides.length && slides[i].type === "lyrics"; i++); go(i); return; }
    if (slides[i].type !== "lyrics") i--;
    for (; i > 0 && slides[i].type === "lyrics"; i--);
    go(i);
  };

  /* ---------- 风格、特效强弱 ---------- */
  var toastT;
  function toast(msg) {
    var t = $("#toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastT);
    toastT = setTimeout(function () { t.classList.remove("show"); }, 1400);
  }
  function save(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function load(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }

  /* m = -1：混合（每首歌各自的风格）；0 1 2：全场固定一种 */
  function setStyle(m, quiet) {
    lock = m < 0 || m >= FX.MODES.length ? -1 : m;
    Deck.style = lock;
    var cur = slides[Deck.cur];
    if (cur) FX.setMode(lock >= 0 ? lock : cur.fx, quiet);
    var chips = document.querySelectorAll("#b-styles button");
    for (var k = 0; k < chips.length; k++) chips[k].classList.toggle("on", k - 1 === lock);
    if (!quiet) toast("风格 · " + (lock < 0 ? "混合（每首歌不同）" : "全场 " + FX.MODES[lock].name));
  }
  Deck.setStyle = setStyle;
  function setLevel(l, quiet) {
    level = ((l % LEVELS.length) + LEVELS.length) % LEVELS.length;
    FX.setLevel(LEVELS[level].v);
    $("#b-level").textContent = "特效：" + LEVELS[level].name;
    document.body.classList.toggle("fx-off", LEVELS[level].v === 0);      // 关：文字动画和背景图也一起关
    document.body.classList.toggle("fx-light", LEVELS[level].v === 0.5);
    save("carols-level", String(level));
    var cur = slides[Deck.cur];
    if (cur) setArt(cur.art, cur.type);
    if (!quiet) toast("特效 · " + LEVELS[level].name);
  }
  Deck.setLevel = setLevel;

  /* 背景图：同一首歌的几页共用一张，换歌时两层交叉淡入淡出 */
  function setArt(name, type) {
    if (!artEls.length) return;
    name = LEVELS[level].v === 0 ? "" : name || "";
    if (name !== artName) {
      artEls[artFront].style.opacity = 0;
      artName = name;
      if (name) {
        artFront = 1 - artFront;
        artEls[artFront].firstChild.src = "art/" + name + ".webp";
      }
    }
    var layer = artEls[artFront];
    layer.style.opacity = name ? (ART[type] || 0) * (LEVELS[level].v === 0.5 ? 0.7 : 1) : 0;
    layer.classList.toggle("low", type === "lyrics");
  }

  function toggleFs() {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen();
  }
  function toggleToc(show) {
    var t = $("#toc");
    t.hidden = show == null ? !t.hidden : !show;
  }

  /* ---------- 缩放：舞台按 16:9 居中，背景画布铺满窗口 ---------- */
  function fit() {
    var vw = window.innerWidth, vh = window.innerHeight;
    var s = Math.min(vw / W, vh / H), x = (vw - W * s) / 2, y = (vh - H * s) / 2;
    stage.style.transform = "translate(" + x + "px," + y + "px) scale(" + s + ")";
    FX.layout(x, y, s);
    FX.tick(0);
  }

  /* ---------- 时钟：一个循环驱动背景 ---------- */
  function frame(now) {
    var dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
    last = now;
    FX.tick(dt);
    requestAnimationFrame(frame);
  }
  /* 无界面检查用：Deck.manual(16, 60) 走 60 帧，每帧 16 毫秒 */
  Deck.manual = function (ms, n) { for (var k = 0; k < (n || 1); k++) FX.tick((ms || 16) / 1000); };

  /* ---------- 按键、鼠标、触摸 ---------- */
  function onKey(e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (!$("#toc").hidden) { if (e.key === "Escape" || e.key === "t" || e.key === "T") { toggleToc(false); e.preventDefault(); } return; }
    var t = e.target;
    if (t && t.tagName === "BUTTON" && (e.key === " " || e.key === "Enter")) return;
    switch (e.key) {
      case "ArrowRight": if (e.shiftKey) Deck.song(1); else Deck.next(); break;
      case "ArrowLeft": if (e.shiftKey) Deck.song(-1); else Deck.prev(); break;
      case "ArrowDown": case "PageDown": case " ": case "Enter": Deck.next(); break;
      case "ArrowUp": case "PageUp": case "Backspace": Deck.prev(); break;
      case "Home": go(0); break;
      case "End": go(slides.length - 1); break;
      case "f": case "F": toggleFs(); break;
      case "t": case "T": toggleToc(); break;
      case "e": case "E": setLevel(level + 1); break;
      case "s": case "S": setStyle(lock + 1 >= FX.MODES.length ? -1 : lock + 1); break;
      case "0": case "m": case "M": setStyle(-1); break;
      case "1": case "2": case "3": setStyle(+e.key - 1); break;
      default: return;
    }
    e.preventDefault();
  }

  var idleT;
  function awake() {
    document.body.classList.remove("idle");
    clearTimeout(idleT);
    idleT = setTimeout(function () { if (!$("#bar").matches(":hover")) document.body.classList.add("idle"); }, 2600);
  }

  /* ---------- 私有信息 ----------
     这个网页放在公开的仓库里，js/content.js 里的主持人、地点、时间和表演者都是示例。
     真实的那几项加密后放在 js/sealed.js。钥匙写在链接的 # 后面（…/#k=钥匙），浏览器不会把这一段发给服务器。
     带着钥匙打开时，在浏览器里解开，盖在示例上；没有钥匙或钥匙不对，就照示例显示。 */
  function bytes(s) {
    var bin = atob(s.replace(/-/g, "+").replace(/_/g, "/")), out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  /* 逐项盖上去：对象里的对象、数组里的对象往下走，其余的整个换掉 */
  function cover(base, over) {
    Object.keys(over).forEach(function (k) {
      var v = over[k], b = base[k];
      if (Array.isArray(v) && Array.isArray(b) && v.length && typeof v[0] === "object") v.forEach(function (item, i) { if (b[i] && item) cover(b[i], item); });
      else if (v && typeof v === "object" && !Array.isArray(v) && b && typeof b === "object") cover(b, v);
      else base[k] = v;
    });
  }
  function unlock() {
    var m = /[#&]k=([\w-]+)/.exec(location.hash), sealed = window.CAROLS_SEALED;
    if (!m || !sealed || !window.crypto || !crypto.subtle) return Promise.resolve();
    return Promise.resolve().then(function () {
      var raw = bytes(sealed);
      return crypto.subtle.importKey("raw", bytes(m[1]), "AES-GCM", false, ["decrypt"]).then(function (key) {
        return crypto.subtle.decrypt({ name: "AES-GCM", iv: raw.slice(0, 12) }, key, raw.slice(12));
      });
    }).then(function (plain) {
      cover(window.CAROLS, JSON.parse(new TextDecoder().decode(plain)));
      Deck.key = m[1];
    }).catch(function () { /* 钥匙不对：照示例显示 */ });
  }
  Deck.boot = function () { return unlock().then(Deck.start); };

  Deck.start = function () {
    var data = window.CAROLS;
    stage = $("#stage");
    var glOk = FX.init($("#fx"), $("#fx-front"));
    if (!glOk) {                                                    // 没有 WebGL：静态红底 + 一个 CSS 十字架
      document.documentElement.classList.add("no-gl");
      cssCross = el("div", "css-cross");
      cssCross.appendChild(el("i"));
      stage.appendChild(cssCross);
    }

    buildCover(data.cover);
    buildProgram(data);
    var songs = data.songs.map(function (song, n) { return buildSong(song, n); });
    var endTitle = el("h1", "end-title");
    data.ending.join("").split("").forEach(function (ch, r) { endTitle.appendChild(el("span", "shine", ch)).style.setProperty("--i", r); });
    page("ending", data.ending.join("")).node.appendChild(endTitle);

    /* 每一页的粒子风格和背景图，来自 js/looks.js */
    var looks = window.LOOKS || { pages: {}, songs: {} }, bySong = {}, modeOf = {};
    FX.MODES.forEach(function (md, k) { modeOf[md.key] = k; });
    Object.keys(looks.songs || {}).forEach(function (name) { bySong[norm(name)] = looks.songs[name]; });
    var arts = {};
    slides.forEach(function (sl) {
      var look = sl.song != null ? bySong[norm(joinTitle(data.songs[sl.song].title))] : null;
      var key = sl.song != null ? (look ? look.fx : FX.MODES[sl.song % FX.MODES.length].key) : (looks.pages || {})[sl.type];
      sl.fx = modeOf[key] != null ? modeOf[key] : 0;
      sl.art = (look && look.art) || "";
      if (sl.art) arts[sl.art] = 1;
    });
    if (glOk) {
      var layers = document.querySelectorAll("#art > div");
      artEls = [layers[0], layers[1]];
      Object.keys(arts).forEach(function (name) { new Image().src = "art/" + name + ".webp"; });   // 先读进缓存，换歌时不闪
    }

    Deck.sizes = songs.map(function (sg) { fitIntro(sg.intro.node); return fitLyrics(sg.blocks); });

    /* 节目单和目录：点一下跳到那首歌 */
    var byName = {};
    slides.forEach(function (s, i) { if (s.type === "intro") byName[norm(s.title)] = i; });
    var prog = slides[1];
    for (var k = 0; k < prog.links.length; k++) (function (b) {
      var to = byName[b.dataset.piece];
      if (to == null) { b.disabled = true; return; }
      b.onclick = function (e) { e.stopPropagation(); go(to); };
    })(prog.links[k]);

    var list = $("#toc-list"), starts = [];
    slides.forEach(function (s, i) { if (s.type !== "lyrics") starts.push(i); });
    starts.forEach(function (from, n) {
      var s = slides[from], to = n + 1 < starts.length ? starts[n + 1] : slides.length;
      var li = el("li"), b = el("button");
      b.type = "button";
      b.dataset.from = from; b.dataset.to = to;
      b.appendChild(el("b", "", s.type === "cover" ? "封面" : s.type === "ending" ? "结束" : s.title));
      if (s.type === "intro") b.appendChild(el("span", "", data.songs[s.song].by + (to - from > 1 ? " · " + (to - from - 1) + " 页歌词" : "")));
      b.onclick = function () { toggleToc(false); go(from); };
      li.appendChild(b);
      list.appendChild(li);
    });
    $("#toc").onclick = function (e) { if (e.target.id === "toc") toggleToc(false); };

    var chips = $("#b-styles");
    [{ name: "混合" }].concat(FX.MODES).forEach(function (m, k) {
      var b = el("button", "", k + " " + m.name);
      b.type = "button";
      b.onclick = function () { setStyle(k - 1); };
      chips.appendChild(b);
    });
    $("#b-prev").onclick = Deck.prev;
    $("#b-next").onclick = Deck.next;
    $("#b-toc").onclick = function () { toggleToc(); };
    $("#b-level").onclick = function () { setLevel(level + 1); };
    $("#b-fs").onclick = toggleFs;
    if (!glOk) { $("#b-level").hidden = true; chips.hidden = true; }
    $("#b-home").hidden = location.protocol === "file:";            // 双击文件打开时没有首页可回

    /* 风格：默认混合；地址里加 ?fx=snow|gold|star 可以全场固定一种 */
    var q = /[?&]fx=(\w+)/.exec(location.search);
    setStyle(q && modeOf[q[1]] != null ? modeOf[q[1]] : -1, true);
    var lv = /[?&]level=(\d)/.exec(location.search);
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setLevel(lv ? +lv[1] : load("carols-level") != null ? +load("carols-level") : reduce ? 1 : 0, true);

    fit();
    window.addEventListener("resize", fit);
    document.addEventListener("fullscreenchange", function () { setTimeout(fit, 60); });
    document.addEventListener("keydown", onKey);
    /* 点过的按钮不留焦点，不然下一次按空格会再点它一次，而不是翻页 */
    document.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest("button"); if (b) b.blur(); });
    document.addEventListener("mousemove", awake);
    document.addEventListener("visibilitychange", function () { last = 0; });
    awake();

    /* 点画面 = 下一页；触摸屏左滑右滑翻页，点左边四分之一 = 上一页 */
    var vp = $("#viewport"), touch = null, touched = 0;
    vp.addEventListener("click", function (e) {
      if (e.target.closest("button, a")) return;
      if (Date.now() - touched < 600) return;
      Deck.next();
    });
    vp.addEventListener("touchstart", function (e) { touch = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }, { passive: true });
    vp.addEventListener("touchend", function (e) {
      if (!touch || e.target.closest("button, a")) return;
      touched = Date.now();
      var dx = e.changedTouches[0].clientX - touch.x, dy = e.changedTouches[0].clientY - touch.y;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) { if (dx < 0) Deck.next(); else Deck.prev(); }
      else if (Math.abs(dx) < 12 && Math.abs(dy) < 12) { if (touch.x < window.innerWidth * 0.25) Deck.prev(); else Deck.next(); }
      touch = null;
    }, { passive: true });

    function fromHash() {
      var mm = /^#(\d+)/.exec(location.hash);
      go(mm ? +mm[1] - 1 : 0);
    }
    window.addEventListener("hashchange", fromHash);
    fromHash();
    requestAnimationFrame(frame);
  };
})();
