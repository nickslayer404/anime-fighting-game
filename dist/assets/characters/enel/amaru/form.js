(function(global){
  "use strict";
  const c=global.CHARACTERS.enel;
  c.forms={...c.forms, "amaru": {
  "id": "amaru",
  "name": "Amaru",
  "source": "amaru/source.webp",
  "sourceDimensions": [
    1774,
    887
  ],
  "bakedAura": true,
  "animations": {
    "idle": {
      "label": "Idle",
      "loop": true,
      "scale": 0.98,
      "playbackRate": 1,
      "frames": [
        {
          "src": "amaru/frames/idle-01.png",
          "rect": [
            0,
            0,
            153,
            154
          ],
          "sourceRect": [
            209,
            0,
            153,
            154
          ],
          "pivot": [
            81,
            149
          ],
          "duration": 140
        },
        {
          "src": "amaru/frames/idle-02.png",
          "rect": [
            0,
            0,
            146,
            154
          ],
          "sourceRect": [
            419,
            0,
            146,
            154
          ],
          "pivot": [
            77,
            149
          ],
          "duration": 140
        },
        {
          "src": "amaru/frames/idle-03.png",
          "rect": [
            0,
            0,
            152,
            153
          ],
          "sourceRect": [
            618,
            1,
            152,
            153
          ],
          "pivot": [
            81,
            149
          ],
          "duration": 140
        },
        {
          "src": "amaru/frames/idle-04.png",
          "rect": [
            0,
            0,
            150,
            154
          ],
          "sourceRect": [
            823,
            0,
            150,
            154
          ],
          "pivot": [
            79,
            150
          ],
          "duration": 140
        },
        {
          "src": "amaru/frames/idle-05.png",
          "rect": [
            0,
            0,
            152,
            153
          ],
          "sourceRect": [
            1026,
            1,
            152,
            153
          ],
          "pivot": [
            80,
            149
          ],
          "duration": 140
        },
        {
          "src": "amaru/frames/idle-06.png",
          "rect": [
            0,
            0,
            151,
            154
          ],
          "sourceRect": [
            1222,
            0,
            151,
            154
          ],
          "pivot": [
            79,
            150
          ],
          "duration": 140
        }
      ]
    },
    "walk": {
      "label": "Walk",
      "loop": true,
      "scale": 0.98,
      "playbackRate": 1,
      "frames": [
        {
          "src": "amaru/frames/walk-01.png",
          "rect": [
            0,
            0,
            143,
            148
          ],
          "sourceRect": [
            213,
            167,
            143,
            148
          ],
          "pivot": [
            72,
            143
          ],
          "duration": 95
        },
        {
          "src": "amaru/frames/walk-02.png",
          "rect": [
            0,
            0,
            136,
            148
          ],
          "sourceRect": [
            425,
            167,
            136,
            148
          ],
          "pivot": [
            64,
            143
          ],
          "duration": 95
        },
        {
          "src": "amaru/frames/walk-03.png",
          "rect": [
            0,
            0,
            137,
            146
          ],
          "sourceRect": [
            628,
            169,
            137,
            146
          ],
          "pivot": [
            64,
            141
          ],
          "duration": 95
        },
        {
          "src": "amaru/frames/walk-04.png",
          "rect": [
            0,
            0,
            138,
            146
          ],
          "sourceRect": [
            838,
            169,
            138,
            146
          ],
          "pivot": [
            61,
            141
          ],
          "duration": 95
        },
        {
          "src": "amaru/frames/walk-05.png",
          "rect": [
            0,
            0,
            135,
            144
          ],
          "sourceRect": [
            1039,
            171,
            135,
            144
          ],
          "pivot": [
            61,
            139
          ],
          "duration": 95
        },
        {
          "src": "amaru/frames/walk-06.png",
          "rect": [
            0,
            0,
            137,
            145
          ],
          "sourceRect": [
            1232,
            170,
            137,
            145
          ],
          "pivot": [
            68,
            140
          ],
          "duration": 95
        }
      ]
    },
    "run": {
      "label": "Run",
      "loop": true,
      "scale": 0.98,
      "playbackRate": 1,
      "frames": [
        {
          "src": "amaru/frames/run-01.png",
          "rect": [
            0,
            0,
            156,
            131
          ],
          "sourceRect": [
            208,
            328,
            156,
            131
          ],
          "pivot": [
            71,
            126
          ],
          "duration": 75
        },
        {
          "src": "amaru/frames/run-02.png",
          "rect": [
            0,
            0,
            165,
            130
          ],
          "sourceRect": [
            397,
            329,
            165,
            130
          ],
          "pivot": [
            76,
            125
          ],
          "duration": 75
        },
        {
          "src": "amaru/frames/run-03.png",
          "rect": [
            0,
            0,
            152,
            129
          ],
          "sourceRect": [
            591,
            330,
            152,
            129
          ],
          "pivot": [
            76,
            124
          ],
          "duration": 75
        },
        {
          "src": "amaru/frames/run-04.png",
          "rect": [
            0,
            0,
            151,
            131
          ],
          "sourceRect": [
            781,
            328,
            151,
            131
          ],
          "pivot": [
            78,
            126
          ],
          "duration": 75
        },
        {
          "src": "amaru/frames/run-05.png",
          "rect": [
            0,
            0,
            166,
            132
          ],
          "sourceRect": [
            972,
            327,
            166,
            132
          ],
          "pivot": [
            84,
            127
          ],
          "duration": 75
        },
        {
          "src": "amaru/frames/run-06.png",
          "rect": [
            0,
            0,
            171,
            133
          ],
          "sourceRect": [
            1163,
            326,
            171,
            133
          ],
          "pivot": [
            89,
            128
          ],
          "duration": 75
        },
        {
          "src": "amaru/frames/run-07.png",
          "rect": [
            0,
            0,
            170,
            132
          ],
          "sourceRect": [
            1366,
            327,
            170,
            132
          ],
          "pivot": [
            89,
            127
          ],
          "duration": 75
        },
        {
          "src": "amaru/frames/run-08.png",
          "rect": [
            0,
            0,
            183,
            133
          ],
          "sourceRect": [
            1562,
            326,
            183,
            133
          ],
          "pivot": [
            94,
            128
          ],
          "duration": 75
        }
      ]
    },
    "jump": {
      "label": "Jump",
      "loop": false,
      "scale": 0.98,
      "playbackRate": 1,
      "frames": [
        {
          "src": "amaru/frames/jump-01.png",
          "rect": [
            0,
            0,
            147,
            120
          ],
          "sourceRect": [
            210,
            506,
            147,
            120
          ],
          "pivot": [
            76,
            115
          ],
          "duration": 95
        },
        {
          "src": "amaru/frames/jump-02.png",
          "rect": [
            0,
            0,
            145,
            137
          ],
          "sourceRect": [
            411,
            483,
            145,
            137
          ],
          "pivot": [
            76,
            131
          ],
          "duration": 95
        },
        {
          "src": "amaru/frames/jump-03.png",
          "rect": [
            0,
            0,
            154,
            137
          ],
          "sourceRect": [
            617,
            469,
            154,
            137
          ],
          "pivot": [
            79,
            119
          ],
          "duration": 95
        },
        {
          "src": "amaru/frames/jump-04.png",
          "rect": [
            0,
            0,
            167,
            156
          ],
          "sourceRect": [
            813,
            459,
            167,
            156
          ],
          "pivot": [
            81,
            126
          ],
          "duration": 95
        },
        {
          "src": "amaru/frames/jump-05.png",
          "rect": [
            0,
            0,
            154,
            137
          ],
          "sourceRect": [
            1023,
            476,
            154,
            137
          ],
          "pivot": [
            77,
            131
          ],
          "duration": 95
        },
        {
          "src": "amaru/frames/jump-06.png",
          "rect": [
            0,
            0,
            151,
            123
          ],
          "sourceRect": [
            1239,
            503,
            151,
            123
          ],
          "pivot": [
            76,
            118
          ],
          "duration": 95
        }
      ]
    },
    "crouch": {
      "label": "Crouch",
      "loop": false,
      "scale": 0.98,
      "playbackRate": 1,
      "frames": [
        {
          "src": "amaru/frames/crouch-01.png",
          "rect": [
            0,
            0,
            135,
            119
          ],
          "sourceRect": [
            212,
            627,
            135,
            119
          ],
          "pivot": [
            68,
            114
          ],
          "duration": 70
        },
        {
          "src": "amaru/frames/crouch-02.png",
          "rect": [
            0,
            0,
            141,
            99
          ],
          "sourceRect": [
            413,
            647,
            141,
            99
          ],
          "pivot": [
            76,
            94
          ],
          "duration": 70
        },
        {
          "src": "amaru/frames/crouch-03.png",
          "rect": [
            0,
            0,
            142,
            95
          ],
          "sourceRect": [
            620,
            651,
            142,
            95
          ],
          "pivot": [
            73,
            90
          ],
          "duration": 70
        },
        {
          "src": "amaru/frames/crouch-04.png",
          "rect": [
            0,
            0,
            152,
            92
          ],
          "sourceRect": [
            829,
            654,
            152,
            92
          ],
          "pivot": [
            78,
            87
          ],
          "duration": 70
        }
      ]
    },
    "landing": {
      "label": "Landing",
      "loop": false,
      "scale": 0.98,
      "playbackRate": 1,
      "frames": [
        {
          "src": "amaru/frames/landing-01.png",
          "rect": [
            0,
            0,
            145,
            124
          ],
          "sourceRect": [
            212,
            756,
            145,
            124
          ],
          "pivot": [
            70,
            120
          ],
          "duration": 40
        },
        {
          "src": "amaru/frames/landing-02.png",
          "rect": [
            0,
            0,
            162,
            113
          ],
          "sourceRect": [
            399,
            767,
            162,
            113
          ],
          "pivot": [
            87,
            109
          ],
          "duration": 40
        },
        {
          "src": "amaru/frames/landing-03.png",
          "rect": [
            0,
            0,
            167,
            108
          ],
          "sourceRect": [
            608,
            772,
            167,
            108
          ],
          "pivot": [
            85,
            104
          ],
          "duration": 40
        },
        {
          "src": "amaru/frames/landing-04.png",
          "rect": [
            0,
            0,
            143,
            124
          ],
          "sourceRect": [
            834,
            756,
            143,
            124
          ],
          "pivot": [
            74,
            120
          ],
          "duration": 40
        }
      ]
    }
  }
}};
})(window);
