// All sound is made here from oscillators and noise: no files to load.
(function () {
  var HK = window.HK, rnd = Math.random, clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  function Audio(Ctx) { this.Ctx = Ctx || window.AudioContext || window.webkitAudioContext; this.on = true; this.music = true; this.ctx = null; this.last = {}; this.step = 0; this.nextT = 0; }
  var A = Audio.prototype;
  A.wake = function () { if (!this.Ctx) return; try { if (!this.ctx) this.build(new this.Ctx()); if (this.ctx.state !== 'running' && this.ctx.resume) { var p = this.ctx.resume(); if (p && p.catch) p.catch(function () { }); } } catch (e) { this.ctx = null; } }; // phones only allow sound after a touch
  A.build = function (c) {
    this.ctx = c; var i, sr = c.sampleRate; this.out = c.createGain(); this.out.gain.value = this.on ? .6 : 0; var cp = c.createDynamicsCompressor(); cp.threshold.value = -18; cp.ratio.value = 6; cp.attack.value = .003; cp.release.value = .18; this.out.connect(cp); cp.connect(c.destination);
    var nb = this.noise = c.createBuffer(1, sr * 2, sr), d = nb.getChannelData(0); for (i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1; var ir = c.createBuffer(2, sr * 1.8 | 0, sr); for (var ch = 0; ch < 2; ch++) { d = ir.getChannelData(ch); for (i = 0; i < d.length; i++) d[i] = (rnd() * 2 - 1) * Math.pow(1 - i / d.length, 2.8); }
    this.rev = c.createConvolver(); this.rev.buffer = ir; var rg = c.createGain(); rg.gain.value = .34; this.rev.connect(rg); rg.connect(this.out); this.mus = c.createGain(); this.mus.gain.value = this.music ? .5 : 0; this.mus.connect(this.out); this.mrev = c.createGain(); this.mrev.gain.value = .5; this.mus.connect(this.mrev); this.mrev.connect(this.rev);
  };
  A.setOn = function (v) { this.on = v; if (this.ctx) this.out.gain.setTargetAtTime(v ? .6 : 0, this.ctx.currentTime, .03); }; A.setMusic = function (v) { this.music = v; if (this.ctx) this.mus.gain.setTargetAtTime(v ? .5 : 0, this.ctx.currentTime, .1); };
  A.env = function (g, t, a, pk, d) { g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(pk, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
  A.tone = function (type, f0, f1, dur, vol, o) { var c = this.ctx; if (!c) return; o = o || {}; var t = o.at || c.currentTime, s = c.createOscillator(), g = c.createGain(); s.type = type; s.frequency.setValueAtTime(f0, t); s.frequency.exponentialRampToValueAtTime(Math.max(10, f1), t + (o.sweep || dur)); this.env(g, t, o.a || .003, vol, dur); s.connect(g); if (o.lp) { var f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; g.connect(f); f.connect(o.to || this.out); } else g.connect(o.to || this.out); if (o.rev) g.connect(this.rev); s.start(t); s.stop(t + dur + .1); };
  A.hiss = function (type, f0, f1, q, dur, vol, o) { var c = this.ctx; if (!c) return; o = o || {}; var t = o.at || c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); this.env(g, t, o.a || .002, vol, dur); s.connect(f); f.connect(g); g.connect(o.to || this.out); if (o.rev) g.connect(this.rev); s.start(t, rnd()); s.stop(t + dur + .1); };
  A.bell = function (f, v, o) { var s = this;[.5, 1, 1.19, 1.5, 2, 2.74, 3.76].forEach(function (r, i) { s.tone('sine', f * r, f * r, 2.4 / (1 + i * .5), v / (1 + i * .55), Object.assign({ rev: 1, a: .002 }, o || {})); }); };
  A.horn = function (n, at, dur, v) { var f = 440 * Math.pow(2, (n - 69) / 12), t = at || this.ctx.currentTime; this.tone('sawtooth', f * .985, f, dur, v, { at: t, a: .06, rev: 1, lp: 1300, sweep: .08 }); this.tone('sawtooth', f * 1.004, f * 1.004, dur, v * .7, { at: t, a: .07, rev: 1, lp: 900 }); this.tone('triangle', f / 2, f / 2, dur, v, { at: t, a: .05 }); };
  // Many towers fire at once, so each kind of sound has a shortest gap between plays
  var GAP = { arrow: .055, long: .09, hex: .08, chain: .09, ball: .07, bolt: .07, oil: .12, hit: .05, ting: .07, block: .06, boom: .05, burst: .06, die: .035, coin: .05, flame: .16, steal: .4 };
  A.play = function (k, o) {
    if (!this.ctx || !this.on) return; var t = this.ctx.currentTime, i, s = this, v = (o && o.v) || 1, p = .94 + rnd() * .12; if (GAP[k] && t - (this.last[k] || 0) < GAP[k]) return; this.last[k] = t;
    switch (k) {
      case 'arrow': this.tone('triangle', 340 * p, 170, .05, .13); this.hiss('bandpass', 2600 * p, 4200, 1.4, .07, .12); break;
      case 'long': this.tone('triangle', 210, 90, .12, .25); this.hiss('bandpass', 1500, 5200, 2, .16, .3); break;
      case 'hex': this.tone('sine', 380 * p, 900 * p, .16, .13, { rev: 1 }); this.tone('square', 190, 420, .1, .03); break;
      case 'chain': for (i = 0; i < 4; i++) this.hiss('bandpass', 3200 - i * 400, 1800, 4, .04, .3, { at: t + i * .025 }); this.tone('sawtooth', 1300 * p, 90, .16, .1, { rev: 1 }); break;
      case 'ball': this.tone('sine', 150 * p, 38, .28, .75 * v); this.hiss('lowpass', 1500, 160, .5, .2, .45 * v); break;
      case 'bolt': this.tone('square', 240 * p, 60, .09, .16, { lp: 1400 }); this.hiss('bandpass', 900, 3400, 1.6, .13, .3); break;
      case 'oil': this.hiss('lowpass', 700, 1900, .7, .32, .24); this.tone('sine', 170, 90, .14, .16); break;
      case 'flame': this.hiss('bandpass', 420 * p, 700, .6, .26, .16, { a: .06 }); break;
      case 'boom': this.tone('sine', 110 * p, 30, .4 * v, .8 * v, { rev: v > 1 }); this.hiss('lowpass', 1300, 90, .4, .42 * v, .6 * v, { rev: v > .8 }); break;
      case 'burst': this.tone('sine', 700 * p, 180, .2, .12, { rev: 1 }); this.hiss('bandpass', 1800, 600, 1.2, .16, .16); break;
      case 'hit': this.hiss('bandpass', 1100 * p, 500, 1.4, .05, .22); break;
      case 'ting': this.tone('sine', 2300 * p, 2200, .09, .06); this.tone('sine', 3460 * p, 3400, .06, .04); break;
      case 'block': this.tone('triangle', 260 * p, 190, .07, .22); this.hiss('bandpass', 700, 500, 2, .05, .2); break;
      case 'shieldbreak': this.hiss('lowpass', 2600, 300, .7, .22, .5); this.tone('triangle', 190, 80, .15, .3); break;
      case 'die': this.hiss('bandpass', 620 * p, 240, 1.2, .1, .22); this.tone('triangle', 300 * p, 110, .12, .09); break;
      case 'coin': this.tone('sine', 1560 * p, 1560 * p, .09, .05); this.tone('sine', 2340 * p, 2340 * p, .13, .045, { at: t + .04 }); break;
      case 'toad': this.tone('sawtooth', 130, 78, .16, .2, { lp: 700 }); this.tone('sawtooth', 160, 92, .2, .2, { at: t + .17, lp: 700 }); break;
      case 'fear': this.tone('sawtooth', 620, 170, .6, .14, { rev: 1, lp: 1600 }); this.tone('sawtooth', 655, 180, .6, .12, { rev: 1, lp: 1600 }); break;
      case 'toll': this.bell(146, .2); break;
      case 'writ': this.hiss('highpass', 2600, 1500, .8, .12, .3); this.tone('square', 98, 82, .2, .16, { lp: 600, at: t + .1 }); this.tone('triangle', 120, 60, .1, .5, { at: t + .1 }); break;
      case 'open': this.hiss('highpass', 1800, 4000, .8, .12, .2); break;
      case 'steal': this.tone('sine', 900, 500, .12, .07); break;
      case 'release': for (i = 0; i < 3; i++) this.tone('sawtooth', 700 + i * 60, 420, .09, .1, { at: t + i * .11, lp: 2000 }); break;
      case 'plate': this.bell(330, .16); this.hiss('highpass', 3000, 1200, .7, .35, .4); break;
      case 'call': this.horn(50, t, .35, .16); this.horn(57, t + .3, .55, .16); break;
      case 'leak': this.tone('sine', 82, 34, .5, .9); this.hiss('lowpass', 700, 90, .6, .4, .6); this.tone('sawtooth', 180, 90, .35, .12, { lp: 900 }); break;
      case 'build': this.hiss('lowpass', 900, 200, .6, .12, .4); this.tone('triangle', 150, 90, .1, .45); this.tone('triangle', 210, 140, .09, .35, { at: t + .09 }); break;
      case 'upgrade': [62, 69, 74, 81].forEach(function (n, i) { var f = 440 * Math.pow(2, (n - 69) / 12); s.tone('triangle', f, f, .22, .13, { at: t + i * .055, rev: 1 }); }); this.tone('triangle', 130, 70, .12, .4); break;
      case 'sell': for (i = 0; i < 4; i++) this.tone('sine', 1300 + rnd() * 700, 1300, .1, .06, { at: t + i * .045 }); break;
      case 'deny': this.tone('square', 130, 110, .1, .08, { lp: 700 }); break;
      case 'ui': this.tone('triangle', 520, 480, .045, .1); break;
      case 'wave': this.horn(50, t, .45, .15); this.horn(57, t + .38, .7, .15); break;
      case 'boss': this.horn(43, t, .8, .2); this.horn(44, t + .7, .8, .2); this.horn(43, t + 1.4, 1.4, .22); this.bell(73, .24, { at: t + .1 }); break;
      case 'clear': [62, 66, 69].forEach(function (n, i) { var f = 440 * Math.pow(2, (n - 69) / 12); s.tone('triangle', f, f, .5, .1, { at: t + i * .07, rev: 1 }); }); break;
      case 'meteor': this.hiss('bandpass', 4200, 300, 1.2, .55, .5, { rev: 1, a: .1 }); this.tone('sawtooth', 900, 90, .55, .12, { rev: 1, lp: 1800 }); break;
      case 'midnight': this.bell(293, .16); this.bell(440, .1, { at: t + .08 }); this.hiss('highpass', 6000, 2500, 1, .8, .2, { rev: 1 }); break;
      case 'riot': for (i = 0; i < 6; i++) { this.tone('triangle', 130, 55, .13, .7, { at: t + i * .09 }); } this.horn(55, t, .6, .14); break;
      case 'fell': this.horn(50, t, .9, .18); this.horn(49, t + .8, .9, .18); this.horn(45, t + 1.6, 2, .2); this.hiss('lowpass', 500, 60, .4, 2.4, .8, { rev: 1 }); this.tone('sine', 60, 22, 2, .8); break;
      case 'held': [[62, 0], [62, .16], [62, .3], [69, .44], [66, .84], [69, 1.06], [74, 1.28]].forEach(function (q) { s.horn(q[0], t + q[1], q[1] > 1.2 ? 1.8 : .26, .14); }); for (i = 0; i < 3; i++) this.bell(293 * [1, 1.26, 1.5][i], .1, { at: t + 1.3 + i * .12 }); break;
      case 'firework': this.tone('sine', 120, 40, .3, .4); for (i = 0; i < 5; i++) this.hiss('highpass', 4000, 2600, 1, .05, .14, { at: t + .06 + rnd() * .4 }); break;
    }
  };
  // A small band: drone and plucked strings while you build, drums when they march, low brass for bosses. mood 0 calm, 1 march, 2 boss
  var LEAD = [[74, 0, 0, 77, 0, 76, 74, 0, 72, 0, 74, 0, 69, 0, 0, 0], [74, 0, 0, 77, 0, 79, 81, 0, 79, 0, 77, 0, 76, 0, 0, 0], [81, 0, 79, 0, 77, 0, 76, 0, 77, 0, 76, 74, 72, 0, 69, 0], [70, 0, 72, 0, 74, 0, 0, 76, 74, 0, 73, 0, 74, 0, 0, 0]], BASS = [38, 34, 36, 38, 38, 41, 36, 33], CH = [[62, 65, 69], [58, 62, 65], [60, 64, 67], [62, 65, 69], [62, 65, 69], [65, 69, 72], [60, 64, 67], [57, 61, 64]];
  A.band = function (mood) {
    if (!this.ctx || !this.on || !this.music) return; var t = this.ctx.currentTime, s16 = 60 / (mood > 1 ? 132 : mood ? 116 : 96) / 4; if (this.nextT < t - .25) this.nextT = t + .06; var hz = function (n) { return 440 * Math.pow(2, (n - 69) / 12); };
    while (this.nextT < t + .16) {
      var n = this.step++, i = n % 16, bar = (n >> 4) % 8, sec = (n >> 7) % 3, at = this.nextT, o = { at: at, to: this.mus }; this.nextT += s16; var b = BASS[bar], c = CH[bar];
      if (i === 0) { this.tone('sawtooth', hz(b), hz(b), s16 * 15, .07, { at: at, to: this.mus, a: .15, lp: 420 }); this.tone('triangle', hz(b + 12), hz(b + 12), s16 * 14, .07, { at: at, to: this.mus, a: .2 }); }
      if (i % 2 === 0 && (mood || i % 4 === 0)) { var q = c[(i >> 1) % 3] + (i % 8 === 6 ? 12 : 0); this.tone('triangle', hz(q), hz(q), .28, .1, o); this.tone('sawtooth', hz(q), hz(q), .07, .025, { at: at, to: this.mus, lp: 2400 }); }
      var L = LEAD[(bar + (sec === 2 ? 2 : 0)) % 4][i]; if (L && (sec !== 0 || bar > 3 || mood > 1)) { this.tone('square', hz(L), hz(L), .22, mood ? .042 : .03, { at: at, to: this.mus, lp: 1900, a: .012 }); this.tone('sine', hz(L), hz(L), .3, .07, o); }
      if (mood) { if (i === 0 || i === 6 || i === 8 || (bar % 4 === 3 && i === 14)) { this.tone('sine', 105, 44, .2, .75, o); this.hiss('lowpass', 500, 200, .5, .06, .2, o); } if (i === 4 || i === 12 || (bar % 4 === 3 && i > 12)) { this.hiss('bandpass', 1700, 1300, .8, .09, .3, o); this.tone('triangle', 210, 150, .06, .2, o); } if (i % 2) this.hiss('highpass', 7500, 7000, 1, .02, .05, o); }
      if (mood > 1 && (i === 0 || i === 3 || i === 6 || i === 10)) { this.tone('sawtooth', hz(b + 12), hz(b + 12), .2, .12, { at: at, to: this.mus, lp: 750, a: .02 }); this.tone('sawtooth', hz(b + 19), hz(b + 19), .18, .07, { at: at, to: this.mus, lp: 800, a: .02 }); }
    }
  };
  HK.Audio = Audio;
})();
