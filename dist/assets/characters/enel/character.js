/* Explicit frame rectangles, normalized foot/hip pivots and timing for the supplied sprite sheet. */
window.CHARACTERS = window.CHARACTERS || {};
window.CHARACTERS.enel = {
  "id": "enel",
  "name": "Enel",
  "role": "Sky Island · Lightning Fighter",
  "selection": {"shortName": "Enel", "fightingStyle": "Lightning fighter · Range control"},
  "assetRoot": "assets/characters/enel/",
  "source": "sprites.webp",
  "sourceDimensions": [
    1774,
    887
  ],
  "scale": 2,
  "animations": {
    "idle": {
      "label": "Idle",
      "key": "I",
      "loop": true,
      "frames": [
        {
          "rect": [
            60,
            4,
            85,
            164
          ],
          "pivot": [
            45,
            161
          ],
          "duration": 140
        },
        {
          "rect": [
            181,
            4,
            83,
            164
          ],
          "pivot": [
            44,
            161
          ],
          "duration": 140
        },
        {
          "rect": [
            300,
            4,
            83,
            164
          ],
          "pivot": [
            44,
            161
          ],
          "duration": 140
        },
        {
          "rect": [
            418,
            4,
            83,
            164
          ],
          "pivot": [
            45,
            161
          ],
          "duration": 140
        },
        {
          "rect": [
            537,
            3,
            79,
            165
          ],
          "pivot": [
            43,
            162
          ],
          "duration": 140
        },
        {
          "rect": [
            655,
            3,
            84,
            165
          ],
          "pivot": [
            44,
            162
          ],
          "duration": 140
        }
      ],
      "scale": 0.88,
      "kind": "locomotion",
      "playbackRate": 1
    },
    "walk": {
      "label": "Walk",
      "key": "A / D",
      "loop": true,
      "frames": [
        {
          "rect": [
            808,
            6,
            92,
            162
          ],
          "pivot": [
            49,
            159
          ],
          "duration": 100
        },
        {
          "rect": [
            935,
            7,
            97,
            160
          ],
          "pivot": [
            50,
            157
          ],
          "duration": 100
        },
        {
          "rect": [
            1063,
            6,
            83,
            161
          ],
          "pivot": [
            45,
            158
          ],
          "duration": 100
        },
        {
          "rect": [
            1187,
            6,
            77,
            161
          ],
          "pivot": [
            43,
            159
          ],
          "duration": 100
        },
        {
          "rect": [
            1309,
            6,
            84,
            162
          ],
          "pivot": [
            43,
            159
          ],
          "duration": 100
        },
        {
          "rect": [
            1424,
            6,
            73,
            161
          ],
          "pivot": [
            43,
            158
          ],
          "duration": 100
        },
        {
          "rect": [
            1536,
            6,
            75,
            162
          ],
          "pivot": [
            44,
            159
          ],
          "duration": 100
        },
        {
          "rect": [
            1649,
            6,
            78,
            162
          ],
          "pivot": [
            43,
            159
          ],
          "duration": 100
        }
      ],
      "scale": 0.89,
      "kind": "locomotion",
      "playbackRate": 1.15
    },
    "run": {
      "label": "Run",
      "key": "Shift",
      "loop": true,
      "frames": [
        {
          "rect": [
            21,
            211,
            111,
            136
          ],
          "pivot": [
            56,
            133
          ],
          "duration": 75
        },
        {
          "rect": [
            154,
            212,
            113,
            135
          ],
          "pivot": [
            53,
            131
          ],
          "duration": 75
        },
        {
          "rect": [
            272,
            212,
            115,
            135
          ],
          "pivot": [
            59,
            131
          ],
          "duration": 75
        },
        {
          "rect": [
            389,
            211,
            115,
            136
          ],
          "pivot": [
            60,
            132
          ],
          "duration": 75
        },
        {
          "rect": [
            510,
            211,
            112,
            136
          ],
          "pivot": [
            55,
            132
          ],
          "duration": 75
        },
        {
          "rect": [
            621,
            212,
            116,
            135
          ],
          "pivot": [
            63,
            131
          ],
          "duration": 75
        },
        {
          "rect": [
            753,
            213,
            102,
            134
          ],
          "pivot": [
            59,
            131
          ],
          "duration": 75
        }
      ],
      "scale": 1.03,
      "kind": "locomotion",
      "playbackRate": 1.15
    },
    "jump": {
      "label": "Jump",
      "key": "Space",
      "loop": false,
      "frames": [
        {
          "rect": [
            910,
            220,
            97,
            128
          ],
          "pivot": [
            54,
            124
          ],
          "duration": 115
        },
        {
          "rect": [
            1040,
            218,
            78,
            129
          ],
          "pivot": [
            41,
            126
          ],
          "duration": 115
        },
        {
          "rect": [
            1151,
            186,
            84,
            134
          ],
          "pivot": [
            46,
            132
          ],
          "duration": 115
        },
        {
          "rect": [
            1266,
            182,
            83,
            118
          ],
          "pivot": [
            48,
            115
          ],
          "duration": 115
        },
        {
          "rect": [
            1378,
            202,
            78,
            123
          ],
          "pivot": [
            43,
            120
          ],
          "duration": 115
        },
        {
          "rect": [
            1490,
            218,
            78,
            129
          ],
          "pivot": [
            41,
            126
          ],
          "duration": 115
        },
        {
          "rect": [
            1593,
            234,
            97,
            114
          ],
          "pivot": [
            54,
            111
          ],
          "duration": 115
        }
      ],
      "previewDuration": 805,
      "scale": 1.04,
      "kind": "airborne",
      "playbackRate": 1
    },
    "punch": {
      "label": "Punch",
      "key": "J",
      "loop": false,
      "frames": [
        {
          "rect": [
            30,
            376,
            100,
            141
          ],
          "pivot": [
            52,
            138
          ],
          "duration": 90
        },
        {
          "rect": [
            159,
            383,
            99,
            134
          ],
          "pivot": [
            54,
            131
          ],
          "duration": 90
        },
        {
          "rect": [
            287,
            388,
            105,
            129
          ],
          "pivot": [
            56,
            126
          ],
          "duration": 90
        },
        {
          "rect": [
            419,
            389,
            125,
            128
          ],
          "pivot": [
            55,
            125
          ],
          "duration": 90
        },
        {
          "rect": [
            556,
            389,
            138,
            128
          ],
          "pivot": [
            55,
            125
          ],
          "duration": 90
        },
        {
          "rect": [
            694,
            390,
            109,
            127
          ],
          "pivot": [
            57,
            124
          ],
          "duration": 90
        }
      ],
      "previewDuration": 540,
      "scale": 1.04,
      "kind": "attack",
      "playbackRate": 1
    },
    "kick": {
      "label": "Kick",
      "key": "K",
      "loop": false,
      "frames": [
        {
          "rect": [
            870,
            379,
            82,
            138
          ],
          "pivot": [
            47,
            135
          ],
          "duration": 100
        },
        {
          "rect": [
            998,
            379,
            90,
            138
          ],
          "pivot": [
            51,
            135
          ],
          "duration": 100
        },
        {
          "rect": [
            1138,
            380,
            120,
            137
          ],
          "pivot": [
            45,
            134
          ],
          "duration": 100
        },
        {
          "rect": [
            1286,
            379,
            114,
            138
          ],
          "pivot": [
            47,
            135
          ],
          "duration": 100
        },
        {
          "rect": [
            1443,
            379,
            94,
            138
          ],
          "pivot": [
            52,
            135
          ],
          "duration": 100
        },
        {
          "rect": [
            1594,
            379,
            101,
            138
          ],
          "pivot": [
            50,
            135
          ],
          "duration": 100
        }
      ],
      "previewDuration": 600,
      "scale": 1.04,
      "kind": "attack",
      "playbackRate": 1
    },
    "block": {
      "label": "Block",
      "key": "B",
      "loop": true,
      "frames": [
        {
          "rect": [
            16,
            559,
            94,
            137
          ],
          "pivot": [
            49,
            135
          ],
          "duration": 150
        },
        {
          "rect": [
            119,
            562,
            89,
            134
          ],
          "pivot": [
            45,
            131
          ],
          "duration": 150
        },
        {
          "rect": [
            216,
            562,
            88,
            134
          ],
          "pivot": [
            46,
            131
          ],
          "duration": 150
        },
        {
          "rect": [
            314,
            562,
            88,
            134
          ],
          "pivot": [
            43,
            132
          ],
          "duration": 150
        },
        {
          "rect": [
            416,
            560,
            98,
            136
          ],
          "pivot": [
            51,
            134
          ],
          "duration": 150
        },
        {
          "rect": [
            579,
            560,
            96,
            135
          ],
          "pivot": [
            49,
            133
          ],
          "duration": 150
        }
      ],
      "scale": 1.05,
      "kind": "guard",
      "playbackRate": 1
    },
    "special": {
      "label": "Special Attack",
      "key": "L",
      "loop": false,
      "frames": [
        {
          "rect": [
            707,
            556,
            107,
            139
          ],
          "pivot": [
            49,
            137
          ],
          "duration": 130
        },
        {
          "rect": [
            840,
            551,
            122,
            144
          ],
          "pivot": [
            55,
            142
          ],
          "duration": 130
        },
        {
          "rect": [
            993,
            535,
            133,
            159
          ],
          "pivot": [
            65,
            157
          ],
          "duration": 130
        },
        {
          "rect": [
            1143,
            522,
            139,
            172
          ],
          "pivot": [
            72,
            170
          ],
          "duration": 155
        },
        {
          "rect": [
            1303,
            523,
            153,
            172
          ],
          "pivot": [
            71,
            169
          ],
          "duration": 155
        },
        {
          "rect": [
            1479,
            532,
            105,
            162
          ],
          "pivot": [
            55,
            160
          ],
          "duration": 155
        },
        {
          "rect": [
            1635,
            545,
            104,
            149
          ],
          "pivot": [
            56,
            147
          ],
          "duration": 130
        }
      ],
      "previewDuration": 985,
      "note": "Ηλεκτρική επίθεση",
      "scale": 1.04,
      "kind": "attack",
      "playbackRate": 1
    },
    "hit": {
      "label": "Hit",
      "key": "H",
      "loop": false,
      "frames": [
        {
          "rect": [
            27,
            740,
            97,
            132
          ],
          "pivot": [
            48,
            130
          ],
          "duration": 135
        },
        {
          "rect": [
            152,
            750,
            110,
            122
          ],
          "pivot": [
            48,
            120
          ],
          "duration": 135
        },
        {
          "rect": [
            283,
            758,
            129,
            114
          ],
          "pivot": [
            56,
            111
          ],
          "duration": 135
        },
        {
          "rect": [
            428,
            780,
            139,
            93
          ],
          "pivot": [
            61,
            90
          ],
          "duration": 135
        },
        {
          "rect": [
            601,
            805,
            155,
            68
          ],
          "pivot": [
            78,
            65
          ],
          "duration": 135
        }
      ],
      "previewDuration": 675,
      "scale": 1.04,
      "kind": "reaction",
      "playbackRate": 1
    },
    "victory": {
      "label": "Victory",
      "key": "V",
      "loop": false,
      "frames": [
        {
          "rect": [
            842,
            716,
            82,
            156
          ],
          "pivot": [
            42,
            154
          ],
          "duration": 170
        },
        {
          "rect": [
            972,
            716,
            89,
            156
          ],
          "pivot": [
            47,
            154
          ],
          "duration": 170
        },
        {
          "rect": [
            1114,
            716,
            98,
            156
          ],
          "pivot": [
            52,
            154
          ],
          "duration": 170
        },
        {
          "rect": [
            1270,
            716,
            115,
            156
          ],
          "pivot": [
            55,
            154
          ],
          "duration": 170
        },
        {
          "rect": [
            1445,
            715,
            122,
            157
          ],
          "pivot": [
            65,
            155
          ],
          "duration": 170
        },
        {
          "rect": [
            1610,
            707,
            142,
            165
          ],
          "pivot": [
            69,
            163
          ],
          "duration": 650
        }
      ],
      "previewDuration": 1500,
      "scale": 0.92,
      "kind": "victory",
      "playbackRate": 1
    }
  },
  "movement": {
    "combatSpeed": {"light":0.9,"heavy":0.8,"airLight":0.9,"airHeavy":0.8,"special":0.5,"block":0.4,"ultimate":0.7},
    "walkSpeed": 240,
    "runSpeed": 470,
    "dashSpeed": 680,
    "dashDuration": 0.2,
    "doubleTapWindow": 0.26,
    "acceleration": 2600,
    "deceleration": 3000,
    "airAcceleration": 2100,
    "airDeceleration": 850,
    "airSpeed": 340,
    "jumpHeight": 234,
    "gravity": 1750,
    "jumpBuffer": 0.11,
    "landingDuration": 0.065,
    "pushWidth": 96,
    "standingHeight": 210,
    "crouchHeight": 140,
    "crouchPose": {
      "animation": "jump",
      "frame": 0
    },
    "landingPose": {
      "animation": "jump",
      "frame": 6
    },
    "dashAnimation": "run"
  },
  "combat": {
    "maxHealth": 5000,
    "blockFactor": 0.18,
    "blockStun": 0.14,
    "recoveryInvulnerability": 0.12,
    "inputBuffer": 0.24,
    "comboWindow": 0.78,
    "comboScaleStep": 0.14,
    "comboMinScale": 0.55,
    "maxChain": 4,
    "knockbackFriction": 1450,
    "hurtboxes": {
      "standing": {
        "x": -42,
        "y": -200,
        "w": 84,
        "h": 196
      },
      "crouch": {
        "x": -41,
        "y": -136,
        "w": 82,
        "h": 132
      },
      "air": {
        "x": -40,
        "y": -192,
        "w": 80,
        "h": 188
      }
    },
    "reactionFrames": {
      "light": [
        0,
        1,
        2
      ],
      "heavy": [
        0,
        1,
        2,
        3,
        4
      ]
    },
    "attacks": {
      "light": {
        "animation": "punch",
        "damage": 68,
        "lunge": 65,
        "rate": 2.0,
        "active": [
          {
            "frame": 3,
            "boxes": [
              {
                "x": 42,
                "y": -191,
                "w": 103,
                "h": 63
              }
            ]
          },
          {
            "frame": 4,
            "boxes": [
              {
                "x": 44,
                "y": -185,
                "w": 122,
                "h": 60
              }
            ]
          }
        ],
        "cooldown": 0.11,
        "hitStun": 0.36,
        "knockback": 165,
        "lift": 0,
        "hitStop": 0.045,
        "shake": 3,
        "cancelFrames": [
          4,
          5
        ],
        "chains": [
          "light",
          "heavy"
        ],
        "air": false
      },
      "heavy": {
        "animation": "kick",
        "damage": 128,
        "lunge": 105,
        "rate": 1.6,
        "active": [
          {
            "frame": 2,
            "boxes": [
              {
                "x": 35,
                "y": -187,
                "w": 116,
                "h": 91
              }
            ]
          },
          {
            "frame": 3,
            "boxes": [
              {
                "x": 36,
                "y": -196,
                "w": 101,
                "h": 96
              }
            ]
          }
        ],
        "cooldown": 0.19,
        "hitStun": 0.47,
        "knockback": 315,
        "lift": 185,
        "hitStop": 0.08,
        "shake": 7,
        "cancelFrames": [
          4,
          5
        ],
        "chains": [
          "light"
        ],
        "air": false
      },
      "airLight": {
        "animation": "punch",
        "damage": 60,
        "lunge": 0,
        "rate": 2.1,
        "active": [
          {
            "frame": 3,
            "boxes": [
              {
                "x": 42,
                "y": -191,
                "w": 103,
                "h": 63
              }
            ]
          },
          {
            "frame": 4,
            "boxes": [
              {
                "x": 44,
                "y": -185,
                "w": 122,
                "h": 60
              }
            ]
          }
        ],
        "cooldown": 0.11,
        "hitStun": 0.35,
        "knockback": 155,
        "lift": 0,
        "hitStop": 0.045,
        "shake": 3,
        "cancelFrames": [
          4,
          5
        ],
        "chains": [
          "light",
          "heavy"
        ],
        "air": true
      },
      "airHeavy": {
        "animation": "kick",
        "damage": 114,
        "lunge": 0,
        "rate": 1.8,
        "active": [
          {
            "frame": 2,
            "boxes": [
              {
                "x": 35,
                "y": -187,
                "w": 116,
                "h": 91
              }
            ]
          },
          {
            "frame": 3,
            "boxes": [
              {
                "x": 36,
                "y": -196,
                "w": 101,
                "h": 96
              }
            ]
          }
        ],
        "cooldown": 0.18,
        "hitStun": 0.45,
        "knockback": 290,
        "lift": 0,
        "hitStop": 0.07,
        "shake": 6,
        "cancelFrames": [
          4,
          5
        ],
        "chains": [],
        "air": true
      }
    }
  }
};
