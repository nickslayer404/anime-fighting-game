# GRAND AWAKENING — v0.10.1
Browser fighting game, με HTML5 Canvas, vanilla JavaScript και τα εγκεκριμένα sprite packs του χρήστη.
Το `dist/index.html` λειτουργεί ως στατικό site χωρίς runtime βιβλιοθήκες.

## Current combat rules — Punch / Kick / Special Attack / Ultimate

This section supersedes the older combat / ability balance notes further down (kept as historical release notes). Player 1: F Punch, G Kick, H Block, R Special Attack, T Ultimate. Player 2: J Punch, K Kick, L Block, U Special Attack, I Ultimate. The existing aerial attacks and Punch → Punch → Kick chains remain available.

| Stat | Luffy | Enel | Nick Slayer |
|---|---:|---:|---:|
| HP | 5000 | 5000 | 5000 |
| Punch damage | 64 | 68 | 66 |
| Kick damage | 122 | 128 | 130 |
| Special Attack | Gum-Gum Pistol | El Thor | Monster Toss |
| Special damage | 200 | 250 | 200 |
| Preparation / active / recovery (s) | 1.0 / 0.25 / 0.45 | 1.5 / 0.25 / 0.55 | 1.25 / 0.25 / 0.50 |
| Ultimate duration (simulation seconds) | 10 | 10 | 10 |

Ultimate Gauge starts at 0%, with no passive gain or reward for receiving or blocking attacks. A successful unblocked Punch (including aerial) gives 5%, Kick 7%, Special 10%, once per attack. All three are free. Ultimates require 100%, spend it on activation, and lock gauge gain until transformation ends; normal play returns to 0%. Unlimited Gauge training refills to 100% outside activation/transformation. No independent Special or Ultimate cooldown exists. Previous normal-attack cooldowns, damage modifiers, hit-stop, and cinematic rules for Luffy and Enel remain intact. Timed Special phases are fixed even in transformed forms. Legacy internal IDs light, heavy, special and the virtual heavy input are retained for compatibility; the player-facing UI uses Punch, Kick, Special Attack. CPU sees delayed opponent phase observations, not inputs.

### Nick Slayer — official Character Update

- Balanced combo fighter: walk 257, run 504, dash 740, air 365 world units/s. The basic attack durations target 10% faster execution than the mean authored Luffy/Enel basic attack durations. Combos are bounded to three hits, with no fixed cooldown. Derived aerial damage is 59/115 using the existing aerial-to-ground damage ratios; remaining unlisted movement/combat engine parameters use the Luffy/Enel midpoint, with art-derived hitboxes and 0.22 s authored landing playback.
- Monster Toss: a single, independently simulated projectile released on authored frame 9 (index 8), 550 units/s, maximum distance 650 units, 200 HP damage before modifiers. Swept collision, block, dodge, one hit, interruption before release, and cleanup at round reset. No cost or cooldown; the fixed preparation/active/recovery phases cannot be accelerated by Monster Power.
- Monster Power: 100% gauge, 0.60 s cinematic activation (12 authored frames), 10 s active transformation; +12% movement speed, +10% acceleration, +25% total basic/chain attack rate versus baseline (base 110%, transformed multiplier 125/110; not 1.25 × 1.10), +10% attack damage, 5% damage resistance (incoming damage multiplier 0.95). Normal character sprites remain in use; the separate green aura fades at expiration. Gauge rewards cannot accumulate for attacks launched during the transformation.
- Assets: all 17 supplied image files checked against manifest hashes. 120 character frames in 16 sequences, 24 VFX frames in four sequences, plus reference image. Lossless WebP atlases, alpha-residue cleanup and per-frame ground/pose pivots. Source art is unchanged. For re-extraction consult `scripts/extract-nick-slayer.py`; a reproducible extraction audit is included. No dedicated crouch sequence was supplied: the existing jump frame 2 is reused as a crouch pose. Dedicated transformed sprites were not supplied or needed; normal sprites plus provided aura are intentional. No dedicated return animation: the aura fades.
- Verification: the regression runner passed all 18 suites, including the new Nick suite (all 144 crops, both facings, 54 actual Canvas arena/matchup combinations, exact phase clocks, projectile collision, guard, interruption, mirrors, gauge, transformation, KO/reset and 216 short seeded CPU simulations). The previous 192 full-length CPU simulation reports are identical to the existing baseline. The DOM/Canvas UI harness has also checked character selection and training. The Playwright browser launch is blocked by a missing Chromium executable in this environment. The final release was approved by the owner; browser playtesting remains pending.

## Main Menu — Dark Kingdom
- PLAY: Player vs CPU; VERSUS: local multiplayer; TRAINING: training mode.
- CPU vs CPU remains available in the character selection mode controls.
- SETTINGS: shared audio, camera, environment, cinematic and accessibility preferences; Animation Lab and Movement Test under Developer tools.
- Arrow keys / Enter, mouse, and Escape navigation. Art is supplied original WebP; environmental animations are separate CSS overlays, not parallax.
- Branding assets: `dist/assets/branding/grand-awakening.webp` (2048 × 682 RGBA), `dark-kingdom.webp` (1672 × 941 RGB).
- Repository name and gameplay mechanics unchanged.

## Assets ανά χαρακτήρα
`dist/assets/characters/luffy/sprites.webp` (αμετάβλητο αρχικό sheet)
`dist/assets/characters/enel/sprites.webp` (αμετάβλητο αρχικό sheet)

Κάθε φάκελος έχει `character.js`, με source rectangles, pivot και διάρκεια ανά frame.
Η παλαιότερη εικόνα concept.webp διατηρείται στον φάκελο του Luffy ως reference.

| Animation | Luffy | Enel |
|---|---:|---:|
| Idle | 6 | 6 |
| Walk | 6 | 8 |
| Run | 8 | 7 |
| Jump | 6 | 7 |
| Punch | 6 | 6 |
| Kick | 6 | 6 |
| Block | 4 | 6 |
| Special Attack | 10 | 7 |
| Hit | 5 | 5 |
| Victory | 6 | 6 |
| **Σύνολο** | **63** | **64** |

Δεν έχουν σχεδιαστεί ή δημιουργηθεί πρόσθετα frames. Το rendering χρησιμοποιεί τα alpha channels των WEBP, με nearest-neighbor scaling και mirror όταν ο χαρακτήρας κοιτάζει αριστερά. Το άλμα χρησιμοποιεί απλή φυσική του preview. Οι παλιές λειτουργίες Animation Lab και Training παραμένουν ξεχωριστές από το νέο Combat Mode, το οποίο υποστηρίζει local 2P, hitboxes, HP και γύρους.

## Δοκιμές
Τα `tests/frames.cjs` και `tests/preview-logic.cjs` τρέχουν στο Node.js με `@napi-rs/canvas`. Το πρώτο ελέγχει τα πραγματικά frame crops και loops. Το δεύτερο δοκιμάζει τη λογική του preview με πραγματικό Canvas και προσομοιωμένο DOM. Τα browser/HTML/CSS tests δεν αντικαθίστανται από τα Node tests. Εκτέλεσε προαιρετικά `npm install --no-save @napi-rs/canvas` και στη συνέχεια:
```
node tests/frames.cjs
node tests/preview-logic.cjs
```

## Ρύθμιση κίνησης v0.2.1
Walk: 195 px/s, Run: 390 px/s, οριζόντια κίνηση άλματος: 240 px/s. Τα frames του Walk/Run παίζουν 1.15× γρηγορότερα. Όλες οι υπόλοιπες διάρκειες παραμένουν ίδιες. Η στατική αρένα αποδίδεται μία φορά σε κρυφό Canvas για ελαφρύτερο rendering.

