// Emberfall Vale — errand state machine, destination beacon and route line.
'use strict';

EV.questState = {
  index: 0,          // current errand in EV.QUESTS
  phase: 'toGiver',  // toGiver -> toTarget -> done (next errand)
  gathered: 0,
  ringsPassed: 0,
  coins: 0,
  crystals: 0,
  finished: false,
};

// Tall golden beacon + bouncing diamond over the current destination.
EV.buildQuestMarker = function (scene) {
  const g = new THREE.Group();
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 4.2, 90, 14, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide }));
  beam.position.y = 45;
  g.add(beam);
  const diamond = new THREE.Mesh(new THREE.OctahedronGeometry(2.6), EV.MAT.gold);
  diamond.position.y = 13;
  g.add(diamond);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(7, 0.5, 8, 28),
    new THREE.MeshBasicMaterial({ color: 0xffd166 }));
  ring.rotation.x = Math.PI / 2; ring.position.y = 0.7;
  g.add(ring);
  scene.add(g);
  EV.marker = { group: g, diamond, ring };
  EV.animated.push({ update(t) {
    diamond.rotation.y = t * 2;
    diamond.position.y = 13 + Math.sin(t * 2.4) * 1.6;
    ring.scale.setScalar(1 + Math.sin(t * 3) * 0.07);
  } });
};

// Dashed golden route from the player to the destination, over the terrain.
EV.buildRouteLine = function (scene) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(3 * 60), 3));
  const line = new THREE.Line(geo, new THREE.LineDashedMaterial({
    color: 0xffd166, dashSize: 7, gapSize: 5, linewidth: 2 }));
  line.frustumCulled = false;
  scene.add(line);
  EV.routeLine = line;
};
EV.updateRouteLine = function (px, pz, tx, tz) {
  const pos = EV.routeLine.geometry.attributes.position;
  for (let i = 0; i < 60; i++) {
    const f = i / 59;
    const x = EV.lerp(px, tx, f), z = EV.lerp(pz, tz, f);
    pos.setXYZ(i, x, Math.max(EV.heightAt(x, z), EV.WATER_Y) + 2.2 + Math.sin(f * Math.PI) * 6, z);
  }
  pos.needsUpdate = true;
  EV.routeLine.computeLineDistances();
};

// Where the player should head right now.
EV.questTarget = function () {
  const q = EV.QUESTS[EV.questState.index];
  if (!q || EV.questState.finished) return null;
  if (EV.questState.phase === 'toGiver') return { x: q.from[0], z: q.from[1], label: q.giver };
  if (q.kind === 'rings') {
    const next = EV.ringMeshes.find(r => !r.passed);
    if (next) return { x: next.x, z: next.z, label: 'next golden ring' };
  }
  return { x: q.to[0], z: q.to[1], label: 'destination' };
};

// Advance the errand when the player arrives / gathers / threads a ring.
// Returns a toast string when something completes, else null.
EV.updateQuest = function (px, pz) {
  const st = EV.questState;
  const q = EV.QUESTS[st.index];
  if (!q || st.finished) return null;
  const target = EV.questTarget();
  const near = target && EV.dist2(px, pz, target.x, target.z) < 15 * 15;

  if (st.phase === 'toGiver') {
    if (!near) return null;
    st.phase = 'toTarget';
    return '✦ ' + q.name + ' — ' + q.text;
  }
  if (q.kind === 'gather') {
    let toast = null;
    for (const m of EV.mooncaps) {
      if (!m.taken && EV.dist2(px, pz, m.x, m.z) < 7 * 7) {
        m.taken = true; m.mesh.visible = false; st.gathered++;
        toast = '🍄 Mooncap gathered ' + st.gathered + ' / ' + q.need;
        EV.audio.chime();
      }
    }
    if (st.gathered >= q.need) return EV.completeQuest();
    return toast;
  }
  if (q.kind === 'rings') {
    for (const r of EV.ringMeshes) {
      if (!r.passed && EV.dist2(px, pz, r.x, r.z) < 11 * 11) {
        r.passed = true;
        r.mesh.material = new THREE.MeshBasicMaterial({ color: 0x9fe8a8 });
        st.ringsPassed++;
        EV.audio.chime();
        if (st.ringsPassed >= q.need) return EV.completeQuest();
        return '◎ Ring threaded ' + st.ringsPassed + ' / ' + q.need + ' — keep going!';
      }
    }
    return null;
  }
  if (near) return EV.completeQuest();
  return null;
};

EV.completeQuest = function () {
  const st = EV.questState;
  const q = EV.QUESTS[st.index];
  st.coins += q.reward;
  EV.audio.fanfare();
  st.index++;
  st.phase = 'toGiver';
  st.gathered = 0; st.ringsPassed = 0;
  if (st.index >= EV.QUESTS.length) {
    st.finished = true;
    return '🏆 All five errands done! The vale lanterns light for Wren. Free roam unlocked.';
  }
  const next = EV.QUESTS[st.index];
  return '✔ ' + q.name + ' complete! +' + q.reward + ' coins. Next: find ' + next.giver + '.';
};

// Crystal pickups, checked every frame against the player position.
EV.updateCrystals = function (px, pz) {
  for (const c of EV.crystalMeshes) {
    if (!c.taken && EV.dist2(px, pz, c.x, c.z) < 6.5 * 6.5) {
      c.taken = true; c.mesh.visible = false;
      EV.questState.crystals++;
      EV.questState.coins += 5;
      EV.audio.chime();
      return '💎 Vale crystal ' + EV.questState.crystals + ' / 20  (+5 coins)';
    }
  }
  return null;
};
