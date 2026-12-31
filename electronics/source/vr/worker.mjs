import { loadMicroPython } from '../robot/micropython.mjs'; import { Headset, wakeful } from './core.mjs'; import machine from './machine.py'; import timepy from './time.py';
export const SLOW = 12; // how many times slower than this page we expect a real Pico to run the same Python
export async function go(m, post, port, o = {}) {
  const r = new Headset(m), now = o.now || (() => performance.now()), slow = o.slow ?? SLOW; let base = 0, held = false, free = null, lines = 0, mark = now(); const say = (s) => { if (o.fast || lines++ < 400) post({ line: [+r.t.toFixed(2), s] }); };
  // Python's own time is counted between its calls to us, and stretched to what a Pico would take.
  const t = (f) => (...a) => { if (slow) r.t += (Math.min(50, now() - mark) / 1000) * slow; const v = f(...a); mark = now(); return v; };
  // A tap that starts and ends between two looks at the buttons still counts for one look.
  const fresh = new Set(), late = new Set(); port.key = (k, d) => { if (d) { r.down[k] = 1; fresh.add(k); late.delete(k); } else if (fresh.has(k)) late.add(k); else r.down[k] = 0; }; port.hold = (h) => { held = h; if (!h) { base = now() - r.t * 1000; free?.(); free = null; } }; port.turn = (q) => { r.imu.want = q; };
  const mp = await loadMicroPython({ wasm: m.wasm, fail: (e) => post({ fail: String(e?.message || e) }), url: 'x', heapsize: 170000, stdout: say, stderr: say }); port.mp = mp;
  const show = () => { if (!r.eyes.some((e) => e.dirty)) return; const px = r.eyes.map((e, i) => { e.dirty = false; return e.shot(r.lit[i]); }); post({ px, t: r.t, q: r.imu.q, lit: r.eyes.map((e, i) => r.lit[i] && e.on && e.awake) }, px.map((p) => p.buffer)); };
  const nap = (ms) => new Promise((x) => setTimeout(x, ms));
  // Every sleep in the main loop lands here: wait until real time catches up, show the picture, go on.
  const rest = async (s) => { for (const k of late) r.down[k] = 0; late.clear(); fresh.clear(); const early = o.fast ? 0 : base + r.t * 1000 - now(); if (early > 4) await nap(early); r.t += s; r.imu.move(); o.each?.(r); show(); if (held) await new Promise((x) => (free = x)); if (!o.fast) { let lag = base + r.t * 1000 - now(); if (lag < -150) { base -= lag; lag = 0; } await nap(Math.max(0, lag)); } mark = now(); };
  mp.registerJsModule('_sim', { rest: (s) => { if (slow) r.t += (Math.min(50, now() - mark) / 1000) * slow; return rest(s); }, adv: t((s) => { r.t += s; }), ms: t(() => Math.floor((r.t += 4e-6) * 1e3) & 0x3fffffff), us: t(() => Math.floor((r.t += 4e-6) * 1e6) % 0x40000000), mode: t((n, a, p) => r.mode(n, a, p)), write: t((n, v) => { r.t += 3e-6; r.write(n, v); }), read: t((n) => { r.t += 3e-6; return r.read(n); }), pwm: t((n, f, d) => r.pwm(n, f, d)), spi: t((c, d, h, x) => r.spi(c, d, h, x)), out: t((c, d, a, n) => r.out(c, d, mp._module.HEAPU8.subarray(a, a + n))), i2c: t((d, c, a, h, n) => r.i2c(d, c, a, h, n)) });
  try { mp.FS.mkdir('/lib'); } catch {} mp.FS.writeFile('/lib/machine.py', machine); mp.FS.writeFile('/lib/time.py', timepy);
  mp.runPython("import sys\nsys.path[:]=['/lib','/']\nimport machine,time\nsys.modules['machine']=machine\nsys.modules['utime']=time\nsys.modules['time']=time\ndel machine\ndel time");
  const { src, n } = wakeful(m.code); base = now(); mark = now(); post({ up: 1, waits: n });
  try { await mp.runPythonAsync(src); show(); post({ done: 'finished' }); } catch (e) { show(); const s = String(e.message || e); if (e.type === 'SystemExit' || /SystemExit/.test(s)) post({ done: 'finished' }); else post({ done: 'error', err: s.replaceAll('File "<stdin>"', 'File "main.py"') }); }
  return { r, mp };
}
if (typeof self !== 'undefined' && self.postMessage) { const port = {}; self.onmessage = ({ data: m }) => { if (m.ping) self.postMessage({ pong: 1 }); else if (m.turn) port.turn?.(m.turn); else if (m.k) port.key?.(m.k, m.d); else if ('hold' in m) port.hold?.(m.hold); else go(m, (x, t) => self.postMessage(x, t || []), port).catch((x) => self.postMessage({ fail: String(x?.message || x) })); }; }
