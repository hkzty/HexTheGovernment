// Every way to drive: keys, touch pedals and wheel, tilt, controllers and steering wheels. Turns them all into one
// set of numbers for physics.js. Also draws the touch controls, and holds the options for all of it.
(function () {
  'use strict';
  var HS = window.HS, G = HS.G, M = HS.map, K = HS.INK, clamp = HS.clamp, wrap = HS.wrap, hyp = Math.hypot, abs = Math.abs;
  var OPT = HS.OPT = { auto: 0, mode: 0, man: 0, self: 90, steerBy: 0, sens: 100, clutch: 1, dz: 10, curve: 15, tdz: 5, dmg: 1, rumble: 1, wheel: 0, turn: 900, bind: {}, lay: { p: {}, l: {} } };
  G.sim = function () { return G.S.opt.mode === 1; };
  // Saves from before the pedals keep everything they had. Only the new controls are switched on
  G.fixOpt = function (S, old) { for (var k in OPT) if (S.opt[k] == null || old && k === 'auto') S.opt[k] = typeof OPT[k] === 'object' ? JSON.parse(JSON.stringify(OPT[k])) : OPT[k]; };

  /* ---- keys ---- */
  var CODE = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'g', KeyW: 'g', ArrowDown: 'b', KeyS: 'b', Space: 'h', ShiftLeft: 'n', ShiftRight: 'n', KeyN: 'n', KeyF: 'c', KeyX: 'c', KeyE: 'u', KeyQ: 'd' };
  G.onKey = function (e, down) {
    var c = CODE[e.code]; if (down) G.audio.wake(); if (G.grab && down) { if (e.code === 'Escape') G.grab = null; return; }
    if (G.state === 'run') {
      if (c) { if (down && !G.keys[c] && (c === 'u' || c === 'd')) G.shiftAsk = c === 'u' ? 1 : -1; G.keys[c] = down ? 1 : 0; G.touch = false; e.preventDefault(); return; } if (!down) return;
      if (e.code === 'Escape' || e.code === 'KeyP') G.pause(); else if (e.code === 'KeyR') G.recover(); else if (e.code === 'KeyM') G.openMap(); else if (e.code === 'KeyC') { G.S.opt.cam = (G.S.opt.cam + 1) % 3; G.save(); } else if (e.code === 'KeyH') G.audio.play('horn'); else if (e.code === 'Enter' && G.near) G.start(G.near); return;
    }
    if (c && !down) G.keys[c] = 0; if (!down) return; var d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1] }[e.code]; if (d) { G.ui.nav(d[0], d[1]); G.audio.play('ui'); e.preventDefault(); } else if (e.code === 'Enter' || e.code === 'Space') { G.ui.press(); e.preventDefault(); } else if (e.code === 'Escape') G.back();
  };

  /* ---- controllers. A binding is a button, or an axis from its rest value to its end ---- */
  HS.ACTS = [['steer', 'Steer right'], ['gas', 'Gas'], ['brk', 'Brake'], ['hb', 'Handbrake'], ['cl', 'Clutch'], ['nos', 'Nitrous'], ['up', 'Gear up'], ['down', 'Gear down'], ['reset', 'Reset'], ['cam', 'Camera'], ['go', 'Start event'], ['map', 'Map'], ['pause', 'Pause']];
  var STD = { steer: { a: 0, f: 0, t: 1 }, gas: { b: 7 }, brk: { b: 6 }, hb: { b: 0 }, cl: { b: 2 }, nos: { b: 1 }, up: { b: 5 }, down: { b: 4 }, reset: { b: 3 }, cam: { b: 8 }, go: { b: 15 }, map: { b: 12 }, pause: { b: 9 } };
  var NAMES = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'Back', 'Start', 'Left stick', 'Right stick', 'D-pad up', 'D-pad down', 'D-pad left', 'D-pad right', 'Home'];
  G.padLook = function () { // the controller in use, or why there is none
    var l, i; try { if (!navigator.getGamepads) { G.padWhy = 'This browser has no controller support'; return null; } var P = document.permissionsPolicy || document.featurePolicy; if (P && P.allowsFeature && P.features && P.features().indexOf('gamepad') >= 0 && !P.allowsFeature('gamepad')) { G.padWhy = 'This page is not allowed to use controllers here'; return null; } l = navigator.getGamepads() || []; } catch (e) { G.padWhy = 'This page is not allowed to use controllers here'; return null; }
    for (i = 0; i < l.length; i++) if (l[i] && l[i].connected !== false && (l[i].axes.length || l[i].buttons.length)) { G.padWhy = ''; if (G.padId !== l[i].id) { G.padId = l[i].id; if (G.state !== 'boot') G.toast('Controller connected', l[i].mapping === 'standard' ? G.sim() ? '' : 'For the real thing, pick Sim handling' : 'Set its buttons in Options', K.green, 3); } return l[i]; } G.padWhy = 'None found. Press any button on it'; G.padId = null; return null;
  };
  var bindOf = G.bindOf = function (k, gp) { var b = G.S.opt.bind[k]; return b || (!gp || gp.mapping === 'standard' || k === 'steer' ? STD[k] : null); };
  G.bindName = function (k, gp) { var b = bindOf(k, gp); if (!b || b.b == null && b.a == null) return 'Not set'; if (b.b != null) return !gp || gp.mapping === 'standard' ? NAMES[b.b] || 'Button ' + b.b : 'Button ' + b.b; return k === 'steer' && b.a === 0 ? 'Left stick' : 'Axis ' + b.a + (b.t < b.f ? ' -' : ' +'); };
  function val(gp, b) { if (!b || b.b == null && b.a == null) return 0; if (b.b != null) { var q = gp.buttons[b.b]; return q ? Math.max(q.value || 0, q.pressed ? 1 : 0) && (q.value || 1) : 0; } var x = gp.axes[b.a]; return x == null ? 0 : (x - b.f) / (b.t - b.f); }
  // Waiting for a press on the controls screen: whatever moves furthest from where it was resting gets the job
  function grab(gp) {
    var g = G.grab, i; if (!g.rest) { g.was = bindOf(g.k, gp); g.rest = gp.axes.slice ? gp.axes.slice() : Array.prototype.slice.call(gp.axes); g.t = 0; g.up = false; return; } g.t++; var any = false; for (i = 0; i < gp.buttons.length; i++) if (gp.buttons[i].pressed || gp.buttons[i].value > .5) { any = true; if (g.up && g.k !== 'steer') { G.S.opt.bind[g.k] = { b: i }; done(); return; } } if (!any) g.up = true; if (!g.up) return;
    for (i = 0; i < gp.axes.length; i++) { var d = gp.axes[i] - g.rest[i]; if (abs(d) > .6) { G.S.opt.bind[g.k] = g.k === 'steer' ? { a: i, f: 0, t: d > 0 ? 1 : -1 } : { a: i, f: abs(g.rest[i]) > .8 ? Math.sign(g.rest[i]) : 0, t: d > 0 ? 1 : -1 }; done(); return; } }
    // One button, one job. Whatever had it takes the one this job is giving up
    function done() { var nw = G.S.opt.bind[g.k], old = g.was; HS.ACTS.forEach(function (a) { var k = a[0], b = k === g.k ? null : bindOf(k, gp); if (b && (b.b != null ? b.b === nw.b : b.a === nw.a && nw.b == null && (b.t < b.f) === (nw.t < nw.f))) { G.S.opt.bind[k] = old && k !== 'steer' && g.k !== 'steer' ? old : {}; G.toast(a[1] + ' moved', 'Now ' + G.bindName(k, gp), K.hex, 3); } }); G.grab = null; G.gb = null; G.padWait = 20; G.audio.play('buy'); G.save(); }
  }
  G.rumble = function (strong, weak, ms) { var gp = G.gp; if (!gp || !G.S.opt.rumble) return; try { var v = gp.vibrationActuator; if (v && v.playEffect) { var p = v.playEffect('dual-rumble', { duration: ms, strongMagnitude: clamp(strong, 0, 1), weakMagnitude: clamp(weak, 0, 1) }); if (p && p.catch) p.catch(function () { }); } else if (gp.hapticActuators && gp.hapticActuators[0] && gp.hapticActuators[0].pulse) gp.hapticActuators[0].pulse(clamp(Math.max(strong, weak), 0, 1), ms); } catch (e) { } };
  function feel(dt, c) { // what the hands get back: tyres letting go, the limiter, grass, hits
    G.rumT = (G.rumT || 0) - dt; G.bump = Math.max(0, (G.bump || 0) - dt * 4); if (G.rumT > 0) return; G.rumT = .07; var front = clamp((Math.max(c.q[0], c.q[1]) - .85) * .7, 0, .45), rear = c.slip * .22, lim = c.rpm > c.S.red - 60 ? .3 : 0, dirt = c.sr && c.sf ? 0 : clamp(c.speed / 20, 0, .55), s = G.bump + dirt * .6 + rear * .5, w = Math.max(front * clamp(c.speed / 10, 0, 1), lim, rear, dirt); if (s > .03 || w > .03) G.rumble(s, w, 100);
  }

  /* ---- tilt ---- */
  var tilt = G.tilt = { on: false, a: 0, a0: null, got: 0, why: '' };
  function lean(e) { var g = e.accelerationIncludingGravity; if (!g || g.x == null) return; tilt.got = G.t; var a = Math.atan2(g.x, g.y); if (hyp(g.x, g.y) < 2.2) return; tilt.a += wrap(a - tilt.a) * .35; if (tilt.a0 == null) { tilt.a = a; tilt.a0 = a; } }
  G.tiltOn = function (yes) { // must be called from a tap
    var fail = function (s) { tilt.why = s; tilt.on = false; window.removeEventListener('devicemotion', lean); if (G.S.opt.steerBy === 2) G.S.opt.steerBy = tilt.was || 0; G.tiltNo = true; G.save(); G.toast('Tilt is not available here', s, K.red, 4); };
    var go = function () { tilt.a0 = null; tilt.got = 0; tilt.on = true; window.addEventListener('devicemotion', lean); setTimeout(function () { if (tilt.on && !tilt.got) fail('Try the page in Safari or Chrome. The Claude app blocks it'); else if (tilt.on) G.toast('Tilt steering on', 'Hold the phone how you like. That is straight ahead', K.green, 3); }, 1600); };
    if (!yes) { tilt.on = false; window.removeEventListener('devicemotion', lean); return; } if (!window.DeviceMotionEvent) return fail('This device has no motion sensor');
    var ask = function () { var q = window.DeviceMotionEvent.requestPermission; if (q) q.call(window.DeviceMotionEvent).then(function (r) { if (r === 'granted') go(); else fail('The phone said no'); }, function () { fail('Try the page in Safari. The Claude app blocks it'); }); else go(); };
    try { if (window.claude && window.claude.use) window.claude.use('permissions').then(function (p) { return p && p.request ? p.request(['motion']) : null; }).then(ask, ask); else ask(); } catch (e) { ask(); }
  };
  // Next steering choice. A tilt that was just refused is stepped over once, so Slide is never out of reach
  G.steerPick = function (v) { var o = G.S.opt; if (v === 2 && G.tiltNo) { v = 0; G.tiltNo = false; } if (v === 2) tilt.was = o.steerBy === 2 ? 0 : o.steerBy; o.steerBy = v; G.tiltOn(v === 2); G.save(); };
  G.tiltZero = function () { tilt.a0 = null; };

  /* ---- where the touch controls sit. Each one can be moved and resized, upright and sideways apart ---- */
  var LABEL = { gas: 'GAS', brk: 'BRAKE', hb: 'DRIFT', cl: 'CLUTCH', nos: 'N2O', up: '+', down: '\u2212', wheel: '' }, COL = { gas: K.green, brk: K.red, hb: K.hex, cl: K.gold, nos: K.cyan, up: K.bone, down: K.bone, wheel: K.bone };
  var P = G.P = {}; G.layPads = function (all) {
    var w = G.w, h = G.h, s = G.safe, port = w < h, o = G.S.opt, u = clamp(Math.min(w, h) / 375, .82, 1.25), b = h - s[2] - (port ? 30 : 12) * u, r = w - s[1] - 12 * u, l = s[3] + 12 * u, k, L = o.lay[port ? 'p' : 'l'], D = 50 * u, S = 35 * u; for (k in P) delete P[k];
    var ped = function (k, x, y, pw, ph) { P[k] = { k: k, x: x, y: y, w: pw, h: ph, ped: 1 }; }, hex = function (k, x, y, q) { P[k] = { k: k, x: x, y: y, w: q * 2, h: q * 2 }; };
    if (o.auto) { hex('hb', r - D, b - D, D); hex('brk', r - D * 2 - S - 12 * u, b - S, S); if (o.clutch) hex('cl', r - D * 2 - S - 8 * u, b - S * 3 - 12 * u, 27 * u); if (G.car.S.nos || all) hex('nos', r - S - 4 * u, b - D * 2 - S - 12 * u, S); }
    else { var gw = 74 * u, gh = (port ? 150 : 158) * u, bw = 68 * u, bh = (port ? 112 : 112) * u; ped('gas', r - gw / 2, b - gh / 2, gw, gh); ped('brk', r - gw - 12 * u - bw / 2, b - bh / 2, bw, bh); hex('hb', r - gw - 12 * u - bw / 2 - 2 * u, b - bh - 50 * u, 39 * u); if (o.clutch) hex('cl', r - gw - bw - 24 * u - 29 * u, b - 30 * u, 28 * u); if (G.car.S.nos || all) hex('nos', r - gw / 2, b - gh - 40 * u, 28 * u); }
    if (o.man) { hex('up', l + 30 * u, b - (port ? 146 : 176) * u, 26 * u); hex('down', l + 92 * u, b - (port ? 146 : 176) * u, 26 * u); } if (o.steerBy === 1) { var wr = (port ? 59 : 74) * u; hex('wheel', l + wr, b - wr, wr); }
    for (k in P) { var q = L[k], p = P[k]; if (q) { p.x = q[0] * w; p.y = q[1] * h; p.w *= q[2]; p.h *= q[2]; p.s = q[2]; } else p.s = 1; p.x = clamp(p.x, p.w * .4, w - p.w * .4); p.y = clamp(p.y, p.h * .4, h - p.h * .4); } return P;
  };
  G.padAt = function (x, y, not) { var best = null, bd = 1e9; for (var k in P) { if (k === not) continue; var p = P[k], d = p.ped ? Math.max(abs(x - p.x) - p.w / 2, abs(y - p.y) - p.h / 2) : hyp(x - p.x, y - p.y) - p.w / 2; if (d < 15 && d < bd) { bd = d; best = k; } } return best; };
  // Pedals read how far up the finger is: the foot of the pedal is a light press, the top third is flat to the floor
  function press(k, y) { var p = P[k]; return p && p.ped ? clamp(.18 + (p.y + p.h / 2 - y) / p.h * 1.25, .18, 1) : 1; }
  function hexa(c, x, y, r, fill, line, w) { c.beginPath(); for (var i = 0; i < 6; i++) { var a = i / 6 * 6.28318 + .5236; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); } c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } if (line) { c.strokeStyle = line; c.lineWidth = w || 2; c.stroke(); } }
  G.drawPads = function (edit) {
    var c = G.c2, U = G.ui, k, o = G.S.opt; G.layPads(edit);
    for (k in P) {
      var p = P[k], v = +G.pads[k] || 0, on = v > 0, col = COL[k], r = p.w / 2; if (k === 'wheel') { wheel(c, p, edit); continue; } c.globalAlpha = on || edit ? .95 : .74;
      if (p.ped) { var x0 = p.x - p.w / 2, y0 = p.y - p.h / 2, i; U.box(x0, y0, p.w, p.h, 12, 'rgba(14,7,24,.58)', col, 2.5); if (on) { c.save(); c.beginPath(); c.rect(x0, y0 + p.h * (1 - v), p.w, p.h * v); c.clip(); U.box(x0, y0, p.w, p.h, 12, col); c.restore(); } c.fillStyle = on ? 'rgba(14,7,24,.35)' : 'rgba(245,239,255,.16)'; for (i = 1; i < 6; i++) c.fillRect(x0 + p.w * .2, y0 + p.h * i / 6 - 1.5, p.w * .6, 3); U.text(LABEL[k], p.x, p.y + p.h / 2 - 18 * p.s, 17 * p.s, { al: 'center', w: 700, col: on && v > .25 ? K.ink : K.bone }); }
      else { hexa(c, p.x, p.y, r * 1.06, on ? col : 'rgba(14,7,24,.55)', col, 2.5); if (k === 'nos' && !edit) { c.save(); c.globalAlpha = .5; c.beginPath(); c.rect(p.x - r * 1.1, p.y + r - r * 2 * G.car.tank, r * 2.2, r * 2.2); c.clip(); hexa(c, p.x, p.y, r * .96, K.cyan); c.restore(); } if (k === 'hb' && !edit && !G.S.seen.drift && G.state === 'run') { var q = (G.t * 1.3) % 1; c.globalAlpha = 1 - q; hexa(c, p.x, p.y, r * (1.1 + q * .7), null, K.bone, 3); } c.globalAlpha = 1; U.text(LABEL[k], p.x, p.y + 1, k === 'up' || k === 'down' ? r * 1.1 : r * .46, { al: 'center', w: 700, col: on ? K.ink : K.bone }); }
      c.globalAlpha = 1;
    }
    if (edit || o.steerBy) return; var S = G.pads;
    if (S.steer != null) { var x = S.sx, y = S.sy; c.globalAlpha = .5; U.box(x - 64, y - 5, 128, 10, 5, 'rgba(14,7,24,.6)', K.edge, 1.5); c.globalAlpha = .95; hexa(c, x + S.steer, y, 21, K.bone); c.globalAlpha = 1; }
    else if (!G.S.seen.steer) { var bx = G.safe[3] + 86, by = G.h - G.safe[2] - (G.w < G.h ? 84 : 62), oo = Math.sin(G.t * 3) * 30; c.globalAlpha = .75; U.box(bx - 60, by - 5, 120, 10, 5, 'rgba(14,7,24,.6)', K.edge, 1.5); hexa(c, bx + oo, by, 21, 'rgba(245,239,255,.6)'); c.globalAlpha = 1; U.text('Slide to steer', bx, by + 34, 15, { al: 'center', col: K.dim }); } if (abs(S.steer || 0) > 30) G.S.seen.steer = 1;
  };
  function wheel(c, p, edit) { // turns with your thumb, and by itself when the tyres pull it round
    var r = p.w / 2, a = edit ? 0 : G.pads.steer != null ? G.pads.wa : clamp(G.car.delta / G.car.S.steer, -1, 1) * 1.9; c.save(); c.translate(p.x, p.y); c.rotate(a); c.globalAlpha = G.pads.steer != null || edit ? .95 : .7; c.lineWidth = r * .17; c.strokeStyle = '#1a1026'; c.beginPath(); c.arc(0, 0, r * .9, 0, 7); c.stroke(); c.lineWidth = 2; c.strokeStyle = K.hex; c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke(); c.beginPath(); c.arc(0, 0, r * .8, 0, 7); c.stroke(); c.fillStyle = '#1a1026'; [0, 2.35, -2.35].forEach(function (q) { c.save(); c.rotate(q); c.fillRect(-r * .09, -r * .86, r * .18, r * .7); c.restore(); }); c.fillStyle = K.gold; c.fillRect(-r * .07, -r, r * .14, r * .2); hexa(c, 0, 0, r * .24, '#1a1026', K.hex, 2); c.restore(); c.globalAlpha = 1;
  }

  /* ---- fingers and the mouse ---- */
  G.onDown = function (id, x, y, type) {
    G.audio.wake(); if (type === 'touch') G.touch = true; else if (G.state !== 'run') G.touch = false; if (G.state === 'layout') return layDown(id, x, y);
    if (G.state === 'run') {
      var b = G.touch ? G.padAt(x, y) : null; if (b === 'wheel') { G.ptr[id] = 'wheel'; G.pads.wa = 0; G.pads.w0 = Math.atan2(x - P.wheel.x, P.wheel.y - y); G.pads.steer = 0; return; } if (b) { G.ptr[id] = { p: b }; G.pads[b] = press(b, y); if (b === 'up') G.shiftAsk = 1; if (b === 'down') G.shiftAsk = -1; if (G.haptic) G.haptic(8); return; }
      if (G.ui.down(id, x, y) && G.ui.ptr[id] && G.ui.ptr[id].id) return; if (G.touch && !G.S.opt.steerBy && x < G.w * .52) { G.ptr[id] = 'steer'; G.pads.sx = x; G.pads.sy = y; G.pads.steer = 0; } return;
    }
    if (!G.ui.down(id, x, y) && (G.state === 'garage' || G.state === 'home')) { G.ptr[id] = 'orbit'; G.ox = x; }
  };
  G.onMove = function (id, x, y) {
    if (G.state === 'layout') return layMove(id, x, y); var p = G.ptr[id];
    if (p === 'steer') { var d = x - G.pads.sx, m = 62; if (d > m) { G.pads.sx = x - m; d = m; } if (d < -m) { G.pads.sx = x + m; d = -m; } G.pads.steer = abs(d) < 4 ? 0 : d; }
    else if (p === 'wheel') { var a = Math.atan2(x - P.wheel.x, P.wheel.y - y); G.pads.wa = clamp(G.pads.wa + wrap(a - G.pads.w0), -1.9, 1.9); G.pads.w0 = a; G.pads.steer = G.pads.wa / 1.9 * 62; }
    else if (p === 'orbit') { G.orbit -= (x - G.ox) * .009; G.ox = x; G.spinT = 3; }
    else if (p && p.p) { // slide off the gas onto another button and the gas stays down with it
      var b = G.padAt(x, y); if (b === p.p) { G.pads[b] = press(b, y); if (p.q) { G.pads[p.q] = 0; p.q = null; } } else if (b && b !== 'wheel' && b !== p.q) { if (p.q) G.pads[p.q] = 0; if (p.p === 'gas' && b !== 'brk') { p.q = b; G.pads.gas = 1; G.pads[b] = press(b, y); } else { G.pads[p.p] = 0; p.p = b; p.q = null; G.pads[b] = press(b, y); } } else if (P[p.p] && P[p.p].ped && !p.q) G.pads[p.p] = press(p.p, y);
    } else G.ui.move(id, x, y);
  };
  G.onUp = function (id, x, y) { if (G.state === 'layout') return layUp(id, x, y); var p = G.ptr[id]; delete G.ptr[id]; if (p === 'steer' || p === 'wheel') G.pads.steer = null; else if (p && p.p) { G.pads[p.p] = 0; if (p.q) G.pads[p.q] = 0; } else if (!p) { if (G.ui.up(id, x, y)) G.audio.play('ui'); } };

  /* ---- moving the buttons about ---- */
  function keep(k) { var p = P[k], L = G.S.opt.lay[G.w < G.h ? 'p' : 'l']; L[k] = [p.x / G.w, p.y / G.h, p.s]; }
  G.sizeSel = function (d) { var k = G.laySel, p = P[k]; if (!p) return; p.s = clamp(p.s * d, .6, 1.8); keep(k); G.layPads(true); };
  function layDown(id, x, y) { if (G.ui.down(id, x, y) && G.ui.ptr[id] && G.ui.ptr[id].id) return; var b = G.padAt(x, y); if (G.pinch && Object.keys(G.ptr).length === 1) { G.ptr[id] = { two: 1, x: x, y: y }; return; } if (b) { G.laySel = b; G.ptr[id] = { lay: b, dx: P[b].x - x, dy: P[b].y - y, x: x, y: y }; G.pinch = 1; } }
  function layMove(id, x, y) { var p = G.ptr[id], k, o = null; if (!p) return G.ui.move(id, x, y); var ox = p.x, oy = p.y; p.x = x; p.y = y; for (k in G.ptr) if (+k !== +id && G.ptr[k].x != null) o = G.ptr[k]; if (o) { var a = hyp(ox - o.x, oy - o.y), b = hyp(x - o.x, y - o.y); if (a > 8) G.sizeSel(b / a); return; } if (p.lay && P[p.lay]) { P[p.lay].x = clamp(x + p.dx, 20, G.w - 20); P[p.lay].y = clamp(y + p.dy, 20, G.h - 20); keep(p.lay); } }
  function layUp(id, x, y) { var p = G.ptr[id]; delete G.ptr[id]; if (!p) { if (G.ui.up(id, x, y)) G.audio.play('ui'); } if (!Object.keys(G.ptr).length) { G.pinch = 0; G.save(); } }

  /* ---- all of it into one set of numbers ---- */
  var ease = function (v, to, up, dn) { return v + clamp(to - v, -dn, up); };
  G.input = function (dt) {
    var k = G.keys, p = G.pads, o = G.S.opt, sim = o.mode === 1, inp = { steer: 0, thr: 0, brk: 0, hb: 0, cl: 0, nos: false }, raw = (k.r ? 1 : 0) - (k.l ? 1 : 0), an = null, sn = o.sens / 100, c = G.car; c.sim = sim; c.self = sim ? o.self / 100 : 1; c.tidy = !!(G.ev && (G.ev.type === 'sprint' || G.ev.type === 'duel')); c.manual = !!o.man; c.wheel = false; c.rain = G.fx ? G.fx.rain.value : 0;
    if (p.steer != null) { an = clamp(p.steer / 52 * sn, -1, 1); an = Math.sign(an) * Math.pow(abs(an), 1.25); } else if (G.touch && o.steerBy === 2 && tilt.on && tilt.a0 != null) { an = clamp(-wrap(tilt.a - tilt.a0) / .55 * sn, -1, 1); if (abs(an) < .04) an = 0; }
    if (an != null) G.st += clamp(an - G.st, -dt * 14, dt * 14); else { var kr = dt * (raw === 0 || raw * G.st < 0 ? 12 : sim ? 5.5 : 7); var most = sim && abs(c.beta) < .14 ? .74 : 1; G.st += clamp(raw * most - G.st, -kr, kr); } // in Sim a key asks for just under full grip until the car is sliding
    // Keys press and lift like a foot rather than a switch
    G.kg = ease(G.kg || 0, k.g ? 1 : 0, dt * 6, dt * 9); G.kb = ease(G.kb || 0, k.b ? 1 : 0, dt * 5, dt * 12); inp.steer = G.st; inp.thr = Math.max(G.kg < .02 ? 0 : G.kg, +p.gas || 0); inp.brk = Math.max(G.kb < .02 ? 0 : G.kb, +p.brk || 0); inp.hb = Math.max(k.h ? 1 : 0, +p.hb || 0); inp.cl = Math.max(k.c ? 1 : 0, +p.cl || 0); inp.nos = !!(k.n || p.nos); if (G.touch && o.auto && !inp.brk && G.state === 'run') inp.thr = 1;
    var gp = G.gp = G.padLook(); if (gp) {
      if (G.grab) { grab(gp); return inp; } if (G.padWait > 0) { G.padWait--; return inp; }
      var dz = o.dz / 100, x = val(gp, bindOf('steer', gp)), ax = abs(x), tr = function (n) { var v = val(gp, bindOf(n, gp)), t = o.tdz / 100; return clamp((v - t) / (1 - t * 1.6), 0, 1); }, hit = function (n) { var d = typeof n === 'number' ? !!(gp.buttons[n] && gp.buttons[n].pressed) : val(gp, bindOf(n, gp)) > .5, w = G.gb && G.gb[n]; (G.gb = G.gb || {})[n] = d; return d && !w; };
      if (G.state === 'run') {
        if (o.wheel) { inp.steer = clamp(x * (o.turn / 540) , -1, 1); G.st = inp.steer; c.wheel = true; } else if (ax > dz) { x = Math.sign(x) * Math.pow((ax - dz) / (1 - dz), o.curve / 10); inp.steer = x * Math.min(1.0, sn); G.st = inp.steer; } else if (!raw && an == null) { inp.steer = G.st = ease(G.st, 0, dt * 14, dt * 14); }
        inp.thr = Math.max(inp.thr, tr('gas')); inp.brk = Math.max(inp.brk, tr('brk')); inp.hb = Math.max(inp.hb, tr('hb')); inp.cl = Math.max(inp.cl, tr('cl')); if (tr('nos') > .5) inp.nos = true; if (hit('up')) G.shiftAsk = 1; if (hit('down')) G.shiftAsk = -1; if (inp.thr > .1 || ax > .3) { G.touch = false; G.padUse = G.t; }
        if (hit('pause')) { G.pause(); G.padWait = 6; } else if (hit('reset')) G.recover(); else if (hit('cam')) { o.cam = (o.cam + 1) % 3; G.save(); } else if (hit('map')) { G.openMap(); G.padWait = 6; } else if (hit('go') && G.near) G.start(G.near); feel(dt, c);
      } else {
        var sx = gp.axes[0] || 0, sy = gp.axes[1] || 0, dir = abs(sx) > .6 ? [Math.sign(sx), 0] : abs(sy) > .6 ? [0, Math.sign(sy)] : null; G.navT = dir ? (G.navT || 0) - dt : 0; if (dir && G.navT <= 0) { G.ui.nav(dir[0], dir[1]); G.audio.play('ui'); G.navT = G.navOn ? .13 : .36; G.navOn = true; } if (!dir) G.navOn = false;
        if (hit(12)) G.ui.nav(0, -1); if (hit(13)) G.ui.nav(0, 1); if (hit(14)) G.ui.nav(-1, 0); if (hit(15)) G.ui.nav(1, 0); if (hit(0)) G.ui.press(); if (hit(1)) G.back(); if (hit(9) && G.state === 'pause') G.resume();
      }
    }
    if (G.shiftAsk) { if (o.man) inp[G.shiftAsk > 0 ? 'up' : 'down'] = 1; G.shiftAsk = 0; } return inp;
  };
  void M;
})();