## Ομοιόμορφο μέγεθος (v0.2.2)
Οι σειρές των sprite sheets έχουν διαφορετικό αρχικό μέγεθος. Το πεδίο animation.scale εφαρμόζει ενιαία αναλογική διόρθωση στην κάθε σειρά, γύρω από το ήδη ορισμένο σημείο στήριξης στα πόδια. Διατηρούμε τις φυσικές διαφορές στάσης (π.χ. σκύψιμο, άλμα, hit) και δεν εξισώνουμε το συνολικό ύψος των εφέ. Το ίδιο WEBP και τα ίδια frame rectangles παραμένουν ανέπαφα.

## v0.3 — Animation Lab / State Machine

- `src/assets.js`: explicit nonuniform rects, transparent-alpha rendering, validates original sheet dimensions, source rectangles, pivot positions and visible bounds; reports missing or unusable frames instead of generating substitutes.
- `src/animation.js`: reusable frame timeline with elapsed time, play, pause (managed by caller), seek, step, rate, loop override, normalized scale, horizontal mirror and world-space crop/alpha bounds.
- `src/motion.js`: reusable fighter state machine. Locomotion ↔ locomotion (phase-preserving Walk/Run), input lock for one-shot actions, a one-input buffer in the final 35% of an action, priority Hit/Victory, fixed jump trajectory, game-rate timing and frame-based completion. It does not own UI or character artwork.
- `src/preview.js`: Training (existing directional controls and physical movement) and Animation Lab (stationary single sequence playback, 0.25–2×, play/pause, loop override, seek/step, optional crop/alpha/pivot overlay). Character switching is still driven by the existing manifests.

Frame audit: all 127 source rectangles are in bounds, contain visible and transparent pixels, and have no strong-alpha pixels touching the crop edges. The supplied Luffy and Enel sheets are byte-for-byte unchanged. Feet are aligned to the bottom of the main visible silhouette; horizontal pivots were adjusted using the torso/shorts center and conservative offsets for attack/jump poses. Scaling is uniform per animation, not per frame. The source Enel lightning orb has a flat/clipped upper edge in two frames of the supplied sheet; no missing pixels were synthesized.

The three Node test suites passed, including bad/missing-frame reporting, phase preservation, input buffering, priority reaction, timeline controls, boundary mirroring, and the previous speed/movement behavior. The optional real-browser test is included, but the managed preview relay was unavailable for this release. Run it on a machine with Playwright and Chromium:
```
npm install --no-save playwright @napi-rs/canvas
npx playwright install chromium
node tests/browser.cjs
```

This is still a character testing prototype, not a finished combat game (no damage, opponent AI, hitboxes, rounds, etc.). The debug bounds are sprite/crop bounds, not combat hitboxes.

## v0.4 — Movement & Physics Testing

The default screen is now **Movement Test**. The previously working single-character
Training and Animation Lab remain available with their original controls and timing.
No combat, attack damage, hit detection, or opponent AI is implemented in this release.

| Action | Player 1 (Luffy) | Player 2 (Enel) |
|---|---|---|
| Horizontal | A / D | Left / Right |
| Jump | W | Up |
| Crouch | S | Down |
| Dash + run | Double tap A or D; hold second tap | Double tap Left or Right; hold second tap |

Both fighters face each other automatically, including after an airborne crossover.
Movement away from the opponent is backward movement with the approved Walk/Run art;
there is no separate backwards sprite set. Dash uses the Run sequence at a faster
playback rate. Crouch uses the first supplied Jump prep pose; landing uses the last
Jump pose. No additional artwork is created or substituted.

### Configuration and physics

Per-character `movement` objects in the two character manifests contain the speeds,
accelerations, gravity, jump height, dash duration/window, jump buffer, landing recovery,
collision dimensions, and exact existing pose references.

| Value (logical px or seconds) | Luffy | Enel |
|---|---:|---:|
| Walk speed | 250 | 240 |
| Run speed | 490 | 470 |
| Dash speed | 730 | 680 |
| Jump height | 248 | 234 |
| Gravity (px/s²) | 1700 | 1750 |
| Ground acceleration (px/s²) | 2850 | 2600 |
| Deceleration (px/s²) | 3100 | 3000 |
| Dash duration (s) | 0.18 | 0.20 |
| Double-tap window (s) | 0.26 | 0.26 |

`physics.js` uses a fixed 1/120-second timestep in a 1200×625 logical arena. Screen
size and CSS do not change positions or speeds. AABB pushboxes resolve horizontally
when their vertical intervals overlap. Fighters can cross above one another when
the boxes have vertical clearance. Pushboxes are stable body regions, not sprite
alpha bounds or combat hitboxes. Limbs, accessories, and effect pixels may overlap
visually. A long suspended frame is capped at 250 ms, and inputs are cleared when the
page loses focus or is hidden. The jump buffer responds to fresh presses only; held
Jump does not automatically repeat.

`physics-view.js` handles letterboxed world projection, two existing animators,
shadows, and optional pushbox/velocity debug rendering. The sidebar provides live
position, velocity, animation, frame, and body dimensions.

### Modified files

- `dist/assets/characters/luffy/character.js`, `dist/assets/characters/enel/character.js`: movement parameters and authored pose references.
- `dist/src/physics.js` (new): fixed-step input, motion, gravity, ground, arena, collision resolution, auto facing, animation link.
- `dist/src/physics-view.js` (new): resolution-independent drawing and debug overlay.
- `dist/src/preview.js`: Movement Test mode, independent two-player keys, focus handling and HUD.
- `dist/index.html`, `dist/style.css`: movement tab, player cards, debug controls.
- `tests/physics.cjs` (new): deterministic movement, jump height, contact/walls, crossover, frame-rate/projection invariance and stress tests.
- `tests/preview-logic.cjs`, `tests/browser.cjs`: two-player UI wiring and regression coverage.
- `README.md`: documentation and QA status.

### Test results

All four Node suites passed (`physics`, `state-machine`, `frames`, `preview-logic`).
The physics suite tested both character configurations, double-tap detection and
late taps, duplicate key events, acceleration/deceleration, crouching, jump apex,
landing, auto-facing after crossing, simultaneous collisions, corner constraints,
30/60/144/240 Hz and viewport-independent projection. It also checked 12,000
deterministic stress steps without body overlap, out-of-bounds positions, or
non-finite coordinates. Existing 127 sprite frames pass the prior audit.
The real-browser suite is included but the managed preview relay was unavailable;
physical keyboard rollover/ghosting and real browser CSS/input feel still require
a desktop browser check. The original sprite sheet bytes and animation coordinates
are unchanged from v0.3.


## v0.5 — Arcade Combat System

The new default **Combat** tab combines the existing 120 Hz physics and animation
engine with deterministic combat. Movement Test, single-character Training and
Animation Lab remain unchanged. No character sprites have been added, modified,
or replaced.

| Action | Luffy (P1) | Enel (P2) |
|---|---|---|
| Move / dash | A / D (double tap) | Left / Right (double tap) |
| Jump / crouch | W / S | Up / Down |
| Light | F | J |
| Heavy | G | K |
| Block (hold) | H | L |
| Reserved: special / ultimate | R / T | U / I |

Press an attack in the air (or simultaneously with jump) for its aerial variant.
The first combo to practice is Light → Light → Heavy, buffering the next press
during the current hit. The combo windows are based on the original timeline
source-frame indices (zero-based). A missed or blocked attack cannot cancel into
a confirmed-hit chain. Air attacks reuse the original Punch and Kick sequences;
there are no separate aerial sprite sheets. Recovery grants brief invulnerability.
Blocks take reduced, nonlethal chip damage. Combo count and total damage reset
after the configured window. Multiple active frames never damage an opponent
twice per attack instance. Simultaneous contacts can produce trades/double KO.
The KO screen offers a new round; Enter also restarts. Clicking the unlimited
health toggle starts a fresh training round with normal hit reactions and no HP loss.

