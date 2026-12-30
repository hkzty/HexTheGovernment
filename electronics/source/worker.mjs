// One simulated node per worker. Talks to the page in small JSON messages.
import { Node } from './node.mjs';
import { Ear, outputDbm } from './air.mjs';
import * as P from './proto.mjs';
let n, ear, out, lastV = -1, cur = 0, t0 = 0;
const hex = (x) => '!' + (x >>> 0).toString(16).padStart(8, '0');
const fresh = () => (out = { tx: [], log: [], msg: [] });
function onFrame(f) {
  if (f[2]) { const p = P.decode(f[2][0]), d = p[4] && P.decode(p[4][0]); if (d) out.msg.push({ from: hex(p[1]?.[0] ?? 0), to: hex(p[2]?.[0] ?? 0), port: d[1]?.[0], text: d[1]?.[0] === 1 ? P.text(d[2][0]) : null, hop: p[9]?.[0] ?? 0, start: p[15]?.[0] ?? 0, rssi: p[12]?.[0] ?? null, snr: p[8] ? new Float32Array(new Uint32Array([p[8][0]]).buffer)[0] : null, at: n.now }); }
  if (f[7]) out.ready = true;
}
const stat = () => {
  const r = n.radio, o = n.oled, s = { now: n.now, wall: Date.now() - t0, instr: n.pico.instructions, idle: n.pico.idleNs / 1e6, reboots: n.reboots, usb: n.usbUp, id: n.num ? hex(n.num) : null, halted: n.pico.halted ? n.pico.haltInfo : null,
    radio: r && { mode: r.mode, freq: r.freq, sf: r.p.sf, bw: r.p.bw, tx: r.txCount, rx: r.rxCount, txMs: r.txMs, found: !!r.seen[0x86] } };
  if (o && o.version !== lastV) { lastV = o.version; s.oled = { on: o.on, ram: o.ram.slice(), inv: !!o.inv }; }
  Object.assign(s, out); fresh(); return s;
};
self.onmessage = ({ data: m }) => {
  try {
    if (m.init) {
      const { flash, fs, wiring, name, uid } = m.init; t0 = Date.now(); fresh(); lastV = -1;
      n = new Node({ uf2: flash, fs, wiring, name, uid, onLog: (l) => out.log.push([n ? n.now : 0, l]), onFrame, onTx: (k) => out.tx.push({ start: n.now, k: { ...k, out: outputDbm(k) } }) });
      ear = n.ear = new Ear(n); n.air = { send() {}, busyFor: () => ear.busy(), rssiNow: () => ear.rssiNow() };
      n.onReboot = () => out.log.push([n.now, '--- restarted ---']);
      return self.postMessage({ init: true });
    }
    if (m.send) for (const s of m.send) {
      if (s.config) n.send(P.wantConfig(7)); if (s.text) n.send(P.packet({ to: P.BROADCAST, port: 1, payload: [...new TextEncoder().encode(s.text)] }));
      if (s.setup) { n.send(P.admin(n.num, P.f.v(64, 1))); n.send(P.admin(n.num, P.setOwner(s.setup.name, s.setup.short))); n.send(P.admin(n.num, P.setLora({ txPower: s.setup.tx }))); n.send(P.admin(n.num, P.f.v(65, 1))); }
    }
    if (m.press != null) n.press(m.press);
    if (m.rx) for (const a of m.rx) ear.arrive(a);
    if (m.until != null) n.until(m.until);
    if (m.budget) { const t = Date.now(); while (Date.now() - t < m.budget && n.now < m.max && !n.pico.halted) n.until(Math.min(n.now + 5, m.max)); }
    n.pump(); self.postMessage(stat());
  } catch (e) { self.postMessage({ error: String(e && e.stack || e) }); }
};
