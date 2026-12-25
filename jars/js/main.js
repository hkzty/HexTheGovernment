// The game around the rules: input, saving, the yard between waves, menus.
(function () {
  var JR = window.JR, K = JR.INK, clamp = JR.clamp, abs = Math.abs, KEY = 'htg.jars2';
  var G = JR.G0 = { state: 'home', t: 0, keys: {}, ptr: {}, toasts: [], acc: 0, scale: 1, sel: 0, storm: 0, mode: 'story', touch: false, audio: null };
  var fresh = function () { return { v: 1, m: {}, st: {}, best: {}, daily: {}, cart: 'runner', snd: 1, mus: 1, calm: 0, run: null, tut: 0, seen: {}, tot: { jars: 0, kills: 0, cash: 0, runs: 0 }, place: 0, known: 0 }; };
  function load() { var s = fresh(), o = null; try { o = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { } if (o && o.v === 1) for (var k in s) if (o[k] != null) s[k] = o[k]; if (!JR.CARTS[s.cart]) s.cart = 'runner'; s.place = clamp(s.place | 0, 0, 4); return s; }
  G.write = function () { try { localStorage.setItem(KEY, JSON.stringify(G.save)); } catch (e) { } };
  G.medals = function () { var n = 0, k; for (k in G.save.m) G.save.m[k].forEach(function (q) { n += q ? 1 : 0; }); for (k in G.save.st) n += G.save.st[k]; return n; };
  G.open = function (i) { return i === 0 || !!(G.save.m[JR.PLACES[i - 1].id] || [])[0]; };
  G.day = function () { var d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
  G.daily = function () { var d = G.day(), r = JR.rng(d), P = r.pick([0, 1, 2, 3, 4]); return { day: d, place: P, cart: r.pick(Object.keys(JR.CARTS)), storm: (r() * 4) | 0, seed: d }; };

  G.init = function (gl, hud, opt) {
    G.gl = gl; G.hud = hud; G.c = hud.getContext('2d'); G.ui = new JR.UI(G.c); G.save = load(); G.opt = opt || {}; G.audio = new JR.Audio(G.opt.Ctx); G.audio.on = !!G.save.snd; G.audio.music = !!G.save.mus; G.V = new JR.View(gl, G.opt); G.lite = !!G.opt.lite; if (G.opt.still && !G.save.tot.runs) G.save.calm = 1; G.sel = G.save.place; G.V.menuK = 1; G.demo();
  };
  G.resize = function (w, h, d) { G.w = w; G.h = h; G.dpr = d; G.hud.width = Math.round(w * Math.min(2.5, d)); G.hud.height = Math.round(h * Math.min(2.5, d)); G.tall = w / h < 0.95; G.fit(); };
  G.fit = function () { var cap = G.lite ? 2 : 1.75; G.V.size(G.w, G.h, Math.max(0.6, Math.min(cap, G.dpr) * G.scale)); if (G.sim) G.sim.sky = G.V.sky(G.tall ? 92 : 44); };
  // Drop the 3D resolution if the phone cannot keep up, and bring it back if it can
  G.tune = function (ms) { G.msA = (G.msA || 16) * 0.96 + ms * 0.04; G.msN = (G.msN || 0) + 1; if (G.msN < 90) return; if (G.msA > 22 && G.scale > 0.5) { G.scale = Math.max(0.5, G.scale * 0.85); G.fit(); G.msN = 0; G.msA = 16; G.cut = G.t; } else if (G.msA < 17.5 && G.scale < 1 && G.t - (G.cut || 0) > 25) { G.scale = Math.min(1, G.scale * 1.1); G.fit(); G.msN = 0; G.cut = G.t; } };

  G.setSim = function (s) { G.sim = s; s.sky = G.V.sky(G.tall ? 92 : 44); G.V.place(s.P.id); G.V.fall = 0; G.V.attach(s); G.to = s.cart.x; G.acc = 0; G.toasts = []; };
  G.demo = function () { var s = new JR.Sim({ place: G.sel, seed: (G.t * 1000 | 0) + 7, medals: 40, cart: G.save.cart }); s.lv.walls = 4; s.lv.guns = 2; s.wave = 3; s.walls.max = s.walls.hp = 330; s.start(); s.demo = 1; G.setSim(s); G.bot = new JR.Bot(s, 0.8); G.audio.song(s.P.id); };
  G.go = function (st) { G.state = st; G.ui.focus = null; G.ui.ptr = {}; G.ui.rects = []; G.ptr = {}; if (st === 'home' || st === 'map') { if (!G.sim || !G.sim.demo || G.sim.place !== G.sel) G.demo(); } };
  G.begin = function (o) {
    o = o || {}; G.redo = 0; var d = o.daily ? G.daily() : null, s = new JR.Sim(d ? { place: d.place, storm: d.storm, cart: d.cart, seed: d.seed, mode: 'endless', medals: 40, day: d.day } : { place: G.sel, storm: G.mode === 'endless' ? 0 : G.storm, cart: G.save.cart, seed: (Math.random() * 1e9) | 0, mode: G.mode, medals: G.medals() });
    G.save.tot.runs++; G.save.place = G.sel; G.setSim(s); G.audio.song(s.P.id); G.patched = 0; s.picksLeft = s.P.picks; G.ended = false; if (s.picksLeft > 0 && G.save.tut) { s.offered = null; G.state = 'yard'; G.first = 1; } else { s.picksLeft = 0; G.wave(); } G.write();
  };
  // Another go at the wave that was lost: through the yard first, with help money that adds up, and different rain
  G.again = function (o) { G.redo = 45 + 15 * o.wave; o.cash += G.redo; o.r = JR.rng((Math.random() * 1e9) | 0); o.picksLeft = 0; G.setSim(o); G.first = 0; G.ended = false; G.checkpoint(); G.state = 'yard'; G.ui.focus = null; };
  G.wave = function () { var s = G.sim; G.redo = 0; G.first = 0; G.checkpoint(); s.start(); if (!G.save.tut && s.place === 0) { G.tut = 0; s.hold = true; } else G.tut = null; G.state = 'play'; G.ui.ptr = {}; G.ui.rects = []; G.ptr = {}; G.to = s.cart.x; var b = s.isBoss(); G.banner = { t: 0, a: b ? JR.BOSSES[s.boss.boss].name : 'Wave ' + (s.wave + 1), b: b ? JR.BOSSES[s.boss.boss].tip : s.coat ? 'Raincoats on: ' + JR.INKS[s.coat.ink].name : s.wave === 0 ? s.P.say : '' }; if (s.coat) G.toast('Raincoats', 'About ' + Math.round(s.coat.p * 100) + '% of them shrug off ' + JR.INKS[s.coat.ink].name + '.', JR.INKS[s.coat.ink].col, 5); };
  G.checkpoint = function () { G.save.run = G.sim.pack(); G.save.run.first = G.first ? 1 : 0; G.save.run.patched = G.patched; G.write(); };
  G.resume = function () { var o = G.save.run; if (!o) return; try { var s = JR.Sim.unpack(o); } catch (e) { G.save.run = null; G.write(); return; } G.redo = 0; G.patched = o.patched || 0; G.sel = s.place; s.picksLeft = 0; G.setSim(s); G.audio.song(s.P.id); G.ended = false; G.state = 'yard'; if (s.wave === 0) G.wave(); };
  G.quit = function () { if (G.state === 'yard' && !G.first) G.checkpoint(); G.toasts = []; G.go('home'); };
  G.toast = function (a, b, col, life) { G.toasts.push({ a: a, b: b, col: col || K.gold, t: 0, life: life || 4.5 }); if (G.toasts.length > 3) G.toasts.shift(); };
  G.playing = function () { return G.state === 'play'; };
  G.pause = function () { if (G.state === 'play') { G.state = 'pause'; G.ui.focus = null; } };

  // ---- what the sim says, passed to picture and sound
  G.events = function (ev, s) {
    for (var i = 0; i < ev.length; i++) {
      var e = ev[i]; G.V.event(e, s); if (!s.demo) G.audio.play(e, s); if (s.demo) continue;
      if (e.k === 'enter' && !G.save.seen[e.e.type]) { G.save.seen[e.e.type] = 1; G.toast(e.e.F.name, e.e.F.say, K.lilac, 6); }
      if (e.k === 'bossin') G.save.seen[e.b.boss] = 1;
      if (e.k === 'shut') G.toast('Market shut', 'Jars sell for a quarter now. Finish them off.', K.red, 5);
      if (e.k === 'gust') G.toast('Wind', 'The rain leans ' + (e.d > 0 ? 'right.' : 'left.'), '#8af0e0', 2.2); if (e.k === 'surge') G.toast('Cloudburst', 'Fill up while it lasts.', '#8af0c0', 2.4);
      if (e.k === 'deny') { G.note = { s: e.why, t: 1.4 }; } if (e.k === 'full') G.note = { s: 'Rack is full. Let one go.', t: 1.4 };
      if (e.k === 'paint') G.toast('New paint', 'It now shrugs off ' + JR.INKS[e.b.paint].name + '.', JR.INKS[e.b.paint].col, 5);
      if (G.tut != null) { if (e.k === 'cork' && G.tut < 2) G.tut = 2; if (e.k === 'drop' && G.tut === 2 && e.zone === 'lane') { G.tut = 3; s.hold = false; } if (e.k === 'sell' && G.tut === 3) G.tut = 4; if (e.k === 'load' && G.tut >= 3) { G.tut = 5; G.tutT = 4; } }
      if (e.k === 'clear') { G.endT = 1.3; if (G.tut != null) { G.save.tut = 1; G.tut = null; } } if (e.k === 'won') G.endT = 2.4; if (e.k === 'lost') G.endT = 2.6;
    }
  };
  G.finish = function () {
    var s = G.sim, won = s.phase === 'won', id = s.P.id, sv = G.save, had = G.medals(), R = G.res = { won: won, got: [], s: s, patched: G.patched }; G.ended = true; sv.tot.jars += s.tally.jars; sv.tot.kills += s.tally.kills; sv.tot.cash += s.earned;
    if (s.o.day) { var b0 = sv.daily.day === s.o.day ? sv.daily.best : 0; R.best = Math.max(b0, s.wave); R.record = s.wave > b0; sv.daily = { day: s.o.day, best: R.best }; } else if (s.mode === 'endless') { b0 = sv.best[id] || 0; R.record = s.wave > b0; R.best = sv.best[id] = Math.max(b0, s.wave); }
    else if (won) { var m = sv.m[id] = sv.m[id] || [0, 0, 0], got = [1, !G.patched && s.walls.hp >= s.walls.max * 0.6 ? 1 : 0, !G.patched && s.feat ? 1 : 0]; R.now = got; got.forEach(function (q, i) { if (q && !m[i]) { m[i] = 1; R.got.push(i); } }); if (s.storm && !G.patched && s.storm > (sv.st[id] || 0)) { sv.st[id] = s.storm; R.storm = s.storm; } }
    var now = G.medals(); R.unlock = []; Object.keys(JR.CARTS).forEach(function (k) { if (JR.CARTS[k].at > had && JR.CARTS[k].at <= now) R.unlock.push('New jar: ' + JR.CARTS[k].name); }); Object.keys(JR.PERKS).forEach(function (k) { if (JR.PERKS[k].at > had && JR.PERKS[k].at <= now) R.unlock.push('New pick: ' + JR.PERKS[k].name); }); R.next = won && s.mode === 'story' && s.place < 4 && !s.storm ? s.place + 1 : null;
    R.retry = !won && s.mode === 'story' && !s.storm && sv.run && sv.run.wave > 0 ? sv.run : null; if (!R.retry) sv.run = null; G.write(); G.state = 'end'; G.ui.focus = null;
  };

  // ---- input
  G.onDown = function (id, x, y, type, btn) { G.touch = type !== 'mouse'; G.audio.wake(); if (G.ui.down(id, x, y)) return; if (G.state === 'play') { if (type === 'mouse') { if (btn === 2) { G.cycle(1); return; } G.sim.drop(); return; } G.ptr[id] = { x: x, y: y, sx: x, sy: y, t: G.t, to: G.to, mv: 0 }; } };
  G.onMove = function (id, x, y, type) { G.ui.move(id, x, y); if (type === 'mouse') { G.touch = false; G.keyed = 0; if (G.state === 'play') G.to = G.V.unprojectX(x); return; } var p = G.ptr[id]; if (!p || G.state !== 'play') return; p.mv = Math.max(p.mv, abs(x - p.sx) + abs(y - p.sy)); var u = G.V.unprojectX(x) - G.V.unprojectX(p.x); p.x = x; if (p.mv > 5) G.to = clamp(G.to + u * 1.35, -8.6, 8.6); };
  G.onUp = function (id, x, y) { var c = G.ui.up(id, x, y); if (c) G.audio.play({ k: 'tap' }); var p = G.ptr[id]; delete G.ptr[id]; if (p && G.state === 'play' && p.mv < 12 && G.t - p.t < 0.28) G.sim.drop(); };
  G.cycle = function (d) { var s = G.sim, n = s.rack.length; if (n) s.sel = (s.sel + d + n) % n; };
  G.onKey = function (e, dn) {
    var c = e.code; if (dn && !e.repeat) G.audio.wake(); if (/^(Arrow|Space|Tab)/.test(c) && e.preventDefault) e.preventDefault(); if (!dn) { G.keys[c] = 0; return; } if (e.metaKey || e.ctrlKey || e.altKey) return; G.keys[c] = 1; if (e.repeat && G.state === 'play') return;
    if (c === 'KeyM') { G.setSnd(!G.save.snd); return; } if (c === 'Escape' || c === 'KeyP') { if (G.state === 'play') G.pause(); else if (G.state === 'pause') G.state = 'play'; else if (G.state === 'guide') G.state = G.back || 'home'; else if (G.state === 'map') G.go('home'); return; }
    if (G.state === 'play') { G.touch = false; var s = G.sim, n = /^Digit([1-9])$/.exec(c); if (n) s.drop(+n[1] - 1); else if (c === 'Space' || c === 'KeyS' || c === 'ArrowDown' || c === 'Enter') s.drop(); else if (c === 'KeyC' || c === 'KeyW' || c === 'ArrowUp') s.cork(); else if (c === 'KeyQ') G.cycle(-1); else if (c === 'KeyE') G.cycle(1); return; }
    var d = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] }[c]; if (d) G.ui.nav(d[0], d[1]); if (c === 'Enter' || c === 'Space') { G.ui.press(); G.audio.play({ k: 'tap' }); }
  };
  G.setSnd = function (v) { G.save.snd = v ? 1 : 0; G.audio.setOn(!!v); G.write(); }; G.setMus = function (v) { G.save.mus = v ? 1 : 0; G.audio.setMusic(!!v); G.write(); };

  // ---- the loop
  G.frame = function (dt, draw) {
    dt = Math.min(dt, 0.1); G.t += dt; var s = G.sim, V = G.V, st = G.state, run = st === 'play' || s.demo && st !== 'end', ts = 1; if (V.slow > 0) { V.slow -= dt; ts = 0.28; } if (G.hush && st === 'play') ts *= 0.5;
    if (run && s.phase === 'wave') { G.acc += dt * ts; var n = 0; while (G.acc >= 1 / 60 && n++ < 5) { G.acc -= 1 / 60; var inp; if (s.demo) inp = G.bot.step(1 / 60); else { var L = G.keys.ArrowLeft || G.keys.KeyA, Rr = G.keys.ArrowRight || G.keys.KeyD; if (L || Rr) { inp = { dir: (Rr ? 1 : 0) - (L ? 1 : 0) }; G.to = s.cart.x; G.keyed = 1; } else if (G.keyed) { G.keyed = 0; inp = { dir: 0 }; G.to = s.cart.x + s.cart.v * 0.03; } else inp = { to: G.to }; } s.step(1 / 60, inp); G.events(s.drain(), s); if (s.phase !== 'wave') break; } if (n > 4) G.acc = 0; }
    else if (st === 'yard' || st === 'play') G.events(s.drain(), s);
    if (s.demo && s.phase !== 'wave') { G.demoT = (G.demoT || 0) + dt; if (G.demoT > 1.2) { G.demoT = 0; G.demo(); } }
    if (st === 'play' && s.phase !== 'wave' && !s.demo) { G.endT -= dt; if (G.endT <= 0) { if (s.phase === 'clear') { G.state = 'yard'; G.ui.focus = null; G.save.run = s.pack(); G.save.run.patched = G.patched; G.write(); } else G.finish(); } }
    var menu = st === 'home' || st === 'map' || (st === 'guide' && s.demo); V.menuK += ((menu ? 1 : 0) - V.menuK) * Math.min(1, dt * (menu ? 2.2 : 4)); if (!menu && V.menuK < 0.004) V.menuK = 0; var heat = clamp(s.foes.length / 9, 0, 1); G.heat = (G.heat || 0) + (heat - (G.heat || 0)) * Math.min(1, dt * 0.8); if (G.audio.ctx) { G.audio.band(G.heat, !!s.boss && !s.demo, st !== 'play'); G.audio.weather(st === 'play' ? (s.surge > 0 ? 1.8 : 1) : 0.3, s.wind); }
    if (draw === false) { V.bits.step(dt); return; } var dark = st === 'yard' || st === 'end' ? 0.6 : st === 'pause' || st === 'guide' ? 0.62 : st === 'map' ? 0.6 : 0; G.dark = (G.dark || 0) + (dark - (G.dark || 0)) * Math.min(1, dt * 8);
    V.frame(st === 'pause' || st === 'guide' && !s.demo ? 0.0001 : dt * ts, s, { aim: st === 'play', calm: !!G.save.calm, dark: G.dark * 0.4 }); G.draw(dt);
  };
  G.draw = function (dt) { var c = G.c, k = G.hud.width / G.w; c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, G.w, G.h); if (G.dark > 0.01) { c.fillStyle = 'rgba(16,6,32,' + (G.dark * 0.95).toFixed(3) + ')'; c.fillRect(0, 0, G.w, G.h); } G.ui.begin(G.w, G.h, G.t); G.screens[G.state](dt); G.ui.end(); if (G.note && (G.note.t -= dt) <= 0) G.note = null; };
  JR.G0 = G;
})();