| Combat starting values | Luffy | Enel |
|---|---:|---:|
| Max HP | 1000 | 1000 |
| Light damage | 64 | 68 |
| Heavy damage | 122 | 128 |
| Air light / heavy | 58 / 108 | 60 / 114 |
| Block damage factor | 20% | 18% |
| Maximum confirmed chain | 3 | 4 |

The manifests define damage, active hit frames and relative hitbox rectangles,
hurtboxes per stance, lunge, cooldown, hit stun, knockback, lift, cancel frames,
chain list, scaling, hit-stop, shake and recovery invulnerability. All positions
are world units relative to the existing feet pivot; horizontal boxes mirror
with facing. The core validates referenced attack/reaction frames rather than
substituting art. Combat is separate from movement, rendering and HUD.
The combat renderer uses brief non-graphic pixel sparks, motion streaks,
damage numbers and adjustable shake (0–150%). The debug toggle shows hit/hurt
boxes and current attack pose; no shake is applied to the HTML health bars.

### Files changed
- `dist/assets/characters/{luffy,enel}/character.js`: combat data only.
- `dist/src/combat.js` (new): combat states, frame collisions, buffer and combo
  calculation, cooldown, health and round rules.
- `dist/src/combat-view.js` (new): effects and hit/hurtbox overlay.
- `dist/src/physics.js`: optional external motion/animation control policies;
  standalone Movement Test uses its unchanged default path.
- `dist/src/preview.js`, `dist/index.html`, `dist/style.css`: combat tab,
  input, HUD, training options, KO/restart, mode integration.
- `tests/combat.cjs` (new), `tests/preview-logic.cjs`, `tests/browser.cjs`:
  automated combat and regression coverage.
- `README.md`: documentation.

### QA status
Run all five Node suites with @napi-rs/canvas available:
```
node tests/state-machine.cjs
node tests/physics.cjs
node tests/frames.cjs
node tests/combat.cjs
node tests/preview-logic.cjs
```
All passed, including frame-accurate contacts, damage, whiffs, duplicate-hit
prevention, block, aerial attacks, combos/scaling, cooldowns, recovery,
KO/double KO, training, 30/60/144/240 Hz and 12,000 randomized combat steps.
The preview integration suite uses actual Canvas rendering with mocked DOM and
keyboard events; original modes and all 127 frames passed regression checks.
The optional real-browser test has been updated. Chromium is unavailable in the
current execution environment (installed launcher has no accessible binary), so
native browser layout, input latency/keyboard rollover, and hands-on balance
still need verification. Damage and frame windows are initial tuning values,
not competitively balanced. Hurtboxes are authored stance rectangles, not
per-pixel body contours. No special/ultimate combat abilities, AI, online play,
or additional character sprites are included in this phase.


## v0.6 — Modular Special & Ultimate Ability System

Combat Mode now has energy, two character-specific specials and temporary
transformations. Movement Test, single-character Training and Animation Lab
retain the previous controls, sprites and logic. The original sprite sheets and
animation manifests are unchanged.

| Player | Special (25 EN) | Ultimate (100 EN) |
|---|---|---|
| Luffy | R — Gum-Gum Pistol | T — Gear Second |
| Enel | U — El Thor | I — 200 Million Volt Amaru |

Both start each normal round at 25/100 energy. Energy regenerates only while
the simulated round is running (not paused/KO/hit-stop); normal attacks that land
give 7 EN, blocked normal attacks 2 EN, taking a hit 4 EN, and blocking 3 EN.
Specials do not reward the attacker energy. All values are independently
configurable. Ability presses are edge-triggered and not auto-repeated; the
first ability press in a simulation step wins. Abilities are grounded-only and
cannot start while attacking, blocking, in hit-stun, during cooldown or while
charging another ability. A failed request does not consume energy. Special
cooldown begins on activation. Ultimate charge can be interrupted by a hit
(the energy remains spent and the cooldown remains in force).

| Starting parameter | Luffy | Enel |
|---|---:|---:|
| Energy regeneration / second | 7 | 6.5 |
| Special damage | 155 | 165 |
| Special cooldown | 1.55 s | 1.85 s |
| Ultimate charge | 0.52 s | 0.62 s |
| Ultimate active duration | 8 s | 8 s |
| Ultimate cooldown from activation | 12 s | 13 s |
| Transformation movement speed multiplier | 1.25 | 1.16 |
| Acceleration multiplier | 1.20 | 1.15 |
| Attack animation speed multiplier | 1.22 | 1.12 |
| Outgoing damage multiplier | 1.15 | 1.25 |
| Incoming damage multiplier | 0.93 | 0.88 |

Gum-Gum Pistol reuses all 10 supplied `special` frames, with direction-mirrored
hitboxes active on source indices 2–5. El Thor reuses all 7 supplied special
frames; the original blue orb is the charge pose. A custom blue lightning
column targets the opponent's position at the moment of casting, limited to a
forward distance of 82–420 logical units, with a telegraph and strike on source
indices 3–4. The location does not home after cast. The same combat collision,
block reduction, hit-stop, knockback and one-hit-per-attack rules apply to both.
Specials are usable while transformed; ultimates cannot stack or refresh early.
The standard combat system and pushboxes remain independent.

### Temporary form presentation / missing assets

Gear Second charges using the existing four Block frames, then uses the approved
normal sprite set with a red aura and rising steam pixels. Amaru charges using
source indices 1–4 of the existing Enel Special animation, then uses the normal
sprite set with an electrical aura and blue particles. Both automatically return
to normal when the timer expires, and KO/reset clears the transformation.

**No dedicated Gear Second or Amaru form artwork was supplied or created.**
For actual transformed-form art, provide transparent, consistent-scale,
aligned sprites for each form: activation, transformed idle, walk, run/dash,
jump/landing, crouch, light punch, heavy kick, aerial attacks if distinct,
block, transformed special, hit/recovery, victory, defeat and return-to-normal.
For Enel, a dedicated El Thor cast/release sequence (if visually distinct from
the existing orb sequence) is also needed to replace the current reused charge
poses. The lightning column, steam, aura and motion streaks are procedural
non-graphic effects, not substitute character sprites.

### Training and presentation

Enable **Άπειρη ζωή (Training)** in Combat to expose individual ability preview
buttons in both character cards. Optionally enable **Άπειρη ενέργεια** to keep
energy at 100; cooldowns and conflicts still apply. The HUD shows energy,
readiness, cooldown, name, and transformation time. Training can be used without
infinite energy to evaluate normal costs/regeneration. Disabling Training or
starting a standard round resets energy to 25 and clears ability timers/states.
Ultimate announcements and short letterbox effects are optional; reduced motion
suppresses shake, moving aura motion/streaks and cinematic letterbox movement,
and removes HUD animations. Reduced flash disables added full-screen flashes.
Original authored lightning frames remain unchanged even with reduced flash.
Both effects settings are independent of gameplay and reset on page reload;
system prefers-reduced-motion is honored on initialization.

### Architecture / modified files

- `dist/assets/characters/luffy/abilities.js`, `dist/assets/characters/enel/abilities.js`:
  new per-character energy, special and transformation configs. Source manifests
  and WebP files unchanged.
- `dist/src/abilities.js`: new reusable controller, energy/regen/cooldowns,
  validation, edge-triggered input, temporary state, gameplay modifiers.
