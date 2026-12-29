/* Explicit frame rectangles, normalized foot/hip pivots and timing for the supplied sprite sheet. */
window.CHARACTERS = window.CHARACTERS || {};
window.CHARACTERS.luffy = {
  "id": "luffy",
  "name": "Monkey D. Luffy",
  "role": "Straw Hat Pirate · Captain",
  "selection": {
    "shortName": "Luffy",
    "fightingStyle": "Rubber brawler · Close-range combos"
  },
  "assetRoot": "assets/characters/luffy/",
  "source": "sprites.webp",
  "sourceDimensions": [
    1536,
    1024
  ],
  "scale": 2.6579822616407984,
  "shadowScale": 1.3289911308203992,
  "animations": {
    "idle": {
      "label": "Idle",
      "key": "I",
      "loop": true,
      "frames": [
        {
          "rect": [
            21,
            5,
            77,
            110
          ],
          "pivot": [
            35,
            107
          ],
          "duration": 140
        },
        {
          "rect": [
            135,
            6,
            73,
            109
          ],
          "pivot": [
            33,
            106
          ],
          "duration": 140
        },
        {
          "rect": [
            244,
            5,
            72,
            110
          ],
          "pivot": [
            33,
            107
          ],
          "duration": 140
        },
        {
          "rect": [
            354,
            5,
            72,
            110
          ],
          "pivot": [
            33,
            107
          ],
          "duration": 140
        },
        {
          "rect": [
            463,
            6,
            72,
            109
          ],
          "pivot": [
            33,
            106
          ],
          "duration": 140
        },
        {
          "rect": [
            572,
            6,
            73,
            109
          ],
          "pivot": [
            34,
            106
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
            26,
            125,
            68,
            104
          ],
          "pivot": [
            32,
            101
          ],
          "duration": 100
        },
        {
          "rect": [
            137,
            125,
            67,
            102
          ],
          "pivot": [
            31,
            100
          ],
          "duration": 100
        },
        {
          "rect": [
            239,
            126,
            76,
            101
          ],
          "pivot": [
            35,
            98
          ],
          "duration": 100
        },
        {
          "rect": [
            351,
            125,
            76,
            102
          ],
          "pivot": [
            36,
            99
          ],
          "duration": 100
        },
        {
          "rect": [
            460,
            124,
            80,
            101
          ],
          "pivot": [
            37,
            99
          ],
          "duration": 100
        },
        {
          "rect": [
            576,
            125,
            74,
            102
          ],
          "pivot": [
            32,
            99
          ],
          "duration": 100
        }
      ],
      "scale": 0.94,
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
            15,
            237,
            96,
            92
          ],
          "pivot": [
            43,
            89
          ],
          "duration": 75
        },
        {
          "rect": [
            132,
            234,
            87,
            97
          ],
          "pivot": [
            40,
            95
          ],
          "duration": 75
        },
        {
          "rect": [
            245,
            235,
            90,
            96
          ],
          "pivot": [
            41,
            93
          ],
          "duration": 75
        },
        {
          "rect": [
            358,
            238,
            99,
            90
          ],
          "pivot": [
            42,
            87
          ],
          "duration": 75
        },
        {
          "rect": [
            476,
            234,
            98,
            91
          ],
          "pivot": [
            46,
            88
          ],
          "duration": 75
        },
        {
          "rect": [
            606,
            237,
            94,
            90
          ],
          "pivot": [
            42,
            87
          ],
          "duration": 75
        },
        {
          "rect": [
            728,
            231,
            86,
            101
          ],
          "pivot": [
            36,
            98
          ],
          "duration": 75
        },
        {
          "rect": [
            848,
            229,
            78,
            103
          ],
          "pivot": [
            33,
            100
          ],
          "duration": 75
        }
      ],
      "scale": 1.02,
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
            19,
            357,
            73,
            83
          ],
          "pivot": [
            36,
            80
          ],
          "duration": 115
        },
        {
          "rect": [
            116,
            357,
            83,
            82
          ],
          "pivot": [
            42,
            80
          ],
          "duration": 115
        },
        {
          "rect": [
            235,
            341,
            67,
            86
          ],
          "pivot": [
            31,
            83
          ],
          "duration": 115
        },
        {
          "rect": [
            337,
            336,
            65,
            85
          ],
          "pivot": [
            33,
            82
          ],
          "duration": 115
        },
        {
          "rect": [
            434,
            344,
            69,
            84
          ],
          "pivot": [
            33,
            82
          ],
          "duration": 115
        },
        {
          "rect": [
            538,
            348,
            70,
            91
          ],
          "pivot": [
            34,
            88
          ],
          "duration": 115
        }
      ],
      "previewDuration": 690,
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
            19,
            443,
            75,
            90
          ],
          "pivot": [
            35,
            87
          ],
          "duration": 90
        },
        {
          "rect": [
            132,
            443,
            77,
            90
          ],
          "pivot": [
            35,
            87
          ],
          "duration": 90
        },
        {
          "rect": [
            243,
            443,
            98,
            90
          ],
          "pivot": [
            36,
            87
          ],
          "duration": 90
        },
        {
          "rect": [
            367,
            443,
            77,
            91
          ],
          "pivot": [
            35,
            88
          ],
          "duration": 90
        },
        {
          "rect": [
            470,
            443,
            74,
            90
          ],
          "pivot": [
            34,
            87
          ],
          "duration": 90
        },
        {
          "rect": [
            571,
            447,
            73,
            87
          ],
          "pivot": [
            35,
            84
          ],
          "duration": 90
        }
      ],
      "previewDuration": 540,
      "scale": 1.08,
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
            18,
            536,
            72,
            94
          ],
          "pivot": [
            34,
            91
          ],
          "duration": 100
        },
        {
          "rect": [
            128,
            535,
            74,
            96
          ],
          "pivot": [
            40,
            93
          ],
          "duration": 100
        },
        {
          "rect": [
            244,
            541,
            82,
            89
          ],
          "pivot": [
            37,
            87
          ],
          "duration": 100
        },
        {
          "rect": [
            358,
            542,
            89,
            89
          ],
          "pivot": [
            39,
            86
          ],
          "duration": 100
        },
        {
          "rect": [
            470,
            540,
            70,
            89
          ],
          "pivot": [
            32,
            86
          ],
          "duration": 100
        },
        {
          "rect": [
            567,
            544,
            79,
            87
          ],
          "pivot": [
            38,
            85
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
            20,
            632,
            71,
            86
          ],
          "pivot": [
            34,
            83
          ],
          "duration": 150
        },
        {
          "rect": [
            126,
            633,
            75,
            83
          ],
          "pivot": [
            35,
            80
          ],
          "duration": 150
        },
        {
          "rect": [
            238,
            633,
            70,
            85
          ],
          "pivot": [
            32,
            82
          ],
          "duration": 150
        },
        {
          "rect": [
            348,
            633,
            77,
            84
          ],
          "pivot": [
            34,
            82
          ],
          "duration": 150
        }
      ],
      "scale": 1.1,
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
            19,
            719,
            72,
            82
          ],
          "pivot": [
            35,
            79
          ],
          "duration": 130
        },
        {
          "rect": [
            120,
            720,
            87,
            82
          ],
          "pivot": [
            41,
            80
          ],
          "duration": 130
        },
        {
          "rect": [
            229,
            720,
            94,
            82
          ],
          "pivot": [
            42,
            79
          ],
          "duration": 130
        },
        {
          "rect": [
            348,
            718,
            134,
            84
          ],
          "pivot": [
            43,
            81
          ],
          "duration": 155
        },
        {
          "rect": [
            497,
            717,
            203,
            87
          ],
          "pivot": [
            46,
            84
          ],
          "duration": 155
        },
        {
          "rect": [
            703,
            714,
            227,
            90
          ],
          "pivot": [
            46,
            88
          ],
          "duration": 155
        },
        {
          "rect": [
            940,
            715,
            90,
            91
          ],
          "pivot": [
            35,
            88
          ],
          "duration": 130
        },
        {
          "rect": [
            1058,
            729,
            82,
            77
          ],
          "pivot": [
            42,
            74
          ],
          "duration": 130
        },
        {
          "rect": [
            1174,
            711,
            75,
            95
          ],
          "pivot": [
            37,
            92
          ],
          "duration": 130
        },
        {
          "rect": [
            1365,
            711,
            75,
            95
          ],
          "pivot": [
            36,
            92
          ],
          "duration": 130
        }
      ],
      "previewDuration": 1375,
      "note": "Επίθεση με τεντωμένο χέρι",
      "scale": 1.1,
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
            19,
            815,
            73,
            95
          ],
          "pivot": [
            36,
            92
          ],
          "duration": 135
        },
        {
          "rect": [
            141,
            807,
            78,
            107
          ],
          "pivot": [
            37,
            104
          ],
          "duration": 135
        },
        {
          "rect": [
            253,
            808,
            82,
            106
          ],
          "pivot": [
            41,
            103
          ],
          "duration": 135
        },
        {
          "rect": [
            357,
            827,
            84,
            87
          ],
          "pivot": [
            38,
            84
          ],
          "duration": 135
        },
        {
          "rect": [
            483,
            839,
            67,
            75
          ],
          "pivot": [
            33,
            72
          ],
          "duration": 135
        }
      ],
      "previewDuration": 675,
      "scale": 0.96,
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
            20,
            922,
            65,
            95
          ],
          "pivot": [
            30,
            92
          ],
          "duration": 170
        },
        {
          "rect": [
            112,
            922,
            67,
            98
          ],
          "pivot": [
            32,
            95
          ],
          "duration": 170
        },
        {
          "rect": [
            209,
            924,
            74,
            95
          ],
          "pivot": [
            36,
            92
          ],
          "duration": 170
        },
        {
          "rect": [
            312,
            924,
            78,
            99
          ],
          "pivot": [
            39,
            96
          ],
          "duration": 170
        },
        {
          "rect": [
            423,
            925,
            67,
            97
          ],
          "pivot": [
            32,
            94
          ],
          "duration": 170
        },
        {
          "rect": [
            530,
            924,
            67,
            97
          ],
          "pivot": [
            32,
            95
          ],
          "duration": 650
        }
      ],
      "previewDuration": 1500,
      "scale": 1,
      "kind": "victory",
      "playbackRate": 1
    }
  },
  "movement": {
    "combatSpeed": {"light":0.9,"heavy":0.8,"airLight":0.9,"airHeavy":0.8,"special":0.5,"block":0.4,"ultimate":0.7},
    "walkSpeed": 250,
    "runSpeed": 490,
    "dashSpeed": 730,
    "dashDuration": 0.18,
    "doubleTapWindow": 0.26,
    "acceleration": 2850,
    "deceleration": 3100,
    "airAcceleration": 2300,
    "airDeceleration": 900,
    "airSpeed": 355,
    "jumpHeight": 248,
    "gravity": 1700,
    "jumpBuffer": 0.11,
    "landingDuration": 0.055,
    "pushWidth": 99.385,
    "standingHeight": 187.214,
    "crouchHeight": 120.187,
    "crouchPose": {
      "animation": "jump",
      "frame": 0
    },
    "landingPose": {
      "animation": "jump",
      "frame": 5
    },
    "dashAnimation": "run"
  },
  "combat": {
    "maxHealth": 5000,
    "blockFactor": 0.2,
    "blockStun": 0.14,
    "recoveryInvulnerability": 0.12,
    "inputBuffer": 0.24,
    "comboWindow": 0.78,
    "comboScaleStep": 0.15,
    "comboMinScale": 0.55,
    "maxChain": 3,
    "knockbackFriction": 1450,
    "hurtboxes": {
      "standing": {
        "x": -42.759,
        "y": -177.969,
        "w": 85.518,
        "h": 173.347
      },
      "crouch": {
        "x": -42.759,
        "y": -115.564,
        "w": 85.518,
        "h": 110.942
      },
      "air": {
        "x": -40.448,
        "y": -168.724,
        "w": 80.895,
        "h": 164.102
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
        "damage": 64,
        "lunge": 65,
        "rate": 1.9,
        "active": [
          {
            "frame": 2,
            "boxes": [
              {
                "x": 28.891,
                "y": -157.168,
                "w": 121.343,
                "h": 64.716
              }
            ]
          }
        ],
        "cooldown": 0.09,
        "hitStun": 0.34,
        "knockback": 155,
        "lift": 0,
        "hitStop": 0.045,
        "shake": 3,
        "cancelFrames": [
          3,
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
        "damage": 122,
        "lunge": 105,
        "rate": 1.55,
        "active": [
          {
            "frame": 2,
            "boxes": [
              {
                "x": 33.514,
                "y": -165.257,
                "w": 86.673,
                "h": 75.117
              }
            ]
          },
          {
            "frame": 3,
            "boxes": [
              {
                "x": 34.669,
                "y": -182.592,
                "w": 87.829,
                "h": 92.452
              }
            ]
          }
        ],
        "cooldown": 0.17,
        "hitStun": 0.48,
        "knockback": 305,
        "lift": 180,
        "hitStop": 0.075,
        "shake": 6,
        "cancelFrames": [
          4,
          5
        ],
        "chains": [],
        "air": false
      },
      "airLight": {
        "animation": "punch",
        "damage": 58,
        "lunge": 0,
        "rate": 2.1,
        "active": [
          {
            "frame": 2,
            "boxes": [
              {
                "x": 28.891,
                "y": -157.168,
                "w": 121.343,
                "h": 64.716
              }
            ]
          }
        ],
        "cooldown": 0.1,
        "hitStun": 0.35,
        "knockback": 150,
        "lift": 0,
        "hitStop": 0.045,
        "shake": 3,
        "cancelFrames": [
          3,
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
        "damage": 108,
        "lunge": 0,
        "rate": 1.8,
        "active": [
          {
            "frame": 2,
            "boxes": [
              {
                "x": 33.514,
                "y": -165.257,
                "w": 86.673,
                "h": 75.117
              }
            ]
          },
          {
            "frame": 3,
            "boxes": [
              {
                "x": 34.669,
                "y": -182.592,
                "w": 87.829,
                "h": 92.452
              }
            ]
          }
        ],
        "cooldown": 0.16,
        "hitStun": 0.45,
        "knockback": 275,
        "lift": 0,
        "hitStop": 0.068,
        "shake": 5,
        "cancelFrames": [
          4,
          5
        ],
        "chains": [],
        "air": true
      }
    }
  },
  "visualScaleAdjustment": 1.155644461582956
};
