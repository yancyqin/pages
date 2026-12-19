/* Q&A before enrollment — 谢谢 · Q&A, with almost no words.
   One cloud of light dots spells 谢谢. Click (or →) and it turns into a big "?". Every click after that is one
   question answered: the "?" becomes a "!" for a moment and a small "!" is added to the row underneath.
   The dots shy away from the pointer. Everything is fixed-size (same dots, same buffers) so it can sit on
   screen for a whole Q&A. */
(function () {
  "use strict";
  var D = window.Deck, $ = D.$;
  var N = 30000, MAX_MARKS = 12;
  var root, K, T, ready = false, geo, U, shapes = {}, cur = null, t = 0, morph = 1, back = 0, count = 0, step = 0;
  var mouse = { x: 99, y: 99 }, push = 0, half = { w: 1, h: 1 };

  /* dots that fill a piece of text */
  function sample(text, font, yShift) {
    var c = document.createElement("canvas"), W = 1200, H = 600;
    c.width = W; c.height = H;
    var g = c.getContext("2d");
    g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = font;
    g.fillText(text, W / 2, H / 2 + (yShift || 0));
    var d = g.getImageData(0, 0, W, H).data, pts = [], x, y;
    for (y = 0; y < H; y += 2) for (x = 0; x < W; x += 2) if (d[(y * W + x) * 4 + 3] > 128) pts.push(x, y);
    var out = new Float32Array(N * 3), n = pts.length / 2, S = 13.2 / W;
    for (var i = 0; i < N; i++) {
      var k = n ? Math.floor(Math.random() * n) : 0;
      out[i * 3] = n ? (pts[k * 2] + Math.random() * 2 - W / 2) * S : 0;
      out[i * 3 + 1] = n ? (H / 2 - pts[k * 2 + 1] - Math.random() * 2) * S : 0;
      out[i * 3 + 2] = (Math.random() - 0.5) * 0.3;
    }
    return out;
  }
  function scatter() {
    var out = new Float32Array(N * 3);
    for (var i = 0; i < N; i++) {
      var a = Math.random() * 6.283, r = 6 + Math.random() * 9;
      out[i * 3] = Math.cos(a) * r * 1.4; out[i * 3 + 1] = Math.sin(a) * r * 0.8; out[i * 3 + 2] = (Math.random() - 0.5) * 8;
    }
    return out;
  }

  function build() {
    K = D.three($("#qa-canvas"), { fov: 40, bloom: { strength: 0.5, radius: 0.6, threshold: 0.55 }, maxPR: 1.75 });
    if (!K) { D.no3d($("#qa-canvas")); return; }
    T = K.T;
    K.camera.position.set(0, 0, 14);
    K.camera.lookAt(0, 0, 0);
    K.camera.setViewOffset(K.w, K.h, 0, 70, K.w, K.h);
    half.h = 14 * Math.tan((40 / 2) * Math.PI / 180); half.w = half.h * K.w / K.h;
    K.scene.background = new T.Color(0x05081a);
    var sp = [], i;
    for (i = 0; i < 500; i++) sp.push((Math.random() - 0.5) * 60, (Math.random() - 0.5) * 34, -8 - Math.random() * 20);
    var sg = new T.BufferGeometry();
    sg.setAttribute("position", new T.Float32BufferAttribute(sp, 3));
    K.scene.add(new T.Points(sg, new T.PointsMaterial({ map: K.dot(), color: 0x9fb4ee, size: 0.16, transparent: true, opacity: 0.5, depthWrite: false, blending: T.AdditiveBlending })));

    var F = '900 370px "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif', F2 = '900 520px "Avenir Next", "Helvetica Neue", Arial, sans-serif';
    shapes.thanks = sample("谢谢", F, 0);
    shapes.q = sample("?", F2, 20);
    shapes.a = sample("!", F2, 20);
    var seed = new Float32Array(N);
    for (i = 0; i < N; i++) seed[i] = Math.random();
    geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.BufferAttribute(new Float32Array(shapes.thanks), 3).setUsage(T.DynamicDrawUsage));
    geo.setAttribute("aFrom", new T.BufferAttribute(scatter(), 3).setUsage(T.DynamicDrawUsage));
    geo.setAttribute("aSeed", new T.BufferAttribute(seed, 1));
    U = { uT: { value: 0 }, uTime: { value: 0 }, uPush: { value: 0 }, uMouse: { value: new T.Vector2(99, 99) }, uSize: { value: 3.3 * K.renderer.getPixelRatio() }, uFlash: { value: 0 }, uAl: { value: 1 } };
    var pts = new T.Points(geo, new T.ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: false, blending: T.AdditiveBlending, uniforms: U,
      vertexShader: "attribute vec3 aFrom; attribute float aSeed; uniform float uT; uniform float uTime; uniform float uPush; uniform float uSize; uniform vec2 uMouse; varying float vX; varying float vTw;" +
        "void main(){ float tt = clamp(uT * 1.7 - aSeed * 0.7, 0.0, 1.0); tt = tt * tt * (3.0 - 2.0 * tt);" +
        " vec3 p = mix(aFrom, position, tt); float sw = sin(tt * 3.14159); float a = aSeed * 43.98;" +
        " p.xy += vec2(cos(a + uTime), sin(a * 1.3 + uTime)) * sw * 1.5; p.z += sin(a * 2.1) * sw * 3.0;" +
        " p.xy += vec2(sin(uTime * 1.3 + a), cos(uTime * 1.1 + a * 1.7)) * 0.022;" +
        " vec2 d = p.xy - uMouse; p.xy += normalize(d + vec2(0.0001)) * uPush * exp(-dot(d, d) / 0.8);" +
        " vX = p.x; vTw = 0.65 + 0.35 * sin(uTime * (2.0 + aSeed * 3.0) + a);" +
        " gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); gl_PointSize = uSize * (0.6 + fract(aSeed * 91.7) * 0.9); }",
      fragmentShader: "uniform float uFlash; uniform float uAl; varying float vX; varying float vTw;" +
        "void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; float al = smoothstep(1.0, 0.1, r) * 0.9 * vTw * uAl;" +
        " float k = clamp(vX / 9.0 + 0.5, 0.0, 1.0); vec3 A = vec3(1.0, 0.30, 0.50); vec3 B = vec3(1.0, 0.78, 0.36); vec3 C = vec3(0.30, 0.78, 1.0);" +
        " vec3 col = k < 0.5 ? mix(A, B, k * 2.0) : mix(B, C, (k - 0.5) * 2.0); col = mix(col, vec3(1.0, 0.95, 0.75), uFlash);" +
        " gl_FragColor = vec4(col * al, al); }"
    }));
    pts.frustumCulled = false;
    K.scene.add(pts);
    cur = "thanks";
    ready = true;
  }

  /* fly from wherever the dots are now to another shape */
  function go(name) {
    if (!ready || name === cur) return;
    var from = geo.attributes.aFrom, to = geo.attributes.position;
    from.array.set(to.array);
    to.array.set(shapes[name]);
    from.needsUpdate = true; to.needsUpdate = true;
    cur = name; morph = 0;
  }
  function marks() {
    if (count > MAX_MARKS) return;
    var i = document.createElement("i");
    i.textContent = "!";
    $("#qa-marks").appendChild(i);
  }
  function answered() {
    if (cur === "a") return;
    count++;
    marks();
    go("a");
    back = 1.7;
    $("#qa-hint").classList.add("gone");
    if (count === 1) D.award("qa", "第一个问号变成了感叹号");
  }

  D.register("thanks", {
    steps: 2,
    init: function (el) {
      root = el;
      build();
      var cv = $("#qa-canvas");
      cv.addEventListener("pointermove", function (e) {
        var r = cv.getBoundingClientRect();
        mouse.x = (((e.clientX - r.left) / r.width) * 2 - 1) * half.w;
        mouse.y = -(((e.clientY - r.top) / r.height) * 2 - 1) * half.h - 70 / K.h * 2 * half.h;
        push = 1;
      });
      cv.addEventListener("pointerleave", function () { mouse.x = 99; mouse.y = 99; });
      cv.addEventListener("click", function () { if (step === 0) D.go(D.cur, 1); else answered(); });
    },
    enter: function () {
      if (!ready) return;
      geo.attributes.aFrom.array.set(scatter()); geo.attributes.aFrom.needsUpdate = true;
      geo.attributes.position.array.set(shapes.thanks); geo.attributes.position.needsUpdate = true;
      cur = "thanks"; morph = 0; back = 0;
    },
    setStep: function (i) {
      step = i;
      $("#qa-sub").textContent = i === 0 ? "THANK YOU" : "Q & A";
      $("#qa-hint").textContent = i === 0 ? "有问题？点一下" : "答完一个，点一下";
      $("#qa-hint").classList.toggle("gone", i === 1 && count > 0);
      back = 0;
      go(i === 0 ? "thanks" : "q");
    },
    tick: function (dt) {
      if (!ready) return;
      t += dt;
      morph = Math.min(1, morph + dt / 1.5);
      if (back > 0) { back -= dt; if (back <= 0 && step === 1) go("q"); }
      push += ((mouse.x > 50 ? 0 : 0.55) - push) * Math.min(1, dt * 2);
      U.uT.value = morph; U.uTime.value = t; U.uPush.value = push;
      U.uMouse.value.set(mouse.x, mouse.y);
      U.uFlash.value += ((cur === "a" ? 0.55 : 0) - U.uFlash.value) * Math.min(1, dt * 4);
      /* the single marks are much denser than 谢谢, so each dot gives less light */
      U.uAl.value += ((cur === "thanks" ? 1 : cur === "a" ? 0.42 : 0.6) - U.uAl.value) * Math.min(1, dt * 3);
      K.render();
    },
    _state: function () { return { shape: cur, count: count, step: step, marks: $("#qa-marks").children.length }; }
  });
})();
