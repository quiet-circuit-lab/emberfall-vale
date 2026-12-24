// Emberfall Vale — terrain, water, roads, vegetation and sky.
'use strict';

// Gradient sky dome with a warm horizon band.
EV.buildSky = function (scene) {
  const geo = new THREE.SphereGeometry(2600, 24, 14);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      top: { value: new THREE.Color(0x3d7ac2) },
      mid: { value: new THREE.Color(0x9fc8e8) },
      low: { value: new THREE.Color(0xffe3b3) },
    },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: [
      'uniform vec3 top; uniform vec3 mid; uniform vec3 low; varying vec3 vP;',
      'void main(){ float h = normalize(vP).y;',
      ' vec3 c = h > 0.18 ? mix(mid, top, smoothstep(0.18, 0.75, h))',
      '                   : mix(low, mid, smoothstep(-0.06, 0.18, h));',
      ' gl_FragColor = vec4(c, 1.0); }',
    ].join('\n'),
  });
  scene.add(new THREE.Mesh(geo, mat));
  scene.fog = new THREE.Fog(0xcfe0ea, 420, 2100);
};

// Heightfield ground coloured per-biome with soft variation.
EV.buildTerrain = function (scene) {
  const size = EV.WORLD, seg = 190;
  const geo = new THREE.PlaneGeometry(size, size, seg, seg);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const rng = EV.makeRng(1234);
  const jitter = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) jitter[i] = 0.92 + rng() * 0.16;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const h = EV.heightAt(x, z);
    pos.setY(i, h);
    const c = EV.BIOME_COLORS[EV.biomeAt(x, z, h)];
    const j = jitter[i];
    colors[i * 3] = c[0] * j; colors[i * 3 + 1] = c[1] * j; colors[i * 3 + 2] = c[2] * j;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const ground = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }));
  ground.receiveShadow = true;
  scene.add(ground);

  // Mirror Lake: translucent disc with a slow shimmer.
  const water = new THREE.Mesh(
    new THREE.CircleGeometry(235, 48),
    new THREE.MeshPhongMaterial({ color: 0x3f8fc4, transparent: true, opacity: 0.78, shininess: 140, specular: 0xbfe6ff }));
  water.rotation.x = -Math.PI / 2;
  water.position.set(400, EV.WATER_Y, -60);
  scene.add(water);
  EV.water = water;
};

// Roads: pale ribbons draped over the terrain along EV.ROADS.
EV.buildRoads = function (scene) {
  const mat = new THREE.MeshLambertMaterial({ color: 0xd9c49a });
  const edgeMat = new THREE.MeshLambertMaterial({ color: 0xbfa87e });
  for (const road of EV.ROADS) {
    for (const [width, material, lift] of [[11, edgeMat, 0.12], [8.6, mat, 0.22]]) {
      const pts = [];
      for (let i = 0; i < road.length - 1; i++) {
        const [x1, z1] = road[i], [x2, z2] = road[i + 1];
        const steps = Math.max(2, Math.round(Math.hypot(x2 - x1, z2 - z1) / 14));
        for (let s = 0; s < steps; s++) pts.push([EV.lerp(x1, x2, s / steps), EV.lerp(z1, z2, s / steps)]);
      }
      pts.push(road[road.length - 1]);
      const verts = [], idx = [];
      pts.forEach(([x, z], i) => {
        const [nx, nz] = pts[Math.min(i + 1, pts.length - 1)];
        const [px, pz] = pts[Math.max(i - 1, 0)];
        let dx = nx - px, dz = nz - pz;
        const len = Math.hypot(dx, dz) || 1; dx /= len; dz /= len;
        for (const side of [-1, 1]) {
          const vx = x - dz * width / 2 * side, vz = z + dx * width / 2 * side;
          verts.push(vx, EV.heightAt(vx, vz) + lift, vz);
        }
        if (i > 0) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      });
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
      geo.setIndex(idx); geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, material);
      mesh.receiveShadow = true;
      scene.add(mesh);
    }
  }
};

