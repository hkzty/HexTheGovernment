// The 3D bench. One unit is one millimetre. Parts are our own simple models at datasheet size.
import * as T from './three.bundle.js?v=09814335';
const M = (c, r = 0.6, m = 0) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
const mat = { green: M(0x1f7a46, 0.55), dark: M(0x16191d, 0.5), blue: M(0x1d4fa8, 0.5), purple: M(0x56307d, 0.5), red: M(0xb3261e, 0.5), chip: M(0x0d0f11, 0.35), steel: M(0xc9ced3, 0.3, 0.85), gold: M(0xe0b04a, 0.35, 0.8), plastic: M(0x111315, 0.75), white: M(0xf2f2ee, 0.6), pouch: M(0xb8c0c6, 0.35, 0.5), rubber: M(0x15171a, 0.85), glass: M(0x05070a, 0.15) };
const WIRE = (n) => (/GND|^(Gnd|-)|-$/.test(n) ? 0x1b1d20 : /VCC|Vcc|3V3|VBUS|VSYS|VM|VIN|VOUT|\+/.test(n) ? 0xd43a2f : /SDA/.test(n) ? 0x2f7de0 : /SCL/.test(n) ? 0xf0c02b : 0x35a66b);
const box = (g, m, l, h, w, x = 0, y = 0, z = 0) => { const a = new T.Mesh(new T.BoxGeometry(l, h, w), m); a.position.set(x, y, z); a.castShadow = a.receiveShadow = true; g.add(a); return a; };
const cyl = (g, m, r, h, x, y, z, axis = 'y', r2 = r) => { const a = new T.Mesh(new T.CylinderGeometry(r2, r, h, 20), m); a.position.set(x, y, z); if (axis === 'x') a.rotation.z = -Math.PI / 2; if (axis === 'z') a.rotation.x = Math.PI / 2; a.castShadow = true; g.add(a); return a; };
const picoPin = (pin) => (pin <= 20 ? [-24.13 + (pin - 1) * 2.54, 8.89] : [24.13 - (pin - 21) * 2.54, -8.89]);

