// What every newer build's Pico has: pins, PWM, analogue pins, I2C with a small screen, and buttons.
import { OLED } from '../oled.mjs'; import { ST7789, spiHz, wakeful } from '../console/core.mjs'; export { wakeful, OLED, ST7789, spiHz };
export class Board {
  constructor({ hw, set }) { Object.assign(this, { hw, set: set || {}, t: 0, done: 0, down: {}, dt: 1e-3, oled: new OLED(), sent: 0 }); this.pin = Array.from({ length: 30 }, () => ({ f: 'in', out: 0, pull: 0, pwm: null })); }
  level(n) { const p = this.pin[n]; return p?.pwm ? (p.pwm[1] > 0 ? 1 : 0) : p?.f === 'out' ? p.out : null; }
  look() {} step() {} msg() {}
  /** Let the world move up to now. */
  move() { while (this.done + this.dt <= this.t) { this.done += this.dt; this.step(this.dt); } }
  mode(n, m, pull) { this.move(); const p = this.pin[n]; p.f = m ? 'out' : 'in'; p.pull = pull; p.pwm = null; this.look(n); }
  write(n, v) { this.move(); this.pin[n].out = v ? 1 : 0; this.look(n); }
  pwm(n, f, d) { this.t += 6e-6; this.move(); const p = this.pin[n]; p.f = 'out'; p.pwm = f ? [f, d] : null; this.look(n); }
  /** How long a pulse is on this pin, in microseconds, or null when there is none. */
  pulse(n) { const p = this.pin[n]?.pwm; return p && p[1] ? (p[1] / 65535) * (1e6 / p[0]) : null; }
  input() { return null; }
  read(n) { this.move(); const p = this.pin[n]; if (p.f === 'out') return p.out; for (const k in this.hw.keys || {}) if (this.hw.keys[k] === n && this.down[k]) return 0; const v = this.input(n); return v ?? (p.pull === 1 ? 1 : 0); }
  volts() { return null; }
  adc(n) { this.t += 5e-6; this.move(); const v = this.volts(n); return v == null ? 9000 + ((this.t * 1e6) % 97) * 60 : Math.max(0, Math.min(65535, Math.round((v / 3.3) * 65535))); }
  spi() {} out(c, d, b) { this.t += b.length * 4e-7; }
  i2c(d, c, a, hex, n) { const s = this.hw.screen; if (s?.on && s.sda === d && s.scl === c && s.addr === a) { if (n) return '00'.repeat(n); if (hex) { this.oled.start(); for (let i = 0; i < hex.length; i += 2) this.oled.write(parseInt(hex.slice(i, i + 2), 16)); } return ''; } return this.chip(d, c, a, hex, n); }
  chip() { return null; }
  screen() { const o = this.oled; return { on: o.on && !!this.hw.screen?.on, inv: !!o.inv, flipX: !!o.flipX, flipY: !!o.flipY, ram: o.ram.slice() }; }
  state() { return {}; }
}
/** A hobby servo: it turns towards what the pulse asks for, no faster than its data sheet says. */
export class Servo {
  constructor(at = 90, speed = 500) { this.at = at; this.speed = speed; this.want = null; this.busy = 0; }
  go(us, dt, v = 1) { this.want = us == null || us < 400 || us > 2600 ? null : Math.max(0, Math.min(180, ((us - 500) / 2000) * 180)); if (this.want == null) { this.busy = 0; return this.at; } const e = this.want - this.at, m = this.speed * v * dt; this.busy = Math.min(1, Math.abs(e) / 8); this.at += Math.abs(e) <= m ? e : Math.sign(e) * m; return this.at; }
}
