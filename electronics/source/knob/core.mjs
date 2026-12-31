// The smart knob's world: a dial on a three-phase motor, its angle sensor and driver, a round screen, two buttons and your finger.
import { ST7789, spiHz, wakeful } from '../console/core.mjs';
export { wakeful, spiHz };
export const W = 240, H = 240, NM = 0.005, POLES = 7, MASS = 3e-5; // newton metres per volt, from the shop's 300 g·cm at 12 V. Pairs of magnets. How hard the dial is to spin up, a guess for a 60 mm printed one.
const TAU = Math.PI * 2;
/** The GC9A01 takes the same drawing commands. Its glass is 240 round and wired left to right the other way, so it needs the mirror bit. */
export class Round extends ST7789 {
  shot(lit) {
    const o = new Uint8ClampedArray(W * H * 4), show = this.on && this.awake && lit, m = this.mem, bgr = this.mad & 8;
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) { let v = show ? m[y * 240 + 239 - x] : 0; if (show && !this.inv) v ^= 0xffff; let r = (v >> 11) * 8.226, g = ((v >> 5) & 63) * 4.048, b = (v & 31) * 8.226; if (show && !bgr) [r, b] = [b, r]; const dx = x - 119.5, dy = y - 119.5; o[i] = r; o[i + 1] = g; o[i + 2] = b; o[i + 3] = dx * dx + dy * dy < 14450 ? 255 : 0; } return o;
  }
}
export class Knob {
  /** hw comes from the build's wiring; see hardware() in knob-checks.js. */
  constructor({ hw }) { Object.assign(this, { hw, t: 0, done: 0, th: 0.31, w: 0, push: 0, amps: 0, hot: 0, finger: null, lit: false, rst: 1, sent: 0, hz: {}, down: {}, trace: [] }); this.pin = Array.from({ length: 30 }, () => ({ f: 'in', out: 0, pull: 0, pwm: null })); this.lcd = new Round(); }
  level(n) { const p = this.pin[n]; return p?.pwm ? (p.pwm[1] > 0 ? 1 : 0) : p?.f === 'out' ? p.out : null; }
  look() { const s = this.hw.screen, r = s ? this.level(s.rst) : null; if (s && r === 0) this.lcd.reset(); this.rst = r; const bl = !!(s && s.on && (s.bl === 'on' || this.level(s.bl) === 1)); if (bl !== this.lit) { this.lit = bl; this.lcd.dirty = true; } }
  mode(n, m, pull) { this.move(); const p = this.pin[n]; p.f = m ? 'out' : 'in'; p.pull = pull; p.pwm = null; this.look(); }
  write(n, v) { if (n === this.hw.motor?.en) this.move(); this.pin[n].out = v ? 1 : 0; this.look(); }
  pwm(n, f, d) { this.t += 6e-6; this.move(); const p = this.pin[n]; p.f = 'out'; p.pwm = f ? [f, d] : null; if (n === this.hw.screen?.bl) this.look(); }
  read(n) { const p = this.pin[n]; if (p.f === 'out') return p.out; for (const k of ['a', 'b']) if (this.hw.keys?.[k] === n && this.down[k]) return 0; return p.pull === 1 ? 1 : 0; }
  spi(c, d, hz, mode) { this.hz[c] = [spiHz(hz), mode]; }
  out(c, d, b) { const s = this.hw.screen, [hz, mode] = this.hz[c] || [1e6, 0]; this.t += (b.length * 8) / hz + 8e-6; this.sent += b.length; if (!s?.on || s.sck !== c || s.din !== d || this.rst !== 1 || this.level(s.cs) !== 0 || mode) return; const dc = this.level(s.dc); if (dc == null) return; if (dc) this.lcd.data(b); else for (const v of b) this.lcd.command(v); }
  i2c(d, c, a, hex, n) { const e = this.hw.enc; if (!e?.on || e.sda !== d || e.scl !== c || a !== 0x36) return null; this.move(); if (hex) this.reg = parseInt(hex.slice(0, 2), 16); const v = Math.floor((((this.th / TAU) % 1) + 1) * 4096) & 4095, R = { 0x0b: 0x20, 0x0c: v >> 8, 0x0d: v & 255, 0x0e: v >> 8, 0x0f: v & 255 }; let o = ''; for (let i = 0; i < n; i++) o += (R[this.reg + i] || 0).toString(16).padStart(2, '0'); return o; }
  /** Volts on the motor's three wires, as strength and direction. */
  volts() {
    const m = this.hw.motor; if (!m?.on || this.level(m.en) !== 1) return [0, 0]; const v = m.wires.map((n) => { const p = n == null ? null : this.pin[n]; return p?.f !== 'out' ? null : p.pwm ? (p.pwm[1] / 65535) * m.v : p.out ? m.v : 0; }), k = v.filter((x) => x != null); if (k.length < 2) return [0, 0]; const mid = k.reduce((a, b) => a + b, 0) / k.length, [a, b, c] = v.map((x) => (x == null ? 0 : x - mid)); return [(2 / 3) * (a - b / 2 - c / 2), (b - c) / Math.sqrt(3)];
  }
  /** Let the dial move up to now, in steps of a twentieth of a millisecond. */
  move() {
    const [x, y] = this.volts(), h = 5e-5, v = Math.hypot(x, y);
    while (this.done + h <= this.t) {
      this.done += h; const e = POLES * this.th + 1.1, q = y * Math.cos(e) - x * Math.sin(e) - 0.05 * this.w; let n = v ? q * NM : 0; this.push = n;
      const f = this.finger; if (f != null) n += Math.max(-0.12, Math.min(0.12, (f - this.th) * 0.16 - this.w * 0.0012));
      const w = this.w + (n / MASS) * h, drag = ((f != null ? 6e-4 : 9e-4) / MASS) * h; this.w = Math.abs(w) <= drag ? 0 : (w - Math.sign(w) * drag) * (1 - 0.35 * h); this.th += this.w * h; this.hot += (v * v * 0.14 - this.hot) * h * 0.02;
    }
  }
}
