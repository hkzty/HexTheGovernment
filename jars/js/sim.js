// The rules. No drawing, no sound: it steps at 60 a second and reports what happened in S.ev.
(function (g) {
  var JR = g.JR, G = JR.GEO, clamp = JR.clamp, INKS = JR.INKS, abs = Math.abs;

  function Sim(o) {
    o = o || {};
    var P = JR.PLACES[o.place || 0];
    this.o = o; this.place = o.place || 0; this.P = P; this.storm = o.storm || 0; this.mode = o.mode || 'story';
    this.r = JR.rng(o.seed || 1); this.sky = o.sky || 13.5;
    this.cartId = o.cart || 'runner'; this.C = JR.CARTS[this.cartId]; this.medals = o.medals == null ? 99 : o.medals;
    this.t = 0; this.wave = 0; this.phase = 'ready'; this.ev = [];
    this.cash = P.cash; this.earned = 0; this.sold = 0; this.lv = {}; this.perks = {}; for (var k in JR.SHOP) this.lv[k] = 0;
    this.demand = {}; JR.JARS.forEach(function (i) { this.demand[i] = 1; }, this);
    this.walls = { max: JR.WALL, hp: JR.WALL }; if (this.storm >= 5) this.walls.hp = JR.WALL * JR.STORM_WALL;
    this.cart = { x: 0, v: 0, to: 0, stun: 0, tilt: 0 }; this.ghost = { x: 0, n: 0 };
    this.jar = null; this.newJar(); this.rack = []; this.sel = 0; this.jid = 0;
    this.drops = []; this.clouds = []; this.foes = []; this.falls = []; this.shots = []; this.pools = []; this.mines = []; this.queue = []; this.bolts = []; this.tapes = [];
    this.guns = [-1, 1].map(function (s) { return { s: s, ink: null, n: 0, max: 1, pow: 1, cd: 0.5, jam: null, aim: 0, kick: 0 }; });
    this.wind = 0; this.gust = 0; this.boss = null; this.coat = null; this.by = {}; this.tally = { kills: 0, red: 0, struck: 0, shatter: 0, link: 0, jars: 0, soldInks: {}, caught: 0, missed: 0, pure: 0, dmgThrow: 0, dmgGun: 0 };
    this.feat = P.feat.id === 'dodge' || P.feat.id === 'clean'; this.fast = 0; this.lastDrop = -9; this.missN = 0; this.uid = 0; this.idle = 0; this.used = {};
  }
  var S = Sim.prototype;
  S.say = function (k, o) { o = o || {}; o.k = k; this.ev.push(o); return o; };
  S.drain = function () { var e = this.ev; this.ev = []; return e; };

  // ---- the jar being filled
  S.newJar = function () { this.jar = { n: {}, tot: 0, order: [] }; };
  S.cap = function () { var c = this.C.cap; if (this.perks.shotglass) c *= 0.7; if (this.perks.demijohn) c *= 1.4; return Math.max(4, Math.round(c)); };
  S.rackMax = function () { return this.C.rack + this.lv.rack; };
  S.rimW = function () { return this.C.rim + this.lv.rim * 0.26; };
  S.twin = function () { return !!(this.C.twin || this.perks.mirror); };
  // What a mix of drops amounts to: its main ink, a second one if there is enough, and whether it is pure
  S.grade = function (n, tot) {
    var best = null, two = null, k; if (!tot) return { ink: 'plain', two: null, pure: false };
    for (k in n) if (k !== 'plain' && (!best || n[k] > n[best])) best = k;
    if (!best || n[best] / tot < 0.3) return { ink: 'plain', two: null, pure: (n.plain || 0) / tot >= JR.PURE };
    for (k in n) if (k !== best && k !== 'plain' && n[k] / tot >= JR.SECOND && (!two || n[k] > n[two])) two = k;
    return { ink: best, two: two, pure: n[best] / tot >= JR.PURE };
  };
  S.fill = function (ink, amt) {
    var j = this.jar, cap = this.cap(); if (j.tot >= cap) return false;
    amt = Math.min(amt, cap - j.tot); j.n[ink] = (j.n[ink] || 0) + amt; j.tot += amt; j.order.push(ink);
    if (j.tot >= cap - 0.001) { if (this.rack.length < this.rackMax()) this.cork(); else this.say('full'); }
    return true;
  };
  S.cork = function () {
    var j = this.jar, cap = this.cap(); if (this.rack.length >= this.rackMax()) { this.say('deny', { why: 'Rack is full' }); return false; }
    if (j.tot < cap * 0.35) { this.say('deny', { why: 'Not enough in it yet' }); return false; }
    var q = this.grade(j.n, j.tot), size = j.tot / cap; var o = { id: ++this.jid, ink: q.ink, two: q.two, pure: q.pure, size: size, order: j.order.slice(), born: this.t };
    if (this.perks.purist) o.two = null; this.rack.push(o); this.tally.jars++; if (q.pure) this.tally.pure++; this.newJar(); if (this.sel >= this.rack.length) this.sel = this.rack.length - 1;
    this.say('cork', { jar: o }); return true;
  };
  // How hard a jar hits, before the target has any say
  S.power = function (j) {
    var p = Math.pow(j.size, 0.85) * this.C.pow * (1 + this.lv.glass * 0.16), K = this.perks;
    if (j.pure) p *= K.blend ? 1 : 1.4; else if (j.two) p *= K.blend ? 1.62 : 1.08; if (K.purist && j.pure) p *= 1.4;
    if (K.shotglass) p *= 0.82; if (K.demijohn) p *= 1.55; if (this.C.age) p *= 1 + Math.min(1, (this.t - j.born) / 22) * 1.05;
    if (K.laststand && this.walls.hp < this.walls.max / 3) p *= 1.6; return p;
  };
  S.price = function (j) {
    var p = INKS[j.ink].price * j.size * (j.pure ? 1.5 : j.two ? 1.15 : 1) * (1 + this.lv.market * 0.2) * (this.C.cap / 14), K = this.perks;
    if (K.demijohn) p *= 1.8; if (K.shotglass) p *= 0.8; if (this.C.age) p *= 1 + Math.min(1, (this.t - j.born) / 22) * 0.6;
    p *= this.demand[j.ink]; if (this.shut) p *= 0.25; if (K.shorts) p *= this.used['sale' + j.ink] ? 0.7 : 2; return Math.max(1, Math.round(p));
  };
  // Where a jar would go if it were let go right now
  S.zone = function (x) { x = x == null ? this.cart.x : x; var a = abs(x); return a < G.till ? 'till' : a < G.gun ? (x < 0 ? 'gunL' : 'gunR') : 'lane'; };

  // ---- letting go
  S.drop = function (i) {
    if (this.phase !== 'wave' || this.cart.stun > 0) return false; if (i == null) i = this.sel; var j = this.rack[i]; if (!j) { this.say('deny', { why: this.jar.tot ? 'Nothing corked yet' : 'Catch some rain first' }); return false; }
    this.rack.splice(i, 1); this.sel = clamp(this.sel > i ? this.sel - 1 : this.sel, 0, Math.max(0, this.rack.length - 1));
    var p = this.power(j), dbl = this.perks.double && this.t - this.lastDrop < 1.5; if (dbl) p *= 1.5; this.lastDrop = this.t;
    this.falls.push({ id: j.id, jar: j, x: this.cart.x, y: 4.2, v: -5, pow: p, zone: this.zone(), dbl: dbl }); this.say('drop', { x: this.cart.x, jar: j, zone: this.zone() });
    if (this.jar.tot >= this.cap() - 0.001) this.cork(); return true;
  };
  S.sell = function (j, x) {
    var p = this.price(j); this.cash += p; this.earned += p; this.sold++; this.used['sale' + j.ink] = 1; this.demand[j.ink] = Math.max(0.3, this.demand[j.ink] - (0.26 - this.lv.market * 0.025)); if (this.perks.fireSale) this.fast = 6;
    this.tally.soldInks[j.ink] = 1; if (this.P.feat.id === 'mixed' && Object.keys(this.tally.soldInks).length >= 3) this.feat = true; this.say('sell', { cash: p, jar: j, x: x });
  };
  S.load = function (gun, j, pow) {
    var n = Math.round(JR.SHOTS * j.size * (this.C.cap / 14) * (this.perks.overclock ? 1 : 1)); if (gun.ink === j.ink && gun.n > 0) n += gun.n; n = Math.min(n, 60);
    gun.ink = j.ink; gun.two = j.two; gun.n = n; gun.max = n; gun.pow = pow / Math.pow(j.size, 0.85) / Math.pow(this.C.pow, 0.5); gun.cd = Math.min(gun.cd, 0.2); this.say('load', { g: gun.s, jar: j });
  };

  // ---- hurting suits
  S.hurt = function (e, amt, ink, src, link) {
    if (e.dead || amt <= 0) return 0; if (e.boss) return this.bossHurt(e, amt, ink, src);
    if (e.coat && e.coat === ink) amt *= this.perks.tailor ? 0.73 : 0.2; if (e.armour && e.bare <= 0) amt *= 0.4;
    if (e.frozen > 0 && (ink === 'fire' || ink === 'plain') && src === 'jar') { amt *= ink === 'plain' ? 2.1 : 1.6; e.frozen = 0; e.slow = 1.5; this.tally.shatter++; if (this.P.feat.id === 'shatter' && this.tally.shatter >= 10) this.feat = true; this.say('shatter', { x: e.x, y: e.y, z: e.z }); if (this.perks.icebox) this.near(e.x, 1.5, function (q) { if (q !== e) this.hurt(q, 18, 'ice', 'chain', 1); }); }
    var d = Math.min(e.hp, amt); e.hp -= amt; e.flash = 0.12; this.by[ink] = (this.by[ink] || 0) + d; if (src === 'gun') this.tally.dmgGun += d; else this.tally.dmgThrow += d;
    this.say('hurt', { e: e, d: amt, ink: ink, src: src, coat: e.coat === ink });
    if (e.mark > 0 && !link) { var self = this, k = 0; this.foes.slice().forEach(function (q) { if (q !== e && q.mark > 0 && !q.dead) { var was = q.dead; self.hurt(q, amt * JR.SHARE, 'hex', 'link', 1); if (!was && q.dead) k++; } }); if (k && this.P.feat.id === 'link') { this.tally.link = Math.max(this.tally.link, k + (e.hp <= 0 ? 1 : 0)); if (this.tally.link >= 3) this.feat = true; } }
    if (e.hp <= 0) this.kill(e, ink); return d;
  };
  S.kill = function (e, ink) {
    if (e.dead) return; e.dead = true; this.tally.kills++; var i, self = this;
    if (e.loot) { this.cash += e.loot; this.say('back', { x: e.x, cash: e.loot }); }
    if (e.jam) { e.jam.jam = null; }
    var gold = e.gold || 0; for (i = 0; i < gold; i++) this.drops.push({ id: ++this.uid, ink: 'gold', x: clamp(e.x + this.r.range(-1.6, 1.6), -G.half, G.half), y: this.sky - i * 0.7, vy: -5.5, vx: 0, s: 0 });
    this.say('kill', { e: e, ink: ink });
    if (this.perks.boneyard && e.mark > 0) this.near(e.x, 1.6, function (q) { if (q !== e) self.hurt(q, 26, 'hex', 'chain', 1); });
  };
  S.near = function (x, r, f) { var self = this; this.foes.slice().forEach(function (e) { if (!e.dead && abs(e.x - x) < r + e.r * 0.6) f.call(self, e, abs(e.x - x)); }); };

  // One ink's worth of effect on the ground at x
  S.effect = function (ink, x, pow, jar, soft) {
    var B = JR.BLAST[ink], self = this, r = B.r * (0.82 + 0.18 * Math.min(1.6, jar.size * Math.sqrt(this.C.pow))), dmg = B.dmg * pow * (soft || 1), K = this.perks; if (ink === 'fire' && K.napalm) dmg *= 0.7;
    if (ink === 'fire') this.pools.slice().forEach(function (q) { if (q.ink === 'acid' && abs(q.x - x) < q.r + r) { q.t = 0; self.say('ignite', { x: q.x, r: 2.6 }); self.near(q.x, 2.4, function (e) { self.hurt(e, 46 * pow, 'fire', 'pool'); }); } });
    this.near(x, r, function (e, d) {
      if (e.y > 1.5 && !e.boss) return; var a = dmg * (1 - 0.45 * clamp(d / (r + 0.3), 0, 1)); if (K.crit) a *= d < 0.4 ? 1.8 : 0.85; this.hurt(e, a, ink, 'jar'); if (!e.dead) this.afflict(e, ink, pow, B);
    });
    if (ink === 'acid') this.pools.push({ x: x, r: r, t: B.poolT, max: B.poolT, ink: 'acid', dps: B.pool * pow });
    if (ink === 'fire' && K.napalm) this.pools.push({ x: x, r: r * 0.85, t: 4, max: 4, ink: 'fire', dps: 13 * pow });
    this.say('blast', { x: x, r: r, ink: ink, pow: pow, y: 0 });
  };
  S.afflict = function (e, ink, pow, B, k) {
    k = k || 1; var res = e.coat === ink ? (this.perks.tailor ? 0.7 : 0.15) : 1, big = e.boss ? 0.25 : e.type === 'dozer' ? 0.4 : e.type === 'trillionaire' ? 0.65 : 1; k *= res;
    if (ink === 'plain' && !e.boss) e.push = (e.x < 0 ? -1 : 1) * B.push * 5.5 * k * big * Math.min(1.5, pow);
    if (ink === 'fire') { e.burn = Math.max(e.burn, B.burnT * k); e.burnD = B.burn * pow; if (e.umb) { e.umb = 0; this.say('umb', { e: e, broke: 1, burn: 1 }); } }
    if (ink === 'ice') { var t = B.freeze * k * big * (this.perks.icebox ? 1.6 : 1); if (t > 0.3 && !e.boss) e.frozen = Math.max(e.frozen, t); e.slow = Math.max(e.slow, t + B.slow * k); }
    if (ink === 'acid') e.bare = Math.max(e.bare, 7 * k);
    if (ink === 'hex' && res > 0.5) e.mark = Math.max(e.mark, B.mark);
  };
  S.land = function (f) {
    var j = f.jar, x = f.x; if (this.boss && this.bossLand(f)) return;
    if (this.perks.mines && abs(x) > G.gun) { var hit = false; this.near(x, 0.9, function () { hit = true; }); if (!hit) { this.mines.push({ x: x, f: f, t: 30 }); this.say('mine', { x: x, ink: j.ink }); return; } }
    this.burst(f);
  };
  S.burst = function (f) { var j = f.jar; if (j.two) { this.effect(j.ink, f.x, f.pow, j, 0.8); this.effect(j.two, f.x, f.pow, j, 0.8); } else this.effect(j.ink, f.x, f.pow, j); this.say('smash', { x: f.x, jar: j, pow: f.pow, dbl: f.dbl }); };

  // ---- who walks in
  S.make = function (type, side, o) {
    var F = JR.FOES[type], w = this.wave, m = this.hpK(); o = o || {};
    var e = { id: ++this.uid, type: type, F: F, x: side * (G.spawn + (o.back || 0)), y: F.fly || 0, z: this.r.range(-0.75, 0.75), dir: -side, hp: F.hp * m, max: F.hp * m, sp: F.sp * this.r.range(0.92, 1.08) * (1 + this.storm * 0.02), r: F.r, hit: F.hit * (1 + 0.09 * this.place + 0.05 * this.lap()), cd: 0.3, armour: !!F.arm, bare: 0, umb: F.umb || 0, frozen: 0, slow: 0, burn: 0, burnD: 0, mark: 0, flash: 0, push: 0, gold: F.gold || 0, walk: this.r() * 6, atk: 0, coat: null, fast: 0 };
    if (o.x != null) e.x = o.x; if (this.coat && this.r() < this.coat.p) e.coat = this.coat.ink; this.foes.push(e); this.say('enter', { e: e }); return e;
  };
  S.lap = function () { return this.mode === 'endless' ? Math.max(0, this.wave) * 0.55 : this.wave * 0.5; };
  S.hpK = function () { var k = this.P.hp * (1 + 0.055 * Math.min(this.wave, 8)) * (1 + 0.03 * this.storm); if (this.mode === 'endless' && this.wave > 7) k *= Math.pow(1.08, this.wave - 7); return k; };
  S.isBoss = function () { return this.mode === 'endless' ? this.wave % 5 === 4 : this.wave === JR.WAVES - 1; };
  S.plan = function () {
    var w = this.wave, P = this.P, eff = this.mode === 'endless' ? Math.min(w, 7) + Math.max(0, w - 7) * 0.55 : w, B = (5 + eff * 2.4 + eff * eff * 0.16) * P.scale * (1 + (w ? 0.04 : 0) * this.storm), boss = this.isBoss(); if (boss) B *= 0.55;
    var mix = {}, k; for (k in P.mix) if (P.mix[k][0] <= w) mix[k] = P.mix[k][1]; if (this.mode === 'endless' && w >= 5) for (k in JR.FOES) mix[k] = Math.max(mix[k] || 0, 1.5);
    var q = [], t = this.wave === 0 ? 3.5 : 2, first = {}, span = boss ? 50 : 32 + Math.min(12, w * 2), gap, n = 0; for (k in P.mix) if (P.mix[k][0] === w && w > 0) first[k] = 1;
    // New faces always turn up once, early, so the first meeting is never by chance
    for (k in first) { q.push({ t: t + 3, type: k, s: this.r() < 0.5 ? -1 : 1 }); B -= JR.FOES[k].cost; }
    var groups = Math.max(4, Math.round(5 + eff * 0.8)); gap = span / groups; var each = Math.max(1, B / groups);
    for (var i = 0; i < groups; i++) { var side = this.r() < 0.5 ? -1 : 1, b = each * (0.7 + 0.6 * (i / groups)), at = t + i * gap + this.r() * 1.2; n = 0; while (b > 0.4 && n++ < 14) { var ty = this.r.weigh(mix); if (JR.FOES[ty].cost > b + 2.2) { ty = this.r() < 0.6 ? 'politician' : 'billionaire'; } b -= JR.FOES[ty].cost; q.push({ t: at + n * 0.5, type: ty, s: this.r() < 0.18 + 0.04 * w ? -side : side }); } }
    q.sort(function (a, b) { return a.t - b.t; }); this.queue = q; this.dry = boss ? 1e9 : span + 14; this.wt = 0;
  };
  S.start = function () {
    var c = null, k, tot = 0, top = null, s; this.phase = 'wave'; this.ev = []; this.used = {}; this.tally.soldInks = {}; for (k in this.demand) this.demand[k] = Math.min(1, this.demand[k] + 0.5);
    for (k in this.by) { tot += this.by[k]; if (k !== 'plain' && (!top || this.by[k] > this.by[top])) top = k; }
    // The raincoats: lean on one ink and next wave they come dressed for it
    if (top) { s = this.by[top] / tot; c = { ink: top, p: clamp((s - 0.34) * 1.7, 0, 0.8) }; if (this.storm >= 3) c.p = Math.max(c.p, 0.28); }
    else if (this.storm >= 3) { var L = Object.keys(this.P.inks).filter(function (q) { return q !== 'plain'; }); c = { ink: this.r.pick(L), p: 0.28 }; }
    this.coat = c && c.p > 0.05 ? c : null; this.by = {}; this.plan(); this.clouds = []; this.drops = []; this.nextCloud = 0; this.gustT = 6; this.surge = 0; this.boltT = 7; this.boss = null; this.shut = false; if (this.isBoss()) this.bossIn(); this.say('wave', { n: this.wave, boss: this.boss, coat: this.coat });
  };
  // What is coming, for the yard screen
  S.forecast = function () { var tot = 0, top = null, k; for (k in this.by) { tot += this.by[k]; if (k !== 'plain' && (!top || this.by[k] > this.by[top])) top = k; } if (!top) return null; var p = clamp((this.by[top] / tot - 0.34) * 1.7, 0, 0.8); return p > 0.05 ? { ink: top, p: p, share: this.by[top] / tot } : null; };

  // ---- rain
  S.cloudInk = function () {
    var P = this.P, o = {}, k, live = this.clouds; for (k in P.inks) { o[k] = P.inks[k]; if (k === 'plain') o[k] *= Math.pow(0.8, this.lv.cloud); live.forEach(function (c) { if (c.ink === k) o[k] *= 0.2; }); }
    var red = P.red * (this.storm >= 2 ? 1.8 : 1), sum = 0; for (k in o) sum += o[k]; if (this.wave > 0 || this.place > 0) if (!live.some(function (c) { return c.ink === 'red'; }) && this.r() < red * 1.6) return 'red'; return this.r.weigh(o);
  };
  S.addCloud = function (ink) {
    var w = this.r.range(2.6, 3.8), best = 0, bs = -1, i, x, d, self = this; for (i = 0; i < 6; i++) { x = this.r.range(-G.half + 1.4, G.half - 1.4); d = 9; this.clouds.forEach(function (c) { d = Math.min(d, abs(c.x - x)); }); if (d > bs) { bs = d; best = x; } }
    var c = { id: ++this.uid, x: best, ink: ink || this.cloudInk(), w: w, age: 0, life: this.r.range(9, 14), vx: this.r.range(-0.35, 0.35), next: 1.1, str: null }; this.clouds.push(c); this.say('cloud', { c: c }); return c;
  };
  S.rain = function (dt) {
    var self = this, want = this.boss ? 3 : 3, dry = this.wt > this.dry, P = this.P, wx = P.id, rate = (1 + this.lv.cloud * 0.14); if (dry && !this.shut) { this.shut = true; this.say('shut', {}); } this.nextCloud -= dt; if (this.clouds.length < want && this.nextCloud <= 0) { this.addCloud(); this.nextCloud = 0.8; }
    // Weather
    if (wx === 'row') { this.gustT -= dt; if (this.gustT <= 0) { if (this.gust) { this.gust = 0; this.gustT = this.r.range(5, 9); } else { this.gust = (this.r() < 0.5 ? -1 : 1) * this.r.range(1.8, 2.8); this.gustT = this.r.range(3, 5); this.say('gust', { d: this.gust }); } } }
    if (wx === 'dam') { this.surge -= dt; if (this.surge < -6) { this.surge = 7; this.say('surge', {}); } rate *= this.surge > 0 ? 1.7 : 0.4; }
    var hillGust = 0; this.wind += ((this.gust + hillGust + (this.blow || 0)) - this.wind) * Math.min(1, dt * 1.6);
    if (wx === 'dock') { this.boltT -= dt; if (this.boltT <= 0) { this.boltT = this.r.range(6.5, 10) / (1 + this.storm * 0.08); this.bolts.push({ x: clamp(this.cart.x + this.r.range(-1.6, 1.6), -8, 8), t: 1.35 }); this.say('charge', { x: this.bolts[this.bolts.length - 1].x }); } }
    for (var i = this.clouds.length - 1; i >= 0; i--) {
      var c = this.clouds[i]; c.age += dt; c.x += (c.vx + this.wind * 0.15) * dt; if (abs(c.x) > G.half - 1) c.vx = -Math.sign(c.x) * abs(c.vx || 0.2); c.x = clamp(c.x, -G.half + 0.8, G.half - 0.8); if (c.age > c.life) { this.clouds.splice(i, 1); this.nextCloud = Math.max(this.nextCloud, 0.3); continue; }
      c.next -= dt * rate; if (c.next > 0) continue;
      // Rain falls in strings you can follow; catching a whole string pays a little extra
      if (!c.str) { var red = c.ink !== 'red' && this.r() < P.red * (this.storm >= 2 ? 0.9 : 0.6) && (this.wave > 0 || this.place > 0), n = red ? 3 : 4 + ((this.r() * 4) | 0); c.str = { id: ++this.uid, n: n, i: 0, got: 0, ink: red ? 'red' : c.ink, x: this.r.range(-c.w / 2, c.w / 2), k: this.r.range(-0.42, 0.42), a: this.r.range(0, 0.7), p: this.r() * 6 }; }
      var s = c.str, x = c.x + s.x + s.k * s.i + Math.sin(s.p + s.i * 0.9) * s.a; x = clamp(x, -G.half + 0.3, G.half - 0.3); this.drops.push({ id: ++this.uid, ink: s.ink, x: x, y: this.sky, vx: 0, vy: -this.r.range(6.2, 6.6), str: s, s: this.r() }); s.i++;
      if (s.i >= s.n) { c.str = null; c.next = this.r.range(0.6, 1.15); } else c.next = 0.22;
    }
    var C = this.cart, half = this.rimW() / 2, mag = this.perks.magnet, B = this.boss;
    for (i = this.drops.length - 1; i >= 0; i--) {
      var d = this.drops[i], py = d.y; d.vx += (this.wind * (0.5 + 0.5 * d.s) - d.vx) * Math.min(1, dt * 3); if (B && B.pull) d.vx += clamp((B.x - d.x) * B.pull, -9, 9) * dt * 3; if (mag && d.y < G.rim + 3.2 && d.y > G.rim && abs(d.x - C.x) < half + 1.2 && abs(d.x - C.x) > half * 0.7) d.x += Math.sign(C.x - d.x) * 3.6 * dt;
      d.x += d.vx * dt; d.y += d.vy * dt; if (d.x < -G.half) d.x = -G.half; if (d.x > G.half) d.x = G.half;
      if (py > G.rim && d.y <= G.rim) {
        if (abs(d.x - C.x) <= half) { this.catchDrop(d, false); this.drops.splice(i, 1); continue; }
        if (this.twin() && abs(d.x - this.ghost.x) <= half * 0.85 && d.ink !== 'red' && d.ink !== 'bomb') { this.catchDrop(d, true); this.drops.splice(i, 1); continue; }
        if (d.ink !== 'red' && d.ink !== 'gold' && d.ink !== 'bomb') { this.tally.missed++; if (this.perks.gutter && ++this.missN % 10 === 0) { this.fill(d.ink, 1); this.say('gutter', { ink: d.ink }); } }
      }
      if (d.ink === 'bomb') { if (d.y < 0.3) { this.bombLand(d); this.drops.splice(i, 1); } continue; }
      if (abs(d.x) < G.gun && d.y < 2.6 || d.y < 0.05) { this.drops.splice(i, 1); this.say('splash', { x: d.x, y: Math.max(0.02, d.y), ink: d.ink }); }
    }
  };
  S.catchDrop = function (d, ghost) {
    var k = d.ink, j = this.jar; if (k === 'bomb') { this.catchBomb(d); return; }
    if (k === 'gold') { this.cash += 5; this.earned += 5; this.say('gold', { x: d.x }); return; }
    if (k === 'red') { this.tally.red++; if (this.P.feat.id === 'clean' && this.tally.red > 10) this.feat = false; if (this.perks.barter) { this.cash += 4; this.earned += 4; } var n = this.perks.thick ? 1 : 3; for (var i = 0; i < n && j.order.length; i++) { var o = j.order.pop(); var a = Math.min(j.n[o], 1); j.n[o] -= a; j.tot = Math.max(0, j.tot - a); if (j.n[o] <= 0.001) delete j.n[o]; } if (!j.order.length) this.newJar(); this.say('red', { x: d.x }); if (d.str) d.str.got = -99; return; }
    this.tally.caught++; var ok = this.fill(k, ghost ? (this.C.twin ? 0.6 : 0.5) : 1); this.say('catch', { x: d.x, ink: k, ok: ok, ghost: ghost, tot: this.jar.tot, run: d.str ? d.str.got + 1 : 1 });
    if (d.str && !ghost) { d.str.got++; if (d.str.got === d.str.n) { this.fill(k, 1); this.say('run', { x: d.x, ink: k, n: d.str.n }); } }
  };

  // ---- one tick. inp: {to: x or null, dir: -1..1}
  S.step = function (dt, inp) {
    if (this.phase !== 'wave') return; this.t += dt; if (!this.hold) this.wt += dt; inp = inp || {}; var C = this.cart, i, self = this, half = this.rimW() / 2, lim = G.half - half * 0.6, top = 15.5 * this.C.sp;
    // Cart: quick to answer, a little weight in the stop
    if (C.stun > 0) { C.stun -= dt; C.v *= 1 - Math.min(1, dt * 8); } else { if (inp.to != null) C.to = clamp(inp.to, -lim, lim); if (inp.dir) C.to = clamp(C.x + inp.dir * 1.9 * this.C.sp, -lim, lim); else if (inp.dir === 0) C.to = clamp(C.x + C.v * 0.03, -lim, lim); var v = clamp((C.to - C.x) * 17 * this.C.sp, -top, top); if (this.blow) v += this.blow * 0.9; C.v += clamp(v - C.v, -150 * dt * this.C.sp, 150 * dt * this.C.sp); }
    var ox = C.x; C.x = clamp(C.x + C.v * dt, -lim, lim); if (C.x === ox && abs(C.v) > 0.1 && abs(C.x) === lim) C.v = 0;
    // Tape across the rail stops the cart until it is hit or it perishes
    for (i = this.tapes.length - 1; i >= 0; i--) { var T = this.tapes[i]; T.t -= dt; if (T.t <= 0) { this.tapes.splice(i, 1); this.say('tapeoff', { x: T.x }); continue; } if (T.wind > 0) { T.wind -= dt; continue; } var gapL = T.x - half - 0.15, gapR = T.x + half + 0.15; if (C.x > gapL && C.x < gapR) { if (abs(C.v) > 7 && !(T.cd > 0)) { T.hp--; T.cd = 0.25; this.say('taperip', { x: T.x, hp: T.hp }); } C.x = ox < T.x ? gapL : gapR; C.v *= -0.3; if (T.hp <= 0) T.t = 0; } T.cd -= dt; }
    this.ghost.x = -C.x; this.fast = Math.max(0, this.fast - dt); for (var k in this.demand) this.demand[k] = Math.min(1, this.demand[k] + dt * (0.022 + this.lv.market * 0.005));
    for (i = this.bolts.length - 1; i >= 0; i--) { var b = this.bolts[i]; b.t -= dt; if (b.t <= 0) { this.bolts.splice(i, 1); this.say('bolt', { x: b.x }); if (abs(C.x - b.x) < 1.15 + half * 0.3) { this.tally.struck++; if (this.P.feat.id === 'dodge') this.feat = false; this.shock(0.9); } this.near(b.x, 1.3, function (e) { if (!e.boss) self.hurt(e, 55, 'plain', 'bolt'); }); } }
    this.rain(dt);
    // Spawns
    while (this.queue.length && this.queue[0].t <= this.wt) { var q = this.queue.shift(); this.make(q.type, q.s); }
    this.walk(dt); this.fire(dt); if (this.boss) this.bossStep(dt);
    // Falling jars
    for (i = this.falls.length - 1; i >= 0; i--) {
      var f = this.falls[i], py = f.y; f.v -= 30 * dt; f.y += f.v * dt; var hitE = null;
      this.foes.forEach(function (e) { if (e.dead || hitE || e.boss) return; if (e.y > 1.5 && py > e.y + 0.5 && f.y <= e.y + 1.9 && abs(e.x - f.x) < 0.95) hitE = e; else if (e.umb > 0 && f.y < 2.5 && abs(e.x - f.x) < 1.15 && e.frozen <= 0) hitE = e; });
      if (hitE) { this.falls.splice(i, 1); this.midair(f, hitE); continue; }
      if (this.boss && this.bossCatch(f, py)) { this.falls.splice(i, 1); continue; }
      if (f.zone !== 'lane') { if (f.y < 2.9) { this.falls.splice(i, 1); if (f.zone === 'till') this.sell(f.jar, f.x); else { var gn = this.guns[f.zone === 'gunL' ? 0 : 1]; if (gn.jam) { this.say('smash', { x: f.x, y: 2.8, jar: f.jar, pow: f.pow }); this.hurt(gn.jam, 60 * f.pow, f.jar.ink, 'jar'); } else this.load(gn, f.jar, f.pow); } } continue; }
      if (f.y <= 0.15) { this.falls.splice(i, 1); this.land(f); }
    }
    for (i = this.mines.length - 1; i >= 0; i--) { var m = this.mines[i]; m.t -= dt; var hit = m.t <= 0; this.near(m.x, 0.7, function (e) { if (e.y < 1.5) hit = true; }); if (hit) { this.mines.splice(i, 1); this.burst(m.f); } }
    for (i = this.pools.length - 1; i >= 0; i--) { var p = this.pools[i]; p.t -= dt; p.tick = (p.tick || 0) - dt; if (p.tick <= 0) { p.tick = 0.35; this.near(p.x, p.r, function (e) { if (e.y > 1.5 && !e.boss) return; if (p.ink === 'acid') { e.bare = Math.max(e.bare, e.coat === 'acid' ? 0 : 2); e.slow = Math.max(e.slow, 0.4); } self.hurt(e, p.dps * 0.35, p.ink, 'pool'); }); } if (p.t <= 0) this.pools.splice(i, 1); }
    if (this.foes.some(function (e) { return e.dead || e.gone; })) this.foes = this.foes.filter(function (e) { return !e.dead && !e.gone; });
    if (this.walls.hp <= 0) { if (this.perks.insurance && !this.used.ins && !this.claimed) { this.claimed = true; this.walls.hp = this.walls.max * 0.4; this.say('claim', {}); } else { this.walls.hp = 0; this.phase = 'lost'; this.say('lost', {}); return; } }
    if (!this.queue.length && !this.foes.length && !this.boss && !this.falls.length) this.clear();
  };
  S.shock = function (t) { this.cart.stun = t; var j = this.jar, n = Math.ceil(j.order.length / 2); while (n-- > 0 && j.order.length) { var o = j.order.pop(), a = Math.min(1, j.n[o]); j.n[o] -= a; j.tot = Math.max(0, j.tot - a); if (j.n[o] <= 0.001) delete j.n[o]; } this.say('stun', { x: this.cart.x }); };
  S.midair = function (f, e) {
    if (e.umb > 0) { var n = f.jar.ink === 'fire' || f.jar.two === 'fire' || f.jar.pure ? 2 : 1; e.umb = Math.max(0, e.umb - n); this.say('smash', { x: f.x, y: 2.5, jar: f.jar, pow: f.pow, blocked: 1 }); this.say('umb', { e: e, broke: !e.umb }); if (f.jar.ink === 'fire') this.hurt(e, 20 * f.pow, 'fire', 'jar'); return; }
    this.say('smash', { x: f.x, y: e.y + 1.7, jar: f.jar, pow: f.pow }); this.hurt(e, JR.BLAST[f.jar.ink].dmg * f.pow * 1.4 + 20, f.jar.ink, 'jar');
  };
  S.clear = function () {
    this.phase = 'clear'; this.gust = 0; this.wind = 0; this.blow = 0; this.bolts = []; this.tapes = []; this.guns.forEach(function (q) { q.jam = null; }); if (this.P.feat.id === 'mixed' && Object.keys(this.tally.soldInks).length >= 3) this.feat = true;
    this.say('clear', { n: this.wave }); this.wave++; if (this.mode !== 'endless' && this.wave >= JR.WAVES) { this.phase = 'won'; this.say('won', {}); }
  };
  S.hitWall = function (d, x) { this.walls.hp -= d; this.say('wall', { d: d, x: x }); };

  S.walk = function (dt) {
    var self = this, late = this.wt > this.dry ? 1.5 : 1, auras = this.foes.filter(function (e) { return e.F && e.F.aura && e.frozen <= 0; });
    // Keep them from standing inside one another at the wall
    var stop = [G.wall, G.wall]; this.foes.sort(function (a, b) { return abs(a.x) - abs(b.x); });
    this.foes.forEach(function (e) {
      if (e.boss || e.dead) return; var sd = e.x < 0 ? 0 : 1; e.flash = Math.max(0, e.flash - dt); e.bare = Math.max(0, e.bare - dt); e.mark = Math.max(0, e.mark - dt); e.atk = Math.max(0, e.atk - dt * 3); e.slow = Math.max(0, e.slow - dt);
      if (e.burn > 0) { e.burn -= dt; e.bt = (e.bt || 0) - dt; if (e.bt <= 0) { e.bt = 0.5; self.hurt(e, e.burnD * 0.5, 'fire', 'dot', 1); } if (e.dead) return; }
      if (e.push) { e.x += e.push * dt; e.push *= 1 - Math.min(1, dt * 7); if (abs(e.push) < 0.2) e.push = 0; if (abs(e.x) > G.spawn + 1) e.x = Math.sign(e.x) * (G.spawn + 1); }
      if (e.frozen > 0) { e.frozen -= dt; return; }
      var sp = e.sp * (e.slow > 0 ? 0.5 : 1) * late, i; e.fast = 0; for (i = 0; i < auras.length; i++) if (auras[i] !== e && abs(auras[i].x - e.x) < auras[i].F.aura) { e.fast = 1; sp *= 1.35; e.hp = Math.min(e.max, e.hp + e.max * 0.05 * dt); break; }
      if (e.type === 'lobbyist') { var gx = (sd ? 1 : -1) * G.gunX, gun = self.guns[sd]; if (abs(e.x) > G.gunX + 0.15 || (gun.jam && gun.jam !== e && abs(e.x) > G.gunX + 0.9)) { e.x -= Math.sign(e.x) * sp * dt; e.y = e.F.fly + Math.sin(self.t * 2 + e.id) * 0.15; } else if (!gun.jam) { gun.jam = e; e.jam = gun; self.say('jam', { g: gun.s }); } if (gun.jam === e) { e.x += (gx - e.x) * dt * 4; e.y += (2.55 - e.y) * dt * 4; e.stay = (e.stay || 0) + dt; if (e.stay > 14) { gun.jam = null; e.jam = null; e.gone = true; self.say('bored', { e: e }); } } e.walk += dt * 3; return; }
      if (e.type === 'bagman') { if (e.loot) { e.x += Math.sign(e.x) * sp * 1.05 * dt; e.walk += dt * sp * 6; if (abs(e.x) > G.spawn + 0.3) { e.gone = true; self.say('gotaway', { cash: e.loot }); } return; } if (abs(e.x) <= G.wall) { e.loot = Math.max(6, Math.round(Math.min(self.cash * 0.3, 60))); if (self.cash < e.loot) e.loot = Math.max(1, self.cash); self.cash = Math.max(0, self.cash - e.loot); e.dir = Math.sign(e.x); self.say('rob', { x: e.x, cash: e.loot }); return; } }
      var at = stop[sd] + e.r * 0.4; if (e.type !== 'bagman') { if (abs(e.x) > at + 0.02 + (abs(e.z) * 0.3)) { e.x -= Math.sign(e.x) * Math.min(sp * dt, abs(e.x) - at); e.walk += dt * sp * 6; e.at = false; } else { e.at = true; stop[sd] = Math.max(stop[sd], Math.min(G.wall + 1.5, stop[sd] + e.r * 0.28)); e.cd -= dt * (e.slow > 0 ? 0.6 : 1) * (e.fast ? 1.3 : 1); if (self.perks.moat) { e.slow = Math.max(e.slow, 0.5); e.mt = (e.mt || 0) - dt; if (e.mt <= 0) { e.mt = 0.5; self.hurt(e, 2.4 + self.wave * 0.35, 'plain', 'dot', 1); } } if (e.cd <= 0 && !e.dead) { e.cd = 0.95; e.atk = 1; self.hitWall(e.hit, e.x); } } } else { e.x -= Math.sign(e.x) * sp * dt; e.walk += dt * sp * 6; }
    });
  };

  // ---- the two guns on the roof
  S.fire = function (dt) {
    var self = this, K = this.perks, up = Math.pow(1.1, this.lv.guns), base = 5 * up;
    this.guns.forEach(function (q) {
      q.kick = Math.max(0, q.kick - dt * 6); if (q.jam) return; q.cd -= dt * up * (self.fast > 0 ? 2 : 1); var best = null, bd = 99; self.foes.forEach(function (e) { if (e.dead) return; var s = e.x < 0 ? -1 : 1; if (e.boss ? s !== q.s && abs(e.x) > 1.5 : s !== q.s) return; if (e.type === 'lobbyist' && e.jam) return; if (e.boss && e.hide) return; var d = abs(e.x) + (e.loot ? -3 : 0) + (e.type === 'lobbyist' ? -2.5 : 0); if (abs(e.x) < 9.6 && d < bd) { bd = d; best = e; } });
      if (best) q.aim = Math.atan2((best.y || 0.9) - 2.9, abs(best.x) - G.gunX); if (q.cd > 0 || !best) return;
      var on = q.n > 0, ink = on ? q.ink : 'plain', dmg = on ? (ink === 'plain' ? 10.5 : ink === 'fire' ? 7.6 : 7) * q.pow * up : base; if (on && K.overclock) dmg *= 1.15; q.cd = on ? (K.overclock ? 0.23 : 0.46) : 1.05; if (on) { q.n--; if (!q.n) self.say('empty', { g: q.s }); } q.kick = 1;
      self.shots.push({ x: q.s * (G.gunX + 0.7), y: 3.0, e: best, ink: ink, dmg: dmg, on: on, two: on ? q.two : null, sp: 24, pierce: K.pierce ? 1 : 0, id: ++self.uid }); self.say('shot', { g: q.s, ink: ink, on: on });
    });
    for (var i = this.shots.length - 1; i >= 0; i--) {
      var s = this.shots[i], e = s.e; if (e.dead || e.gone) { var nx = null, nd = 3; this.foes.forEach(function (q) { var d = abs(q.x - s.x); if (!q.dead && d < nd && q.x * s.x > 0) { nd = d; nx = q; } }); if (!nx) { this.shots.splice(i, 1); continue; } e = s.e = nx; }
      var ty = (e.y || 0) + (e.boss ? 1.6 : 0.9), dx = e.x - s.x, dy = ty - s.y, d = Math.sqrt(dx * dx + dy * dy), m = s.sp * dt; if (d > m + 0.1) { s.x += dx / d * m; s.y += dy / d * m; continue; }
      this.shots.splice(i, 1); this.say('ping', { x: e.x, y: ty, ink: s.ink, on: s.on }); this.hurt(e, s.dmg, s.ink, 'gun'); if (s.on) this.touch(e, s.ink); if (s.two) this.touch(e, s.two);
      if (s.ink === 'fire') this.near(e.x, 0.95, function (q) { if (q !== e) this.hurt(q, s.dmg * 0.5, 'fire', 'gun'); });
      if (s.pierce) { var b2 = null, bd2 = 99; this.foes.forEach(function (q) { var a = abs(q.x) - abs(e.x); if (q !== e && !q.dead && q.x * e.x > 0 && a >= 0 && a < bd2 && a < 3) { bd2 = a; b2 = q; } }); if (b2) this.shots.push({ x: e.x, y: ty, e: b2, ink: s.ink, dmg: s.dmg * 0.6, on: s.on, two: s.two, sp: 24, pierce: 0, id: ++this.uid }); }
    }
  };
  // A single inked shot: a light dose of what the jar would do
  S.touch = function (e, ink) { if (e.dead) return; var res = e.coat === ink ? (this.perks.tailor ? 0.7 : 0.15) : 1; if (e.boss) res *= 0.4; if (ink === 'fire') { e.burn = Math.max(e.burn || 0, 1.6 * res); e.burnD = 7; } if (ink === 'ice') { e.slow = Math.max(e.slow || 0, 1.6 * res); e.chill = (e.chill || 0) + res; if (e.chill >= 4 && !e.boss) { e.chill = 0; e.frozen = Math.max(e.frozen, 1.1); } } if (ink === 'acid') { e.bare = Math.max(e.bare || 0, 3.5 * res); e.burn = Math.max(e.burn || 0, 0.8 * res); e.burnD = Math.max(e.burnD || 0, 5); } if (ink === 'hex' && res > 0.3) e.mark = Math.max(e.mark || 0, 3); if (ink === 'plain' && !e.boss && e.type !== 'dozer') e.push = Math.sign(e.x) * 1.7 * res; };

  // ---- the yard between waves
  S.offer = function () {
    if (this.offered && this.offered.w === this.wave) return this.offered.list; var self = this, L = Object.keys(JR.PERKS).filter(function (k) { return !self.perks[k] && JR.PERKS[k].at <= self.medals && !(k === 'mirror' && self.C.twin) && !(k === 'blend' && self.perks.purist) && !(k === 'purist' && self.perks.blend); }), o = []; while (o.length < 3 && L.length) o.push(L.splice((this.r() * L.length) | 0, 1)[0]); this.offered = { w: this.wave, list: o, took: null }; return o;
  };
  S.take = function (k) { if (this.perks[k]) return; this.perks[k] = 1; if (this.offered) this.offered.took = k; if (k === 'loan') { this.cash += 90; this.walls.max = Math.max(40, this.walls.max - 35); this.walls.hp = Math.min(this.walls.hp, this.walls.max); } this.say('perk', { id: k }); };
  S.cost = function (k) { var q = JR.SHOP[k]; return Math.round(q.cost * Math.pow(JR.GROW, this.lv[k])); };
  S.canBuy = function (k) { return this.lv[k] < JR.SHOP[k].max && this.cash >= this.cost(k); };
  S.buy = function (k) { if (!this.canBuy(k)) return false; this.cash -= this.cost(k); this.lv[k]++; if (k === 'walls') { this.walls.max += 45; this.walls.hp = Math.min(this.walls.max, this.walls.hp + 90); } this.say('buy', { id: k }); return true; };
  S.fixCost = function () { return Math.max(1, Math.round(12 + this.wave * 1.5)); };
  S.fix = function () { var c = this.fixCost(); if (this.cash < c || this.walls.hp >= this.walls.max) return false; this.cash -= c; this.walls.hp = Math.min(this.walls.max, this.walls.hp + 30); this.say('fix', {}); return true; };

  // ---- carrying on later. Only between waves, so nothing in flight needs saving
  S.pack = function () { var o = {}, self = this; ['cash', 'earned', 'sold', 'wave', 'lv', 'perks', 'demand', 'walls', 'by', 'tally', 'feat', 'claimed', 'offered', 't'].forEach(function (k) { o[k] = self[k]; }); o.rack = this.rack; o.opt = { place: this.place, storm: this.storm, mode: this.mode, seed: this.o.seed, cart: this.cartId, medals: this.medals, day: this.o.day }; o.rs = this.r.state(); return JSON.parse(JSON.stringify(o)); };
  Sim.unpack = function (o) { var s = new Sim(o.opt), k; for (k in o) if (k !== 'opt' && k !== 'rs') s[k] = o[k]; s.r = JR.rng(o.rs); s.phase = 'clear'; s.jid = 1000; return s; };
  JR.Sim = Sim;
})(typeof window !== 'undefined' ? window : globalThis);
