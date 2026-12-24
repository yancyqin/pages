/* 2026 圣诞佳音：节目和歌词。改内容只改这个文件。
   这个文件是公开的：封面上的主持人、地点、时间和每个节目的表演者都是示例。
   真实的那几项加密后放在 js/sealed.js，带着钥匙的链接打开时才会换上（见仓库 README）。
   cover.church 是教会的名字，显示在 Sing-along and Potluck 那行下面；titles 的每一项是标题的一行。
   cover.emcee 是主持人，显示在封面 Host、Director 那一行的最后，也显示在节目单的大标题下面。
   program 是节目单，一首歌一项，和 songs 的顺序一样。
   verses 的每一项是一段歌词；段里的每一项是一页，页里的每一项是一句（每页 2–4 行，太长的句子会自动折成两行）。
   同一段里的几页是连着唱的：页面下方会淡淡地显示下一页的第一句。段和段之间不显示。
   副歌的那一页写成 { "refrain": [ … ] }，显示成金色。
   对照的一句写成 [唱的那句, 对照]：唱的那句照常大小，对照小一号在下面，算一对。
   英文歌的每一句都带中文翻译：["English", "中文"]，中文再小一点、淡一点；《这是天父世界》是 ["中文", "English"]。 */
window.CAROLS = {
  "heading": "圣诞佳音",
  "cover": {
    "church": "尔湾新人之家教会",
    "emcee": "主持人：示例主持人",
    "titles": [
      "圣诞佳音",
      "Christmas Carols"
    ],
    "lines": [
      "Sing-along and Potluck",
      "Host: 示例家庭                                      Director: 示例老师",
      "地点：示例地址",
      "时间：示例时间",
      "欢迎所有新老朋友来参加我们的圣诞佳音Sing-along and Potluck"
    ]
  },
  "program": [
    {
      "pieces": [
        {
          "title": "Hark! The Herald Angels Sing",
          "zh": "听啊天使高声唱"
        }
      ],
      "by": "小朋友甲，小朋友乙"
    },
    {
      "pieces": [
        {
          "title": "O Come, O Come, Emmanuel",
          "zh": ""
        }
      ],
      "by": "小朋友乙"
    },
    {
      "pieces": [
        {
          "title": "This Is Our Father's World",
          "zh": "这是天父世界"
        }
      ],
      "by": "小朋友丙"
    },
    {
      "pieces": [
        {
          "title": "Over the River and Through the Wood",
          "zh": ""
        }
      ],
      "by": "小朋友丙"
    },
    {
      "pieces": [
        {
          "title": "Silent Night",
          "zh": "平安夜"
        }
      ],
      "by": "小朋友丁"
    },
    {
      "pieces": [
        {
          "title": "我拿什么献给你",
          "zh": ""
        }
      ],
      "by": "小朋友戊"
    },
    {
      "pieces": [
        {
          "title": "O Come, All Ye Faithful",
          "zh": "齐来崇拜"
        }
      ],
      "by": "小朋友己"
    },
    {
      "pieces": [
        {
          "title": "Angels We Have Heard on High",
          "zh": "天使歌唱"
        }
      ],
      "by": "小朋友庚"
    },
    {
      "pieces": [
        {
          "title": "Joy to the World",
          "zh": "普世欢腾"
        }
      ],
      "by": "小朋友甲"
    }
  ],
  "songs": [
    {
      "title": ["Hark!", "The Herald", "Angels Sing"],
      "zh": "听啊！天使高声唱",
      "by": "合奏：小朋友甲 钢琴，小朋友乙 大提琴",
      "note": "最初内容是收录于18世纪里《赞美诗与圣诗》歌词内容是来自诗人查理·卫斯理在1739年发表的赞美诗，灵感出自他在圣诞节当天前往教堂时，听到教堂敲响钟声时所想出的内容",
      "verses": [
        [
          [["Hark! The herald angels sing", "听啊！报信的天使在歌唱"],
           ["\"Glory to the new-born king", "“荣耀归与新生的君王"],
           ["Peace on earth and mercy mild", "地上平安，怜悯温柔"],
           ["God and sinners reconciled\"", "神与罪人和好”"]],
          [["Joyful all ye nations rise", "万国万民，欢然起来"],
           ["Join the triumph of the skies", "同享天上的凯歌"],
           ["With angelic host proclaim", "与天使天军一同宣告"],
           ["\"Christ is born in Bethlehem\"", "“基督降生在伯利恒”"]],
          { "refrain": [["Hark! The herald angels sing", "听啊！报信的天使在歌唱"],
                        ["\"Glory to the new~born~ king\"", "“荣耀归与新生的君王”"]] }
        ],
        [
          [["Christ, by highest heav’n adored", "基督，至高天上受敬拜"],
           ["Christ, the everlasting Lord!", "基督，永远的主！"],
           ["Late in time behold Him come", "时候满足，看祂降临"],
           ["Offspring of a virgin’s womb", "由童女怀胎而生"]],
          [["Veiled in flesh the Godhead see", "看哪，神性藏在肉身里"],
           ["Hail th’ incarnate Deity", "颂赞道成肉身的神"],
           ["Pleased with us in flesh to dwell", "乐意成为肉身，与我们同住"],
           ["Jesus, our Emmanuel", "耶稣，我们的以马内利"]],
          { "refrain": [["Hark! The herald angels sing", "听啊！报信的天使在歌唱"],
                        ["\"Glory to the new~born~ king\"", "“荣耀归与新生的君王”"]] }
        ],
        [
          [["Hail the heav’n-born Prince of Peace!", "颂赞天上来的和平之君！"],
           ["Hail the Sun of Righteousness!", "颂赞公义的日头！"],
           ["Light and life to all He brings", "祂把光和生命带给众人"],
           ["Risen with healing in His wings", "祂升起，翅膀带着医治"]],
          [["Mild He lays His glory by", "祂谦和地放下荣耀"],
           ["Born that man no more may die", "降生，使人不再死亡"],
           ["Born to raise us from the earth", "降生，要把我们从尘土中举起"],
           ["Born to give us second birth", "降生，要使我们得着重生"]],
          { "refrain": [["Hark! The herald angels sing", "听啊！报信的天使在歌唱"],
                        ["\"Glory to the new~born~ king\"", "“荣耀归与新生的君王”"]] }
        ]
      ]
    },
    {
      "title": ["O Come,", "O Come", "Emmanuel"],
      "zh": "以马内利恳求降临",
      "by": "钢琴独奏：小朋友乙",
      "note": "是基督教拉丁文将临期圣诗 Veni, veni, Emmanuel 的翻译。",
      "verses": [
        [
          [["O come, O come, Emmanuel", "来吧，来吧，以马内利"],
           ["And ransom captive Israel", "救赎被掳的以色列"],
           ["That mourns in lonely exile here", "他们在孤单的流亡中哀哭"],
           ["Until the Son of God appear", "直到神的儿子显现"]],
          { "refrain": [["Rejoice! Rejoice! Emmanuel", "欢喜！欢喜！以马内利"],
                        ["Shall come to thee, O Israel", "必要来到你这里，以色列啊"]] }
        ],
        [
          [["O come, O Key of David, come", "来吧，大卫的钥匙啊，来吧"],
           ["and open wide our heavenly home.", "为我们敞开天上的家"],
           ["Make safe for us the heavenward road", "保守我们走天路平安"],
           ["and bar the way to death's abode.", "关住通往死亡之地的路"]],
          { "refrain": [["Rejoice! Rejoice! Emmanuel", "欢喜！欢喜！以马内利"],
                        ["Shall come to thee, O Israel", "必要来到你这里，以色列啊"]] }
        ],
        [
          [["O come, O come, Emmanuel", "来吧，来吧，以马内利"],
           ["And ransom captive Israel", "救赎被掳的以色列"],
           ["That mourns in lonely exile here", "他们在孤单的流亡中哀哭"],
           ["Until the Son of God appear", "直到神的儿子显现"]],
          { "refrain": [["Rejoice! Rejoice! Emmanuel", "欢喜！欢喜！以马内利"],
                        ["Shall come to thee, O Israel", "必要来到你这里，以色列啊"]] }
        ]
      ]
    },
    {
      "title": ["This Is Our", "Father's", "World"],
      "zh": "这是天父世界",
      "by": "小朋友丙",
      "note": "中文歌词出自《圣徒诗歌》。",
      "verses": [
        [
          [["这是天父世界，我们侧耳要听，",
            "This is my Father's world, And to my listening ears"],
           ["宇宙歌唱，四围响应，星辰作乐同声。",
            "All nature sings, and round me rings The music of the spheres."]],
          [["这是天父世界，我心满有安宁，",
            "This is my Father's world: I rest me in the thought"],
           ["树木花草，苍天碧海，述说天父全能。",
            "Of rocks and trees, of skies and seas— His hand the wonders wrought."]]
        ],
        [
          [["这是天父世界，小鸟展翅飞鸣，",
            "This is my Father's world, The birds their carols raise,"],
           ["清晨明亮，好花美丽，证明天理精深。",
            "The morning light, the lily white, Declare their Maker's praise."]],
          [["这是天父世界，祂爱普及万千，",
            "This is my Father's world: He shines in all that's fair;"],
           ["风吹之草将祂表现，天父充满世间。",
            "In the rustling grass I hear Him pass, He speaks to me everywhere."]]
        ],
        [
          [["这是天父世界，求主叫我不忘，",
            "This is my Father's world, O let me ne'er forget"],
           ["罪恶虽然好像得胜，天父却仍掌管。",
            "That tho' the wrong seems oft so strong, God is the Ruler yet."]],
          [["这是天父世界，我心不必忧伤，",
            "This is my Father's world: Why should my heart be sad?"],
           ["我主作王，天地同唱，歌声充满万方。",
            "The Lord is King: let the heavens ring! God reigns: let earth be glad!"]]
        ]
      ]
    },
    {
      "title": ["Over the River", "and Through the Wood"],
      "zh": "",
      "by": "小朋友丙",
      "verses": [
        [
          [["Over the river and through the wood,", "过小河，穿树林"],
           ["To Grandfather's house we go;", "我们去爷爷家"],
           ["The horse knows the way to carry the sleigh", "马儿认得路，拉着雪橇走"],
           ["Through the white and drifted snow.", "穿过白茫茫的积雪"]],
          [["Over the river and through the wood,", "过小河，穿树林"],
           ["Oh, how the wind does blow!", "哦，风吹得好大！"],
           ["It stings the toes and bites the nose,", "刺着脚趾，咬着鼻子"],
           ["As over the ground we go.", "我们一路往前走"]]
        ]
      ]
    },
    {
      "title": ["Silent Night"],
      "zh": "平安夜",
      "by": "小朋友丁",
      "note": "",
      "verses": [
        [
          [["Silent night, holy night", "平安夜，圣善夜"],
           ["All is calm, all is bright", "万物安静，处处光明"],
           ["'Round yon virgin mother and child", "环绕着童贞母亲和圣婴"],
           ["Holy infant so tender and mild", "神圣的婴孩，温柔又安详"]],
          [["Sleep in heavenly peace", "在天赐的平安里安睡"],
           ["Sleep in heavenly peace", "在天赐的平安里安睡"]]
        ],
        [
          [["Silent night, holy night", "平安夜，圣善夜"],
           ["All is calm, all is bright", "万物安静，处处光明"],
           ["'Round yon virgin mother and child", "环绕着童贞母亲和圣婴"],
           ["Holy infant so tender and mild", "神圣的婴孩，温柔又安详"]],
          [["Sleep in heavenly peace", "在天赐的平安里安睡"],
           ["Sleep in heavenly peace", "在天赐的平安里安睡"]]
        ]
      ]
    },
    {
      "title": ["我拿什么", "献给你"],
      "zh": "",
      "by": "小朋友戊",
      "note": "",
      "verses": [
        [
          ["荣耀的圣子，明亮晨星",
           "你宝座存到永远",
           "你是真神的真神"],
          ["宁静的夜里，卑微马槽",
           "永恒者进入世界",
           "成为婴孩降生在人间"],
          { "refrain": ["我拿什么献给你，耶稣 (献给你耶稣)",
                       "你曾将生命赐予 (将生命赐予)",
                       "我将我的心献给你",
                       "求你接受，求你管理"] },
          { "refrain": ["我拿什么献给你，耶稣 (献给你耶稣)",
                       "你知道我一无所有 (我一无所有)",
                       "我将我的心献给你",
                       "这是我的回应"] }
        ],
        [
          ["亿万的天使，昼夜诵唱",
           "你尊贵超乎万有",
           "你的岁月没有穷尽"],
          ["偏僻的城里，贫穷人家",
           "全能者披上肉身",
           "来到人间彰显神的爱"],
          { "refrain": ["我拿什么献给你，耶稣",
                       "你曾将生命赐予",
                       "我将我的心献给你",
                       "求你接受，求你管理"] },
          { "refrain": ["我拿什么献给你，耶稣",
                       "你知道我一无所有",
                       "我将我的心献给你",
                       "这是我的回应"] },
          { "refrain": ["我拿什么献给你，耶稣 (献给你耶稣)",
                       "你曾将生命赐予 (将生命赐予)",
                       "我将我的心献给你",
                       "求你接受，求你管理"] },
          { "refrain": ["我拿什么献给你，耶稣 (献给你耶稣)",
                       "你知道我一无所有 (我一无所有)",
                       "我将我的心献给你",
                       "这是我的回应"] },
          { "refrain": ["我将我的心献给你",
                       "这是我的回应"] },
          ["荣耀的圣子，明亮晨星",
           "荣耀的圣子，明亮晨星"]
        ]
      ]
    },
    {
      "title": ["O Come,", "All Ye Faithful"],
      "zh": "齐来崇拜",
      "by": "小朋友己",
      "note": "是约翰·弗朗西斯·韦德创作的圣诗。该歌的起源并不明确，有可能于13世纪就写成了。",
      "verses": [
        [
          [["O come, all ye faithful, joyful and triumphant,", "来吧，所有信徒，欢欣又得胜"],
           ["O come ye, O come ye", "来吧，来吧"],
           ["to Bethlehem…", "到伯利恒去…"]],
          [["Come, and behold Him,", "来吧，来看祂"],
           ["born the King of angels!", "天使的君王降生了！"]],
          { "refrain": [["O come, let us adore Him;", "来吧，我们来敬拜祂"],
                        ["O come, let us adore Him;", "来吧，我们来敬拜祂"],
                        ["O come, let us adore Him,", "来吧，我们来敬拜祂"],
                        ["Christ, the Lord!", "基督我主！"]] }
        ],
        [
          [["O Sing, choirs of angels;", "唱吧，天使诗班"],
           ["sing in exultation;", "欢欣地歌唱"],
           ["sing, all ye citizens of", "唱吧，所有居住在"],
           ["heaven above!", "高天之上的子民！"]],
          [["Glory to God,", "荣耀归与神"],
           ["all glory in the highest!", "一切荣耀，在至高之处！"]],
          { "refrain": [["O come, let us adore Him;", "来吧，我们来敬拜祂"],
                        ["O come, let us adore Him;", "来吧，我们来敬拜祂"],
                        ["O come, let us adore Him,", "来吧，我们来敬拜祂"],
                        ["Christ, the Lord!", "基督我主！"]] }
        ],
        [
          [["All Hail! Lord, we greet Thee", "颂赞！主啊，我们迎接你"],
           ["Born this happy morning", "你在这喜乐的早晨降生"],
           ["O Jesus! for evermore be Thy name adored", "耶稣啊！愿你的名永远受敬拜"]],
          [["Word of the Father, now in flesh appearing", "父的道，如今成了肉身显现"]],
          { "refrain": [["O come, let us adore Him;", "来吧，我们来敬拜祂"],
                        ["O come, let us adore Him;", "来吧，我们来敬拜祂"],
                        ["O come, let us adore Him,", "来吧，我们来敬拜祂"],
                        ["Christ, the Lord!", "基督我主！"]] }
        ]
      ]
    },
    {
      "title": ["Angels We", "Have Heard", "on High"],
      "zh": "天使歌唱",
      "by": "小朋友庚",
      "note": "是一首以圣诗曲调“Gloria”填词的圣诞颂歌，该曲调源自一首来源不明、被称作“Les Anges dans nos campagnes”的法国传统歌曲，英语歌词由主教James Chadwick改写。该曲主题是路加福音中所描述的耶稣诞生，尤其是在伯利恒外牧羊人遇见一群天使歌唱和赞美新生儿的场景。",
      "verses": [
        [
          [["Angels we have heard on high", "我们听见天使在高天"],
           ["Sweetly singing o'er the plains,", "在原野上甜美地歌唱"],
           ["And the mountains in reply", "群山也来回应"],
           ["Echo back their joyous strains.", "回荡着欢乐的歌声"]],
          { "refrain": [["Glo~~~ria, in Ex-cel-sis De~o", "在至高之处荣耀归与神"],
                        ["Glo~~~ria, in Ex-cel-sis D~e~o", "在至高之处荣耀归与神"]] }
        ],
        [
          [["Shepherds, why this jubilee?", "牧羊人哪，为何这样欢庆？"],
           ["Why your joyous strains prolong?", "为何欢歌唱个不停？"],
           ["Say what may the tidings be,", "请说说是什么好消息"],
           ["Which inspire your heav'nly song?", "让你们唱出天上的歌？"]],
          { "refrain": [["Glo~~~ria, in Ex-cel-sis De~o", "在至高之处荣耀归与神"],
                        ["Glo~~~ria, in Ex-cel-sis D~e~o", "在至高之处荣耀归与神"]] }
        ],
        [
          [["Come to Bethlehem and see", "来到伯利恒，来看"],
           ["Him whose birth the angels sing;", "天使歌颂祂降生的那一位"],
           ["Come adore, on bended knee,", "来吧，屈膝敬拜"],
           ["Christ, the Lord, the newborn King.", "基督我主，新生的君王"]],
          { "refrain": [["Glo~~~ria, in Ex-cel-sis De~o", "在至高之处荣耀归与神"],
                        ["Glo~~~ria, in Ex-cel-sis D~e~o", "在至高之处荣耀归与神"]] }
        ],
        [
          [["See within a manger laid", "看哪，躺在马槽里的"],
           ["Jesus, Lord of heav'n and earth!", "是耶稣，天地的主！"],
           ["Mary, Joseph, lend your aid,", "马利亚、约瑟，请来相助"],
           ["With us sing our Savior's birth.", "和我们同唱救主降生"]],
          { "refrain": [["Glo~~~ria, in Ex-cel-sis De~o", "在至高之处荣耀归与神"],
                        ["Glo~~~ria, in Ex-cel-sis D~e~o", "在至高之处荣耀归与神"]] }
        ]
      ]
    },
    {
      "title": ["Joy to the", "World"],
      "zh": "普世欢腾",
      "by": "钢琴独奏：小朋友甲",
      "note": "是最著名的圣诞颂歌之一，歌词于1719年由英国公理会牧师、诗人以撒·华兹（一生创作了大约750首圣诗，被称为“英文圣诗之父”）根据旧约圣经的《诗篇》第98章所创作",
      "verses": [
        [
          [["Joy to the world the Lord is come", "普世欢腾，主已降临"],
           ["Let earth receive her king", "愿大地迎接君王"],
           ["Let every heart prepare Him room", "愿人人心里为祂预备地方"]],
          [["And heav'n and nature sing", "天和万物都歌唱"],
           ["And heav'n and nature sing", "天和万物都歌唱"],
           ["And heav'n and heav'n and nature sing", "天和，天和万物都歌唱"]]
        ],
        [
          [["Joy to the world! the Savior reigns", "普世欢腾！救主作王"],
           ["Let men their songs employ", "愿世人都来歌唱"],
           ["While fields and floods, rocks, hills and plains", "田野、江河、岩石、山岭和平原"]],
          [["Repeat the sounding joy", "都回响着欢乐"],
           ["Repeat the sounding joy", "都回响着欢乐"],
           ["Repeat, repeat the sounding joy", "回响，回响着欢乐"]]
        ],
        [
          [["No more let sins and sorrows grow,", "不再让罪恶和忧伤滋长"],
           ["nor thorns infest the ground;", "也不让荆棘遍满地面"],
           ["he comes to make his blessings flow", "祂来使祝福涌流"]],
          [["far as the curse is found,", "直到咒诅所及之处"],
           ["far as the curse is found,", "直到咒诅所及之处"],
           ["far as, far as the curse is found.", "直到，直到咒诅所及之处"]]
        ],
        [
          [["He rules the world with truth and grace,", "祂以真理和恩典治理世界"],
           ["and makes the nations prove", "使万国都来见证"],
           ["the glories of his righteousness,", "祂公义的荣耀"]],
          [["and wonders of his love,", "和祂奇妙的爱"],
           ["and wonders of his love,", "和祂奇妙的爱"],
           ["and wonders, wonders of his love.", "和祂奇妙，奇妙的爱"]]
        ]
      ]
    }
  ],
  "ending": ["圣诞快乐"]
};
