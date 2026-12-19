# Lucas Academy Pages

[首页](https://pages.lucasacademy.org/) · [AI 创客实验室介绍](https://pages.lucasacademy.org/ai-innovation-lab/)

`public/` 是完整的静态站点，无需构建。首页目前有一张卡片。新增演示时，把自带资源的页面放在 `public/` 下的独立目录，并在 `public/index.html` 的 `.cards` 中增加一个链接。多张卡片会自动排列。

## 本地运行

```sh
python3 -m http.server 8000 --directory public
```

浏览器打开 [本地首页](http://localhost:8000/)。也可以直接双击 `public/ai-innovation-lab/index.html`，通过文件打开时会隐藏返回首页的链接。3D 雪场、学院官网、棋局和美术馆需要联网。

## 演示

用左右方向键翻页，也可以点底栏的目录跳转。按 F 进入或退出全屏。手机建议横屏。

- 第 1 页按方向键看纸条、胶片和后面三种演示形式。
- [第 8 页《夺星棋》](https://pages.lucasacademy.org/ai-innovation-lab/#8) 可以换规则和对手。点高亮格子，或用 WASD 移动飞船。
- [第 9 页《一根冰棍》](https://pages.lucasacademy.org/ai-innovation-lab/#9) 可以点选冰棍、女孩、胳膊和太阳。在左边写下联想、读故事，再回看自己选的位置。勾选「按实物比例重画」对照两幅画。
- [第 11 页《带走什么》](https://pages.lucasacademy.org/ai-innovation-lab/#11) 点宝箱打开，再点一次合上。

第 1 页的纸笔照片由 [Douglas Perkins](https://commons.wikimedia.org/wiki/File:Japanese_calligraphy_in_action_01.jpg) 拍摄，采用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 许可。放映现场使用[美国国家癌症研究所 1940 年的档案照](https://commons.wikimedia.org/wiki/File:Nci%27s_first_scientific_staff.jpg)。两张照片均缩小并转换为 WebP，放映时按画框显示局部。

第 9 页的两张蜡笔画为 AI 示意重绘。第 11 页的宝箱与宝物、星空背景及首页封面也使用了生成图。第三方代码声明见 [THIRD_PARTY_NOTICES.txt](public/ai-innovation-lab/THIRD_PARTY_NOTICES.txt)。

## 检查

测试使用 Node.js、Playwright 和浏览器。可将 `PLAYWRIGHT_DIR` 指向已有的 Playwright 包，将 `CHROME_PATH` 指向 Chrome 可执行文件。截图保存在 `tests/out/`。

```sh
node tests/interactive.cjs
node tests/full.cjs
node tests/slide10.cjs
node tests/webkit.cjs
SITE=http://localhost:8000/ node tests/interactive.cjs
ENGINE=webkit SITE=http://localhost:8000/ node tests/interactive.cjs
```

## 发布

`wrangler.jsonc` 将 `public/` 作为 Cloudflare Workers 静态资源目录，绑定到 `pages.lucasacademy.org`。仓库推送和网站部署分开进行。用已登录并有此域名权限的 Wrangler 4 在仓库根目录运行以下命令。

```sh
wrangler deploy --dry-run
wrangler deploy
SITE=https://pages.lucasacademy.org/ node tests/interactive.cjs
```
