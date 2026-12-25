// The four big ones. Same shape: a few attacks you can read, then a moment where they are wide open.
(function (g) {
  var SP = g.SP, clamp = SP.clamp, hyp = Math.hypot, wrap = SP.wrap, B = SP.Boss = {};
  function land(s, e, dt) { if (e.st !== 'enter') return false; e.y = Math.max(0, e.y - (6 + e.t * 22) * dt); if (e.y <= 0) { s.emit('bossland', { x: e.x, z: e.z }); s.ring(e.x, e.z, { v: 8, max: 14, dmg: 10 }); s.set(e, 'go', { cd: 1.2 }); } return true; }
  // Half health: one change of pace, said out loud
  function phase(s, e) { var n = e.hp < e.max * .5 ? 1 : 0; if (n && !e.ph) { e.ph = 1; s.emit('phase', { id: e.id, x: e.x, y: e.y + e.s.headY, z: e.z }); } return n; }
  function adds(s, list, max) { var n = s.foes.length - 1; list.forEach(function (t) { if (n++ < max) { var f = s.spawnOne(t); f.minor = true; } }); }
  function next(s, e, list) { var i = e.last; while (i === e.last) i = s.rnd.pick(list); e.last = i; return i; }

  // Puffs himself up (that is your moment), then lets it all out
  B.speaker = function (s, e, dt, d, dx, dz, yaw) {
    if (land(s, e, dt)) return; var ph = phase(s, e), q = ph ? 1.25 : 1, i; e.lean = 0;
    switch (e.st) {
      case 'go': s.chase(e, dt, d > 6 ? e.s.speed * q : 0, true); s.face(e, yaw, 3, dt); if (e.cd <= 0) { var m = next(s, e, d < 5 ? ['rings', 'blow'] : ['blow', 'rings', 'order']); if (m === 'order' && s.foes.length > 3) m = 'rings'; s.set(e, m, { n: 0 }); s.emit('tell', { id: e.id, m: m }); } break;
      case 'blow': s.go(e, 0, 0, 0, dt, false); if (e.t < 1.7 / q) { e.puff = e.t / 1.7 * q; e.open = .1; s.face(e, yaw, 3, dt); } else { if (e.t > 1.7 / q + e.n * .16) { for (i = -2; i <= 2; i++) s.shoot(e, 'plane', 4, { v: 12, dmg: 9, r: .25, hp: 1, home: .15, ang: i * .17 + (e.n % 2 ? .085 : 0) }); s.emit('gust', { id: e.id }); e.n++; } e.puff = Math.max(0, 1 - (e.t - 1.7 / q) * 1.4); if (e.n > (ph ? 6 : 4)) s.set(e, 'go', { cd: 1.5 / q, puff: 0 }); } break;
      case 'rings': s.go(e, 0, 0, 0, dt, false); s.face(e, yaw, 2, dt); e.arm = 1; if (e.t > .8 + e.n * .78) { e.n++; s.ring(e.x, e.z, { v: 9.5, max: 22, dmg: 15, col: 1 }); s.emit('stomp', { x: e.x, z: e.z }); if (e.n >= (ph ? 4 : 3)) s.set(e, 'go', { cd: 1.3 / q }); } break;
      case 'order': s.go(e, 0, 0, 0, dt, false); e.arm = 1; if (e.t > .9) { adds(s, ph ? ['politician', 'politician', 'lawyer'] : ['politician', 'politician', 'politician'], 6); s.emit('order', { x: e.x, z: e.z }); s.set(e, 'go', { cd: 2 }); } break;
    }
  };

  // Up in the air until he dives; the dive leaves him stuck
  B.founder = function (s, e, dt, d, dx, dz, yaw) {
    var ph = phase(s, e), a = s.a, p = s.p; if (e.st === 'enter') { e.y = Math.max(e.s.fly, e.y - 6 * dt); if (e.t > 1.6) s.set(e, 'go', { cd: 1 }); return; }
    var fly = function (sp) { var out = d < 7 ? -1 : d > 11 ? 1 : 0; s.go(e, dz / d * e.side + dx / d * out, -dx / d * e.side + dz / d * out, sp, dt, false); s.face(e, yaw, 5, dt); e.y += (e.s.fly + Math.sin(s.t * 1.7) * .5 - e.y) * Math.min(1, dt * 2.5); if (s.rnd() < dt * .25) e.side *= -1; };
    switch (e.st) {
      case 'go': fly(e.s.speed * (ph ? 1.2 : 1)); if (e.cd <= 0) { var m = next(s, e, ['bolts', 'dive', 'beam', 'dive', 'drones']); if (m === 'drones' && s.foes.length > 3) m = 'dive'; s.set(e, m, { n: 0 }); s.emit('tell', { id: e.id, m: m }); } break;
      case 'bolts': fly(3); e.arm = 1; if (e.t > .5 + e.n * .13) { s.shoot(e, 'bolt', e.y + 1.2, { v: 18, dmg: 7, r: .16, err: .1, lead: (e.n % 3) * .4 }); if (++e.n > (ph ? 15 : 10)) s.set(e, 'go', { cd: 1 }); } break;
      case 'drones': fly(3); e.arm = 1; if (e.t > .7) { for (var i = 0; i < (ph ? 4 : 3); i++) s.make('drone', e.x, e.z, i * 2, { y: e.y, st: 'go', minor: true, kx: Math.cos(i * 2.1) * 9, kz: Math.sin(i * 2.1) * 9 }); s.set(e, 'go', { cd: 1.6 }); } break;
      case 'beam': fly(0); e.arm = 1; if (!e.n) { e.n = 1; var w = (ph ? 1.15 : .9) * (s.rnd() < .5 ? -1 : 1), st = yaw - w * 1.1; s.haz.push({ k: 'beam', x: e.x, z: e.z, y: e.y + 1.4, a: st, w: w, len: 30, t: 0, warm: .9, life: .9 + 2.2, dmg: 16, id: s.nid++, by: e.id }); s.emit('beam', { x: e.x, z: e.z }); } if (e.t > 3.2) s.set(e, 'go', { cd: 1.1 }); break;
      case 'dive': if (e.t < .85) { e.tx = p.x + p.vx * .25; e.tz = p.z + p.vz * .25; e.y += (6.5 - e.y) * Math.min(1, dt * 5); s.face(e, yaw, 9, dt); e.fromx = e.x; e.fromz = e.z; if (!e.n) { e.n = 1; } } else { if (e.n === 1) { e.n = 2; e.tx = clamp(e.tx, -a.hx + 2, a.hx - 2); e.tz = clamp(e.tz, -a.hz + 2, a.hz - 2); s.mark(e.tx, e.tz, 3.3, .55, 0); s.haz[s.haz.length - 1].soft = true; } var k = clamp((e.t - .85) / .55, 0, 1); e.x = SP.lerp(e.fromx, e.tx, k); e.z = SP.lerp(e.fromz, e.tz, k); e.y = 6.5 * (1 - k * k); if (k >= 1) { e.y = 0; s.blast(e.x, .2, e.z, 3.3, 26, false, { big: true }); if (ph) s.ring(e.x, e.z, { v: 9, max: 13, dmg: 14 }); s.set(e, 'stuck', { open: ph ? 2.3 : 2.9 }); s.emit('stuckboss', { id: e.id, x: e.x, z: e.z }); } } break;
      case 'stuck': e.vx = e.vz = 0; e.y = 0; if (e.open <= 0) s.set(e, 'go', { cd: 1 }); break;
    }
  };

  // A tank with a desk on it. Radiator at the back, wheels that hate corners
  B.general = function (s, e, dt, d, dx, dz, yaw) {
    var ph = phase(s, e), p = s.p, i; if (e.tur === undefined) e.tur = 0;
    if (e.st === 'enter') { if (e.t > 1.4) s.set(e, 'go', { cd: .6 }); return; }
    var aim = function (r) { var t = wrap(yaw - e.yaw), k = wrap(t - e.tur); e.tur = wrap(e.tur + clamp(k, -r * dt, r * dt)); return Math.abs(k); };
    switch (e.st) {
      case 'go': var f = s.flowDir(e.x, e.z), tx = d < 9 ? dz / d * e.side : f[0], tz = d < 9 ? -dx / d * e.side : f[1]; s.face(e, Math.atan2(tx, tz), ph ? 1.1 : .85, dt); s.go(e, Math.sin(e.yaw), Math.cos(e.yaw), e.s.speed, dt, false); if (hyp(e.vx, e.vz) < .7) { e.bump = (e.bump || 0) + dt; if (e.bump > .7) { e.side *= -1; e.bump = 0; } } else e.bump = 0; aim(2);
        if (e.cd <= 0) { var m = next(s, e, ['cannon', 'barrage', 'ram', 'mines']); s.set(e, m, { n: 0 }); s.emit('tell', { id: e.id, m: m }); } break;
      case 'cannon': s.go(e, 0, 0, 0, dt, false); aim(e.t < .75 + e.n * .75 ? 3 : 0); if (e.t > .95 + e.n * .75) { var y0 = e.yaw; e.yaw += e.tur; var b = s.shoot(e, 'shell', 2.5, { v: 24, dmg: 24, r: .3, lead: .5 }); b.blast = 2.5; e.yaw = y0; e.kick = 1; s.emit('cannon', { x: e.x, z: e.z }); if (++e.n >= (ph ? 4 : 3)) s.set(e, 'go', { cd: 2 }); } break;
      // Two thirds of the floor goes red. Find the clean third.
      case 'barrage': s.go(e, 0, 0, 0, dt, false); aim(1); e.arm = 1; if (e.t > .5 && e.n < (ph ? 3 : 2) && e.t > .5 + e.n * 1.5) { e.n++; var safe = s.rnd() * SP.TAU, seen = 0; for (i = 0; i < 40 && seen < 13; i++) { var c = s.rnd.pick(s.open), a = Math.atan2(c[0] - p.x, c[1] - p.z); if (Math.abs(wrap(a - safe)) < 1) continue; if (hyp(c[0] - p.x, c[1] - p.z) > 12) continue; seen++; s.mark(c[0], c[1], 2.5, 1.35, 22); } s.mark(p.x, p.z, 2.5, 1.35, 22); s.emit('orders', { x: e.x, z: e.z }); } if (e.t > 4.2) s.set(e, 'go', { cd: 1.4 }); break;
      case 'ram': if (e.t < .9) { s.go(e, -Math.sin(e.yaw), -Math.cos(e.yaw), 1, dt, false); s.face(e, yaw, 2.6, dt); } else { var ox = e.x, oz = e.z; s.go(e, Math.sin(e.yaw), Math.cos(e.yaw), 13, dt, false); s.face(e, yaw, .35, dt); if (!e.n && d < 3 && p.y < 2) { e.n = 1; if (s.hurtPlayer(28, e.x, e.z, 'general')) { p.vx += Math.sin(e.yaw) * 15; p.vz += Math.cos(e.yaw) * 15; p.vy = 6; } } if (e.t > 1.2 && hyp(e.x - ox, e.z - oz) < 5 * dt || e.t > 2.4) { s.set(e, 'dazed', { open: 2.4 }); s.emit('stuckboss', { id: e.id, x: e.x, z: e.z }); } } break;
      case 'dazed': s.go(e, 0, 0, 0, dt, false); if (e.open <= 0) s.set(e, 'go', { cd: 1 }); break;
      case 'mines': s.go(e, Math.sin(e.yaw), Math.cos(e.yaw), e.s.speed * 1.4, dt, false); s.face(e, Math.atan2(dz * e.side, -dx * e.side), 1.4, dt); aim(2); if (e.t > e.n * .4) { e.n++; s.haz.push({ k: 'mine', x: e.x - Math.sin(e.yaw) * 2.3, z: e.z - Math.cos(e.yaw) * 2.3, t: 0, dmg: 20, id: s.nid++ }); if (e.n > 5) { if (ph) adds(s, ['brass'], 4); s.set(e, 'go', { cd: 1 }); } } break;
    }
  };

  // Everything at once, slowly
  B.oldmoney = function (s, e, dt, d, dx, dz, yaw) {
    if (land(s, e, dt)) return; var ph = phase(s, e), p = s.p, i; if (!e.guards) e.guards = 0;
    if (e.hp < e.max * (.7 - .35 * e.guards) && e.guards < 2) { e.guards++; adds(s, e.guards > 1 ? ['lobbyist', 'lobbyist', 'lawyer'] : ['lobbyist', 'politician', 'politician'], 7); s.emit('order', { x: e.x, z: e.z }); }
    // His lobbyists cover him too
    e.guard = s.foes.some(function (f) { return f.type === 'lobbyist' && f.st !== 'in' && hyp(f.x - e.x, f.z - e.z) < 30; }) ? 1 : 0; s.foes.forEach(function (f) { if (f.type === 'lobbyist' && e.guard) { f.links = f.links || []; if (f.links.indexOf(e.id) < 0) f.links.push(e.id); } });
    switch (e.st) {
      case 'go': s.chase(e, dt, e.s.speed * (ph ? 1.4 : 1), true); s.face(e, yaw, 2.5, dt); if (e.cd <= 0) { var m = next(s, e, d < 6 ? ['stomp', 'vacuum', 'coins'] : ['bags', 'coins', 'vacuum', 'stomp']); s.set(e, m, { n: 0 }); s.emit('tell', { id: e.id, m: m }); } break;
      case 'stomp': s.go(e, 0, 0, 0, dt, false); e.arm = 1; if (e.t > .9 + e.n * .62) { s.ring(e.x, e.z, { v: 11, max: 26, dmg: 18 }); s.emit('stomp', { x: e.x, z: e.z, big: true }); if (d < 3.4) s.hurtPlayer(24, e.x, e.z, 'oldmoney'); if (++e.n >= (ph ? 4 : 2)) s.set(e, 'go', { cd: 1.4 }); } break;
      case 'coins': s.go(e, 0, 0, 0, dt, false); s.face(e, yaw, 1.2, dt); e.arm = 1; if (e.t > .7 + e.n * .1) { var sweep = Math.sin(e.n * .33) * .75; for (i = -1; i <= 1; i += 2) s.shoot(e, 'coin', 3.2, { v: 14, dmg: 8, r: .22, ang: sweep * i }); if (++e.n > (ph ? 30 : 20)) s.set(e, 'go', { cd: 1.2 }); } break;
      case 'bags': s.go(e, 0, 0, 0, dt, false); s.face(e, yaw, 3, dt); e.arm = 1; if (e.t > .7 + e.n * .3) { var a = s.rnd() * 6.3, r = e.n % 2 ? 4 : 0; s.lob(e, 'bag', 5.2, clamp(p.x + p.vx * .5 + Math.cos(a) * r, -s.a.hx + 1, s.a.hx - 1), clamp(p.z + p.vz * .5 + Math.sin(a) * r, -s.a.hz + 1, s.a.hz - 1), 1.25, { dmg: 22, blast: 2.9, hp: 1, mark: true }); if (++e.n >= (ph ? 8 : 5)) s.set(e, 'go', { cd: 1.4 }); } break;
      // Sucks the room towards him with his mouth wide open: shoot it, then dash clear
      case 'vacuum': s.go(e, 0, 0, 0, dt, false); s.face(e, yaw, 2, dt); if (e.t > .6 && e.t < 3.2) { e.open = .1; e.puff = 1; s.pull = { x: -dx / d * 5.2, z: -dz / d * 5.2 }; if (e.t > e.n * .1 + .6) { e.n++; s.emit('suck', { x: e.x, z: e.z }); } } if (e.t >= 3.2) { e.puff = 0; if (e.t > 3.45) { s.ring(e.x, e.z, { v: 15, max: 9, dmg: 24 }); s.emit('stomp', { x: e.x, z: e.z, big: true }); s.set(e, 'go', { cd: 1.6 }); } } break;
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
