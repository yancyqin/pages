/* Slide 9 — the museum case, built exactly as its AI prompt says:
   pick a spot in the picture → write your thought → hear the author's story → go back to that spot. */
(function () {
  "use strict";
  var D = window.Deck, $ = D.$, $$ = D.$$;
  var SPOTS = {
    pop: { name: "冰棍", chips: ["好想吃！", "它一定很珍贵", "天好热"] },
    girl: { name: "女孩", chips: ["她好小", "她很开心", "她在等什么？"] },
    arm: { name: "胳膊", chips: ["有人在照顾她", "这是谁的手？", "在分享"] },
    sun: { name: "太阳", chips: ["夏天", "热得要化了"] }
  };
  var root, step = 0, pick = null, note = "";

  function setSteps() {
    $$("#ps-art .hot", root).forEach(function (hot) { hot.disabled = step > 1; });
    $$("#ps-steps li", root).forEach(function (li, k) {
      li.classList.toggle("on", k === step);
      if (k === step) li.setAttribute("aria-current", "step");
      else li.removeAttribute("aria-current");
      li.classList.toggle("done", k < step);
    });
  }
  function box(html) { $("#ps-box").innerHTML = html; }
  function choose(k) {
    if (step > 1) return;
    if (step === 1 && k === pick) return;
    pick = k;
    $$("#ps-art .hot", root).forEach(function (g) { g.classList.toggle("sel", g.dataset.k === k); });
    step = 1; setSteps();
    var s = SPOTS[k];
    box("<h4>你选了「" + s.name + "」，想到了什么？</h4>" +
      '<textarea id="ps-note" maxlength="120" aria-label="写下你的联想" placeholder="写一句你的联想……"></textarea>' +
      '<div class="ps-chips">' + s.chips.map(function (c) { return '<button type="button">' + c + "</button>"; }).join("") + "</div>" +
      '<button type="button" class="btn-big" id="ps-go">写好了，听作者的故事 →</button>');
    $$(".ps-chips button", root).forEach(function (b) { b.onclick = function () { $("#ps-note").value = b.textContent; }; });
    $("#ps-go").onclick = story;
  }
  function story() {
    note = ($("#ps-note").value || "").trim() || SPOTS[pick].chips[0];
    $$("#ps-art .hot", root).forEach(function (g) { g.classList.remove("sel"); });
    step = 2; setSteps();
    box("<h4>作者的故事</h4><p style=\"margin:0\">朋友花两美元，请她吃了一根冰棍。<br>她把这件事画了下来：冰棍比人还大，朋友只露出一条伸过来的胳膊。</p>" +
      '<button type="button" class="btn-big" id="ps-back" style="margin-top:12px">回到我选的那一处 →</button>');
    $("#ps-back").onclick = back;
  }
  function back() {
    step = 3; setSteps();
    $$("#ps-art .hot", root).forEach(function (g) { g.classList.toggle("sel", g.dataset.k === pick); });
    box("<h4>再看看「" + SPOTS[pick].name + "」</h4><p style=\"margin:0\">你刚才写：“" + escapeHtml(note) + "”<br>听完故事，你还这样想吗？有根据的不同理解，也值得保留。</p>" +
      '<p class="ps-quote">那两块钱在她心里有多大，画面上就有多大。<small>—— 一位老师的读法（Yancy 的教育笔记）</small></p>');
    D.award("popsicle", "走完了“冰棍”展品的四步");
  }
  function escapeHtml(s) { return s.replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function reset() {
    step = 0; pick = null; note = "";
    $$("#ps-art .hot", root).forEach(function (g) { g.classList.remove("sel"); });
    setSteps();
    box("<h4>点选画里的一处</h4><p style=\"margin:0\">你最先注意到哪里？冰棍、女孩、伸过来的胳膊，还是太阳？</p>");
  }
  function real(on) {
    var art = $("#ps-art");
    art.classList.toggle("real", on);
    $$("img", art).forEach(function (img, i) { img.setAttribute("aria-hidden", String(i !== Number(on))); });
    $(".ps-missing", root).hidden = !on;
    $(".ps-note", root).hidden = on;
    if (on) D.award("realscale", "试了“按实物比例重画”");
  }

  D.register("popsicle", {
    init: function (el) {
      root = el;
      $$("#ps-art .hot", root).forEach(function (g) { g.addEventListener("click", function () { choose(g.dataset.k); }); });
      $("#ps-real").onchange = function () { real(this.checked); this.blur(); };
      $("#ps-reset").onclick = function () { $("#ps-real").checked = false; real(false); reset(); };
      D.tabs($(".s9-right", root));
      reset();
    },
    _choose: choose, _state: function () { return { step: step, pick: pick }; }
  });
})();
