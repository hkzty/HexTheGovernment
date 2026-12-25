// The five bosses. Each has a way in: a moment and a spot where a jar does real damage.
(function (g) {
  var JR = g.JR, G = JR.GEO, S = JR.Sim.prototype, abs = Math.abs, clamp = JR.clamp;

  S.bossIn = function (id) {
    var self = this; if (!id) id = this.mode === 'endless' ? JR.PLACES[(this.place + Math.floor(this.wave / 5)) % 5].boss : this.P.boss;
    var B = JR.BOSSES[id], side = this.r() < 0.5 ? -1 : 1, hp = B.hp * this.hpK() * (this.mode === 'endless' ? 0.9 : 1);
    var b = { id: ++this.uid, boss: id, B: B, x: side * (G.spawn + 2.5), y: 0, z: 0, side: side, dir: -side, hp: hp, max: hp, r: B.r, st: 'in', t: 0, n: 0, weak: 0, flash: 0, burn: 0, burnD: 0, mark: 0, slow: 0, bare: 0, frozen: 0, chill: 0, walk: 0, atk: 0, rage: this.storm >= 4 ? 1.15 : 1, phase: 0, panels: 4, paint: null, F: {}, home: 5.6 };
    if (id === 'dividend') { b.y = 2.4; b.home = 6.5; } if (id === 'cabinet') { b.paint = this.r.pick(['fire', 'ice', 'acid', 'hex']); b.home = 5.7; } if (id === 'waterboard') b.home = 6.1; this.boss = b; this.foes.push(b); this.say('bossin', { b: b });
  };
  function go(sim, b, st, o) { b.st = st; b.t = 0; b.did = 0; b.weak = 0; b.pull = 0; if (o) for (var k in o) b[k] = o[k]; sim.say('boss', { st: st, b: b }); }
  // Every hit on a boss comes through here. Off the weak spot it barely counts.
  S.bossHurt = function (b, amt, ink, src) {
    var k = src === 'weak' ? 1 : src === 'gun' ? 0.36 : src === 'jar' ? 0.42 : src === 'link' || src === 'bolt' ? 0.2 : 0.5; if (b.boss === 'chairman' && b.panels > 0 && src !== 'weak') k *= src === 'gun' ? 0.3 : 0; if (b.paint && b.paint === ink) k *= 0.15; if (b.st === 'in') k = 0; if (b.st === 'down') k *= 1.5; amt *= k; if (amt < 0.05) return 0;
    var d = Math.min(b.hp, amt); b.hp -= amt; b.flash = 0.1; this.by[ink] = (this.by[ink] || 0) + d; if (src === 'gun') this.tally.dmgGun += d; else this.tally.dmgThrow += d; this.say('hurt', { e: b, d: amt, ink: ink, src: src, weak: src === 'weak' });
    var ph = b.hp < b.max * 0.34 ? 2 : b.hp < b.max * 0.67 ? 1 : 0; if (ph > b.phase) { b.phase = ph; b.wantHop = 1; this.say('phase', { b: b, n: ph }); }
    if (b.hp <= 0 && !b.dead) { b.dead = true; this.blow = 0; this.boss = null; this.tapes = []; this.queue = []; this.drops = this.drops.filter(function (d) { return d.ink !== 'bomb'; }); this.guns.forEach(function (q) { q.jam = null; }); var self = this; this.say('bossdead', { b: b }); this.foes.forEach(function (e) { if (e !== b && !e.dead) self.kill(e, ink); }); }
    return d;
  };
  S.weakHit = function (b, f, mult, y) { var dmg = (62 + JR.BLAST[f.jar.ink].dmg * 0.7) * f.pow * (mult || 1); this.say('smash', { x: f.x, y: y, jar: f.jar, pow: f.pow, weak: 1 }); this.bossHurt(b, dmg, f.jar.ink, 'weak'); if (f.jar.ink === 'acid' && !b.dead) { b.burn = 3; b.burnD = 14 * f.pow; } if (f.jar.ink === 'hex' && !b.dead) b.mark = 6; };
  // A jar passing through the boss on the way down. True if the boss took it.
  S.bossCatch = function (f, py) {
    var b = this.boss; if (!b || b.dead) return false; var dx = f.x - b.x, id = b.boss;
    if (id === 'speaker' && b.weak && f.y < 3.3 && abs(dx + b.dir * -0.5) < 1.15) { this.weakHit(b, f, 1.75, 3.2); if (!b.dead) go(this, b, 'down', { dur: 1.7 }); return true; }
    if (id === 'chairman' && f.y < 3.7 && b.panels > 0 && abs(dx) < 2.1) { var n = f.jar.ink === 'fire' || f.jar.two === 'fire' ? 2 : 1; if (f.jar.ink === 'plain' && f.jar.pure) n = 1; b.panels = Math.max(0, b.panels - n); this.say('smash', { x: f.x, y: 3.6, jar: f.jar, pow: f.pow, blocked: 1 }); this.say('panel', { b: b, left: b.panels }); if (!b.panels) go(this, b, 'bare', { weak: 1 }); return true; }
    if (id === 'chairman' && b.st === 'bare' && f.y < 2.6 && abs(dx) < 1.05) { this.weakHit(b, f, 1.05, 2.5); return true; }
    if (id === 'waterboard' && f.y < 4.0 && b.weak && abs(dx) < 1.1) { this.weakHit(b, f, f.jar.ink === 'ice' ? 1.9 : 1.55, 3.9); if (!b.dead) go(this, b, 'down', { dur: f.jar.ink === 'ice' ? 4.2 : 2.6 }); return true; }
    if (id === 'dividend' && f.y < b.y + 1.3 && py > b.y - 0.3 && abs(dx) < 2.3) { if (b.weak && abs(dx) < 1.0 || f.jar.bomb && abs(dx) < 1.4) { this.weakHit(b, f, f.jar.bomb ? 2.1 : 1.3, b.y + 1); } else { this.say('smash', { x: f.x, y: b.y + 0.9, jar: f.jar, pow: f.pow }); this.bossHurt(b, JR.BLAST[f.jar.ink].dmg * f.pow, f.jar.ink, 'jar'); } return true; }
    if (id === 'cabinet' && b.weak && f.y < 2.4 && f.y > 0.2) { var tip = b.x + b.dir * b.reach; if (f.x > Math.min(tip, b.x + b.dir * 0.9) - 0.45 && f.x < Math.max(tip, b.x + b.dir * 0.9) + 0.45) { this.weakHit(b, f, 1.7, 2.2); if (!b.dead && b.paint !== f.jar.ink) go(this, b, 'down', { dur: 1.5 }); return true; } }
    return false;
  };
  S.bossLand = function () { return false; };
  S.catchBomb = function (d) { var j = { id: ++this.jid, ink: 'fire', two: null, pure: true, size: 1, order: ['fire', 'fire', 'fire', 'fire'], born: this.t, bomb: 1 }; if (this.rack.length < this.rackMax()) { this.rack.unshift(j); this.sel = 0; } else this.rack[0] = j; this.say('bombcatch', { x: d.x, jar: j }); };
  S.bombLand = function (d) { this.say('blast', { x: d.x, r: 1.7, ink: 'fire', pow: 1, y: 0, bomb: 1 }); if (abs(d.x) < G.wall + 1.6) this.hitWall(13 * (1 + 0.07 * this.place), d.x); };

  S.bossStep = function (dt) {
    var b = this.boss; if (!b || b.dead) return; var R = b.rage * (1 + b.phase * 0.14), self = this, r = this.r; b.t += dt; b.flash = Math.max(0, b.flash - dt); b.mark = Math.max(0, b.mark - dt); b.atk = Math.max(0, b.atk - dt * 2.5); b.slow = Math.max(0, b.slow - dt); b.bare = 0;
    if (b.burn > 0) { b.burn -= dt; b.bt = (b.bt || 0) - dt; if (b.bt <= 0) { b.bt = 0.5; this.hurt(b, b.burnD * 0.5, 'fire', 'dot', 1); if (b.dead) return; } }
    var sp = dt * R * (b.slow > 0 ? 0.6 : 1); this.blow = 0;
    if (b.st === 'in') { b.x += (b.side * b.home - b.x) * Math.min(1, dt * 1.6); b.walk += dt * 5; if (b.t > 2.4) go(this, b, 'walk'); return; }
    if (b.st === 'down') { if (b.t > b.dur) go(this, b, 'walk'); return; }
    if (b.st === 'hop') { var k = clamp(b.t / 1.15, 0, 1); b.x = JR.lerp(b.from, b.goto, k); b.y = Math.sin(k * Math.PI) * 4.4; if (k >= 1) { b.y = 0; b.side = Math.sign(b.x); b.dir = -b.side; this.say('stomp', { x: b.x }); this.hitWall(9, b.x); go(this, b, 'walk'); } return; }
    this[b.boss + 'Do'](b, dt, sp, r, R);
  };
  function hop(sim, b) { b.wantHop = 0; go(sim, b, 'hop', { from: b.x, goto: -b.side * b.home }); }
  function stroll(b, dt, lo, hi) { b.walk += dt * 4; if (b.goal == null || abs(b.x - b.goal) < 0.1) b.goal = b.side * (lo + (hi - lo) * ((Math.sin(b.id * 7.3 + b.n * 2.4) + 1) / 2)); b.x += clamp(b.goal - b.x, -1.5 * dt, 1.5 * dt); }

  // The Speaker: horn up, then a shout that shoves the cart and the rain
  S.speakerDo = function (b, dt, sp, r, R) {
    if (b.st === 'walk') { stroll(b, dt, 4.4, 7.2); if (b.t > 2.3 / R) { if (b.wantHop) return hop(this, b); b.n++; b.goal = null; go(this, b, b.n % 3 === 0 ? 'rally' : b.n % 3 === 1 ? 'horn' : r() < 0.5 ? 'horn' : 'bang'); } }
    else if (b.st === 'horn') { b.weak = b.t > 0.25 ? 1 : 0; if (b.t > 1.5 / R) { go(this, b, 'shout'); b.weak = 1; } }
    else if (b.st === 'shout') { b.weak = 1; this.blow = -b.side * -1 * 5.2; if (b.t > 2.3) go(this, b, 'walk'); }
    else if (b.st === 'rally') { if (!b.did && b.t > 0.8) { b.did = 1; var n = 3 + b.phase; for (var i = 0; i < n; i++) this.make(i % 3 === 2 ? 'billionaire' : 'politician', i % 2 ? b.side : -b.side, { back: i * 0.5 }); } if (b.t > 1.6) go(this, b, 'walk'); }
    else if (b.st === 'bang') { if (!b.did && b.t > 1) { b.did = 1; b.atk = 1; this.hitWall(16, b.x); this.say('stomp', { x: b.x }); } if (b.t > 1.7) go(this, b, 'walk'); }
  };
  // The Chairman: umbrella up, spitting tape into the rain; jabs at the rail
  S.chairmanDo = function (b, dt, sp, r, R) {
    var i; if (b.st === 'walk') { stroll(b, dt, 4.2, 7); if (b.t > 2 / R) { if (b.wantHop && b.panels) return hop(this, b); b.n++; b.goal = null; go(this, b, ['spin', 'jab', 'call'][b.n % 3]); } }
    else if (b.st === 'spin') { if (b.t > 0.7) { b.tick = (b.tick || 0) - dt; if (b.tick <= 0) { b.tick = 0.26 / R; this.drops.push({ id: ++this.uid, ink: 'red', x: clamp(r.range(-1, 1) * 7.8, -8, 8), y: this.sky, vx: 0, vy: -7.4, s: r() }); } } if (b.t > 3.2) go(this, b, 'walk'); }
    else if (b.st === 'jab') { if (!b.did && b.t > 0.1) { b.did = 1; b.aim = clamp(this.cart.x, b.x - 3, b.x + 3); this.say('charge', { x: b.aim, jab: 1 }); } if (b.did === 1 && b.t > 1.05 / Math.sqrt(R)) { b.did = 2; b.atk = 1; this.say('jab', { x: b.aim, b: b }); if (abs(this.cart.x - b.aim) < 1.2) this.shock(0.9); } if (b.t > 1.9) go(this, b, 'walk'); }
    else if (b.st === 'call') { if (!b.did && b.t > 0.7) { b.did = 1; for (i = 0; i < 2 + b.phase; i++) this.make(i ? 'billionaire' : 'minder', i % 2 ? b.side : -b.side, { back: i * 0.4 }); this.hitWall(8, b.x); } if (b.t > 1.4) go(this, b, 'walk'); }
    else if (b.st === 'bare') { b.weak = 1; if (b.t > 6.5 / Math.sqrt(R)) { b.panels = 4; this.say('panel', { b: b, left: 4 }); go(this, b, 'walk'); } }
  };
  // The Water Board: drinks the rain, then turns the hose on the walls
  S.waterboardDo = function (b, dt, sp, r, R) {
    if (b.st === 'walk') { stroll(b, dt, 5.2, 7); if (b.t > 1.9 / R) { if (b.wantHop) return hop(this, b); b.n++; b.goal = null; go(this, b, b.n % 3 === 2 ? 'leak' : 'drink'); } }
    else if (b.st === 'drink') { b.weak = b.t > 0.5 ? 1 : 0; b.pull = b.t > 0.4 ? 1.2 : 0; if (b.t > 3.6 / Math.sqrt(R)) go(this, b, 'hose'); }
    else if (b.st === 'hose') { if (b.t > 0.7) { b.tick = (b.tick || 0) - dt; if (b.tick <= 0) { b.tick = 0.3; this.hitWall(4.2 * Math.sqrt(R), b.side * G.wall); b.atk = 1; } } if (b.t > 2.6) go(this, b, 'walk'); }
    else if (b.st === 'leak') { if (!b.did && b.t > 0.7) { b.did = 1; for (var i = 0; i < 2 + b.phase; i++) this.make(['politician', 'lobbyist', 'highcommand'][(i + b.n) % 3], i % 2 ? b.side : -b.side, { back: i * 0.4 }); } if (b.t > 1.5) go(this, b, 'walk'); }
  };
  // The Dividend: an airship that crosses under the rail, lobbing bombs up into the rain
  S.dividendDo = function (b, dt, sp, r, R) {
    var i; if (b.st === 'walk') { b.goal = b.goal == null || abs(b.goal - b.x) < 0.2 ? -b.side * r.range(4.6, 7) : b.goal; b.x += clamp(b.goal - b.x, -2.1 * sp, 2.1 * sp); b.y = 2.4 + Math.sin(this.t * 1.3) * 0.12; b.side = Math.sign(b.x) || 1; b.dir = Math.sign(b.goal - b.x) || 1; if (b.t > 2.6 / R) { b.n++; go(this, b, b.n % 3 === 0 ? 'drop' : 'lob'); } }
    else if (b.st === 'lob') { var n = 2 + (b.phase > 0 ? 1 : 0); if (b.did < n && b.t > 0.6 + b.did * 0.75) { b.did++; b.atk = 1; var x = clamp(r.range(-1, 1) * 6.6, -7, 7); this.drops.push({ id: ++this.uid, ink: 'bomb', x: x, y: this.sky, vx: 0, vy: -4.3, s: 0 }); this.say('lob', { x: b.x, y: b.y, to: x }); } if (b.t > 0.6 + n * 0.75 + 0.4) go(this, b, 'vent'); }
    else if (b.st === 'vent') { b.weak = 1; b.y += (2.2 - b.y) * dt * 3; if (b.t > 3.4 / Math.sqrt(R)) go(this, b, 'walk'); }
    else if (b.st === 'drop') { if (!b.did && b.t > 0.8) { b.did = 1; var L = ['highcommand', 'lobbyist', 'consultant', 'billionaire']; for (i = 0; i < 2 + b.phase; i++) this.make(L[(i + b.n) % 4], i % 2 ? 1 : -1, { back: i * 0.5 }); } if (b.t > 1.5) go(this, b, 'walk'); }
  };
  // The Cabinet: drawers slide out over the lane; tape across the rail; repaints itself
  S.cabinetDo = function (b, dt, sp, r, R) {
    var i; if (b.st === 'walk') { stroll(b, dt, 5.4, 7); if (b.t > 1.8 / R) { if (b.wantHop) { var L = ['fire', 'ice', 'acid', 'hex'].filter(function (q) { return q !== b.paint; }); b.paint = r.pick(L); this.say('paint', { b: b }); return hop(this, b); } b.n++; b.goal = null; go(this, b, ['drawer', 'tape', 'drawer', 'file'][b.n % 4], { reach: [1.7, 2.3, 2.9][b.n % 3], draw: b.n % 3 }); } }
    else if (b.st === 'drawer') { b.weak = b.t > 0.45 ? 1 : 0; if (!b.did && b.t > 2.7 / Math.sqrt(R)) { b.did = 1; b.weak = 0; b.atk = 1; this.hitWall(17, b.x); this.say('stomp', { x: b.x }); go(this, b, 'walk'); } }
    else if (b.st === 'tape') { if (!b.did && b.t > 0.6) { b.did = 1; for (i = 0; i < 1 + (b.phase > 0 ? 1 : 0); i++) { var x = clamp(this.cart.x + (i ? -1 : 1) * r.range(2.2, 3.6), -6.8, 6.8); this.tapes.push({ x: x, t: 9, hp: 2, wind: 0.7, cd: 0 }); this.say('tape', { x: x, b: b }); } for (i = 0; i < 5; i++) this.drops.push({ id: ++this.uid, ink: 'red', x: r.range(-7.5, 7.5), y: this.sky + i * 0.8, vx: 0, vy: -6.8, s: r() }); } if (b.t > 1.5) go(this, b, 'walk'); }
    else if (b.st === 'file') { b.weak = b.t > 0.3 ? 1 : 0; if (!b.did && b.t > 1.3) { b.did = 1; var L2 = ['politician', 'bagman', 'highcommand', 'minder', 'billionaire']; for (i = 0; i < 3 + b.phase; i++) this.make(L2[(i + b.n) % 5], i % 2 ? b.side : -b.side, { back: i * 0.4 }); } if (b.t > 2) go(this, b, 'walk'); }
  };
})(typeof window !== 'undefined' ? window : globalThis);
