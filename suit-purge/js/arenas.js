// Floor plans. Each piece has a kind; world.js draws it, sim.js only needs the solid boxes.
(function (g) {
  var SP = g.SP;
  function Plan(id, hx, hz) { this.id = id; this.hx = hx; this.hz = hz; this.items = []; this.solids = []; this.doors = []; this.drops = []; this.start = { x: 0, z: hz - 3, yaw: 0 }; this.pedestal = { x: 0, z: 0 }; this.boss = { x: 0, z: -hz + 5 }; }
  // Solid box centred on x,z. h = top height, y = underside
  Plan.prototype.box = function (k, x, z, w, d, h, o) { o = o || {}; var y = o.y || 0; this.items.push({ k: k, x: x, z: z, w: w, d: d, h: h, y: y, o: o }); if (!o.ghost) this.solids.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, y0: y, y1: y + h }); return this; };
  Plan.prototype.cyl = function (k, x, z, r, h, o) { o = o || {}; this.items.push({ k: k, x: x, z: z, r: r, h: h, y: 0, o: o }); if (!o.ghost) this.solids.push({ c: 1, x: x, z: z, r: r, y0: 0, y1: h }); return this; };
  Plan.prototype.deco = function (k, x, z, o) { this.items.push({ k: k, x: x, z: z, o: o || {} }); return this; };
  // A bench is two solids: a low seat you can hop on and a high back
  Plan.prototype.bench = function (x, z, w, d, h, face) { this.items.push({ k: 'bench', x: x, z: z, w: w, d: d, h: h, y: 0, o: { face: face } }); var b = x - face * (w / 2 - .2); this.solids.push({ x0: b - .2, x1: b + .2, z0: z - d / 2, z1: z + d / 2, y0: 0, y1: h }, { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, y0: 0, y1: .5 }); return this; };
  // yaw is the way people walk out
  Plan.prototype.door = function (x, z, yaw) { this.doors.push({ x: x, z: z, yaw: yaw, spin: 0 }); return this; };
  Plan.prototype.both = function (f) { f.call(this, 1); f.call(this, -1); return this; };
  Plan.prototype.four = function (f) { f.call(this, 1, 1); f.call(this, -1, 1); f.call(this, 1, -1); f.call(this, -1, -1); return this; };

  var A = SP.ARENAS = {};

  A.chamber = function () {
    var p = new Plan('chamber', 15, 18);
    p.box('table', 0, -1, 2.4, 6.4, 1.0);
    p.four(function (a, b) {
      p.bench(a * 5.2, b * 4.6, 1.3, 5.4, 1.05, -a);
      p.bench(a * 7.6, b * 4.6, 1.3, 5.4, 1.55, -a);
      p.cyl('column', a * 11.6, b * 9.6, .7, 9);
      p.cyl('column', a * 11.6, b * 3.2, .7, 9);
      p.deco('banner', a * 14.8, b * 6.4, { yaw: -a * Math.PI / 2 });
    });
    p.box('dais', 0, -14.6, 6.4, 3.2, .55); p.box('throne', 0, -15.5, 2, 1.2, 4.2);
    p.box('lectern', -3.2, -10.4, 1.1, .8, 1.2); p.box('lectern', 3.2, -10.4, 1.1, .8, 1.2);
    p.box('stackbox', -10.2, 13.6, 1.6, 1.6, 1.3); p.box('stackbox', 10.4, 13.2, 1.6, 1.6, 1.3);
    p.door(-14.2, 0, Math.PI / 2); p.door(14.2, 0, -Math.PI / 2); p.door(-9.5, -17.2, 0); p.door(9.5, -17.2, 0); p.door(-14.2, 14, Math.PI / 2); p.door(14.2, 14, -Math.PI / 2);
    p.deco('poster', -5.4, -17.85, { t: 0, yaw: 0, y: 3.4, s: 2.6 }); p.deco('poster', 5.4, -17.85, { t: 1, yaw: 0, y: 3.4, s: 2.6 });
    p.deco('poster', -6, 17.85, { t: 2, yaw: Math.PI, y: 3.2, s: 3 }); p.deco('poster', 6, 17.85, { t: 3, yaw: Math.PI, y: 3.2, s: 3 });
    p.start = { x: 0, z: 14.2, yaw: 0 }; p.pedestal = { x: 0, z: 8.6 }; p.boss = { x: 0, z: -9 };
    p.drops = [[-10, 7], [10, 7], [-3, -7], [3, -7], [-10, -12], [10, -12], [0, 5]];
    return p;
  };

  A.rooftop = function () {
    var p = new Plan('rooftop', 18, 17);
    p.deco('pool', 0, 0, { w: 9, d: 6 });
    p.box('coping', 0, 3.3, 10.2, .6, .34); p.box('coping', 0, -3.3, 10.2, .6, .34); p.box('coping', 4.8, 0, .6, 6, .34); p.box('coping', -4.8, 0, .6, 6, .34);
    p.cyl('flamingo', 1.6, .4, .9, .7);
    p.cyl('helipad', 0, -11.2, 4, .5);
    p.box('bar', -11.8, 3, 2, 6.4, 1.15); p.box('barback', -15.6, 3, 1.2, 6.4, 2.8);
    p.box('hvac', 11.4, -7.6, 3.4, 2.6, 2.0); p.box('hvac', 11.4, 7.4, 2.6, 3.4, 1.6); p.box('hvac', -10.8, -9.4, 2.4, 2.4, 1.6);
    p.both(function (a) { p.cyl('palm', a * 7.2, 8.6, .75, .9); p.cyl('palm', a * 7.4, -5.6, .75, .9); p.box('lounger', a * 2.4, 6.4, .9, 2.2, .5); });
    p.cyl('palm', 15.6, 0, .75, .9); p.box('stackbox', 4.8, 12.6, 1.6, 1.6, 1.3); p.box('stackbox', -5.4, 13, 2.6, 1.6, 1.0);
    p.door(17.2, -13, -Math.PI / 2); p.door(-17.2, -13, Math.PI / 2); p.door(17.2, 12, -Math.PI / 2); p.door(-17.2, 12, Math.PI / 2);
    p.chutes = true; p.wallH = 1.1;
    p.deco('billboard', -9, -21, { t: 4, yaw: 0, y: 5.6, s: 7 }); p.deco('billboard', 12, -22, { t: 5, yaw: -.2, y: 4.8, s: 6 }); p.deco('billboard', 23, 6, { t: 6, yaw: -Math.PI / 2, y: 5, s: 7 }); p.deco('billboard', -23, 2, { t: 7, yaw: Math.PI / 2, y: 6.2, s: 7 });
    p.start = { x: 0, z: 13.8, yaw: 0 }; p.pedestal = { x: 0, z: 9 }; p.boss = { x: 0, z: -11 };
    p.drops = [[-8, 0], [8, 0], [-13, -5], [14, 3], [0, -6], [8, 13], [-9, 9]];
    return p;
  };

  A.warroom = function () {
    var p = new Plan('warroom', 17, 17), i, a;
    p.cyl('maptable', 0, 0, 3.3, 1.0);
    for (i = 0; i < 8; i++) { a = (i + .5) / 8 * SP.TAU; p.cyl('pillar', Math.cos(a) * 11.2, Math.sin(a) * 11.2, .75, 8); }
    p.both(function (s) {
      p.box('console', s * 7.4, 0, 1.2, 4.4, 1.25, { face: -s }); p.box('console', 0, s * 7.4, 4.4, 1.2, 1.25, { face: -s, x: 1 });
      p.box('sandbag', s * 13.4, s * 6.6, 1.2, 4, 1.1); p.box('sandbag', s * 6.6, s * -13.4, 4, 1.2, 1.1);
      p.box('ammo', s * -13.6, s * 7.2, 1.8, 1.8, 1.4); p.box('ammo', s * -5.2, s * -5.2, 1.3, 1.3, .8);
    });
    p.door(0, -16.2, 0); p.door(0, 16.2, Math.PI); p.door(-16.2, 0, Math.PI / 2); p.door(16.2, 0, -Math.PI / 2); p.door(-13.8, -16.2, 0); p.door(13.8, 16.2, Math.PI);
    p.deco('screenwall', 6.5, -16.85, { t: 8, yaw: 0, y: 4.2, s: 6 }); p.deco('screenwall', -6.5, -16.85, { t: 9, yaw: 0, y: 4.2, s: 6 }); p.deco('screenwall', -16.85, 6.5, { t: 10, yaw: Math.PI / 2, y: 4.2, s: 6 }); p.deco('screenwall', 16.85, -6.5, { t: 11, yaw: -Math.PI / 2, y: 4.2, s: 6 });
    p.start = { x: 0, z: 13.4, yaw: 0 }; p.pedestal = { x: 0, z: 10.2 }; p.boss = { x: 0, z: -11.5 };
    p.drops = [[-9, 9], [9, 9], [-9, -9], [9, -9], [-14, -1], [14, 1], [4, 5]];
    return p;
  };

  A.vault = function () {
    var p = new Plan('vault', 19, 16);
    p.box('gold', 0, 0, 3.6, 2.2, 1.7); p.box('gold', -2.7, 0, 1.8, 2.2, .85); p.box('gold', 2.7, 0, 1.8, 2.2, .85);
    p.four(function (a, b) {
      p.box('gold', a * 8.4, b * 6.2, 3.4, 1.6, 1.15); p.box('cage', a * 13.6, b * 7.6, 1.4, 4.6, 2.6); p.cyl('column', a * 5.6, b * 11, .75, 9);
      p.cyl('coins', a * 16.6, b * 2.8, 1.3, .6);
    });
    p.both(function (a) { p.box('gold', a * 9.6, 0, 1.6, 3.6, 1.15); p.cyl('coins', a * 4.4, a * 5.4, 1.1, .5); p.box('safe', a * 11.4, a * 13.4, 2, 1.8, 2.2); });
    p.deco('vaultdoor', 0, -15.7, {});
    p.door(-18.2, 0, Math.PI / 2); p.door(18.2, 0, -Math.PI / 2); p.door(-13.8, -15.2, 0); p.door(13.8, 15.2, Math.PI); p.door(-13.8, 15.2, Math.PI); p.door(13.8, -15.2, 0);
    p.deco('poster', -8.6, -15.85, { t: 12, yaw: 0, y: 4, s: 3 }); p.deco('poster', 8.6, -15.85, { t: 13, yaw: 0, y: 4, s: 3 }); p.deco('poster', 6, 15.85, { t: 14, yaw: Math.PI, y: 4, s: 3 }); p.deco('poster', -6, 15.85, { t: 15, yaw: Math.PI, y: 4, s: 3 });
    p.start = { x: 0, z: 12.6, yaw: 0 }; p.pedestal = { x: 0, z: 7 }; p.boss = { x: 0, z: -9 };
    p.drops = [[-6, 9], [6, 9], [-6, -9], [6, -9], [-13, 0], [13, 0], [0, -5]];
    return p;
  };

  // Text for the posters and screens, by t
  SP.POSTERS = [
    ['TRUST US', 'again'], ['ORDER', 'of business: lunch'], ['WE HEAR YOU', 'we are just not listening'], ['VOTE', 'for more of this'],
    ['YOUR RENT', 'our view'], ['GROWTH', 'mostly ours'], ['TAX', 'is for wages'], ['DREAM BIG', 'then ask permission'],
    ['PEACE', 'pending funding'], ['MISSION', 'accomplished-ish'], ['CLASSIFIED', 'we lost the file'], ['THREAT LEVEL', 'budget season'],
    ['HARD WORK', 'someone did it'], ['TRICKLE DOWN', 'any day now'], ['NOT YOURS', 'keep walking'], ['ENOUGH', 'has never been reached']
  ];
})(typeof window !== 'undefined' ? window : globalThis);