const KEYROW = [['LEFT', -72, 0x2f7de0], ['UP', -58, 0xf2f2ee], ['DOWN', -44, 0x35a66b], ['RIGHT', -30, 0xd43a2f], ['SOUND', 30, 0xf2f2ee], ['START', 44, 0x35a66b], ['B', 58, 0x2f7de0], ['A', 72, 0xd43a2f]];
export function makePart(q, pico, oledTex, lcdTex) {
  const g = new T.Group(), pins = {}; const pin = (n, x, y, z) => (pins[n] = new T.Vector3(x, y, z)); const [l, w, h] = q.mm;
  const row = (names, y, z, x0 = -(names.length - 1) * 1.27) => names.forEach((n, i) => { const x = x0 + i * 2.54; pin(n, x, y + 1.2, z); cyl(g, mat.gold, 0.4, 7, x, y + 1.5, z); });
  if (q.id === 'pico') {
    box(g, mat.green, 51, 1, 21); box(g, mat.chip, 7, 1, 7, 2, 1); box(g, mat.steel, 6, 2.6, 8, -23.4, 1.8); box(g, mat.white, 3.5, 1.4, 3, -11, 1.1, 4); box(g, mat.chip, 5, 1, 4, 12, 1, -2);
    for (const s of [1, -1]) box(g, mat.plastic, 50.8, 2.5, 2.4, 0, -1.75, s * 8.89);
    pico.forEach((p) => { const [x, z] = picoPin(p.pin); cyl(g, mat.gold, 0.75, 1.3, x, 0.3, z); cyl(g, mat.gold, 0.32, 6, x, -5.5, z); pin(p.n + (/GND/.test(p.n) ? '#' + p.pin : ''), x, 1.1, z); });
  } else if (q.stack) {
    const wrong = q.band[0] !== 902; box(g, wrong ? mat.purple : mat.dark, 52, 1.6, 21); box(g, mat.steel, 14, 2.6, 13, 6, -2.1); for (const s of [1, -1]) box(g, mat.plastic, 50.8, 8.5, 2.5, 0, 5, s * 8.89);
    box(g, mat.white, 4.5, 3, 5, 23, 2.3, 4); box(g, mat.gold, 3, 1.4, 3, 23.5, 1.4, -4); box(g, mat.chip, 3, 1.2, 3, -9, 1.4);
    pico.forEach((p) => { const [x, z] = picoPin(p.pin); pin(p.n + (/GND/.test(p.n) ? '#' + p.pin : ''), x, 9.4, z); cyl(g, mat.gold, 0.5, 0.4, x, 9.2, z); });
    g.userData.rf = new T.Vector3(24, 2.2, -4); g.userData.bat = new T.Vector3(25, 2.4, 4);
  } else if (q.kind === 'screen' && q.px) {
    const [W, H] = q.px[0] === 240 ? [28, 32.7] : [28, 35]; box(g, mat.blue, l, 1.4, w); box(g, mat.glass, W + 2, 2, H + 3, 0, 1.6, 1.6); const s = new T.Mesh(new T.PlaneGeometry(W, H), new T.MeshBasicMaterial(q.px[0] === 240 ? { map: lcdTex, toneMapped: false } : { color: 0x05070a })); s.rotation.x = -Math.PI / 2; s.position.set(0, 2.66, 1.6); g.add(s); box(g, mat.white, 12.5, 3, 3.4, 0, -2, -w / 2 + 2); q.pins.forEach(([n], i) => { const x = (i - 3.5) * 2.54; box(g, mat.gold, 0.8, 0.8, 1.6, x, 0.6, -w / 2 - 0.4); pin(n, x, 0.8, -w / 2 - 0.8); });
  } else if (q.kind === 'keys' && q.need === 2) {
    g.userData.caps = {}; KEYROW.forEach(([n, x, col]) => { box(g, mat.chip, 12, 3.6, 12, x, 2.4, 0); box(g, mat.steel, 11.4, 0.3, 11.4, x, 4.3, 0); const k = new T.Group(); cyl(k, mat.plastic, 3.4, 3, x, 5.6, 0); cyl(k, M(col, 0.45), 5.6, 3.4, x, 8, 0); g.add(k); g.userData.caps[n.toLowerCase()] = k; for (const [s, z] of [['', 6.3], [' (other side)', -6.3]]) { for (const u of [-1, 1]) cyl(g, mat.steel, 0.4, 3, x + u * 2.5, 0.6, z); pin(n + s, x + 2.5, 1.6, z); } });
  } else if (q.kind === 'buzzer') { cyl(g, mat.plastic, 5.5, 9, 0, 5.2, 0); cyl(g, mat.chip, 1.2, 0.3, 0, 9.8, 0); if (q.active) cyl(g, mat.white, 3.4, 0.15, 0, 9.75, 0); for (const [n, x] of [['+', -3.81], ['-', 3.81]]) { cyl(g, mat.steel, 0.35, 3, x, 0.6, 0); pin(n, x, 1.2, 6); cyl(g, mat.steel, 0.3, 6, x, 0.9, 3, 'z'); } }
  else if (q.kind === 'board2') { box(g, mat.white, l, h, w, 0, h / 2); box(g, M(0xd8d8d2, 0.8), l, 0.4, 3, 0, h, 0); for (const z of [-1, 1]) { box(g, mat.red, l - 6, 0.3, 0.6, 0, h, z * 25.4); box(g, M(0x2f6fd0), l - 6, 0.3, 0.6, 0, h, z * 18.6); } const dot = new T.InstancedMesh(new T.BoxGeometry(1, 0.2, 1), mat.chip, 830), m4 = new T.Matrix4(); let i = 0; for (let c = 0; c < 63; c++) for (const z of [-14, -11.4, -8.9, -6.35, -3.8, 3.8, 6.35, 8.9, 11.4, 14]) dot.setMatrixAt(i++, m4.makeTranslation(-78.74 + c * 2.54, h + 0.05, z)); for (let c = 0; c < 50; c++) for (const z of [-23.4, -20.8, 20.8, 23.4]) dot.setMatrixAt(i++, m4.makeTranslation(-76 + c * 3.1, h + 0.05, z)); g.add(dot); }
  else if (q.kind === 'screen') {
    box(g, mat.blue, 27, 1.4, 27); box(g, mat.glass, 26.5, 1.6, 18, 0, 1.4, 1.5); const s = new T.Mesh(new T.PlaneGeometry(22, 11), new T.MeshBasicMaterial({ map: oledTex, toneMapped: false })); s.rotation.x = -Math.PI / 2; s.position.set(0, 2.3, 1); g.add(s); row(q.pins.map((p) => p[0]), 1, -11.5);
  } else if (q.kind === 'button') { cyl(g, mat.plastic, 9, 3, 0, 15, 0); cyl(g, mat.red, 5, 4, 0, 18, 0); cyl(g, mat.steel, 6, 16, 0, 6, 0); [['A', -2.5], ['B', 2.5]].forEach(([n, x]) => { box(g, mat.gold, 1, 5, 0.6, x, -4, 0); pin(n, x, -5.5, 0); }); g.userData.lift = 7; }
  else if (q.kind === 'gps') { box(g, mat.red, 35, 1.4, 26); box(g, mat.steel, 16, 2.4, 12, -4, 1.9, 2); box(g, mat.white, 14, 4, 14, 9, 2.7, 2); row(q.pins.map((p) => p[0]), 1, -10.5); }
  else if (q.kind === 'sensor') { box(g, mat.red, 26, 1.4, 26); box(g, mat.steel, 2.5, 1, 2.5, 0, 1.2); row(q.pins.map((p) => p[0]), 1, -10.5); }
  else if (q.kind === 'chassis') {
    const ac = new T.MeshStandardMaterial({ color: 0xe9c46a, roughness: 0.25, transparent: true, opacity: 0.55 }), yl = M(0xf2b705, 0.5); box(g, ac, 220, 3, 94, 0, 51, 0); g.userData.wheels = {};
    for (const [k, z] of [['L', -1], ['R', 1]]) { box(g, yl, 64, 22, 18, 22, 35, z * 33); cyl(g, mat.steel, 10, 20, -20, 35, z * 33, 'x'); const wh = new T.Group(); wh.position.set(45, 35, z * 60); cyl(wh, mat.rubber, 35, 26, 0, 0, 0, 'z'); cyl(wh, yl, 24, 27, 0, 0, 0, 'z'); for (let i = 0; i < 3; i++) { const b = box(wh, mat.white, 42, 5, 28); b.rotation.z = (i * Math.PI) / 3; } g.add(wh); g.userData.wheels[k] = wh; pin(k + '+', -32, 41, z * 33); pin(k + '-', -32, 29, z * 33); for (const y of [41, 29]) box(g, mat.gold, 5, 1, 3, -31, y, z * 33); }
    cyl(g, mat.steel, 9, 34, -88, 33, 0); const ball = new T.Mesh(new T.SphereGeometry(10, 18, 12), mat.white); ball.position.set(-88, 10, 0); ball.castShadow = true; g.add(ball);
  } else if (q.kind === 'driver') {
    if (l > 40) { box(g, mat.red, l, 1.6, w); box(g, mat.chip, 20, 26, 14, 0, 14, -12); box(g, mat.steel, 24, 24, 4, 0, 13, -20); } else { box(g, mat.blue, l, 1.6, w); box(g, mat.chip, 6, 1.2, 5, 0, 1.4, 0); }
    const io = q.pins.map((p) => p[0]).filter((n) => !/OUT/.test(n)); row(io, 1, w / 2 - 1.6); ['AOUT1', 'AOUT2', 'BOUT1', 'BOUT2'].forEach((n, i) => { const x = -6 + i * 4 + (i > 1 ? 1 : -1); pin(n, x, 3, -w / 2 + 2); box(g, l > 40 ? mat.blue : mat.gold, 2.4, 2, 3, x, 1.6, -w / 2 + 2); });
  } else if (q.kind === 'regulator') { box(g, mat.dark, w, 1.4, l); box(g, mat.chip, 5, 3, 5, 0, 2, -1.5); row(q.pins.map((p) => p[0]), 1, l / 2 - 1.5); }
  else if (q.kind === 'sonar') { box(g, q.id === 'hcsr04' ? mat.blue : mat.green, 1.6, 20, 45, 0, 14); for (const z of [-13, 13]) { cyl(g, mat.steel, 8, 12, 6.5, 15, z, 'x'); cyl(g, mat.chip, 6.2, 12.4, 6.6, 15, z, 'x'); } q.pins.forEach(([n], i) => { const z = -3.81 + i * 2.54; cyl(g, mat.gold, 0.4, 8, -4, 5, z, 'x'); pin(n, -8, 5, z); }); }
  else if (q.kind === 'breadboard') { box(g, mat.white, l, h, w, 0, h / 2); box(g, M(0xd8d8d2, 0.8), l, 0.4, 3, 0, h, 0); for (const z of [-1, 1]) { box(g, mat.red, l - 6, 0.3, 0.6, 0, h, z * 25.6); box(g, M(0x2f6fd0), l - 6, 0.3, 0.6, 0, h, z * 18.6); } const dot = new T.InstancedMesh(new T.BoxGeometry(1, 0.2, 1), mat.chip, 400), m4 = new T.Matrix4(); let i = 0; for (let c = 0; c < 30; c++) for (const z of [-14, -11.4, -8.9, -6.35, -3.8, 3.8, 6.35, 8.9, 11.4, 14]) dot.setMatrixAt(i++, m4.makeTranslation(-36.8 + c * 2.54, h + 0.05, z)); for (let c = 0; c < 25; c++) for (const z of [-23.4, -20.8, 20.8, 23.4]) dot.setMatrixAt(i++, m4.makeTranslation(-34 + c * 2.8, h + 0.05, z)); g.add(dot); }
  else if (q.kind === 'nfc') {
    const spi = q.bus === 'spi', pc = spi ? mat.blue : mat.dark, x0 = -l / 2 + 4; box(g, pc, l, 1.4, w, 0, 0.7); const s = Math.min(l - 14, w) - 3, cx = l / 2 - s / 2 - 1.5; for (let i = 0; i < 3; i++) { const a = s - i * 2.6; for (const d of [-1, 1]) { box(g, mat.gold, a, 0.15, 0.7, cx, 1.45, (d * a) / 2); box(g, mat.gold, 0.7, 0.15, a, cx + (d * a) / 2, 1.45, 0); } } box(g, mat.chip, 5, 1, 5, x0 + 5.5, 1.9, w / 2 - 6);
    q.pins.forEach(([n], i) => { const z = (i - (q.pins.length - 1) / 2) * 2.54; if (spi) cyl(g, mat.gold, 0.4, 7, x0 - 2, 2.4, z); pin(n, x0 - 2, spi ? 4.5 : 3, z); }); if (!spi) box(g, mat.white, 4, 3, 11, x0 - 1, 2.6);
  } else if (q.kind === 'ir') { box(g, mat.plastic, 5.8, 6.8, 3.4, 0, 6.5, 0); const d = new T.Mesh(new T.SphereGeometry(2.5, 18, 12), mat.chip); d.position.set(0, 7, 1.7); d.castShadow = true; g.add(d); q.pins.forEach(([n], i) => { const x = (i - 1) * 2.54; cyl(g, mat.steel, 0.3, 5, x, 1.5, 0); pin(n, x, 1.4, 0); }); }
  else if (q.kind === 'keys') { [['NEXT', -3.81, mat.white], ['OK', 3.81, mat.red]].forEach(([n, x, m]) => { box(g, mat.chip, 6, 3.4, 6, x, 2.6, 0); box(g, mat.steel, 5.6, 0.3, 5.6, x, 4.4, 0); cyl(g, m, 1.9, 3.2, x, 5.9, 0); for (const [s, z] of [['', 3.81], [' (other side)', -3.81]]) { for (const u of [-1, 1]) cyl(g, mat.steel, 0.35, 3, x + u * 2.54, 0.8, z); pin(n + s, x + 2.54, 1.6, z); } }); }
  else if (q.kind === 'divider') { [['47k', -12, [0xf2c500, 0x7a3fa0, 0xe07b1f]], ['10k', 12, [0x7a4a21, 0x16191d, 0xe07b1f]]].forEach(([n, x, c]) => { cyl(g, M(0x7fb6d6, 0.6), 1.2, 6.2, x, 3, 0, 'x'); c.forEach((k, i) => cyl(g, M(k, 0.6), 1.26, 0.7, x - 1.9 + i * 1.3, 3, 0, 'x')); for (const s of [-1, 1]) { cyl(g, mat.steel, 0.3, 3.4, x + s * 4.4, 3, 0, 'x'); cyl(g, mat.steel, 0.3, 3, x + s * 6, 1.6, 0); } pin(n, x - 6, 2.2, 0); pin(n + ' (other end)', x + 6, 2.2, 0); }); }
  else if (q.kind === 'probe') { [['Red', -8, mat.red], ['Black', 8, mat.rubber]].forEach(([n, z, m]) => { cyl(g, m, 2.6, 24, 4, 3, z, 'x', 1.8); for (const s of [-1, 1]) { const j = box(g, mat.steel, 12, 0.8, 2.6, 21, 3 + s * 1.3, z); j.rotation.z = s * 0.12; } cyl(g, m, 0.9, 10, -12, 3, z, 'x'); pin(n, -17, 3, z); }); }
  else if (q.kind === 'tag') { cyl(g, mat.white, 12.5, 0.6, 0, 0.6, 0); for (const r of [10.5, 9.2, 7.9]) { const t = new T.Mesh(new T.CylinderGeometry(r, r, 0.1, 32), M(r === 9.2 ? 0xf2f2ee : 0xc98a2b, 0.4, 0.4)); t.position.y = 0.95 + (10.5 - r) * 0.02; g.add(t); } cyl(g, mat.white, 6.8, 0.12, 0, 1.03, 0); }
  else if (q.pack?.cells) { box(g, mat.plastic, l, h, w, 0, h / 2); box(g, mat.chip, l - 4, 0.4, w - 4, 0, h, 0); box(g, mat.white, 7, 1.4, 3.4, l / 2 - 9, h + 0.6, w / 2 - 6); for (let i = 0; i < 3; i++) box(g, M(i % 2 ? 0x3a4048 : 0x2b3036, 0.7), l - 12, 0.5, 9, -1, h + 0.2, (i - 1) * 10.5); pin('+', l / 2, h * 0.4, 3); pin('-', l / 2, h * 0.4, -3); }
  else if (q.pack) { box(g, mat.plastic, l, 3, w, 0, 1.5); for (const x of [-1, 1]) box(g, mat.plastic, 2, 13, w, x * (l / 2 - 1), 7); for (let i = 0; i < 4; i++) { const z = -23.2 + i * 15.5, d = i % 2 ? 1 : -1; cyl(g, q.pack.v > 6 ? M(0x222831, 0.4, 0.4) : M(0xf4f6f7, 0.4), 7, 34, -d * 7, 10, z, 'x'); cyl(g, q.pack.v > 6 ? M(0xc98a2b, 0.3, 0.7) : M(0x1d6fd1, 0.4), 7, 15, d * 17.5, 10, z, 'x'); cyl(g, mat.steel, 2.6, 2, d * 26, 10, z, 'x'); } pin('+', l / 2, 6, 6); pin('-', l / 2, 6, -6); }
  else if (q.kind === 'battery') { box(g, mat.pouch, l, h, w, 0, h / 2 - 0.7); box(g, M(0xe7a33a, 0.6), 4, h * 0.7, w * 0.8, l / 2 - 1.5, h / 2 - 0.7); pin('+', l / 2, h / 2, 2); pin('-', l / 2, h / 2, -2); }
  else if (q.kind === 'antenna' && q.rf === 'IPEX') { box(g, mat.gold, 40, 0.5, 8); g.userData.rf = new T.Vector3(-20, 0.6, 0); }
  else if (q.kind === 'antenna') { cyl(g, mat.gold, 3.2, 9, -l / 2 + 4, 4, 0, 'x'); cyl(g, mat.rubber, 5, 16, -l / 2 + 15, 4, 0, 'x'); cyl(g, mat.rubber, 4.4, l - 24, 11, 4, 0, 'x', 3); if (q.band && q.band[0] < 800) cyl(g, mat.red, 4.7, 4, -l / 2 + 30, 4, 0, 'x'); g.userData.rf = new T.Vector3(-l / 2, 4, 0); }
  else if (q.kind === 'ready') { box(g, mat.dark, 21, 1.2, 17.8, 0, 6); box(g, mat.steel, 10, 2, 10, 0, 7.5); box(g, mat.green, 21, 1.2, 17.8); box(g, mat.steel, 8, 3, 9, -8.5, 2); for (const s of [1, -1]) box(g, mat.plastic, 17, 5, 2, 0, 3, s * 7.6); g.userData.rf = new T.Vector3(9, 7.4, -4); g.userData.bat = new T.Vector3(8, 0, 3); }
  g.userData.pins = pins; return g;
}
export class Bench {
  constructor(canvas, pico, cat) {
    this.cv = canvas; this.pico = pico; this.cat = cat; this.mode = 'bench'; this.obj = {}; this.sel = null; this.onPin = this.onPart = () => {};
    const r = (this.r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true })); r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
    const s = (this.s = new T.Scene()); this.cam = new T.PerspectiveCamera(36, 1, 5, 3000); this.cam.position.set(-60, 170, 175);
    s.add(new T.HemisphereLight(0xffffff, 0x2b5560, 1.7)); const d = new T.DirectionalLight(0xffffff, 2.4); d.position.set(-70, 180, 90); d.castShadow = true; d.shadow.mapSize.set(1024, 1024); Object.assign(d.shadow.camera, { left: -160, right: 160, top: 160, bottom: -160, near: 20, far: 500 }); s.add(d);
    const floor = new T.Mesh(new T.PlaneGeometry(900, 900), new T.MeshStandardMaterial({ color: 0x1b6f86, roughness: 0.95 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -8; floor.receiveShadow = true; floor.scale.setScalar(8); s.add(floor);
    const grid = new T.GridHelper(900, 90, 0x6fb3c4, 0x3a879b); grid.position.y = -7.9; s.add(grid);
    this.rig = new T.Group(); s.add(this.rig); this.root = new T.Group(); this.wires = new T.Group(); this.marks = new T.Group(); this.rig.add(this.root, this.wires, this.marks); this.sun = d; this.floor = floor; this.grid = grid;
    this.oc = document.createElement('canvas'); this.oc.width = 128; this.oc.height = 64; this.tex = new T.CanvasTexture(this.oc); this.tex.magFilter = T.NearestFilter; this.tex.colorSpace = T.SRGBColorSpace; this.oled(null); this.lc = document.createElement('canvas'); this.lc.width = 240; this.lc.height = 280; this.lcdTex = new T.CanvasTexture(this.lc); this.lcdTex.colorSpace = T.SRGBColorSpace; this.lcdTex.generateMipmaps = false; this.lcdTex.minFilter = T.LinearFilter; this.lcd(null);
    const c = (this.c = new T.OrbitControls(this.cam, canvas)); c.enableDamping = !matchMedia('(prefers-reduced-motion:reduce)').matches; c.maxPolarAngle = 1.5; c.minDistance = 45; c.maxDistance = 700; c.target.set(8, 0, -4); c.addEventListener('change', () => (this.dirty = true));
    let down; canvas.addEventListener('pointerdown', (e) => (down = [e.clientX, e.clientY])); canvas.addEventListener('pointerup', (e) => { if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 7) this.tap(e); });
    this.ro = new ResizeObserver(() => this.size()); this.ro.observe(canvas.parentElement); this.size(); const loop = () => { this.raf = requestAnimationFrame(loop); this.c.update(); if (this.move) this.tween(); if (this.dirty) { this.dirty = false; this.r.render(this.s, this.cam); } }; loop();
  }
  size() { const { clientWidth: w, clientHeight: h } = this.cv.parentElement; if (!w || !h) return; this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.fov = Math.max(36, (Math.atan(0.445 / (w / h)) * 360) / Math.PI); this.cam.updateProjectionMatrix(); this.dirty = true; }
  oled(o) {
    const x = this.oc.getContext('2d'), im = x.createImageData(128, 64); for (let i = 0; i < 8192; i++) { const on = o && o.on && ((o.ram[(i >> 10) * 128 + (i & 127)] >> ((i >> 7) & 7)) & 1) !== +!!o.inv; im.data.set(on ? [190, 232, 255, 255] : [4, 8, 14, 255], i * 4); } x.putImageData(im, 0, 0); this.tex.needsUpdate = true; this.dirty = true;
  }
  /** The colour screen's picture, straight from the simulated chip. */
  lcd(px) { const x = this.lc.getContext('2d'); if (px) x.putImageData(new ImageData(px, 240, 280), 0, 0); else { x.fillStyle = '#05070a'; x.fillRect(0, 0, 240, 280); } this.lcdTex.needsUpdate = true; this.dirty = true; }
  press(k, d) { const c = this.part('keys')?.userData.caps?.[k]; if (c) { c.position.y = d ? -1.6 : 0; this.dirty = true; } }
  layout(b, packed) {
    if (b.type === 'robot') return this.layoutRobot(b);
    if (b.type === 'pocket') return this.layoutPocket(b);
    if (b.type === 'console') return this.layoutConsole(b);
    const at = {}, cat = this.cat, has = (id) => b.parts.find((p) => p.id === id), radio = b.parts.find((p) => cat[p.id].stack), pico = has('pico'); const y0 = -6.4; let n = 0; const free = [[-48, 44], [-48, -44], [62, 44], [62, -44]];
    const boxed = this.mode === 'box' && packed?.ok;
    for (const p of b.parts) {
      const q = cat[p.id]; let a = null;
      if (q.id === 'pico') a = radio && b.stack ? [0, (this.mode === 'apart' ? 30 : 13) + y0, 0] : [0, y0 + 8, radio ? 34 : 0]; else if (q.stack) a = [0, y0, 0]; else if (q.kind === 'ready') a = [0, y0, 0];
      else if (q.kind === 'screen') a = [-10, y0, b.stack || !radio ? 42 : 66]; else if (q.kind === 'button') a = [34, y0 + 6, b.stack || !radio ? 38 : 62]; else if (q.kind === 'battery') a = [10, y0, -34]; else if (q.kind === 'antenna') a = [q.mm[0] > 100 ? 10 : 58, y0 + 1, q.mm[0] > 100 ? -68 : 0]; else if (['gps', 'sensor'].includes(q.kind)) a = [free[n][0], y0, free[n++][1]];
      if (!a) continue; at[p.uid] = { p: new T.Vector3(...a), q: new T.Quaternion() };
    }
    if (boxed) {
      const [X, Y, Z] = packed.inner, o = [-X / 2, -7, -Z / 2];
      for (const f of packed.put) { const q = cat[b.parts.find((p) => p.uid === f.uid).id], st = q.stack && b.stack && pico, d = [q.mm[0], st ? 21 : q.mm[2], q.mm[1]], w = [f.dx, f.dy, f.dz], used = [], ax = d.map((v) => { const i = w.findIndex((u, j) => !used.includes(j) && Math.abs(u - v) < 0.01); used.push(i); return i; });
        const e = ax.map((i) => new T.Vector3(i === 0 ? 1 : 0, i === 1 ? 1 : 0, i === 2 ? 1 : 0)); const m = new T.Matrix4().makeBasis(...e); if (m.determinant() < 0) m.makeBasis(e[0].negate(), e[1], e[2]); const r = new T.Quaternion().setFromRotationMatrix(m), c = new T.Vector3(o[0] + f.x + f.dx / 2, o[1] + f.y + f.dy / 2, o[2] + f.z + f.dz / 2);
        const mid = st ? 7 : q.kind === 'button' ? 6 : q.kind === 'battery' ? q.mm[2] / 2 - 0.7 : q.kind === 'ready' ? 4 : q.mm[2] / 2 - 1; const pos = c.clone().sub(new T.Vector3(0, mid, 0).applyQuaternion(r)); at[f.uid] = { p: pos, q: r }; if (st) at[pico.uid] = { p: pos.clone().add(new T.Vector3(0, 13, 0).applyQuaternion(r)), q: r }; }
      const an = b.parts.find((p) => cat[p.id].outside); if (an) at[an.uid] = { p: new T.Vector3(X / 2 + 9, cat[an.id].mm[0] / 2 + 8, 0), q: new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), Math.PI / 2) };
    }
    return at;
  }
  layoutRobot(b) {
    const at = {}, cat = this.cat, m = this.mode, y0 = -6.4, up = { bench: 0, apart: 1, box: 0, drive: 0 }[m], T0 = y0 - 1.6; // T0: the kit's own floor
    // spots: on the bench, then built on the base
    const has = (k) => b.parts.some((p) => cat[p.id].kind === k), kit = has('chassis') && m !== 'bench', bb = has('breadboard'), deck = kit ? T0 + 52.5 : T0, B = kit ? [20, deck + up * 42, 0] : [-14, y0 - 0.7, 58], top = bb ? 9 : 0, big = b.parts.some((p) => cat[p.id].kind === 'driver' && cat[p.id].mm[0] > 40);
    const spot = { chassis: kit ? [0, T0, 0] : [4, T0, -78], breadboard: B, brain: [B[0] - 12, B[1] + top + 4.2 + up * 34, B[2]], driver: big ? (kit ? [B[0] + 30, B[1] + top + 14 + up * 34, B[2] - 6] : [74, y0, 26]) : [B[0] + 27, B[1] + top + 3.2 + up * 34, B[2] - 12], regulator: [B[0] + 28, B[1] + top + 3.2 + up * 34, B[2] + 11], sonar: kit ? [104 + up * 40, deck, 0] : [92, y0, 82], battery: kit ? [-66 - up * 30, deck + up * 30, 0] : [-108, y0, 58] };
    for (const p of b.parts) { const a = spot[cat[p.id].kind]; if (a) at[p.uid] = { p: new T.Vector3(...a), q: new T.Quaternion() }; } return at;
  }
  layoutPocket(b) {
    const at = {}, cat = this.cat, m = this.mode, y0 = -6.4, F = y0 - 1.6, bb = b.parts.some((p) => cat[p.id].kind === 'breadboard'), up = m === 'apart' ? 1 : 0, built = m !== 'bench'; // built: a flat handheld, reader left, screen in the middle, buttons right
    const B = built ? [46, F + 6 + up * 8, 0] : [-4, F, 6], t = B[1] + (bb ? 9 : 0) + up * 34, X = (i) => B[0] - 36.8 + i * 2.54, deck = F + 20;
    const spot = { breadboard: B, brain: [X(9.5), t + 4.2, B[2]], keys: [X(22.5), t, B[2]], ir: [X(28), t, B[2] + 12], divider: [X(8.5), t, B[2] - 17.5], screen: built ? [-15, deck + up * 40, 0] : [-52, y0, -52], nfc: built ? [-59, deck + up * 40, 0] : [16, F, -58], battery: built ? [-40, F - up * 2, 0] : [-4, F, 72], probe: built ? [118, B[1] + 8, 0] : [78, F, 10], tag: built ? [-59, F, 58] : [66, F, -58] };
    for (const p of b.parts) { const a = spot[cat[p.id].kind]; if (a) at[p.uid] = { p: new T.Vector3(...a), q: new T.Quaternion() }; } return at;
  }
  layoutConsole(b) {
    const at = {}, cat = this.cat, m = this.mode, F = -8, up = m === 'apart' ? 1 : 0, built = m !== 'bench', has = (k) => b.parts.some((p) => cat[p.id].kind === k); // built: screen in the middle over the Pico, buttons along the front
    const S = built ? [0, F + 4, -27] : [-46, F, -36], K = built ? [0, F + 4, 34] : [0, F, 40], t = S[1] + (has('breadboard') ? 9 : 0) + up * 24, X = (i) => S[0] - 36.8 + i * 2.54, turn = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), Math.PI / 2);
    const spot = { breadboard: S, board2: K, brain: [X(9.5), t + 4.2, S[2]], buzzer: [X(26), t, S[2] - 8], keys: [K[0], K[1] + (has('board2') ? 8.5 : 0) + up * 24, K[2]], screen: built ? [0, F + 33 + up * 46, S[2]] : [30, F + 4, -36], battery: built ? [66, F + 3, -27] : [80, F, -38] };
    for (const p of b.parts) { const k = cat[p.id].kind, a = spot[k]; if (a) at[p.uid] = { p: new T.Vector3(...a), q: k === 'battery' ? turn.clone() : new T.Quaternion() }; } return at;
  }
  /** Shows whatever is being held over the reader, at its real distance. */
  hover(id, d = 0) {
    if (this.held) { this.root.remove(this.held); this.held = null; } const own = this.part('tag'); if (own) own.visible = !(id && /^(link|note|empty)$/.test(id)); this.dirty = true; const r = this.part('nfc'); if (!id || !r) return; let g; if (id === 'door' || id === 'bank') { g = new T.Group(); box(g, id === 'bank' ? M(0x2458a6, 0.4) : M(0xd9dde0, 0.5), 85.6, 0.8, 54); if (id === 'bank') box(g, mat.gold, 11, 0.3, 9, -26, 0.5, -2); else box(g, M(0x7d878c, 0.5), 50, 0.2, 5, 0, 0.5, 12); } else g = makePart({ kind: 'tag', mm: [25, 25, 1] }, this.pico, this.tex);
    const p = this.goal?.find((x) => x.g === r)?.p || r.position; g.position.set(p.x + (g.isGroup && /^(door|bank)$/.test(id) ? -20 : 6), p.y + 3 + d, p.z); this.held = g; this.root.add(g);
  }
  flash() { const g = this.part('ir'); if (!g) return; const m = new T.Mesh(new T.SphereGeometry(4.5, 14, 10), new T.MeshBasicMaterial({ color: 0xff5a4a, transparent: true, opacity: 0.75 })); m.position.set(0, 7, 2); g.add(m); this.dirty = true; setTimeout(() => { g.remove(m); this.dirty = true; }, 260); }
  /** The room for the drive view. Everything is in millimetres here, metres in the simulator. */
  room(rm) {
    if (this.rm) { this.s.remove(this.rm); this.rm = null; } if (rm) { const g = new T.Group(), W = rm.w * 1000, H = rm.h * 1000, wall = M(0xe8eef0, 0.9), wood = M(0xc77d3a, 0.8); const fl = new T.Mesh(new T.PlaneGeometry(W, H), M(0x2a8199, 0.95)); fl.rotation.x = -Math.PI / 2; fl.position.y = -7.8; fl.receiveShadow = true; g.add(fl);
      for (const [l, w, x, z] of [[W + 40, 20, 0, -H / 2 - 10], [W + 40, 20, 0, H / 2 + 10], [20, H, -W / 2 - 10, 0], [20, H, W / 2 + 10, 0]]) box(g, wall, l, 90, w, x, 37, z); for (const [x, y, w, h] of rm.boxes) box(g, wood, w * 1000, 150, h * 1000, (x + w / 2) * 1000 - W / 2, 67, H / 2 - (y + h / 2) * 1000);
      const tr = (this.trail = new T.Line(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(3100 * 3), 3)), new T.LineBasicMaterial({ color: 0xffffff }))); tr.frustumCulled = false; tr.geometry.setDrawRange(0, 0); g.add(tr); const cone = new T.BufferGeometry(); cone.setAttribute('position', new T.BufferAttribute(new Float32Array([0, 0, 0, 1, 0, -0.268, 1, 0, 0.268]), 3)); this.beam = new T.Mesh(cone, new T.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: 0.35, side: T.DoubleSide, depthWrite: false })); g.add(this.beam); this.rm = g; this.rms = rm; this.s.add(g); }
    const big = !!rm, c = this.sun.shadow.camera, k = big ? 1500 : 160; Object.assign(c, { left: -k, right: k, top: k, bottom: -k, near: 20, far: big ? 5000 : 500 }); c.updateProjectionMatrix(); this.sun.position.set(-70, 180, 90).multiplyScalar(big ? 9 : 1); this.cam.far = big ? 9000 : 3000; this.cam.updateProjectionMatrix(); this.c.maxDistance = big ? 5000 : 900; this.grid.visible = !big; this.floor.scale.setScalar(8); this.follow = false; if (!big) { this.rig.position.set(0, 0, 0); this.rig.rotation.set(0, 0, 0); } this.dirty = true;
  }
  /** Path points once, then a pose per frame. */
  path(rec, cols) { if (!this.rm) return; const a = this.trail.geometry.attributes.position, n = Math.min(3100, rec.length / cols); for (let i = 0; i < n; i++) a.setXYZ(i, (rec[i * cols] - this.rms.w / 2) * 1000, -6, (this.rms.h / 2 - rec[i * cols + 1]) * 1000); a.needsUpdate = true; }
  pose(x, y, th, wl, wr, seen, n, led) {
    if (!this.rm) return; const X = (x - this.rms.w / 2) * 1000, Z = (this.rms.h / 2 - y) * 1000, c = Math.cos(th), s = Math.sin(th), ox = this.rig.position.x, oz = this.rig.position.z; this.rig.position.set(X - 45 * c, 0, Z + 45 * s); this.rig.rotation.y = th; const k = Object.values(this.obj).find((g) => g.userData.wheels); if (k) { k.userData.wheels.L.rotation.z = -wl; k.userData.wheels.R.rotation.z = -wr; }
    this.trail.geometry.setDrawRange(0, n); this.beam.visible = seen > 0; this.beam.position.set(X + 65 * c, 70, Z - 65 * s); this.beam.rotation.y = th; this.beam.scale.set(Math.max(1, seen * 10), 1, Math.max(1, seen * 10)); if (this.follow) { const dx = this.rig.position.x - ox, dz = this.rig.position.z - oz; this.cam.position.x += dx; this.cam.position.z += dz; this.c.target.x += dx; this.c.target.z += dz; } const pc = this.part('pico'); if (pc) { pc.userData.led ??= (() => { const m = new T.Mesh(new T.SphereGeometry(4, 10, 8), new T.MeshBasicMaterial({ color: 0x7dff8a })); m.position.set(-20, 3, -6); pc.add(m); return m; })(); pc.userData.led.visible = !!led; } this.dirty = true;
  }
  set(b, packed, bad = new Set()) {
    if (this.mode !== 'drive' && this.rm) this.room(null); if (b.type !== this.kind) { this.kind = b.type; this.home = 1; }
    this.b = b; const cat = this.cat, keep = new Set();
    for (const p of b.parts) { const k = p.uid + ':' + p.id; if (['wire', 'cable', 'lead', 'box', 'cells'].includes(cat[p.id].kind)) continue; keep.add(k); if (!this.obj[k]) { const g = makePart(cat[p.id], this.pico, this.tex, this.lcdTex); g.userData.uid = p.uid; g.position.y = 60; this.obj[k] = g; this.root.add(g); } }
    for (const k in this.obj) if (!keep.has(k)) { this.root.remove(this.obj[k]); delete this.obj[k]; }
    const at = this.layout(b, packed); this.goal = Object.values(this.obj).map((g) => ({ g, ...at[g.userData.uid] })).filter((x) => x.p);
    if (this.shell) { this.s.remove(this.shell); this.shell = null; }
    const bx = b.parts.find((p) => cat[p.id].kind === 'box'); if (bx && this.mode === 'box') { const [l, w, h] = cat[bx.id].mm, g = new T.Group(), m = new T.MeshStandardMaterial({ color: 0xdfe6e9, transparent: true, opacity: 0.16, depthWrite: false }); const a = new T.Mesh(new T.BoxGeometry(l, h, w), m); g.add(a, new T.LineSegments(new T.EdgesGeometry(a.geometry), new T.LineBasicMaterial({ color: 0xffffff }))); g.position.y = h / 2 - 8; this.shell = g; this.s.add(g); }
    if (b.type === 'pocket' && this.mode === 'box') { const g = new T.Group(), L = 184, H = 34, W = 60, m = new T.MeshStandardMaterial({ color: 0xdfe6e9, transparent: true, opacity: 0.13, depthWrite: false }), a = new T.Mesh(new T.BoxGeometry(L, H, W), m); g.add(a, new T.LineSegments(new T.EdgesGeometry(a.geometry), new T.LineBasicMaterial({ color: 0xffffff }))); g.position.set(4, H / 2 - 8.4, 0); this.shell = g; this.s.add(g); }
    if (b.type === 'console' && this.mode === 'box') { const g = new T.Group(), a = new T.Mesh(new T.BoxGeometry(180, 34, 126), new T.MeshStandardMaterial({ color: 0xdfe6e9, transparent: true, opacity: 0.12, depthWrite: false })); g.add(a, new T.LineSegments(new T.EdgesGeometry(a.geometry), new T.LineBasicMaterial({ color: 0xffffff }))); g.position.set(0, 8.6, 1.5); this.shell = g; this.s.add(g); }
    this.bad = bad; this.move = 1; this.dirty = true; if (this.home) { this.home = 0; this.view('front'); }
  }
  tween() {
    let far = 0; const k = matchMedia('(prefers-reduced-motion:reduce)').matches ? 1 : 0.22; for (const { g, p, q } of this.goal) { g.position.lerp(p, k); g.quaternion.slerp(q, k); far = Math.max(far, g.position.distanceTo(p)); } if (far < 0.05) { for (const { g, p, q } of this.goal) { g.position.copy(p); g.quaternion.copy(q); } this.move = 0; } this.drawWires(); this.dirty = true;
  }
  part(uid) { return Object.values(this.obj).find((g) => g.userData.uid === uid); }
  pinAt(uid, n) { const g = this.part(uid), v = g?.userData.pins[n]; if (!v) return null; g.updateMatrixWorld(); return v.clone().applyMatrix4(g.matrixWorld); }
  spot(uid, k) { const g = this.part(uid), v = g?.userData[k]; if (!v) return null; g.updateMatrixWorld(); return v.clone().applyMatrix4(g.matrixWorld); }
  drawWires() {
    const rp = this.rig.position.clone(), ry = this.rig.rotation.y; this.rig.position.set(0, 0, 0); this.rig.rotation.y = 0; this.rig.updateMatrixWorld(true); this.drawWires0(); this.rig.position.copy(rp); this.rig.rotation.y = ry; this.rig.updateMatrixWorld(true);
  }
  drawWires0() {
    const clear = (g) => { for (const o of [...g.children]) { o.geometry.dispose(); g.remove(o); } }; clear(this.wires); clear(this.marks); const b = this.b, cat = this.cat;
    const tube = (a, z, col, r = 0.65, lift = 12) => { const m = a.clone().add(z).multiplyScalar(0.5); m.y = Math.max(a.y, z.y) + lift; const t = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([a, a.clone().lerp(m, 0.35).setY(a.y + lift * 0.75), m, z.clone().lerp(m, 0.35).setY(z.y + lift * 0.75), z]), 28, r, 7), M(col, 0.5)); t.castShadow = true; this.wires.add(t); };
    const around = (a, z, col, i) => { const k = -20.5 - (i % 4) * 1.5, u = Math.max(a.y, z.y) + 1.5, t = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([a, new T.Vector3(a.x + 1, a.y + 2, a.z * 0.5 + k * 0.5), new T.Vector3(a.x + 7, a.y, k), new T.Vector3(z.x - 9, u, k), new T.Vector3(z.x - 1, u + 5, k * 0.5 + z.z * 0.5), z]), 48, 0.65, 7), M(col, 0.5)); t.castShadow = true; this.wires.add(t); }; // along the back, clear of the screen
    const over = (a, z, col, i) => { const k = -54 - (i % 4) * 1.4, t = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([a, new T.Vector3(a.x, a.y + 0.5, a.z - 3), new T.Vector3(a.x * 0.7 + z.x * 0.3, (a.y + z.y) / 2 + 3, k), new T.Vector3(z.x, z.y + 5, Math.min(z.z - 5, k + 14)), z]), 40, 0.65, 7), M(col, 0.5)); t.castShadow = true; this.wires.add(t); }; // from the screen's back edge, down behind it, to the Pico
    b.wires.forEach(([a, x, c, y], i) => { const p = this.pinAt(a, x), q = this.pinAt(c, y); if (p && q && this.kind === 'console' && this.mode === 'box' && a === 'lcd') return over(p, q, WIRE(x + y), i); if (p && q && this.kind === 'pocket' && this.mode === 'box' && ['oled', 'nfc'].includes(a)) return around(p, q, WIRE(x + y), i); if (p && q) tube(p, q, WIRE(x + y), 0.65, (this.mode === 'box' && ['pocket', 'console'].includes(this.kind)) ? 2.5 + (i % 4) * 1.2 : this.mode === 'box' || this.mode === 'drive' ? 5 + (i % 3) * 2 : 11 + (i % 4) * 2.5); });
    const f = (fn) => b.parts.find((p) => fn(cat[p.id])), rf = f((q) => q.stack || q.kind === 'ready'), an = f((q) => q.kind === 'antenna'), bat = f((q) => q.kind === 'battery'), lead = f((q) => q.kind === 'lead');
    if (rf && an && (lead || cat[an.id].rf === 'IPEX')) { const p = this.spot(rf.uid, 'rf'), q = this.spot(an.uid, 'rf'); if (p && q) tube(p, q, 0x2a2d31, 0.8, 8); }
    if (rf && bat && b.type !== 'robot') for (const s of ['+', '-']) { const p = this.pinAt(bat.uid, s), q = this.spot(rf.uid, 'bat'); if (p && q) { q.z += s === '+' ? 1 : -1; tube(p, q, WIRE(s), 0.6, 6); } }
    const ball = (v, c, r) => { const m = new T.Mesh(new T.SphereGeometry(r, 14, 10), new T.MeshBasicMaterial({ color: c })); m.position.copy(v); this.marks.add(m); };
    if (this.sel) { const v = this.pinAt(...this.sel); if (v) ball(v, 0xffffff, 1.7); } if (this.hot) for (const u of this.hot) { const g = this.part(u); if (!g) continue; const bb = new T.Box3().setFromObject(g), e = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(...bb.getSize(new T.Vector3()).addScalar(3).toArray())), new T.LineBasicMaterial({ color: 0xffd23f })); bb.getCenter(e.position); this.marks.add(e); }
    this.dirty = true;
  }
  select(uid, pin) { this.sel = uid ? [uid, pin] : null; this.drawWires(); }
  light(uids) { this.hot = uids; this.drawWires(); }
  tap(e) {
    const r = this.cv.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top; let best = null; const v = new T.Vector3();
    for (const g of Object.values(this.obj)) { g.updateMatrixWorld(); for (const n in g.userData.pins) { v.copy(g.userData.pins[n]).applyMatrix4(g.matrixWorld).project(this.cam); if (v.z > 1) continue; const d = Math.hypot((v.x + 1) / 2 * r.width - mx, (1 - v.y) / 2 * r.height - my); if (d < (e.pointerType === 'touch' ? 22 : 12) && (!best || d < best.d - 1 || (Math.abs(d - best.d) <= 1 && v.z < best.z))) best = { d, z: v.z, uid: g.userData.uid, n }; } }
    if (best) return this.onPin(best.uid, best.n);
    const rc = new T.Raycaster(); rc.setFromCamera(new T.Vector2((mx / r.width) * 2 - 1, 1 - (my / r.height) * 2), this.cam); const h = rc.intersectObjects(this.root.children, true)[0]; if (h) { let o = h.object; while (o && !o.userData.uid) o = o.parent; if (o) this.onPart(o.userData.uid); }
  }
  view(k) {
    this.follow = false; if (this.mode === 'drive' && this.rm) { const p = this.rig.position, t = this.rig.rotation.y; if (k === 'close') { this.cam.position.set(p.x - 420 * Math.cos(t), 330, p.z + 420 * Math.sin(t)); this.c.target.set(p.x + 60 * Math.cos(t), 20, p.z - 60 * Math.sin(t)); this.follow = true; } else { const w = this.rms.w * 1000, d = Math.max(w * 0.62 / Math.tan((this.cam.fov * Math.PI) / 360) / Math.max(0.55, Math.min(this.cam.aspect, 1.35)), 1800); this.cam.position.set(0, k === 'top' ? d : d * 0.8, k === 'top' ? 10 : d * 0.72); this.c.target.set(0, 0, k === 'top' ? 0 : -90); } this.dirty = true; return; }
    if (this.kind === 'console') { const a = Math.max(1, 1.45 / Math.min(1.45, this.cam.aspect)), v = { use: [0, 178, 118, 0, 4, 2], front: [-40, 178, 168, 2, 0, 4], top: [0, 268, 6, 0, 0, 2], close: this.mode === 'bench' ? [30, 92, 34, 30, 0, -30] : [0, 104, 46, 0, 20, -20] }[k], s = k === 'close' ? 1 : a; this.cam.position.set(v[0] * s, v[1] * s, v[2] * s); this.c.target.set(v[3], v[4], v[5]); this.dirty = true; return; }
    if (k === 'use') { const k2 = Math.max(1, 1.22 / Math.min(1.22, this.cam.aspect)); this.cam.position.set(6, 200 * k2 * 0.92, 148 * k2 * 0.92); this.c.target.set(8, 4, 9); this.dirty = true; return; } const z = this.kind === 'robot' ? 1.75 : this.kind === 'pocket' ? 1.12 : 1, c = { top: [8, 300, 6], front: [-60, 170, 175], close: [-30, 75, 70] }[k]; this.cam.position.set(...c.map((v) => v * (k === 'close' && z > 1 ? 1.45 : z))); this.c.target.set(8, z > 1 ? 15 : 0, k === 'close' ? 0 : -4); if (this.kind === 'pocket') { const s = this.mode === 'bench' ? 16 : 4; this.cam.position.z += s; this.cam.position.x += 6; this.c.target.set(8, 2, s); this.dirty = true; return; } if (z > 1 && k === 'close' && this.mode === 'bench') { this.cam.position.z += 58; this.c.target.z = 52; } this.dirty = true;
  }
}
