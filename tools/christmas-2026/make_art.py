"""把 Codex 生成的黑底白画（PNG）做成页面用的背景图层：亮度变成透明度，统一染成暖白色，裁掉上面的空白，存成 WebP。

    python3 tools/christmas-2026/make_art.py tools/christmas-2026/art-src

每张 name.png 输出 public/christmas-2026/art/name.webp。只需要 Pillow。原图不放进 public/，不会发布到网站上。"""
import glob, os, sys
from PIL import Image

TINT = (255, 222, 206)      # 暖白，叠在红底上是一层淡淡的亮红
BLACK, WHITE = 14, 236      # 低于 BLACK 的全透明，免得整张图发灰
TARGET = 0.20               # 画面部分的平均不透明度，太亮的图压到这个数
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'public', 'christmas-2026', 'art')
# 个别图的调整。gain：再压暗一些；erase：擦掉一块（原图坐标 左 上 右 下），边缘渐隐
TWEAKS = {
    'bells': {'gain': 0.72},                                   # 这张最满，压暗一点
    'emmanuel': {'erase': [(975, 630, 1145, 876)]},            # 擦掉那颗带长光的星：它正好落在十字架旁边，像第二个十字
    'gift': {'erase': [(1050, 740, 1165, 862)]},               # 同样擦掉星：它正好压在十字架脚下，博士们朝十字架走
}

for src in sorted(f for d in sys.argv[1:] for f in glob.glob(os.path.join(d, '*.png'))):
    name = os.path.splitext(os.path.basename(src))[0]
    lum = Image.open(src).convert('L')
    tweak = TWEAKS.get(name, {})
    for (x0, y0, x1, y1) in tweak.get('erase', []):
        px = lum.load()
        for y in range(y0, y1):
            for x in range(x0, x1):
                edge = min(x - x0, x1 - 1 - x, y1 - 1 - y, 24) / 24        # 左、右、下三边渐隐；上边本来就是黑的
                px[x, y] = round(px[x, y] * (1 - edge))
    box = lum.point(lambda v: 255 if v > 18 else 0).getbbox()
    top = max(0, box[1] - 48)
    lum = lum.crop((0, top, lum.width, lum.height))
    alpha = lum.point(lambda v: max(0, min(255, round((v - BLACK) * 255 / (WHITE - BLACK)))))
    mean = sum(alpha.getdata()) / (alpha.width * alpha.height) / 255
    gain = (min(1.0, TARGET / mean) if mean else 1.0) * tweak.get('gain', 1.0)
    if gain < 1: alpha = alpha.point(lambda v: round(v * gain))
    # 顶上 48 像素渐隐，不留一条硬边
    px = alpha.load()
    for y in range(min(48, alpha.height)):
        k = y / 48
        for x in range(alpha.width): px[x, y] = round(px[x, y] * k)
    out = Image.new('RGBA', alpha.size, TINT + (0,))
    out.putalpha(alpha)
    dst = os.path.join(OUT, name + '.webp')
    out.save(dst, 'WEBP', quality=82, method=6)
    print('%-10s %dx%d  平均 %.2f  增益 %.2f  %d KB' % (name, out.width, out.height, mean, gain, os.path.getsize(dst) // 1024))
