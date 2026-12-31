// The copying arm's world: three dials in your hand, three servos, a table with a block and a box to drop it in.
import { Board, Servo } from '../kit/board.mjs';
export const BASE = 70, REACH = 150, D = Math.PI / 180, BLOCK = 24, BIN = { a: 50, r: 132, w: 74 }, FLAT = 60; // mm and degrees. The kit's page gives no lengths, so these are guesses
/** Where the claw's fingertips are, from the turn and lift servos. x ahead, y left, z up. */
export function tip(turn, lift) { const a = (turn - 90) * D, b = (lift - FLAT) * D, r = REACH * Math.cos(b); return [r * Math.cos(a), r * Math.sin(a), BASE + REACH * Math.sin(b)]; }
const on = (deg, r) => [r * Math.cos(deg * D), r * Math.sin(deg * D)], SPOTS = [-48, -20, -65, 5, -35, -80];
export class Arm extends Board {
  constructor(o) { super(o); this.dt = 0.004; this.sv = [new Servo(90, 300), new Servo(90, 300), new Servo(120, 300)]; this.dial = [0.5, 0.5, 0.5]; this.hand = [0.5, 0.5, 0.5]; this.done1 = 0; this.vz = 0; this.held = false; this.fresh(); }
  fresh() { const [x, y] = on(SPOTS[(this.spot ||= 0) % SPOTS.length], BIN.r); this.block = [x, y, BLOCK / 2]; this.held = false; this.vz = 0; }
  msg(m) { if (m.shift) { this.spot++; this.fresh(); } if (m.dial) this.hand = m.dial.map((v) => Math.max(0, Math.min(1, v))); }
  volts(n) { const i = (this.hw.dials || []).findIndex((d) => d?.pin === n); if (i < 0) return null; const { v0, v1 } = this.hw.dials[i], x = this.dial[i]; if (v0 == null && v1 == null) return null; return Math.min(3.3, (v0 ?? v1) + ((v1 ?? v0) - (v0 ?? v1)) * x + 0.004 * Math.sin(this.t * 9100 + i)); }
  step(dt) {
    for (let i = 0; i < 3; i++) { const e = this.hand[i] - this.dial[i], m = 1.6 * dt; this.dial[i] += Math.abs(e) < m ? e : Math.sign(e) * m; const p = (this.hw.arm || [])[i], s = this.sv[i]; if ((this.hw.power || 0) < 4.5 || p == null) s.want = null; else s.go(this.pulse(p), dt, this.hw.power / 5); }
    if (!this.hw.power && this.sv[1].at > 32) this.sv[1].at -= 60 * dt; // no power: it sags
    const T = tip(this.sv[0].at, this.sv[1].at), shut = this.sv[2].at > 128, B = this.block; this.tip = T; if (T[2] < 3) { this.sv[1].at = FLAT + Math.asin((3 - BASE) / REACH) / D; }
    const d = Math.hypot(T[0] - B[0], T[1] - B[1], T[2] - B[2]); if (!this.held && shut && this.was === false && d < 20) this.held = true; if (this.held && !shut) this.held = false; this.was = shut;
    if (this.held) { this.block = [T[0], T[1], Math.max(BLOCK / 2, T[2])]; this.vz = 0; } else if (B[2] > BLOCK / 2) { this.vz -= 9810 * dt; B[2] = Math.max(BLOCK / 2, B[2] + this.vz * dt); } else { this.vz = 0; const [x, y] = on(BIN.a, BIN.r); if (Math.hypot(B[0] - x, B[1] - y) < BIN.w / 2 - 4) { if (this.wait == null) this.wait = this.t + 0.7; else if (this.t > this.wait) { this.wait = null; this.done1++; this.fresh(); } } }
  }
  state() { return { spot: this.spot, a: this.sv.map((s) => s.at), dial: this.dial.slice(), block: this.block.slice(), held: this.held, n: this.done1, led: this.pin[25].out }; }
}
