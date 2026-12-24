// Emberfall Vale — town, landmarks, collectibles and quest props.
// Every landmark is a silhouette you can navigate by from across the valley.
'use strict';
EV.colliders = [];
EV.animated = [];   // {update(t, dt)} hooks ticked by main.js

const MAT = {
  wall: new THREE.MeshLambertMaterial({ color: 0xf3e2c2 }),
  wallPink: new THREE.MeshLambertMaterial({ color: 0xf2c9b8 }),
  wallBlue: new THREE.MeshLambertMaterial({ color: 0xc4d8e8 }),
  roofRed: new THREE.MeshLambertMaterial({ color: 0xb84a3a }),
  roofSlate: new THREE.MeshLambertMaterial({ color: 0x54677c }),
  roofTeal: new THREE.MeshLambertMaterial({ color: 0x3d8a7d }),
  timber: new THREE.MeshLambertMaterial({ color: 0x8a5f38 }),
  stone: new THREE.MeshLambertMaterial({ color: 0xa9a49b }),
  white: new THREE.MeshLambertMaterial({ color: 0xf7f3ea }),
  gold: new THREE.MeshPhongMaterial({ color: 0xffc94d, shininess: 90, specular: 0xfff2cc }),
  glow: new THREE.MeshBasicMaterial({ color: 0xffe9a8 }),
};
EV.MAT = MAT;

function box(w, h, d, mat, x, y, z, ry) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); if (ry) m.rotation.y = ry;
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
function prismRoof(w, h, d, mat) {
  const geo = new THREE.CylinderGeometry(0.01, 1, 1, 4, 1);
  const m = new THREE.Mesh(geo, mat);
  m.scale.set(w * 0.74, h, d * 0.74);
  m.rotation.y = Math.PI / 4;
  m.castShadow = true;
  return m;
}
EV.box = box;

// One cottage: walls, pitched roof, door, glowing windows, chimney.
EV.buildHouse = function (scene, x, z, ry, wallMat, roofMat, scale) {
  const g = new THREE.Group();
  const h = EV.heightAt(x, z);
  g.position.set(x, h, z); g.rotation.y = ry; g.scale.setScalar(scale || 1);
  g.add(box(11, 6.5, 9, wallMat, 0, 3.25, 0));
  const roof = prismRoof(12.5, 4.6, 10.5, roofMat); roof.position.y = 8.8; g.add(roof);
  g.add(box(2, 3.6, 0.4, MAT.timber, 0, 1.8, 4.6));
  for (const wx of [-3.4, 3.4]) {
    const win = box(1.7, 1.7, 0.25, MAT.glow, wx, 3.6, 4.55); win.castShadow = false; g.add(win);
  }
  g.add(box(1.1, 3, 1.1, MAT.stone, 3.6, 9.6, -1.5));
  scene.add(g);
  EV.colliders.push({ x, z, r: 7.5 * (scale || 1) });
  return g;
};

