/* 2026 圣诞佳音：节目和歌词。改内容只改这个文件。
   这个文件是公开的：封面上的主持人、地点、时间和每个节目的表演者都是示例。
   真实的那几项加密后放在 js/sealed.js，带着钥匙的链接打开时才会换上（见仓库 README）。
   title 的每一项是标题的一行。
   verses 的每一项是一段歌词；段里的每一项是一页，页里的每一项是一句（每页 2–4 行，太长的句子会自动折成两行）。
   同一段里的几页是连着唱的：页面上方会淡淡地显示上一页的最后一句，下方显示下一页的第一句。段和段之间不显示。
   副歌的那一页写成 { "refrain": [ … ] }，显示成金色。
   中英对照的一句写成 ["中文", "English"]：中文在上，英文小一号在下，算一对。 */
window.CAROLS = {
  "heading": "圣诞佳音",
  "cover": {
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
        },
        {
          "title": "Sleigh Ride Holiday",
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
          ["Hark! The herald angels sing",
           "\"Glory to the new-born king",
           "Peace on earth and mercy mild",
           "God and sinners reconciled\""],
          ["Joyful all ye nations rise",
           "Join the triumph of the skies",
           "With angelic host proclaim",
           "\"Christ is born in Bethlehem\""],
          { "refrain": ["Hark! The herald angels sing",
                        "\"Glory to the new~born~ king\""] }
        ],
        [
          ["Christ, by highest heav’n adored",
           "Christ, the everlasting Lord!",
           "Late in time behold Him come",
           "Offspring of a virgin’s womb"],
          ["Veiled in flesh the Godhead see",
           "Hail th’ incarnate Deity",
           "Pleased with us in flesh to dwell",
           "Jesus, our Emmanuel"],
          { "refrain": ["Hark! The herald angels sing",
                        "\"Glory to the new~born~ king\""] }
        ],
        [
          ["Hail the heav’n-born Prince of Peace!",
           "Hail the Sun of Righteousness!",
           "Light and life to all He brings",
           "Risen with healing in His wings"],
          ["Mild He lays His glory by",
           "Born that man no more may die",
           "Born to raise us from the earth",
           "Born to give us second birth"],
          { "refrain": ["Hark! The herald angels sing",
                        "\"Glory to the new~born~ king\""] }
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
          ["O come, O come, Emmanuel",
           "And ransom captive Israel",
           "That mourns in lonely exile here",
           "Until the Son of God appear"],
          { "refrain": ["Rejoice! Rejoice! Emmanuel",
                        "Shall come to thee, O Israel"] }
        ],
        [
          ["O come, O Key of David, come",
           "and open wide our heavenly home.",
           "Make safe for us the heavenward road",
           "and bar the way to death's abode."],
          { "refrain": ["Rejoice! Rejoice! Emmanuel",
                        "Shall come to thee, O Israel"] }
        ],
        [
          ["O come, O come, Emmanuel",
           "And ransom captive Israel",
           "That mourns in lonely exile here",
           "Until the Son of God appear"],
          { "refrain": ["Rejoice! Rejoice! Emmanuel",
                        "Shall come to thee, O Israel"] }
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
      "title": ["Sleigh Ride", "Holiday"],
      "zh": "",
      "by": "小朋友丙",
      "note": "歌词：Over the River and Through the Wood",
      "verses": [
        [
          ["Over the river and through the wood,",
           "To Grandfather's house we go;",
           "The horse knows the way to carry the sleigh",
           "Through the white and drifted snow."],
          ["Over the river and through the wood,",
           "Oh, how the wind does blow!",
           "It stings the toes and bites the nose,",
           "As over the ground we go."]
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
          ["Silent night, holy night",
           "All is calm, all is bright",
           "'Round yon virgin mother and child",
           "Holy infant so tender and mild"],
          ["Sleep in heavenly peace",
           "Sleep in heavenly peace"]
        ],
        [
          ["Silent night, holy night",
           "All is calm, all is bright",
           "'Round yon virgin mother and child",
           "Holy infant so tender and mild"],
          ["Sleep in heavenly peace",
           "Sleep in heavenly peace"]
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
          ["O come, all ye faithful, joyful and triumphant,",
           "O come ye, O come ye",
           "to Bethlehem…"],
          ["Come, and behold Him,",
           "born the King of angels!"],
          { "refrain": ["O come, let us adore Him;",
                        "O come, let us adore Him;",
                        "O come, let us adore Him,",
                        "Christ, the Lord!"] }
        ],
        [
          ["O Sing, choirs of angels;",
           "sing in exultation;",
           "sing, all ye citizens of",
           "heaven above!"],
          ["Glory to God,",
           "all glory in the highest!"],
          { "refrain": ["O come, let us adore Him;",
                        "O come, let us adore Him;",
                        "O come, let us adore Him,",
                        "Christ, the Lord!"] }
        ],
        [
          ["All Hail! Lord, we greet Thee",
           "Born this happy morning",
           "O Jesus! for evermore be Thy name adored"],
          ["Word of the Father, now in flesh appearing"],
          { "refrain": ["O come, let us adore Him;",
                        "O come, let us adore Him;",
                        "O come, let us adore Him,",
                        "Christ, the Lord!"] }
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
          ["Angels we have heard on high",
           "Sweetly singing o'er the plains,",
           "And the mountains in reply",
           "Echo back their joyous strains."],
          { "refrain": ["Glo~~~ria, in Ex-cel-sis De~o",
                        "Glo~~~ria, in Ex-cel-sis D~e~o"] }
        ],
        [
          ["Shepherds, why this jubilee?",
           "Why your joyous strains prolong?",
           "Say what may the tidings be,",
           "Which inspire your heav'nly song?"],
          { "refrain": ["Glo~~~ria, in Ex-cel-sis De~o",
                        "Glo~~~ria, in Ex-cel-sis D~e~o"] }
        ],
        [
          ["Come to Bethlehem and see",
           "Him whose birth the angels sing;",
           "Come adore, on bended knee,",
           "Christ, the Lord, the newborn King."],
          { "refrain": ["Glo~~~ria, in Ex-cel-sis De~o",
                        "Glo~~~ria, in Ex-cel-sis D~e~o"] }
        ],
        [
          ["See within a manger laid",
           "Jesus, Lord of heav'n and earth!",
           "Mary, Joseph, lend your aid,",
           "With us sing our Savior's birth."],
          { "refrain": ["Glo~~~ria, in Ex-cel-sis De~o",
                        "Glo~~~ria, in Ex-cel-sis D~e~o"] }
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
          ["Joy to the world the Lord is come",
           "Let earth receive her king",
           "Let every heart prepare Him room"],
          ["And heav'n and nature sing",
           "And heav'n and nature sing",
           "And heav'n and heav'n and nature sing"]
        ],
        [
          ["Joy to the world! the Savior reigns",
           "Let men their songs employ",
           "While fields and floods, rocks, hills and plains"],
          ["Repeat the sounding joy",
           "Repeat the sounding joy",
           "Repeat, repeat the sounding joy"]
        ],
        [
          ["No more let sins and sorrows grow,",
           "nor thorns infest the ground;",
           "he comes to make his blessings flow"],
          ["far as the curse is found,",
           "far as the curse is found,",
           "far as, far as the curse is found."]
        ],
        [
          ["He rules the world with truth and grace,",
           "and makes the nations prove",
           "the glories of his righteousness,"],
          ["and wonders of his love,",
           "and wonders of his love,",
           "and wonders, wonders of his love."]
        ]
      ]
    }
  ],
  "ending": ["圣诞快乐"]
};
