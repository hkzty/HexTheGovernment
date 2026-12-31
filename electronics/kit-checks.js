// What the newer builds' checks share: power, ground, pins the program names, buttons and the small screen. No page code.
import { hardware as base, pinsIn } from './pocket-checks.js?v=1bb53f1b';
export { pinsIn };
/** The wiring as a simulator needs it. A plugpack through a plug adapter counts as a supply, like a battery. */
export function wired(b, cat, pico, usb = 0) {
  const H = base(b, cat, pico), { same, gnd, gp, B, brain, hw, at } = H, P = (k) => b.parts.find((p) => cat[p.id].kind === k), plug = P('plug'), jack = P('jack'), J = jack ? jack.uid + '.' : '?.', keys = P('keys'); H.P = P; H.plug = plug; H.jack = jack; H.out = plug && jack ? cat[plug.id].out : 0;
  H.jackCommon = !!jack && gnd(J + '-'); const onJack = (k) => H.out && same(k, J + '+'); if (!H.bat && onJack(B + 'VSYS')) { H.vsys = H.jackCommon ? H.out : 0; hw.vsys = H.vsys; hw.brain = brain && H.vsys >= 1.8 && H.vsys <= 5.5 ? 1 : 0; }
  if (usb && brain && !H.vsys && !H.gnd(B + 'VSYS')) { H.vsys = 5; hw.vsys = 5; hw.brain = 1; } // it runs from its USB plug
  const v0 = H.volts; H.volts = (k) => (gnd(k) ? 0 : onJack(k) ? H.out : v0(k)); H.main = (k) => (H.bat && H.batt(k)) || !!onJack(k); H.mainV = H.bat ? cat[H.bat.id].pack.v : H.out; H.mainCommon = H.bat ? H.common : jack ? H.jackCommon : false; H.minus = (k) => (H.bat && same(k, H.bat.uid + '.-')) || (jack && same(k, J + '-'));
  hw.wifi = brain && cat[brain.id].wifi ? 1 : 0; hw.keys = {}; if (keys) for (const n of cat[keys.id].pins.map((p) => p[0]).filter((n) => !/other side/.test(n))) { const x = `${keys.uid}.${n}`, y = `${x} (other side)`; at[n] = gnd(y) ? gp(x) : gnd(x) ? gp(y) : null; if (at[n] != null) hw.keys[n.toLowerCase()] = at[n]; } H.keys = keys; return H;
}
export function kit(b, cat, pico, H = wired(b, cat, pico)) {
  const list = [], num = { gain: 0 }, want = pinsIn(b.code), used = new Map(), { B, brain, bat, hw, at, N } = H, c = (p) => cat[p.id];
  const say = (area, level, text, fix, parts = []) => list.push({ area, level, text, fix, parts: parts.filter(Boolean).map((p) => p.uid) }), K = { ...H, list, num, want, used, say, c, H };
  K.end = () => ({ list, w: hw, num, N });
  K.missing = (rows) => { for (const [kind, level, text, fix] of rows) if (!H.P(kind)) say('Parts', level, text, fix); };
  K.shorts = () => {
    for (const n of ['3V3(OUT)', 'VSYS', 'VBUS']) if (H.gnd(B + n)) say('Power', 'bad', `${n} is wired straight to ground. That is a short circuit.`, `Remove the wire between ${n} and GND.`, [brain]); if (H.same(B + '3V3(OUT)', B + 'VSYS') || H.same(B + '3V3(OUT)', B + 'VBUS') || H.main(B + '3V3(OUT)')) say('Power', 'bad', 'The Pico’s 3.3 V output is joined to a higher voltage.', 'Take that wire off 3V3(OUT).', [brain]);
    const s = bat || H.jack; if (s && H.same(s.uid + '.+', s.uid + '.-')) say('Power', 'bad', `${bat ? 'Battery + and −' : 'The plug’s + and −'} are joined. That is a short circuit.`, 'Remove that wire.', [s]); if (H.main(B + 'VBUS')) say('Power', 'bad', `The ${bat ? 'batteries are' : 'plug is'} on VBUS, the USB plug’s own 5 V pin.`, 'Move + to VSYS.', [s, brain]);
    for (let i = 0; i < 29; i++) { const k = B + 'GP' + i; if (N.find(k) == null) continue; const v = H.main(k) ? H.mainV : H.same(k, B + 'VBUS') ? 5 : H.same(k, B + 'VSYS') ? H.vsys || 5 : 0; if (v) say('Voltage', 'bad', `GP${i} is joined to ${v} V. Pico pins take 3.3 V and will be damaged.`, 'Remove that wire.', [brain]); }
  };
  /** The battery or plug that runs the Pico through VSYS. */
  K.supply = (name) => { const s = bat || H.jack; if (!s) return; if (!H.mainCommon) say('Power', 'bad', `The ${bat ? 'battery’s' : 'plug’s'} minus and the Pico’s ground aren’t joined.`, 'Wire − to any GND.', [s, brain]); else if (!H.main(B + 'VSYS')) say('Power', 'info', 'The Pico runs from its USB plug.', null, [brain]); else if (H.mainV > 5.5) say('Power', 'bad', `${name} ${bat ? 'put' : 'puts'} ${H.mainV} V on VSYS. The Pico takes 5.5 V at most.`, bat ? 'Use four rechargeable NiMH cells.' : 'Use a 5 V plug.', [s, brain]); else say('Power', 'ok', `${name} ${bat ? 'give' : 'gives'} the Pico ${H.mainV} V at most. It takes 1.8 to 5.5 V, so it needs no regulator.`, null, [s, brain]); };
  /** A signal wire that must reach the pin the program names. */
  K.take = (p, g, w, label, miss) => { if (g == null) return say('Wiring', 'bad', miss || `${label} isn’t on a Pico pin.`, `Wire it to GP${w ?? '?'}.`, [p]), 0; if (w != null && g !== w) return say('Wiring', 'bad', `${label} is on GP${g}. The program uses GP${w}.`, `Move the wire to GP${w}, or change the number at the top of the program.`, [p]), 0; if (used.has(g)) return say('Wiring', 'bad', `GP${g} is used twice: ${used.get(g)} and ${label}.`, 'Move one of them.', [p]), 0; used.set(g, label); return 1; };
  /** Power and ground of one part. */
  K.feed = (p, name, { v = 'VCC', g = 'GND', min = 3, max = 5.05, to = '3V3(OUT)', best } = {}) => { const x = H.volts(`${p.uid}.${v}`); let ok = 1; if (!H.gnd(`${p.uid}.${g}`)) ok = 0, say('Power', 'bad', `The ${name} has no ground.`, `Wire its ${g} to any GND on the Pico.`, [p]); if (!x) return say('Power', 'bad', `The ${name} has no power.`, `Wire its ${v} to ${to}.`, [p]), 0; if (x > max + 0.05 || x < min - 0.05) return say('Voltage', 'bad', `The ${name} gets ${x} V. It takes ${min} to ${Math.floor(max * 10) / 10} V.`, `Move its ${v} to ${to}.`, [p]), 0; if (best && x > best + 0.05) { say('Voltage', 'warn', `The ${name} gets ${x} V, and may then put more than 3.3 V on the Pico’s pins.`, `Move its ${v} to ${to}.`, [p]); return 0; } return ok; };
  /** Something on the two I2C wires. */
  K.bus = (p, name, m, fail = '', o = {}) => { const a = want.SDA ?? 4, z = want.SCL ?? 5, f = K.feed(p, name, { best: 3.6, ...o }); if (m.sda === z && m.scl === a) return say('Wiring', 'bad', `SDA and SCL are swapped on the ${name}${fail}.`, 'Swap those two wires.', [p]), 0; let ok = 1; for (const [n, g, w] of [['SDA', m.sda, a], ['SCL', m.scl, z]]) if (g !== w) { ok = 0; say('Wiring', 'bad', g == null ? `The ${name}’s ${n} isn’t on a Pico pin.` : `The ${name}’s ${n} is on GP${g}. The program uses GP${w}.`, `Wire it to GP${w}.`, [p]); } used.set(a, 'SDA').set(z, 'SCL'); if (ok && f) say('Wiring', 'ok', `The ${name} is on GP${a} and GP${z}, where the program looks.`, null, [p]); return ok && f; };
  K.i2c = () => { const { SDA: a, SCL: z } = want; if (a != null && a % 4 !== 0) say('Wiring', 'bad', `GP${a} can’t be SDA on the Pico’s first I2C channel.`, 'Use GP0, 4, 8, 12, 16 or 20 for SDA.', [brain]); if (z != null && z % 4 !== 1) say('Wiring', 'bad', `GP${z} can’t be SCL on the Pico’s first I2C channel.`, 'Use GP1, 5, 9, 13, 17 or 21 for SCL.', [brain]); };
  K.buttons = (names) => { const k = H.keys; if (!k) return; let n = 0; for (const x of names) { if (at[x] == null) say('Wiring', 'bad', `Button ${x} isn’t between a Pico pin and ground, so pressing it does nothing.`, `Wire one side to GP${want[x] ?? '?'} and the other to GND.`, [k]); else n += K.take(k, at[x], want[x], `Button ${x}`); } if (n === names.length) say('Wiring', 'ok', `${n === 2 ? 'Both' : 'All ' + n} buttons are on the pins the program uses.`, null, [k]); };
  K.usb = () => { if (bat) say('Power', 'warn', 'With the batteries on, plugging in USB pushes current back into them.', 'Switch the battery box off before you plug in USB.', [bat]); };
  /** Two outputs on one PWM channel copy each other: GP2 and GP18, for one. */
  K.twins = (names) => { const s = new Map(); for (const n of names) { const g = want[n]; if (g == null) continue; if (s.has(g % 16) && s.get(g % 16) !== g) say('Wiring', 'bad', `GP${s.get(g % 16)} and GP${g} share one PWM output inside the Pico, so they would copy each other.`, 'Pick another pin for one of them.', [brain]); s.set(g % 16, g); } };
  return K;
}
/** Wires for the usual small parts. */
export const OLED_W = [['oled', 'GND', 'pico', 'GND#3'], ['oled', 'VCC', 'pico', '3V3(OUT)'], ['oled', 'SCL', 'pico', 'GP5'], ['oled', 'SDA', 'pico', 'GP4']];
export const BTN_W = (a = 14, b = 15, g = 'GND#18') => [['keys', 'A', 'pico', 'GP' + a], ['keys', 'A (other side)', 'pico', g], ['keys', 'B', 'pico', 'GP' + b], ['keys', 'B (other side)', 'pico', g]];
export const BASICS = [['bb', 'bb400'], ['jmm', 'jmm'], ['jmf', 'jmf'], ['usb', 'usb']].map(([, id]) => ({ uid: id, id }));
/** A copy of a build with some wires moved or gone. f gets each wire and gives back the new one, or null. */
export const spoil = (wires, f) => wires.map((w) => f(w) ?? null).filter(Boolean);
export const SET = { tx: 11, duty: 1 };