// Lanternwick Town: ring of cottages, market stalls, lanterns, fountain.
EV.buildTown = function (scene) {
  const rng = EV.makeRng(99);
  const walls = [MAT.wall, MAT.wallPink, MAT.wallBlue];
  const roofs = [MAT.roofRed, MAT.roofSlate, MAT.roofTeal];
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + rng() * 0.14;
    const r = 58 + (i % 3) * 26 + rng() * 8;
    const x = Math.cos(a) * r, z = 300 + Math.sin(a) * r * 0.82;
    if (Math.abs(x) < 16 && z > 330) continue;          // keep the south gate clear
    EV.buildHouse(scene, x, z, -a + Math.PI / 2 + (rng() - 0.5) * 0.4,
      walls[i % 3], roofs[i % 3], 0.9 + rng() * 0.45);
  }
  // market stalls around the plaza
  const awnings = [0xe2604f, 0x4f9de2, 0xf2b84b, 0x6fbf73, 0xb07fe0, 0xe28bb4];
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2 + 0.4;
    const x = Math.cos(a) * 30, z = 300 + Math.sin(a) * 26;
    const g = new THREE.Group();
    g.position.set(x, EV.heightAt(x, z), z); g.rotation.y = -a;
    g.add(box(7, 2.2, 4, MAT.timber, 0, 1.1, 0));
    const awn = box(8.4, 0.35, 5.6, new THREE.MeshLambertMaterial({ color: awnings[i] }), 0, 4.6, 0);
    awn.rotation.x = 0.18; g.add(awn);
    for (const px of [-3.6, 3.6]) g.add(box(0.35, 4.6, 0.35, MAT.timber, px, 2.3, 2.2));
    for (let c = 0; c < 5; c++) {
      const crate = box(1.1, 1.1, 1.1, new THREE.MeshLambertMaterial({ color: awnings[(i + c) % 6] }),
        -2.6 + c * 1.35, 2.8, 0.6);
      g.add(crate);
    }
    scene.add(g);
  }
  // fountain
  const fy = EV.heightAt(0, 300);
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(9, 10, 2, 18), MAT.stone);
  basin.position.set(0, fy + 1, 300); basin.castShadow = true; scene.add(basin);
  const pool = new THREE.Mesh(new THREE.CircleGeometry(8.2, 18),
    new THREE.MeshPhongMaterial({ color: 0x5fb6dd, shininess: 160 }));
  pool.rotation.x = -Math.PI / 2; pool.position.set(0, fy + 2.05, 300); scene.add(pool);
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.6, 7, 8), MAT.stone);
  spire.position.set(0, fy + 5, 300); scene.add(spire);
  const orb = new THREE.Mesh(new THREE.SphereGeometry(1.7, 12, 10), MAT.gold);
  orb.position.set(0, fy + 9.6, 300); scene.add(orb);
  EV.colliders.push({ x: 0, z: 300, r: 11 });
  // lantern posts along the plaza and roads
  EV.buildLanterns(scene);
};

// Glowing lantern posts: plaza ring plus every road waypoint.
EV.buildLanterns = function (scene) {
  const spots = [];
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * Math.PI * 2;
    spots.push([Math.cos(a) * 44, 300 + Math.sin(a) * 38]);
  }
  for (const road of EV.ROADS) for (const [x, z] of road) spots.push([x + 7, z + 5]);
  const poleGeo = new THREE.CylinderGeometry(0.16, 0.22, 5.2, 6);
  const lampGeo = new THREE.SphereGeometry(0.62, 10, 8);
  const poles = new THREE.InstancedMesh(poleGeo, MAT.timber, spots.length);
  const lamps = new THREE.InstancedMesh(lampGeo, MAT.glow, spots.length);
  const dummy = new THREE.Object3D();
  spots.forEach(([x, z], i) => {
    const h = EV.heightAt(x, z);
    dummy.position.set(x, h + 2.6, z); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1);
    dummy.updateMatrix(); poles.setMatrixAt(i, dummy.matrix);
    dummy.position.y = h + 5.5; dummy.updateMatrix(); lamps.setMatrixAt(i, dummy.matrix);
  });
  scene.add(poles); scene.add(lamps);
};

// The clocktower: tallest thing in town, hands turning, bell on top.
EV.buildClocktower = function (scene) {
  const { x, z } = EV.place('clocktower');
  const h = EV.heightAt(x, z);
  const g = new THREE.Group(); g.position.set(x, h, z);
  g.add(box(13, 34, 13, MAT.wall, 0, 17, 0));
  g.add(box(15, 3, 15, MAT.stone, 0, 35.5, 0));
  const spire = prismRoof(15, 13, 15, MAT.roofTeal); spire.position.y = 43.5; g.add(spire);
  const finial = new THREE.Mesh(new THREE.SphereGeometry(1.5, 10, 8), MAT.gold);
  finial.position.y = 51; g.add(finial);
  const face = new THREE.Mesh(new THREE.CircleGeometry(4.6, 24), MAT.white);
  face.position.set(0, 29, 6.6); g.add(face);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(4.6, 0.4, 8, 24), MAT.gold);
  rim.position.copy(face.position); g.add(rim);
  const hour = box(0.55, 3, 0.2, MAT.timber, 0, 29, 6.85);
  const minute = box(0.4, 4.1, 0.2, MAT.timber, 0, 29, 6.9);
  hour.geometry.translate(0, 1.2, 0); minute.geometry.translate(0, 1.7, 0);
  g.add(hour); g.add(minute);
  for (let i = 0; i < 4; i++) {
    const win = box(2, 3.4, 0.3, MAT.glow, 0, 9 + i * 5.5, 6.6); win.castShadow = false; g.add(win);
  }
  g.add(box(3.4, 6, 0.5, MAT.timber, 0, 3, 6.6));
  scene.add(g);
  EV.colliders.push({ x, z, r: 10 });
  EV.animated.push({ update(t) { hour.rotation.z = -t * 0.05; minute.rotation.z = -t * 0.6; } });
};

