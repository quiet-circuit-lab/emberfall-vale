// Emberfall Vale — people, animals, the courier and her buggy.
'use strict';

// A little low-poly person: tunic, head, hat, swinging arms and legs.
EV.buildPerson = function (tunicColor, hatColor, skinColor) {
  const g = new THREE.Group();
  const tunic = new THREE.MeshLambertMaterial({ color: tunicColor });
  const skin = new THREE.MeshLambertMaterial({ color: skinColor || 0xf2c49b });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.72, 1.55, 10), tunic);
  body.position.y = 1.55; body.castShadow = true; g.add(body);
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.7, 0.32, 10),
    new THREE.MeshLambertMaterial({ color: 0x6b4423 }));
  belt.position.y = 1.12; g.add(belt);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.52, 12, 10), skin);
  head.position.y = 2.72; head.castShadow = true; g.add(head);
  const hat = new THREE.Mesh(new THREE.ConeGeometry(0.78, 0.85, 10),
    new THREE.MeshLambertMaterial({ color: hatColor }));
  hat.position.y = 3.32; hat.castShadow = true; g.add(hat);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.1, 12),
    new THREE.MeshLambertMaterial({ color: hatColor }));
  brim.position.y = 2.98; g.add(brim);
  const limbs = {};
  for (const side of [-1, 1]) {
    const arm = new THREE.Group(); arm.position.set(side * 0.68, 2.15, 0);
    const armMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.16, 1.25, 7), tunic);
    armMesh.position.y = -0.6; armMesh.castShadow = true; arm.add(armMesh);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), skin);
    hand.position.y = -1.28; arm.add(hand);
    g.add(arm);
    const leg = new THREE.Group(); leg.position.set(side * 0.3, 0.92, 0);
    const legMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.95, 7),
      new THREE.MeshLambertMaterial({ color: 0x5a4a3a }));
    legMesh.position.y = -0.48; legMesh.castShadow = true; leg.add(legMesh);
    g.add(leg);
    limbs[side < 0 ? 'armL' : 'armR'] = arm;
    limbs[side < 0 ? 'legL' : 'legR'] = leg;
  }
  g.userData.limbs = limbs;
  g.userData.walkPhase = 0;
  return g;
};

// Swing limbs by speed; called for player and every villager.
EV.animateWalk = function (person, speed, dt) {
  const u = person.userData;
  u.walkPhase += dt * (2.2 + speed * 1.15);
  const swing = Math.min(1, speed / 6) * 0.75;
  const s = Math.sin(u.walkPhase) * swing;
  u.limbs.armL.rotation.x = s; u.limbs.armR.rotation.x = -s;
  u.limbs.legL.rotation.x = -s; u.limbs.legR.rotation.x = s;
};

// Villagers strolling the plaza ring and the shore road.
EV.buildVillagers = function (scene) {
  const rng = EV.makeRng(808);
  const tunics = [0xc4553b, 0x3d7a9e, 0x6f9e4a, 0xd9a441, 0x8a5fae, 0x4aa39a, 0xd97b9f, 0x7a6a4f];
  EV.villagers = [];
  for (let i = 0; i < 16; i++) {
    const person = EV.buildPerson(tunics[i % tunics.length], tunics[(i + 3) % tunics.length]);
    scene.add(person);
    const onRoad = i >= 10;
    EV.villagers.push({
      mesh: person, onRoad,
      angle: rng() * Math.PI * 2,
      radius: 34 + rng() * 22,
      roadT: rng(), roadDir: rng() < 0.5 ? 1 : -1,
      speed: 2.2 + rng() * 1.6,
    });
  }
  const shore = EV.ROADS[1];
  EV.animated.push({ update(t, dt) {
    for (const v of EV.villagers) {
      let x, z, heading;
      if (v.onRoad) {
        v.roadT += dt * v.speed * v.roadDir / 900;
        if (v.roadT > 1 || v.roadT < 0) { v.roadDir *= -1; v.roadT = EV.clamp(v.roadT, 0, 1); }
        const seg = v.roadT * (shore.length - 1);
        const i = Math.min(Math.floor(seg), shore.length - 2), f = seg - i;
        x = EV.lerp(shore[i][0], shore[i + 1][0], f) + 5;
        z = EV.lerp(shore[i][1], shore[i + 1][1], f) + 4;
        heading = Math.atan2(shore[i + 1][0] - shore[i][0], shore[i + 1][1] - shore[i][1])
          + (v.roadDir < 0 ? Math.PI : 0);
      } else {
        v.angle += dt * v.speed / v.radius;
        x = Math.cos(v.angle) * v.radius;
        z = 300 + Math.sin(v.angle) * v.radius * 0.84;
        heading = -v.angle;
      }
      v.mesh.position.set(x, EV.heightAt(x, z), z);
      v.mesh.rotation.y = heading;
      EV.animateWalk(v.mesh, v.speed, dt);
    }
  } });
};

