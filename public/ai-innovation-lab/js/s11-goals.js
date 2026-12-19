/* Each chest can be demonstrated again, with one award for finding all three. */
(function () {
  "use strict";
  var D = window.Deck;
  D.register("goals", {
    init: function (el) {
      var seen = new Set();
      D.$$(".loot-card", el).forEach(function (card, i) {
        var closedLabel = card.getAttribute("aria-label");
        var result = D.$(".loot-in", card);
        var scene = D.$(".loot-scene", card);
        for (var n = 0; n < 24; n++) {
          var spark = document.createElement("i");
          spark.style.left = (15 + Math.random() * 68) + "%";
          spark.style.setProperty("--drift", Math.round(Math.random() * 140 - 70) + "px");
          spark.style.setProperty("--rise", -Math.round(50 + Math.random() * 180) + "px");
          spark.style.animationDelay = (0.1 + Math.random() * 0.48) + "s";
          scene.appendChild(spark);
        }
        card.onclick = function () {
          var open = card.classList.toggle("open");
          card.setAttribute("aria-expanded", String(open));
          result.setAttribute("aria-hidden", String(!open));
          card.setAttribute("aria-label", open ? result.textContent + " 点击合上宝箱" : closedLabel);
          if (open) seen.add(i);
          if (seen.size === 3) D.award("goals", "打开了全部三个收获");
        };
      });
    }
  });
})();
