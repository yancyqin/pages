/* Deck core: scaling, slides + in-slide steps, keys, embeds, stars.
   Classic script (no modules) so the page opens by double-click (file://). */
(function () {
  "use strict";
  var W = 1600, H = 900;
  var Deck = (window.Deck = { ctrls: {}, cur: -1, step: 0, scale: 1, stars: new Map() });
  var $ = (Deck.$ = function (s, r) { return (r || document).querySelector(s); });
  var $$ = (Deck.$$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); });
  Deck.register = function (id, ctrl) { Deck.ctrls[id] = ctrl; };

  var slides, stage, viewport, total;

  function fit() {
    var s = Math.min(viewport.clientWidth / W, viewport.clientHeight / H);
    Deck.scale = s;
    stage.style.transform = "translate(-50%, -50%) scale(" + s + ")";
  }
  function ctrlOf(i) { var el = slides[i]; return el ? Deck.ctrls[el.dataset.id] : null; }
  function stepsOf(i) { var c = ctrlOf(i); return (c && c.steps) || 1; }
  Deck.active = function (id) { return slides[Deck.cur] && slides[Deck.cur].dataset.id === id; };

  function go(i, step) {
    i = Math.max(0, Math.min(total - 1, i));
    if (i !== Deck.cur) {
      var old = slides[Deck.cur];
      if (old) {
        old.classList.remove("active");
        old.setAttribute("aria-hidden", "true");
        var oc = ctrlOf(Deck.cur);
        if (oc && oc.leave) oc.leave();
        $$(".embed", old).forEach(unloadEmbed);
      }
      Deck.cur = i;
      var el = slides[i];
      el.classList.add("active");
      el.removeAttribute("aria-hidden");
      el.dataset.seen = "1";
      var c = ctrlOf(i);
      if (c && c.enter) c.enter();
    }
    var n = stepsOf(i);
    Deck.step = step === "last" ? n - 1 : Math.max(0, Math.min(n - 1, step || 0));
    var c2 = ctrlOf(i);
    if (c2 && c2.setStep) c2.setStep(Deck.step);
    chrome();
    try { history.replaceState(null, "", "#" + (i + 1) + (Deck.step ? "." + (Deck.step + 1) : "")); } catch (e) {}
  }
  Deck.go = go;
  Deck.next = function () {
    if (Deck.step < stepsOf(Deck.cur) - 1) go(Deck.cur, Deck.step + 1);
    else if (Deck.cur < total - 1) go(Deck.cur + 1, 0);
  };
  Deck.prev = function () {
    if (Deck.step > 0) go(Deck.cur, Deck.step - 1);
    else if (Deck.cur > 0) go(Deck.cur - 1, "last");
  };

  /* ---------- chrome ---------- */
  function chrome() {
    $("#ch-count").textContent = Deck.cur + 1 + " / " + total;
    $("#ch-title").textContent = slides[Deck.cur].dataset.title || "";
    $$("#ch-dots button").forEach(function (b, k) {
      b.classList.toggle("on", k === Deck.cur);
      b.classList.toggle("seen", !!slides[k].dataset.seen);
    });
  }
  function buildChrome() {
    $("#ch-home").hidden = location.protocol === "file:";
    var dots = $("#ch-dots"), list = $("#ct-list");
    slides.forEach(function (s, k) {
      var d = document.createElement("button");
      d.type = "button";
      d.title = k + 1 + " · " + s.dataset.title;
      d.setAttribute("aria-label", d.title);
      d.onclick = function () { go(k, 0); };
      dots.appendChild(d);
      var li = document.createElement("li");
      li.innerHTML = '<button type="button"><b>' + String(k + 1).padStart(2, "0") + "</b>" + s.dataset.title + "</button>";
      li.firstChild.onclick = function () { $("#contents").hidden = true; go(k, 0); };
      list.appendChild(li);
      if (!s.classList.contains("s1") && !s.classList.contains("s13")) {
        var f = document.createElement("div");
        f.className = "foot";
        f.innerHTML = "<span>Triple-I Education × Lucas Academy</span><span>" + String(k + 1).padStart(2, "0") + " / " + String(total).padStart(2, "0") + "</span>";
        s.appendChild(f);
      }
    });
    $("#ch-prev").onclick = function () { Deck.prev(); };
    $("#ch-next").onclick = function () { Deck.next(); };
    $("#ch-contents").onclick = function () { $("#contents").hidden = !$("#contents").hidden; };
    $("#contents").onclick = function (e) { if (e.target.id === "contents") e.currentTarget.hidden = true; };
    $("#ch-fs").onclick = toggleFs;
  }
  function toggleFs() {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen();
  }

  /* ---------- stars + toast ---------- */
  var toastT;
  Deck.toast = function (msg) {
    var t = $("#toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastT);
    toastT = setTimeout(function () { t.classList.remove("show"); }, 2200);
  };
  Deck.award = function (key, label) {
    if (Deck.stars.has(key)) return;
    Deck.stars.set(key, label);
    $("#star-count").textContent = Deck.stars.size;
    var s = $("#ch-stars");
    s.classList.add("pop");
    setTimeout(function () { s.classList.remove("pop"); }, 300);
    Deck.toast("⭐ 发现彩蛋：" + label);
  };

  /* ---------- tabs (inside a panel) ---------- */
  Deck.tabs = function (root, onChange) {
    $$(".tab", root).forEach(function (t) {
      t.onclick = function () {
        $$(".tab", root).forEach(function (x) { x.classList.toggle("on", x === t); });
        $$(".tab-body", root).forEach(function (b) {
          var show = b.dataset.body === t.dataset.tab;
          b.hidden = !show;
          if (!show) $$(".embed", b).forEach(unloadEmbed);
        });
        if (onChange) onChange(t.dataset.tab);
      };
    });
  };
  Deck.showTab = function (root, name) {
    var t = $('.tab[data-tab="' + name + '"]', root);
    if (t) t.click();
  };

  /* ---------- embeds: iframe inside the slide + a separate plain link ---------- */
  function isLocal(src) { return !/^https?:/i.test(src); }
  function initEmbed(el) {
    var src = el.dataset.src, link = el.dataset.link || src, title = el.dataset.title || "作品", from = el.dataset.from || "";
    var local = isLocal(src), host = link.replace(/^https?:\/\//, "").replace(/\/$/, "");
    el.innerHTML =
      '<div class="embed-frame"><img class="embed-poster" src="' + el.dataset.poster + '" alt="">' +
      '<div class="embed-cover"><button type="button" class="embed-load">▶ 在这里打开 ' + title + "</button>" +
      '<span class="embed-hint">' + (local ? "代码已经拷到本地，不用联网" : "直接嵌在这一页里 · 需要网络") + "</span></div></div>" +
      '<div class="embed-bar"><span class="embed-title">' + title + (from ? " · " + from : "") + "</span>" +
      '<button type="button" class="embed-close" hidden>收起</button>' +
      '<a class="embed-link" href="' + link + '" target="_blank" rel="noopener">单独打开' + (local ? "" : " " + host) + " ↗</a></div>";
    $(".embed-load", el).onclick = function () { loadEmbed(el); };
    $(".embed-close", el).onclick = function () { unloadEmbed(el); };
  }
  function loadEmbed(el) {
    $$(".embed.live").forEach(function (o) { if (o !== el) unloadEmbed(o); });
    var frame = $(".embed-frame", el);
    if ($("iframe", frame)) return;
    var warn = $(".embed-warn", frame);
    if (warn) warn.remove();
    if (!isLocal(el.dataset.src) && navigator.onLine === false) {
      warn = document.createElement("p");
      warn.className = "embed-warn";
      warn.textContent = "现在好像没有网络。连上网后再点一次，或者用下面的链接单独打开。";
      frame.appendChild(warn);
      return;
    }
    var f = document.createElement("iframe");
    f.src = el.dataset.src;
    f.title = el.dataset.title || "";
    f.allow = "fullscreen; autoplay; gamepad; xr-spatial-tracking; accelerometer; gyroscope";
    f.setAttribute("allowfullscreen", "");
    var loaded = false;
    /* a page that cannot hand Esc back (another site) does not get the keyboard until the presenter clicks into it */
    f.addEventListener("load", function () { loaded = true; if (!el.hasAttribute("data-nofocus")) { try { f.focus(); } catch (e) {} } });
    frame.appendChild(f);
    el.classList.add("live");
    $(".embed-close", el).hidden = false;
    el._timer = setTimeout(function () {
      if (loaded || !el.classList.contains("live")) return;
      var w = document.createElement("p");
      w.className = "embed-warn";
      w.textContent = isLocal(el.dataset.src) ? "还在加载……" : "加载有点慢……网络不好时，可以用下面的链接单独打开。";
      frame.appendChild(w);
    }, 15000);
    Deck.award("embed:" + el.dataset.src, "在演示里打开了" + (el.dataset.title || "线上作品"));
  }
  function unloadEmbed(el) {
    clearTimeout(el._timer);
    var f = $("iframe", el);
    if (f) { f.src = "about:blank"; f.remove(); }
    var w = $(".embed-warn", el);
    if (w) w.remove();
    el.classList.remove("live");
    var c = $(".embed-close", el);
    if (c) c.hidden = true;
  }
  Deck.loadEmbed = loadEmbed;
  Deck.unloadEmbed = unloadEmbed;

  /* ---------- canvas helpers ---------- */
  Deck.hiDPI = function (canvas) {
    var w = canvas.width, h = canvas.height, r = Math.min(2, window.devicePixelRatio || 1);
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";
    canvas.width = Math.round(w * r);
    canvas.height = Math.round(h * r);
    var ctx = canvas.getContext("2d");
    ctx.setTransform(r, 0, 0, r, 0, 0);
    canvas._w = w; canvas._h = h;
    return ctx;
  };
  Deck.pointer = function (canvas, e) {
    var r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (canvas._w / r.width), y: (e.clientY - r.top) * (canvas._h / r.height) };
  };

  /* ---------- clock: one rAF ticker drives the active slide ---------- */
  function tick(dt) {
    var c = ctrlOf(Deck.cur);
    if (c && c.tick) c.tick(dt);
  }
  var last = 0;
  function frame(t) {
    var dt = last ? Math.min(0.05, (t - last) / 1000) : 1 / 60;
    last = t;
    tick(dt);
    requestAnimationFrame(frame);
  }
  /* for headless checks: Deck.manual(16, 60) steps 60 frames of 16 ms */
  Deck.manual = function (ms, n) { for (var k = 0; k < (n || 1); k++) tick((ms || 16) / 1000); };

  /* ---------- keys ---------- */
  function onKey(e) {
    var t = e.target;
    if (t && (t.isContentEditable || /^(TEXTAREA|SELECT)$/.test(t.tagName) ||
      (t.tagName === "INPUT" && !/^(checkbox|radio|range|button|submit)$/.test(t.type)))) return;
    if (t && t.tagName === "INPUT" && t.type === "range" && /^Arrow/.test(e.key)) t.blur();
    if (t && t.tagName === "BUTTON" && (e.key === " " || e.key === "Enter")) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === "Escape" && !$("#contents").hidden) { $("#contents").hidden = true; return; }
    var c = ctrlOf(Deck.cur);
    if (c && c.key && c.key(e) === true) { e.preventDefault(); return; }
    switch (e.key) {
      case "ArrowRight": case "PageDown": case " ": Deck.next(); break;
      case "ArrowLeft": case "PageUp": Deck.prev(); break;
      case "Home": go(0, 0); break;
      case "End": go(total - 1, "last"); break;
      case "f": case "F": toggleFs(); break;
      default: return;
    }
    e.preventDefault();
  }

  Deck.start = function () {
    stage = $("#stage");
    viewport = $("#viewport");
    slides = $$("#stage > .slide");
    total = slides.length;
    $$(".embed").forEach(initEmbed);
    buildChrome();
    Object.keys(Deck.ctrls).forEach(function (id) {
      var c = Deck.ctrls[id];
      if (c.init) c.init($('.slide[data-id="' + id + '"]'));
    });
    fit();
    window.addEventListener("resize", fit);
    document.addEventListener("fullscreenchange", function () { setTimeout(fit, 60); });
    document.addEventListener("keydown", onKey);
    window.addEventListener("message", function (e) {
      if (!e.data || e.data.deck !== "escape") return;
      var c = ctrlOf(Deck.cur);
      if (!(c && c.key && c.key({ key: "Escape", preventDefault: function () {} }) === true)) $$(".embed.live").forEach(unloadEmbed);
      window.focus();
    });
    function fromHash() {
      var m = /^#(\d+)(?:\.(\d+))?/.exec(location.hash);
      var i = m ? +m[1] - 1 : 0, s = m && m[2] ? +m[2] - 1 : 0;
      if (i !== Deck.cur || s !== Deck.step) go(i, s);
    }
    window.addEventListener("hashchange", fromHash);
    fromHash();
    requestAnimationFrame(frame);
  };
})();
