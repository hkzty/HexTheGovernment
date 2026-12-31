// Pure build checks. No page code in here, so tests can run it in Node.
// A build: { parts:[{uid,id}], wires:[[uid,pin,uid,pin]], stack:bool, set:{tx,preset,hours} }
import { runRobot } from './robot-checks.js?v=76983cb7';
import { runPocket } from './pocket-checks.js?v=76983cb7';
import { runConsole } from './console-checks.js?v=76983cb7';
import { runVr } from './vr-checks.js?v=76983cb7';
import { runGlasses } from './glasses-checks.js?v=76983cb7';
import { runKnob } from './knob-checks.js?v=76983cb7';
/** The newer builds put their own checks here (packs.js). */
export const RUN = {};
export const LIMIT_EIRP = 14; // dBm = 25 mW, the cautious reading of the 2025 class licence for one fixed LoRa channel
export const BAND = [915, 928];
export const WANT = { sck: 'GP10', mosi: 'GP11', miso: 'GP12', cs: 'GP3', reset: 'GP15', busy: 'GP2', dio1: 'GP20', sda: 'GP4', scl: 'GP5', button: 'GP17' };
const SIGNAL = { sck: 'clock', mosi: 'data out', miso: 'data in', cs: 'select', reset: 'reset', busy: 'busy', dio1: 'interrupt' };
export const pinsOf = (p, pico) => (p.pins40 ? pico.map((x) => x.n + (/GND|AGND/.test(x.n) ? '#' + x.pin : '')) : (p.pins || []).map((x) => x[0]));
const isGnd = (n) => /^(A?GND)/.test(n) || n === '-';
const mW = (dbm) => 10 ** (dbm / 10);

