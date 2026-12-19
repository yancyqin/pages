/* Teaching slide — the teacher's attention as a gravity field.
   A fine spacetime grid is dented by every body on it: "学生和作品" in the middle (the heaviest and largest),
   five teaching methods around it (different sizes, looks and masses), and a belt of small unlabelled dots
   further out (classroom moves and the other method tags from the teacher prep notes; click one to read it).
   The detail is carried by dust: tens of thousands of fine particles spiral down into the centre's well,
   ring each method, drift in the outer belt and stream along every connection.
   Kept from the earlier attention map: the curved connections with travelling pulses, the slow spin, the
   focus steps. Four heavy methods are the owner's picks; the fifth, lighter one is a suggestion. Which dot
   belongs to which method is this deck's own grouping. */
(function () {
  "use strict";
  var D = window.Deck, $ = D.$, $$ = D.$$;
  var NODES = [
    { zh: "项目式学习", en: "Project-Based Learning", w: 1.0, r: 1.55, R: 15.6, depth: 6.8, s: 3.3, color: "#ffc94d", kind: "saturn", line: "做项目的过程，就是学习本身。",
      dots: ["真实任务", "自主探究", "自己选题", "先做出初版", "交给真实的观众", "每周带回一个没弄清的问题"], named: 2 },
    { zh: "引导式发现", en: "Guided Discovery", w: 0.9, r: 1.32, R: 17.4, depth: 5.7, s: 3.0, color: "#35c8ff", kind: "moon", line: "老师先示范怎样发现问题，然后等一等。",
      dots: ["对比分析", "老师先示范怎样发现问题", "先预测，再让 AI 实现", "收起范例", "等学生主动发问"], named: 1 },
    { zh: "自我表达", en: "Self-Expression", w: 0.85, r: 1.22, R: 14.2, depth: 5.1, s: 2.8, color: "#ff4fa3", kind: "crystal", line: "作品里要有孩子自己想说的话。",
      dots: ["多元表达", "多视角讨论", "观点论证", "可以写，也可以画", "作者决定怎样讲自己的故事", "圈出想恢复的原意"], named: 3 },
    { zh: "出声思考", en: "Think-Aloud", w: 0.8, r: 1.06, R: 18.2, depth: 4.4, s: 2.6, color: "#6dea9a", kind: "voice", line: "边做边说，让想法被听见。",
      dots: ["互教互学", "换位思考", "落子时说出正在想什么", "搭档先复述，再给建议", "把原话和猜测分开记"], named: 2 },
    { zh: "形成性评价", en: "Formative Assessment", w: 0.5, r: 0.86, R: 15.0, depth: 3.1, s: 2.3, color: "#b07cff", kind: "shell", line: "每周试一试、听反馈、改一版。",
      dots: ["反思性学习", "改完再走一遍", "带着两版作品回来", "周五给另一组留一个问题", "请学生指出哪次提示太早"], named: 1 }
  ];
  var CENTRE = { r: 2.55, depth: 10.0, s: 6.4 };
  var MAXB = 40, SHEET = 34, LINK_N = 14, STREAM = 150;
  var K, T, root, ready = false, focus = -1, t = 0, group, spin = 0, wantSpin = 0;
  var planets = [], dots = [], centre, sheetU, dustU, hot = [], sel = -1, hover = -1, selLabel = null, labelCache = {};
  var bx = new Float32Array(MAXB), bz = new Float32Array(MAXB), bd = new Float32Array(MAXB), bi = new Float32Array(MAXB), nb = 0;
  var linkGeo, linkPos, linkCol, sparkGeo, sparkPos, v3, WHITE = null, TMP = null;
  var camP = { x: 0, y: 18.2, z: 42.0 }, camT = { x: 0, y: -4.6, z: 0 };

  var VS_UV = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";
  var VS_RIM = "varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); vP = position; gl_Position = projectionMatrix * mv; }";
  function orbMat(color, power) {
    return new T.ShaderMaterial({
      vertexShader: VS_RIM,
      fragmentShader: "uniform vec3 uColor; uniform float uGain; varying vec3 vN; varying vec3 vV;" +
        "void main(){ float rim = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.2); vec3 c = uColor * (0.28 + rim * 1.5) * uGain + vec3(1.0) * pow(rim, 5.0) * 0.7 * uGain; gl_FragColor = vec4(c, 1.0); }",
      uniforms: { uColor: { value: new T.Color(color) }, uGain: { value: power || 1 } }
    });
  }
  /* a banded gas giant */
  function bandMat(color) {
    return new T.ShaderMaterial({
      vertexShader: VS_RIM,
      fragmentShader: "uniform vec3 uColor; uniform float uGain; uniform float uTime; varying vec3 vN; varying vec3 vV; varying vec3 vP;" +
        "void main(){ float rim = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.0);" +
        " float b = 0.5 + 0.5 * sin(vP.y * 7.5 + sin(vP.y * 19.0 + uTime * 0.4) * 0.7 + sin(vP.x * 3.0 + uTime * 0.3) * 0.25);" +
        " vec3 c = mix(uColor * 0.32, uColor * 0.85 + vec3(0.12, 0.08, 0.0), b) * (0.55 + rim * 0.9) * uGain + vec3(1.0, 0.95, 0.8) * pow(rim, 4.0) * 0.6 * uGain; gl_FragColor = vec4(c, 1.0); }",
      uniforms: { uColor: { value: new T.Color(color) }, uGain: { value: 1 }, uTime: { value: 0 } }
    });
  }
  function beamMat(color) {
    return new T.ShaderMaterial({
      vertexShader: VS_UV, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
      fragmentShader: "uniform vec3 uColor; uniform float uTime; uniform float uOn; uniform float uW; varying vec2 vUv;" +
        "void main(){ float pk = pow(0.5 + 0.5 * sin(vUv.x * 34.0 - uTime * (3.0 + uW * 4.0)), 8.0);" +
        " float a = (0.5 + pk * 0.5) * uOn; gl_FragColor = vec4(mix(uColor, vec3(1.0), 0.25 + pk * 0.6) * a * (1.0 + pk * 1.8), a); }",
      uniforms: { uColor: { value: new T.Color(color) }, uTime: { value: 0 }, uOn: { value: 1 }, uW: { value: 1 } }
    });
  }

  /* the same height field in JS (to seat the bodies), in the sheet's vertex shader and in the dust's */
  function hAt(x, z) {
    var h = 0, i, dx, dz;
    for (i = 0; i < nb; i++) { dx = x - bx[i]; dz = z - bz[i]; h -= bd[i] / (1 + (dx * dx + dz * dz) * bi[i]); }
    return h;
  }
  var SHEET_VS =
    "uniform vec4 uB[" + MAXB + "]; uniform vec3 uC[6]; uniform int uN;" +
    "varying vec2 vXZ; varying float vH; varying vec3 vTint; varying float vW; varying float vS;" +
    "void main(){ vec3 p = position; float h = 0.0; vec3 col = vec3(0.0); float ws = 0.0; vec2 gr = vec2(0.0);" +
    " for (int i = 0; i < " + MAXB + "; i++) { if (i >= uN) break; vec2 d = p.xz - uB[i].xy; float w = uB[i].z / (1.0 + dot(d, d) * uB[i].w); h -= w; gr += d * (w * w * 2.0 * uB[i].w / max(uB[i].z, 0.001)); if (i < 6) { col += uC[i] * w; ws += w; } }" +
    " p.y = h; vXZ = p.xz; vH = h; vTint = col / max(ws, 0.001); vW = ws; vS = length(gr);" +
    " gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }";
  /* two grids, a fine one inside a coarser one, both drawn as hairlines; they fade where they would turn to moiré */
  var SHEET_FS =
    "uniform float uR[5];" +
    "varying vec2 vXZ; varying float vH; varying vec3 vTint; varying float vW; varying float vS;" +
    "float grid(vec2 p, float cell, float wd){ vec2 q = p / cell; vec2 fw = fwidth(q); vec2 g = abs(fract(q - 0.5) - 0.5) / fw; float l = 1.0 - min(min(g.x, g.y) / wd, 1.0); return l * clamp(1.0 - max(fw.x, fw.y) * 2.2, 0.0, 1.0); }" +
    "void main(){" +
    " float minor = grid(vXZ, 0.62, 0.75); float major = grid(vXZ, 2.48, 0.95);" +
    " float dep = clamp(-vH / 9.0, 0.0, 1.0); float slope = clamp(vS * 0.55, 0.0, 1.0);" +
    " float rr = length(vXZ); float orb = 0.0; float dash = step(0.5, fract(atan(vXZ.y, vXZ.x) * 28.0 / 6.2832));" +
    " for (int k = 0; k < 5; k++) { float d = abs(rr - uR[k]) / fwidth(rr); orb = max(orb, 1.0 - min(d / 0.9, 1.0)); }" +
    " float fade = smoothstep(" + SHEET.toFixed(1) + ", " + (SHEET - 10).toFixed(1) + ", rr);" +
    " vec3 steel = vec3(0.34, 0.47, 0.74);" +
    " vec3 tint = mix(steel, mix(steel, vTint, 0.6), clamp(vW * 0.5, 0.0, 1.0));" +
    " float lines = minor * (0.065 + slope * 0.26) + major * (0.19 + slope * 0.5 + dep * 0.14);" +
    " vec3 col = tint * lines + tint * (slope * slope * 0.035 + 0.006) + steel * orb * dash * 0.16;" +
    " gl_FragColor = vec4(col * fade, 1.0); }";

  /* dust: every grain rides the same height field. aP1 = body, inner radius, span, phase; aP2 = angle, spiral twist,
     inflow rate, angular speed; aP3 = seed, size */
  var DUST_VS =
    "attribute vec4 aP1; attribute vec4 aP2; attribute vec2 aP3; attribute vec3 aCol;" +
    "uniform vec4 uB[" + MAXB + "]; uniform int uN; uniform float uTime; uniform float uPR; uniform float uOn[6];" +
    "varying vec3 vCol; varying float vA;" +
    "void main(){ int b = int(aP1.x + 0.5);" +
    " float s = fract(aP1.w - uTime * aP2.z);" +
    " float r = aP1.y + pow(s, 1.4) * aP1.z;" +
    " float ang = aP2.x + aP2.y * log(r) + uTime * aP2.w;" +
    " vec2 xz = uB[b].xy + vec2(cos(ang), sin(ang)) * r;" +
    " float h = 0.0;" +
    " for (int i = 0; i < " + MAXB + "; i++) { if (i >= uN) break; vec2 d = xz - uB[i].xy; h -= uB[i].z / (1.0 + dot(d, d) * uB[i].w); }" +
    " vec4 mv = modelViewMatrix * vec4(xz.x, h + 0.05 + aP3.x * 0.11, xz.y, 1.0);" +
    " gl_Position = projectionMatrix * mv;" +
    " float fade = aP2.z > 0.0 ? smoothstep(0.0, 0.2, s) * smoothstep(1.0, 0.84, s) : 1.0;" +
    " float tw = 0.72 + 0.28 * sin(uTime * (0.8 + aP3.x * 2.2) + aP3.x * 40.0);" +
    " vA = fade * tw * uOn[b] * smoothstep(34.0, 25.0, length(xz)); vCol = aCol;" +
    " gl_PointSize = aP3.y * uPR * (46.0 / -mv.z); }";
  var DUST_FS = "varying vec3 vCol; varying float vA; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; float al = smoothstep(1.0, 0.25, d) * vA; gl_FragColor = vec4(vCol * al, al); }";

  function gauss() { return (Math.random() + Math.random() + Math.random() + Math.random() - 2) * 0.7; }

  function buildDust() {
    var p1 = [], p2 = [], p3 = [], col = [], c = new T.Color(), i, k;
    function add(body, r0, span, a, twist, rate, w, size, color, gain) {
      p1.push(body, r0, span, Math.random());
      p2.push(a, twist, rate, w);
      p3.push(Math.random(), size);
      c.set(color);
      col.push(c.r * gain, c.g * gain, c.b * gain);
    }
    var warm = new T.Color("#ffe2a8"), cool = new T.Color("#bcd2ff"), mix = new T.Color();
    /* the centre, as in the reference film: a tightly wound warm disc close in (grains whirl inwards along it),
       and two loose pale arms of dust further out */
    var gold = new T.Color("#ffc46b"), amber = new T.Color("#ff9d4a");
    for (i = 0; i < 46000; i++) {
      mix.copy(gold).lerp(Math.random() < 0.5 ? amber : warm, Math.random());
      add(0, CENTRE.r * 1.3, 4.6, gauss() * 0.9, -64, 0.011 + Math.random() * 0.004, 0.02, 0.8 + Math.pow(Math.random(), 3) * 1.3, mix, 0.5);
    }
    for (i = 0; i < 40000; i++) {
      var inArm = Math.random() < 0.7;
      var a = inArm ? Math.floor(Math.random() * 2) * 3.1416 + gauss() * 0.5 : Math.random() * 6.2832;
      mix.copy(cool).lerp(warm, Math.random() * 0.35);
      add(0, 7.6, 7.4, a, 2.4, 0.016 + Math.random() * 0.008, 0.05, 0.9 + Math.pow(Math.random(), 3) * 1.9, mix, inArm ? 0.5 : 0.3);
    }
    /* each method: three thin rings of its own colour */
    NODES.forEach(function (n, idx) {
      var base = new T.Color(n.color).lerp(new T.Color("#ffffff"), 0.45);
      for (i = 0; i < 4200 + Math.round(n.w * 2600); i++) {
        var band = Math.floor(Math.random() * 3), r0 = n.r * 1.55 + band * n.s * 0.36 + gauss() * n.s * 0.07;
        add(idx + 1, Math.max(n.r * 1.2, r0), 0, Math.random() * 6.2832, 0, 0, (0.22 + idx * 0.03) * (band === 1 ? 0.8 : 1), 0.9 + Math.pow(Math.random(), 3) * 1.8, base, 0.7);
      }
    });
    /* the outer belt: sparse dust drifting slowly past the small dots */
    for (i = 0; i < 18000; i++) {
      k = Math.random();
      add(0, 20.5 + Math.pow(k, 0.8) * 11.5, 0, Math.random() * 6.2832, 0, 0, 0.012 + Math.random() * 0.01, 0.8 + Math.pow(Math.random(), 4) * 2.0, cool, 0.42);
    }
    var n = p3.length / 2, g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute("aP1", new T.Float32BufferAttribute(p1, 4));
    g.setAttribute("aP2", new T.Float32BufferAttribute(p2, 4));
    g.setAttribute("aP3", new T.Float32BufferAttribute(p3, 2));
    g.setAttribute("aCol", new T.Float32BufferAttribute(col, 3));
    dustU = { uB: sheetU.uB, uN: sheetU.uN, uTime: { value: 0 }, uPR: { value: K.renderer.getPixelRatio() }, uOn: { value: [1, 1, 1, 1, 1, 1] } };
    var pts = new T.Points(g, new T.ShaderMaterial({ vertexShader: DUST_VS, fragmentShader: DUST_FS, uniforms: dustU, transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
    pts.frustumCulled = false;
    group.add(pts);
    return n;
  }

  function planetBody(n, g) {
    var ball, extra = [], m;
    if (n.kind === "saturn") {
      ball = new T.Mesh(new T.SphereGeometry(n.r, 48, 32), bandMat(n.color));
    } else if (n.kind === "crystal") {
      ball = new T.Mesh(new T.IcosahedronGeometry(n.r * 1.08, 0), new T.MeshStandardMaterial({ color: n.color, emissive: n.color, emissiveIntensity: 0.3, flatShading: true, roughness: 0.35, metalness: 0.1 }));
      extra.push({ type: "spin", o: ball });
    } else if (n.kind === "shell") {
      ball = new T.Mesh(new T.SphereGeometry(n.r * 0.72, 36, 24), orbMat(n.color, 1));
      m = new T.Mesh(new T.IcosahedronGeometry(n.r * 1.3, 1), new T.MeshBasicMaterial({ color: n.color, wireframe: true, transparent: true, opacity: 0.55 }));
      g.add(m);
      extra.push({ type: "spin", o: m });
    } else {
      ball = new T.Mesh(new T.SphereGeometry(n.r, 44, 30), orbMat(n.color, 1));
    }
    g.add(ball);
    if (n.kind === "moon") {
      var orbit = new T.Mesh(new T.TorusGeometry(n.r * 2.0, 0.012, 6, 96), new T.MeshBasicMaterial({ color: n.color, transparent: true, opacity: 0.45 }));
      orbit.rotation.x = Math.PI / 2 - 0.3;
      var moon = new T.Mesh(new T.SphereGeometry(n.r * 0.22, 18, 14), orbMat("#e8fbff", 1.1));
      orbit.add(moon);
      g.add(orbit);
      extra.push({ type: "moon", o: moon, r: n.r * 2.0 });
    }
    if (n.kind === "voice") {
      for (var k = 0; k < 3; k++) {
        m = new T.Mesh(new T.TorusGeometry(1, 0.012, 6, 96), new T.MeshBasicMaterial({ color: n.color, transparent: true, opacity: 0.6, blending: T.AdditiveBlending, depthWrite: false }));
        m.rotation.x = Math.PI / 2;
        g.add(m);
        extra.push({ type: "wave", o: m, ph: k / 3, r: n.r });
      }
    }
    return { ball: ball, extra: extra };
  }

  function build() {
    K = D.three($("#att-canvas"), { fov: 46, bloom: { strength: 0.36, radius: 0.45, threshold: 0.82 }, maxPR: 1.75 });
    if (!K) { D.no3d($("#att-canvas")); return; }
    T = K.T;
    var S = K.scene, i;
    v3 = new T.Vector3();
    K.camera.position.set(camP.x, camP.y, camP.z);
    K.camera.lookAt(camT.x, camT.y, camT.z);
    K.camera.setViewOffset(K.w, K.h, 0, -22, K.w, K.h);
    S.add(new T.AmbientLight(0xffffff, 1.4));
    var key = new T.DirectionalLight(0xffffff, 2.6);
    key.position.set(-14, 30, 18);
    S.add(key);

    /* slate-blue space with a soft sweep of light, as on an overcast night */
    S.add(new T.Mesh(new T.SphereGeometry(900, 32, 20), new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false,
      vertexShader: "varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: "varying vec3 vP; void main(){ vec3 d = normalize(vP); float h = d.y;" +
        " vec3 c = mix(vec3(0.0075, 0.011, 0.028), vec3(0.002, 0.003, 0.010), smoothstep(-0.35, 0.6, h));" +
        " c += vec3(0.014, 0.021, 0.042) * pow(max(dot(d, normalize(vec3(-0.55, 0.12, -0.82))), 0.0), 3.0);" +
        " gl_FragColor = vec4(c, 1.0); }"
    })));
    var sp = [];
    for (i = 0; i < 1400; i++) { var th = Math.random() * 6.283, y = Math.random() * 1.6 - 0.6, r = 400 + Math.random() * 300, s = Math.sqrt(Math.max(0, 1 - y * y * 0.3)); sp.push(r * s * Math.cos(th), r * y * 0.6, r * s * Math.sin(th)); }
    var sg = new T.BufferGeometry();
    sg.setAttribute("position", new T.Float32BufferAttribute(sp, 3));
    S.add(new T.Points(sg, new T.PointsMaterial({ map: K.dot(), color: 0x9fb2dd, size: 2.2, transparent: true, opacity: 0.4, depthWrite: false, blending: T.AdditiveBlending })));

    group = new T.Group();
    S.add(group);

    /* the sheet */
    var geo = new T.PlaneGeometry(SHEET * 2, SHEET * 2, 260, 260);
    geo.rotateX(-Math.PI / 2);
    sheetU = { uB: { value: [] }, uC: { value: [] }, uN: { value: 0 }, uR: { value: NODES.map(function (n) { return n.R; }) } };
    for (i = 0; i < MAXB; i++) sheetU.uB.value.push(new T.Vector4(0, 0, 0, 1));
    sheetU.uC.value.push(new T.Color("#ffe9b8"));
    NODES.forEach(function (n) { sheetU.uC.value.push(new T.Color(n.color)); });
    var sheet = new T.Mesh(geo, new T.ShaderMaterial({ vertexShader: SHEET_VS, fragmentShader: SHEET_FS, uniforms: sheetU, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide }));
    sheet.frustumCulled = false;
    sheet.renderOrder = -1;
    group.add(sheet);

    /* centre: the student and their work */
    centre = new T.Group();
    centre.add(new T.Mesh(new T.SphereGeometry(CENTRE.r, 56, 38), orbMat("#ffe6ad", 1.2)));
    var core = new T.Sprite(new T.SpriteMaterial({ map: K.dot(), color: 0xffd58a, transparent: true, opacity: 0.55, depthWrite: false, blending: T.AdditiveBlending }));
    core.scale.setScalar(CENTRE.r * 2.3);
    centre.add(core);
    centre.userData.rings = [0, 1, 2].map(function (n) {
      var r = new T.Mesh(new T.TorusGeometry(CENTRE.r * 1.4 + n * 0.42, 0.016, 8, 120), new T.MeshBasicMaterial({ color: 0xfff2cc, transparent: true, opacity: 0.6 - n * 0.16 }));
      centre.add(r);
      return r;
    });
    var corona = new T.Sprite(new T.SpriteMaterial({ map: K.dot(), color: 0xffe2a0, transparent: true, opacity: 0.22, depthWrite: false, blending: T.AdditiveBlending }));
    corona.scale.setScalar(CENTRE.r * 4.6);
    centre.add(corona);
    var cl = K.label("学生和作品", { px: 96, weight: 700, color: "#ffffff", bg: "rgba(6,10,26,.8)", size: 1.75, depthTest: false });
    cl.position.set(0, CENTRE.r + 3.0, 0); cl.renderOrder = 12; cl.material.color.setScalar(0.95);
    centre.add(cl);
    group.add(centre);

    /* five methods, each with its own look, plus its belt of small dots */
    NODES.forEach(function (n, k) {
      var a0 = (k / NODES.length) * Math.PI * 2 + 0.95;
      var g = new T.Group();
      var body = planetBody(n, g);
      body.ball.userData.i = k;
      var halo = new T.Sprite(new T.SpriteMaterial({ map: K.dot(), color: n.color, transparent: true, opacity: 0.16, depthWrite: false, blending: T.AdditiveBlending }));
      halo.scale.setScalar(n.r * 3.8);
      g.add(halo);
      var lab = K.label(n.zh, { px: 96, weight: 600, color: "#ffffff", glow: "rgba(0,0,0,.9)", size: 1.2 + n.w * 0.42, depthTest: false });
      lab.position.set(0, n.r + 1.5 + n.w * 0.3, 0); lab.renderOrder = 12; lab.material.color.setScalar(0.9);
      g.add(lab);
      group.add(g);
      var bm = beamMat(n.color);
      bm.uniforms.uW.value = n.w;
      var beam = new T.Mesh(new T.BufferGeometry(), bm);
      group.add(beam);
      /* a stream of grains along the connection */
      var sPos = new Float32Array(STREAM * 3), sCol = new Float32Array(STREAM * 3), sMeta = [], cc = new T.Color(n.color).lerp(new T.Color("#ffffff"), 0.4);
      for (var q = 0; q < STREAM; q++) {
        var ja = Math.random() * 6.283, jr = Math.pow(Math.random(), 1.6) * (0.16 + n.w * 0.2), br = 0.7 + Math.random() * 0.6;
        sMeta.push({ u: Math.random(), v: 0.05 + Math.random() * 0.05 + n.w * 0.03, jy: Math.cos(ja) * jr, jz: Math.sin(ja) * jr });
        sCol[q * 3] = cc.r * br; sCol[q * 3 + 1] = cc.g * br; sCol[q * 3 + 2] = cc.b * br;
      }
      var stGeo = new T.BufferGeometry();
      stGeo.setAttribute("position", new T.BufferAttribute(sPos, 3).setUsage(T.DynamicDrawUsage));
      stGeo.setAttribute("color", new T.BufferAttribute(sCol, 3));
      var stream = new T.Points(stGeo, new T.PointsMaterial({ map: K.dot(), size: 0.34, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
      stream.frustumCulled = false;
      group.add(stream);
      var p = { n: n, g: g, ball: body.ball, extra: body.extra, halo: halo, lab: lab, bm: bm, beam: beam, stream: stream, sPos: sPos, sMeta: sMeta,
        A: new T.Vector3(), M: new T.Vector3(), O: new T.Vector3(), a0: a0, a: a0, on: 1, mult: 1, by: 1e9, cy: 1e9, x: 0, z: 0, y: 0 };
      planets.push(p);
      hot.push(body.ball);
      var col = new T.Color(n.color).lerp(new T.Color("#ffffff"), 0.4);
      n.dots.forEach(function (text, j) {
        var m = n.dots.length, big = j < n.named;
        var da = ((j + 0.5) / m - 0.5) * 1.02 + (Math.sin(k * 7.3 + j * 3.1) * 0.035);
        var Rd = 23.2 + ((j * 7 + k * 3) % 5) * 1.25 + (big ? 0.3 : 0);
        var rad = big ? 0.3 : 0.21;
        var mesh = new T.Mesh(new T.SphereGeometry(rad, 20, 14), new T.MeshBasicMaterial({ color: col }));
        var glow = new T.Sprite(new T.SpriteMaterial({ map: K.dot(), color: n.color, transparent: true, opacity: 0.4, depthWrite: false, blending: T.AdditiveBlending }));
        glow.scale.setScalar(rad * 3.4);
        var ring = new T.Mesh(new T.RingGeometry(rad * 2.3, rad * 2.3 + 0.03, 48), new T.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.5, side: T.DoubleSide, depthWrite: false }));
        ring.rotation.x = -Math.PI / 2;
        mesh.add(glow, ring);
        group.add(mesh);
        dots.push({ k: k, text: text, da: da, R: Rd, rad: rad, mesh: mesh, glow: glow, ring: ring, ph: Math.random(), on: 1, x: 0, z: 0 });
      });
    });

    /* links from every dot to its method: hairlines that hug the sheet, with one spark sliding inwards */
    linkPos = new Float32Array(dots.length * (LINK_N - 1) * 6);
    linkCol = new Float32Array(dots.length * (LINK_N - 1) * 6);
    linkGeo = new T.BufferGeometry();
    linkGeo.setAttribute("position", new T.BufferAttribute(linkPos, 3).setUsage(T.DynamicDrawUsage));
    linkGeo.setAttribute("color", new T.BufferAttribute(linkCol, 3).setUsage(T.DynamicDrawUsage));
    var links = new T.LineSegments(linkGeo, new T.LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
    links.frustumCulled = false;
    group.add(links);
    sparkPos = new Float32Array(dots.length * 3);
    sparkGeo = new T.BufferGeometry();
    sparkGeo.setAttribute("position", new T.BufferAttribute(sparkPos, 3).setUsage(T.DynamicDrawUsage));
    var sparkCol = new Float32Array(dots.length * 3), tc = new T.Color();
    dots.forEach(function (d, i2) { tc.set(NODES[d.k].color).lerp(new T.Color("#ffffff"), 0.55); sparkCol[i2 * 3] = tc.r; sparkCol[i2 * 3 + 1] = tc.g; sparkCol[i2 * 3 + 2] = tc.b; });
    sparkGeo.setAttribute("color", new T.BufferAttribute(sparkCol, 3));
    var sparks = new T.Points(sparkGeo, new T.PointsMaterial({ map: K.dot(), size: 0.5, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
    sparks.frustumCulled = false;
    group.add(sparks);

    buildDust();

    var cv = $("#att-canvas");
    cv.addEventListener("click", function (e) {
      var hit = K.pick(e, hot)[0];
      if (hit) { select(-1); D.go(D.cur, hit.object.userData.i + 1); return; }
      var d = nearestDot(e);
      select(d === sel ? -1 : d);
    });
    cv.addEventListener("pointermove", function (e) {
      hover = nearestDot(e);
      cv.style.cursor = hover >= 0 || K.pick(e, hot)[0] ? "pointer" : "default";
    });
    cv.addEventListener("pointerleave", function () { hover = -1; });
    ready = true;
    layout(0);
  }

  /* which dot is nearest the pointer on screen (they are small and moving, so allow a generous radius) */
  function nearestDot(e) {
    var rect = $("#att-canvas").getBoundingClientRect(), best = -1, lim = 34 * rect.width / K.w;
    group.updateMatrixWorld();
    dots.forEach(function (d, i) {
      v3.copy(d.mesh.position);
      group.localToWorld(v3);
      v3.project(K.camera);
      if (v3.z > 1) return;
      var sx = rect.left + (v3.x * 0.5 + 0.5) * rect.width, sy = rect.top + (-v3.y * 0.5 + 0.5) * rect.height;
      var dist = Math.hypot(sx - e.clientX, sy - e.clientY);
      if (dist < lim) { lim = dist; best = i; }
    });
    return best;
  }
  function select(i) {
    if (selLabel) { selLabel.visible = false; selLabel = null; }
    sel = i;
    if (i < 0) return;
    var d = dots[i];
    if (!labelCache[i]) {
      var l = K.label(d.text, { px: 72, weight: 600, color: "#ffffff", bg: "#0e1734", size: 1.5, depthTest: false });
      l.renderOrder = 20; l.material.color.setScalar(0.95);
      group.add(l);
      labelCache[i] = l;
    }
    selLabel = labelCache[i];
    selLabel.visible = true;
    D.award("dot", "点开了一个外圈的小点");
  }

  /* place every body for this frame: angles, wells, heights, connections */
  function layout(dt) {
    var i, k, p, d, e = Math.min(1, dt * 3.2);
    nb = 0;
    bx[0] = 0; bz[0] = 0; bd[0] = CENTRE.depth; bi[0] = 1 / (CENTRE.s * CENTRE.s); nb = 1;
    for (k = 0; k < planets.length; k++) {
      p = planets[k];
      var wantM = focus < 0 ? 1 : (focus === k ? 1.38 : 0.55);
      p.mult += (wantM - p.mult) * (dt ? e : 1);
      p.a = p.a0 + Math.sin(t * 0.21 + k * 1.7) * 0.085;
      p.x = Math.cos(p.a) * p.n.R; p.z = Math.sin(p.a) * p.n.R;
      bx[nb] = p.x; bz[nb] = p.z; bd[nb] = p.n.depth * p.mult; bi[nb] = 1 / (p.n.s * p.n.s); nb++;
    }
    for (i = 0; i < dots.length; i++) {
      d = dots[i]; p = planets[d.k];
      var a = p.a + d.da;
      d.x = Math.cos(a) * d.R; d.z = Math.sin(a) * d.R;
      bx[nb] = d.x; bz[nb] = d.z; bd[nb] = d.rad * 2.0; bi[nb] = 1 / 0.9; nb++;
    }
    for (i = 0; i < nb; i++) sheetU.uB.value[i].set(bx[i], bz[i], bd[i], bi[i]);
    sheetU.uN.value = nb;

    var cy = hAt(0, 0) + CENTRE.r * 0.82;
    centre.position.set(0, cy, 0);
    for (k = 0; k < planets.length; k++) {
      p = planets[k];
      p.y = hAt(p.x, p.z) + p.n.r * 0.84;
      p.g.position.set(p.x, p.y, p.z);
      /* the connection lives in the planet's own radial plane; rebuild its thread only when an end has moved in height */
      if (Math.abs(p.y - p.by) > 0.03 || Math.abs(cy - p.cy) > 0.03) {
        p.by = p.y; p.cy = cy;
        p.A.set(p.n.R, p.y + p.n.r * 0.5, 0); p.O.set(0, cy + CENTRE.r * 0.4, 0);
        p.M.set(p.n.R * 0.5, Math.max(p.A.y, p.O.y) + 6.5 + p.n.w * 2.5, 0);
        p.beam.geometry.dispose();
        p.beam.geometry = new T.TubeGeometry(new T.QuadraticBezierCurve3(p.A, p.M, p.O), 64, 0.035 + p.n.w * 0.06, 8, false);
      }
      p.beam.rotation.y = -p.a;
      p.stream.rotation.y = -p.a;
      for (i = 0; i < STREAM; i++) {
        var sm = p.sMeta[i];
        sm.u += dt * sm.v; if (sm.u > 1) sm.u -= 1;
        var u = sm.u, w0 = (1 - u) * (1 - u), w1 = 2 * u * (1 - u), w2 = u * u, tp = Math.sin(Math.PI * u);
        p.sPos[i * 3] = w0 * p.A.x + w1 * p.M.x + w2 * p.O.x;
        p.sPos[i * 3 + 1] = w0 * p.A.y + w1 * p.M.y + w2 * p.O.y + sm.jy * tp;
        p.sPos[i * 3 + 2] = sm.jz * tp;
      }
      p.stream.geometry.attributes.position.needsUpdate = true;
    }
    var o = 0;
    for (i = 0; i < dots.length; i++) {
      d = dots[i]; p = planets[d.k];
      var dy = hAt(d.x, d.z) + d.rad + 0.1;
      d.mesh.position.set(d.x, dy, d.z);
      var want = (focus < 0 || focus === d.k) ? 1 : 0.25;
      d.on += (want - d.on) * (dt ? e : 1);
      var big = (i === sel ? 1.9 : (i === hover ? 1.6 : 1));
      d.mesh.scale.setScalar(d.mesh.scale.x + (big - d.mesh.scale.x) * (dt ? Math.min(1, dt * 10) : 1));
      d.glow.material.opacity = 0.12 + d.on * 0.3 + (i === sel ? 0.3 : 0);
      d.ring.material.opacity = (0.12 + d.on * 0.4) * (0.75 + 0.25 * Math.sin(t * 1.6 + d.ph * 6.283));
      d.mesh.material.color.set(NODES[d.k].color).lerp(WHITE, 0.4).multiplyScalar(0.35 + d.on * 0.65);
      /* the link stops at the edge of the planet */
      var ex = p.x + (d.x - p.x) * (p.n.r * 1.2 / d.R), ez = p.z + (d.z - p.z) * (p.n.r * 1.2 / d.R);
      var px = d.x, py = dy - d.rad * 0.6, pz = d.z, c0 = TMP.set(NODES[d.k].color).lerp(WHITE, 0.25), f = 0.3 * d.on;
      for (var sN = 1; sN < LINK_N; sN++) {
        var uu = sN / (LINK_N - 1), x = d.x + (ex - d.x) * uu, z = d.z + (ez - d.z) * uu, y = hAt(x, z) + 0.14;
        linkPos[o] = px; linkPos[o + 1] = py; linkPos[o + 2] = pz; linkPos[o + 3] = x; linkPos[o + 4] = y; linkPos[o + 5] = z;
        var fa = f * (0.3 + 0.7 * uu);
        linkCol[o] = c0.r * fa; linkCol[o + 1] = c0.g * fa; linkCol[o + 2] = c0.b * fa; linkCol[o + 3] = c0.r * fa; linkCol[o + 4] = c0.g * fa; linkCol[o + 5] = c0.b * fa;
        o += 6; px = x; py = y; pz = z;
      }
      var su = (t * (0.16 + d.ph * 0.08) + d.ph) % 1, sx = d.x + (ex - d.x) * su, sz = d.z + (ez - d.z) * su;
      sparkPos[i * 3] = sx; sparkPos[i * 3 + 1] = hAt(sx, sz) + 0.3; sparkPos[i * 3 + 2] = sz;
    }
    linkGeo.attributes.position.needsUpdate = true;
    linkGeo.attributes.color.needsUpdate = true;
    sparkGeo.attributes.position.needsUpdate = true;
    if (selLabel) {
      d = dots[sel];
      v3.set(d.x, d.mesh.position.y, d.z); group.localToWorld(v3);
      var sc = v3.distanceTo(K.camera.position) * 0.034;
      selLabel.scale.set(sc * selLabel.userData.aspect, sc, 1);
      selLabel.position.set(d.x, d.mesh.position.y + d.rad + sc * 0.8, d.z);
    }
  }

  function show(step) {
    focus = step - 1;
    var n = focus >= 0 ? NODES[focus] : null;
    var note = $("#att-note");
    note.textContent = n ? n.line : "";
    note.style.setProperty("--c", n ? n.color : "#ffffff");
    note.classList.remove("on");
    $$("#att-chips button", root).forEach(function (b, k) { b.classList.toggle("on", k === focus); });
    if (ready && n) {
      var want = planets[focus].a0 - 0.98;
      while (want - wantSpin > Math.PI) want -= Math.PI * 2;
      while (want - wantSpin < -Math.PI) want += Math.PI * 2;
      wantSpin = want;
    }
    if (step === 4) D.award("attention", "看完了四个最重的方法");
  }

  D.register("teaching", {
    steps: 6,
    init: function (el) {
      root = el;
      $("#att-chips").innerHTML = NODES.map(function (n) {
        return '<button type="button" style="--c:' + n.color + ";--w:" + Math.round(n.w * 100) + '%"><span>' + n.zh + "</span><i></i></button>";
      }).join("");
      $$("#att-chips button", root).forEach(function (b, k) { b.onclick = function () { D.go(D.cur, k + 1); }; });
      if (window.THREE) { WHITE = new window.THREE.Color("#ffffff"); TMP = new window.THREE.Color(); }
      build();
    },
    setStep: function (i) { show(i); },
    leave: function () { if (ready) select(-1); },
    tick: function (dt) {
      if (!ready) return;
      t += dt;
      /* the whole system turns slowly; it holds still while a dot is open or under the pointer */
      if (focus < 0 && sel < 0 && hover < 0) wantSpin += dt * 0.085;
      spin += (wantSpin - spin) * Math.min(1, dt * 2.2);
      group.rotation.y = spin;
      layout(dt);
      dustU.uTime.value = t;
      planets.forEach(function (o, k) {
        var want = focus < 0 ? 1 : (focus === k ? 1.3 : 0.22);
        o.on += (want - o.on) * Math.min(1, dt * 4);
        o.g.scale.setScalar(0.8 + Math.min(1.3, o.on) * 0.3);
        var u = o.ball.material.uniforms;
        if (u) { u.uGain.value = 0.25 + o.on * 0.8; if (u.uTime) u.uTime.value = t; } else o.ball.material.emissiveIntensity = 0.08 + o.on * 0.3;
        o.ball.rotation.y = t * (0.25 + k * 0.06);
        o.bm.uniforms.uOn.value = o.on; o.bm.uniforms.uTime.value = t;
        o.stream.material.opacity = Math.min(1, 0.15 + o.on * 0.75);
        o.halo.material.opacity = 0.05 + o.on * 0.12;
        o.lab.material.opacity = 0.22 + Math.min(1, o.on) * 0.78;
        dustU.uOn.value[k + 1] = 0.3 + Math.min(1.3, o.on) * 0.7;
        o.extra.forEach(function (x) {
          if (x.type === "spin") { x.o.rotation.x = t * 0.4; x.o.rotation.z = t * 0.27; }
          else if (x.type === "moon") { var ma = t * 1.1; x.o.position.set(Math.cos(ma) * x.r, Math.sin(ma) * x.r, 0); }
          else if (x.type === "wave") { var f = (t * 0.42 + x.ph) % 1; x.o.scale.setScalar(x.r * (1.15 + f * 2.4)); x.o.material.opacity = (1 - f) * 0.6 * Math.min(1, o.on); }
        });
      });
      centre.userData.rings.forEach(function (r, k) { r.rotation.set(t * (0.5 + k * 0.2) + k, t * (0.3 + k * 0.15), k * 1.1); });

      /* a slow push-in towards the method in focus */
      var wantP = focus < 0 ? { x: 0, y: 18.2, z: 42.0 } : { x: 3.4, y: 14.5, z: 38.0 }, wantT = focus < 0 ? { x: 0, y: -4.6, z: 0 } : { x: 4.6, y: -7.2, z: 7.5 }, ce = Math.min(1, dt * 1.6);
      camP.x += (wantP.x - camP.x) * ce; camP.y += (wantP.y - camP.y) * ce; camP.z += (wantP.z - camP.z) * ce;
      camT.x += (wantT.x - camT.x) * ce; camT.y += (wantT.y - camT.y) * ce; camT.z += (wantT.z - camT.z) * ce;
      K.camera.position.set(camP.x + Math.sin(t * 0.11) * 0.5, camP.y + Math.sin(t * 0.17) * 0.25, camP.z);
      K.camera.lookAt(camT.x, camT.y, camT.z);

      /* the one small line for the method in focus sits beside its planet, once the view has settled */
      var note = $("#att-note");
      if (focus >= 0) {
        var p = planets[focus];
        K.camera.updateMatrixWorld();
        group.updateMatrixWorld();
        v3.set(p.x, p.y - p.n.r * 1.1, p.z); group.localToWorld(v3); v3.project(K.camera);
        note.style.left = Math.round((v3.x * 0.5 + 0.5) * K.w) + "px";
        note.style.top = Math.round((-v3.y * 0.5 + 0.5) * K.h + 46) + "px";
        if (Math.abs(wantSpin - spin) < 0.05) note.classList.add("on");
      }
      K.render();
    },
    _state: function () { return { focus: focus, sel: sel, text: sel >= 0 ? dots[sel].text : null, dots: dots.length, bodies: nb, note: $("#att-note").textContent }; },
    _dotScreen: function (i) {
      var rect = $("#att-canvas").getBoundingClientRect();
      group.updateMatrixWorld();
      v3.copy(dots[i].mesh.position); group.localToWorld(v3); v3.project(K.camera);
      return { x: rect.left + (v3.x * 0.5 + 0.5) * rect.width, y: rect.top + (-v3.y * 0.5 + 0.5) * rect.height };
    }
  });
})();
