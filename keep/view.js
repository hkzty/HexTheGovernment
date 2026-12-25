// Turns the rules into a picture: crowds, towers, shots, and what each event looks like.
(function () {
  var HK = window.HK, T = window.THREE, PI = Math.PI, TAU = PI * 2, hyp = Math.hypot, rnd = Math.random, rgb = HK.rgb;
  var X = function (x) { return x - 8; }, Z = function (z) { return z - 4.5; };
  var M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(0, 0, 0, 'YXZ'), V = new T.Vector3(), S = new T.Vector3();
  var CLOTH = {}, WHITE = [1, 1, 1], VIO = rgb('#b478ff'), GRN = rgb('#50ff8c'), FIRE = rgb('#ff7a22'), GOLD = rgb('#ffc23a'), ICE = rgb('#9fd8ff'), RED = rgb('#ff3b52'), SMOKE = [.05, .045, .06], DUST = [.32, .27, .24];

  function View(R, lite) { this.R = R; this.scene = R.scene; this.lite = lite; this.fx = new HK.FX(R.scene, lite); this.crowd = {}; this.tw = {}; this.dead = []; this.t = 0; this.shake = 0; this.punch = 0; this.kick = 0; this.cold = 0; this.flash = [0, WHITE]; this.hit = 0; this.pops = []; this.keepHurt = 0; }
  HK.View = View; var P = View.prototype;

  P.setMap = function (map) { if (this.world) { if (this.world.map === map && !this.world.used) return; this.world.free(); } for (var k in this.tw) this.dropTower(k); this.dead = []; this.fx.clear(); this.pops = []; this.world = HK.buildWorld(this.scene, map, this.lite); this.R.setTheme(this.world.theme); };
  P.setSim = function (sim) { if (this.sim) this.world.used = true; for (var k in this.tw) this.dropTower(k); this.dead = []; this.fx.clear(); this.pops = []; this.sim = sim; this.cold = 0; sim.towers.forEach(function (t) { this.addTower(t); }, this); };

  // ---- Crowds: one draw per kind of marcher --------------------------------------------------------
  P.mob = function (id) {
    var c = this.crowd[id]; if (c) return c; var g0 = HK.foeGeo(id), g = new T.BufferGeometry(), big = /king|treas|falc|high|marshal|throne|crown/.test(id), n = big ? 12 : 170; for (var k in g0.attributes) g.setAttribute(k, g0.attributes[k]); g.setIndex(g0.index);
    var a = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4), t = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(T.DynamicDrawUsage); t.setUsage(T.DynamicDrawUsage); g.setAttribute('anim', a); g.setAttribute('tint', t); var m = new T.InstancedMesh(g, HK.paint(true), n); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = !this.lite || big; m.receiveShadow = true; m.count = 0; this.scene.add(m); return this.crowd[id] = { m: m, a: a, t: t, n: n };
  };
  P.stamp = function (id, x, y, z, rx, ry, rz, s, phase, amp, plates, c, k) { var q = this.mob(id), i = q.m.count; if (i >= q.n) return; q.m.count++; q.m.setMatrixAt(i, M.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.setScalar(s))); q.a.setXYZW(i, phase, amp, 0, plates); q.t.setXYZW(i, c ? c[0] : 0, c ? c[1] : 0, c ? c[2] : 0, k || 0); };
  HK.foeScale = 1.2;

  P.foes = function (sim, dt) {
    var F = sim.foes, fx = this.fx, t = this.t; for (var k in this.crowd) this.crowd[k].m.count = 0;
    for (var i = 0; i < F.length; i++) {
      var e = F[i], d = e.def, toad = e.toad > 0, s = d.size * HK.foeScale * Math.min(1, .3 + e.age * 2.4), ry = Math.atan2(e.dx, e.dz), v = e.v || 0; if (e.fear > 0) ry += PI; e.ry = e.ry == null ? ry : e.ry + Math.atan2(Math.sin(ry - e.ry), Math.cos(ry - e.ry)) * Math.min(1, dt * 12); e.ph = (e.ph || i) + (d.fly && d.id !== 'crown' ? 9 * dt : v * 7.5 / Math.sqrt(d.size) * dt); if (d.id === 'carriage') e.ph += v * 3 * dt;
      var x = X(e.x), z = Z(e.z), y = d.fly ? e.y - .25 + Math.sin(t * 2.4 + e.id) * .09 : Math.abs(Math.sin(e.ph)) * .035 * d.size, rz = d.fly ? 0 : Math.sin(e.ph) * .07, rx = e.rush > 0 ? .22 : e.stun > 0 ? -.12 : 0, tint = null, k = 0;
      if (d.id === 'crown') { y = .95 + Math.sin(t * 1.6) * .12; e.ry = t * .7; fx.aGlow(x, y + .4, z, 1.5, VIO, .5); if (rnd() < dt * 40) fx.ember(x + (rnd() - .5) * .9, y, z + (rnd() - .5) * .9, .13, VIO, 1.4, 0, -.9, 0, .5); }
      if (e.hurt > 0) { tint = WHITE; k = Math.min(1, e.hurt * 6); } else if (this.cold > .1 && e.stun > 0) { tint = ICE; k = .75; } else if (e.burnT > 0) { tint = FIRE; k = .3 + .15 * Math.sin(t * 18 + e.id); if (rnd() < dt * 7) fx.ember(x, .3 + rnd() * .4, z, .1, FIRE, 1.2, 0, 1.1, 0, .35); } else if (e.slow > .05 && !toad) { tint = GRN; k = .28; }
      if (toad) { y = Math.abs(Math.sin(t * 7 + e.id)) * .18; this.stamp('toad', x, y, z, 0, e.ry, 0, 1.15 * d.size, e.ph, .5, 9, tint, k); }
      else { this.stamp(d.id, x, y, z, rx, e.ry, rz, s, e.ph, d.fly ? 1 : Math.min(.75, .15 + v * .55), e.shield ? 1 : d.shield ? 0 : e.plates, tint, k); if (e.cloak && !d.fly && d.id !== 'carriage' && d.id !== 'throne') { CLOTH[e.cloak] = CLOTH[e.cloak] || rgb(HK.CLOTH[e.cloak].col); this.stamp('cape', x, y, z, rx, e.ry, rz, s * (.8 + e.cr * .35), e.ph, 0, 9, e.hurt > 0 ? WHITE : CLOTH[e.cloak], 1); } }
      if (e.healed > 0) { e.healed -= dt; if (rnd() < dt * 9) fx.ember(x + (rnd() - .5) * .3, .5, z, .07, GRN, 1.6, 0, .9, 0, .5); }
      if (e.stun > 0 && this.cold <= .1 && !d.fly) for (var j = 0; j < 3; j++) { var a = t * 6 + j * 2.1; fx.aGlow(x + Math.cos(a) * .2, .95 * d.size, z + Math.sin(a) * .2, .07, GOLD, 1.5); }
      if (d.heal && !toad) fx.aFlat(3, x, z, 1.7, rgb('#3dffb0'), .55); if (d.fly || (this.lite && !d.big)) fx.aFlat(8, x + (d.fly ? 0 : .06), z + (d.fly ? 0 : .05), .3 * d.size, WHITE, 1); if (e.def.big && !d.fly && v > 0 && rnd() < dt * 5) fx.smoke(x, .05, z, 1, DUST, .22, .3, .3, .7);
      if (e.hp < e.max || e.shield > 0 || d.boss) { var w = d.boss ? .7 : .2 + d.size * .1; fx.aBar(x, y + (toad ? .6 : { carriage: 1.05, king: 1.2, astrologer: 1.35, marshal: 1.45, throne: 1.6 }[d.id] || 1.08) * d.size * (d.id === 'throne' ? 1.2 : 1) + .05, z, w, e.shield > 0 ? rgb('#cfe0ff') : e.hp / e.max > .5 ? rgb('#7dff8a') : e.hp / e.max > .25 ? rgb('#ffc94a') : rgb('#ff4a5a'), e.hp / e.max); }
    }
    for (i = this.dead.length - 1; i >= 0; i--) { var b = this.dead[i]; b.t += dt; if (b.t > b.T) { this.dead.splice(i, 1); continue; } b.vy -= 11 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.y < .1 && b.vy < 0) { b.y = .1; b.vy *= -.38; b.vx *= .5; b.vz *= .5; b.wx *= .35; b.wz *= .35; if (b.vy > .7) fx.smoke(b.x, .05, b.z, 2, DUST, .2, .35, .3, .5); } b.rx += b.wx * dt; b.rz += b.wz * dt; var q = b.t > b.T - .3 ? (b.T - b.t) / .3 : 1; this.stamp(b.id, b.x, b.y, b.z, b.rx, b.ry, b.rz, b.s * q, b.t * 14, .9, 0, b.c, b.k); }
    for (k in this.crowd) { q = this.crowd[k]; q.m.visible = q.m.count > 0; if (q.m.count) { q.m.instanceMatrix.needsUpdate = q.a.needsUpdate = q.t.needsUpdate = true; } }
  };

  // ---- Towers ---------------------------------------------------------------------------------------
  P.addTower = function (t) {
    var o = this.tw[t.id]; if (o) this.dropTower(t.id); var g = HK.towerGeo(t.key, t.lvl, t.br), q = new T.Group(), m = HK.paint(), b = new T.Mesh(g.body, m), h = new T.Mesh(g.head, m); b.castShadow = h.castShadow = b.receiveShadow = h.receiveShadow = true; q.add(b); q.add(h); q.position.set(X(t.x), t.high ? .15 : .01, Z(t.z)); this.scene.add(q); return this.tw[t.id] = { g: q, b: b, h: h, t: t, pop: 1, rec: 0, ry: PI / 2 - t.ang, lvl: t.lvl, y0: t.high ? .15 : 0, ring: 0 };
  };
  P.dropTower = function (id) { var o = this.tw[id]; if (o) { this.scene.remove(o.g); if (o.w) this.scene.remove(o.w); delete this.tw[id]; } };
  var writ; function writGeo() { if (writ) return writ; var k = new HK.Kit(), K = HK.kit; [-1, 1].forEach(function (s) { k.add(K.box(1.25, .16, .02, .005), { c: '#fff3cf', at: [0, .55, .44], rot: [0, 0, s * .6], g: .3 }); }); k.add(K.box(.42, .5, .03, .01), { c: '#fff8e0', at: [0, .55, .46], g: .35 }); for (var i = 0; i < 4; i++) k.add(K.box(.28, .025, .02, .004), { c: '#3a2a4a', at: [0, .7 - i * .08, .478] }); k.add(K.cyl(.09, .09, .03, 14), { c: '#e0304a', at: [.08, .39, .48], rot: [PI / 2, 0, 0], g: .3 }); return writ = k.geo(); }
  P.towers = function (sim, dt) {
    var fx = this.fx, t = this.t, riot = sim.riot > 0; for (var id in this.tw) {
      var o = this.tw[id], q = o.t, s = q.s, x = X(q.x), z = Z(q.z), top = HK.towerTop(q.key, q.lvl) + o.y0; o.pop = Math.max(0, o.pop - dt * 2.6); var k = o.pop, sq = 1 + Math.sin(k * 11) * k * .28; o.g.scale.set(1 / Math.sqrt(sq), sq * (1 - (k > .85 ? (k - .85) * 4 : 0)), 1 / Math.sqrt(sq)); if (o.rec > 0) o.rec = Math.max(0, o.rec - dt * 5);
      var shut = q.shut > 0; if (shut && !o.w) { o.w = new T.Mesh(writGeo(), HK.paint()); o.w.position.set(x, o.y0, z); this.scene.add(o.w); } if (o.w) { o.w.visible = shut; if (shut) { var c = this.R.cam.position; o.w.rotation.y = Math.atan2(c.x - x, c.z - z); o.w.scale.setScalar(1 + .06 * Math.sin(t * 12)); } }
      if (q.key === 'totem') { o.h.position.y = Math.sin(t * 2 + q.id) * .035; o.h.rotation.y = Math.sin(t * .9 + q.id) * .5 + (this.R.cam.position.x > 6 ? PI / 2 : 0); fx.aFlat(3, x, z, s.R, q.br === 'b' ? rgb('#ff5a8a') : GRN, shut ? .15 : .75); }
      else if (q.key === 'bell') { o.h.rotation.y = this.R.cam.position.x > 6 ? PI / 2 : 0; o.h.rotation.x = Math.sin(t * 5) * (.05 + o.rec * .7); o.h.position.set(0, 0, 0); if (!shut) fx.aFlat(0, x, z, s.R, GOLD, .16, 0, .03, .03); }
      else if (q.key === 'mage' && !q.br) { o.h.rotation.y = t * 1.3 + q.id; o.h.position.y = Math.sin(t * 2.2 + q.id) * .04; }
      else { var want = PI / 2 - q.ang; o.ry += Math.atan2(Math.sin(want - o.ry), Math.cos(want - o.ry)) * Math.min(1, dt * 14); o.h.rotation.y = o.ry; var r = o.rec * o.rec * (q.key === 'bombard' ? .16 : q.key === 'ballista' ? .1 : .04); o.h.position.set(-Math.sin(o.ry) * r, q.key === 'cauldron' && q.br !== 'a' ? o.rec * .05 : 0, -Math.cos(o.ry) * r); if (q.key === 'cauldron' && q.br !== 'a') o.h.rotation.x = o.rec * .5; }
      if (q.key === 'mage' && !shut) fx.aGlow(x, top - .2, z, .55 + o.rec * .5, q.br === 'b' ? rgb('#8dff50') : q.br === 'a' ? rgb('#7fb8ff') : VIO, .5 + o.rec); if (q.key === 'cauldron' && !shut) { fx.aGlow(x, .75 + o.y0, z, .55, FIRE, .45 + .1 * Math.sin(t * 9 + q.id)); if (rnd() < dt * 3) fx.smoke(x, .9 + o.y0, z, 1, SMOKE, .14, .3, .7, 1.1); }
      if (q.flame && !shut) { o.rec = 1; var ca = Math.cos(q.ang), sa = Math.sin(q.ang), n = this.lite ? 1 : 2; for (var i = 0; i < n; i++) { var a = (rnd() - .5) * s.cone * 1.3, u = 5 + rnd() * 2, cx = ca * Math.cos(a) - sa * Math.sin(a), cz = sa * Math.cos(a) + ca * Math.sin(a); fx.ember(x + ca * .35, .78 + o.y0, z + sa * .35, .12, rnd() < .4 ? GOLD : FIRE, 2.1, cx * u, -.9, cz * u, s.R / u * .95); } }
      if ((riot || s.belled) && !shut && rnd() < dt * (riot ? 14 : 1.6)) fx.ember(x + (rnd() - .5) * .7, .2, z + (rnd() - .5) * .7, .06, riot ? RED : GOLD, 1.8, 0, 1.5, 0, .5);
    }
  };

  // ---- Shots ----------------------------------------------------------------------------------------
  P.shots = function (sim, dt) {
    var fx = this.fx; sim.shots.forEach(function (h) {
      var x = X(h.x), z = Z(h.z), y = h.y, px = h.px == null ? x - .01 : h.px, py = h.py == null ? y : h.py, pz = h.pz == null ? z : h.pz; h.px = x; h.py = y; h.pz = z;
      if (h.k === 'arrow' || h.k === 'long') { fx.aMesh(fx.mArrow, x, y, z, h.vx || h.tx - h.x, h.vy || 0, h.vz || h.tz - h.z, h.k === 'long' ? 1.7 : 1.15); fx.aLine(x, y, z, x - (h.vx || 0) * (h.k === 'long' ? 1.6 : .5), y - (h.vy || 0) * .5, z - (h.vz || 0) * (h.k === 'long' ? 1.6 : .5), h.k === 'long' ? rgb('#ff8a8a') : rgb('#fff0c0'), .8, .02); }
      else if (h.k === 'hex') { var c = h.toad ? rgb('#8dff50') : VIO; fx.aGlow(x, y, z, .34, c, 1.6); fx.aGlow(x, y, z, .12, WHITE, 2.4); fx.ember(x, y, z, .12, c, .8, 0, 0, 0, .25); }
      else if (h.k === 'ball' || h.k === 'bit') { var S = h.k === 'bit' ? .6 : h.s.stun ? 2 : h.s.bits ? 1.3 : 1.15; fx.aMesh(fx.mBall, x, y, z, x - px, y - py + .001, z - pz, S); if (rnd() < .6) fx.smoke(x, y, z, 1, [.2, .18, .2], .09 * S, .35, .1, .45); if (h.k === 'ball') fx.aFlat(4, X(h.tx), Z(h.tz), h.s.s * .8, FIRE, .35 * Math.min(1, h.t / h.T * 2)); }
      else if (h.k === 'oil') { fx.aMesh(fx.mOil, x, y, z, 0, 0, 1, 1.2); fx.aGlow(x, y, z, .3, FIRE, 1); }
      else if (h.k === 'meteor') { fx.aGlow(x, y, z, 1, VIO, 2); fx.aGlow(x, y, z, .4, WHITE, 3); for (var i = 0; i < 3; i++) fx.ember(x + (rnd() - .5) * .3, y + rnd() * .5, z + (rnd() - .5) * .3, .3, i ? VIO : FIRE, 1.4, 0, .6, 0, .45); fx.aFlat(4, X(h.tx), Z(h.tz), h.s.s, VIO, 1); }
    });
    sim.pools.forEach(function (p) { var k = Math.min(1, (p.T - p.t) * 5, p.t * 1.6); fx.aFlat(p.slow ? 7 : 2, X(p.x), Z(p.z), p.r * 1.12, FIRE, k, 0, .035); if (rnd() < dt * 9) fx.ember(X(p.x) + (rnd() - .5) * p.r * 1.3, .08, Z(p.z) + (rnd() - .5) * p.r * 1.3, .1, FIRE, 1.1, 0, 1 + rnd(), 0, .5); });
  };

  P.pop3 = function (s, x, y, z, c, big) { if (this.pops.length > 30) this.pops.shift(); this.pops.push({ s: s, x: x, y: y, z: z, c: c, t: 0, T: big ? 1.4 : .85, big: big }); };
  P.bump = function (k) { this.shake = Math.min(1, this.shake + k); };

  // ---- What each event looks like ---------------------------------------------------------------------
  P.react = function (e) {
    var fx = this.fx, t = e.t, x, z, o = t && this.tw[t.id], i, f = e.e; if (f) { x = X(f.x); z = Z(f.z); } else if (t) { x = X(t.x); z = Z(t.z); } else if (e.x != null) { x = X(e.x); z = Z(e.z); }
    switch (e.k) {
      case 'build': this.addTower(t); fx.smoke(x, .1, z, 9, DUST, .35, .6, .5, .8); fx.ring(x, z, 1, rgb(t.T.col), 1.3, .4); fx.chip(x, .3, z, 5, '#a8713c', .08, 2); break;
      case 'upgrade': o = this.addTower(t); fx.ring(x, z, 1.5, GOLD, 1.8, .6); fx.flash(x, .8, z, 1.2, rgb(t.T.col), 1.6, .3); for (i = 0; i < 16; i++) fx.spark(x + (rnd() - .5) * .8, .1, z + (rnd() - .5) * .8, 0, 3 + rnd() * 3, 0, GOLD, .7, 4); break;
      case 'sell': this.dropTower(t.id); fx.smoke(x, .3, z, 10, DUST, .4, .6, .6, .8); fx.coin(x, z, 6); break;
      case 'fire': if (o) o.rec = 1; var c = Math.cos(t.ang), s = Math.sin(t.ang), top = HK.towerTop(t.key, t.lvl) + (o ? o.y0 : 0); if (t.key === 'bombard') { fx.flash(x + c * .5, top + .1, z + s * .5, t.br === 'a' ? 1.1 : .75, FIRE, 2.6, .1); fx.smoke(x + c * .6, top, z + s * .6, t.br === 'a' ? 7 : 4, [.25, .23, .25], .24, .6, .5, .9); if (t.br === 'a') this.bump(.12); } else if (t.key === 'mage') fx.flash(x, top - .15, z, .6, t.br === 'a' ? ICE : VIO, 1.6, .12); break;
      case 'land': break;
      case 'hit': if (e.kind === 'pierce') fx.sparks(x, f.y + .5, z, e.d > 40 ? 8 : 3, e.d > 40 ? GOLD : rgb('#fff0c0'), 1.6, 2, .3); break;
      case 'ting': fx.sparks(x, .55, z, 3, WHITE, 2, 2.6, .22); if (rnd() < .06) this.pop3('Plate', x, 1.1, z, '#cfd6e6'); break;
      case 'block': fx.sparks(x, .5, z, 4, rgb('#cfe0ff'), 1.8, 1.6, .22); break;
      case 'shieldbreak': fx.chip(x, .5, z, 9, '#c98a4a', .13, 2.6, -f.dx * .4, -f.dz * .4); this.pop3('Shield broken', x, 1.1, z, '#ffe2b0'); break;
      case 'burst': c = e.toad ? rgb('#8dff50') : VIO; fx.flash(x, .4, z, e.r * 1.1, c, 1.5, .18); fx.ring(x, z, e.r * 1.1, c, 1.5, .35); fx.sparks(x, .4, z, 9, c, 2.6, 2.4, .4, 3); break;
      case 'chain': var L = e.pts; for (i = 1; i < L.length; i++) { var a = [X(L[i - 1][0]), L[i - 1][1], Z(L[i - 1][2])], b = [X(L[i][0]), L[i][1], Z(L[i][2])]; fx.beam(a, b, ICE, .022, .2, .13); fx.beam(a, b, VIO, .03, .26, .18); fx.flash(b[0], b[1], b[2], .42, ICE, 1.5, .16); fx.sparks(b[0], b[1], b[2], 3, ICE, 1.8, 1.8, .3); } break;
      case 'bolt': top = .78 + (o ? o.y0 : 0); a = [x + e.ux * .4, top, z + e.uz * .4]; b = [x + e.ux * e.end, .45, z + e.uz * e.end]; fx.beam(a, b, e.drag ? ICE : e.rend ? GOLD : rgb('#fff0cc'), .035, .2); fx.beam(a, b, WHITE, .012, .12); fx.sparks(b[0], b[1], b[2], 7, rgb('#ffe6b0'), 2, 2, .3); this.stick = this.stick || []; this.stick.push([b[0], .3, b[2], e.ux, -.35, e.uz, .7]); if (e.drag) { this.rope = { a: a, e: e.e, t: .4 }; } break;
      case 'boom': c = e.big === 3 ? VIO : FIRE; var R = e.r; fx.flash(x, .35, z, R * 1.5, c, e.big ? 2.6 : 1.6, e.big > 1 ? .28 : .18); fx.flash(x, .35, z, R * .7, WHITE, 2, .09); fx.ring(x, z, R * 1.35, e.big === 3 ? VIO : GOLD, 1.8, .42); fx.smoke(x, .1, z, e.big ? 8 : 3, [.13, .11, .13], R * .42, .65, .9, 1.1); fx.sparks(x, .2, z, e.big ? 18 : 6, e.big === 3 ? VIO : rgb('#ffb050'), 3.6, 4.2, .6); fx.chip(x, .1, z, e.big ? 7 : 2, '#6b5648', .07, 3); this.bump([.05, .16, .34, .6][e.big]); if (e.big) this.world.scorch(e.x, e.z, R * .95, e.big === 3); if (e.big > 1) this.punchAt(x, z, e.big === 3 ? .7 : .35); break;
      case 'splash': fx.flash(x, .15, z, e.r * 1.3, FIRE, 1.4, .2); fx.sparks(x, .1, z, 7, FIRE, 1.8, 2.4, .5); break;
      case 'fear': fx.ring(x, z, t.s.R * 1.05, rgb('#ff4a80'), 2.4, .6); fx.flash(x, 1.2, z, 1, rgb('#ff4a80'), 2, .3); this.pop3('Run!', x, 1.7, z, '#ff9ab8'); break;
      case 'toll': fx.ring(x, z, t.s.R * 1.5, rgb('#a8c8ff'), 2.4, .8); fx.ring(x, z, t.s.R * 1.1, WHITE, 1.2, .5); if (o) o.rec = 1; this.bump(.1); break;
      case 'toad': fx.smoke(x, .4, z, 6, rgb('#6fd040'), .26, .7, .6, .5); fx.sparks(x, .4, z, 6, rgb('#8dff50'), 1.6, 2.4, .5); break;
      case 'untoad': fx.smoke(x, .4, z, 4, rgb('#6fd040'), .2, .6, .5, .4); break;
      case 'plate': fx.chip(x, .8, z, 14, '#cfe2f5', .16, 4); fx.flash(x, .8, z, 1.5, ICE, 2, .25); this.pop3('He charges!', x, 2.2, z, '#cfeaff', 1); this.bump(.35); break;
      case 'call': this.pop3('Guards!', x, 2.4, z, '#ffd24a', 1); fx.ring(x, z, 2.4, GOLD, 2, .7); break;
      case 'writ': fx.beam([x, .7, z], [X(t.x), .6, Z(t.z)], rgb('#fff3cf'), .05, .35); this.pop3('Shut', X(t.x), 1.5, Z(t.z), '#fff3cf'); break;
      case 'open': fx.smoke(x, .5, z, 5, [1, .95, .8], .16, .7, .8, .6); if (o) o.pop = .7; break;
      case 'steal': fx.coin(x, z, 1); if (rnd() < .4) this.pop3('-' + e.n, x, 2.2, z, '#ff8a6a'); break;
      case 'release': fx.smoke(x, 1.2, z, 6, [.05, .04, .08], .2, .7, .6, .6); break;
      case 'die': this.fall(e); break;
      case 'leak': this.bump(.45); this.keepHurt = 1; fx.flash(X(this.world.L.keepAt[0]), .8, Z(this.world.L.keepAt[1]), 2.2, RED, 1.6, .35); fx.chip(X(this.world.L.keepAt[0]), .9, Z(this.world.L.keepAt[1]), 10, '#8f86b5', .13, 3); this.flash = [.34, RED]; break;
      case 'cast': if (e.id === 'midnight') { this.cold = 1; this.flash = [.35, ICE]; } if (e.id === 'riot') { this.flash = [.22, RED]; } break;
      case 'clear': break;
      case 'fell': for (i = 0; i < 5; i++) fx.smoke(X(this.world.L.keepAt[0]), .6 + i * .3, Z(this.world.L.keepAt[1]), 8, [.12, .1, .12], .6, .7, 1, 2.4); fx.chip(X(this.world.L.keepAt[0]), 1.2, Z(this.world.L.keepAt[1]), 40, '#8f86b5', .22, 5); fx.flash(X(this.world.L.keepAt[0]), 1, Z(this.world.L.keepAt[1]), 4, FIRE, 2.6, .5); this.bump(1); this.collapse = .001; break;
      case 'held': this.party = 3; break;
    }
  };
  // Nobody just vanishes: they are thrown the way they were hit
  P.fall = function (e) {
    var f = e.e, d = f.def, x = X(f.x), z = Z(f.z), fx = this.fx, p = e.pow || 1, burnt = e.kind === 'fire' || e.kind === 'hexfire', hex = e.kind === 'hex', l = hyp(e.dx, e.dz) || 1; fx.coin(x, z, d.boss ? 30 : 1 + d.gold / 5); this.pop3('+' + e.gold, x, d.size + .2, z, '#ffd24a', d.boss);
    if (this.dead.length > (this.lite ? 34 : 70)) this.dead.shift(); var up = p > 1.3 ? 3 + p : 1.8, out = p > 1.3 ? 1 + p * .9 : .9, id = e.toad ? 'toad' : d.id; if (d.id === 'carriage') { fx.chip(x, .4, z, 26, '#6d2fb0', .17, 4); fx.chip(x, .4, z, 10, '#ffc23a', .1, 4); fx.smoke(x, .2, z, 8, DUST, .4, .6, .6, .9); }
    else this.dead.push({ id: id, x: x, y: f.y || .05, z: z, vx: e.dx / l * out + (rnd() - .5), vy: up * (d.big ? .6 : 1) + rnd(), vz: e.dz / l * out + (rnd() - .5), rx: 0, ry: f.ry || 0, rz: 0, wx: (rnd() - .3) * 9 * Math.min(2, p), wz: (rnd() - .5) * 9 * Math.min(2, p), s: d.size * HK.foeScale, t: 0, T: 1.05 + rnd() * .3, c: burnt ? [.03, .02, .03] : hex ? VIO : null, k: burnt ? .85 : hex ? .6 : 0 });
    if (hex) fx.sparks(x, .5, z, 6, VIO, 1.4, 2.2, .5, 2); if (d.fly && d.id === 'raven') fx.smoke(x, f.y, z, 4, [.04, .04, .07], .14, .8, -.2, .7);
    if (d.boss || d.big) { for (var i = 0; i < 3; i++) fx.ring(x, z, 1.4 + i * 1.1, i ? GOLD : WHITE, 2, .5 + i * .2); fx.flash(x, .8, z, 3, GOLD, 2.4, .4); fx.sparks(x, .8, z, 50, GOLD, 5, 6, 1); this.bump(d.boss ? 1 : .5); this.punchAt(x, z, d.boss ? 1 : .5); this.hit = d.boss ? .9 : .25; }
  };
  P.punchAt = function (x, z, k) { this.punch = Math.max(this.punch, k); this.pAt = [x, z]; };

  // ---- A frame --------------------------------------------------------------------------------------
  P.draw = function (sim, dt, raw) {
    var fx = this.fx, i; this.t += dt; HK.timeU.value = this.t % 1000; if (sim) { fx.begin(); this.foes(sim, dt); this.towers(sim, dt); this.shots(sim, dt); } else { fx.begin(); for (var k in this.crowd) this.crowd[k].m.visible = false; }
    if (this.world.sails) this.world.sails.rotation.z = this.t * .5; if (this.world.dirty && (this.dt2 = (this.dt2 || 0) + raw) > .5) { this.dt2 = 0; this.world.dirty = false; this.world.ground.material.map.needsUpdate = true; }
    if (this.stick) for (i = this.stick.length - 1; i >= 0; i--) { var s = this.stick[i]; s[6] -= dt; if (s[6] <= 0) this.stick.splice(i, 1); else fx.aMesh(fx.mBolt, s[0], s[1], s[2], s[3], s[4], s[5], Math.min(1, s[6] * 5)); }
    if (this.rope) { this.rope.t -= dt; if (this.rope.t <= 0) this.rope = null; else { var e = this.rope.e, a = this.rope.a; fx.aLine(X(e.x), .5, Z(e.z), a[0], a[1], a[2], ICE, 1, .02); } }
    if (this.cold > 0 && sim) { this.cold = Math.max(0, this.cold - dt / 3); if (rnd() < dt * 60) fx.ember((rnd() - .5) * 17, 1.5 + rnd(), (rnd() - .5) * 10, .06, ICE, 1.4, 0, -.9, 0, 1); }
    // The keep: jolts when hit, smokes when it is nearly gone
    var K = this.world.keep, kx = K.position.x, kz = K.position.z; if (!K.userData.s) K.userData.s = K.scale.x; this.keepHurt = Math.max(0, this.keepHurt - raw * 3); var hs = K.userData.s; K.scale.set(hs, hs * (1 - Math.sin(this.keepHurt * 9) * this.keepHurt * .07), hs); if (this.collapse) { this.collapse = Math.min(1, this.collapse + raw * .8); K.position.y = -this.collapse * this.collapse * 1.5; K.rotation.z = Math.sin(this.collapse * 20) * .02; } if (sim && sim.lives < sim.maxLives * .5 && rnd() < raw * (6 - 10 * sim.lives / sim.maxLives)) { fx.smoke(kx + (rnd() - .5), 1.6, kz + (rnd() - .5), 1, SMOKE, .32, .55, 1, 1.8); if (sim.lives < sim.maxLives * .3) fx.ember(kx + (rnd() - .5) * .8, 1.2, kz + (rnd() - .5) * .8, .35, FIRE, 1.2, 0, 1.2, 0, .6); }
    if (this.party > 0) { this.party -= raw; if (rnd() < raw * 7) { var px = kx + (rnd() - .5) * 7, pz = kz + (rnd() - .5) * 5, c = [VIO, GOLD, GRN, RED, ICE][(rnd() * 5) | 0], py = 2.6 + rnd() * 1.6; fx.flash(px, py, pz, 1.3, c, 2.4, .25); for (i = 0; i < 34; i++) { var u = rnd() * TAU, v = rnd() * 2 - 1, q = Math.sqrt(1 - v * v), w = 3.4; fx.spark(px, py, pz, Math.cos(u) * q * w, v * w + 1, Math.sin(u) * q * w, c, 1.1, 3.2, .022); } this.boomed = true; } }
    fx.finish(dt); this.shake = Math.max(0, this.shake - raw * 2.2); this.punch *= Math.exp(-7 * raw); if (this.hit > 0) this.hit -= raw; var un = this.R.mOut.uniforms; this.flash[0] = Math.max(0, this.flash[0] - raw * 1.4); un.flash.value = this.flash[0]; un.tint.value.setRGB(this.flash[1][0], this.flash[1][1], this.flash[1][2]); un.cold.value = Math.min(1, this.cold * 3); un.zoom.value = Math.max(0, this.punch - .1) * .05;
    for (i = this.pops.length - 1; i >= 0; i--) { this.pops[i].t += raw; if (this.pops[i].t > this.pops[i].T) this.pops.splice(i, 1); }
  };
})();
