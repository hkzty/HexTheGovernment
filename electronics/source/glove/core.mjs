// The glove's world: a real hand in a glove, five strings, dials and stops, and a computer that shows the hand and what it holds.
import { Board, Servo } from '../kit/board.mjs';
const D = Math.PI / 180, add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], unit = (a) => { const l = Math.hypot(...a); return a.map((x) => x / l); };
/** Palm up, fingers pointing ahead. For each finger: where it starts, which way it points, which way it curls, its three bones. mm. */
export const HAND = [{ at: [2, -36, 4], d: unit([0.72, -0.62, 0.1]), u: unit([-0.1, 0.72, 0.66]), l: [34, 28, 22], b: [58, 45, 40], s: 6 }, ...[[46, -27], [49, -9], [47, 9], [42, 26]].map(([x, y], i) => ({ at: [x, y, 0], d: unit([1, [-0.1, -0.03, 0.03, 0.12][i], 0.06]), u: [0, 0, 1], l: [[36, 23, 18], [40, 26, 19], [37, 24, 18], [29, 18, 16]][i], b: [82, 95, 62], s: 4 }))];
export const NAMES = ['Thumb', 'Index', 'Middle', 'Ring', 'Little'];
/** The four joints of a finger closed by c, 0 to 1. */
export function finger(i, c) { const f = HAND[i], o = [f.at]; let a = f.s * D; f.l.forEach((l, k) => { a += c * f.b[k] * D; const v = add(f.d.map((x) => x * Math.cos(a)), f.u, Math.sin(a)); o.push(add(o[k], v, l)); }); return o; }
export const THINGS = { none: { name: 'nothing' }, ball: { name: 'a ball', r: 33, at: [34, 0, 40] }, egg: { name: 'an egg', r: 25, at: [44, -8, 36], egg: 1 }, can: { name: 'a can', r: 25, at: [34, 0, 44], long: 1 } };
/** How far a finger closes before it touches something. */
export function touch(i, thing) { const T = THINGS[thing]; if (!T?.r) return 1.01; for (let c = 0; c <= 1; c += 0.01) { const p = finger(i, c); for (let k = 0; k < 3; k++) for (let m = 1; m <= 6; m++) { const q = add(p[k], [p[k + 1][0] - p[k][0], p[k + 1][1] - p[k][1], p[k + 1][2] - p[k][2]], m / 6), dy = T.long ? Math.max(0, Math.abs(q[1]) - 48) : q[1] - T.at[1]; if (Math.hypot(q[0] - T.at[0], dy, q[2] - T.at[2]) < T.r + 7) return c; } } return 1.01; }
export class Glove extends Board {
  constructor(o) { super(o); this.dt = 0.004; this.sv = Array.from({ length: 5 }, () => new Servo(10, 500)); this.want = [0, 0, 0, 0, 0]; this.real = [0, 0, 0, 0, 0]; this.seen = [0, 0, 0, 0, 0]; this.typed = []; this.thing = 'none'; this.lim = [1, 1, 1, 1, 1]; this.line = ''; this.lines = 0; this.sent = 0; }
  msg(m) { if (m.f) this.want = m.f.slice(); if (m.thing) { this.thing = m.thing; this.crack = false; this.lim = this.want.map((_, i) => Math.min(1, touch(i, m.thing))); } }
  /** The computer reads the glove's lines and answers with how far each finger may close. */
  said(s) { const m = s.match(/^A(\d+)B(\d+)C(\d+)D(\d+)E(\d+)$/); if (!m) return false; this.line = s; this.lines++; this.seen = m.slice(1).map((x) => +x / 4095); if (this.typed.length < 200 && this.t - this.sent > 0.03) { this.sent = this.t; for (const c of this.lim.map((v, i) => 'ABCDE'[i] + Math.round(v * 4095)).join('') + '\n') this.typed.push(c.charCodeAt(0)); } return true; }
  volts(n) { const M = this.hw.mux; if (!M || !M.on || M.sig !== n) return null; let ch = 0; M.s.forEach((p, k) => { if (p != null && this.level(p)) ch |= 1 << k; }); const i = M.ch.indexOf(ch); if (i < 0) return 0.9; const { v0, v1 } = M.dials[i]; if (v0 == null || v1 == null) return v0 ?? v1 ?? 0.7; const x = 0.12 + 0.72 * this.real[i]; return v0 + (v1 - v0) * x + 0.003 * Math.sin(this.t * 8000 + i); }
  step(dt) {
    const v = this.hw.power || 0; for (let i = 0; i < 5; i++) { const p = (this.hw.servos || [])[i], s = this.sv[i]; if (v < 4 || p == null) s.want = null; else s.go(this.pulse(p), dt, v / 4.8); const stop = v < 4 || p == null ? 1 : 1 - (s.at - 10) / 160, go = Math.min(this.want[i], Math.max(stop, 0)), e = go - this.real[i], m = 3.2 * dt; this.real[i] += Math.abs(e) < m ? e : Math.sign(e) * m; s.stop = stop; }
    if (this.thing === 'egg' && !this.crack && this.seen.some((c, i) => i < 4 && c > this.lim[i] + 0.17)) this.crack = true;
  }
  state() { return { real: this.real.slice(), want: this.want.slice(), seen: this.seen.slice(), stop: this.sv.map((s) => s.stop ?? 1), sv: this.sv.map((s) => s.at), line: this.line, thing: this.thing, crack: !!this.crack }; }
}
