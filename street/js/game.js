// The game itself: saving, driving, scoring, events, camera and input. Screens are in screens.js.
(function () {
  'use strict';
  var HS = window.HS, T = window.THREE, M = HS.map, clamp = HS.clamp, lerp = HS.lerp, wrap = HS.wrap, smooth = HS.smooth, hyp = Math.hypot, K = HS.INK, KEY = 'hexstreet.v2';
  var G = HS.G = { state: 'boot', t: 0, keys: {}, touch: false, st: 0, ptr: {}, pads: {}, toasts: [], pops: [], shake: 0, slow: 1, ev: null, near: null, goal: null };

  /* ---- saving ---- */
  var FRESH = { cash: 0, rep: 0, car: 'sedan', own: { sedan: 1, ute: 1 }, up: { sedan: {}, ute: {}, van: {}, coupe: {} }, look: { sedan: { paint: 0, glow: 0, wheel: 0 }, ute: { paint: 0, glow: 0, wheel: 1 }, van: { paint: 0, glow: 1, wheel: 3 }, coupe: { paint: 0, glow: 0, wheel: 4 } }, best: {}, medal: {}, beat: {}, ring: {}, ringBest: {}, tags: [], far: 0, top: 0, chain: 0, opt: { sound: 1, music: 1, cam: 0 }, set: { sedan: {}, ute: {}, van: {}, coupe: {} }, kit: { sedan: {}, ute: {}, van: {}, coupe: {} }, got: { sedan: {}, ute: {}, van: {}, coupe: {} }, seen: {}, v: 0 };
  G.load = function () { var s = JSON.parse(JSON.stringify(FRESH)), d = null; try { d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (!d) { var o = JSON.parse(localStorage.getItem('htg.street.garage') || 'null'); if (o && o.cash > 0) s.cash = Math.min(20000, Math.floor(o.cash)); } } catch (e) { } if (d) for (var k in FRESH) if (d[k] != null) s[k] = typeof FRESH[k] === 'object' && !Array.isArray(FRESH[k]) ? Object.assign(s[k], d[k]) : d[k]; if (!HS.CARS[s.car] || !s.own[s.car]) s.car = 'sedan'; G.S = s; G.fixOpt(s, !!d && s.v < 3); s.v = 3; };
  G.save = function () { try { localStorage.setItem(KEY, JSON.stringify(G.S)); } catch (e) { } };
  G.level = function () { var n = 1; while (n < 10 && G.S.rep >= HS.LEVELS[n + 1]) n++; return n; };
  G.earn = function (cash, rep, quiet) {
    var a = G.level(); G.S.cash += Math.round(cash); G.S.rep += Math.round(rep); var b = G.level(); if (b > a) { var open = HS.EVENTS.concat(HS.RIVALS).filter(function (e) { return e.lv === b; }).map(function (e) { return e.name; }); G.toast('Level ' + b, open.length ? 'Open: ' + open.join(', ') : 'New paint in the garage', K.hex, 5); G.audio.play('win'); } if (!quiet) G.save();
  };
  G.toast = function (a, b, col, sec) { G.toasts.push({ a: a, b: b, col: col || K.hex, t: 0, d: sec || 2.6 }); if (G.toasts.length > 3) G.toasts.splice(1, 1); };
  G.pop = function (s, col) { G.pops.push({ s: s, col: col, t: 0 }); if (G.pops.length > 4) G.pops.shift(); };

  /* ---- start up ---- */
  G.init = function (canvas, hud, opt) {
    G.hud = hud; G.c2 = hud.getContext('2d'); G.ui = new HS.UI(G.c2); G.lite = !!(opt && opt.lite); G.load(); G.audio = new HS.Audio(opt && opt.audio); G.audio.on = !!G.S.opt.sound; G.audio.music = !!G.S.opt.music;
    var R = G.R = new HS.Renderer(canvas, { context: opt && opt.context, samples: opt && opt.samples, q: G.lite ? 1 : 0 }); G.world = HS.buildWorld(R.scene, G.lite); R.world = G.world; R.scene.add(HS.skyDome()); G.fx = new HS.FX(R.scene, G.lite); G.life = new HS.Life(R.scene, G.world, G.lite); R.hide = [G.fx.marks, G.fx.arrows, G.life.shad, G.life.beams]; G.cam = { yaw: 0, x: 0, y: 3, z: 0, roll: 0, fov: 62, k: 0 };
    G.tags = HS.TAGS.map(function (p, i) { return { i: i, x: p[0], z: p[1], y: M.height(p[0], p[1]), g: null }; }); G.marks = {}; G.setCar(G.S.car); G.home(true);
  };
  G.spec = function (id) { return HS.tune(id, G.S.up[id], G.S.set[id]); };
  G.lookOf = function (id) { var l = G.S.look[id], B = HS.CARS[id], at = function (t, i) { return t[i | 0] || t[0]; }; return { paint: at(HS.PAINTS, l.paint)[0] || B.paint, glow: at(HS.GLOWS, l.glow)[0], wheel: l.wheel, finish: l.finish | 0, livery: l.livery | 0, col2: l.col2 == null ? '#15151c' : at(HS.PAINTS, l.col2)[0] || B.paint, cali: at(HS.CALIPERS, l.cali)[0], tint: l.tint | 0, rim: at(HS.RIMS, l.rim)[0] || (l.wheel === 1 ? '#6d7078' : l.wheel === 3 ? '#d9c08a' : '#b9bcc4'), kit: G.S.kit[id] }; };
  G.setCar = function (id, keep) { var c = G.car, S = G.spec(id), old = G.c3 && keep && G.c3.id === id && G.state !== 'garage' ? G.c3.mat.uniforms.dent.value : null; if (G.c3) G.R.scene.remove(G.c3.g); G.c3 = new HS.Car3D(id, S, G.lookOf(id)); if (old) G.c3.mat.uniforms.dent.value.forEach(function (d, i) { d.copy(old[i]); if (d.w > 0) G.c3.mat.uniforms.nd.value = 1; }); G.R.scene.add(G.c3.g); if (keep && c) c.S = S; else { var n = HS.newCar(S); if (c) HS.place(n, c.x, c.z, c.psi, 0); G.car = n; } };
  G.resize = function (w, h, dpr) { G.w = w; G.h = h; G.dpr = dpr; G.hdpr = Math.min(dpr, 2); G.hud.width = Math.round(w * G.hdpr); G.hud.height = Math.round(h * G.hdpr); G.R.size(w, h, Math.min(dpr, G.lite ? 1.6 : 1.75)); G.mapImg = null; };
  // Steps the picture down when frames are slow. If a step does not help (a phone holding itself to 30 a second), it is undone
  var slow = 0, seen = 0, avg = 16, was = 0; function setQ(q) { G.R.q = q; G.R.size(G.w, G.h, Math.min(G.dpr, G.lite ? 1.6 : 1.75)); G.life.want = q > 1 ? 9 : G.lite ? 13 : 22; slow = 0; seen = 0; }
  G.tune = function (ms) {
    if (G.lockQ || G.state === 'boot' || ms > 150) return; seen++; avg += (ms - avg) * .03; if (seen < 50) return; if (was && seen > 130) { var no = avg > was * .88; was = 0; if (no) { G.lockQ = true; setQ(G.R.q - 1); return; } }
    slow = clamp(slow + (ms > 23 ? ms : -ms * 1.2), 0, 4000); if (slow > 2600 && G.R.q < 3 && !was) { was = avg; setQ(G.R.q + 1); }
  };

  /* ---- places to be ---- */
  var HOME = [88, 32, 1.804];
  G.home = function (first) { G.endEvent(); G.state = 'home'; G.chain = null; HS.place(G.car, HOME[0] - 5, HOME[1] + 0, Math.atan2(M.CAP[1] - M.CITY[1], M.CAP[0] - M.CITY[0]) + Math.PI, 0); G.orbit = 2.55; G.life.reset(G.car.x, G.car.z); G.clearMarks(); G.fx.guide(null); if (!first) G.save(); G.ui.focus = null; };
  G.drop = function (x, z, psi, v) { HS.place(G.car, x, z, psi, v || 0); G.car.tank = Math.max(G.car.tank, .5); G.cam.yaw = psi; G.cam.snap = true; G.life.reset(x, z); G.chain = null; G.route = null; G.st = 0; G.prev = null; G.fx.last = {}; G.backT = G.stuck = G.jam = 0; };
  G.free = function (fromMenu) { // out on the road
    G.state = 'run'; G.ev = null; G.life.dens = G.S.ring[HS.RINGS[0].id] ? 1 : .35; if (fromMenu) { G.setCar(G.S.car); if (!G.S.seen.drive) { G.drop(-5.6, -640, Math.PI / 2, 15); G.S.seen.drive = 1; G.save(); } else { var s = G.last || [-5.6, -640, Math.PI / 2]; G.drop(s[0], s[1], s[2], 12); } } G.showMarks(); G.pickGoal(); G.hintT = 0;
  };
  G.recover = function () { var c = G.car, e = G.ev, x, z, psi; if (G.chain) G.loseChain(true); if (e && e.P && e.i0 != null) { var j = e.P.id(Math.max(0, e.i0 - 2)); x = e.P.x[j]; z = e.P.z[j]; psi = Math.atan2(e.P.tz[j], e.P.tx[j]); } else { var n = M.nearest(c.x, c.z), R = M.roads[n[0]], i = n[1]; psi = Math.atan2(R.tz[i], R.tx[i]); if (Math.cos(c.psi - psi) < 0) psi += Math.PI; var o = R.hw * .5; x = R.x[i] + Math.sin(psi) * o; z = R.z[i] - Math.cos(psi) * o; } var tank = c.tank; HS.place(c, x, z, psi, 6); c.tank = tank; G.cam.yaw = psi; G.cam.snap = true; G.prev = null; };

  /* ---- markers on the street, and the next thing worth doing ---- */
  G.isOpen = function (e) { return (e.lv || 1) <= G.level(); };
  G.starsOf = function (e) { return e.type === 'ring' ? G.S.ring[e.id] | 0 : e.type === 'duel' ? (G.S.beat[e.id] ? 3 : 0) : G.S.medal[e.id] | 0; };
  G.all = function () { return HS.EVENTS.concat(HS.RIVALS); };
  G.clearMarks = function () { for (var k in G.marks) G.marks[k].drop(); G.marks = {}; G.tags.forEach(function (t) { if (t.g) { t.g.drop(); t.g = null; } }); };
  G.showMarks = function () { G.clearMarks(); G.all().forEach(function (e) { if (!G.isOpen(e)) return; var s = HS.startOf(e); G.marks[e.id] = new HS.Gate(G.fx, 'mark', s[0], M.height(s[0], s[1]), s[1], 0, 8, HS.TYPE[e.type][1]); }); G.tags.forEach(function (t) { if (G.S.tags.indexOf(t.i) < 0) t.g = new HS.Gate(G.fx, 'tag', t.x, t.y, t.z, 0, 1, '#d9b8ff'); }); };
  G.pickGoal = function () {
    var S = G.S, ring = HS.RINGS[0], open = G.all().filter(function (e) { return G.isOpen(e) && !G.starsOf(e); }), c = G.car; if (!S.ring[ring.id]) G.goal = ring; else if (!S.beat.intern) G.goal = HS.RIVALS[0]; else if (open.length) { var duel = open.filter(function (e) { return e.type === 'duel'; })[0], near = open.slice().sort(function (a, b) { var p = HS.startOf(a), q = HS.startOf(b); return hyp(p[0] - c.x, p[1] - c.z) - hyp(q[0] - c.x, q[1] - c.z); })[0]; G.goal = near || duel; } else { var r = HS.RINGS.filter(function (r) { return (S.ring[r.id] | 0) < 3; }).sort(function (a, b) { return (S.ring[a.id] | 0) - (S.ring[b.id] | 0); })[0]; G.goal = r || null; } G.route = null; G.routeT = 0;
  };
  G.setGoal = function (e) { G.goal = e; G.route = null; G.routeT = 0; G.S.seen.goal = 1; };

  /* ---- events ---- */
  G.start = function (e) {
    var s = HS.startOf(e), P = HS.routeOf(e), x = s[0], z = s[1], psi = s[2]; G.endEvent(); G.clearMarks(); if (e.type === 'ring') { G.free(); G.setGoal(e); G.drop(x, z, psi, 14); return; }
    G.setCar(G.S.car); G.state = 'run'; G.life.dens = e.type === 'pad' ? .5 : e.type === 'drift' ? .2 : .36; var kl = P ? M.keepLeft(P.hw[2]) : 0, left = kl + (e.type === 'duel' ? 2 : 0); x += Math.sin(psi) * left; z -= Math.cos(psi) * left;
    G.drop(x, z, psi, 0); G.car.tank = 1; var v = G.ev = { e: e, type: e.type, P: P, t: 0, count: 3.4, i0: P ? 2 : 0, gates: [], gi: 0, score: 0, off: 0, rec: [], recT: 0, key: e.id + '|' + G.S.car, last: 4 };
    if (P) { var n = Math.max(3, Math.round(P.len / 210)), i; for (i = 1; i <= n; i++) { var j = Math.min(P.n - 2, Math.round(i / n * (P.loop ? P.n : P.n - 3))); if (P.loop && i === n) j = 1; v.gates.push({ i: i === n && P.loop ? P.n : j, x: P.x[P.id(j)], z: P.z[P.id(j)], y: P.y[P.id(j)], psi: Math.atan2(P.tz[P.id(j)], P.tx[P.id(j)]), r: Math.min(13, P.hw[P.id(j)] + 2.5), g: null }); } G.gateShow(); }
    if (e.type === 'sprint') { v.times = HS.medals(e); var b = G.S.best[v.key]; if (b && b.g && b.g.length > 12) { v.ghost = b.g; v.best = b.t; var gs = HS.tune(G.S.car, {}); v.g3 = new HS.Car3D(G.S.car, gs, { paint: '#b478ff', wheel: 0 }, true); G.R.scene.add(v.g3.g); v.gp = { x: x, z: z, y: 0, psi: psi }; } else if (b) v.best = b.t; }
    if (e.type === 'duel') { var r = v.r = new HS.Racer(P, e.skill); r.s = 8; r.lat = (kl ? 2 : 2.2) - kl; r.update(.0001, null, 0); v.r3 = new HS.Car3D(e.car, HS.tune(e.car, { turbo: Math.ceil(e.skill * 3), exhaust: 2, tyres: e.skill > .3 ? 2 : 0 }), Object.assign({ paint: e.paint, glow: e.glow, wheel: e.skill > .5 ? 2 : 0 }, e.look)); G.R.scene.add(v.r3.g); }
    if (e.type === 'pad') { v.left = e.time; } G.fx.guide(null); G.cine = 1;
  };
  G.gateShow = function () { var v = G.ev, i; for (i = 0; i < v.gates.length; i++) { var g = v.gates[i], on = i >= v.gi && i < v.gi + 2; if (on && !g.g) g.g = new HS.Gate(G.fx, 'gate', g.x, g.y, g.z, g.psi, g.r, i === v.gates.length - 1 ? '#ffffff' : HS.TYPE[v.type][1]); else if (!on && g.g) { g.g.drop(); g.g = null; } if (g.g) g.g.color(i === v.gates.length - 1 ? '#fff3c8' : HS.TYPE[v.type][1], i === v.gi ? 1 : .3); } };
  G.endEvent = function () { var v = G.ev; if (!v) return; v.gates.forEach(function (g) { if (g.g) g.g.drop(); }); if (v.g3) G.R.scene.remove(v.g3.g); if (v.r3) G.R.scene.remove(v.r3.g); G.ev = null; G.fx.guide(null); };
  G.finish = function () {
    var v = G.ev, e = v.e, S = G.S, res = { e: e, type: e.type, medal: 0, cash: 0, rep: 0, lines: [] }, old = G.starsOf(e), i; if (G.chain) G.bankChain();
    if (e.type === 'sprint') { res.time = v.t; for (i = 0; i < 3; i++) if (v.t <= v.times[i]) res.medal = i + 1; var b = S.best[v.key]; res.old = b && b.t; if (!b || v.t < b.t) { res.pb = 1; S.best[v.key] = { t: v.t, g: v.rec }; } res.next = v.times[res.medal]; }
    else if (e.type === 'duel') { res.win = !v.r.done || v.r.finT > v.t; res.time = v.t; res.medal = res.win ? 3 : 0; res.gap = v.r.done ? v.t - v.r.finT : (v.P.len - v.r.s) / Math.max(12, v.r.v); }
    else { res.score = Math.round(v.score); for (i = 0; i < 3; i++) if (v.score >= e.want[i]) res.medal = i + 1; b = S.best[e.id]; res.old = b && b.s; if (!b || v.score > b.s) { res.pb = 1; S.best[e.id] = { s: Math.round(v.score) }; } res.next = e.want[res.medal]; }
    var part = [.12, .4, .65, 1][res.medal], first = res.medal > old; res.cash = Math.round(e.cash * part * (first ? 1 : .35) / 10) * 10; if (e.type === 'duel' && !res.win) res.cash = Math.round(e.cash * .0008) * 100; res.rep = first ? [0, 120, 260, 480][res.medal] * (e.type === 'duel' ? 1.25 : 1) - (old ? [0, 120, 260, 480][old] * .7 : 0) : 25;
    if (e.type === 'duel') { if (res.win) S.beat[e.id] = (S.beat[e.id] | 0) + 1; if (res.win && e.gift && !S.own[e.gift]) { S.own[e.gift] = 1; res.gift = HS.CARS[e.gift].name; } } else S.medal[e.id] = Math.max(old, res.medal); G.earn(res.cash, res.rep); G.audio.play(res.medal ? 'win' : 'lose'); G.res = res; G.resT = 0; G.state = 'result'; G.last = [G.car.x, G.car.z, G.car.psi]; if (v.P) G.last = [v.P.x[v.P.id(v.P.n - 3)], v.P.z[v.P.id(v.P.n - 3)], Math.atan2(v.P.tz[v.P.id(v.P.n - 3)], v.P.tx[v.P.id(v.P.n - 3)])]; G.save();
  };
  function runEvent(dt) {
    var v = G.ev, c = G.car, e = v.e, P = v.P, i;
    if (v.count > 0) { if (P) G.fx.guide(P, v.i0, HS.TYPE[v.type][1], 0); v.count -= dt; var n = Math.ceil(v.count - .4); if (n !== v.last && n > 0 && n < 4) { v.last = n; G.audio.play('count'); } if (v.count <= .4 && !v.go) { v.go = true; v.count = 0; G.audio.play('go'); G.shake = .3; } return; }
    v.t += dt;
    if (P) {
      var bi = v.i0, bd = 1e9; for (i = Math.max(0, v.i0 - 8); i < v.i0 + 30; i++) { var j = P.id(i); if (!P.loop && i > P.n - 1) break; var d = hyp(P.x[j] - c.x, P.z[j] - c.z); if (d < bd) { bd = d; bi = i; } } v.i0 = bi; v.d = bd; v.off = bd > 34 ? v.off + dt : 0; var g = v.gates[v.gi];
      if (g) { var dx = c.x - g.x, dz = c.z - g.z, al = dx * Math.cos(g.psi) + dz * Math.sin(g.psi), sd = Math.abs(dz * Math.cos(g.psi) - dx * Math.sin(g.psi)); if (al > -1 && al < 9 && sd < g.r + 2.5 && hyp(dx, dz) < 20 || v.i0 > g.i + 1 && bd < 16) { if (g.g) { G.fx.burst(g.x, g.y + 2, g.z, HS.TYPE[v.type][1], 16); } v.gi++; G.audio.play('gate'); if (v.type === 'sprint' && v.gi < v.gates.length) { v.split = v.t; v.splitT = 1.6; } G.gateShow(); if (v.gi >= v.gates.length) return G.finish(); } }
      G.fx.guide(P, v.i0, HS.TYPE[v.type][1], clamp((c.speed - advise(P, v.i0, c)) / 12, 0, 1));
    }
    if (v.type === 'sprint') { v.recT -= dt; if (v.recT <= 0) { v.recT += .125; v.rec.push(Math.round(c.x * 10) / 10, Math.round(c.z * 10) / 10, Math.round(c.psi * 100) / 100); } if (v.ghost) { var f = v.t / .125, q = Math.floor(f) * 3, u = f - Math.floor(f), h = v.ghost; if (q + 5 < h.length) { v.gp.x = lerp(h[q], h[q + 3], u); v.gp.z = lerp(h[q + 1], h[q + 4], u); v.gp.psi = h[q + 2] + wrap(h[q + 5] - h[q + 2]) * u; v.gp.y = M.height(v.gp.x, v.gp.z); } else v.g3.g.visible = false; } }
    // Points on a drift run need the car to be getting somewhere along it
    if (v.type === 'drift') { var up = Math.max(0, v.i0 - (v.top || 0)); v.pg = (v.pg == null ? 12 : v.pg) + (up * 4 / Math.max(dt, .001) - (v.pg == null ? 12 : v.pg)) * Math.min(1, dt * .9); if (up) v.top = v.i0; }
    if (v.type === 'pad') { v.left -= dt; if (!M.onPad(c.x, c.z, 12)) v.out = (v.out || 0) + dt; else v.out = 0; if (v.out > 5) { v.left = Math.min(v.left, 0); } if (v.left <= 0 && (!G.chain || v.left < -4)) return G.finish(); }
    if (v.type === 'duel') { var r = v.r, gap = (P.loop ? 0 : 0) + v.i0 * 4 - r.s, pace = 1 + clamp(gap / 130, -.10, .10) * (1.2 - e.skill * .5); pace *= (e.pace || 1) * .95; r.update(dt, c, pace); if (r.done && r.finT == null) { r.finT = v.t; } v.gap = gap; var hit = HS.clash(c, r, 1.35, 1.35); if (hit > 1.5) bang(hit, c, (c.x + r.x) / 2, (c.z + r.z) / 2, .6); if (r.done && v.t - r.finT > 12) return G.finish(); }
  }
  // How fast the road ahead can sensibly be taken
  function advise(P, i, c) { var best = 99, n; for (n = 2; n < 22; n++) { var k = Math.abs(P.k[P.id(i + n)]), v = Math.sqrt(12.5 / Math.max(k, .0008)); best = Math.min(best, Math.sqrt(v * v + 2 * 8 * Math.max(0, n * 4 - 14))); } void c; return best; }

  /* ---- drift scoring ---- */
  // On a drift run the corners pay. Snaking down a straight earns little, and so does crawling
  function bend(v, c) { if (!v || v.type !== 'drift' || !v.P) return 1; var P = v.P, k = 0, n; for (n = -5; n < 7; n++) k = Math.max(k, Math.abs(P.k[P.id(Math.max(0, v.i0 + n))])); return lerp(.25, 1, smooth(.002, .0055, k)) * clamp((v.pg - 3) / 9, 0, 1); }
  var NAMES = [[0, 'Sideways'], [2500, 'Loose'], [7000, 'Loose unit'], [16000, 'Absolute unit'], [36000, 'Full hex']];
  G.title = function (p) { var s = ''; NAMES.forEach(function (n) { if (p >= n[0]) s = n[1]; }); return s; };
  function scoring(dt) {
    var c = G.car, b = Math.abs(c.beta), on = b > .22 && c.speed > 6 && !c.wet && !c.rev, h = G.chain; if (G.ev && G.ev.count > 0) return;
    if (on) {
      if (!h) { h = G.chain = { p: 0, m: 1, k: 0, t: 0, idle: 0, side: 0, ring: null, rp: 0, dir: 0 }; G.audio.play('chirp'); } h.t += dt; h.swT = (h.swT || 0) + dt; h.idle = 0; h.dir += (1 - h.dir) * Math.min(1, dt * 6); var rate = Math.min(b, 1.1) * Math.min(c.speed, 32) * 24 * (c.sr ? 1 : .35) * (c.sim ? 1.25 : 1) * bend(G.ev, c), ring = M.ringAt(c.x, c.z); if (ring) { rate *= 1.5; if (h.ring !== ring) { h.ring = ring; h.rp = 0; } } var add = rate * h.m * dt; h.p += add; if (ring) h.rp += add; h.k += dt * .74 * bend(G.ev, c) * (.6 + b) / (.6 + .4 * h.m);
      if (h.k >= 1 && h.m < (c.sim ? 8 : 6)) { h.k = 0; h.m++; G.audio.play('mult', h.m); G.pop('x' + h.m, K.hex); } var sd = c.beta > 0 ? 1 : -1; if (h.side && sd !== h.side && b > .3) { var fl = Math.round((c.sim ? 300 : 200) * bend(G.ev, c) / 10) * 10 * h.m; if (h.swT > .9 && fl) { h.k += (c.sim ? .5 : .3) * bend(G.ev, c); h.p += fl; G.pop('Flick +' + fl, K.cyan); G.audio.play('mult', h.m); } h.swT = 0; } if (b > .3) h.side = sd; if (c.S.nos) c.tank = Math.min(1, c.tank + dt * b * .17);
    } else if (h) { h.idle += dt; h.dir += -h.dir * Math.min(1, dt * 6); if (h.idle > 1.7) G.bankChain(); } if (c.S.nos && !h) c.tank = Math.min(1, c.tank + dt * .012);
  }
  G.bonus = function (s, p, col) { var h = G.chain, m = h ? h.m : 1; if (!h) h = G.chain = { p: 0, m: 1, k: 0, t: 0, idle: 0, side: 0, ring: null, rp: 0, dir: 0 }; h.p += p * m; h.k += .35; h.idle = Math.min(h.idle, .4); G.pop(s + ' +' + p * m, col); };
  G.bankChain = function () {
    var h = G.chain, p = h ? Math.round(h.p) : 0; G.chain = null; if (p < 150) return; var S = G.S, cash = Math.round(p < 10000 ? p / 25 : 400 + (p - 10000) / 70), v = G.ev; G.banked = { p: p, cash: cash, t: 0, n: G.title(p) }; if (p > S.chain) S.chain = p; if (v && (v.type === 'drift' || v.type === 'pad')) { v.score += p; cash = Math.round(cash * .35); G.banked.cash = cash; } G.audio.play('bank', Math.min(3, p / 6000)); if (p > 7000) G.audio.crowd(.6);
    if (h.ring) { var r = HS.RINGS.filter(function (q) { return q.road === h.ring; })[0], had = S.ring[r.id] | 0, now = had, i; S.ringBest[r.id] = Math.max(S.ringBest[r.id] | 0, Math.round(h.rp)); for (i = had; i < 3; i++) if (h.rp >= r.want[i]) now = i + 1; if (now > had) { var pay = 0; for (i = had; i < now; i++) pay += r.cash[i]; S.ring[r.id] = now; G.toast(r.name + (now > 2 ? ' is yours' : ' claimed'), hexes(now) + '   +$' + pay, K.gold, 4); G.audio.play('win'); G.earn(pay, (now - had) * 110, true); if (!v) G.life.dens = 1; if (!v && (G.goal === r || G.goal === null)) G.pickGoal(); } }
    G.earn(cash, Math.min(p, 40000) / 60);
  };
  function hexes(n) { return n > 2 ? 'Three hexes' : n > 1 ? 'Two hexes' : 'One hex'; }
  G.loseChain = function (quiet) { var h = G.chain; G.chain = null; if (h && h.p > 400 && !quiet) { G.lost = { p: Math.round(h.p), t: 0 }; G.audio.play('lost'); } };
  function bang(v, c, x, z, soft) { G.audio.play('hit', v); G.fx.hit(x, c.y, z, (c.x - x) * .8, (c.z - z) * .8, v); G.shake = Math.max(G.shake, Math.min(1, v / 14)); G.R.mOut.uniforms.hit.value = Math.min(1.4, v / 9); if (G.S.opt.dmg !== 0) G.c3.dent(c, x, z, v); G.c3.vr += (Math.random() - .5) * v * .12; G.c3.vh -= v * .02; if (G.chain) { if (v * (soft || 1) > 9) G.loseChain(); else if (v > 2 && G.chain.m > 1) { G.chain.m -= v > 5 && G.chain.m > 2 ? 2 : 1; G.chain.k = 0; G.pop('x' + G.chain.m, K.red); } } if (G.haptic && v > 3) G.haptic(Math.min(40, v * 3)); G.bump = clamp(v / 9, .2, 1); }
  G.bang = bang;

  /* ---- input is in controls.js ---- */
  G.pause = function () { if (G.state === 'run') { G.state = 'pause'; G.keys = {}; G.pads = {}; G.ptr = {}; G.ui.focus = null; } }; G.resume = function () { if (G.state === 'pause' || G.state === 'map') { G.state = 'run'; G.setCar(G.S.car, true); } };
  G.openMap = function () { G.mapFrom = G.state; G.state = 'map'; G.keys = {}; G.pads = {}; G.ui.focus = null; if (!G.sel) G.sel = G.goal || G.all()[0]; }; G.openOpts = function () { G.optFrom = G.state; G.state = 'opts'; G.ui.focus = null; }; G.openGarage = function () { G.c3.mend(); G.garFrom = G.state; G.state = 'garage'; G.tab = G.tab || 0; G.toasts = []; G.orbit = .75; G.ui.focus = null; };
  G.back = function () { if (G.grab) { G.grab = null; return; } if (G.state === 'pause') G.resume(); else if (G.state === 'opts') { G.state = G.optFrom || 'home'; G.save(); } else if (G.state === 'binds' || G.state === 'layout') { G.state = 'opts'; G.save(); } else if (G.state === 'map') { if (G.mapFrom === 'run') G.resume(); else G.state = G.mapFrom; } else if (G.state === 'garage') { G.state = G.garFrom === 'pause' ? 'pause' : 'home'; if (G.garFrom === 'pause') G.setCar(G.S.car, true); } else if (G.state === 'result') { G.endEvent(); G.free(); G.drop(G.last[0], G.last[1], G.last[2], 10); } };

  /* ---- one frame ---- */
  var H = 1 / 120; G.acc = 0;
  // With automatic gas the car would push at a wall for ever. Nose against something for a moment and it backs itself out,
  // turning the way you are steering, or back toward the road if you are not.
  function backOut(dt, c, inp) {
    if (G.backT > 0) { G.backT -= dt; if (G.pads.brk || inp.park) { G.backT = 0; return; } if (G.backT > .7) { inp.thr = 0; inp.brk = 1; inp.hb = false; inp.steer = -G.backS; c.rev = true; var co = Math.cos(c.psi), si = Math.sin(c.psi); if (c.vx * co + c.vz * si > -5) { c.vx -= co * 6 * dt; c.vz -= si * 6 * dt; } } else if (Math.abs(inp.steer) < .15) inp.steer = G.backS; return; }
    G.stuck = inp.thr && !inp.park && !inp.brk && c.touch > 0 && c.speed < 1.6 ? (G.stuck || 0) + dt : Math.max(0, (G.stuck || 0) - dt * 2); if (G.stuck < .6) return;
    var n = M.nearest(c.x, c.z), R = M.roads[n[0]], a = n[2] > R.hw ? Math.atan2(R.z[n[1]] - c.z, R.x[n[1]] - c.x) : Math.atan2(R.tz[n[1]], R.tx[n[1]]); G.stuck = 0; G.backT = 2; G.backS = Math.abs(inp.steer) > .15 ? Math.sign(inp.steer) : wrap(a - c.psi) < 0 ? -1 : 1;
  }
  function drive(dt) {
    var c = G.car, inp = G.input(dt), v = G.ev, i; if (v && v.count > 0) { inp.park = true; } if (!G.jamAt || hyp(c.x - G.jamAt[0], c.z - G.jamAt[1]) > 4 || inp.park) { G.jamAt = [c.x, c.z]; G.jam = 0; } else if (inp.thr && !inp.brk && c.speed < 2.5) G.jam += dt; if (G.touch && G.S.opt.auto) backOut(dt, c, inp); G.inp = inp; G.acc = Math.min(G.acc + dt, .1);
    while (G.acc >= H) { G.acc -= H; G.prev = [c.x, c.z, c.psi, c.y]; HS.step(c, inp, H); inp.up = inp.down = 0; if (c.post) { G.R.world.fold(c.post - 1, c.vx || Math.cos(c.psi), c.vz || Math.sin(c.psi)); c.post = 0; } if (c.hit > 1.2) bang(c.hit, c, c.hx || c.x, c.hz || c.z); if (c.shifted && c.speed > 4) G.c3.vp -= .22 * c.shifted; if (c.sink > 1.5) { G.audio.play('splash'); G.recover(); G.toast('In the lake', 'Back on the road', K.cyan, 2); break; } }
    if (c.wet && c.sink < .06) { G.audio.play('splash'); G.loseChain(); for (i = 0; i < 20; i++) G.fx.puff(c.x, .3, c.z, (Math.random() - .5) * 9, 3 + Math.random() * 5, (Math.random() - .5) * 9, [.6, .7, .9], .3, .9, .4, 2.6); }
    G.life.keep = G.chain && G.chain.ring; G.life.update(dt, c, v && v.r ? [v.r] : null); if (G.life.tramHit > 1) bang(G.life.tramHit, c, c.x - Math.sign(c.x), c.z); if (Math.abs(c.x) < 16 && Math.abs(c.z - G.life.tr.z) < 34 && !G.bell) { G.bell = 7; G.audio.play('bell'); } G.bell = Math.max(0, (G.bell || 0) - dt);
    G.life.cars.forEach(function (o) { var d = o.dist; if (d > 40) return; var h = HS.clash(c, o, 1.3, o.hl); if (h > .02) o.near = -1; if (h > 1.4) { bang(h, c, (c.x + o.x) / 2, (c.z + o.z) / 2, .55); return; } if (o.mode === 'drive' && o.near >= 0) { if (d < 4.6 && c.speed > 13) o.near = Math.min(o.near, d); else if (d > 7 && o.near < 4.6) { var opp = Math.cos(o.psi - c.psi) < 0; G.audio.play('near'); G.bonus(o.near < 2.7 ? 'Paint swap' : opp ? 'Head on' : 'Near miss', o.near < 2.7 ? 500 : 250, K.gold); o.near = -1; if (Math.random() < .4) G.audio.play('horn'); } } });
    if (G.life.rooNear) { G.bonus('Roo miss', 600, K.green); G.audio.play('near'); } scoring(dt); if (v) { runEvent(dt); if (G.state !== 'run') return; } else roam(dt);
    G.fx.car('p', c, c.S, dt, 1); if (v && v.r) { var r = v.r; r.sr = 1; G.fx.car('r', r, RS, dt, .8); if (r.speed > 25 && r.brake && Math.random() < .1) G.fx.flame(r, RS, false); } G.S.far += c.speed * dt; if (c.speed * 3.6 > G.S.top && c.speed < 120) G.S.top = c.speed * 3.6; if (c.nosOn) G.fx.flame(c, c.S, true);
    var near = null; if (v && v.r) { var dx = v.r.x - c.x, dz = v.r.z - c.z, d = hyp(dx, dz); near = { d: d, v: v.r.v, p: (dz * Math.cos(c.psi) - dx * Math.sin(c.psi)) / Math.max(6, d) }; } else G.life.cars.forEach(function (o) { if (o.mode === 'drive' && (!near || o.dist < near.d)) near = { d: o.dist, v: o.v, p: ((o.z - c.z) * Math.cos(c.psi) - (o.x - c.x) * Math.sin(c.psi)) / Math.max(6, o.dist) }; }); if (G.audio.drive(c, near, G.fx.rain.value, G.chain ? clamp(G.chain.m / 6, 0, 1) : v ? .3 : 0)) G.fx.flame(c, c.S, false);
  }
  var RS = { width: 1.84, a: 1.27, b: 1.46, rear: -2.6, ex: 2, b2: 0 };
  function roam(dt) {
    var c = G.car, best = 17, e = G.goal, i; G.near = null; G.all().forEach(function (q) { if (!G.marks[q.id]) return; var s = HS.startOf(q), d = hyp(s[0] - c.x, s[1] - c.z); if (d < best) { best = d; G.near = q; } });
    for (i = 0; i < G.tags.length; i++) { var t = G.tags[i]; if (t.g && hyp(t.x - c.x, t.z - c.z) < 3.4) { t.g.drop(); t.g = null; G.S.tags.push(t.i); G.fx.burst(t.x, t.y + 1.2, t.z, '#d9b8ff', 40); G.audio.play('tag'); G.earn(150, 40); G.toast('Hex ' + G.S.tags.length + ' of ' + G.tags.length, '+$150', K.hex); if (G.S.tags.length === G.tags.length) { G.earn(10000, 500); G.toast('Every hex found', '+$10,000', K.gold, 6); } } }
    // arrows on the road to the next thing, worked out again if you wander off
    if (!e) { G.fx.guide(null); return; } G.routeT = (G.routeT || 0) - dt; var s = HS.startOf(e); if (!G.route && G.routeT <= 0 || G.route && G.route.d > 45 && G.routeT <= 0) { G.routeT = 3.5; if (hyp(s[0] - c.x, s[1] - c.z) > 40) { var a = e.type === 'ring' ? [e.road.cx, e.road.cz - e.road.r] : s, n = c.speed > 5 ? 14 : 0; G.route = { P: M.path([[c.x + c.vx / (c.speed || 1) * n, c.z + c.vz / (c.speed || 1) * n], [s[0], s[1]]]), i: 0, d: 0 }; void a; } }
    if (G.route) { var P = G.route.P, bd = 1e9, bi = G.route.i, j; for (j = Math.max(0, bi - 6); j < Math.min(P.n, bi + 26); j++) { var d = hyp(P.x[j] - c.x, P.z[j] - c.z); if (d < bd) { bd = d; bi = j; } } G.route.i = bi; G.route.d = bd; if (bi > P.n - 4) G.route = null; else G.fx.guide(P, bi, HS.TYPE[e.type][1], 0, 16); } else G.fx.guide(null);
  }
  var SHOW = 2.0; // where the garage camera stands, round from the front of the parked car
  function camera(dt) {
    var c = G.car, m = G.cam, C = G.R.cam, port = G.w < G.h, asp = G.w / G.h, vf = function (hf) { var v = 2 * Math.atan(Math.tan(hf / 2 / 57.3) / asp) * 57.3; return clamp(v, 34, 88); };
    if (!G.road()) {
      G.spinT = Math.max(0, (G.spinT || 0) - dt); var gar = G.state === 'garage', open = G.state === 'result' || gar; if (!G.spinT) G.orbit += dt * (G.state === 'result' ? .22 : gar ? .28 : .10 * (G.swing || 1)); if (!open) { G.orbit = wrap(G.orbit); if (G.orbit > 2.7) { G.orbit = 2.7; G.swing = -1; } if (G.orbit < .42) { G.orbit = .42; G.swing = 1; } } var o = c.psi + (gar ? SHOW : G.orbit), D = port ? gar ? 10.2 : 11.4 : gar ? 7 : 7.6, ht = gar ? 1.7 : 1.35, sh = port ? 0 : gar || G.state === 'home' ? -1.7 : 0; C.position.set(c.x + Math.cos(o) * D, c.y + ht, c.z + Math.sin(o) * D); var lx = c.x + Math.sin(o) * sh, lz = c.z - Math.cos(o) * sh; C.lookAt(lx, c.y + (port ? gar ? -.1 : .5 : gar ? -.15 : .85), lz); C.fov = port ? 56 : 44; C.updateProjectionMatrix(); m.yaw = c.psi; m.snap = true; return;
    }
    if (G.state !== 'run') dt = 0; var p = G.view, vd = c.speed > 4 ? wrap(Math.atan2(c.vz, c.vx) - p.psi) : 0; if (c.rev || Math.abs(vd) > 2) vd = 0; var dir = Math.atan2(c.vz, c.vx), w = m.dir == null || dt <= 0 ? 0 : wrap(dir - m.dir) / dt; m.dir = dir; m.w = (m.w || 0) + (clamp(w, -1.2, 1.2) - (m.w || 0)) * Math.min(1, dt * 4); var aim = p.psi + clamp(vd, -.9, .9) * .74 + (c.speed > 6 ? m.w * .30 : 0), mode = G.S.opt.cam; if (m.snap) { m.yaw = aim; m.back = 6.6; }
    m.yaw = wrap(m.yaw + wrap(aim - m.yaw) * Math.min(1, dt * (G.chain ? 5.2 : 6.6))); var sp = c.speed, bk = (mode === 1 ? 8.8 : 6.1) * (port ? 1.2 : 1) + sp * .026 + clamp(c.ax * .05, -.35, .55) + c.nosOn * .7; m.back = m.snap ? bk : m.back + (bk - m.back) * Math.min(1, dt * 4); m.snap = false;
    var hgt = (mode === 1 ? 3.3 : 2.35 - clamp((sp - 18) / 40, 0, 1) * .45) + (c.S.id === 'van' ? .45 : 0), fx = Math.cos(m.yaw), fz = Math.sin(m.yaw), x = p.x - fx * m.back, z = p.z - fz * m.back; if (mode === 2) { fx = Math.cos(p.psi + vd * .35); fz = Math.sin(p.psi + vd * .35); x = p.x + Math.cos(p.psi) * .35; z = p.z + Math.sin(p.psi) * .35; hgt = c.S.id === 'van' ? 1.95 : 1.55; }
    else { var h = M.pushOut(x, z, .5); if (h) { x += h[0] * h[2]; z += h[1] * h[2]; } } var y = Math.max(p.y, mode === 2 ? -9 : M.height(x, z) - .5) + hgt; G.shake = Math.max(0, G.shake - dt * 2.2); var q = G.shake * G.shake * .5 + clamp((sp - 30) / 60, 0, 1) * .022 + (c.sr ? 0 : clamp(sp / 30, 0, 1) * .05), tt = G.t; x += Math.sin(tt * 47) * q; y += Math.sin(tt * 59 + 1) * q; z += Math.sin(tt * 53 + 2) * q;
    C.position.set(x, y, z); var la = mode === 2 ? 10 : 5.5; C.lookAt(p.x + fx * la, p.y + (mode === 2 ? hgt - .25 : 1.25) + (c.gx * fx + c.gz * fz) * la * .8, p.z + fz * la); m.roll += (clamp(-c.r * .035 - c.beta * .06, -.085, .085) - m.roll) * Math.min(1, dt * 4); C.rotateZ(m.roll); var want = 76 + clamp(sp / 58, 0, 1) * 30 + c.nosOn * 9; m.fov += (want - m.fov) * Math.min(1, dt * 4); C.fov = port ? vf(m.fov * .70) : clamp(vf(m.fov * 1.12), 47 + m.fov * .1, 80); C.updateProjectionMatrix();
  }
  // On the road, or paused over it. Options opened from the pause menu keep the road behind them
  G.road = function () { var s = G.state; if (s === 'opts' || s === 'binds' || s === 'layout') s = G.optFrom === 'pause' ? 'pause' : 'home'; return s === 'run' || s === 'pause' || s === 'map'; };
  G.held = function () { return G.state !== 'run' && G.road(); };
  G.view = { x: 0, z: 0, y: 0, psi: 0 };
  G.frame = function (dt, paint) {
    dt = Math.min(dt, .1); G.t += dt; var c = G.car, u = G.R.mOut.uniforms, i;
    if (G.state === 'run') drive(dt); else { if (!G.held()) { G.input(dt); if (G.state === 'result') { G.resT += dt; c.vx *= 1 - dt * 1.5; c.vz *= 1 - dt * 1.5; if (c.speed > .5) { HS.step(c, { steer: 0, thr: 0, brk: .4, hb: false }, Math.min(dt, H * 2)); } } G.life.update(dt, c, null); } else G.input(dt); G.audio.drive(null, null, G.fx.rain.value, 0); G.prev = null; if (G.state !== 'result') { c.thr = 0; c.brk = 0; } }
    // rain comes and goes
    if (!G.held()) { G.rt = (G.rt == null ? 40 : G.rt) - dt; if (G.rt < 0) { G.rain = G.rain ? 0 : .5 + Math.random() * .5; G.rt = G.rain ? 40 + Math.random() * 40 : 70 + Math.random() * 90; } var rv = G.fx.rain; rv.value += ((G.rain || 0) - rv.value) * Math.min(1, dt * .4); HS.U.wet.value = .85 + rv.value * .5; }
    var k = G.prev ? clamp(G.acc / H, 0, 1) : 1, V = G.view; V.x = G.prev ? lerp(G.prev[0], c.x, k) : c.x; V.z = G.prev ? lerp(G.prev[1], c.z, k) : c.z; V.psi = G.prev ? G.prev[2] + wrap(c.psi - G.prev[2]) * k : c.psi; V.y = G.prev ? lerp(G.prev[3], c.y, k) : c.y;
    if (paint === false) { if (!G.held()) G.fx.update(dt); return; }
    if (G.state === 'garage') V.psi = c.psi + SHOW - G.orbit; var idle = G.held() ? 0 : dt; G.c3.pose({ x: V.x, z: V.z, y: V.y, psi: V.psi, roll: c.roll || 0, pitch: c.pitch || 0, delta: G.road() ? c.delta : .32, wheelRot: c.wheelRot, rearRot: c.rearRot, gx: c.gx, gz: c.gz }, idle, 1 + c.da * .6); G.c3.mat.uniforms.state.value.set(c.brk > .05 || c.hb ? 1 : 0, 1, c.rev ? 1 : 0, 0); G.c3.mat.uniforms.lmY.value = c.y; G.c3.sh.visible = !c.wet; if (G.R.q > 1) HS.U.envOn.value = 0; else if (G.R.frame % (G.R.q ? 4 : 2) === 0 || !HS.U.envOn.value) G.R.env(V.x, V.y + .8, V.z, [G.c3.g]);
    var cs = Math.cos(V.psi), sn = Math.sin(V.psi); HS.U.hp.value.set(V.x + cs * 2, V.y + .65, V.z + sn * 2); HS.U.hd.value.set(cs, sn); var v = G.ev; if (v && v.r3) { v.r3.pose(v.r, idle, 1.4); v.r3.mat.uniforms.state.value.set(v.r.brake, 1, 0, 0); v.r3.mat.uniforms.lmY.value = v.r.y; } if (v && v.g3) v.g3.pose(v.gp, 0);
    for (i in G.marks) { var mk = G.marks[i], dd = hyp(mk.g.position.x - c.x, mk.g.position.z - c.z); mk.near = smooth(6, 34, dd); mk.bm.material.uniforms.k.value = smooth(14, 90, dd) * (G.goal && G.goal.id === i ? 1.7 : .55); }
    if (idle) G.R.world.tick(idle, c.x, c.z); G.fx.update(idle); var show = !G.road() && G.state !== 'result', US = HS.U; US.stu.value = show ? 1 : 0; G.c3.detail(show); if (show) { US.flash.value.setRGB(.34, .31, .40); US.fpos.value.set(c.x, c.y + 3.4, c.z); } camera(dt); G.life.draw(G.R.cam); u.speed.value = G.state === 'run' ? clamp((c.speed - 16) / 34, 0, 1.3) + c.nosOn * .8 : 0; u.hit.value = Math.max(0, u.hit.value - dt * 4) + c.nosOn * .02; u.dark.value += ((G.state === 'pause' ? .55 : G.state === 'map' ? .86 : G.state === 'opts' || G.state === 'binds' ? .82 : G.state === 'layout' ? .5 : 0) - u.dark.value) * Math.min(1, dt * 12); var heat = G.chain ? clamp((G.chain.m - 2) / 7, 0, 1) : 0; u.tint.value.setRGB(.32 * heat, .10 * heat, .55 * heat); G.R.draw();
    var x = G.c2; x.setTransform(G.hdpr, 0, 0, G.hdpr, 0, 0); x.clearRect(0, 0, G.w, G.h); G.screen(dt);
  };
  G.playing = function () { return G.state === 'run'; };
})();
