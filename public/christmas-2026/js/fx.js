/* 背景特效：红色底、发光十字架、三种粒子（雪 / 金尘 / 星光）。
   一张铺满窗口的 WebGL 画布，全部用代码画，不加载图片，所以双击 index.html 就能用。
   十字架和配色三种风格完全一样，只换粒子。 */
(function () {
  "use strict";
  var FX = (window.FX = { ok: false, mode: 0, level: 1 });

  var MODES = [
    { key: "snow", name: "雪", color: [1.0, 0.97, 0.96], count: 6500 },
    { key: "gold", name: "金尘", color: [1.0, 0.74, 0.36], count: 5200 },
    { key: "star", name: "星光", color: [1.0, 0.93, 0.86], count: 3000 }
  ];
  FX.MODES = MODES;
  var MAXP = 6500;      // 粒子上限
  var CRYSTALS = 44;    // 雪风格里带花纹的大雪花

  var canvas, gl, bg, pt, quad, seeds, atlas;
  var t = 0;
  var stage = { x: 0, y: 0, s: 1 };               // 舞台在画布里的位置（画布像素）
  var cur = { x: 800, y: 400, h: 460, glow: 1, calm: 0 };
  var tgt = { x: 800, y: 400, h: 460, glow: 1, calm: 0 };
  var pulse = 0, fade = 1, pendingMode = -1, dirty = true, rate = 6.5;

  var VS_BG = "attribute vec2 aPos; void main(){ gl_Position = vec4(aPos, 0.0, 1.0); }";

  var FS_BG = [
    "precision highp float;",
    "uniform vec2 uRes; uniform vec3 uStage; uniform float uT;",
    "uniform vec4 uCross; uniform float uCalm; uniform float uFx; uniform float uPulse;",
    "float hash11(float n){ return fract(sin(n*127.1)*43758.5453); }",
    "float hash12(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)))*43758.5453); }",
    "vec2 hash22(vec2 p){ return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))))*43758.5453); }",
    "float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);",
    "  return mix(mix(hash12(i), hash12(i+vec2(1.0,0.0)), f.x), mix(hash12(i+vec2(0.0,1.0)), hash12(i+vec2(1.0,1.0)), f.x), f.y); }",
    /* 沿角度的噪声，绕一圈正好接上 */
    "float ang(float u, float k, float seed){ float x = fract(u)*k; float i = floor(x), f = fract(x); f = f*f*(3.0-2.0*f);",
    "  return mix(hash11(mod(i, k)+seed), hash11(mod(i+1.0, k)+seed), f); }",
    "float sdBox(vec2 q, vec2 b){ vec2 d = abs(q)-b; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0); }",
    /* 一层慢慢飘的虚化光斑 */
    "float bokeh(vec2 p, float cell, float seed, float drift){",
    "  vec2 g = p/cell; g.y += drift; vec2 id = floor(g), f = fract(g); float sum = 0.0;",
    "  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {",
    "    vec2 o = vec2(float(i), float(j)); vec2 h = hash22(id + o + seed);",
    "    float k = hash12(id + o + seed*1.7 + 3.1);",
    "    float rad = mix(0.16, 0.46, h.x*h.y + 0.25*k);",
    "    float d = length(f - o - 0.5 - (h - 0.5)*0.8);",
    "    float disc = smoothstep(rad, rad*0.86, d);",
    "    float rim = smoothstep(rad*0.62, rad*0.95, d)*disc;",
    "    float tw = 0.65 + 0.35*sin(uT*(0.12 + 0.2*k) + k*40.0);",
    "    sum += (disc*0.55 + rim*0.45)*k*k*tw; }",
    "  return sum; }",
    "void main(){",
    "  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);",
    "  vec2 p = (px - uStage.xy)/uStage.z;",                       // 舞台坐标：1600 x 900，y 向下
    "  vec2 c = (p - vec2(800.0, 450.0))/900.0;",
    "  float r = length(c*vec2(0.82, 1.12));",
    /* 红色底：中间亮，四周沉下去 */
    "  vec3 col = mix(vec3(0.60, 0.035, 0.055), vec3(0.36, 0.016, 0.03), smoothstep(0.0, 0.62, r));",
    "  col = mix(col, vec3(0.10, 0.004, 0.012), smoothstep(0.5, 1.22, r));",
    "  col *= mix(1.1, 0.8, smoothstep(0.0, 900.0, p.y));",
    "  col *= 0.9 + 0.2*vnoise(p/380.0 + vec2(uT*0.012, -uT*0.008));",
    /* 光斑：歌词页减到一半以下 */
    "  float amt = uFx*mix(1.0, 0.42, uCalm);",
    "  float b = bokeh(p, 250.0, 11.0, uT*0.006) + 0.7*bokeh(p + 400.0, 140.0, 47.0, uT*0.011);",
    "  col += vec3(0.95, 0.12, 0.11)*b*0.17*amt;",
    /* 十字架 */
    "  float H = uCross.z; vec2 q = p - uCross.xy; float w = H*0.115;",
    "  vec2 J = vec2(0.0, -0.2*H);",
    "  float d = min(sdBox(q, vec2(w*0.5, H*0.5)), sdBox(q - J, vec2(H*0.31, w*0.5))) - H*0.006;",
    "  float aa = 1.2/uStage.z;",
    "  float core = smoothstep(aa, -aa, d);",
    "  float od = max(d, 0.0);",
    "  float glow = uCross.w*(1.0 + 0.05*sin(uT*0.8) + uPulse);",
    "  vec3 halo = vec3(1.0, 0.93, 0.9)*exp(-od/(H*0.022))*0.8",
    "            + vec3(1.0, 0.42, 0.38)*exp(-od/(H*0.13))*0.5",
    "            + vec3(0.85, 0.10, 0.10)*exp(-od/(H*0.5))*0.42;",
    /* 细光线：从横竖交点散开，很慢地转 */
    "  vec2 v = q - J; float rr = length(v)/H; float u = atan(v.y, v.x)/6.2831853;",
    "  float rays = ang(u + uT*0.0035, 96.0, 1.0)*ang(u - uT*0.0022, 37.0, 9.0);",
    "  rays = pow(rays, 1.6) + 0.35*ang(u + uT*0.0012, 14.0, 5.0);",
    "  float fall = exp(-rr*1.7)*smoothstep(0.02, 0.3, rr)*smoothstep(0.0, H*0.09, od);",
    "  vec3 beam = vec3(1.0, 0.74, 0.68)*rays*fall*0.5*mix(0.35, 1.0, uFx);",
    /* 横竖两道长光 */
    "  float fl = exp(-abs(v.y)/(H*0.008))*exp(-abs(v.x)/(H*0.62)) + exp(-abs(v.x)/(H*0.008))*exp(-abs(v.y)/(H*0.7));",
    "  beam += vec3(1.0, 0.85, 0.8)*fl*0.16*smoothstep(0.0, H*0.05, od);",
    "  col += (halo + beam)*glow;",
    "  col = mix(col, vec3(1.0, 0.985, 0.97), core*clamp(0.55 + 0.45*uCross.w, 0.0, 1.0));",
    "  col *= 1.0 - 0.5*smoothstep(0.55, 1.25, r);",
    "  col += (fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5)/255.0;",   // 抖动，免得渐变出现色带
    "  gl_FragColor = vec4(col, 1.0); }"
  ].join("\n");

  var VS_PT = [
    "attribute vec4 aSeed; attribute float aIdx;",
    "uniform vec2 uRes; uniform vec3 uStage; uniform float uT; uniform float uMode;",
    "uniform float uDensity; uniform float uAlpha; uniform float uCrystals;",
    "varying float vA; varying float vKind; varying float vRot; varying float vCell;",
    "void main(){",
    "  vec2 area = uRes/uStage.z + 120.0;",                       // 画布能看到的范围（舞台像素），四边多留 60
    "  vec2 org = -uStage.xy/uStage.z - 60.0;",
    "  float depth = aSeed.z; float k = aSeed.w; vec2 pos; float size; float a;",
    "  vKind = 0.0; vRot = 0.0; vCell = 0.0;",
    "  if (uMode < 0.5) {",                                         // 雪：往下落，近大远小
    "    float big = step(aIdx, uCrystals - 0.5);",
    "    float sp = mix(12.0, 62.0, depth*depth)*mix(1.0, 0.55, big);",
    "    float y = fract(aSeed.y + uT*sp/area.y);",
    "    float sway = sin(uT*(0.22 + k*0.45) + aSeed.x*40.0)*mix(5.0, 24.0, depth);",
    "    float x = fract(aSeed.x + uT*0.0035*(0.4 + depth));",
    "    pos = org + vec2(x*area.x + sway, y*area.y);",
    "    size = mix(mix(1.2, 4.8, pow(depth, 3.0)), mix(12.0, 30.0, depth), big);",
    "    a = mix(mix(0.22, 0.9, depth), mix(0.3, 0.62, depth), big);",
    "    vKind = big; vRot = uT*(k - 0.5)*0.5 + k*6.0; vCell = floor(k*3.999);",
    "  } else if (uMode < 1.5) {",                                  // 金尘：往上升，一闪一闪
    "    float sp = mix(5.0, 26.0, depth);",
    "    float y = 1.0 - fract(aSeed.y + uT*sp/area.y);",
    "    float sway = sin(uT*(0.18 + k*0.3) + aSeed.x*52.0)*mix(8.0, 30.0, depth);",
    "    pos = org + vec2(aSeed.x*area.x + sway, y*area.y);",
    "    float tw = pow(0.5 + 0.5*sin(uT*(0.7 + k*2.0) + aSeed.x*90.0), 3.0);",
    "    size = mix(1.2, 4.4, pow(depth, 3.0));",
    "    a = mix(0.16, 1.0, tw)*mix(0.36, 1.0, depth);",
    "  } else {",                                                   // 星光：不动，只闪
    "    pos = org + vec2(aSeed.x, aSeed.y)*area + vec2(uT*0.6*(0.3 + depth), 0.0);",
    "    pos.x = org.x + mod(pos.x - org.x, area.x);",
    "    float tw = 0.5 + 0.5*sin(uT*(0.4 + k*1.6) + aSeed.y*70.0);",
    "    float big = step(0.972, depth);",
    "    size = mix(mix(1.0, 2.6, pow(depth, 4.0)), 15.0, big);",
    "    a = mix(0.25, 1.0, tw*tw)*mix(0.35, 1.0, depth);",
    "    vKind = big*2.0;",
    "  }",
    "  float show = step(fract(aSeed.x*91.7 + aSeed.y*13.3 + k*7.1), uDensity);",
    "  float sz = size*uStage.z;",
    "  vA = a*uAlpha*show*min(1.0, sz*sz);",                        // 小于一个像素的点按面积变淡
    "  vec2 cp = pos*uStage.z + uStage.xy;",
    "  gl_Position = vec4(cp.x/uRes.x*2.0 - 1.0, 1.0 - cp.y/uRes.y*2.0, 0.0, 1.0);",
    "  gl_PointSize = max(sz, 1.0)*show; }"
  ].join("\n");

  var FS_PT = [
    "precision mediump float;",
    "uniform vec3 uColor; uniform sampler2D uAtlas;",
    "varying float vA; varying float vKind; varying float vRot; varying float vCell;",
    "void main(){",
    "  vec2 pc = gl_PointCoord - 0.5; float d = length(pc)*2.0; float m;",
    "  if (vKind > 1.5) {",                                          // 亮星：四角星芒
    "    m = smoothstep(1.0, 0.0, d)*(exp(-abs(pc.x)*26.0) + exp(-abs(pc.y)*26.0))*0.8 + smoothstep(0.24, 0.0, d);",
    "  } else if (vKind > 0.5) {",                                   // 带花纹的雪花，从贴图里取
    "    float cs = cos(vRot), sn = sin(vRot); vec2 r = vec2(pc.x*cs - pc.y*sn, pc.x*sn + pc.y*cs) + 0.5;",
    "    vec2 cell = vec2(mod(vCell, 2.0), floor(vCell/2.0));",
    "    m = texture2D(uAtlas, (clamp(r, 0.0, 1.0) + cell)*0.5).r;",
    "  } else { m = smoothstep(1.0, 0.25, d); }",
    "  gl_FragColor = vec4(uColor*m*vA, 1.0); }"
  ].join("\n");

  function compile(type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  function program(vs, fs, attribs, names) {
    var p = gl.createProgram();
    gl.attachShader(p, compile(gl.VERTEX_SHADER, vs));
    gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
    attribs.forEach(function (n, i) { gl.bindAttribLocation(p, i, n); });   // 位置固定成 0、1，画的时候直接用
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    var o = { p: p, u: {} };
    names.forEach(function (n) { o.u[n] = gl.getUniformLocation(p, n); });
    return o;
  }

  /* 四种六角雪花，画在一张 512 的贴图上（2 x 2） */
  function snowflakes() {
    var S = 256, cv = document.createElement("canvas");
    cv.width = cv.height = S * 2;
    var c = cv.getContext("2d");
    c.fillStyle = "#000";
    c.fillRect(0, 0, S * 2, S * 2);
    c.strokeStyle = "#fff";
    c.lineCap = "round";
    var rnd = (function (s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; })(20261224);
    for (var n = 0; n < 4; n++) {
      var cx = (n % 2) * S + S / 2, cy = Math.floor(n / 2) * S + S / 2, R = S * 0.44;
      var twigs = [];
      for (var k = 0; k < 3 + (n % 2); k++) twigs.push({ at: 0.28 + 0.2 * k + rnd() * 0.08, len: 0.34 - k * 0.07 + rnd() * 0.06, a: 0.9 + rnd() * 0.35 });
      for (var arm = 0; arm < 6; arm++) {
        c.save();
        c.translate(cx, cy);
        c.rotate(arm * Math.PI / 3);
        c.lineWidth = 5;
        c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -R); c.stroke();
        c.lineWidth = 3.4;
        twigs.forEach(function (tw) {
          for (var sgn = -1; sgn <= 1; sgn += 2) {
            c.beginPath();
            c.moveTo(0, -R * tw.at);
            c.lineTo(sgn * Math.sin(tw.a) * R * tw.len, -R * tw.at - Math.cos(tw.a) * R * tw.len);
            c.stroke();
          }
        });
        c.restore();
      }
      c.lineWidth = 3;
      c.beginPath();
      for (var h = 0; h <= 6; h++) { var an = h * Math.PI / 3 + Math.PI / 6, rr = R * (0.13 + 0.05 * n); c[h ? "lineTo" : "moveTo"](cx + Math.cos(an) * rr, cy + Math.sin(an) * rr); }
      c.stroke();
    }
    var tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return tex;
  }

  FX.init = function (cv) {
    canvas = cv;
    try {
      gl = canvas.getContext("webgl", { alpha: false, antialias: false, powerPreference: "high-performance" });
      if (!gl) return false;
      bg = program(VS_BG, FS_BG, ["aPos"], ["uRes", "uStage", "uT", "uCross", "uCalm", "uFx", "uPulse"]);
      pt = program(VS_PT, FS_PT, ["aSeed", "aIdx"], ["uRes", "uStage", "uT", "uMode", "uDensity", "uAlpha", "uCrystals", "uColor", "uAtlas"]);
      quad = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, quad);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      var data = new Float32Array(MAXP * 5), s = 1234567;
      var rnd = function () { s = (s * 16807) % 2147483647; return s / 2147483647; };
      for (var i = 0; i < MAXP; i++) { data[i * 5] = rnd(); data[i * 5 + 1] = rnd(); data[i * 5 + 2] = rnd(); data[i * 5 + 3] = rnd(); data[i * 5 + 4] = i; }
      seeds = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, seeds);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      atlas = snowflakes();
      canvas.addEventListener("webglcontextlost", function (e) { e.preventDefault(); FX.ok = false; document.documentElement.classList.add("no-gl"); });
      FX.ok = true;
    } catch (e) {
      if (window.console) console.warn("特效画布没有启动，改用静态背景：" + e.message);
      FX.ok = false;
    }
    return FX.ok;
  };

  /* 舞台在窗口里的位置（CSS 像素）和缩放 */
  FX.layout = function (x, y, scale) {
    if (!FX.ok) return;
    var w = window.innerWidth, h = window.innerHeight;
    var dpr = Math.min(window.devicePixelRatio || 1, 2, 2560 / Math.max(w, 1));   // 画布最宽 2560，旧电脑也跑得动
    canvas.width = Math.max(1, Math.round(w * dpr));
    canvas.height = Math.max(1, Math.round(h * dpr));
    stage.x = x * dpr; stage.y = y * dpr; stage.s = scale * dpr;
    gl.viewport(0, 0, canvas.width, canvas.height);
    dirty = true;
  };

  /* 这一页的十字架位置（舞台坐标）、高度、亮度，以及是不是歌词页（calm = 1） */
  FX.scene = function (s, snap) {
    /* 从标题页翻到歌词页：十字架快速收到顶上，歌词淡入时它已经让开了 */
    rate = s.calm >= 1 && cur.calm < 0.5 ? 17 : 6.5;
    tgt.x = s.x; tgt.y = s.y; tgt.h = s.h; tgt.glow = s.glow; tgt.calm = s.calm;
    if (snap) { cur.x = s.x; cur.y = s.y; cur.h = s.h; cur.glow = s.glow; cur.calm = s.calm; }
    dirty = true;
  };
  FX.pulse = function (v) { pulse = Math.max(pulse, v == null ? 0.16 : v); };
  FX.setMode = function (m, snap) {
    m = ((m % MODES.length) + MODES.length) % MODES.length;
    if (snap || !FX.ok) { FX.mode = m; fade = 1; pendingMode = -1; } else if (m !== FX.mode) pendingMode = m;
    dirty = true;
  };
  FX.setLevel = function (l) { FX.level = l; dirty = true; };

  function ease(a, b, k) { return a + (b - a) * k; }

  FX.tick = function (dt) {
    if (!FX.ok) return;
    if (FX.level === 0 && !dirty && pendingMode < 0) return;        // 关掉特效后只在变化时重画
    if (FX.level > 0) t += dt;
    var k = 1 - Math.exp(-dt * rate);
    var moving = Math.abs(cur.x - tgt.x) + Math.abs(cur.y - tgt.y) + Math.abs(cur.h - tgt.h) > 0.5 || Math.abs(cur.calm - tgt.calm) > 0.01 || Math.abs(cur.glow - tgt.glow) > 0.01;
    cur.x = ease(cur.x, tgt.x, k); cur.y = ease(cur.y, tgt.y, k); cur.h = ease(cur.h, tgt.h, k);
    cur.glow = ease(cur.glow, tgt.glow, k); cur.calm = ease(cur.calm, tgt.calm, k);
    pulse *= Math.exp(-dt * 3.2);
    if (pendingMode >= 0) {                                         // 换风格：旧粒子淡出，新粒子淡入
      fade -= dt * 3.5;
      if (fade <= 0) { fade = 0; FX.mode = pendingMode; pendingMode = -1; }
    } else if (fade < 1) fade = Math.min(1, fade + dt * 2.2);
    render();
    dirty = moving || pendingMode >= 0 || fade < 1;
  };

  function render() {
    var lv = FX.level, m = MODES[FX.mode];
    gl.disable(gl.BLEND);
    gl.useProgram(bg.p);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.disableVertexAttribArray(1);
    gl.uniform2f(bg.u.uRes, canvas.width, canvas.height);
    gl.uniform3f(bg.u.uStage, stage.x, stage.y, stage.s);
    gl.uniform1f(bg.u.uT, t);
    gl.uniform4f(bg.u.uCross, cur.x, cur.y, cur.h, cur.glow);
    gl.uniform1f(bg.u.uCalm, cur.calm);
    gl.uniform1f(bg.u.uFx, lv === 0 ? 0.6 : lv);
    gl.uniform1f(bg.u.uPulse, pulse);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (lv === 0) return;

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.useProgram(pt.p);
    gl.bindBuffer(gl.ARRAY_BUFFER, seeds);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 20, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 20, 16);
    gl.uniform2f(pt.u.uRes, canvas.width, canvas.height);
    gl.uniform3f(pt.u.uStage, stage.x, stage.y, stage.s);
    gl.uniform1f(pt.u.uT, t);
    gl.uniform1f(pt.u.uMode, FX.mode);
    /* 歌词页：粒子少到三分之一，也更暗 */
    gl.uniform1f(pt.u.uDensity, lv * (1 - 0.66 * cur.calm));
    gl.uniform1f(pt.u.uAlpha, fade * (1 - 0.4 * cur.calm) * (0.55 + 0.45 * lv));
    gl.uniform1f(pt.u.uCrystals, CRYSTALS);
    gl.uniform3f(pt.u.uColor, m.color[0], m.color[1], m.color[2]);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, atlas);
    gl.uniform1i(pt.u.uAtlas, 0);
    gl.drawArrays(gl.POINTS, 0, m.count);
  }
  FX.time = function () { return t; };
})();
