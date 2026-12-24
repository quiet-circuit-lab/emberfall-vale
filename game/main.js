// Emberfall Vale — main loop: renderer, day cycle, courier + buggy control,
// third-person camera, collisions and screenshot presets (?shot=1..4).
'use strict';

const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.getElementById('scene').appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, 0.1, 4200);

const sun = new THREE.DirectionalLight(0xfff1d6, 2.6);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -190; sun.shadow.camera.right = 190;
sun.shadow.camera.top = 190; sun.shadow.camera.bottom = -190;
sun.shadow.camera.far = 1400;
scene.add(sun); scene.add(sun.target);
scene.add(new THREE.HemisphereLight(0xbfe0ff, 0x7a9a5a, 0.95));
scene.add(new THREE.AmbientLight(0xffffff, 0.22));

// Build the whole valley.
EV.buildSky(scene);
EV.buildTerrain(scene);
EV.buildRoads(scene);
EV.buildVegetation(scene);
EV.buildClouds(scene);
EV.buildTown(scene);
EV.buildClocktower(scene);
EV.buildWindmill(scene);
EV.buildLighthouse(scene);
EV.buildObservatory(scene);
EV.buildObelisk(scene);
EV.buildFarm(scene);
EV.buildJetty(scene);
EV.buildCrystals(scene);
EV.buildMooncaps(scene);
EV.buildRings(scene);
EV.buildVillagers(scene);
EV.buildAnimals(scene);
EV.buildQuestMarker(scene);
EV.buildRouteLine(scene);
const buggy = EV.buildBuggy(scene);
const wren = EV.buildPerson(0xc4553b, 0xf2b84b);
scene.add(wren);
EV.hud.init();

// Player state.
const player = {
  x: 6, z: 372, y: 0, vy: 0, heading: Math.PI, speed: 0,
  stamina: 1, driving: false, grounded: true,
};
let camYaw = 0, camPitch = 0.34, camDist = 26;
let dayT = 0.32;                     // 0 dawn .. 1 dusk, slow cycle
const keys = {};
let started = !!SHOT;
if (SHOT) document.getElementById('startCard').style.display = 'none';
document.getElementById('startCard').addEventListener('click', () => {
  started = true;
  document.getElementById('startCard').style.display = 'none';
  EV.audio.start();
  EV.hud.toast('✦ Find Mira at the clocktower — follow the golden route!');
});

addEventListener('keydown', e => {
  keys[e.code] = true;
  if (e.code === 'KeyM') EV.hud.toggleBigMap();
  if (e.code === 'KeyE') toggleVehicle();
  if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
});
addEventListener('keyup', e => { keys[e.code] = false; });
let dragging = false, lastMX = 0, lastMY = 0;
renderer.domElement.addEventListener('pointerdown', e => { dragging = true; lastMX = e.clientX; lastMY = e.clientY; });
addEventListener('pointerup', () => { dragging = false; });
addEventListener('pointermove', e => {
  if (!dragging) return;
  camYaw -= (e.clientX - lastMX) * 0.005;
  camPitch = EV.clamp(camPitch + (e.clientY - lastMY) * 0.004, 0.06, 1.25);
  lastMX = e.clientX; lastMY = e.clientY;
});
addEventListener('wheel', e => { camDist = EV.clamp(camDist + e.deltaY * 0.03, 12, 60); });
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

function toggleVehicle() {
  if (player.driving) {
    player.driving = false;
    player.x = buggy.x + Math.cos(buggy.heading) * 4.5;
    player.z = buggy.z - Math.sin(buggy.heading) * 4.5;
    wren.visible = true;
    EV.audio.setEngine(0);
    EV.hud.toast('🥾 On foot again. The buggy waits here.');
  } else if (EV.dist2(player.x, player.z, buggy.x, buggy.z) < 9 * 9) {
    player.driving = true;
    wren.visible = false;
    EV.audio.start();
    EV.hud.toast('🚗 Driving! W/S throttle · A/D steer · E to hop out.');
  }
}

// Push the player out of building colliders and keep inside the valley.
function collide(p, radius) {
  for (const c of EV.colliders) {
    const dx = p.x - c.x, dz = p.z - c.z;
    const d2 = dx * dx + dz * dz, min = c.r + radius;
    if (d2 < min * min && d2 > 0.001) {
      const d = Math.sqrt(d2);
      p.x = c.x + dx / d * min;
      p.z = c.z + dz / d * min;
    }
  }
  p.x = EV.clamp(p.x, -690, 690);
  p.z = EV.clamp(p.z, -690, 690);
}

