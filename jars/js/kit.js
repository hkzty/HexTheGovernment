// Shape kit: builds one merged geometry out of many small parts, each with its own colour, finish and joint.
(function () {
  var JR = window.JR, T = window.THREE, M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), V = new T.Vector3(), C = new T.Color();
  function Kit() { this.pos = []; this.nor = []; this.col = []; this.mat = []; this.part = []; this.piv = []; this.idx = []; this.n = 0; this.stack = [new T.Matrix4()]; this.cur = { part: 0, piv: [0, 0, 0] }; }
  var K = Kit.prototype;
  // o: p position, r rotation, s scale, c colour, f finish [rough, metal, glow], part, piv, c2 with cy for a colour change by height
  K.add = function (g, o) {
    o = o || {}; var s = o.s == null ? [1, 1, 1] : typeof o.s === 'number' ? [o.s, o.s, o.s] : o.s, p = o.p || [0, 0, 0], r = o.r || [0, 0, 0]; M.compose(new T.Vector3(p[0], p[1], p[2]), Q.setFromEuler(E.set(r[0], r[1], r[2])), new T.Vector3(s[0], s[1], s[2])); M.premultiply(this.stack[this.stack.length - 1]);
    var N = new T.Matrix3().getNormalMatrix(M), a = g.attributes.position, b = g.attributes.normal, i, f = o.f || [0.75, 0, 0], part = o.part == null ? this.cur.part : o.part, piv = o.piv || this.cur.piv, flip = M.determinant() < 0; C.set(o.c || '#ffffff'); var C2 = o.c2 ? new T.Color(o.c2) : null, ys = 1e9, ye = -1e9; if (C2) { for (i = 0; i < a.count; i++) { ys = Math.min(ys, a.getY(i)); ye = Math.max(ye, a.getY(i)); } }
    for (i = 0; i < a.count; i++) { V.fromBufferAttribute(a, i); var k = C2 ? (V.y - ys) / (ye - ys || 1) : 0; V.applyMatrix4(M); this.pos.push(V.x, V.y, V.z); V.fromBufferAttribute(b, i).applyMatrix3(N).normalize(); this.nor.push(V.x, V.y, V.z); if (C2) this.col.push(C.r + (C2.r - C.r) * k, C.g + (C2.g - C.g) * k, C.b + (C2.b - C.b) * k); else this.col.push(C.r, C.g, C.b); this.mat.push(f[0], f[1], f[2]); this.part.push(part); this.piv.push(piv[0], piv[1], piv[2]); }
    if (g.index) { for (i = 0; i < g.index.count; i += 3) { var x = g.index.getX(i), y = g.index.getX(i + 1), z = g.index.getX(i + 2); if (flip) this.idx.push(this.n + x, this.n + z, this.n + y); else this.idx.push(this.n + x, this.n + y, this.n + z); } } else for (i = 0; i < a.count; i += 3) { if (flip) this.idx.push(this.n + i, this.n + i + 2, this.n + i + 1); else this.idx.push(this.n + i, this.n + i + 1, this.n + i + 2); }
    this.n += a.count; return this;
  };
  K.push = function (p, r, s) { s = s == null ? 1 : s; var m = new T.Matrix4().compose(new T.Vector3(p[0], p[1], p[2]), new T.Quaternion().setFromEuler(new T.Euler(r ? r[0] : 0, r ? r[1] : 0, r ? r[2] : 0)), typeof s === 'number' ? new T.Vector3(s, s, s) : new T.Vector3(s[0], s[1], s[2])); m.premultiply(this.stack[this.stack.length - 1]); this.stack.push(m); return this; };
  K.pop = function () { this.stack.pop(); return this; };
  K.joint = function (part, piv) { this.cur = { part: part, piv: piv || [0, 0, 0] }; return this; };
  K.geo = function (joints) {
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.col, 3)); g.setAttribute('aM', new T.Float32BufferAttribute(this.mat, 3)); if (joints) { g.setAttribute('aPart', new T.Float32BufferAttribute(this.part, 1)); g.setAttribute('aPiv', new T.Float32BufferAttribute(this.piv, 3)); } g.setIndex(this.idx); return g;
  };
  K.mesh = function (mat, shadow) { var m = new T.Mesh(this.geo(), mat); if (shadow !== false) { m.castShadow = shadow !== 'recv'; m.receiveShadow = true; } return m; };
  JR.Kit = Kit;
  // Primitives, cached
  var memo = {}, get = function (k, f) { return memo[k] || (memo[k] = f()); };
  var G = JR.G = {
    sph: function (s) { s = s || 14; return get('s' + s, function () { return new T.SphereGeometry(1, s, Math.max(6, s * 0.7 | 0)); }); },
    dome: function (s, a) { s = s || 14; a = a || 0.5; return get('d' + s + a, function () { return new T.SphereGeometry(1, s, Math.max(5, s * 0.5 | 0), 0, 6.2832, 0, Math.PI * a); }); },
    cyl: function (t, s) { t = t == null ? 1 : t; s = s || 14; return get('c' + t + s, function () { return new T.CylinderGeometry(t, 1, 1, s); }); },
    box: function () { return get('b', function () { return new T.BoxGeometry(1, 1, 1); }); },
    // Box with soft edges at true size, so the bevel never stretches
    rbox: function (w, h, d, r) { return get('r' + [w, h, d, r], function () { var g = new T.BoxGeometry(w, h, d, 4, 4, 4), p = g.attributes.position, n = g.attributes.normal, i, a = new T.Vector3(), b = new T.Vector3(); for (i = 0; i < p.count; i++) { a.fromBufferAttribute(p, i); var q = [a.x, a.y, a.z], sz = [w / 2, h / 2, d / 2]; for (var k = 0; k < 3; k++) { var u = q[k] / sz[k]; q[k] = Math.abs(u) > 0.4 ? Math.sign(u) * (Math.abs(u) > 0.9 ? sz[k] : sz[k] - r * 0.7) : 0; } a.set(q[0], q[1], q[2]); b.set(JR.clamp(a.x, -sz[0] + r, sz[0] - r), JR.clamp(a.y, -sz[1] + r, sz[1] - r), JR.clamp(a.z, -sz[2] + r, sz[2] - r)); var v = a.clone().sub(b); if (v.lengthSq() > 1e-8) { v.normalize(); n.setXYZ(i, v.x, v.y, v.z); a.copy(b).addScaledVector(v, r); } p.setXYZ(i, a.x, a.y, a.z); } return g; }); },
    tor: function (r, s, arc) { s = s || 18; arc = arc || 6.2832; return get('t' + r + s + arc, function () { return new T.TorusGeometry(1, r, 8, s, arc); }); },
    lathe: function (pts, s) { s = s || 18; return get('l' + pts.join() + s, function () { return new T.LatheGeometry(pts.map(function (p) { return new T.Vector2(p[0], p[1]); }), s); }); },
    tube: function (pts, r, s, c) { return new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(function (p) { return new T.Vector3(p[0], p[1], p[2]); }), !!c), s || 16, r, 7, !!c); },
    cone: function (s) { return G.cyl(0.001, s || 14); }
  };
})();
