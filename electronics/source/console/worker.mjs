import { loadMicroPython } from '../robot/micropython.mjs'; import { Console, wakeful } from './core.mjs'; import machine from './machine.py'; import timepy from './time.py';
export async function go(m, post, port, o = {}) {
  const r = new Console(m), now = o.now || (() => performance.now()); let base = 0, held = false, free = null, over = false, lines = 0, tone = 0; const say = (s) => { if (o.fast || lines++ < 400) post({ line: [+r.t.toFixed(2), s] }); };
  // A tap that starts and ends between two looks at the buttons still counts for one look.
  const fresh = new Set(), late = new Set(); port.key = (k, d) => { if (d) { r.down[k] = 1; fresh.add(k); late.delete(k); } else if (fresh.has(k)) late.add(k); else r.down[k] = 0; }; port.hold = (h) => { held = h; if (!h) { base = now() - r.t * 1000; free?.(); free = null; } };
  const mp = await loadMicroPython({ wasm: m.wasm, fail: (e) => post({ fail: String(e?.message || e) }), url: 'x', heapsize: 200000, stdout: say, stderr: say });
  port.mp = mp;
  const show = () => { if (r.tone !== tone) post({ tone: (tone = r.tone) }); if (!r.lcd.dirty) return; r.lcd.dirty = false; const px = r.lcd.shot(r.lit); post({ px, t: r.t, lit: r.lit && r.lcd.on && r.lcd.awake }, [px.buffer]); };
  // Every sleep in the main loop lands here: show the picture, then wait until real time catches up.
  const rest = async (s) => { for (const k of late) r.down[k] = 0; late.clear(); fresh.clear(); const early = o.fast ? 0 : base + r.t * 1000 - now(); if (early > 40) await new Promise((x) => setTimeout(x, early)); r.t += s; o.each?.(r); show(); if (held) await new Promise((x) => (free = x)); if (o.fast) return; let lag = base + r.t * 1000 - now(); if (lag < -120) { base -= lag; lag = 0; } await new Promise((x) => setTimeout(x, Math.max(0, lag))); };
  mp.registerJsModule('_sim', { rest, adv: (s) => { r.t += s; }, ms: () => { r.t += 4e-6; return Math.floor(r.t * 1e3) & 0x3fffffff; }, us: () => { r.t += 4e-6; return Math.floor(r.t * 1e6) % 0x40000000; }, mode: (n, a, p) => r.mode(n, a, p), write: (n, v) => { r.t += 3e-6; r.write(n, v); }, read: (n) => { r.t += 3e-6; return r.read(n); }, pwm: (n, f, d) => r.pwm(n, f, d), spi: (c, d, h, x) => r.spi(c, d, h, x), out: (c, d, a, n) => r.out(c, d, mp._module.HEAPU8.subarray(a, a + n)) });
  try { mp.FS.mkdir('/lib'); } catch {} mp.FS.writeFile('/lib/machine.py', machine); mp.FS.writeFile('/lib/time.py', timepy);
  mp.runPython("import sys\nsys.path[:]=['/lib','/']\nimport machine,time\nsys.modules['machine']=machine\nsys.modules['utime']=time\nsys.modules['time']=time\ndel machine\ndel time");
  const { src, n } = wakeful(m.code); base = now(); post({ up: 1, waits: n });
  try { await mp.runPythonAsync(src); show(); post({ done: 'finished' }); } catch (e) { show(); const s = String(e.message || e); if (e.type === 'SystemExit' || /SystemExit/.test(s)) post({ done: 'finished' }); else post({ done: 'error', err: s.replaceAll('File "<stdin>"', 'File "main.py"') }); }
  return { r, mp };
}
if (typeof self !== 'undefined' && self.postMessage) { const port = {}; self.onmessage = ({ data: m }) => { if (m.ping) self.postMessage({ pong: 1 }); else if (m.k) port.key?.(m.k, m.d); else if ('hold' in m) port.hold?.(m.hold); else go(m, (x, t) => self.postMessage(x, t || []), port).catch((x) => self.postMessage({ fail: String(x?.message || x) })); }; }
