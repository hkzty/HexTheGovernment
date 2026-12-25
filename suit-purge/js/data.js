// Every number and every line of text in the game lives here.
(function (g) {
  var SP = g.SP;

  SP.PLAYER = { r: .38, eye: 1.62, speed: 7.4, accel: 75, air: 24, gravity: 23, jump: 7.9, dashV: 23, dashT: .17, dashCd: 1.5, hp: 100 };

  // Office supplies, weaponised. rate = seconds between shots. slot 0 never runs dry.
  SP.WEAPONS = [
    { id: 'stapler', name: 'Stapler', line: 'Never runs out', dmg: 20, rate: .15, spread: .006, range: 70, kick: .010, ammo: Infinity, start: Infinity, crate: 0, push: 1.2 },
    { id: 'shredder', name: 'Shredder', line: 'Up close, everything goes', dmg: 10, pellets: 11, rate: .72, spread: .085, range: 26, fall: 9, kick: .055, ammo: 24, start: 14, crate: 7, push: 5 },
    { id: 'tape', name: 'Red Tape', line: 'Slows whatever it sticks to', dmg: 9, rate: .062, spread: .022, range: 45, kick: .006, ammo: 200, start: 120, crate: 60, push: .5, slow: .16 },
    { id: 'gavel', name: 'Gavel', line: 'Order. Order. Boom.', dmg: 95, blast: 3.7, rate: .8, speed: 25, kick: .05, ammo: 14, start: 8, crate: 4, push: 9 },
    { id: 'stamp', name: 'Rubber Stamp', line: 'Denied, through shields and queues', dmg: 135, pierce: true, rate: 1.0, spread: 0, range: 90, kick: .07, ammo: 14, start: 8, crate: 4, push: 7 }
  ];
  SP.W = {}; SP.WEAPONS.forEach(function (w, i) { SP.W[w.id] = i; });

  // hp, move speed, hit radius, head height and size, score, chance weight per tier
  SP.ENEMIES = {
    politician: { name: 'Politician', hp: 60, speed: 3.3, r: .42, headY: 1.68, headR: .33, score: 100, cost: 1, counter: 'Aim for the hot air.' },
    billionaire: { name: 'Billionaire', hp: 75, speed: 5.6, r: .40, headY: 1.68, headR: .31, score: 200, cost: 2, counter: 'Red Tape slows him right down.' },
    lawyer: { name: 'Lawyer', hp: 110, speed: 2.7, r: .46, headY: 1.68, headR: .31, score: 250, cost: 3, counter: 'Go over the briefcase, or around it.' },
    brass: { name: 'High Command', hp: 130, speed: 2.7, r: .46, headY: 1.70, headR: .33, score: 300, cost: 3, counter: 'Leave the red circles.' },
    lobbyist: { name: 'Lobbyist', hp: 80, speed: 4.0, r: .42, headY: 1.68, headR: .31, score: 350, cost: 3, counter: 'Gold line means protected. Pop him first.' },
    trillionaire: { name: 'Trillionaire', hp: 420, speed: 2.0, r: .75, headY: 2.45, headR: .46, score: 600, cost: 6, counter: 'Jump the ring. Shoot the money bag.' },
    drone: { name: 'Delivery drone', hp: 24, speed: 5.0, r: .38, headY: 0, headR: 0, score: 60, cost: 1, fly: 2.5, counter: '' },
    speaker: { name: 'The Speaker', boss: true, hp: 2300, speed: 2.1, r: 1.25, headY: 4.6, headR: 1.15, score: 5000, line: 'Full of hot air. Wait until he inflates.' },
    founder: { name: 'The Founder', boss: true, hp: 3000, speed: 7, r: .95, headY: 2.7, headR: .62, fly: 4.2, score: 7500, line: 'What goes up gets stuck in the floor.' },
    general: { name: 'The Desk General', boss: true, hp: 4300, speed: 2.8, r: 2.0, headY: 3.55, headR: .55, score: 10000, line: 'Never been outside. Radiator is at the back.' },
    oldmoney: { name: 'Old Money', boss: true, hp: 6200, speed: 1.9, r: 1.6, headY: 5.6, headR: 1.05, score: 15000, line: 'He has had this coming since 1788.' }
  };

  // Between waves the player passes one of three.
  SP.UPGRADES = [
    { id: 'overtime', name: 'Overtime', text: 'Fire 15% faster', max: 4 },
    { id: 'penalty', name: 'Penalty rates', text: 'Headshots hit 30% harder', max: 4 },
    { id: 'steelcaps', name: 'Steel caps', text: 'Move 8% faster, dash back sooner', max: 3 },
    { id: 'smoko', name: 'Smoko', text: '25 more health, and a full heal now', max: 4 },
    { id: 'wealthtax', name: 'Wealth tax', text: 'Audit fills 35% faster', max: 3 },
    { id: 'dues', name: 'Union dues', text: 'Every popped head heals 3', max: 3 },
    { id: 'hotair', name: 'Hot air', text: 'Popped heads blast whoever is near', max: 3 },
    { id: 'picket', name: 'Picket line', text: 'Dash straight through them. It hurts.', max: 3 },
    { id: 'strike', name: 'Right to strike', text: 'Getting hit knocks everyone back', max: 1 },
    { id: 'longservice', name: 'Long service leave', text: 'Carry 50% more ammo, full refill now', max: 2 },
    { id: 'seconddash', name: 'Second job', text: 'One more dash in the bank', max: 1 },
    { id: 'reading', name: 'Second reading', text: 'Staples bounce on to another suit', max: 3, w: 'stapler' },
    { id: 'doublesided', name: 'Double sided', text: 'Shredder throws 5 more strips', max: 3, w: 'shredder' },
    { id: 'sticky', name: 'Sticky end', text: 'Enough Red Tape stops them dead', max: 1, w: 'tape' },
    { id: 'classaction', name: 'Class action', text: 'Gavels split into three little ones', max: 1, w: 'gavel' },
    { id: 'carbon', name: 'Carbon copy', text: 'Every stamp lands twice', max: 1, w: 'stamp' }
  ];
  SP.U = {}; SP.UPGRADES.forEach(function (u) { SP.U[u.id] = u; });

  // Four places, three waves each and a boss. n = total suits, cap = most on the floor at once.
  SP.STAGES = [
    { arena: 'chamber', name: 'Question Time', boss: 'speaker', gift: { 0: 'shredder', 2: 'tape' }, waves: [
      { title: 'The front bench', mix: { politician: 6 }, cap: 4, gap: 1.1 },
      { title: 'A quick reshuffle', mix: { politician: 8, billionaire: 2 }, cap: 6, gap: 1.0 },
      { title: 'Without notice', mix: { politician: 8, billionaire: 2, lawyer: 2 }, cap: 7, gap: .9 }] },
    { arena: 'rooftop', name: 'Tax Haven', boss: 'founder', gift: { 0: 'gavel' }, waves: [
      { title: 'Non-resident for tax purposes', mix: { politician: 8, billionaire: 5, drone: 4 }, cap: 8, gap: .9 },
      { title: 'Asset protection', mix: { politician: 8, billionaire: 5, lawyer: 4, lobbyist: 1 }, cap: 8, gap: .85 },
      { title: 'It trickles down', mix: { politician: 9, billionaire: 5, lawyer: 3, trillionaire: 2, drone: 4 }, cap: 9, gap: .8 }] },
    { arena: 'warroom', name: 'The War Room', boss: 'general', gift: { 0: 'stamp' }, waves: [
      { title: 'Peacekeeping', mix: { politician: 10, brass: 5, billionaire: 4 }, cap: 9, gap: .8 },
      { title: 'Collateral', mix: { politician: 8, brass: 6, lawyer: 5, lobbyist: 2, drone: 5 }, cap: 10, gap: .75 },
      { title: 'Defence budget', mix: { politician: 8, brass: 6, trillionaire: 3, lobbyist: 2, billionaire: 6 }, cap: 10, gap: .7 }] },
    { arena: 'vault', name: 'The Vault', boss: 'oldmoney', gift: {}, waves: [
      { title: 'Generational wealth', mix: { billionaire: 9, trillionaire: 3, lawyer: 6, lobbyist: 2 }, cap: 10, gap: .7 },
      { title: 'Too big to fail', mix: { trillionaire: 5, brass: 6, politician: 11, drone: 5 }, cap: 11, gap: .65 },
      { title: 'Everything must go', mix: { politician: 10, billionaire: 8, lawyer: 5, brass: 6, lobbyist: 3, trillionaire: 4 }, cap: 12, gap: .55 }] }
  ];
})(typeof window !== 'undefined' ? window : globalThis);
