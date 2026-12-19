/* Slide 7 — the five weeks as a holographic sky-road: bloom-lit stations, each with its own moving emblem,
   an energy path that lights up as you advance, a rippling grid floor, and a camera that flies station to station. */
(function () {
  "use strict";
  var D = window.Deck, $ = D.$, $$ = D.$$;
  var WEEKS = [
    { name: "构思", en: "IDEA", goal: "选定主题：做给谁用、怎么玩。" },
    { name: "搭建", en: "BUILD", goal: "做出第一个能看、能玩的版本。" },
    { name: "实现", en: "CONNECT", goal: "把每个人的部分拼起来，跑通核心功能。" },
    { name: "打磨", en: "POLISH", goal: "请别的小组来试，根据反馈修改。" },
    { name: "展示", en: "SHOW", goal: "演示作品，讲清自己的贡献和一次重要的修改。" }
  ];
  var COLORS = ["#35c8ff", "#5b8cff", "#b07cff", "#ff4fa3", "#ffc94d"];
  var K, T, root, ready = false, cur = 0, t = 0, typed = 0, goalText = "";
  var P = [], curve, pathMat, floorMat, stations = [], orb, orbU = 0, trail, trailArr, motes, moteArr;
  var camPos, camLook, wantPos, wantLook;

  var VS_UV = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";
  function glow(fs, uniforms, extra) {
    var o = { vertexShader: VS_UV, fragmentShader: fs, uniforms: uniforms, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide };
    if (extra) Object.keys(extra).forEach(function (k) { o[k] = extra[k]; });
    return new T.ShaderMaterial(o);
  }
  function basic(color, opacity, additive) {
    return new T.MeshBasicMaterial({ color: color, transparent: opacity < 1 || !!additive, opacity: opacity, depthWrite: !additive && opacity >= 1, blending: additive ? T.AdditiveBlending : T.NormalBlending, side: T.DoubleSide });
  }
  function edges(geo, color) { return new T.LineSegments(new T.EdgesGeometry(geo), new T.LineBasicMaterial({ color: color })); }

  /* ---- one moving emblem per week ---- */
  function emblem(i, col) {
    var g = new T.Group(), parts = {}, k;
    if (i === 0) { // 构思: a spark inside a cage
      parts.core = new T.Mesh(new T.IcosahedronGeometry(0.8, 1), basic(col, 1));
      parts.cage = edges(new T.IcosahedronGeometry(1.7, 0), 0xffffff);
      parts.sparks = [];
      for (k = 0; k < 7; k++) { var s = new T.Mesh(new T.SphereGeometry(0.11, 8, 8), basic(0xffffff, 1)); g.add(s); parts.sparks.push(s); }
      g.add(parts.core, parts.cage);
      g.userData.update = function (tt) {
        parts.cage.rotation.set(tt * 0.35, tt * 0.6, 0);
        parts.core.scale.setScalar(1 + Math.sin(tt * 3) * 0.14);
        parts.sparks.forEach(function (sp, n) { sp.position.set(Math.cos(tt * 1.5 + n * 0.9) * 2.3, Math.sin(tt * 2.1 + n * 1.7) * 0.9, Math.sin(tt * 1.5 + n * 0.9) * 2.3); });
      };
    } else if (i === 1) { // 搭建: blocks stacking, again and again
      var spots = [[-1, 0], [0, 0], [1, 0], [-0.5, 1], [0.5, 1], [0, 2]];
      parts.cubes = spots.map(function (sp) {
        var c = new T.Group(), geo = new T.BoxGeometry(0.92, 0.92, 0.92);
        c.add(new T.Mesh(geo, basic(col, 0.28)), edges(geo, 0xffffff));
        c.userData.home = new T.Vector3(sp[0], sp[1] - 0.9, 0);
        g.add(c);
        return c;
      });
      g.userData.update = function (tt) {
        var ph = (tt * 0.9) % 9;
        parts.cubes.forEach(function (c, n) {
          var u = Math.max(0, Math.min(1, ph - n));
          c.visible = ph > n;
          c.position.copy(c.userData.home);
          c.position.y += (1 - u) * (1 - u) * 4.5;
        });
        g.rotation.y = Math.sin(tt * 0.5) * 0.5;
      };
    } else if (i === 2) { // 实现: rings locking into one gyroscope
      parts.rings = [0, 1, 2].map(function (n) {
        var r = new T.Mesh(new T.TorusGeometry(1.75 - n * 0.32, 0.07, 10, 72), basic(n === 1 ? 0xffffff : col, 1));
        g.add(r);
        return r;
      });
      parts.core = new T.Mesh(new T.SphereGeometry(0.5, 20, 16), basic(0xffffff, 1));
      g.add(parts.core);
      g.userData.update = function (tt) {
        parts.rings[0].rotation.set(tt * 0.9, 0, tt * 0.3);
        parts.rings[1].rotation.set(0, tt * 1.2, Math.PI / 2);
        parts.rings[2].rotation.set(Math.PI / 2 + tt * 0.7, tt * 0.5, 0);
        parts.core.scale.setScalar(1 + Math.sin(tt * 4) * 0.12);
      };
    } else if (i === 3) { // 打磨: a gem under a scanning ring
      var oct = new T.OctahedronGeometry(1.6, 0);
      parts.gem = new T.Group();
      parts.gem.add(new T.Mesh(oct, basic(col, 0.3)), edges(oct, 0xffffff));
      parts.scan = new T.Mesh(new T.TorusGeometry(1, 0.05, 8, 64), basic(0xffffff, 1));
      parts.scan.rotation.x = Math.PI / 2;
      g.add(parts.gem, parts.scan);
      g.userData.update = function (tt) {
        parts.gem.rotation.y = tt * 0.7;
        var y = Math.sin(tt * 1.6) * 1.45;
        parts.scan.position.y = y;
        parts.scan.scale.setScalar(Math.max(0.12, (1.6 - Math.abs(y)) * 1.12));
      };
    } else { // 展示: a star on stage, lights sweeping
      var sh = new T.Shape();
      for (k = 0; k < 10; k++) {
        var a = (k / 10) * Math.PI * 2 + Math.PI / 2, r = k % 2 ? 0.72 : 1.7;
        if (k) sh.lineTo(Math.cos(a) * r, Math.sin(a) * r); else sh.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      sh.closePath();
      var sg = new T.ExtrudeGeometry(sh, { depth: 0.36, bevelEnabled: false });
      sg.translate(0, 0, -0.18);
      parts.star = new T.Group();
      parts.star.add(new T.Mesh(sg, basic(col, 0.55)), edges(sg, 0xffffff));
      parts.lights = [-1, 0, 1].map(function (n) {
        var cgeo = new T.ConeGeometry(1.5, 9, 24, 1, true);
        cgeo.translate(0, -4.5, 0);
        var c = new T.Mesh(cgeo, basic(col, 0.045, true));
        c.rotation.z = Math.PI;
        c.position.set(n * 1.6, -2.2, 0);
        g.add(c);
        return c;
      });
      g.add(parts.star);
      g.userData.update = function (tt) {
        parts.star.rotation.y = tt * 0.9;
        parts.star.position.y = Math.sin(tt * 1.4) * 0.2;
        parts.lights.forEach(function (c, n) { c.rotation.z = Math.PI + Math.sin(tt * 0.9 + n * 2.1) * 0.5; c.rotation.x = Math.cos(tt * 0.7 + n) * 0.25; });
      };
    }
    return g;
  }

  function station(i, p) {
    var col = new T.Color(COLORS[i]), g = new T.Group();
    g.position.copy(p);
    var hexGeo = new T.CylinderGeometry(3.7, 4.2, 0.6, 6);
    var hex = new T.Mesh(hexGeo, new T.MeshBasicMaterial({ color: 0x060b20 }));
    hex.position.y = -0.45;
    var he = edges(hexGeo, col);
    he.position.copy(hex.position);
    var plate = new T.Mesh(new T.RingGeometry(1.3, 3.4, 6, 1), basic(col, 0.1, true));
    plate.rotation.x = -Math.PI / 2; plate.rotation.z = Math.PI / 6; plate.position.y = -0.12;
    var dash = new T.Mesh(new T.RingGeometry(3.0, 3.12, 64, 1, 0, Math.PI * 1.4), basic(0xffffff, 0.9, true));
    dash.rotation.x = -Math.PI / 2; dash.position.y = -0.1;
    var dash2 = new T.Mesh(new T.RingGeometry(2.2, 2.28, 64, 1, 0, Math.PI * 0.9), basic(col, 0.9, true));
    dash2.rotation.x = -Math.PI / 2; dash2.position.y = -0.1;
    var wallMat = glow(
      "uniform vec3 uColor; uniform float uTime; uniform float uOn; varying vec2 vUv;" +
      "void main(){ float a = pow(1.0 - vUv.y, 3.0) * (0.025 + 0.085 * uOn);" +
      " float scan = pow(0.5 + 0.5 * sin(vUv.y * 46.0 - uTime * 3.2), 14.0) * 0.07 * uOn * (1.0 - vUv.y);" +
      " float bars = step(0.5, fract(vUv.x * 24.0)) * 0.018 * uOn * (1.0 - vUv.y);" +
      " gl_FragColor = vec4(uColor * (a + scan + bars), a + scan + bars); }",
      { uColor: { value: col }, uTime: { value: 0 }, uOn: { value: 0 } });
    var wall = new T.Mesh(new T.CylinderGeometry(3.35, 3.35, 9, 64, 1, true), wallMat);
    wall.position.y = 4.3;
    var laser = new T.Mesh(new T.CylinderGeometry(0.035, 0.035, 120, 8), basic(col, 0.35, true));
    laser.position.y = 60;
    var leg = new T.Mesh(new T.CylinderGeometry(0.04, 0.04, p.y, 6), basic(col, 0.35, true));
    leg.position.y = -p.y / 2 - 0.6;
    var pad = new T.Mesh(new T.CircleGeometry(8, 48), glow(
      "uniform vec3 uColor; uniform float uOn; varying vec2 vUv; void main(){ float d = distance(vUv, vec2(0.5)) * 2.0; float a = pow(max(0.0, 1.0 - d), 2.0) * (0.05 + 0.16 * uOn); gl_FragColor = vec4(uColor * a, a); }",
      { uColor: { value: col }, uOn: wallMat.uniforms.uOn }));
    pad.rotation.x = -Math.PI / 2; pad.position.y = -p.y + 0.06;
    var em = emblem(i, col);
    em.position.y = 2.9;
    var num = K.label("0" + (i + 1), { px: 120, color: "#ffffff", size: 2.1, glow: COLORS[i], depthTest: false });
    num.position.set(0, 6.6, 0); num.renderOrder = 10; num.material.color.setScalar(0.72);
    var name = K.label(WEEKS[i].name, { px: 110, color: "#ffffff", size: 1.8, glow: COLORS[i], depthTest: false });
    name.position.set(0, 8.5, 0); name.renderOrder = 10; name.material.color.setScalar(0.78);
    g.add(hex, he, plate, dash, dash2, wall, laser, leg, pad, em, num, name);
    K.scene.add(g);
    return { g: g, em: em, dash: dash, dash2: dash2, wallMat: wallMat, on: 0 };
  }

  function build() {
    K = D.three($("#week-canvas"), { fov: 48, bloom: { strength: 0.55, radius: 0.55, threshold: 0.72 }, maxPR: 1.5 });
    if (!K) { D.no3d($("#week-canvas")); return; }
    T = K.T;
    var S = K.scene, i;
    K.camera.setViewOffset(K.w, K.h, -250, 80, K.w, K.h);

    var sky = new T.Mesh(new T.SphereGeometry(900, 32, 20), new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false,
      vertexShader: "varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: "varying vec3 vP; void main(){ float h = normalize(vP).y; vec3 hor = vec3(0.008, 0.005, 0.034); vec3 mid = vec3(0.003, 0.003, 0.014); vec3 top = vec3(0.0005, 0.001, 0.005);" +
        " vec3 c = mix(hor, mid, smoothstep(-0.05, 0.22, h)); c = mix(c, top, smoothstep(0.2, 0.85, h)); c += vec3(0.020, 0.030, 0.090) * exp(-abs(h) * 16.0); gl_FragColor = vec4(c, 1.0); }"
    }));
    S.add(sky);
    var sp = [], n = 2200;
    for (i = 0; i < n; i++) {
      var u = Math.random(), th = Math.random() * Math.PI * 2, r = 500 + Math.random() * 300, y = u * 0.95 + 0.02, s = Math.sqrt(1 - y * y);
      sp.push(r * s * Math.cos(th), r * y, r * s * Math.sin(th));
    }
    var sg = new T.BufferGeometry();
    sg.setAttribute("position", new T.Float32BufferAttribute(sp, 3));
    S.add(new T.Points(sg, new T.PointsMaterial({ map: K.dot(), color: 0x8fa9e6, size: 3.2, transparent: true, opacity: 0.6, depthWrite: false, blending: T.AdditiveBlending })));

    floorMat = glow(
      "uniform float uTime; uniform vec3 uFocus; uniform vec3 uColor; varying vec3 vW;" +
      "float grid(vec2 p, float s){ vec2 q = p / s; vec2 g = abs(fract(q - 0.5) - 0.5) / fwidth(q); return 1.0 - min(min(g.x, g.y), 1.0); }" +
      "void main(){ vec2 p = vW.xz; float g = grid(p, 5.0) * 0.5 + grid(p, 25.0);" +
      " float d = length(p - uFocus.xz); float rip = pow(0.5 + 0.5 * sin(d * 0.3 - uTime * 2.4), 10.0) * exp(-d * 0.028);" +
      " float fade = exp(-length(p - cameraPosition.xz) * 0.0105);" +
      " vec3 col = mix(vec3(0.10, 0.30, 0.95), uColor, clamp(rip * 1.6 + exp(-d * 0.05) * 0.7, 0.0, 1.0));" +
      " float a = (g * (0.62 + rip * 1.1) + rip * 0.05) * fade; gl_FragColor = vec4(col * a, a); }",
      { uTime: { value: 0 }, uFocus: { value: new T.Vector3() }, uColor: { value: new T.Color(COLORS[0]) } },
      { vertexShader: "varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }" });
    var floor = new T.Mesh(new T.PlaneGeometry(1400, 1400), floorMat);
    floor.rotation.x = -Math.PI / 2;
    S.add(floor);

    /* distant light columns give the sky-road somewhere to be */
    for (i = 0; i < 70; i++) {
      var ca = Math.random() * 6.283, cr = 70 + Math.random() * 260, ch = 14 + Math.random() * 70;
      var colm = new T.Mesh(new T.BoxGeometry(1.2 + Math.random() * 2.4, ch, 1.2 + Math.random() * 2.4), basic(COLORS[i % 5], 0.05 + Math.random() * 0.07, true));
      colm.position.set(Math.cos(ca) * cr, ch / 2, Math.sin(ca) * cr - 40);
      S.add(colm);
      var cap = edges(colm.geometry, COLORS[i % 5]);
      cap.position.copy(colm.position); cap.material.transparent = true; cap.material.opacity = 0.35;
      S.add(cap);
    }
    for (i = 0; i < 5; i++) P.push(new T.Vector3(i * 20 - 40, 3 + i * 3.4, Math.sin(i * 1.25 + 0.3) * 10));
    curve = new T.CatmullRomCurve3(P, false, "catmullrom", 0.5);
    pathMat = glow(
      "uniform float uTime; uniform float uProg; varying vec2 vUv;" +
      "void main(){ float lit = 1.0 - smoothstep(uProg - 0.004, uProg + 0.004, vUv.x);" +
      " float flow = pow(0.5 + 0.5 * sin(vUv.x * 120.0 - uTime * 7.0), 6.0);" +
      " vec3 warm = mix(vec3(0.25, 0.8, 1.0), vec3(1.0, 0.8, 0.35), vUv.x);" +
      " vec3 col = mix(vec3(0.03, 0.07, 0.24), warm * (0.55 + flow * 0.9), lit);" +
      " float a = mix(0.5, 0.8 + flow * 0.2, lit); gl_FragColor = vec4(col * a, a); }",
      { uTime: { value: 0 }, uProg: { value: 0 } });
    S.add(new T.Mesh(new T.TubeGeometry(curve, 320, 0.2, 12, false), pathMat));

    P.forEach(function (p, k) { stations.push(station(k, p)); });

    orb = new T.Group();
    orb.add(new T.Mesh(new T.SphereGeometry(0.5, 20, 16), basic(0xffffff, 1)));
    var halo = new T.Sprite(new T.SpriteMaterial({ map: K.dot(), color: 0xffd98a, transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
    halo.scale.setScalar(3.2); halo.material.opacity = 0.5;
    orb.add(halo);
    S.add(orb);
    trailArr = new Float32Array(60 * 3);
    var tg = new T.BufferGeometry();
    tg.setAttribute("position", new T.BufferAttribute(trailArr, 3));
    trail = new T.Points(tg, new T.PointsMaterial({ map: K.dot(), color: 0xffe2a6, size: 0.9, transparent: true, opacity: 0.5, depthWrite: false, blending: T.AdditiveBlending }));
    trail.frustumCulled = false;
    S.add(trail);

    moteArr = new Float32Array(160 * 3);
    for (i = 0; i < 160; i++) { var a = Math.random() * 6.283, rr = 1.5 + Math.random() * 7; moteArr[i * 3] = Math.cos(a) * rr; moteArr[i * 3 + 1] = Math.random() * 16; moteArr[i * 3 + 2] = Math.sin(a) * rr; }
    var mg = new T.BufferGeometry();
    mg.setAttribute("position", new T.BufferAttribute(moteArr, 3));
    motes = new T.Points(mg, new T.PointsMaterial({ map: K.dot(), color: 0xffffff, size: 0.34, transparent: true, opacity: 0.5, depthWrite: false, blending: T.AdditiveBlending }));
    motes.frustumCulled = false;
    S.add(motes);

    camPos = new T.Vector3(-70, 22, 46); camLook = new T.Vector3(-36, 5, 0);
    wantPos = camPos.clone(); wantLook = camLook.clone();
    ready = true;
  }

  function show(i) {
    cur = i;
    var w = WEEKS[i];
    $("#wk-num").textContent = "0" + (i + 1);
    $("#wk-name").textContent = w.name;
    $("#wk-en").textContent = "WEEK " + (i + 1) + " · " + w.en;
    goalText = w.goal; typed = 0;
    $("#wk-goal").textContent = "";
    $("#wk-level").textContent = "LEVEL " + (i + 1) + " / 5";
    $("#wk-panel").style.setProperty("--c", COLORS[i]);
    $$("#wk-dots i", root).forEach(function (d, k) { d.classList.toggle("on", k <= i); });
    var hud = $("#wk-panel");
    hud.classList.remove("flash"); void hud.offsetWidth; hud.classList.add("flash");
    if (ready) { floorMat.uniforms.uColor.value.set(COLORS[i]); motes.material.color.set(COLORS[i]); }
    if (i === 4) D.award("weeks", "飞完了五周闯关地图");
  }

  D.register("weeks", {
    steps: 5,
    init: function (el) {
      root = el;
      build();
      $$("#wk-dots i", root).forEach(function (d, k) { d.onclick = function () { D.go(D.cur, k); }; });
    },
    setStep: function (i) { show(i); },
    tick: function (dt) {
      if (typed < goalText.length) { typed += dt * 34; $("#wk-goal").textContent = goalText.slice(0, Math.floor(typed)); }
      if (!ready) return;
      t += dt;
      var k, p = P[cur];
      orbU += (cur / 4 - orbU) * Math.min(1, dt * 2.0);
      var op = curve.getPointAt(Math.max(0, Math.min(1, orbU)));
      orb.position.set(op.x, op.y + 1.0 + Math.sin(t * 3) * 0.12, op.z);
      for (k = trailArr.length - 3; k >= 3; k -= 3) { trailArr[k] = trailArr[k - 3]; trailArr[k + 1] = trailArr[k - 2]; trailArr[k + 2] = trailArr[k - 1]; }
      trailArr[0] = orb.position.x; trailArr[1] = orb.position.y; trailArr[2] = orb.position.z;
      trail.geometry.attributes.position.needsUpdate = true;
      pathMat.uniforms.uTime.value = t; pathMat.uniforms.uProg.value = orbU;
      floorMat.uniforms.uTime.value = t; floorMat.uniforms.uFocus.value.lerp(p, Math.min(1, dt * 2));
      stations.forEach(function (s, n) {
        s.on += ((n === cur ? 1 : 0) - s.on) * Math.min(1, dt * 3);
        s.wallMat.uniforms.uOn.value = s.on; s.wallMat.uniforms.uTime.value = t;
        s.dash.rotation.z = t * 0.8; s.dash2.rotation.z = -t * 1.3;
        s.em.userData.update(t + n * 1.7);
        s.em.scale.setScalar(0.8 + s.on * 0.35);
      });
      for (k = 0; k < moteArr.length; k += 3) { moteArr[k + 1] += dt * (1.2 + (k % 7) * 0.25); if (moteArr[k + 1] > 16) moteArr[k + 1] = 0; }
      motes.geometry.attributes.position.needsUpdate = true;
      motes.position.lerp(p, Math.min(1, dt * 2.5));
      var sway = Math.sin(t * 0.22) * 0.2, ox = -12, oz = 22;
      wantPos.set(p.x + ox * Math.cos(sway) + oz * Math.sin(sway), p.y + 6.5 + Math.sin(t * 0.31) * 0.6, p.z - ox * Math.sin(sway) + oz * Math.cos(sway));
      wantLook.set(p.x + 3, p.y + 2.6, p.z - 1);
      var a = Math.min(1, dt * 1.7);
      camPos.lerp(wantPos, a); camLook.lerp(wantLook, a);
      K.camera.position.copy(camPos);
      K.camera.lookAt(camLook);
      K.render();
    }
  });
})();