// Petal Windmill: tapered tower, four petal sails turning slowly.
EV.buildWindmill = function (scene) {
  const { x, z } = EV.place('windmill');
  const h = EV.heightAt(x, z);
  const g = new THREE.Group(); g.position.set(x, h, z); g.rotation.y = 0.5;
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 8.5, 30, 10), MAT.white);
  tower.position.y = 15; tower.castShadow = true; g.add(tower);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(7, 8, 10), MAT.roofRed);
  cap.position.y = 34; cap.castShadow = true; g.add(cap);
  const sails = new THREE.Group(); sails.position.set(0, 29, 7.5);
  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Group(); arm.rotation.z = i * Math.PI / 2;
    arm.add(box(0.7, 17, 0.7, MAT.timber, 0, 8.5, 0));
    const petal = box(4.6, 12, 0.25, new THREE.MeshLambertMaterial({ color: 0xf6e7c8 }), 2.6, 10.5, 0);
    arm.add(petal);
    sails.add(arm);
  }
  const hub = new THREE.Mesh(new THREE.SphereGeometry(1.6, 10, 8), MAT.gold);
  sails.add(hub);
  g.add(sails);
  g.add(box(3, 5.5, 0.5, MAT.timber, 0, 2.75, 8.2));
  scene.add(g);
  EV.colliders.push({ x, z, r: 10 });
  EV.animated.push({ update(t) { sails.rotation.z = t * 0.35; } });
};

// Ember Lighthouse: red-white bands, rotating twin beams over the lake.
EV.buildLighthouse = function (scene) {
  const { x, z } = EV.place('lighthouse');
  const h = EV.heightAt(x, z);
  const g = new THREE.Group(); g.position.set(x, h, z);
  const bands = [0xd84f3d, 0xf7f3ea, 0xd84f3d, 0xf7f3ea, 0xd84f3d];
  bands.forEach((color, i) => {
    const seg = new THREE.Mesh(
      new THREE.CylinderGeometry(5.6 - i * 0.55, 6.1 - i * 0.55, 9, 14),
      new THREE.MeshLambertMaterial({ color }));
    seg.position.y = 4.5 + i * 9; seg.castShadow = true; g.add(seg);
  });
  const gallery = new THREE.Mesh(new THREE.CylinderGeometry(5.4, 5.4, 1.6, 14), MAT.stone);
  gallery.position.y = 45.8; g.add(gallery);
  const lampRoom = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 5, 10), MAT.glow);
  lampRoom.position.y = 49; g.add(lampRoom);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(4.6, 5, 10), MAT.roofSlate);
  cap.position.y = 54; cap.castShadow = true; g.add(cap);
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: 0.07, depthWrite: false });
  const beams = new THREE.Group(); beams.position.y = 49;
  for (const dir of [1, -1]) {
    const beam = new THREE.Mesh(new THREE.ConeGeometry(13, 150, 12, 1, true), beamMat);
    beam.rotation.z = dir * Math.PI / 2;
    beam.position.x = dir * 75;
    beams.add(beam);
  }
  g.add(beams);
  EV.buildHouse(scene, x + 20, z + 14, -0.7, MAT.wall, MAT.roofRed, 1);
  scene.add(g);
  EV.colliders.push({ x, z, r: 8.5 });
  EV.animated.push({ update(t) { beams.rotation.y = t * 0.45; } });
};

