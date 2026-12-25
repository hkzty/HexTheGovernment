// The map: roads, lake, hills, junctions, what the ground is, what is solid, and how to get from A to B.
// x runs east, z runs south, metres, about one third of real scale. Public places and street names only.
// Roads are written as a few points; junctions are found from the geometry, nothing else to wire up.
(function () {
  'use strict';
  var HS = window.HS = window.HS || {}, hyp = Math.hypot, M = HS.map = {};
  var clamp = HS.clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var lerp = HS.lerp = function (a, b, t) { return a + (b - a) * t; };
  var wrap = HS.wrap = function (a) { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
  var smooth = HS.smooth = function (a, b, v) { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
  HS.rng = function (s) { return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };

  var CITY = M.CITY = [0, -360], CAP = M.CAP = [210, 520], RUS = M.RUS = [720, -110], WAR = M.WAR = [560, -600], WODEN = M.WODEN = [-520, 1000];
  var AIN = M.AIN = [740, -900], BLACK = M.BLACK = [-660, -720], RED = M.RED = [260, 900];
  M.BOUND = 1350; M.SHOULDER = 1.6; M.LAMP = 30;
  var toward = M.toward = function (a, b, d) { var dx = b[0] - a[0], dz = b[1] - a[1], l = hyp(dx, dz); return [a[0] + dx / l * d, a[1] + dz / l * d]; };
  function ray(a, b, r0, r1) { var l = hyp(b[0] - a[0], b[1] - a[1]); return [toward(a, b, r0), toward(a, b, l - r1)]; }
  function ring(c, r) { var p = [], i; for (i = 0; i < 16; i++) p.push([c[0] + Math.cos(i / 16 * 6.2832) * r, c[1] + Math.sin(i / 16 * 6.2832) * r]); return p; }
  function pol(c, r, deg) { return [c[0] + Math.cos(deg / 57.2958) * r, c[1] + Math.sin(deg / 57.2958) * r]; }

  // Hills: x, z, radius, height
  var HILLS = M.HILLS = [[AIN[0], AIN[1], 270, 74], [BLACK[0], BLACK[1], 280, 118], [RED[0], RED[1], 150, 44]];
  var ANZAC0 = [385, -40], ANZAC1 = toward(WAR, ANZAC0, 24);

  // name, half width, points, loop. Wider than 8.5 m gets a grass median. drift: a roundabout you can claim.
  M.DEFS = [
    { name: 'Vernon Circle', hw: 7.5, pts: ring(CITY, 40), loop: true, claim: 1 },
    { name: 'London Circuit', hw: 6.5, pts: ring(CITY, 115), loop: true },
    { name: 'Capital Circle', hw: 6.5, pts: ring(CAP, 85), loop: true, claim: 1 },
    { name: 'State Circle', hw: 7.5, pts: ring(CAP, 150), loop: true, claim: 1 },
    { name: 'Russell Circle', hw: 7, pts: ring(RUS, 27), loop: true, claim: 1 },
    { name: 'Anzac Circle', hw: 7, pts: ring(WAR, 25), loop: true, claim: 1 },
    { name: 'Woden Circle', hw: 7, pts: ring(WODEN, 32), loop: true, claim: 1 },
    { name: 'Northbourne Avenue', hw: 9.5, pts: [[0, -400], [0, -700], [0, -1055]] },
    { name: 'Federal Highway', hw: 6.5, pts: [[0, -1050], [120, -1140], [260, -1240]] },
    { name: 'Antill Street', hw: 6, pts: [[260, -1240], [380, -1200], [440, -1020], [400, -760]] },
    { name: 'Barton Highway', hw: 6.5, pts: [[0, -1050], [-150, -1150], [-300, -1240]] },
    { name: 'Ginninderra Drive', hw: 6.5, pts: [[-300, -1240], [-420, -1190], [-390, -1040], [-310, -880]] },
    { name: 'Clunies Ross Street', hw: 6, pts: [[-310, -880], [-300, -700], [-340, -520], [-400, -380], [-440, -260], [-430, -150]] },
    { name: 'Commonwealth Avenue', hw: 9.5, pts: ray(CITY, CAP, 40, 85) },
    { name: 'Kings Avenue', hw: 9.5, pts: ray(CAP, RUS, 85, 27) },
    { name: 'Constitution Avenue', hw: 9.5, pts: ray(CITY, RUS, 40, 27) },
    { name: 'Anzac Parade', hw: 12, pts: [toward(ANZAC0, WAR, 50), ANZAC1] },
    { name: 'Parkes Way', hw: 8, pts: [[-900, -140], [-650, -150], [-350, -150], [-100, -175], [100, -150], [300, -110], [480, -70], [650, -60], toward(RUS, [650, -60], 27)] },
    { name: 'Lady Denman Drive', hw: 6.5, pts: [[145, 250], [0, 290], [-200, 260], [-420, 230], [-650, 170], [-880, 120]] },
    { name: 'King Edward Terrace', hw: 6.5, pts: [[145, 250], [270, 275], [387, 300]] },
    { name: 'Adelaide Avenue', hw: 9.5, pts: [toward(CAP, [-520, 1000], 150), [-60, 700], [-250, 830], toward(WODEN, [-250, 830], 32)] },
    { name: 'Canberra Avenue', hw: 8, pts: [toward(CAP, [820, 900], 150), [560, 780], [820, 900], [980, 980]] },
    { name: 'Hindmarsh Drive', hw: 7, pts: [[980, 980], [880, 1120], [600, 1170], [300, 1130], [0, 1200]] },
    { name: 'Brisbane Avenue', hw: 6.5, pts: [toward(CAP, [600, 560], 150), [600, 560]] },
    { name: 'Wentworth Avenue', hw: 6.5, pts: [[600, 560], [520, 420], [387, 300]] },
    { name: 'Giles Street', hw: 5.5, pts: [[560, 640], [760, 640]] },
    { name: 'Eyre Street', hw: 5.5, pts: [[560, 720], [760, 720]] },
    { name: 'Kennedy Street', hw: 5.5, pts: [[560, 548], [560, 780]] },
    { name: 'Jardine Street', hw: 5.5, pts: [[680, 540], [680, 834]] },
    { name: 'Cunningham Street', hw: 5.5, pts: [[760, 640], [760, 872]] },
    { name: 'Bowen Drive', hw: 6.5, pts: [toward(RUS, [760, 100], 27), [760, 100], [720, 260], [680, 420], [680, 540]] },
    { name: 'Morshead Drive', hw: 6.5, pts: [toward(RUS, [1000, -170], 27), [1000, -170]] },
    { name: 'Majura Road', hw: 6.5, pts: [[1000, -170], [1110, -240], [1120, -350], [1100, -440]] },
    { name: 'Northcott Drive', hw: 6.5, pts: [toward(RUS, [770, -300], 27), [770, -300], [800, -505]] },
    { name: 'Limestone Avenue', hw: 6.5, pts: [toward(WAR, [400, -760], 25), [400, -760], [200, -900], [0, -1050]] },
    { name: 'Ainslie Avenue', hw: 6.5, pts: [toward(CITY, WAR, 115), [300, -480], toward(WAR, CITY, 25)] },
    { name: 'Fairbairn Avenue', hw: 6.5, pts: [toward(WAR, [900, -480], 25), [900, -480], [1100, -440]] },
    { name: 'Mount Ainslie Drive', hw: 5.5, hill: 1, pts: [[915, -484], pol(AIN, 340, 58), pol(AIN, 280, 50), pol(AIN, 234, 34), pol(AIN, 234, 6), pol(AIN, 222, -9), pol(AIN, 196, -11), pol(AIN, 176, 4), pol(AIN, 172, 40), pol(AIN, 166, 78), pol(AIN, 168, 108), pol(AIN, 148, 120), pol(AIN, 124, 106), pol(AIN, 116, 66), pol(AIN, 108, 20), pol(AIN, 100, -30), pol(AIN, 90, -84), pol(AIN, 74, -142), pol(AIN, 50, -196), pol(AIN, 24, -190)] },
    { name: 'Barry Drive', hw: 7, pts: [toward(CITY, [-400, -380], 115), [-400, -380]] },
    { name: 'Lonsdale Street', hw: 5.5, pts: [[70, -452], [70, -886]] },
    { name: 'Mort Street', hw: 5.5, pts: [[85, -437], [140, -520], [140, -888]] },
    { name: 'Condamine Street', hw: 5.5, pts: [[-70, -452], [-70, -882]] },
    { name: 'Watson Street', hw: 5.5, pts: [[-85, -437], [-140, -520], [-140, -880]] },
    { name: 'Girrahween Street', hw: 5.5, pts: [[-316, -620], [-170, -620], [170, -620], [300, -600], [300, -480]] },
    { name: 'Elouera Street', hw: 5.5, pts: [[-140, -760], [140, -760]] },
    { name: 'Wakefield Avenue', hw: 5.5, pts: [[-310, -880], [-170, -880], [215, -890]] },
    { name: 'Lawson Crescent', hw: 5.5, pts: [[-300, -152], [-330, -90], [-240, -96], [-210, -164]] },
    { name: 'Dunrossil Drive', hw: 5.5, pts: [[-650, 170], [-600, 330], [-500, 400]] },
    { name: 'Novar Street', hw: 5.5, pts: [[-300, 246], [-300, 560], [-252, 832]] },
    { name: 'Hopetoun Circuit', hw: 5.5, pts: [[-420, 230], [-420, 510]] },
    { name: 'Schlich Street', hw: 5.5, pts: [[-500, 400], [-190, 400]] },
    { name: 'Bentham Street', hw: 5.5, pts: [[-500, 400], [-500, 500], [-190, 500], [-190, 400]] },
    { name: 'Melrose Drive', hw: 6.5, pts: [toward(WODEN, [-200, 1150], 32), [-200, 1150], [0, 1200]] },
    { name: 'Yamba Drive', hw: 6.5, pts: [toward(WODEN, [-700, 1150], 32), [-700, 1150]] },
    { name: 'Tuggeranong Parkway', hw: 8, pts: [[-700, 1150], [-840, 1040], [-910, 760], [-900, 420], [-880, 120]] },
    { name: 'Lake Shore', hw: 6, pts: [[-880, 120], [-920, 0], [-900, -140]] }
  ];
  // Open tarmac you can throw a car around on: x, z, half sizes
  M.PADS = [{ name: 'Russell car park', x: 856, z: -330, hx: 74, hz: 60 }, { name: 'Lookout', x: AIN[0], z: AIN[1], hx: 17, hz: 17, round: 1 }];

  // Lake Burley Griffin, clockwise from the dam
  var LAKE = M.LAKE = [[-900, 60], [-760, -20], [-600, -60], [-430, -80], [-330, 20], [-250, 40], [-200, -60], [-60, -120], [60, -90], [200, -60], [330, -20], [420, 0],
    [520, 60], [600, 60], [680, 20], [760, 20], [820, 80], [860, 180], [800, 300], [700, 360], [600, 330], [520, 300], [460, 290], [400, 230], [330, 200],
    [240, 220], [150, 230], [40, 250], [-100, 220], [-300, 200], [-450, 180], [-650, 120], [-820, 110]];
  var inLake = M.inLake = function (x, z) {
    if (z < -130 || z > 370 || x < -910 || x > 870) return false;
    for (var i = 0, n = LAKE.length, j = n - 1, k = false; i < n; j = i++) { var a = LAKE[i], b = LAKE[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) k = !k; }
    return k;
  };

  /* ---- sample the roads every 2 m into a grid ---- */
  var roads = M.roads = [], CELL = 16, grid = {};
  var key = function (x, z) { return (Math.floor((x + 2000) / CELL) << 10) + Math.floor((z + 2000) / CELL); };
  function sample(def, id) {
    var P = def.pts, n = P.length, dense = [], i, j, segs = def.loop ? n : n - 1;
    var cr = function (a, b, c, d, t) { return .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); };
    for (i = 0; i < segs; i++) {
      var a = P[def.loop ? (i + n - 1) % n : Math.max(0, i - 1)], b = P[i], c = P[(i + 1) % n], d = P[def.loop ? (i + 2) % n : Math.min(n - 1, i + 2)], st = Math.max(4, Math.round(hyp(c[0] - b[0], c[1] - b[1]) / 6));
      for (j = 0; j < st; j++) dense.push([cr(a[0], b[0], c[0], d[0], j / st), cr(a[1], b[1], c[1], d[1], j / st)]);
    }
    if (!def.loop) dense.push(P[n - 1]);
    var m = dense.length, cum = [0], len = 0, last = def.loop ? m : m - 1;
    for (i = 1; i <= last; i++) { len += hyp(dense[i % m][0] - dense[i - 1][0], dense[i % m][1] - dense[i - 1][1]); cum.push(len); }
    var N = Math.max(2, Math.round(len / 2)), ds = len / N, k = 0; if (!def.loop) N++;
    var R = { id: id, name: def.name, hw: def.hw, loop: !!def.loop, hill: !!def.hill, claim: !!def.claim, N: N, ds: ds, len: len, x: new Float32Array(N), z: new Float32Array(N), y: new Float32Array(N), tx: new Float32Array(N), tz: new Float32Array(N), k: new Float32Array(N), fl: new Uint8Array(N), links: {} };
    for (i = 0; i < N; i++) { var s = Math.min(i * ds, len - 1e-6); while (cum[k + 1] < s) k++; var f = (s - cum[k]) / (cum[k + 1] - cum[k]), p = dense[k % m], q = dense[(k + 1) % m]; R.x[i] = lerp(p[0], q[0], f); R.z[i] = lerp(p[1], q[1], f); }
    var at = R.at = function (i) { return R.loop ? (i % N + N) % N : clamp(i, 0, N - 1); };
    for (i = 0; i < N; i++) { var i0 = at(i - 1), i1 = at(i + 1), ax = R.x[i1] - R.x[i0], az = R.z[i1] - R.z[i0], l = hyp(ax, az) || 1; R.tx[i] = ax / l; R.tz[i] = az / l; }
    for (i = 0; i < N; i++) { i0 = at(i - 3); i1 = at(i + 3); R.k[i] = wrap(Math.atan2(R.tz[i1], R.tx[i1]) - Math.atan2(R.tz[i0], R.tx[i0])) / (6 * ds); }
    if (R.loop) { R.r = len / 6.28318; R.cx = R.cz = 0; for (i = 0; i < N; i++) { R.cx += R.x[i] / N; R.cz += R.z[i] / N; } }
    return R;
  }
  M.DEFS.forEach(function (d, i) { roads.push(sample(d, i)); });
  // A road that stops just short of another is pulled onto its centreline
  M.DEFS.forEach(function (d, i) {
    if (d.loop) return; var moved = false;
    [0, d.pts.length - 1].forEach(function (e) {
      var p = d.pts[e], best = 1e9, to = null; roads.forEach(function (O, j) { if (j === i || O.hill) return; for (var q = 0; q < O.N; q++) { var D = hyp(O.x[q] - p[0], O.z[q] - p[1]); if (D < best) { best = D; to = [O.x[q], O.z[q]]; } } });
      if (best < 14 && best > .5) { d.pts = d.pts.slice(); d.pts[e] = to; moved = true; }
    });
    if (moved) roads[i] = sample(d, i);
  });

  /* ---- junctions: a sample on another road's tarmac is "covered"; clusters become patches ---- */
  var patches = M.patches = [];
  (function () {
    var i, r, R, ids = [], base = [], q;
    for (r = 0; r < roads.length; r++) { R = roads[r]; base.push(ids.length); for (i = 0; i < R.N; i++) { ids.push(ids.length); var k = key(R.x[i], R.z[i]); (grid[k] || (grid[k] = [])).push(r, i); if (inLake(R.x[i], R.z[i])) R.fl[i] |= 2; } }
    var find = function (a) { while (ids[a] !== a) { ids[a] = ids[ids[a]]; a = ids[a]; } return a; }, union = function (a, b) { a = find(a); b = find(b); if (a !== b) ids[a] = b; };
    for (r = 0; r < roads.length; r++) for (R = roads[r], i = 0; i < R.N; i++) {
      var cx = Math.floor((R.x[i] + 2000) / CELL), cz = Math.floor((R.z[i] + 2000) / CELL), near = {};
      for (var dx = -1; dx <= 1; dx++) for (var dz = -1; dz <= 1; dz++) {
        var cell = grid[((cx + dx) << 10) + cz + dz]; if (!cell) continue;
        for (q = 0; q < cell.length; q += 2) {
          var r2 = cell[q], i2 = cell[q + 1]; if (r2 === r) continue; var O = roads[r2], d = hyp(R.x[i] - O.x[i2], R.z[i] - O.z[i2]);
          if (d < O.hw + 1.5) { R.fl[i] |= 1; union(base[r] + i, base[r2] + i2); } else if (d < R.hw + 1.5) union(base[r] + i, base[r2] + i2);
          if (d < 3.2 && (!near[r2] || d < near[r2][1])) near[r2] = [i2, d];
        }
      }
      for (var nk in near) (R.links[i] || (R.links[i] = [])).push(+nk, near[nk][0], near[nk][1]);
    }
    for (r = 0; r < roads.length; r++) { R = roads[r]; for (i = 1; i < R.N; i++) if (R.fl[i] & R.fl[i - 1] & 1) union(base[r] + i, base[r] + i - 1); if (R.loop && R.fl[0] & R.fl[R.N - 1] & 1) union(base[r], base[r] + R.N - 1); }
    var cl = {};
    for (r = 0; r < roads.length; r++) for (R = roads[r], i = 0; i < R.N; i++) if (R.fl[i] & 1) { var c = cl[find(base[r] + i)] || (cl[find(base[r] + i)] = { x: 0, z: 0, n: 0, m: [] }); c.x += R.x[i]; c.z += R.z[i]; c.n++; c.m.push(r, i); }
    Object.keys(cl).forEach(function (k) {
      var c = cl[k], x = c.x / c.n, z = c.z / c.n, rad = 0; for (q = 0; q < c.m.length; q += 2) { var Q = roads[c.m[q]], j = c.m[q + 1]; rad = Math.max(rad, hyp(Q.x[j] - x, Q.z[j] - z) + Q.hw + Q.ds + .4); }
      patches.push([x, z, rad, c.m[0]]);
    });
  })();
  var pgrid = {}; patches.forEach(function (p, i) { var e = p[2], a, b; for (a = Math.floor((p[0] - e + 2000) / 32); a <= Math.floor((p[0] + e + 2000) / 32); a++) for (b = Math.floor((p[1] - e + 2000) / 32); b <= Math.floor((p[1] + e + 2000) / 32); b++) (pgrid[(a << 10) + b] || (pgrid[(a << 10) + b] = [])).push(i); });

  var nr = [0, 0, 0];
  // Nearest road sample: [road, index, distance]. The array is reused, copy what you keep.
  var nearest = M.nearest = function (x, z, reach) {
    var cx = Math.floor((x + 2000) / CELL), cz = Math.floor((z + 2000) / CELL), best = 1e18, br = -1, bi = 0, a, b, q; reach = reach || 1;
    for (a = -reach; a <= reach; a++) for (b = -reach; b <= reach; b++) { var c = grid[((cx + a) << 10) + cz + b]; if (c) for (q = 0; q < c.length; q += 2) { var R = roads[c[q]], i = c[q + 1], ex = x - R.x[i], ez = z - R.z[i], d = ex * ex + ez * ez; if (d < best) { best = d; br = c[q]; bi = i; } } }
    if (br < 0) { if (reach < 8) return nearest(x, z, reach * 2); for (q = 0; q < roads.length; q++) for (var S = roads[q], j = 0; j < S.N; j += 3) { var fx = x - S.x[j], fz = z - S.z[j], e = fx * fx + fz * fz; if (e < best) { best = e; br = q; bi = j; } } }
    nr[0] = br; nr[1] = bi; nr[2] = Math.sqrt(best); return nr;
  };
  var onPad = M.onPad = function (x, z, m) { for (var i = 0; i < M.PADS.length; i++) { var p = M.PADS[i], ax = Math.abs(x - p.x), az = Math.abs(z - p.z); m = m || 0; if (p.round ? hyp(ax, az) < p.hx + m : ax < p.hx + m && az < p.hz + m) return p; } return null; };
  // 1 on tarmac, 0 on grass
  M.surface = function (x, z) {
    var n = nearest(x, z); if (n[2] < roads[n[0]].hw + 1.2) return 1; var c = pgrid[(Math.floor((x + 2000) / 32) << 10) + Math.floor((z + 2000) / 32)], i;
    if (c) for (i = 0; i < c.length; i++) { var p = patches[c[i]], dx = x - p[0], dz = z - p[1]; if (dx * dx + dz * dz < p[2] * p[2]) return 1; }
    return onPad(x, z) ? 1 : 0;
  };
  M.inPatch = function (x, z, m) { for (var i = 0; i < patches.length; i++) if (hyp(x - patches[i][0], z - patches[i][1]) < patches[i][2] + m) return true; return false; };

  /* ---- height: flat except the hills; the hill road is cut into the slope ---- */
  function bare(x, z) { var y = 0; for (var i = 0; i < HILLS.length; i++) { var H = HILLS[i], d = hyp(x - H[0], z - H[1]) / H[2]; if (d < 1) { var t = 1 - d; y = Math.max(y, H[3] * t * t * (1.9 - .9 * t) + Math.sin(x * .031 + z * .017) * Math.sin(z * .027) * 3 * t); } } return y; }
  var top = HILLS[0], hillRoad = null;
  roads.forEach(function (R) { if (!R.hill) return; hillRoad = R; var i, k; var y1 = bare(R.x[R.N - 1], R.z[R.N - 1]) - 3; for (i = 0; i < R.N; i++) { var f = i * R.ds; R.y[i] = lerp(bare(R.x[i], R.z[i]), y1 * smooth(120, R.len - 60, f) , .72) * smooth(20, 200, f); } for (k = 0; k < 500; k++) for (i = 1; i < R.N - 1; i++) R.y[i] = (R.y[i - 1] + 2 * R.y[i] + R.y[i + 1]) / 4; });
  var peak = hillRoad ? hillRoad.y[hillRoad.N - 1] : 0; M.peak = peak;
  M.height = function (x, z) {
    var y = bare(x, z); if (hyp(x - top[0], z - top[1]) > top[2] + 20) return y;
    var cx = Math.floor((x + 2000) / CELL), cz = Math.floor((z + 2000) / CELL), a, b, q, w = 0, s = 0, best = 1e9;
    for (a = -1; a <= 1; a++) for (b = -1; b <= 1; b++) { var c = grid[((cx + a) << 10) + cz + b]; if (c) for (q = 0; q < c.length; q += 2) { if (c[q] !== hillRoad.id) continue; var i = c[q + 1], ex = x - hillRoad.x[i], ez = z - hillRoad.z[i], d = ex * ex + ez * ez, g = 1 / (d * d + .5); w += g; s += g * hillRoad.y[i]; if (d < best) best = d; } }
    if (w > 0) y = lerp(s / w, y, smooth(hillRoad.hw + 1.8, hillRoad.hw + 15, Math.sqrt(best)));
    var dp = hyp(x - AIN[0], z - AIN[1]); return lerp(peak, y, smooth(19, 32, dp));
  };

  /* ---- solid things: turned boxes and discs in a 32 m grid ---- */
  var og = {}, boxes = M.boxes = [], discs = M.discs = [], big = [];
  function put(id, x, z, e) { for (var a = Math.floor((x - e + 2000) / 32); a <= Math.floor((x + e + 2000) / 32); a++) for (var b = Math.floor((z - e + 2000) / 32); b <= Math.floor((z + e + 2000) / 32); b++) (og[(a << 10) + b] || (og[(a << 10) + b] = [])).push(id); }
  M.addBox = function (x, z, tx, tz, hl, hd) { put(boxes.length, x, z, hyp(hl, hd) + 2); boxes.push(x, z, tx, tz, hl, hd); };
  M.addDisc = function (x, z, r) { if (r > 28) { big.push(x, z, r); return; } put(-1 - discs.length, x, z, r + 2); discs.push(x, z, r); return discs.length - 3; };
  // Lamp posts fold when they are hit square on: world.js keeps the picture, these keep the solid part
  M.posts = {}; M.fell = function (id) { discs[id + 2] = -99; }; M.raise = function (id) { discs[id + 2] = .12; };
  var ho = [0, 0, 0, 0, 0];
  // Pushes a disc out of whatever it overlaps: [nx, nz, depth] or null
  M.pushOut = function (x, z, rad) {
    var c = og[(Math.floor((x + 2000) / 32) << 10) + Math.floor((z + 2000) / 32)], best = 0, bx = 0, bz = 0, thin = 0, who = -1, q;
    var disc = function (ox, oz, r, id) { var ex = x - ox, ez = z - oz, d = hyp(ex, ez), p = r + rad - d; if (p > best && d > 1e-6) { best = p; thin = r < .2 ? 1 : 0; who = id; bx = ex / d; bz = ez / d; } };
    if (c) for (q = 0; q < c.length; q++) {
      var id = c[q]; if (id < 0) { id = -1 - id; disc(discs[id], discs[id + 1], discs[id + 2], id); continue; }
      var tx = boxes[id + 2], tz = boxes[id + 3], ex = x - boxes[id], ez = z - boxes[id + 1], l = ex * tx + ez * tz, d = ez * tx - ex * tz, pl = boxes[id + 4] + rad - Math.abs(l), pd = boxes[id + 5] + rad - Math.abs(d);
      if (pl <= 0 || pd <= 0) continue; if (pl < pd) { if (pl > best) { best = pl; thin = 0; bx = l > 0 ? tx : -tx; bz = l > 0 ? tz : -tz; } } else if (pd > best) { best = pd; thin = 0; bx = d > 0 ? -tz : tz; bz = d > 0 ? tx : -tx; }
    }
    for (q = 0; q < big.length; q += 3) disc(big[q], big[q + 1], big[q + 2], -1);
    if (best <= 0) return null; ho[0] = bx; ho[1] = bz; ho[2] = best; ho[3] = thin; ho[4] = who; return ho;
  };

  /* ---- shortest way by road, as a smooth line of points every 4 m ---- */
  // Small rings only run clockwise, the way Australian roundabouts do.
  var off = [], total = 0; roads.forEach(function (R) { off.push(total); total += R.N; });
  var owner = new Uint16Array(total); roads.forEach(function (R, r) { for (var i = 0; i < R.N; i++) owner[off[r] + i] = r; });
  function heap() { var h = []; return { n: function () { return h.length; }, push: function (d, v) { var i = h.length; h.push([d, v]); while (i) { var p = (i - 1) >> 1; if (h[p][0] <= h[i][0]) break; var t = h[p]; h[p] = h[i]; h[i] = t; i = p; } }, pop: function () { var r = h[0], l = h.pop(); if (h.length) { h[0] = l; for (var i = 0; ;) { var a = 2 * i + 1, b = a + 1, m = i; if (a < h.length && h[a][0] < h[m][0]) m = a; if (b < h.length && h[b][0] < h[m][0]) m = b; if (m === i) break; var t = h[m]; h[m] = h[i]; h[i] = t; i = m; } } return r; } }; }
  M.leg = function (ax, az, bx, bz) {
    var n = nearest(ax, az), s = off[n[0]] + n[1]; n = nearest(bx, bz); var e = off[n[0]] + n[1], dist = new Float64Array(total).fill(1e9), prev = new Int32Array(total).fill(-1), seen = new Uint8Array(total), H = heap(), hh = function (v) { var R = roads[owner[v]], i = v - off[owner[v]]; return hyp(R.x[i] - bx, R.z[i] - bz) * .98; }; dist[s] = 0; H.push(0, s);
    while (H.n()) {
      var t = H.pop(), v = t[1]; if (seen[v]) continue; seen[v] = 1; if (v === e) break; var r = owner[v], R = roads[r], i = v - off[r];
      var go = function (u, d) { d += dist[v]; if (d < dist[u]) { dist[u] = d; prev[u] = v; H.push(d + hh(u), u); } };
      if (R.loop || i < R.N - 1) go(off[r] + (i + 1) % R.N, R.ds); if (R.loop ? R.r > 100 : i > 0) go(off[r] + (i + R.N - 1) % R.N, R.ds);
      var L = R.links[i]; if (L) for (var q = 0; q < L.length; q += 3) go(off[L[q]] + L[q + 1], L[q + 2] + 5);
    }
    var out = []; for (v = e; v >= 0; v = prev[v]) { r = owner[v]; out.push([roads[r].x[v - off[r]], roads[r].z[v - off[r]], roads[r].hw]); } return out.reverse();
  };
  M.path = function (pts, loop) {
    var raw = [], i, k, a, b; for (i = 0; i < pts.length - (loop ? 0 : 1); i++) { a = pts[i]; b = pts[(i + 1) % pts.length]; var L = M.leg(a[0], a[1], b[0], b[1]); if (raw.length) L.shift(); raw = raw.concat(L); }
    // drop any doubling back at the joins, then resample and round the corners off
    for (i = 0; i < raw.length - 40; i++) for (k = 40; k > 3; k--) if (hyp(raw[i][0] - raw[i + k][0], raw[i][1] - raw[i + k][1]) < 2.6) { raw.splice(i + 1, k - 1); break; }
    var P = [], acc = 0, px = raw[0][0], pz = raw[0][1]; P.push(raw[0].slice());
    for (i = 1; i < raw.length; i++) { var dx = raw[i][0] - px, dz = raw[i][1] - pz, d = hyp(dx, dz); while (acc + d >= 4) { var f = (4 - acc) / d; px += dx * f; pz += dz * f; P.push([px, pz, raw[i][2]]); dx = raw[i][0] - px; dz = raw[i][1] - pz; d = hyp(dx, dz); acc = 0; } acc += d; px = raw[i][0]; pz = raw[i][1]; }
    var n = P.length, id = function (i) { return loop ? (i + n) % n : clamp(i, 0, n - 1); };
    for (k = 0; k < 6; k++) { var Q = P.map(function (p, i) { if (!loop && (i === 0 || i === n - 1)) return p; var u = P[id(i - 1)], w = P[id(i + 1)]; return [(u[0] + 2 * p[0] + w[0]) / 4, (u[1] + 2 * p[1] + w[1]) / 4, p[2]]; }); P = Q; }
    var o = { n: n, loop: !!loop, x: new Float32Array(n), z: new Float32Array(n), y: new Float32Array(n), tx: new Float32Array(n), tz: new Float32Array(n), k: new Float32Array(n), hw: new Float32Array(n), id: id };
    for (i = 0; i < n; i++) { o.x[i] = P[i][0]; o.z[i] = P[i][1]; o.hw[i] = P[i][2]; o.y[i] = M.height(P[i][0], P[i][1]); a = P[id(i - 1)]; b = P[id(i + 1)]; d = hyp(b[0] - a[0], b[1] - a[1]) || 1; o.tx[i] = (b[0] - a[0]) / d; o.tz[i] = (b[1] - a[1]) / d; }
    for (i = 0; i < n; i++) { a = id(i - 2); b = id(i + 2); o.k[i] = wrap(Math.atan2(o.tz[b], o.tx[b]) - Math.atan2(o.tz[a], o.tx[a])) / 16; }
    o.len = n * 4; return o;
  };
  // Middle of the left-hand carriageway, metres left of the centreline
  M.keepLeft = function (hw) { var mw = hw > 11 ? 3.1 : hw > 8.6 ? 1.55 : 0; return mw ? mw + (hw - mw) * .48 : 0; };
  // Which roundabout is this point on, if any
  M.ringAt = function (x, z) { for (var i = 0; i < roads.length; i++) { var R = roads[i]; if (!R.claim) continue; var d = hyp(x - R.cx, z - R.cz); if (d > R.r - R.hw - 3 && d < R.r + R.hw + 4) return R; } return null; };
})();
