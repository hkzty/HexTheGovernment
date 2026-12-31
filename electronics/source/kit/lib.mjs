// Runs a newer build flat out in Node. keys: [[seconds, key, 1 or 0], ...]; says: [[seconds, message], ...]
import fs from 'fs'; import os from 'os'; import zlib from 'zlib'; import path from 'path'; import { build } from '../../tools/node_modules/esbuild/lib/main.js'; export { png } from '../console/lib.mjs';
const here = new URL('.', import.meta.url).pathname, wasm = zlib.gunzipSync(Buffer.from(JSON.parse(fs.readFileSync(here + '../../site/data/micropython.json'))[0].gz, 'base64'));
export async function player(kind, HW) {
  const dir = here + '../' + kind + '/', out = fs.mkdtempSync(path.join(os.tmpdir(), kind + '-')) + '/w.mjs'; await build({ entryPoints: [dir + 'worker.mjs'], bundle: true, format: 'esm', loader: { '.py': 'text' }, external: ['node:*', 'module', 'path', 'url', 'fs'], outfile: out, logLevel: 'error' }); const { go } = await import(out), MAIN = fs.readFileSync(dir + 'main.py', 'utf8');
  const play = async ({ code = MAIN, hw = HW, set = {}, keys = [], says = [], until = 6, bot } = {}) => {
    const log = [], port = {}, trail = []; let oled = null, s = null, i = 0, j = 0, end = null, world; const post = (m) => { if (m.oled) oled = m.oled; if (m.s) { s = m.s; trail.push({ t: m.t, ...m.s }); } if (m.line) log.push(m.line[1]); if (m.done || m.fail) end = m; };
    const q = (e) => { port.mp.runPython('import json\nprint("@" + json.dumps(eval(' + JSON.stringify(e) + ', __import__("__main__").__dict__)))'); return JSON.parse(log.pop().slice(1)); };
    const each = (r) => { world = r; while (i < keys.length && keys[i][0] <= r.t) port.key(keys[i][1], keys[i++][2]); for (const k in r.down) if (keys.filter((x) => x[1] === k && x[0] <= r.t).at(-1)?.[2] === 0) r.down[k] = 0; while (j < says.length && says[j][0] <= r.t) port.msg(says[j++][1]); bot?.(r, q); if (r.t > until) throw new Error('ENOUGH'); };
    await go({ wasm, hw, code, set }, post, port, { fast: 1, each }); if (end?.err && /ENOUGH/.test(end.err)) end = { done: 'time' }; return { oled, s, end, log, trail, r: world, q };
  };
  return { play, MAIN, HW };
}
/** What a small screen's dots say, as two rows to a character. */
export const art = (o) => { let s = ''; for (let y = 0; y < 64; y += 2) { for (let x = 0; x < 128; x++) s += ' ▀▄█'[(o.ram[(y >> 3) * 128 + x] >> (y & 7)) & 3]; s += '\n'; } return s; };
export const reporter = () => { let n = 0, f = 0; return { t: async (name, fn) => { try { await fn(); n++; } catch (e) { f++; console.log('FAIL', name, String(e.message).slice(0, 500)); } }, end: (part) => { console.log(part || 'all', n, 'passed', f, 'failed'); process.exit(f ? 1 : 0); } }; };
