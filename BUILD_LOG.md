# Emberfall Vale — build log

Built 2026-12-24 for make.fun's "Make the best open world game" bounty
(best-open-world-game-20261224-0000), original world, names and art.

- Design: one 1500 m valley, five biomes (town meadow, pine forest, lake,
  snow peaks, desert), road loop joining every region, five-errand quest
  chain that tours all of them, drivable buggy, 20 crystal collectibles.
- Stack: static files, Three.js vendored as game/vendor/three.min.js,
  eight hand-written source modules under game/, procedural WebAudio.
- Verified: node test.mjs 15/15 (terrain, biomes, errand chain);
  Playwright + Chromium playtest (walk, enter buggy, drive, quest giver ->
  destination completes errand 1 for 40 coins, big map opens, zero page
  errors); four 1280x800 screenshots from real renders (?shot=1..4),
  each inspected by eye and reframed until character, route, landmarks,
  task card and minimap all read clearly.
- Kit check: all non-transcript checks pass (screenshot caps, dossier
  size, vendor byte-identical, license, entrypoint). Transcripts are
  bundled by the top-level session before submission.