// Star Observatory on the ridge: stone drum, brass dome, telescope.
EV.buildObservatory = function (scene) {
  const { x, z } = EV.place('observatory');
  const h = EV.heightAt(x, z);
  const g = new THREE.Group(); g.position.set(x, h, z);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(13, 15, 16, 16), MAT.stone);
  drum.position.y = 8; drum.castShadow = true; g.add(drum);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(13.4, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshPhongMaterial({ color: 0xc98f4e, shininess: 70 }));
  dome.position.y = 16; dome.castShadow = true; g.add(dome);
  const slit = box(4.5, 11, 1, MAT.timber, 0, 21, 12.4); slit.rotation.x = -0.5; g.add(slit);
  const scope = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.5, 17, 10), MAT.gold);
  scope.position.set(0, 23, 13); scope.rotation.x = 1.05; scope.castShadow = true; g.add(scope);
  g.add(box(4, 7, 0.6, MAT.timber, 0, 3.5, 14.6));
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2 + 0.5;
    const win = box(1.8, 2.6, 0.3, MAT.glow, Math.sin(a) * 14.2, 9, Math.cos(a) * 14.2);
    win.rotation.y = a; win.castShadow = false; g.add(win);
  }
  scene.add(g);
  EV.colliders.push({ x, z, r: 16 });
};

// Sunken Obelisk in the dunes: tilted monolith, gold cap, ring of pillars.
EV.buildObelisk = function (scene) {
  const { x, z } = EV.place('ruins');
  const h = EV.heightAt(x, z);
  const g = new THREE.Group(); g.position.set(x, h - 2, z);
  const sandstone = new THREE.MeshLambertMaterial({ color: 0xd8bd8e });
  const monolith = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 4.6, 36, 4), sandstone);
  monolith.position.y = 15; monolith.rotation.z = 0.07; monolith.rotation.y = Math.PI / 4;
  monolith.castShadow = true; g.add(monolith);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(3.4, 5, 4), MAT.gold);
  cap.position.set(-2.4, 35, 0); cap.rotation.y = Math.PI / 4; cap.rotation.z = 0.07; g.add(cap);
  const rng = EV.makeRng(31);
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2;
    const px = Math.cos(a) * 24, pz = Math.sin(a) * 24;
    const ph = 6 + rng() * 9;
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 2, ph, 8), sandstone);
    pillar.position.set(px, EV.heightAt(x + px, z + pz) - h + ph / 2, pz);
    pillar.rotation.z = (rng() - 0.5) * 0.16;
    pillar.castShadow = true; g.add(pillar);
    EV.colliders.push({ x: x + px, z: z + pz, r: 2.6 });
  }
  const dais = new THREE.Mesh(new THREE.CylinderGeometry(15, 17, 2.4, 18), sandstone);
  dais.position.y = 1.2; dais.receiveShadow = true; g.add(dais);
  scene.add(g);
  EV.colliders.push({ x, z, r: 6 });
  EV.obeliskCap = cap;
};

// Cider Farm: barn, silo, orchard rows and fences.
EV.buildFarm = function (scene) {
  const { x, z } = EV.place('farm');
  const h = EV.heightAt(x, z);
  const g = new THREE.Group(); g.position.set(x, h, z); g.rotation.y = 0.35;
  const barnRed = new THREE.MeshLambertMaterial({ color: 0xa83c30 });
  g.add(box(20, 11, 14, barnRed, 0, 5.5, 0));
  const roof = prismRoof(22, 7, 16, MAT.roofSlate); roof.position.y = 14.5; g.add(roof);
  g.add(box(6, 8, 0.5, MAT.white, 0, 4, 7.2));
  const silo = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 20, 12), MAT.stone);
  silo.position.set(16, 10, -3); silo.castShadow = true; g.add(silo);
  const siloCap = new THREE.Mesh(new THREE.SphereGeometry(4.1, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), MAT.roofRed);
  siloCap.position.set(16, 20, -3); g.add(siloCap);
  scene.add(g);
  EV.colliders.push({ x, z, r: 13 }, { x: x + 16, z: z - 3, r: 5.5 });
  // orchard: neat rows of apple trees west of the barn
  const rng = EV.makeRng(7);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) {
    const tx = x - 45 + c * 13 + (rng() - 0.5) * 2, tz = z - 26 + r * 15;
    const th = EV.heightAt(tx, tz);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 3.6, 6), MAT.timber);
    trunk.position.set(tx, th + 1.8, tz); scene.add(trunk);
    const crown = new THREE.Mesh(new THREE.SphereGeometry(3.3, 10, 8),
      new THREE.MeshLambertMaterial({ color: 0x6fae4a }));
    crown.position.set(tx, th + 5.6, tz); crown.castShadow = true; scene.add(crown);
    for (let a = 0; a < 6; a++) {
      const apple = new THREE.Mesh(new THREE.SphereGeometry(0.42, 6, 5),
        new THREE.MeshLambertMaterial({ color: 0xd83a2e }));
      const aa = rng() * Math.PI * 2;
      apple.position.set(tx + Math.cos(aa) * 3, th + 4.6 + rng() * 2.2, tz + Math.sin(aa) * 3);
      scene.add(apple);
    }
  }
};

