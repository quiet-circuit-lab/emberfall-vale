// Emberfall Vale — HUD: minimap, big map, quest card, toasts, compass.
'use strict';

EV.hud = {
  els: {},
  toastTimer: 0,
  init() {
    for (const id of ['questName', 'questText', 'questMeta', 'coins', 'crystals',
      'staminaFill', 'speedFill', 'speedLabel', 'modeLabel', 'prompt', 'toast',
      'compass', 'bigMap'])
      this.els[id] = document.getElementById(id);
    this.minimap = document.getElementById('minimap').getContext('2d');
    this.bigmap = document.getElementById('bigMapCanvas').getContext('2d');
  },
  toast(text) {
    if (!text) return;
    this.els.toast.textContent = text;
    this.els.toast.style.display = 'block';
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => { this.els.toast.style.display = 'none'; }, 9000);
  },
  prompt(text) {
    this.els.prompt.textContent = text || '';
    this.els.prompt.style.display = text ? 'block' : 'none';
  },
  // Paint the shared map artwork into any 2d context sized w x h.
  drawMap(ctx, w, h, player, heading, target, detailed) {
    const sx = x => (x / EV.WORLD + 0.5) * w;
    const sz = z => (z / EV.WORLD + 0.5) * h;
    // biome blobs
    ctx.fillStyle = '#79b657'; ctx.fillRect(0, 0, w, h);
    const blob = (x, z, r, color) => {
      ctx.fillStyle = color; ctx.beginPath();
      ctx.ellipse(sx(x), sz(z), r / EV.WORLD * w, r / EV.WORLD * h, 0, 0, Math.PI * 2); ctx.fill();
    };
    blob(-450, -60, 300, '#3f7d46');            // forest
    blob(430, 420, 300, '#e8c078');             // desert
    blob(0, -640, 430, '#eef4fa');              // snow peaks
    blob(0, -460, 330, '#9a968e');              // rock band
    blob(400, -60, 215, '#4f9fd0');             // lake
    blob(0, 300, 130, '#93c46e');               // town green
    // roads
    ctx.strokeStyle = '#e6d3a3'; ctx.lineCap = 'round';
    ctx.lineWidth = detailed ? 5 : 3;
    for (const road of EV.ROADS) {
      ctx.beginPath();
      road.forEach(([x, z], i) => i ? ctx.lineTo(sx(x), sz(z)) : ctx.moveTo(sx(x), sz(z)));
      ctx.stroke();
    }
    // errand route
    if (target) {
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = detailed ? 4 : 2.5;
      ctx.setLineDash([8, 6]);
      ctx.beginPath(); ctx.moveTo(sx(player.x), sz(player.z)); ctx.lineTo(sx(target.x), sz(target.z));
      ctx.stroke(); ctx.setLineDash([]);
    }
    // place icons + labels
    ctx.textAlign = 'center';
    for (const p of EV.PLACES) {
      ctx.font = (detailed ? 19 : 13) + 'px serif';
      ctx.fillStyle = '#fff8e6';
      ctx.fillText(p.icon, sx(p.x), sz(p.z) + 5);
      if (detailed) {
        ctx.font = '13px Georgia, serif';
        ctx.fillStyle = '#20303e';
        ctx.fillText(p.name, sx(p.x), sz(p.z) + 24);
      }
    }
    // crystals
    ctx.fillStyle = '#7fe7ff';
    for (const c of EV.crystalMeshes || []) {
      if (c.taken) continue;
      ctx.beginPath(); ctx.arc(sx(c.x), sz(c.z), detailed ? 3.4 : 2.2, 0, Math.PI * 2); ctx.fill();
    }
    // destination diamond
    if (target) {
      ctx.save();
      ctx.translate(sx(target.x), sz(target.z));
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#ffd166';
      const s = detailed ? 9 : 7;
      ctx.fillRect(-s / 2, -s / 2, s, s);
      ctx.strokeStyle = '#7a5510'; ctx.strokeRect(-s / 2, -s / 2, s, s);
      ctx.restore();
    }
    // player arrow
    ctx.save();
    ctx.translate(sx(player.x), sz(player.z));
    ctx.rotate(Math.atan2(Math.sin(heading), -Math.cos(heading)) + Math.PI);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#20303e'; ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -11); ctx.lineTo(7, 8); ctx.lineTo(0, 3.5); ctx.lineTo(-7, 8);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  },
  update(player, heading, speedKmh, stamina, driving) {
    const st = EV.questState;
    const q = EV.QUESTS[st.index];
    const target = EV.questTarget();
    if (st.finished) {
      this.els.questName.textContent = 'Free Roam — Vale Complete 🏆';
      this.els.questText.textContent = 'All errands done. Hunt the remaining crystals or just enjoy the valley.';
      this.els.questMeta.textContent = '🪙 ' + st.coins + ' coins earned';
    } else if (q) {
      this.els.questName.textContent = q.name;
      this.els.questText.textContent = st.phase === 'toGiver'
        ? 'Find ' + q.giver + ' to begin.' : q.text;
      let meta = '';
      if (target) {
        const d = Math.round(Math.hypot(player.x - target.x, player.z - target.z));
        meta = '◆ ' + target.label + ' · ' + d + ' m';
      }
      if (q.kind === 'gather' && st.phase === 'toTarget') meta += ' · 🍄 ' + st.gathered + '/' + q.need;
      if (q.kind === 'rings' && st.phase === 'toTarget') meta += ' · ◎ ' + st.ringsPassed + '/' + q.need;
      meta += ' · reward ' + q.reward + ' coins';
      this.els.questMeta.textContent = meta;
    }
    this.els.coins.textContent = '🪙 ' + st.coins;
    this.els.crystals.textContent = st.crystals + ' / 20';
    this.els.staminaFill.style.width = Math.round(stamina * 100) + '%';
    this.els.speedFill.style.width = Math.min(100, speedKmh / 72 * 100) + '%';
    this.els.speedLabel.textContent = Math.round(speedKmh) + ' km/h';
    this.els.modeLabel.textContent = driving ? '🚗 Driving the buggy' : '🥾 On foot';
    const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    const facing = dirs[((Math.round((Math.PI - heading) / (Math.PI / 4)) % 8) + 8) % 8];
    this.els.compass.textContent = '✦ ' + facing + ' ✦';
    this.drawMap(this.minimap, 190, 190, player, heading, target, false);
    if (this.els.bigMap.style.display === 'flex')
      this.drawMap(this.bigmap, 760, 560, player, heading, target, true);
  },
  toggleBigMap() {
    const el = this.els.bigMap;
    el.style.display = el.style.display === 'flex' ? 'none' : 'flex';
    return el.style.display === 'flex';
  },
};
