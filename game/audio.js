// Emberfall Vale — procedural WebAudio: birdsong pad, chimes, buggy putter.
'use strict';
EV.audio = {
  ctx: null, master: null, engineOsc: null, engineGain: null,
  start() {
    if (this.ctx) { this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    this.ambientPad();
    this.birdsong();
    // buggy engine: low puttering oscillator, gain follows speed
    this.engineOsc = this.ctx.createOscillator();
    this.engineOsc.type = 'sawtooth';
    this.engineOsc.frequency.value = 55;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 320;
    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0;
    this.engineOsc.connect(filter); filter.connect(this.engineGain);
    this.engineGain.connect(this.master);
    this.engineOsc.start();
  },
  tone(freq, at, dur, type, vol) {
    if (!this.ctx) return;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type || 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(vol || 0.12, at + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(g); g.connect(this.master);
    o.start(at); o.stop(at + dur + 0.05);
  },
  ambientPad() {
    // slow C-major add9 pad, re-armed every 9 seconds
    const play = () => {
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      for (const f of [130.81, 196.0, 261.63, 329.63, 587.33])
        this.tone(f, t, 9.5, 'triangle', 0.028);
      setTimeout(play, 9000);
    };
    play();
  },
  birdsong() {
    const chirp = () => {
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const base = 2400 + Math.random() * 1400;
      for (let i = 0; i < 3; i++) this.tone(base + i * 260, t + i * 0.14, 0.16, 'sine', 0.035);
      setTimeout(chirp, 2600 + Math.random() * 5200);
    };
    setTimeout(chirp, 1200);
  },
  chime() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tone(1318.5, t, 0.7, 'sine', 0.14);
    this.tone(1975.5, t + 0.09, 0.9, 'sine', 0.1);
  },
  fanfare() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
      this.tone(f, t + i * 0.13, 0.85, 'triangle', 0.15));
  },
  step() {
    if (!this.ctx) return;
    this.tone(90 + Math.random() * 30, this.ctx.currentTime, 0.09, 'sine', 0.05);
  },
  setEngine(speedRatio) {
    if (!this.ctx || !this.engineGain) return;
    const t = this.ctx.currentTime;
    this.engineGain.gain.setTargetAtTime(speedRatio > 0.01 ? 0.05 + speedRatio * 0.07 : 0, t, 0.12);
    this.engineOsc.frequency.setTargetAtTime(55 + speedRatio * 95, t, 0.12);
  },
};