// Vale crystals: floating spinning gems with a soft point of light colour.
EV.buildCrystals = function (scene) {
  EV.crystalMeshes = EV.CRYSTALS.map(([x, z], i) => {
    const h = EV.heightAt(x, z);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(1.15),
      new THREE.MeshPhongMaterial({ color: 0x7fe7ff, emissive: 0x1d7d99, shininess: 120, transparent: true, opacity: 0.94 }));
    gem.position.set(x, Math.max(h, EV.WATER_Y) + 2.4, z);
    gem.castShadow = true;
    scene.add(gem);
    return { mesh: gem, x, z, taken: false, phase: i * 0.7 };
  });
  EV.animated.push({ update(t) {
    for (const c of EV.crystalMeshes) {
      if (c.taken) continue;
      c.mesh.rotation.y = t * 1.6 + c.phase;
      c.mesh.position.y += Math.sin(t * 2.2 + c.phase) * 0.008;
    }
  } });
};

// Mooncap mushrooms for the herb errand: glowing caps in the grove.
// Round-2 polish: caps truly glow (strong emissive + additive halo), pale
// spots, mossy ground discs, mini non-collectible clusters and drifting
// spore motes so the grove reads as a magical clearing, not flat grass.
EV.buildMooncaps = function (scene) {
  const rng = EV.makeRng(2024);
  const spotRng = EV.makeRng(4242);   // spots must not shift quest layout
  EV.mooncaps = [];
  const capMat = new THREE.MeshPhongMaterial({
    color: 0xbdf1ff, emissive: 0x3fa8c9, emissiveIntensity: 1.15, shininess: 60 });
  const haloMat = new THREE.MeshBasicMaterial({
    color: 0x7fd8f2, transparent: true, opacity: 0.07,
    blending: THREE.AdditiveBlending, depthWrite: false });
  const mossMat = new THREE.MeshLambertMaterial({ color: 0x4d8f68 });
  const spotMat = new THREE.MeshBasicMaterial({ color: 0xeafcff });
  const makeCap = (r) => {
    const g = new THREE.Group();
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.24, r * 0.38, r * 1.15, 8), MAT.white);
    stem.position.y = r * 0.57; g.add(stem);
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(r, 14, 9, 0, Math.PI * 2, 0, Math.PI / 2), capMat);
    cap.position.y = r * 1.1; cap.castShadow = true; g.add(cap);
    const halo = new THREE.Mesh(new THREE.SphereGeometry(r * 1.32, 12, 9), haloMat);
    halo.position.y = r * 1.25; g.add(halo);
    for (let s = 0; s < 5; s++) {           // pale spots on the cap dome
      const a = spotRng() * Math.PI * 2, e = 0.35 + spotRng() * 0.75;
      const spot = new THREE.Mesh(new THREE.SphereGeometry(r * 0.13, 6, 5), spotMat);
      spot.position.set(Math.cos(a) * Math.sin(e) * r, r * 1.1 + Math.cos(e) * r,
        Math.sin(a) * Math.sin(e) * r);
      g.add(spot);
    }
    return g;
  };
  for (let i = 0; i < 9; i++) {
    const x = -470 + (rng() - 0.5) * 130, z = -190 + (rng() - 0.5) * 130;
    const h = EV.heightAt(x, z);
    const moss = new THREE.Mesh(new THREE.CircleGeometry(5.0, 18), mossMat);
    moss.rotation.x = -Math.PI / 2; moss.position.set(x, h + 0.06, z);
    moss.receiveShadow = true; scene.add(moss);
    const g = makeCap(2.1); g.position.set(x, h, z);
    scene.add(g);
    EV.mooncaps.push({ mesh: g, x, z, taken: false });
  }
  // Decorative mini clusters fill the clearing (separate rng: quest layout
  // above stays byte-identical).
  const deco = EV.makeRng(777);
  for (let i = 0; i < 26; i++) {
    const x = -470 + (deco() - 0.5) * 190, z = -190 + (deco() - 0.5) * 190;
    const g = makeCap(0.7 + deco() * 0.9);
    g.position.set(x, EV.heightAt(x, z), z);
    scene.add(g);
  }
  // Drifting spore motes over the grove.
  const N = 220, pos = new Float32Array(N * 3), base = [];
  for (let i = 0; i < N; i++) {
    const x = -470 + (deco() - 0.5) * 200, z = -190 + (deco() - 0.5) * 200;
    const y = EV.heightAt(x, z) + 1 + deco() * 7;
    base.push([x, y, z, deco() * Math.PI * 2]);
    pos.set([x, y, z], i * 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const spores = new THREE.Points(geo, new THREE.PointsMaterial({
    color: 0xaee9ff, size: 0.45, transparent: true, opacity: 0.6,
    blending: THREE.AdditiveBlending, depthWrite: false }));
  scene.add(spores);
  EV.animated.push({ update(t) {
    const p = geo.attributes.position;
    for (let i = 0; i < N; i++) {
      const b = base[i];
      p.setXYZ(i, b[0] + Math.sin(t * 0.5 + b[3]) * 1.6,
        b[1] + Math.sin(t * 0.9 + b[3] * 2) * 0.8,
        b[2] + Math.cos(t * 0.4 + b[3]) * 1.6);
    }
    p.needsUpdate = true;
    haloMat.opacity = 0.06 + Math.sin(t * 2.1) * 0.02;   // gentle breathing glow
  } });
};

// Golden rings for the Ridge Run errand.
EV.buildRings = function (scene) {
  const quest = EV.QUESTS.find(q => q.kind === 'rings');
  EV.ringMeshes = quest.rings.map(([x, z]) => {
    const h = EV.heightAt(x, z);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(6.5, 0.65, 10, 28), MAT.gold);
    ring.position.set(x, h + 8, z);
    ring.castShadow = true;
    scene.add(ring);
    return { mesh: ring, x, z, passed: false };
  });
  EV.animated.push({ update(t) {
    for (const r of EV.ringMeshes) if (!r.passed) r.mesh.rotation.y = Math.sin(t * 0.8) * 0.35;
  } });
};

