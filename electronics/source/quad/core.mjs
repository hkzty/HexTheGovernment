// The four-legged robot's world: eight servos, four feet on a floor, and a ball. Feet that carry weight don't slide, so how it walks comes from the program.
import { Board, Servo } from '../kit/board.mjs';
export const HIP = [[38, 30], [38, -30], [-38, 30], [-38, -30]], BASE = [45, -45, 135, -135], L1 = 26, L2 = 52, FACE = [1, -1, -1, 1], D = Math.PI / 180, ROOM = [900, 600], GOAL = 170, BALL = 20;
const BELLY = [[48, 32], [48, -32], [-48, 32], [-48, -32]].map((p) => [...p, -14]);
/** Where a leg's joints are, from its two servo angles. Body coordinates in mm: x ahead, y left, z up. */
export function leg(i, hip, foot) { const t = (BASE[i] + hip - 90) * D, f = (foot - 90) * FACE[i] * D, r = L1 + L2 * Math.cos(f), [x, y] = HIP[i]; return { knee: [x + L1 * Math.cos(t), y + L1 * Math.sin(t), 0], foot: [x + r * Math.cos(t), y + r * Math.sin(t), -L2 * Math.sin(f)] }; }
const TRI = []; for (let a = 0; a < 8; a++) for (let b = a + 1; b < 8; b++) for (let c = b + 1; c < 8; c++) TRI.push([a, b, c]);
/** Which three points hold it up, and how much each carries. */
export function stand(P) {
  let best = null; for (const [a, b, c] of TRI) { const [x1, y1, z1] = P[a], [x2, y2, z2] = P[b], [x3, y3, z3] = P[c], d = (y2 - y3) * (x1 - x3) + (x3 - x2) * (y1 - y3); if (Math.abs(d) < 200) continue; const u = ((y2 - y3) * -x3 + (x3 - x2) * -y3) / d, v = ((y3 - y1) * -x3 + (x1 - x3) * -y3) / d, w = 1 - u - v; if (u < -1e-6 || v < -1e-6 || w < -1e-6) continue; const z = u * z1 + v * z2 + w * z3; if (!best || z < best.z - 1e-9) best = { z, on: [[a, u], [b, v], [c, w]], n: [((z1 - z3) * (y2 - y3) - (z2 - z3) * (y1 - y3)) / d, ((z2 - z3) * (x1 - x3) - (z1 - z3) * (x2 - x3)) / d] }; }
  return best;
}
export class Quad extends Board {
  constructor(o) { super(o); this.dt = 0.004; this.sv = Array.from({ length: 8 }, (_, i) => new Servo(i % 2 ? 90 + 20 * FACE[i >> 1] : 90)); Object.assign(this, { x: 0, y: 0, th: 0, z: 14, pitch: 0, roll: 0, ball: [260, 0, 0, 0], goals: 0, odo: 0, feet: null, load: [] }); }
  msg(m) { if (m.go != null) (this.asks ||= []).push('/' + m.go); }
  step(dt) {
    const S = this.hw.servos || [], v = this.hw.power || 0; let busy = 0; for (let i = 0; i < 8; i++) { const s = this.sv[i], p = S[i]; if (v < 4 || p == null) s.want = null; else { s.go(this.pulse(p), dt, v / 4.8); busy += s.busy; } } this.busy = busy;
    const F = [0, 1, 2, 3].map((i) => leg(i, this.sv[i * 2].at, this.sv[i * 2 + 1].at).foot), P = [...F, ...BELLY], s = stand(P), old = this.feet || F; this.feet = F; if (!s) return; this.load = s.on;
    // hold the loaded points still on the floor: the body moves instead
    let px = 0, py = 0, ux = 0, uy = 0; const Q = s.on.map(([i, w]) => { const u = i < 4 ? [(F[i][0] - old[i][0]) / dt, (F[i][1] - old[i][1]) / dt] : [0, 0]; px += w * P[i][0]; py += w * P[i][1]; ux += w * u[0]; uy += w * u[1]; return [P[i][0], P[i][1], u[0], u[1], w]; }); let n = 0, m = 1e-9; for (const [x, y, a, b, w] of Q) { n += w * ((x - px) * (b - uy) - (y - py) * (a - ux)); m += w * ((x - px) ** 2 + (y - py) ** 2); }
    const o = -n / m, vx = -(ux - o * py), vy = -(uy + o * px), c = Math.cos(this.th), z = Math.sin(this.th), wx = vx * c - vy * z, wy = vx * z + vy * c; this.x += wx * dt; this.y += wy * dt; this.th += o * dt; this.odo += vx * dt; const k = 1 - Math.exp(-dt / 0.05); this.z += (-s.z - this.z) * k; this.pitch += (Math.atan(s.n[0]) - this.pitch) * k; this.roll += (Math.atan(s.n[1]) - this.roll) * k;
    const lim = (a, b) => Math.max(-b, Math.min(b, a)); this.x = lim(this.x, ROOM[0] - 90); this.y = lim(this.y, ROOM[1] - 90);
    const B = this.ball, dx = B[0] - this.x, dy = B[1] - this.y, d = Math.hypot(dx, dy) || 1, near = 84 + BALL; if (d < near) { B[0] = this.x + (dx / d) * near; B[1] = this.y + (dy / d) * near; const push = Math.max(60, Math.hypot(wx, wy) * 1.6); B[2] = (dx / d) * push; B[3] = (dy / d) * push; }
    B[0] += B[2] * dt; B[1] += B[3] * dt; const slow = Math.max(0, 1 - 0.9 * dt); B[2] *= slow; B[3] *= slow; if (B[0] > ROOM[0] - BALL && Math.abs(B[1]) < GOAL) { this.goals++; this.ball = [0, this.y > 0 ? -260 : 260, 0, 0]; } else for (const i of [0, 1]) if (Math.abs(B[i]) > ROOM[i] - BALL) { B[i] = Math.sign(B[i]) * (ROOM[i] - BALL); B[i + 2] *= -0.6; }
  }
  state() { return { p: [this.x, this.y, this.th], z: this.z, pitch: this.pitch, roll: this.roll, a: this.sv.map((s) => s.at), ball: this.ball.slice(0, 2), goals: this.goals, on: this.radio === 'ap', busy: this.busy }; }
}
