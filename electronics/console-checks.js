// Checks for the game console, and the wiring its simulator gets. Pure functions, no page code.
import { hardware as base, pinsIn } from './pocket-checks.js?v=996c0f96';
export const KEYS = ['UP', 'DOWN', 'LEFT', 'RIGHT', 'A', 'B', 'START', 'SOUND'], LCD = ['CLK', 'DIN', 'CS', 'DC', 'RST', 'BL'];
const DO = { CLK: 'the clock', DIN: 'the picture data', CS: 'the select line', DC: 'the line that tells commands from picture', RST: 'reset', BL: 'the light' };
export function hardware(b, cat, pico) {
  const H = base(b, cat, pico), { hw, at, gp, gnd, same, fed, B } = H, P = (k) => b.parts.find((p) => cat[p.id].kind === k), lcd = P('screen'), keys = P('keys'), buz = P('buzzer'); H.buz = buz; H.board2 = P('board2');
  for (const n of KEYS) at[n] = null; hw.keys = {}; delete hw.screen; hw.buzzer = null;
  if (lcd) { for (const n of LCD) at[n] = gp(`${lcd.uid}.${n}`); const lit = same(`${lcd.uid}.BL`, B + '3V3(OUT)'), rst = same(`${lcd.uid}.RST`, B + '3V3(OUT)'); at.lit = lit; at.held = rst; hw.screen = { on: fed(lcd).ok ? 1 : 0, sck: at.CLK, din: at.DIN, cs: at.CS, dc: at.DC, rst: at.RST, bl: lit ? 'on' : at.BL, drv: cat[lcd.id].drv }; }
  if (keys) for (const n of KEYS) { const x = `${keys.uid}.${n}`, y = `${keys.uid}.${n} (other side)`; at[n] = gnd(y) ? gp(x) : gnd(x) ? gp(y) : null; if (at[n] != null) hw.keys[n.toLowerCase()] = at[n]; }
  if (buz) { at.BUZZER = gnd(buz.uid + '.-') ? gp(buz.uid + '.+') : gnd(buz.uid + '.+') ? gp(buz.uid + '.-') : null; hw.buzzer = { on: at.BUZZER != null ? 1 : 0, pin: at.BUZZER, active: cat[buz.id].active ? 1 : 0 }; }
  return H;
}
export function runConsole(b, cat, pico) {
  const list = [], say = (area, level, text, fix, parts = []) => list.push({ area, level, text, fix, parts: parts.filter(Boolean).map((p) => p.uid) }), H = hardware(b, cat, pico), { brain, bat, screen, keys, buz, board2, hw, at, N, B } = H, c = (p) => cat[p.id], num = { console: 1, gain: 0 }, want = pinsIn(b.code);
  if (!brain) { say('Parts', 'bad', 'There is no processor board.', 'Add the Raspberry Pi Pico.'); return { list, w: hw, num, N }; }
  if (!screen) say('Parts', 'bad', 'There is no screen, so there is nothing to see.', 'Add the 1.69 inch colour screen.');
  if (!keys) say('Parts', 'bad', 'There are no buttons, so you can’t start a game.', 'Add the eight push buttons.');
  if (!buz) say('Parts', 'info', 'There is no buzzer, so it plays silently.', 'Add the buzzer that plays notes, 34 cents.');
  // power
  for (const n of ['3V3(OUT)', 'VSYS', 'VBUS']) if (H.gnd(B + n)) say('Power', 'bad', `${n} is wired straight to ground. That is a short circuit.`, `Remove the wire between ${n} and GND.`, [brain]);
  if (H.same(B + '3V3(OUT)', B + 'VSYS') || H.same(B + '3V3(OUT)', B + 'VBUS') || H.batt(B + '3V3(OUT)')) say('Power', 'bad', 'The Pico’s 3.3 V output is joined to a higher voltage.', 'Take that wire off 3V3(OUT).', [brain]);
  if (bat) {
    if (H.same(bat.uid + '.+', bat.uid + '.-')) say('Power', 'bad', 'Battery + and − are joined. That is a short circuit.', 'Remove that wire.', [bat]);
    if (H.batt(B + 'VBUS')) say('Power', 'bad', 'The batteries are on VBUS, the USB plug’s own 5 V pin.', 'Move battery + to VSYS.', [bat, brain]);
    if (!H.common) say('Power', 'bad', 'The battery’s minus and the Pico’s ground aren’t joined.', 'Wire battery − to any GND.', [bat, brain]); else if (!H.vsys && !H.batt(B + 'VBUS')) say('Power', 'bad', 'The Pico has no power.', 'Wire battery + to VSYS.', [bat, brain]); else if (H.vsys > 5.5) say('Power', 'bad', `Fresh batteries put ${H.vsys} V on VSYS. The Pico takes 5.5 V at most.`, 'Use three AAA cells.', [bat, brain]); else if (H.vsys) say('Power', 'ok', `Three fresh AAA cells give ${H.vsys} V. The Pico takes 1.8 to 5.5 V, so it needs no regulator.`, null, [bat, brain]);
    say('Power', 'warn', 'With the batteries on, plugging in USB pushes current back into them.', 'Switch the battery box off before you plug in USB.', [bat]); if (!H.cells) say('Parts', 'info', 'The battery box comes empty.', 'Add the AAA batteries, or use ones you have.');
  } else say('Power', 'info', 'No batteries, so it only runs from a USB plug.');
  for (let i = 0; i < 29; i++) { const k = B + 'GP' + i; if (N.find(k) == null) continue; for (const n of ['VSYS', 'VBUS']) if (H.same(k, B + n) || (n === 'VSYS' && H.batt(k))) { say('Voltage', 'bad', `GP${i} is joined to ${n} (${n === 'VBUS' ? 5 : H.vsys || 4.8} V). Pico pins take 3.3 V and will be damaged.`, 'Remove that wire.', [brain]); break; } }
  // the screen
  const used = new Map(), clash = (g, label, p) => { if (used.has(g)) { say('Wiring', 'bad', `GP${g} is used twice: ${used.get(g)} and ${label}.`, 'Move one of them.', [p]); return true; } used.set(g, label); return false; };
  if (screen) {
    const { x } = H.fed(screen), S = c(screen).supply, v = c(screen).name.split(',')[0]; if (!H.gnd(screen.uid + '.GND')) say('Power', 'bad', 'The screen has no ground.', 'Wire its GND to any GND on the Pico.', [screen]);
    if (!x) say('Power', 'bad', 'The screen has no power.', 'Wire its VCC to 3V3(OUT).', [screen]); else if (x > S.max + 0.05) say('Power', 'bad', `The screen gets ${x} V but takes ${S.max} V at most.`, 'Move VCC to 3V3(OUT).', [screen]); else if (x > 3.6) say('Power', 'warn', `The screen gets ${x} V while the Pico’s signals are 3.3 V. Its maker wants the two to match.`, 'Move VCC to 3V3(OUT).', [screen]); else say('Power', 'ok', `The screen gets ${x} V, the same as the Pico’s signals.`, null, [screen]);
    if (c(screen).drv !== 'ST7789') say('Parts', 'bad', `This screen has an ${c(screen).drv}S chip and ${c(screen).px.join(' × ')} dots. The program draws 240 × 280 on an ST7789.`, 'Swap it for the 1.69 inch screen.', [screen]);
    const done = new Set(), need = (n) => want[n];
    for (const n of LCD) for (const m of LCD) if (n < m && !done.has(n) && !done.has(m) && at[n] != null && at[m] != null && need(n) !== need(m) && at[n] === need(m) && at[m] === need(n)) { say('Wiring', 'bad', `${n} and ${m} are swapped on the screen, so it stays blank.`, 'Swap those two wires.', [screen]); done.add(n).add(m); used.set(at[n], `the screen’s ${n}`).set(at[m], `the screen’s ${m}`); }
    let right = 0; for (const n of LCD) {
      if (done.has(n)) continue; const g = at[n], w = need(n); if (n === 'BL' && at.lit) { say('Wiring', 'ok', 'The screen’s light is always on.', null, [screen]); right++; continue; }
      if (g == null) say('Wiring', 'bad', n === 'BL' ? 'BL isn’t connected, so nothing turns the screen’s light on.' : `${n} (${DO[n]}) isn’t on a Pico pin, so the screen stays blank.`, `Wire ${n} to GP${w ?? '?'}.`, [screen]); else if (w != null && g !== w) say('Wiring', 'bad', `The screen’s ${n} is on GP${g}. The program uses GP${w}.`, `Move the wire to GP${w}, or change the number at the top of the program.`, [screen]); else if (!clash(g, `the screen’s ${n}`, screen)) right++;
    }
    if (right === 6) say('Wiring', 'ok', 'All six screen signals are on the pins the program uses.', null, [screen]);
    if (want.CLK != null && (want.CLK % 4 !== 2 || (want.CLK >> 3) % 2)) say('Wiring', 'bad', `GP${want.CLK} can’t be the clock for the Pico’s first SPI channel.`, 'Use GP2, 6, 18 or 22 for CLK.', [brain]); if (want.DIN != null && (want.DIN % 4 !== 3 || (want.DIN >> 3) % 2)) say('Wiring', 'bad', `GP${want.DIN} can’t send data on the Pico’s first SPI channel.`, 'Use GP3, 7, 19 or 23 for DIN.', [brain]);
  }
  // buttons and sound
  if (keys) { let good = 0; for (const n of KEYS) { const g = at[n], w = want[n]; if (g == null) say('Wiring', 'bad', `The ${n} button isn’t between a Pico pin and ground, so pressing it does nothing.`, `Wire one side to GP${w ?? '?'} and the other to GND.`, [keys]); else if (w != null && g !== w) say('Wiring', 'bad', `The ${n} button is on GP${g}. The program uses GP${w}.`, `Move the wire to GP${w}, or change the number at the top of the program.`, [keys]); else if (!clash(g, `the ${n} button`, keys)) good++; } if (good) say('Wiring', 'ok', good === 8 ? 'All eight buttons are on the pins the program uses.' : `${good} of the 8 buttons are on the pins the program uses.`, null, [keys]); }
  if (buz) { const g = at.BUZZER, w = want.BUZZER; if (g == null) say('Sound', 'bad', 'The buzzer isn’t between a Pico pin and ground, so it stays silent.', `Wire + to GP${w ?? 15} and − to GND.`, [buz]); else if (!clash(g, 'the buzzer', buz)) { if (w != null && g !== w) say('Sound', 'bad', `The buzzer is on GP${g}. The program uses GP${w}.`, `Move the wire to GP${w}.`, [buz]); else if (!c(buz).active) say('Sound', 'ok', `The buzzer is on GP${g}, where the program plays its notes.`, null, [buz]); } if (c(buz).active) say('Sound', 'bad', 'This buzzer makes one note of its own, so every sound comes out the same. It also wants 5 V.', 'Swap it for the passive one, 4 cents cheaper.', [buz]); }
  const rail = (screen ? c(screen).ma.lit : 0) + (buz ? 1 : 0); num.rail = rail; if (screen) say('Power', 'ok', `Worst case on the Pico’s 3.3 V output is ${rail} mA. It can give away 300 mA.`);
  if (bat) { const lo = 27.65 + (screen ? 41 : 0), hi = 27.65 + rail, I = (m) => (m * 3.3) / 0.85 / 4.0, [a, z] = c(bat).pack.mah; num.range = [a / I(hi), z / I(lo)]; say('Battery', 'ok', `Runs about ${Math.round(num.range[0])} to ${Math.round(num.range[1])} hours on one set.`, null, [bat]); say('Build', 'warn', 'The shop doesn’t say if the battery box’s plug, or the loose end of the screen’s cable, has pins or sockets.', 'Your two packs of jumper wires cover both.', [bat, screen]); }
  // build
  const bb = b.parts.find((p) => c(p).kind === 'breadboard'); if (!bb && !board2) say('Build', 'warn', 'There is no breadboard, and most of these wires share ground.', 'Add the small and the big breadboard.'); else if (!board2 && keys) say('Build', 'warn', 'A Pico and eight 12 mm buttons won’t fit on the small board.', 'Add the big breadboard for the buttons.', [bb]); else if (!bb) say('Build', 'warn', 'The buttons fill the big board, and the ones beside the Pico would block its USB plug.', 'Add the small breadboard for the Pico.', [board2]); else say('Build', 'info', 'The Pico and buzzer sit on the small board and the buttons on the big one. Four buttons go at each end, in a row.');
  say('Build', 'ok', 'Nothing here needs soldering.'); say('Build', 'info', 'The case in the 3D view is only drawn. It isn’t in the parts list.');
  say('Build', 'info', 'A real Pico runs Python slower than this page does. We expect the games to keep up, but nobody has timed them on one.'); return { list, w: hw, num, N };
}
