// Every name and number in the game. The rules live in sim.js, the pictures in world.js and models.js.
(function (g) {
  var JR = g.JR = g.JR || {};

  JR.clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  JR.lerp = function (a, b, k) { return a + (b - a) * k; };
  // Small seeded random, so a daily storm is the same for a whole day and tests repeat
  JR.rng = function (seed) {
    var s = (seed >>> 0) || 1;
    var r = function () { s = (s + 0x6d2b79f5) >>> 0; var t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    r.range = function (a, b) { return a + r() * (b - a); };
    r.pick = function (a) { return a[(r() * a.length) | 0]; };
    r.weigh = function (o) { var k, t = 0; for (k in o) t += o[k]; t *= r(); for (k in o) { t -= o[k]; if (t <= 0) return k; } return k; };
    r.state = function () { return s; };
    return r;
  };

  // The strip the whole game happens on, in world units
  JR.GEO = { half: 8.5, rail: 6, rim: 6.95, wall: 3.35, till: 1.05, gun: 3.1, gunX: 2.05, spawn: 10.4 };

  // The five catchable inks. sym is drawn on buttons so colour is never the only clue.
  JR.INKS = {
    plain: { name: 'Plain', col: '#e9e4f2', deep: '#9a93ab', price: 15, throwSay: 'Knocks back', loadSay: 'Heavy shots', glyphs: 'ABCDEFGHKLMNRSTUVXZ' },
    fire: { name: 'Burn', col: '#ff9b3d', deep: '#d4430e', price: 21, throwSay: 'Big blast, burns', loadSay: 'Splash shots', glyphs: '<>{}^!?&%' },
    ice: { name: 'Freeze', col: '#3fe0ee', deep: '#0d7f9c', price: 21, throwSay: 'Freezes', loadSay: 'Slowing shots', glyphs: '+*=#:|/' },
    acid: { name: 'Acid', col: '#35e070', deep: '#0c7f3c', price: 21, throwSay: 'Puddle, eats armour', loadSay: 'Armour-eating shots', glyphs: '0123456789' },
    hex: { name: 'Hex', col: '#b45cff', deep: '#5c08ad', price: 26, throwSay: 'Links them, pain is shared', loadSay: 'Linking shots', glyphs: 'アカサタナハマヤラワイキシチニヒミ' },
    red: { name: 'Red tape', col: '#ff2f4e', deep: '#8d0f22', glyphs: '§' },
    gold: { name: 'Gold', col: '#ffd84a', deep: '#b5830c', glyphs: '$' }
  };
  JR.JARS = ['plain', 'fire', 'ice', 'acid', 'hex'];

  // What each ink does when a full jar of it lands
  JR.BLAST = {
    plain: { dmg: 74, r: 1.5, push: 1.5 },
    fire: { dmg: 88, r: 1.85, burn: 13, burnT: 3 },
    ice: { dmg: 30, r: 2.0, freeze: 2.8, slow: 3 },
    acid: { dmg: 24, r: 1.7, pool: 20, poolT: 7 },
    hex: { dmg: 52, r: 2.1, mark: 7 }
  };
  JR.SHARE = 0.38;          // marked suits pass this much of each hit to one another
  JR.SHOTS = 12;            // shots from one full jar in a gun
  JR.PURE = 0.8; JR.SECOND = 0.3;

  // Invented archetypes. Never a real person.
  JR.FOES = {
    politician: { name: 'Politician', hp: 40, sp: 0.95, hit: 5, cost: 1, r: 0.42, say: 'Turns up everywhere, does very little.' },
    billionaire: { name: 'Billionaire', hp: 27, sp: 1.75, hit: 4, cost: 1.2, r: 0.38, say: 'Fast. Gets there first.' },
    minder: { name: 'Minder', hp: 52, sp: 0.8, hit: 4, cost: 2.2, r: 0.45, umb: 2, say: 'His umbrella stops your jars. Break it or shoot under it.' },
    highcommand: { name: 'High Command', hp: 62, sp: 0.78, hit: 9, cost: 2.4, r: 0.46, arm: 1, say: 'Armoured. Acid strips it.' },
    bagman: { name: 'Bagman', hp: 48, sp: 1.45, hit: 0, cost: 2, r: 0.44, say: 'Robs the till and runs. Drop him to get it back.' },
    lobbyist: { name: 'Lobbyist', hp: 34, sp: 1.05, hit: 0, cost: 2, r: 0.42, fly: 2.95, say: 'Floats over the wall and jams a gun.' },
    consultant: { name: 'Consultant', hp: 66, sp: 0.72, hit: 3, cost: 3, r: 0.42, aura: 2.7, say: 'Everyone near him heals and hurries.' },
    trillionaire: { name: 'Trillionaire', hp: 185, sp: 0.52, hit: 17, cost: 5.5, r: 0.62, gold: 4, say: 'Slow and enormous. Full of gold.' },
    dozer: { name: 'Developer', hp: 275, sp: 0.48, hit: 30, cost: 9, r: 0.95, arm: 1, gold: 5, say: 'Brings a bulldozer. Bring acid.' }
  };

  JR.BOSSES = {
    speaker: { name: 'The Speaker', hp: 1650, r: 1.0, tip: 'When the horn points up, drop a jar down it.' },
    chairman: { name: 'The Chairman', hp: 1250, r: 1.0, tip: 'Break all four panels of the umbrella. Burn breaks two.' },
    waterboard: { name: 'The Water Board', hp: 2500, r: 1.3, tip: 'While it drinks the rain the funnel is open. Drop one in.' },
    dividend: { name: 'The Dividend', hp: 3300, r: 1.7, tip: 'Catch its bombs in your jar, then drop them back in the hatch.' },
    cabinet: { name: 'The Cabinet', hp: 2100, r: 1.4, tip: 'Hit the open drawer. It shrugs off the ink it is painted.' }
  };

  // Five places. inks = how often each cloud turns up. mix = who walks in, by wave they first appear.
  JR.PLACES = [
    { id: 'flats', name: 'The Flats', wx: 'Steady rain', say: 'Easy ground. Learn the rain.', boss: 'speaker', inks: { plain: 3, fire: 4, acid: 3 }, red: 0.05, scale: 0.86, hp: 0.92, cash: 25, picks: 0,
      mix: { politician: [0, 5], billionaire: [1, 3], minder: [3, 2], highcommand: [5, 2] }, feat: { id: 'mixed', say: 'Sell three different inks in one wave' } },
    { id: 'row', name: 'Umbrella Row', wx: 'Gusts', say: 'The wind drags the rain sideways.', boss: 'chairman', inks: { plain: 2, fire: 3, acid: 3, ice: 4 }, red: 0.08, scale: 0.95, hp: 1.0, cash: 60, picks: 1,
      mix: { politician: [0, 4], billionaire: [0, 3], minder: [0, 4], bagman: [1, 2], highcommand: [2, 2] }, feat: { id: 'shatter', say: 'Shatter 10 frozen suits' } },
    { id: 'dam', name: 'The Dam', wx: 'Cloudbursts', say: 'It pours, then it stops dead.', boss: 'waterboard', inks: { plain: 2, fire: 3, acid: 3, ice: 3, hex: 4 }, red: 0.1, scale: 1.0, hp: 1.06, cash: 100, picks: 1,
      mix: { politician: [0, 4], billionaire: [0, 2], lobbyist: [0, 3], minder: [1, 2], trillionaire: [4, 2], bagman: [3, 1], highcommand: [2, 2] }, feat: { id: 'link', say: 'Drop three suits with one hexed hit' } },
    { id: 'dock', name: 'The Sky Dock', wx: 'Lightning', say: 'It strikes the rail. Watch for the glow.', boss: 'dividend', inks: { plain: 2, fire: 3, acid: 3, ice: 3, hex: 3 }, red: 0.12, scale: 0.98, hp: 1.03, cash: 160, picks: 2,
      mix: { politician: [0, 3], billionaire: [0, 3], lobbyist: [0, 3], consultant: [2, 2], highcommand: [1, 3], trillionaire: [3, 2], dozer: [5, 1] }, feat: { id: 'dodge', say: 'Finish without being struck by lightning' } },
    { id: 'hill', name: 'The Hill', wx: 'Red tape storm', say: 'A lot of what falls is paperwork.', boss: 'cabinet', inks: { plain: 2, fire: 3, acid: 3, ice: 3, hex: 3 }, red: 0.21, scale: 0.92, hp: 0.98, cash: 230, picks: 2,
      mix: { politician: [0, 3], billionaire: [0, 2], minder: [0, 2], bagman: [1, 2], lobbyist: [1, 2], consultant: [2, 2], highcommand: [2, 2], trillionaire: [3, 2], dozer: [5, 1] }, feat: { id: 'clean', say: 'Finish having caught no more than 10 red tapes' } }
  ];
  JR.WAVES = 8;             // the last one has the boss

  // Bought with cash between waves
  JR.SHOP = {
    walls: { name: 'Walls', cost: 38, max: 8, say: function (n) { return '+45 wall, and patch 45'; } },
    guns: { name: 'Guns', cost: 48, max: 8, say: function (n) { return 'Harder, faster shots'; } },
    glass: { name: 'Glass', cost: 46, max: 8, say: function (n) { return '+16% to dropped jars'; } },
    rim: { name: 'Rim', cost: 40, max: 5, say: function (n) { return 'Wider jar'; } },
    rack: { name: 'Rack', cost: 55, max: 3, say: function (n) { return 'Hold one more jar'; } },
    cloud: { name: 'Cloud', cost: 44, max: 5, say: function (n) { return '+14% rain'; } },
    market: { name: 'Market', cost: 40, max: 5, say: function (n) { return 'Better prices'; } }
  };
  JR.GROW = 1.42;

  // Pick one of three after each wave. Most take something away. at = medals needed before it can turn up.
  JR.PERKS = {
    mines: { name: 'Tripwire', say: 'Jars that land on empty ground wait there and go off when stepped on.', at: 0 },
    shotglass: { name: 'Small measures', say: 'Jars need 30% fewer drops. They hit 18% softer.', at: 0 },
    demijohn: { name: 'Demijohn', say: 'Jars need 40% more drops. They hit 55% harder and sell for 40% more.', at: 0 },
    magnet: { name: 'Thirsty rim', say: 'Drops just outside the rim curve in. Red tape too.', at: 0 },
    moat: { name: 'Wet feet', say: 'Suits hitting your walls are slowed and lose health.', at: 0 },
    fireSale: { name: 'Fire sale', say: 'Selling a jar makes both guns fire twice as fast for 6 seconds.', at: 0 },
    loan: { name: 'Bad loan', say: '+$90 now. Your walls lose 35 for good.', at: 0 },
    thick: { name: 'Thick glass', say: 'Red tape spoils one drop, not three.', at: 0 },
    pierce: { name: 'Long barrels', say: 'Gun shots go through the first suit and hit the next.', at: 0 },
    blend: { name: 'Bartender', say: 'Blends hit 50% harder. Pure jars lose their bonus.', at: 0 },
    purist: { name: 'Purist', say: 'Pure jars hit 40% harder. Blends lose their second ink.', at: 0 },
    gutter: { name: 'Gutters', say: 'Every tenth drop you miss lands in your jar anyway.', at: 0 },
    mirror: { name: 'Mirror jar', say: 'A ghost jar catches on the other side, at half the value.', at: 2 },
    shorts: { name: 'Short seller', say: 'The first sale of each ink per wave pays double. The rest pay 30% less.', at: 3 },
    icebox: { name: 'Ice box', say: 'Frozen suits stay frozen 60% longer. Breaking them splashes.', at: 4 },
    napalm: { name: 'Chip pan', say: 'Burn sticks to the ground for 4 seconds. Its first blast is weaker.', at: 5 },
    boneyard: { name: 'Bad blood', say: 'Hexed suits explode when they die.', at: 6 },
    crit: { name: 'Bullseye', say: 'A suit hit dead centre takes 80% more. Everyone else takes 15% less.', at: 7 },
    laststand: { name: 'Last orders', say: 'Below a third of your walls, jars hit 60% harder.', at: 8 },
    barter: { name: 'Barter', say: 'Red tape sells: each one you catch pays $4 as well as spoiling the jar.', at: 9 },
    overclock: { name: 'Overclock', say: 'Loaded guns fire twice as fast and run out twice as fast. +15% damage.', at: 10 },
    double: { name: 'Double shot', say: 'Dropping two jars within 1.5 seconds makes the second hit 50% harder.', at: 11 },
    tailor: { name: 'Bad tailor', say: 'Raincoats only stop a third of what they used to.', at: 13 },
    insurance: { name: 'Insurance', say: 'Once per place, walls that break come back at 40%.', at: 15 }
  };

  // The jar you ride. Unlocked with medals.
  JR.CARTS = {
    runner: { name: 'The Runner', say: 'No tricks.', at: 0, rim: 2.3, cap: 14, rack: 3, sp: 1, pow: 1 },
    shot: { name: 'The Shot Glass', say: 'Small, quick, always one ready. Weak hits.', at: 3, rim: 1.95, cap: 8, rack: 5, sp: 1.3, pow: 0.66 },
    vat: { name: 'The Vat', say: 'Slow and wide. Every jar is a bomb. Holds two.', at: 6, rim: 3.0, cap: 22, rack: 2, sp: 0.72, pow: 1.62 },
    still: { name: 'The Still', say: 'Jars start weak and get stronger while they sit in the rack.', at: 10, rim: 2.2, cap: 14, rack: 4, sp: 0.95, pow: 0.9, age: 1 },
    twins: { name: 'The Twins', say: 'A ghost jar always works the other side. Narrow rim.', at: 15, rim: 1.85, cap: 14, rack: 3, sp: 1, pow: 0.95, twin: 1 }
  };

  // Storm level: each one adds a rule and keeps the ones before it
  JR.STORMS = [
    { name: 'Clear skies', say: '' },
    { name: 'Storm 1', say: 'More of them, and tougher' },
    { name: 'Storm 2', say: 'Far more red tape' },
    { name: 'Storm 3', say: 'Raincoats from the first wave' },
    { name: 'Storm 4', say: 'The boss is quicker and angrier' },
    { name: 'Storm 5', say: 'Your walls start a quarter down' }
  ];
  JR.WALL = 150; JR.STORM_WALL = 0.75; // share of wall left at the start of storm 5
})(typeof window !== 'undefined' ? window : globalThis);
