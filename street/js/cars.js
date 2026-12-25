// Car bodies, built from a few curves per car: roof line, bonnet, sill, width. Original, unbadged shapes.
// Every vertex carries a "kind" so one small shader does paint, glass, lamps, tyres and trim.
(function () {
  'use strict';
  var HS = window.HS, T = window.THREE, clamp = HS.clamp, lerp = HS.lerp, hyp = Math.hypot;
  var K = { PAINT: 0, TRIM: 1, GLASS: 2, CHROME: 3, TAIL: 4, HEAD: 5, AMBER: 6, TYRE: 7, PLATE: 8, DARK: 9, STRIPE: 10, REV: 12 };
  function Shell() { this.p = []; this.k = []; }
  var S = Shell.prototype;
  S.tri = function (a, b, c, k) { this.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); this.k.push(k, k, k); };
  S.quad = function (a, b, c, d, k) { this.tri(a, b, c, k); this.tri(a, c, d, k); };
  S.box = function (x0, x1, y0, y1, z0, z1, k) { var P = function (i) { return [i & 1 ? x1 : x0, i & 2 ? y1 : y0, i & 4 ? z1 : z0]; }, f = [[0, 2, 3, 1], [4, 5, 7, 6], [2, 6, 7, 3], [0, 1, 5, 4], [0, 4, 6, 2], [1, 3, 7, 5]]; for (var i = 0; i < 6; i++) this.quad(P(f[i][0]), P(f[i][1]), P(f[i][2]), P(f[i][3]), k); };
  S.pair = function (fn) { fn.call(this, 1); fn.call(this, -1); };
  // Skin between rows of [x,y,z>=0] points, mirrored. pick(i, j) gives the kind
  S.loft = function (st, pick) { for (var i = 0; i < st.length - 1; i++) for (var j = 0; j < st[0].length - 1; j++) for (var s = -1; s <= 1; s += 2) { var f = function (v) { return [v[0], v[1], v[2] * s]; }, a = f(st[i][j]), b = f(st[i + 1][j]), c = f(st[i + 1][j + 1]), d = f(st[i][j + 1]), k = pick(i, j); if (k == null) continue; if (s > 0) this.quad(a, d, c, b, k); else this.quad(a, b, c, d, k); } };
  S.cap = function (row, s, k) { for (var i = 0; i < row.length - 1; i++) { var a = row[i], b = row[i + 1], A = [a[0], a[1], -a[2]], B = [b[0], b[1], -b[2]]; if (s > 0) this.quad(a, A, B, b, k); else this.quad(a, b, B, A, k); } };
  // Smooth across gentle folds, keep the sharp ones
  S.geo = function (deg) {
    var n = this.p.length / 9, p = this.p, fn = [], map = {}, i, v, N = new Float32Array(p.length), cs = Math.cos((deg || 38) / 57.3);
    for (i = 0; i < n; i++) { var o = i * 9, ux = p[o + 3] - p[o], uy = p[o + 4] - p[o + 1], uz = p[o + 5] - p[o + 2], vx = p[o + 6] - p[o], vy = p[o + 7] - p[o + 1], vz = p[o + 8] - p[o + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = hyp(x, y, z) || 1; fn.push([x / l, y / l, z / l, l]); for (v = 0; v < 3; v++) { var q = Math.round(p[o + v * 3] * 500) + ',' + Math.round(p[o + v * 3 + 1] * 500) + ',' + Math.round(p[o + v * 3 + 2] * 500); (map[q] || (map[q] = [])).push(i); } }
    for (i = 0; i < n; i++) for (v = 0; v < 3; v++) { o = i * 9 + v * 3; q = Math.round(p[o] * 500) + ',' + Math.round(p[o + 1] * 500) + ',' + Math.round(p[o + 2] * 500); var f = fn[i], sx = 0, sy = 0, sz = 0; map[q].forEach(function (j) { var g = fn[j]; if (g[0] * f[0] + g[1] * f[1] + g[2] * f[2] > cs) { sx += g[0] * g[3]; sy += g[1] * g[3]; sz += g[2] * g[3]; } }); l = hyp(sx, sy, sz) || 1; N[o] = sx / l; N[o + 1] = sy / l; N[o + 2] = sz / l; }
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('kind', new T.BufferAttribute(new Float32Array(this.k), 1)); g.computeBoundingSphere(); return g;
  };
  var curve = function (pts, x) { var i, n = pts.length; if (x >= pts[0][0]) return pts[0][1]; for (i = 1; i < n; i++) if (x >= pts[i][0]) { var a = pts[i - 1], b = pts[i], t = (x - a[0]) / (b[0] - a[0]); t = pts[i][2] ? t : t * t * (3 - 2 * t) * .55 + t * .45; return lerp(a[1], b[1], t); } return pts[n - 1][1]; };

  // x runs forward. top: bonnet, boot or tray line. half: half width. sill: lower edge. cab: rows of [x, roof y, tuck]
  var SHAPES = HS.SHAPES = {
    sedan: { top: [[2.22, .63], [2.0, .72], [1.0, .89], [.6, .92], [-1.5, .95], [-2.3, .97], [-2.62, .90]], half: [[2.22, .70], [2.08, .83], [1.7, .905], [.4, .92], [-1.6, .92], [-2.3, .88], [-2.62, .76]], sill: [[2.22, .34], [1.9, .22], [-2.3, .24], [-2.62, .38]], ax: [1.27, -1.46], arch: .385,
      cab: [[1.02, .90, 0], [.28, 1.335, 1], [-.2, 1.38, 1], [-.9, 1.365, 1], [-1.12, 1.33, 1], [-1.86, .96, 0]], win: [[.84, .30], [.24, -.34], [-.42, -1.0], [-1.06, -1.38]], boot: 1 },
    ute: { top: [[2.32, .68], [2.12, .80], [1.1, .95], [.6, .97], [-.62, 1.0], [-.70, 1.03, 1], [-2.76, 1.04]], half: [[2.32, .66], [2.14, .84], [1.75, .93], [.4, .95], [-2.5, .95], [-2.76, .93]], sill: [[2.32, .36], [2.0, .25], [-2.5, .30], [-2.76, .36]], ax: [1.36, -1.70], arch: .40,
      cab: [[1.12, .95, 0], [.40, 1.40, 1], [-.05, 1.455, 1], [-.38, 1.44, 1], [-.50, 1.36, 1], [-.60, 1.0, .75]], win: [[.95, .42], [.34, -.32]], tray: 1 },
    van: { top: [[1.98, .72], [1.86, .92], [1.5, 1.06], [1.3, 1.10], [-2.42, 1.10]], half: [[1.98, .74], [1.86, .86], [1.5, .915], [-2.2, .92], [-2.42, .86]], sill: [[1.98, .30], [1.7, .24], [-2.2, .26], [-2.42, .34]], ax: [1.15, -1.35], arch: .375,
      cab: [[1.56, 1.06, 0], [.86, 1.76, .8], [.5, 1.84, .8], [-2.0, 1.85, .8], [-2.3, 1.78, .8], [-2.40, 1.08, .1]], win: [[1.30, .86], [.78, -.02], [-.12, -1.08], [-1.18, -2.1]], van: 1 },
    hatch: { top: [[1.9, .62], [1.72, .74], [.95, .92], [-1.7, .96], [-1.9, .90]], half: [[1.9, .68], [1.72, .82], [1.4, .86], [-1.6, .86], [-1.9, .74]], sill: [[1.9, .32], [1.6, .23], [-1.6, .25], [-1.9, .36]], ax: [1.18, -1.22], arch: .36, cab: [[1.1, .91, 0], [.36, 1.38, 1], [-.2, 1.43, 1], [-1.0, 1.38, 1], [-1.45, 1.28, .9], [-1.82, .95, .1]], win: [[.9, .36], [.30, -.42], [-.5, -1.2]] },
    wagon: { top: [[2.2, .64], [2.0, .76], [1.0, .93], [-2.3, .97], [-2.5, .92]], half: [[2.2, .70], [2.0, .86], [1.6, .91], [-2.2, .91], [-2.5, .80]], sill: [[2.2, .33], [1.9, .24], [-2.2, .26], [-2.5, .38]], ax: [1.3, -1.45], arch: .385, cab: [[1.08, .93, 0], [.34, 1.38, 1], [-.2, 1.43, 1], [-1.9, 1.40, 1], [-2.15, 1.34, .9], [-2.42, .96, .1]], win: [[.9, .36], [.28, -.38], [-.46, -1.18], [-1.26, -2.0]] },
    suv: { top: [[2.15, .84], [2.02, .98], [1.1, 1.10], [-2.1, 1.12], [-2.25, 1.06]], half: [[2.15, .78], [2.0, .91], [1.6, .95], [-2.0, .95], [-2.25, .84]], sill: [[2.15, .44], [1.9, .34], [-2.0, .36], [-2.25, .46]], ax: [1.32, -1.32], arch: .43, cab: [[1.12, 1.10, 0], [.5, 1.66, .9], [-.1, 1.72, .9], [-1.7, 1.69, .9], [-1.95, 1.60, .8], [-2.18, 1.10, .1]], win: [[.98, .50], [.42, -.34], [-.42, -1.16], [-1.24, -1.86]] }
  };

  // kit: which bolt-ons to fit, taken from the upgrades you own
  HS.carGeo = function (shape, D, kit, lod) {
    var P = SHAPES[shape], s = new Shell(), st = [], x, i, f = P.top[0][0], r = P.top[P.top.length - 1][0], step = lod ? .34 : .105; kit = kit || {}; var xs = [];
    for (x = f; x > r; x -= step) xs.push(x); xs.push(r); if (!lod) P.ax.forEach(function (a) { xs.push(a - P.arch, a + P.arch, a - P.arch * .94, a + P.arch * .94); }); xs.sort(function (a, b) { return b - a; });
    var flare = kit.wide ? .055 : .018;
    xs.forEach(function (x) {
      var w = curve(P.half, x), t = curve(P.top, x), y = curve(P.sill, x), ar = 0; P.ax.forEach(function (a) { var d = Math.abs(x - a); if (d < P.arch) y = Math.max(y, D.rw + Math.sqrt(P.arch * P.arch - d * d) - .02); ar = Math.max(ar, 1 - Math.max(0, d - P.arch * .72) / .24); }); ar = clamp(ar, 0, 1) * flare; y = Math.min(y, t - .14);
      var belt = t - .10, mid = lerp(y, belt, .55), crown = shape === 'ute' && x < -.62 ? 0 : .025;
      st.push([[x, y, w - .035 + ar], [x, Math.min(y + .05, mid), w + ar], [x, mid, w + .012 + ar * .6], [x, belt - .02, w - .004], [x, belt + .045, w - .045], [x, t - .012, w - .13], [x, t + crown * .6, w * .5], [x, t + crown, 0]]);
    });
    s.loft(st, function (i, j) { var y = (st[i][0][1] + st[i + 1][0][1]) / 2; return j === 0 && y < .4 ? K.TRIM : kit.stripe && j === 6 && st[i][7][1] < 1.05 ? K.STRIPE : K.PAINT; }); s.cap(st[0], 1, K.PAINT); s.cap(st[st.length - 1], -1, K.PAINT);
    // underside and wheel wells
    s.box(r + .25, f - .3, .2, .3, -.72, .72, K.DARK); P.ax.forEach(function (a) { var w = curve(P.half, a); s.pair(function (g) { s.box(a - P.arch * .98, a + P.arch * .98, .28, D.rw + P.arch * .92, g > 0 ? w - .30 : -w + .02, g > 0 ? w - .02 : -w + .30, K.DARK); }); });
    // glasshouse
    var cb = P.cab.map(function (c) { var w = curve(P.half, c[0]) - .06, low = curve(P.top, c[0]) - .02, tuck = c[2] * (shape === 'van' ? .09 : .235); return [[c[0], low, w], [c[0], lerp(low, c[1], .9), w - tuck * .92], [c[0], c[1] - .012, w - tuck - .06 * c[2]], [c[0], c[1] + .012 * c[2], 0]]; }), rows = [], tag = [];
    var cabAt = function (x) { for (var i = 0; i < cb.length - 1; i++) if (x <= cb[i][0][0] + 1e-6 && x >= cb[i + 1][0][0] - 1e-6) { var t = (cb[i][0][0] - x) / (cb[i][0][0] - cb[i + 1][0][0]); return cb[i].map(function (a, j) { var b = cb[i + 1][j]; return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }); } return cb[cb.length - 1]; };
    var cx = P.cab.map(function (c) { return c[0]; }); P.win.forEach(function (w) { cx.push(w[0], w[1]); }); cx.sort(function (a, b) { return b - a; }); cx = cx.filter(function (v, i) { return !i || cx[i - 1] - v > .012; }); rows = cx.map(cabAt); var last = P.cab.length - 1;
    s.loft(rows, function (i, j) { var m = (cx[i] + cx[i + 1]) / 2; if (j === 0) return P.win.some(function (w, n) { return m < w[0] && m > w[1] && !(shape === 'van' && n > 0 && lod !== 1 && n > 1 && 0); }) ? K.GLASS : K.PAINT; if (j === 1) return m > P.cab[1][0] || m < P.cab[last - 1][0] ? K.PAINT : K.PAINT; return m > P.cab[1][0] || m < P.cab[last - 1][0] ? K.GLASS : K.PAINT; });
    if (P.tray) { s.quad([-.72, 1.055, .86], [-2.7, 1.06, .86], [-2.7, 1.06, -.86], [-.72, 1.055, -.86], K.DARK); s.pair(function (g) { s.box(-2.72, -.7, 1.0, 1.085, g > 0 ? .86 : -.95, g > 0 ? .95 : -.86, K.PAINT); }); if (!lod) { s.box(-.80, -.72, 1.05, 1.34, -.78, .78, K.TRIM); s.pair(function (g) { s.box(-1.3, -.8, 1.06, 1.12, g * .74 - .04, g * .74 + .04, K.TRIM); }); } }
    // lamps, plates, mirrors, bumpers
    var tf = curve(P.top, f), tr = curve(P.top, r), wf = curve(P.half, f), wr = curve(P.half, r), wr2 = curve(P.half, r + .13);
    s.pair(function (g) {
      var q = function (a, b, c, d, k) { if (g > 0) s.quad(a, b, c, d, k); else s.quad(d, c, b, a, k); }, y1 = tf - .055, y0 = tf - (shape === 'ute' ? .24 : shape === 'van' || shape === 'suv' ? .25 : .165), wb = curve(P.half, f - .15);
      q([f + .008, y0, g * .27], [f + .008, y1, g * .27], [f + .008, y1, g * (wf - .03)], [f + .008, y0, g * (wf - .03)], K.HEAD); q([f + .006, y0, g * (wf - .02)], [f + .006, y1, g * (wf - .02)], [f - .15, y1 + .035, g * (wb + .012)], [f - .15, y0 + .02, g * (wb + .012)], shape === 'ute' ? K.HEAD : K.AMBER);
      if (P.tray || P.van) { q([r - .008, .60, g * (wr + .002)], [r - .008, 1.0, g * (wr + .002)], [r - .008, 1.0, g * (wr - .16)], [r - .008, .60, g * (wr - .16)], K.TAIL); q([r - .010, .53, g * (wr + .002)], [r - .010, .59, g * (wr + .002)], [r - .010, .59, g * (wr - .16)], [r - .010, .53, g * (wr - .16)], K.REV); }
      else { q([r - .008, tr - .24, g * (wr - .01)], [r - .008, tr - .07, g * (wr - .01)], [r - .008, tr - .07, g * .25], [r - .008, tr - .24, g * .25], K.TAIL); q([r + .13, tr - .23, g * (wr2 + .014)], [r + .13, tr - .055, g * (wr2 + .014)], [r - .006, tr - .07, g * wr], [r - .006, tr - .24, g * wr], K.TAIL); q([r - .010, tr - .275, g * .5], [r - .010, tr - .245, g * .5], [r - .010, tr - .245, g * .27], [r - .010, tr - .275, g * .27], K.REV); }
      if (!lod) { var mx = P.cab[1][0] + .36, mw = curve(P.half, mx), my = curve(P.top, mx) + .02; s.box(mx - .06, mx + .06, my, my + .13, g > 0 ? mw + .0 : -mw - .19, g > 0 ? mw + .19 : -mw, K.PAINT); s.box(mx - .066, mx - .058, my + .015, my + .115, g > 0 ? mw + .02 : -mw - .17, g > 0 ? mw + .17 : -mw - .02, K.CHROME); var wd = curve(P.half, 0); s.box(P.ax[1] + P.arch + .1, P.ax[0] - P.arch - .1, .47, .52, g > 0 ? wd + .005 : -wd - .022, g > 0 ? wd + .022 : -wd - .005, K.TRIM); s.box(P.win[0][1] - .5, P.win[0][1] - .38, .73, .76, g > 0 ? wd - .002 : -wd - .016, g > 0 ? wd + .016 : -wd + .002, K.CHROME); }
      if (kit.skirt) { var w0 = curve(P.half, 0); s.box(P.ax[1] + P.arch + .04, P.ax[0] - P.arch - .04, .13, .30, g > 0 ? w0 - .06 : -w0 - .05, g > 0 ? w0 + .05 : -w0 + .06, K.TRIM); }
      s.box(r - .07, r + .3, .315, .385, g * .48 - .045 * (1 + (kit.pipe | 0) * .32), g * .48 + .045 * (1 + (kit.pipe | 0) * .32), g > 0 || kit.pipe > 1 ? K.CHROME : K.DARK);
    });
    s.quad([f + .006, tf - .22, -.25], [f + .006, tf - .06, -.25], [f + .006, tf - .06, .25], [f + .006, tf - .22, .25], K.DARK); s.quad([f + .004, .36, -.5], [f + .004, .46, -.5], [f + .004, .46, .5], [f + .004, .36, .5], K.DARK); s.quad([f + .02, .35, -.2], [f + .02, .45, -.2], [f + .02, .45, .2], [f + .02, .35, .2], K.PLATE);
    var py = P.tray || P.van ? .62 : tr - .235; s.quad([r - .012, py, .19], [r - .012, py + .12, .19], [r - .012, py + .12, -.19], [r - .012, py, -.19], K.PLATE);
    s.quad([r - .004, .38, .55], [r - .004, .46, .55], [r - .004, .46, -.55], [r - .004, .38, -.55], K.TRIM); if (kit.lip) { s.box(f - .22, f + .035, .20, .245, -wf - .01, wf + .01, K.TRIM); s.pair(function (g) { s.quad([f + .03, .245, g * wf], [f - .3, .245, g * (wf + .13)], [f - .3, .20, g * (wf + .13)], [f + .03, .20, g * wf], K.TRIM); }); }
    if (kit.scoop) { var hx = 1.25, hy = curve(P.top, hx); s.box(hx - .42, hx + .1, hy - .02, hy + .095, -.26, .26, K.PAINT); s.box(hx + .095, hx + .108, hy + .015, hy + .08, -.22, .22, K.DARK); }
    if (kit.wing) { var by = P.tray ? 1.09 : P.van ? 1.84 : curve(P.top, r + .2), bx = r + (P.van ? .12 : .16), hh = kit.wing > 1 ? .27 : .12; if (P.van) { s.box(r - .22, r + .1, 1.82, 1.86, -.72, .72, K.PAINT); } else { s.pair(function (g) { s.box(bx - .08, bx + .08, by - .02, by + hh, g * .56 - .02, g * .56 + .02, K.TRIM); if (kit.wing > 1) s.box(bx - .19, bx + .17, by + hh - .08, by + hh + .1, g * .82 - .012, g * .82 + .012, K.PAINT); }); s.box(bx - .17, bx + .14, by + hh, by + hh + .035, -.82, .82, K.PAINT); } }
    return s.geo(40);
  };

  // Wheel lying on its axle (z). style: 0 five spoke, 1 steelie, 2 mesh, 3 dish
  HS.wheelGeo = function (R, wd, style, lod) {
    var s = new Shell(), n = lod ? 12 : 26, prof = lod ? [[R, -wd], [R, wd], [R * .72, wd]] : [[R * .72, -wd * .92], [R * .95, -wd], [R, -wd * .8], [R, wd * .8], [R * .95, wd], [R * .74, wd * .96], [R * .71, wd * .8]], i, j, P = function (a, r, z) { return [Math.cos(a) * r, Math.sin(a) * r, z]; }, A = 6.28318 / n;
    for (i = 0; i < n; i++) { for (j = 0; j < prof.length - 1; j++) s.quad(P(i * A, prof[j][0], prof[j][1]), P((i + 1) * A, prof[j][0], prof[j][1]), P((i + 1) * A, prof[j + 1][0], prof[j + 1][1]), P(i * A, prof[j + 1][0], prof[j + 1][1]), K.TYRE); s.quad(P(i * A, R * .71, wd * .8), P((i + 1) * A, R * .71, wd * .8), P((i + 1) * A, R * .66, wd * .72), P(i * A, R * .66, wd * .72), K.CHROME); s.quad(P(i * A, R * .66, wd * .72), P((i + 1) * A, R * .66, wd * .72), P((i + 1) * A, R * .60, -wd * .3), P(i * A, R * .60, -wd * .3), K.DARK); s.tri(P(i * A, R * .6, -wd * .3), P((i + 1) * A, R * .6, -wd * .3), [0, 0, -wd * .3], K.DARK); s.tri([0, 0, -wd * .95], P((i + 1) * A, R * .73, -wd * .95), P(i * A, R * .73, -wd * .95), K.DARK); }
    var sp = style === 2 ? 10 : 5; if (style === 1) { for (i = 0; i < n; i++) { s.quad(P(i * A, R * .64, wd * .45), P((i + 1) * A, R * .64, wd * .45), P((i + 1) * A, R * .3, wd * .62), P(i * A, R * .3, wd * .62), i % 4 === 0 ? K.DARK : K.CHROME); s.tri(P(i * A, R * .3, wd * .62), P((i + 1) * A, R * .3, wd * .62), [0, 0, wd * .7], K.CHROME); } }
    else if (style === 3) for (i = 0; i < n; i++) { s.quad(P(i * A, R * .68, wd * .74), P((i + 1) * A, R * .68, wd * .74), P((i + 1) * A, R * .34, wd * .1), P(i * A, R * .34, wd * .1), K.CHROME); s.tri(P(i * A, R * .34, wd * .1), P((i + 1) * A, R * .34, wd * .1), [0, 0, wd * .5], i % 5 === 0 ? K.DARK : K.CHROME); }
    else { for (i = 0; i < sp; i++) { var a = i / sp * 6.28318, w0 = style === 2 ? .10 : .20, w1 = style === 2 ? .055 : .10, tw = style === 2 ? (i % 2 ? .22 : -.22) : 0; s.quad(P(a - w0 * 1.7, R * .2, wd * .74), P(a + w0 * 1.7, R * .2, wd * .74), P(a + w1 + tw, R * .68, wd * .78), P(a - w1 + tw, R * .68, wd * .78), K.CHROME); s.quad(P(a + w0 * 1.7, R * .2, wd * .74), P(a + w0 * 1.7, R * .2, wd * .4), P(a + w1 + tw, R * .68, wd * .4), P(a + w1 + tw, R * .68, wd * .78), K.TRIM); s.quad(P(a - w1 + tw, R * .68, wd * .78), P(a - w1 + tw, R * .68, wd * .4), P(a - w0 * 1.7, R * .2, wd * .4), P(a - w0 * 1.7, R * .2, wd * .74), K.TRIM); } for (i = 0; i < n; i += 2) s.tri(P(i * A, R * .23, wd * .74), P((i + 2) * A, R * .23, wd * .74), [0, 0, wd * .82], K.CHROME); }
    return s.geo(30);
  };

  // One shader for every car. Works for single cars and for instanced traffic.
  var VS = 'attribute float kind;varying vec3 p,n,lp;varying float k;varying vec3 pc;varying vec4 st;uniform vec3 paint;uniform vec4 state;\n#ifdef USE_INSTANCING\nattribute vec4 ist;\n#endif\nvoid main(){mat4 mm=modelMatrix;pc=paint;st=state;\n#ifdef USE_INSTANCING\nmm=mm*instanceMatrix;st=ist;\n#endif\n#ifdef USE_INSTANCING_COLOR\npc=instanceColor;\n#endif\nlp=position;vec4 w=mm*vec4(position,1.);p=w.xyz;n=mat3(mm)*normal;k=kind;gl_Position=projectionMatrix*viewMatrix*w;}';
  // state: brake, headlights, reverse, ghost
  var FS = 'varying vec3 p,n,lp;varying float k;varying vec3 pc;varying vec4 st;uniform vec3 stripe,rim;' +
    'void main(){vec3 V=normalize(p-cameraPosition),N=normalize(n);if(dot(N,V)>0.)N=-N;float kk=floor(k+.5);vec3 L=pool(p.xz)*smoothstep(26.,2.,p.y-lmY);vec3 R=reflect(V,N);float fr=pow(1.-max(0.,-dot(N,V)),4.);' +
    'float up=.5+.5*N.y;vec3 amb=vec3(.050,.040,.098)*(.45+.55*up)+vec3(.05,.022,.03)*(1.-up);vec3 H=beam(p,max(0.,dot(N,normalize(hp-p))));' +
    'vec3 env=sky(vec3(R.x,abs(R.y),R.z))*1.3;float hz=smoothstep(.0,.07,R.y)*smoothstep(.34,.12,R.y);env+=vec3(.42,.22,.13)*hz*.42*smoothstep(.52,.70,texture2D(nz,vec2(atan(R.x,R.z)*.8+p.x*.004,p.z*.004)).b);if(R.y<0.)env=pool(p.xz+R.xz*2.)*.05+vec3(.006);vec3 sp=R.y>.02?lamps(p,R,.6)*2.6:vec3(0.);' +
    'vec3 o;float gl=0.;vec3 a=pc;' +
    'if(kk<.5||kk>9.5&&kk<10.5){if(kk>1.)a=stripe;o=a*(amb*1.5+L*(.30+.75*up)+H)*.9;gl=.055+.75*fr;o+=(env*1.1+sp)*gl;float ck=max(0.,dot(R,normalize(vec3(.62,.34,-.7))));o+=vec3(.5,.48,.6)*pow(ck,60.)*.35;}' +
    'else if(kk<1.5)o=vec3(.035)*(amb*1.6+L+H)+(env+sp)*(.02+.2*fr);' +
    'else if(kk<2.5)o=vec3(.006,.007,.012)+(env*1.25+sp*1.3)*(.085+.8*fr);' +
    'else if(kk<3.5)o=rim*(amb*1.4+L*.6+H)*.7+(env*1.4+sp)*(.22+.5*fr);' +
    'else if(kk<4.5){vec2 g=abs(fract(lp.zy*vec2(7.5,9.))-.5);float cell=smoothstep(.5,.38,max(g.x,g.y));float core=smoothstep(.36,.05,length(g));o=vec3(.16,.004,.008)*(amb*2.+L*.6+.10)+vec3(1.,.035,.022)*(st.y*(.05+.16*cell+.42*core)+st.x*(.5+1.2*cell+2.8*core))+(env+sp)*.10;}' +
    'else if(kk<5.5)o=vec3(.35,.36,.4)*(amb*2.+L+H)+vec3(1.,.93,.80)*st.y*3.4+(env+sp)*.12;' +
    'else if(kk<6.5)o=vec3(.5,.18,.02)*(amb*2.+L+H)+vec3(1.,.42,.05)*st.y*.45;' +
    'else if(kk<7.5)o=vec3(.022)*(amb*2.+L+H*1.2)+env*.03*fr;' +
    'else if(kk<8.5)o=vec3(.62,.62,.55)*(amb*2.+L*.7+H+.10*st.y);' +
    'else if(kk<9.5)o=vec3(.006)*(amb+L);' +
    'else o=vec3(.4)*(amb*2.+L*.5)+vec3(1.)*st.z*2.4;' +
    'if(st.w>.01){float f=1.-abs(dot(N,V));o=vec3(.55,.32,1.)*(.10+1.4*f*f)*(.8+.2*sin(p.y*30.-t*6.));gl_FragColor=vec4(o*st.w,1.);return;}' +
    'gl_FragColor=vec4(haze(o,p,cameraPosition),1.);}';
  HS.carMat = function (paint, opt) { opt = opt || {}; return HS.mat(VS, 'uniform float lmY;' + FS, { paint: { value: new T.Color(paint || '#ffffff') }, state: { value: new T.Vector4(0, 1, 0, opt.ghost ? 1 : 0) }, stripe: { value: new T.Color(opt.stripe || '#15151c') }, rim: { value: new T.Color(opt.rim || '#b9bcc4') }, lmY: { value: 0 } }, opt.ghost ? { transparent: true, depthWrite: false, blending: T.AdditiveBlending } : { side: T.DoubleSide }); };
  var cache = {}, lin = HS.lin = function (hex) { return new T.Color(hex); };
  HS.kitFor = function (S, extra) { return Object.assign({ pipe: S.ex | 0, stripe: S.wt > 1, scoop: S.turbo > 0, wide: S.ty > 1, skirt: S.ty > 0 || S.turbo > 1, lip: S.bk > 1.05, wing: S.turbo > 2 ? 2 : S.ex > 1 || S.turbo > 1 ? 1 : 0 }, extra || {}); };
  // A drivable car: body on springs, four wheels, contact shadow and underglow
  HS.Car3D = function (shape, S, look, ghost) {
    var g = this.g = new T.Group(), body = this.body = new T.Group(), kit = HS.kitFor(S), key = shape + JSON.stringify(kit), wk = shape + look.wheel; this.S = S; this.shape = shape;
    var geo = cache[key] || (cache[key] = HS.carGeo(shape, S, kit)), wg = cache[wk] || (cache[wk] = HS.wheelGeo(S.rw, .115, look.wheel | 0)); this.mat = HS.carMat(look.paint || S.paint, { ghost: ghost, stripe: look.stripe, rim: look.rim });
    var m = new T.Mesh(geo, this.mat); m.renderOrder = ghost ? 8 : 1; body.add(m); g.add(body); this.wheels = []; var P = SHAPES[shape], tw = P.half.reduce(function (a, b) { return Math.max(a, b[1]); }, 0) - (kit.wide ? .05 : .085);
    for (var i = 0; i < 4; i++) { var h = new T.Group(), w = new T.Mesh(wg, this.mat); w.renderOrder = ghost ? 8 : 1; if (i & 1) w.rotation.y = Math.PI; h.add(w); h.position.set(P.ax[i >> 1], S.rw, i & 1 ? -tw : tw); g.add(h); this.wheels.push({ h: h, w: w, s: i & 1 ? -1 : 1 }); }
    if (!ghost) { this.sh = new T.Mesh(shadowGeo(), shadowMat()); this.sh.scale.set(P.top[0][0] - P.top[P.top.length - 1][0] + .9, 1, tw * 2 + 1.1); this.sh.position.set((P.top[0][0] + P.top[P.top.length - 1][0]) / 2, .025, 0); this.sh.renderOrder = 4; g.add(this.sh); this.gm = glowMat(look.glow); this.gl = new T.Mesh(shadowGeo(), this.gm); this.gl.scale.set(8.2, 1, 5.4); this.gl.position.y = .035; this.gl.renderOrder = 5; this.gl.visible = !!look.glow; g.add(this.gl); }
    this.roll = this.pitch = this.vr = this.vp = this.heave = this.vh = 0; g.rotation.order = 'YXZ';
  };
  var sg = null, sm = null; function shadowGeo() { if (!sg) { sg = new T.PlaneGeometry(1, 1); sg.rotateX(-Math.PI / 2); } return sg; }
  var pv = 'varying vec2 q;varying vec3 w;void main(){q=uv*2.-1.;vec4 a=modelMatrix*\n#ifdef USE_INSTANCING\ninstanceMatrix*\n#endif\nvec4(position,1.);w=a.xyz;gl_Position=projectionMatrix*viewMatrix*a;}';
  function shadowMat() { return sm || (sm = new T.ShaderMaterial({ vertexShader: pv, fragmentShader: 'varying vec2 q;void main(){vec2 a=abs(q);float d=length(max(a-vec2(.62,.42),0.)/vec2(.38,.58));gl_FragColor=vec4(0.,0.,0.,.86*(1.-smoothstep(0.,1.,d)));}', transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); } HS.shadowMat = shadowMat; HS.flatQuad = shadowGeo;
  HS.glowMat = glowMat; function glowMat(c) { return new T.ShaderMaterial({ uniforms: { c: { value: new T.Color(c || '#000') }, k: { value: 1 } }, vertexShader: pv, fragmentShader: 'uniform vec3 c;uniform float k;varying vec2 q;void main(){float d=length(q*vec2(1.05,1.));float e=smoothstep(1.,.35,d);gl_FragColor=vec4(c*e*e*.42*k,1.);}', transparent: true, depthWrite: false, blending: T.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }); }
  // c needs x y z psi and, if it has them, ax ay delta wheelRot rearRot gx gz
  HS.Car3D.prototype.pose = function (c, dt, amp) {
    var g = this.g; g.position.set(c.x, c.y || 0, c.z); g.rotation.y = -c.psi; amp = amp || 1; var cs = Math.cos(c.psi), sn = Math.sin(c.psi);
    if (c.gx || c.gz) { g.rotation.z = Math.atan(c.gx * cs + c.gz * sn); g.rotation.x = -Math.atan(c.gz * cs - c.gx * sn) * -1; } else g.rotation.x = g.rotation.z = 0;
    // body on springs: leans out of the slide, squats on the gas, and overshoots when you flick it
    dt = Math.min(dt, .04); var tr = clamp((c.ay || 0) * .0105, -.12, .12) * amp, tp = clamp((c.ax || 0) * .0052, -.05, .05) * amp, k = 130, d = 11; this.vr += ((tr - this.roll) * k - this.vr * d) * dt; this.roll += this.vr * dt; this.vp += ((tp - this.pitch) * k - this.vp * d) * dt; this.pitch += this.vp * dt; this.vh += (-this.heave * 160 - this.vh * 12) * dt; this.heave += this.vh * dt;
    this.body.rotation.x = -this.roll; this.body.rotation.z = this.pitch; this.body.position.y = this.heave; for (var i = 0; i < 4; i++) { var w = this.wheels[i]; w.h.rotation.y = i < 2 ? -(c.delta || 0) : 0; w.w.rotation.z = (i < 2 ? c.wheelRot || 0 : c.rearRot || c.wheelRot || 0) * w.s; }
  };
  HS.KIND = K;
})();
