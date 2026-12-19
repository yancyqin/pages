/* Slide 8 — 《夺星棋》, playable.
   Rules from the course outline: take turns moving one square; step on a star to keep it; first to five wins.
   v1 (week 2): the first time a player falls two stars behind, they automatically move one extra square.
   v2 (week 3 / AI prompt): "每位玩家第一次落后两颗星时，得到一次多走一格的机会。什么时候用由玩家决定，追平再落后也不补发。" */
(function () {
  "use strict";
  var D = window.Deck, $ = D.$, $$ = D.$$;
  var N = 7, GOAL = 5, NAMES = ["红方", "蓝方"];
  var root, variant = 0, vsBot = false, first = 0;
  var pos, headings, stars, score, turn, stepsLeft, grant, used, over, moveNo, log, botTimer, boosting;

  function key(r, c) { return r * N + c; }
  function newGame() {
    clearTimeout(botTimer);
    pos = [{ r: N - 1, c: 0 }, { r: 0, c: N - 1 }];
    if (first === 1) pos = [{ r: 0, c: N - 1 }, { r: N - 1, c: 0 }];
    stars = {};
    stars[key(3, 3)] = true;
    var cells = [];
    for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) {
      var k = key(r, c), mk = key(N - 1 - r, N - 1 - c);
      if (k < mk && !(r === N - 1 && c === 0) && !(r === 0 && c === N - 1)) cells.push([r, c]);
    }
    for (var i = 0; i < 4; i++) {
      var j = Math.floor(Math.random() * cells.length), p = cells.splice(j, 1)[0];
      stars[key(p[0], p[1])] = true;
      stars[key(N - 1 - p[0], N - 1 - p[1])] = true;
    }
    headings = first ? [225, 45] : [45, 225];
    $$("#sc-variants button, #sc-opp button", root).forEach(function (btn) {
      btn.setAttribute("aria-pressed", String(btn.classList.contains("on")));
    });
    drawBoard();
    winHtml = "";
    score = [0, 0]; turn = first; stepsLeft = 1; grant = [false, false]; used = [false, false];
    over = false; moveNo = 0; log = []; boosting = false;
    render();
    maybeBot();
  }
  function legal(p) {
    var me = pos[p], op = pos[1 - p], out = [];
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
      var r = me.r + d[0], c = me.c + d[1];
      if (r < 0 || c < 0 || r >= N || c >= N) return;
      if (r === op.r && c === op.c) return;
      out.push({ r: r, c: c });
    });
    return out;
  }
  function move(r, c) {
    if (over) return;
    var p = turn;
    if (!legal(p).some(function (m) { return m.r === r && m.c === c; })) return;
    var angle = Math.atan2(c - pos[p].c, pos[p].r - r) * 180 / Math.PI;
    headings[p] = angle + 360 * Math.round((headings[p] - angle) / 360);
    pos[p] = { r: r, c: c };
    moveNo++;
    var got = !!stars[key(r, c)];
    if (got) { delete stars[key(r, c)]; score[p]++; }
    log.push({ p: p, t: moveNo + ". " + NAMES[p] + " → " + "ABCDEFG"[c] + (N - r) + (got ? " ★" : "") + (stepsLeft > 1 ? "（加速第 1 步）" : boosting ? "（加速第 2 步）" : "") });
    if (score[p] >= GOAL) { over = true; render(); finish(p); return; }
    checkGrant();
    stepsLeft--;
    if (stepsLeft <= 0) {
      boosting = false;
      turn = 1 - p;
      stepsLeft = 1;
      if (variant === 1 && grant[turn] && !used[turn]) { used[turn] = true; stepsLeft = 2; boosting = true; log.push({ p: turn, t: NAMES[turn] + "落后两颗星：这回合自动多走一格", mark: true }); }
    }
    render();
    if (!Object.keys(stars).length) { over = true; render(); finish(score[0] > score[1] ? 0 : 1); return; }
    maybeBot();
  }
  function checkGrant() {
    if (variant === 0) return;
    for (var p = 0; p < 2; p++) {
      if (!grant[p] && score[1 - p] - score[p] >= 2) {
        grant[p] = true;
        log.push({ p: p, t: NAMES[p] + "第一次落后两颗星，得到一次“多走一格”" + (variant === 2 ? "（自己决定何时用）" : ""), mark: true });
      }
    }
  }
  function useBoost() {
    var p = turn;
    if (variant !== 2 || !grant[p] || used[p] || over || stepsLeft !== 1) return;
    used[p] = true; stepsLeft = 2; boosting = true;
    log.push({ p: p, t: NAMES[p] + "决定现在用“多走一格”", mark: true });
    render();
  }
  var winHtml = "";
  function finish(w) {
    D.award("starchess", "下完一盘《夺星棋》");
    winHtml = "<b>" + NAMES[w] + "赢了 " + score[w] + " : " + score[1 - w] + "</b>" +
      "<p>问问输的一方：从哪一步起，你觉得还有机会？<br>哪一步你最想放弃？</p>" +
      '<div style="display:flex;gap:12px;margin-top:8px"><button type="button" class="btn-big" id="sc-again">互换先后手，再来一局</button></div>';
    showWin();
  }
  function showWin() {
    if (!over || !winHtml || $(".sc-win", root)) return;
    var d = document.createElement("div");
    d.className = "sc-win";
    d.innerHTML = winHtml;
    $("#board").appendChild(d);
    $("#sc-again").onclick = function () { first = 1 - first; newGame(); };
  }
  function maybeBot() {
    if (!vsBot || over || turn !== 1) return;
    botTimer = setTimeout(function () {
      if (!vsBot || over || turn !== 1 || !D.active("starchess")) return;
      if (variant === 2 && grant[1] && !used[1] && stepsLeft === 1) {
        var d = dist(pos[1]);
        if (d === 2 || score[0] >= GOAL - 1) useBoost();
      }
      var best = null, bd = 1e9;
      legal(1).forEach(function (m) {
        var d = stars[key(m.r, m.c)] ? -1 : dist(m) + Math.random() * 0.5;
        if (d < bd) { bd = d; best = m; }
      });
      if (best) move(best.r, best.c);
    }, 650);
  }
  function dist(from) {
    var seen = {}, q = [[from.r, from.c, 0]], op = pos[0];
    seen[key(from.r, from.c)] = 1;
    while (q.length) {
      var c = q.shift();
      if (stars[key(c[0], c[1])] && c[2] > 0) return c[2];
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
        var r = c[0] + d[0], cc = c[1] + d[1], k = key(r, cc);
        if (r < 0 || cc < 0 || r >= N || cc >= N || seen[k] || (r === op.r && cc === op.c)) return;
        seen[k] = 1; q.push([r, cc, c[2] + 1]);
      });
    }
    return 99;
  }
  // Keep the two ships in the DOM so the browser can animate their flight between cells.
  function drawBoard() {
    var b = $("#board");
    b.innerHTML = "";
    for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) {
      var cell = document.createElement("button");
      cell.type = "button";
      cell.className = "cell";
      cell.dataset.r = r;
      cell.dataset.c = c;
      cell.innerHTML = '<span class="star" aria-hidden="true"></span>';
      cell.onclick = function () { move(+this.dataset.r, +this.dataset.c); };
      b.appendChild(cell);
    }
    for (var p = 0; p < 2; p++) {
      var ship = document.createElement("div");
      ship.className = "pc p" + p;
      ship.setAttribute("aria-hidden", "true");
      ship.innerHTML = '<i class="ship"></i>';
      b.appendChild(ship);
    }
  }

  function render() {
    var b = $("#board"), moves = over ? [] : legal(turn);
    var botTurn = vsBot && turn === 1;
    $$(".cell", b).forEach(function (cell, k) {
      var r = +cell.dataset.r, c = +cell.dataset.c;
      var isL = !botTurn && moves.some(function (m) { return m.r === r && m.c === c; });
      var pickedUp = cell.classList.contains("has-star") && !stars[k];
      var label = "ABCDEFG"[c] + (N - r) + (stars[k] ? " 星星" : "");
      pos.forEach(function (pt, p) { if (pt.r === r && pt.c === c) label += " " + NAMES[p]; });
      cell.disabled = !isL;
      cell.setAttribute("aria-label", label);
      cell.className = "cell" + (isL ? " legal p" + turn : "") + (stars[k] ? " has-star" : "") + (pickedUp ? " grab" : "");
    });
    $$(".pc", b).forEach(function (el, k) {
      el.style.transform = "translate(" + (100 * pos[k].c) + "%, " + (100 * pos[k].r) + "%)";
      el.style.setProperty("--dir", headings[k] + "deg");
      el.classList.toggle("active", turn === k && !over);
      el.classList.toggle("boosting", boosting && turn === k && !over);
    });
    $$(".sc-p", root).forEach(function (el, k) {
      $("#sc-s" + k).textContent = score[k];
      el.classList.toggle("turn", !over && turn === k);
      $$(".progress i", el).forEach(function (pip, n) { pip.classList.toggle("lit", n < score[k]); });
    });
    var tt = $("#sc-turn");
    tt.className = "sc-turn p" + turn + (over ? " over" : "");
    tt.textContent = over ? "对局结束" : NAMES[turn] + (botTurn ? "（电脑）思考中…" : "走") +
      (stepsLeft > 1 ? " · 这回合走两格" : boosting ? " · 再走一格" : "");
    var info = "";
    if (variant === 0) info = "";
    else for (var p2 = 0; p2 < 2; p2++) {
      info += NAMES[p2] + "：" + (used[p2] ? "已用过加速" : grant[p2] ? (variant === 2 ? "有一次加速，可以自己决定何时用" : "下一回合自动加速") : "还没有加速") + "<br>";
    }
    $("#sc-boost").innerHTML = info;
    var canUse = variant === 2 && !over && grant[turn] && !used[turn] && stepsLeft === 1 && !botTurn;
    $("#sc-use").hidden = !canUse;
    $("#sc-moves").textContent = moveNo + " 步";
    var ol = $("#sc-log");
    ol.innerHTML = log.map(function (l) { return '<li class="' + (l.mark ? "mark" : "p" + l.p) + '">' + l.t + "</li>"; }).join("");
    ol.scrollTop = ol.scrollHeight;
    showWin();
  }

  D.register("starchess", {
    init: function (el) {
      root = el;
      $$(".progress", root).forEach(function (el) {
        el.innerHTML = "<i></i>".repeat(GOAL);
      });
      $$("#sc-variants button", root).forEach(function (b) {
        b.onclick = function () {
          variant = +b.dataset.v;
          $$("#sc-variants button", root).forEach(function (x) { x.classList.toggle("on", x === b); });
          newGame();
        };
      });
      $$("#sc-opp button", root).forEach(function (b) {
        b.onclick = function () {
          vsBot = b.dataset.o === "bot";
          $$("#sc-opp button", root).forEach(function (x) { x.classList.toggle("on", x === b); });
          newGame();
        };
      });
      $("#sc-use").onclick = useBoost;
      $("#sc-new").onclick = newGame;
      $("#sc-swap").onclick = function () { first = 1 - first; newGame(); };
      $$(".sc-chance button", root).forEach(function (b) {
        b.onclick = function () {
          var p = +b.dataset.p;
          log.push({ p: p, t: "第 " + moveNo + " 步后，" + NAMES[p] + "说：我觉得还有机会（" + score[0] + " : " + score[1] + "）", mark: true });
          render();
          D.award("chance", "在棋谱里标出“我觉得还有机会”");
        };
      });
      newGame();
    },
    enter: function () { maybeBot(); },
    leave: function () { clearTimeout(botTimer); },
    key: function (e) {
      var k = e.key.toLowerCase(), d = { w: [-1, 0], s: [1, 0], a: [0, -1], d: [0, 1] }[k];
      if (!d || over || (vsBot && turn === 1)) return false;
      move(pos[turn].r + d[0], pos[turn].c + d[1]);
      return true;
    },
    _state: function () { return { score: score.slice(), turn: turn, stars: Object.keys(stars).length, grant: grant.slice(), used: used.slice(), stepsLeft: stepsLeft, over: over }; },
    _move: move, _use: useBoost,
    _setup: function (o) { newGame(); if (o.stars) { stars = {}; o.stars.forEach(function (c) { stars[key(c[0], c[1])] = true; }); } if (o.pos) pos = o.pos; render(); }
  });
})();
