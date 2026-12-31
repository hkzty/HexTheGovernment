import { loadMicroPython } from '../robot/micropython.mjs'; import { Knob, wakeful } from './core.mjs'; import machine from './machine.py'; import timepy from './time.py';
export const THINK = 0.00045; // seconds of Python we assume a real Pico needs each time round the loop
export async function go(m, post, port, o = {}) {
  const r = new Knob(m), now = o.now || (() => performance.now()); let base = 0, held = false, free = null, lines = 0, told = -1, drew = -1, yielded = now(); const say = (s) => { if (o.fast || lines++ < 600) post({ line: [+r.t.toFixed(2), s] }); };
  const fresh = new Set(), late = new Set(); port.r = r; port.key = (k, d) => { if (d) { r.down[k] = 1; fresh.add(k); late.delete(k); } else if (fresh.has(k)) late.add(k); else r.down[k] = 0; }; port.hold = (h) => { held = h; if (!h) { base = now() - r.t * 1000; free?.(); free = null; } }; port.finger = (f) => { r.finger = f; };
  const mp = await loadMicroPython({ wasm: m.wasm, fail: (e) => post({ fail: String(e?.message || e) }), url: 'x', heapsize: 170000, stdout: say, stderr: say }); port.mp = mp;
  const show = (all) => {
    if (r.lcd.dirty && (all || r.t - drew > 0.03)) { drew = r.t; r.lcd.dirty = false; const px = r.lcd.shot(r.lit); post({ px, lit: r.lit && r.lcd.on && r.lcd.awake }, [px.buffer]); }
    if (all || r.t - told > 0.016) { told = r.t; post({ th: r.th, w: r.w, push: r.push, hot: r.hot, t: r.t, tr: r.trace }); r.trace = []; }
  }, nap = (ms) => new Promise((x) => setTimeout(x, ms));
  // The loop goes round about a thousand times a second, so the page only gets a turn every few milliseconds.
  const rest = async (s) => {
    r.t += s + THINK; r.move(); if (r.trace.length < 200) r.trace.push(r.th, r.push); o.each?.(r); show(); if (o.fast) return; const ahead = base + r.t * 1000 - now(); if (ahead < 6 && now() - yielded < 12 && !held) return;
    if (ahead < -150) base -= ahead; await nap(Math.max(0, ahead)); for (const k of late) r.down[k] = 0; late.clear(); fresh.clear(); if (held) await new Promise((x) => (free = x)); yielded = now();
  };
  mp.registerJsModule('_sim', { rest, adv: (s) => { r.t += s; r.move(); }, ms: () => Math.floor((r.t += 4e-6) * 1e3) & 0x3fffffff, us: () => Math.floor((r.t += 4e-6) * 1e6) % 0x40000000, mode: (n, a, p) => r.mode(n, a, p), write: (n, v) => { r.t += 3e-6; r.write(n, v); }, read: (n) => { r.t += 3e-6; return r.read(n); }, pwm: (n, f, d) => r.pwm(n, f, d), spi: (c, d, h, x) => r.spi(c, d, h, x), out: (c, d, a, n) => r.out(c, d, mp._module.HEAPU8.subarray(a, a + n)), i2c: (d, c, a, h, n) => r.i2c(d, c, a, h, n) });
  try { mp.FS.mkdir('/lib'); } catch {} mp.FS.writeFile('/lib/machine.py', machine); mp.FS.writeFile('/lib/time.py', timepy);
  mp.runPython("import sys\nsys.path[:]=['/lib','/']\nimport machine,time\nsys.modules['machine']=machine\nsys.modules['utime']=time\nsys.modules['time']=time\ndel machine\ndel time");
  const { src, n } = wakeful(m.code); base = now(); post({ up: 1, waits: n });
  try { await mp.runPythonAsync(src); show(1); post({ done: 'finished' }); } catch (e) { show(1); const s = String(e.message || e); if (e.type === 'SystemExit' || /SystemExit/.test(s)) post({ done: 'finished' }); else post({ done: 'error', err: s.replaceAll('File "<stdin>"', 'File "main.py"') }); }
  return { r, mp };
}
if (typeof self !== 'undefined' && self.postMessage) { const port = {}; self.onmessage = ({ data: m }) => { if (m.ping) self.postMessage({ pong: 1 }); else if ('finger' in m) port.finger?.(m.finger); else if (m.k) port.key?.(m.k, m.d); else if ('hold' in m) port.hold?.(m.hold); else go(m, (x, t) => self.postMessage(x, t || []), port).catch((x) => self.postMessage({ fail: String(x?.message || x) })); }; }
