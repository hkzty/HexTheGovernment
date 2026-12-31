// 3D shapes and places for the newer builds. H holds the bench's own helpers: T, M, mat, box, cyl, row, pin.
import * as T from './three.bundle.js?v=05751dcd';
import quad from './quad-3d.js?v=eed0cec7';
import arm from './arm-3d.js?v=eed0cec7';
import glove from './glove-3d.js?v=eed0cec7';
import speaker from './speaker-3d.js?v=eed0cec7';
import deck from './deck-3d.js?v=eed0cec7';
import flap from './flap-3d.js?v=eed0cec7';
import drone from './drone-3d.js?v=eed0cec7';
const V = (a) => new T.Vector3(...a), id = () => new T.Quaternion(), spin = (x, y, z, a) => new T.Quaternion().setFromAxisAngle(new T.Vector3(x, y, z), a);
const ghost = (o = 0.13) => new T.MeshStandardMaterial({ color: 0xdfe6e9, transparent: true, opacity: o, depthWrite: false }), line = () => new T.LineBasicMaterial({ color: 0xffffff });
const glassBox = (l, h, w, p) => { const g = new T.Group(), a = new T.Mesh(new T.BoxGeometry(l, h, w), ghost()); g.add(a, new T.LineSegments(new T.EdgesGeometry(a.geometry), line())); g.position.set(...p); return g; };
const F = -8, bread = (S, bb) => ({ t: S[1] + (bb ? 9 : 0), X: (i) => S[0] - 36.8 + i * 2.54 });
const knob = {
  make: {
    motor(q, g, { M, mat, box, cyl, pin }) {
      cyl(g, mat.steel, 13.7, 3, 0, 3.5, 0); box(g, mat.dark, 22, 1.4, 22, 0, 1, 0); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; box(g, M(0xb8672e, 0.35, 0.7), 4, 10, 2.6, 9 * Math.cos(a), 11, 9 * Math.sin(a)).rotation.y = -a; }
      const s = new T.Group(); cyl(s, M(0x23282d, 0.35, 0.6), 13.75, 15, 0, 14.5, 0); cyl(s, mat.steel, 13.2, 1.2, 0, 22.6, 0); cyl(s, mat.chip, 3, 0.4, 0, 23.3, 0); for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2; cyl(s, mat.chip, 1, 0.3, 8 * Math.cos(a), 23.3, 8 * Math.sin(a)); } box(s, mat.gold, 2, 0.4, 3.5, 0, 23.4, -10.5); g.add(s); g.userData.spin = s;
      const k = new T.Group(), dk = M(0x2b3a41, 0.55); cyl(k, dk, 30, 17, 0, 32, 0); for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2; cyl(k, dk, 1.1, 17, 30 * Math.cos(a), 32, 30 * Math.sin(a)); } cyl(k, M(0x3d4f58, 0.5), 26, 0.8, 0, 40.8, 0); box(k, M(0xf0b429, 0.4), 2.4, 0.6, 10, 0, 41.3, -19); k.visible = false; g.userData.cap = k; s.add(k);
      box(g, mat.white, 7, 3, 4, 0, 0.4, -12); ['VCC', 'GND', 'SDA', 'SCL'].forEach((n, i) => pin(n, (i - 1.5) * 2.2, 1, -14.5)); ['U', 'V', 'W'].forEach((n, i) => { cyl(g, mat.chip, 0.7, 6, 12.5, 2, (i - 1) * 2.6, 'x'); pin(n, 16, 2, (i - 1) * 2.6); });
    },
    focmini(q, g, { mat, box, row, pin }) { box(g, mat.dark, 26, 1.6, 21.5); box(g, mat.chip, 6, 1.2, 6, 0, 1.4, -1); row(['GND', 'IN1', 'IN2', 'IN3', 'EN', '3.3V', 'nRT', 'nSP', 'nFT'], 1, 9.2); ['M1', 'M2', 'M3'].forEach((n, i) => { const x = 1.5 + i * 3.6; box(g, mat.gold, 2.6, 0.8, 2.6, x, 1.2, -9); pin(n, x, 2, -9); }); box(g, mat.green, 7.5, 6, 6, -8.2, 3.6, -7.6); pin('VCC', -9.8, 7, -8); },
    round128(q, g, { mat, box, cyl, pin, tex }) { cyl(g, mat.dark, 19.2, 1.4, 0, 0, 0); box(g, mat.dark, 16, 1.4, 5, 0, 0, -18.5); cyl(g, mat.glass, 18.4, 2, 0, 1.6, 0); const s = new T.Mesh(new T.CircleGeometry(16.2, 48), new T.MeshBasicMaterial({ map: tex.round, toneMapped: false })); s.rotation.x = -Math.PI / 2; s.position.y = 2.68; g.add(s); box(g, mat.white, 18, 3, 4, 0, -2, -17); q.pins.forEach(([n], i) => pin(n, (i - 6) * 1.4, -1.6, -20)); },
    plug(q, g, { mat, box, cyl }) { box(g, mat.plastic, 46, 26, 30, 0, 13, 0); for (const s of [-1, 1]) box(g, mat.steel, 14, 6, 1.6, -29, 15, s * 6).rotation.x = s * 0.5; cyl(g, mat.rubber, 1.8, 26, 34, 8, 0, 'x'); cyl(g, mat.rubber, 4.6, 16, 52, 8, 0, 'x'); cyl(g, mat.steel, 2.75, 9, 64, 8, 0, 'x'); },
    jack(q, g, { mat, box, cyl, pin }) { cyl(g, mat.plastic, 5.6, 14, -6, 6, 0, 'x'); cyl(g, mat.chip, 2.9, 0.4, -13.1, 6, 0, 'x'); box(g, mat.green, 12, 11, 12, 7, 5.6, 0); for (const [n, z] of [['+', -3], ['-', 3]]) { cyl(g, mat.steel, 1.8, 0.8, 7, 11.4, z); pin(n, 14, 4, z); } },
  },
  layout(b, m, has) {
    const up = m === 'apart' ? 1 : 0, built = m !== 'bench', S = built ? [40, F + 4, -14] : [-34, F, 36], { t, X } = bread(S, has('breadboard'));
    return built ? { breadboard: S, brain: [X(9.5), t + 4.2 + up * 22, S[2]], motor: [-46, F + 5 + up * 14, 0], driver: [-14, F + 5, 22], screen: [[40, F + 41 + up * 44, -4], spin(1, 0, 0, 0)], keys: [40, F + 33 + up * 34, 29], jack: [[-72, F + 3, -30], spin(0, 1, 0, -Math.PI / 2)], plug: null } : { breadboard: S, brain: [X(9.5), t + 4.2, S[2]], keys: [X(24.5), t, S[2]], motor: [-46, F + 2, -40], driver: [22, F + 6, -8], screen: [46, F + 6, 44], jack: [[46, F, -44], spin(0, 1, 0, Math.PI)], plug: [[128, F, -44], spin(0, 1, 0, Math.PI)] };
  },
  after(root, m, part) { const g = part('motor'); if (g) g.userData.cap.visible = m !== 'bench'; const p = part('plug'); if (p) p.visible = m === 'bench'; },
  shell: () => glassBox(190, 38, 86, [2, F + 19, 0]),
  views: { bench: { front: [-14, 178, 158, 20, 0, 0], top: [22, 270, 4, 22, 0, 0], close: [-78, 82, 44, -46, 8, -36] }, built: { use: [-18, 146, 126, 2, 10, 0], front: [-40, 146, 140, 2, 10, 0], top: [2, 240, 6, 2, 0, 0], close: [-92, 112, 86, -46, 26, 0] } },
  lift: (i) => 2.5 + (i % 4) * 1.2, apart: 1.25,
};
export const PACK3D = { knob, quad, arm, glove, speaker, deck, flap, drone };