// Instanced pines, round trees, palms, rocks and flower tufts.
EV.buildVegetation = function (scene) {
  const rng = EV.makeRng(777);
  const dummy = new THREE.Object3D();
  const spots = { pine: [], round: [], palm: [], rock: [], flower: [] };
  for (let i = 0; i < 5200; i++) {
    const x = (rng() - 0.5) * 1380, z = (rng() - 0.5) * 1380;
    const h = EV.heightAt(x, z), biome = EV.biomeAt(x, z, h);
    if (h < EV.WATER_Y + 0.8) continue;
    // keep roads, the grove clearing and the plaza free of trees
    let blocked = EV.dist2(x, z, -470, -190) < 55 * 55 || EV.dist2(x, z, 4, 438) < 48 * 48;
    for (const road of EV.ROADS) {
      for (let s = 0; s < road.length - 1 && !blocked; s++) {
        const [ax, az] = road[s], [bx, bz] = road[s + 1];
        const t = EV.clamp(((x - ax) * (bx - ax) + (z - az) * (bz - az)) /
          ((bx - ax) ** 2 + (bz - az) ** 2), 0, 1);
        if (EV.dist2(x, z, ax + (bx - ax) * t, az + (bz - az) * t) < 17 * 17) blocked = true;
      }
      if (blocked) break;
    }
    if (blocked) continue;
    const townD = Math.sqrt(EV.dist2(x, z, 0, 300));
    if (biome === 'forest' && rng() < 0.85) spots.pine.push([x, h, z]);
    else if (biome === 'meadow' && townD > 130 && rng() < 0.16) spots.round.push([x, h, z]);
    else if (biome === 'desert' && rng() < 0.1) spots.palm.push([x, h, z]);
    else if ((biome === 'rock' || biome === 'snow') && rng() < 0.3) spots.rock.push([x, h, z]);
    else if (biome === 'meadow' && rng() < 0.35) spots.flower.push([x, h, z]);
  }
  const add = (geo, mat, list, place) => {
    const mesh = new THREE.InstancedMesh(geo, mat, Math.max(list.length, 1));
    list.forEach((p, i) => { place(p, i); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix); });
    mesh.count = list.length;
    mesh.castShadow = true;
    scene.add(mesh);
    return mesh;
  };
  const trunkMat = new THREE.MeshLambertMaterial({ color: 0x7a5230 });
  const pineMat = new THREE.MeshLambertMaterial({ color: 0x2e6b3e });
  add(new THREE.CylinderGeometry(0.35, 0.55, 3.4, 6), trunkMat, spots.pine,
    ([x, h, z]) => { dummy.position.set(x, h + 1.7, z); dummy.rotation.set(0, rng() * 6.28, 0); dummy.scale.setScalar(0.9 + rng() * 0.9); });
  add(new THREE.ConeGeometry(3.1, 9.5, 8), pineMat, spots.pine,
    ([x, h, z]) => { dummy.position.set(x, h + 7.6, z); dummy.rotation.set(0, rng() * 6.28, 0); dummy.scale.setScalar(0.9 + rng() * 0.9); });
  add(new THREE.CylinderGeometry(0.4, 0.6, 4.2, 6), trunkMat, spots.round,
    ([x, h, z]) => { dummy.position.set(x, h + 2.1, z); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(0.9 + rng() * 0.7); });
  add(new THREE.SphereGeometry(3.6, 10, 8), new THREE.MeshLambertMaterial({ color: 0x5da24e }), spots.round,
    ([x, h, z]) => { dummy.position.set(x, h + 6.4, z); dummy.rotation.set(0, rng() * 6.28, 0); dummy.scale.set(1, 0.82, 1).multiplyScalar(0.9 + rng() * 0.7); });
  add(new THREE.CylinderGeometry(0.3, 0.45, 7, 6), trunkMat, spots.palm,
    ([x, h, z]) => { dummy.position.set(x, h + 3.5, z); dummy.rotation.set(0.14, rng() * 6.28, 0.1); dummy.scale.setScalar(0.9 + rng() * 0.6); });
  add(new THREE.ConeGeometry(3.4, 2.2, 7), new THREE.MeshLambertMaterial({ color: 0x4d9e57 }), spots.palm,
    ([x, h, z]) => { dummy.position.set(x + 0.9, h + 7.3, z); dummy.rotation.set(Math.PI, rng() * 6.28, 0); dummy.scale.setScalar(0.9 + rng() * 0.6); });
  add(new THREE.DodecahedronGeometry(2.2), new THREE.MeshLambertMaterial({ color: 0x8d8a86 }), spots.rock,
    ([x, h, z]) => { dummy.position.set(x, h + 0.7, z); dummy.rotation.set(rng() * 3, rng() * 3, rng() * 3); dummy.scale.setScalar(0.5 + rng() * 1.6); });
  const flowerColors = [0xff8fb3, 0xffd166, 0xffffff, 0xc39bff];
  flowerColors.forEach((color, ci) => {
    const subset = spots.flower.filter((_, i) => i % flowerColors.length === ci);
    add(new THREE.SphereGeometry(0.42, 6, 5), new THREE.MeshLambertMaterial({ color }), subset,
      ([x, h, z]) => { dummy.position.set(x, h + 0.55, z); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(0.8 + rng() * 0.8); });
  });
  EV.treeCount = spots.pine.length + spots.round.length + spots.palm.length;
};

// Puffy low-poly clouds drifting over the valley.
EV.buildClouds = function (scene) {
  EV.clouds = [];
  const rng = EV.makeRng(42);
  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.92 });
  for (let i = 0; i < 26; i++) {
    const cloud = new THREE.Group();
    const puffs = 3 + Math.floor(rng() * 3);
    for (let p = 0; p < puffs; p++) {
      const s = new THREE.Mesh(new THREE.SphereGeometry(16 + rng() * 20, 10, 8), mat);
      s.position.set(p * 24 - puffs * 11, rng() * 7, rng() * 16 - 8);
      s.scale.y = 0.42;
      cloud.add(s);
    }
    cloud.position.set((rng() - 0.5) * 1900, 215 + rng() * 90, (rng() - 0.5) * 1900);
    scene.add(cloud);
    EV.clouds.push(cloud);
  }
};
