/* Slide 8 — a crystal ball with an eight-cornered polyhedron inside: the student who made 《弈衡棋局》 scores it
   from two sides, 工程 and 游戏设计: the four axes in the first column (.rate-col, in index.html) and the four in
   the second. A corner's distance from the centre is that axis's score (1–5); the faint dots along each axis mark 1–5.
   The solid (section data-solid):
     "hull" (owner, 2026-12-21: "多面体就用三点成为一个面"): every face is a triangle through three of the
       8 corners — their convex hull, rebuilt each frame as the scores move. 8 corners in convex position
       always make 2·8 − 4 = 12 faces and 18 edges (Euler: 8 − 18 + 12 = 2); the readout under the ball says so.
       Thin spokes from the centre show each score through the translucent faces. Directions: see faces().
     "star": the earlier stellated octahedron (Kepler's star), a pyramid on each face of an octahedron core,
       its 8 points on two interlocking tetrahedra (one per column).
   The slide opens on a real self-assessment of the game (owner, 2026-12-21: not all 3s): each li's data-score,
   with the evidence for each number in AGENTS.md. 重新打分 goes back to those scores after a live demo.
   Axis names, their English terms, one-line questions and scores live in index.html (li, data-en, data-q,
   data-score): change them there. Set a score with a pip or a click on the axis name (+1). Hover or click a
   point to turn it into profile; drag inside the ball to turn the solid. */
