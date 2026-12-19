/* Slide 5 — two tracks, eight topic cards, drawn like a card pull.
   Each card's back is a blurred screenshot (no words); click one to pull it to the centre, where it flips and
   sharpens, and click again to send it home. Four cards carry an example you can play: it opens inside the
   slide (an inline frame plus a "open separately" link), never in a pop-up. */
(function () {
  "use strict";
  var D = window.Deck, $ = D.$, $$ = D.$$;
  var CARDS = [
    { g: "a", img: "roblox-a", name: "Roblox · 零基础", gist: "搭一个校园角落，藏两条线索，让两位新同学合作找到路。" },
    { g: "a", img: "roblox-b", name: "Roblox · 已有基础", gist: "一人看地图，一人开门。怎样让两个人都有决定权？" },
    { g: "a", img: "manifold", name: "独立游戏", gist: "把数学曲线做成一段过山车。哪一段，让人想再坐一次？", play: "coaster", demo: "The Manifold" },
    { g: "a", img: "vangogh", name: "虚拟艺术", gist: "旧稿和成品放进同一个展厅，让观众自己选路线。" },
    { g: "b", img: "website", name: "网站 / 视频制作", gist: "给作品做一个首页，放上讲解视频。访客第一眼看到什么？", play: "site", demo: "lucasacademy.org" },
    { g: "b", img: "app", name: "Mobile App", gist: "把背诵做成一款手机小游戏。怎样让人每天都想打开？", play: "bible", demo: "Bible Memory" },
    { g: "b", img: "science", name: "科学模拟", gist: "先画预测，再跑模拟：卫星快一点，轨道怎么变？", play: "kerr", demo: "黑洞光学实验" },
    { g: "b", img: "research", name: "应用与研究", gist: "说得最多的人，影响最大吗？用数据画出来。" }
  ];
  var root, box, drawn = null, seen = {}, open = null;

  function build() {
    box = $("#gacha");
    box.innerHTML = CARDS.map(function (c, i) {
      var off = i - 3.5, src = "assets/cards/" + c.img + ".jpg";
      return '<button type="button" class="gcard ' + c.g + (c.play ? " playable" : "") + '" data-i="' + i + '" aria-label="抽一张选题卡" style="--r:' + (off * 4.2).toFixed(1) + "deg;--ty:" + Math.round(off * off * 7) + 'px"><span class="gcard-in">' +
        '<span class="g-face g-back"><img src="' + src + '" alt=""><i class="g-frame"></i><i class="g-sheen"></i></span>' +
        '<span class="g-face g-front"><span class="g-art"><img src="' + src + '" alt=""></span>' +
        (c.play ? '<span class="g-play" data-play="' + c.play + '">▶ 试玩</span>' : "") +
        '<span class="g-text"><span class="g-tag">' + (c.g === "a" ? "AI CREATIVE LAB" : "AI DEVELOPER LAB") + "</span><b>" + c.name + '</b><span class="g-gist">' + c.gist + "</span></span>" +
        '<i class="g-sheen"></i></span>' +
        "</span></button>";
    }).join("") + '<div class="g-burst" id="g-burst"></div>';
    $$(".gcard", box).forEach(function (el) {
      el.onclick = function (e) {
        e.stopPropagation();
        var p = e.target.closest ? e.target.closest(".g-play") : null;
        if (p && drawn === el) { play(p.dataset.play); return; }
        toggle(el);
      };
    });
    box.onclick = function () { if (drawn) home(); };
  }
  function toggle(el) { if (drawn === el) home(); else { if (drawn) home(); pull(el); } }
  function pull(el) {
    var cx = box.clientWidth / 2, cy = box.clientHeight / 2 - 4;
    var dx = cx - (el.offsetLeft + el.offsetWidth / 2), dy = cy - (el.offsetTop + el.offsetHeight / 2);
    el.style.transform = "translate(" + dx + "px," + dy + "px) scale(2.2)";
    el.classList.add("drawn", "seen");
    box.classList.add("dim");
    drawn = el;
    burst();
    seen[el.dataset.i] = 1;
    $("#gacha-count").textContent = Object.keys(seen).length + " / 8";
    if (Object.keys(seen).length === 8) D.award("topics", "抽完了全部 8 张选题卡");
  }
  function home() {
    if (!drawn) return;
    drawn.style.transform = "";
    drawn.classList.remove("drawn");
    box.classList.remove("dim");
    drawn = null;
  }
  function burst() {
    var b = $("#g-burst");
    b.innerHTML = "<u></u><u></u>";
    for (var i = 0; i < 28; i++) {
      var s = document.createElement("i"), a = (i / 28) * Math.PI * 2 + Math.random() * 0.2, r = 280 + Math.random() * 240;
      s.style.setProperty("--x", Math.cos(a) * r + "px");
      s.style.setProperty("--y", Math.sin(a) * r + "px");
      s.style.animationDelay = Math.random() * 0.15 + "s";
      b.appendChild(s);
    }
    b.classList.remove("go"); void b.offsetWidth; b.classList.add("go");
  }
  function random() {
    var left = $$(".gcard", box).filter(function (c) { return !c.classList.contains("seen"); });
    var pool = left.length ? left : $$(".gcard", box);
    if (drawn) home();
    var k = 0, n = 8 + Math.floor(Math.random() * pool.length);
    (function hop() {
      $$(".gcard.hop", box).forEach(function (c) { c.classList.remove("hop"); });
      var c = pool[k % pool.length];
      if (k >= n) { pull(c); return; }
      c.classList.add("hop");
      k++;
      setTimeout(hop, 60 + k * 10);
    })();
  }

  /* the playable example of a card, inside the slide */
  function play(id) {
    var stage = $("#demo-stage");
    $$(".demo-pane", stage).forEach(function (p) {
      var on = p.dataset.demo === id, e = $(".embed", p);
      p.hidden = !on;
      if (e) { if (on) D.loadEmbed(e); else D.unloadEmbed(e); }
    });
    stage.hidden = !id;
    open = id || null;
    if (!id) return;
    var c = CARDS.filter(function (x) { return x.play === id; })[0];
    $("#demo-name").textContent = c.name + " · " + c.demo;
    D.award("demo:" + id, "玩了一张卡：" + c.demo);
  }

  D.register("topics", {
    init: function (el) {
      root = el;
      build();
      $("#gacha-draw").onclick = function (e) { e.stopPropagation(); random(); };
      $("#demo-back").onclick = function () { play(null); };
    },
    leave: function () { play(null); home(); },
    key: function (e) {
      if (e.key !== "Escape") return false;
      if (open) { play(null); return true; }
      if (drawn) { home(); return true; }
      return false;
    },
    _state: function () { return { drawn: drawn ? +drawn.dataset.i : null, seen: Object.keys(seen).length, open: open }; }
  });
})();
