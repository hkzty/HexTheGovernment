// Plays the game by itself: behind the title screen, and in tests to check the balance.
// o.only: tower keys it may use. o.br: forced branch. o.skill 0..1: how often it wastes a turn.
(function () {
  var HK = window.HK, hyp = Math.hypot;
  function Bot(sim, o) { this.s = sim; this.o = o || {}; this.next = 0; this.keys = (this.o.only || HK.TK).filter(function (k) { return sim.open.indexOf(k) >= 0; }); this.map = {}; this.n = 0; }
  var WANT = { archer: 3, mage: 2.4, bombard: 2.2, totem: 1.6, ballista: 2, cauldron: 1.8, bell: .8 };
  Bot.prototype.cover = function (x, z, R, air) { var L = this.s.L, c = 0; L.roads.forEach(function (r) { for (var i = 6; i < r.pts.length; i += 2) if (hyp(r.pts[i][0] - x, r.pts[i][1] - z) < R) c += .2; if (air) { var a = r.pts[0], b = L.keepAt; for (i = 0; i < 40; i++) if (hyp(a[0] + (b[0] - a[0]) * i / 40 - x, a[1] + (b[1] - a[1]) * i / 40 - z) < R) c += .08; } }); return c / L.roads.length; };
  Bot.prototype.spot = function (key) {
    var T = HK.TOWERS[key], best = null, bv = -1, s = this.s, self = this, noise = 1 - (this.o.skill == null ? 1 : this.o.skill);
    for (var z = 0; z < HK.ROWS; z++) for (var x = 0; x < HK.COLS; x++) { if (!s.free(x, z)) continue; var g = s.L.cell[z][x], v; if (key === 'bell') { v = 0; s.towers.forEach(function (t) { if (t.key !== 'bell' && t.key !== 'totem' && hyp(t.cx - x, t.cz - z) < 1.7) v += t.lvl + 1; }); } else { v = this.cover(x + .5, z + .5, T.levels[0].R * (g === '^' ? 1.2 : 1), T.air) * (g === '*' ? 1.25 : 1); } v *= 1 - noise * .6 * Math.abs(Math.sin(x * 12.9 + z * 78.2 + this.n)); if (v > bv) { bv = v; best = [x, z, v]; } }
    return best;
  };
  Bot.prototype.want = function () { // the kind we are shortest of
    var s = this.s, cnt = {}, self = this, up = {}; s.towers.forEach(function (t) { cnt[t.key] = (cnt[t.key] || 0) + 1 + t.lvl * .6; }); if (s.next) s.next.forEach(function (g) { up[g.f] = 1; }); var best = null, bv = 1e9;
    this.keys.forEach(function (k) { var w = WANT[k]; if (up.r && HK.TOWERS[k].air && k !== 'bell') w *= 1.4; if (up.p && (k === 'bombard' || k === 'cauldron')) w *= 1.3; if (up.k && (k === 'mage' || k === 'ballista')) w *= 1.3; if ((k === 'bell' || k === 'totem') && s.towers.length < 3) w *= .05; var v = ((cnt[k] || 0) + 1) / w; if (v < bv) { bv = v; best = k; } }); return best;
  };
  Bot.prototype.think = function () {
    var s = this.s, o = this.o; if (s.t < this.next || s.over) return; this.next = s.t + (o.slow || .4);
    if (!this.plan) { var ready = s.towers.filter(function (t) { return t.lvl < 3; }), max = o.max || 7 + s.wave * .9, self = this; if (s.towers.length < 3 || (s.towers.length < Math.min(26, max) && this.n % 2 === 0) || !ready.length) { var k = this.want(), p = k && this.spot(k); if (p && p[2] > .4) this.plan = { k: k, x: p[0], z: p[1], c: s.cost(k) }; else if (!ready.length && s.towers.length) { var t = s.towers.slice().sort(function (a, b) { return a.temper - b.temper || b.done - a.done; })[0]; this.plan = { t: t, c: s.upCost(t) }; } } if (!this.plan && ready.length) { ready.sort(function (a, b) { return s.upCost(a, 'a') - s.upCost(b, 'a') + (b.done - a.done) * .004; }); t = ready[0]; this.plan = { t: t, br: t.lvl === 1 ? o.br || (this.n * 7 % 5 < 3 ? 'a' : 'b') : t.br }; this.plan.c = s.upCost(t, this.plan.br); } this.n++; }
    if (this.plan && s.gold >= this.plan.c) { var q = this.plan; this.plan = null; if (q.k) s.build(q.k, q.x, q.z); else s.upgrade(q.t, q.br); this.next = s.t + .15; }
    if (!o.noSpell) { var F = s.foes; if (F.length > 5 || F.some(function (e) { return e.def.big; })) { if (s.cd.hexfire <= 0) { var best = null, bv = 0; F.forEach(function (e) { var v = 0; F.forEach(function (f) { if (hyp(e.x - f.x, e.z - f.z) < 1.4) v += Math.min(f.hp, 100 * s.hpMul()); }); if (v > bv) { bv = v; best = e; } }); if (best && bv > 90 * s.hpMul()) s.cast('hexfire', best.x, best.z); } if (F.some(function (e) { return e.len - e.d < 5; })) { s.cast('midnight'); s.cast('riot'); } } }
    if (!s.active && s.wave === 0 ? s.gold < 60 || s.t > 2 : !s.active && s.wait > 0 && s.gold < 40) s.send();
  };
  HK.Bot = Bot;
})();
