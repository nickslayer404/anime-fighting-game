(function(global){
  "use strict";
  const form=global.CHARACTERS.luffy.forms["gear-second"];
  const combat={
  "source": "gear-second/combat/source.webp",
  "sourceDimensions": [
    1774,
    887
  ],
  "animations": {
    "light": {
      "label": "Light Attack",
      "loop": false,
      "scale": 0.82,
      "playbackRate": 1,
      "combat": true,
      "frames": [
        {
          "src": "gear-second/combat/frames/light-01.png",
          "rect": [
            0,
            0,
            134,
            135
          ],
          "sourceRect": [
            44,
            0,
            134,
            135
          ],
          "pivot": [
            81,
            129
          ],
          "duration": 90
        },
        {
          "src": "gear-second/combat/frames/light-02.png",
          "rect": [
            0,
            0,
            137,
            134
          ],
          "sourceRect": [
            235,
            1,
            137,
            134
          ],
          "pivot": [
            79,
            128
          ],
          "duration": 90
        },
        {
          "src": "gear-second/combat/frames/light-03.png",
          "rect": [
            0,
            0,
            144,
            134
          ],
          "sourceRect": [
            423,
            1,
            144,
            134
          ],
          "pivot": [
            76,
            128
          ],
          "duration": 35
        },
        {
          "src": "gear-second/combat/frames/light-04.png",
          "rect": [
            0,
            0,
            194,
            131
          ],
          "sourceRect": [
            606,
            4,
            194,
            131
          ],
          "pivot": [
            78,
            125
          ],
          "duration": 55
        },
        {
          "src": "gear-second/combat/frames/light-05.png",
          "rect": [
            0,
            0,
            147,
            135
          ],
          "sourceRect": [
            819,
            0,
            147,
            135
          ],
          "pivot": [
            85,
            129
          ],
          "duration": 90
        },
        {
          "src": "gear-second/combat/frames/light-06.png",
          "rect": [
            0,
            0,
            142,
            130
          ],
          "sourceRect": [
            1024,
            5,
            142,
            130
          ],
          "pivot": [
            79,
            124
          ],
          "duration": 180
        }
      ]
    },
    "heavy": {
      "label": "Heavy Attack",
      "loop": false,
      "scale": 0.82,
      "playbackRate": 1,
      "combat": true,
      "frames": [
        {
          "src": "gear-second/combat/frames/heavy-01.png",
          "rect": [
            0,
            0,
            152,
            128
          ],
          "sourceRect": [
            36,
            142,
            152,
            128
          ],
          "pivot": [
            79,
            121
          ],
          "duration": 100
        },
        {
          "src": "gear-second/combat/frames/heavy-02.png",
          "rect": [
            0,
            0,
            152,
            129
          ],
          "sourceRect": [
            230,
            141,
            152,
            129
          ],
          "pivot": [
            81,
            122
          ],
          "duration": 100
        },
        {
          "src": "gear-second/combat/frames/heavy-03.png",
          "rect": [
            0,
            0,
            162,
            132
          ],
          "sourceRect": [
            423,
            139,
            162,
            132
          ],
          "pivot": [
            78,
            126
          ],
          "duration": 100
        },
        {
          "src": "gear-second/combat/frames/heavy-04.png",
          "rect": [
            0,
            0,
            193,
            131
          ],
          "sourceRect": [
            601,
            140,
            193,
            131
          ],
          "pivot": [
            93,
            125
          ],
          "duration": 100
        },
        {
          "src": "gear-second/combat/frames/heavy-05.png",
          "rect": [
            0,
            0,
            170,
            132
          ],
          "sourceRect": [
            813,
            139,
            170,
            132
          ],
          "pivot": [
            93,
            126
          ],
          "duration": 100
        },
        {
          "src": "gear-second/combat/frames/heavy-06.png",
          "rect": [
            0,
            0,
            144,
            127
          ],
          "sourceRect": [
            1026,
            144,
            144,
            127
          ],
          "pivot": [
            72,
            121
          ],
          "duration": 100
        }
      ]
    },
    "airLight": {
      "label": "Aerial Light Attack",
      "loop": false,
      "scale": 0.82,
      "playbackRate": 1,
      "combat": true,
      "frames": [
        {
          "src": "gear-second/combat/frames/airLight-01.png",
          "rect": [
            0,
            0,
            117,
            135
          ],
          "sourceRect": [
            44,
            278,
            117,
            135
          ],
          "pivot": [
            67,
            128
          ],
          "duration": 90
        },
        {
          "src": "gear-second/combat/frames/airLight-02.png",
          "rect": [
            0,
            0,
            131,
            124
          ],
          "sourceRect": [
            222,
            279,
            131,
            124
          ],
          "pivot": [
            73,
            117
          ],
          "duration": 90
        },
        {
          "src": "gear-second/combat/frames/airLight-03.png",
          "rect": [
            0,
            0,
            139,
            133
          ],
          "sourceRect": [
            418,
            277,
            139,
            133
          ],
          "pivot": [
            71,
            126
          ],
          "duration": 35
        },
        {
          "src": "gear-second/combat/frames/airLight-04.png",
          "rect": [
            0,
            0,
            167,
            132
          ],
          "sourceRect": [
            608,
            280,
            167,
            132
          ],
          "pivot": [
            76,
            125
          ],
          "duration": 55
        },
        {
          "src": "gear-second/combat/frames/airLight-05.png",
          "rect": [
            0,
            0,
            130,
            125
          ],
          "sourceRect": [
            829,
            281,
            130,
            125
          ],
          "pivot": [
            69,
            118
          ],
          "duration": 90
        },
        {
          "src": "gear-second/combat/frames/airLight-06.png",
          "rect": [
            0,
            0,
            139,
            131
          ],
          "sourceRect": [
            1021,
            279,
            139,
            131
          ],
          "pivot": [
            70,
            124
          ],
          "duration": 180
        }
      ]
    },
    "airHeavy": {
      "label": "Aerial Heavy Attack",
      "loop": false,
      "scale": 0.82,
      "playbackRate": 1,
      "combat": true,
      "frames": [
        {
          "src": "gear-second/combat/frames/airHeavy-01.png",
          "rect": [
            0,
            0,
            139,
            134
          ],
          "sourceRect": [
            29,
            418,
            139,
            134
          ],
          "pivot": [
            82,
            129
          ],
          "duration": 100
        },
        {
          "src": "gear-second/combat/frames/airHeavy-02.png",
          "rect": [
            0,
            0,
            149,
            138
          ],
          "sourceRect": [
            220,
            414,
            149,
            138
          ],
          "pivot": [
            77,
            131
          ],
          "duration": 100
        },
        {
          "src": "gear-second/combat/frames/airHeavy-03.png",
          "rect": [
            0,
            0,
            181,
            133
          ],
          "sourceRect": [
            407,
            417,
            181,
            133
          ],
          "pivot": [
            76,
            126
          ],
          "duration": 100
        },
        {
          "src": "gear-second/combat/frames/airHeavy-04.png",
          "rect": [
            0,
            0,
            211,
            140
          ],
          "sourceRect": [
            600,
            413,
            211,
            140
          ],
          "pivot": [
            68,
            133
          ],
          "duration": 100
        },
        {
          "src": "gear-second/combat/frames/airHeavy-05.png",
          "rect": [
            0,
            0,
            159,
            150
          ],
          "sourceRect": [
            813,
            413,
            159,
            150
          ],
          "pivot": [
            78,
            143
          ],
          "duration": 100
        },
        {
          "src": "gear-second/combat/frames/airHeavy-06.png",
          "rect": [
            0,
            0,
            146,
            135
          ],
          "sourceRect": [
            1014,
            420,
            146,
            135
          ],
          "pivot": [
            72,
            128
          ],
          "duration": 100
        }
      ]
    },
    "block": {
      "label": "Block",
      "loop": true,
      "scale": 0.82,
      "playbackRate": 1,
      "combat": true,
      "frames": [
        {
          "src": "gear-second/combat/frames/block-01.png",
          "rect": [
            0,
            0,
            122,
            117
          ],
          "sourceRect": [
            39,
            553,
            122,
            117
          ],
          "pivot": [
            72,
            112
          ],
          "duration": 150
        },
        {
          "src": "gear-second/combat/frames/block-02.png",
          "rect": [
            0,
            0,
            130,
            121
          ],
          "sourceRect": [
            183,
            549,
            130,
            121
          ],
          "pivot": [
            70,
            116
          ],
          "duration": 150
        },
        {
          "src": "gear-second/combat/frames/block-03.png",
          "rect": [
            0,
            0,
            128,
            114
          ],
          "sourceRect": [
            340,
            556,
            128,
            114
          ],
          "pivot": [
            70,
            109
          ],
          "duration": 150
        },
        {
          "src": "gear-second/combat/frames/block-04.png",
          "rect": [
            0,
            0,
            129,
            118
          ],
          "sourceRect": [
            502,
            552,
            129,
            118
          ],
          "pivot": [
            64,
            113
          ],
          "duration": 150
        }
      ]
    },
    "special": {
      "label": "Special Attack",
      "loop": false,
      "scale": 0.82,
      "playbackRate": 1,
      "combat": true,
      "frames": [
        {
          "src": "gear-second/combat/frames/special-01.png",
          "rect": [
            0,
            0,
            130,
            107
          ],
          "sourceRect": [
            13,
            671,
            130,
            107
          ],
          "pivot": [
            79,
            103
          ],
          "duration": 130
        },
        {
          "src": "gear-second/combat/frames/special-02.png",
          "rect": [
            0,
            0,
            132,
            104
          ],
          "sourceRect": [
            167,
            674,
            132,
            104
          ],
          "pivot": [
            77,
            99
          ],
          "duration": 130
        },
        {
          "src": "gear-second/combat/frames/special-03.png",
          "rect": [
            0,
            0,
            125,
            108
          ],
          "sourceRect": [
            323,
            670,
            125,
            108
          ],
          "pivot": [
            72,
            102
          ],
          "duration": 130
        },
        {
          "src": "gear-second/combat/frames/special-04.png",
          "rect": [
            0,
            0,
            177,
            108
          ],
          "sourceRect": [
            480,
            671,
            177,
            108
          ],
          "pivot": [
            75,
            103
          ],
          "duration": 155
        },
        {
          "src": "gear-second/combat/frames/special-05.png",
          "rect": [
            0,
            0,
            189,
            117
          ],
          "sourceRect": [
            659,
            663,
            189,
            117
          ],
          "pivot": [
            79,
            112
          ],
          "duration": 155
        },
        {
          "src": "gear-second/combat/frames/special-06.png",
          "rect": [
            0,
            0,
            214,
            119
          ],
          "sourceRect": [
            853,
            662,
            214,
            119
          ],
          "pivot": [
            80,
            114
          ],
          "duration": 155
        },
        {
          "src": "gear-second/combat/frames/special-07.png",
          "rect": [
            0,
            0,
            182,
            119
          ],
          "sourceRect": [
            1076,
            662,
            182,
            119
          ],
          "pivot": [
            77,
            114
          ],
          "duration": 130
        },
        {
          "src": "gear-second/combat/frames/special-08.png",
          "rect": [
            0,
            0,
            130,
            116
          ],
          "sourceRect": [
            1270,
            665,
            130,
            116
          ],
          "pivot": [
            71,
            111
          ],
          "duration": 130
        },
        {
          "src": "gear-second/combat/frames/special-09.png",
          "rect": [
            0,
            0,
            155,
            120
          ],
          "sourceRect": [
            1422,
            662,
            155,
            120
          ],
          "pivot": [
            73,
            115
          ],
          "duration": 130
        },
        {
          "src": "gear-second/combat/frames/special-10.png",
          "rect": [
            0,
            0,
            129,
            117
          ],
          "sourceRect": [
            1602,
            666,
            129,
            117
          ],
          "pivot": [
            66,
            112
          ],
          "duration": 130
        }
      ]
    },
    "hit": {
      "label": "Hit Reaction",
      "loop": false,
      "scale": 0.82,
      "playbackRate": 1,
      "combat": true,
      "frames": [
        {
          "src": "gear-second/combat/frames/hit-01.png",
          "rect": [
            0,
            0,
            125,
            108
          ],
          "sourceRect": [
            50,
            779,
            125,
            108
          ],
          "pivot": [
            68,
            103
          ],
          "duration": 90
        },
        {
          "src": "gear-second/combat/frames/hit-02.png",
          "rect": [
            0,
            0,
            131,
            108
          ],
          "sourceRect": [
            192,
            779,
            131,
            108
          ],
          "pivot": [
            75,
            103
          ],
          "duration": 90
        },
        {
          "src": "gear-second/combat/frames/hit-03.png",
          "rect": [
            0,
            0,
            128,
            106
          ],
          "sourceRect": [
            339,
            781,
            128,
            106
          ],
          "pivot": [
            76,
            101
          ],
          "duration": 100
        },
        {
          "src": "gear-second/combat/frames/hit-04.png",
          "rect": [
            0,
            0,
            127,
            96
          ],
          "sourceRect": [
            500,
            791,
            127,
            96
          ],
          "pivot": [
            64,
            91
          ],
          "duration": 100
        }
      ]
    }
  }
};
  form.combatSource=combat.source;
  form.animations={...form.animations,...combat.animations};
})(window);
