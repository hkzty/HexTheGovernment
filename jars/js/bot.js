// A player made of rules: used on the title screen and for balancing. skill 0..1.
(function (g) {
  var JR = g.JR, G = JR.GEO, abs = Math.abs, clamp = JR.clamp;
  // o.style changes what it does with jars: mix (sensible), sell, throw, guns, or one ink only (o.only)
  function Bot(S, skill, o) { this.S = S; this.k = skill; o = o || {}; this.style = o.style || 'mix'; this.only = o.only || null; this.r = JR.rng((S.o.seed || 1) * 31 + 7); this.think = 0; this.to = 0; this.want = null; this.hold = 0; this.know = o.know == null ? skill > 0.35 : o.know; }
  var B = Bot.prototype;
  // Where the boss can be hurt right now, or null
  B.spot = function () { var b = this.S.boss; if (!b || !this.know || b.dead) return null; if (b.boss === 'chairman') return b.st === 'hop' ? null : b.x; if (!b.weak) return null; if (b.boss === 'speaker') return b.x + b.dir * 0.5; if (b.boss === 'cabinet') return b.x + b.dir * (0.9 + b.reach) / 2; return b.x; };
  B.value = function (x, j) {
    var S = this.S, r = JR.BLAST[j.ink].r + (j.two ? 0.2 : 0), v = 0, pow = S.power(j); S.foes.forEach(function (e) { if (e.dead || e.boss) return; var lead = e.frozen > 0 || e.at ? 0 : e.sp * 0.6 * -Math.sign(e.x), d = abs(e.x + lead - x); if (d > r + 0.2) return; if (e.y > 1.5) { v += d < 0.7 ? 0.8 : 0; return; } var w = Math.min(1, e.hp / 45) * (0.5 + 1.5 / (1 + Math.max(0, abs(e.x) - G.wall))) * (e.F.cost > 2 ? 1.5 : 1); if (e.coat === j.ink) w *= 0.25; if (e.frozen > 0 && (j.ink === 'plain' || j.ink === 'fire')) w *= 1.8; if (e.armour && e.bare <= 0) w *= j.ink === 'acid' ? 1.4 : 0.5; v += w * (1 - 0.4 * d / r); }); return v * Math.min(1.5, pow);
  };
  B.decide = function () {
    var S = this.S, best = null, bs = 0, self = this, sty = this.style, need = 0, noise = (1 - this.k); S.foes.forEach(function (e) { if (!e.boss) need += Math.min(1.5, e.hp / 50) / (1 + Math.max(0, abs(e.x) - G.wall) * 0.4); }); var crowd = need, spot = this.spot(), full = S.rack.length >= S.rackMax() ? 0.35 : 0;
    var put = function (s, x, i, what) { s += (self.r() - 0.5) * noise * 1.2; s -= abs(x - S.cart.x) * 0.05; if (s > bs) { bs = s; best = { x: x, i: i, what: what }; } };
    S.rack.forEach(function (j, i) {
      if (spot != null && !(S.boss.paint === j.ink)) put(4 - Math.min(3.4, crowd * 0.7) + full + (j.bomb ? 1 : 0) + (S.boss.boss === 'waterboard' && j.ink === 'ice' ? 1 : 0), spot, i, 'boss');
      if (sty !== 'sell' && sty !== 'guns') S.foes.forEach(function (e) { if (e.boss || abs(e.x) > 8.8 || (abs(e.x) < G.gun && e.y < 1)) return; var x = e.x + (e.frozen > 0 || e.at ? 0 : -Math.sign(e.x) * e.sp * 0.65); if (e.y < 1 && abs(x) < G.gun + 0.1) x = Math.sign(x) * (G.gun + 0.12); var v = self.value(x, j); var um = S.foes.some(function (q) { return q.umb > 0 && abs(q.x - x) < 1.15; }); if (um) v = v * 0.2 + (j.ink === 'fire' ? 0.9 : 0.5); if (e.jam) v = 3; put(v * (0.75 + crowd * 0.06) + full - 0.35, clamp(x, -8, 8), i, 'throw'); });
      if (sty !== 'sell' && sty !== 'throw') S.guns.forEach(function (q) { if (q.jam) return; var n = S.foes.filter(function (e) { return !e.dead && (e.boss || e.x * q.s > 0); }).length; if (n && q.n < 4) { var coat = S.coat && S.coat.ink === j.ink ? 0.5 : 1; put((0.55 + Math.min(1.1, n * 0.16)) * coat * (sty === 'guns' ? 2 : 1) + full + (S.boss && !S.boss.dead ? 0.4 : 0), q.s * G.gunX, i, 'load'); } });
      if (sty !== 'throw' || crowd < 1) { var pr = S.price(j); put((pr / 34) * (crowd < 0.5 ? 1 : crowd < 1.3 ? 0.55 : 0.12) * (sty === 'sell' ? 6 : sty === 'guns' && S.guns.every(function (q) { return q.n > 3; }) ? 1.6 : 1) + full * 1.2 - (S.isBoss() && S.boss ? 0.7 : 0), 0, i, 'sell'); }
    });
    return bs > 0.75 ? best : null;
  };
  // Where to stand for the next few drops
  B.chase = function () {
    var S = this.S, C = S.cart, half = S.rimW() / 2, best = null, bs = -1e9, self = this, j = S.jar, main = S.grade(j.n, j.tot).ink, care = this.k; var ds = S.drops.filter(function (d) { return d.y > G.rim; }); if (!ds.length) { var c = S.clouds.filter(function (q) { return q.ink !== 'red'; })[0]; return c ? c.x : null; }
    var full = j.tot >= S.cap() - 0.01;
    this.byT = 1; for (var bk in S.by) this.byT += S.by[bk]; ds.forEach(function (d) { if (d.ink === 'red') return; var eta = (d.y - G.rim) / -d.vy, x = d.x + d.vx * eta; if (eta > 1.3 || abs(x - C.x) - half * 0.8 > eta * 13 * S.C.sp) return; var v = 0; ds.forEach(function (q) { var e2 = (q.y - G.rim) / -q.vy, x2 = q.x + q.vx * e2; if (e2 > 1.6 || abs(x2 - x) > half * 0.85) return; var w = q.ink === 'red' ? -3 * care : q.ink === 'gold' ? 3 : q.ink === 'bomb' ? 7 : full ? 0.1 : self.only ? (q.ink === self.only ? 2 : 0.1) : j.tot < 1 ? 1 : q.ink === main ? 1.5 : 0.8 - 0.75 * care; if (S.coat && !self.only && q.ink === S.coat.ink) w -= 1.1 * care; if (!self.only && S.by[q.ink]) w -= 0.9 * care * JR.clamp((S.by[q.ink] / self.byT - 0.35) * 2, 0, 1); v += w / (0.4 + e2); }); v -= abs(x - C.x) * 0.22; if (v > bs) { bs = v; best = x; } });
    return best;
  };
  B.step = function (dt) {
    var S = this.S, C = S.cart; if (S.phase !== 'wave') return {}; this.think -= dt; this.hold -= dt;
    if (this.think <= 0) { this.think = 0.1 + (1 - this.k) * 0.38; if (!this.plan || this.hold <= 0) { this.plan = this.decide(); this.hold = this.plan ? 1.1 : 0; } if (!this.plan) { var x = this.chase(); if (x != null) this.to = x + (this.r() - 0.5) * (1 - this.k) * 3; } }
    if (this.plan) { var p = this.plan, sp = p.what === 'boss' ? this.spot() : null; if (p.what === 'boss' && sp == null) { this.plan = null; return { to: this.to }; } this.to = sp != null ? sp : p.x; if (abs(C.x - this.to) < 0.2 + (1 - this.k) * 0.4 && abs(C.v) < 5) { S.drop(Math.min(p.i, S.rack.length - 1)); this.plan = null; this.think = 0.05 + (1 - this.k) * 0.3; } }
    // Get out from under lightning and jabs
    var self = this; S.bolts.forEach(function (b) { if (abs(self.to - b.x) < 1.9 && b.t < 0.95 && self.k > 0.25) { self.to = b.x + (C.x < b.x ? -2.3 : 2.3); if (abs(self.to) > 8) self.to = b.x - Math.sign(self.to) * 2.3; self.plan = null; } }); var q = S.boss; if (q && q.st === 'jab' && q.did === 1 && abs(this.to - q.aim) < 1.9 && this.k > 0.4) { this.to = q.aim + (C.x < q.aim ? -2.2 : 2.2); this.plan = null; }
    return { to: this.to };
  };
  // Spends money between waves
  B.shop = function (order) {
    var S = this.S, i, n = 0, F; var o = S.offer(); if (o.length && !this.noPerk) S.take(this.pickPerk ? this.pickPerk(o) : this.r.pick(o));
    while (S.walls.hp < S.walls.max * 0.6 && S.fix());
    if (order) { while (n++ < 12 && order.some(function (k) { return S.buy(k); })); }
    else while (n++ < 12) { F = Object.keys(JR.SHOP).filter(function (k) { return S.canBuy(k); }); if (!F.length) break; F.sort(function (a, b) { return S.cost(a) - S.cost(b); }); S.buy(this.k > 0.6 ? F[0] : this.r.pick(F)); }
    while (S.walls.hp < S.walls.max && S.fix());
  };
  JR.Bot = Bot;
})(typeof window !== 'undefined' ? window : globalThis);
