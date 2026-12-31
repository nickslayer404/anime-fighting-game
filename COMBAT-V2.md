# Grand Awakening • Combat V2

This update applies to the existing game under dist. Serve the repository with its existing audio preparation and startup commands. Run `node tests/combat-v2.cjs` from the repository root for the V2 checks.

| Action | Player 1 | Player 2 |
|---|---|---|
| Punch / Kick | F / G | J / K |
| Power Strike | E | O |
| Block | H | L |
| Special | R | U |
| Ultimate | T | I |
| Crouch / Jump | S / W | ↓ / ↑ |

Hold crouch with Punch for Uppercut, Kick for Sweep or Block for low guard. After an unblocked Punch, Kick or Uppercut tap Jump within 180 ms. At most two aerial attacks are allowed. The second requires a confirmed first hit. Sweep, Power Strike and Air Kick cause knockdown. No diving heavy.

The guard breaks on the fourth blocked hit and stuns for one second. Guard regenerates after 1.5 s, then one point every 750 ms. Attack damage scales to 85%, 70% and then 55%. Stand to block overheads, crouch to block sweeps. High punches miss a crouching target. Recovery after landing is 60 / 100 / 150 ms for an empty jump / air punch / air kick.

| Fighter | Ultimate | Special cooldown |
|---|---|---|
| Luffy | Gear Second | 3 s |
| Enel | Amaru | 5 s |
| Nick | Monster Power | 3.5 s |
| Mitsos | Rage Mode | 4 s |

Special cooldown begins at activation. A hit can stagger the caster while the pending attack still fires. Round end clears pending attacks. CPU controllers use delayed observations and normal input commands. Training debug shows pushboxes in blue, hurtboxes in green and attack boxes in red.

The 42 WebP atlases use 2 × 4 cells of 768 × 320, facing right, anchored at (384, 280). Transformed sheets reuse held poses from the approved previews. Use training debug to check sprite alignment and reach in both directions. The included Node checks exercise gameplay and CPU simulation. The Chrome test covers input, menus, CPU exchanges and sheet decoding. Audio is excluded.

## Playtest

- Run `node tests/combat-v2-matchups.cjs` for 144 seeded CPU matches (all distinct pairings, both sides, four settings). The 90 second cutoff measures long fights. It does not award a win.
- Run `node tests/combat-v2-render.cjs` with the project canvas dependency installed. It decodes the 42 atlases and draws a sample frame from each in both orientations. This isolated renderer check does not exercise browser resource loading.

## Nick CPU follow-up

Use `node tests/nick-matchups.cjs normal 101 120` with easy, normal, hard or expert to repeat 120 games per setting. Each opponent starts on each side for each seed. The time limit is 120 simulation seconds. No player stats are modified.

For Chrome, serve dist over HTTP. Set GAME_URL to its local URL and CHROMIUM_PATH to Chrome before running `node tests/combat-v2-browser.cjs`. The branch-specific workflow exercises keyboard controls for both pairs, checks an AI fight and decodes each atlas.
