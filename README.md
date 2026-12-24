# Lucas Academy Pages

[首页](https://pages.lucasacademy.org/) · [AI 创客实验室介绍](https://pages.lucasacademy.org/ai-innovation-lab/) · [圣诞佳音](https://pages.lucasacademy.org/christmas-2026/)

`public/` 是完整的静态站点，无需构建。首页目前有两张卡片。新增演示时，把自带资源的页面放在 `public/` 下的独立目录，并在 `public/index.html` 的 `.cards` 中增加一个链接。多张卡片会自动排列。

## 本地运行

```sh
python3 -m http.server 8000 --directory public
```

浏览器打开 [本地首页](http://localhost:8000/)。也可以直接双击 `public/ai-innovation-lab/index.html`，通过文件打开时会隐藏返回首页的链接。3D 雪场、学院官网、棋局和美术馆需要联网。

## 演示

用左右方向键翻页，也可以点底栏的目录跳转。按 F 进入或退出全屏。手机建议横屏。

- 第 1 页按方向键，依次看纸莎草画、幻灯片放映现场、PowerPoint、精美模板和 AI 互动页。
- [第 8 页《弈衡棋局》分析](https://pages.lucasacademy.org/ai-innovation-lab/#8) 水晶球里是 8 个点连成的多面体，每三个点一个面，共 12 个面。左栏四项讲工程，右栏四项讲游戏设计，每项对应一个点，离中心越远分越高。点圆点或名字改分，指着一项看它的问题，「重新打分」回到开场的分数。
- [第 9 页《把梵高房间拆开》](https://pages.lucasacademy.org/ai-innovation-lab/#9) 按右方向键一步拆开一处：氛围、颜色、光、尺度、动线、主题。拖动可以转着看，点一条说明回到那一步。
- [第 11 页《带走什么》](https://pages.lucasacademy.org/ai-innovation-lab/#11) 点宝箱打开，再点一次合上。
- [第 12 页《学习的开始》](https://pages.lucasacademy.org/ai-innovation-lab/#12) 花开时出现「还能带走什么？」，按右方向键进入[「带走问题，带走思考。」](https://pages.lucasacademy.org/ai-innovation-lab/#12.2)，比较两种游戏玩法，看看 Lucas 的草稿和准备稿。再翻一步，按两次「PRESS START」进入致谢页。
- [第 13 页《谢谢 · Q&A》](https://pages.lucasacademy.org/ai-innovation-lab/#13) 点画面进入问答，再点画面记录已回答的问题。按右方向键进入报名页。
- [第 14 页《春季首期课程》](https://pages.lucasacademy.org/ai-innovation-lab/#14) 选择时段查看一周的课表，切换校区查看地址。
- 第 15、16 页是备用例子。[《夺星棋》](https://pages.lucasacademy.org/ai-innovation-lab/#15) 可以换规则和对手。点高亮格子，或用 WASD 移动飞船。[《一根冰棍》](https://pages.lucasacademy.org/ai-innovation-lab/#16) 可以点选冰棍、女孩、胳膊和太阳。在左边写下联想、读故事，再回看自己选的位置。勾选「按实物比例重画」对照两幅画。

第 1 页的纸莎草画来自 [Pexels 图片 29822063](https://images.pexels.com/photos/29822063/pexels-photo-29822063.jpeg)，使用条款见 [Pexels 许可](https://www.pexels.com/license/)。放映现场使用[美国国家癌症研究所 1940 年的档案照](https://commons.wikimedia.org/wiki/File:Nci%27s_first_scientific_staff.jpg)。两张照片均缩小并转换为 WebP，放映时按画框显示局部。

第 16 页的两张蜡笔画为 AI 示意重绘。第 11 页的宝箱与宝物、星空背景及首页封面也使用了生成图。圣诞佳音每首歌底部的淡画也是生成图。第三方代码声明见 [THIRD_PARTY_NOTICES.txt](public/ai-innovation-lab/THIRD_PARTY_NOTICES.txt)。

## 圣诞佳音

`public/christmas-2026/` 是圣诞音乐会的歌本：封面、节目单和九首歌的歌词，共 76 页。双击 `index.html` 就能打开，不用联网。

- 方向键、空格或点画面翻页，Shift + ← → 换歌。按 1 2 3 全场固定雪、金尘或星光，按 0 回到每首歌各自的风格。E 调特效强弱，T 打开目录，F 全屏。
- 歌词在 `js/content.js`，按段写，每页 2–4 行。同一段里，下一页的第一句会淡淡显示在页面下方。副歌的那页写成 `{ "refrain": [ … ] }`，显示成金色。对照的一句写成 `[唱的那句, 对照]`，唱的那句照常大小，对照小一号在下面：英文歌的每一句都带中文翻译（`["English", "中文"]`），《这是天父世界》是 `["中文", "English"]`。对照那一行不折行，放不下就整首歌一起缩小。
- 三种特效都以十字架为中心，全部用代码画（`js/fx.js`）。雪：一阵阵的风，从小雪点到六角雪花大小平稳过渡。金尘：两条金色的光带流到十字架脚下再往上升，歌词页上变成左右两道镶边。星光：整片夜空绕着十字架慢慢转，有星轨、银河和流星。画布有两张，一张在文字后面，一张在文字前面：雪和金尘大多在字前，星星从字后穿到字前。有文字的地方粒子自动变少变暗。
- 每首歌的粒子风格和底部的淡画在 `js/looks.js` 里设置。淡画的原图是 Codex 生成的黑底白画，放在 `tools/christmas-2026/art-src/`，不发布到网站。改了原图后运行 `python3 tools/christmas-2026/make_art.py tools/christmas-2026/art-src`。

### 私有信息

这个仓库是公开的。`js/content.js` 封面上的主持人、导演、地点、时间，以及每个节目的表演者，都是示例。

真实的那几项写在仓库外面的一个 JSON 里，结构和 `content.js` 一样，只写要换的项。下面的命令把它加密成 `js/sealed.js`，并打印带钥匙的链接（`…/christmas-2026/#k=钥匙`）。

```sh
node tools/christmas-2026/seal.cjs <私有信息.json>
```

- 用带钥匙的链接打开时，浏览器在本地解密，换上真实信息。翻页、刷新后钥匙仍留在地址里。没有钥匙或钥匙不对，就照示例显示。
- 钥匙写在 `#` 后面，浏览器不会把它发给服务器。
- 钥匙存在 JSON 旁边的同名 `.key` 文件里。改了真实信息就重新运行这条命令，钥匙和链接都不变。
- 拿到链接的人都能看到真实信息。加密的 `sealed.js` 会留在公开的提交历史里，所以链接一旦外传就收不回。删掉 `.key` 再运行可以换一把钥匙，新链接只解得开新版本，但用旧钥匙仍能解开历史里的旧版本。

## 检查

测试使用 Node.js、Playwright 和浏览器。可将 `PLAYWRIGHT_DIR` 指向已有的 Playwright 包，将 `CHROME_PATH` 指向 Chrome 可执行文件。截图保存在 `tests/out/`。

```sh
node tests/interactive.cjs
node tests/full.cjs
node tests/slide10.cjs
node tests/webkit.cjs
node tests/christmas-2026.cjs
CAROLS_PRIVATE=<私有信息.json> node tests/christmas-2026.cjs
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
