// Shape kit: everything on screen is built from these, merged into one mesh per thing.
(function (g) {
  var SP = g.SP, T = g.THREE; T.ColorManagement.enabled = false;
  var m4 = new T.Matrix4(), q4 = new T.Quaternion(), eu = new T.Euler(), v3 = new T.Vector3(), s3 = new T.Vector3(), n3 = new T.Matrix3(), col = new T.Color(), c2 = new T.Color();
  // Surface patterns the shader knows
  SP.PAT = { none: 0, tile: 1, plank: 2, panel: 3, window: 4, carpet: 5, bars: 6, water: 7, concrete: 8, hazard: 9, deposit: 10, quilt: 11, coins: 12, stripes: 13, file: 14, check: 15 };
  function Kit() { this.p = []; this.n = []; this.c = []; this.a = []; this.b = []; this.bone = 0; this.pre = null; }
  SP.Kit = Kit; var K = Kit.prototype;
  // o: x y z, rx ry rz, s (or sx sy sz), pat, glow (1 = lit from inside, -1 = shiny)
  K.add = function (geo, color, o) {
    o = o || {}; var q = geo.index ? geo.toNonIndexed() : geo, P = q.attributes.position, N = q.attributes.normal, i, k = o.s || 1, cs = Array.isArray(color) ? color : null;
    eu.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ'); q4.setFromEuler(eu); m4.compose(v3.set(o.x || 0, o.y || 0, o.z || 0), q4, s3.set((o.sx || 1) * k, (o.sy || 1) * k, (o.sz || 1) * k)); if (this.pre) m4.premultiply(this.pre); n3.getNormalMatrix(m4);
    var flip = m4.determinant() < 0, order = flip ? [0, 2, 1] : [0, 1, 2]; if (!cs) col.set(color);
    for (i = 0; i < P.count; i += 3) for (var j = 0; j < 3; j++) { var a = i + order[j]; v3.fromBufferAttribute(P, a).applyMatrix4(m4); this.p.push(v3.x, v3.y, v3.z); if (cs) { col.set(cs[0]).lerp(c2.set(cs[1]), SP.clamp((P.getY(a) - cs[2]) / (cs[3] - cs[2]), 0, 1)); } v3.fromBufferAttribute(N, a).applyMatrix3(n3).normalize(); this.n.push(v3.x, v3.y, v3.z); this.c.push(col.r, col.g, col.b); this.a.push(o.pat || 0, o.glow || 0); this.b.push(o.bone === undefined ? this.bone : o.bone); }
    return this;
  };
  // Move everything added inside f
  K.at = function (x, y, z, ry, f, s) { var was = this.pre, m = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(0, ry || 0, 0)), new T.Vector3(s || 1, s || 1, s || 1)); if (was) m.premultiply(was); this.pre = m; f.call(this, this); this.pre = was; return this; };
  K.box = function (w, h, d, c, o) { return this.add(new T.BoxGeometry(w, h, d), c, o); };
  // Box with cut corners, so edges catch the light
  K.cbox = function (w, h, d, c, o, e) {
    e = Math.min(e || .03, w / 3, h / 3, d / 3); var sh = new T.Shape(), a = w / 2 - e, b = h / 2 - e; sh.moveTo(-a, -b); sh.lineTo(a, -b); sh.lineTo(a, b); sh.lineTo(-a, b); sh.closePath();
    var x = new T.ExtrudeGeometry(sh, { depth: d - e * 2, bevelEnabled: true, bevelThickness: e, bevelSize: e, bevelSegments: 1 }); x.translate(0, 0, -(d - e * 2) / 2); return this.add(x, c, o);
  };
  K.cyl = function (r0, r1, h, c, o, n) { return this.add(new T.CylinderGeometry(r1, r0, h, n || 14), c, o); };
  K.ball = function (r, c, o, n) { return this.add(new T.SphereGeometry(r, n || 14, Math.max(6, ((n || 14) * .7) | 0)), c, o); };
  K.cone = function (r, h, c, o, n) { return this.add(new T.ConeGeometry(r, h, n || 12), c, o); };
  K.torus = function (r, t, c, o, arc, n) { return this.add(new T.TorusGeometry(r, t, 6, n || 18, arc || SP.TAU), c, o); };
  K.quad = function (w, h, c, o) { return this.add(new T.PlaneGeometry(w, h), c, o); };
  K.lathe = function (pts, c, o, n) { return this.add(new T.LatheGeometry(pts.map(function (p) { return new T.Vector2(p[0], p[1]); }), n || 16), c, o); };
  // Flat shape with thickness, points as [x,y]
  K.slab = function (pts, d, c, o) { var s = new T.Shape(); pts.forEach(function (p, i) { i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1]); }); s.closePath(); var x = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); x.translate(0, 0, -d / 2); return this.add(x, c, o); };
  // Cloth: a skin over rounded-rectangle rings [y, halfWidth, halfDepth, zShift]
  K.loft = function (rings, c, o, n) {
    n = n || 14; var pos = [], idx = [], i, j, R = rings.length; for (j = 0; j < R; j++) for (i = 0; i < n; i++) { var a = i / n * SP.TAU, x = Math.cos(a), z = Math.sin(a), e = .72; pos.push(Math.sign(x) * Math.pow(Math.abs(x), e) * rings[j][1], rings[j][0], Math.sign(z) * Math.pow(Math.abs(z), e) * rings[j][2] + (rings[j][3] || 0)); }
    for (j = 0; j < R - 1; j++) for (i = 0; i < n; i++) { var k = (i + 1) % n, A = j * n + i, B = j * n + k, C = A + n, D = B + n; idx.push(A, C, B, B, C, D); }
    var b = pos.length / 3; pos.push(0, rings[0][0], rings[0][3] || 0, 0, rings[R - 1][0], rings[R - 1][3] || 0); for (i = 0; i < n; i++) { k = (i + 1) % n; idx.push(b, i, k, b + 1, (R - 1) * n + k, (R - 1) * n + i); }
    var q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); q.setIndex(idx); q.computeVertexNormals(); return this.add(q, c, o);
  };
  // A piece of skin lying on a ball: longitudes from the front (+z), latitudes up from the middle
  K.patch = function (r, lon0, lon1, lat0, lat1, c, o, k) { o = Object.assign({}, o); var x = new T.SphereGeometry(r * (k || 1.02), 10, 6, Math.PI / 2 + lon0, lon1 - lon0, Math.PI / 2 - lat1, lat1 - lat0); return this.add(x, c, o); };
  K.build = function (bones) {
    var x = new T.BufferGeometry(); x.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); x.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); x.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); x.setAttribute('aux', new T.Float32BufferAttribute(this.a, 2)); if (bones) x.setAttribute('bone', new T.Float32BufferAttribute(this.b, 1)); x.computeBoundingSphere(); return x;
  };
})(typeof window !== 'undefined' ? window : globalThis);
