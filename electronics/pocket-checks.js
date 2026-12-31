// Checks for the pocket tool, and the wiring the simulator gets. Pure functions, no page code.
import { nets, pinsOf } from './checks.js?v=90867817';
/** Pin numbers the program names at its top, such as "SDA, SCL = 4, 5". */
export const pinsIn = (code) => { const o = {}; for (const m of (code || '').matchAll(/^([A-Z_][A-Z0-9_]*(?:[ \t]*,[ \t]*[A-Z_][A-Z0-9_]*)*)[ \t]*=[ \t]*(\w+(?:[ \t]*,[ \t]*\w+)*)[ \t]*(?:#.*)?$/gm)) { const k = m[1].split(',').map((x) => x.trim()), v = m[2].split(',').map((x) => Number(x.trim())); k.forEach((n, i) => { if (!(n in o) && Number.isInteger(v[i])) o[n] = v[i]; }); } return o; };
export const MAX_V = 18; // 3.3 V x 5.7, less a little
export function hardware(b, cat, pico) {
  const N = nets(b, cat, pico), P = (k) => b.parts.find((p) => cat[p.id].kind === k), brain = P('brain'), bat = P('battery'), screen = P('screen'), nfc = P('nfc'), ir = P('ir'), keys = P('keys'), div = P('divider'), clip = P('probe'), B = brain ? brain.uid + '.' : '?.';
  const same = (x, y) => N.same(x, y), G = B + 'GND#3', gnd = (k) => same(k, G), v = bat ? cat[bat.id].pack.v : 5, common = bat ? gnd(bat.uid + '.-') : true;
  const vsys = !brain ? 0 : bat ? (common && same(bat.uid + '.+', B + 'VSYS') ? v : 0) : 5; const batt = (k) => bat && same(k, bat.uid + '.+');
  const volts = (k) => (gnd(k) ? 0 : batt(k) ? v : same(k, B + 'VSYS') ? vsys : same(k, B + 'VBUS') ? 5 : same(k, B + '3V3(OUT)') ? 3.3 : null);
  const gp = (k) => { const r = N.find(k), m = r != null && (N.groups.get(r) || []).find((x) => x.startsWith(B + 'GP')); return m ? +m.slice(B.length + 2) : null; };
  const live = brain && vsys >= 1.8 && vsys <= 5.5, hw = { brain: live ? 1 : 0, vsys }, at = {}; // at: which Pico pin each signal reaches
  const fed = (p) => { const q = cat[p.id], x = volts(p.uid + '.' + q.supply.pin); return { x, ok: x != null && x >= q.supply.min - 0.05 && x <= q.supply.max + 0.05 && gnd(p.uid + '.GND') }; };
  if (screen) { at.screen = { sda: gp(screen.uid + '.SDA'), scl: gp(screen.uid + '.SCL') }; hw.screen = { ...at.screen, addr: cat[screen.id].i2c, on: fed(screen).ok ? 1 : 0 }; }
  if (nfc) { at.nfc = { sda: gp(nfc.uid + '.SDA'), scl: gp(nfc.uid + '.SCL') }; hw.reader = { ...at.nfc, addr: cat[nfc.id].i2c, on: fed(nfc).ok && cat[nfc.id].bus === 'i2c' ? 1 : 0 }; }
  if (ir) { at.IR = gp(ir.uid + '.OUT'); hw.ir = { out: at.IR, on: fed(ir).ok && at.IR != null ? 1 : 0 }; }
  if (keys) { hw.keys = {}; for (const n of ['NEXT', 'OK']) { const a = `${keys.uid}.${n}`, c = `${keys.uid}.${n} (other side)`; at[n] = gnd(c) ? gp(a) : gnd(a) ? gp(c) : null; hw.keys[n.toLowerCase()] = at[n]; } }
  if (clip) {
    const red = clip.uid + '.Red', E = div ? [['47k', 47], ['10k', 10]].map(([n, r]) => ({ n, r, a: `${div.uid}.${n}`, b: `${div.uid}.${n} (other end)` })) : []; let mid = null, top = null, low = null;
    for (const e of E) if (same(e.a, red) || same(e.b, red)) { const m = same(e.a, red) ? e.b : e.a; if (!same(m, red) && (gp(m) != null || !top)) { top = e; mid = m; } }
    const straight = gp(red) != null; if (straight) { mid = red; top = null; }
    if (mid) low = E.find((e) => e !== top && ((same(e.a, mid) && gnd(e.b)) || (same(e.b, mid) && gnd(e.a)))); const k = straight || !top ? 1 : low ? low.r / (low.r + top.r) : 1, pin = mid ? gp(mid) : null, back = gnd(clip.uid + '.Black');
    at.PROBE = pin; hw.probe = { pin, k, on: pin != null && back ? 1 : 0, hurt: k * MAX_V > 3.6 ? 1 : 0 }; Object.assign(at, { top, low, straight, back });
  }
  return { N, hw, at, vsys, volts, gnd, gp, same, batt, common, fed, B, brain, bat, screen, nfc, ir, keys, div, clip, tag: P('tag'), cells: P('cells') };
}
export function runPocket(b, cat, pico) {
  const list = [], say = (area, level, text, fix, parts = []) => list.push({ area, level, text, fix, parts: parts.filter(Boolean).map((p) => p.uid) }), H = hardware(b, cat, pico), { brain, bat, screen, nfc, ir, keys, div, clip, hw, at, N, B } = H, c = (p) => cat[p.id], num = { pocket: 1, gain: 0 }, want = pinsIn(b.code);
  if (!brain) { say('Parts', 'bad', 'There is no processor board.', 'Add the Raspberry Pi Pico.'); return { list, w: hw, num, N }; }
  if (!screen) say('Parts', 'bad', 'There is no screen, and the program stops without one.', 'Add the 0.96 inch screen.');
  if (!keys) say('Parts', 'bad', 'There are no buttons, so it stays on its first page.', 'Add the two small push buttons.');
  if (!ir) say('Parts', 'warn', 'There is no infrared receiver, so the REMOTE page never sees anything.', 'Add the TSOP38238.');
  if (!nfc) say('Parts', 'warn', 'There is no tag reader, so the TAG page can’t work.', 'Add the PiicoDev reader and its cable.');
  if (!clip) say('Parts', 'warn', 'There are no probe leads, so the PIN page reads nothing.', 'Add the probe leads and the resistors.');
  // power
  for (const n of ['3V3(OUT)', 'VSYS', 'VBUS']) if (H.gnd(B + n)) say('Power', 'bad', `${n} is wired straight to ground. That is a short circuit.`, `Remove the wire between ${n} and GND.`, [brain]);
  if (H.same(B + '3V3(OUT)', B + 'VSYS') || H.same(B + '3V3(OUT)', B + 'VBUS') || H.batt(B + '3V3(OUT)')) say('Power', 'bad', 'The Pico’s 3.3 V output is joined to a higher voltage.', 'Take that wire off 3V3(OUT).', [brain]);
  if (bat) {
    if (H.same(bat.uid + '.+', bat.uid + '.-')) say('Power', 'bad', 'Battery + and − are joined. That is a short circuit.', 'Remove that wire.', [bat]);
    if (H.batt(B + 'VBUS')) say('Power', 'bad', 'The batteries are on VBUS, the USB plug’s own 5 V pin.', 'Move battery + to VSYS.', [bat, brain]);
    if (!H.common) say('Power', 'bad', 'The battery’s minus and the Pico’s ground aren’t joined.', 'Wire battery − to any GND.', [bat, brain]); else if (!H.vsys && !H.batt(B + 'VBUS')) say('Power', 'bad', 'The Pico has no power.', 'Wire battery + to VSYS.', [bat, brain]); else if (H.vsys > 5.5) say('Power', 'bad', `Fresh batteries put ${H.vsys} V on VSYS. The Pico takes 5.5 V at most.`, 'Use three AAA cells.', [bat, brain]); else if (H.vsys) say('Power', 'ok', `Three fresh AAA cells give ${H.vsys} V. The Pico takes 1.8 to 5.5 V, so it needs no regulator.`, null, [bat, brain]);
    say('Power', 'warn', 'With the batteries on, plugging in USB pushes current back into them.', 'Switch the battery box off before you plug in USB.', [bat]);
    if (!H.cells) say('Parts', 'info', 'The battery box comes empty.', 'Add the AAA batteries, or use ones you have.');
  } else say('Power', 'info', 'No batteries, so it only runs from a USB plug.');
  for (let i = 0; i < 29; i++) { const k = B + 'GP' + i; if (N.find(k) == null) continue; for (const n of ['VSYS', 'VBUS']) if (H.same(k, B + n) || (n === 'VSYS' && H.batt(k))) { say('Voltage', 'bad', `GP${i} is joined to ${n} (${n === 'VBUS' ? 5 : H.vsys || 4.8} V). Pico pins take 3.3 V and will be damaged.`, 'Remove that wire.', [brain]); break; } }
  for (const p of [screen, nfc, ir]) {
    if (!p) continue; const q = c(p), S = q.supply, { x } = H.fed(p), nm = q.name.split(',')[0]; if (p === nfc && q.bus !== 'i2c') continue;
    if (!H.gnd(p.uid + '.GND')) say('Power', 'bad', `${nm} has no ground.`, 'Wire its GND to any GND on the Pico.', [p]);
    if (!x) say('Power', 'bad', `${nm} has no power.`, `Wire its ${S.pin} to 3V3(OUT).`, [p]); else if (x > S.max + 0.05) say('Power', 'bad', `${nm} gets ${x} V but takes ${S.max} V at most.`, `Move ${S.pin} to 3V3(OUT).`, [p]); else if (x < S.min - 0.05) say('Power', 'bad', `${nm} gets ${x} V and needs ${S.min} V.`, 'Swap it for the TSOP38238, which runs on 3.3 V.', [p]); else if (p === ir && x > 3.6) say('Voltage', 'bad', `The receiver runs on ${x} V, so its output sends ${x} V into GP${at.IR ?? '?'}. That pin takes 3.3 V.`, 'Move VS to 3V3(OUT).', [ir, brain]); else say('Power', 'ok', `${nm} gets ${x} V. It takes ${S.min} to ${S.max} V.`, null, [p]);
  }
  const load = (screen ? 24 : 0) + (nfc ? c(nfc).ma.on : 0) + (ir ? 1 : 0); num.rail = load; say('Power', 'ok', `Worst case on the Pico’s 3.3 V output is ${load} mA. It can give away 300 mA.`);
  // the shared bus
  if (nfc && c(nfc).bus !== 'i2c') say('Wiring', 'bad', 'This reader talks SPI. The program talks I2C, so it will never find it.', 'Swap it for the PiicoDev reader.', [nfc]);
  for (const [p, k] of [[screen, 'screen'], [nfc, 'nfc']]) {
    if (!p || c(p).bus === 'spi') continue; const s = at[k], nm = c(p).name.split(',')[0], a = want.SDA ?? 4, z = want.SCL ?? 5; if (s.sda === a && s.scl === z) say('Wiring', 'ok', `${nm} is on GP${a} and GP${z}, where the program looks.`, null, [p]); else if (s.sda === z && s.scl === a) say('Wiring', 'bad', `SDA and SCL are swapped on ${nm}.`, 'Swap those two wires.', [p]); else say('Wiring', 'bad', `${nm}: SDA is on ${s.sda == null ? 'nothing' : 'GP' + s.sda} and SCL on ${s.scl == null ? 'nothing' : 'GP' + s.scl}. The program uses GP${a} and GP${z}.`, `Wire SDA to GP${a} and SCL to GP${z}.`, [p]);
  }
  if (screen && nfc && c(nfc).i2c) c(screen).i2c === c(nfc).i2c ? say('Wiring', 'bad', 'The screen and the reader have the same address.', 'Change the switches on the reader.', [screen, nfc]) : say('Wiring', 'ok', 'The screen (0x3C) and the reader (0x2C) can share two wires.', null, [screen, nfc]);
  // single signals
  const used = new Map(); if (want.SDA != null) used.set(want.SDA, 'SDA'); if (want.SCL != null) used.set(want.SCL, 'SCL');
  const sig = (p, n, g, label, miss, fix) => { const w = want[n]; if (g == null) return say('Wiring', 'bad', miss, fix(w), [p]); if (used.has(g)) say('Wiring', 'bad', `GP${g} is used twice: ${used.get(g)} and ${label}.`, 'Move one of them.', [p]); used.set(g, label); if (w != null && g !== w) say('Wiring', 'bad', `${label} is on GP${g}. The program uses GP${w}.`, `Move the wire to GP${w}, or change the number at the top of the program.`, [p]); else say('Wiring', 'ok', `${label} is on GP${g}, where the program looks.`, null, [p]); };
  if (ir) sig(ir, 'IR', at.IR, 'The receiver’s OUT', 'The receiver’s OUT leg isn’t on a Pico pin.', (w) => `Wire OUT to GP${w ?? 16}. From the front the legs are OUT, GND, VS.`);
  if (keys) for (const n of ['NEXT', 'OK']) sig(keys, n, at[n], `The ${n} button`, `The ${n} button isn’t between a Pico pin and ground, so pressing it does nothing.`, (w) => `Wire one side to GP${w ?? '?'} and the other to GND.`);
  // the probe
  if (clip) {
    if (at.PROBE == null) say('Probe', 'bad', 'The red lead doesn’t reach a Pico pin.', 'Run it through the 47k resistor to GP26.', [clip, div]);
    else {
      const k = hw.probe.k, dead = k === 1; if (dead) say('Probe', 'bad', at.straight ? 'The red lead goes straight into the Pico. Anything over 3.3 V would kill it.' : 'The 10k resistor doesn’t join the pin to ground, so the full voltage reaches the Pico. Touching 5 V would kill it.', at.straight ? 'Put the 47k in the way, and the 10k from the pin to GND.' : 'Wire the 10k from the probe pin to GND.', [clip, div]); else if (k > 0.5) say('Probe', 'bad', 'The two resistors are the wrong way round, so 5 V on the probe puts 4.1 V on the pin.', 'The 47k goes to the red lead and the 10k to GND.', [div]); else say('Probe', 'ok', `The resistors cut the voltage by 5.7, so 12 V on the probe is 2.1 V at the Pico.`, null, [div, clip]);
      if (![26, 27, 28].includes(at.PROBE)) say('Probe', 'bad', `GP${at.PROBE} can’t measure voltage. Only GP26, 27 and 28 can.`, 'Move it to GP26.', [brain]); else sig(clip, 'PROBE', at.PROBE, 'The probe', '', () => '');
    }
    if (!at.back) say('Probe', 'bad', 'The black lead isn’t joined to ground, so readings mean nothing.', 'Wire it to a GND on the Pico.', [clip]);
    say('Probe', 'warn', `It’s for low-voltage boards, ${MAX_V} V at most. Never use it on mains power, or inside anything plugged into the wall.`, 'Clip black to the board’s ground before you touch anything with red.', [clip]); say('Probe', 'info', 'It can’t tell ground from a pin that isn’t connected to anything. Both read 0 V.');
  }
  if (nfc) say('Tags', 'info', `It reads a sticker up to about 26 mm away.${H.tag ? '' : ' You have no sticker in the list to try it with.'} It leaves bank and access cards alone, and never writes to one.`);
  if (ir) say('Remotes', 'info', 'The program knows three kinds of remote code: NEC (LG and many others), Samsung and Sony. Others show up as unknown.');
  if (bat) { const base = 27.65 + (screen ? 12 : 0) + (nfc ? 13.5 : 0) + (ir ? 0.4 : 0), tag = nfc ? 9 : 0, I = (m) => (m * 3.3) / 0.85 / 4.0, [lo, hi] = c(bat).pack.mah; num.range = [lo / I(base + tag), hi / I(base)]; say('Battery', 'ok', `Runs about ${Math.round(num.range[0])} to ${Math.round(num.range[1])} hours on one set.`, null, [bat]); say('Build', 'warn', 'The shop doesn’t say if the battery box’s plug has pins or sockets.', 'Your two packs of jumper wires cover both.', [bat]); }
  if (!b.parts.some((p) => c(p).kind === 'breadboard')) say('Build', 'warn', 'There is no breadboard, and most of these wires share ground and 3.3 V.', 'Add the 400 hole breadboard.'); else say('Build', 'info', 'The Pico, buttons, receiver and resistors fit on the one breadboard. The screen and reader sit beside it on their wires.');
  if (nfc && c(nfc).bus === 'spi') say('Build', 'warn', 'You need to solder this reader’s pins on.', null, [nfc]); else say('Build', 'ok', 'Nothing here needs soldering.');
  say('Build', 'info', 'The case in the 3D view is only drawn. It isn’t in the parts list.');
  return { list, w: hw, num, N };
}