(function () {
  "use strict";
  var D = window.Deck, $ = D.$, $$ = D.$$;
  var K, T, root, ready = false, t = 0;
  var N = 8, names = [], ens = [], questions = [], scores = [], preset = [], shown = [], kick = [], colors = [], side = [], lis = [];
  var focus = -1, focusT = -9, hover = -1, hoverSrc = "", holdUntil = 0, drag = null;
  var CX = 800, CY = 478;                            // ball centre, stage px
  var R = 2.6, C = 0.78, L0 = 0.75, KS = 0.34;       // ball radius; octahedron core radius; point height = L0 + score·KS
  var START = 3;                                     // only for an li without data-score
  var group, star, edges, spokes, tipSprites = [], warn = [], ballFront, ballBack, dust, nebula = [], orbits = [], glint;
  var FACES = [], AX = [];                            // per axis: its face's three core vertices, and its unit direction
  var SOLID = "hull", P = [], HF = [], hullEdges = 0; // hull: the corners now, the faces drawn now ([a, b, c], wound outward)

  function tipL(s) { return L0 + s * KS; }

  /* the 8 directions. hull: the corners of a snub disphenoid (Johnson solid J84, the 8-cornered solid whose 12 faces
     are all triangles), so no two faces ever lie flat into a square, whatever the scores; its four 5-edge corners
     for the first column, its four 4-edge corners for the second. A corner stays on the hull down to 0.26 (5-edge)
     and 0.34 (4-edge) of its neighbours' length; the shortest score here is tipL(1)/tipL(5) = 0.44, so there are
     always 8 corners, 12 faces and 18 edges.
     star: the 8 faces of the octahedron, grouped by tetrahedron: an even number of minus signs, then an odd number */
  function faces() {
    if (SOLID === "hull") {
      var q = 0.17;                                  /* the root of 2q³ + 11q² + 4q − 1 near 0.169 */
      for (var it = 0; it < 30; it++) q -= (2 * q * q * q + 11 * q * q + 4 * q - 1) / (6 * q * q + 22 * q + 4);
      var r = Math.sqrt(q), s = Math.sqrt((1 - q) / (2 * q)), tt = 2 * r * s;
      [[tt, r, 0], [-tt, r, 0], [0, -r, tt], [0, -r, -tt], [1, -s, 0], [-1, -s, 0], [0, s, 1], [0, s, -1]].forEach(function (v) {
        AX.push(new T.Vector3(v[0], v[1], v[2]).normalize());
      });
      return;
    }
    var even = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]], odd = [[-1, -1, -1], [-1, 1, 1], [1, -1, 1], [1, 1, -1]];
    even.concat(odd).forEach(function (s) {
      FACES.push([new T.Vector3(s[0] * C, 0, 0), new T.Vector3(0, s[1] * C, 0), new T.Vector3(0, 0, s[2] * C)]);
      AX.push(new T.Vector3(s[0], s[1], s[2]).normalize());
    });
  }

  function build() {
    K = D.three($("#rate-canvas"), { fov: 38, bloom: { strength: 0.42, radius: 0.45, threshold: 0.72 }, maxPR: 1.75 });
    if (!K) { D.no3d($("#rate-canvas")); return; }
    T = K.T;
    var S = K.scene, dotTex = K.dot();
    S.background = new T.Color("#050816");
    K.camera.position.set(0, 0.6, 13);
    K.camera.lookAt(0, 0, 0);
    K.camera.setViewOffset(1600, 900, -(CX - 800), -(CY - 450), 1600, 900);
    K.camera.updateMatrixWorld();
    faces();

    /* the hull's faces are big: less fill light, more key light, so neighbouring facets read apart */
    S.add(new T.AmbientLight(0x8a96c8, SOLID === "hull" ? 0.9 : 1.35));
    var key = new T.DirectionalLight(0xffffff, SOLID === "hull" ? 2.3 : 1.7); key.position.set(-4, 5, 6);
    var rimL = new T.PointLight(0xff9fc8, 22, 30); rimL.position.set(5, -2, 4);
    var back = new T.PointLight(0x6fd8ff, 24, 30); back.position.set(-3, -3, -5);
    glint = new T.PointLight(0xffffff, 12, 20);
    S.add(key, rimL, back, glint);

    /* far stars */
    var sp = [], sc = [];
    for (var k = 0; k < 520; k++) {
      var th = Math.random() * Math.PI * 2, rr = 18 + Math.random() * 30;
      sp.push(Math.cos(th) * rr, (Math.random() - 0.5) * 34, -10 - Math.random() * 30);
      var c = new T.Color().setHSL(0.58 + Math.random() * 0.2, 0.5, 0.55 + Math.random() * 0.35);
      sc.push(c.r, c.g, c.b);
    }
    var sg = new T.BufferGeometry();
    sg.setAttribute("position", new T.Float32BufferAttribute(sp, 3));
    sg.setAttribute("color", new T.Float32BufferAttribute(sc, 3));
    S.add(new T.Points(sg, new T.PointsMaterial({ size: 0.16, map: dotTex, vertexColors: true, transparent: true, opacity: 0.55, depthWrite: false, blending: T.AdditiveBlending })));

    group = new T.Group();
    group.quaternion.setFromEuler(new T.Euler(0.42, 0.62, 0.1));
    S.add(group);

    /* score marks 1..5 along each axis: the ones past a point's tip show how far it could still grow */
    var tp = [], tc = [];
    for (var i = 0; i < N; i++) for (var s = 1; s <= 5; s++) {
      var p = AX[i].clone().multiplyScalar(tipL(s));
      tp.push(p.x, p.y, p.z); tc.push(colors[i].r, colors[i].g, colors[i].b);
    }
    var tg = new T.BufferGeometry();
    tg.setAttribute("position", new T.Float32BufferAttribute(tp, 3));
    tg.setAttribute("color", new T.Float32BufferAttribute(tc, 3));
    group.add(new T.Points(tg, new T.PointsMaterial({ size: 0.11, map: dotTex, vertexColors: true, transparent: true, opacity: 0.55, depthWrite: false })));

    /* the solid. star: per axis, three triangles from its point to the edges of its octahedron face.
       hull: the triangles of the convex hull (at most 12 for 8 corners; room for more). */
    var hull = SOLID === "hull";
    for (i = 0; i < N; i++) P.push(new T.Vector3());
    if (hull) {
      /* spokes first, so they show through the faces */
      var kgeo = new T.BufferGeometry();
      kgeo.setAttribute("position", new T.BufferAttribute(new Float32Array(N * 2 * 3), 3).setUsage(T.DynamicDrawUsage));
      var kc = [];
      for (i = 0; i < N; i++) kc.push(colors[i].r * 0.5, colors[i].g * 0.5, colors[i].b * 0.5, colors[i].r, colors[i].g, colors[i].b);
      kgeo.setAttribute("color", new T.Float32BufferAttribute(kc, 3));
      spokes = new T.LineSegments(kgeo, new T.LineBasicMaterial({ vertexColors: true }));
      group.add(spokes);
    }
    var sgeo = new T.BufferGeometry(), nv = Math.max(N * 9, 24 * 3);
    sgeo.setAttribute("position", new T.BufferAttribute(new Float32Array(nv * 3), 3).setUsage(T.DynamicDrawUsage));
    sgeo.setAttribute("color", new T.BufferAttribute(new Float32Array(nv * 3), 3).setUsage(T.DynamicDrawUsage));
    star = new T.Mesh(sgeo, new T.MeshPhongMaterial(hull
      ? { vertexColors: true, flatShading: true, shininess: 70, specular: 0x6a78a8, emissive: 0x0a0d22, transparent: true, opacity: 0.8 }
      : { vertexColors: true, flatShading: true, shininess: 55, specular: 0x5a6894, emissive: 0x0a0d22 }));
    group.add(star);
    var egeo = new T.BufferGeometry();
    egeo.setAttribute("position", new T.BufferAttribute(new Float32Array(Math.max(N * 12, 48 * 2) * 3), 3).setUsage(T.DynamicDrawUsage));
    edges = new T.LineSegments(egeo, new T.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: hull ? 0.6 : 0.45, depthWrite: false }));
    group.add(edges);

    for (i = 0; i < N; i++) {
      var tip = new T.Sprite(new T.SpriteMaterial({ map: dotTex, color: colors[i], transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
      tip.scale.setScalar(0.42);
      group.add(tip);
      tipSprites.push(tip);
      var w = new T.Sprite(new T.SpriteMaterial({ map: dotTex, color: 0xff6b7d, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending }));
      group.add(w);
      warn.push(w);
    }

    /* the crystal ball: a fresnel shell (front and inner back face), sparkling dust and a soft nebula inside */
    function shell(sideFlag, gain) {
      return new T.Mesh(new T.SphereGeometry(R, 96, 64), new T.ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uGain: { value: gain } },
        vertexShader: "varying vec3 vN; varying vec3 vV;\nvoid main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }",
        fragmentShader: [
          "uniform float uTime; uniform float uGain; varying vec3 vN; varying vec3 vV;",
          "void main(){",
          "  vec3 n = normalize(vN); vec3 v = normalize(vV);",
          "  float f = pow(1.0 - abs(dot(n, v)), 2.4);",
          "  float ang = atan(n.y, n.x);",
          "  vec3 iri = 0.5 + 0.5 * cos(6.2831 * (vec3(0.0, 0.33, 0.67) + ang * 0.16 + f * 0.7 + uTime * 0.025));",
          "  vec3 rim = mix(vec3(0.55, 0.78, 1.0), iri, 0.5);",
          "  vec3 L1 = normalize(vec3(-0.72, 0.62, 0.32)); vec3 L2 = normalize(vec3(0.75, -0.45, 0.4));",
          "  float s1 = pow(max(dot(reflect(-L1, n), v), 0.0), 120.0);",
          "  float s2 = pow(max(dot(reflect(-L2, n), v), 0.0), 36.0) * 0.28;",
          "  vec3 c = rim * f * 1.15 * uGain + vec3(1.0) * s1 * 0.9 * uGain + vec3(0.85, 0.6, 1.0) * s2 * 0.45 * uGain + vec3(0.2, 0.3, 0.6) * 0.03;",
          "  gl_FragColor = vec4(c, 1.0);",
          "}"].join("\n"),
        side: sideFlag, transparent: true, depthWrite: false, blending: T.AdditiveBlending
      }));
    }
    ballBack = shell(T.BackSide, 0.35);
    ballFront = shell(T.FrontSide, 1);
    S.add(ballBack, ballFront);

    var dp = [], dc = [];
    for (k = 0; k < 460; k++) {
      var u = Math.random() * 2 - 1, ph = Math.random() * Math.PI * 2, rad = (R - 0.15) * Math.cbrt(Math.random()), st = Math.sqrt(1 - u * u);
      dp.push(rad * st * Math.cos(ph), rad * u, rad * st * Math.sin(ph));
      var dcol = new T.Color().setHSL(0.55 + Math.random() * 0.35, 0.6, 0.7 + Math.random() * 0.25);
      dc.push(dcol.r, dcol.g, dcol.b);
    }
    var dg = new T.BufferGeometry();
    dg.setAttribute("position", new T.Float32BufferAttribute(dp, 3));
    dg.setAttribute("color", new T.Float32BufferAttribute(dc, 3));
    dust = new T.Points(dg, new T.PointsMaterial({ size: 0.075, map: dotTex, vertexColors: true, transparent: true, opacity: 0.7, depthWrite: false, blending: T.AdditiveBlending }));
    S.add(dust);
    ["#6d5bd0", "#2f7fd1", "#b04a9a"].forEach(function (cc, k2) {
      var n = new T.Sprite(new T.SpriteMaterial({ map: dotTex, color: cc, transparent: true, opacity: 0.13, depthWrite: false, blending: T.AdditiveBlending }));
      n.scale.setScalar(4.6 - k2 * 0.6);
      n.userData.ph = k2 * 2.1;
      S.add(n);
      nebula.push(n);
    });

    /* two thin orbit rings around the ball */
    [[0x5fe0ff, 1.17, 1.25, 0.32], [0xffc96b, 1.24, -1.1, -0.5]].forEach(function (o) {
      var ring = new T.Mesh(new T.TorusGeometry(R * o[1], 0.012, 8, 220), new T.MeshBasicMaterial({ color: o[0], transparent: true, opacity: 0.5, depthWrite: false, blending: T.AdditiveBlending }));
      ring.rotation.set(o[2], o[3], 0);
      var bead = new T.Sprite(new T.SpriteMaterial({ map: dotTex, color: o[0], transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
      bead.scale.setScalar(0.42);
      ring.add(bead);
      ring.userData = { r: R * o[1], speed: o[2] > 0 ? 0.45 : -0.33, bead: bead };
      S.add(ring);
      orbits.push(ring);
    });

    var canvas = $("#rate-canvas");
    canvas.addEventListener("pointerdown", function (e) { drag = { x: e.clientX, y: e.clientY, moved: 0 }; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener("pointermove", function (e) {
      if (drag) {
        var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy);
        if (drag.moved > 6) {
          turn(new T.Vector3(0, 1, 0), dx * 0.007);
          turn(new T.Vector3(1, 0, 0), dy * 0.007);
          holdUntil = t + 3;
          focus = -1;
        }
        return;
      }
      var i = pointAt(e);
      canvas.style.cursor = i >= 0 ? "pointer" : "";
      if (i >= 0) holdUntil = t + 1.2;          /* a point under the pointer holds still; it turns only when picked */
      setHover(i, "canvas");
    });
    canvas.addEventListener("pointerup", function (e) {
      var click = drag && drag.moved <= 6;
      drag = null;
      if (!click) return;
      var i = pointAt(e);
      if (i >= 0) { focus = i; focusT = t; paint(); }
    });
    canvas.addEventListener("pointerleave", function () { if (!drag) setHover(-1, "canvas"); });
    ready = true;
  }

  var tmpQ;
  function turn(axis, a) {
    tmpQ = tmpQ || new T.Quaternion();
    tmpQ.setFromAxisAngle(axis, a);
    group.quaternion.premultiply(tmpQ);
  }
  function pointAt(e) {
    var hit = K.pick(e, [star])[0];
    if (!hit) return -1;
    if (SOLID !== "hull") return Math.floor(hit.faceIndex / 3);
    /* a hull face belongs to three corners: take the one nearest to where the pointer touched it */
    var f = HF[hit.faceIndex], lp = group.worldToLocal(hit.point.clone()), best = -1, bd = 1e9;
    if (!f) return -1;
    f.forEach(function (vi) { var d = lp.distanceToSquared(P[vi]); if (d < bd) { bd = d; best = vi; } });
    return best;
  }

  /* the convex hull of the 8 corners, by brute force (56 triples): a triple is a face when every other corner
     lies on one side of its plane. Corners are nudged apart by i·1e-4 so four of them are never exactly coplanar
     (equal scores would otherwise put a square on the hull and draw both of its diagonals). */
  var ha = null, hb = null, hn = null;
  function hullFaces() {
    ha = ha || new T.Vector3(); hb = hb || new T.Vector3(); hn = hn || new T.Vector3();
    HF.length = 0;
    for (var i = 0; i < N; i++) for (var j = i + 1; j < N; j++) for (var k = j + 1; k < N; k++) {
      ha.subVectors(P[j], P[i]); hb.subVectors(P[k], P[i]); hn.crossVectors(ha, hb);
      if (hn.lengthSq() < 1e-12) continue;
      var d = hn.dot(P[i]), up = 0, dn = 0;
      for (var m = 0; m < N; m++) {
        if (m === i || m === j || m === k) continue;
        var s = hn.dot(P[m]) - d;
        if (s > 1e-9) up++; else if (s < -1e-9) dn++;
      }
      if (!up) HF.push([i, j, k]); else if (!dn) HF.push([i, k, j]);
    }
    if (HF.length > 24) HF.length = 24;
  }

  function set(i, s) {
    s = Math.max(1, Math.min(5, s));
    focus = i; focusT = t;
    if (scores[i] !== s) { scores[i] = s; kick[i] = 1; }
    paint();
    if (scores.every(function (v) { return v === 5; })) D.award("rate-perfect", "每个角都给了满分");
  }
  function setHover(i, src) {
    if (i < 0 && src !== hoverSrc) return;
    if (hover === i) return;
    hover = i; hoverSrc = i >= 0 ? src : "";
    paint();
  }
  /* the axis the solid turns towards: one hovered in its column, or one just picked */
  function steering() { return hover >= 0 && hoverSrc === "label" ? hover : (focus >= 0 && t - focusT < 6 ? focus : -1); }
  function active() { return hover >= 0 ? hover : (focus >= 0 && t - focusT < 6 ? focus : -1); }

  function paint() {
    var a = active();
    lis.forEach(function (li, i) {
      li.classList.toggle("on", i === a);
      $$(".pip", li).forEach(function (p, k) { p.classList.toggle("lit", k < scores[i]); });
    });
    var q = $("#rate-q");
    if (a >= 0) { q.innerHTML = "<b></b><span></span>"; q.firstChild.textContent = names[a]; q.lastChild.textContent = questions[a]; q.style.setProperty("--c", colors[a].getStyle()); q.classList.add("on"); q.classList.remove("idle"); }
    else if (SOLID === "hull" && HF.length) {
      /* nothing in focus: what the solid is made of */
      q.innerHTML = "<i></i>";
      q.firstChild.textContent = N + " 个点 · " + HF.length + " 个面 · " + hullEdges + " 条棱";
      q.classList.add("on", "idle");
    }
    else q.classList.remove("on", "idle");
    shownCount = HF.length;
  }
  var shownCount = 0;

  function reset() {
    for (var i = 0; i < N; i++) { scores[i] = preset[i]; kick[i] = 0.6; }
    focus = -1; hover = -1; hoverSrc = "";
    paint();
  }

  /* rebuild the solid from the animated heights */
  function shape() {
    var pos = star.geometry.attributes.position.array, col = star.geometry.attributes.color.array, ep = edges.geometry.attributes.position.array;
    var p = 0, c = 0, e = 0, lo = Math.min.apply(null, scores), hi = Math.max.apply(null, scores), a = active(), i;
    var hull = SOLID === "hull";
    for (i = 0; i < N; i++) P[i].copy(AX[i]).multiplyScalar(tipL(shown[i]) * (1 + kick[i] * 0.07) + (hull ? i * 1e-4 : 0));
    if (hull) {
      hullFaces();
      HF.forEach(function (f) {
        f.forEach(function (vi) {
          var v = P[vi], m = vi === a ? 1.18 : 0.95, cc = colors[vi];
          pos[p++] = v.x; pos[p++] = v.y; pos[p++] = v.z;
          col[c++] = Math.min(1, cc.r * m); col[c++] = Math.min(1, cc.g * m); col[c++] = Math.min(1, cc.b * m);
        });
        /* each edge is shared by two faces, wound opposite ways: draw it once, from its lower corner */
        for (var k = 0; k < 3; k++) {
          var u = f[k], w = f[(k + 1) % 3];
          if (u < w) [P[u], P[w]].forEach(function (v) { ep[e++] = v.x; ep[e++] = v.y; ep[e++] = v.z; });
        }
      });
      hullEdges = e / 6;
      var kp = spokes.geometry.attributes.position.array;
      for (i = 0; i < N; i++) { kp.fill(0, i * 6, i * 6 + 3); kp[i * 6 + 3] = P[i].x; kp[i * 6 + 4] = P[i].y; kp[i * 6 + 5] = P[i].z; }
      spokes.geometry.attributes.position.needsUpdate = true;
      spokes.geometry.computeBoundingSphere();
    } else for (i = 0; i < N; i++) {
      var A = P[i], F = FACES[i];
      var cc = colors[i], lit = i === a ? 1.12 : 1;
      for (var k2 = 0; k2 < 3; k2++) {
        var v1 = F[k2], v2 = F[(k2 + 1) % 3];
        /* keep the winding outward: the triangle's normal must point the same way as the axis */
        var n = new T.Vector3().subVectors(v1, A).cross(new T.Vector3().subVectors(v2, A));
        var tri = n.dot(AX[i]) > 0 ? [A, v1, v2] : [A, v2, v1];
        tri.forEach(function (v, j) {
          pos[p++] = v.x; pos[p++] = v.y; pos[p++] = v.z;
          var m = (j === 0 ? 1.25 : 0.86) * lit;
          col[c++] = Math.min(1, cc.r * m); col[c++] = Math.min(1, cc.g * m); col[c++] = Math.min(1, cc.b * m);
        });
        [A, v1, v1, v2].forEach(function (v) { ep[e++] = v.x; ep[e++] = v.y; ep[e++] = v.z; });
      }
    }
    star.geometry.setDrawRange(0, p / 3);
    edges.geometry.setDrawRange(0, e / 3);
    for (i = 0; i < N; i++) {
      tipSprites[i].position.copy(P[i]).multiplyScalar(1.02);
      tipSprites[i].scale.setScalar(0.38 + kick[i] * 0.8 + (i === a ? 0.18 : 0));
      /* the shortest point (when there is one) glows a little: that is where next week starts */
      var low = lo < hi && scores[i] === lo;
      warn[i].position.copy(tipSprites[i].position);
      warn[i].material.opacity += ((low ? 0.45 + 0.3 * Math.sin(t * 4) : 0) - warn[i].material.opacity) * 0.15;
      warn[i].scale.setScalar(1.0 + 0.18 * Math.sin(t * 4));
    }
    star.geometry.attributes.position.needsUpdate = true;
    star.geometry.attributes.color.needsUpdate = true;
    star.geometry.computeVertexNormals();
    star.geometry.computeBoundingSphere();
    edges.geometry.attributes.position.needsUpdate = true;
  }

  /* where a point should face when its axis is in focus: sideways, towards its own column, so its full height shows */
  var want = null, cur = null, dq = null, goal = null, facing = 0;
  function steer(i, dt) {
    want = want || new T.Vector3(); cur = cur || new T.Vector3(); dq = dq || new T.Quaternion(); goal = goal || new T.Quaternion();
    var r = lis[i].getBoundingClientRect(), s = root.getBoundingClientRect(), f = 900 / s.height;
    var y = (CY - ((r.top + r.bottom) / 2 - s.top) * f) / 320;
    want.set(side[i], y * 0.8, 0.3).normalize();
    cur.copy(AX[i]).applyQuaternion(group.quaternion);
    facing = cur.dot(want);
    dq.setFromUnitVectors(cur, want);
    goal.copy(dq).multiply(group.quaternion);
    group.quaternion.slerp(goal, Math.min(1, dt * 3.2));
  }

  var v3 = null;
  function tipStage(i, frac) {
    v3 = v3 || new T.Vector3();
    var base = SOLID === "hull" ? 0 : C / Math.sqrt(3), h = tipL(shown[i]);
    v3.copy(AX[i]).multiplyScalar(base + (h - base) * frac).applyQuaternion(group.quaternion).add(group.position);
    var z = v3.z;
    v3.project(K.camera);
    return { x: (v3.x * 0.5 + 0.5) * 1600, y: (-v3.y * 0.5 + 0.5) * 900, z: z };
  }

  /* leader lines from each axis label to its point; the one in focus is bright, points at the back are dim */
  function drawLines() {
    var svg = $("#rate-lines"), html = "", s = root.getBoundingClientRect(), f = 1600 / s.width, a = active();
    lis.forEach(function (li, i) {
      var tp = tipStage(i, 1), r = li.getBoundingClientRect();
      var x0 = side[i] < 0 ? (r.right - s.left) * f + 6 : (r.left - s.left) * f - 6, y0 = ((r.top + r.bottom) / 2 - s.top) * f;
      var x1 = x0 + side[i] * -28;
      var depth = Math.max(0, Math.min(1, (tp.z / tipL(5) + 1) / 2));
      var op = i === a ? 0.95 : 0.14 + 0.3 * depth;
      var col = colors[i].getStyle();
      html += '<path d="M' + x0.toFixed(1) + " " + y0.toFixed(1) + "H" + x1.toFixed(1) + "L" + tp.x.toFixed(1) + " " + tp.y.toFixed(1) + '" stroke="' + col + '" stroke-opacity="' + op.toFixed(2) + '"/>' +
        '<circle cx="' + tp.x.toFixed(1) + '" cy="' + tp.y.toFixed(1) + '" r="' + (i === a ? 6 : 3.5) + '" fill="' + col + '" fill-opacity="' + op.toFixed(2) + '"/>';
    });
    svg.innerHTML = html;
  }

  D.register("rate", {
    init: function (el) {
      root = el;
      var pal = { eng: ["#5fe0ff", "#7aa8ff", "#5ef0c8", "#a9c8ff"], game: ["#ffc96b", "#ff9f7a", "#ff8fbf", "#ffe08a"] };
      $$(".rate-col", root).forEach(function (col, ci) {
        var fam = col.dataset.family || (ci ? "game" : "eng");
        $$("li", col).forEach(function (li, k) {
          var i = lis.length;
          lis.push(li);
          side.push(ci ? 1 : -1);
          names.push(li.textContent.trim());
          ens.push(li.dataset.en || "");
          questions.push(li.dataset.q || "");
          var s0 = parseInt(li.dataset.score, 10);
          preset.push(s0 >= 1 && s0 <= 5 ? s0 : START);
          scores.push(preset[i]); shown.push(0); kick.push(0);
          if (window.THREE) colors.push(new window.THREE.Color((pal[fam] || pal.eng)[k % 4]));
          li.style.setProperty("--c", (pal[fam] || pal.eng)[k % 4]);
          li.innerHTML = '<button type="button" class="ax-name"></button><span class="ax-en"></span><span class="pips"></span>';
          li.children[0].textContent = names[i];
          li.children[1].textContent = ens[i];
          for (var n = 1; n <= 5; n++) {
            var b = document.createElement("button");
            b.type = "button"; b.className = "pip"; b.setAttribute("aria-label", names[i] + " " + n + " 分");
            b.onclick = (function (v) { return function (ev) { ev.stopPropagation(); set(i, v); }; })(n);
            li.children[2].appendChild(b);
          }
          li.children[0].onclick = function () { set(i, scores[i] >= 5 ? 1 : scores[i] + 1); };
          li.onmouseenter = function () { setHover(i, "label"); };
          li.onmouseleave = function () { setHover(-1, "label"); };
        });
      });
      N = lis.length;
      SOLID = root.dataset.solid === "star" ? "star" : "hull";
      $("#rate-reset").onclick = reset;
      if (N === 8) build();          /* the solid has exactly eight points */
      paint();
    },
    enter: function () {
      /* the points grow out of the core each time the slide opens */
      for (var i = 0; i < N; i++) shown[i] = 0;
      if (ready) K.render();
    },
    leave: function () { drag = null; hover = -1; hoverSrc = ""; },
    tick: function (dt) {
      if (!ready) return;
      t += dt;
      for (var i = 0; i < N; i++) {
        shown[i] += (scores[i] - shown[i]) * Math.min(1, dt * (4 + i * 0.3));
        kick[i] = Math.max(0, kick[i] - dt * 2.2);
      }
      var a = steering();
      if (a >= 0 && !drag) steer(a, dt);
      else if (!drag && t > holdUntil) turn(new T.Vector3(0.22, 1, 0.12).normalize(), dt * 0.24);
      if (a < 0) facing = 0;
      if (a < 0 && hover < 0 && focus >= 0 && t - focusT >= 6) { focus = -1; paint(); }
      shape();
      if (HF.length !== shownCount && active() < 0) paint();
      dust.rotation.y = t * 0.06; dust.rotation.x = Math.sin(t * 0.1) * 0.2;
      nebula.forEach(function (n) { var p = t * 0.13 + n.userData.ph; n.position.set(Math.cos(p) * 0.7, Math.sin(p * 1.3) * 0.5, -1.2); });
      orbits.forEach(function (o) { var ang = t * o.userData.speed; o.userData.bead.position.set(Math.cos(ang) * o.userData.r, Math.sin(ang) * o.userData.r, 0); });
      glint.position.set(Math.cos(t * 0.5) * 5, 2.5 + Math.sin(t * 0.37) * 2, 5);
      ballFront.material.uniforms.uTime.value = t;
      ballBack.material.uniforms.uTime.value = t;
      K.render();
      drawLines();
    },
    _state: function () {
      return { ready: ready, scores: scores.slice(), preset: preset.slice(), names: names.slice(), focus: focus, hover: hover, active: active(),
        facing: +facing.toFixed(3), q: $("#rate-q").textContent, lines: $$("#rate-lines path", root).length,
        solid: SOLID, faces: SOLID === "hull" ? HF.length : N * 3, edges: SOLID === "hull" ? hullEdges : N * 6,
        front: ready ? P.map(function (v, i) { return +tipStage(i, 1).z.toFixed(2); }) : [] };
    },
    /* for the checks: a point on axis i's pyramid in client px (frac 0 = its base, 1 = its tip), so a click can land on it */
    _tipScreen: function (i, frac) {
      var p = tipStage(i, frac === undefined ? 0.6 : frac), r = $("#rate-canvas").getBoundingClientRect();
      return { x: r.left + p.x * r.width / 1600, y: r.top + p.y * r.height / 900 };
    }
  });
})();
