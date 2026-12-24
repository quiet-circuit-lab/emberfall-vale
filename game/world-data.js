// Emberfall Vale — world layout: places, roads, terrain height, errands.
// One original valley: town in the south, pine forest west, lake east,
// snow peaks north, amber desert in the south-east corner.
'use strict';
const EV = window.EV = {};

EV.WORLD = 1500;               // playable square, metres across
EV.WATER_Y = 2.2;              // lake surface height

// Deterministic PRNG so the valley is identical on every visit.
EV.makeRng = function (seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
EV.clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
EV.lerp = (a, b, t) => a + (b - a) * t;
EV.smooth = (a, b, x) => { const t = EV.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
EV.dist2 = (x1, z1, x2, z2) => { const dx = x1 - x2, dz = z1 - z2; return dx * dx + dz * dz; };

// Named places the map, quests and minimap all agree on.
EV.PLACES = [
  { id: 'town',       name: 'Lanternwick Town',  x: 0,    z: 300,  icon: '⌂' },
  { id: 'clocktower', name: 'Clocktower',        x: -34,  z: 262,  icon: '♜' },
  { id: 'windmill',   name: 'Petal Windmill',    x: -300, z: 330,  icon: '✿' },
  { id: 'forest',     name: 'Whisperpine Forest',x: -420, z: -40,  icon: '♣' },
  { id: 'grove',      name: 'Mooncap Grove',     x: -470, z: -190, icon: '🍄' },
  { id: 'lake',       name: 'Mirror Lake',       x: 400,  z: -60,  icon: '≈' },
  { id: 'lighthouse', name: 'Ember Lighthouse',  x: 545,  z: -255, icon: '🗼' },
  { id: 'observatory',name: 'Star Observatory',  x: -170, z: -545, icon: '★' },
  { id: 'peaks',      name: 'Howling Peaks',     x: 60,   z: -560, icon: '▲' },
  { id: 'ruins',      name: 'Sunken Obelisk',    x: 480,  z: 470,  icon: '◆' },
  { id: 'desert',     name: 'Amber Dunes',       x: 430,  z: 380,  icon: '☀' },
  { id: 'farm',       name: 'Cider Farm',        x: -210, z: 470,  icon: '🍎' },
];
EV.place = id => EV.PLACES.find(p => p.id === id);

// The road network: one loop joining every region, drawn on the ground,
// the minimap and the big map from this single list of waypoints.
EV.ROADS = [
  // main north road: town -> forest edge -> observatory pass
  [[0, 330], [-60, 180], [-150, 40], [-240, -120], [-230, -300], [-170, -470], [-170, -545]],
  // east shore road: town -> lake -> lighthouse
  [[20, 320], [170, 240], [300, 120], [330, -40], [420, -170], [545, -255]],
  // desert road: town -> farm -> dunes -> obelisk
  [[-10, 340], [-210, 470], [60, 540], [330, 500], [480, 470]],
  // windmill lane
  [[-20, 310], [-170, 330], [-300, 330]],
  // peaks trail from observatory east along the ridge foot
  [[-170, -545], [60, -520], [300, -430], [480, -330], [545, -255]],
];

// Terrain height: rolling meadow, raised north peaks, a scooped lake basin,
// flattened town shelf and rippled desert dunes.
EV.heightAt = function (x, z) {
  let h = 6
    + Math.sin(x * 0.008) * 4.5
    + Math.cos(z * 0.007) * 4.0
    + Math.sin((x + z) * 0.004) * 5.0;
  // north peaks
  const peak = EV.smooth(-330, -640, z);
  h += peak * peak * 95 * (0.72 + 0.28 * Math.sin(x * 0.011 + 2.0));
  h += EV.smooth(-300, -560, z) * 18;
  // west forest hills
  h += EV.smooth(-260, -620, x) * 16 * (0.6 + 0.4 * Math.cos(z * 0.01));
  // lake basin
  const lakeD = Math.sqrt(EV.dist2(x, z, 400, -60));
  h = EV.lerp(-4.5, h, EV.smooth(120, 265, lakeD));
  // desert dunes
  const desert = EV.smooth(180, 420, x) * EV.smooth(180, 420, z);
  h += desert * (7 + Math.sin(x * 0.045 + z * 0.02) * 3.2);
  // town shelf: flat and gentle
  const townD = Math.sqrt(EV.dist2(x, z, 0, 300));
  h = EV.lerp(7.5, h, EV.smooth(95, 210, townD));
  // farm + windmill shelves
  const farmD = Math.sqrt(EV.dist2(x, z, -210, 470));
  h = EV.lerp(8.5, h, EV.smooth(60, 150, farmD));
  const millD = Math.sqrt(EV.dist2(x, z, -300, 330));
  h = EV.lerp(11, h, EV.smooth(45, 130, millD));
  const ruinsD = Math.sqrt(EV.dist2(x, z, 480, 470));
  h = EV.lerp(12, h, EV.smooth(70, 190, ruinsD));
  const lightD = Math.sqrt(EV.dist2(x, z, 545, -255));
  h = EV.lerp(10, h, EV.smooth(55, 160, lightD));
  // world rim rises so the valley feels enclosed
  const rim = Math.max(Math.abs(x), Math.abs(z));
  h += EV.smooth(640, 760, rim) * 55;
  return h;
};

// Biome name at a point, for ground colour and the HUD region label.
EV.biomeAt = function (x, z, h) {
  if (h < EV.WATER_Y + 0.4) return 'shore';
  if (z < -400 && h > 42) return 'snow';
  if (z < -330) return 'rock';
  if (x > 240 && z > 240) return 'desert';
  if (x < -240 && z < 220) return 'forest';
  const townD = Math.sqrt(EV.dist2(x, z, 0, 300));
  if (townD < 120) return 'town';
  return 'meadow';
};
EV.BIOME_COLORS = {
  meadow: [0.3, 0.58, 0.26], forest: [0.16, 0.42, 0.24], town: [0.42, 0.64, 0.32],
  desert: [0.92, 0.76, 0.48], rock: [0.55, 0.52, 0.5], snow: [0.95, 0.97, 1.0],
  shore: [0.85, 0.78, 0.58],
};

// Five errands that pull the player across every region in turn.
EV.QUESTS = [
  { id: 'parcel', name: 'The Clocktower Parcel', giver: 'Mira at the clocktower',
    text: 'Take Mira\'s parcel east along the shore road to the Ember Lighthouse keeper.',
    from: [-26, 272], to: [545, -255], reward: 40, kind: 'deliver' },
  { id: 'herbs', name: 'Mooncap Herbs', giver: 'Old Fen the herbalist',
    text: 'Gather 5 glowing mooncap mushrooms in the grove deep in Whisperpine Forest.',
    from: [545, -255], to: [-470, -190], reward: 55, kind: 'gather', need: 5 },
  { id: 'stars', name: 'A Chart of Stars', giver: 'Fen\'s note',
    text: 'Carry the herb bundle north to the Star Observatory above the Howling Peaks.',
    from: [-470, -190], to: [-170, -545], reward: 70, kind: 'deliver' },
  { id: 'race', name: 'The Ridge Run', giver: 'Astrid the astronomer',
    text: 'Race the ridge trail east: pass 4 golden rings before the light fades.',
    from: [-170, -545], to: [545, -255], reward: 80, kind: 'rings', need: 4,
    rings: [[60, -520], [300, -430], [480, -330], [545, -255]] },
  { id: 'obelisk', name: 'The Sunken Obelisk', giver: 'The lighthouse keeper',
    text: 'Bring the lighthouse lens south to the Sunken Obelisk in the Amber Dunes and wake it.',
    from: [545, -255], to: [480, 470], reward: 120, kind: 'deliver' },
];

// Twenty vale crystals hidden at landmarks and beauty spots.
EV.CRYSTALS = [
  [-34, 240], [60, 380], [-300, 300], [-420, -40], [-470, -160], [-380, -260],
  [300, 120], [545, -225], [470, -320], [-170, -515], [60, -500], [300, -400],
  [480, 440], [380, 380], [-210, 440], [-120, 60], [170, 240], [-240, -120],
  [120, -240], [-60, -330],
];
