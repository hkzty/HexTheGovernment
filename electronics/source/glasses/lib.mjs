// Runs the glasses flat out in Node. keys: [[seconds, key, 1 or 0], ...]; acts: [[seconds, {ask, say, nod, net}], ...]
import fs from 'fs'; import os from 'os'; import zlib from 'zlib'; import path from 'path'; import { build } from '../../tools/node_modules/esbuild/lib/main.js';
const here = new URL('.', import.meta.url).pathname, dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gl-')), out = dir + '/w.mjs';
await build({ entryPoints: [here + 'worker.mjs'], bundle: true, format: 'esm', loader: { '.py': 'text' }, external: ['node:*', 'module', 'path', 'url', 'fs'], outfile: out, logLevel: 'error' }); const { go } = await import(out);
const wasm = zlib.gunzipSync(Buffer.from(JSON.parse(fs.readFileSync(here + '../../site/data/micropython.json'))[0].gz, 'base64'));
export const MAIN = fs.readFileSync(here + 'main.py', 'utf8'), HW = { brain: 1, wifi: 1, screen: { on: 1, sda: 4, scl: 5, addr: 0x3c }, imu: { on: 1, sda: 4, scl: 5, addr: 0x68 }, keys: { a: 14, b: 15 } };
export async function play({ code = MAIN, hw = HW, keys = [], acts = [], until = 6, bot, clock } = {}) {
  const log = [], port = {}, shots = []; let o = null, i = 0, j = 0, end = null, world; const post = (m) => { if (m.oled) { o = m.oled; shots.push([m.t, o]); } if (m.line) log.push(m.line[1]); if (m.done || m.fail) end = m; };
  const q = (e) => { port.mp.runPython('import json\nprint("@" + json.dumps(eval(' + JSON.stringify(e) + ', __import__("__main__").__dict__)))'); return JSON.parse(log.pop().slice(1)); };
  const each = (r) => { world = r; if (clock) r.clock = clock; while (i < keys.length && keys[i][0] <= r.t) { r.down[keys[i][1]] = keys[i][2]; i++; } while (j < acts.length && acts[j][0] <= r.t) port.act(acts[j++][1]); bot?.(r, q); if (r.t > until) throw new Error('ENOUGH'); };
  await go({ wasm, hw, code }, post, port, { fast: 1, each }); if (end?.err && /ENOUGH/.test(end.err)) end = { done: 'time' }; return { oled: o, end, log, shots, r: world };
}
/** What the panel's dots say, as two rows to a character. */
export const art = (o) => { let s = ''; for (let y = 0; y < 64; y += 2) { for (let x = 0; x < 128; x++) s += ' ▀▄█'[(o.ram[(y >> 3) * 128 + x] >> (y & 7)) & 3]; s += '\n'; } return s; };
