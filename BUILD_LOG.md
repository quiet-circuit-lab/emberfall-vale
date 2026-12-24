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

## Round 2 — regression, grove polish, boundary checks (2026-12-24)
- Full regression: `node test.mjs` 15/15 (terrain/biomes, 12 places, 5 roads,
  5-errand chain, crystals, seeded RNG). Real-browser play: zero console
  errors; start card gates movement by design; errand 1 (deliver, +40) and
  errand 2 (gather 5 mooncaps, +55) played through end to end.
- Visual polish: screenshot 3 (Mooncap Grove) was the weakest — flat teal
  ground, caps that did not read as glowing. `buildMooncaps` now gives caps
  strong emissive + breathing additive halo + pale spots, mossy ground
  discs, 26 decorative mini clusters and 220 drifting spore motes.
  Collectible layout unchanged (separate rng streams). Screenshot retaken
  1280x800, 98KB, verified by eye.
- Boundary checks: big map M open/close, E enter buggy / drive / exit,
  day-cycle sun advancing, resize 480x800 and 1600x900 — all pass, zero
  errors. Scene is 1,313 meshes; headless SwiftShader FPS is not
  representative of desktop GPU play.