- `dist/src/ability-view.js`: new presentation layer for the aura, target
  telegraph, electrical strike, particles, announcements, flash and cinematics.
- `dist/src/combat.js`: controller integration, frame-synced special hits,
  state conflict handling, rewards, KO/round reset.
- `dist/src/physics.js`: optional speed and acceleration modifiers, no mutation
  of base character settings.
- `dist/src/combat-view.js`: compositing of ability VFX and reduced-motion/flash
  preferences.
- `dist/index.html`, `dist/style.css`, `dist/src/preview.js`: input mapping, HUD,
  ability status, training previews and settings.
- `tests/abilities.cjs` (new), `tests/combat.cjs`, `tests/preview-logic.cjs`,
  `tests/browser.cjs`: ability unit/integration and existing regression tests.
- `README.md`: documentation.

### QA results and remaining issues

All six Node suites passed (`state-machine`, `physics`, `frames`, `combat`,
`abilities`, `preview-logic`). Coverage includes 127 approved frames, all prior
movement/combat/timeline controls, cost and regen, energy reward, hit/block,
target range and mirroring, cooldowns and held keys, simultaneous activation,
conflicts, modifiers, interrupted charge, exact expiration, hit-stop freeze,
KO/restart and unlimited energy, missing-frame rejection, 12,000 randomized
ability steps in addition to prior movement/combat stress tests, 30/60/144/240 Hz
invariance, and real Canvas rendering with mocked DOM/keyboard events.
The managed `sites-preview start` and `sites-preview status` commands were
attempted but both returned preview relay unavailable (OS error 2).
The expanded real-browser suite is included but could not be executed in this
environment; physical keyboard rollover, native CSS layout and latency remain
unverified. Placeholder numbers are initial balance values, not competitive
tuning; the art limitation above remains. No audio or online/AI feature was
added. The supplied sprites were verified byte-for-byte identical.

## v0.7-alpha — Authored transformation movement sprite sets

Gear Second and Amaru use the two original 1774×887 WebP sheets supplied for
this phase. The original source files are retained byte-for-byte; the
existing normal-character assets and combat definitions remain intact.

Each form has 34 authored movement frames: idle (6), walk (6), run (8),
jump (6), crouch (4), landing (4). The individual PNGs, `form.js` manifest,
source WebP and extraction audit live under
`dist/assets/characters/luffy/gear-second/` and
`dist/assets/characters/enel/amaru/`. The standalone
`scripts/extract-transformation-frames.cjs` uses manually mapped,
nonuniform source rectangles, independently chosen anatomical foot/root
pivots, and one constant scale per form (.74 Luffy, .98 Enel). It does not
redraw or resample the source frames. It discards distant, low-alpha residue
and small isolated components, retaining authored aura and a soft edge.
Titles/labels are outside every crop. The audit reports cleared pixels,
visible core pixels, and boundary contacts per frame.

The animator selects an optional named form without mutating the normal
timeline. The physics animation layer looks up the current ultimate form;
idle/walk/run retain their movement behavior, airborne poses follow flight
progress, and crouch/landing play authored frames. Landing and crouch release
may finish visually while stationary; they never add a movement lock.
Input, hitboxes, energy costs, timings, cooldowns and gameplay modifiers are
unchanged. Transformed movement uses the baked steam/electricity rather than
a duplicate procedural aura. The existing procedural effect remains on
normal-sprite combat and casts. Baked effects are inseparable from their
authored pixels; the reduced-motion / reduced-flash options still control
the existing procedural effects. Frame set IDs appear in combat diagnostics.

**Artwork is not complete.** The original timelines are still used for
light/heavy, aerial attacks, block, special, hit, victory/defeat and ultimate
activation. No new poses were invented. Missing or partial form timelines
are reported by the loader and fall back to the original movement timeline.

### Validation

- `node tests/state-machine.cjs`, `node tests/physics.cjs`,
  `node tests/frames.cjs`, `node tests/combat.cjs`,
  `node tests/abilities.cjs`, `node tests/preview-logic.cjs`
  (all passed; existing 127 normal frames and 36,000 stress steps).
- `node tests/transformations.cjs`: all 68 frames, exact source crops,
  strong-alpha preservation, transparency, pivots, horizontal mirroring,
  all 34 poses per character via the real fixed-step simulation,
  both simultaneous forms, original combat/guard art, aura suppression,
  expiry/KO/reset, and missing frame fallback.
- Both source WebPs match the supplied originals byte-for-byte. The
  extraction audit reports zero visible crop-edge warnings and no empty frames.
  Contact sheets and a two-player Canvas render were visually inspected.
- Full browser QA attempted: managed preview relay missing; Playwright
  browser executable unavailable and the system Chromium launcher lacks its
  underlying executable. The real-Canvas UI integration tests pass; live
  browser QA remains unverified.

## v0.7-beta — Authored transformation combat sprite sets

Both user-supplied 1774×887 combat sheets are preserved byte-for-byte in
`dist/assets/characters/luffy/gear-second/combat/` and
`dist/assets/characters/enel/amaru/combat/`. Each contains 42 extracted PNG
frames (light 6, heavy 6, aerial light 6, aerial heavy 6, block 4, special 10,
hit reaction 4), a modular `combat.js` manifest and an extraction audit.
`scripts/extract-transformation-combat.cjs` uses manually mapped nonuniform
rectangles and anatomical root/foot pivots, with a constant combat-sheet scale
(.82 Gear Second, 1.15 Amaru) to match the previous movement sets. No source
recoloring or resampling: only low-alpha compression residue / isolated
flecks are removed. A detached electrical component in Amaru special #9 is
included. Audit: 84/84 valid frames, zero visible crop-edge warnings, original
strong-alpha pixels retained in both sheets (100% measured).

While transformed, all seven combat states select the authored transformed
sprites. The attack's existing original timeline remains the authoritative
clock for hitboxes, cancel windows, cooldowns and damage; the visual timeline
is mapped to that clock. On expiry the original animation resumes at exactly
the logical frame/elapsed phase, without resetting the attack or changing its
hit targets. Block and hit recovery retain their original gameplay durations.
No base character or ability balancing definitions are changed. Authored
steam/lightning replaces the procedural aura and redundant elastic speed lines;
El Thor's targeted-column telegraph remains because it indicates its unchanged
remote hitbox. The approved art's visual reach is not always exactly the same
as the original gameplay boxes; the existing hitbox debug option remains.

In Combat, activate Training (unlimited health) and choose Transformation
Animation Lab. The Animation Lab also has a Normal / transformation sprite
set selector independent of energy and time. Choose either character and
inspect all 13 transformed movement/combat animations frame-by-frame, using
the existing pause, loop, speed, mirror and bounds controls. The Reference
button opens the source sheet for the current animation. Returning to Combat
follows the existing fresh-round behavior; Training and unlimited energy
settings stay enabled.

**Assets still needed:** dedicated ultimate activation, victory, defeat and
return-to-normal art. Those transitions retain existing normal sprites and
effects until the requested assets arrive. No replacement artwork was invented.

### Validation

- All eight Node regression suites passed: state-machine, physics, frames,
  combat, abilities, preview-logic, transformations and transformation-combat.
- The previous transformation suite intentionally keeps its movement-only
  manifests to cover graceful fallback when combat art is absent.
- New transformation-combat tests validate 84 transparent crops, pivots,
  flips, strong-alpha pixel preservation, all seven transformed states,
  special/block/hit and attack expiration on both characters, simultaneous
  activation, procedural aura suppression and 12,000 tick-by-tick identical
  gameplay/event comparisons against the alpha-style movement-only roster.
