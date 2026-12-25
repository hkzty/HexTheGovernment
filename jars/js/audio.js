// All sound is made here: no files. The rain plays the tune, one note per drop caught, in key with the band.
(function () {
  var JR = window.JR, rnd = Math.random, clamp = JR.clamp;
  function Audio(Ctx) { this.Ctx = Ctx || window.AudioContext || window.webkitAudioContext; this.on = true; this.music = true; this.ctx = null; this.last = {}; this.key = 0; this.bar = 0; }
  var A = Audio.prototype;
  // Phones only allow sound after a touch, so this runs from the first press
  A.wake = function () { if (!this.Ctx) return; try { if (!this.ctx) this.build(new this.Ctx()); if (this.ctx.state !== 'running' && this.ctx.resume) this.ctx.resume(); } catch (e) { this.ctx = null; } };
  A.build = function (c) {
    this.ctx = c; var i, sr = c.sampleRate, d; this.out = c.createGain(); this.out.gain.value = this.on ? 0.6 : 0; var cp = c.createDynamicsCompressor(); cp.threshold.value = -15; cp.ratio.value = 5; cp.attack.value = 0.003; cp.release.value = 0.18; this.out.connect(cp); cp.connect(c.destination);
    this.noise = c.createBuffer(1, sr * 2, sr); d = this.noise.getChannelData(0); for (i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1; var ir = c.createBuffer(2, sr * 1.6 | 0, sr); for (var ch = 0; ch < 2; ch++) { d = ir.getChannelData(ch); for (i = 0; i < d.length; i++) d[i] = (rnd() * 2 - 1) * Math.pow(1 - i / d.length, 3); } this.rev = c.createConvolver(); this.rev.buffer = ir; var rg = c.createGain(); rg.gain.value = 0.35; this.rev.connect(rg); rg.connect(this.out);
    this.mus = c.createGain(); this.mus.gain.value = this.music ? 0.42 : 0; this.mus.connect(this.out); this.musR = c.createGain(); this.musR.gain.value = 0.5; this.mus.connect(this.musR); this.musR.connect(this.rev);
    // Rain bed
    var n = c.createBufferSource(); n.buffer = this.noise; n.loop = true; var f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2600; f.Q.value = 0.5; this.rainG = c.createGain(); this.rainG.gain.value = 0.0; this.rainF = f; n.connect(f); f.connect(this.rainG); this.rainG.connect(this.out); n.start(); this.step = 0; this.nextT = 0;
  };
  A.setOn = function (v) { this.on = v; if (this.ctx) this.out.gain.setTargetAtTime(v ? 0.6 : 0, this.ctx.currentTime, 0.03); };
  A.setMusic = function (v) { this.music = v; if (this.ctx) this.mus.gain.setTargetAtTime(v ? 0.42 : 0, this.ctx.currentTime, 0.1); };
  A.env = function (g, t, a, pk, d) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(pk, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
  A.tone = function (type, f0, f1, dur, vol, o) { var c = this.ctx; if (!c) return; o = o || {}; var t = o.at || c.currentTime, s = c.createOscillator(), g = c.createGain(), q = g; s.type = type; s.frequency.setValueAtTime(f0, t); if (f1 !== f0) s.frequency.exponentialRampToValueAtTime(Math.max(10, f1), t + (o.sweep || dur)); this.env(g, t, o.a || 0.003, vol, dur); s.connect(g); if (o.pan && c.createStereoPanner) { q = c.createStereoPanner(); q.pan.value = clamp(o.pan, -0.8, 0.8); g.connect(q); } q.connect(o.to || this.out); if (o.rev) q.connect(this.rev); s.start(t); s.stop(t + dur + 0.1); };
  A.hiss = function (type, f0, f1, q, dur, vol, o) { var c = this.ctx; if (!c) return; o = o || {}; var t = o.at || c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), p = g; s.buffer = this.noise; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); this.env(g, t, o.a || 0.002, vol, dur); s.connect(f); f.connect(g); if (o.pan && c.createStereoPanner) { p = c.createStereoPanner(); p.pan.value = clamp(o.pan, -0.8, 0.8); g.connect(p); } p.connect(o.to || this.out); if (o.rev) p.connect(this.rev); s.start(t, rnd()); s.stop(t + dur + 0.1); };
  var hz = function (m) { return 440 * Math.pow(2, (m - 69) / 12); };
  // Four chords per place; the notes of the rain come from whichever is playing
  var SONG = { flats: { root: 50, bpm: 92, ch: [[0, 3, 7, 10], [-4, 0, 3, 7], [-2, 2, 5, 9], [-5, -2, 2, 5]], wave: 'triangle' }, row: { root: 48, bpm: 104, ch: [[0, 3, 7, 10], [-2, 2, 5, 10], [-4, 0, 3, 8], [-5, -1, 2, 7]], wave: 'sawtooth' }, dam: { root: 45, bpm: 88, ch: [[0, 4, 7, 11], [-3, 0, 4, 9], [2, 5, 9, 12], [-5, -1, 2, 7]], wave: 'triangle' }, dock: { root: 52, bpm: 110, ch: [[0, 3, 7, 10], [3, 7, 10, 15], [-2, 2, 5, 10], [-4, 0, 3, 8]], wave: 'sawtooth' }, hill: { root: 47, bpm: 118, ch: [[0, 3, 7, 12], [1, 5, 8, 13], [-2, 1, 5, 10], [-4, 0, 3, 8]], wave: 'square' } };
  A.song = function (id) { this.S = SONG[id] || SONG.flats; };
  A.note = function (i) { var S = this.S || SONG.flats, c = S.ch[this.bar % 4], n = i % c.length, o = Math.floor(i / c.length); return hz(S.root + 24 + c[n] + 12 * o); };
  // The band. heat 0..1 adds parts as the lane fills up
  A.band = function (heat, boss, quiet) {
    if (!this.ctx || !this.S) return; var c = this.ctx, S = this.S, now = c.currentTime, sp = 60 / (S.bpm * (boss ? 1.12 : 1)) / 4; if (this.nextT < now - 0.5) this.nextT = now + 0.05; while (this.nextT < now + 0.14) {
      var s = this.step % 16, t = this.nextT, ch = S.ch[this.bar % 4], r = S.root, M = this.mus, i;
      if (s === 0) for (i = 0; i < 3; i++) this.tone(S.wave === 'square' ? 'triangle' : S.wave, hz(r + 12 + ch[i]), hz(r + 12 + ch[i]), sp * 15, quiet ? 0.045 : 0.032, { at: t, a: sp * 3, to: M });
      if (!quiet) { if (s === 0 || s === 6 || s === 10 && heat > 0.3 || boss && s === 14) { var b = hz(r - 12 + ch[0]); this.tone('triangle', b, b, sp * 2.6, 0.3, { at: t, to: M }); this.tone('sawtooth', b, b, sp * 1.4, 0.05, { at: t, to: M }); }
        if (s % 8 === 0 || heat > 0.55 && s === 11) { this.tone('sine', 120, 42, 0.16, 0.42, { at: t, to: M }); } if (s % 8 === 4 && heat > 0.12) { this.hiss('bandpass', 1900, 1400, 0.8, 0.12, 0.17, { at: t, to: M }); } if (heat > 0.25 && s % 2 === 0) this.hiss('highpass', 7600, 7000, 0.7, 0.035, s % 4 === 2 ? 0.09 : 0.045, { at: t, to: M }); if ((heat > 0.6 || boss) && s % 2 === 1) this.hiss('highpass', 8800, 8000, 0.7, 0.025, 0.03, { at: t, to: M }); if (boss && s % 4 === 2) { var q = hz(r + 24 + ch[(s >> 2) % 4]); this.tone('square', q, q, sp * 1.3, 0.035, { at: t, to: M }); } if (!boss && heat > 0.4 && (s === 3 || s === 9 || s === 14)) { q = hz(r + 24 + ch[(this.bar + s) % 4]); this.tone('triangle', q, q, sp * 3, 0.06, { at: t, to: M }); } }
      this.step++; if (this.step % 16 === 0) this.bar++; this.nextT += sp;
    }
  };
  A.weather = function (k, wind) { if (!this.ctx) return; var t = this.ctx.currentTime; this.rainG.gain.setTargetAtTime(k * 0.035, t, 0.4); this.rainF.frequency.setTargetAtTime(2600 + Math.abs(wind) * 500, t, 0.3); };
  A.glass = function (v, base, pan) { for (var i = 0; i < 6; i++) this.tone('sine', base * (1 + rnd() * 2.4), base, 0.12 + rnd() * 0.16, 0.07 * v, { at: this.ctx.currentTime + rnd() * 0.07, rev: 1, pan: pan }); this.hiss('highpass', 3600, 2200, 0.7, 0.12, 0.26 * v, { pan: pan }); };
  A.play = function (e, sim) {
    if (!this.ctx) return; var now = this.ctx.currentTime, k = e.k, i, self = this, pan = e.x != null ? e.x / 10 : 0, gap = { ping: 0.05, hurt: 1, splash: 0.05, shot: 0.04, catch: 0.012 }[k] || 0.03; if (this.last[k] && now - this.last[k] < gap) return; this.last[k] = now;
    switch (k) {
      case 'catch': if (!e.ok) { this.tone('sine', 300, 240, 0.05, 0.05, { pan: pan }); break; } i = Math.min(11, Math.floor(e.tot * 0.75)); var f = this.note(i), w = { plain: 'sine', fire: 'sawtooth', ice: 'sine', acid: 'square', hex: 'triangle' }[e.ink] || 'sine', v = { fire: 0.05, acid: 0.035 }[e.ink] || 0.13; if (e.ghost) v *= 0.4; this.tone(w, f, f, 0.2, v, { rev: 1, pan: pan }); if (e.ink === 'ice') this.tone('sine', f * 3, f * 3, 0.1, 0.04, { rev: 1, pan: pan }); if (e.ink === 'hex') this.tone('sine', f * 1.5, f * 1.5, 0.22, 0.05, { rev: 1, pan: pan }); this.hiss('bandpass', 2400, 900, 2, 0.04, 0.09, { pan: pan }); break;
      case 'run': for (i = 0; i < 4; i++) this.tone('triangle', this.note(6 + i * 2), this.note(6 + i * 2), 0.18, 0.09, { at: now + i * 0.045, rev: 1 }); break;
      case 'red': this.tone('sawtooth', 210, 70, 0.24, 0.16); this.hiss('bandpass', 1400, 400, 2, 0.2, 0.34); break;
      case 'gold': this.tone('square', 1320, 1320, 0.07, 0.06, { rev: 1 }); this.tone('square', 1760, 1760, 0.18, 0.06, { at: now + 0.06, rev: 1 }); break;
      case 'full': this.tone('triangle', 330, 300, 0.1, 0.1); break;
      case 'cork': this.tone('sine', 260, 760, 0.07, 0.4); this.hiss('bandpass', 900, 2400, 1.4, 0.05, 0.3); for (i = 0; i < (e.jar.pure ? 5 : 3); i++) this.tone('triangle', this.note(i * 2 + 2), this.note(i * 2 + 2), 0.35, 0.09, { at: now + 0.05 + i * 0.05, rev: 1 }); break;
      case 'drop': this.hiss('bandpass', 1800, 500, 1.2, 0.24, 0.22, { pan: pan }); this.tone('sine', 700, 220, 0.3, 0.09, { pan: pan }); break;
      case 'smash': var p = clamp((e.pow || 1) / 1.6, 0.4, 1.2); this.glass(e.blocked ? 0.6 : 1, 1500, pan); this.tone('sine', 150, 38, 0.22 + p * 0.16, 0.55 * p, { pan: pan }); if (e.weak) { this.tone('sine', 90, 26, 0.7, 0.95, { rev: 1 }); this.tone('square', 660, 1320, 0.2, 0.09, { rev: 1 }); this.hiss('lowpass', 2600, 160, 0.6, 0.5, 0.6, { rev: 1 }); } break;
      case 'blast': if (e.ink === 'fire') { this.hiss('lowpass', 1800, 90, 0.5, 0.55, 0.75, { rev: 1, pan: pan }); this.tone('sine', 95, 28, 0.45, 0.7, { pan: pan }); } if (e.ink === 'ice') { for (i = 0; i < 6; i++) this.tone('sine', 1900 + rnd() * 2600, 2600, 0.3, 0.05, { at: now + i * 0.025, rev: 1, pan: pan }); this.hiss('highpass', 5200, 3000, 1, 0.3, 0.2, { pan: pan }); } if (e.ink === 'acid') { this.hiss('bandpass', 900, 2600, 1.2, 0.5, 0.3, { pan: pan }); for (i = 0; i < 4; i++) this.tone('sine', 160 + rnd() * 200, 420, 0.08, 0.12, { at: now + 0.05 + i * 0.07, pan: pan }); } if (e.ink === 'hex') { this.tone('sawtooth', 110, 220, 0.6, 0.09, { rev: 1, pan: pan }); this.tone('sine', this.note(5), this.note(5) * 0.5, 0.7, 0.16, { rev: 1, pan: pan }); this.tone('sine', this.note(5) * 1.06, this.note(5) * 0.53, 0.7, 0.12, { rev: 1, pan: pan }); } if (e.ink === 'plain') { this.hiss('bandpass', 700, 300, 0.8, 0.2, 0.55, { pan: pan }); } break;
      case 'ignite': this.hiss('lowpass', 3200, 80, 0.5, 0.9, 0.95, { rev: 1 }); this.tone('sine', 80, 22, 0.8, 0.95, { rev: 1 }); break;
      case 'shatter': this.glass(1.4, 2300, pan); break;
      case 'shot': if (e.on) this.tone({ fire: 'sawtooth', acid: 'square' }[e.ink] || 'triangle', 760, 180, 0.09, 0.09, { pan: e.g * 0.35 }); else this.tone('triangle', 420, 150, 0.06, 0.07, { pan: e.g * 0.35 }); this.hiss('bandpass', 2200, 700, 1, 0.05, 0.1, { pan: e.g * 0.35 }); break;
      case 'ping': this.hiss('bandpass', 2600, 900, 2, 0.04, 0.08, { pan: pan }); break;
      case 'kill': this.tone('triangle', 520 + rnd() * 160, 130, 0.16, 0.13, { pan: e.e.x / 10 }); this.hiss('bandpass', 1300, 3000, 1.5, 0.14, 0.13, { pan: e.e.x / 10 }); if (e.e.type === 'trillionaire' || e.e.type === 'dozer') { this.tone('sine', 110, 30, 0.6, 0.7, { rev: 1 }); this.glass(1, 900, pan); } break;
      case 'sell': for (i = 0; i < 5; i++) this.tone('square', 1100 + i * 190, 1100 + i * 190, 0.07, 0.04, { at: now + i * 0.04, rev: 1 }); this.tone('sine', 2093, 2093, 0.45, 0.1, { at: now + 0.2, rev: 1 }); this.hiss('highpass', 5000, 4200, 1, 0.12, 0.14); break;
      case 'load': this.tone('sine', 180, 420, 0.18, 0.28); this.hiss('bandpass', 500, 1500, 2, 0.24, 0.24); this.tone('square', 300, 300, 0.04, 0.09, { at: now + 0.2 }); break;
      case 'empty': this.tone('square', 220, 170, 0.06, 0.05); this.tone('square', 170, 130, 0.06, 0.05, { at: now + 0.08 }); break;
      case 'wall': this.tone('sine', 120, 45, 0.16, clamp(e.d / 26, 0.18, 0.7), { pan: pan }); this.hiss('lowpass', 1100, 200, 0.7, 0.12, 0.36, { pan: pan }); break;
      case 'umb': case 'panel': this.hiss('bandpass', 2600, 700, 1.4, 0.24, 0.4, { pan: pan }); this.tone('triangle', 520, 110, 0.24, 0.16, { pan: pan }); break;
      case 'rob': this.tone('square', 880, 440, 0.16, 0.08); this.tone('square', 660, 220, 0.24, 0.08, { at: now + 0.1 }); break; case 'back': this.tone('square', 660, 990, 0.16, 0.08, { rev: 1 }); break;
      case 'jam': this.tone('sawtooth', 160, 60, 0.4, 0.14); this.hiss('bandpass', 700, 300, 4, 0.3, 0.3); break;
      case 'cloud': if (e.c.ink === 'red') this.tone('sawtooth', 92, 80, 0.6, 0.08, { a: 0.15, rev: 1 }); break;
      case 'charge': this.tone('sawtooth', 160, 1500, e.jab ? 0.9 : 1.25, 0.045, { a: 0.4, pan: pan }); break;
      case 'bolt': this.hiss('highpass', 7000, 900, 0.8, 0.2, 0.75, { rev: 1, pan: pan }); this.hiss('lowpass', 900, 60, 0.5, 1.2, 0.8, { rev: 1, at: now + 0.05 }); this.tone('sawtooth', 2400, 90, 0.16, 0.18, { pan: pan }); break;
      case 'stun': this.glass(1, 1200, pan); this.tone('square', 160, 60, 0.4, 0.12); break;
      case 'gust': this.hiss('bandpass', 420, 1200, 1.2, 1.6, 0.3, { a: 0.5 }); break; case 'surge': this.hiss('bandpass', 900, 3600, 0.7, 1.2, 0.34, { a: 0.4 }); this.tone('sine', 70, 48, 0.9, 0.4, { rev: 1 }); break;
      case 'stomp': this.tone('sine', 82, 24, 0.6, 0.95, { rev: 1 }); this.hiss('lowpass', 700, 80, 0.5, 0.35, 0.55); break;
      case 'bossin': for (i = 0; i < 3; i++) this.tone('sawtooth', hz(this.S.root - 12 + [0, 1, -5][i]), hz(this.S.root - 12 + [0, 1, -5][i]), 0.7, 0.2, { at: now + i * 0.42, rev: 1 }); this.tone('sine', 60, 30, 1.6, 0.7, { rev: 1 }); break;
      case 'boss': if (e.st === 'horn') { this.tone('triangle', 220, 660, 0.7, 0.16, { rev: 1 }); } if (e.st === 'shout') { this.tone('sawtooth', 190, 150, 2, 0.2, { rev: 1, a: 0.05 }); this.tone('square', 143, 120, 2, 0.1, { rev: 1, a: 0.05 }); this.hiss('bandpass', 700, 500, 0.8, 2, 0.4, { a: 0.1 }); } if (e.st === 'drink') this.hiss('bandpass', 400, 1800, 3, 3, 0.34, { a: 0.4 }); if (e.st === 'hose') this.hiss('highpass', 900, 2400, 0.6, 2.4, 0.4, { a: 0.6 }); if (e.st === 'vent') this.hiss('bandpass', 500, 2200, 0.9, 1.1, 0.5, { rev: 1 }); if (e.st === 'drawer' || e.st === 'file') { this.hiss('bandpass', 300, 900, 3, 0.35, 0.5); this.tone('square', 90, 70, 0.12, 0.2, { at: now + 0.34 }); } if (e.st === 'spin') this.hiss('bandpass', 900, 1500, 2, 2.6, 0.22, { a: 0.5 }); if (e.st === 'bare' || e.st === 'down') { this.tone('square', 880, 1320, 0.2, 0.08, { rev: 1 }); } if (e.st === 'lob') this.tone('sine', 200, 900, 0.3, 0.2); break;
      case 'phase': this.tone('sawtooth', 70, 220, 0.8, 0.2, { rev: 1, a: 0.1 }); break;
      case 'bossdead': this.tone('sine', 100, 20, 1.8, 1, { rev: 1 }); this.hiss('lowpass', 3000, 60, 0.5, 1.8, 0.9, { rev: 1 }); for (i = 0; i < 8; i++) { var n = this.note(i + 2); this.tone('triangle', n, n, 0.5, 0.12, { at: now + 0.5 + i * 0.09, rev: 1 }); } break;
      case 'tape': this.hiss('bandpass', 1800, 4600, 2.4, 0.4, 0.4); break; case 'taperip': this.hiss('bandpass', 4200, 1600, 2.4, 0.18, 0.4); break;
      case 'bombcatch': this.tone('sine', 320, 640, 0.12, 0.3); this.tone('square', 440, 880, 0.2, 0.08, { at: now + 0.08, rev: 1 }); break;
      case 'clear': for (i = 0; i < 5; i++) this.tone('triangle', this.note(i * 1 + 4), this.note(i + 4), 0.5, 0.13, { at: now + i * 0.1, rev: 1 }); break;
      case 'won': for (i = 0; i < 9; i++) this.tone(i % 2 ? 'triangle' : 'square', this.note(i + 2), this.note(i + 2), 0.7, i % 2 ? 0.14 : 0.05, { at: now + i * 0.11, rev: 1 }); break;
      case 'lost': for (i = 0; i < 5; i++) { n = this.note(8 - i * 2); this.tone('sawtooth', n / 2, n / 2.1, 0.7, 0.1, { at: now + i * 0.2, rev: 1 }); } this.hiss('lowpass', 1600, 60, 0.5, 1.6, 0.9, { rev: 1 }); break;
      case 'claim': case 'perk': for (i = 0; i < 3; i++) this.tone('triangle', this.note(i * 2 + 3), this.note(i * 2 + 3), 0.4, 0.12, { at: now + i * 0.07, rev: 1 }); break;
      case 'buy': case 'fix': this.tone('sine', 300, 500, 0.09, 0.25); this.hiss('bandpass', 1500, 2600, 2, 0.06, 0.24, { at: now + 0.07 }); this.tone('square', 990, 990, 0.12, 0.05, { at: now + 0.09, rev: 1 }); break;
      case 'deny': this.tone('square', 170, 120, 0.12, 0.09); break; case 'tap': this.tone('sine', 520, 700, 0.05, 0.13); break;
    }
  };
  JR.Audio = Audio;
})();