// Deer grazing at the forest edge, sheep by the farm, birds overhead.
EV.buildAnimals = function (scene) {
  const rng = EV.makeRng(606);
  EV.deer = [];
  const deerMat = new THREE.MeshLambertMaterial({ color: 0xb07a4a });
  for (let i = 0; i < 9; i++) {
    const deer = new THREE.Group();
    const body = EV.box(2.6, 1.5, 1.2, deerMat, 0, 1.9, 0); deer.add(body);
    const neck = EV.box(0.55, 1.5, 0.55, deerMat, 1.45, 2.9, 0); neck.rotation.z = -0.5; deer.add(neck);
    const head = EV.box(1.15, 0.62, 0.62, deerMat, 2.05, 3.6, 0); deer.add(head);
    for (const side of [-1, 1]) {
      const antler = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.5, 5),
        new THREE.MeshLambertMaterial({ color: 0xe8dcc2 }));
      antler.position.set(1.85, 4.5, side * 0.34); antler.rotation.x = side * 0.5;
      deer.add(antler);
      for (const lx of [-0.95, 0.95]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.12, 1.7, 6), deerMat);
        leg.position.set(lx, 0.85, side * 0.42); deer.add(leg);
      }
    }
    const x = -330 + rng() * 220, z = -160 + rng() * 320;
    deer.position.set(x, EV.heightAt(x, z), z);
    deer.rotation.y = rng() * Math.PI * 2;
    scene.add(deer);
    EV.deer.push({ mesh: deer, head, phase: rng() * 9, home: [x, z] });
  }
  EV.sheep = [];
  const wool = new THREE.MeshLambertMaterial({ color: 0xf4efe4 });
  for (let i = 0; i < 10; i++) {
    const sheep = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(1.25, 10, 8), wool);
    body.position.y = 1.35; body.scale.set(1.25, 0.9, 0.95); body.castShadow = true; sheep.add(body);
    sheep.add(EV.box(0.75, 0.7, 0.7, new THREE.MeshLambertMaterial({ color: 0x4a4038 }), 1.65, 1.55, 0));
    for (const lx of [-0.8, 0.8]) for (const lz of [-0.45, 0.45]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 1, 6),
        new THREE.MeshLambertMaterial({ color: 0x4a4038 }));
      leg.position.set(lx, 0.5, lz); sheep.add(leg);
    }
    const x = -150 + rng() * 130, z = 420 + rng() * 110;
    sheep.position.set(x, EV.heightAt(x, z), z);
    sheep.rotation.y = rng() * Math.PI * 2;
    scene.add(sheep);
    EV.sheep.push({ mesh: sheep, phase: rng() * 9 });
  }
  EV.birds = [];
  const birdMat = new THREE.MeshBasicMaterial({ color: 0x33404d, side: THREE.DoubleSide });
  for (let i = 0; i < 14; i++) {
    const bird = new THREE.Group();
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.85), birdMat);
      wing.position.x = side * 1.3;
      const pivot = new THREE.Group(); pivot.add(wing);
      bird.add(pivot);
      bird.userData[side < 0 ? 'wl' : 'wr'] = pivot;
    }
    scene.add(bird);
    EV.birds.push({
      mesh: bird, cx: (rng() - 0.5) * 700, cz: (rng() - 0.5) * 700,
      r: 90 + rng() * 160, h: 95 + rng() * 70, speed: 0.05 + rng() * 0.05, phase: rng() * 9,
    });
  }
  EV.animated.push({ update(t, dt) {
    for (const d of EV.deer) {
      d.head.position.y = 3.6 - Math.max(0, Math.sin(t * 0.45 + d.phase)) * 1.5;  // grazing dips
      d.mesh.position.x = d.home[0] + Math.sin(t * 0.07 + d.phase) * 14;
      d.mesh.position.z = d.home[1] + Math.cos(t * 0.05 + d.phase) * 14;
      d.mesh.position.y = EV.heightAt(d.mesh.position.x, d.mesh.position.z);
      d.mesh.rotation.y = Math.sin(t * 0.07 + d.phase) * 1.2;
    }
    for (const s of EV.sheep) s.mesh.position.y =
      EV.heightAt(s.mesh.position.x, s.mesh.position.z) + Math.abs(Math.sin(t * 1.4 + s.phase)) * 0.12;
    for (const b of EV.birds) {
      const a = t * b.speed + b.phase;
      b.mesh.position.set(b.cx + Math.cos(a) * b.r, b.h + Math.sin(t * 0.7 + b.phase) * 6, b.cz + Math.sin(a) * b.r);
      b.mesh.rotation.y = -a;
      const flap = Math.sin(t * 9 + b.phase) * 0.65;
      b.mesh.userData.wl.rotation.z = flap;
      b.mesh.userData.wr.rotation.z = -flap;
    }
  } });
};