- Existing UI/Canvas regression tests exercise the training shortcut, both
  form selections, all seven combat previews and manual frame controls.
- Full browser test attempted: managed preview relay missing and Playwright's
  Chromium executable absent. The browser test is updated but the real
  browser run could not complete in this environment.


## v0.7-final — Transformation cinematics

Source artwork is preserved byte-for-byte in the two form-specific
`cinematic/source.webp` files. The individual transparent PNGs, per-character
`cinematic.js` manifests and `extraction-report.json` audits are generated by
`scripts/extract-transformation-cinematic.cjs`. The extractor uses manually
mapped nonuniform rectangles, anatomical roots, floor pivots, row scale
multipliers and 3px transparent guard padding (no artwork resynthesis,
resampling or recoloring). Original sheet dimensions: 2048×682 for Gear
Second and 1774×887 for Amaru. Scale multipliers by row are Gear Second
.66/.68/.68/.68, Amaru .72/.72/.77/.82, within the existing character scale.

| Sequence | Gear Second | Amaru |
|---|---:|---:|
| Ultimate activation | 7/8 | 8/8 |
| Victory | 6/6 | 6/6 |
| Defeat | 6/6 | 6/6 |
| Return to normal | 8/8 | 8/8 |
| Total new | 27/28 | 28/28 |

Actual total 55/56, 207 transformed frames across 17 animation sequences
per form (103 Gear Second, 104 Amaru). **Missing:** one distinct Gear Second
activation frame; the sheet contains seven, not eight. All seven play in the
original .52s activation window and the lab shows 7/8. No duplicated or
invented frame. Amaru's third return frame contains seven faint retained
pixels touching the original lower sheet edge, none strongly opaque; the
transparent guard does not recreate pixels outside the source. Zero interior
crop-edge contacts. All 55 render, flip horizontally and retain 100% of
measured strong-alpha pixels. Contact sheets and simultaneous activation
Canvas renders were visually inspected.

The existing activation lock remains .52/.62 seconds, and the transformed
gameplay state lasts exactly 8 simulation seconds after activation. Visual
activation uses the original cast progress. Expiry removes modifiers
immediately. A 520ms return sequence plays while idle; combat, movement,
hit or new ability inputs interrupt it instantly, so that no additional
recovery lock or timing/balance change is introduced. Active attacks keep
their original frame/elapsed phase and hit targets when switching to base
art; movement, guard or hit reaction immediately selects the correct base
sprite. The eight-second duration excludes this visual-only return.
Transformed winner and loser use their own six-frame outcome animations
and hold their final frame. Mixed-form and double-KO outcomes work; a
compact result overlay leaves more art visible and restart remains immediate.
Baked steam/electricity replaces redundant aura during activation, return,
movement, combat and outcome. The existing cinematic/reduced-motion/flash
controls still affect the separate procedural overlays, not the authored art.
All energy, damage, collision, cooldown and movement configs are unchanged.

Training/Animation Lab retains controls and opens every new sequence for
both forms, including speed, loop, manual frames and source-sheet reference.
A partial-art warning is displayed without making the seven supplied frames
unplayable. No new Character Selection Screen is introduced.

### Collision artwork audit (no tuning)

The collision boxes remain measured in original world units. Sampling the
center of each active logical frame mapped onto the transformed animation,
the maximum forward hitbox edge beyond the visible alpha boundary is
179 world units for Luffy's special (logical frame 6 / visual frame 6);
26 units for Enel light (logical/visual frame 5) and 44 units for Enel
aerial light (logical/visual frame 5). Other sampled character-anchored
moves end inside the alpha bounds. Enel El Thor's existing remote-column
telegraph/hitbox differs from the horizontal baked lightning artwork.
Standing/crouch/air hurtboxes are intentionally narrower than aura-inclusive
sprite bounds. These are pre-existing presentation/collision discrepancies,
not new balancing adjustments; alpha bounds include non-colliding effects.
The optional hitbox overlay remains available.

### Validation

- Nine Node suites passed: state-machine, physics, frames, combat,
  abilities, transformations, transformation-combat, preview-logic and
  transformation-cinematic.
- New tests check 55 real sprites, original pixel alpha, safe crops,
  pivots, padding and mirrors; all activation and return frames; exact
  8s transformation clocks; hit-stop; expiry during attacks, movement
  interruption, cast interruption, actual contact-driven KO for each
  winner, mixed forms, double KO, last-frame hold and round reset.
- 12,000 tick-by-tick multiplayer comparisons against the beta-art roster
  verify identical gameplay state and events after excluding cosmetic
  animation/return state. Earlier fallback and stress suites remain.
- Canvas-based UI tests exercise all four new sequences for both forms,
  7/8 warning, actual simultaneous activation/return, speed and frame
  controls with existing training options.
- Full browser QA attempted: managed preview relay missing and Playwright's
  Chromium executable absent. The updated browser test is not verified
  in an actual browser. No infrastructure workarounds were used.


## v0.8 — Character Selection System

The site now opens on the 2P character selector, rather than automatically
starting a fixed Luffy vs Enel bout. The original arena, movement test,
single-character training room and full Animation Lab remain available.
No new sprite sheets, poses, balancing or AI were introduced.

### Roster and match architecture

- `dist/src/roster.js`: `CharacterRegistry` auto-registers the configured
  `window.CHARACTERS` manifests, loads cached authored bitmaps and validates
  each character against the existing combat/movement engine. Invalid or
  incomplete entrants are disabled, not substituted with fabricated art.
  In the future add a unique character manifest and its assets/scripts; the
  registered roster, previews, random pool and match labels populate
  automatically. The component includes one non-interactive expansion slot
  and will wrap additional registered entries. Character-specific selection
  short names and styles are metadata in the two existing character manifests.
- `dist/src/selection.js`: independent P1/P2 cursors, preview form, optional
  random choice, resolved ID and confirmation state. Random resolves on
  confirmation from playable IDs; duplicate picks are intentional. The
  selected preview form is cosmetic and never grants free ultimate state.
- Both players confirm, then Start Match opens the VS introduction (1450ms
  or skip with Enter/Fight). Escape or Cancel returns both to selection
  without starting a match. New games use a validated pair of character
  configurations; each creates independent physics bodies, animators, input
  objects, combatants, HP, energy/cooldown and transformation state.
  Only loaded authored art/configuration is shared; no player runtime object
  is shared. Normal matches start with the unchanged 1000 HP / 25 energy.
- Local Multiplayer or Training are selected before starting. Training
  begins with unlimited health; its existing optional unlimited energy can
  be enabled in-game, and the last unlimited-energy training preference
  is remembered between training selections during the current page session.
  Changing to Local Multiplayer restores normal HP/energy rules.
  The selection controller's mode field and match factory are extension
  points for future CPU input; no CPU opponent or AI was implemented.
- Match names, controls, special/ultimate labels, KO and movement labels
  follow the selected pair. Mirror matches display colored P1/P2 floor
  markers to distinguish identical art without recoloring sprites.
  Rematch restarts the same resolved pair and clears all runtime state.
  Character Select returns to both independent picks, including from KO.
  Reduced-motion and reduced-flash options are synchronized in selector
  and match; reduced motion freezes selection idle previews and disables
  selector movement, reduced flash suppresses confirmation animation.
  All existing combat effects options remain.
- The previous Animation Lab and Movement Test can also be opened from
  selection; before the first confirmed match, returning to Combat
  requires character selection. In later matches Movement Test uses the
  current committed pair, and the lab remains independent.

### Selection controls

