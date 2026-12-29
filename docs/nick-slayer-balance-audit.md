# Nick Slayer — approved release balance audit

Official Character Update approved for production.

## Approved and verified
HP 5000; punch 66 HP; kick 130 HP; Monster Toss 200 HP, 1.25/0.25/0.50 seconds prep/active/recovery; projectile 550 units/s, range 650, one spawn on frame 9; walk/run/dash/air 257/504/740/365 units/s. Special has no energy cost/cooldown; unblocked successful Punch/Kick/Special grants +5/+7/+10 gauge (same for aerial basic attacks); block, miss, receive damage and interruption grant zero. Ultimate requires 100%, 10 s active; +12% speed, +10% acceleration, +10% damage, 5% damage resistance. Normal gauge is zero during awakening. Projectiles launched while awakened cannot grant gauge after expiry. Unlimited training refills only outside activation/transformation.

Basic speed correction: mean legacy basic attack frequency is 100%, base Nick is 110%, transformed Nick is 125%. Ultimate's factor on Nick's base attack clock is 1.25/1.10 = 1.13636363636. Not 1.25 × 1.10. Tested actual clock durations, grounded and aerial. Special remains exactly 2 seconds of simulation time (hit-stop pauses simulation).

## Inferred values and choices (in addition to previously approved targets)
These values are provisional for playtesting and were inferred before the owner approved the complete release balancing. Frame indices below are one-based; source JS stores zero-based indices. Coordinates are world units relative to root, facing right (mirrored by engine), y up is negative.

### Movement and body
| Parameter | Value |
|---|---:|
| Dash duration | 0.19 s |
| Double-tap interval | 0.26 s |
| Ground acceleration / deceleration | 2725 / 3050 units/s² |
| Air acceleration / deceleration | 2200 / 875 units/s² |
| Jump height | 241 units |
| Gravity | 1725 units/s² |
| Jump buffer | 0.11 s |
| Landing duration | 0.22 s |
| Push width | 91 units |
| Standing / crouch height | 208 / 166 units |
| Crouch pose | jump frame 2 |
| Landing pose | landing frame 1 |
| Dash visual | run |
| Air presentation | authored jump/fall/landing |
| Render / shadow scale | 2.0 / 1.15 |

### Defense, input and combos
| Parameter | Value |
|---|---:|
| Block damage multiplier | 0.19 (19% chip, 81% reduction) |
| Block stun | 0.14 s |
| Recovery invulnerability | 0.12 s |
| Input buffer | 0.24 s |
| Combo window | 0.78 s |
| Combo damage scale step / minimum | 0.145 / 0.55 |
| Knockback friction | 1450 |
| Maximum chain | 3 hits, bounded same-attacker stun chain |
| Guard | hold final frame |
| Reaction frames, light / heavy | 1–3 / 1–4 |

Hurtboxes (x,y,w,h): standing (-40,-205,80,201); crouch (-45,-163,90,159); air (-39,-190,78,186).

### Attack-specific inferred parameters
| Parameter | Punch | Kick | Air Punch | Air Kick | Monster Toss |
|---|---:|---:|---:|---:|---:|
| Damage (HP) | 66 approved | 130 approved | 59 inferred | 115 inferred | 200 approved |
| Base animation rate | 1.00034188 | 0.99882328 | 1.001 | 0.99 | 1 (phase clock) |
| Lunge | 65 | 105 | 0 | 0 | 0 |
| Hit stun (s) | .35 | .475 | .35 | .45 | .50 |
| Knockback | 160 | 310 | 152.5 | 282.5 | 312.5 |
| Lift | 0 | 182.5 | 0 | 57 | 92.5 |
| Hit-stop (s) | .045 | .0775 | .045 | .069 | .0825 |
| Screen shake | 3 | 6.5 | 3 | 5.5 | 7.5 |
| Active frames | 5–6 | 4–5 | 3–4 | 3–4 | 9–10 |
| Cancel frame window | 6–8 | 6–8 unused | 5–6 | 5–6 unused | none |
| Follow-up on confirmed hit | Punch/Kick | none | Punch/Kick | none | none |

No fixed cooldown for Nick's attacks. Punch→Punch→Kick as requested; aerial chaining follows the engine's grounded/air state at follow-up.
Melee hitboxes in (x,y,w,h), per active frame:
- Punch: (26,-153,94,37), (24,-150,66,40).
- Kick: (25,-132,94,52), (24,-132,107,48).
- Air Punch: (26,-170,86,45), (26,-167,95,45).
- Air Kick: (25,-127,98,57), (24,-123,104,57).
- Monster Toss: separate 30×30 projectile collider, spawned at (96,-150). No melee hitbox. Independent swept contact, damage multiplier and gauge eligibility snapshot on release.
- Monster Power activation: 0.60 s, 12 frames; normal sprites plus green aura. No dedicated return animation: 0.35 s aura fade. Aura speed/anchor and other VFX are visual-only.

### CPU (not player stat buffs)
Preferred distance 135; punch range 140; kick range 180; special distance 165–580; ultimate range 210; special bias 1; advance bias 1; retreat chance .20; kick chance .44; motion-sensitive true. Uses existing difficulty/reaction-delay system.

### Visual timing choices
Idle 125 ms/frame, walk 90, run 72, jump 85, fall 80, landing 55. Punch 32 ms ×6 +30 ms ×2, kick [43,43,43,44,44,43,43,43] ms; air Punch 39 ms/frame, air Kick 50. Block [70,70,70,120] ms, hit [75,75,85,110] ms, defeat 112 ms ×7 +600, victory 150 ms ×7 +600. Special uses approved phase timings (8/2/6 frames); activation 50 ms ×12. Basic rate normalizes each authored sequence to 110% of its corresponding legacy mean; Monster Power brings it to 125% total.
VFX: charge hand anchors measured separately per frame; charge scale 1.3, opacity .50–.90 (reduced .15–.30); aura root y−117, scale 2.95, 12 fps, opacity .72 (reduced .24); projectile scale .90, 14 fps, opacity 1 (reduced .55); impact scale 1.6, duration .32 s, opacity .90 (reduced .28), fades. Reduced motion holds designated frames. Visuals don't affect collisions.

## QA
144 validated original asset crops, actual Canvas render in both directions. 54 ordered arena/character combinations drawn over the actual six backgrounds; 216 short seeded CPU simulations (all 9 pairings × six arenas × four difficulties). Actual attack clock ratio 110/125%, normal/transformed special timing, blocked/miss/late projectile gauge lock, training gauge lock, both keyboard control sets on Nick mirror, aura/charge/projectile reduced flash. Representative Canvas frames inspected: ground roots, pose continuity, sprite scale, independent aura and projectile. Some source pose/height variation remains; no dedicated crouch art, and a real-browser visual motion check is still outstanding. Chromium binary missing; managed preview relay unavailable; browser not verified. Manual browser playtesting remains pending.
