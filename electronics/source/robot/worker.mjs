import { loadMicroPython } from './micropython.mjs'; import { Robot, COLS } from './core.mjs'; import machine from './machine.py'; import timepy from './time.py';
export async function go(m, post) {
  const out = []; let r; const say = (s) => { if (out.length < 400) out.push([+(r ? r.t : 0).toFixed(3), s]); };
  r = new Robot({ ...m, onTick: (t) => post({ t }), onEnd: (why) => done(why) });
  const done = (why, err) => post({ done: why, err, rec: new Float32Array(r.rec), cols: COLS, out, bumps: r.bumps, path: r.path, used: r.used, minV: r.minV, maxI: r.maxI, pings: r.pings, lost: r.lost, t: r.t });
  const mp = await loadMicroPython({ wasm: m.wasm, fail: (e) => post({ fail: String(e?.message || e) }), url: 'x', heapsize: 200000, stdout: say, stderr: say }); // 200 kB, about what a Pico has free
  const us = (n) => r.run(n * 1e-6); r._b = 0; mp.registerJsModule('_sim', { wait: (s) => { r.run(s); }, ms: () => (us(10), Math.floor(r.t * 1e3) & 0x3fffffff), us: () => (us(10), Math.floor(r.t * 1e6) % 0x40000000), mode: (n, a, p) => (r.mode(n, a, p), us(6)), write: (n, v) => { r.write(n, v); us(3); }, read: (n) => { us(3); return r.read(n); }, pwm: (n, d) => { r.pwm(n, d / 65535); us(6); }, freq: (n, f) => { us(8); }, pulse: (n, l, t) => r.pulse(n, l ? 1 : 0, t) });
  for (const d of ['/lib']) { try { mp.FS.mkdir(d); } catch {} } mp.FS.writeFile('/lib/machine.py', machine); mp.FS.writeFile('/lib/time.py', timepy); mp.FS.writeFile('/main.py', m.code);
  mp.runPython("import sys\nsys.path[:]=['/lib','/']\nimport machine,time\nsys.modules['machine']=machine\nsys.modules['utime']=time\nsys.modules['time']=time\ndel machine\ndel time");
  post({ up: 1 });
  try { mp.runPython("exec(compile(open('/main.py').read(),'main.py','exec'),{'__name__':'__main__'})"); if (!r.over) { r.main = 1; try { r.run(Math.min(3, r.limit - r.t)); } catch {} r.end('finished'); } } catch (e) { if (!r.over) { r.over = 'error'; done('error', String(e.message || e)); } }
}
if (typeof self !== 'undefined' && self.postMessage) self.onmessage = (e) => go(e.data, (x) => self.postMessage(x)).catch((x) => self.postMessage({ fail: String(x?.message || x) }));
