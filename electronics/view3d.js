// The 3D bench. One unit is one millimetre. Parts are our own simple models at datasheet size.
import * as T from './three.bundle.js';
const M = (c, r = 0.6, m = 0) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
const mat = { green: M(0x1f7a46, 0.55), dark: M(0x16191d, 0.5), blue: M(0x1d4fa8, 0.5), purple: M(0x56307d, 0.5), red: M(0xb3261e, 0.5), chip: M(0x0d0f11, 0.35), steel: M(0xc9ced3, 0.3, 0.85), gold: M(0xe0b04a, 0.35, 0.8), plastic: M(0x111315, 0.75), white: M(0xf2f2ee, 0.6), pouch: M(0xb8c0c6, 0.35, 0.5), rubber: M(0x15171a, 0.85), glass: M(0x05070a, 0.15) };
const WIRE = (n) => (/^(A?GND|-)/.test(n) ? 0x1b1d20 : /VCC|3V3|VBUS|VSYS|\+/.test(n) ? 0xd43a2f : /SDA/.test(n) ? 0x2f7de0 : /SCL/.test(n) ? 0xf0c02b : 0x35a66b);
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
    const floor = new T.Mesh(new T.PlaneGeometry(900, 900), new T.MeshStandardMaterial({ color: 0x1b6f86, roughness: 0.95 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -8; floor.receiveShadow = true; s.add(floor);
    const grid = new T.GridHelper(900, 90, 0x6fb3c4, 0x3a879b); grid.position.y = -7.9; s.add(grid);
    this.root = new T.Group(); s.add(this.root); this.wires = new T.Group(); s.add(this.wires); this.marks = new T.Group(); s.add(this.marks);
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
  set(b, packed, bad = new Set()) {
    this.b = b; const cat = this.cat, keep = new Set();
    for (const p of b.parts) { const k = p.uid + ':' + p.id; if (['wire', 'cable', 'lead', 'box'].includes(cat[p.id].kind)) continue; keep.add(k); if (!this.obj[k]) { const g = makePart(cat[p.id], this.pico, this.tex); g.userData.uid = p.uid; g.position.y = 60; this.obj[k] = g; this.root.add(g); } }
    for (const k in this.obj) if (!keep.has(k)) { this.root.remove(this.obj[k]); delete this.obj[k]; }
    const at = this.layout(b, packed); this.goal = Object.values(this.obj).map((g) => ({ g, ...at[g.userData.uid] })).filter((x) => x.p);
    if (this.shell) { this.s.remove(this.shell); this.shell = null; }
    const bx = b.parts.find((p) => cat[p.id].kind === 'box'); if (bx && this.mode === 'box') { const [l, w, h] = cat[bx.id].mm, g = new T.Group(), m = new T.MeshStandardMaterial({ color: 0xdfe6e9, transparent: true, opacity: 0.16, depthWrite: false }); const a = new T.Mesh(new T.BoxGeometry(l, h, w), m); g.add(a, new T.LineSegments(new T.EdgesGeometry(a.geometry), new T.LineBasicMaterial({ color: 0xffffff }))); g.position.y = h / 2 - 8; this.shell = g; this.s.add(g); }
    this.bad = bad; this.move = 1; this.dirty = true;
  }
  tween() {
    let far = 0; const k = matchMedia('(prefers-reduced-motion:reduce)').matches ? 1 : 0.22; for (const { g, p, q } of this.goal) { g.position.lerp(p, k); g.quaternion.slerp(q, k); far = Math.max(far, g.position.distanceTo(p)); } if (far < 0.05) { for (const { g, p, q } of this.goal) { g.position.copy(p); g.quaternion.copy(q); } this.move = 0; } this.drawWires(); this.dirty = true;
  }
  part(uid) { return Object.values(this.obj).find((g) => g.userData.uid === uid); }
  pinAt(uid, n) { const g = this.part(uid), v = g?.userData.pins[n]; if (!v) return null; g.updateMatrixWorld(); return v.clone().applyMatrix4(g.matrixWorld); }
  spot(uid, k) { const g = this.part(uid), v = g?.userData[k]; if (!v) return null; g.updateMatrixWorld(); return v.clone().applyMatrix4(g.matrixWorld); }
  drawWires() {
    const clear = (g) => { for (const o of [...g.children]) { o.geometry.dispose(); g.remove(o); } }; clear(this.wires); clear(this.marks); const b = this.b, cat = this.cat;
    const tube = (a, z, col, r = 0.65, lift = 12) => { const m = a.clone().add(z).multiplyScalar(0.5); m.y = Math.max(a.y, z.y) + lift; const t = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([a, a.clone().lerp(m, 0.35).setY(a.y + lift * 0.75), m, z.clone().lerp(m, 0.35).setY(z.y + lift * 0.75), z]), 28, r, 7), M(col, 0.5)); t.castShadow = true; this.wires.add(t); };
    b.wires.forEach(([a, x, c, y], i) => { const p = this.pinAt(a, x), q = this.pinAt(c, y); if (p && q) tube(p, q, WIRE(x + y), 0.65, this.mode === 'box' ? 5 : 11 + (i % 4) * 2.5); });
    const f = (fn) => b.parts.find((p) => fn(cat[p.id])), rf = f((q) => q.stack || q.kind === 'ready'), an = f((q) => q.kind === 'antenna'), bat = f((q) => q.kind === 'battery'), lead = f((q) => q.kind === 'lead');
    if (rf && an && (lead || cat[an.id].rf === 'IPEX')) { const p = this.spot(rf.uid, 'rf'), q = this.spot(an.uid, 'rf'); if (p && q) tube(p, q, 0x2a2d31, 0.8, 8); }
    if (rf && bat) for (const s of ['+', '-']) { const p = this.pinAt(bat.uid, s), q = this.spot(rf.uid, 'bat'); if (p && q) { q.z += s === '+' ? 1 : -1; tube(p, q, WIRE(s), 0.6, 6); } }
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
  view(k) { const c = { top: [8, 300, 6], front: [-60, 170, 175], close: [-30, 75, 70] }[k]; this.cam.position.set(...c); this.c.target.set(8, 0, k === 'close' ? 0 : -4); this.dirty = true; }
}
