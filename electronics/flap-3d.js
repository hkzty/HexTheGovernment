// The split-flap display in 3D: four drums with their flaps, motors, driver boards and sensors.
import * as T from './three.bundle.js?v=05751dcd';
const F = -8, spin = (a) => new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), a), PIT = 62, X4 = [0, 1, 2, 3].map((i) => (i - 1.5) * PIT);
// MicroPython's own 8 x 8 letters, one flap each, in the order on the drum
const G = '0000000000000000183c667e666666007c66667c66667c003c66606060663c00786c6666666c78007e60607860607e007e606078606060003c66606e66663c006666667e666666003c18181818183c001e0c0c0c0c6c3800666c7870786c66006060606060607e0063777f6b6363630066767e7e6e6666003c66666666663c007c66667c606060003c666666663c0e007c66667c786c66003c66603c06663c007e181818181818006666666666663c0066666666663c18006363636b7f77630066663c183c6666006666663c181818007e060c1830607e003c666e7666663c001818381818187e003c66060c30607e003c66061c06663c00060e1e667f0606007e607c0606663c003c66607c66663c007e660c18181818003c66663c66663c003c66663e06663c00000000000018180018181818000018003c66060c18001800', row = (k, r) => parseInt(G.slice(k * 16 + r * 2, k * 16 + r * 2 + 2), 16);
const face = () => { const N = 16, H = 24, cv = document.createElement('canvas'); cv.width = N; cv.height = H; const c = cv.getContext('2d'), t = new T.CanvasTexture(cv); let last = -1; t.magFilter = T.NearestFilter; t.colorSpace = T.SRGBColorSpace; const put = (k) => { if (k === last) return; last = k; const im = c.createImageData(N, H); for (let y = 0; y < H; y++) for (let x = 0; x < N; x++) { const gx = x - 4, gy = y - 4, on = gx >= 0 && gx < 8 && gy >= 0 && gy < 16 && (row(k, gy >> 1) >> (7 - gx)) & 1; im.data.set(on ? [245, 241, 230, 255] : [22, 24, 26, 255], (y * N + x) * 4); } c.putImageData(im, 0, 0); t.needsUpdate = true; }; put(0); return [t, put]; };
export default {
  make: {
    step4(q, g, { M, mat, box, cyl, pin }) {
      const card = M(0x16181a, 0.7), al = M(0xb9c2c8, 0.4, 0.5), wood = M(0xcaa06a, 0.8), P = []; X4.forEach((x, i) => {
        for (const s of [-1, 1]) box(g, wood, 2.5, 92, 78, x + s * 29.5, 46, -6); const drum = new T.Group(); drum.position.set(x, 46, 0); g.add(drum); const ax = cyl(drum, al, 16, 46, 0, 0, 0); ax.rotation.z = Math.PI / 2; for (let k = 0; k < 40; k++) { const a = (k / 40) * 2 * Math.PI, f = box(drum, card, 50, 0.7, 14, 0, Math.sin(a) * 24, Math.cos(a) * 24); f.rotation.x = -a; }
        const [t, put] = face(), up = new T.Mesh(new T.PlaneGeometry(52, 76), new T.MeshBasicMaterial({ map: t })); up.position.set(x, 46, 33); g.add(up); box(g, card, 52.4, 76.4, 1, x, 46, 32.2); box(g, mat.dark, 54, 0.8, 0.8, x, 46, 33.6); const m = cyl(g, al, 14, 18, x - 16, 46, -34); m.rotation.x = Math.PI / 2; box(g, M(0x2f7fd0, 0.5), 15, 6, 17, x - 16, 60, -34); P.push([put, drum]);
        box(g, mat.green, 32, 1.6, 35, x, 8, -76); box(g, mat.chip, 7, 3.4, 20, x, 10.4, -72); box(g, mat.plastic, 6, 7, 14, x + 11, 12, -66); for (let k = 0; k < 4; k++) { box(g, M(0xd9443b, 0.4), 2, 2, 2, x - 11, 9.8, -86 + k * 4); cyl(g, mat.gold, 0.5, 7, x - 6 + k * 2.54, 12, -90); pin(`${i + 1} IN${k + 1}`, x - 6 + k * 2.54, 16, -90); } for (const [e, k] of [['−', 0], ['+', 1]]) { cyl(g, mat.gold, 0.5, 7, x + 8 + k * 2.54, 12, -90); pin(`${i + 1} ${e}`, x + 8 + k * 2.54, 16, -90); }
      }); g.userData.pose = (v) => P.forEach(([put, d], i) => { put(v[i]); d.rotation.x = (v[i] / 40) * 2 * Math.PI; }); g.userData.pose([6, 12, 1, 16]);
    },
    hall4(q, g, { mat, box, cyl, pin }) { X4.forEach((x, i) => { box(g, mat.chip, 4, 3, 1.6, x + 24, 10, 0); ['VDD', 'GND', 'OUT'].forEach((n, k) => { cyl(g, mat.steel, 0.25, 9, x + 22.7 + k * 1.27, 4, 0); pin(`${i + 1} ${n}`, x + 22.7 + k * 1.27, 0, 0); }); }); },
    mag4(q, g, { mat, cyl }) { X4.forEach((x) => { const m = cyl(g, mat.steel, 2.5, 1.5, x + 24, 14, 4); m.rotation.x = Math.PI / 2; }); },
  },
  layout(b, m, has) {
    const u = m === 'apart' ? 1 : 0, built = m !== 'bench', S = built ? [-14, F, -146] : [-24, F, 96], t = S[1] + (has('breadboard') || has('board2') ? 9 : 0), X = (i) => S[0] - 79 + i * 2.54;
    return { board2: S, breadboard: S, brain: [X(14), t + 4.2 + u * 22, S[2]], keys: [X(46), t + u * 14, S[2]], motors: built ? [0, F + u * 6, 0] : [0, F, -20], halls: built ? [0, F + 26 + u * 40, 22] : [0, F, 58], magnets: built ? [0, F + 26 + u * 62, 20] : [0, F, 70], jack: [[built ? 110 : 96, F, built ? -146 : 96], spin(Math.PI)], plug: built ? null : [[150, F, 40], spin(Math.PI)] };
  },
  views: { bench: { front: [40, 200, 330, 4, 26, 14], top: [10, 400, 10, 6, 0, 10], close: [90, 110, 190, 20, 30, 20] }, built: { use: [70, 110, 300, 0, 40, -20], front: [0, 60, 320, 0, 42, 0], top: [10, 420, -40, 0, 0, -50], close: [-150, 150, -290, 0, 20, -90] } },
  lift: (i) => 5 + (i % 6) * 1.6, apart: 1.25,
};
