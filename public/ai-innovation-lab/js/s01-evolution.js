/* Slide 1 — how slides evolved: papyrus art → projected slides → PowerPoint → templates → AI interactive page. */
(function () {
  "use strict";
  var D = window.Deck, $ = D.$, $$ = D.$$;
  var ERAS = [
    { fancy: 1, time: 0.42, t: "约 30 分钟", n: "要再传一份？只能重抄一遍", play: false, tool: "纸和笔：写好、画好，一张一张传下去。" },
    { fancy: 2, time: 1.0, t: "好几天", n: "准备图像、排好顺序，再试放", play: false, tool: "幻灯片更漂亮了，可做起来很慢。" },
    { fancy: 3, time: 0.6, t: "约 1 小时", n: "复制、粘贴，就有新的一页", play: false, tool: "PowerPoint：电子化以后，做 fancy 的步骤一下子变快了。" },
    { fancy: 4, time: 0.36, t: "约 30 分钟", n: "套模板、放照片、加转场", play: false, tool: "精美模板：人人都能做出漂亮的页面。" },
    { fancy: 5, time: 0.07, t: "几分钟", n: "关键是说清楚你想要什么", play: true, tool: "AI 做互动页：页面会动、会回应，观众也能动手参与。" }
  ];
  var PROMPT = "把这一页做成能玩的：标题用粒子拼出来，鼠标一碰就散开，还能转着看。";

  var root, era = -1, typed = 0, typeT = 0, built = false;
  var canvas, ctx, parts = [], buckets = [], mouse = { x: -999, y: -999, in: false }, rotY = 0, rotX = 0, t = 0;

  function setEra(i) {
    era = i;
    $$(".era", root).forEach(function (e, k) {
      e.classList.remove("on");
      if (k === i) { void e.offsetWidth; e.classList.add("on"); }
    });
    $$("#evo-line button", root).forEach(function (b, k) {
      b.classList.toggle("on", k === i);
      b.classList.toggle("past", k < i);
    });
    var E = ERAS[i];
    var stars = "";
    for (var k = 0; k < 5; k++) stars += k < E.fancy ? "★" : "<span>★</span>";
    $("#m-fancy").innerHTML = stars;
    $("#m-time").style.width = Math.round(E.time * 100) + "%";
    $("#m-time-t").textContent = E.t;
    $("#m-time-n").textContent = E.n;
    var p = $("#m-play");
    p.className = "m-play " + (E.play ? "yes" : "no");
    p.textContent = E.play ? "✓ 能玩、能改、能回应" : "✗ 只能看";
    $("#m-tool").textContent = E.tool;
    if (i === 4) startAI(); else built = false;
  }

  /* ---------- AI era: particle title in pseudo-3D ---------- */
  function buildTargets() {
    var off = document.createElement("canvas");
    off.width = 1040; off.height = 340;
    var o = off.getContext("2d");
    o.fillStyle = "#fff";
    o.textAlign = "center";
    o.textBaseline = "middle";
    o.font = '900 132px "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif';
    o.fillText("AI 创客实验室", 520, 130);
    o.font = '700 50px "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif';
    o.fillText("五周创作计划", 520, 265);
    var data = o.getImageData(0, 0, 1040, 340).data, pts = [];
    var step = 5;
    for (var y = 0; y < 340; y += step) for (var x = 0; x < 1040; x += step) {
      if (data[(y * 1040 + x) * 4 + 3] > 128) pts.push([x - 520, y - 185]);
    }
    parts = pts.map(function (p) {
      var a = Math.random() * Math.PI * 2, b = Math.acos(Math.random() * 2 - 1), r = 500 + Math.random() * 400;
      return {
        hx: p[0], hy: p[1], hz: (Math.random() - 0.5) * 36,
        x: r * Math.sin(b) * Math.cos(a), y: r * Math.cos(b), z: r * Math.sin(b) * Math.sin(a),
        vx: 0, vy: 0, vz: 0
      };
    });
    var NB = 14;
    buckets = [];
    for (var k = 0; k < NB; k++) buckets.push({ color: "hsl(" + (350 + k * 16) % 360 + ", 95%, 66%)", list: [] });
    parts.forEach(function (p) {
      var k = Math.min(NB - 1, Math.max(0, Math.floor((p.hx + 520) / 1040 * NB)));
      buckets[k].list.push(p);
    });
  }
  function scatter(power) {
    parts.forEach(function (p) {
      var a = Math.random() * Math.PI * 2, b = Math.acos(Math.random() * 2 - 1), s = power * (0.5 + Math.random());
      p.vx += s * Math.sin(b) * Math.cos(a); p.vy += s * Math.cos(b); p.vz += s * Math.sin(b) * Math.sin(a);
    });
  }
  function startAI() {
    typed = 0; typeT = 0; built = false;
    $("#ai-typed").textContent = "";
    $("#ai-hint").classList.remove("show");
    if (!parts.length) buildTargets();
    parts.forEach(function (p) {
      var a = Math.random() * Math.PI * 2, b = Math.acos(Math.random() * 2 - 1), r = 520 + Math.random() * 420;
      p.x = r * Math.sin(b) * Math.cos(a); p.y = r * Math.cos(b); p.z = r * Math.sin(b) * Math.sin(a);
      p.vx = p.vy = p.vz = 0;
    });
  }
  function project(p, cy, sy, cx, sx) {
    var x = p.x * cy - p.z * sy, z = p.x * sy + p.z * cy;
    var y = p.y * cx - z * sx; z = p.y * sx + z * cx;
    var f = 900 / (900 + z);
    return { x: 520 + x * f, y: 300 + y * f, f: f };
  }
  function tickAI(dt) {
    t += dt;
    if (typed < PROMPT.length) {
      typeT += dt;
      while (typeT > 0.045 && typed < PROMPT.length) { typeT -= 0.045; typed++; }
      $("#ai-typed").textContent = PROMPT.slice(0, typed);
      if (typed >= PROMPT.length) { built = true; setTimeout(function () { $("#ai-hint").classList.add("show"); }, 1200); }
    }
    var ty = mouse.in ? (mouse.x / 1040 - 0.5) * 0.9 : Math.sin(t * 0.5) * 0.35;
    var tx = mouse.in ? (mouse.y / 560 - 0.5) * 0.5 : Math.sin(t * 0.37) * 0.12;
    rotY += (ty - rotY) * Math.min(1, dt * 3);
    rotX += (tx - rotX) * Math.min(1, dt * 3);
    var cy = Math.cos(rotY), sy = Math.sin(rotY), cx = Math.cos(rotX), sx = Math.sin(rotX);
    var k = built ? 7 : 0.25, damp = Math.pow(built ? 0.003 : 0.5, dt);
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      p.vx += (p.hx - p.x) * k * dt; p.vy += (p.hy - p.y) * k * dt; p.vz += (p.hz - p.z) * k * dt;
      if (mouse.in && built) {
        var s = project(p, cy, sy, cx, sx), dx = s.x - mouse.x, dy = s.y - mouse.y, d2 = dx * dx + dy * dy;
        if (d2 < 7000) {
          var push = (1 - d2 / 7000) * 2600 * dt;
          var d = Math.sqrt(d2) || 1;
          p.vx += (dx / d) * push * cy; p.vy += (dy / d) * push; p.vz -= push * 0.6;
        }
      }
      p.vx *= damp; p.vy *= damp; p.vz *= damp;
      p.x += p.vx * dt * 10; p.y += p.vy * dt * 10; p.z += p.vz * dt * 10;
    }
    draw(cy, sy, cx, sx);
  }
  function draw(cy, sy, cx, sx) {
    ctx.clearRect(0, 0, 1040, 560);
    ctx.globalCompositeOperation = "lighter";
    for (var b = 0; b < buckets.length; b++) {
      ctx.fillStyle = buckets[b].color;
      var L = buckets[b].list;
      for (var i = 0; i < L.length; i++) {
        var s = project(L[i], cy, sy, cx, sx);
        if (s.f <= 0) continue;
        var r = 2.4 * s.f;
        ctx.fillRect(s.x - r / 2, s.y - r / 2, r, r);
      }
    }
    ctx.globalCompositeOperation = "source-over";
  }

  D.register("evo", {
    steps: 5,
    init: function (el) {
      root = el;
      canvas = $("#evo-canvas");
      ctx = D.hiDPI(canvas);
      $$("#evo-line button", root).forEach(function (b) {
        b.onclick = function () { D.go(D.cur, +b.dataset.era); };
      });
      canvas.addEventListener("pointermove", function (e) { var p = D.pointer(canvas, e); mouse.x = p.x; mouse.y = p.y; mouse.in = true; });
      canvas.addEventListener("pointerleave", function () { mouse.in = false; });
      canvas.addEventListener("pointerdown", function () {
        if (!built) return;
        scatter(140);
        D.award("evo-burst", "把 AI 拼出的标题炸开又拼回来");
      });
    },
    setStep: function (i) { setEra(i); },
    leave: function () { mouse.in = false; },
    tick: function (dt) { if (era === 4) tickAI(dt); }
  });
})();
