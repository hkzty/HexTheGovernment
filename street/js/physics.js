// How a car drives. Plain numbers in and out, no drawing. HS.step is called 120 times a second and runs six small
// steps inside, so wheels, clutch and tyres stay stable whatever the frame rate is.
// Forward is (cos psi, sin psi); the side vector (-sin psi, cos psi) is the driver's right, and steer, slip and
// side force are positive that way. In a right-hand slide the nose points right of travel, so beta is negative.
//
// What is modelled: four tyres with slip angle and slip ratio curves sharing one grip circle, load sensitivity, camber,
// pressure and a stretch delay; body roll and pitch on springs and dampers, which is what moves the load about; an engine
// with its own flywheel, a clutch that can slip, a gearbox, a limited-slip diff between two rear wheels that turn
// separately, brakes that can lock, and front wheels that steer themselves into a slide when the hands let go.
// Sim is that and nothing else. Assisted is the same car with a driver's aid on top, in `aid` below.
(function () {
  'use strict';
  var HS = window.HS, M = HS.map, clamp = HS.clamp, lerp = HS.lerp, wrap = HS.wrap, hyp = Math.hypot, abs = Math.abs, sin = Math.sin, cos = Math.cos, atan = Math.atan, G = 9.81, SUB = 6;

  function torque(S, rpm) { var c = S.tq, i; if (rpm <= c[0][0]) return c[0][1] * clamp(rpm / c[0][0], 0, 1); for (i = 1; i < c.length; i++) if (rpm <= c[i][0]) return lerp(c[i - 1][1], c[i][1], (rpm - c[i - 1][0]) / (c[i][0] - c[i - 1][0])); return c[c.length - 1][1]; }
  // Share of peak grip at a given slip, where 1 is the slip that grips hardest. Rises fast, peaks, then settles at about 0.8.
  function curve(q) { var x = 1.35 * q; return sin(1.41 * atan(x + 1.64 * (x - atan(x)))); }
  HS.tyreCurve = curve;

  HS.newCar = function (S) {
    return { S: S, x: 0, z: 0, y: 0, psi: 0, vx: 0, vz: 0, r: 0, delta: 0, af: 0, ar: 0, ax: 0, ay: 0, da: 0, bt: 0, pb: 0, dbf: 0, hold: 0, dir: 0, boost: 0, tank: 1, nosOn: 0, gear: 1, rpm: 800, shiftT: 0, shifted: 0, rev: false, revT: 0,
      slip: 0, slipF: 0, spin: 0, wheelRot: 0, rearRot: 0, rd: 0, idx: 0, hit: 0, hx: 0, hz: 0, thr: 0, brk: 0, hb: false, cl: 0, beta: 0, speed: 0, sf: 1, sr: 1, wet: 0, sink: 0, road: '', gx: 0, gz: 0, st: 0,
      sim: false, self: 1, wheel: false, manual: false, rain: 0, ask: 0, roll: 0, rollV: 0, pitch: 0, pitchV: 0, we: 80, lim: 0, force: 0, stall: 0, tick: 0,
      om: [0, 0, 0, 0], ux: [0, 0, 0, 0], uy: [0, 0, 0, 0], fz: [0, 0, 0, 0], q: [0, 0, 0, 0], sw: [1, 1, 1, 1] };
  };
  HS.place = function (c, x, z, psi, v) {
    var k; for (k in { vx: 1, vz: 1, r: 1, delta: 1, af: 1, ar: 1, ax: 1, ay: 1, da: 1, bt: 1, pb: 1, dbf: 1, hold: 1, slip: 1, slipF: 1, shiftT: 1, sink: 1, wet: 1, hit: 1, st: 1, revT: 1, roll: 1, rollV: 1, pitch: 1, pitchV: 1, lim: 1, cl: 1 }) c[k] = 0;
    c.x = x; c.z = z; c.psi = psi; c.y = M.height(x, z); c.gear = 1; c.rev = false; c.rpm = c.S.idle; c.sf = c.sr = 1; v = v || 0; c.vx = cos(psi) * v; c.vz = sin(psi) * v; c.speed = v;
    while (c.gear < c.S.gears.length && v / c.S.rw * c.S.gears[c.gear - 1] * c.S.fd * 9.5493 > c.S.up * .8) c.gear++;
    c.rpm = Math.max(c.S.idle, v / c.S.rw * c.S.gears[c.gear - 1] * c.S.fd * 9.5493); c.we = c.rpm / 9.5493; for (k = 0; k < 4; k++) { c.om[k] = v / c.S.rw; c.ux[k] = c.uy[k] = c.q[k] = 0; c.sw[k] = 1; }
    var n = M.nearest(x, z); c.rd = n[0]; c.idx = n[1]; c.road = M.roads[n[0]].name;
  };

  // inp: steer -1..1, thr 0..1, brk 0..1, hb 0..1, cl 0..1 (clutch pedal), nos, park, up, down (gear changes)
  HS.step = function (car, inp, dt) {
    var S = car.S, L = S.a + S.b, c = cos(car.psi), s = sin(car.psi), vx = car.vx * c + car.vz * s, vy = -car.vx * s + car.vz * c, r = car.r, sim = car.sim;
    var spd = hyp(vx, vy), beta = spd > 2 ? Math.atan2(vy, abs(vx)) : 0, st = clamp(inp.steer, -1, 1), thr = clamp(inp.thr, 0, 1), brk = clamp(inp.brk, 0, 1), hb = clamp(+inp.hb || 0, 0, 1), cl = clamp(inp.cl || 0, 0, 1), i, n;

    // Reverse needs the brake held at a standstill for a moment, so stopping never selects it by accident
    car.revT = !car.rev && spd < .7 && brk > .2 && thr < .05 && !inp.park ? car.revT + dt : 0; if (car.revT > .35) { car.rev = true; car.revT = 0; }
    if (inp.park) { car.rev = false; } if (car.rev && (thr > .05 && brk < .05 || vx > 1)) car.rev = false;
    var gas = thr, stop = brk; if (car.rev) { gas = brk; stop = 0; }

    var E = aid(car, inp, st, gas, stop, hb, spd, vx, vy, beta, dt); gas = E.gas; stop = E.stop; var hb0 = hb; if (!sim) { car.hbT = hb > .3 ? (car.hbT || 0) + dt : 0; if (gas > .3) hb *= clamp(1.4 - car.hbT * 1.8, 0, 1); } // Assisted: hold it down with the gas on and it turns into a power slide

    // Gearbox. Automatic picks by road speed, not by a spinning wheel, and holds its gear while you are sideways
    if (car.shiftT > 0) car.shiftT -= dt; car.shifted = 0; var road = Math.max(0, vx) / S.rw * S.fd * 9.5493, side = abs(beta) > .2 && spd > 5, ng = S.gears.length;
    if (!car.rev && car.shiftT <= 0 && !inp.park) {
      var want = 0; if (car.manual) { want = inp.up ? 1 : inp.down ? -1 : 0; if (want < 0 && road * S.gears[Math.max(0, car.gear - 2)] > S.red * 1.05) want = 0; }
      else { var here = road * S.gears[car.gear - 1], below = car.gear > 1 ? road * S.gears[car.gear - 2] : 1e9; car.lim = car.rpm > S.up ? car.lim + dt : 0;
        if (here > S.up * (side ? 1.0 : .985) || car.lim > (side ? 1.6 : .45) && here > S.up * .62) { want = 1; if (here < S.up * .98) car.noDn = 1.4; } else if ((car.noDn = Math.max(0, (car.noDn || 0) - dt)) === 0 && below < S.up * (side ? .74 : thr > .7 ? .80 : .52)) want = -1; }
      if (want > 0 && car.gear < ng || want < 0 && car.gear > 1) { car.gear += want; car.shiftT = S.shift * (want < 0 ? .8 : 1); car.shifted = want; car.lim = 0; }
    }

    // Turbo, nitrous
    var rpm = car.we * 9.5493, bw = gas * clamp((rpm - 1700) / 1800, 0, 1); car.boost += (bw - car.boost) * Math.min(1, dt * (bw > car.boost ? 2.6 : 8));
    car.nosOn = inp.nos && S.nos && car.tank > 0 && thr > .5 && !inp.park && !car.rev ? 1 : 0; if (car.nosOn) car.tank = Math.max(0, car.tank - dt / S.nosTime);

    // Ground under each wheel, two corners a step
    var tw = S.track / 2; for (i = car.tick++ & 1; i < 4; i += 2) { var wx = i < 2 ? S.a : -S.b, wy = i & 1 ? tw : -tw; car.sw[i] = M.surface(car.x + c * wx - s * wy, car.z + s * wx + c * wy); } car.sf = car.sw[0] || car.sw[1] ? 1 : 0; car.sr = car.sw[2] || car.sw[3] ? 1 : 0;

    var h = dt / SUB, ratio = car.rev ? -3.4 * S.fd : S.gears[car.gear - 1] * S.fd, om = car.om, ux = car.ux, uy = car.uy, fz = car.fz, FX = 0, FY = 0, MZ = 0, wet = 1 - .17 * (car.rain || 0) * (sim ? 1 : .5);
    var kf = S.kf * S.track * S.track / 2 + S.arbF, kr = S.kr * S.track * S.track / 2 + S.arbR, kR = kf + kr, cR = 2 * S.damp * Math.sqrt(kR * S.ix), kP = (S.kf * S.a * S.a + S.kr * S.b * S.b) * 2, cP = 2 * S.damp * Math.sqrt(kP * S.iy);
    var hw = S.h - .12, sf0 = S.m * G * S.b / L / 2, sr0 = S.m * G * S.a / L / 2, bias = S.bias, bT = stop * S.bk * S.m * G * 1.22 * S.rw, hbT = hb * S.m * G * .85 * S.rw * S.hbk, fric = .012;
    // The clutch: the pedal, a gear change, a pulled handbrake or a crawl all let it slip
    var hold = 1 - cl; if (car.shiftT > 0) hold *= .02; if (hb > .15 && !car.manual || hb > .15 && cl > .1) hold *= 1 - hb; if (inp.park) hold = 0; if (!hold && inp.park) { bT = 1e5; hbT = 1e5; }
    var Twant = S.clutch, eng;
    for (n = 0; n < SUB; n++) {
      // Load on each tyre: static, plus what the springs and dampers are passing across and along
      var rf = (kf * car.roll + cR * kf / kR * car.rollV) / S.track, rr = (kr * car.roll + cR * kr / kR * car.rollV) / S.track, gf = S.m * car.ay * S.b / L * .06 / S.track, gr = S.m * car.ay * S.a / L * .16 / S.track, lp = (kP * car.pitch + cP * car.pitchV + S.m * car.ax * .12) / L / 2;
      fz[0] = Math.max(0, sf0 - lp + rf + gf); fz[1] = Math.max(0, sf0 - lp - rf - gf); fz[2] = Math.max(0, sr0 + lp + rr + gr); fz[3] = Math.max(0, sr0 + lp - rr - gr);

      FX = FY = MZ = 0; var dl = car.delta, cd = cos(dl), sd = sin(dl), Tw = [0, 0, 0, 0];
      for (i = 0; i < 4; i++) {
        var fr = i < 2, px = fr ? S.a : -S.b, py = i & 1 ? tw : -tw, ux0 = vx - r * py, uy0 = vy + r * px, Vl = fr ? ux0 * cd + uy0 * sd : ux0, Vt = fr ? uy0 * cd - ux0 * sd : uy0, tar = car.sw[i], av = abs(Vl), F = fz[i];
        var sx = om[i] * S.rw - Vl, sy = -Vt, lx = .11, ly = fr ? S.lyF : S.lyR, kp = tar ? S.kp : .22, ap = tar ? fr ? S.apF : S.apR : .30;
        ux[i] = (ux[i] + sx * h) / (1 + av * h / lx); uy[i] = (uy[i] + sy * h) / (1 + av * h / ly); var k = ux[i] / lx / kp, t = uy[i] / ly / ap, q = hyp(k, t); if (q > 4) { ux[i] *= 4 / q; uy[i] *= 4 / q; k *= 4 / q; t *= 4 / q; q = 4; }
        // Lean of this wheel to the road: set-up camber plus body roll. A little inward lean grips best in a corner, none grips best in a line
        var lean = (fr ? S.camF : S.camR) + (i & 1 ? 1 : -1) * car.roll * 57.3 * .55, cy = 1 - .006 * (lean + 3) * (lean + 3), cx = 1 - .004 * lean * lean;
        var mu = (fr ? S.muF : S.muR) * (1 - .09 * (F / (fr ? sf0 : sr0) - 1)) * (tar ? wet : .6), pk = mu * F * curve(q), dx = 0, dy = 0;
        if (q > 1e-4) { dx = k / q; dy = t / q; var vs = hyp(sx, sy), w = clamp((q - 1) * .7, 0, 1) * clamp(vs - .3, 0, 1); if (w > 0) { dx += (sx / vs - dx) * w; dy += (sy / vs - dy) * w; } }
        var fx = pk * dx * Math.max(.6, cx) + clamp(sx * 90, -F * .05, F * .05), fy = pk * dy * Math.max(.6, cy) + clamp(sy * 90, -F * .05, F * .05);
        car.q[i] = q; if (fr) { FX += fx * cd - fy * sd; FY += fy * cd + fx * sd; MZ += S.a * (fy * cd + fx * sd) - py * (fx * cd - fy * sd); } else { FX += fx; FY += fy; MZ += -S.b * fy - py * fx; } Tw[i] = -fx * S.rw; if (fr) car.force = (car.force || 0) * .97 + fy * clamp(1.15 - q * .55, 0, 1) * .03;
        if (!tar) FX -= (vx > 0 ? 1 : -1) * Math.min(1, abs(vx)) * F * .055;
      }
      // Air
      FX -= S.cda * .6 * vx * abs(vx); FY -= S.cda * 1.1 * vy * abs(vy); if (car.y > .05 || car.gx || car.gz) { FX -= S.m * G * (car.gx * c + car.gz * s); FY -= S.m * G * (car.gz * c - car.gx * s); }
      FX += E.fx * cos(beta) - E.fy * sin(beta); FY += E.fx * sin(beta) + E.fy * cos(beta); MZ += E.mz;

      // Engine: gas, friction, rev limiter, idle
      rpm = car.we * 9.5493; eng = torque(S, rpm) * gas * S.tqMul * (1 + S.boostGain * car.boost) * (car.nosOn ? 1.45 : 1) - (14 + rpm * .0065) * (1 - gas * .5); if (rpm > S.red) car.cutT = .035; if ((car.cutT || 0) > 0) { car.cutT -= h; eng = -40; } if (rpm < S.idle) eng += (S.idle - rpm) * .8; if (car.shiftT > 0) eng = car.shifted < 0 ? eng : Math.min(eng, -20); if (car.sg > 0 && !sim) eng *= 1 - car.sg;
      car.we = Math.max(30, car.we + eng / S.ie * h);

      // Wheels: road, brakes and handbrake
      for (i = 0; i < 4; i++) { var J = i < 2 ? S.iw : S.iw * 1.15; om[i] += Tw[i] / J * h; var bt = (i < 2 ? bT * bias : bT * (1 - bias)) / 2 + (i > 1 ? hbT / 2 : 0) + fz[i] * fric * S.rw, db = bt / J * h; om[i] = abs(om[i]) <= db ? 0 : om[i] - (om[i] > 0 ? db : -db); }

      // Clutch: pulls the flywheel and the gearbox together, as hard as it can hold
      var go = (om[2] + om[3]) / 2, wg = go * ratio, Iw = S.iw * 2.3, Ig = Iw / (ratio * ratio), lo = car.we, cap = Twant * hold; if (abs(wg) < 190 && !car.rev || car.rev) cap *= clamp((lo * 9.5493 - S.idle * .95) / (S.stall - S.idle), .0, 1) * .9 + (wg > 60 ? .1 : 0); if (wg > 190 && gas < .02) cap = Math.min(cap, Twant);
      var Tl = (lo - wg) * S.ie * Ig / (S.ie + Ig) / h, Tc = clamp(Tl, -cap, cap); car.we -= Tc / S.ie * h; var Td = Tc * ratio * (Tc > 0 === ratio > 0 ? S.eff : 1); om[2] += Td / 2 / (Iw / 2) * h; om[3] += Td / 2 / (Iw / 2) * h;
      // Diff: open until the wheels turn apart, then it holds them together by its preload plus a share of the torque going through
      var dw = (om[2] - om[3]) / 2, dc = Iw / 2 * abs(dw) / h, dk = S.dpre + abs(Td) * (Td > 0 ? S.dlock : S.dlock * .55), m2 = Math.min(dc, dk) / (Iw / 2) * h * (dw > 0 ? 1 : -1); om[2] -= m2; om[3] += m2;

      // Body
      var axB = FX / S.m, ayB = FY / S.m; vx += (axB + r * vy) * h; vy += (ayB - r * vx) * h; r = clamp(r + MZ / S.iz * h, -5, 5); car.ax += (axB - car.ax) * Math.min(1, h * 60); car.ay += (ayB - car.ay) * Math.min(1, h * 60);
      car.rollV += (S.m * hw * ayB - kR * car.roll - cR * car.rollV) / S.ix * h; car.roll += car.rollV * h; car.pitchV += (S.m * hw * axB - kP * car.pitch - cP * car.pitchV) / S.iy * h; car.pitch += car.pitchV * h;
    }
    if (inp.park) { vx = vy = r = 0; }
    if (spd < .25 && gas < .02 && !car.gx && !car.gz) { vx *= .9; vy *= .9; r *= .9; }

    car.psi = wrap(car.psi + r * dt); c = cos(car.psi); s = sin(car.psi); car.vx = vx * c - vy * s; car.vz = vx * s + vy * c; car.r = r; car.x += car.vx * dt; car.z += car.vz * dt; car.rpm = Math.min(S.red + 150, car.we * 9.5493);
    if (car.rev) car.gear = 1; car.wheelRot -= (om[0] + om[1]) / 2 * dt; car.rearRot -= (om[2] + om[3]) / 2 * dt;
    // What the rest of the game reads: how sideways, how hard each end is sliding, whether the rears are spinning
    var vsR = hyp((om[2] + om[3]) / 2 * S.rw - vx, vy - S.b * r), vsF = hyp((om[0] + om[1]) / 2 * S.rw - vx, vy + S.a * r - vx * Math.tan(car.delta));
    car.speed = hyp(vx, vy); car.beta = car.speed > 3 ? Math.atan2(vy, abs(vx)) : 0; car.thr = car.rev ? brk : thr; car.brk = car.rev ? 0 : brk; car.hb = hb0 > .1; car.cl = cl; car.st = st; car.spin = ((om[2] + om[3]) / 2 * S.rw - vx) > 2.2 ? 1 : 0; car.burn = car.spin && car.speed < 3 && brk > .2 ? 1 : 0;
    var sm = function (q, v) { return clamp((q - 1.05) / 1.3, 0, 1) * clamp((v - .8) / 5, 0, 1); }; car.slip += (Math.max(sm(car.q[2], vsR), sm(car.q[3], vsR)) - car.slip) * Math.min(1, dt * 25); car.slipF += (Math.max(sm(car.q[0], vsF), sm(car.q[1], vsF)) - car.slipF) * Math.min(1, dt * 25);
    HS.ground(car, dt);
  };

  // Steering for both modes, and the driver's aid for Assisted.
  // A turned stick asks the front tyres for side force: the wheels point where the front of the car is going (that is what
  // caster does to a real pair of front wheels when you let go), and the stick adds slip angle on top. So with the stick
  // centred the car counter-steers by itself, more or less strongly by car.self, and the player steers the slide.
  var ER = { gas: 0, stop: 0, mz: 0, fx: 0, fy: 0 };
  function aid(car, inp, st, gas, stop, hb, spd, vx, vy, beta, dt) {
    var S = car.S, L = S.a + S.b, r = car.r, sa = abs(st), E = ER, rate; E.gas = gas; E.stop = stop; E.mz = E.fx = E.fy = 0; car.sg = 0;
    var th = spd > 1 ? Math.atan2(vy + S.a * r, Math.max(abs(vx), 1.5)) : 0, roll = clamp((spd - 3) / 6, 0, 1), target;
    if (car.wheel) target = st * S.steer; // a real steering wheel: its angle is the angle
    else {
      var ask = st * S.apF * (car.sim || abs(beta) > .2 ? 1.42 : 1.05) * (.35 + .65 * sa); if (car.rev || vx < 0) { target = st * S.steer * .8; }
      else target = lerp(st * S.steer * lerp(1, .55, clamp(spd / 9, 0, 1)), clamp(th * car.self + ask, -S.steer, S.steer), roll);
    }
    if (!car.sim) {
      // Keys, thumbs and automatic gas are on or off, so in Assisted a slide is flown by angle. Handbrake, clutch kick, a brake tap or a
      // boot of gas while turning lets the tail go. Holding the steer winds the angle on, letting go lets it settle, the other way swings it across.
      car.bkT = stop > .4 ? (car.bkT || 0) + dt : 0; if (sa < .5 && stop > .4) car.bkT = 9; // a tap while already turning, not ordinary braking
      // Weight shift: steer away, come off the gas, then throw it back. Power: lift and boot it mid-corner, or stay buried in it at low speed
      var ld = sa > .5 ? (st > 0 ? 1 : -1) : 0; if (!ld) { car.wsG = (car.wsG || 0) + dt; if (car.wsG > .35) car.wsT = 0; } else { if (ld === car.wsS) car.wsT = (car.wsT || 0) + dt; else { if (car.wsT > (car.tidy ? .4 : .16) && spd > (car.tidy ? 17 : 12)) car.wsF = .3; car.wsS = ld; car.wsT = 0; } car.wsG = 0; }
      car.lift = gas < .3 ? .3 : Math.max(0, (car.lift || 0) - dt); if (gas > .8 && car.lift > 0 && (car.gasP || 0) < .8 && (car.offT || 0) > .08 && car.offT < .4 && sa > .7 && !car.tidy && spd > 5 && spd < 19) car.boot = .35; car.offT = gas < .3 ? (car.offT || 0) + dt : gas > .8 ? 0 : car.offT; car.gasP = gas; car.wsF = Math.max(0, (car.wsF || 0) - dt); if (car.wsF > 0 && car.lift > 0) { car.flk = .45; car.wsF = 0; } car.bury = !car.tidy && sa > .85 && gas > .95 && spd > 6 && spd < 12 ? (car.bury || 0) + dt : 0;
      car.flk = Math.max(0, (car.flk || 0) - dt); car.boot = Math.max(0, (car.boot || 0) - dt); var throwIt = car.sr && hb < .1 && (car.flk > 0 && sa > .5 || car.boot > 0 && sa > .45 || car.bury > .8);
      // In a sprint or a duel a slide lasts while you steer into it. Straighten up and it is over
      var kick = throwIt || (hb > .3 && spd > 5.5 && sa > .2) || (inp.cl > .5 && gas > .5 && sa > .3 && spd > 6) || (stop > .4 && car.bkT < .28 && sa > .55 && spd > 13 && car.sr), into = !car.tidy || sa > .2 && st * -car.bt >= 0, want = kick || into && abs(beta) > .24 || into && (car.da > .1 && (abs(car.bt) > .07 || abs(beta) > .07));
      if (spd < 4 || car.rev || inp.park || vx < 0) want = false; car.da += ((want ? 1 : 0) - car.da) * Math.min(1, dt * (want ? 10 : 3.6));
      car.hold = clamp(car.hold + (sa > .3 && st * -car.bt >= 0 ? dt / 1.1 : -dt / .5), 0, 1);
      if (car.da < .04) { car.bt = beta; car.pb = beta; car.hold = 0; }
      else {
        var amp = lerp(.5, .84, car.hold) + (hb > .3 ? .14 : 0); amp *= lerp(1.12, .88, clamp((spd - 12) / 30, 0, 1)); if (gas < .2) amp = hb > .3 ? .6 : .3; if (stop > .3 && hb < .3) amp = Math.min(amp, .5);
        var tg = -st * amp, grow = abs(tg) > abs(car.bt) && tg * car.bt >= 0; rate = (grow ? hb > .3 ? 2.6 : 1.75 : sa > .15 ? 3 : gas > .2 ? abs(car.bt) > .36 ? .25 : .5 : 1.1) * dt; car.bt += clamp(tg - car.bt, -rate, rate);
      }
      var dB = (beta - car.pb) / dt; car.dbf += (dB - car.dbf) * Math.min(1, dt * 25); car.pb = beta;
      if (car.da > .04 && spd > 4) {
        var side = car.bt < -.02 ? 1 : car.bt > .02 ? -1 : 0, da = car.da; target += (clamp(th + side * (.05 + .11 * clamp(st * side, 0, 1) - .1 * clamp(-st * side, 0, 1)), -S.steer, S.steer) - target) * da;
        E.mz = S.iz * da * (16 * (beta - car.bt) + 6 * car.dbf); // holds the angle asked for
        var slide = clamp((abs(beta) - .08) / .22, 0, 1) * da, sd2 = car.bt < 0 ? 1 : -1; if (car.sr && spd > 5 && slide > 0) {
          // Keeps the car from bogging, and bends its line with the steer: tuck in while held, run wide when let go
          if (gas > .2 && !stop) E.fx = S.m * S.push * gas * slide * clamp(1.25 - spd / S.vd, 0, 1) * (car.nosOn ? 1.4 : 1);
          var bend = clamp(st * sd2, -1, 1), aWant = S.muF * G * lerp(.5, .96, clamp(bend, 0, 1)) * (bend < 0 ? 1 + bend * .5 : 1), have = (car.ay * cos(beta) - car.ax * sin(beta)) * sd2; car.lb = (car.lb || 0) + (clamp(aWant - have + (car.lb || 0), -4, 5.5) - (car.lb || 0)) * Math.min(1, dt * 9); E.fy = S.m * car.lb * slide * sd2 * clamp((spd - 5) / 6, 0, 1);
        } else car.lb = 0;
        // Wheelspin held near the best drive, never bogged, never lit up for good
        var ks = ((car.om[2] + car.om[3]) / 2 * S.rw - vx) / Math.max(4, spd); car.sg = clamp((ks - .42) * 2.2, 0, .85) * da * (hb > .3 ? 0 : 1);
      } else {
        // Not asked to slide: keep the tail in line. Holds the gas back to what the rears can use and leans against the start of a spin
        car.lb = 0; if (hb < .1 && !car.rev && spd > 3) {
          var kg = ((car.om[2] + car.om[3]) / 2 * S.rw - vx) / Math.max(4, spd), over = Math.max(0, abs(beta) - .05) * (beta > 0 ? 1 : -1), rg = st * S.muF * G * 1.05 / Math.max(6, spd), ex = r - clamp(r, Math.min(0, rg) - .12, Math.max(0, rg) + .12);
          car.sg = clamp((kg - .07) * 7 + abs(over) * 7, 0, .95); E.mz = S.iz * clamp((spd - 6) / 8, 0, 1) * (over * 22 - ex * 7);
        } else car.sg = stop > .2 && gas > .5 || spd > 3 ? 0 : clamp(((car.om[2] + car.om[3]) / 2 * S.rw - vx - 1.6) * .5, 0, .8);
      }
    }
    // Hands, or caster, can only turn the wheels so fast
    rate = (car.wheel ? 9 : car.sim ? 3.1 + 2.2 * clamp(abs(beta) * 2, 0, 1) : 2.6 + 1.8 * clamp(1 - spd / 40, 0, 1) + 3.5 * car.da) * dt; car.delta += clamp(target - car.delta, -rate, rate); car.af = clamp(car.delta - th, -1, 1); car.ar = -beta; return E;
  }

  // What the car is standing on and running into
  HS.ground = function (car, dt) {
    var S = car.S, c = Math.cos(car.psi), s = Math.sin(car.psi), k; car.hit = 0; car.clip = Math.max(0, (car.clip || 0) - dt); car.lean = Math.max(0, (car.lean || 0) - dt); car.touch = Math.max(0, (car.touch || 0) - dt);
    
    var n = M.nearest(car.x, car.z), R = M.roads[n[0]], i = n[1]; car.rd = n[0]; car.idx = i; if (n[2] < R.hw + 6) car.road = R.name;
    // Bridges: rails keep the car on the deck
    if ((R.fl[i] & 2) && n[2] < R.hw + 5) { var nx = -R.tz[i], nz = R.tx[i], lat = (car.x - R.x[i]) * nx + (car.z - R.z[i]) * nz, lim = R.hw + M.SHOULDER - 1.05; if (abs(lat) > lim) { var q = lat > 0 ? 1 : -1; bump(car, -nx * q, -nz * q, abs(lat) - lim, 1.25); var al = Math.atan2(R.tz[i], R.tx[i]); if (Math.cos(car.psi - al) < 0) al += Math.PI; if (car.hit > 0) car.psi = wrap(car.psi + wrap(al - car.psi) * Math.min(.25, car.hit * .03)); } }
    for (k = 0; k < 2; k++) { var o = k ? -S.b : S.a, h = M.pushOut(car.x + c * o, car.z + s * o, .92); if (!h) continue; if (h[3]) { // Lamp posts: catch one with a corner and it shoves you aside, square on or leaned on and it folds
        var vq = -(car.vx * h[0] + car.vz * h[1]), P = M.posts[h[4]]; car.lean = (car.lean || 0) + dt * 2; car.touch = .3;
        if (P && (vq > 4.5 && vq > hyp(car.vx, car.vz) * .8 || car.lean > .3)) { M.fell(h[4]); car.post = h[4] + 1; car.lean = 0; car.vx *= .86; car.vz *= .86; car.hit = vq > 4 ? 3.2 : 1.3; car.hx = car.x - h[0]; car.hz = car.z - h[1]; car.clip = .4; continue; }
        car.x += h[0] * h[2] * .5; car.z += h[1] * h[2] * .5; if (vq > 0) { car.vx += h[0] * vq * .22; car.vz += h[1] * vq * .22; if (vq > 4 && !car.clip) { car.hit = 3; car.hx = car.x - h[0]; car.hz = car.z - h[1]; car.clip = .4; } } continue; }
      var hx = h[0], hz = h[1], v0 = -(car.vx * hx + car.vz * hz); bump(car, hx, hz, h[2], 1.35); if (v0 > 0) { car.r += o * (-s * hx + c * hz) * v0 * .22 * S.m / S.iz; car.r *= .7; } }
    var B = M.BOUND; if (abs(car.x) > B) bump(car, car.x > 0 ? -1 : 1, 0, abs(car.x) - B, 1.4); if (abs(car.z) > B) bump(car, 0, car.z > 0 ? -1 : 1, abs(car.z) - B, 1.4);
    car.wet = M.inLake(car.x, car.z) && !car.sf && !car.sr ? 1 : 0;
    if (car.wet) { car.sink += dt; car.vx *= 1 - 2.5 * dt; car.vz *= 1 - 2.5 * dt; car.r *= 1 - 3 * dt; car.y = -Math.min(1.7, car.sink * 1.2); car.gx = car.gz = 0; return; }
    car.sink = 0; var y = M.height(car.x, car.z); if (y > 0 || car.gx || car.gz) { car.gx = (M.height(car.x + 1.5, car.z) - M.height(car.x - 1.5, car.z)) / 3; car.gz = (M.height(car.x, car.z + 1.5) - M.height(car.x, car.z - 1.5)) / 3; } car.y = y;
  };
  function bump(car, nx, nz, dep, rest) { car.touch = .3; car.x += nx * dep; car.z += nz * dep; var v = car.vx * nx + car.vz * nz; if (v < 0) { car.vx -= nx * v * rest; car.vz -= nz * v * rest; car.vx *= .97; car.vz *= .97; if (-v > car.hit) { car.hit = -v; car.hx = car.x - nx; car.hz = car.z - nz; } } }

  // Two cars as two discs each. b may be a rail-guided car (traffic, rivals): it is shoved through b.shove.
  HS.clash = function (a, b, la, lb) {
    var dx = b.x - a.x, dz = b.z - a.z; if (dx * dx + dz * dz > 49) return 0; var ca = Math.cos(a.psi), sa = Math.sin(a.psi), cb = Math.cos(b.psi), sb = Math.sin(b.psi), i, j, best = 0, nx, nz, ox;
    for (i = -1; i < 2; i++) for (j = -1; j < 2; j++) { var ex = b.x + cb * j * lb - a.x - ca * i * la, ez = b.z + sb * j * lb - a.z - sa * i * la, d = hyp(ex, ez), p = 1.9 - d; if (p > best && d > .001) { best = p; nx = ex / d; nz = ez / d; ox = i * la; } }
    if (!best) return 0; var ma = a.S ? a.S.m : 1400, mb = b.S ? b.S.m : b.m || 1400, k = mb / (ma + mb); a.x -= nx * best * k; a.z -= nz * best * k; if (b.S) { b.x += nx * best * (1 - k); b.z += nz * best * (1 - k); }
    var rv = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz; if (rv <= 0) return .01; var J = 1.3 * rv * k; a.vx -= nx * J; a.vz -= nz * J; a.r -= ox * (-sa * nx + ca * nz) * J * .3; var J2 = 1.3 * rv * (1 - k); b.vx += nx * J2; b.vz += nz * J2; if (b.shove) b.shove(nx * J2, nz * J2, rv); return rv;
  };
})();
