// The fight. Movement, shooting, enemy behaviour, waves. No drawing: it pushes events that fx, audio and hud read.
(function (g) {
  var SP = g.SP, clamp = SP.clamp, wrap = SP.wrap, hyp = Math.hypot, PL = SP.PLAYER, CELL = .75;

  function Sim(o) {
    o = o || {};
    this.rnd = SP.rng(o.seed || 1); this.ev = []; this.t = 0; this.stage = o.stage || 0; this.loop = o.loop || 0; this.easy = !!o.easy;
    this.score = 0; this.kills = 0; this.heads = 0; this.shots = 0; this.hits = 0; this.best = 0; this.taken = 0; this.nid = 1; this.assist = 0;
    this.up = {}; this.audit = 0; this.combo = 0; this.comboT = 0; this.over = false; this.won = false;
    this.p = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: 0, hp: PL.hp, max: PL.hp, w: 0, last: 0, cd: 0, inv: 0, dash: 1, dashT: 0, dashCd: 0, dx: 0, dz: 0, ground: true, coyote: 0, jumpBuf: 0, own: [true, false, false, false, false], ammo: [Infinity, 0, 0, 0, 0], step: 0, dodge: 0, strike: 0 };
    this.enter(this.stage);
  }
  var S = Sim.prototype; SP.Sim = Sim;
  S.emit = function (k, o) { o = o || {}; o.k = k; this.ev.push(o); return o; };
  S.drain = function () { var e = this.ev; this.ev = []; return e; };
  S.u = function (id) { return this.up[id] || 0; };

  // ---- place
  S.enter = function (i) {
    this.stage = i; this.def = SP.STAGES[i]; var a = this.a = SP.ARENAS[this.def.arena](), p = this.p; this.solids = a.solids; this.wave = 0; this.phase = 'intro'; this.phaseT = 2.2;
    this.foes = []; this.shotsF = []; this.haz = []; this.items = []; this.queue = []; this.boss = null; this.gift = null; this.auditT = 0; this.auditQ = [];
    p.x = a.start.x; p.z = a.start.z; p.y = 0; p.vx = p.vy = p.vz = 0; p.yaw = a.start.yaw; p.pitch = 0; p.inv = 0; p.dashT = 0;
    this.grid(); this.flowT = 0; this.setupWave();
  };
  S.setupWave = function () {
    var d = this.def, w = this.wave, gift; this.queue = []; this.spawnT = .2; this.phase = 'intro'; this.phaseT = w ? 1.5 : 2.2; this.shotsF = []; this.haz = [];
    if (w < d.waves.length) {
      var m = d.waves[w].mix, k, i, grunts = [], rest = [];
      for (k in m) for (i = 0; i < Math.round(m[k] * (1 + this.loop * .35)); i++) (k === 'politician' ? grunts : rest).push(k);
      for (i = rest.length - 1; i > 0; i--) { var j = (this.rnd() * (i + 1)) | 0, t = rest[i]; rest[i] = rest[j]; rest[j] = t; }
      // Open with the easy ones, then mix the rest through
      var q = grunts.splice(0, Math.min(3, grunts.length)); while (grunts.length || rest.length) { if (rest.length && (!grunts.length || this.rnd() < rest.length / (rest.length + grunts.length))) q.push(rest.pop()); else q.push(grunts.pop()); }
      this.queue = q; this.total = q.length; gift = d.gift[w];
    } else { this.total = 1; }
    if (gift && !this.p.own[SP.W[gift]]) this.gift = { w: SP.W[gift], x: this.a.pedestal.x, z: this.a.pedestal.z, t: 0 };
    this.emit('wave', { stage: this.stage, wave: w, boss: w >= d.waves.length });
  };
  S.nextWave = function () {
    if (this.gift) { this.give(this.gift.w); this.gift = null; }
    if (this.wave >= this.def.waves.length) { if (this.stage + 1 >= SP.STAGES.length) { this.loop++; this.enter(0); } else this.enter(this.stage + 1); }
    else { this.wave++; this.setupWave(); }
  };
  S.left = function () { var n = this.queue.length; for (var i = 0; i < this.foes.length; i++) if (!this.foes[i].minor) n++; return n; };

  // ---- walls
  S.resolve = function (o, r, y, step) {
    var i, s, a = this.a, hit = false, dx, dz, d, px, pz;
    for (i = 0; i < this.solids.length; i++) {
      s = this.solids[i]; if (y >= s.y1 - step || y + 1.7 <= s.y0) continue;
      if (s.c) { dx = o.x - s.x; dz = o.z - s.z; d = hyp(dx, dz); if (d < s.r + r) { if (d < 1e-5) { dx = 1; d = 1; } o.x = s.x + dx / d * (s.r + r); o.z = s.z + dz / d * (s.r + r); hit = true; } }
      else {
        px = clamp(o.x, s.x0, s.x1); pz = clamp(o.z, s.z0, s.z1); dx = o.x - px; dz = o.z - pz; d = dx * dx + dz * dz;
        if (d > r * r) continue; hit = true;
        if (d > 1e-9) { d = Math.sqrt(d); o.x = px + dx / d * r; o.z = pz + dz / d * r; }
        else { var l = o.x - s.x0, q = s.x1 - o.x, u = o.z - s.z0, v = s.z1 - o.z, m = Math.min(l, q, u, v); if (m === l) o.x = s.x0 - r; else if (m === q) o.x = s.x1 + r; else if (m === u) o.z = s.z0 - r; else o.z = s.z1 + r; }
      }
    }
    var bx = a.hx - r, bz = a.hz - r; if (o.x < -bx) { o.x = -bx; hit = true; } if (o.x > bx) { o.x = bx; hit = true; } if (o.z < -bz) { o.z = -bz; hit = true; } if (o.z > bz) { o.z = bz; hit = true; }
    return hit;
  };
  S.floorAt = function (x, z, r, y) {
    var top = 0, s, i, dx, dz; for (i = 0; i < this.solids.length; i++) { s = this.solids[i]; if (s.y1 > y + .36 || s.y1 < top) continue; if (s.c) { if (hyp(x - s.x, z - s.z) < s.r + r * .5) top = s.y1; } else { dx = x - clamp(x, s.x0, s.x1); dz = z - clamp(z, s.z0, s.z1); if (dx * dx + dz * dz < r * r * .25) top = s.y1; } } return top;
  };
  // Distance along a ray to the first wall, floor or solid. Fills this.n with the surface direction.
  S.ray = function (x, y, z, dx, dy, dz, max) {
    var best = max, nx = 0, ny = 0, nz = 0, a = this.a, wh = a.wallH || 7.6, i, s, t, t0, t1, ax, k, inv;
    if (dy < -1e-6) { t = -y / dy; if (t >= 0 && t < best) { best = t; nx = 0; ny = 1; nz = 0; } }
    if (dx) { t = ((dx > 0 ? a.hx : -a.hx) - x) / dx; if (t >= 0 && t < best && y + dy * t < wh) { best = t; nx = dx > 0 ? -1 : 1; ny = nz = 0; } }
    if (dz) { t = ((dz > 0 ? a.hz : -a.hz) - z) / dz; if (t >= 0 && t < best && y + dy * t < wh) { best = t; nz = dz > 0 ? -1 : 1; nx = ny = 0; } }
    for (i = 0; i < this.solids.length; i++) {
      s = this.solids[i];
      if (s.c) {
        var ox = x - s.x, oz = z - s.z, A = dx * dx + dz * dz, B = ox * dx + oz * dz, C = ox * ox + oz * oz - s.r * s.r;
        if (A > 1e-9) { var D = B * B - A * C; if (D > 0) { t = (-B - Math.sqrt(D)) / A; if (t > 0 && t < best) { k = y + dy * t; if (k >= s.y0 && k <= s.y1) { best = t; nx = (ox + dx * t) / s.r; nz = (oz + dz * t) / s.r; ny = 0; } } } }
        if (dy < -1e-6 && y > s.y1) { t = (s.y1 - y) / dy; if (t > 0 && t < best && hyp(ox + dx * t, oz + dz * t) < s.r) { best = t; nx = nz = 0; ny = 1; } }
        continue;
      }
      t0 = 0; t1 = best; ax = -1; var lo = [s.x0, s.y0, s.z0], hi = [s.x1, s.y1, s.z1], O = [x, y, z], Dd = [dx, dy, dz], sg = 0;
      for (k = 0; k < 3; k++) {
        if (Math.abs(Dd[k]) < 1e-8) { if (O[k] < lo[k] || O[k] > hi[k]) { t1 = -1; break; } continue; }
        inv = 1 / Dd[k]; var ta = (lo[k] - O[k]) * inv, tb = (hi[k] - O[k]) * inv, sn = -1; if (ta > tb) { t = ta; ta = tb; tb = t; sn = 1; }
        if (ta > t0) { t0 = ta; ax = k; sg = sn; } if (tb < t1) t1 = tb; if (t0 > t1) break;
      }
      if (t0 <= t1 && ax >= 0 && t0 < best) { best = t0; nx = ax === 0 ? sg : 0; ny = ax === 1 ? sg : 0; nz = ax === 2 ? sg : 0; }
    }
    this.n = { x: nx, y: ny, z: nz }; return best;
  };
  S.los = function (ax, ay, az, bx, by, bz) { var dx = bx - ax, dy = by - ay, dz = bz - az, d = hyp(dx, dy, dz) || 1; return this.ray(ax, ay, az, dx / d, dy / d, dz / d, d) >= d - .02; };

  // ---- way-finding: a map of steps to the player that everyone shares
  S.grid = function () {
    var a = this.a, W = this.gw = Math.ceil(a.hx * 2 / CELL), H = this.gh = Math.ceil(a.hz * 2 / CELL), i, j, k, s, x, z, r = .5; this.block = new Uint8Array(W * H); this.dist = new Float32Array(W * H); this.open = [];
    for (j = 0; j < H; j++) for (i = 0; i < W; i++) {
      x = -a.hx + (i + .5) * CELL; z = -a.hz + (j + .5) * CELL; var b = Math.abs(x) > a.hx - .45 || Math.abs(z) > a.hz - .45;
      for (k = 0; k < this.solids.length && !b; k++) { s = this.solids[k]; if (s.y0 > 1.6 || s.y1 < .4) continue; if (s.c) b = hyp(x - s.x, z - s.z) < s.r + r; else b = x > s.x0 - r && x < s.x1 + r && z > s.z0 - r && z < s.z1 + r; }
      this.block[j * W + i] = b ? 1 : 0; if (!b) this.open.push([x, z]);
    }
  };
  S.cell = function (x, z) { return [clamp(((x + this.a.hx) / CELL) | 0, 0, this.gw - 1), clamp(((z + this.a.hz) / CELL) | 0, 0, this.gh - 1)]; };
  S.flow = function () {
    var W = this.gw, H = this.gh, D = this.dist, q = this.q || (this.q = []), c = this.cell(this.p.x, this.p.z), h = 0, i, j, n, a, b, m; D.fill(1e6); q.length = 0; i = c[1] * W + c[0]; D[i] = 0; q.push(i);
    while (h < q.length) { n = q[h++]; i = n % W; j = (n / W) | 0; for (b = -1; b < 2; b++) for (a = -1; a < 2; a++) { if (!a && !b || i + a < 0 || j + b < 0 || i + a >= W || j + b >= H) continue; m = n + b * W + a; if (this.block[m] || (a && b && (this.block[n + a] || this.block[n + b * W]))) continue; var d = D[n] + (a && b ? 1.414 : 1); if (d < D[m] - .01) { var fresh = D[m] > 1e5; D[m] = d; if (fresh) q.push(m); } } }
  };
  // Direction down the map from a spot (away = up it)
  S.flowDir = function (x, z, away) {
    var c = this.cell(x, z), W = this.gw, a, b, m, best = away ? -1 : 1e9, ox = 0, oz = 0, v; for (b = -1; b < 2; b++) for (a = -1; a < 2; a++) { if (!a && !b) continue; var i = c[0] + a, j = c[1] + b; if (i < 0 || j < 0 || i >= W || j >= this.gh) continue; m = j * W + i; if (this.block[m] || (a && b && (this.block[c[1] * W + i] || this.block[j * W + c[0]]))) continue; v = this.dist[m]; if (v > 1e5) continue; if (away ? v > best : v < best) { best = v; ox = a; oz = b; } }
    var l = hyp(ox, oz) || 1; return [ox / l, oz / l];
  };

  // ---- player
  S.speedMul = function () { return 1 + .08 * this.u('steelcaps'); };
  S.maxAmmo = function (i) { return Math.round(SP.WEAPONS[i].ammo * (1 + .5 * this.u('longservice'))); };
  S.give = function (i) { var p = this.p; p.own[i] = true; p.ammo[i] = Math.min(this.maxAmmo(i), p.ammo[i] + SP.WEAPONS[i].start); this.swap(i); this.emit('gift', { w: i }); };
  S.swap = function (i) { var p = this.p; if (i === p.w || !p.own[i]) return; if (i && p.ammo[i] <= 0) { this.emit('dry', { w: i }); return; } p.last = p.w; p.w = i; p.cd = Math.max(p.cd, .16); this.emit('swap', { w: i }); };
  S.cycle = function (d) { var p = this.p, i = p.w, n; for (n = 0; n < 5; n++) { i = (i + d + 5) % 5; if (p.own[i] && (i === 0 || p.ammo[i] > 0)) return this.swap(i); } };
  S.heal = function (n) { this.p.hp = Math.min(this.p.max, this.p.hp + n); };
  S.apply = function (id) {
    this.up[id] = (this.up[id] || 0) + 1; var p = this.p, i;
    if (id === 'smoko') { p.max += 25; p.hp = p.max; } if (id === 'longservice') for (i = 1; i < 5; i++) if (p.own[i]) p.ammo[i] = this.maxAmmo(i); if (id === 'seconddash') p.dash = 2;
  };
  S.offer = function () {
    var self = this, pool = SP.UPGRADES.filter(function (u) { return self.u(u.id) < u.max && (!u.w || self.p.own[SP.W[u.w]] || (self.gift && self.gift.w === SP.W[u.w])); }), out = [];
    while (out.length < 3 && pool.length) out.push(pool.splice((this.rnd() * pool.length) | 0, 1)[0].id); return out;
  };
  S.dashes = function () { return 1 + this.u('seconddash'); };

  S.movePlayer = function (dt, inp) {
    var p = this.p, mx = inp.mx || 0, mz = inp.mz || 0, l = hyp(mx, mz); if (l > 1) { mx /= l; mz /= l; l = 1; }
    var sn = Math.sin(p.yaw), cs = Math.cos(p.yaw), wx = mx * cs + mz * sn, wz = -mx * sn + mz * cs, sp = PL.speed * this.speedMul();
    var pvx = this.pull ? this.pull.x : 0, pvz = this.pull ? this.pull.z : 0;
    p.jumpBuf = inp.jump ? .13 : Math.max(0, p.jumpBuf - dt); p.coyote = p.ground ? .1 : Math.max(0, p.coyote - dt);
    if (p.dash < this.dashes()) { p.dashCd -= dt; if (p.dashCd <= 0) { p.dash++; p.dashCd = PL.dashCd * (1 - .18 * this.u('steelcaps')); this.emit('dashready'); } }
    if (inp.dash && p.dash > 0 && p.dashT <= 0) {
      var dl = hyp(wx, wz); if (dl < .15) { p.dx = -sn; p.dz = -cs; } else { p.dx = wx / dl; p.dz = wz / dl; } if (p.dash === this.dashes()) p.dashCd = PL.dashCd * (1 - .18 * this.u('steelcaps')); p.dash--; p.dashT = PL.dashT; p.inv = Math.max(p.inv, PL.dashT + .1); p.vy = Math.max(p.vy, 0); this.dashHit = {}; this.emit('dash', { x: p.dx, z: p.dz });
    }
    if (p.dashT > 0) { p.dashT -= dt; p.vx = p.dx * PL.dashV; p.vz = p.dz * PL.dashV; if (p.dashT <= 0) { p.vx = p.dx * sp; p.vz = p.dz * sp; } if (this.u('picket')) this.picket(); }
    else {
      var ac = (p.ground ? PL.accel : PL.air) * dt, ex = wx * sp + pvx - p.vx, ez = wz * sp + pvz - p.vz, el = hyp(ex, ez); if (el > ac) { ex *= ac / el; ez *= ac / el; } p.vx += ex; p.vz += ez;
      p.vy -= PL.gravity * dt;
    }
    if (p.jumpBuf > 0 && p.coyote > 0) { p.vy = PL.jump; p.ground = false; p.coyote = 0; p.jumpBuf = 0; this.emit('jump'); }
    var n = p.dashT > 0 ? 3 : 1, i, was = p.ground, vy = p.vy; for (i = 0; i < n; i++) { p.x += p.vx * dt / n; p.z += p.vz * dt / n; this.resolve(p, PL.r, p.y, .36); }
    p.y += p.vy * dt; var f = this.floorAt(p.x, p.z, PL.r, p.y - Math.min(0, p.vy * dt)); if (p.y <= f || (was && p.vy <= 0 && p.y - f < .36)) { if (!was && vy < -4) this.emit('land', { v: -vy }); if (p.y < f - .02) p.y = Math.min(f, p.y + dt * 6); else p.y = f; if (p.vy < 0) p.vy = 0; p.ground = p.vy <= 0; } else p.ground = false;
    // Bosses are furniture too
    for (i = 0; i < this.foes.length; i++) { var e = this.foes[i], q = e.r + PL.r; if (e.y > 1.6 || p.dashT > 0) continue; var ddx = p.x - e.x, ddz = p.z - e.z, dd = hyp(ddx, ddz); if (dd < q && dd > 1e-4) { var k = (q - dd) / dd * (e.boss ? 1 : .5); p.x += ddx * k; p.z += ddz * k; } }
    if (p.ground && p.dashT <= 0) { p.step += hyp(p.vx, p.vz) * dt; if (p.step > 2.5) { p.step = 0; this.emit('step'); } }
    p.inv = Math.max(0, p.inv - dt); p.strike = Math.max(0, p.strike - dt);
  };
  S.picket = function () { var p = this.p, i, e; for (i = this.foes.length - 1; i >= 0; i--) { e = this.foes[i]; if (this.dashHit[e.id] || hyp(e.x - p.x, e.z - p.z) > e.r + 1 || e.y > 2) continue; this.dashHit[e.id] = 1; this.hurt(e, 45 * this.u('picket'), { dx: p.dx, dz: p.dz, push: 10, stun: .5, x: e.x, y: 1.2, z: e.z }); } };

  // ---- shooting
  S.dir = function (yaw, pitch) { var c = Math.cos(pitch); return [-Math.sin(yaw) * c, Math.sin(pitch), -Math.cos(yaw) * c]; };
  S.headAt = function (e) { return [e.x + Math.sin(e.yaw) * (e.lean || 0), e.y + e.s.headY + (e.duck || 0), e.z + Math.cos(e.yaw) * (e.lean || 0)]; };
  S.bodyTop = function (e) { return e.type === 'drone' ? e.y + .3 : e.y + e.s.headY - e.s.headR * .9; };
  // Where a ray meets one enemy: distance, and whether it was the head or the shield
  S.rayFoe = function (e, x, y, z, dx, dy, dz, max, fat) {
    fat = fat || 0; var out = null, t, h, a, b, c, d, r;
    if (e.s.headR) { h = this.headAt(e); r = e.s.headR * (1.08 + .3 * (e.swell || 0)) + fat; a = x - h[0]; b = y - h[1]; c = z - h[2]; var B = a * dx + b * dy + c * dz, C = a * a + b * b + c * c - r * r, D = B * B - C; if (D > 0) { t = -B - Math.sqrt(D); if (t > 0 && t < max) { out = { t: t, head: true }; max = t; } } }
    r = (e.type === 'general' ? 1.9 : e.r * .92) + fat; a = x - e.x; c = z - e.z; var A2 = dx * dx + dz * dz, B2 = a * dx + c * dz, C2 = a * a + c * c - r * r; d = B2 * B2 - A2 * C2;
    if (A2 > 1e-8 && d > 0) { t = (-B2 - Math.sqrt(d)) / A2; if (C2 < 0) t = .01; h = y + dy * t; if (t > 0 && t < max && h > e.y - (e.type === 'drone' ? .3 : 0) && h < this.bodyTop(e) + fat * .5) out = { t: t, head: false }; }
    if (out && !out.head && e.type === 'lawyer' && e.exposed <= 0 && Math.abs(wrap(Math.atan2(-dx, -dz) - e.yaw)) < 1.15) out.shield = true;
    if (out && !out.head && e.type === 'general' && Math.abs(wrap(Math.atan2(-dx, -dz) - e.yaw)) > 2.2) out.weak = true;
    return out;
  };
  // Nearest thing to the crosshair, for touch aiming
  S.target = function (cone, range) {
    var p = this.p, d = this.dir(p.yaw, p.pitch), ey = p.y + PL.eye, best = null, i, j, e; for (i = 0; i < this.foes.length; i++) {
      e = this.foes[i]; if (e.ghost) continue; var h = this.headAt(e), pts = e.s.headR ? [[h[0], h[1], h[2], 1], [e.x, e.y + e.s.headY * .6, e.z, 0]] : [[e.x, e.y, e.z, 0]];
      for (j = 0; j < pts.length; j++) { var x = pts[j][0] - p.x, y = pts[j][1] - ey, z = pts[j][2] - p.z, l = hyp(x, y, z); if (l > (range || 60)) continue; var a = Math.acos(clamp((x * d[0] + y * d[1] + z * d[2]) / l, -1, 1)), w = a - Math.min(.05, (pts[j][3] ? e.s.headR : e.r) / l); if (j === 0 && e.type === 'lawyer') w -= .02; if (w > cone || best && w >= best.a) continue; if (!this.los(p.x, ey, p.z, pts[j][0], pts[j][1], pts[j][2])) continue; best = { e: e, a: w, yaw: Math.atan2(-x, -z), pitch: Math.atan2(y, hyp(x, z)), dist: l, head: !!pts[j][3] }; }
    } return best;
  };
  S.shotDir = function (spread) {
    var p = this.p, yaw = p.yaw, pit = p.pitch; if (this.assist) { var t = this.target(this.assist, 45); if (t) { yaw += wrap(t.yaw - yaw) * .9; pit += (t.pitch - pit) * .9; } }
    if (spread) { var a = this.rnd() * SP.TAU, r = Math.sqrt(this.rnd()) * spread; yaw += Math.cos(a) * r / Math.max(.3, Math.cos(pit)); pit += Math.sin(a) * r; } return this.dir(yaw, pit);
  };
  S.fire = function () {
    var p = this.p, i = p.w, w = SP.WEAPONS[i]; if (p.cd > 0) return; if (i && p.ammo[i] <= 0) { this.swap(0); return; }
    p.cd = w.rate / (1 + .15 * this.u('overtime')); if (i) p.ammo[i]--; this.shots++; var ey = p.y + PL.eye, k, n, d, any = false; this.emit('fire', { w: i });
    if (w.speed) { d = this.shotDir(0); this.shotsF.push({ k: 'gavel', mine: true, x: p.x + d[0] * .6, y: ey + d[1] * .6 - .1, z: p.z + d[2] * .6, vx: d[0] * w.speed, vy: d[1] * w.speed + 1.6, vz: d[2] * w.speed, g: 10, r: .25, life: 3, dmg: w.dmg, blast: w.blast, id: this.nid++ }); return; }
    n = w.pellets ? w.pellets + 5 * this.u('doublesided') : 1; var hitBy = {};
    for (k = 0; k < n; k++) { d = this.shotDir(w.spread * (k ? 1 : .4)); any = this.bullet(p.x, ey, p.z, d, w, i, k, hitBy) || any; }
    if (w.pierce && this.u('carbon')) (this.later || (this.later = [])).push({ t: .22, f: function (s) { var q = s.p; s.emit('fire', { w: i, echo: true }); s.bullet(q.x, q.y + PL.eye, q.z, s.shotDir(0), w, i, 0, {}); } });
    if (any) this.hits++; if (i && p.ammo[i] <= 0) this.emit('dry', { w: i });
  };
  S.bullet = function (x, y, z, d, w, wi, k, hitBy) {
    var max = this.ray(x, y, z, d[0], d[1], d[2], w.range), n = this.n, list = [], i, h, e, any = false;
    for (i = 0; i < this.shotsF.length; i++) { var b = this.shotsF[i]; if (b.mine || !b.hp) continue; var bx = b.x - x, by = b.y - y, bz = b.z - z, tt = bx * d[0] + by * d[1] + bz * d[2]; if (tt > 0 && tt < max && hyp(bx - d[0] * tt, by - d[1] * tt, bz - d[2] * tt) < b.r + .22) { b.hp -= w.dmg; if (b.hp <= 0) { b.dead = true; b.shot = true; } this.emit('spark', { x: b.x, y: b.y, z: b.z }); any = true; if (!w.pierce) max = tt; } }
    for (i = 0; i < this.foes.length; i++) { h = this.rayFoe(this.foes[i], x, y, z, d[0], d[1], d[2], max); if (h) { h.e = this.foes[i]; list.push(h); } }
    list.sort(function (a, b) { return a.t - b.t; }); if (!w.pierce) list.length = Math.min(1, list.length);
    for (i = 0; i < list.length; i++) {
      h = list[i]; e = h.e; any = true; var hx = x + d[0] * h.t, hy = y + d[1] * h.t, hz = z + d[2] * h.t, dm = w.dmg; if (w.fall && h.t > w.fall) dm *= Math.max(.25, 1 - (h.t - w.fall) / (w.range - w.fall));
      if (h.shield && !w.pierce) { this.emit('block', { x: hx, y: hy, z: hz, id: e.id }); e.guardHit = (e.guardHit || 0) + w.push * (w.pellets ? .5 : 1); if (e.guardHit > 16) { e.guardHit = 0; e.exposed = 1.6; this.emit('stagger', { id: e.id, x: e.x, y: 1.4, z: e.z }); } continue; }
      this.hurt(e, dm, { head: h.head, weak: h.weak, dx: d[0], dz: d[2], push: w.pellets ? w.push / 5 : w.push, x: hx, y: hy, z: hz, w: wi, slow: w.slow, first: !hitBy[e.id] }); hitBy[e.id] = 1;
      if (wi === 0 && this.u('reading') && !w.bounced) this.bounce(e, hx, hy, hz, w);
    }
    if (k < 6) this.emit('trace', { x: x, y: y, z: z, dx: d[0], dy: d[1], dz: d[2], t: list.length && !w.pierce ? list[0].t : max, w: wi });
    if (!list.length || w.pierce) if (max < w.range) this.emit('wall', { x: x + d[0] * max, y: y + d[1] * max, z: z + d[2] * max, nx: n.x, ny: n.y, nz: n.z, w: wi });
    return any;
  };
  S.bounce = function (from, x, y, z, w) {
    var n = this.u('reading'), seen = {}, self = this; seen[from.id] = 1; for (var j = 0; j < n; j++) { var best = null, bd = 9; this.foes.forEach(function (e) { if (seen[e.id]) return; var d = hyp(e.x - x, e.z - z); if (d < bd) { bd = d; best = e; } }); if (!best) return; seen[best.id] = 1; var tx = best.x, ty = best.y + (best.s.headR ? 1.2 : 0), tz = best.z, l = hyp(tx - x, ty - y, tz - z) || 1; self.emit('trace', { x: x, y: y, z: z, dx: (tx - x) / l, dy: (ty - y) / l, dz: (tz - z) / l, t: l, w: 0 }); self.hurt(best, w.dmg * .6, { dx: (tx - x) / l, dz: (tz - z) / l, push: .8, x: tx, y: ty, z: tz, w: 0 }); x = tx; y = ty; z = tz; }
  };
  S.blast = function (x, y, z, r, dmg, mine, o) {
    o = o || {}; var i, e, d, p = this.p; this.emit('blast', { x: x, y: y, z: z, r: r, mine: mine, big: o.big });
    if (mine) {
      for (i = this.foes.length - 1; i >= 0; i--) { e = this.foes[i]; if (!e) continue; var cy = clamp(y, e.y, e.y + e.s.headY); d = Math.max(0, hyp(e.x - x, cy - y, e.z - z) - e.r); if (d > r) continue; var l = hyp(e.x - x, e.z - z) || 1; this.hurt(e, dmg * (1 - .6 * d / r), { dx: (e.x - x) / l, dz: (e.z - z) / l, push: 9, blast: true, x: e.x, y: cy, z: e.z, w: o.w, stun: .3 }); }
      // Rocket jumps are allowed and cost nothing
      d = hyp(p.x - x, p.y + .8 - y, p.z - z); if (d < r && o.w === 3) { var k = (1 - d / r) * 11; p.vy = Math.max(p.vy, k * .9); p.vx += (p.x - x) / (d || 1) * k; p.vz += (p.z - z) / (d || 1) * k; p.ground = false; }
    } else { d = hyp(p.x - x, p.y + .8 - y, p.z - z); if (d < r + .3) this.hurtPlayer(dmg * (1 - .45 * d / (r + .3)), x, z, 'blast'); if (o.friendly) for (i = this.foes.length - 1; i >= 0; i--) { e = this.foes[i]; if (e && hyp(e.x - x, e.y + 1 - y, e.z - z) < r + e.r) this.hurt(e, 90, { dx: e.x - x, dz: e.z - z, push: 6, blast: true, x: e.x, y: 1.2, z: e.z }); } }
  };

  // ---- hurting and popping
  S.hurt = function (e, dmg, o) {
    if (e.dead || e.ghost) return; var head = o.head;
    if (head) dmg *= 2 * (1 + .3 * this.u('penalty')); if (o.weak) dmg *= 2.5; if (e.type === 'trillionaire' && !head && !o.blast) dmg *= .55; if (e.open > 0) dmg *= 1.6;
    if (e.guard && o.w !== 4) { dmg *= .15; if (o.first !== false) this.emit('guard', { x: o.x, y: o.y, z: o.z, id: e.id }); }
    e.hp -= dmg; e.swell = clamp(1 - e.hp / e.max, 0, 1); e.flash = .09; e.flinch = Math.min(1, (e.flinch || 0) + (head ? .8 : .45)); e.fx = o.dx || 0; e.fz = o.dz || 0;
    if (!e.boss) { var m = e.type === 'trillionaire' ? .25 : 1; e.kx = (e.kx || 0) + (o.dx || 0) * (o.push || 0) * m; e.kz = (e.kz || 0) + (o.dz || 0) * (o.push || 0) * m; if (o.slow) { e.slow = Math.min(.75, (e.slow || 0) + o.slow); e.slowT = 1.4; e.taped = (e.taped || 0) + 1; if (this.u('sticky') && e.taped > 14) { e.stun = 1.6; e.taped = 0; this.emit('stuck', { id: e.id, x: e.x, y: 1.2, z: e.z }); } } if (o.stun) e.stun = Math.max(e.stun || 0, o.stun); if (head && e.type !== 'trillionaire') e.stun = Math.max(e.stun || 0, .1); }
    else if (o.slow) { e.slow = Math.min(.3, (e.slow || 0) + o.slow * .3); e.slowT = .6; }
    this.gain(dmg * (e.boss ? .02 : .045)); this.emit('hit', { id: e.id, x: o.x, y: o.y, z: o.z, head: head, weak: o.weak || e.open > 0, dmg: dmg, dx: o.dx || 0, dz: o.dz || 0, w: o.w, first: o.first !== false, boss: e.boss, type: e.type });
    if (e.hp <= 0) this.kill(e, o);
  };
  S.gain = function (n) { if (this.auditT > 0) return; var was = this.audit; this.audit = Math.min(100, this.audit + n * (1 + .35 * this.u('wealthtax'))); if (was < 100 && this.audit >= 100) this.emit('auditready'); };
  S.kill = function (e, o) {
    e.dead = true; var i = this.foes.indexOf(e); if (i >= 0) this.foes.splice(i, 1); this.kills++; if (o.head) this.heads++; this.combo++; this.comboT = 4; this.best = Math.max(this.best, this.combo);
    var mult = this.mult(), pts = Math.round(e.s.score * (o.head ? 1.5 : 1) * mult); this.score += pts; this.gain(e.boss ? 60 : 5);
    var h = this.headAt(e); this.emit('kill', { id: e.id, type: e.type, x: e.x, y: e.y, z: e.z, yaw: e.yaw, hx: h[0], hy: h[1], hz: h[2], head: o.head, blast: o.blast, dx: o.dx || 0, dz: o.dz || 0, push: o.push || 0, w: o.w, pts: pts, combo: this.combo, boss: e.boss, minor: e.minor });
    if (o.head && this.u('dues')) this.heal(3 * this.u('dues'));
    if (o.head && this.u('hotair') && !e.boss) { var s = this, L = this.u('hotair'); (this.later || (this.later = [])).push({ t: .06, f: function () { s.blast(h[0], h[1] - .5, h[2], 2.2 + .5 * L, 28 * L, true, { w: -1 }); } }); }
    if (e.boss) { this.boss = null; this.shotsF.forEach(function (b) { if (!b.mine) b.dead = true; }); this.haz = []; var self = this; this.foes.slice().forEach(function (f) { self.hurt(f, 1e5, { x: f.x, y: 1.4, z: f.z, head: true }); }); this.phase = 'bossdown'; this.phaseT = 3.2; for (i = 0; i < 16; i++) this.drop('cash', e.x, e.z); return; }
    if (e.minor) return; var p = this.p, r = this.rnd(); for (i = 0; i < 2; i++) this.drop('cash', e.x, e.z);
    this.dry = (this.dry || 0) + 1; var need = 1 - p.hp / p.max; if (r < .05 + need * .3 || (need > .55 && this.dry > 4)) { this.drop('pie', e.x, e.z); this.dry = 0; }
    else if (r > .72) this.drop('ammo', e.x, e.z);
  };
  S.mult = function () { return Math.min(8, 1 + Math.floor(this.combo / 4)); };
  S.drop = function (k, x, z) { var a = this.rnd() * SP.TAU, v = 1.5 + this.rnd() * 2.5; this.items.push({ k: k, x: x, y: 1, z: z, vx: Math.cos(a) * v, vy: 4 + this.rnd() * 2, vz: Math.sin(a) * v, t: 0, id: this.nid++ }); };
  S.hurtPlayer = function (d, fx, fz, why) {
    var p = this.p; if (this.over || this.phase === 'bossdown') return false; if (p.inv > 0) { if (p.dashT > 0 && p.dodge <= 0) { p.dodge = .5; this.gain(4); this.emit('dodge'); } return false; }
    d *= (.85 + .1 * this.stage + .25 * this.loop) * (this.easy ? .5 : 1); p.hp -= d; this.taken += d; p.inv = .22; this.emit('ouch', { d: d, x: fx, z: fz, why: why });
    if (this.u('strike') && p.strike <= 0) { p.strike = 4; var s = this; this.emit('strike'); this.foes.slice().forEach(function (e) { var dx = e.x - p.x, dz = e.z - p.z, l = hyp(dx, dz) || 1; if (l < 7) s.hurt(e, 25, { dx: dx / l, dz: dz / l, push: 14, stun: .6, x: e.x, y: 1.2, z: e.z }); }); }
    if (p.hp <= 0) { p.hp = 0; this.over = true; this.emit('dead', { why: why }); } return true;
  };

  // ---- who turns up
  S.make = function (type, x, z, yaw, o) {
    var s = SP.ENEMIES[type], hp = s.hp * (1 + .1 * this.stage + .6 * this.loop) * (this.easy && s.boss ? .75 : 1); var e = { id: this.nid++, type: type, s: s, boss: !!s.boss, x: x, y: 0, z: z, vx: 0, vz: 0, yaw: yaw || 0, hp: hp, max: hp, r: s.r, st: 'in', t: 0, cd: 1 + this.rnd() * 1.4, seed: this.rnd(), side: this.rnd() < .5 ? -1 : 1, stun: 0, slow: 0, slowT: 0, exposed: 0, open: 0, swell: 0, flash: 0, flinch: 0, kx: 0, kz: 0, walk: 0, arm: 0 };
    for (var k in o) e[k] = o[k]; this.foes.push(e); this.emit('spawn', { id: e.id, type: type, x: x, y: e.y, z: z }); return e;
  };
  S.spawnOne = function (type) {
    if (type === 'drone') { var c = this.rnd.pick(this.a.doors); return this.make('drone', c.x, c.z, c.yaw, { y: 3, st: 'go', minor: false }); }
    if (this.a.chutes && this.rnd() < .55) { var q, n = 0; do q = this.rnd.pick(this.open); while (n++ < 20 && hyp(q[0] - this.p.x, q[1] - this.p.z) < 6); return this.make(type, q[0], q[1], this.rnd() * 6, { y: 13, st: 'chute' }); }
    var p = this.p, best = null, bs = -1, self = this; this.a.doors.forEach(function (d) { var l = hyp(d.x - p.x, d.z - p.z), s = (l < 6 ? l * .1 : 1) * (.3 + self.rnd()) - (d.busy > 0 ? 1 : 0); if (s > bs) { bs = s; best = d; } }); best.busy = .8; best.spin = 1; this.emit('door', { x: best.x, z: best.z }); return this.make(type, best.x, best.z, best.yaw, { door: best });
  };

  // ---- one tick
  S.step = function (dt, inp) {
    var i, p = this.p, self = this; this.t += dt; this.inp = inp;
    if (this.over) return this.settle(dt);
    this.movePlayer(dt, inp); this.pull = null; p.cd = Math.max(0, p.cd - dt); p.dodge = Math.max(0, p.dodge - dt);
    if (inp.fire && this.phase !== 'bossdown') this.fire(); if (inp.ult) this.useAudit();
    if (this.comboT > 0 && (this.comboT -= dt) <= 0) this.combo = 0;
    if (this.later) { for (i = this.later.length - 1; i >= 0; i--) if ((this.later[i].t -= dt) <= 0) { var L = this.later.splice(i, 1)[0]; L.f(this); } }
    if (this.gift) { this.gift.t += dt; if (hyp(p.x - this.gift.x, p.z - this.gift.z) < 1.25) { var w = this.gift.w; this.gift = null; this.give(w); } }
    this.phases(dt); this.a.doors.forEach(function (d) { d.busy = Math.max(0, (d.busy || 0) - dt); d.spin = Math.max(0, d.spin - dt * .7); });
    if ((this.flowT -= dt) <= 0) { this.flowT = .22; this.flow(); }
    this.tokens = 0; for (i = 0; i < this.foes.length; i++) { this.foes[i].guard = 0; if (this.foes[i].st === 'wind' || this.foes[i].st === 'act') this.tokens++; }
    for (i = this.foes.length - 1; i >= 0; i--) if (this.foes[i]) this.foe(this.foes[i], dt);
    if (this.auditT > 0) this.runAudit(dt); this.settle(dt);
  };
  S.settle = function (dt) { this.projectiles(dt); this.hazards(dt); this.pickups(dt); };
  S.phases = function (dt) {
    var w = this.def.waves[this.wave]; this.phaseT -= dt;
    if (this.phase === 'intro') { if (this.phaseT <= 0) { this.phase = 'fight'; if (!w) { var b = this.a.boss; this.boss = this.make(this.def.boss, b.x, b.z, 0, { st: 'enter', y: this.def.boss === 'general' ? 0 : 12, cd: 1 }); this.emit('boss', { type: this.def.boss }); } } }
    else if (this.phase === 'fight') {
      if (w) { if (this.queue.length && this.foes.length < w.cap + this.loop * 2 && (this.spawnT -= dt) <= 0) { this.spawnT = w.gap * (.6 + this.rnd() * .8) * (this.foes.length < 2 ? .35 : 1); this.spawnOne(this.queue.shift()); } if (!this.queue.length && !this.left()) { this.phase = 'clear'; this.phaseT = 1.5; this.emit('clear'); } }
    } else if (this.phase === 'bossdown') { if (this.phaseT <= 0) { this.phase = 'done'; this.emit(this.stage + 1 >= SP.STAGES.length ? 'victory' : 'stageclear'); } }
    else if (this.phase === 'clear') { if (this.phaseT <= 0) { this.phase = 'done'; this.emit('choose'); } }
  };
  S.useAudit = function () { if (this.audit < 100 || this.auditT > 0 || this.phase !== 'fight') return; this.audit = 0; this.auditT = 1.6; var p = this.p; this.auditQ = this.foes.slice().sort(function (a, b) { return hyp(a.x - p.x, a.z - p.z) - hyp(b.x - p.x, b.z - p.z); }); p.inv = 1.8; this.auditN = 0; this.emit('audit', { n: this.auditQ.length }); };
  S.runAudit = function (dt) {
    var was = this.auditT; this.auditT -= dt; var due = Math.floor((1.6 - .25 - this.auditT) / .09); while (this.auditQ.length && this.auditN <= due) { var e = this.auditQ.shift(); this.auditN++; if (e.dead) continue; this.emit('audited', { id: e.id, x: e.x, y: e.y + e.s.headY + .4, z: e.z }); this.hurt(e, e.boss ? e.max * .13 : 700, { x: e.x, y: e.y + 1.2, z: e.z, w: 4, dx: 0, dz: 0, push: 0 }); }
    if (was > 0 && this.auditT <= 0) this.auditT = 0;
  };

  // ---- enemies
  // Head for a direction at a speed, keep off each other and out of the walls
  S.go = function (e, dx, dz, sp, dt, turn) {
    var i, f, ax = 0, az = 0; for (i = 0; i < this.foes.length; i++) { f = this.foes[i]; if (f === e || Math.abs(f.y - e.y) > 1.5) continue; var x = e.x - f.x, z = e.z - f.z, d = hyp(x, z), q = e.r + f.r + .35; if (d < q && d > 1e-4) { ax += x / d * (q - d) * 5; az += z / d * (q - d) * 5; } }
    var k = (1 - (e.slowT > 0 ? e.slow : 0)) * (e.stun > 0 ? 0 : 1), tx = dx * sp * k + ax, tz = dz * sp * k + az, a = Math.min(1, dt * 9); e.vx += (tx - e.vx) * a; e.vz += (tz - e.vz) * a;
    e.x += (e.vx + (e.kx || 0)) * dt; e.z += (e.vz + (e.kz || 0)) * dt; var kd = Math.exp(-7 * dt); e.kx *= kd; e.kz *= kd; if (!e.s.fly) this.resolve(e, e.r, 0, .02); else { var b = this.a; e.x = clamp(e.x, -b.hx + 1, b.hx - 1); e.z = clamp(e.z, -b.hz + 1, b.hz - 1); } e.walk += hyp(e.vx, e.vz) * dt;
    if (turn !== false && (dx || dz)) this.face(e, Math.atan2(dx, dz), 9, dt);
  };
  S.face = function (e, yaw, rate, dt) { if (e.stun > 0) return; var d = wrap(yaw - e.yaw), m = rate * dt; e.yaw = wrap(e.yaw + clamp(d, -m, m)); };
  S.chase = function (e, dt, sp, sees) { var p = this.p, dx = p.x - e.x, dz = p.z - e.z, l = hyp(dx, dz) || 1, f; if (sees && l < 9) f = [dx / l, dz / l]; else { f = this.flowDir(e.x, e.z); if (!f[0] && !f[1]) f = [dx / l, dz / l]; } this.go(e, f[0], f[1], sp, dt); };
  S.set = function (e, st, o) { e.st = st; e.t = 0; if (o) for (var k in o) e[k] = o[k]; };
  S.shoot = function (e, k, y, o) {
    var p = this.p, sx = e.x + Math.sin(e.yaw) * e.r, sz = e.z + Math.cos(e.yaw) * e.r, dx = p.x - sx, dy = p.y + 1.1 - y, dz = p.z - sz, l = hyp(dx, dy, dz) || 1, lead = o.lead || 0, tt = l / o.v; dx += p.vx * tt * lead; dz += p.vz * tt * lead; if (o.err) { dx += (this.rnd() - .5) * o.err * l; dz += (this.rnd() - .5) * o.err * l; } if (o.ang) { var c = Math.cos(o.ang), s = Math.sin(o.ang), nx = dx * c - dz * s; dz = dx * s + dz * c; dx = nx; } l = hyp(dx, dy, dz) || 1;
    var b = { k: k, x: sx, y: y, z: sz, vx: dx / l * o.v, vy: dy / l * o.v, vz: dz / l * o.v, g: 0, r: o.r || .2, life: o.life || 5, dmg: o.dmg, hp: o.hp || 0, home: o.home || 0, id: this.nid++ }; this.shotsF.push(b); this.emit('foeshot', { p: k, x: sx, y: y, z: sz }); return b;
  };
  // Lob something so that it lands on a spot
  S.lob = function (e, k, y, tx, tz, tm, o) { var b = { k: k, x: e.x, y: y, z: e.z, vx: (tx - e.x) / tm, vz: (tz - e.z) / tm, g: 14, vy: (0.2 - y + 7 * tm * tm) / tm, r: .34, life: 6, dmg: o.dmg, blast: o.blast, hp: o.hp || 0, id: this.nid++ }; this.shotsF.push(b); this.emit('foeshot', { p: k, x: e.x, y: y, z: e.z }); if (o.mark) this.haz.push({ k: 'mark', x: tx, z: tz, r: o.blast, t: 0, delay: tm, dmg: 0, soft: true, id: this.nid++ }); return b; };
  S.ring = function (x, z, o) { this.haz.push({ k: 'ring', x: x, z: z, r: o.r0 || .5, v: o.v || 9, max: o.max || 13, h: .55, dmg: o.dmg || 18, col: o.col || 0, id: this.nid++ }); this.emit('ring', { x: x, z: z }); };
  S.mark = function (x, z, r, delay, dmg) { this.haz.push({ k: 'mark', x: x, z: z, r: r, t: 0, delay: delay, dmg: dmg, id: this.nid++ }); this.emit('mark', { x: x, z: z }); };

  S.foe = function (e, dt) {
    var p = this.p, dx = p.x - e.x, dz = p.z - e.z, d = hyp(dx, dz) || 1, yaw = Math.atan2(dx, dz); e.t += dt; e.cd -= dt * (e.slowT > 0 ? 1 - e.slow * .5 : 1); e.stun = Math.max(0, e.stun - dt); e.slowT = Math.max(0, e.slowT - dt); if (!e.slowT) { e.slow = 0; e.taped = 0; } e.exposed = Math.max(0, e.exposed - dt); e.open = Math.max(0, e.open - dt); e.flash = Math.max(0, e.flash - dt); e.flinch = Math.max(0, e.flinch - dt * 4); e.arm = Math.max(0, e.arm - dt * 3);
    if (e.st === 'in') { e.x += Math.sin(e.yaw) * 3 * dt; e.z += Math.cos(e.yaw) * 3 * dt; e.walk += 3 * dt; if (e.t > .55) this.set(e, 'go'); return; }
    if (e.st === 'chute') { e.y -= (e.y > 3 ? 7 : 4) * dt; if (e.y <= 0) { e.y = 0; this.set(e, 'go'); this.emit('thump', { x: e.x, z: e.z }); } return; }
    if (e.stun > 0 && !e.boss) { this.go(e, 0, 0, 0, dt, false); if (e.st === 'wind') this.set(e, 'go', { cd: .6 }); return; }
    if (e.boss) return SP.Boss[e.type](this, e, dt, d, dx, dz, yaw);
    e.look = (e.look || 0) - dt; if (e.look <= 0) { e.look = .15 + e.seed * .1; e.sees = this.los(e.x, e.y + (e.s.headY || .1), e.z, p.x, p.y + 1.3, p.z); }
    this[e.type](e, dt, d, dx / d, dz / d, yaw, e.sees);
  };
  S.may = function (e) { return this.phase === 'fight' && this.tokens < (this.easy ? 2 : 3 + (this.stage > 1 ? 1 : 0)); };

  // Shuffles in, throws promises, swings the briefcase up close
  S.politician = function (e, dt, d, ux, uz, yaw, sees) {
    var p = this.p; switch (e.st) {
      case 'go': this.chase(e, dt, e.s.speed * (.85 + e.seed * .4), sees); if (d < 2.1 && Math.abs(p.y - e.y) < 1.7) this.set(e, 'wind', { mode: 0 }); else if (e.cd <= 0 && sees && d > 5 && d < 20 && this.may(e)) this.set(e, 'wind', { mode: 1 }); break;
      case 'wind': this.go(e, 0, 0, 0, dt, false); this.face(e, yaw, 7, dt); e.arm = 1; if (e.t > (e.mode ? .6 : .42)) { if (e.mode) this.shoot(e, 'plane', 1.5, { v: 9.5, dmg: 9, r: .25, hp: 1, home: .7, lead: .4 }); else { this.emit('swing', { x: e.x, z: e.z }); if (d < 2.7 && Math.abs(p.y - e.y) < 1.7) this.hurtPlayer(12, e.x, e.z, e.type); } this.set(e, 'rest'); } break;
      default: this.go(e, 0, 0, 0, dt, false); if (e.t > .5) this.set(e, 'go', { cd: 2.2 + this.rnd() * 2.5 });
    }
  };
  // Circles, slides out of your sights, calls a drone
  S.billionaire = function (e, dt, d, ux, uz, yaw, sees) {
    var p = this.p; switch (e.st) {
      case 'go': if (!sees || d > 13) this.chase(e, dt, e.s.speed, sees); else { var out = d < 6 ? -.8 : d > 9 ? .7 : 0; this.go(e, uz * e.side + ux * out, -ux * e.side + uz * out, e.s.speed * .8, dt, false); this.face(e, yaw, 8, dt); if (hyp(e.vx, e.vz) < 1.2 && e.t > .5) { e.side *= -1; e.t = 0; } }
        e.slip = (e.slip || 0) - dt; if (sees && e.slip <= 0 && e.slowT <= 0) { var a = Math.abs(wrap(Math.atan2(-(e.x - p.x), -(e.z - p.z)) - p.yaw)); if (a < .06 && this.rnd() < dt * 7) { e.side *= -1; e.slip = 2.4; this.set(e, 'slip', { dxs: uz * e.side, dzs: -ux * e.side }); this.emit('slip', { x: e.x, z: e.z }); break; } }
        if (e.cd <= 0 && sees && this.may(e)) { var mine = this.foes.filter(function (f) { return f.type === 'drone'; }).length; this.set(e, 'wind', { mode: mine < 2 && this.rnd() < .3 ? 1 : 0, n: 0 }); } break;
      case 'slip': this.go(e, e.dxs, e.dzs, 13, dt, false); if (e.t > .24) this.set(e, 'go'); break;
      case 'wind': this.go(e, 0, 0, 0, dt, false); this.face(e, yaw, 6, dt); e.arm = 1; if (e.t > .5) this.set(e, 'act', { n: 0 }); break;
      case 'act': e.arm = 1; this.go(e, 0, 0, 0, dt, false); this.face(e, yaw, 3, dt); if (e.mode) { this.make('drone', e.x, e.z, e.yaw, { y: 2.2, st: 'go', minor: true }); this.emit('drone', { x: e.x, z: e.z }); this.set(e, 'go', { cd: 3 }); } else if (e.t > e.n * .16) { e.n++; this.shoot(e, 'bolt', 1.35, { v: 17, dmg: 6, r: .14, err: .06 }); if (e.n >= 3) this.set(e, 'go', { cd: 2 + this.rnd() * 1.6 }); } break;
    }
  };
  // Hides behind the briefcase, then charges and leaves himself open
  S.lawyer = function (e, dt, d, ux, uz, yaw, sees) {
    var p = this.p; switch (e.st) {
      case 'go': var f = sees && d < 9 ? [ux, uz] : this.flowDir(e.x, e.z); this.go(e, f[0], f[1], e.exposed > 0 ? 0 : e.s.speed, dt, false); this.face(e, sees ? yaw : Math.atan2(f[0], f[1]), e.exposed > 0 ? .4 : 2.1, dt); if (e.exposed <= 0 && e.cd <= 0 && sees && d < 8.5 && d > 1.6 && this.may(e)) this.set(e, 'wind'); else if (d < 2 && e.cd <= 0) this.set(e, 'wind'); break;
      case 'wind': this.go(e, -ux * .4, -uz * .4, 1.5, dt, false); this.face(e, yaw, 4, dt); if (e.t > .7) { this.set(e, 'act', { dxs: Math.sin(e.yaw), dzs: Math.cos(e.yaw), hit: 0 }); this.emit('charge', { x: e.x, z: e.z }); } break;
      case 'act': var ox = e.x, oz = e.z; this.go(e, e.dxs, e.dzs, 12.5, dt, false); if (!e.hit && d < 1.6 && p.y < 1.4) { e.hit = 1; if (this.hurtPlayer(17, e.x, e.z, e.type)) { p.vx += e.dxs * 9; p.vz += e.dzs * 9; p.vy = 3; } } if (e.t > .72 || (e.t > .15 && hyp(e.x - ox, e.z - oz) < 4 * dt)) this.set(e, 'go', { cd: 3 + this.rnd(), exposed: 1.7 }); break;
    }
  };
  // Keeps his distance and has other people do it: shells on the spot you stand
  S.brass = function (e, dt, d, ux, uz, yaw, sees) {
    var p = this.p; switch (e.st) {
      case 'go': if (!sees || d > 17) this.chase(e, dt, e.s.speed, sees); else if (d < 9) { var f = this.flowDir(e.x, e.z, true); this.go(e, f[0], f[1], e.s.speed * 1.25, dt, false); this.face(e, yaw, 5, dt); } else { this.go(e, uz * e.side, -ux * e.side, e.s.speed * .6, dt, false); this.face(e, yaw, 5, dt); if (e.t > 2) { e.t = 0; e.side *= -1; } }
        if (e.cd <= 0 && sees && this.may(e)) this.set(e, 'wind', { mode: (e.calls = (e.calls || 0) + 1) % 2, n: 0 }); break;
      case 'wind': this.go(e, 0, 0, 0, dt, false); this.face(e, yaw, 6, dt); e.arm = 1; if (e.t > .75) { this.set(e, 'act', { n: 0 }); if (e.mode) this.emit('orders', { x: e.x, z: e.z }); } break;
      case 'act': e.arm = 1; this.go(e, 0, 0, 0, dt, false); this.face(e, yaw, 3, dt); if (e.mode) { if (e.t > e.n * .42) { e.n++; var l = .35 * e.n; this.mark(p.x + p.vx * l, p.z + p.vz * l, 2.3, 1.15, 24); if (e.n >= 3) this.set(e, 'go', { cd: 3 + this.rnd() * 2 }); } } else if (e.t > e.n * .2) { e.n++; this.shoot(e, 'slug', 1.4, { v: 15, dmg: 7, r: .16, err: .05, lead: .3 }); if (e.n >= 4) this.set(e, 'go', { cd: 2.4 + this.rnd() * 1.5 }); } break;
    }
  };
  // Stands at the back and keeps up to three others safe
  S.lobbyist = function (e, dt, d, ux, uz, yaw, sees) {
    var self = this, c = this.foes.filter(function (f) { return f !== e && !f.boss && f.type !== 'lobbyist' && f.type !== 'drone' && f.st !== 'in' && hyp(f.x - e.x, f.z - e.z) < 13; }).sort(function (a, b) { return b.s.cost - a.s.cost || a.id - b.id; }).slice(0, 3); e.links = c.map(function (f) { f.guard = e.id; return f.id; });
    var f2 = d < 11 ? this.flowDir(e.x, e.z, true) : d > 18 ? this.flowDir(e.x, e.z) : [uz * e.side, -ux * e.side]; if (e.st === 'wind') { this.go(e, 0, 0, 0, dt, false); this.face(e, yaw, 8, dt); e.arm = 1; if (e.t > .7) { this.lob(e, 'gift', 1.6, this.p.x + this.p.vx * .4, this.p.z + this.p.vz * .4, 1.05, { dmg: 18, blast: 2.3, hp: 1, mark: true }); this.set(e, 'go', { cd: 3.4 }); } return; }
    this.go(e, f2[0], f2[1], e.s.speed, dt, false); this.face(e, yaw, 6, dt); if (hyp(e.vx, e.vz) < .8 && e.t > 1) { e.side *= -1; e.t = 0; } if (e.cd <= 0 && sees && self.may(e)) this.set(e, 'wind');
  };
  // Slow, gold-plated, stomps a ring across the floor and throws money
  S.trillionaire = function (e, dt, d, ux, uz, yaw, sees) {
    var p = this.p; switch (e.st) {
      case 'go': this.chase(e, dt, e.s.speed, sees); if (e.cd <= 0 && this.phase === 'fight') { if (d < 7) this.set(e, 'wind', { mode: 0 }); else if (sees && this.may(e)) this.set(e, 'wind', { mode: 1 }); } break;
      case 'wind': this.go(e, 0, 0, 0, dt, false); this.face(e, yaw, 4, dt); e.arm = 1; if (e.t > (e.mode ? .8 : .95)) { if (e.mode) this.lob(e, 'bag', 2.4, p.x + p.vx * .5, p.z + p.vz * .5, 1.15, { dmg: 26, blast: 2.9, hp: 1, mark: true }); else { this.ring(e.x, e.z, { v: 9, max: 12, dmg: 20 }); this.emit('stomp', { x: e.x, z: e.z }); if (d < 2.2) this.hurtPlayer(20, e.x, e.z, e.type); } this.set(e, 'rest'); } break;
      default: this.go(e, 0, 0, 0, dt, false); if (e.t > .8) this.set(e, 'go', { cd: 2 + this.rnd() * 1.6 });
    }
  };
  S.drone = function (e, dt, d, ux, uz, yaw, sees) {
    var h = e.s.fly + Math.sin(this.t * 2 + e.seed * 9) * .35; e.y += (h - e.y) * Math.min(1, dt * 3); var out = d < 5 ? -1 : d > 8 ? 1 : 0; this.go(e, uz * e.side + ux * out, -ux * e.side + uz * out, e.s.speed * (.7 + e.seed * .4), dt, false); this.face(e, yaw, 8, dt); if (this.rnd() < dt * .3) e.side *= -1;
    if (e.cd <= .4) e.arm = 1; if (e.cd <= 0) { if (sees && this.phase === 'fight') this.shoot(e, 'bolt', e.y - .1, { v: 13, dmg: 5, r: .14, err: .05 }); e.cd = 2 + this.rnd() * 1.4; }
  };

  // ---- things in the air and on the floor
  S.projectiles = function (dt) {
    var i, b, p = this.p, j, e; for (i = this.shotsF.length - 1; i >= 0; i--) {
      b = this.shotsF[i]; if (!b.dead) {
        b.life -= dt; b.vy -= b.g * dt; if (b.home > 0) { var v = hyp(b.vx, b.vy, b.vz), hx = p.x - b.x, hy = p.y + 1.1 - b.y, hz = p.z - b.z, l = hyp(hx, hy, hz) || 1, k = b.home * dt * 2; if (l > 3) { b.vx += (hx / l * v - b.vx) * k; b.vy += (hy / l * v - b.vy) * k; b.vz += (hz / l * v - b.vz) * k; } }
        var sp = hyp(b.vx, b.vy, b.vz) || 1e-6, mv = sp * dt, hit = this.ray(b.x, b.y, b.z, b.vx / sp, b.vy / sp, b.vz / sp, mv + b.r * .5), wall = hit < mv + b.r * .5 - 1e-6, go = Math.min(mv, hit);
        if (b.mine) { for (j = 0; j < this.foes.length; j++) { e = this.foes[j]; if (b.skip === e.id) continue; var h = this.rayFoe(e, b.x, b.y, b.z, b.vx / sp, b.vy / sp, b.vz / sp, go + .3, b.r); if (h) { go = Math.min(go, h.t); wall = true; } } }
        b.x += b.vx * dt * (go / mv || 0); b.y += b.vy * dt * (go / mv || 0); b.z += b.vz * dt * (go / mv || 0);
        if (!b.mine && !this.over) { var cy = clamp(b.y, p.y + .2, p.y + 1.6); if (hyp(b.x - p.x, b.y - cy, b.z - p.z) < b.r + .42) { if (b.blast) wall = true; else if (p.dashT > 0) { this.hurtPlayer(0, b.x, b.z); } else { this.hurtPlayer(b.dmg, b.x - b.vx, b.z - b.vz, b.k); b.dead = true; } } }
        if (wall || b.life <= 0) b.dead = true;
      }
      if (b.dead) {
        this.shotsF.splice(i, 1); if (b.mine) { this.blast(b.x, b.y, b.z, b.blast, b.dmg, true, { w: 3, big: b.k === 'gavel' }); if (b.k === 'gavel' && this.u('classaction')) for (j = 0; j < 3; j++) { var a = this.rnd() * 6.3; this.shotsF.push({ k: 'gavelling', mine: true, x: b.x, y: b.y + .3, z: b.z, vx: Math.cos(a) * 5, vy: 6, vz: Math.sin(a) * 5, g: 14, r: .15, life: .75, dmg: 45, blast: 2.3, id: this.nid++ }); } }
        else if (b.blast) this.blast(b.x, b.y, b.z, b.blast * (b.shot ? 1.25 : 1), b.dmg, false, { friendly: b.shot }); else this.emit('fizz', { x: b.x, y: b.y, z: b.z, p: b.k });
      }
    }
  };
  S.hazards = function (dt) {
    var i, h, p = this.p, d; for (i = this.haz.length - 1; i >= 0; i--) {
      h = this.haz[i]; d = hyp(p.x - h.x, p.z - h.z);
      if (h.k === 'ring') { var was = h.r; h.r += h.v * dt; if (!h.hit && d > was - .35 && d < h.r + .35 && p.y < h.h) { if (this.hurtPlayer(h.dmg, h.x, h.z, 'ring') || p.dashT > 0) h.hit = true; } if (h.r > h.max) this.haz.splice(i, 1); }
      else if (h.k === 'mark') { h.t += dt; if (h.t >= h.delay) { this.haz.splice(i, 1); if (!h.soft) this.blast(h.x, .2, h.z, h.r, h.dmg, false, { big: true }); } }
      else if (h.k === 'beam') { h.t += dt; if (h.t > h.warm) { h.a += h.w * dt; if (Math.abs(wrap(Math.atan2(p.x - h.x, p.z - h.z) - h.a)) * d < .55 && d < h.len && p.y < 1.6) this.hurtPlayer(h.dmg, h.x, h.z, 'beam'); } if (h.t > h.life) this.haz.splice(i, 1); }
      else if (h.k === 'mine') { h.t += dt; if (h.t > .8 && d < 1.5 && p.y < 1 || h.t > 16) { this.haz.splice(i, 1); this.blast(h.x, .3, h.z, 2.6, h.dmg, false); } }
    }
  };
  S.pickups = function (dt) {
    var i, q, p = this.p, d; for (i = this.items.length - 1; i >= 0; i--) {
      q = this.items[i]; q.t += dt; d = hyp(p.x - q.x, p.y + .7 - q.y, p.z - q.z); var want = q.k === 'cash' || (q.k === 'pie' && p.hp < p.max) || (q.k === 'ammo' && this.lowAmmo() >= 0), R = q.k === 'cash' ? (this.phase === 'fight' ? 5 : 40) : 3.2;
      if (q.t > .45 && want && d < R) { var s = (14 + q.t * 4) * dt / (d || 1); q.x += (p.x - q.x) * Math.min(1, s); q.y += (p.y + .7 - q.y) * Math.min(1, s); q.z += (p.z - q.z) * Math.min(1, s); if (d < .8) { this.items.splice(i, 1); this.take(q); } continue; }
      q.vy -= 18 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.y < .22) { q.y = .22; q.vy *= -.35; q.vx *= .6; q.vz *= .6; if (Math.abs(q.vy) < .6) { q.vy = q.vx = q.vz = 0; } } if (q.t < 1.2) this.resolve(q, .2, q.y, .1); if (q.t > (q.k === 'cash' ? 14 : 30)) this.items.splice(i, 1);
    }
  };
  // The owned weapon most in need, or -1
  S.lowAmmo = function () { var p = this.p, b = -1, f = .995, i; for (i = 1; i < 5; i++) if (p.own[i]) { var k = p.ammo[i] / this.maxAmmo(i); if (k < f) { f = k; b = i; } } return b; };
  S.take = function (q) {
    var p = this.p, i, v = 0; if (q.k === 'cash') { this.score += 10 * this.mult(); this.gain(1); } else if (q.k === 'pie') { v = 25; this.heal(v); } else { i = this.lowAmmo(); if (i > 0) { v = SP.WEAPONS[i].crate; p.ammo[i] = Math.min(this.maxAmmo(i), p.ammo[i] + v); for (var j = 1; j < 5; j++) if (j !== i && p.own[j]) p.ammo[j] = Math.min(this.maxAmmo(j), p.ammo[j] + Math.ceil(SP.WEAPONS[j].crate * .4)); } } this.emit('take', { item: q.k, w: i, v: v });
  };
})(typeof window !== 'undefined' ? window : globalThis);
