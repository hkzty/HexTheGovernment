import { loadMicroPython } from '../robot/micropython.mjs'; import { Pocket } from './core.mjs'; import machine from './machine.py'; import timepy from './time.py';
export async function go(m, post) {
  const out = []; let r; const say = (s) => { if (out.length < 400) out.push([+(r ? r.t : 0).toFixed(3), s]); }; const done = (why, err) => post({ done: why, err, frames: r.frames, out, t: r.t, hurt: r.hurt, rf: r.reader.on, adcs: r.adcs });
  r = new Pocket({ ...m, onEnd: (why) => done(why) });
  const mp = await loadMicroPython({ wasm: m.wasm, fail: (e) => post({ fail: String(e?.message || e) }), url: 'x', heapsize: 200000, stdout: say, stderr: say });
  mp.registerJsModule('_sim', { wait: (s) => r.wait(s), due: () => r.next, now: () => r.t, ms: () => Math.floor(r.t * 1e3) & 0x3fffffff, us: () => Math.floor(r.t * 1e6) % 0x40000000, mode: (n, a, p) => r.mode(n, a, p), write: (n, v) => r.write(n, v), read: (n) => r.read(n), irq: (n, t) => r.irq(n, t), adc: (n) => r.adc(n), i2c: (d, c, a, h, n) => r.i2c(d, c, a, h, n) });
  try { mp.FS.mkdir('/lib'); } catch {} mp.FS.writeFile('/lib/machine.py', machine); mp.FS.writeFile('/lib/time.py', timepy); mp.FS.writeFile('/main.py', m.code);
  mp.runPython("import sys\nsys.path[:]=['/lib','/']\nimport machine,time\nsys.modules['machine']=machine\nsys.modules['utime']=time\nsys.modules['time']=time\ndel machine\ndel time");
  post({ up: 1 });
  try { mp.runPython("exec(compile(open('/main.py').read(),'main.py','exec'),{'__name__':'__main__'})"); if (!r.over) r.end('finished'); } catch (e) { if (!r.over) { if (/SystemExit/.test(String(e.message || e)) || e.type === 'SystemExit') r.end('finished'); else { r.over = 'error'; done('error', String(e.message || e)); } } }
}
if (typeof self !== 'undefined' && self.postMessage) self.onmessage = (e) => go(e.data, (x) => self.postMessage(x)).catch((x) => self.postMessage({ fail: String(x?.message || x) }));
