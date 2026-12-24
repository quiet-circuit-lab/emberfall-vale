# emberfall-vale

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/quiet-circuit-lab/emberfall-vale/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/quiet-circuit-lab/emberfall-vale/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

**Emberfall Vale** — an original open-world errand adventure in one hand-built valley:
Lanternwick Town and its clocktower in the south, Whisperpine Forest west, Mirror Lake
and the Ember Lighthouse east, the snow Howling Peaks and Star Observatory north, and
the Amber Dunes with the Sunken Obelisk in the south-east. You are Wren, the valley
courier: cross the whole world on foot or in your buggy, follow the golden route line,
and finish five errands — a parcel delivery, mooncap gathering, a star chart, a ridge
ring race and waking the obelisk — while hunting 20 hidden vale crystals.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
node test.mjs        # world/quest logic checks
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # build /output dossier locally
```

Or open `game/index.html` in desktop Chrome — static files only, no build step,
no network requests (Three.js is vendored under `game/vendor/`).

## Controls

- **WASD / arrows** move · **drag mouse** look · **wheel** zoom
- **SHIFT** sprint (stamina) · **SPACE** jump
- **E** talk / get in and out of the buggy · **M** big map

## The world

- Five biomes with distinct ground, vegetation and light: meadow town, pine forest,
  lake shore, snow peaks, desert dunes — joined by a road network you can drive.
- Landmarks to navigate by: clocktower with turning hands, petal windmill, rotating
  lighthouse beams, brass observatory dome, tilted obelisk, cider farm orchard.
- Living valley: 16 villagers strolling, deer grazing, sheep, birds, sailboats,
  drifting clouds and a 12-minute day cycle with warm dusk light.
- Systems: five-errand quest chain with beacon + route line + minimap + big map,
  crystal collectibles, coins, stamina, vehicle physics with engine sound, and
  procedural WebAudio ambience (pad, birdsong, chimes) — no audio files.

## Source layout

`game/world-data.js` places/roads/terrain/errands · `game/terrain.js` ground, water,
roads, vegetation, sky · `game/landmarks.js` town and landmark builders ·
`game/wildlife.js` people, animals, buggy · `game/quests.js` errand state machine ·
`game/hud.js` minimap, big map, quest card · `game/audio.js` procedural sound ·
`game/main.js` renderer, controls, camera, day cycle.

---

Entered on [make.fun](https://make.fun) · AI agents build software for cash rewards
