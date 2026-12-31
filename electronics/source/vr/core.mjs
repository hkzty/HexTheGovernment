// The headset's world: two colour screens that share their wires, a motion sensor, two buttons, and a head to turn.
import { ST7789, spiHz, wakeful, W, H } from '../console/core.mjs';
export { wakeful, spiHz, W, H };
// Turning things: a quaternion is [w, x, y, z]. x is right, y is forward, z is up.
export const mul = (a, b) => [a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3], a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2], a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1], a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0]];
export const conj = (q) => [q[0], -q[1], -q[2], -q[3]];
export const unit = (q) => { const n = Math.hypot(...q) || 1; return q.map((v) => v / n); };
export const turnOf = (x, y, z) => { const a = Math.hypot(x, y, z); if (a < 1e-9) return [1, 0, 0, 0]; const s = Math.sin(a / 2) / a; return [Math.cos(a / 2), x * s, y * s, z * s]; };
/** Head angles in radians: left turn, look up, tilt to the right. */
export const head = (yaw, pitch, roll) => mul(mul(turnOf(0, 0, yaw), turnOf(pitch, 0, 0)), turnOf(0, roll, 0));
export const spin = (q, v) => { const r = mul(mul(q, [0, ...v]), conj(q)); return [r[1], r[2], r[3]]; };
const apart = (a, b) => { let d = mul(conj(a), b); if (d[0] < 0) d = d.map((v) => -v); const s = Math.hypot(d[1], d[2], d[3]), k = s < 1e-9 ? 2 : (2 * Math.atan2(s, d[0])) / s; return [d[1] * k, d[2] * k, d[3] * k]; };
/** The MPU-6050's registers, as far as reading motion needs. It starts asleep, like the real chip. */
export class MPU6050 {
  constructor(w) { this.w = w; this.r = new Uint8Array(128); this.r[0x75] = 0x68; this.r[0x6b] = 0x40; this.q = [1, 0, 0, 0]; this.want = [1, 0, 0, 0]; this.rate = [0, 0, 0]; this.at = 0; this.bias = [1.7, -0.9, 0.6].map((v) => (v * Math.PI) / 180); this.seed = 5; }
  rnd() { this.seed = (this.seed * 1103515245 + 12345) & 0x7fffffff; return this.seed / 0x3fffffff - 1; }
  /** A neck can't jump, so the head follows the hand on the page a moment behind it. */
  move() { let dt = Math.min(0.5, this.w.t - this.at); this.at = this.w.t; while (dt > 1e-6) { const s = Math.min(dt, 0.004), e = apart(this.q, this.want), k = 1 - Math.exp(-s / 0.09), v = e.map((x) => (x * k) / s), n = Math.hypot(...v), c = n > 7 ? 7 / n : 1; this.rate = v.map((x) => x * c); this.q = unit(mul(this.q, turnOf(...this.rate.map((x) => x * s)))); dt -= s; } }
  sample() {
    this.move(); if (this.r[0x6b] & 0x40) return; const g = 16384 / (1 << ((this.r[0x1c] >> 3) & 3)), d = (131.072 / (1 << ((this.r[0x1b] >> 3) & 3)) * 180) / Math.PI, up = spin(conj(this.q), [0, 0, 1]), put = (i, v) => { v = Math.max(-32768, Math.min(32767, Math.round(v))) & 0xffff; this.r[i] = v >> 8; this.r[i + 1] = v & 255; };
    up.forEach((v, i) => put(0x3b + i * 2, v * g + this.rnd() * 60)); put(0x41, (24 - 36.53) * 340); this.rate.forEach((v, i) => put(0x43 + i * 2, (v + this.bias[i]) * d + this.rnd() * 3));
  }
  read(a, n) { if (a <= 0x48 && a + n > 0x3b) this.sample(); let o = ''; for (let i = 0; i < n; i++) o += this.r[(a + i) & 127].toString(16).padStart(2, '0'); return o; }
  write(a, b) { b.forEach((v, i) => { const k = (a + i) & 127; if (k !== 0x75 && k < 0x3b || k > 0x60 && k !== 0x75) this.r[k] = v; if (k === 0x6b && v & 0x80) { this.r.fill(0); this.r[0x75] = 0x68; this.r[0x6b] = 0x40; } }); }
}
export class Headset {
  constructor({ hw }) { this.hw = hw; this.t = 0; this.pin = Array.from({ length: 30 }, () => ({ f: 'in', out: 0, pull: 0, pwm: null })); this.eyes = [new ST7789(), new ST7789()]; this.down = {}; this.hz = {}; this.sent = 0; this.lit = [false, false]; this.rst = [1, 1]; this.imu = new MPU6050(this); this.look(); }
  level(n) { const p = this.pin[n]; return p?.pwm ? (p.pwm[1] > 0 ? 1 : 0) : p?.f === 'out' ? p.out : null; }
  look() { (this.hw.eyes || []).forEach((s, i) => { const e = this.eyes[i], r = this.level(s.rst); if (r === 0) e.reset(); this.rst[i] = r; const on = !!(s.on && (s.bl === 'on' || this.level(s.bl) === 1)); if (on !== this.lit[i]) { this.lit[i] = on; e.dirty = true; } }); }
  mode(n, m, pull) { const p = this.pin[n]; p.f = m ? 'out' : 'in'; p.pull = pull; p.pwm = null; this.look(); }
  write(n, v) { this.pin[n].out = v ? 1 : 0; this.look(); }
  pwm(n, f, d) { const p = this.pin[n]; p.f = 'out'; p.pwm = f ? [f, d] : null; this.look(); }
  read(n) { const p = this.pin[n]; if (p.f === 'out') return p.out; for (const k in this.hw.keys) if (this.hw.keys[k] === n && this.down[k]) return 0; return p.pull === 1 ? 1 : 0; }
  spi(c, d, hz, mode) { this.hz[c] = [spiHz(hz), mode]; }
  out(c, d, b) {
    const [hz, mode] = this.hz[c] || [1e6, 0]; this.t += (b.length * 8) / hz + 8e-6; this.sent += b.length; if (mode) return;
    (this.hw.eyes || []).forEach((s, i) => { if (!s.on || s.sck !== c || s.din !== d || this.rst[i] !== 1 || this.level(s.cs) !== 0) return; const dc = this.level(s.dc); if (dc == null) return; if (dc) this.eyes[i].data(b); else for (const v of b) this.eyes[i].command(v); });
  }
  i2c(sda, scl, addr, hex, n) { const m = this.hw.imu, w = []; for (let i = 0; i < hex.length; i += 2) w.push(parseInt(hex.substr(i, 2), 16)); if (!m?.on || m.sda !== sda || m.scl !== scl || m.addr !== addr) return null; if (w.length) this.reg = w[0]; if (w.length > 1) this.imu.write(this.reg, w.slice(1)); return n ? this.imu.read(this.reg || 0, n) : ''; }
}
