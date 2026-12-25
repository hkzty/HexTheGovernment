// All numbers and words live here: towers, marchers, maps, waves, spells, perks.
(function () {
  var HK = window.HK = {};
  HK.COLS = 16; HK.ROWS = 9;

  // Damage kinds: pierce (armour takes a flat bite), blast (same, ground only), hex (ignores armour, wards stop it), fire (armour softens it, stops healing).
  // Ranges and splash are in cells, rate is seconds between shots. c = cost.
  HK.TOWERS = {
    archer: { name: 'Archer', key: '1', col: '#6fbf73', kind: 'pierce', air: 1, role: 'Fast arrows. Good on crowds, wings and shields, poor on plate.', levels: [{ c: 50, d: 9, r: .6, R: 2.7 }, { c: 45, d: 14, r: .52, R: 3 }],
      a: { name: 'Volley', note: 'Looses at three marchers at once', levels: [{ c: 115, d: 14, r: .52, R: 3.2, shots: 3 }, { c: 200, d: 20, r: .44, R: 3.4, shots: 5 }] },
      b: { name: 'Longbow', note: 'Slow, far, straight through armour', levels: [{ c: 130, d: 62, r: 1.3, R: 4.6, ap: 1 }, { c: 230, d: 125, r: 1.2, R: 5.4, ap: 1 }] } },
    mage: { name: 'Hex', key: '2', col: '#b478ff', kind: 'hex', air: 1, role: 'Bursting bolts that ignore armour. Wards shrug them off.', levels: [{ c: 90, d: 15, r: 1.1, R: 2.5, s: .8 }, { c: 80, d: 25, r: 1.1, R: 2.7, s: .95 }],
      a: { name: 'Storm', note: 'Lightning that jumps down the line', levels: [{ c: 170, d: 40, r: 1.05, R: 3, chain: 5 }, { c: 280, d: 64, r: .95, R: 3.2, chain: 8 }] },
      b: { name: 'Toad curse', note: 'Every third bolt makes toads: slow and bare', levels: [{ c: 160, d: 30, r: 1.1, R: 2.8, s: 1, toad: 2.4, nth: 3 }, { c: 270, d: 48, r: 1, R: 3, s: 1.1, toad: 3, nth: 2 }] } },
    bombard: { name: 'Bombard', key: '3', col: '#ff9b3d', kind: 'blast', air: 0, role: 'Slow, heavy, wide. Cannot aim at wings.', levels: [{ c: 130, d: 38, r: 2.4, R: 3.3, s: 1.15 }, { c: 110, d: 62, r: 2.3, R: 3.5, s: 1.3 }],
      a: { name: 'Great bombard', note: 'One enormous stone. Whoever is left is stunned', levels: [{ c: 230, d: 135, r: 2.5, R: 3.9, s: 1.6, stun: .5 }, { c: 350, d: 240, r: 2.3, R: 4.3, s: 1.9, stun: .8 }] },
      b: { name: 'Cluster', note: 'The shell breaks into five more', levels: [{ c: 210, d: 48, r: 2.2, R: 3.6, s: .95, bits: 5 }, { c: 330, d: 70, r: 2, R: 3.8, s: 1, bits: 8 }] } },
    totem: { name: 'Totem', key: '4', col: '#50ff8c', kind: 'hex', air: 0, aura: 1, role: 'A curse on the ground. Everyone near it walks slower.', levels: [{ c: 70, slow: .32, R: 1.7 }, { c: 60, slow: .42, R: 2 }],
      a: { name: 'Bone totem', note: 'The slow also rots them, the big ones most', levels: [{ c: 140, slow: .46, R: 2.2, dps: 9, pct: .008 }, { c: 230, slow: .5, R: 2.5, dps: 18, pct: .013 }] },
      b: { name: 'Dread totem', note: 'Every few seconds they turn and run back', levels: [{ c: 150, slow: .42, R: 2.2, fear: 1.1, every: 7.5 }, { c: 240, slow: .48, R: 2.5, fear: 1.5, every: 6.5 }] } },
    ballista: { name: 'Ballista', key: '5', col: '#e8dcc0', kind: 'pierce', air: 1, role: 'One long bolt through a whole line. A shield stops it dead, and it cannot aim at its own feet.', levels: [{ c: 110, d: 31, r: 2, R: 4.3, p: 2, min: 1.25 }, { c: 95, d: 46, r: 1.9, R: 4.6, p: 3, min: 1.25 }],
      a: { name: 'Scorpion', note: 'Goes through six and strips armour for good', levels: [{ c: 200, d: 60, r: 1.7, R: 4.9, min: 1.25, p: 5, rend: 2 }, { c: 320, d: 94, r: 1.55, R: 5.2, min: 1.25, p: 8, rend: 3 }] },
      b: { name: 'Harpoon', note: 'Hooks the leader and drags him back', levels: [{ c: 190, d: 100, r: 2.6, R: 4.8, min: 1.25, p: 1, drag: 2.2 }, { c: 310, d: 185, r: 2.3, R: 5.3, min: 1.25, p: 1, drag: 3.2 }] } },
    cauldron: { name: 'Cauldron', key: '6', col: '#ff5a2a', kind: 'fire', air: 0, role: 'Burning oil on the road. Goes under shields and stops healing.', levels: [{ c: 80, dps: 22, r: 2.5, R: 2, s: .8, t: 2.8 }, { c: 75, dps: 34, r: 2.3, R: 2.2, s: .9, t: 3.2 }],
      a: { name: 'Dragon', note: 'A steady sheet of flame. Reaches wings', levels: [{ c: 180, dps: 62, R: 2.4, cone: .5, r: .1 }, { c: 290, dps: 112, R: 2.7, cone: .6, r: .1 }] },
      b: { name: 'Pitch', note: 'Wide, sticky and long burning', levels: [{ c: 150, dps: 42, r: 2.4, R: 2.5, s: 1.15, t: 5, slow: .28 }, { c: 250, dps: 70, r: 2.3, R: 2.7, s: 1.35, t: 6.5, slow: .35 }] } },
    bell: { name: 'Bell', key: '7', col: '#ffd24a', kind: 'none', air: 1, aura: 2, role: 'Does not fire. Towers beside it work faster.', levels: [{ c: 100, rate: .16, R: 1.6 }, { c: 90, rate: .24, R: 1.8 }],
      a: { name: 'War bell', note: 'Neighbours hit harder as well', levels: [{ c: 180, rate: .3, dmg: .2, R: 2 }, { c: 290, rate: .4, dmg: .35, R: 2.3 }] },
      b: { name: 'Death knell', note: 'Tolls. Everyone in earshot is hurt and stopped', levels: [{ c: 170, rate: .24, R: 2, toll: 9, d: 40, pct: .05, stun: .5 }, { c: 270, rate: .28, R: 2.4, toll: 7.5, d: 90, pct: .06, stun: .7 }] } }
  };
  HK.TK = Object.keys(HK.TOWERS);
  HK.stat = function (key, lvl, br) { var T = HK.TOWERS[key]; return lvl < 2 ? T.levels[lvl] : T[br].levels[Math.min(3, lvl) - 2]; };

  // hp, speed in cells per second, armour, gold, lives lost if he gets in. gap = seconds between them in a column.
  HK.FOES = {
    c: { id: 'courtier', name: 'Courtier', hp: 34, spd: 1.1, armour: 0, gold: 4, lives: 1, gap: .75, size: 1, tip: 'Came for the banquet.' },
    p: { id: 'page', name: 'Page', hp: 15, spd: 1.45, armour: 0, gold: 2, lives: 1, gap: .24, size: .72, tip: 'Dozens at once. Use something that bursts.' },
    m: { id: 'merchant', name: 'Merchant', hp: 28, spd: 1.95, armour: 0, gold: 5, lives: 1, gap: .55, size: 1, tip: 'Fast. Slow him or lose him.' },
    k: { id: 'knight', name: 'Knight', hp: 100, spd: .85, armour: 10, gold: 10, lives: 2, gap: 1.05, size: 1.12, tip: 'Plate armour. Arrows bounce, hexes do not.' },
    s: { id: 'shield', name: 'Shieldman', hp: 70, spd: .92, armour: 0, shield: 7, gold: 9, lives: 1, gap: 1, size: 1.08, tip: 'Stops the next seven hits, big or small. Use many small ones, or fire.' },
    d: { id: 'physician', name: 'Physician', hp: 78, spd: .98, armour: 0, heal: .07, gold: 11, lives: 1, gap: 1.4, size: 1, tip: 'Heals everyone around him. Burning stops it.' },
    r: { id: 'raven', name: 'Raven', hp: 34, spd: 1.35, armour: 0, fly: 1, gold: 5, lives: 2, gap: .5, size: .9, tip: 'Ignores the road. Bombards and totems cannot touch it.' },
    a: { id: 'astrologer', name: 'Astrologer', hp: 88, spd: 1, armour: 0, ward: .8, gold: 11, lives: 1, gap: 1.2, size: 1.05, tip: 'Warded. Hexes and curses slide off, arrows do not.' },
    b: { id: 'bailiff', name: 'Bailiff', hp: 120, spd: .95, armour: 2, writ: 1, gold: 13, lives: 1, gap: 2, size: 1.05, tip: 'Serves papers on a tower and shuts it for five seconds.' },
    g: { id: 'carriage', name: 'Carriage', hp: 330, spd: .75, armour: 4, spill: 'c4', gold: 14, lives: 3, gap: 2.4, size: 1.35, tip: 'Four courtiers inside. Breaking it lets them out.' },
    K: { id: 'king', name: 'King', hp: 560, spd: .55, armour: 3, gold: 60, lives: 6, gap: 3, size: 1.5, big: 1, tip: 'Slow, rich and hard to stop.' },
    // One per map
    B1: { id: 'highking', name: 'The Old King', hp: 1100, spd: .5, armour: 4, gold: 120, lives: 10, size: 1.9, big: 1, boss: 1, tip: 'Hurt him and he calls the guard.' },
    B2: { id: 'treasurer', name: 'The Lord Treasurer', hp: 2300, spd: .5, armour: 6, gold: 150, lives: 10, size: 1.8, big: 1, boss: 1, tip: 'Takes your gold as he walks. Kill him and it all comes back.' },
    B3: { id: 'falconer', name: 'The Falconer', hp: 2700, spd: .48, armour: 2, gold: 160, lives: 10, size: 1.8, big: 1, boss: 1, tip: 'Keeps letting ravens go.' },
    B4: { id: 'highbailiff', name: 'The High Bailiff', hp: 4600, spd: .46, armour: 5, gold: 170, lives: 10, size: 1.9, big: 1, boss: 1, tip: 'Shuts three towers at a time.' },
    B5: { id: 'marshal', name: 'The Winter Marshal', hp: 5000, spd: .5, armour: 16, gold: 180, lives: 10, size: 1.9, big: 1, boss: 1, tip: 'Every plate he loses makes him charge.' },
    B6: { id: 'throne', name: 'The Throne', hp: 4600, spd: .36, armour: 8, gold: 100, lives: 20, size: 2.2, big: 1, boss: 1, next: 'B7', tip: 'Break the seat first.' },
    B7: { id: 'runking', name: 'The King, on foot', hp: 2000, spd: .95, armour: 0, gold: 100, lives: 20, size: 1.5, big: 1, boss: 1, next: 'B8', tip: 'He has not walked anywhere in years.' },
    B8: { id: 'crown', name: 'The Crown', hp: 2000, spd: .45, armour: 0, ward: .4, fly: 1, gold: 300, lives: 20, size: 1.6, big: 1, boss: 1, tip: 'It never needed a head.' }
  };

  // Grid letters: . grass you can build on, # trees, ~ water, o rock, ^ high ground (+20% range), * rune stone (+25% damage). Roads come from ways.
  HK.MAPS = [
    { id: 'road', tailor: .5, name: 'The King\'s Road', theme: 'night', line: 'The court is on the road. Hold the keep.', hp: 2.1, grow: .1, gold: 190, boss: 'B1', opens: ['totem', 'midnight'],
      ways: [[[-1, 1], [3, 1], [3, 6], [7, 6], [7, 2], [11, 2], [11, 7], [14, 7], [14, 4], [15, 4]]],
      grid: ['#..##...........', '................', '....^.......*...', '#...........o...', '#....*..........', '..........^.....', '................', '.........#......', '##..#....##....#'],
      waves: ['c8', 'c9 m4', 'p23', 'c8 k2', 'c8 +m6', 'p20 k3', 'k3 +c14 m6', 'c11 +p17 B1'] },
    { id: 'ford', tailor: .48, name: 'Mill Ford', theme: 'dusk', line: 'Three bridges. The Treasurer wants a toll on each.', hp: 2.25, grow: .1, gold: 220, boss: 'B2', opens: ['ballista'], river: { line: [[8.4, -9], [7.7, -3], [8.05, 0], [7.95, 4.5], [8.05, 9], [8.4, 12], [7.6, 18]], w: 1.75 },
      ways: [[[-1, 6], [3, 6], [3, 2], [10, 2], [10, 5], [5, 5], [5, 7], [13, 7], [13, 4], [15, 4]]],
      grid: ['##.....~~....##.', '#......~~.......', '...............#', '....*..~~..^....', '.......~~.......', '................', '......^~~.......', '................', '.....#.~~#...##.'],
      waves: ['c11', 's4 c5', 'm10', 'c8 +s4 p14', 'k4 d1', 'p32 +m5', 's5 +c11 d2', 'k5 +d2 m8', 's6 +k4 p23', 'c14 +s4 B2 +d1'] },
    { id: 'crow', tailor: .46, name: 'Crowfield', theme: 'wheat', line: 'The birds do not use the road.', hp: 2.15, grow: .1, gold: 280, boss: 'B3', opens: ['cauldron', 'riot'],
      ways: [[[-1, 4], [2, 4], [2, 1], [6, 1], [6, 7], [9, 7], [9, 3], [12, 3], [12, 6], [15, 6]]],
      grid: ['#...........##..', '#...........#...', '....^...*.......', '#..............#', '...............#', '....o..*........', '#.........^.....', '##...........*..', '###......#......'],
      waves: ['c14', 'r6', 'm8 +c8', 'r10 k3', 's8 +r6', 'p38 d1', 'k5 +r10', 'g2 +s7 c8', 'r18 +m8', 'k6 +d2 s8', 'g3 +r10 p20', 's8 +r10 B3'] },
    { id: 'cross', tailor: .42, name: 'Market Cross', theme: 'town', line: 'The road crosses itself. So does the Bailiff.', hp: 3.3, grow: .1, gold: 340, boss: 'B4', opens: ['bell'],
      ways: [[[-1, 2], [10, 2], [10, 6], [4, 6], [4, 0], [13, 0], [13, 4], [15, 4]]],
      grid: ['##.............#', '................', '................', '.......*....^...', '#......oo.......', '#.^.............', '#...............', '......*......#..', '##..........###.'],
      waves: ['c16', 'a3 c8', 'b1 +c11', 's6 +a3 r8', 'p41 +b1', 'k6 +d2', 'r15 +a4', 's8 +g3 b2', 'm16 +s7', 'a6 +k5 d2', 'g3 +r12 b2', 's10 +p44 k6', 'a5 +s8 B4'] },
    { id: 'frost', tailor: .4, name: 'Frostgate', theme: 'snow', line: 'Two roads, one gate, no spring.', hp: 2.35, grow: .1, gold: 480, boss: 'B5', opens: ['iron'], river: { pond: [12, 8.25, 1.95, .95] },
      ways: [[[-1, 1], [5, 1], [5, 4], [9, 4], [9, 1], [12, 1], [12, 6], [15, 6]], [[-1, 7], [5, 7], [5, 4], [9, 4], [9, 1], [12, 1], [12, 6], [15, 6]]],
      grid: ['##.....#......##', '#..............#', '#..^............', '........*.*.....', '#.o..........*..', '...*............', '#..............o', '#......^...~~...', '##...#....~~~~..'],
      waves: ['c19', 'k4 +m8', 'a6 +s9', 'p49', 'r15 +c11', 'k8 +d2', 's10 +g4 b1', 'm21 +s8', 'a8 +s10', 'r20 +d2 g3', 'b3 +s12 d2', 'K1 +k6', 's14 +a10 p30', 'K1 +s10 B5'] },
    { id: 'throne', tailor: .38, name: 'The Throne Road', theme: 'hex', line: 'They brought the chair.', hp: 2.6, grow: .09, gold: 700, boss: 'B6', opens: [], keep: [8, 4],
      ways: [[[-1, 1], [13, 1], [13, 5], [10, 5], [10, 4], [8, 4]], [[16, 7], [2, 7], [2, 3], [5, 3], [5, 4], [7, 4]]],
      grid: ['#......##......#', '................', '...*......^.....', '................', '#......~~......#', '................', '.....^......*...', '................', '#......##......#'],
      waves: ['c19', 's8 +m8', 'k7 +d2', 'r18 +c11', 'a6 +b2 s6', 'p58 +d2', 'K1 +s10', 'g4 +r12', 'k10 +a5', 's12 +m23 b2', 'K2 +d3', 'r25 +s12', 'g5 +k8 b2', 'a8 +p44 K1', 's10 +k4 B6'] }
  ];

  // The court tailor (see sim.js): share of the damage before he notices, how fast the cloth thickens, the most it can stop, and the most it can stop after wave 2 and each wave after that
  HK.TAILOR = { k: 1.6, max: .85, first: .25, step: .15 };
  HK.CLOTH = {
    pierce: { name: 'arrows and bolts', wear: 'Quilted coats', of: ['archer', 'ballista'], col: '#6fbf73' },
    hex: { name: 'hexes', wear: 'Charmed cloaks', of: ['mage', 'totem'], col: '#b478ff' },
    blast: { name: 'stone shot', wear: 'Padded coats', of: ['bombard'], col: '#ff9b3d' },
    fire: { name: 'fire', wear: 'Wet cloaks', of: ['cauldron'], col: '#ff5a2a' },
    toll: { name: 'the bell', wear: 'Ear wool', of: ['bell'], col: '#ffd24a' }
  };
  Object.keys(HK.CLOTH).forEach(function (c) { HK.CLOTH[c].of.forEach(function (k) { HK.TOWERS[k].cloth = c; }); });

  HK.SPELLS = {
    hexfire: { name: 'Hexfire', key: 'Q', cd: 38, col: '#b478ff', note: 'Drops a burning hex where you point', aim: 1, R: 1.5 },
    midnight: { name: 'Midnight', key: 'W', cd: 60, col: '#7fd8ff', note: 'Stops everyone for three seconds' },
    riot: { name: 'Riot', key: 'E', cd: 75, col: '#ff5a5a', note: 'Every tower fires twice as fast for seven seconds' }
  };

  // Bought with crowns, three ranks each, costing 1, 2 then 3
  HK.PERKS = [
    { id: 'coffers', name: 'Deep coffers', per: 25, txt: function (n) { return '+' + n * 25 + ' starting gold'; } },
    { id: 'fletch', name: 'Fletching', per: .08, txt: function (n) { return 'Archer and Ballista +' + n * 8 + '% damage'; } },
    { id: 'ink', name: 'Black ink', per: .08, txt: function (n) { return 'Hex and Totem +' + n * 8 + '% damage and +' + n * 3 + '% reach'; } },
    { id: 'powder', name: 'Good powder', per: .08, txt: function (n) { return 'Bombard and Cauldron +' + n * 8 + '% damage'; } },
    { id: 'walls', name: 'Thick walls', per: 3, txt: function (n) { return '+' + n * 3 + ' lives'; } },
    { id: 'spells', name: 'Long memory', per: .12, txt: function (n) { return 'Spells return ' + n * 12 + '% sooner'; } },
    { id: 'levy', name: 'Levy', per: .06, txt: function (n) { return '+' + n * 6 + '% gold from every marcher'; } },
    { id: 'haggle', name: 'Haggling', per: .1, txt: function (n) { return 'Towers sell for ' + (70 + n * 10) + '%'; } }
  ];
  HK.perkCost = function (rank) { return rank + 1; };
  // What is open after beating n maps in order
  HK.openAfter = function (won) { var t = ['archer', 'mage', 'bombard'], s = ['hexfire'], iron = false; HK.MAPS.forEach(function (m) { if (won(m.id)) m.opens.forEach(function (o) { if (o === 'iron') iron = true; else (HK.TOWERS[o] ? t : s).push(o); }); }); return { towers: HK.TK.filter(function (k) { return t.indexOf(k) >= 0; }), spells: s, iron: iron }; };
})();
