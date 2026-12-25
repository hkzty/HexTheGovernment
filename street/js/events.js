// What there is to do: sprints, drift runs, duels, roundabouts to claim and hexes to find. Rivals are invented.
(function () {
  'use strict';
  var HS = window.HS, M = HS.map, W = M.toward, C = M.CITY, P = M.CAP, R = M.RUS, V = M.WAR, WO = M.WODEN, A = M.AIN;
  // lv: level it opens at. pts: places the route passes, joined by road. cash: gold prize
  HS.EVENTS = [
    { id: 'northbourne', type: 'sprint', name: 'Northbourne Run', lv: 1, cash: 700, pts: [[0, -1000], [0, -560], [40, -360], W(C, P, 200), W(C, P, 690)] },
    { id: 'blocks', type: 'drift', name: 'Braddon Blocks', lv: 1, cash: 800, pts: [[70, -500], [70, -750], [0, -760], [-70, -750], [-70, -630], [0, -620], [70, -635], [135, -620], [140, -750], [150, -888], [0, -888], [-70, -870], [-140, -700]], want: [9000, 28000, 72000] },
    { id: 'triangle', type: 'sprint', name: 'The Triangle', lv: 2, cash: 900, loop: true, pts: [W(C, P, 160), W(C, P, 560), [270, 275], W(P, R, 330), W(P, R, 640), W(C, R, 480), W(C, R, 170), [-28, -330]] },
    { id: 'skid', type: 'pad', name: 'Car Park Skid', lv: 2, cash: 900, at: [812, -330, 0], time: 60, want: [15000, 40000, 90000] },
    { id: 'anzac', type: 'sprint', name: 'Anzac Dash', lv: 3, cash: 900, pts: [W(V, [400, -92], 60), W(V, [400, -92], 430), [300, -110], [-100, -175], [-430, -150], [-860, -142]] },
    { id: 'state', type: 'drift', name: 'State Circle Slide', lv: 3, cash: 1100, pts: [[210, 670], [60, 520], [210, 370], [360, 520], [215, 670], [60, 525], [205, 370]], want: [18000, 55000, 140000] },
    { id: 'climb', type: 'sprint', name: 'Ainslie Climb', lv: 4, cash: 1300, pts: [[905, -484], [A[0] - 14, A[1] + 2]] },
    { id: 'lake', type: 'sprint', name: 'Lake Loop', lv: 4, cash: 1500, loop: true, pts: [[-100, -175], [-430, -150], [-860, -142], [-880, 110], [-650, 170], [-200, 260], [100, 262], W(P, C, 300), W(P, C, 560)] },
    { id: 'ainsliedrop', type: 'drift', name: 'Ainslie Drop', lv: 5, cash: 1700, pts: [[A[0] - 14, A[1] + 2], [905, -484]], want: [14000, 45000, 130000] },
    { id: 'parkway', type: 'sprint', name: 'Parkway Blast', lv: 6, cash: 1700, pts: [[180, 1120], [0, 1200], [-200, 1150], [-552, 1000], [-700, 1150], [-910, 760], [-880, 120], [-650, 170], [-300, 246]] },
    { id: 'kingston', type: 'drift', name: 'Kingston Grid', lv: 6, cash: 1700, pts: [[600, 560], [560, 640], [560, 720], [680, 720], [680, 640], [760, 640], [760, 860], [690, 838], [572, 786]], want: [7000, 20000, 52000] },
    { id: 'grandtour', type: 'sprint', name: 'Grand Tour', lv: 8, cash: 3000, loop: true, pts: [[0, -700], [0, -1040], [260, -1238], [430, -1000], [400, -760], [530, -610], [900, -484], [1115, -350], [1000, -170], [745, -100], [760, 100], [680, 420], [680, 800], [560, 780], [340, 590], [210, 670], [-60, 700], [-252, 832], [-300, 560], [-300, 246], [145, 250], W(P, C, 500), [-40, -360]] }
  ];
  // Six people from the building on the hill. None of them are real.
  HS.RIVALS = [
    { id: 'intern', name: 'The Intern', say: 'I am not supposed to have these keys.', lose: 'Please do not tell my supervisor.', lv: 1, skill: .02, pace: .88, car: 'sedan', paint: '#e9e5d8', glow: '', cash: 900, at: 'Northbourne Avenue', pts: [[0, -860], [0, -620], [40, -360], W(C, R, 200), W(C, R, 420), W(R, C, 90)] },
    { id: 'redtape', name: 'Red Tape', say: 'Every corner needs a form.', lose: 'Your form has been approved.', lv: 2, skill: .20, pace: .95, car: 'ute', paint: '#c4261d', glow: '#ff3d9a', look: { livery: 3, col2: '#f4f1ea', wheel: 3 }, cash: 1300, at: 'Kingston', pts: [[560, 760], [680, 720], [680, 540], [720, 260], [745, -100], W(R, C, 60), [440, -215], [400, -92], [300, -110], [60, -152]] },
    { id: 'whip', name: 'The Whip', say: 'Fall in line.', lose: 'I had the numbers.', lv: 4, skill: .40, car: 'coupe', paint: '#1d2a5e', glow: '#22d8e0', look: { finish: 2, livery: 1, col2: '#d8dce8', wheel: 4 }, cash: 1800, at: 'State Circle', loop: true, pts: [[60, 520], [210, 370], W(P, R, 330), [145, 250], W(P, C, 150), [250, 372], [360, 525], [210, 670]] },
    { id: 'auditor', name: 'The Auditor', say: 'I counted your mistakes.', lose: 'The figures do not lie. Damn.', lv: 5, skill: .56, car: 'van', paint: '#6d7178', glow: '#3dff8f', look: { finish: 3, livery: 4, col2: '#3dff8f', wheel: 5, rim: '#1b1c20' }, cash: 2300, at: 'Russell', pts: [[1080, -440], [900, -484], [560, -575], W(V, [400, -92], 300), [400, -92], [100, -150], [-430, -150], [-400, -380], [-120, -362]] },
    { id: 'lobbyist', name: 'The Lobbyist', say: 'I own this road. Nearly.', lose: 'We should do lunch.', lv: 7, skill: .74, car: 'ute', paint: '#1b1b20', glow: '#ff8a2a', look: { finish: 1, livery: 2, col2: '#c9a24b', wheel: 6, rim: '#c79a4e' }, cash: 3000, at: 'Woden', pts: [[-360, 912], [-552, 1000], [-700, 1150], [-910, 760], [-880, 120], [-420, 230], [0, 290], [145, 250], W(P, C, 520), [-40, -360]] },
    { id: 'minister', name: 'The Minister', say: 'No further questions.', lose: 'I will be spending more time with my family.', lv: 9, skill: .95, car: 'coupe', paint: '#08080c', glow: '#ffffff', look: { finish: 2, tint: 2, wheel: 2, rim: '#f0f2f6', kit: { wide: 1, wing: 3, front: 2, skirt: 2, rear: 2 } }, cash: 6000, at: 'Mount Ainslie', gift: 'van', skip: 16, pts: [[A[0] - 14, A[1] + 2], [905, -484], [560, -575], [400, -760], [0, -1040], [0, -560], [40, -360], W(C, P, 690)] }
  ];
  HS.RIVALS.forEach(function (r) { r.type = 'duel'; });
  // Best single slide on each roundabout, for one, two and three hexes
  HS.RINGS = M.roads.filter(function (r) { return r.claim; }).map(function (r) { var k = r.r < 60 ? 1 : r.r < 100 ? 1.3 : 1.7; return { id: 'ring' + r.id, type: 'ring', name: r.name, road: r, lv: 1, want: [2500, 9000, 24000].map(function (v) { return Math.round(v * k / 500) * 500; }), cash: [250, 700, 1800] }; });
  // Hexes hidden round town
  HS.TAGS = [[740, -884], [930, -272], [784, -388], [-240, -96], [-895, -8], [-500, 452], [-190, 452], [66, 350], [430, 345], [-20, 1190], [900, 1100], [-640, 1106], [-395, -1140], [440, -1080], [1118, -330], [300, -560], [-316, -760], [106, -560], [-104, -820], [720, 680], [790, 780], [-740, 640], [170, 700], [240, -262], [-60, -1090], [-438, -664], [250, 1004], [556, -654], [-420, 340], [620, 1168]];
  var cache = {}; HS.routeOf = function (e) { if (!e.pts) return null; if (cache[e.id]) return cache[e.id]; var P = M.path(e.pts, e.loop); if (e.skip) P = M.path([[P.x[e.skip], P.z[e.skip]]].concat(e.pts.slice(1)), e.loop); return cache[e.id] = P; }; // skip: start this many 4 m steps along, clear of another marker
  // Medal times come from how fast a tidy, a good and a very good driver get round
  HS.medals = function (e) { if (e.times) return e.times; var P = HS.routeOf(e); return e.times = [.0, .34, .72].map(function (s) { return Math.round((HS.lapTime(P, s) * 1.10 + 1.5) * 2) / 2; }); };
  HS.startOf = function (e) { if (e.at && e.type === 'pad') return e.at; if (e.type === 'ring') { var r = e.road, k = Math.round(r.N * .62), n = 0; while (n++ < r.N && (r.fl[k] & 1)) k = (k + 1) % r.N; return [r.x[k], r.z[k], Math.atan2(r.tz[k], r.tx[k])]; } var P = HS.routeOf(e); return [P.x[2], P.z[2], Math.atan2(P.tz[2], P.tx[2])]; };
  HS.byId = function (id) { return HS.EVENTS.concat(HS.RIVALS, HS.RINGS).filter(function (e) { return e.id === id; })[0]; };
  HS.LEVELS = [0, 0, 350, 1000, 2000, 3400, 5200, 7500, 10500, 14500, 20000];
  HS.TYPE = { sprint: ['Sprint', '#22d8e0'], drift: ['Drift run', '#3dff8f'], pad: ['Drift run', '#3dff8f'], duel: ['Duel', '#ff3d9a'], ring: ['Roundabout', '#ffb23d'] };
})();
