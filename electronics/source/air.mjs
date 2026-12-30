// Shared air between nodes: path loss, noise, capture and collisions. A planning model, not a field test.
export const NOISE_FIGURE = 6; // dB, assumed for the receiver
export const SNR_MIN = { 7: -7.5, 8: -10, 9: -12.5, 10: -15, 11: -17.5, 12: -20 };
export const noise = (bwKHz) => -174 + 10 * Math.log10(bwKHz * 1e3) + NOISE_FIGURE;
// RadioLib's PA table (MIT): the i-th entry gives (i - 9) dBm on the SX1262. We read it backwards.
const PA = Object.fromEntries('2,2,-5 2,1,0 1,1,3 1,2,0 1,1,6 1,2,3 2,2,2 4,1,6 1,1,11 2,1,11 1,1,14 2,1,14 1,1,20 1,1,22 2,2,11 3,1,21 1,2,17 4,2,13 1,2,20 1,2,22 2,2,21 3,2,21 1,4,19 1,4,20 3,3,20 2,5,19 1,6,22 2,5,22 3,5,22 3,6,22 4,6,22 4,7,22'.split(' ').map((k, i) => [k, i - 9]));
export const outputDbm = (k) => PA[[k.pa?.[0], k.pa?.[1], k.dbm]] ?? k.dbm;
export function mulberry(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
/** One receiver's view of the air. `arrive` gets {k, start(abs ms), rssi}. */
export class Ear {
  constructor(node) { this.node = node; this.on = []; this.log = []; }
  arrive({ k, start, rssi }) {
    const n = this.node, clk = n.pico.clock, at = (ms, fn) => clk.createAlarm(fn).schedule(Math.max(0, (start + ms - n.now) * 1e6)), sym = 2 ** k.sf / k.bw;
    const p = { k, start, end: start + k.ms, rssi, radio: n.radio };
    if (!n.radio) return;
    for (const o of this.on) if (o.end > p.start) { if (o.rssi - p.rssi < 6) o.hit = true; if (p.rssi - o.rssi < 6) p.hit = true; }
    this.on = this.on.filter((o) => o.end > n.now - 50); this.on.push(p);
    const snr = rssi - noise(k.bw), strong = snr >= (SNR_MIN[k.sf] ?? 0);
    if (!strong) { p.weak = true; return; }
    at(6 * sym, () => { p.locked = n.radio === p.radio && p.radio.hear(k); });
    at((k.preamble + 12.25) * sym, () => p.locked && p.radio.header(k));
    at(k.ms, () => p.locked && p.radio.finish(k, !p.hit, rssi, Math.min(snr, 12)));
  }
  busy() { const t = this.node.now; return this.on.some((o) => !o.weak && o.start <= t && o.end > t); }
  rssiNow(bw = 250) { const t = this.node.now; return Math.max(noise(bw), ...this.on.filter((o) => o.start <= t && o.end > t).map((o) => o.rssi)); }
}
/** In-process air for tests and small meshes. loss(a,b) in dB, antenna gains already in it. */
export class Air {
  constructor(loss) { this.loss = loss; this.nodes = []; this.sent = []; }
  add(n) { this.nodes.push(n); n.ear = new Ear(n); n.air = this; }
  send(n, k) {
    const start = n.now, dbm = outputDbm(k); this.sent.push({ from: n.name, start, ms: k.ms, len: k.data.length, dbm });
    for (const m of this.nodes) if (m !== n) m.ear.arrive({ k, start, rssi: dbm - this.loss(n, m) });
  }
  busyFor(n) { return n.ear.busy(); } rssiNow(n) { return n.ear.rssiNow(); }
}
