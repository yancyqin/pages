/* Slide 3 — Louise: a 3-joint robot arm (FABRIK inverse kinematics) puts blocks on a vision scanner. */
(function () {
  "use strict";
  var D = window.Deck, $ = D.$, $$ = D.$$;
  var VW = 920, VH = 560, TABLE = 500;
  var BASE = { x: 470, y: TABLE - 40 };
  var LEN = [200, 180, 110];
  var SHELF = { x0: 50, x1: 320, y: 230 };
  var SCAN = { x: 700, y: TABLE, w: 190 };
  var BLOCKS = [
    { label: "UC Irvine", color: "#2563eb" },
    { label: "机器人", color: "#0f9488" },
    { label: "计算机视觉", color: "#7c3aed" },
    { label: "清晰思考", color: "#d97706" },
    { label: "创造力", color: "#db2777" }
  ];
  var BW = 116, BH = 46;

  var root, canvas, ctx, joints, target, goal, blocks, held, scan, done, t = 0, auto = null, pointerIn = false, grip = 0;

  function homes() {
    return [
      { x: 120, y: SHELF.y - BH / 2 }, { x: 250, y: SHELF.y - BH / 2 },
      { x: 90, y: TABLE - BH / 2 }, { x: 225, y: TABLE - BH / 2 }, { x: 610, y: TABLE - BH / 2 }
    ];
  }
  function reset() {
    var h = homes();
    blocks = BLOCKS.map(function (b, i) { return { i: i, label: b.label, color: b.color, x: h[i].x, y: h[i].y, hx: h[i].x, hy: h[i].y, state: "rest" }; });
    joints = [{ x: BASE.x, y: BASE.y }, { x: BASE.x, y: BASE.y - LEN[0] }, { x: BASE.x, y: BASE.y - LEN[0] - LEN[1] }, { x: BASE.x, y: BASE.y - LEN[0] - LEN[1] - LEN[2] }];
    target = { x: BASE.x, y: 160 }; goal = { x: BASE.x, y: 160 };
    held = null; scan = null; done = 0; auto = null;
    $$("#bot-cards li", root).forEach(function (li) { li.classList.remove("got", "flash"); });
    $("#bot-count").textContent = "0 / 5";
    $("#bot-auto").textContent = "▶ 自动演示";
  }

  /* FABRIK: move the 4 joints so the tip reaches the target, base fixed */
  function solve() {
    var reach = LEN[0] + LEN[1] + LEN[2];
    var dx = target.x - BASE.x, dy = target.y - BASE.y, d = Math.hypot(dx, dy);
    if (d > reach - 0.5) { target.x = BASE.x + dx / d * (reach - 0.5); target.y = BASE.y + dy / d * (reach - 0.5); }
    for (var it = 0; it < 12; it++) {
      joints[3].x = target.x; joints[3].y = target.y;
      for (var i = 2; i >= 0; i--) place(joints[i], joints[i + 1], LEN[i]);
      joints[0].x = BASE.x; joints[0].y = BASE.y;
      for (var k = 1; k <= 3; k++) place(joints[k], joints[k - 1], LEN[k - 1]);
      if (Math.hypot(joints[3].x - target.x, joints[3].y - target.y) < 0.3) break;
    }
  }
  function place(p, anchor, len) {
    var dx = p.x - anchor.x, dy = p.y - anchor.y, d = Math.hypot(dx, dy) || 1;
    p.x = anchor.x + dx / d * len; p.y = anchor.y + dy / d * len;
  }
  function angles() {
    var a = [], prev = -Math.PI / 2;
    for (var i = 0; i < 3; i++) {
      var ang = Math.atan2(joints[i + 1].y - joints[i].y, joints[i + 1].x - joints[i].x);
      var rel = ang - prev;
      while (rel > Math.PI) rel -= 2 * Math.PI;
      while (rel < -Math.PI) rel += 2 * Math.PI;
      a.push(Math.round(rel * 180 / Math.PI)); prev = ang;
    }
    return a;
  }
  function tip() { return joints[3]; }
  function blockAt(x, y) {
    for (var i = blocks.length - 1; i >= 0; i--) {
      var b = blocks[i];
      if (b.state === "rest" && Math.abs(x - b.x) < BW / 2 + 10 && Math.abs(y - b.y) < BH / 2 + 18) return b;
    }
    return null;
  }
  function overScanner(x) { return x > SCAN.x - 10 && x < SCAN.x + SCAN.w + 10; }
  function action() {
    var p = tip();
    if (!held) {
      var b = blockAt(p.x, p.y + 20);
      if (b) { held = b; b.state = "held"; grip = 1; }
      return !!b;
    }
    var b2 = held;
    held = null; grip = 0;
    if (overScanner(p.x) && !scan) {
      b2.state = "scan"; b2.x = SCAN.x + SCAN.w / 2; b2.y = SCAN.y - BH / 2;
      scan = { b: b2, t: 0 };
    } else { b2.state = "fall"; }
    return true;
  }
  function reveal(b) {
    var li = $$("#bot-cards li", root)[b.i];
    if (li) li.classList.add("got", "flash");
    done++;
    $("#bot-count").textContent = done + " / 5";
    if (done === 5) { D.award("robot", "帮机械臂认出全部方块，认识了 Louise"); $("#bot-auto").textContent = "▶ 自动演示"; }
  }

  /* auto demo: a small task queue */
  function planAuto() {
    var q = [];
    blocks.filter(function (b) { return b.state === "rest"; }).forEach(function (b) {
      q.push({ go: function () { return { x: b.x, y: b.y - 40 }; } });
      q.push({ go: function () { return { x: b.x, y: b.y - 22 }; } });
      q.push({ act: true });
      q.push({ go: function () { return { x: b.x, y: 150 }; } });
      q.push({ go: function () { return { x: SCAN.x + SCAN.w / 2, y: 260 }; } });
      q.push({ go: function () { return { x: SCAN.x + SCAN.w / 2, y: SCAN.y - BH - 22 }; } });
      q.push({ act: true });
      q.push({ go: function () { return { x: SCAN.x + SCAN.w / 2, y: 250 }; } });
      q.push({ wait: function () { return !scan; } });
    });
    return q;
  }
  function runAuto() {
    if (!auto || !auto.length) { auto = null; return; }
    var s = auto[0];
    if (s.go) {
      var g = s.go(); goal.x = g.x; goal.y = g.y;
      var moved = Math.hypot(target.x - (s.lx || 0), target.y - (s.ly || 0));
      s.lx = target.x; s.ly = target.y;
      s.still = moved < 0.4 ? (s.still || 0) + 1 : 0;
      if (Math.hypot(target.x - g.x, target.y - g.y) < 4 || s.still > 20) auto.shift();
    } else if (s.act) { action(); auto.shift(); }
    else if (s.wait) { if (s.wait()) auto.shift(); }
  }

  function update(dt) {
    t += dt;
    if (auto) runAuto();
    var dx = goal.x - target.x, dy = goal.y - target.y, d = Math.hypot(dx, dy), sp = (auto ? 520 : 1100) * dt;
    if (d > sp) { target.x += dx / d * sp; target.y += dy / d * sp; } else { target.x = goal.x; target.y = goal.y; }
    target.y = Math.min(target.y, TABLE - 26);
    solve();
    if (held) { held.x = tip().x; held.y = tip().y + 22 + BH / 2 - 8; }
    blocks.forEach(function (b) {
      if (b.state !== "fall") return;
      var sp2 = 900 * dt, ddx = b.hx - b.x, ddy = b.hy - b.y, dd = Math.hypot(ddx, ddy);
      if (dd <= sp2) { b.x = b.hx; b.y = b.hy; b.state = "rest"; } else { b.x += ddx / dd * sp2; b.y += ddy / dd * sp2; }
    });
    if (scan) {
      scan.t += dt;
      if (scan.t > 1.6 && !scan.shown) { scan.shown = true; reveal(scan.b); }
      if (scan.t > 2.6) { scan.b.state = "gone"; scan = null; }
    }
  }

  function draw() {
    ctx.fillStyle = "#0c1830"; ctx.fillRect(0, 0, VW, VH);
    ctx.strokeStyle = "rgba(120,170,255,.08)"; ctx.lineWidth = 1;
    for (var x = 0; x < VW; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, VH); ctx.stroke(); }
    for (var y = 0; y < VH; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(VW, y); ctx.stroke(); }
    ctx.fillStyle = "#1a2b4d"; ctx.fillRect(0, TABLE, VW, VH - TABLE);
    ctx.fillStyle = "#26406e"; ctx.fillRect(0, TABLE, VW, 6);
    ctx.fillStyle = "#26406e"; ctx.fillRect(SHELF.x0, SHELF.y, SHELF.x1 - SHELF.x0, 10);
    ctx.fillStyle = "#1a2b4d"; ctx.fillRect(SHELF.x0 + 20, SHELF.y + 10, 8, 40); ctx.fillRect(SHELF.x1 - 28, SHELF.y + 10, 8, 40);
    drawScanner();
    ctx.save();
    ctx.strokeStyle = "rgba(125,211,252,.25)"; ctx.setLineDash([4, 6]);
    ctx.beginPath(); ctx.arc(BASE.x, BASE.y, LEN[0] + LEN[1] + LEN[2], Math.PI, 2 * Math.PI); ctx.stroke();
    ctx.restore();
    blocks.forEach(function (b) { if (b.state !== "held" && b.state !== "gone") drawBlock(b); });
    drawArm();
    if (held) drawBlock(held);
    var a = angles();
    $("#bot-read").textContent = "θ₁ " + a[0] + "° · θ₂ " + a[1] + "° · θ₃ " + a[2] + "°";
    if (pointerIn && !auto) {
      ctx.strokeStyle = "#7dd3fc"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(goal.x, goal.y, 10, 0, 6.283); ctx.moveTo(goal.x - 16, goal.y); ctx.lineTo(goal.x + 16, goal.y); ctx.moveTo(goal.x, goal.y - 16); ctx.lineTo(goal.x, goal.y + 16); ctx.stroke();
    }
    if (done === 5 && !scan) {
      ctx.fillStyle = "rgba(15,148,136,.92)"; rr(250, 40, 420, 64, 14); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.font = '800 24px "PingFang SC", sans-serif'; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("✓ 5 个方块全部识别完成", 460, 72);
    }
  }
  function rr(x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function drawBlock(b) {
    ctx.save(); ctx.translate(b.x, b.y);
    ctx.fillStyle = "rgba(0,0,0,.3)"; rr(-BW / 2 + 4, -BH / 2 + 5, BW, BH, 8); ctx.fill();
    ctx.fillStyle = b.color; rr(-BW / 2, -BH / 2, BW, BH, 8); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.18)"; rr(-BW / 2, -BH / 2, BW, 12, 8); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.font = '800 17px "PingFang SC", sans-serif'; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(b.label, 0, 1);
    ctx.restore();
  }
  function drawScanner() {
    var cx = SCAN.x + SCAN.w / 2;
    ctx.fillStyle = "#0f2a4a"; rr(SCAN.x, SCAN.y - 8, SCAN.w, 14, 6); ctx.fill();
    ctx.fillStyle = "#22d3ee"; ctx.fillRect(SCAN.x + 10, SCAN.y - 8, SCAN.w - 20, 3);
    ctx.fillStyle = "#1e3a63"; ctx.fillRect(SCAN.x + SCAN.w - 16, 210, 10, SCAN.y - 210);
    ctx.fillRect(cx - 10, 200, SCAN.w / 2 + 4, 12);
    ctx.fillStyle = "#0b1220"; rr(cx - 26, 206, 52, 30, 8); ctx.fill();
    ctx.fillStyle = scan ? "#f43f5e" : "#22d3ee"; ctx.beginPath(); ctx.arc(cx, 222, 8, 0, 6.283); ctx.fill();
    ctx.fillStyle = "rgba(34,211,238,.06)";
    ctx.beginPath(); ctx.moveTo(cx - 14, 236); ctx.lineTo(SCAN.x, SCAN.y - 8); ctx.lineTo(SCAN.x + SCAN.w, SCAN.y - 8); ctx.lineTo(cx + 14, 236); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#7dd3fc"; ctx.font = '700 15px "PingFang SC", sans-serif'; ctx.textAlign = "center";
    ctx.fillText("视觉扫描台", cx, SCAN.y + 30);
    if (scan) {
      var b = scan.b, p = Math.min(1, scan.t / 1.4);
      var top = 236, bot = SCAN.y - 8, ly = top + (bot - top) * p;
      if (scan.t < 1.4) {
        ctx.strokeStyle = "rgba(34,211,238,.9)"; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(SCAN.x + 8, ly); ctx.lineTo(SCAN.x + SCAN.w - 8, ly); ctx.stroke();
      }
      if (scan.t > 1.0) {
        var x0 = b.x - BW / 2 - 8, y0 = b.y - BH / 2 - 8, w = BW + 16, h = BH + 16, c = 14;
        ctx.strokeStyle = "#4ade80"; ctx.lineWidth = 3;
        [[x0, y0, 1, 1], [x0 + w, y0, -1, 1], [x0, y0 + h, 1, -1], [x0 + w, y0 + h, -1, -1]].forEach(function (q) {
          ctx.beginPath(); ctx.moveTo(q[0] + c * q[2], q[1]); ctx.lineTo(q[0], q[1]); ctx.lineTo(q[0], q[1] + c * q[3]); ctx.stroke();
        });
        var conf = (0.93 + (b.i * 0.013) % 0.06).toFixed(2);
        var txt = b.label + "  " + conf;
        ctx.font = '700 15px "SF Mono", Menlo, monospace';
        var tw = ctx.measureText(txt).width + 14;
        ctx.fillStyle = "#4ade80"; ctx.fillRect(x0, y0 - 24, tw, 22);
        ctx.fillStyle = "#052e16"; ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.fillText(txt, x0 + 7, y0 - 13);
      }
    }
  }
  function drawArm() {
    ctx.fillStyle = "#1e3a63"; rr(BASE.x - 60, TABLE - 26, 120, 30, 8); ctx.fill();
    ctx.fillStyle = "#2b4f85"; ctx.beginPath(); ctx.arc(BASE.x, BASE.y, 34, Math.PI, 2 * Math.PI); ctx.fill();
    var widths = [26, 20, 14];
    for (var i = 0; i < 3; i++) {
      var a = joints[i], b = joints[i + 1];
      ctx.strokeStyle = "#0b1220"; ctx.lineWidth = widths[i] + 6; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.strokeStyle = i === 2 ? "#cbd5e1" : "#e2e8f0"; ctx.lineWidth = widths[i];
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.strokeStyle = "rgba(148,163,184,.8)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    for (var k = 0; k < 3; k++) {
      ctx.fillStyle = "#f59e0b"; ctx.beginPath(); ctx.arc(joints[k].x, joints[k].y, k ? 11 : 15, 0, 6.283); ctx.fill();
      ctx.fillStyle = "#0b1220"; ctx.beginPath(); ctx.arc(joints[k].x, joints[k].y, 4, 0, 6.283); ctx.fill();
    }
    var p = joints[3], q = joints[2], ang = Math.atan2(p.y - q.y, p.x - q.x);
    ctx.save(); ctx.translate(p.x, p.y);
    var open = held ? 0 : 1;
    ctx.fillStyle = "#94a3b8";
    ctx.fillRect(-20, -6, 40, 10);
    ctx.fillRect(-20 - open * 8, 2, 7, 24); ctx.fillRect(13 + open * 8, 2, 7, 24);
    ctx.fillStyle = "#0b1220"; ctx.beginPath(); ctx.arc(0, -14, 9, 0, 6.283); ctx.fill();
    ctx.fillStyle = "#38bdf8"; ctx.beginPath(); ctx.arc(0, -14, 5 + Math.sin(t * 4) * 1, 0, 6.283); ctx.fill();
    ctx.restore();
    void ang;
  }

  D.register("louise", {
    init: function (el) {
      root = el;
      canvas = $("#bot-canvas");
      ctx = D.hiDPI(canvas);
      canvas.addEventListener("pointermove", function (e) {
        if (auto) return;
        var p = D.pointer(canvas, e); goal.x = p.x; goal.y = p.y; pointerIn = true;
      });
      canvas.addEventListener("pointerleave", function () { pointerIn = false; });
      canvas.addEventListener("pointerdown", function (e) {
        if (auto) return;
        var p = D.pointer(canvas, e); goal.x = p.x; goal.y = p.y; pointerIn = true;
        action();
      });
      $("#bot-auto").onclick = function () {
        if (auto) { auto = null; this.textContent = "▶ 自动演示"; return; }
        if (done === 5) reset();
        if (held) { held.state = "fall"; held = null; }
        auto = planAuto();
        this.textContent = "⏸ 停止演示";
      };
      $("#bot-reset").onclick = reset;
      reset(); solve(); draw();
    },
    enter: function () { draw(); },
    leave: function () { pointerIn = false; },
    tick: function (dt) { update(dt); draw(); if (auto === null && $("#bot-auto").textContent.indexOf("停止") >= 0) $("#bot-auto").textContent = "▶ 自动演示"; },
    _state: function () { return { done: done, held: held && held.label, auto: !!auto, tip: { x: Math.round(tip().x), y: Math.round(tip().y) } }; }
  });
})();
