/* 每首歌用哪种粒子风格（fx）和哪张背景图（art）。想换就改这里。
   fx：snow 雪 / gold 金尘 / star 星光。
   art：art/ 目录里的图名（不带 .webp）；写 "" 就是不要背景图。
   歌名按 js/content.js 里的标题写（空格、标点、大小写不影响）；没列出的歌自动轮流用三种风格，不带图。 */
window.LOOKS = {
  pages: { cover: "snow", program: "gold", ending: "snow" },
  songs: {
    "Hark! The Herald Angels Sing":  { fx: "snow", art: "hark" },       // 吹号的天使
    "O Come, O Come Emmanuel":       { fx: "star", art: "emmanuel" },   // 夜里的伯利恒和一颗星
    "This Is Our Father's World":    { fx: "gold", art: "world" },      // 群山、松林、湖
    "Over the River and Through the Wood": { fx: "snow", art: "sleigh" }, // 雪地里的马拉雪橇
    "Silent Night":                  { fx: "star", art: "bells" },      // 冬青、铃铛、蜡烛
    "我拿什么献给你":                  { fx: "gold", art: "gift" },       // 带着礼物的三位博士
    "O Come, All Ye Faithful":       { fx: "snow", art: "faithful" },   // 马槽和前来的人
    "Angels We Have Heard on High":  { fx: "star", art: "angels" },     // 山坡上的牧羊人和天使
    "Joy to the World":              { fx: "gold", art: "joy" }         // 田野、河流、小城
  }
};
