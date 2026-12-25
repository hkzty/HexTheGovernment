// All sound is made here: engines from individual cylinder bangs, tyres, wind, hits and the night-drive backing.
(function () {
  'use strict';
  var HS = window.HS, clamp = HS.clamp, rnd = Math.random;
  // Firing gaps in crank degrees, pipe tone in Hz and how rough each engine is
  var ENG = { v6: { gap: [120, 120, 120, 120, 120, 120], amp: [1, .72, .95, .66, 1, .78], f: [92, 210, 480], rough: .35, bank: .5 }, i6: { gap: [120, 120, 120, 120, 120, 120], amp: [1, .94, .97, .92, 1, .95], f: [78, 172, 395], rough: .2, bank: .1 }, i4: { gap: [180, 180, 180, 180], amp: [1, .86, .97, .82], f: [118, 290, 720], rough: .28, bank: .2 } };
  function Audio(Ctx) { this.Ctx = Ctx || window.AudioContext || window.webkitAudioContext; this.on = true; this.music = true; this.ctx = null; this.last = {}; this.heat = 0; }
  var A = Audio.prototype;
  A.wake = function () { if (!this.Ctx) return; try { if (!this.ctx) this.build(new this.Ctx()); if (this.ctx.state !== 'running' && this.ctx.resume) this.ctx.resume(); } catch (e) { this.ctx = null; } };
  // One loop of 8 engine cycles at a reference speed: each firing is a sharp push through a ringing pipe
  A.loop = function (kind, rpm, load) {
    var c = this.ctx, E = ENG[kind], sr = c.sampleRate, cyc = 120 / rpm, N = Math.round(sr * cyc * 8), b = c.createBuffer(1, N, sr), d = b.getChannelData(0), t = 0, i, j, k, tail = Math.min(N, Math.round(sr * .09));
    for (k = 0; k < 8; k++) for (j = 0; j < E.gap.length; j++) {
      var at = Math.round(t * sr), a = E.amp[j] * (1 - E.rough * .5 + rnd() * E.rough) * (E.bank && j % 2 ? 1 - E.bank * .3 : 1), ph = rnd() * .4; t += E.gap[j] / 720 * cyc;
      for (i = 0; i < tail; i++) { var s = i / sr, v = Math.exp(-s * 75) * Math.sin(6.283 * E.f[0] * s + ph) * 1.0 + Math.exp(-s * 130) * Math.sin(6.283 * E.f[1] * s) * .62 + Math.exp(-s * 230) * Math.sin(6.283 * E.f[2] * s) * (.18 + .38 * load) + (rnd() * 2 - 1) * Math.exp(-s * 420) * (.12 + .42 * load); d[(at + i) % N] += v * a * Math.min(1, i / 14); }
    }
    var m = 0; for (i = 0; i < N; i++) { d[i] = Math.tanh(d[i] * (1 + load * 1.3)); m = Math.max(m, Math.abs(d[i])); } for (i = 0; i < N; i++) d[i] /= m || 1; return b;
  };
  A.build = function (c) {
    this.ctx = c; var i, sr = c.sampleRate, self = this, G = function (v, to) { var g = c.createGain(); g.gain.value = v; g.connect(to); return g; }, Fl = function (t, f, q) { var x = c.createBiquadFilter(); x.type = t; x.frequency.value = f; x.Q.value = q || .7; return x; };
    this.out = c.createGain(); this.out.gain.value = this.on ? .8 : 0; var cp = c.createDynamicsCompressor(); cp.threshold.value = -14; cp.ratio.value = 5; cp.attack.value = .004; cp.release.value = .18; this.out.connect(cp); cp.connect(c.destination);
    var nb = this.noise = c.createBuffer(1, sr * 2, sr), d = nb.getChannelData(0); for (i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1; var ir = c.createBuffer(2, sr * 1.6 | 0, sr); for (var ch = 0; ch < 2; ch++) { d = ir.getChannelData(ch); for (i = 0; i < d.length; i++) d[i] = (rnd() * 2 - 1) * Math.pow(1 - i / d.length, 3); } this.rev = c.createConvolver(); this.rev.buffer = ir; this.rev.connect(G(.26, this.out));
    this.mus = G(this.music ? .85 : 0, this.out); this.sfx = G(.62, this.out); this.one = G(1.7, this.out);
    // engine: four loops, low and high revs, on and off the gas, faded across each other
    this.eg = G(0, this.sfx); this.ef = Fl('lowpass', 1200, .9); this.eb = Fl('peaking', 140, 1); this.eb.gain.value = 5; this.ef.connect(this.eb); this.eb.connect(this.eg); this.eg.connect(this.rev); this.voices = null; this.kind = '';
    var ns = function (type, f, q, to) { var s = c.createBufferSource(), x = Fl(type, f, q), g = G(0, to || self.sfx); s.buffer = nb; s.loop = true; s.connect(x); x.connect(g); s.start(0, rnd()); return { f: x, g: g, s: s }; };
    this.wind = ns('bandpass', 500, .5); this.road = ns('lowpass', 260, .6); this.sq1 = ns('bandpass', 900, 9); this.sq2 = ns('bandpass', 1320, 11); this.scr = ns('bandpass', 420, 1.1); this.nosN = ns('highpass', 3200, .6); this.rainN = ns('highpass', 2600, .4); this.riv = ns('bandpass', 300, 2);
    var tn = c.createOscillator(), tn2 = c.createOscillator(); this.sqT = { a: tn, b: tn2, g: G(0, this.sfx) }; tn.type = 'triangle'; tn2.type = 'triangle'; tn.connect(this.sqT.g); tn2.connect(this.sqT.g); tn.start(); tn2.start(); this.wh = { o: c.createOscillator(), g: G(0, this.sfx) }; this.wh.o.type = 'sine'; this.wh.o.connect(this.wh.g); this.wh.o.start();
    this.rvO = c.createOscillator(); this.rvO.type = 'sawtooth'; this.rvF = Fl('lowpass', 500, 1); this.rvP = c.createStereoPanner ? c.createStereoPanner() : c.createGain(); this.rvG = G(0, this.sfx); this.rvO.connect(this.rvF); this.rvF.connect(this.rvP); this.rvP.connect(this.rvG); this.rvO.start(); this.step = 0; this.nextT = 0; this.lt = 0; this.lb = 0;
  };
  A.fit = function (kind) { // swap the engine loops for another car
    if (this.kind === kind || !this.ctx) return; var c = this.ctx, self = this; if (this.voices) this.voices.forEach(function (v) { v.s.stop(); }); this.kind = kind; this.voices = [[1500, 0], [1500, 1], [4200, 0], [4200, 1]].map(function (q) { var s = c.createBufferSource(), g = c.createGain(); s.buffer = self.loop(kind, q[0], q[1]); s.loop = true; g.gain.value = 0; s.connect(g); g.connect(self.ef); s.start(); return { s: s, g: g, r: q[0], l: q[1] }; });
  };
  A.setOn = function (v) { this.on = v; if (this.ctx) this.out.gain.setTargetAtTime(v ? .8 : 0, this.ctx.currentTime, .03); }; A.setMusic = function (v) { this.music = v; if (this.ctx) this.mus.gain.setTargetAtTime(v ? .85 : 0, this.ctx.currentTime, .1); };
  A.env = function (g, t, a, p, d) { g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(p, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
  A.tone = function (type, f0, f1, dur, vol, o) { var c = this.ctx; if (!c) return; o = o || {}; var t = o.at || c.currentTime, s = c.createOscillator(), g = c.createGain(); s.type = type; s.frequency.setValueAtTime(f0, t); s.frequency.exponentialRampToValueAtTime(Math.max(10, f1), t + dur); if (o.det) s.detune.value = o.det; this.env(g, t, o.a || .003, vol, dur); if (o.lp) { var f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(o.lp, t); f.frequency.exponentialRampToValueAtTime(Math.max(60, o.lp * .25), t + dur); s.connect(f); f.connect(g); } else s.connect(g); g.connect(o.to || this.one); if (o.rev) g.connect(this.rev); s.start(t); s.stop(t + dur + .1); };
  A.hiss = function (type, f0, f1, q, dur, vol, o) { var c = this.ctx; if (!c) return; o = o || {}; var t = o.at || c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); this.env(g, t, o.a || .002, vol, dur); s.connect(f); f.connect(g); g.connect(o.to || this.one); if (o.rev) g.connect(this.rev); s.start(t, rnd()); s.stop(t + dur + .1); };
  // Called every frame with the player's car, or null when the engine should be off
  A.drive = function (car, near, rain, hot) {
    if (!this.ctx) return; var t = this.ctx.currentTime, S = car && car.S, i, set = function (p, v, k) { p.setTargetAtTime(v, t, k || .05); }; this.heat = hot || 0; this.band(t, !!car);
    if (!car) { set(this.eg.gain, 0, .1); [this.wind, this.road, this.sq1, this.sq2, this.scr, this.nosN].forEach(function (n) { set(n.g.gain, 0, .1); }); set(this.sqT.g.gain, 0); set(this.wh.g.gain, 0); set(this.rvG.gain, 0, .1); set(this.rainN.g.gain, (rain || 0) * .02, .5); return; }
    this.fit(S.voice); var rpm = car.rpm, rv = clamp(rpm / S.red, 0, 1), hi = clamp((rpm - 1900) / 1900, 0, 1), on = clamp(car.thr * 1.1 + car.nosOn * .3, 0, 1); for (i = 0; i < 4; i++) { var v = this.voices[i], w = (v.r < 2000 ? Math.cos(hi * 1.5708) : Math.sin(hi * 1.5708)) * (v.l ? on : 1 - on * .8); v.s.playbackRate.setTargetAtTime(rpm / v.r * (car.shiftT > 0 ? .985 : 1), t, .025); set(v.g.gain, w * .8, .04); }
    set(this.ef.frequency, 420 + rpm * .32 + on * (900 + rpm * .45) + S.ex * 700 + car.nosOn * 1500); set(this.eg.gain, (.20 + on * .19 + rv * .07) * (1 + S.ex * .10), .05);
    var sp = car.speed, sl = Math.max(car.slip * .95, (car.slipF || 0) * .8) * (car.sr ? 1 : 0), p = 1 + clamp((sp - 14) / 40, -.18, .35) + Math.sin(t * 31) * .012 + Math.sin(t * 7.3) * .02; set(this.wind.g.gain, clamp((sp - 12) / 50, 0, 1) * .16, .1); set(this.wind.f.frequency, 380 + sp * 16, .1); set(this.road.g.gain, clamp(sp / 40, 0, 1) * (car.sr ? .16 : .42), .1); set(this.sq1.g.gain, sl * sl * .34); set(this.sq2.g.gain, sl * sl * .22); set(this.sq1.f.frequency, 860 * p); set(this.sq2.f.frequency, 1290 * p); set(this.scr.g.gain, (car.sr ? sl * .13 : clamp(sp / 20, 0, 1) * .3)); set(this.sqT.g.gain, sl > .3 ? (sl - .3) * .030 : 0); set(this.sqT.a.frequency, 742 * p); set(this.sqT.b.frequency, 1118 * p * 1.006); set(this.nosN.g.gain, car.nosOn * .11); set(this.rainN.g.gain, (rain || 0) * .035, .5);
    set(this.wh.o.frequency, 2400 + car.boost * 4600, .08); set(this.wh.g.gain, S.turbo ? car.boost * car.boost * .010 * S.turbo : 0, .08);
    if (S.turbo && this.lb > .6 && car.thr < .15) { this.hiss('bandpass', 3800, 1300, .9, .26, .13 + S.turbo * .03); this.lb = 0; } else if (car.thr > .2) this.lb = car.boost; var bang = false; if (S.ex > 0 && this.lt > .6 && car.thr < .1 && rv > .55) { this.pops(1 + S.ex); bang = true; } if (car.shifted > 0 && S.ex > 1 && car.thr > .6) { this.pops(1); bang = true; } this.lt += (car.thr - this.lt) * .5;
    if (near) { set(this.rvG.gain, clamp(1 - near.d / 60, 0, 1) * .10, .08); set(this.rvO.frequency, 55 + near.v * 4.2 * (near.v > 40 ? .72 : 1), .08); set(this.rvF.frequency, 300 + near.v * 26); if (this.rvP.pan) set(this.rvP.pan, clamp(near.p, -.9, .9)); } else set(this.rvG.gain, 0, .1); return bang;
  };
  A.pops = function (n) { var t = this.ctx.currentTime; for (var i = 0; i < n; i++) { var at = t + .03 + i * (.06 + rnd() * .09); this.hiss('lowpass', 1500, 200, .8, .07, .3, { at: at }); this.tone('sine', 150, 55, .07, .25, { at: at }); } };
  A.play = function (k, v) {
    if (!this.ctx) return; var t = this.ctx.currentTime, i, self = this; if (this.last[k] && t - this.last[k] < .07) return; this.last[k] = t; v = v == null ? 1 : v;
    switch (k) {
      case 'hit': this.tone('sine', 140, 38, .2, clamp(v / 18, .1, .55)); this.hiss('lowpass', 1500, 140, .5, .22, clamp(v / 20, .1, .5), { rev: 1 }); if (v > 6) for (i = 0; i < 5; i++) this.tone('square', 700 + rnd() * 1900, 500, .05 + rnd() * .1, .03, { at: t + rnd() * .16, rev: 1 }); break;
      case 'chirp': this.hiss('bandpass', 1500, 900, 6, .16, .35); break;
      case 'near': this.hiss('bandpass', 420, 1500, .9, .16, .3, { a: .05 }); this.tone('sine', 660, 990, .12, .09, { rev: 1 }); break;
      case 'mult': this.tone('triangle', 330 * Math.pow(1.1225, v), 335 * Math.pow(1.1225, v), .14, .12, { rev: 1 }); this.tone('sine', 660 * Math.pow(1.1225, v), 670 * Math.pow(1.1225, v), .18, .07, { rev: 1 }); break;
      case 'bank': [0, 3, 7, 12].forEach(function (n, i) { self.tone('triangle', 220 * Math.pow(2, n / 12), 220 * Math.pow(2, n / 12), .5, .10 + v * .03, { at: t + i * .055, rev: 1 }); }); this.hiss('highpass', 5200, 7800, .5, .25, .07, { at: t + .16 }); break;
      case 'lost': this.tone('sawtooth', 190, 62, .45, .15, { lp: 900 }); break;
      case 'gate': this.tone('triangle', 587, 587, .1, .15, { rev: 1 }); this.tone('triangle', 880, 880, .22, .14, { at: t + .06, rev: 1 }); break;
      case 'tag': [0, 4, 7, 11, 14].forEach(function (n, i) { self.tone('sine', 523 * Math.pow(2, n / 12), 523 * Math.pow(2, n / 12), .4, .11, { at: t + i * .05, rev: 1 }); }); break;
      case 'count': this.tone('square', 392, 392, .12, .09, { lp: 2400, rev: 1 }); break; case 'go': this.tone('square', 784, 784, .4, .11, { lp: 3800, rev: 1 }); this.tone('sine', 98, 49, .5, .6); break;
      case 'win': [0, 7, 12, 16, 19, 24].forEach(function (n, i) { self.tone('sawtooth', 146.8 * Math.pow(2, n / 12), 146.8 * Math.pow(2, n / 12), .9, .07, { at: t + i * .09, rev: 1, lp: 3200 }); }); this.crowd(1.3); break;
      case 'lose': [7, 3, 0].forEach(function (n, i) { self.tone('sawtooth', 146.8 * Math.pow(2, n / 12), 146.8 * Math.pow(2, n / 12), .6, .07, { at: t + i * .16, rev: 1, lp: 1400 }); }); break;
      case 'buy': this.hiss('bandpass', 2400, 900, 2, .1, .4); this.tone('square', 1200, 700, .05, .06, { at: t + .1 }); this.tone('triangle', 440, 660, .2, .13, { at: t + .14, rev: 1 }); break;
      case 'ui': this.tone('triangle', 520, 780, .06, .10); break; case 'no': this.tone('square', 150, 130, .12, .07, { lp: 800 }); break;
      case 'horn': this.tone('sawtooth', 370, 370, .32, .05, { lp: 1800, rev: 1 }); this.tone('sawtooth', 466, 466, .32, .05, { lp: 1800, rev: 1 }); break;
      case 'splash': this.hiss('lowpass', 1800, 200, .5, .9, .7, { rev: 1 }); break; case 'bell': this.tone('sine', 1568, 1560, .5, .10, { rev: 1 }); this.tone('sine', 1568, 1560, .5, .10, { at: t + .28, rev: 1 }); break;
    }
  };
  A.crowd = function (k) { if (!this.ctx) return; this.hiss('bandpass', 760, 1050, .7, .9 + k * .5, .10 * k, { a: .16, rev: 1 }); for (var i = 0; i < 3; i++) this.tone('sine', 1500 + rnd() * 500, 2500 + rnd() * 500, .28, .018 * k, { at: this.ctx.currentTime + .1 + rnd() * .5, rev: 1, a: .05 }); };
  // Slow, dark, 96 to the minute. Drums and lead arrive as your slide builds
  A.band = function (t, live) {
    var s16 = 60 / 96 / 4, h = this.heat; if (this.nextT < t - .3) this.nextT = t + .05; if (!this.music || !this.on) { this.nextT = t + .05; return; }
    while (this.nextT < t + .16) {
      var n = this.step++, i = n % 16, bar = (n >> 4) % 8, at = this.nextT, o = { at: at, to: this.mus }, R = [38, 38, 34, 36, 38, 38, 41, 33][bar], mt = function (m) { return 440 * Math.pow(2, (m - 69) / 12); }; this.nextT += s16;
      if (i === 0) [0, 7, 12, 15].forEach(function (k, j) { this.tone('sawtooth', mt(R + 12 + k), mt(R + 12 + k), s16 * 17, .032, { at: at, to: this.mus, a: .35, lp: 620 + h * 1500, det: j % 2 ? 7 : -7, rev: 1 }); }.bind(this));
      var bs = [1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 1, 0]; if (bs[i]) { this.tone('sawtooth', mt(R), mt(R), s16 * 1.7, .24, { at: at, to: this.mus, lp: 340 + h * 700 }); this.tone('sine', mt(R), mt(R), s16 * 1.8, .30, o); }
      if (live && (i === 0 || i === 8 || i === 11 && bar % 2)) this.tone('sine', 128, 40, .22, .85, o); if (live && (i === 4 || i === 12)) { this.hiss('bandpass', 1750, 1200, .7, .17, .42, { at: at, to: this.mus, rev: 1 }); this.tone('triangle', 210, 130, .1, .22, o); }
      if (live && (i % 2 === 0 || h > .5)) this.hiss('highpass', 7600, 6800, 1, i % 4 === 2 ? .07 : .025, (i % 2 ? .05 : .10) * (.5 + h * .6), o);
      var ld = [0, 0, 12, 0, 0, 15, 0, 12, 0, 0, 19, 0, 17, 0, 15, 0][i]; if (ld && (h > .25 || !live && bar % 2)) this.tone('square', mt(R + 12 + ld), mt(R + 12 + ld), s16 * 1.4, .035 + h * .04, { at: at, to: this.mus, lp: 1400 + h * 2400, rev: 1 }); if (h > .7 && i % 4 === 0) this.tone('sawtooth', mt(R + 36 + [0, 3, 7, 10][(n >> 2) % 4]), mt(R + 36 + [0, 3, 7, 10][(n >> 2) % 4]), s16 * 2.4, .035, { at: at, to: this.mus, lp: 4200, rev: 1 });
    }
  };
  HS.Audio = Audio;
})();
