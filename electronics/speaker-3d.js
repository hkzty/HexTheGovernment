// The talking speaker in 3D: microphone, amplifier, speaker and box.
import * as T from './three.bundle.js?v=05751dcd';
const F = -8, spin = (x, y, z, a) => new T.Quaternion().setFromAxisAngle(new T.Vector3(x, y, z), a), up = () => spin(1, 0, 0, Math.PI / 2);
export default {
  make: {
    inmp(q, g, { M, mat, box, cyl, pin }) { cyl(g, M(0x1b2a55, 0.5), 7, 1.6, 0, 0, 0); box(g, mat.steel, 4.7, 1, 3.8, 0, 1.3, 0); [['L/R', -2.54, -4.6], ['WS', 0, -4.6], ['SCK', 2.54, -4.6], ['SD', -2.54, 4.6], ['VDD', 0, 4.6], ['GND', 2.54, 4.6]].forEach(([n, x, z]) => { cyl(g, mat.gold, 0.4, 7, x, 1, z); pin(n, x, 4, z); }); },
    max98(q, g, { mat, box, cyl, pin }) { box(g, mat.dark, 18, 1.6, 18); box(g, mat.chip, 3, 1, 3, 0, 1.2, 1); box(g, mat.white, 8, 5, 6, -3, 3.2, -6); [['LRC', 0], ['BCLK', 1], ['DIN', 2], ['GAIN', 3], ['SD', 4], ['GND', 5], ['VCC', 6]].forEach(([n, i]) => { cyl(g, mat.gold, 0.4, 7, -7.6 + i * 2.54, 1, 7.6); pin(n, -7.6 + i * 2.54, 4, 7.6); }); pin('SPK+', -5, 5, -9); pin('SPK-', -1, 5, -9); },
    spkbox(q, g, { M, mat, box, cyl, pin }) { box(g, mat.plastic, 49.6, 20, 44.6, 0, 10, 0); for (const x of [-1, 1]) { box(g, mat.plastic, 8, 2, 10, x * 28.7, 19, 0); cyl(g, mat.chip, 1.75, 2.2, x * 28.7, 19, 0); } cyl(g, mat.rubber, 20, 1.6, 0, 20.6, 0); const cone = new T.Group(); cyl(cone, M(0x343b41, 0.8), 15, 1, 0, 21.6, 0); cyl(cone, M(0x59646b, 0.4), 7, 1.6, 0, 22.2, 0); g.add(cone); g.userData.pose = (v) => (cone.position.y = Math.sin(performance.now() / 11) * v * 2); pin('+', -4, 6, -23); pin('−', 4, 6, -23); },
  },
  layout(b, m, has) {
    const u = m === 'apart' ? 1 : 0, built = m !== 'bench', S = built ? [0, F + 4, -14] : [-44, F, 34], t = S[1] + (has('breadboard') ? 9 : 0), X = (i) => S[0] - 36.8 + i * 2.54;
    return { breadboard: S, brain: [X(9.5), t + 4.2, S[2]], keys: built ? [[0, F + 97 + u * 34, -8], spin(0, 1, 0, 0)] : [X(24.5), t, S[2]], mic: built ? [[-34, F + 84, 26 + u * 44], up()] : [22, F + 6, 40], amp: built ? [34, F + 56 + u * 10, -20] : [24, F + 6, -14], speaker: built ? [[0, F + 34, 6 + u * 44], up()] : [78, F, -30], screen: built ? [[6, F + 80, 26 + u * 44], up()] : [66, F + 6, 40] };
  },
  shell: () => { const g = new T.Group(), a = new T.Mesh(new T.BoxGeometry(104, 98, 62), new T.MeshStandardMaterial({ color: 0xdfe6e9, transparent: true, opacity: 0.13, depthWrite: false })); g.add(a, new T.LineSegments(new T.EdgesGeometry(a.geometry), new T.LineBasicMaterial({ color: 0xffffff }))); g.position.set(0, F + 49, -3); return g; },
  views: { bench: { front: [4, 175, 185, 14, 0, 4], top: [14, 260, 4, 14, 0, 4], close: [60, 80, 110, 40, 6, 6] }, built: { use: [80, 120, 215, 0, 44, 0], front: [0, 90, 250, 0, 46, 0], top: [0, 300, 6, 0, 40, 0], close: [40, 100, 140, 0, 56, 10] } },
  lift: (i) => 3 + (i % 5) * 1.6, apart: 1.25,
};
