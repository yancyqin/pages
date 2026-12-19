/* Closing slide. The words are the owner's and live in index.html (#bloom-b2 fades in near the end of the bloom).
   One 3D flower carries the idea that products keep getting prettier: it starts as a grey wireframe bud and, as the
   slider moves (or by itself), gets "made prettier" the way a product does: wireframe → clay model → colour → light.
   Step 2 explores the questions we take away: the flower steps aside for the two questions and comes back as a bud.
   Step 3: PRESS START makes the bud bloom; pressing again goes to Q&A. */
(function () {
  "use strict";
  var D = window.Deck, $ = D.$, $$ = D.$$;
  var root, K, T, ready = false, flower, U, sparkU, glowSprite, t = 0;
  var m = 0, mT = 0, auto = true, step = 0, started = false, pulse = 0, grabbing = false;
  var pose = { y: 0.25, s: 0.9, dim: 1 }, ptr = { x: 0, y: 0 }, tilt = { x: 0, z: 0 };
  var fx, bits = [], win = 10, fun = 50, paid = false, thinkN = 0;

  var ROSE_VS =
    "attribute vec2 aP; uniform float uOpen; uniform float uPulse;" +
    "varying vec2 vUV; varying vec3 vN; varying vec3 vV; varying float vPet;" +
    "const float PI = 3.14159265;" +
    /* Paul Nylander's rose surface, with an opening factor: outer petals unfold first */
    "vec3 rose(float u, float v, float open){" +
    " float theta = mix(-2.0 * PI, 15.0 * PI, u);" +
    " float o = clamp(open * 1.7 - u * 0.7, 0.0, 1.0); o = o * o * (3.0 - 2.0 * o);" +
    " float phi = (PI / 2.0) * exp(-theta / (8.0 * PI)) * mix(0.2, 1.0, o);" +
    " float mm = mod(3.6 * theta, 2.0 * PI) / PI;" +
    " float X = 1.0 - 0.5 * pow(1.25 * (1.0 - mm) * (1.0 - mm) - 0.25, 2.0);" +
    " float x1 = v * mix(0.6, 1.0, o);" +
    " float y = 1.95653 * x1 * x1 * (1.27689 * x1 - 1.0) * (1.27689 * x1 - 1.0) * sin(phi);" +
    " float r = X * (x1 * sin(phi) + y * cos(phi));" +
    " float h = X * (x1 * cos(phi) - y * sin(phi));" +
    " return vec3(r * sin(theta), h, r * cos(theta)); }" +
    "void main(){" +
    " float e = 0.0012;" +
    " vec3 p = rose(aP.x, aP.y, uOpen);" +
    " vec3 pu = rose(aP.x + e, aP.y, uOpen);" +
    " vec3 pv = rose(aP.x, aP.y + 0.01, uOpen);" +
    " vec3 n = normalize(cross(pv - p, pu - p));" +
    " p *= 1.0 + uPulse * 0.06;" +
    " vec4 mv = modelViewMatrix * vec4(p, 1.0);" +
    " vN = normalize(normalMatrix * n); vV = normalize(-mv.xyz); vUV = aP; vPet = aP.x * 30.6;" +
    " gl_Position = projectionMatrix * mv; }";
  var ROSE_FS =
    "uniform float uFill; uniform float uColor; uniform float uGlow; uniform float uDim; uniform float uTime;" +
    "varying vec2 vUV; varying vec3 vN; varying vec3 vV; varying float vPet;" +
    "void main(){" +
    " vec3 n = normalize(vN); vec3 v = normalize(vV); if (dot(n, v) < 0.0) n = -n;" +
    " vec3 L = normalize(vec3(0.35, 0.85, 0.6));" +
    " float nl = clamp(dot(n, L), 0.0, 1.0); float lam = nl * 0.78 + 0.22;" +
    " float rim = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 2.6);" +
    " vec2 q = vec2(vPet * 4.0, vUV.y * 6.0); vec2 g = abs(fract(q - 0.5) - 0.5) / fwidth(q); float wire = 1.0 - min(min(g.x, g.y), 1.0);" +
    " vec3 bg = vec3(0.003, 0.004, 0.014);" +
    " vec3 wireCol = vec3(0.42, 0.62, 1.0);" +
    " vec3 clay = vec3(0.56, 0.58, 0.64) * lam;" +
    " vec3 deep = vec3(0.13, 0.0, 0.025); vec3 mid = vec3(0.52, 0.012, 0.095); vec3 tip = vec3(0.86, 0.15, 0.30);" +
    " vec3 pc = mix(deep, mid, smoothstep(0.0, 0.6, vUV.y)); pc = mix(pc, tip, smoothstep(0.62, 1.0, vUV.y));" +
    " pc = mix(pc, vec3(0.95, 0.30, 0.10), smoothstep(0.72, 1.0, vUV.x) * 0.4);" +
    " float spec = pow(clamp(dot(reflect(-L, n), v), 0.0, 1.0), 26.0);" +
    " vec3 colored = pc * (lam * 0.95 + 0.10) * (0.3 + 0.7 * smoothstep(0.02, 0.8, vUV.y)) * (0.78 + 0.22 * smoothstep(0.9, 0.2, vUV.x)) + vec3(0.7, 0.10, 0.18) * pow(1.0 - nl, 2.0) * 0.10;" +
    " float wipe = smoothstep(0.0, 0.3, uColor * 1.3 - vUV.y);" +
    " vec3 solid = mix(clay, colored, wipe);" +
    " vec3 col = mix(bg + wireCol * wire * 0.85, solid + wireCol * wire * 0.3 * (1.0 - uColor), uFill);" +
    " float edge = smoothstep(0.90, 1.0, vUV.y);" +
    " col += (vec3(1.0, 0.62, 0.72) * rim * 0.26 + pc * rim * 0.5 + vec3(1.0, 0.85, 0.88) * spec * 0.22 + vec3(1.0, 0.70, 0.78) * edge * 0.30) * uGlow;" +
    " col += pc * uGlow * 0.08 * (0.5 + 0.5 * sin(uTime * 1.6 + vUV.x * 40.0));" +
    " gl_FragColor = vec4(col * uDim, 1.0); }";
  /* stem and leaves go through the same stages */
  var GREEN_VS = "varying vec2 vUV; varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); vUV = uv; gl_Position = projectionMatrix * mv; }";
  var GREEN_FS =
    "uniform float uFill; uniform float uColor; uniform float uGlow; uniform float uDim; uniform vec2 uGrid;" +
    "varying vec2 vUV; varying vec3 vN; varying vec3 vV;" +
    "void main(){ vec3 n = normalize(vN); vec3 v = normalize(vV); if (dot(n, v) < 0.0) n = -n;" +
    " float lam = clamp(dot(n, normalize(vec3(0.35, 0.85, 0.6))), 0.0, 1.0) * 0.78 + 0.22; float rim = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 2.6);" +
    " vec2 q = vUV * uGrid; vec2 g = abs(fract(q - 0.5) - 0.5) / fwidth(q); float wire = 1.0 - min(min(g.x, g.y), 1.0);" +
    " vec3 wireCol = vec3(0.42, 0.62, 1.0); vec3 clay = vec3(0.56, 0.58, 0.64) * lam; vec3 green = vec3(0.10, 0.50, 0.22) * (lam + 0.1);" +
    " vec3 solid = mix(clay, green, uColor);" +
    " vec3 col = mix(vec3(0.003, 0.004, 0.014) + wireCol * wire * 0.85, solid + wireCol * wire * 0.3 * (1.0 - uColor), uFill);" +
    " col += vec3(0.45, 1.0, 0.6) * rim * 0.4 * uGlow;" +
    " gl_FragColor = vec4(col * uDim, 1.0); }";

  function smooth(a, b, x) { var k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); }

  function leaf(side, y0, len) {
    var NS = 14, NW = 6, pos = [], uv = [], idx = [], i, j;
    for (i = 0; i <= NS; i++) for (j = 0; j <= NW; j++) {
      var s = i / NS, w = (j / NW) * 2 - 1, wid = Math.pow(Math.sin(Math.PI * Math.min(1, s * 0.96 + 0.02)), 0.75) * 0.17 * len;
      pos.push(side * (0.03 + s * len * 0.92), y0 + s * len * 0.42 - s * s * len * 0.5 + (1 - w * w) * 0.035 * len, w * wid);
      uv.push(s, j / NW);
    }
    for (i = 0; i < NS; i++) for (j = 0; j < NW; j++) { var a = i * (NW + 1) + j, b = a + NW + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    var g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }

  function build() {
    K = D.three($("#end-canvas"), { fov: 40, bloom: { strength: 0.2, radius: 0.6, threshold: 0.86 }, maxPR: 1.75 });
    if (!K) { D.no3d($("#end-canvas")); return; }
    T = K.T;
    var S = K.scene, i;
    K.camera.position.set(0, 0.95, 4.4);
    K.camera.lookAt(0, 0.05, 0);
    S.add(new T.Mesh(new T.SphereGeometry(60, 24, 16), new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false,
      vertexShader: "varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: "varying vec3 vP; void main(){ vec3 d = normalize(vP); float g = smoothstep(-0.5, 0.9, d.y); vec3 c = mix(vec3(0.0045, 0.005, 0.02), vec3(0.001, 0.0015, 0.007), g); gl_FragColor = vec4(c, 1.0); }"
    })));
    var sp = [];
    for (i = 0; i < 700; i++) { var th = Math.random() * 6.283, y = Math.random() * 2 - 1, r = 30 + Math.random() * 20, s = Math.sqrt(1 - y * y); sp.push(r * s * Math.cos(th), r * y, r * s * Math.sin(th)); }
    var sg = new T.BufferGeometry();
    sg.setAttribute("position", new T.Float32BufferAttribute(sp, 3));
    S.add(new T.Points(sg, new T.PointsMaterial({ map: K.dot(), color: 0x9fb4ee, size: 0.32, transparent: true, opacity: 0.5, depthWrite: false, blending: T.AdditiveBlending })));

    U = { uOpen: { value: 0 }, uPulse: { value: 0 }, uFill: { value: 0 }, uColor: { value: 0 }, uGlow: { value: 0 }, uDim: { value: 1 }, uTime: { value: 0 } };
    var NU = 1000, NV = 24, ap = new Float32Array((NU + 1) * (NV + 1) * 2), idx = new Uint32Array(NU * NV * 6), o = 0, a, b, j;
    for (i = 0; i <= NU; i++) for (j = 0; j <= NV; j++) { ap[o++] = i / NU; ap[o++] = j / NV; }
    o = 0;
    for (i = 0; i < NU; i++) for (j = 0; j < NV; j++) { a = i * (NV + 1) + j; b = a + NV + 1; idx[o++] = a; idx[o++] = b; idx[o++] = a + 1; idx[o++] = a + 1; idx[o++] = b; idx[o++] = b + 1; }
    var rg = new T.BufferGeometry();
    rg.setAttribute("aP", new T.BufferAttribute(ap, 2));
    rg.setAttribute("position", new T.BufferAttribute(new Float32Array((NU + 1) * (NV + 1) * 3), 3));
    rg.setIndex(new T.BufferAttribute(idx, 1));
    var rose = new T.Mesh(rg, new T.ShaderMaterial({ vertexShader: ROSE_VS, fragmentShader: ROSE_FS, uniforms: U, side: T.DoubleSide }));
    rose.frustumCulled = false;

    function greenMat(gx, gy) {
      return new T.ShaderMaterial({ vertexShader: GREEN_VS, fragmentShader: GREEN_FS, side: T.DoubleSide,
        uniforms: { uFill: U.uFill, uColor: U.uColor, uGlow: U.uGlow, uDim: U.uDim, uGrid: { value: new T.Vector2(gx, gy) } } });
    }
    var curve = new T.CatmullRomCurve3([new T.Vector3(0, 0.04, 0), new T.Vector3(0.02, -0.3, 0.02), new T.Vector3(-0.05, -0.68, 0.04), new T.Vector3(0.03, -1.05, 0)]);
    var stem = new T.Mesh(new T.TubeGeometry(curve, 40, 0.034, 10, false), greenMat(22, 6));
    var cup = new T.Mesh(new T.ConeGeometry(0.11, 0.2, 14, 3, true), greenMat(6, 4));
    cup.rotation.x = Math.PI; cup.position.y = 0.0;
    var l1 = new T.Mesh(leaf(1, -0.5, 0.62), greenMat(10, 5)), l2 = new T.Mesh(leaf(-1, -0.78, 0.5), greenMat(10, 5));
    flower = new T.Group();
    flower.add(rose, stem, cup, l1, l2);
    S.add(flower);

    glowSprite = new T.Sprite(new T.SpriteMaterial({ map: K.dot(), color: 0xff2d6f, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending }));
    glowSprite.scale.setScalar(3.8);
    S.add(glowSprite);

    /* fireflies that arrive with the light */
    var NS2 = 360, fp = new Float32Array(NS2 * 3), fs = new Float32Array(NS2);
    for (i = 0; i < NS2; i++) {
      var aa = Math.random() * 6.283, rr = 0.9 + Math.random() * 1.7, yy = Math.random() * 2.2 - 0.6;
      fp[i * 3] = Math.cos(aa) * rr; fp[i * 3 + 1] = yy; fp[i * 3 + 2] = Math.sin(aa) * rr; fs[i] = Math.random();
    }
    var fg = new T.BufferGeometry();
    fg.setAttribute("position", new T.BufferAttribute(fp, 3));
    fg.setAttribute("aSeed", new T.BufferAttribute(fs, 1));
    sparkU = { uTime: { value: 0 }, uOn: { value: 0 }, uPR: { value: K.renderer.getPixelRatio() } };
    var flies = new T.Points(fg, new T.ShaderMaterial({
      transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: sparkU,
      vertexShader: "attribute float aSeed; uniform float uTime; uniform float uOn; uniform float uPR; varying float vA;" +
        "void main(){ vec3 p = position; float a = aSeed * 6.2832; p.y += sin(uTime * 0.6 + a * 3.0) * 0.18; p.x += cos(uTime * 0.4 + a * 5.0) * 0.12;" +
        " vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;" +
        " float tw = 0.5 + 0.5 * sin(uTime * (1.5 + aSeed * 2.5) + a * 9.0); vA = tw * uOn * smoothstep(aSeed * 0.8, aSeed * 0.8 + 0.2, uOn);" +
        " gl_PointSize = (3.0 + aSeed * 5.0) * uPR * (4.4 / -mv.z); }",
      fragmentShader: "varying float vA; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; float al = smoothstep(1.0, 0.0, r); gl_FragColor = vec4(vec3(1.0, 0.86, 0.62) * al * vA, al * vA); }"
    }));
    flies.frustumCulled = false;
    flower.add(flies);
    ready = true;
  }

  // The ship and collectibles share the same curve as the visible dotted line.
  var track, trackLength, ship, tokens, progress = 10;
  var stops = [23, 52, 80];
  var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  function positionAt(el, percent, pointForward) {
    var distance = trackLength * percent / 100;
    var p = track.getPointAtLength(distance);
    var turn = 0;
    if (pointForward) {
      var a = track.getPointAtLength(Math.max(0, distance - 2));
      var b = track.getPointAtLength(Math.min(trackLength, distance + 2));
      turn = Math.atan2(b.y - a.y, b.x - a.x) + Math.PI / 2;
    }
    el.style.transform = "translate(" + p.x + "px," + p.y + "px) translate(-50%, -50%) rotate(" + turn + "rad)";
  }
  function updateFlight(dt) {
    if (!trackLength) {
      trackLength = track.getTotalLength();
      if (!trackLength) return;
      tokens.forEach(function (el, i) { positionAt(el, stops[i]); });
    }
    progress += (win - progress) * (1 - Math.exp(-dt * (paid ? 12 : 6)));
    if (Math.abs(progress - win) < .03 || reducedMotion.matches) progress = win;
    positionAt(ship, progress, true);
    track.style.strokeDashoffset = 100 - progress;
    tokens.forEach(function (el, i) { el.classList.toggle("taken", progress >= stops[i]); });
  }

  // Gold and rose light radiate from the flower as it opens.
  function burst() {
    if (reducedMotion.matches) return;
    var colors = ["#ff8895", "#ffcf89", "#fff4bf", "#e795f6"];
    bits = [];
    for (var i = 0; i < 180; i++) {
      var a = Math.random() * Math.PI * 2, speed = 110 + Math.random() * 510;
      bits.push({ x: 400, y: 370, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
        size: 0.8 + Math.random() * 2.2, color: colors[i % colors.length], life: 1 + Math.random() * 1.5 });
    }
  }
  function drawFx(dt) {
    if (!fx || !bits.length) return;
    fx.clearRect(0, 0, 1600, 900);
    fx.save();
    fx.globalCompositeOperation = "lighter";
    bits = bits.filter(function (b) {
      b.life -= dt;
      if (b.life <= 0) return false;
      b.vx *= Math.exp(-1.25 * dt);
      b.vy = b.vy * Math.exp(-1.25 * dt) + 58 * dt;
      b.x += b.vx * dt; b.y += b.vy * dt;
      fx.globalAlpha = Math.min(1, b.life);
      fx.strokeStyle = b.color;
      fx.lineWidth = b.size;
      fx.lineCap = "round";
      fx.beginPath();
      fx.moveTo(b.x, b.y);
      fx.lineTo(b.x - .04 * b.vx, b.y - .04 * b.vy);
      fx.stroke();
      return true;
    });
    fx.restore();
  }
  function countAwards() {
    $("#end-stars").textContent = started ? "这次介绍里，你一共发现了 " + D.stars.size + " 个互动彩蛋" : "";
  }
  function bars(msg) {
    $("#p2w-win").style.width = win + "%";
    $("#p2w-fun").style.width = fun + "%";
    $("#p2w-msg").textContent = msg;
  }

  D.register("start", {
    steps: 3,
    init: function (el) {
      root = el;
      track = $("#q-trail");
      ship = $(".q-ship", root);
      tokens = $$(".q-flight i", root);
      fx = D.hiDPI($("#end-fx"));
      build();
      var range = $("#bloom-range");
      range.addEventListener("input", function () { auto = false; mT = range.value / 1000; });
      range.addEventListener("pointerdown", function () { grabbing = true; auto = false; });
      window.addEventListener("pointerup", function () { grabbing = false; });
      root.addEventListener("pointermove", function (e) {
        var r = root.getBoundingClientRect();
        ptr.x = ((e.clientX - r.left) / r.width) * 2 - 1; ptr.y = ((e.clientY - r.top) / r.height) * 2 - 1;
      });
      $("#end-canvas").addEventListener("click", function () { pulse = 1; });
      $("#p2w-pay").onclick = function () {
        if (paid) { bars("再充一次？已经赢了，还是没意思。"); return; }
        paid = true; win = 100; fun = 6;
        bars("一下子就赢了。然后呢？");
        D.award("p2w", "试了一次 Pay to win");
      };
      $("#p2w-think").onclick = function () {
        if (paid) { paid = false; win = 12; fun = 40; bars("把充值拿掉，靠自己的选择来赢。"); return; }
        thinkN++;
        win = Math.min(100, win + 14); fun = Math.min(100, fun + 12);
        var msgs = ["每一步都有选择。", "落后的人还有机会。", "输了也想再来一局。"];
        bars(win >= 100 ? "靠自己赢下来的这一局，记得最久。" : msgs[(thinkN - 1) % msgs.length]);
      };
      $("#press-start").onclick = function () {
        if (started) { D.next(); return; }
        started = true;
        $("#go-box").classList.add("started");
        pulse = 1;
        burst();
        D.award("start", "按下了 PRESS START");
        countAwards();
      };
      bars("点一点，哪种赢法更好玩？");
    },
    enter: function () {
      m = 0; mT = 0; auto = true; bits = [];
      started = false;
      $("#go-box").classList.remove("started");
      fx.clearRect(0, 0, 1600, 900);
    },
    setStep: function (i) {
      step = i;
      $$(".end-step", root).forEach(function (s, k) { s.classList.toggle("on", k === i); });
      if (i === 1) updateFlight(0);
      if (i === 2) countAwards();
      if (i !== 2 && bits.length) { bits = []; fx.clearRect(0, 0, 1600, 900); }
      // Offset the camera so the flower stays upright beside the closing line.
      if (ready) K.camera.setViewOffset(K.w, K.h, i === 2 ? 400 : 0, 0, K.w, K.h);
    },
    tick: function (dt) {
      t += dt;
      drawFx(dt);
      if (step === 0) { if (auto) mT = Math.min(1, mT + dt * 0.135); }
      else if (step === 1) {
        mT = 0.19;
        if (progress !== win || !trackLength) updateFlight(dt);
      }
      else mT = started ? 1 : 0.62;
      m += (mT - m) * Math.min(1, dt * (step === 0 ? 5 : 1.6));
      var range = $("#bloom-range");
      if (!grabbing && range) range.value = Math.round(m * 1000);
      $("#bloom-b2").style.opacity = smooth(0.7, 0.96, m);
      if (!ready) return;
      var want = step === 0 ? { y: 0.25, s: 0.9, dim: 1 } : step === 1 ? { y: 0.6, s: 0.7, dim: 0 } : { y: 0.09, s: 0.96, dim: 1 };
      var e = Math.min(1, dt * 2.4);
      pose.y += (want.y - pose.y) * e; pose.s += (want.s - pose.s) * e; pose.dim += (want.dim - pose.dim) * e;
      pulse = Math.max(0, pulse - dt * 1.3);
      var glow = smooth(0.7, 1, m);
      U.uOpen.value = smooth(0.06, 1, m);
      U.uFill.value = smooth(0.12, 0.34, m);
      U.uColor.value = smooth(0.36, 0.7, m);
      U.uGlow.value = glow + pulse * 0.6;
      U.uDim.value = pose.dim;
      U.uPulse.value = pulse * Math.sin(pulse * 9);
      U.uTime.value = t;
      sparkU.uTime.value = t; sparkU.uOn.value = glow * pose.dim;
      tilt.x += (ptr.y * 0.16 - tilt.x) * Math.min(1, dt * 3); tilt.z += (-ptr.x * 0.14 - tilt.z) * Math.min(1, dt * 3);
      flower.rotation.set(0.5 + tilt.x, flower.rotation.y + dt * (0.22 + glow * 0.1), tilt.z);
      flower.position.y = pose.y;
      /* fully dimmed = a black silhouette in the gap between the two question cards, so take it out of the picture */
      flower.visible = pose.dim > 0.03;
      flower.scale.setScalar(pose.s * (1.3 - 0.3 * U.uOpen.value));
      glowSprite.position.set(0, pose.y + 0.4 * pose.s, -0.6);
      glowSprite.scale.setScalar(3.8 * pose.s);
      glowSprite.material.opacity = (glow * 0.09 + pulse * 0.08) * pose.dim;
      if (K.bloom) K.bloom.strength = 0.1 + glow * 0.26 * pose.dim + pulse * 0.15;
      K.render();
    },
    _state: function () { return { m: +m.toFixed(3), step: step, started: started, auto: auto }; },
    _set: function (v) { auto = false; mT = v; m = v; }
  });
})();
