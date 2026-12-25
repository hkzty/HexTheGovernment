// The rules. No drawing and no sound: it only fills this.events, which the rest of the game reacts to.
// Works in cells (16 x 9), at a fixed 60 steps a second, with its own seeded random so a run can be replayed.
(function () {
  var HK = window.HK, hyp = Math.hypot, COLS = HK.COLS, ROWS = HK.ROWS;
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };

  // ---- Roads: corners rounded, then sampled every tenth of a cell ------------------------------
  function road(way) {
    var P = way.map(function (p) { return [p[0] + .5, p[1] + .5]; }), out = [], i, k, R = .5;
    var put = function (x, z) { var l = out[out.length - 1]; if (!l || hyp(l[0] - x, l[1] - z) > 1e-4) out.push([x, z]); };
    put(P[0][0], P[0][1]);
    for (i = 1; i < P.length - 1; i++) { var a = P[i - 1], b = P[i], c = P[i + 1], u = [Math.sign(b[0] - a[0]), Math.sign(b[1] - a[1])], v = [Math.sign(c[0] - b[0]), Math.sign(c[1] - b[1])]; if (u[0] === v[0] && u[1] === v[1]) { put(b[0], b[1]); continue; } for (k = 0; k <= 8; k++) { var t = k / 8, s = 1 - t; put(b[0] - u[0] * R * s * s + v[0] * R * t * t, b[1] - u[1] * R * s * s + v[1] * R * t * t); } }
    put(P[P.length - 1][0], P[P.length - 1][1]);
    var S = [], L = 0, step = .1, rest = 0;
    for (i = 1; i < out.length; i++) { var p = out[i - 1], q = out[i], l = hyp(q[0] - p[0], q[1] - p[1]); while (rest <= l) { S.push([p[0] + (q[0] - p[0]) * rest / l, p[1] + (q[1] - p[1]) * rest / l]); rest += step; } rest -= l; L += l; }
    S.push(out[out.length - 1]); return { pts: S, len: L, step: step };
  }
  HK.roadAt = function (r, d, o) { var i = clamp(d / r.step, 0, r.pts.length - 1.001), k = Math.floor(i), t = i - k, a = r.pts[k], b = r.pts[k + 1]; o.x = a[0] + (b[0] - a[0]) * t; o.z = a[1] + (b[1] - a[1]) * t; var l = hyp(b[0] - a[0], b[1] - a[1]) || 1; o.dx = (b[0] - a[0]) / l; o.dz = (b[1] - a[1]) / l; return o; };

  // Everything about a map that does not change during a run
  HK.layout = function (map) {
    if (map._l) return map._l;
    var L = { roads: map.ways.map(road), cell: [], road: {} }, x, z; L.keep = map.keep || map.ways[0][map.ways[0].length - 1];
    for (z = 0; z < ROWS; z++) { L.cell.push([]); for (x = 0; x < COLS; x++) L.cell[z].push(map.grid[z][x] || '.'); }
    map.ways.forEach(function (w) { for (var i = 0; i < w.length - 1; i++) { var a = w[i], b = w[i + 1], dx = Math.sign(b[0] - a[0]), dz = Math.sign(b[1] - a[1]), n = Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]); for (var k = 0; k <= n; k++) { var cx = a[0] + dx * k, cz = a[1] + dz * k; L.road[cx + ',' + cz] = 1; if (cx >= 0 && cz >= 0 && cx < COLS && cz < ROWS) L.cell[cz][cx] = L.cell[cz][cx] === '~' ? '=' : '-'; } } });
    var kx = L.keep[0], kz = L.keep[1], mid = map.keep; // the keep covers its cell and its flanks
    (mid ? [[7, 3], [8, 3], [7, 4], [8, 4], [7, 5], [8, 5]] : [[kx, kz], [kx, kz - 1], [kx, kz + 1]]).forEach(function (c) { if (L.cell[c[1]] && L.cell[c[1]][c[0]]) L.cell[c[1]][c[0]] = 'K'; });
    L.free = function (cx, cz) { return cx >= 0 && cz >= 0 && cx < COLS && cz < ROWS && '.^*'.indexOf(L.cell[cz][cx]) >= 0; };
    L.keepAt = mid ? [8, 4.5] : [kx + .5, kz + .5]; return map._l = L;
  };

  // 'c6 +m4 B1' -> list of groups. A plus means at the same time as the group before it.
  HK.readWave = function (s) { return s.split(' ').map(function (g) { var plus = g[0] === '+'; if (plus) g = g.slice(1); if (g[0] === 'B') return { f: g, n: 1, plus: plus }; return { f: g[0], n: +g.slice(1), plus: plus }; }); };
  HK.waveCount = function (gs) { var o = {}, l = []; gs.forEach(function (g) { if (o[g.f] == null) { o[g.f] = l.length; l.push([g.f, 0]); } l[o[g.f]][1] += g.n; }); return l; };

  function Sim(o) {
    this.map = o.map; this.L = HK.layout(o.map); this.endless = !!o.endless; this.iron = !!o.iron; this.perks = o.perks || {}; this.open = o.open || HK.TK; this.spellsOpen = o.spells || ['hexfire']; this.seed = (o.seed || 1) >>> 0 || 1;
    var p = function (id) { return (this.perks[id] | 0); }.bind(this); this.pk = p;
    this.gold = Math.round(o.map.gold * (this.iron ? .9 : 1)) + p('coffers') * 25; this.maxLives = this.lives = (this.iron ? 10 : 20) + p('walls') * 3; this.wave = 0; this.total = this.endless ? Infinity : o.map.waves.length;
    this.t = 0; this.foes = []; this.towers = []; this.grid = {}; this.shots = []; this.pools = []; this.events = []; this.queue = []; this.spawnT = 0; this.wait = -1; this.active = false; this.over = null; this.cd = { hexfire: 0, midnight: 0, riot: 0 }; this.riot = 0; this.ids = 1; this.stats = { kills: 0, leaks: 0, by: {}, into: {} }; this.paid = 0; this.cloak = null; this.seen = {}; this.seen1 = {}; this.plan();
  }
  HK.Sim = Sim; var P = Sim.prototype;
  P.rnd = function () { var s = this.seed = (this.seed + 0x6D2B79F5) >>> 0, t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  P.emit = function (k, o) { o = o || {}; o.k = k; this.events.push(o); };

  // ---- Waves -------------------------------------------------------------------------------------
  P.hpMul = function (w) { var m = this.map; w = w || this.wave || 1; return (this.iron ? 1.45 : 1) * (this.endless ? (1 + .15 * (w - 1)) * Math.pow(1.06, w - 1) : m.hp * (1 + m.grow * (w - 1))); };
  P.plan = function () { var w = this.wave + 1; this.next = this.endless ? HK.readWave(this.makeWave(w)) : w <= this.total ? HK.readWave(this.map.waves[w - 1]) : null; };
  // Endless: each wave has a character, so no single tower is always right
  P.makeWave = function (w) {
    var s = this, n = 8 + w * 1.4, r = function (a) { return a[Math.floor(s.rnd() * a.length)]; }, q = function (f, k) { return f + Math.max(1, Math.round(n * k)); }, out;
    if (w === 1) return 'c7'; if (w === 2) return 'c7 m3'; if (w === 3) return 'p16'; if (w === 4) return 'c6 k2';
    if (w % 10 === 0) return r(['B1', 'B2', 'B3', 'B4', 'B5'].slice(0, 1 + Math.min(4, w / 10 | 0))) + ' +' + q('k', .35) + ' ' + q('c', .6);
    if (w % 5 === 0) return 'K' + Math.ceil(w / 10) + ' +' + q('c', .7) + ' ' + q('m', .3);
    var kinds = ['crowd', 'plate', 'fast']; if (w > 6) kinds.push('shield', 'air'); if (w > 9) kinds.push('ward', 'cart'); if (w > 12) kinds.push('law'); if (kinds.length > 3) kinds = kinds.filter(function (k) { return k !== s.lastKind; }); var k = this.lastKind = r(kinds);
    out = { crowd: q('p', 1.9) + ' +' + q('c', .5), plate: q('k', .5) + ' +' + q('c', .4), fast: q('m', 1) + ' +' + q('p', .5), shield: q('s', .55) + ' +' + q('m', .3), air: q('r', .9) + ' +' + q('c', .4), ward: q('a', .5) + ' +' + q('p', .7), cart: q('g', .2) + ' +' + q('m', .4), law: q('b', .15) + ' +' + q('k', .3) + ' ' + q('s', .3) }[k];
    if (w > 8 && this.rnd() < .55) out += ' +' + q('d', .1); return out;
  };
  // The court tailor. After each wave he looks at which kind of tower did the hurting, over this wave and the last.
  // Lean on one kind and everyone in the next wave wears cloth against it. Spread the work and he has nothing to sew.
  HK.cloakFor = function (share, from) { return clamp((share - from) * HK.TAILOR.k, 0, HK.TAILOR.max); };
  P.tailor = function () {
    var a = this.seen, b = this.seen1, sum = 0, top = null, tv = 0, k; for (k in HK.CLOTH) { var v = (a[k] || 0) + (b[k] || 0); sum += v; if (v > tv) { tv = v; top = k; } }
    this.seen1 = a; this.seen = {}; if (this.wave < 2 || !sum) return; var r = Math.round(Math.min(HK.TAILOR.first + HK.TAILOR.step * (this.wave - 2), HK.cloakFor(tv / sum, this.map.tailor || .42)) * 20) / 20, was = this.cloak; this.cloak = r >= .15 ? { key: top, r: r } : null;
    if (this.cloak ? !was || was.key !== top || r > was.r + .12 : was) this.emit('tailor', { key: this.cloak ? top : null, r: this.cloak ? r : 0, was: was && was.key });
  };
  P.canSend = function () { return !this.over && !!this.next && !this.queue.length; };
  P.send = function () {
    if (!this.canSend()) return false; var early = this.active || this.wait > 0, bonus = this.wave === 0 ? 0 : this.wait > 0 ? Math.round(this.wait * 1.5) : this.active ? 12 + this.wave : 0; if (bonus > 0) { this.earn(bonus); this.emit('early', { n: bonus }); }
    this.wave++; this.wait = -1; this.active = true; this.spawnT = 0; var t = .4, st = t, s = this, lanes = this.L.roads.length, lane = 0, q = [], boss = null;
    this.next.forEach(function (g) { var d = HK.FOES[g.f], a = g.plus ? st + .5 : t; st = a; var gap = (d.gap || 1) * Math.max(.6, 1 - s.wave * .012); for (var i = 0; i < g.n; i++) { q.push({ f: g.f, t: a + i * gap * (.85 + s.rnd() * .3), lane: (lane + i) % lanes }); } lane++; t = Math.max(t, a + g.n * gap + 1.1); if (d.boss) boss = g.f; });
    q.sort(function (a, b) { return a.t - b.t; }); this.queue = q; this.plan(); this.emit('wave', { n: this.wave, boss: boss, early: early }); return true;
  };

  P.spawn = function (f, lane, at) {
    var d = HK.FOES[f], hp = Math.round(d.hp * (d.boss ? (this.endless ? this.hpMul() * .4 : this.iron ? 1.45 : 1) : this.hpMul())), r = this.L.roads[lane || 0], e = { id: this.ids++, f: f, def: d, lane: lane || 0, hp: hp, max: hp, d: 0, off: d.big ? 0 : (this.rnd() - .5) * .46, x: 0, z: 0, dx: 1, dz: 0, y: d.fly ? 1.5 : 0, len: r.len, armour: d.armour, shield: d.shield || 0, slow: 0, stun: 0, fear: 0, toad: 0, burn: 0, burnT: 0, pull: 0, hurt: 0, rush: 0, cd: 2 + this.rnd() * 2, purse: 0, plates: 3, age: 0, cloak: this.cloak && f !== 'B8' ? this.cloak.key : null, cr: this.cloak ? this.cloak.r : 0 };
    if (d.fly) { HK.roadAt(r, 0, e); e.ax = at ? at.x : e.x; e.az = at ? at.z : e.z; e.bx = this.L.keepAt[0]; e.bz = this.L.keepAt[1]; e.len = hyp(e.bx - e.ax, e.bz - e.az); e.wob = this.rnd() * 6; }
    else if (at) e.d = clamp(at.d, 0, r.len - .5);
    this.place3(e); this.foes.push(e); this.emit('spawn', { e: e }); return e;
  };
  P.place3 = function (e) {
    if (e.def.fly) { var k = e.d / e.len, w = Math.sin(k * 9 + e.wob) * .55 * Math.sin(Math.min(1, k) * 3.14159); e.dx = (e.bx - e.ax) / e.len; e.dz = (e.bz - e.az) / e.len; e.x = e.ax + (e.bx - e.ax) * k - e.dz * w; e.z = e.az + (e.bz - e.az) * k + e.dx * w; return; }
    HK.roadAt(this.L.roads[e.lane], e.d, e); e.x += -e.dz * e.off; e.z += e.dx * e.off;
  };
  P.earn = function (n) { this.gold += n; this.paid += n; };

  // ---- Hurting -----------------------------------------------------------------------------------
  // o: kind, ap, dx, dz (which way it was hit), pow, quiet (steady damage)
  P.hurt = function (e, dmg, o, t) {
    if (e.hp <= 0) return 0; var d = e.def, toad = e.toad > 0;
    if (e.shield > 0 && !o.quiet && !toad) { e.shield--; e.hurt = .08; this.emit(e.shield ? 'block' : 'shieldbreak', { e: e }); return 0; }
    if (!toad) { if (o.kind === 'hex') dmg *= 1 - (d.ward || 0); else if (o.kind === 'fire') dmg *= 1 - Math.min(.55, e.armour * .055); else if (!o.ap && e.armour > 0) { var low = dmg * .15; dmg = Math.max(low, dmg - e.armour); if (!o.quiet && dmg <= low + .01) this.emit('ting', { e: e }); } } else dmg *= 1.25;
    var worn = t && e.cloak && e.cloak === t.T.cloth && !toad ? 1 - e.cr : 1; dmg = Math.min(dmg * worn, e.hp); e.hp -= dmg; if (t) this.seen[t.T.cloth] = (this.seen[t.T.cloth] || 0) + dmg / worn; if (!o.quiet) { e.hurt = .12; this.emit('hit', { e: e, d: dmg, kind: o.kind }); }
    if (t) { t.done += dmg; this.stats.by[t.key] = (this.stats.by[t.key] || 0) + dmg; }
    if (d.id === 'highking' && !e.called && e.hp < e.max * .55) { e.called = 1; e.stun = 1.2; for (var i = 0; i < 4; i++) this.queue.push({ f: 'k', t: this.spawnT + .3 + i * .8, lane: 0 }); this.emit('call', { e: e }); }
    if (d.id === 'marshal') { var pl = Math.ceil(e.hp / e.max * 3); if (pl < e.plates && e.hp > 0) { e.plates = pl; e.armour = Math.max(0, e.armour - 6); e.rush = 3.2; this.emit('plate', { e: e }); } }
    if (e.hp <= 0.001) this.kill(e, o, t); return dmg;
  };
  P.kill = function (e, o, t) {
    e.hp = 0; e.dead = 1; this.stats.kills++; if (t) t.kills++; var d = e.def, g = Math.round(d.gold * (1 + this.pk('levy') * .06) * 10) / 10; g = Math.floor(g) + (this.rnd() < g % 1 ? 1 : 0); if (e.purse) g += Math.round(e.purse * 1.25); this.earn(g);
    this.emit('die', { e: e, gold: g, kind: o.kind, dx: o.dx || 0, dz: o.dz || 0, pow: o.pow || 1, toad: e.toad > 0 });
    if (d.spill) { var n = +d.spill.slice(1); for (var i = 0; i < n; i++) this.spawn(d.spill[0], e.lane, { d: e.d - .45 + i * .3 }); }
    if (d.next) { var k = this.spawn(d.next, e.lane, e); k.stun = 1; if (!HK.FOES[d.next].fly) k.d = Math.max(0, e.d - 1); }
  };
  P.blast = function (x, z, r, dmg, o, t, air) { for (var i = 0, F = this.foes, n = F.length; i < n; i++) { var e = F[i]; if (e.hp <= 0 || (e.def.fly && !air)) continue; var dx = e.x - x, dz = e.z - z, q = hyp(dx, dz); if (q > r + e.def.size * .12) continue; var k = q < r * .55 ? 1 : .7; this.hurt(e, dmg * k, { kind: o.kind, dx: dx / (q || 1), dz: dz / (q || 1), pow: o.pow || 1 }, t); if (o.stun && e.hp > 0) this.stunned(e, o.stun); if (o.toad && e.hp > 0) this.toaded(e, o.toad); } };
  P.stunned = function (e, s) { e.stun = Math.max(e.stun, e.def.big ? s * .4 : s); };
  P.toaded = function (e, s) { if (e.def.big || e.def.ward || e.def.id === 'carriage') return; if (e.toad <= 0) this.emit('toad', { e: e }); e.toad = Math.max(e.toad, s); };

  // ---- Towers ------------------------------------------------------------------------------------
  P.free = function (cx, cz) { return this.L.free(cx, cz) && !this.grid[cx + ',' + cz]; };
  P.cost = function (key) { return HK.TOWERS[key].levels[0].c; };
  P.build = function (key, cx, cz) {
    var c = this.cost(key); if (this.over || this.open.indexOf(key) < 0 || this.gold < c || !this.free(cx, cz)) return null; this.gold -= c; var g = this.L.cell[cz][cx];
    var t = { id: this.ids++, key: key, T: HK.TOWERS[key], lvl: 0, br: null, temper: 0, cx: cx, cz: cz, x: cx + .5, z: cz + .5, high: g === '^', rune: g === '*', cd: .15, ang: Math.PI, spent: c, mode: 'first', shut: 0, n: 0, kills: 0, done: 0, fired: false, tick: 2.5 };
    this.towers.push(t); this.grid[cx + ',' + cz] = t; this.refresh(); this.emit('build', { t: t }); return t;
  };
  P.upCost = function (t, br) { if (t.lvl >= 3) return Math.round(260 * Math.pow(1.22, t.temper)); return HK.stat(t.key, t.lvl + 1, br || t.br || 'a').c; };
  P.upgrade = function (t, br) { if (this.over || !t) return false; if (t.lvl === 1 && !br) return false; var c = this.upCost(t, br); if (this.gold < c) return false; this.gold -= c; t.spent += c; if (t.lvl === 1) t.br = br; if (t.lvl >= 3) t.temper++; else t.lvl++; this.refresh(); this.emit('upgrade', { t: t }); return true; };
  P.sellFor = function (t) { return Math.floor(t.spent * (t.fired ? .7 + this.pk('haggle') * .1 : 1)); };
  P.sell = function (t) { var i = this.towers.indexOf(t); if (i < 0) return; this.gold += this.sellFor(t); this.towers.splice(i, 1); delete this.grid[t.cx + ',' + t.cz]; this.refresh(); this.emit('sell', { t: t }); };
  // Works out each tower's numbers once, whenever something is built, upgraded or sold
  P.refresh = function () {
    var s = this, bells = this.towers.filter(function (t) { return t.key === 'bell'; });
    this.towers.forEach(function (t) {
      var b = HK.stat(t.key, t.lvl, t.br), o = {}, k, dm = 1, rt = 1, reach = (t.high ? 1.2 : 1), pk = { archer: 'fletch', ballista: 'fletch', mage: 'ink', totem: 'ink', bombard: 'powder', cauldron: 'powder' }[t.key]; for (k in b) o[k] = b[k]; if (pk) dm += s.pk(pk) * .08; if (pk === 'ink') reach *= 1 + s.pk('ink') * .03; if (t.rune) dm += .25; dm *= Math.pow(1.16, t.temper);
      if (t.key !== 'bell') { var br = 0, bd = 0; bells.forEach(function (q) { var a = HK.stat('bell', q.lvl, q.br), R = a.R * (q.high ? 1.2 : 1); if (hyp(q.x - t.x, q.z - t.z) <= R + .05) { var up = (1 + q.temper * .06) * (q.rune ? 1.25 : 1); br = Math.max(br, a.rate * up); bd = Math.max(bd, (a.dmg || 0) * up); } }); rt += br; dm *= 1 + bd; o.belled = br > 0; }
      o.R *= reach; if (o.d) o.d *= dm; if (o.dps) o.dps *= dm; if (o.pct) o.pct *= Math.min(1.6, dm); if (o.r) o.r /= rt; if (o.every) o.every /= rt; if (o.slow) o.slow = Math.min(.7, o.slow * (t.rune ? 1.15 : 1)); t.s = o;
    });
  };
  P.near = function (t, R) { // best target for this tower's aim setting
    var best = null, bv = -1e9, air = t.T.air || (t.br === 'a' && t.key === 'cauldron' && t.lvl > 1), R2 = R * R; for (var i = 0; i < this.foes.length; i++) { var e = this.foes[i]; if (e.hp <= 0 || (e.def.fly && !air)) continue; var dx = e.x - t.x, dz = e.z - t.z; var q2 = dx * dx + dz * dz; if (q2 > R2 || (t.s.min && q2 < t.s.min * t.s.min)) continue; var left = (e.len - e.d), v = t.mode === 'strong' ? e.hp + e.armour * 20 - left * .01 : t.mode === 'last' ? left : -left / Math.max(.6, e.def.spd); if (v > bv) { bv = v; best = e; } } return best;
  };
  P.fire = function (t, e) {
    var s = t.s, dx = e.x - t.x, dz = e.z - t.z, l = hyp(dx, dz) || 1, ux = dx / l, uz = dz / l, self = this; t.ang = Math.atan2(dz, dx); t.fired = true; t.n++; var fly = function (k, q, spd, o) { var sh = { k: k, x: t.x + ux * .3, z: t.z + uz * .3, y: 1.2, sx: t.x, sz: t.z, e: q, tx: q.x, tz: q.z, ty: q.y + .35, spd: spd, t: 0, own: t, s: s }; for (var z in o) sh[z] = o[z]; sh.dist0 = hyp(q.x - sh.x, q.z - sh.z) || .1; self.shots.push(sh); };
    this.emit('fire', { t: t, e: e, big: t.lvl > 1 });
    if (t.key === 'archer') { if (s.shots) { var L = this.foes.filter(function (q) { return q.hp > 0 && hyp(q.x - t.x, q.z - t.z) <= s.R; }).sort(function (a, b) { return (a.len - a.d) - (b.len - b.d); }); for (var i = 0; i < s.shots; i++) if (L.length) fly('arrow', L[i % L.length], 13, {}); } else fly(s.ap ? 'long' : 'arrow', e, s.ap ? 22 : 13, {}); }
    else if (t.key === 'mage') { if (s.chain) { var pts = [[t.x, 1.9, t.z]], got = {}, q = e, dmg = s.d; for (i = 0; i < s.chain && q; i++) { got[q.id] = 1; pts.push([q.x, q.y + .4, q.z]); var at = q; this.hurt(q, dmg, { kind: 'hex', dx: ux, dz: uz, pow: 1 }, t); dmg *= .86; q = null; var bd = 1.7; this.foes.forEach(function (o) { if (o.hp <= 0 || got[o.id]) return; var w = hyp(o.x - at.x, o.z - at.z); if (w < bd) { bd = w; q = o; } }); } this.emit('chain', { pts: pts, t: t }); } else fly('hex', e, 8.5, { toad: s.toad && t.n % s.nth === 0 ? s.toad : 0 }); }
    else if (t.key === 'bombard') { var T = l / 7 + .25, lead = this.ahead(e, T); fly('ball', { x: lead.x, z: lead.z, y: 0 }, 0, { T: T, ground: 1, e: null }); }
    else if (t.key === 'cauldron') { lead = this.ahead(e, .4); fly('oil', { x: lead.x, z: lead.z, y: 0 }, 0, { T: .42, ground: 1, e: null }); }
    else if (t.key === 'ballista') {
      var hits = [], reach = s.R + .4; this.foes.forEach(function (o) { if (o.hp <= 0) return; var rx = o.x - t.x, rz = o.z - t.z, al = rx * ux + rz * uz; if (al > 0 && al <= reach && Math.abs(rx * uz - rz * ux) < .36 + o.def.size * .08) hits.push([al, o]); }); hits.sort(function (a, b) { return a[0] - b[0]; }); if (s.drag) hits = [[l, e]];
      var end = s.drag ? l : reach; for (i = 0; i < hits.length && i < s.p; i++) { var o = hits[i][1]; var was = o.shield; this.hurt(o, s.d, { kind: 'pierce', dx: ux, dz: uz, pow: 1.6 }, t); if (s.rend && o.hp > 0 && !was && o.armour > 0) o.armour = Math.max(0, o.armour - s.rend); if (s.drag && o.hp > 0 && !was && !o.def.fly) { o.pull = Math.max(o.pull, s.drag * (o.def.big ? .22 : 1)); } if (i === s.p - 1) end = hits[i][0] + .4; if (was > 0) { end = hits[i][0]; break; } }
      this.emit('bolt', { t: t, ux: ux, uz: uz, end: Math.min(end, reach), e: e, drag: !!s.drag, rend: !!s.rend });
    }
  };
  // Where a walker will be in T seconds, so slow shells still land on people
  P.ahead = function (e, T) { var v = e.stun > 0 || e.fear > 0 ? 0 : e.def.spd * (1 - e.slow) * (e.toad > 0 ? .4 : 1) * (e.rush > 0 ? 2.2 : 1), o = {}; HK.roadAt(this.L.roads[e.lane], Math.min(e.len, e.d + v * T), o); o.x += -o.dz * e.off; o.z += o.dx * e.off; return o; };
  P.cast = function (id, x, z) {
    if (this.over || this.cd[id] > 0 || this.spellsOpen.indexOf(id) < 0) return false; this.cd[id] = HK.SPELLS[id].cd * (1 - this.pk('spells') * .12); var m = this.hpMul();
    if (id === 'hexfire') { this.shots.push({ k: 'meteor', x: x - 2.5, z: z - 3.5, y: 9, sx: x - 2.5, sz: z - 3.5, tx: x, tz: z, ty: 0, T: .55, t: 0, ground: 1, s: { d: 95 * (.6 + m * .4), s: HK.SPELLS.hexfire.R } }); }
    if (id === 'midnight') { var s = this; this.foes.forEach(function (e) { e.stun = Math.max(e.stun, e.def.boss ? 1.6 : 3); }); }
    if (id === 'riot') this.riot = 7; this.emit('cast', { id: id, x: x, z: z }); return true;
  };

  // ---- One step ----------------------------------------------------------------------------------
  P.step = function (dt) {
    var s = this, i, e, t, F = this.foes; if (this.over) { this.t += dt; return; } this.t += dt;
    for (var k in this.cd) if (this.cd[k] > 0) this.cd[k] = Math.max(0, this.cd[k] - dt); if (this.riot > 0) this.riot -= dt;
    if (this.active) { this.spawnT += dt; while (this.queue.length && this.queue[0].t <= this.spawnT) { var q = this.queue.shift(); this.spawn(q.f, q.lane); } } else if (this.wait > 0 && this.next) { this.wait -= dt; if (this.wait <= 0) { this.wait = 0; this.send(); } }
    for (i = 0; i < F.length; i++) { e = F[i]; e.slow = 0; e.sped = 0; e.b1 = 0; e.b2 = 0; }

    // Burning ground: the hottest pool counts in full, the rest a third
    for (i = this.pools.length - 1; i >= 0; i--) { var p = this.pools[i]; p.t -= dt; if (p.t <= 0) { this.pools.splice(i, 1); continue; } for (var j = 0; j < F.length; j++) { e = F[j]; if (e.hp <= 0 || e.def.fly) continue; var dx = e.x - p.x, dz = e.z - p.z; if (dx * dx + dz * dz > p.r * p.r) continue; if (p.dps > e.b1) { e.b2 += e.b1; e.b1 = p.dps; e.bo = p.own; } else e.b2 += p.dps; if (p.slow && !e.def.ward) e.slow = Math.max(e.slow, e.def.big ? p.slow * .5 : p.slow); } }
    for (i = 0; i < F.length; i++) { e = F[i]; if (e.b1 > 0) { e.burn = Math.max(e.burn, e.b1 * .35); e.burnT = 1.6; this.hurt(e, (e.b1 + e.b2 * .33) * dt, { kind: 'fire', quiet: 1 }, e.bo); } else if (e.burnT > 0) { e.burnT -= dt; this.hurt(e, e.burn * dt, { kind: 'fire', quiet: 1 }, e.bo); if (e.burnT <= 0) e.burn = 0; } }

    for (i = 0; i < this.towers.length; i++) { // auras first, they set this step's slow
      t = this.towers[i]; if (t.shut > 0) { t.shut -= dt; if (t.shut <= 0) this.emit('open', { t: t }); continue; } var L = t.s;
      if (t.key === 'totem') { var fear = false; if (L.fear) { t.tick -= dt; if (t.tick <= 0) { fear = true; } } var any = false; for (j = 0; j < F.length; j++) { e = F[j]; if (e.hp <= 0 || e.def.fly) continue; if (hyp(e.x - t.x, e.z - t.z) > L.R) continue; any = true; t.fired = true; if (!e.def.ward || e.toad > 0) { var sl = e.def.big ? L.slow * .5 : L.slow; if (sl > e.slow) e.slow = sl; if (fear && !e.def.big) e.fear = Math.max(e.fear, L.fear); } if (L.dps) this.hurt(e, (L.dps + (e.def.big ? L.pct * .5 : L.pct) * e.max) * dt, { kind: 'hex', quiet: 1 }, t); } if (fear) { if (any) { t.tick = L.every; this.emit('fear', { t: t }); } else t.tick = 0; } }
      else if (t.key === 'bell' && L.toll) { t.tick -= dt; if (t.tick <= 0) { var hit = 0; for (j = 0, k = F.length; j < k; j++) { e = F[j]; if (e.hp <= 0 || hyp(e.x - t.x, e.z - t.z) > L.R * 1.5) continue; hit = 1; this.stunned(e, L.stun); this.hurt(e, L.d + (e.def.big ? L.pct * .3 : L.pct) * e.max, { kind: 'knell', ap: 1, quiet: 1 }, t); e.hurt = .12; } if (hit) { t.tick = L.toll; t.fired = true; this.emit('toll', { t: t }); } else t.tick = 0; } }
    }

    for (i = 0; i < F.length; i++) { // marchers
      e = F[i]; if (e.hp <= 0) continue; var d = e.def; e.age += dt; if (e.hurt > 0) e.hurt -= dt; if (e.toad > 0) { e.toad -= dt; if (e.toad <= 0) this.emit('untoad', { e: e }); }
      if (d.id === 'king' || d.id === 'highking') for (j = 0; j < F.length; j++) if (F[j] !== e && !F[j].def.big && hyp(F[j].x - e.x, F[j].z - e.z) < 1.8) F[j].sped = 1;
      if (e.stun > 0) { e.stun -= dt; e.v = 0; continue; }
      if (d.heal && e.toad <= 0) { for (j = 0; j < F.length; j++) { var o = F[j]; if (o === e || o.hp <= 0 || o.hp >= o.max || o.burnT > 0 || o.def.fly) continue; if (hyp(o.x - e.x, o.z - e.z) < 1.7) { o.hp = Math.min(o.max, o.hp + o.max * (o.def.big ? .012 : d.heal) * dt); o.healed = .3; } } }
      if ((d.writ || d.id === 'highbailiff') && e.toad <= 0) { e.cd -= dt; if (e.cd <= 0) { var n = d.writ ? 1 : 3, near = this.towers.filter(function (t) { return t.shut <= 0 && hyp(t.x - e.x, t.z - e.z) < (d.writ ? 2.6 : 3.6); }).sort(function (a, b) { return hyp(a.x - e.x, a.z - e.z) - hyp(b.x - e.x, b.z - e.z); }).slice(0, n); if (near.length) { e.cd = 8; e.stun = .5; near.forEach(function (t) { t.shut = 5; s.emit('writ', { e: e, t: t }); }); } else e.cd = .4; } }
      if (d.id === 'falconer') { e.cd -= dt; if (e.cd <= 0) { e.cd = 5; for (j = 0; j < 2; j++) this.spawn('r', e.lane, { x: e.x + (j - .5) * .6, z: e.z }); this.emit('release', { e: e }); } }
      if (d.id === 'treasurer') { e.cd -= dt; if (e.cd <= 0) { e.cd = 1; var g = Math.min(this.gold, 4 + Math.floor(this.gold * .012)); if (g > 0) { this.gold -= g; e.purse += g; this.emit('steal', { e: e, n: g }); } } }
      var v = d.spd * (1 - e.slow) * (e.toad > 0 ? .4 : 1) * (e.sped ? 1.25 : 1); if (e.rush > 0) { e.rush -= dt; v *= 2.3; }
      if (e.pull > 0) { var m = Math.min(e.pull, 7 * dt); e.pull -= m; v = 0; e.d = Math.max(0, e.d - m); } else if (e.fear > 0) { e.fear -= dt; v *= -.8; }
      e.v = v; e.d = Math.max(0, e.d + v * dt); this.place3(e);
      if (e.d >= e.len - .35) { e.hp = 0; e.dead = 1; e.leaked = 1; this.lives -= d.lives; this.stats.leaks++; this.stats.into[e.f] = (this.stats.into[e.f] || 0) + d.lives; this.emit('leak', { e: e, n: d.lives }); }
    }

    var fast = this.riot > 0 ? 2 : 1;
    for (i = 0; i < this.towers.length; i++) { // shooters
      t = this.towers[i]; if (t.key === 'totem' || t.key === 'bell' || t.shut > 0) continue; L = t.s; t.cd -= dt * fast;
      if (L.cone) { var c = this.near(t, L.R); t.flame = !!c; if (c) { var want = Math.atan2(c.z - t.z, c.x - t.x), df = Math.atan2(Math.sin(want - t.ang), Math.cos(want - t.ang)); t.ang += clamp(df, -7 * dt, 7 * dt); t.fired = true; for (j = 0; j < F.length; j++) { e = F[j]; if (e.hp <= 0) continue; dx = e.x - t.x; dz = e.z - t.z; if (hyp(dx, dz) > L.R + .2) continue; var a = Math.atan2(dz, dx) - t.ang; if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) > L.cone) continue; e.burn = Math.max(e.burn, L.dps * .3); e.burnT = 1.6; e.bo = t; this.hurt(e, L.dps * dt * fast, { kind: 'fire', quiet: 1, dx: Math.cos(t.ang), dz: Math.sin(t.ang) }, t); } } continue; }
      if (t.cd > 0) continue; e = this.near(t, L.R); if (!e) { t.cd = 0; continue; } this.fire(t, e); t.cd = L.r;
    }

    for (i = this.shots.length - 1; i >= 0; i--) { // things in the air
      var h = this.shots[i]; h.t += dt; var done = false;
      if (h.ground) { var u = Math.min(1, h.t / h.T); h.x = h.sx + (h.tx - h.sx) * u; h.z = h.sz + (h.tz - h.sz) * u; h.y = h.k === 'meteor' ? 9 * (1 - u) : (h.k === 'bit' ? .1 : 1.1) * (1 - u) + Math.sin(u * 3.14159) * (h.k === 'bit' ? .7 : .7 + h.T * 1.4); done = u >= 1; }
      else { if (h.e && h.e.hp > 0) { h.tx = h.e.x; h.tz = h.e.z; h.ty = h.e.y + .35; } dx = h.tx - h.x; dz = h.tz - h.z; var dy = h.ty - h.y, l = hyp(dx, dz, dy), mv = h.spd * dt; if (l <= mv) { done = true; h.x = h.tx; h.z = h.tz; h.y = h.ty; } else { h.vx = dx / l; h.vy = dy / l; h.vz = dz / l; h.x += dx / l * mv; h.z += dz / l * mv; h.y += dy / l * mv; } }
      if (!done) continue; this.shots.splice(i, 1); var S = h.s;
      if (h.k === 'arrow' || h.k === 'long') { if (h.e.hp > 0) this.hurt(h.e, S.d, { kind: 'pierce', ap: S.ap, dx: h.vx, dz: h.vz, pow: h.k === 'long' ? 1.5 : .8 }, h.own); this.emit('land', { h: h }); }
      else if (h.k === 'hex') { this.emit('burst', { x: h.x, z: h.z, y: h.y, r: S.s, toad: h.toad }); this.blast(h.x, h.z, S.s, S.d, { kind: 'hex', toad: h.toad }, h.own, true); }
      else if (h.k === 'ball') { this.emit('boom', { x: h.x, z: h.z, r: S.s, big: S.stun ? 2 : 1 }); this.blast(h.x, h.z, S.s, S.d, { kind: 'blast', pow: S.stun ? 3 : 2, stun: S.stun }, h.own); if (S.bits) for (j = 0; j < S.bits; j++) { a = j / S.bits * 6.283 + this.rnd(); var rr = .6 + this.rnd() * .7; this.shots.push({ k: 'bit', x: h.x, z: h.z, y: 0, sx: h.x, sz: h.z, tx: h.x + Math.cos(a) * rr, tz: h.z + Math.sin(a) * rr, T: .32 + this.rnd() * .2, t: 0, ground: 1, own: h.own, s: { d: S.d * .5, s: .6 } }); } }
      else if (h.k === 'bit') { this.emit('boom', { x: h.x, z: h.z, r: S.s, big: 0 }); this.blast(h.x, h.z, S.s, S.d, { kind: 'blast', pow: 1.4 }, h.own); }
      else if (h.k === 'oil') { this.pools.push({ x: h.x, z: h.z, r: S.s, dps: S.dps, t: S.t, T: S.t, slow: S.slow || 0, own: h.own, id: this.ids++ }); this.emit('splash', { x: h.x, z: h.z, r: S.s, t: S.t }); }
      else if (h.k === 'meteor') { this.emit('boom', { x: h.x, z: h.z, r: S.s * 1.15, big: 3 }); this.blast(h.x, h.z, S.s, S.d, { kind: 'hexfire', ap: 1, pow: 3, stun: .4 }, null, true); }
    }

    for (i = F.length - 1; i >= 0; i--) if (F[i].dead) F.splice(i, 1);
    if (this.lives <= 0) { this.lives = 0; this.over = { win: false }; this.emit('fell'); return; }
    if (this.active && !this.queue.length && !F.length) { this.active = false; var b = 18 + 4 * this.wave; this.earn(b); this.emit('clear', { n: this.wave, gold: b }); this.tailor(); if (!this.next) { this.over = { win: true }; this.emit('held'); } else this.wait = 14; }
  };

  // ---- Saving between waves, so a phone that closes the page does not lose the run ----------------
  P.pack = function () { return { v: 1, map: this.map.id, endless: this.endless, iron: this.iron, wave: this.wave, gold: Math.floor(this.gold), lives: this.lives, seed: this.seed, cd: this.cd, cloak: this.cloak, seen: this.seen1, kills: this.stats.kills, leaks: this.stats.leaks, tw: this.towers.map(function (t) { return [t.key, t.cx, t.cz, t.lvl, t.br, t.temper, t.spent, t.mode, t.kills]; }) }; };
  P.unpack = function (o) {
    var s = this; this.wave = o.wave | 0; this.lives = clamp(o.lives | 0, 1, this.maxLives); this.stats.kills = o.kills | 0; this.stats.leaks = o.leaks | 0; for (var k in this.cd) this.cd[k] = +(o.cd || {})[k] || 0;
    (o.tw || []).forEach(function (q) { if (!HK.TOWERS[q[0]]) return; s.gold = 1e9; var t = s.build(q[0], q[1], q[2]); if (!t) return; t.lvl = clamp(q[3] | 0, 0, 3); t.br = q[4] === 'b' ? 'b' : t.lvl > 1 ? 'a' : null; t.temper = q[5] | 0; t.spent = q[6] | 0; t.mode = q[7] || 'first'; t.kills = q[8] | 0; t.fired = true; }); this.gold = o.gold | 0; this.refresh(); this.events = []; this.seen1 = o.seen || {}; this.cloak = o.cloak && HK.CLOTH[o.cloak.key] ? { key: o.cloak.key, r: clamp(+o.cloak.r || 0, 0, HK.TAILOR.max) } : null; this.plan(); this.wait = -1;
  };
})();
