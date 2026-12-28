(function(global){
  "use strict";
  const c=global.CHARACTERS.luffy;
  c.forms={...c.forms, "gear-second": {
  "id": "gear-second",
  "name": "Gear Second",
  "source": "gear-second/source.webp",
  "sourceDimensions": [
    1774,
    887
  ],
  "bakedAura": true,
  "animations": {
    "idle": {
      "label": "Idle",
      "loop": true,
      "scale": 0.74,
      "playbackRate": 1,
      "frames": [
        {
          "src": "gear-second/frames/idle-01.png",
          "rect": [
            0,
            0,
            128,
            156
          ],
          "sourceRect": [
            387,
            0,
            128,
            156
          ],
          "pivot": [
            71,
            151
          ],
          "duration": 140
        },
        {
          "src": "gear-second/frames/idle-02.png",
          "rect": [
            0,
            0,
            128,
            149
          ],
          "sourceRect": [
            590,
            8,
            128,
            149
          ],
          "pivot": [
            69,
            144
          ],
          "duration": 140
        },
        {
          "src": "gear-second/frames/idle-03.png",
          "rect": [
            0,
            0,
            129,
            148
          ],
          "sourceRect": [
            791,
            9,
            129,
            148
          ],
          "pivot": [
            69,
            143
          ],
          "duration": 140
        },
        {
          "src": "gear-second/frames/idle-04.png",
          "rect": [
            0,
            0,
            130,
            148
          ],
          "sourceRect": [
            991,
            9,
            130,
            148
          ],
          "pivot": [
            69,
            143
          ],
          "duration": 140
        },
        {
          "src": "gear-second/frames/idle-05.png",
          "rect": [
            0,
            0,
            129,
            149
          ],
          "sourceRect": [
            1190,
            8,
            129,
            149
          ],
          "pivot": [
            71,
            144
          ],
          "duration": 140
        },
        {
          "src": "gear-second/frames/idle-06.png",
          "rect": [
            0,
            0,
            128,
            153
          ],
          "sourceRect": [
            1390,
            4,
            128,
            153
          ],
          "pivot": [
            71,
            148
          ],
          "duration": 140
        }
      ]
    },
    "walk": {
      "label": "Walk",
      "loop": true,
      "scale": 0.74,
      "playbackRate": 1,
      "frames": [
        {
          "src": "gear-second/frames/walk-01.png",
          "rect": [
            0,
            0,
            114,
            158
          ],
          "sourceRect": [
            392,
            162,
            114,
            158
          ],
          "pivot": [
            59,
            153
          ],
          "duration": 95
        },
        {
          "src": "gear-second/frames/walk-02.png",
          "rect": [
            0,
            0,
            117,
            157
          ],
          "sourceRect": [
            590,
            163,
            117,
            157
          ],
          "pivot": [
            62,
            152
          ],
          "duration": 95
        },
        {
          "src": "gear-second/frames/walk-03.png",
          "rect": [
            0,
            0,
            116,
            157
          ],
          "sourceRect": [
            795,
            163,
            116,
            157
          ],
          "pivot": [
            62,
            153
          ],
          "duration": 95
        },
        {
          "src": "gear-second/frames/walk-04.png",
          "rect": [
            0,
            0,
            116,
            155
          ],
          "sourceRect": [
            999,
            166,
            116,
            155
          ],
          "pivot": [
            63,
            151
          ],
          "duration": 95
        },
        {
          "src": "gear-second/frames/walk-05.png",
          "rect": [
            0,
            0,
            115,
            155
          ],
          "sourceRect": [
            1201,
            167,
            115,
            155
          ],
          "pivot": [
            64,
            151
          ],
          "duration": 95
        },
        {
          "src": "gear-second/frames/walk-06.png",
          "rect": [
            0,
            0,
            119,
            154
          ],
          "sourceRect": [
            1399,
            167,
            119,
            154
          ],
          "pivot": [
            66,
            150
          ],
          "duration": 95
        }
      ]
    },
    "run": {
      "label": "Run",
      "loop": true,
      "scale": 0.74,
      "playbackRate": 1,
      "frames": [
        {
          "src": "gear-second/frames/run-01.png",
          "rect": [
            0,
            0,
            150,
            144
          ],
          "sourceRect": [
            322,
            328,
            150,
            144
          ],
          "pivot": [
            79,
            139
          ],
          "duration": 75
        },
        {
          "src": "gear-second/frames/run-02.png",
          "rect": [
            0,
            0,
            152,
            144
          ],
          "sourceRect": [
            506,
            328,
            152,
            144
          ],
          "pivot": [
            77,
            138
          ],
          "duration": 75
        },
        {
          "src": "gear-second/frames/run-03.png",
          "rect": [
            0,
            0,
            159,
            143
          ],
          "sourceRect": [
            680,
            330,
            159,
            143
          ],
          "pivot": [
            86,
            136
          ],
          "duration": 75
        },
        {
          "src": "gear-second/frames/run-04.png",
          "rect": [
            0,
            0,
            151,
            144
          ],
          "sourceRect": [
            866,
            328,
            151,
            144
          ],
          "pivot": [
            86,
            140
          ],
          "duration": 75
        },
        {
          "src": "gear-second/frames/run-05.png",
          "rect": [
            0,
            0,
            165,
            139
          ],
          "sourceRect": [
            1039,
            333,
            165,
            139
          ],
          "pivot": [
            88,
            134
          ],
          "duration": 75
        },
        {
          "src": "gear-second/frames/run-06.png",
          "rect": [
            0,
            0,
            164,
            138
          ],
          "sourceRect": [
            1217,
            334,
            164,
            138
          ],
          "pivot": [
            91,
            134
          ],
          "duration": 75
        },
        {
          "src": "gear-second/frames/run-07.png",
          "rect": [
            0,
            0,
            165,
            134
          ],
          "sourceRect": [
            1382,
            339,
            165,
            134
          ],
          "pivot": [
            97,
            130
          ],
          "duration": 75
        },
        {
          "src": "gear-second/frames/run-08.png",
          "rect": [
            0,
            0,
            166,
            140
          ],
          "sourceRect": [
            1556,
            333,
            166,
            140
          ],
          "pivot": [
            101,
            136
          ],
          "duration": 75
        }
      ]
    },
    "jump": {
      "label": "Jump",
      "loop": false,
      "scale": 0.74,
      "playbackRate": 1,
      "frames": [
        {
          "src": "gear-second/frames/jump-01.png",
          "rect": [
            0,
            0,
            123,
            145
          ],
          "sourceRect": [
            381,
            483,
            123,
            145
          ],
          "pivot": [
            66,
            140
          ],
          "duration": 95
        },
        {
          "src": "gear-second/frames/jump-02.png",
          "rect": [
            0,
            0,
            138,
            146
          ],
          "sourceRect": [
            575,
            486,
            138,
            146
          ],
          "pivot": [
            66,
            140
          ],
          "duration": 95
        },
        {
          "src": "gear-second/frames/jump-03.png",
          "rect": [
            0,
            0,
            131,
            119
          ],
          "sourceRect": [
            774,
            476,
            131,
            119
          ],
          "pivot": [
            67,
            114
          ],
          "duration": 95
        },
        {
          "src": "gear-second/frames/jump-04.png",
          "rect": [
            0,
            0,
            131,
            127
          ],
          "sourceRect": [
            986,
            477,
            131,
            127
          ],
          "pivot": [
            63,
            122
          ],
          "duration": 95
        },
        {
          "src": "gear-second/frames/jump-05.png",
          "rect": [
            0,
            0,
            131,
            130
          ],
          "sourceRect": [
            1189,
            503,
            131,
            130
          ],
          "pivot": [
            67,
            126
          ],
          "duration": 95
        },
        {
          "src": "gear-second/frames/jump-06.png",
          "rect": [
            0,
            0,
            134,
            121
          ],
          "sourceRect": [
            1398,
            514,
            134,
            121
          ],
          "pivot": [
            68,
            116
          ],
          "duration": 95
        }
      ]
    },
    "crouch": {
      "label": "Crouch",
      "loop": false,
      "scale": 0.74,
      "playbackRate": 1,
      "frames": [
        {
          "src": "gear-second/frames/crouch-01.png",
          "rect": [
            0,
            0,
            114,
            119
          ],
          "sourceRect": [
            393,
            628,
            114,
            119
          ],
          "pivot": [
            56,
            117
          ],
          "duration": 70
        },
        {
          "src": "gear-second/frames/crouch-02.png",
          "rect": [
            0,
            0,
            129,
            109
          ],
          "sourceRect": [
            583,
            640,
            129,
            109
          ],
          "pivot": [
            67,
            105
          ],
          "duration": 70
        },
        {
          "src": "gear-second/frames/crouch-03.png",
          "rect": [
            0,
            0,
            131,
            105
          ],
          "sourceRect": [
            778,
            644,
            131,
            105
          ],
          "pivot": [
            68,
            101
          ],
          "duration": 70
        },
        {
          "src": "gear-second/frames/crouch-04.png",
          "rect": [
            0,
            0,
            120,
            116
          ],
          "sourceRect": [
            969,
            633,
            120,
            116
          ],
          "pivot": [
            61,
            112
          ],
          "duration": 70
        }
      ]
    },
    "landing": {
      "label": "Landing",
      "loop": false,
      "scale": 0.74,
      "playbackRate": 1,
      "frames": [
        {
          "src": "gear-second/frames/landing-01.png",
          "rect": [
            0,
            0,
            111,
            126
          ],
          "sourceRect": [
            390,
            746,
            111,
            126
          ],
          "pivot": [
            63,
            121
          ],
          "duration": 40
        },
        {
          "src": "gear-second/frames/landing-02.png",
          "rect": [
            0,
            0,
            127,
            129
          ],
          "sourceRect": [
            580,
            756,
            127,
            129
          ],
          "pivot": [
            68,
            124
          ],
          "duration": 40
        },
        {
          "src": "gear-second/frames/landing-03.png",
          "rect": [
            0,
            0,
            174,
            114
          ],
          "sourceRect": [
            746,
            773,
            174,
            114
          ],
          "pivot": [
            95,
            108
          ],
          "duration": 40
        },
        {
          "src": "gear-second/frames/landing-04.png",
          "rect": [
            0,
            0,
            149,
            115
          ],
          "sourceRect": [
            956,
            772,
            149,
            115
          ],
          "pivot": [
            75,
            109
          ],
          "duration": 40
        }
      ]
    }
  }
}};
})(window);