function updatePlayer(dt) {
  const fwd = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
  const side = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
  if (player.driving) {
    const accel = fwd * 26 - buggy.speed * 0.55;
    buggy.speed = EV.clamp(buggy.speed + accel * dt, -14, 46);
    if (Math.abs(buggy.speed) > 0.4)
      buggy.heading += side * dt * 1.15 * Math.sign(buggy.speed) * Math.min(1, Math.abs(buggy.speed) / 16);
    buggy.x += Math.sin(buggy.heading) * buggy.speed * dt;
    buggy.z += Math.cos(buggy.heading) * buggy.speed * dt;
    collide(buggy, 2.6);
    const groundY = Math.max(EV.heightAt(buggy.x, buggy.z), EV.WATER_Y - 0.4);
    buggy.mesh.position.set(buggy.x, groundY + 0.15, buggy.z);
    buggy.mesh.rotation.y = buggy.heading;
    buggy.mesh.rotation.z = -side * Math.min(1, Math.abs(buggy.speed) / 46) * 0.06;
    for (const w of buggy.wheels) w.rotation.x += buggy.speed * dt / 0.95;
    player.x = buggy.x; player.z = buggy.z; player.heading = buggy.heading;
    player.speed = Math.abs(buggy.speed);
    EV.audio.setEngine(Math.abs(buggy.speed) / 46);
    let yawDiff = (buggy.heading + Math.PI - camYaw) % (Math.PI * 2);
    if (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
    if (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
    camYaw += yawDiff * Math.min(1, dt * 1.6);
  } else {
    const sprint = (keys.ShiftLeft || keys.ShiftRight) && player.stamina > 0.02;
    const maxSpeed = sprint ? 17 : 9.5;
    player.stamina = EV.clamp(player.stamina + (sprint && (fwd || side) ? -dt * 0.22 : dt * 0.13), 0, 1);
    if (fwd || side) {
      const moveAngle = Math.atan2(side, fwd) + camYaw + Math.PI;
      player.heading = moveAngle;
      player.speed = EV.lerp(player.speed, maxSpeed, Math.min(1, dt * 7));
      player.x += Math.sin(moveAngle) * player.speed * dt;
      player.z += Math.cos(moveAngle) * player.speed * dt;
      if (Math.random() < dt * player.speed * 0.55) EV.audio.step();
    } else {
      player.speed = EV.lerp(player.speed, 0, Math.min(1, dt * 9));
    }
    collide(player, 1.1);
    const groundY = Math.max(EV.heightAt(player.x, player.z), EV.WATER_Y - 0.9);
    if (keys.Space && player.grounded) { player.vy = 11.5; player.grounded = false; }
    player.vy -= 30 * dt;
    player.y += player.vy * dt;
    if (player.y <= groundY) { player.y = groundY; player.vy = 0; player.grounded = true; }
    wren.position.set(player.x, player.y, player.z);
    wren.rotation.y = player.heading;
    EV.animateWalk(wren, player.grounded ? player.speed : 0, dt);
    if (!player.grounded) {  // tuck limbs mid-jump
      wren.userData.limbs.armL.rotation.x = -2.4;
      wren.userData.limbs.armR.rotation.x = -2.4;
    }
  }
}

function updateCamera(dt) {
  const focusY = (player.driving ? EV.heightAt(buggy.x, buggy.z) : player.y) + 4.2;
  const cx = player.x + Math.sin(camYaw) * Math.cos(camPitch) * camDist;
  const cz = player.z + Math.cos(camYaw) * Math.cos(camPitch) * camDist;
  const cy = focusY + Math.sin(camPitch) * camDist;
  const minY = EV.heightAt(cx, cz) + 3;
  camera.position.set(cx, Math.max(cy, minY), cz);
  camera.lookAt(player.x, focusY, player.z);
}

// Sun arc + warm dusk tint; lanterns and windows already glow.
function updateDay(dt) {
  dayT = (dayT + dt / 720) % 1;                 // 12-minute day
  const ang = dayT * Math.PI;
  const sunDir = new THREE.Vector3(Math.cos(ang) * 0.85, Math.sin(ang) * 0.95 + 0.14, 0.42).normalize();
  sun.position.copy(new THREE.Vector3(player.x, 0, player.z).addScaledVector(sunDir, 620));
  sun.target.position.set(player.x, 0, player.z);
  const warmth = 1 - Math.sin(ang);
  sun.color.setHSL(0.1, 0.55 * warmth, 0.82 - warmth * 0.1);
  sun.intensity = 1.7 + Math.sin(ang) * 1.15;
}

// Screenshot presets: deterministic framing for the four entry shots.
function applyShot(n) {
  const set = (px, pz, yaw, pitch, dist, questIndex, phase) => {
    player.x = px; player.z = pz;
    player.y = EV.heightAt(px, pz);
    player.heading = yaw + Math.PI;
    camYaw = yaw; camPitch = pitch; camDist = dist;
    EV.questState.index = questIndex; EV.questState.phase = phase;
    wren.position.set(px, player.y, pz);
    wren.rotation.y = player.heading;
  };
  if (n === '1') {          // cover: town plaza, clocktower, peaks beyond
    set(4, 438, -0.1, 0.27, 34, 0, 'toTarget');
    buggy.x = 20; buggy.z = 414; buggy.heading = Math.PI + 0.35;
    EV.questState.coins = 25; EV.questState.crystals = 3;
    EV.hud.toast('✦ Lanternwick Town — errand one: the lighthouse parcel');
  } else if (n === '2') {   // driving the shore road toward the lighthouse
    EV.questState.index = 0; EV.questState.phase = 'toTarget';
    player.driving = true; wren.visible = false;
    buggy.x = 248; buggy.z = 168; buggy.heading = 2.32; buggy.speed = 30; player.speed = 13;
    player.x = buggy.x; player.z = buggy.z; player.heading = buggy.heading;
    camYaw = buggy.heading + Math.PI - 0.32; camPitch = 0.3; camDist = 27;
    EV.questState.coins = 65; EV.questState.crystals = 7;
    EV.hud.toast('🚗 Shore road to the Ember Lighthouse');
  } else if (n === '3') {   // mooncap grove, gathering errand
    set(-450, -168, 0.85, 0.44, 23, 1, 'toTarget');
    EV.questState.gathered = 3;
    EV.questState.coins = 105; EV.questState.crystals = 11;
    EV.hud.toast('🍄 Mooncap Grove — gather 5 glowing mushrooms');
  } else if (n === '4') {   // observatory ridge + big map open
    set(-128, -478, Math.PI + 2.5, 0.34, 40, 3, 'toTarget');
    EV.ringMeshes[0].passed = true;
    EV.ringMeshes[0].mesh.material = new THREE.MeshBasicMaterial({ color: 0x9fe8a8 });
    EV.questState.ringsPassed = 1;
    EV.questState.coins = 190; EV.questState.crystals = 15;
    document.getElementById('bigMap').style.display = 'flex';
  }
  buggy.mesh.position.set(buggy.x, EV.heightAt(buggy.x, buggy.z) + 0.15, buggy.z);
  buggy.mesh.rotation.y = buggy.heading;
}
if (SHOT) applyShot(SHOT);

const clock = new THREE.Clock();
let elapsed = 0, hudTick = 0;
function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(clock.getDelta(), 0.1);
  elapsed += dt;
  if (started && !SHOT) updatePlayer(dt);
  else if (SHOT === '2') {  // keep wheels + world alive in the driving shot
    for (const w of buggy.wheels) w.rotation.x += dt * 18;
  }
  for (const a of EV.animated) a.update(elapsed, dt);
  for (const cloud of EV.clouds) {
    cloud.position.x += dt * 3.2;
    if (cloud.position.x > 1150) cloud.position.x = -1150;
  }
  if (EV.water) EV.water.material.opacity = 0.74 + Math.sin(elapsed * 0.8) * 0.05;
  const target = EV.questTarget();
  if (target) {
    EV.marker.group.visible = true;
    EV.marker.group.position.set(target.x, Math.max(EV.heightAt(target.x, target.z), EV.WATER_Y), target.z);
    EV.updateRouteLine(player.x, player.z, target.x, target.z);
    EV.routeLine.visible = true;
  } else {
    EV.marker.group.visible = false;
    EV.routeLine.visible = false;
  }
  if (started && !SHOT) {
    const toast = EV.updateQuest(player.x, player.z) || EV.updateCrystals(player.x, player.z);
    if (toast) EV.hud.toast(toast);
    EV.hud.prompt(!player.driving && EV.dist2(player.x, player.z, buggy.x, buggy.z) < 81
      ? 'Press E to drive the buggy 🚗' : '');
  }
  updateDay(SHOT ? 0 : dt);
  updateCamera(dt);
  hudTick += dt;
  if (hudTick > 0.12) {
    hudTick = 0;
    EV.hud.update(player, player.heading, player.speed * 3.6, player.stamina, player.driving);
  }
  renderer.render(scene, camera);
}
frame();

// Exposed for the smoke test: proves the world built and quests advance.
window.__emberfall = { EV, player, buggy, scene, camera };
