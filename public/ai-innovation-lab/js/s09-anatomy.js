/* Slide 9 — the Van Gogh room (the one slide 4 walks through) taken apart, one design decision per step:
   the ceiling lifts, the walls slide out, the light, the scale of a visitor, the floor and its route,
   and in the middle the question the room is about. Murals, floor and ceiling are the same Inception Space
   textures as slide 4 (students' paintings, shown without names); the paintings are Van Gogh's.
   The notes and their order live in index.html (#an-notes li, data-part): reword or reorder them there;
   each part comes apart when its own note is reached, and the slide has one step per note. */
(function () {
  "use strict";
  var D = window.Deck, $ = D.$, $$ = D.$$;
  var K, T, root, ready = false, t = 0, step = 0;
  var W = 10, H = 5, DP = 10, PH = 1.3, EYE = 1.55;
  var parts = {}, notes = [], ghost, cone, spot, ambient, fixture, path, pathU, stops = [], dims, eyeLine, theme, themeLines, person;
  var rig = { r: 21, el: 0.1, ty: 2.1 }, yaw = 0, pitch = 0, drag = null, spun = false;
  var COLORS = { ceiling: "#9db8ff", walls: "#ffc96b", light: "#ffe6a8", scale: "#7ee0c3", floor: "#5fe0ff", theme: "#ff9fb8" };
  var SLOTS = { ceiling: ["L", 236], walls: ["L", 462], scale: ["L", 688], light: ["R", 262], theme: ["R", 476], floor: ["R", 688] };
  /* how far the camera stands at each step (the last entry holds for any further steps) */
  var RIG = [{ r: 21, el: 0.1, ty: 2.1 }, { r: 27, el: 0.22, ty: 3.6 }, { r: 31, el: 0.3, ty: 3.5 }, { r: 31, el: 0.3, ty: 3.5 },
    { r: 30.5, el: 0.28, ty: 3.4 }, { r: 31.5, el: 0.33, ty: 3.3 }, { r: 32, el: 0.34, ty: 3.4 }];

  function slab(w, h, d, faceIndex, map, color) {
    var plain = new T.MeshLambertMaterial({ color: color || "#1a2036" });
    var mats = [plain, plain, plain, plain, plain, plain];
    if (map) mats[faceIndex] = new T.MeshLambertMaterial({ map: map });
    var m = new T.Mesh(new T.BoxGeometry(w, h, d), mats);
    var e = new T.LineSegments(new T.EdgesGeometry(m.geometry), new T.LineBasicMaterial({ color: 0x5fe0ff, transparent: true, opacity: 0.0, depthWrite: false }));
    m.add(e);
    m.userData.edge = e;
    return m;
  }
  function part(name, objs, base, out) {
    var g = new T.Group();
    objs.forEach(function (o) { g.add(o); });
    g.position.set(base[0], base[1], base[2]);
    K.scene.add(g);
    parts[name] = { g: g, base: base, out: out, e: 0, edges: objs.filter(function (o) { return o.userData.edge; }).map(function (o) { return o.userData.edge; }) };
    return g;
  }

  function easel(tex, at, ry) {
    var X = window.DECK_TEX, v = X.vg[tex], ph = PH, pw = ph * v.w / v.h;
    if (pw > 1.7) { pw = 1.7; ph = pw * v.h / v.w; }
    var g = new T.Group(), wood = new T.MeshLambertMaterial({ color: "#8a5a2b" });
    var frame = new T.Mesh(new T.BoxGeometry(pw + 0.14, ph + 0.14, 0.06), new T.MeshLambertMaterial({ color: "#5a3d1e" }));
    var pic = new T.Mesh(new T.PlaneGeometry(pw, ph), new T.MeshBasicMaterial({ map: K.texture(v.src) }));
    pic.position.z = 0.035;
    var art = new T.Group();
    art.add(frame, pic);
    art.position.set(0, EYE, 0.05); art.rotation.x = -0.08;
    [-0.5, 0.5].forEach(function (x) {
      var leg = new T.Mesh(new T.BoxGeometry(0.06, EYE + ph / 2 + 0.3, 0.06), wood);
      leg.position.set(x, (EYE + ph / 2 + 0.3) / 2, -0.05); leg.rotation.z = x > 0 ? 0.08 : -0.08;
      g.add(leg);
    });
    var back = new T.Mesh(new T.BoxGeometry(0.06, EYE + 0.4, 0.06), wood);
    back.position.set(0, (EYE + 0.4) / 2, -0.5); back.rotation.x = 0.3;
    var shelf = new T.Mesh(new T.BoxGeometry(1.3, 0.06, 0.16), wood);
    shelf.position.set(0, EYE - ph / 2 - 0.05, 0.04);
    g.add(back, shelf, art);
    g.position.set(at[0], 0, at[1]); g.rotation.y = ry;
    K.scene.add(g);
    var c = new T.Vector3(0, EYE, 0.05);
    g.updateMatrixWorld(); g.localToWorld(c);
    return { g: g, centre: c };
  }

  function build() {
    K = D.three($("#an-canvas"), { fov: 36 });
    if (!K) { D.no3d($("#an-canvas")); return; }
    T = K.T;
    var S = K.scene, X = window.DECK_TEX, dotTex = K.dot();
    S.background = new T.Color("#050816");
    S.fog = new T.Fog(0x050816, 40, 80);
    ambient = new T.AmbientLight(0xffffff, 2.6);
    var sun = new T.DirectionalLight(0xfff3dd, 1.0);
    sun.position.set(-6, 12, 9);
    S.add(ambient, sun);

    /* blueprint grid far below */
    var grid = new T.GridHelper(60, 60, 0x1d3a66, 0x12223f);
    grid.position.y = -3.2;
    grid.material.transparent = true; grid.material.opacity = 0.45;
    S.add(grid);

    /* the shell: floor, ceiling and three walls (the front stays open, like a stage) */
    var floor = slab(W, 0.2, DP, 2, K.texture(X.hall.floor), "#1b2440");
    part("floor", [floor], [0, -0.1, 0], [0, -1.7, 0]);
    var ceil = slab(W, 0.2, DP, 3, K.texture(X.ceiling), "#141a30");
    part("ceiling", [ceil], [0, H + 0.1, 0], [0, 2.7, -2.0]);
    parts.ceiling.tilt = -0.85;
    part("north", [slab(W, H, 0.2, 4, K.texture(X.hall.a))], [0, H / 2, -DP / 2 - 0.1], [0, 0.25, -2.6]);
    part("west", [slab(0.2, H, DP, 0, K.texture(X.hall.c))], [-W / 2 - 0.1, H / 2, 0], [-2.0, 0.25, -0.4]);
    part("east", [slab(0.2, H, DP, 1, K.texture(X.hall.d))], [W / 2 + 0.1, H / 2, 0], [2.0, 0.25, -0.4]);
    parts.west.yaw = -0.38; parts.east.yaw = 0.38;   /* the side walls swing open like doors, so their murals face the room's visitors */

    /* the ghost of the closed room, shown once it comes apart */
    var gg = new T.EdgesGeometry(new T.BoxGeometry(W, H, DP));
    ghost = new T.LineSegments(gg, new T.LineDashedMaterial({ color: 0x8fb6ff, dashSize: 0.28, gapSize: 0.22, transparent: true, opacity: 0, depthWrite: false }));
    ghost.computeLineDistances();
    ghost.position.set(0, H / 2, 0);
    S.add(ghost);

    /* the works on easels: the Starry Night is the one the room is built around */
    var star = easel(0, [0, -2.4], 0);
    var sunf = easel(1, [-2.9, 0.6], 0.55);
    var bed = easel(2, [2.9, 0.4], -0.55);

    /* light: a fixture on the ceiling and a beam that follows it as the ceiling lifts */
    fixture = new T.Mesh(new T.CylinderGeometry(0.16, 0.26, 0.3, 20), new T.MeshLambertMaterial({ color: "#d9dce8", emissive: 0x332a10 }));
    fixture.position.set(0, -0.25, -1.0);
    parts.ceiling.g.add(fixture);
    spot = new T.SpotLight(0xffe2a0, 0, 16, 0.45, 0.55, 1.1);
    spot.target.position.copy(star.centre);
    S.add(spot, spot.target);
    cone = new T.Mesh(new T.ConeGeometry(1, 1, 32, 1, true),
      new T.MeshBasicMaterial({ color: "#ffe6a8", transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending }));
    S.add(cone);
    cone.userData.to = star.centre.clone().add(new T.Vector3(0, 0, 0.1));

    /* a visitor, for scale, and the eye-height line to the painting */
    person = new T.Group();
    var body = new T.Mesh(new T.CapsuleGeometry(0.2, 0.95, 6, 14), new T.MeshLambertMaterial({ color: "#e9796f" }));
    body.position.y = 0.72;
    var head = new T.Mesh(new T.SphereGeometry(0.14, 18, 14), new T.MeshLambertMaterial({ color: "#ffd9b8" }));
    head.position.y = EYE;
    person.add(body, head);
    person.position.set(-1.05, 0, -1.25);
    person.rotation.y = Math.atan2(star.centre.x + 1.05, star.centre.z + 1.25);
    S.add(person);
    dims = new T.Group();
    var dm = new T.LineBasicMaterial({ color: 0x7ee0c3, transparent: true, opacity: 0, depthWrite: false });
    var dx = -1.6, dz = -1.25;
    dims.add(new T.LineSegments(new T.BufferGeometry().setFromPoints([
      new T.Vector3(dx, 0, dz), new T.Vector3(dx, EYE, dz),
      new T.Vector3(dx - 0.14, 0, dz), new T.Vector3(dx + 0.14, 0, dz),
      new T.Vector3(dx - 0.14, EYE, dz), new T.Vector3(dx + 0.14, EYE, dz)]), dm));
    var dl = K.label("1.5 米", { px: 56, color: "#06201a", bg: "#7ee0c3", size: 0.55, depthTest: false });
    dl.renderOrder = 5;
    dl.position.set(dx - 0.8, EYE / 2, dz);
    dims.add(dl);
    S.add(dims);
    eyeLine = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(-1.05, EYE, -1.25), star.centre.clone()]),
      new T.LineDashedMaterial({ color: 0x7ee0c3, dashSize: 0.12, gapSize: 0.09, transparent: true, opacity: 0, depthWrite: false }));
    eyeLine.computeLineDistances();
    S.add(eyeLine);

    /* the route on the floor: entrance → sunflowers → bedroom → the Starry Night */
    var curve = new T.CatmullRomCurve3([new T.Vector3(0, 0.12, 4.7), new T.Vector3(-1.4, 0.12, 3.2), new T.Vector3(-2.25, 0.12, 1.8),
      new T.Vector3(0, 0.12, 2.3), new T.Vector3(2.25, 0.12, 1.6), new T.Vector3(1.3, 0.12, 0.2), new T.Vector3(0, 0.12, -0.9)]);
    var NP = 90, pp = [], pu = [];
    for (var k = 0; k < NP; k++) { var p = curve.getPoint(k / (NP - 1)); pp.push(p.x, p.y, p.z); pu.push(k / (NP - 1)); }
    var pg = new T.BufferGeometry();
    pg.setAttribute("position", new T.Float32BufferAttribute(pp, 3));
    pg.setAttribute("u", new T.Float32BufferAttribute(pu, 1));
    pathU = { uTime: { value: 0 }, uOn: { value: 0 }, uMap: { value: dotTex } };
    path = new T.Points(pg, new T.ShaderMaterial({
      uniforms: pathU,
      vertexShader: "attribute float u; uniform float uTime; varying float vA;\nvoid main(){ float w = fract(u * 3.0 - uTime * 0.45); vA = 0.35 + 0.65 * smoothstep(0.75, 1.0, w); vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = (0.8 + 1.5 * vA) * (300.0 / -mv.z); gl_Position = projectionMatrix * mv; }",
      fragmentShader: "uniform sampler2D uMap; uniform float uOn; varying float vA;\nvoid main(){ vec4 c = texture2D(uMap, gl_PointCoord); gl_FragColor = vec4(vec3(0.37, 0.88, 1.0) * vA * 1.4, c.a * uOn); }",
      transparent: true, depthWrite: false, blending: T.AdditiveBlending
    }));
    parts.floor.g.add(path);
    path.position.y = 0.1;
    [[-2.25, 1.8], [2.25, 1.6], [0, -0.9]].forEach(function (s, i) {
      var l = K.label(String(i + 1), { px: 64, color: "#04212b", bg: "#5fe0ff", size: 0.7 });
      l.position.set(s[0], 0.75, s[1]);
      l.material.opacity = 0;
      parts.floor.g.add(l);
      stops.push(l);
    });

    /* the theme: one question in the middle, tied to each work */
    theme = K.label("？", { px: 160, color: "#fff", glow: "#ff9fb8", size: 2.1 });
    theme.position.set(0, 3.9, 0.3);
    theme.material.opacity = 0;
    var halo = new T.Sprite(new T.SpriteMaterial({ map: dotTex, color: 0xff9fb8, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending }));
    halo.scale.setScalar(4.2);
    theme.userData.halo = halo;
    halo.position.copy(theme.position);
    S.add(theme, halo);
    var tl = [];
    [star.centre, sunf.centre, bed.centre].forEach(function (c) { tl.push(theme.position.clone(), c.clone()); });
    themeLines = new T.LineSegments(new T.BufferGeometry().setFromPoints(tl), new T.LineBasicMaterial({ color: 0xff9fb8, transparent: true, opacity: 0, depthWrite: false }));
    S.add(themeLines);

    var canvas = $("#an-canvas");
    canvas.addEventListener("pointerdown", function (e) { drag = { x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener("pointermove", function (e) {
      if (!drag) return;
      yaw = Math.max(-1.6, Math.min(1.6, yaw - (e.clientX - drag.x) * 0.005));
      pitch = Math.max(-0.12, Math.min(0.5, pitch + (e.clientY - drag.y) * 0.003));
      drag.x = e.clientX; drag.y = e.clientY;
      if (Math.abs(yaw) > 1.3 && !spun) { spun = true; D.award("anatomy-spin", "把拆开的房间转到侧面看"); }
    });
    canvas.addEventListener("pointerup", function () { drag = null; });
    ready = true;
  }

  /* the colours of the room, read from its own murals: the swatches beside 颜色 */
  function palette() {
    var X = window.DECK_TEX, srcs = [X.hall.a, X.hall.c, X.hall.d, X.hall.floor], counts = {}, left = srcs.length;
    var li = notes.filter(function (n) { return n.part === "walls"; })[0];
    if (!li) return;
    srcs.forEach(function (src) {
      var img = new Image();
      img.onload = function () {
        try {
          var c = document.createElement("canvas"); c.width = 64; c.height = 32;
          var g = c.getContext("2d"); g.drawImage(img, 0, 0, 64, 32);
          var d = g.getImageData(0, 0, 64, 32).data;
          for (var i = 0; i < d.length; i += 4) { var key = (d[i] >> 4) + "," + (d[i + 1] >> 4) + "," + (d[i + 2] >> 4); counts[key] = (counts[key] || 0) + 1; }
        } catch (e) { /* a tainted canvas: no swatches */ }
        if (--left === 0) show();
      };
      img.onerror = function () { if (--left === 0) show(); };
      img.src = src;
    });
    function show() {
      function weight(k) { var c = k.split(",").map(Number), mx = Math.max.apply(null, c), mn = Math.min.apply(null, c); return counts[k] * (0.35 + (mx - mn) / 15) * (mx < 4 ? 0.2 : 1); }
      var list = Object.keys(counts).sort(function (a, b) { return weight(b) - weight(a); }), pick = [];
      list.some(function (k) {
        var c = k.split(",").map(function (v) { return +v * 16 + 8; });
        var lum = 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
        if (lum < 46) return false;
        if (pick.every(function (q) { return Math.hypot(q[0] - c[0], q[1] - c[1], q[2] - c[2]) > 70; })) pick.push(c);
        return pick.length >= 6;
      });
      var box = document.createElement("i");
      box.className = "an-sw";
      pick.forEach(function (c) { var s = document.createElement("i"); s.style.background = "rgb(" + c.join(",") + ")"; box.appendChild(s); });
      li.el.appendChild(box);
    }
  }

  function show(i) {
    step = i;
    notes.forEach(function (n, k) {
      n.el.classList.toggle("seen", k < i);
      n.el.classList.toggle("on", k === i - 1);
    });
  }
  function reached(name) {
    var k = -1;
    notes.forEach(function (n, j) { if (n.part === name) k = j; });
    return k >= 0 && step > k;
  }
  function current(name) { return notes[step - 1] && notes[step - 1].part === name; }

  var v3;
  function anchor(name) {
    var p = parts, out = v3 || (v3 = new T.Vector3());
    switch (name) {
      case "ceiling": p.ceiling.g.updateMatrixWorld(); p.ceiling.g.localToWorld(out.set(-2.4, -0.12, 1.6)); break;
      case "walls": p.west.g.updateMatrixWorld(); p.west.g.localToWorld(out.set(0.12, 0.6, 1.6)); break;
      case "light": out.copy(cone.position); break;
      case "scale": out.set(-1.6, EYE * 0.62, -1.25); break;
      case "floor": out.set(1.6, 0.3, 2.2).add(p.floor.g.position); break;
      case "theme": out.copy(theme.position); break;
      default: return null;
    }
    out.project(K.camera);
    return { x: (out.x * 0.5 + 0.5) * 1600, y: (-out.y * 0.5 + 0.5) * 900 };
  }

  function drawLines() {
    var svg = $("#an-lines"), html = "";
    notes.forEach(function (n, k) {
      if (k >= step) return;
      var a = anchor(n.part);
      if (!a) return;
      var r = n.el.getBoundingClientRect(), s = root.getBoundingClientRect(), f = 1600 / s.width;
      var left = n.side === "L";
      var x0 = left ? (r.right - s.left) * f + 10 : (r.left - s.left) * f - 10, y0 = (r.top - s.top) * f + 24;
      var x1 = x0 + (left ? 34 : -34);
      var op = k === step - 1 ? 0.95 : 0.4;
      html += '<path d="M' + x0.toFixed(1) + " " + y0.toFixed(1) + "H" + x1.toFixed(1) + "L" + a.x.toFixed(1) + " " + a.y.toFixed(1) + '" stroke="' + n.color + '" stroke-opacity="' + op + '"/>' +
        '<circle cx="' + a.x.toFixed(1) + '" cy="' + a.y.toFixed(1) + '" r="6" fill="' + n.color + '" fill-opacity="' + op + '"/>' +
        '<circle cx="' + a.x.toFixed(1) + '" cy="' + a.y.toFixed(1) + '" r="' + (11 + 4 * Math.sin(t * 3)).toFixed(1) + '" fill="none" stroke="' + n.color + '" stroke-opacity="' + (op * 0.5).toFixed(2) + '"/>';
    });
    svg.innerHTML = html;
  }

  D.register("anatomy", {
    steps: document.querySelectorAll("#an-notes li").length + 1,
    init: function (el) {
      root = el;
      $$("#an-notes li", root).forEach(function (li, k) {
        var name = li.dataset.part, slot = SLOTS[name] || ["R", 236 + k * 110];
        var n = { el: li, part: name, side: slot[0], color: COLORS[name] || "#ffffff" };
        li.style.setProperty("--c", n.color);
        li.style.top = slot[1] + "px";
        li.classList.add(slot[0] === "L" ? "left" : "right");
        li.onclick = function () { D.go(D.cur, k + 1); };
        notes.push(n);
      });
      build();
      if (ready) palette();
    },
    enter: function () { if (ready) K.render(); },
    setStep: function (i) { show(i); },
    leave: function () { drag = null; },
    tick: function (dt) {
      if (!ready) return;
      t += dt;
      var ease = Math.min(1, dt * 2.4);
      /* explode */
      Object.keys(parts).forEach(function (name) {
        var p = parts[name], key = name === "north" || name === "west" || name === "east" ? "walls" : name;
        var want = reached(key) ? 1 : 0;
        p.e += (want - p.e) * ease;
        var s = p.e * p.e * (3 - 2 * p.e);
        p.g.position.set(p.base[0] + p.out[0] * s, p.base[1] + p.out[1] * s, p.base[2] + p.out[2] * s);
        if (p.tilt) p.g.rotation.x = p.tilt * s;
        if (p.yaw) p.g.rotation.y = p.yaw * s;
        var hot = current(key) ? 0.95 : 0.22 + 0.25 * s;
        p.edges.forEach(function (e) { e.material.opacity += (Math.min(1, s * 3) * hot - e.material.opacity) * ease; });
      });
      var spread = parts.ceiling.e;
      ghost.material.opacity += ((spread > 0.05 ? 0.45 : 0) - ghost.material.opacity) * ease;

      /* light: always a little on; at its step the room dims and the beam takes over */
      var lightOn = current("light") ? 1 : reached("light") ? 0.55 : 0.3;
      spot.intensity += (lightOn * 220 - spot.intensity) * ease;
      ambient.intensity += ((current("light") ? 1.2 : 2.6) - ambient.intensity) * ease;
      fixture.updateMatrixWorld();
      var top = fixture.getWorldPosition(new T.Vector3()), to = cone.userData.to, len = top.distanceTo(to);
      spot.position.copy(top);
      cone.position.copy(top).add(to).multiplyScalar(0.5);
      cone.scale.set(0.95, len, 0.95);
      cone.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), to.clone().sub(top).normalize());
      cone.material.opacity += (lightOn * 0.11 - cone.material.opacity) * ease;

      /* scale */
      var sc = current("scale") ? 1 : reached("scale") ? 0.45 : 0;
      dims.children.forEach(function (c) { c.material.opacity += (sc - c.material.opacity) * ease; });
      eyeLine.material.opacity += (sc * 0.9 - eyeLine.material.opacity) * ease;

      /* route */
      var rt = current("floor") ? 1 : reached("floor") ? 0.5 : 0;
      pathU.uOn.value += (rt - pathU.uOn.value) * ease;
      pathU.uTime.value = t;
      stops.forEach(function (s) { s.material.opacity += (rt - s.material.opacity) * ease; });

      /* theme */
      var th = reached("theme") ? 1 : 0;
      theme.material.opacity += (th - theme.material.opacity) * ease;
      theme.position.y = 3.9 + Math.sin(t * 1.3) * 0.12;
      theme.userData.halo.position.copy(theme.position);
      theme.userData.halo.material.opacity += (th * (0.35 + 0.1 * Math.sin(t * 2)) - theme.userData.halo.material.opacity) * ease;
      themeLines.material.opacity += (th * 0.5 - themeLines.material.opacity) * ease;

      /* camera */
      var want = RIG[Math.min(step, RIG.length - 1)];
      rig.r += (want.r - rig.r) * Math.min(1, dt * 1.6); rig.el += (want.el - rig.el) * Math.min(1, dt * 1.6); rig.ty += (want.ty - rig.ty) * Math.min(1, dt * 1.6);
      var y = yaw + (drag ? 0 : Math.sin(t * 0.16) * 0.22), el = Math.max(0.02, rig.el + pitch);
      K.camera.position.set(Math.sin(y) * Math.cos(el) * rig.r, rig.ty + Math.sin(el) * rig.r, Math.cos(y) * Math.cos(el) * rig.r);
      K.camera.lookAt(0, rig.ty, -0.4);
      K.camera.updateMatrixWorld();
      K.render();
      drawLines();
    },
    _state: function () {
      return { ready: ready, step: step, seen: notes.filter(function (n) { return n.el.classList.contains("seen"); }).length,
        lines: $$("#an-lines path", root).length, swatches: $$(".an-sw i", root).length, ceiling: ready ? +parts.ceiling.e.toFixed(2) : 0 };
    }
  });
})();
