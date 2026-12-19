/* Small helper for the 3D slides: renderer on a stage-sized canvas, optional bloom, text sprites, picking.
   Uses the global THREE from js/vendor/three.iife.js (a classic script, so it works from file://). */
(function () {
  "use strict";
  var D = window.Deck;

  D.three = function (canvas, opts) {
    opts = opts || {};
    var T = window.THREE;
    if (!T) return null;
    var w = canvas.width, h = canvas.height, renderer, composer = null, bloom = null;
    try {
      renderer = new T.WebGLRenderer({ canvas: canvas, antialias: !opts.bloom, alpha: !!opts.alpha, powerPreference: "high-performance" });
    } catch (e) {
      return null;
    }
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";
    var scene = new T.Scene();
    var camera = new T.PerspectiveCamera(opts.fov || 50, w / h, 0.1, 4000);
    if (opts.bloom) {
      composer = new T.EffectComposer(renderer);
      composer.addPass(new T.RenderPass(scene, camera));
      bloom = new T.UnrealBloomPass(new T.Vector2(w, h), opts.bloom.strength || 0.9, opts.bloom.radius || 0.6, opts.bloom.threshold || 0.15);
      composer.addPass(bloom);
      composer.addPass(new T.OutputPass());
    }
    function fit() {
      var pr = Math.min(opts.maxPR || 2, (window.devicePixelRatio || 1) * Math.max(1, D.scale || 1));
      renderer.setPixelRatio(pr);
      renderer.setSize(w, h, false);
      if (composer) { composer.setPixelRatio(pr); composer.setSize(w, h); }
    }
    fit();
    window.addEventListener("resize", function () { setTimeout(fit, 120); });
    var ray = new T.Raycaster(), v2 = new T.Vector2();

    function label(text, o) {
      o = o || {};
      var px = o.px || 64, pad = px * 0.5, font = (o.weight || 800) + " " + px + 'px "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif';
      var c = document.createElement("canvas"), g = c.getContext("2d");
      g.font = font;
      var lines = String(text).split("\n"), tw = 0;
      lines.forEach(function (l) { tw = Math.max(tw, g.measureText(l).width); });
      c.width = Math.ceil(tw + pad * 2);
      c.height = Math.ceil(px * 1.3 * lines.length + pad);
      g.font = font; g.textAlign = "center"; g.textBaseline = "middle";
      if (o.bg) {
        g.fillStyle = o.bg;
        var r = Math.min(c.height / 2, px * 0.6);
        g.beginPath(); g.moveTo(r, 0); g.arcTo(c.width, 0, c.width, c.height, r); g.arcTo(c.width, c.height, 0, c.height, r);
        g.arcTo(0, c.height, 0, 0, r); g.arcTo(0, 0, c.width, 0, r); g.closePath(); g.fill();
      }
      if (o.glow) { g.shadowColor = o.glow; g.shadowBlur = px * 0.35; }
      g.fillStyle = o.color || "#fff";
      lines.forEach(function (l, i) { g.fillText(l, c.width / 2, pad / 2 + px * 1.3 * (i + 0.5)); });
      var tex = new T.CanvasTexture(c);
      tex.colorSpace = T.SRGBColorSpace;
      var mat = new T.SpriteMaterial({ map: tex, transparent: true, depthTest: o.depthTest !== false, depthWrite: false });
      var s = new T.Sprite(mat), size = o.size || 1;
      s.scale.set(size * c.width / c.height, size, 1);
      s.userData.aspect = c.width / c.height;
      return s;
    }
    function texture(src, repeatX, repeatY) {
      var t = new T.TextureLoader().load(src);
      t.colorSpace = T.SRGBColorSpace;
      if (repeatX) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(repeatX, repeatY || repeatX); }
      return t;
    }
    /* soft round sprite texture for glows and particles */
    function dot() {
      var c = document.createElement("canvas");
      c.width = c.height = 64;
      var g = c.getContext("2d"), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.35, "rgba(255,255,255,.55)"); gr.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
      return new T.CanvasTexture(c);
    }
    function pick(e, objects) {
      var r = canvas.getBoundingClientRect();
      v2.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(v2, camera);
      return ray.intersectObjects(objects, true);
    }
    return { T: T, renderer: renderer, scene: scene, camera: camera, w: w, h: h, bloom: bloom, label: label, texture: texture, dot: dot, pick: pick,
      render: function () { if (composer) composer.render(); else renderer.render(scene, camera); } };
  };

  D.no3d = function (canvas) {
    var p = document.createElement("p");
    p.className = "no3d";
    p.textContent = "这台电脑的浏览器没有打开 3D（WebGL），这一页的立体画面显示不出来。";
    canvas.parentNode.insertBefore(p, canvas);
  };
})();