| Action | P1 | P2 |
|---|---|---|
| Cycle character/Random | A / D | Left / Right |
| Toggle normal / transformation preview | W | Up |
| Confirm | F | J |
| Cancel confirmation | G | K |

Both players may use their own mouse controls. Enter starts once both
are locked; Enter skips the VS screen; Escape cancels the VS screen or
unlocks selection. The combat key bindings are unchanged.

### Validation

- All ten Node test suites passed, including the nine v0.7-final
  regressions and `tests/selection.cjs`. Real Canvas-based UI tests
  exercised both direct lab/movement paths, selection/mouse/keyboard,
  lock/cancel, random, VS delay/skip/cancel, all four ordered matchups,
  reduced motion/flash persistence, and unchanged gameplay, KO/rematch,
  training and lab functionality.
- All four pairings (Luffy/Luffy, Luffy/Enel, Enel/Luffy, Enel/Enel)
  passed independent runtime object, damage/HP, energy/cooldown,
  staggered transformations/expiry, actual contact-driven KO, rematch,
  training and movement checks. The registry test includes a test-only
  future config and invalid manifest rejection; no new entry is in production.
- Every normal/transformed idle pose was rendered at stable fit, checked
  for clipping and both facing directions in actual Canvas, and reduced-motion
  freezing was verified. The selector uses a responsive CSS layout and the
  updated Playwright suite includes desktop/mobile overflow checks.
- Full browser QA attempted, but managed preview relay was unavailable and
  Playwright Chromium was not installed. Hence actual browser layout and
  full-page screenshots remain unverified. Canvas-only QA captures of
  normal/transformed previews were created and inspected.
- Approved source artwork and all gameplay balance definitions are
  unchanged. v0.7-final's known missing eighth Luffy activation frame,
  faint Amaru source-edge issue and pre-existing hitbox/art discrepancies
  remain documented above; no frames duplicated.

## v0.9 — Arena Selection & Stage System

Flow: Character Selection → Arena Selection → VS → Battle → Results.
Select a stage with mouse, arrows or A/D, Enter to confirm and Escape to
cancel. Random resolves at confirmation. Change Arena preserves both
character picks and match mode; rematch resets the fight on the same stage.

The modular registry lives in `dist/assets/arenas/registry.js`. Each
background is a byte-identical copy of the supplied artwork, identified
by visual content; the separate thumbnails are nearest-neighbor WebP.
All backgrounds are 1672 × 941; thumbnails are 352 × 198.

| Arena | Visual floor Y in source pixels | Background bytes |
|---|---:|---:|
| Skypiea | 798 | 266892 |
| Wano Country | 790 | 248144 |
| Thousand Sunny | 746 | 261370 |
| Marineford | 790 | 255362 |
| Alabasta | 744 | 256860 |
| Enies Lobby | 803 | 209230 |

All stages use identical original 1200×625 logical world, ground Y=520,
boundaries, spawns and physics/combat balance. The individual visual ground
coordinates map to that logical ground. Camera uses a 1–1.18× zoom,
smooth tracking with immediate widening to keep fighters visible, clamped
to artwork, and an unmoving HUD. Reduced motion fixes the camera and
disables animated environment effects; reduced flash reduces glow variation.
The stage images are flattened, not independent parallax layers. Effects
are limited cosmetic overlays drawn before fighters, including clouds,
petals/lanterns, waves, atmosphere, sand, waterfalls and mist.
No stage hazards or music. Selected artwork is preloaded and the stage cache
is capped at two entries. Total original backgrounds 1,497,858 bytes;
thumbnails 251,642 bytes. No character sprites changed.

Validation: `tests/arenas.cjs` validates all 6 images, all 24 ordered
character-stage combinations, baseline gameplay equivalence, actual hits,
transformations, KO, restart, training, camera bounds and accessibility.
The original ten Node suites also passed. All six native Canvas stage
captures were inspected; these are not full-browser screenshots.
Full Playwright browser QA was attempted but Chromium was missing and
the managed preview relay was unavailable. Actual browser FPS and full
responsive browser layout remain unverified. Previously documented
artwork imperfections, including Luffy's missing activation frame, are
unchanged.

## v0.9.1 — Visual proportions and camera

Body height was manually annotated on all six authored idle crops per form
(headwear/hair crown to sole, excluding Enel's overhead drums, steam,
lightning and attack extension). The rendered mean is approximate to a
source pixel. No source artwork changed; horizontal and vertical scale
always use the same multiplier, with existing foot pivots.

| Form | Old body height (world units) | New body height (world units) |
|---|---:|---:|
| Luffy | 180.40 | 207.46 |
| Gear Second | 184.26 | 211.90 |
| Enel | 236.43 | 236.43 |
| Amaru | 241.73 | 241.73 |

Luffy's character scale changes 2 → 2.3 (+15%); Enel stays 2.
Normal Luffy/normal Enel changes 76.3% → 87.7%; Gear Second/normal
Enel changes 77.9% → 89.6%. Gear Second is 2.1% taller than normal
Luffy by this idle measure; Amaru is 2.2% taller than normal Enel.
Existing per-animation normalization is retained for every form.
Luffy's floor shadow is widened 15%. Selection uses a common roster
fit factor so its separate canvases preserve the game's relative scale.

The default camera at the 960×500 fight canvas is 100% (scale .800)
instead of 118% (scale .944): 15.25% less magnification, showing 1200×625
rather than about 1017×530 world units at spawn. The user can set the
maximum zoom from 90–118%, with actual zoom dynamically decreasing from
a separation of 360 to 1020 units down to the artwork coverage floor
(89.29% at 960×500). Zoom and tracking use exponential damping (7/s)
with immediate visibility/coverage constraints when necessary.
Reduced Motion fixes the camera at no more than 100% and disables
environmental motion, with no zoom tracking. HUD remains in screen space.

Collision boxes, physics and all combat/ability data remain unchanged.
The standing hurtboxes remain 74×150 (Luffy), 84×196 (Enel). Visual
silhouettes extend above the fixed hurtboxes; especially Luffy's hat/head
and transformed aura. This is a deliberate limit of the no-balancing-change
requirement, not pixel-perfect collision alignment. Existing transformed
special reach discrepancies persist; the Luffy Special right-edge
hitbox-to-alpha audit gap is now +148 world units versus +179 previously,
with light/heavy limb art extending beyond the active hitbox. The visual
debug mode still projects gameplay collision boxes without scaling them
relative to the character. Gameplay can be revisited separately if requested.

All 11 existing Node suites and new `tests/visual-proportions.cjs` passed.
New checks exercise every 24 ordered matchup on all arenas, all normal
and transformed forms, multiple fighter separations, camera coverage and
body measurements. Tick-by-tick comparison with legacy visual scales
confirms identical combat snapshots, attack/hurt boxes and events.
Canvas before/after captures were inspected. Native browser QA attempted:
managed preview relay unavailable; Chromium executable missing. Browser
layout/FPS are not verified; no source sprite or background files altered.

## v0.10 — CPU opponents

The selection flow supports Player vs CPU, Player vs Player, CPU vs CPU
and Training, while retaining Animation Lab. Both character slots and the
arena can be selected independently. Difficulty can be changed between
matches. Training offers Idle, Movement, Jump, Block, CPU and the existing
Manual P2 controls (default); unlimited health/energy and debug/preview
options remain available in training only.

