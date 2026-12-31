// The 3D bench. One unit is one millimetre. Parts are our own simple models at datasheet size.
import * as T from './three.bundle.js?v=09814335';
const M = (c, r = 0.6, m = 0) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
const mat = { green: M(0x1f7a46, 0.55), dark: M(0x16191d, 0.5), blue: M(0x1d4fa8, 0.5), purple: M(0x56307d, 0.5), red: M(0xb3261e, 0.5), chip: M(0x0d0f11, 0.35), steel: M(0xc9ced3, 0.3, 0.85), gold: M(0xe0b04a, 0.35, 0.8), plastic: M(0x111315, 0.75), white: M(0xf2f2ee, 0.6), pouch: M(0xb8c0c6, 0.35, 0.5), rubber: M(0x15171a, 0.85), glass: M(0x05070a, 0.15) };
const WIRE = (n) => (/^(A?GND|Gnd|-)|-$/.test(n) ? 0x1b1d20 : /VCC|Vcc|3V3|VBUS|VSYS|VM|VIN|VOUT|\+/.test(n) ? 0xd43a2f : /SDA/.test(n) ? 0x2f7de0 : /SCL/.test(n) ? 0xf0c02b : 0x35a66b);
const box = (g, m, l, h, w, x = 0, y = 0, z = 0) => { const a = new T.Mesh(new T.BoxGeometry(l, h, w), m); a.position.set(x, y, z); a.castShadow = a.receiveShadow = true; g.add(a); return a; };
const cyl = (g, m, r, h, x, y, z, axis = 'y', r2 = r) => { const a = new T.Mesh(new T.CylinderGeometry(r2, r, h, 20), m); a.position.set(x, y, z); if (axis === 'x') a.rotation.z = -Math.PI / 2; if (axis === 'z') a.rotation.x = Math.PI / 2; a.castShadow = true; g.add(a); return a; };
const picoPin = (pin) => (pin <= 20 ? [-24.13 + (pin - 1) * 2.54, 8.89] : [24.13 - (pin - 21) * 2.54, -8.89]);

export function makePart(q, pico, oledTex) {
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
  } else if (q.kind === 'screen') {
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
    this.oc = document.createElement('canvas'); this.oc.width = 128; this.oc.height = 64; this.tex = new T.CanvasTexture(this.oc); this.tex.magFilter = T.NearestFilter; this.tex.colorSpace = T.SRGBColorSpace; this.oled(null);
    const c = (this.c = new T.OrbitControls(this.cam, canvas)); c.enableDamping = !matchMedia('(prefers-reduced-motion:reduce)').matches; c.maxPolarAngle = 1.5; c.minDistance = 45; c.maxDistance = 700; c.target.set(8, 0, -4); c.addEventListener('change', () => (this.dirty = true));
    let down; canvas.addEventListener('pointerdown', (e) => (down = [e.clientX, e.clientY])); canvas.addEventListener('pointerup', (e) => { if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 7) this.tap(e); });
    this.ro = new ResizeObserver(() => this.size()); this.ro.observe(canvas.parentElement); this.size(); const loop = () => { this.raf = requestAnimationFrame(loop); this.c.update(); if (this.move) this.tween(); if (this.dirty) { this.dirty = false; this.r.render(this.s, this.cam); } }; loop();
  }
  size() { const { clientWidth: w, clientHeight: h } = this.cv.parentElement; if (!w || !h) return; this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.fov = Math.max(36, (Math.atan(0.445 / (w / h)) * 360) / Math.PI); this.cam.updateProjectionMatrix(); this.dirty = true; }
  oled(o) {
    const x = this.oc.getContext('2d'), im = x.createImageData(128, 64); for (let i = 0; i < 8192; i++) { const on = o && o.on && ((o.ram[(i >> 10) * 128 + (i & 127)] >> ((i >> 7) & 7)) & 1) !== +!!o.inv; im.data.set(on ? [190, 232, 255, 255] : [4, 8, 14, 255], i * 4); } x.putImageData(im, 0, 0); this.tex.needsUpdate = true; this.dirty = true;
  }
  layout(b, packed) {
    if (b.type === 'robot') return this.layoutRobot(b);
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
    for (const p of b.parts) { const k = p.uid + ':' + p.id; if (['wire', 'cable', 'lead', 'box'].includes(cat[p.id].kind)) continue; keep.add(k); if (!this.obj[k]) { const g = makePart(cat[p.id], this.pico, this.tex); g.userData.uid = p.uid; g.position.y = 60; this.obj[k] = g; this.root.add(g); } }
    for (const k in this.obj) if (!keep.has(k)) { this.root.remove(this.obj[k]); delete this.obj[k]; }
    const at = this.layout(b, packed); this.goal = Object.values(this.obj).map((g) => ({ g, ...at[g.userData.uid] })).filter((x) => x.p);
    if (this.shell) { this.s.remove(this.shell); this.shell = null; }
    const bx = b.parts.find((p) => cat[p.id].kind === 'box'); if (bx && this.mode === 'box') { const [l, w, h] = cat[bx.id].mm, g = new T.Group(), m = new T.MeshStandardMaterial({ color: 0xdfe6e9, transparent: true, opacity: 0.16, depthWrite: false }); const a = new T.Mesh(new T.BoxGeometry(l, h, w), m); g.add(a, new T.LineSegments(new T.EdgesGeometry(a.geometry), new T.LineBasicMaterial({ color: 0xffffff }))); g.position.y = h / 2 - 8; this.shell = g; this.s.add(g); }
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
    b.wires.forEach(([a, x, c, y], i) => { const p = this.pinAt(a, x), q = this.pinAt(c, y); if (p && q) tube(p, q, WIRE(x + y), 0.65, this.mode === 'box' || this.mode === 'drive' ? 5 + (i % 3) * 2 : 11 + (i % 4) * 2.5); });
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
    const z = this.kind === 'robot' ? 1.75 : 1, c = { top: [8, 300, 6], front: [-60, 170, 175], close: [-30, 75, 70] }[k]; this.cam.position.set(...c.map((v) => v * (k === 'close' && z > 1 ? 1.45 : z))); this.c.target.set(8, z > 1 ? 15 : 0, k === 'close' ? 0 : -4); if (z > 1 && k === 'close' && this.mode === 'bench') { this.cam.position.z += 58; this.c.target.z = 52; } this.dirty = true;
  }
}
