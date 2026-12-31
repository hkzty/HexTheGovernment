// The split-flap's world: four geared stepper motors that slip if you push them, drums of flaps, magnets, and slow magnet sensors.
import { Board } from '../kit/board.mjs';
export const FLAPS = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.!?', TURN = 2037.89, ONE = TURN / FLAPS.length, FAST = 580, NEAR = 40; // steps a second it can follow; steps each side of the magnet
const OFF = [0, 18, -9, 30], START = [700, 1500, 300, 1200], LOOK = [0.09, 0.105, 0.08, 0.12], wrap = (x, m) => ((x % m) + m) % m, V = [[1, 0], [0, 1], [-1, 0], [0, -1]];
export class Flap extends Board {
  constructor(o) { super(o); this.dt = 0.0004; this.u = OFF.map((off, i) => ({ off, pos: o.hw.start?.[i] ?? START[i], top: 0, next: LOOK[i] * 0.3, low: false, jam: false, held: false, amps: 0, slips: 0 })); this.u.forEach((u) => ((u.top = u.pos), (u.rot = wrap(u.pos, 4)))); this.ntp = this.set.now ?? 1798709400; }
  msg(m) { if (m.words != null) (this.asks ||= []).push('/w/' + encodeURIComponent(m.words)); if (m.clock) (this.asks ||= []).push('/clock'); if (m.hold != null) this.u[m.hold].held = !!m.on; }
  wall() { return this.hw.wifi ? this.ntp + this.t : 0; }
  step(dt) {
    this.u.forEach((u, i) => {
      const M = this.hw.motors?.[i], near = () => { const d = wrap(u.pos + TURN / 2, TURN) - TURN / 2; return Math.abs(d) <= NEAR; };
      if (M?.on) {
        let x = 0, y = 0, n = 0; M.pins.forEach((p, k) => { if (p != null && this.level(p)) { x += V[k][0]; y += V[k][1]; n++; } }); u.amps = n * 0.09;
        if (Math.abs(x) + Math.abs(y) > 0.1 && !u.held) { const want = Math.atan2(y, x) / (Math.PI / 2); let d = wrap(want - u.rot + 2, 4) - 2; if (Math.abs(d) > 1.98) { u.slips++; d = 0; } const m = FAST * dt, g = Math.abs(d) < m ? d : Math.sign(d) * m; const to = u.pos + g; if (to < u.top - 12) { u.jam = true; } else { u.pos = to; u.rot = wrap(u.rot + g, 4); if (to > u.top) { u.top = to; if (g > 0.01) u.jam = false; } } }
      } else u.amps = 0;
      if (this.t >= u.next) { u.next = this.t + LOOK[i]; u.low = near(); }
    });
  }
  input(n) { const i = (this.hw.sensors || []).findIndex((s) => s?.pin === n); if (i < 0) return null; const s = this.hw.sensors[i]; return s.on ? (this.u[i].low && s.magnet !== 0 ? 0 : null) : null; }
  /** Which flap faces you, and how far the drum is towards the next. */
  face(i) { const u = this.u[i], f = (u.pos - u.off) / ONE; return [wrap(Math.floor(f), FLAPS.length), f - Math.floor(f)]; }
  get text() { return this.u.map((_, i) => FLAPS[this.face(i)[0]]).join(''); }
  state() { return { f: this.u.map((_, i) => this.face(i)), jam: this.u.map((u) => u.jam), held: this.u.map((u) => u.held), low: this.u.map((u) => u.low), amps: this.u.reduce((a, u) => a + u.amps, 0), text: this.text, wifi: this.radio || '' }; }
}
