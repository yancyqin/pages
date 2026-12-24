/* 背景特效：红色底、发光十字架、三种粒子（雪 / 金尘 / 星光）。
   两张铺满窗口的 WebGL 画布，一张在文字后面（#fx），一张透明的在文字前面（#fx-front）。
   全部用代码画，不加载图片，所以双击 index.html 就能用。
   十字架和配色三种风格完全一样，只换粒子。三种粒子都以十字架为中心：
     雪    一阵阵的风吹着雪往下落；从小雪点到带花纹的六角雪花，大小平稳过渡，雪花会立体翻转
     金尘  两条金色的光带从两边流到十字架脚下，散开往上升；歌词页上贴着左右两边升起，像镶了一道边；
           另有翻转反光的金箔和柔和的光斑
     星光  整片夜空绕着十字架慢慢转，留下星轨；一条银河、带星芒的亮星，隔几秒有一颗流星
   雪和金尘大多在文字前面飘；星星时而在字后、时而在字前，像从字里穿过去（每种粒子在哪一层：着色器里的 split）。
   翻页时一圈光从十字架散开，扫到的粒子亮一下。有文字的地方粒子自动变少变暗，四周照常。
   分两层画：小粒子用点（VS_PT），大图案用方片（VS_SP；点太大时显卡会截断，出了画面边缘还会整个消失）。 */
