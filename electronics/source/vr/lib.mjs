// Runs the headset flat out in Node. keys: [[seconds, key, 1 or 0], ...]; turns: [[seconds, yaw, pitch, roll in degrees], ...]
import fs from 'fs'; import os from 'os'; import zlib from 'zlib'; import path from 'path'; import { build } from '../../tools/node_modules/esbuild/lib/main.js'; import { head } from './core.mjs';
const here = new URL('.', import.meta.url).pathname, dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vr-')), out = dir + '/w.mjs';
await build({ entryPoints: [here + 'worker.mjs'], bundle: true, format: 'esm', loader: { '.py': 'text' }, external: ['node:*', 'module', 'path', 'url', 'fs'], outfile: out, logLevel: 'error' }); const { go } = await import(out);
const wasm = zlib.gunzipSync(Buffer.from(JSON.parse(fs.readFileSync(here + '../../site/data/micropython.json'))[0].gz, 'base64'));
export const MAIN = fs.readFileSync(here + 'main.py', 'utf8'), D = Math.PI / 180;
export const HW = { brain: 1, eyes: [17, 16].map((cs) => ({ on: 1, sck: 18, din: 19, cs, dc: 20, rst: 21, bl: 22 })), imu: { on: 1, sda: 4, scl: 5, addr: 0x68 }, keys: { a: 14, b: 15 } };
export async function play({ code = MAIN, hw = HW, keys = [], turns = [], until = 5, bot, slow = 0 } = {}) {
  const log = [], port = {}; let px = null, i = 0, j = 0, end = null, frames = 0, world, sent = 0, stats = []; const post = (m) => { if (m.px) { px = m.px; frames++; } if (m.line) log.push(m.line[1]); if (m.done || m.fail) end = m; };
  const q = (e) => { port.mp.runPython('import json\nprint("@" + json.dumps(eval(' + JSON.stringify(e) + ', __import__("__main__").__dict__)))'); return JSON.parse(log.pop().slice(1)); }; let w0 = performance.now();
  const each = (r) => { stats.push([r.t, r.sent - sent, performance.now() - w0]); sent = r.sent; world = r; while (i < keys.length && keys[i][0] <= r.t) { r.down[keys[i][1]] = keys[i][2]; i++; } while (j < turns.length && turns[j][0] <= r.t) { r.imu.want = head(turns[j][1] * D, turns[j][2] * D, turns[j][3] * D); j++; } bot?.(r, q); if (r.t > until) throw new Error('ENOUGH'); w0 = performance.now(); };
  await go({ wasm, hw, code }, post, port, { fast: 1, each, slow }); if (end?.err && /ENOUGH/.test(end.err)) end = { done: 'time' }; return { px, end, log, frames, stats, r: world };
}
export { png } from '../console/lib.mjs';
export const both = (px) => { const o = new Uint8ClampedArray(490 * 280 * 4).fill(60); for (let e = 0; e < 2; e++) for (let y = 0; y < 280; y++) o.set(px[e].subarray(y * 960, y * 960 + 960), (y * 490 + e * 250) * 4); return o; };