// A wooden jetty and rowboats on Mirror Lake.
EV.buildJetty = function (scene) {
  const g = new THREE.Group();
  g.position.set(255, EV.WATER_Y, -30); g.rotation.y = -0.5;
  for (let i = 0; i < 9; i++) g.add(box(4.4, 0.5, 3.4, MAT.timber, i * 3.6, 1.1, 0));
  for (const px of [2, 14, 26]) for (const pz of [-1.8, 1.8])
    g.add(box(0.5, 3.4, 0.5, MAT.timber, px, -0.4, pz));
  scene.add(g);
  const rng = EV.makeRng(55);
  EV.boats = [];
  for (let i = 0; i < 4; i++) {
    const boat = new THREE.Group();
    const hull = box(6.5, 1.6, 2.8, new THREE.MeshLambertMaterial({ color: [0xb84a3a, 0x3d8a7d, 0xe2a63d, 0x54677c][i] }), 0, 0.8, 0);
    boat.add(hull);
    boat.add(box(0.35, 5.5, 0.35, MAT.timber, 0, 3.6, 0));
    const sail = box(0.18, 4.2, 3.4, MAT.white, 0, 3.9, 1.4);
    boat.add(sail);
    const bx = 330 + rng() * 190, bz = -190 + rng() * 240;
    boat.position.set(bx, EV.WATER_Y + 0.25, bz);
    boat.rotation.y = rng() * Math.PI * 2;
    scene.add(boat);
    EV.boats.push({ mesh: boat, phase: i * 1.7 });
  }
  EV.animated.push({ update(t) {
    for (const b of EV.boats) {
      b.mesh.position.y = EV.WATER_Y + 0.25 + Math.sin(t * 1.1 + b.phase) * 0.22;
      b.mesh.rotation.z = Math.sin(t * 0.9 + b.phase) * 0.045;
    }
  } });
};
