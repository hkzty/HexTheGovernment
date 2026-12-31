// The copying arm in 3D: the kit, the three dials and the plug.
import * as T from './three.bundle.js?v=05751dcd';
import { FLAT } from './arm-core.js?v=eed0cec7';
const F = -8, D = Math.PI / 180, N = ['Turn', 'Lift', 'Claw'], E3 = [' signal', ' +', ' −'], spin = (a) => new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), a);
export default {
  make: {
    armkit(q, g, { M, mat, box, cyl, pin }) {
      const al = M(0xb9c2c8, 0.35, 0.7), sv = (p, x, y, z, rot) => { const s = new T.Group(); box(s, mat.plastic, 40, 37, 20); box(s, mat.plastic, 54, 2.5, 20, 0, 9, 0); cyl(s, mat.gold, 3, 5, 10, 21, 0); cyl(s, al, 10, 2.5, 10, 24, 0); s.position.set(x, y, z); if (rot) s.rotation.set(...rot); p.add(s); return s; };
      box(g, al, 84, 3, 66, 0, 1.5, 0); for (const x of [-30, 30]) box(g, al, 3, 22, 24, x, 13, 0); sv(g, -10, 21, 0); const turn = new T.Group(); turn.position.set(0, 47, 0); g.add(turn); box(turn, al, 50, 2.5, 24, 0, 1, 0); for (const z of [-15, 15]) box(turn, al, 34, 44, 2.2, 0, 23, z); sv(turn, 0, 22, 0, [Math.PI / 2, 0, 0]);
      const lift = new T.Group(); lift.position.set(0, 26, 0); turn.add(lift); for (const z of [-19, 19]) box(lift, al, 78, 16, 2.2, 34, 0, z); box(lift, al, 2.4, 22, 40, 72, 0, 0); sv(lift, 94, -6, 0, [0, Math.PI, 0]); const J = []; for (const s of [-1, 1]) { const f = new T.Group(); f.position.set(104, 18, s * 9); box(f, al, 30, 3, 9, 14, 0, s * 5).rotation.y = -s * 0.35; box(f, al, 30, 3, 8, 40, 0, s * 6).rotation.y = s * 0.35; box(f, mat.rubber, 12, 8, 2.5, 52, 0, s * 0.5); lift.add(f); J.push([f, s]); }
      g.userData.pose = (A) => { turn.rotation.y = (A[0] - 90) * D; lift.rotation.z = (A[1] - FLAT) * D; for (const [f, s] of J) f.rotation.y = -s * Math.max(0, Math.min(1, (150 - A[2]) / 60)) * 0.5; }; g.userData.pose([90, 90, 120]); N.forEach((n, i) => E3.forEach((e, k) => pin(n + e, -44, 5 + i * 7, (k - 1) * 3)));
    },
    dial3(q, g, { M, mat, box, cyl, pin }) { const S = []; N.forEach((n, i) => { const x = (i - 1) * 26; cyl(g, mat.steel, 8.5, 8, x, 9, 0); box(g, mat.green, 17, 10, 2, x, 5, 9); cyl(g, mat.steel, 3.4, 8, x, 16, 0); const k = new T.Group(); cyl(k, M(0x2b3a41, 0.5), 9, 9, 0, 0, 0); box(k, M(0xf0b429, 0.5), 2.4, 1, 9, 0, 5, -4.5); k.position.set(x, 23, 0); g.add(k); S.push(k); ['left', 'middle', 'right'].forEach((e, j) => { cyl(g, mat.gold, 0.6, 6, x + (j - 1) * 5, 1, 10.5); pin(`${n} ${e}`, x + (j - 1) * 5, 3, 11.5); }); }); g.userData.pose = (v) => S.forEach((k, i) => (k.rotation.y = -(v[i] - 0.5) * 300 * D)); g.userData.pose([0.5, 0.5, 0.5]); },
  },
  layout(b, m, has) {
    const up = m === 'apart' ? 1 : 0, built = m !== 'bench', S = built ? [-96, F, 58] : [-60, F, 48], t = S[1] + (has('breadboard') ? 9 : 0), X = (i) => S[0] - 36.8 + i * 2.54;
    return { breadboard: S, brain: [X(9.5), t + 4.2 + up * 24, S[2]], keys: [X(24.5), t + up * 14, S[2]], cap: [X(28), t + up * 14, S[2] - 14], screen: built ? [-22, F + 6 + up * 20, 84] : [6, F + 6, 72], arm: built ? [18, F + up * 14, 0] : [44, F, -34], dials: built ? [62, F + up * 10, 74] : [86, F, 66], jack: [[built ? -94 : -96, F, built ? -6 : -22], spin(Math.PI / 2)], plug: built ? null : [[-104, F, -92], spin(-Math.PI / 2)] };
  },
  views: { bench: { front: [36, 210, 285, 28, 24, 0], top: [10, 360, 6, 10, 0, 0], close: [70, 110, 150, 70, 20, 40] }, built: { use: [70, 210, 265, 32, 38, 10], front: [30, 160, 300, 30, 40, 6], top: [10, 330, 6, 10, 0, 10], close: [150, 130, 130, 40, 50, 0] } },
  lift: (i) => 4 + (i % 5) * 1.6, apart: 1.2,
};
