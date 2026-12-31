// The volume and shortcut deck in 3D: keys, sliders and the push dial.
import * as T from './three.bundle.js?v=05751dcd';
const F = -8;
export default {
  make: {
    keys8(q, g, { M, mat, box, cyl, pin }) { const C = [0xd9443b, 0x2f9e5c, 0x2f7fd0, 0xf2f2ee]; for (let i = 0; i < 8; i++) { const x = (i - 3.5) * 15.24; box(g, mat.chip, 12, 4, 12, x, 2, 0); cyl(g, mat.steel, 3.4, 4, x, 5.4, 0); box(g, M(C[i % 4], 0.4), 11.4, 5, 11.4, x, 9.4, 0); pin('K' + (i + 1), x - 2.5, 0.6, -7); pin(`K${i + 1} (other side)`, x + 2.5, 0.6, -7); } },
    slide3(q, g, { M, mat, box, cyl, pin }) { const K = []; ['One', 'Two', 'Three'].forEach((n, i) => { const x = (i - 1) * 20; box(g, mat.steel, 10, 7, 88, x, 3.5, 0); box(g, mat.chip, 2, 0.4, 64, x, 7.1, 0); const k = new T.Group(); box(k, mat.steel, 1.4, 12, 5, 0, 5, 0); box(k, M(0x2b3a41, 0.5), 9, 8, 13, 0, 13, 0); box(k, M(0x6fd0e6, 0.4), 9.2, 0.6, 1.4, 0, 17.2, 0); k.position.set(x, 7, 0); g.add(k); K.push(k); pin(n + ' top', x, 2, -46); pin(n + ' wiper', x - 3, 2, 46); pin(n + ' bottom', x + 3, 2, 46); }); g.userData.pose = (v) => K.forEach((k, i) => (k.position.z = 29 - v[i] * 58)); g.userData.pose([0.6, 0.4, 0.8]); },
    dialpush(q, g, { M, mat, box, cyl, pin }) { box(g, mat.dark, 19, 1.6, 26); box(g, mat.steel, 12, 6, 12.5, 0, 3.8, -3); cyl(g, mat.steel, 3.4, 9, 0, 10, -3); const k = new T.Group(); cyl(k, M(0x2b3a41, 0.5), 9, 13, 0, 0, 0); box(k, M(0xf0b429, 0.4), 1.6, 0.8, 7, 0, 6.6, -4); k.position.set(0, 19, -3); g.add(k); ['GND', '+', 'SW', 'DT', 'CLK'].forEach((n, i) => { cyl(g, mat.gold, 0.4, 7, (i - 2) * 2.54, 1, 11.5); pin(n, (i - 2) * 2.54, 1, 14.5); }); g.userData.pose = (a) => (k.rotation.y = -a); },
  },
  layout(b, m, has) {
    const u = m === 'apart' ? 1 : 0, built = m !== 'bench', S = built ? [-60, F + 4, -34] : [-70, F, -44], t = S[1] + (has('breadboard') ? 9 : 0), X = (i) => S[0] - 36.8 + i * 2.54, B = built ? [-22, F + 4, 40] : [-34, F, 40];
    return { breadboard: S, brain: [X(9.5), t + 4.2 + u * 18, S[2]], board2: B, keys: [B[0], B[1] + (has('board2') ? 8.5 : 0) + u * 24, B[2]], sliders: built ? [104, F + 4 + u * 14, -12] : [98, F, -4], enc: built ? [30, F + 6 + u * 14, -40] : [16, F + 1, -46], screen: built ? [0, F + 14 + u * 14, -66] : [16, F + 5, -86] };
  },
  shell: () => { const g = new T.Group(), a = new T.Mesh(new T.BoxGeometry(270, 24, 150), new T.MeshStandardMaterial({ color: 0xdfe6e9, transparent: true, opacity: 0.12, depthWrite: false })); g.add(a, new T.LineSegments(new T.EdgesGeometry(a.geometry), new T.LineBasicMaterial({ color: 0xffffff }))); g.position.set(6, F + 12, -4); return g; },
  views: { bench: { front: [10, 220, 220, 14, 0, -6], top: [10, 330, -4, 10, 0, -10], close: [70, 100, 120, 40, 4, 6] }, built: { use: [10, 215, 205, 8, 0, 0], front: [10, 200, 240, 8, 4, 0], top: [8, 330, -2, 8, 0, -4], close: [90, 110, 120, 50, 6, 4] } },
  lift: (i) => 5 + (i % 5) * 1.8, apart: 1.2,
};
