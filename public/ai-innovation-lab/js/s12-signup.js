/* Registration — pick a group slot and a campus; see "my week". */
(function () {
  "use strict";
  var D = window.Deck, $ = D.$, $$ = D.$$;
  var CAMPUS = [
    "200 Spectrum Center Dr., Suite 1460, Irvine, CA 92618",
    "20955 Pathfinder Rd., Suite 120, Diamond Bar, CA 91765"
  ];
  var DAYS = ["周一", "周二", "周三", "周四", "周五"];
  var root, slot = null;

  function week() {
    var html = '<p class="myweek-h">' + (slot ? "我的一周" : "我的一周 · 先在左边选一个小组时段") + "</p>";
    for (var d = 1; d <= 5; d++) {
      var ev = "";
      if (slot && +slot.d === d) ev = '<div class="ev g">小组创作课<br>' + slot.t + "<br>60 分钟</div>";
      if (d === 5) ev = '<div class="ev w">联合创作工坊<br>4:30–6:00<br>90 分钟</div>';
      if (!ev) ev = '<div class="ev idle">—</div>';
      html += '<div class="day"><b>' + DAYS[d - 1] + "</b>" + ev + "</div>";
    }
    $("#myweek").innerHTML = html;
  }

  D.register("signup", {
    init: function (el) {
      root = el;
      $$(".slot", root).forEach(function (b) {
        b.onclick = function () {
          slot = { d: b.dataset.d, t: b.dataset.t };
          $$(".slot", root).forEach(function (x) { x.classList.toggle("on", x === b); });
          week();
          D.award("slot", "排好了“我的一周”");
        };
      });
      $$(".cp-tabs button", root).forEach(function (b) {
        b.onclick = function () {
          $$(".cp-tabs button", root).forEach(function (x) { x.classList.toggle("on", x === b); });
          $("#cp-addr").textContent = CAMPUS[+b.dataset.c];
        };
      });
      week();
    }
  });
})();
