// The cars and what you can do to them. Original, unbadged designs. Figures in SI units.
(function () {
  'use strict';
  var HS = window.HS, clamp = HS.clamp;
  HS.CARS = {
    sedan: { id: 'sedan', name: 'V6 Sedan', line: 'Light nose. Quick to turn in.', paint: '#6fbcee', m: 1330, a: 1.27, b: 1.46, h: .55, iz: 2450, width: 1.84, rw: .325, front: 2.24, rear: -2.44, mu: 1.02, cda: .72, ie: .17, vd: 44, gears: [3.25, 1.95, 1.32, .97, .76], fd: 3.6, eff: .84, idle: 750, stall: 2100, red: 5900, up: 5550,
      tq: [[700, 300], [1500, 348], [2400, 382], [3200, 398], [4000, 392], [4800, 366], [5900, 300]], voice: 'v6', gr: 1.0 },
    ute: { id: 'ute', name: 'I6 Ute', line: 'Heavy, long, all torque. Big angle.', paint: '#d8d6cf', m: 1520, a: 1.36, b: 1.70, h: .58, iz: 3150, width: 1.9, rw: .335, front: 2.34, rear: -2.78, mu: 1.0, cda: .80, ie: .24, vd: 45, gears: [3.25, 1.99, 1.35, 1.0, .75], fd: 3.35, eff: .86, idle: 680, stall: 1800, red: 5700, up: 5300,
      tq: [[650, 400], [1500, 470], [3000, 505], [3800, 495], [4900, 440], [5700, 360]], voice: 'i6', gr: 1.02 },
    van: { id: 'van', name: 'Turbo Four Van', line: 'It should not do this. It does.', paint: '#e6e2d4', m: 1420, a: 1.15, b: 1.35, h: .72, iz: 2500, width: 1.86, rw: .32, front: 2.02, rear: -2.44, mu: 1.0, cda: .98, ie: .14, vd: 43, gears: [3.4, 2.05, 1.4, 1.03, .8], fd: 3.7, eff: .85, idle: 850, stall: 2300, red: 7000, up: 6600,
      tq: [[800, 250], [2000, 340], [3000, 430], [4200, 455], [5500, 425], [7000, 330]], voice: 'i4', gr: 1.02 },
    coupe: { id: 'coupe', name: 'Turbo Six Coupe', line: 'Low, short, made to go sideways.', price: 9500, lv: 4, paint: '#e8e6e0', m: 1240, a: 1.22, b: 1.33, h: .48, iz: 2080, width: 1.82, rw: .32, front: 2.12, rear: -2.16, mu: 1.03, cda: .66, ie: .15, vd: 50, gears: [3.32, 2.02, 1.40, 1.04, .82], fd: 3.7, eff: .86, idle: 850, stall: 2200, red: 7200, up: 6800,
      tq: [[800, 270], [2000, 385], [3000, 455], [4400, 470], [5600, 445], [6600, 400], [7200, 345]], voice: 'i6', gr: 1.02 }
  };
  HS.PARTS = [
    { id: 'turbo', name: 'Turbo', note: 'More shove', unit: 'Power' }, { id: 'exhaust', name: 'Exhaust', note: 'Louder, with pops', unit: 'Power' }, { id: 'gearbox', name: 'Gearbox', note: 'Quicker shifts', unit: 'Launch' },
    { id: 'tyres', name: 'Tyres', note: 'More bite', unit: 'Grip' }, { id: 'weight', name: 'Weight', note: 'Black bonnet and boot', unit: 'Agility' }, { id: 'brakes', name: 'Brakes', note: 'Stop later', unit: 'Brakes' }, { id: 'nitrous', name: 'Nitrous', note: 'Slides fill the bottle', unit: 'Boost' }
  ];
  HS.COST = [400, 1100, 2600];
  HS.PAINTS = [ // colour, name, rep level it opens at
    ['', 'Factory', 0], ['#b478ff', 'Hex violet', 0], ['#e23b2e', 'Post box', 0], ['#f4f1ea', 'Chalk', 0], ['#15161c', 'Midnight', 2], ['#f2b21b', 'Wattle', 2], ['#1f9d72', 'Gum leaf', 3], ['#ff5fa2', 'Galah', 4], ['#1d4fd6', 'Lake', 5], ['#ff7a1a', 'Hi-vis', 6], ['#9fe8dc', 'Copper roof', 7], ['#c9a24b', 'Gold', 9]
  ];
  HS.GLOWS = [['', 'Off', 0], ['#b478ff', 'Violet', 0], ['#22d8e0', 'Cyan', 0], ['#ff3d9a', 'Pink', 2], ['#3dff8f', 'Green', 3], ['#ff8a2a', 'Amber', 5], ['#ffffff', 'White', 8]];
  HS.WHEELS = [['Twin five', 0], ['Steelies', 0], ['Mesh', 2], ['Dish', 3], ['Split six', 4], ['Turbine', 5], ['Deep five', 6]];
  HS.RIMS = [['', 'Standard', 0], ['#e8e8ea', 'White', 0], ['#1b1c20', 'Black', 0], ['#c79a4e', 'Bronze', 2], ['#e23b2e', 'Red', 3], ['#8a5cff', 'Violet', 4], ['#f0f2f6', 'Polished', 6]];
  HS.CALIPERS = [['#e23b2e', 'Red', 0], ['#f2b21b', 'Yellow', 0], ['#2a2b31', 'Black', 0], ['#b478ff', 'Violet', 2], ['#22d8e0', 'Cyan', 3]];
  HS.FINISHES = [['Gloss', 0], ['Metallic', 0], ['Pearl', 3], ['Satin', 2], ['Matte', 4], ['Chrome', 8]];
  HS.LIVERIES = [['Plain', 0], ['Twin stripes', 0], ['Two tone', 0], ['Slashes', 2], ['Hexes', 3], ['Range', 4], ['Half and half', 5]];
  HS.TINTS = [['Light', 0], ['Dark', 0], ['Limo', 2]];
  // Body parts: slot, size, name, price, level
  HS.KIT = [['front', 1, 'Front lip', 450, 0], ['front', 2, 'Splitter and canards', 1600, 3], ['skirt', 1, 'Side skirts', 400, 0], ['skirt', 2, 'Blade skirts', 1300, 3], ['rear', 1, 'Rear lip', 400, 0], ['rear', 2, 'Diffuser', 1500, 3], ['wing', 1, 'Lip spoiler', 350, 0], ['wing', 2, 'Ducktail', 800, 2], ['wing', 3, 'Big wing', 1800, 3], ['bonnet', 1, 'Vents', 500, 0], ['bonnet', 2, 'Scoop', 1100, 2], ['wide', 1, 'Wide arches', 2400, 4]];
  // Set-up: what a player can change on the car for nothing. key, name, lowest, highest, step, unit, what the two ends do
  HS.SETUP = [
    ['diff', 'Diff lock', 0, 100, 5, '%', 'Both rear wheels push, or both let go'], ['lock', 'Steering lock', 35, 65, 1, '\u00b0', 'More lock holds more angle'], ['camF', 'Front camber', -8, 0, .5, '\u00b0', 'More lean, more front bite in a slide'],
    ['sprF', 'Front springs', 20, 90, 2, ' N/mm', 'Stiff turns in late and pushes wide'], ['sprR', 'Rear springs', 15, 80, 2, ' N/mm', 'Stiff lets the tail go sooner'], ['pF', 'Front tyre pressure', 22, 45, 1, ' psi', 'Best grip near 30'], ['pR', 'Rear tyre pressure', 22, 50, 1, ' psi', 'High slides easier, low hooks up'],
    ['bias', 'Brake bias', 45, 80, 1, '% front', 'Less front rotates the car on the brakes'], ['hbk', 'Handbrake', 50, 150, 5, '%', 'How hard it grabs'], ['fd', 'Final drive', 80, 125, 1, '%', 'Short pulls harder, long goes faster']
  ];
  HS.STOCK = { sedan: { diff: 55, lock: 48, camF: -3, sprF: 46, sprR: 38, pF: 31, pR: 33, bias: 62, hbk: 100, fd: 100 }, ute: { diff: 60, lock: 50, camF: -3.5, sprF: 50, sprR: 40, pF: 31, pR: 34, bias: 63, hbk: 100, fd: 100 }, van: { diff: 65, lock: 52, camF: -3, sprF: 48, sprR: 42, pF: 31, pR: 34, bias: 60, hbk: 105, fd: 100 }, coupe: { diff: 70, lock: 55, camF: -4, sprF: 52, sprR: 42, pF: 30, pR: 33, bias: 61, hbk: 110, fd: 100 } };
  HS.tune = function (id, up, set) {
    var B = HS.CARS[id], S = {}, k, q = {}; up = up || {}; for (k in B) S[k] = B[k]; for (k in HS.STOCK[id]) q[k] = set && set[k] != null ? set[k] : HS.STOCK[id][k]; var l = function (n) { return clamp(up[n] | 0, 0, 3); };
    var ex = S.ex = l('exhaust'), tb = S.turbo = l('turbo'), gb = l('gearbox'), ty = S.ty = l('tyres'), wt = S.wt = l('weight'), bk = l('brakes'), n = S.nos = l('nitrous');
    S.tqMul = 1 + ex * .05; S.boostGain = tb * .16; S.fd = B.fd * (1 + gb * .03) * q.fd / 100; S.shift = .24 - gb * .055; S.red = B.red + gb * 200; S.up = B.up + gb * 200; S.m = B.m * (1 - wt * .045); S.iz = B.iz * (1 - wt * .05); S.nosTime = n ? 1.3 + n * .8 : 0;
    // Pressure: about 30 psi grips best. Hard tyres peak later and let go faster, soft ones are lazy
    var psi = function (p) { return 1 - Math.pow((p - 30) / 34, 2); }; S.mu = B.mu + ty * .045; S.muF = S.mu * psi(q.pF); S.muR = S.mu * 1.05 * B.gr * psi(q.pR); S.apF = .150 * (1 + (30 - q.pF) * .008); S.apR = .142 * (1 + (30 - q.pR) * .008); S.lyF = .42 + (30 - q.pF) * .008; S.lyR = .40 + (30 - q.pR) * .008; S.kp = .105;
    S.steer = q.lock / 57.3; S.camF = q.camF; S.camR = -1; S.kf = q.sprF * 1000; S.kr = q.sprR * 1000; S.arbF = 14000; S.arbR = 7000; S.damp = .42; S.bias = q.bias / 100; S.bk = 1 + bk * .06; S.hbk = q.hbk / 100; S.dlock = q.diff / 100 * 1.1; S.dpre = 30 + q.diff * 2.2; if (q.diff > 97) S.dpre = 1e6;
    S.track = B.width - .30; S.ix = B.m * .34; S.iy = B.iz * .92; S.ie = B.ie; S.iw = 1.25; var pk = 0; S.tq.forEach(function (t) { pk = Math.max(pk, t[1]); }); S.peak = pk * S.tqMul * (1 + S.boostGain); S.clutch = S.peak * 1.9;
    S.push = 1.1 * (1 + tb * .1 + ex * .04 + wt * .03); S.vd = B.vd * (1 + tb * .05 + ex * .02); return S;
  };
  // 0 to 100 figures for the garage bars
  HS.stats = function (id, up) { var S = HS.tune(id, up), pk = 0; S.tq.forEach(function (t) { pk = Math.max(pk, t[0] * t[1]); }); var kw = pk / 9549 * S.tqMul * (1 + S.boostGain); return { kw: Math.round(kw), Power: clamp(kw / S.m * 1000 / 3.9, 8, 100), Grip: clamp((S.mu - .88) / .34 * 100, 8, 100), Agility: clamp((3400 - S.iz) / 14, 8, 100), Brakes: clamp(35 + (S.bk - 1) * 330, 8, 100) }; };
})();