The modular `dist/src/cpu.js` controller sends held keys and discrete
pulses through the same virtual inputs as human players; dashes are
directional double taps. Its driver is called by the existing fixed
120 Hz combat simulation, not the renderer. Both CPU slots receive the
same pre-input snapshot, with configurable observation delay; opponent
unprocessed input is not read. No stats, hitboxes, energy rewards,
cooldowns or other gameplay balancing are changed. CPU guard/retreat
durations are bounded and attack chains use existing cancel windows.
A per-match seeded random generator allows deterministic replays.
Character-specific `ai.js` profiles select spacing, aggression, energy
conservation and ability timing. Future roster entries can use a generic
profile without changes to the AI engine.

| Difficulty | Reaction delay | Decision interval | Mistake chance | Combo chance when eligible |
|---|---:|---:|---:|---:|
| Easy | 320ms | 270–420ms | 28% | 22% |
| Normal | 180ms | 150–240ms | 14% | 58% |
| Hard | 105ms | 85–150ms | 6.5% | 85% |
| Expert | 75ms | 55–100ms | 2.5% | 96% |

Luffy prioritizes closing distance and chaining strikes, with Gum-Gum
Pistol at range and Gear Second near the opponent. Enel prioritizes
spacing and energy reserves, using delayed opponent movement to time
El Thor at higher difficulties, and Amaru when an opportunity arises.
The original ability restrictions and interruptible cast states apply.

All 12 existing Node suites and new `tests/cpu.cjs` passed. The new
suite runs 192 seeded matches: 4 difficulties × 4 ordered character
pairings × 6 arenas × 2 modes (scripted human vs CPU and CPU vs CPU).
All reached KO before the 60-second cap. CPU wins against the scripted
test player were 1/24, 11/24, 23/24, 23/24 respectively; these are not
human playtest win rates. CPU combo follow-up hits were 15, 93, 207, 234.
Four 10-minute soak runs, 48 resets, all four simultaneous transformation
pairings, input replay equivalence, and deterministic simulation at
30/60/120/144/240 Hz passed. The match matrix and soak runs account for
556,588 fixed ticks (~77 minutes). Native Canvas UI tests cover mode
selection, CPU ownership, pause, rematches, arena switching, dummies
and Animation Lab. Full Playwright browser QA was attempted but the
Chromium executable and managed preview relay were unavailable. Real
human difficulty calibration and browser layout/FPS remain unverified.
Prior artwork imperfections and visual collision discrepancies remain
documented and unchanged, as do the v0.9.1 scale/camera settings. No
music, new characters or main menu were added.

## v0.10.1 — 5000 HP and match cinematics

Both registered characters now have 5000 maximum/starting HP. A future
combat configuration with no explicit maxHealth defaults to 5000.
Damage, ability costs, regeneration/rewards, cooldowns, movement,
hitboxes, transformation modifiers and sprite assets are unchanged.
Health bars, accessibility maximums and training resets use the actual
configured maximum. Unlimited-health training still prevents HP loss.

The authoritative `CombatArena.matchState` is one of INTRO, COUNTDOWN,
FIGHTING, KO or RESULTS. The legacy `phase` getter remains for diagnostics.
The 120 Hz fixed-step updates drive the match timeline:

- INTRO: 2 seconds of normal-form idle animation with a close camera.
- COUNTDOWN: 5, 4, 3, 2, 1, each for one second. The camera eases back to
  the regular, user-selected camera cap over the first 1.1 seconds.
- FIGHTING: combat starts immediately after the 1 finishes; FIGHT! stays
  visible for 0.75 seconds while gameplay is live. Round timer starts at
  zero and measures existing combat simulation time, excluding hit-stop.
- KO: immediately blocks combat and clears pending attacks and abilities;
  2 seconds of normal/transformed victory/defeat presentation. Existing
  normal defeat uses the authored hit sequence rather than invented art.
  Both combatants stay visible while final recoil settles. Double KO uses
  defeat for both and reports a draw.
- RESULTS: stops combat simulation, freezes the final pose, and shows the
  results panel with a 0.28-second fade. Rematch, arena and character
  selection remain available. No setTimeout callbacks or asynchronous
  countdowns are used. Pause suspends the match flow. Reduced Motion
  skips cinematic zoom and results animation; announcements do not flash.

Both human and CPU inputs, energy regeneration and combat time remain
locked during INTRO/COUNTDOWN. Human inputs pressed during those
states require release and a fresh press; no attack buffering survives.
Each rematch resets timers, input, HP, energy and normal forms. The
selection screen no longer exposes form toggle buttons or keyboard
shortcuts; it still displays abilities and normal idle animations.
Transformation previews and sprite frames remain accessible in the
separate Animation Lab, and live transformations require an ultimate.

Validation: 13 existing automated Node suites plus new match-flow.cjs.
Existing isolated physics/combat/ability fixtures explicitly use
`presentation:false` to test their original mechanics without the seven
intro seconds; no player-facing mode disables the intro. New tests use
the real default flow, including 16 ordered matchup/mode combinations,
12 simultaneous-transformation KO outcomes (including mirrors and
double KO), 24 stage/matchup camera coverage checks, and exact flow at
30/60/120/144/240 Hz. UI regression exercises normal-only selection,
intro input lock, health/HUD, countdown, camera options, delayed
results and restart using native Canvas and a simulated DOM.
CPU regression: 192 seeded matches (all KO within the 360-second
cap), 1,324,809 fixed ticks (~184 minutes), plus 4 x 10-minute soaks.
The prior 1000 HP run averaged ~11.7 seconds per simulated match
versus ~57.5 seconds at 5000 HP (excluding cinematics). These are
scripted/CPU results, not human playtest measurements.
Full browser QA was attempted but the managed preview relay was absent
and Chromium headless executable missing. Real browser layout and FPS
are still unverified. Previously documented artwork imperfections and
visual collision discrepancies remain unchanged.

## GitHub migration — v0.10.1

This snapshot contains the unchanged static game in `dist/`, approved
sprite sheets and extracted animations, all six arenas, asset processing
scripts, regression tests and development history documentation.
No hosting credentials or ChatGPT Site configuration are included.
The original ChatGPT-hosted website is independent of this repository.

### Run locally

Requires Node.js 24 and npm. From the repository directory:
```sh
npm install
npm test
npm run serve
```

Open http://127.0.0.1:4173/anime-fighting-game/ in a browser. The server
uses the project subpath expected by GitHub Pages. All existing game
asset URLs are relative; no gameplay or sprite modifications were made.
For real-browser testing install Chromium with Playwright, leave the
server running, then run:
```sh
npx playwright install chromium
GAME_URL=http://127.0.0.1:4173/anime-fighting-game/ npm run test:browser
```
(The existing browser test also accepts a file URL by default.)

### GitHub Actions / Pages

The CI workflow runs the Node regression suites and Playwright at the
project subpath. The Pages workflow publishes only `dist/`, requires
Pages to be configured with GitHub Actions as its source, and **is
disabled by default**. Do not enable it or change repository visibility
without the owner's approval: GitHub Pages may publicly expose the game
even when the source repository is private. After approval, an eligible
account can select the GitHub Actions Pages source and create the
repository Actions variable `ENABLE_PAGES_DEPLOY=true`, then dispatch the
workflow or push to main. The intended URL for the requested repository
is https://nickslayer404.github.io/anime-fighting-game/ (not verified
until an authorized deployment succeeds).

### Battle audio

The owner confirmed distribution permission for the supplied Samuel Kim Music MP3. The exact original (48 kHz stereo, ~320 kbps) is assembled from two transport-sized parts using `npm run prepare:audio`; SHA-256 verification prevents corruption. GitHub Pages packages the original only, without the parts. Audio Settings offers independent Music/SFX volume, mute and a local alternative track picker. Music uses a single Web Audio source, silent margins excluded at the loop boundaries, and a 2s KO gain fade. Browser audio activation requires a trusted input. The original alternatives were not present in the repository; local files can be selected as alternatives without publishing them.