export function nets(b, cat, pico) {
  const up = new Map(), find = (k) => { while (up.get(k) !== k) k = up.get(k); return k; }, add = (k) => up.has(k) || up.set(k, k), join = (x, y) => { add(x); add(y); up.set(find(x), find(y)); };
  const of = (id) => b.parts.find((p) => p.id === id), brain = b.parts.find((p) => cat[p.id].kind === 'brain'), radio = b.parts.find((p) => cat[p.id].stack);
  for (const p of b.parts) { const ps = pinsOf(cat[p.id], pico); ps.forEach((n) => add(p.uid + '.' + n)); if (cat[p.id].pins40) { const g = ps.filter((n) => isGnd(n)); g.forEach((n) => join(p.uid + '.' + g[0], p.uid + '.' + n)); } }
  if (b.stack && brain && radio) pinsOf(cat.pico, pico).forEach((n) => join(brain.uid + '.' + n, radio.uid + '.' + n));
  for (const [a, x, c, y] of b.wires) join(a + '.' + x, c + '.' + y);
  const groups = new Map(); for (const k of up.keys()) { const r = find(k); (groups.get(r) || groups.set(r, []).get(r)).push(k); }
  return { find: (k) => (up.has(k) ? find(k) : null), groups, same: (x, y) => up.has(x) && up.has(y) && find(x) === find(y), brain, radio, of };
}
/** Which Pico pin each signal really reaches. This is what the simulator gets. */
export function wiring(b, cat, pico) {
  const N = nets(b, cat, pico), { brain, radio } = N; if (!brain) return { N, w: null };
  const B = brain.uid + '.', gp = (key) => { const r = N.find(key); if (r == null) return null; const m = (N.groups.get(r) || []).find((k) => k.startsWith(B + 'GP')); return m ? +m.slice(B.length + 2) : null; };
  const on = (key, names) => names.some((n) => N.same(key, B + n)), G = pinsOf(cat.pico, pico).filter(isGnd);
  const w = {};
  if (radio) { const s = cat[radio.id].sig, R = radio.uid + '.'; w.lora = { power: on(R + '3V3(OUT)', ['3V3(OUT)']) && G.some((g) => N.same(R + g, B + g) || G.some((h) => N.same(R + g, B + h))) }; for (const k in s) w.lora[k] = gp(R + s[k]); }
  for (const p of b.parts) { const c = cat[p.id], P = p.uid + '.'; if (c.i2c && !w[c.kind]) w[c.kind] = { addr: c.i2c, sda: gp(P + 'SDA'), scl: gp(P + 'SCL'), power: on(P + c.supply.pin, ['3V3(OUT)', 'VSYS', 'VBUS']) && on(P + 'GND', G) }; }
  const sw = b.parts.find((p) => cat[p.id].kind === 'button');
  if (sw) { const a = gp(sw.uid + '.A'), c = gp(sw.uid + '.B'), ga = on(sw.uid + '.A', G), gb = on(sw.uid + '.B', G); w.button = { pin: a != null && gb ? a : c != null && ga ? c : null }; }
  return { N, w };
}
export function run(b, cat, pico) {
  if (b.type === 'robot') return runRobot(b, cat, pico);
  if (b.type === 'pocket') return runPocket(b, cat, pico);
  if (b.type === 'console') return runConsole(b, cat, pico);
  if (b.type === 'vr') return runVr(b, cat, pico);
  if (b.type === 'glasses') return runGlasses(b, cat, pico);
  if (b.type === 'knob') return runKnob(b, cat, pico);
  if (RUN[b.type]) return RUN[b.type](b, cat, pico);
  const out = [], say = (area, level, text, fix, parts = []) => out.push({ area, level, text, fix, parts }), has = (k) => b.parts.filter((p) => cat[p.id].kind === k), c = (p) => cat[p.id];
  const { N, w } = wiring(b, cat, pico), ready = has('ready')[0];
  const brain = has('brain')[0], radio = has('radio')[0];
  if (!brain && !ready) { say('Parts', 'bad', 'There is no processor board.', 'Add the Raspberry Pi Pico.'); return { list: out, w: null, num: {} }; }
  if (ready && !brain) { say('Parts', 'info', 'The ready-made kit is one plugged-together unit, so there is nothing to wire. Its chip has no open simulator that runs this firmware, so only the sums and fit are checked.'); }
  if (brain && !radio) say('Parts', 'bad', 'There is no radio, so it can’t join a mesh.', 'Add the 915 MHz LoRa board.');
  const tx = b.set.tx, ant = has('antenna')[0], lead = has('lead')[0], num = {};
  if (brain) {
    const B = brain.uid + '.', G = pinsOf(cat.pico, pico).filter(isGnd), g0 = B + G[0];
    // rails
    const rails = [['VBUS', 5], ['VSYS', 4.7], ['3V3(OUT)', 3.3]];
    for (const [n] of rails) if (N.same(B + n, g0)) say('Power', 'bad', `${n} is wired straight to ground. That is a short circuit.`, `Remove the wire between ${n} and GND.`, [brain.uid]);
    for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) if (N.same(B + rails[i][0], B + rails[j][0])) say('Power', 'bad', `${rails[i][0]} and ${rails[j][0]} are joined, so ${rails[i][1]} V meets ${rails[j][1]} V.`, 'Take one of those wires off.', [brain.uid]);
    for (const p of b.parts) {
      const q = c(p); if (!q.pins || !q.supply || q.stack) continue; const P = p.uid + '.', r = rails.find(([n]) => N.same(P + q.supply.pin, B + n)), gnd = N.same(P + 'GND', g0);
      if (!r) say('Power', 'bad', `${q.name} has no power.`, `Wire its ${q.supply.pin} to 3V3(OUT).`, [p.uid]);
      else if (r[1] > q.supply.max + 0.05) say('Power', 'bad', `${q.name} gets ${r[1]} V but takes ${q.supply.max} V at most.`, `Move ${q.supply.pin} from ${r[0]} to 3V3(OUT).`, [p.uid]);
      else if (r[1] < q.supply.min - 0.05) say('Power', 'bad', `${q.name} gets ${r[1]} V and needs ${q.supply.min} V.`, 'Use a higher rail.', [p.uid]);
      if (!gnd) say('Power', 'bad', `${q.name} has no ground.`, 'Wire its GND to any GND on the Pico.', [p.uid]);
      if (r && gnd && r[1] <= q.supply.max + 0.05) say('Power', 'ok', `${q.name} gets ${r[1]} V. It takes ${q.supply.min} to ${q.supply.max} V.`, null, [p.uid]);
      for (const [n, t] of q.pins) if (t === 'io') for (const [rn, v] of rails) if (N.same(P + n, B + rn) || N.same(P + n, g0)) { say('Power', 'bad', `${n} on ${q.name} is on ${N.same(P + n, g0) ? 'ground' : rn}, not a signal pin.`, `Move ${n} to a GP pin.`, [p.uid]); break; }
    }
    // 5 V on a GPIO
    for (let i = 0; i < 29; i++) if (N.find(B + 'GP' + i) != null) for (const [n, v] of rails) if (N.same(B + 'GP' + i, B + n) && v > 3.4) say('Voltage', 'bad', `GP${i} is joined to ${n} (${v} V). Pico pins take 3.3 V and will be damaged.`, 'Remove that wire.', [brain.uid]);
    // rail load
    const load = b.parts.reduce((s, p) => { const m = c(p).ma || {}, P = p.uid + '.'; if (c(p).stack) return s + (tx > 17 ? 118 : tx > 14 ? 58 : 45); return c(p).pins && c(p).supply && N.same(P + c(p).supply.pin, B + '3V3(OUT)') ? s + (m.lit || m.on || 0) : s; }, 0);
    num.rail = load; say('Power', load > 300 ? 'bad' : 'ok', `Worst case on the Pico’s 3.3 V output is ${Math.round(load)} mA. It can give away 300 mA.`, load > 300 ? 'Power something from its own supply.' : null);
    // radio wiring
    if (radio) {
      const L = w.lora; if (!L.power) say('Wiring', 'bad', 'The LoRa board has no power or no ground from the Pico.', 'Plug the Pico into the LoRa board, or wire 3V3(OUT) and GND.', [radio.uid]);
      const off = Object.keys(SIGNAL).filter((k) => 'GP' + L[k] !== WANT[k]);
      if (!off.length) say('Wiring', 'ok', 'All seven radio signals reach the pins this firmware expects.', null, [radio.uid]);
      for (const k of off) say('Wiring', 'bad', `Radio ${SIGNAL[k]} ${L[k] == null ? 'isn’t connected' : 'is on GP' + L[k]}. The firmware looks on ${WANT[k]}.`, `Wire ${c(radio).sig[k]} on the LoRa board to ${WANT[k]} on the Pico.`, [radio.uid]);
    }
    const i2c = b.parts.filter((p) => c(p).i2c); const used = new Map();
    for (const p of i2c) {
      const s = { sda: null, scl: null }; const P = p.uid + '.', rr = (n) => { const m = (N.groups.get(N.find(P + n)) || []).find((k) => k.startsWith(B + 'GP')); return m ? m.slice(B.length) : null; }; s.sda = rr('SDA'); s.scl = rr('SCL');
      if (s.sda === WANT.sda && s.scl === WANT.scl) say('Wiring', 'ok', `${c(p).name} is on the firmware’s I2C pins, GP4 and GP5.`, null, [p.uid]);
      else if (s.sda === WANT.scl && s.scl === WANT.sda) say('Wiring', 'bad', `SDA and SCL are swapped on ${c(p).name}.`, 'Swap those two wires.', [p.uid]);
      else say('Wiring', 'bad', `${c(p).name}: SDA is on ${s.sda || 'nothing'} and SCL on ${s.scl || 'nothing'}. The firmware looks on GP4 and GP5.`, 'Wire SDA to GP4 and SCL to GP5.', [p.uid]);
      if (used.has(c(p).i2c)) say('Wiring', 'bad', `Two parts share I2C address 0x${c(p).i2c.toString(16)}.`, 'Change one address or drop one part.', [p.uid]); used.set(c(p).i2c, 1);
    }
    // two parts on one GPIO
    const taken = {}; if (radio) for (const k in SIGNAL) if (w.lora[k] != null) taken[w.lora[k]] = `the radio’s ${SIGNAL[k]}`;
    for (const p of b.parts) if (c(p).pins && !c(p).stack) for (const [n, t] of c(p).pins) if (t === 'io' || t === 'sw') { const m = (N.groups.get(N.find(p.uid + '.' + n)) || []).find((k) => k.startsWith(B + 'GP')); if (m) { const g = m.slice(B.length + 2); if (taken[g] && !(c(p).i2c && /SDA|SCL/.test(n) && taken[g] === n)) say('Wiring', 'bad', `GP${g} is used twice: by ${taken[g]} and by ${n} on ${c(p).name}.`, 'Move one of them.', [p.uid]); taken[g] ??= c(p).i2c ? n : `${n} on ${c(p).name}`; } }
    const sw = has('button')[0]; if (sw) w.button.pin === 17 ? say('Wiring', 'ok', 'The button pulls GP17 to ground, which is the firmware’s button pin.', null, [sw.uid]) : say('Wiring', 'bad', w.button.pin == null ? 'The button isn’t between a GP pin and ground.' : `The button is on GP${w.button.pin}. The firmware reads GP17.`, 'Wire one side to GP17 and the other to GND.', [sw.uid]);
    const gps = has('gps')[0]; if (gps) say('Firmware', 'warn', 'The standard Pico firmware has GPS left out, so this module would sit there drawing 47 mA and doing nothing.', 'Leave it off, or compile your own firmware with GPS turned on.', [gps.uid]);
    if (!has('screen')[0]) say('Firmware', 'info', 'No screen. The node still relays, but you need a computer on USB to read messages.');
    say('Firmware', 'warn', 'The Pico has no Bluetooth, so your phone can’t talk to it wirelessly. You read and send over USB from a computer.', 'For a node that pairs with a phone, use the ready-made XIAO nRF52840 kit.');
    const joints = b.wires.length; if (joints && b.stack) say('Build', 'info', `The Pico plugs into the LoRa board, which hides its pins. These ${joints} wires solder to the pads on top of the Pico.`);
  }
  // radio path
  const rf = radio || ready; if (rf) {
    const band = c(rf).band, ok = band[0] <= BAND[0] && band[1] >= BAND[1];
    if (ok) say('Radio', 'ok', `${c(rf).name} covers ${band[0]} to ${band[1]} MHz. Ours is 915 to 928.`, null, [rf.uid]);
    else say('Radio', 'bad', `${c(rf).name} is made for ${band[0]} to ${band[1]} MHz. In Australia this mesh uses 915 to 928 MHz.`, 'Swap it for the 915 MHz version.', [rf.uid]);
    if (!ant && !ready) say('Radio', 'bad', 'No antenna. Transmitting without one can kill the radio chip.', 'Add an antenna before you power it.', [rf.uid]);
    if (ant) {
      const a = c(ant), A = a.band; const direct = a.rf === c(rf).rf; const viaLead = lead && c(lead).rfa === c(rf).rf && a.rf === 'SMA male' && c(lead).rfb === 'SMA female';
      if (ready) { if (a.rf !== 'IPEX') say('Radio', lead ? 'ok' : 'bad', lead ? 'The lead joins the kit’s IPEX socket to the SMA antenna.' : 'That antenna is SMA and the kit’s socket is IPEX.', lead ? null : 'Add the IPEX to SMA lead.', [ant.uid]); }
      else if (direct || viaLead) say('Radio', 'ok', direct ? 'The antenna clips straight onto the board.' : 'Board to lead to antenna: IPEX, then SMA. They mate.', null, [ant.uid]);
      else say('Radio', 'bad', `The antenna’s ${a.rf} plug doesn’t fit the board’s ${c(rf).rf} socket.`, 'Add the IPEX to SMA lead that comes with the LoRa board.', [ant.uid]);
      if (!A) say('Radio', 'warn', 'The antenna in the box has no stated band, and may be the 868 MHz one.', 'Use the 902 to 928 MHz whip.', [ant.uid]);
      else if (A[0] <= BAND[0] && A[1] >= BAND[1]) say('Radio', 'ok', `The antenna is made for ${A[0]} to ${A[1]} MHz.`, null, [ant.uid]);
      else say('Radio', 'bad', `The antenna is made for ${A[0]} to ${A[1]} MHz. At 915 it reflects power back into the radio.`, 'Swap it for a 902 to 928 MHz antenna.', [ant.uid]);
    }
    const gain = ant ? c(ant).gain : ready ? 2 : 0, e = tx + gain; num.eirp = e; num.gain = gain; num.txOk = Math.floor(LIMIT_EIRP - gain);
    if (e <= LIMIT_EIRP + 0.05) say('Rules', 'ok', `${tx} dBm plus ${gain} dBi of antenna radiates ${Math.round(mW(e))} mW. The cautious limit is 25 mW.`);
    else if (e <= 30) say('Rules', 'warn', `${tx} dBm plus ${gain} dBi radiates ${Math.round(mW(e))} mW. The class licence allows up to 1 W only if the signal passes a peak-density test, and we found none published for this radio.`, `Set the radio to ${num.txOk} dBm to stay under 25 mW.`);
    else say('Rules', 'bad', `${Math.round(mW(e))} mW is over the 1 W ceiling.`, `Set the radio to ${num.txOk} dBm.`);
    say('Rules', 'info', 'The European 868 MHz setting isn’t yours to use: phone companies hold that band here.');
  }
  // battery
  const bat = has('battery')[0]; let avg;
  if (ready && !brain) avg = c(ready).ma.avg;
  else { const rx = radio ? 5.3 : 0, scr = has('screen')[0] ? 2 : 0, gp = has('gps')[0] ? 47 : 0, sn = has('sensor')[0] ? 0.7 : 0, duty = b.set.duty / 100; const i33 = cat.pico.ma.awake + rx + scr + gp + sn + duty * (tx > 17 ? 118 : 45); avg = (i33 * 3.3) / 0.85 / 3.7; }
  num.avg = avg;
  if (bat) {
    const q = c(bat), sock = radio && c(radio).batt; num.mah = q.mah; num.hours = (q.mah * 0.85) / avg;
    if (sock) { if (sock.pitch === q.pitch) say('Battery', 'ok', `The battery plug (${q.plug}) fits the board’s socket.`, null, [bat.uid]); else say('Battery', 'bad', `The battery has a ${q.plug} plug. The board’s socket is ${sock.plug}, so it won’t go in.`, 'Use the battery from the LoRa board’s box, or change the plug.', [bat.uid]);
      say('Battery', 'warn', 'No maker publishes which battery pin is positive, and plugs differ. Backwards kills the board.', 'Meter the plug against the board’s + mark before you push it in.', [bat.uid]);
      const rate = c(radio).charge / q.mah; say('Battery', rate > 1 ? 'bad' : 'ok', `It charges at about ${c(radio).charge} mA, which is ${rate.toFixed(2)} times the battery’s capacity per hour. Up to 1 is normal.`, rate > 1 ? 'Use a bigger battery.' : null, [bat.uid]);
      say('Battery', 'info', 'The charger has no temperature sensor. Don’t charge it below 0 °C or in a hot car.'); }
    if (ready && !sock) say('Battery', 'warn', 'The kit has solder pads instead of a battery socket.', 'Solder the lead: minus is the pad nearest the USB plug.', [bat.uid]);
    const lo = num.hours * 0.7, hi = num.hours * 1.3; num.range = [lo, hi]; say('Battery', lo < 12 && !ready ? 'warn' : 'ok', `Runs about ${fmtH(lo)} to ${fmtH(hi)} on ${q.mah} mAh, at roughly ${Math.round(avg)} mA.`, lo < 12 && !ready ? 'This firmware never lets the Pico sleep. Keep it on USB, or use the XIAO nRF52840 kit.' : null, [bat.uid]);
  } else say('Battery', 'info', 'No battery, so it runs only on USB.');
  // fit
  const box = has('box')[0]; if (box) { const f = pack(b, cat); num.fit = f; if (f.ok) say('Fit', 'ok', `Everything fits inside the ${c(box).name.toLowerCase()}, with ${Math.round(f.free * 100)}% of the space left for wires.`, null, [box.uid]); else say('Fit', 'bad', `${f.miss} doesn’t fit in the ${c(box).name.toLowerCase()}.`, 'Pick a bigger box or a smaller part.', [box.uid]);
    if (f.ok && f.free < 0.45) say('Fit', 'warn', 'That is tight once wires and plugs are in.', 'Consider the next box up.'); say('Fit', 'info', 'Wall thickness and a few part sizes are assumed. Measure before you drill.'); }
  else say('Fit', 'info', 'No box chosen.');
  return { list: out, w, num, N };
}
export const fmtH = (h) => (h < 36 ? `${Math.round(h)} hours` : `${(h / 24).toFixed(h < 72 ? 1 : 0)} days`);
/** Boxes in a box: tries corners, biggest part first, six ways round. Returns positions for the 3D view. */
export function pack(b, cat, wall = 3) {
  const box = b.parts.find((p) => cat[p.id].kind === 'box'); const [X, Z, Y] = cat[box.id].mm.map((v) => v - wall * 2), items = [];
  const stacked = b.stack && b.parts.some((p) => cat[p.id].stack) && b.parts.some((p) => p.id === 'pico');
  for (const p of b.parts) { const q = cat[p.id]; if (['box', 'wire', 'cable'].includes(q.kind) || q.outside || q.kind === 'lead') continue; if (stacked && p.id === 'pico') continue; const [l, w, h] = q.mm; items.push({ uid: p.uid, name: q.name, d: q.stack && stacked ? [l, w, 21] : [l, w, h] }); }
  items.sort((a, c) => c.d[0] * c.d[1] * c.d[2] - a.d[0] * a.d[1] * a.d[2]);
  const pts = [[0, 0, 0]], put = [], gap = 1; let vol = 0;
  for (const it of items) {
    const [l, w, h] = it.d, turns = [[l, w, h], [w, l, h], [l, h, w], [h, l, w], [w, h, l], [h, w, l]]; let best = null;
    for (const [x, y, z] of pts) for (const [dx, dz, dy] of turns) { if (x + dx > X || y + dy > Y || z + dz > Z) continue; if (put.some((q) => x < q.x + q.dx + gap && x + dx + gap > q.x && y < q.y + q.dy + gap && y + dy + gap > q.y && z < q.z + q.dz + gap && z + dz + gap > q.z)) continue; const s = y * 1e4 + (x + dx) + (z + dz) + dy * 3; if (!best || s < best.s) best = { s, x, y, z, dx, dy, dz }; }
    if (!best) return { ok: false, miss: it.name, put, free: 0, inner: [X, Y, Z] };
    put.push({ uid: it.uid, ...best }); vol += l * w * h; pts.push([best.x + best.dx + gap, best.y, best.z], [best.x, best.y + best.dy + gap, best.z], [best.x, best.y, best.z + best.dz + gap]);
  }
  return { ok: true, put, free: 1 - vol / (X * Y * Z), inner: [X, Y, Z] };
}
