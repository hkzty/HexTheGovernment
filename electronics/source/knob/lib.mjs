// Runs the knob flat out in Node. keys: [[seconds, key, 1 or 0], ...]; hand(t, world) gives the finger's angle, or null when it lets go.
import fs from 'fs'; import os from 'os'; import zlib from 'zlib'; import path from 'path'; import { build } from '../../tools/node_modules/esbuild/lib/main.js'; export { png } from '../console/lib.mjs';
const here = new URL('.', import.meta.url).pathname, dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kn-')), out = dir + '/w.mjs';
await build({ entryPoints: [here + 'worker.mjs'], bundle: true, format: 'esm', loader: { '.py': 'text' }, external: ['node:*', 'module', 'path', 'url', 'fs'], outfile: out, logLevel: 'error' }); const { go } = await import(out);
const wasm = zlib.gunzipSync(Buffer.from(JSON.parse(fs.readFileSync(here + '../../site/data/micropython.json'))[0].gz, 'base64'));
export const MAIN = fs.readFileSync(here + 'main.py', 'utf8'), HW = { brain: 1, motor: { on: 1, v: 12, en: 13, wires: [10, 11, 12] }, enc: { on: 1, sda: 4, scl: 5 }, screen: { on: 1, sck: 18, din: 19, cs: 17, dc: 20, rst: 21, bl: 22 }, keys: { a: 6, b: 7 } };
export async function play({ code = MAIN, hw = HW, keys = [], until = 6, hand, bot } = {}) {
  const log = [], port = {}, th = []; let px = null, i = 0, end = null, world, passes = 0; const post = (m) => { if (m.px) px = m.px; if (m.line) log.push(m.line[1]); if (m.done || m.fail) end = m; };
  const q = (e) => { port.mp.runPython('import json\nprint("@" + json.dumps(eval(' + JSON.stringify(e) + ', __import__("__main__").__dict__)))'); return JSON.parse(log.pop().slice(1)); };
  const each = (r) => { world = r; passes++; while (i < keys.length && keys[i][0] <= r.t) { r.down[keys[i][1]] = keys[i][2]; i++; } if (hand) r.finger = hand(r.t, r); bot?.(r, q); if (passes % 10 === 0) th.push([r.t, r.th, r.push]); if (r.t > until) throw new Error('ENOUGH'); };
  await go({ wasm, hw, code }, post, port, { fast: 1, each }); if (end?.err && /ENOUGH/.test(end.err)) end = { done: 'time' }; return { px, end, log, th, passes, r: world, q };
}