### Random battle music — GRAND AWAKENING
The approved original A (Orchestral Rock), C (Japanese Rock) and D (Pirate Orchestral) tracks are shipped as 48 kHz stereo Ogg Opus at 160 kbps target VBR. The source WAVs remain unchanged. A 5 ms boundary-only correction in the game copies matches the first and last samples without changing duration. Decoded durations: A 87.68 s, C 88.10 s, D 87.50 s. The playlist uses full-buffer sample-accurate Web Audio looping, no artificial gap.
- All six arenas share the configurable `BATTLE_PLAYLIST` in `dist/src/audio.js`. First pick is uniform; thereafter the two eligible tracks are equally probable, with the previous selection excluded (also saved across refreshes).
- Preload at arena confirmation/round restart; start only when FIGHTING begins. No music during intro/countdown. If decode is late, start once ready without delaying gameplay. Two-buffer LRU cache; canceled fetch/decode outcomes cannot start stale music.
- Persistent global mute, master/music/SFX gains and two-second KO envelope. Settings and last track are stored locally. Mute never replaces the source. The previous MP3 stays archived, but is no longer selectable in the default battle system.
- Browser tests cover all six arenas and offline render the decoded loop seams; the original assets are checked by SHA-256 before deployment. Ogg Opus decoder support is required.

### Continuous main theme
One of Sails of Freedom (113.045 s) or The Golden Voyage (118.480 s) is chosen uniformly when the page loads. The original source WAVs remain unchanged; game copies are stereo 48 kHz Ogg Opus at 160 kbps target VBR with a 5 ms boundary-only correction. The selected theme preloads, decodes after the first trusted gesture, and loops continuously across non-battle screens. Battle intro/countdown keep the main theme until FIGHTING begins. The menu source fades over 450 ms, saves its sample-clock offset and stops before the battle source can start. KO retains its two-second battle fade. Results resume the same main theme at its saved offset with a 300 ms fade-in; leaving a match early fades battle audio over 300 ms. Rematch keeps the theme choice and picks a new battle track. Music and SFX share the existing master/mute routing; mute never restarts either track. The theme is reselected only on a fresh page load.

### Approved UI sound effects
Original unmodified stereo 48 kHz WAVs live in `dist/assets/audio/sfx/ui/`: navigation (0.50 s), confirm (0.80 s), back (0.60 s). The existing Web Audio manager fetches and decodes each once, routes one non-looping UI voice through the SFX and master gains, and never modifies music playback. Same-kind requests are rate limited (120 ms navigation, 160 ms confirm/back); confirm/back take priority, and navigation cannot interrupt them for 300 ms. The newest first-gesture request may wait up to 350 ms for decode; unavailable assets are silent. Semantic selection/focus changes and successful button actions drive the sounds; automatic focus/scene transitions and held key repeats are silent. Global mute or zero master/SFX stops the UI voice, not music. No new movement or combat sounds are integrated.

### Heavy Attack charge VFX
The approved 1774×887 sprite sheet is extracted into 16 padded, lossless WebP cells (8 orange / Luffy, 8 blue / Enel) at `dist/assets/vfx/heavy-charge/atlas.webp`. Re-extract from the supplied source with `python scripts/extract-heavy-charge.py SOURCE` (Pillow); near-transparent compression residue (alpha ≤8) is cleared. Each frame occupies 125 ms of Luffy's 1 s preparation or 187.5 ms of Enel's 1.5 s preparation. Per-form hand anchors follow the current pose, facing and camera. The effect disappears outside preparation or upon interruption; reduced flash limits opacity and reduced motion holds one frame. No combat timing, damage, collision, gauge or AI configuration changes are required.

## Nick Slayer V2 · Fluid Combat · Dressrosa

Unified official update: 40 approved source frames from the V2 delta pack (four trail layers extracted independently from projectile sources). Fighter Fall B, Classic Crouch A with hold/reverse, 16-frame Dynamic Throw B, eight-frame Toxic Flame Aura and independent projectile/impact layers. The original source SHA-256 values and extraction report are recorded in `dist/assets/characters/nick-slayer/v2-audit.json`.
 
- Movement multipliers (each character's configurable movement table): normal 100%, Punch/air punch 90%, Kick/air kick 80%, Special 50%, Block 40%, Ultimate activation 70%. Hitstun and blockstun still lock movement. No attack cancellation or extra attack timing changes; directional input overrides startup lunge while held.
- Ultimate activation now allows horizontal movement and airborne activation. Damage still applies during activation, but hitstun and knockback do not; lethal damage cancels the cast. Transformation countdown starts after activation and remains 10 seconds.
- Luffy standing body reference: 207.46 -> 239.75 world units (+15.56%), matching Nick's mean normal idle height. Same relative adjustment for Gear Second and Luffy's collision/attack geometry, shadows and charge attachment. Nick and Enel geometry remains unchanged.
- Dressrosa — Corrida Colosseum replaces Enies Lobby in the six-stage active roster. Original supplied WebP retained byte-for-byte, 1672×941; 352×198 thumbnail; independent subtle crowd and banner glints, disabled with reduced motion. No independent banner/crowd sprite layers exist in the flattened source, so no true waving animation is claimed.
- Nick's approved stats, both prior fighters' damage/timing, gauge rules and the projectile collision box, speed and range remain unchanged. The projectile body and trail are rendered separately, with the nominal visual scale increased from .90 to .99. The baked held capsule requires no duplicate charge VFX.
- Local native Chromium launch is blocked by a missing executable; the real browser suite is retained for GitHub Actions. Canvas integration and deterministic simulation tests remain available locally.

### Ultimate activation voice update

The four supplied MP3 voice clips are stored unmodified in
`dist/assets/audio/sfx/ultimate/`. The accepted fixed-step Ultimate activation
emits a presentation-only notification; Web Audio starts the cached sample
synchronously at its current audio clock, not on the animation or draw event.
Independent one-shot sources support simultaneous/mirror activations. Music
runs through a separate 0.60 duck gain while voices are active and restores
linearly to 1.00 over 250 ms after the final voice ends or is stopped. The
existing master/music/SFX/mute settings and combat cues remain in place.
No changes to Ultimate costs, durations, character modifiers or combat rules.
Gain-only normalization reserves headroom; original MP3 bytes and playback
rate are preserved. If the browser disallows audio or a clip fails to preload,
the activation still proceeds and the voice is not replayed late.
`tests/ultimate-audio.cjs` checks asset hashes and fixed-step routing;
`tests/ultimate-audio-browser.cjs` checks actual Web Audio starts and lifecycle.

### Quick Master Volume
The persistent speaker opens a nonmodal volume panel with an immediate 0–100% master gain, percentage display and independent mute toggle. Mute preserves the selected master level. The panel and Settings share the existing persisted audio preferences and Web Audio buses; no music source is restarted. Escape or an outside click dismisses the panel without activating the underlying game control. The match simulation continues while the panel is open.

### Combat HUD & Visual Polish V2
The presentation reads actual combat events and fighter state; no balancing or timing changes. Damage totals include actual HP lost (including chip damage), exclude damage prevented by training mode and cannot count overkill. Successful attack counts exclude blocked attacks; highest combo uses the engine's hit count. Match duration measures active combat only. The segmented gauge shows energy until transformation begins, then the remaining transformation time. Portraits use approved idle sprites, including authored transformed forms; Nick's existing VFX-only transformation uses his original sprite with a green frame. A short original synthesized readiness effect uses the existing sound-effects mixer and plays once per charge. The dedicated HUD regression and Chromium knockout suite cover the new interface and capture gameplay images.
