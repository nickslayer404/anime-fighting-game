(function(global){
  "use strict";
  const form=global.CHARACTERS.enel.forms["amaru"];
  const combat={
  "source": "amaru/combat/source.webp",
  "sourceDimensions": [
    1774,
    887
  ],
  "animations": {
    "light": {
      "label": "Light Attack",
      "loop": false,
      "scale": 1.15,
      "playbackRate": 1,
      "combat": true,
      "frames": [
        {
          "src": "amaru/combat/frames/light-01.png",
          "rect": [
            0,
            0,
            111,
            134
          ],
          "sourceRect": [
            67,
            1,
            111,
            134
          ],
          "pivot": [
            56,
            127
          ],
          "duration": 90
        },
        {
          "src": "amaru/combat/frames/light-02.png",
          "rect": [
            0,
            0,
            115,
            131
          ],
          "sourceRect": [
            257,
            3,
            115,
            131
          ],
          "pivot": [
            56,
            124
          ],
          "duration": 90
        },
        {
          "src": "amaru/combat/frames/light-03.png",
          "rect": [
            0,
            0,
            138,
            131
          ],
          "sourceRect": [
            442,
            3,
            138,
            131
          ],
          "pivot": [
            59,
            124
          ],
          "duration": 90
        },
        {
          "src": "amaru/combat/frames/light-04.png",
          "rect": [
            0,
            0,
            155,
            132
          ],
          "sourceRect": [
            632,
            2,
            155,
            132
          ],
          "pivot": [
            63,
            125
          ],
          "duration": 90
        },
        {
          "src": "amaru/combat/frames/light-05.png",
          "rect": [
            0,
            0,
            129,
            131
          ],
          "sourceRect": [
            845,
            3,
            129,
            131
          ],
          "pivot": [
            63,
            124
          ],
          "duration": 90
        },
        {
          "src": "amaru/combat/frames/light-06.png",
          "rect": [
            0,
            0,
            113,
            133
          ],
          "sourceRect": [
            1037,
            2,
            113,
            133
          ],
          "pivot": [
            61,
            126
          ],
          "duration": 90
        }
      ]
    },
    "heavy": {
      "label": "Heavy Attack",
      "loop": false,
      "scale": 1.15,
      "playbackRate": 1,
      "combat": true,
      "frames": [
        {
          "src": "amaru/combat/frames/heavy-01.png",
          "rect": [
            0,
            0,
            118,
            128
          ],
          "sourceRect": [
            64,
            136,
            118,
            128
          ],
          "pivot": [
            61,
            121
          ],
          "duration": 100
        },
        {
          "src": "amaru/combat/frames/heavy-02.png",
          "rect": [
            0,
            0,
            135,
            127
          ],
          "sourceRect": [
            242,
            137,
            135,
            127
          ],
          "pivot": [
            68,
            120
          ],
          "duration": 100
        },
        {
          "src": "amaru/combat/frames/heavy-03.png",
          "rect": [
            0,
            0,
            144,
            126
          ],
          "sourceRect": [
            428,
            137,
            144,
            126
          ],
          "pivot": [
            72,
            120
          ],
          "duration": 100
        },
        {
          "src": "amaru/combat/frames/heavy-04.png",
          "rect": [
            0,
            0,
            195,
            127
          ],
          "sourceRect": [
            613,
            137,
            195,
            127
          ],
          "pivot": [
            82,
            121
          ],
          "duration": 100
        },
        {
          "src": "amaru/combat/frames/heavy-05.png",
          "rect": [
            0,
            0,
            186,
            127
          ],
          "sourceRect": [
            820,
            137,
            186,
            127
          ],
          "pivot": [
            87,
            120
          ],
          "duration": 100
        },
        {
          "src": "amaru/combat/frames/heavy-06.png",
          "rect": [
            0,
            0,
            133,
            127
          ],
          "sourceRect": [
            1039,
            137,
            133,
            127
          ],
          "pivot": [
            66,
            120
          ],
          "duration": 100
        }
      ]
    },
    "airLight": {
      "label": "Aerial Light Attack",
      "loop": false,
      "scale": 1.15,
      "playbackRate": 1,
      "combat": true,
      "frames": [
        {
          "src": "amaru/combat/frames/airLight-01.png",
          "rect": [
            0,
            0,
            96,
            122
          ],
          "sourceRect": [
            69,
            264,
            96,
            122
          ],
          "pivot": [
            50,
            116
          ],
          "duration": 90
        },
        {
          "src": "amaru/combat/frames/airLight-02.png",
          "rect": [
            0,
            0,
            92,
            120
          ],
          "sourceRect": [
            253,
            264,
            92,
            120
          ],
          "pivot": [
            52,
            114
          ],
          "duration": 90
        },
        {
          "src": "amaru/combat/frames/airLight-03.png",
          "rect": [
            0,
            0,
            101,
            115
          ],
          "sourceRect": [
            435,
            262,
            101,
            115
          ],
          "pivot": [
            49,
            108
          ],
          "duration": 90
        },
        {
          "src": "amaru/combat/frames/airLight-04.png",
          "rect": [
            0,
            0,
            123,
            113
          ],
          "sourceRect": [
            636,
            261,
            123,
            113
          ],
          "pivot": [
            56,
            106
          ],
          "duration": 90
        },
        {
          "src": "amaru/combat/frames/airLight-05.png",
          "rect": [
            0,
            0,
            117,
            117
          ],
          "sourceRect": [
            841,
            268,
            117,
            117
          ],
          "pivot": [
            59,
            110
          ],
          "duration": 90
        },
        {
          "src": "amaru/combat/frames/airLight-06.png",
          "rect": [
            0,
            0,
            115,
            108
          ],
          "sourceRect": [
            1039,
            280,
            115,
            108
          ],
          "pivot": [
            57,
            101
          ],
          "duration": 90
        }
      ]
    },
    "airHeavy": {
      "label": "Aerial Heavy Attack",
      "loop": false,
      "scale": 1.15,
      "playbackRate": 1,
      "combat": true,
      "frames": [
        {
          "src": "amaru/combat/frames/airHeavy-01.png",
          "rect": [
            0,
            0,
            100,
            130
          ],
          "sourceRect": [
            67,
            387,
            100,
            130
          ],
          "pivot": [
            53,
            123
          ],
          "duration": 100
        },
        {
          "src": "amaru/combat/frames/airHeavy-02.png",
          "rect": [
            0,
            0,
            113,
            126
          ],
          "sourceRect": [
            245,
            387,
            113,
            126
          ],
          "pivot": [
            61,
            119
          ],
          "duration": 100
        },
        {
          "src": "amaru/combat/frames/airHeavy-03.png",
          "rect": [
            0,
            0,
            137,
            109
          ],
          "sourceRect": [
            428,
            382,
            137,
            109
          ],
          "pivot": [
            55,
            102
          ],
          "duration": 100
        },
        {
          "src": "amaru/combat/frames/airHeavy-04.png",
          "rect": [
            0,
            0,
            163,
            132
          ],
          "sourceRect": [
            616,
            382,
            163,
            132
          ],
          "pivot": [
            67,
            125
          ],
          "duration": 100
        },
        {
          "src": "amaru/combat/frames/airHeavy-05.png",
          "rect": [
            0,
            0,
            141,
            126
          ],
          "sourceRect": [
            829,
            392,
            141,
            126
          ],
          "pivot": [
            58,
            119
          ],
          "duration": 100
        },
        {
          "src": "amaru/combat/frames/airHeavy-06.png",
          "rect": [
            0,
            0,
            106,
            117
          ],
          "sourceRect": [
            1043,
            403,
            106,
            117
          ],
          "pivot": [
            52,
            110
          ],
          "duration": 100
        }
      ]
    },
    "block": {
      "label": "Block",
      "loop": true,
      "scale": 1.15,
      "playbackRate": 1,
      "combat": true,
      "frames": [
        {
          "src": "amaru/combat/frames/block-01.png",
          "rect": [
            0,
            0,
            107,
            113
          ],
          "sourceRect": [
            66,
            522,
            107,
            113
          ],
          "pivot": [
            53,
            106
          ],
          "duration": 225
        },
        {
          "src": "amaru/combat/frames/block-02.png",
          "rect": [
            0,
            0,
            108,
            112
          ],
          "sourceRect": [
            235,
            523,
            108,
            112
          ],
          "pivot": [
            55,
            105
          ],
          "duration": 225
        },
        {
          "src": "amaru/combat/frames/block-03.png",
          "rect": [
            0,
            0,
            110,
            110
          ],
          "sourceRect": [
            412,
            525,
            110,
            110
          ],
          "pivot": [
            54,
            103
          ],
          "duration": 225
        },
        {
          "src": "amaru/combat/frames/block-04.png",
          "rect": [
            0,
            0,
            106,
            112
          ],
          "sourceRect": [
            597,
            523,
            106,
            112
          ],
          "pivot": [
            53,
            106
          ],
          "duration": 225
        }
      ]
    },
    "special": {
      "label": "Special Attack",
      "loop": false,
      "scale": 1.15,
      "playbackRate": 1,
      "combat": true,
      "frames": [
        {
          "src": "amaru/combat/frames/special-01.png",
          "rect": [
            0,
            0,
            114,
            115
          ],
          "sourceRect": [
            57,
            639,
            114,
            115
          ],
          "pivot": [
            60,
            108
          ],
          "duration": 130
        },
        {
          "src": "amaru/combat/frames/special-02.png",
          "rect": [
            0,
            0,
            112,
            116
          ],
          "sourceRect": [
            209,
            638,
            112,
            116
          ],
          "pivot": [
            58,
            109
          ],
          "duration": 130
        },
        {
          "src": "amaru/combat/frames/special-03.png",
          "rect": [
            0,
            0,
            133,
            121
          ],
          "sourceRect": [
            366,
            633,
            133,
            121
          ],
          "pivot": [
            54,
            114
          ],
          "duration": 65
        },
        {
          "src": "amaru/combat/frames/special-04.png",
          "rect": [
            0,
            0,
            130,
            122
          ],
          "sourceRect": [
            529,
            632,
            130,
            122
          ],
          "pivot": [
            65,
            115
          ],
          "duration": 65
        },
        {
          "src": "amaru/combat/frames/special-05.png",
          "rect": [
            0,
            0,
            131,
            127
          ],
          "sourceRect": [
            701,
            627,
            131,
            127
          ],
          "pivot": [
            58,
            120
          ],
          "duration": 70
        },
        {
          "src": "amaru/combat/frames/special-06.png",
          "rect": [
            0,
            0,
            156,
            124
          ],
          "sourceRect": [
            867,
            630,
            156,
            124
          ],
          "pivot": [
            63,
            117
          ],
          "duration": 85
        },
        {
          "src": "amaru/combat/frames/special-07.png",
          "rect": [
            0,
            0,
            189,
            122
          ],
          "sourceRect": [
            1039,
            632,
            189,
            122
          ],
          "pivot": [
            66,
            115
          ],
          "duration": 155
        },
        {
          "src": "amaru/combat/frames/special-08.png",
          "rect": [
            0,
            0,
            190,
            123
          ],
          "sourceRect": [
            1234,
            631,
            190,
            123
          ],
          "pivot": [
            71,
            116
          ],
          "duration": 85
        },
        {
          "src": "amaru/combat/frames/special-09.png",
          "rect": [
            0,
            0,
            146,
            120
          ],
          "sourceRect": [
            1442,
            634,
            146,
            120
          ],
          "pivot": [
            57,
            113
          ],
          "duration": 70
        },
        {
          "src": "amaru/combat/frames/special-10.png",
          "rect": [
            0,
            0,
            104,
            121
          ],
          "sourceRect": [
            1624,
            633,
            104,
            121
          ],
          "pivot": [
            54,
            114
          ],
          "duration": 130
        }
      ]
    },
    "hit": {
      "label": "Hit Reaction",
      "loop": false,
      "scale": 1.15,
      "playbackRate": 1,
      "combat": true,
      "frames": [
        {
          "src": "amaru/combat/frames/hit-01.png",
          "rect": [
            0,
            0,
            106,
            120
          ],
          "sourceRect": [
            65,
            760,
            106,
            120
          ],
          "pivot": [
            54,
            113
          ],
          "duration": 90
        },
        {
          "src": "amaru/combat/frames/hit-02.png",
          "rect": [
            0,
            0,
            114,
            111
          ],
          "sourceRect": [
            246,
            768,
            114,
            111
          ],
          "pivot": [
            62,
            104
          ],
          "duration": 90
        },
        {
          "src": "amaru/combat/frames/hit-03.png",
          "rect": [
            0,
            0,
            139,
            107
          ],
          "sourceRect": [
            422,
            772,
            139,
            107
          ],
          "pivot": [
            71,
            100
          ],
          "duration": 100
        },
        {
          "src": "amaru/combat/frames/hit-04.png",
          "rect": [
            0,
            0,
            120,
            100
          ],
          "sourceRect": [
            618,
            779,
            120,
            100
          ],
          "pivot": [
            58,
            93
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
