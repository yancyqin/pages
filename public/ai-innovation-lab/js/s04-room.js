/* Slide 4 — a 3D Van Gogh gallery in two parts (textures, murals and paintings from Inception Space):
   a first room, then a doorway into a larger starry hall modelled on the museum's big Van Gogh room.
   The handbook's question: visitors can't find the next painting — change the route, add a sign, or adjust the light?
   Each choice edits the room; then a visitor walks it again and we count what they saw. */
(function () {
  "use strict";
  var D = window.Deck, $ = D.$, $$ = D.$$;
  var K, T, root, ready = false;
  var fixes = { route: false, sign: false, light: false };
  var partition, arrows = [], signPost, cone, spot, ambient, sun, works = [], hot = [];
  var walker, bubble, trail, walk = null, t = 0;
  var H = 4.2, H2 = 8, PZ0 = -1.85, PZ1 = 1.85; // partition centre z: closed / moved
  var HX = 15.2;                                // hall centre x (hall is 16 × 16 × 8)

  /* room 1: where each painting hangs, which picture, where the visitor stops */
  var HANG = [
    { tex: 1, pos: [-6.93, 2.1, 1.2], ry: Math.PI / 2, stop: [-5.4, 1.2] },
    { tex: 2, pos: [-4.6, 2.1, -4.43], ry: 0, stop: [-4.6, -3.0] },
    { tex: 4, pos: [-1.2, 2.1, -4.43], ry: 0, stop: [-1.2, -3.0] },
    { tex: 0, pos: [4.6, 2.1, -4.43], ry: 0, stop: [4.6, -3.0], star: true },
    { tex: 6, pos: [6.93, 2.1, -1.4], ry: -Math.PI / 2, stop: [5.4, -1.4] }
  ];
  /* hall: three easels and the village mural */
  var EASELS = [
    { tex: 5, at: [10.9, 1.5], ry: -0.45, stop: [10.0, 3.4] },
    { tex: 7, at: [19.9, -2.8], ry: 0.35, stop: [19.2, -0.9] },
    { tex: 3, at: [16.7, 3.0], ry: 0.1, stop: [16.5, 4.9] }
  ];
  var MURAL_STOP = [HX, -5.4];
  var ZONES = {
    room: { tx: 0.4, ty: 1.0, tz: -0.8, r: 17.1, el: 0.582 },
    hall: { tx: HX - 0.4, ty: 2.6, tz: -0.8, r: 28.5, el: 0.55 },
    all: { tx: 8.4, ty: 2.0, tz: -1.2, r: 41, el: 0.6 }
  };
  var rig = { tx: 0.4, ty: 1.0, tz: -0.8, r: 17.1, el: 0.582 }, zone = "room", yaw = 0, pitch = 0;

  function build() {
    K = D.three($("#room-canvas"), { fov: 42 });
    if (!K) { D.no3d($("#room-canvas")); return; }
    T = K.T;
    var S = K.scene, X = window.DECK_TEX;
    S.background = K.texture(X.ceiling);
    S.backgroundIntensity = 0.3;
    ambient = new T.AmbientLight(0xffffff, 3.1);
    sun = new T.DirectionalLight(0xfff3dd, 1.2);
    sun.position.set(-4, 10, 8);
    S.add(ambient, sun);

    /* ---------- room 1 ---------- */
    var floor = new T.Mesh(new T.PlaneGeometry(14, 9), new T.MeshLambertMaterial({ map: K.texture(X.floor, 4, 2.6) }));
    floor.rotation.x = -Math.PI / 2;
    S.add(floor);
    function wall(w, x, z, ry) {
      var m = new T.Mesh(new T.BoxGeometry(w, H, 0.2), new T.MeshLambertMaterial({ map: K.texture(X.wall, w / 3.2, 1) }));
      m.position.set(x, H / 2, z); m.rotation.y = ry;
      S.add(m);
      return m;
    }
    wall(14.2, 0, -4.6, 0);
    wall(9.2, -7.1, 0, Math.PI / 2);
    wall(6.3, 7.1, -1.45, Math.PI / 2);          // right wall stops at z = 1.7: the doorway to the hall
    partition = wall(5.3, 2.2, PZ0, Math.PI / 2);

    function hang(tex, ph, maxW) {
      var g = new T.Group(), v = X.vg[tex], pw = ph * v.w / v.h;
      if (pw > maxW) { pw = maxW; ph = pw * v.h / v.w; }
      var frame = new T.Mesh(new T.BoxGeometry(pw + 0.22, ph + 0.22, 0.1), new T.MeshLambertMaterial({ color: "#5a3d1e" }));
      var pic = new T.Mesh(new T.PlaneGeometry(pw, ph), new T.MeshBasicMaterial({ map: K.texture(v.src) }));
      pic.position.z = 0.06;
      g.add(frame, pic);
      return { group: g, frame: frame, pic: pic, tex: tex, ph: ph };
    }
    function plate(w) {
      if (w.plate) w.group.remove(w.plate);
      w.plate = K.label("《" + X.vg[w.tex].title + "》", { px: 56, color: "#e9f3ff", bg: "rgba(8,14,32,.92)", size: 0.3 });
      w.plate.position.set(0, -w.ph / 2 - 0.42, 0.08);
      w.group.add(w.plate);
    }
    HANG.forEach(function (h, i) {
      var w = hang(h.tex, 2.25, 3.0);
      w.group.position.set(h.pos[0], h.pos[1], h.pos[2]); w.group.rotation.y = h.ry;
      w.pic.userData.i = i; w.stop = h.stop; w.star = !!h.star;
      S.add(w.group);
      plate(w);
      works.push(w);
      hot.push(w.pic);
    });

    /* ---------- the hall: murals, river floor, easels (after the museum's big Van Gogh room) ---------- */
    var hallFloor = new T.Mesh(new T.PlaneGeometry(16, 16), new T.MeshBasicMaterial({ map: K.texture(X.hall.floor) }));
    hallFloor.rotation.x = -Math.PI / 2; hallFloor.position.set(HX, 0.01, 0);
    S.add(hallFloor);
    function mural(src, w, h, pos, ry, rep, off) {
      var tex = K.texture(src);
      if (rep) { tex.repeat.set(rep[0], rep[1]); tex.offset.set(off[0], off[1]); }
      var m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide }));
      m.position.set(pos[0], pos[1], pos[2]); m.rotation.y = ry;
      S.add(m);
      return m;
    }
    mural(X.hall.a, 16, H2, [HX, H2 / 2, -8], 0);
    mural(X.hall.d, 16, H2, [HX + 8, H2 / 2, 0], -Math.PI / 2);
    function slice(z0, z1, y0, y1) {             // the cypress-valley wall, cut around the doorway
      mural(X.hall.c, z1 - z0, y1 - y0, [7.22, (y0 + y1) / 2, (z0 + z1) / 2], Math.PI / 2, [(z1 - z0) / 16, (y1 - y0) / H2], [(8 - z1) / 16, y0 / H2]);
    }
    slice(-8, 1.7, 0, H2); slice(1.7, 4.5, 3.4, H2); slice(4.5, 8, 0, H2);

    var strip = new T.MeshBasicMaterial({ color: 0x5fe0ff });
    function light(x0, y0, z0, x1, y1, z1) {     // the museum's cyan light lines along edges
      var dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, len = Math.hypot(dx, dy, dz);
      var m = new T.Mesh(new T.BoxGeometry(0.07, 0.07, len), strip);
      m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
      m.lookAt(x1, y1, z1);
      S.add(m);
    }
    light(-7, 0.05, -4.45, 7, 0.05, -4.45); light(-6.95, 0.05, -4.5, -6.95, 0.05, 4.5);
    light(7.3, 0.05, -7.95, 23.2, 0.05, -7.95); light(23.15, 0.05, -8, 23.15, 0.05, 8); light(7.3, 0.05, 4.5, 7.3, 0.05, 8);
    light(7.25, 0, -8, 7.25, H2, -8); light(23.2, 0, -8, 23.2, H2, -8); light(23.2, 0, 8, 23.2, H2, 8); light(7.25, 0, 8, 7.25, H2, 8);
    light(7.25, H2, -8, 23.2, H2, -8); light(23.2, H2, -8, 23.2, H2, 8); light(7.25, H2, -8, 7.25, H2, 8);
    light(7.2, 0, 1.7, 7.2, 3.4, 1.7); light(7.2, 0, 4.5, 7.2, 3.4, 4.5); light(7.2, 3.4, 1.7, 7.2, 3.4, 4.5);

    EASELS.forEach(function (e) {
      var w = hang(e.tex, 2.0, 2.7), g = new T.Group();
      w.group.position.set(0, 1.75, 0); w.group.rotation.x = -0.12;
      var wood = new T.MeshLambertMaterial({ color: "#8a5a2b" });
      [-0.75, 0.75].forEach(function (x) {
        var leg = new T.Mesh(new T.BoxGeometry(0.09, 3.3, 0.09), wood);
        leg.position.set(x, 1.6, -0.12); leg.rotation.z = x > 0 ? 0.1 : -0.1;
        g.add(leg);
      });
      var back = new T.Mesh(new T.BoxGeometry(0.09, 3.2, 0.09), wood);
      back.position.set(0, 1.5, -0.75); back.rotation.x = 0.42;
      var shelf = new T.Mesh(new T.BoxGeometry(2.0, 0.09, 0.22), wood);
      shelf.position.set(0, 0.62, 0.02);
      g.add(back, shelf, w.group);
      g.position.set(e.at[0], 0, e.at[1]); g.rotation.y = e.ry;
      S.add(g);
      w.stop = e.stop; w.easel = true;
      works.push(w);
    });
    var mg = new T.BufferGeometry().setFromPoints([new T.Vector3(-7.8, 0.2, 0), new T.Vector3(7.8, 0.2, 0), new T.Vector3(7.8, H2 - 0.2, 0), new T.Vector3(-7.8, H2 - 0.2, 0)]);
    var mframe = new T.LineLoop(mg, new T.LineBasicMaterial({ color: 0xffc93c, transparent: true, opacity: 0 }));
    mframe.position.set(HX, 0, -7.9);
    S.add(mframe);
    works.push({ stop: MURAL_STOP, mural: mframe });

    var hallName = K.label("星空大厅", { px: 72, color: "#dff6ff", bg: "rgba(8,14,32,.85)", size: 0.62 });
    hallName.position.set(8.6, 3.95, 3.1);
    S.add(hallName);

    /* ---------- fix 2: floor arrows + a sign ---------- */
    [[1.0, 0.4, 0], [1.4, 2.3, -0.7], [3.0, 2.9, -1.57], [4.5, 1.6, -2.6], [4.7, -0.6, -3.14]].forEach(function (a) {
      var sh = new T.Shape();
      sh.moveTo(0, 0.55); sh.lineTo(0.42, -0.25); sh.lineTo(0, -0.05); sh.lineTo(-0.42, -0.25); sh.closePath();
      var m = new T.Mesh(new T.ShapeGeometry(sh), new T.MeshBasicMaterial({ color: "#ffc93c", transparent: true, opacity: 0 }));
      m.rotation.set(-Math.PI / 2, 0, a[2]);
      m.position.set(a[0], 0.03, a[1]);
      S.add(m); arrows.push(m);
    });
    signPost = K.label("《星夜》 →", { px: 72, color: "#1a1206", bg: "#ffc93c", size: 0.62 });
    signPost.position.set(0.9, 1.5, 1.0);
    signPost.visible = false;
    S.add(signPost);

    /* ---------- fix 3: a spotlight on the hidden painting ---------- */
    spot = new T.SpotLight(0xffe2a0, 0, 14, 0.62, 0.5, 1.2);
    spot.position.set(4.6, 4.1, -1.6);
    spot.target.position.set(4.6, 1.4, -4.4);
    S.add(spot, spot.target);
    cone = new T.Mesh(new T.ConeGeometry(2.3, 4.4, 28, 1, true),
      new T.MeshBasicMaterial({ color: "#ffe6a8", transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending }));
    cone.position.set(4.6, 2.2, -2.9);
    S.add(cone);

    /* ---------- the visitor ---------- */
    walker = new T.Group();
    var body = new T.Mesh(new T.CapsuleGeometry(0.27, 0.62, 6, 14), new T.MeshLambertMaterial({ color: "#d6283f" }));
    body.position.y = 0.62;
    var head = new T.Mesh(new T.SphereGeometry(0.23, 18, 14), new T.MeshLambertMaterial({ color: "#ffd9b8" }));
    head.position.y = 1.36;
    walker.add(body, head);
    walker.scale.setScalar(1.45);
    walker.position.set(-5.6, 0, 4.0);
    S.add(walker);
    bubble = K.label("？", { px: 96, color: "#fff", bg: "#14213d", size: 0.9, depthTest: false });
    bubble.visible = false;
    S.add(bubble);
    trail = new T.Group();
    S.add(trail);
    var door = K.label("入口", { px: 64, color: "#dff6ff", bg: "rgba(20,33,61,.85)", size: 0.5 });
    door.position.set(-5.6, 0.5, 4.9);
    S.add(door);

    var canvas = $("#room-canvas"), drag = null;
    canvas.addEventListener("pointerdown", function (e) { drag = { x: e.clientX, y: e.clientY, moved: 0 }; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener("pointermove", function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy);
      yaw = Math.max(-0.9, Math.min(0.9, yaw - dx * 0.004));
      pitch = Math.max(-0.22, Math.min(0.3, pitch + dy * 0.003));
    });
    canvas.addEventListener("pointerup", function (e) {
      var wasClick = drag && drag.moved < 6;
      drag = null;
      if (!wasClick) return;
      var hit = K.pick(e, hot)[0];
      if (hit) swap(hit.object.userData.i);
    });
    plateFn = plate;
    ready = true;
    apply(true);
    camera(1);
  }
  var plateFn = null;

  function camera(k) {
    var z = ZONES[zone];
    rig.tx += (z.tx - rig.tx) * k; rig.ty += (z.ty - rig.ty) * k; rig.tz += (z.tz - rig.tz) * k;
    rig.r += (z.r - rig.r) * k; rig.el += (z.el - rig.el) * k;
    var el = rig.el + pitch;
    K.camera.position.set(rig.tx + Math.sin(yaw) * Math.cos(el) * rig.r, rig.ty + Math.sin(el) * rig.r, rig.tz + Math.cos(yaw) * Math.cos(el) * rig.r);
    K.camera.lookAt(rig.tx, rig.ty, rig.tz);
  }
  function setZone(name) {
    zone = name;
    $$(".room-views button", root).forEach(function (b) { b.classList.toggle("on", b.dataset.zone === name); });
  }

  function swap(i) {
    var w = works[i], X = window.DECK_TEX;
    if (!w || w.star) return;
    var used = works.filter(function (q) { return q.tex !== undefined; }).map(function (q) { return q.tex; });
    var next = w.tex;
    do { next = (next + 1) % X.vg.length; } while (used.indexOf(next) >= 0);
    w.tex = next;
    w.pic.material.map = K.texture(X.vg[next].src);
    w.pic.material.needsUpdate = true;
    plateFn(w);
    D.award("room-swap", "给展厅换了一幅画");
  }

  function apply(instant) {
    if (!ready) return;
    $$(".room-fix", root).forEach(function (b) { b.classList.toggle("on", !!fixes[b.dataset.fix]); });
    signPost.visible = fixes.sign;
    partition.userData.to = fixes.route ? PZ1 : PZ0;
    if (instant) partition.position.z = partition.userData.to;
  }

  function route() {
    var pts = [[-5.6, 4.0]], stops = {};
    function go(p, idx) { pts.push(p); if (idx !== undefined) stops[pts.length - 1] = idx; }
    go(works[0].stop, 0); go(works[1].stop, 1); go(works[2].stop, 2);
    var found = fixes.route || fixes.sign || fixes.light;
    if (!found) { go([1.0, -3.0]); stops[pts.length - 1] = "lost"; go([-1.2, 0.6]); go([-5.6, 4.0]); return { pts: pts, stops: stops }; }
    if (!fixes.route) { go([1.0, -1.2]); go([1.2, 3.3]); go([3.6, 3.3]); }
    go(works[3].stop, 3); go(works[4].stop, 4);
    go([6.1, 3.1]); go([8.6, 3.2]);                       // through the doorway into the hall
    go(works[5].stop, 5); go(works[8].stop, 8); go(works[6].stop, 6); go(works[7].stop, 7);
    go([13.0, 7.4]);
    return { pts: pts, stops: stops };
  }
  function startWalk() {
    if (!ready) return;
    var r = route();
    walk = { r: r, seg: 0, u: 0, pause: 0, seen: 0, dist: 0, mark: 0 };
    works.forEach(function (w) {
      if (w.frame) w.frame.material.color.set("#5a3d1e");
      if (w.mural) w.mural.material.opacity = 0;
    });
    while (trail.children.length) trail.remove(trail.children[0]);
    walker.position.set(r.pts[0][0], 0, r.pts[0][1]);
    bubble.visible = false;
    setZone("room");
    result("同伴正在逛展厅……", "");
  }
  function result(text, cls) {
    var el = $("#room-result");
    el.textContent = text;
    el.className = "room-result " + cls;
  }
  function stepWalk(dt) {
    var w = walk, pts = w.r.pts;
    if (w.pause > 0) { w.pause -= dt; if (w.pause <= 0) bubble.visible = false; return; }
    var a = pts[w.seg], b = pts[w.seg + 1];
    if (!b) {
      var ok = w.seen === works.length;
      result("看到 " + w.seen + " / " + works.length + " 件 · 走了 " + Math.round(w.dist) + " 米" + (ok ? " ✓" : "：没找到《星夜》，也没走进大厅"), ok ? "good" : "bad");
      if (ok) { D.award("room-" + (fixes.route ? "route" : fixes.sign ? "sign" : "light"), "帮同伴找到《星夜》，走进了星空大厅"); setZone("all"); }
      walk = null;
      return;
    }
    var len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 0.001, step = 5.2 * dt;
    w.u += step / len; w.dist += step;
    if (w.u >= 1) {
      w.u = 0; w.seg++;
      walker.position.set(b[0], 0, b[1]);
      var s = w.r.stops[w.seg];
      if (s === "lost") { say("？"); w.pause = 1.1; }
      else if (s !== undefined) {
        var k = works[s];
        w.seen++;
        if (k.frame) k.frame.material.color.set("#ffc93c");
        if (k.mural) k.mural.material.opacity = 1;
        if (k.star || k.mural) say("！");
        w.pause = k.star || k.mural ? 0.9 : 0.4;
      }
    } else {
      walker.position.set(a[0] + (b[0] - a[0]) * w.u, Math.abs(Math.sin(t * 9)) * 0.06, a[1] + (b[1] - a[1]) * w.u);
      walker.rotation.y = Math.atan2(b[0] - a[0], b[1] - a[1]);
    }
    if (walker.position.x > 7.4 && zone === "room") setZone("hall");
    if (w.dist - w.mark > 0.42) {
      w.mark = w.dist;
      var dot = new T.Mesh(new T.CircleGeometry(0.11, 12), new T.MeshBasicMaterial({ color: "#ffd166" }));
      dot.rotation.x = -Math.PI / 2;
      dot.position.set(walker.position.x, 0.05, walker.position.z);
      trail.add(dot);
    }
  }
  function say(ch) {
    K.scene.remove(bubble);
    bubble = K.label(ch, { px: 96, color: "#fff", bg: ch === "！" ? "#15803d" : "#14213d", size: 0.9, depthTest: false });
    bubble.position.set(walker.position.x, 3.2, walker.position.z);
    K.scene.add(bubble);
  }

  D.register("idea", {
    init: function (el) {
      root = el;
      $$(".room-fix", root).forEach(function (b) {
        b.onclick = function () { fixes[b.dataset.fix] = !fixes[b.dataset.fix]; apply(false); };
      });
      $$(".room-views button", root).forEach(function (b) { b.onclick = function () { setZone(b.dataset.zone); }; });
      $("#room-walk").onclick = startWalk;
      build();
    },
    enter: function () { if (ready) K.render(); },
    tick: function (dt) {
      if (!ready) return;
      t += dt;
      var to = partition.userData.to;
      partition.position.z += (to - partition.position.z) * Math.min(1, dt * 4);
      arrows.forEach(function (a, i) { a.material.opacity = fixes.sign ? 0.55 + 0.4 * Math.sin(t * 4 - i * 0.9) : 0; });
      var L = fixes.light ? 1 : 0;
      spot.intensity += (L * 260 - spot.intensity) * Math.min(1, dt * 4);
      cone.material.opacity += (L * 0.1 - cone.material.opacity) * Math.min(1, dt * 4);
      ambient.intensity += ((fixes.light ? 1.5 : 3.1) - ambient.intensity) * Math.min(1, dt * 4);
      if (walk) stepWalk(dt);
      camera(Math.min(1, dt * 2.2));
      K.render();
    },
    _state: function () { return { fixes: fixes, walking: !!walk, result: $("#room-result").textContent, ready: ready, zone: zone, works: works.length }; }
  });
})();