// Wren's buggy: open-top runabout with brass lamps and a parcel crate.
EV.buildBuggy = function (scene) {
  const g = new THREE.Group();
  const paint = new THREE.MeshPhongMaterial({ color: 0xc4553b, shininess: 80 });
  const body = EV.box(3.4, 1.15, 6.4, paint, 0, 1.25, 0); g.add(body);
  const nose = EV.box(3, 0.85, 1.7, paint, 0, 1.05, 3.9); g.add(nose);
  g.add(EV.box(3.1, 0.5, 2.6, new THREE.MeshLambertMaterial({ color: 0x6b4423 }), 0, 1.95, -0.7)); // seat bench
  g.add(EV.box(3.1, 1.5, 0.45, new THREE.MeshLambertMaterial({ color: 0x6b4423 }), 0, 2.4, -2.05));
  const crate = EV.box(2.2, 1.7, 2.2, new THREE.MeshLambertMaterial({ color: 0xb98a52 }), 0, 2.4, -3.4);
  g.add(crate);
  const shield = EV.box(3.1, 1.5, 0.16, new THREE.MeshPhongMaterial({
    color: 0xbfe6ff, transparent: true, opacity: 0.45, shininess: 160 }), 0, 2.7, 1.65);
  shield.rotation.x = -0.22; g.add(shield);
  for (const side of [-1, 1]) {
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), EV.MAT.glow);
    lamp.position.set(side * 1.35, 1.75, 4.75); g.add(lamp);
    const fender = EV.box(0.7, 0.35, 2.6, paint, side * 1.85, 1.85, 2.5); g.add(fender);
    const fender2 = EV.box(0.7, 0.35, 2.6, paint, side * 1.85, 1.85, -2.5); g.add(fender2);
  }
  const wheels = [];
  const tyre = new THREE.MeshLambertMaterial({ color: 0x2e2a26 });
  const hubMat = new THREE.MeshLambertMaterial({ color: 0xe8dcc2 });
  for (const [wx, wz] of [[-1.85, 2.5], [1.85, 2.5], [-1.85, -2.5], [1.85, -2.5]]) {
    const wheel = new THREE.Group(); wheel.position.set(wx, 0.95, wz);
    const tyreMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.55, 16), tyre);
    tyreMesh.rotation.z = Math.PI / 2; tyreMesh.castShadow = true; wheel.add(tyreMesh);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.6, 10), hubMat);
    hub.rotation.z = Math.PI / 2; wheel.add(hub);
    g.add(wheel); wheels.push(wheel);
  }
  scene.add(g);
  return { mesh: g, wheels, x: 12, z: 361, heading: Math.PI, speed: 0 };
};
