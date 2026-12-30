# Cinematic K.O. & Victory (approval build)
- Existing combat endRound, KO_SECONDS, winner selection, victory/defeat animation choice, audio and replay flow are untouched.
- Original CSS knockout emblem, dark stroke, layered gradient, angular impact silhouette. Paused CSS keyframes are sampled directly from the simulation KO clock; scale-in 0–0.36 s, readable hold until 1.2 s, fade to 2.0 s.
- Reduced flash removes the impact silhouette; reduced motion (game preference or OS preference) disables the animated entrance/fade and banner slide. No flash, strobe or full-screen effect.
- Winner/draw banner and navigation are structural HTML underneath the arena, never over the fighters. The winner banner appears during KO; the four navigation buttons appear exclusively in RESULTS. Rematch (Enter), Character Select, Change Arena, Main Menu; Tab and focused left/right keyboard navigation.
- Training retains infinite HP / no KO behavior.
- Browser tests force documented engine endRound outcomes as test fixtures, not through a game cheat or shipped QA hook; they verify all eight arenas, four fighters, modes, exact two-second threshold, accessibility preference, layout, and keyboard/mouse actions. Existing tests remain intact and test UI KO with actual combat inputs.
