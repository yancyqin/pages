/* Slide 2 — Yancy: a 2D slalom; each gate unlocks one line of his bio. */
(function () {
  "use strict";
  var D = window.Deck, $ = D.$, $$ = D.$$;
  var LABELS = ["工程", "滑雪", "软盘", "好奇心", "分享"];
  var VIEW_W = 920, VIEW_H = 620, SKY = 150;

  var root, canvas, ctx, mode = "idle", sk, gates, trees, trail, got, keys = {}, pointer = { x: 0, t: -9 };
  var clock = 0, nextGateY, treeY, msg = "", msgT = 0, falls = 0, hudT = 0;

  function rnd(n) { var s = Math.sin(n * 12.9898) * 43758.5453; return s - Math.floor(s); }
  function reset() {
    sk = { x: 460, y: 0, a: 0, v: 0, crash: 0, spin: 0 };
    gates = []; trees = []; trail = []; got = 0; falls = 0; clock = 0;
    nextGateY = 520; treeY = 260; msg = ""; msgT = 0;
    $$("#ski-cards li", root).forEach(function (li) { li.classList.remove("got", "flash"); });
    $("#ski-count").textContent = "0 / 5";
    gen();
  }
  function unpassed() { return gates.filter(function (g) { return !g.passed; }); }
  function labelOf(g) {
    var ahead = unpassed(), i = ahead.indexOf(g), left = 5 - got;
    if (g.passed) return g.label;
    return i < left ? LABELS[got + i] : "终点";
  }
  function gen() {
    var horizon = sk.y + VIEW_H + 700;
    while (nextGateY < horizon && unpassed().length < 5 - got + 1) {
      var finish = unpassed().length === 5 - got;
      gates.push({ x: finish ? 460 : 170 + Math.random() * 580, y: nextGateY, w: finish ? 360 : 190, passed: false });
      nextGateY += 620;
    }
    while (treeY < sk.y + VIEW_H + 400) {
      var n = Math.random() < 0.55 ? 1 : Math.random() < 0.5 ? 2 : 0;
      for (var k = 0; k < n; k++) {
        var x = 30 + Math.random() * 860, y = treeY + Math.random() * 60, ok = true;
        gates.forEach(function (g) { if (Math.abs(y - g.y) < 110 && Math.abs(x - g.x) < g.w / 2 + 60) ok = false; });
        if (ok && y > 180) trees.push({ x: x, y: y, s: 0.85 + Math.random() * 0.4 });
      }
      treeY += 95;
    }
    var cut = sk.y - SKY - 120;
    trees = trees.filter(function (t) { return t.y > cut; });
  }
  function say(t) { msg = t; msgT = 2.6; }
  function collect() {
    var li = $$("#ski-cards li", root)[got];
    if (li) { li.classList.add("got", "flash"); }
    got++;
    $("#ski-count").textContent = got + " / 5";
    say("解锁「" + LABELS[got - 1] + "」！");
    if (got === 5) say("5 张故事卡都解锁了，冲向终点！");
  }
  function finish() {
    mode = "done";
    D.award("ski", "滑过全部旗门，认识了 Yancy");
    var c = $("#ski-cover");
    c.innerHTML = '<p class="gc-title">🏁 滑完啦！</p><p class="gc-text">' + (falls ? "摔了 " + falls + " 次也没关系，滑雪第一课就是学会摔倒再站起来。" : "一次都没摔，厉害！") +
      '<br>想看我们用 AI 一起做的真 3D 雪场吗？</p><div style="display:flex;gap:14px"><button type="button" class="btn-big" id="ski-go3d">去 3D 雪场 →</button><button type="button" class="btn-ghost" id="ski-again" style="color:#14213d">再滑一次</button></div>';
    c.hidden = false;
    $("#ski-go3d").onclick = function () { D.showTab($(".s2-right", root), "embed"); };
    $("#ski-again").onclick = start;
  }
  function start() {
    reset();
    mode = "run";
    $("#ski-cover").hidden = true;
    canvas.focus && canvas.focus();
  }
  function pause() {
    if (mode !== "run") return;
    mode = "idle";
    var c = $("#ski-cover");
    c.innerHTML = '<p class="gc-title">⏸ 暂停</p><p class="gc-text">已解锁 ' + got + ' / 5</p><button type="button" class="btn-big" id="ski-resume">继续滑</button>';
    c.hidden = false;
    $("#ski-resume").onclick = function () { mode = "run"; c.hidden = true; };
  }

  function update(dt) {
    clock += dt;
    if (msgT > 0) msgT -= dt;
    if (mode !== "run") return;
    if (sk.crash > 0) {
      sk.crash -= dt; sk.spin += dt * 9; sk.v = 0;
      if (sk.crash <= 0) sk.spin = 0;
      return;
    }
    var steer = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0);
    if (steer) sk.a += steer * 2.4 * dt;
    else if (clock - pointer.t < 1.5) {
      var target = Math.atan2(pointer.x - sk.x, 240);
      sk.a += (target - sk.a) * Math.min(1, dt * 5);
    }
    sk.a = Math.max(-1.25, Math.min(1.25, sk.a));
    var c = Math.cos(sk.a), want = 110 + 280 * Math.pow(c, 1.5);
    sk.v += (want - sk.v) * Math.min(1, dt * 1.3);
    var py = sk.y;
    sk.x += Math.sin(sk.a) * sk.v * dt;
    sk.y += c * sk.v * dt;
    if (sk.x < 24 || sk.x > VIEW_W - 24) { sk.x = Math.max(24, Math.min(VIEW_W - 24, sk.x)); sk.a *= 0.4; }
    trail.push([sk.x, sk.y, sk.a]);
    if (trail.length > 160) trail.shift();
    for (var i = 0; i < trees.length; i++) {
      var t = trees[i];
      if (Math.abs(t.x - sk.x) < 18 * t.s && sk.y > t.y - 14 && sk.y < t.y + 6) {
        sk.crash = 1.1; falls++;
        sk.x += sk.x < 460 ? 42 : -42; sk.y = t.y + 10;
        say("摔倒了！滑雪第一课：先学会摔倒，再站起来。");
        break;
      }
    }
    gates.forEach(function (g) {
      if (!g.passed && py < g.y && sk.y >= g.y) {
        var label = labelOf(g);
        g.label = label;
        g.passed = true;
        g.hit = Math.abs(sk.x - g.x) < g.w / 2;
        if (label === "终点") { if (g.hit) finish(); else { g.passed = true; say("终点在中间，绕回来再冲一次！"); } }
        else if (g.hit) collect();
        else say("错过了「" + label + "」旗门，下一道再来！");
      }
    });
    gen();
  }

  function draw() {
    var cam = sk.y - SKY;
    ctx.fillStyle = "#f6faff";
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    var r0 = Math.floor(cam / 46);
    ctx.fillStyle = "rgba(150,180,220,.16)";
    for (var r = r0; r < r0 + 14; r++) {
      for (var k = 0; k < 5; k++) {
        var x = rnd(r * 7 + k) * VIEW_W, y = r * 46 + rnd(r * 3 + k * 11) * 46 - cam;
        ctx.beginPath(); ctx.ellipse(x, y, 24 + rnd(r + k) * 30, 4, 0, 0, 6.283); ctx.fill();
      }
    }
    ctx.strokeStyle = "rgba(120,150,200,.35)"; ctx.lineWidth = 2;
    [-6, 6].forEach(function (off) {
      ctx.beginPath();
      trail.forEach(function (p, i) {
        var nx = Math.cos(p[2]) * off, ny = -Math.sin(p[2]) * off;
        if (i) ctx.lineTo(p[0] + nx, p[1] + ny - cam); else ctx.moveTo(p[0] + nx, p[1] + ny - cam);
      });
      ctx.stroke();
    });
    var items = [];
    trees.forEach(function (t) { items.push({ y: t.y, f: function () { drawTree(t.x, t.y - cam, t.s); } }); });
    gates.forEach(function (g, i) { items.push({ y: g.y, f: function () { drawGate(g, g.y - cam, i); } }); });
    items.push({ y: sk.y + 1, f: function () { drawSkier(sk.x, SKY); } });
    items.sort(function (a, b) { return a.y - b.y; }).forEach(function (it) { it.f(); });
    if (msgT > 0) {
      ctx.globalAlpha = Math.min(1, msgT * 2);
      ctx.font = '800 24px "PingFang SC", sans-serif';
      var w = ctx.measureText(msg).width + 36;
      ctx.fillStyle = "rgba(20,33,61,.86)";
      roundRect(460 - w / 2, 530, w, 46, 23); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(msg, 460, 554);
      ctx.globalAlpha = 1;
    }
  }
  function roundRect(x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function drawTree(x, y, s) {
    if (y < -80 || y > VIEW_H + 20) return;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = "rgba(60,90,140,.16)"; ctx.beginPath(); ctx.ellipse(6, 2, 22, 7, 0, 0, 6.283); ctx.fill();
    ctx.fillStyle = "#7a4a26"; ctx.fillRect(-4, -12, 8, 14);
    var tiers = [[-56, 16], [-42, 21], [-26, 26]];
    tiers.forEach(function (t) {
      ctx.fillStyle = "#1f6f4a"; ctx.beginPath(); ctx.moveTo(0, t[0] - 16); ctx.lineTo(t[1], t[0] + 16); ctx.lineTo(-t[1], t[0] + 16); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.moveTo(0, t[0] - 16); ctx.lineTo(t[1] * 0.45, t[0] - 3); ctx.lineTo(-t[1] * 0.45, t[0] - 3); ctx.closePath(); ctx.fill();
    });
    ctx.restore();
  }
  function drawGate(g, y, i) {
    if (y < -90 || y > VIEW_H + 20) return;
    var label = g.passed ? g.label : labelOf(g), fin = label === "终点";
    var col = fin ? "#15803d" : i % 2 ? "#1d4ed8" : "#b5162b";
    if (g.passed && !g.hit) col = "#9ca3af";
    var L = g.x - g.w / 2, R = g.x + g.w / 2;
    ctx.setLineDash([8, 8]); ctx.strokeStyle = "rgba(20,33,61,.25)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(L, y); ctx.lineTo(R, y); ctx.stroke(); ctx.setLineDash([]);
    [L, R].forEach(function (px) {
      ctx.strokeStyle = "#333"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(px, y); ctx.lineTo(px, y - 64); ctx.stroke();
    });
    ctx.fillStyle = col; roundRect(L - 6, y - 92, g.w + 12, 34, 8); ctx.fill();
    if (fin) {
      for (var k = 0; k < 18; k++) { ctx.fillStyle = k % 2 ? "#fff" : "#14213d"; ctx.fillRect(L + k * (g.w / 18), y - 58, g.w / 18, 8); }
    }
    ctx.fillStyle = "#fff"; ctx.font = '800 20px "PingFang SC", sans-serif'; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(fin ? "🏁 终点" : (g.passed && g.hit ? "✓ " : "") + label, g.x, y - 75);
  }
  function drawSkier(x, y) {
    ctx.save(); ctx.translate(x, y); ctx.scale(1.45, 1.45);
    var crashed = sk.crash > 0;
    ctx.rotate(crashed ? sk.spin : -sk.a);
    ctx.fillStyle = "rgba(60,90,140,.18)"; ctx.beginPath(); ctx.ellipse(4, 6, 20, 26, 0, 0, 6.283); ctx.fill();
    ctx.fillStyle = "#14213d";
    if (crashed) { ctx.save(); ctx.rotate(0.6); ctx.fillRect(-9, -24, 5, 50); ctx.restore(); ctx.save(); ctx.rotate(-0.6); ctx.fillRect(4, -24, 5, 50); ctx.restore(); }
    else { ctx.fillRect(-10, -22, 5, 50); ctx.fillRect(5, -22, 5, 50); }
    ctx.strokeStyle = "#666"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(-20, -26); ctx.moveTo(14, 0); ctx.lineTo(20, -26); ctx.stroke();
    ctx.fillStyle = "#b5162b"; ctx.beginPath(); ctx.ellipse(0, -2, 15, 11, 0, 0, 6.283); ctx.fill();
    ctx.fillStyle = "#1f2937"; ctx.beginPath(); ctx.arc(0, -4, 8, 0, 6.283); ctx.fill();
    ctx.fillStyle = "#f2b134"; ctx.fillRect(-7, 0, 14, 4);
    ctx.restore();
    if (crashed) { ctx.font = "20px sans-serif"; ctx.textAlign = "center"; ctx.fillText("✦ ✧ ✦", x, y - 30); }
  }

  function hud() {
    var h = $("#ski-hud");
    if (mode === "done") h.innerHTML = "🏁 <b>完成！</b>5 张故事卡都解锁了。上面的「3D 雪场」是五座真实雪山，外加一条星夜滑道。";
    else h.innerHTML = "已解锁 <b>" + got + " / 5</b>　·　速度 " + Math.round((sk.v || 0) / 8) + " km/h（示意）　·　摔倒 " + falls + " 次<br>" +
      '<span style="color:#5d6679">操作：← → 方向键，或把鼠标移到想去的方向 · Esc 暂停</span>';
  }

  D.register("yancy", {
    init: function (el) {
      root = el;
      canvas = $("#ski-canvas");
      canvas.tabIndex = 0;
      ctx = D.hiDPI(canvas);
      D.tabs($(".s2-right", root), function (tab) { if (tab !== "game") pause(); });
      $("#ski-start").onclick = start;
      canvas.addEventListener("pointermove", function (e) { pointer.x = D.pointer(canvas, e).x; pointer.t = clock; });
      canvas.addEventListener("pointerdown", function (e) { pointer.x = D.pointer(canvas, e).x; pointer.t = clock; });
      window.addEventListener("keyup", function (e) { keys[e.key] = false; });
      window.addEventListener("blur", function () { keys = {}; });
      reset(); draw(); hud();
    },
    enter: function () { draw(); hud(); },
    leave: function () { pause(); keys = {}; },
    key: function (e) {
      if (mode === "run" && (e.key === "ArrowLeft" || e.key === "ArrowRight")) { keys[e.key] = true; return true; }
      if (mode === "run" && e.key === "Escape") { pause(); return true; }
      if (mode !== "run" && e.key === "Enter" && !$("#ski-cover").hidden && $('.tab-body[data-body="game"]', root).hidden === false) { start(); return true; }
      return false;
    },
    tick: function (dt) {
      update(dt);
      draw();
      hudT += dt;
      if (hudT > 0.2) { hudT = 0; hud(); }
    },
    /* test hooks */
    _state: function () { return { mode: mode, got: got, x: sk.x, y: sk.y, v: sk.v, gates: gates.length, trees: trees.length, falls: falls }; },
    _start: start,
    _steerTo: function (x) { pointer.x = x; pointer.t = clock; }
  });
})();
