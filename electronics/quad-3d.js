// The four-legged robot in 3D: eight servos, legs and body.
import * as T from './three.bundle.js?v=05751dcd';
import { HIP, BASE, L1, L2, FACE } from './quad-core.js?v=9eb6b9fc';
import { LEGS } from './quad-checks.js?v=9eb6b9fc';
const F = -8, D = Math.PI / 180, HY = 34; // how high its hips sit when it stands
export default {
  make: {
    servo8(q, g, { M, mat, box, cyl, pin }) {
      const blue = M(0x2d6fb7, 0.45), arm = M(0xf0b429, 0.6), one = (p, horn = true) => { box(p, blue, 22.5, 22, 12); box(p, blue, 32, 2, 12, 0, 5, 0); cyl(p, blue, 5.8, 4, 5.5, 13, 0); if (horn) { cyl(p, mat.white, 2.3, 4, 5.5, 16, 0); box(p, mat.white, 14, 1.4, 4, 10, 17, 0); } };
      const loose = new T.Group(), built = new T.Group(), spots = [], joints = []; g.add(loose, built);
      LEGS.forEach(([k], i) => { for (const [j, n] of ['hip', 'foot'].entries()) { const s = new T.Group(); s.position.set((i - 1.5) * 38, 11, j * 34); one(s); loose.add(s); spots.push([`${k} ${n}`, [(i - 1.5) * 38 - 11.5, 4, j * 34]]); } });
      LEGS.forEach((_, i) => {
        const [x, y] = HIP[i], hip = new T.Group(); hip.position.set(x, HY, -y); const s = new T.Group(); one(s, false); s.position.set(-5.5, -13, 0); const turn = new T.Group(); turn.add(s); turn.rotation.y = i % 2 ? Math.PI * (i === 1 ? 1 : 0) : i === 0 ? Math.PI : 0; hip.add(turn);
        const a = new T.Group(); box(a, arm, L1, 4, 12, L1 / 2, 4, 0); cyl(a, mat.white, 5, 3, 0, 2.5, 0); const f = new T.Group(); one(f, false); f.rotation.x = Math.PI / 2; f.position.set(L1 - 5.5, -4, -8); a.add(f); const knee = new T.Group(); knee.position.set(L1, -4, 8); box(knee, arm, L2, 9, 4, L2 / 2, 0, 0); cyl(knee, mat.white, 5, 4, 0, 0, 0, 'z'); cyl(knee, mat.rubber, 5.5, 9, L2, 0, 0, 'z'); a.add(knee); hip.add(a); built.add(hip); joints.push([a, knee]);
      });
      const at = {}; LEGS.forEach(([k], i) => { const [x, y] = HIP[i], w = Math.sign(-y); at[k + ' hip'] = [x * 0.62, HY - 16, w * 22]; at[k + ' foot'] = [x * 1.25, HY - 4, w * 44]; });
      g.userData.pose = (A) => joints.forEach(([a, k], i) => { a.rotation.y = (BASE[i] + A[i * 2] - 90) * D; k.rotation.z = -(A[i * 2 + 1] - 90) * FACE[i] * D; }); g.userData.pose([0, 1, 2, 3].flatMap((i) => [90, 90 + 50 * FACE[i]]));
      g.userData.place = (bench) => { loose.visible = bench; built.visible = !bench; for (const [n, p] of spots) { const c = bench ? p : at[n]; [' signal', ' +', ' −'].forEach((e, m) => pin(n + e, c[0], c[1], c[2] + (m - 1) * 2.2)); } }; g.userData.place(true);
    },
    caps(q, g, { M, mat, cyl, pin }) { for (const z of [-5.5, 5.5]) { cyl(g, M(0x1b2a55, 0.45), 4, 12, 0, 6, z); cyl(g, mat.steel, 3.6, 0.4, 0, 12.1, z); } pin('+', -3, 0.5, 0); pin('−', 3, 0.5, 0); },
  },
  layout(b, m, has) {
    const up = m === 'apart' ? 1 : 0, built = m !== 'bench', S = built ? [0, F + 50 + up * 34, 0] : [-44, F, 40], t = S[1] + (has('breadboard') ? 9 : 0), X = (i) => S[0] - 36.8 + i * 2.54, side = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), Math.PI / 2), face = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), Math.PI / 2).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), Math.PI / 2));
    return { breadboard: S, brain: [X(9.5), t + 4.2, S[2]], keys: [X(24.5), t, S[2]], servos: built ? [0, F + 6, 0] : [10, F, -62], battery: built ? [0, F + 13 - up * 0, 0] : [92, F, 34], cap: built ? [X(27.5), t, S[2] - 16] : [44, F, 46], screen: built ? [[59 + up * 26, F + 44, 0], face] : [[128, F, -14], side] };
  },
  after(root, m, part) { part('servos')?.userData.place(m === 'bench'); },
  views: { bench: { front: [10, 180, 178, 20, 0, 0], top: [20, 290, 4, 20, 0, 0], close: [-60, 90, 130, -40, 6, 30] }, built: { use: [150, 118, 150, 0, 28, 0], front: [40, 90, 205, 0, 26, 0], top: [2, 250, 6, 0, 0, 0], close: [150, 70, 60, 20, 34, 0] } },
  lift: (i) => 2 + (i % 5) * 1.1, apart: 1.2,
};