(function () {
  "use strict";
  var FX = (window.FX = { ok: false, mode: 0, level: 1 });

  /* count：小粒子个数；big：大图案个数 */
  var MODES = [
    { key: "snow", name: "雪", color: [1.0, 0.97, 0.96], count: 6500, big: 150 },
    { key: "gold", name: "金尘", color: [1.0, 0.74, 0.36], count: 12000, big: 204 },
    { key: "star", name: "星光", color: [1.0, 0.93, 0.86], count: 17500, big: 560 }
  ];
  FX.MODES = MODES;
  var MAXP = 17500, MAXB = 560;     // 小粒子、大图案的上限

  var canvas, gl, bg, quad, layers = [];          // gl：正在画的那张画布；layers：后面一层、前面一层各自的程序和数据
  var t = 0;
  var stage = { x: 0, y: 0, s: 1 };               // 舞台在画布里的位置（画布像素）
  /* hush：文字那一块要让开多少（0 不让，1 全让）；tx ty tw th：文字那一块的中心和半宽半高 */
  var cur = { x: 800, y: 400, h: 460, glow: 1, calm: 0, hush: 0, tx: 800, ty: 450, tw: 400, th: 200 };
  var tgt = { x: 800, y: 400, h: 460, glow: 1, calm: 0, hush: 0, tx: 800, ty: 450, tw: 400, th: 200 };
  var KEYS = Object.keys(cur);
  var pulse = 0, fade = 1, pendingMode = -1, dirty = true, rate = 6.5;
  var flow = [];                                  // 金色光带这一帧的走向
  var wave = { r: 0, a: 0 };                      // 翻页时从十字架散开的一圈光：半径、强度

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

  /* 两层粒子共用：文字让位、翻页的光圈、十字架照亮附近、风 */
  var COMMON = [
    "precision highp float;",
    "uniform vec2 uRes; uniform vec3 uStage; uniform float uT; uniform float uMode;",
    "uniform float uDensity; uniform float uAlpha; uniform vec4 uText; uniform float uHush;",
    "uniform float uFront;",                                       // 0 画后面那层，1 画前面那层，-1 只有一层（都画）
    "float split(float f){ return uFront < -0.5 ? 1.0 : mix(1.0 - f, f, uFront); }",   // f：在文字前面的程度，两层加起来不变
    "uniform vec2 uWave; uniform vec3 uJoint;",                    // uJoint：横竖交点 x y，十字架高度
    "uniform vec2 uPath[8]; uniform vec3 uBand;",                  // 金色光带：左右各四个控制点；粒子数、宽度、走完这条线占全程的多少
    "float h1(float n){ n = fract(n*0.1031 + 0.137); n *= n + 33.33; n *= n + n; return fract(n); }",   // 不用 sin：编号大了精度不够，会排成一条条线
    /* 文字那一块里是 inner，外面是 1，中间慢慢过渡 */
    "float room(vec2 p, float inner){ vec2 d = abs(p - uText.xy) - uText.zw;",
    "  float s = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);",
    "  return mix(1.0, inner, uHush*(1.0 - smoothstep(-10.0, 80.0, s))); }",
    "float ring(vec2 p){ float x = (length(p - uJoint.xy) - uWave.x)/120.0; return uWave.y*exp(-x*x); }",
    "float lit(vec2 p){ return exp(-length(p - uJoint.xy)/(uJoint.z*0.8)); }",
    "float gust(){ return 150.0*sin(uT*0.13) + 70.0*sin(uT*0.31 + 1.3); }",   // 风吹出去的距离（舞台像素）
    /* 光带中线上的一点（xy）和它的垂直方向（zw）。side：0 左 1 右；s：0 起点 1 十字架 */
    "vec4 band(float side, float s){ vec2 A = uPath[0], B = uPath[1], C = uPath[2], D = uPath[3]; float r = 1.0 - s;",
    "  if (side > 0.5) { A = uPath[4]; B = uPath[5]; C = uPath[6]; D = uPath[7]; }",
    "  vec2 v = normalize(r*r*(B - A) + 2.0*r*s*(C - B) + s*s*(D - C) + 0.001);",
    "  return vec4(r*r*r*A + 3.0*r*r*s*B + 3.0*r*s*s*C + s*s*s*D, -v.y, v.x); }",
    "mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }",
    /* 夜空：半径 R 的圆盘，绕十字架转一圈约九分钟。x：离中心的远近，y：方向 */
    "float sky(vec2 p){ return 1.0 - 0.72*(1.0 - uHush*uHush)*smoothstep(690.0, 850.0, p.y); }",   // 标题页下面是地面，星星少一些
    "float weave(float n){ return smoothstep(-0.3, 0.3, sin(uT*0.24 + n*6.2831853)); }",   // 星星在字前字后来回，约 26 秒一个来回
    "float skyR(){ return length(uRes/uStage.z)*1.02; }",
    "float turn(){ return 2.2 - uT*0.0118; }",
    /* 银河：转动的夜空里一条斜带。u 沿着带子，g 横着（-1..1，中间密） */
    "vec2 river(float u, float g, float w){ return rot(turn())*vec2((u*2.0 - 1.0)*skyR(), 150.0 + g*w); }",
    "vec4 clip(vec2 p){ vec2 c = p*uStage.z + uStage.xy; return vec4(c.x/uRes.x*2.0 - 1.0, 1.0 - c.y/uRes.y*2.0, 0.0, 1.0); }"
  ].join("\n");

  var VS_PT = [
    COMMON,
    "attribute vec4 aSeed; attribute float aIdx;",
    "uniform vec3 uColor;",
    "varying vec4 vC; varying float vKind;",
    "void main(){",
    "  vec2 area = uRes/uStage.z + 120.0;",                       // 画布能看到的范围（舞台像素），四边多留 60
    "  vec2 org = -uStage.xy/uStage.z - 60.0;",
    "  float depth = aSeed.z; float k = aSeed.w; vec2 pos; float size; float a; float thin = 0.34; float dim = 0.6; float f = 1.0;",
    "  vec3 col = uColor; vKind = 0.0;",
    "  if (uMode < 0.5) {",                                         // 雪：往下落，近大远小，跟着风走
    "    float sp = mix(12.0, 62.0, depth*depth);",
    "    float y = fract(aSeed.y + uT*sp/area.y);",
    "    float sway = sin(uT*(0.22 + k*0.45) + aSeed.x*40.0)*mix(5.0, 24.0, depth);",
    "    float x = fract(aSeed.x + uT*0.0035*(0.4 + depth) + gust()*(0.25 + depth)/area.x);",
    "    pos = org + vec2(x*area.x + sway, y*area.y);",
    "    size = mix(1.3, 6.0, pow(depth, 3.0));",
    "    a = mix(0.24, 0.95, depth);",
    "    f = step(0.3, depth);",
    "  } else if (uMode < 1.5) {",
    "    if (aIdx < uBand.x) {",                                      // 金尘的光带：沿着一条曲线流进十字架
    "      float s = fract(aSeed.x + uT*mix(0.017, 0.034, k)); float along = min(s/uBand.z, 1.0); vec4 mid = band(mod(aIdx, 2.0), along); pos = mid.xy;",
    "      float strand = floor(aSeed.y*2.999); float g = (h1(aIdx*0.37) + h1(aIdx*0.71 + 3.0) + h1(aIdx*1.13 + 7.0))/1.5 - 1.0;",
    "      float wide = mix(uBand.y, 9.0, smoothstep(0.0, 0.95, along));",
    /* 三股拧在一起，外面再散一点 */
    "      pos += mid.zw*wide*(sin(along*9.0 + strand*2.094 - uT*0.32)*0.72 + g*mix(0.35, 1.25, step(0.82, depth)));",
    /* 流到十字架脚下以后散开，像馨香一样在竖梁两边往上升，越高越散、越淡（歌词页的十字架小，没有这一段） */
    "      float up = clamp((s - uBand.z)/max(1.0 - uBand.z, 0.001), 0.0, 1.0); float gone = 1.0 - smoothstep(0.35, 1.0, up);",
    "      if (up > 0.0) { float e = h1(aIdx*1.9); float dir = mod(floor(aIdx*0.5), 2.0)*2.0 - 1.0;",
    "        float fan = uJoint.z*(0.075 + 0.05*e + up*(0.02 + 0.34*e) + g*0.030*(0.4 + up)) + sin(up*9.0 + e*20.0 + uT*0.5)*uJoint.z*0.012;",
    "        pos = mix(pos, vec2(uJoint.x + dir*fan, uJoint.y + uJoint.z*mix(0.71, -0.10 - 0.3*e, up)), smoothstep(0.0, 0.14, up)); }",
    "      float tw = 0.5 + 0.5*sin(uT*(0.8 + k*2.4) + aSeed.y*90.0);",
    "      size = mix(1.9, 6.6, pow(h1(aIdx*2.17), 4.0));",
    "      a = mix(0.42, 1.15, tw*tw)*smoothstep(0.0, 0.06, s)*(uBand.z < 0.999 ? gone : 1.0 - smoothstep(0.9, 1.0, s));",
    "      col = mix(uColor, vec3(1.0, 0.9, 0.66), pow(s, 3.0)); thin = 0.55;",
    "    } else {",                                                 // 其余的金尘：满屏往上飘，一闪一闪
    "      float sp = mix(7.0, 34.0, depth);",
    "      float y = 1.0 - fract(aSeed.y + uT*sp/area.y);",
    "      float sway = sin(uT*(0.18 + k*0.3) + aSeed.x*52.0)*mix(8.0, 34.0, depth);",
    "      pos = org + vec2(aSeed.x*area.x + sway, y*area.y);",
    "      float tw = pow(0.5 + 0.5*sin(uT*(0.7 + k*2.0) + aSeed.x*90.0), 3.0);",
    "      size = mix(1.7, 7.0, pow(depth, 3.0));",
    "      a = mix(0.25, 1.0, tw)*mix(0.45, 1.0, depth); thin = 0.85; dim = 0.9; f = step(0.25, depth);",
    "    }",
    "  } else {",                                                   // 星光：整片夜空绕着十字架转
    "    float milky = step(aIdx, 9500.0);",
    "    float g = (h1(aIdx*0.37) + h1(aIdx*0.71 + 3.0) + h1(aIdx*1.13 + 7.0))/1.5 - 1.0;",
    "    vec2 v = mix(rot(turn())*(sqrt(aSeed.x)*skyR()*vec2(cos(aSeed.y*6.2831853), sin(aSeed.y*6.2831853))),",
    "                 river(aSeed.x, g + 0.10*sin(aSeed.x*37.0), 185.0), milky);",
    "    pos = uJoint.xy + v;",
    "    float tw = 0.5 + 0.5*sin(uT*(0.5 + k*1.9) + aSeed.y*70.0);",
    "    float glowy = step(0.91, depth);",
    "    size = mix(mix(1.7, 4.2, pow(depth, 3.0)), mix(14.0, 28.0, k), glowy)*mix(1.0, 0.88, milky);",
    "    a = mix(0.4, 1.1, tw*tw)*mix(0.5, 1.0, depth);",
    "    col = mix(uColor, mix(vec3(1.0, 0.70, 0.62), vec3(1.0, 0.84, 0.56), k), 0.65*h1(aIdx*3.3));",
    "    a *= sky(pos); vKind = glowy*2.0; thin = 0.5; f = (1.0 - milky)*weave(aSeed.z*37.0);",
    "  }",
    /* 文字那一块：粒子变少（thin）也变暗（dim） */
    "  float few = room(pos, thin)*uDensity*1.12 - 0.06; float who = fract(aSeed.x*91.7 + aSeed.y*13.3 + k*7.1);",
    "  float show = smoothstep(who - 0.06, who + 0.06, few);",
    "  float w = ring(pos); pos += normalize(pos - uJoint.xy + 0.01)*w*mix(26.0, 0.0, step(1.5, uMode));",
    "  vec2 q = abs(pos - uJoint.xy); float inCross = max(step(q.x, uJoint.z*0.31 + 2.0)*step(q.y, uJoint.z*0.0575 + 2.0),",
    "    step(q.x, uJoint.z*0.0575 + 2.0)*step(abs(pos.y - uJoint.y - 0.2*uJoint.z), uJoint.z*0.5 + 2.0));",   // 十字架前面不画粒子
    "  float sz = size*(1.0 + 0.25*min(w, 2.0))*uStage.z;",
    "  float bright = a*uAlpha*show*room(pos, dim)*split(f)*(1.0 + w)*(1.0 + 0.5*lit(pos))*min(1.0, sz*sz)*(1.0 - inCross);",   // 小于一个像素的点按面积变淡
    "  vC = vec4(col*bright, 1.0);",
    "  gl_Position = clip(pos);",
    "  gl_PointSize = max(sz, 1.0)*step(0.002, bright); }"
  ].join("\n");

  var FS_PT = [
    "precision mediump float;",
    "varying vec4 vC; varying float vKind;",
    "void main(){",
    "  vec2 pc = gl_PointCoord - 0.5; float d = length(pc)*2.0; float m;",
    "  if (vKind > 1.5) {",                                          // 亮一点的星：小亮点加一圈柔光
    "    m = smoothstep(0.30, 0.0, d) + 0.30*exp(-d*4.2)*smoothstep(1.0, 0.6, d);",
    "  } else { m = smoothstep(1.0, 0.25, d); }",
    "  vec3 c = min(vC.rgb*m, 1.0); float a = max(c.r, max(c.g, c.b));",
    "  gl_FragColor = vec4(c, max(a, vKind < 0.5 ? 0.45*smoothstep(1.0, 0.7, d)*min(1.0, max(vC.r, vC.g)) : 0.0)); }"
  ].join("\n");

  /* 大图案。aCorner：方片的角（-1..1）和编号。vKind：0 雪花 1 金箔 2 光斑 3 星芒 4 星轨 5 流星 6 云 */
  var VS_SP = [
    COMMON,
    "attribute vec4 aSeed; attribute vec3 aCorner; uniform float uFlakes;",
    "varying vec2 vUV; varying vec3 vC; varying float vKind; varying vec3 vX; varying vec2 vQ;",
    "void main(){",
    "  float i = aCorner.z; vec2 q = aCorner.xy; float k = aSeed.w; vec2 pos; vec2 off; float a; vec3 col; float f = 1.0;",
    "  float inner = 0.22; vUV = q; vX = vec3(0.0); float alive = step(h1(i*5.1 + 2.0), uDensity);",
    "  vec2 area = uRes/uStage.z + 560.0; vec2 org = -uStage.xy/uStage.z - 280.0;",   // 四边多留 280，大图案从画面外进来
    "  if (uMode < 0.5) {",                                         // 带花纹的雪花：6 到 36，小的多、大的少，一路平稳过渡，接着小雪点的大小往上走
    "    float s = pow((i + aSeed.x)/uFlakes, 2.1); float size = mix(6.0, 36.0, s);",
    "    pos = org + vec2(fract(aSeed.x + gust()*mix(0.55, 1.2, s)/area.x)*area.x + sin(uT*(0.25 + 0.3*k) + aSeed.z*30.0)*mix(14.0, 28.0, s), fract(aSeed.y + uT*mix(20.0, 48.0, s)/area.y)*area.y);",
    "    float tilt = cos(uT*mix(0.28, 0.75, aSeed.z) + aSeed.z*50.0);",                // 立体翻转：1 正对着，0 侧着
    "    vUV = rot(uT*(aSeed.x - 0.5)*0.4 + k*6.0)*q;",
    "    off = rot(aSeed.z*6.28)*(q*vec2(mix(0.5, 1.0, abs(tilt)), 1.0))*size*0.5;",
    "    a = mix(0.72, 0.95, s)*(0.72 + 0.5*pow(abs(tilt), 10.0))*(1.0 + 0.7*lit(pos))",
    "      *mix(0.35, 1.0, smoothstep(0.45, 0.8, length(pos - uJoint.xy - vec2(0.0, 0.2*uJoint.z))/uJoint.z));   // 飘到十字架跟前就淡下去",
    "    col = vec3(1.0, 0.96, 0.95); vKind = 0.0; vX.x = floor(aSeed.z*7.999); inner = 0.5;",
    "  } else if (uMode < 1.5 && i < 24.0) {",                      // 金色的大光斑
    "    pos = org + vec2(aSeed.x*area.x + sin(uT*0.1 + k*9.0)*40.0, (1.0 - fract(aSeed.y + uT*mix(7.0, 18.0, k)/area.y))*area.y);",
    "    off = q*mix(40.0, 118.0, aSeed.z*aSeed.z);",
    "    a = mix(0.07, 0.17, k)*(0.7 + 0.3*sin(uT*(0.3 + 0.4*k) + k*40.0)); col = vec3(1.0, 0.60, 0.22); vKind = 2.0; inner = 0.4; f = 0.0;",
    "  } else if (uMode < 1.5 && i < 134.0) {",                     // 金箔：翻转，转到正面时闪一下
    "    pos = org + vec2(aSeed.x*area.x + sin(uT*(0.3 + 0.4*k) + k*50.0)*46.0, (1.0 - fract(aSeed.y + uT*mix(14.0, 40.0, aSeed.z)/area.y))*area.y);",
    "    float c = cos(uT*mix(0.8, 2.0, k) + aSeed.x*60.0); float shine = pow(abs(c), 18.0);",
    "    off = rot(aSeed.y*6.28 + uT*(k - 0.5)*0.6)*q*mix(13.0, 34.0, aSeed.z*aSeed.z);",
    "    a = 0.26 + 0.95*shine; col = mix(vec3(1.0, 0.60, 0.20), vec3(1.0, 0.92, 0.72), shine); vKind = 1.0; vX = vec3(aSeed.x, abs(c), shine); inner = 0.8;",
    "  } else if (uMode < 1.5) {",                                  // 光带底下的柔光
    "    float s = fract((i - 134.0)/70.0 + uT*0.02); vec4 mid = band(mod(i, 2.0), s); pos = mid.xy;",
    "    off = q*uBand.y*mix(1.8, 0.9, s); a = 0.055*smoothstep(0.0, 0.1, s)*(1.0 - smoothstep(0.85, 1.0, s)); col = vec3(1.0, 0.46, 0.14); vKind = 6.0; inner = 0.4; f = 0.0;",
    "  } else if (i < 30.0) {",                                     // 银河里的云
    "    float g = h1(i*0.37) + h1(i*0.71 + 3.0) - 1.0;",
    "    pos = uJoint.xy + river((i + aSeed.x)/30.0, g, 80.0);",
    "    off = q*mix(170.0, 330.0, k); a = mix(0.14, 0.27, aSeed.z)*sky(pos); col = mix(vec3(1.0, 0.26, 0.28), vec3(1.0, 0.58, 0.36), aSeed.y); vKind = 6.0; inner = 0.45; f = 0.0;",
    "  } else if (i < 150.0) {",                                    // 带星芒的亮星
    "    float an = aSeed.y*6.2831853; pos = uJoint.xy + rot(turn())*(sqrt(0.012 + 0.988*aSeed.x)*skyR()*vec2(cos(an), sin(an)));",
    "    float b = 0.5 + 0.5*sin(uT*(0.35 + 0.8*k) + aSeed.x*80.0); float half1 = mix(20.0, 104.0, pow(aSeed.z, 2.3))*(0.8 + 0.3*b);",
    "    off = q*half1; a = mix(0.45, 1.0, b)*sky(pos); col = mix(vec3(1.0, 0.95, 0.9), vec3(1.0, 0.82, 0.55), k*0.8); vKind = 3.0; vX.x = half1; inner = 0.5; f = weave(aSeed.z*37.0);",
    "  } else if (i < 153.0) {",                                    // 流星：三颗轮流，各有各的间隔
    "    float gap = 7.0 + 2.6*(i - 150.0); float n = uT/gap + 0.31*(i - 149.0); float id = floor(n)*7.0 + i; float s = fract(n)*gap/1.25;",
    "    float dir = h1(id + 0.5) < 0.62 ? 1.0 : -1.0; float an = mix(0.34, 0.62, h1(id + 1.5));",
    "    vec2 d = vec2(dir*cos(an), sin(an)); float len = mix(230.0, 420.0, h1(id + 2.5));",
    "    vec2 from = vec2(800.0 - dir*mix(-150.0, 900.0, h1(id + 3.5)), mix(-60.0, 230.0, h1(id + 4.5)));",
    "    pos = from + d*(s*1150.0 - (0.5 - 0.5*q.x)*len*smoothstep(0.0, 0.3, s)); off = vec2(-d.y, d.x)*q.y*14.0;",
    "    a = s < 1.0 ? 1.9*sin(3.14159*s) : 0.0; col = vec3(1.0, 0.92, 0.80); vKind = 5.0; inner = 0.55; alive = 1.0; f = smoothstep(0.35, 0.6, s);",
    "  } else {",                                                   // 星轨：一小段圆弧，头亮尾淡
    "    float r = sqrt(0.004 + 0.996*aSeed.x)*skyR(); float len = mix(0.42, 0.66, k);",
    "    float head = aSeed.y*6.2831853 + turn(); mat2 m = rot(head + len*0.5);",
    "    float lo = r*cos(len*0.5) - 5.0, hi = r + 5.0;",
    "    vec2 loc = vec2(mix(lo, hi, 0.5 + 0.5*q.x), q.y*(r*sin(len*0.5) + 5.0));",
    "    pos = uJoint.xy + m*loc; off = vec2(0.0); vUV = rot(len*0.5)*loc; vX = vec3(r, len, mix(0.7, 1.5, aSeed.z));",
    "    a = mix(0.10, 0.50, aSeed.z*aSeed.z)*sky(uJoint.xy + rot(head)*vec2(r, 0.0)); col = mix(vec3(1.0, 0.86, 0.78), vec3(1.0, 0.76, 0.46), k); vKind = 4.0; inner = 0.4; f = weave(aSeed.z*37.0);",
    "  }",
    "  a *= uAlpha*alive*split(f)*room(pos, inner)*(1.0 + ring(pos)*0.8);",
    "  if (uMode > 1.5 && uFront > 0.5) col *= vec3(1.0, 0.86, 0.58);",   // 字前的星光偏金，照在白字上才看得见
    "  vC = col*a; vQ = pos + off - uJoint.xy; vec4 at = clip(pos + off); gl_Position = a > 0.003 ? at : vec4(2.0, 2.0, 0.0, 1.0); }"
  ].join("\n");

  var FS_SP = [
    "precision highp float;",
    "uniform sampler2D uAtlas; uniform float uPx; uniform float uTall;",   // uPx：一个画布像素是几个舞台像素；uTall：十字架高度
    "varying vec2 vUV; varying vec3 vC; varying float vKind; varying vec3 vX; varying vec2 vQ;",
    "void main(){",
    "  float m; float d = length(vUV); float shade = 0.0;",
    "  if (vKind < 0.5) {",
    "    vec2 cell = vec2(mod(vX.x, 4.0), floor(vX.x/4.0));",
    "    m = texture2D(uAtlas, (clamp(vUV*0.5 + 0.5, 0.004, 0.996) + cell)*0.25).r*smoothstep(1.0, 0.96, d);",
    "    shade = 0.66*texture2D(uAtlas, (clamp(vUV*0.48 + 0.5 - vec2(0.02, 0.035), 0.004, 0.996) + vec2(cell.x, mod(cell.y, 2.0) + 2.0))*0.25).r*smoothstep(1.0, 0.9, d);",
    "  } else if (vKind < 1.5) {",                                   // 金箔：不规则的四边形
    "    vec2 p = abs((vUV + vec2(vUV.y*(vX.x - 0.5)*0.8, 0.0))/vec2(0.05 + 0.20*vX.y, 0.24)); vec2 e = abs(vUV);",
    "    m = smoothstep(1.0, 0.75, max(p.x, p.y + p.x*0.3))*0.9 + vX.z*(1.0 - smoothstep(0.7, 1.0, d))*(exp(-d*7.0)*0.5 + 0.8*exp(-e.x*26.0)*(1.0 - e.y) + 0.8*exp(-e.y*26.0)*(1.0 - e.x));",
    "  } else if (vKind < 2.5) {",
    "    m = smoothstep(1.0, 0.9, d)*(0.5 + 0.5*smoothstep(0.45, 0.95, d));",
    "  } else if (vKind < 3.5) {",                                   // 星芒：四长四短，越往外越细
    "    vec2 p = abs(vUV)*vX.x; vec2 e = abs(mat2(0.7071, 0.7071, -0.7071, 0.7071)*vUV)*vX.x; float R = vX.x;",
    "    vec2 f = pow(max(1.0 - p/R, 0.0), vec2(2.6)); vec2 g = pow(max(1.0 - e/(R*0.42), 0.0), vec2(2.6)); float w = 0.55 + R*0.014;",
    "    m = f.y*exp(-p.x/(w*(0.25 + f.y))) + f.x*exp(-p.y/(w*(0.25 + f.x))) + 0.4*(g.y*exp(-e.x/w) + g.x*exp(-e.y/w));",
    "    float c = d*R; m = m*0.85 + exp(-c*c/(R*0.55 + 3.0)) + 0.22*exp(-d*5.5)*smoothstep(1.0, 0.55, d);",
    "  } else if (vKind < 4.5) {",
    "    float u = atan(vUV.y, vUV.x)/vX.y; float w = max(vX.z, uPx*0.9);",
    "    m = u < 0.0 || u > 1.0 ? 0.0 : pow(1.0 - u, 1.7)*smoothstep(0.0, 0.03, u)*smoothstep(w + uPx, w*0.35, abs(length(vUV) - vX.x))*min(1.0, vX.z/w);",
    "  } else if (vKind < 5.5) {",
    "    float x = 0.5 + 0.5*vUV.x; float y = abs(vUV.y)*14.0;",
    "    m = pow(x, 2.6)*exp(-y/(0.4 + 1.9*x)) + smoothstep(0.92, 0.985, x)*exp(-y*y*0.055)*0.9*smoothstep(1.0, 0.985, x);",
    "  } else { m = d > 1.0 ? 0.0 : pow(1.0 - d*d, 2.0); }",
    "  vec2 a = max(abs(vQ) - vec2(0.31, 0.0575)*uTall, 0.0), b = max(abs(vQ - vec2(0.0, 0.2*uTall)) - vec2(0.0575, 0.5)*uTall, 0.0);",
    "  float open = smoothstep(1.0, 6.0, min(length(a), length(b))); m *= open; shade *= open;",       // 十字架前面不画
    "  vec3 c = min(vC*m, 1.0); gl_FragColor = vec4(c, max(max(c.r, max(c.g, c.b)), shade*min(1.0, vC.r))); }"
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

  /* 八种六角雪花，画在一张 2048 的贴图上（4 x 4）：上面两排清楚，下面两排是同样八种的虚化版，当雪花的影子 */
  var sheet = null;
  function snowflakes() {
    if (!sheet) sheet = drawFlakes();
    var tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gl.LUMINANCE, gl.UNSIGNED_BYTE, sheet);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return tex;
  }
  function drawFlakes() {
    var S = 512, cv = document.createElement("canvas");
    cv.width = cv.height = S * 4;
    var out = cv.getContext("2d");
    out.fillStyle = "#000";
    out.fillRect(0, 0, S * 4, S * 4);
    var rnd = (function (s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; })(20261225);
    function hex(c, x, y, r, turn) {
      c.beginPath();
      for (var h = 0; h < 6; h++) { var an = h * Math.PI / 3 + (turn || 0); c[h ? "lineTo" : "moveTo"](x + Math.cos(an) * r, y + Math.sin(an) * r); }
      c.closePath();
    }
    for (var n = 0; n < 8; n++) {
      var one = document.createElement("canvas");
      one.width = one.height = S;
      var c = one.getContext("2d"), R = S * 0.45, plate = n % 4 === 1, fern = n % 4 === 2, tips = n % 4 === 3;
      c.translate(S / 2, S / 2);
      c.lineCap = "round"; c.lineJoin = "round";
      c.strokeStyle = c.fillStyle = "#fff";
      /* 每根枝上的小枝：离中心多远、多长；小枝和主枝都成 60 度，和真的雪花一样 */
      var twigs = [], count = fern ? 9 : plate ? 3 : 5 + (n >> 2);
      for (var k = 0; k < count; k++) {
        var at = 0.24 + 0.66 * (k + 0.5 * rnd()) / count;
        twigs.push({ at: at, len: (fern ? 0.40 : 0.36) * (1.08 - at) * (0.75 + 0.5 * rnd()) * (k % 2 && !fern ? 0.6 : 1) + 0.03 });
      }
      if (plate) {                                                  // 中间一块半透明的冰片
        c.globalAlpha = 0.20; hex(c, 0, 0, R * 0.42, Math.PI / 6); c.fill();
        c.globalAlpha = 1; c.lineWidth = 6; c.stroke();
        c.lineWidth = 3.5; hex(c, 0, 0, R * 0.27, Math.PI / 6); c.stroke();
      }
      for (var arm = 0; arm < 6; arm++) {
        c.save();
        c.rotate(arm * Math.PI / 3);
        c.globalAlpha = 1;
        c.beginPath();                                              // 主枝：根粗梢细
        c.moveTo(-6.5, 0); c.lineTo(-2.2, -R); c.lineTo(2.2, -R); c.lineTo(6.5, 0); c.fill();
        twigs.forEach(function (tw) {
          for (var sg = -1; sg <= 1; sg += 2) {
            var x = sg * Math.sin(Math.PI / 3) * R * tw.len, y = -R * tw.at - 0.5 * R * tw.len;
            c.lineWidth = 6.4 - 2.4 * tw.at;
            c.beginPath(); c.moveTo(0, -R * tw.at); c.lineTo(x, y); c.stroke();
            if (tw.len > 0.17 && !plate) {                          // 长一点的小枝上再分一次叉
              c.lineWidth = 3.4;
              c.beginPath(); c.moveTo(x * 0.55, -R * tw.at - 0.275 * R * tw.len); c.lineTo(x * 0.55, -R * tw.at - 0.275 * R * tw.len - R * tw.len * 0.36); c.stroke();
              c.beginPath(); c.moveTo(x * 0.55, -R * tw.at - 0.275 * R * tw.len); c.lineTo(x * 0.55 + sg * R * tw.len * 0.3, -R * tw.at - 0.275 * R * tw.len + R * tw.len * 0.17); c.stroke();
            }
          }
        });
        if (tips || plate) {                                        // 枝梢一小块冰片
          c.globalAlpha = 0.35; hex(c, 0, -R * 0.90, R * 0.085, Math.PI / 6); c.fill();
          c.globalAlpha = 1; c.lineWidth = 4; c.stroke();
        }
        c.restore();
      }
      c.globalAlpha = 0.28; hex(c, 0, 0, R * (0.10 + 0.03 * (n % 3)), 0); c.fill();
      c.globalAlpha = 1; c.lineWidth = 4.5; c.stroke();
      var cx = (n % 4) * S, cy = (n >> 2) * S;
      out.drawImage(one, cx, cy);
      /* 虚化版：只要影子，原图画在画布外面（Safari 没有 filter: blur） */
      out.save();
      out.beginPath(); out.rect(cx, cy + 2 * S, S, S); out.clip();
      out.shadowColor = "#fff"; out.shadowBlur = 15; out.shadowOffsetX = S * 8;
      for (var again = 0; again < 2; again++) out.drawImage(one, cx + S * 0.09 - S * 8, cy + 2 * S + S * 0.09, S * 0.82, S * 0.82);
      out.restore();
    }
    return cv;
  }

  /* 一层粒子要用的程序和数据。两张画布是两个独立的 WebGL，各要一份 */
  function makeLayer(cv, g, front) {
    gl = g;
    var shared = ["uRes", "uStage", "uT", "uMode", "uDensity", "uAlpha", "uText", "uHush", "uFront", "uWave", "uJoint", "uPath", "uBand", "uAtlas"];
    var L = { cv: cv, gl: g, front: front };
    L.pt = program(VS_PT, FS_PT, ["aSeed", "aIdx"], shared.concat(["uColor"]));
    L.sp = program(VS_SP, FS_SP, ["aSeed", "aCorner"], shared.concat(["uPx", "uTall", "uFlakes"]));
    var data = new Float32Array(MAXP * 5), s = 1234567;
    var rnd = function () { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (var i = 0; i < MAXP; i++) { data[i * 5] = rnd(); data[i * 5 + 1] = rnd(); data[i * 5 + 2] = rnd(); data[i * 5 + 3] = rnd(); data[i * 5 + 4] = i; }
    L.seeds = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, L.seeds);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    /* 大图案：每个两个三角形，六个顶点（种子四个数，角两个，编号一个） */
    var six = [[-1, -1], [1, -1], [-1, 1], [-1, 1], [1, -1], [1, 1]], quads = new Float32Array(MAXB * 42), at = 0;
    for (var b = 0; b < MAXB; b++) {
      var one = [rnd(), rnd(), rnd(), rnd()];
      for (var v = 0; v < 6; v++) { quads.set(one, at); quads[at + 4] = six[v][0]; quads[at + 5] = six[v][1]; quads[at + 6] = b; at += 7; }
    }
    L.bigs = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, L.bigs);
    gl.bufferData(gl.ARRAY_BUFFER, quads, gl.STATIC_DRAW);
    L.atlas = snowflakes();
    cv.addEventListener("webglcontextlost", function (e) { e.preventDefault(); FX.ok = false; document.documentElement.classList.add("no-gl"); });
    return L;
  }

  /* cv：文字后面的画布；over：文字前面的透明画布（没有或者启动不了，就全画在后面） */
  FX.init = function (cv, over) {
    canvas = cv;
    try {
      gl = canvas.getContext("webgl", { alpha: false, antialias: false, powerPreference: "high-performance" });
      if (!gl) return false;
      bg = program(VS_BG, FS_BG, ["aPos"], ["uRes", "uStage", "uT", "uCross", "uCalm", "uFx", "uPulse"]);
      quad = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, quad);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      layers = [makeLayer(canvas, gl, false)];
      FX.ok = true;
    } catch (e) {
      if (window.console) console.warn("特效画布没有启动，改用静态背景：" + e.message);
      FX.ok = false;
      return false;
    }
    try {
      var g = over && over.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "high-performance" });
      if (g) layers.push(makeLayer(over, g, true));
    } catch (e) {
      if (window.console) console.warn("文字前面的那层特效没有启动：" + e.message);
    }
    return true;
  };
  FX.layers = function () { return layers.length; };

  /* 舞台在窗口里的位置（CSS 像素）和缩放 */
  FX.layout = function (x, y, scale) {
    if (!FX.ok) return;
    var w = window.innerWidth, h = window.innerHeight;
    var dpr = Math.min(window.devicePixelRatio || 1, 2, 2560 / Math.max(w, 1));   // 画布最宽 2560，旧电脑也跑得动
    layers.forEach(function (L) {
      L.cv.width = Math.max(1, Math.round(w * dpr));
      L.cv.height = Math.max(1, Math.round(h * dpr));
      L.gl.viewport(0, 0, L.cv.width, L.cv.height);
    });
    stage.x = x * dpr; stage.y = y * dpr; stage.s = scale * dpr;
    dirty = true;
  };

  /* 这一页的十字架位置（舞台坐标）、高度、亮度，是不是歌词页（calm = 1），
     以及文字让位的程度（hush）。text：文字那一块 { x, y, w, h }，中心和半宽半高 */
  FX.scene = function (s, snap, text) {
    /* 从标题页翻到歌词页：十字架快速收到顶上，歌词淡入时它已经让开了 */
    rate = s.calm >= 1 && cur.calm < 0.5 ? 17 : 6.5;
    tgt.x = s.x; tgt.y = s.y; tgt.h = s.h; tgt.glow = s.glow; tgt.calm = s.calm;
    tgt.hush = text ? s.hush || 0 : 0;
    if (text) { tgt.tx = text.x; tgt.ty = text.y; tgt.tw = text.w; tgt.th = text.h; }
    if (snap) KEYS.forEach(function (k) { cur[k] = tgt[k]; });
    dirty = true;
  };
  /* 翻页：十字架亮一下，同时一圈光散开（v 越大越明显；歌词页之间很轻） */
  FX.pulse = function (v) {
    v = v == null ? 0.16 : v;
    pulse = Math.max(pulse, v);
    wave.r = 0; wave.a = Math.min(2.4, v * 11);
  };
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
    KEYS.forEach(function (n) { cur[n] = ease(cur[n], tgt[n], k); });
    pulse *= Math.exp(-dt * 3.2);
    wave.r += dt * 1150; wave.a *= Math.exp(-dt * 1.5);
    if (pendingMode >= 0) {                                         // 换风格：旧粒子淡出，新粒子淡入
      fade -= dt * 3.5;
      if (fade <= 0) { fade = 0; FX.mode = pendingMode; pendingMode = -1; }
    } else if (fade < 1) fade = Math.min(1, fade + dt * 2.2);
    render();
    dirty = moving || pendingMode >= 0 || fade < 1;
  };

  function render() {
    var lv = FX.level;
    gl = layers[0].gl;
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

    flow = path();
    layers.forEach(function (L) { particles(L, lv); });
  }

  /* 画一层粒子。后面那层把光加在背景上；前面那层是透明的，粒子盖在文字上 */
  function particles(L, lv) {
    var m = MODES[FX.mode], pt = L.pt, sp = L.sp;
    gl = L.gl;
    if (L.front) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
    if (lv === 0) return;
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, L.front ? gl.ONE_MINUS_SRC_ALPHA : gl.ONE);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, L.atlas);
    gl.enableVertexAttribArray(0);
    gl.enableVertexAttribArray(1);

    /* 小粒子 */
    gl.useProgram(pt.p);
    common(pt.u, lv, L);
    gl.uniform3f(pt.u.uColor, m.color[0], m.color[1], m.color[2]);
    gl.bindBuffer(gl.ARRAY_BUFFER, L.seeds);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 20, 0);
    gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 20, 16);
    gl.drawArrays(gl.POINTS, 0, m.count);

    /* 大图案 */
    gl.useProgram(sp.p);
    common(sp.u, lv, L);
    gl.uniform1f(sp.u.uPx, 1 / stage.s);
    gl.uniform1f(sp.u.uTall, cur.h);
    gl.uniform1f(sp.u.uFlakes, m.big);
    gl.bindBuffer(gl.ARRAY_BUFFER, L.bigs);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 28, 0);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 28, 16);
    gl.drawArrays(gl.TRIANGLES, 0, m.big * 6);
  }
  function common(u, lv, L) {
    gl.uniform1f(u.uFront, layers.length < 2 ? -1 : L.front ? 1 : 0);
    gl.uniform2f(u.uRes, canvas.width, canvas.height);
    gl.uniform3f(u.uStage, stage.x, stage.y, stage.s);
    gl.uniform1f(u.uT, t);
    gl.uniform1f(u.uMode, FX.mode);
    gl.uniform1f(u.uDensity, lv);
    gl.uniform1f(u.uAlpha, fade * (0.55 + 0.45 * lv));
    gl.uniform4f(u.uText, cur.tx, cur.ty, cur.tw, cur.th);
    gl.uniform1f(u.uHush, cur.hush);
    gl.uniform2f(u.uWave, wave.r, wave.a);
    gl.uniform3f(u.uJoint, cur.x, cur.y - 0.2 * cur.h, cur.h);
    gl.uniform2fv(u.uPath, flow);
    gl.uniform3f(u.uBand, 8600, 86 - 44 * cur.calm, 0.7 + 0.3 * Math.max(0, (cur.calm - 0.45) / 0.55));
    gl.uniform1i(u.uAtlas, 0);
  }
  /* 金尘两条光带的走向（左右各四个控制点），按 calm 在三种之间过渡：
     标题页（0）从两边贴着地面流到十字架脚下；节目单（0.45）贴着底边，不碰两栏的字；
     歌词页（1）贴着左右两边升上去，再拐进顶上的小十字架，像给歌词镶了边 */
  function path() {
    var x = cur.x, y = cur.y - 0.2 * cur.h, foot = y + 0.72 * cur.h, l = -stage.x / stage.s, r = l + canvas.width / stage.s;
    var a = [l - 60, 745, x - 620, 1040, x - 330, foot + 40, x, foot, r + 160, 760, r - 60, 960, x + 210, foot + 50, x, foot];
    var b = [l - 60, 860, x - 400, 925, x - 80, 940, x, foot + 6, r + 60, 860, x + 400, 925, x + 80, 940, x, foot + 6];
    var c = [l + 20, 1000, l + 30, 460, x - 760, -30, x, y, r - 20, 1000, r - 30, 460, x + 760, -30, x, y];
    var k = cur.calm / 0.45, m = (cur.calm - 0.45) / 0.55;
    return a.map(function (v, i) { return k < 1 ? v + (b[i] - v) * k : b[i] + (c[i] - b[i]) * m; });
  }
  FX.time = function () { return t; };
})();
