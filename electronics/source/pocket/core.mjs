// The pocket tool's world: screen, buttons, infrared receiver, tag reader and a probe on a practice board.
// It has no way to write a tag, because nothing here answers a write.
import { OLED } from '../oled.mjs';
export const REACH = 26; // mm, Core Electronics' figure for their reader with an NTAG213 sticker
// ---------- remotes. Codes: Tasmota's list for one Samsung and one LG TV; Sony from SB-Projects.
export const REMOTES = {
  lg: { name: 'LG', p: 'nec', a: 4, k: { Power: 8, 'Vol +': 2, 'Vol −': 3, Mute: 9, 'Ch +': 0 } },
  samsung: { name: 'Samsung', p: 'sam', a: 7, k: { Power: 2, 'Vol +': 7, 'Vol −': 11, Mute: 15, 'Ch +': 18 } },
  sony: { name: 'Sony', p: 'sony', a: 1, k: { Power: 21, 'Vol +': 18, 'Vol −': 19, Mute: 20, 'Ch +': 16 } },
  other: { name: 'Another brand', p: 'rc5', a: 0, k: { Power: 12, 'Vol +': 16, 'Vol −': 17, Mute: 13, 'Ch +': 32 } },
};
/** What the remote's light does: flash, gap, flash, gap, in microseconds. */
export function flashes(p, a, c) {
  const o = [], bits = (v, n) => Array.from({ length: n }, (_, i) => (v >> i) & 1);
  if (p === 'nec' || p === 'sam') { const A = p === 'sam' ? a : a ^ 255; o.push(p === 'sam' ? 4500 : 9000, 4500); for (const b of [...bits(a, 8), ...bits(A, 8), ...bits(c, 8), ...bits(c ^ 255, 8)]) o.push(560, b ? 1690 : 560); o.push(560); }
  if (p === 'sony') { o.push(2400, 600); for (const b of [...bits(c, 7), ...bits(a, 5)]) o.push(b ? 1200 : 600, 600); o.pop(); }
  if (p === 'rc5') { let half = []; for (const b of [1, 1, 0, ...bits(a, 5).reverse(), ...bits(c, 6).reverse()]) half.push(...(b ? [0, 1] : [1, 0])); half = half.slice(1); let v = 1, n = 0; for (const h of half) { if (h === v) n++; else { o.push(n * 889); v = h; n = 1; } } if (v) o.push(n * 889); }
  return o;
}
// ---------- the practice board
const serial = (() => { const s = 'Hello from the board\r\n', o = []; for (const ch of s) { o.push(0); for (let i = 0; i < 8; i++) o.push((ch.charCodeAt(0) >> i) & 1); o.push(1); } return o; })();
export const POINTS = {
  gnd: { name: 'GND', say: 'ground', v: () => 0 }, p33: { name: '3V3', say: 'the 3.3 V supply', v: () => 3.31 }, p5: { name: '5V', say: 'the 5 V supply', v: () => 5.04 }, p12: { name: '12V', say: 'the 12 V input', v: () => 12.1 },
  led: { name: 'LED', say: 'a light blinking twice a second', v: (t) => ((t * 4) & 1 ? 3.28 : 0.02) }, tx: { name: 'TX', say: 'serial data at 9600', v: (t) => { const i = Math.floor(t * 9600) % (serial.length + 40); return (serial[i] ?? 1) ? 3.29 : 0.03; } }, bad: { name: 'VREG', say: 'a 3.3 V regulator that’s failing', v: () => 1.62 },
};
// ---------- tags
const crcA = (d) => { let c = 0x6363; for (let b of d) { b ^= c & 255; b ^= (b << 4) & 255; c = ((c >> 8) ^ (b << 8) ^ (b << 3) ^ (b >> 4)) & 0xffff; } return [c & 255, c >> 8]; };
const enc = (s) => [...new TextEncoder().encode(s)];
const sticker = (uid, rec) => { const b = [...uid.slice(0, 3), 0x88 ^ uid[0] ^ uid[1] ^ uid[2], ...uid.slice(3), uid[3] ^ uid[4] ^ uid[5] ^ uid[6], 0x48, 0, 0, 0xe1, 0x10, 0x12, 0]; const m = rec ? [3, rec.length, ...rec, 0xfe] : [3, 0, 0xfe]; b.push(...m); while (b.length < 180) b.push(0); return b; };
const uri = (code, s) => { const p = [code, ...enc(s)]; return [0xd1, 1, p.length, 0x55, ...p]; }, text = (s) => { const p = [2, 0x65, 0x6e, ...enc(s)]; return [0xd1, 1, p.length, 0x54, ...p]; };
const U = [0x04, 0x5a, 0x21, 0x6a, 0x3c, 0x71, 0x80], tagOf = (rec) => ({ uid: U, sak: 0, mem: sticker(U, rec) });
export const TAGS = {
  link: { name: 'Sticker with a link', ...tagOf(uri(4, 'example.com/wifi')) }, note: { name: 'Sticker with a note', ...tagOf(text('Spare key is with Sam')) }, empty: { name: 'Blank sticker', ...tagOf(null) },
  door: { name: 'Building access card', uid: [0x3a, 0x91, 0x0c, 0x57], sak: 0x08 }, bank: { name: 'Bank card', uid: [0x08, 0x1f, 0x22, 0x90], sak: 0x20 },
};
/** The MFRC522 reader chip, as its registers look from the I2C side. Only what reading needs. */
class Reader {
  constructor(w) { this.w = w; this.r = new Uint8Array(64); this.reset(); this.onAt = null; this.on = 0; }
  reset() { this.r.fill(0); Object.assign(this.r, { 0x01: 0x20, 0x04: 0x14, 0x11: 0x3f, 0x14: 0x80, 0x37: 0x92 }); this.fifo = []; this.ans = null; this.field(); this.tag = 'idle'; }
  field() { const on = (this.r[0x14] & 3) === 3; if (on && this.onAt == null) { this.onAt = this.w.t; this.tag = 'idle'; } if (!on && this.onAt != null) { this.on += this.w.t - this.onAt; this.onAt = null; } }
  write(reg, d) {
    for (const v of d) {
      if (reg === 0x09) { if (this.fifo.length < 64) this.fifo.push(v); continue; }
      if (reg === 0x0a) { if (v & 0x80) this.fifo = []; continue; }
      if (reg === 0x04) { if (v & 0x80) this.r[4] |= v & 0x7f; else this.r[4] &= ~v; continue; }
      if (reg === 0x01) { this.r[1] = v & 0x3f; if ((v & 15) === 15) this.reset(); if ((v & 15) === 0) this.ans = null; continue; }
      this.r[reg] = v; if (reg === 0x14) this.field(); if (reg === 0x0d && v & 0x80 && (this.r[1] & 15) === 12) this.send(v & 7);
    }
  }
  settle() { const a = this.ans; if (!a || this.w.t < a.at) return; this.ans = null; if (a.d) { this.fifo = a.d; this.r[4] |= 0x20; this.r[0x0c] = a.bits || 0; } else this.r[4] |= 0x01; this.r[6] = 0; }
  read(reg) { this.settle(); if (reg === 0x09) return this.fifo.shift() ?? 0; if (reg === 0x0a) return this.fifo.length; return this.r[reg]; }
  send(bits) {
    const d = this.fifo; this.fifo = []; const air = (n) => (n * 9) / 105937, tick = (2 * (((this.r[0x2a] & 15) << 8) | this.r[0x2b]) + 1) / 13.56e6, out = this.r[0x2a] & 0x80 ? tick * ((this.r[0x2c] << 8) | this.r[0x2d]) : 0.1;
    const { id, d: far } = this.w.tag, T = id && far <= REACH ? TAGS[id] : null, lit = this.onAt != null && this.w.t - this.onAt >= 0.005; let a = null, ab = 0; const ok = () => { const [x, y] = crcA(d.slice(0, -2)); return d.at(-2) === x && d.at(-1) === y; };
    if (T !== this.T) { this.T = T; this.tag = 'idle'; }
    if (T && lit && this.r[0x15] & 0x40) {
      const part = (n) => { if (T.uid.length === 4) return T.uid; return n ? T.uid.slice(3) : [0x88, ...T.uid.slice(0, 3)]; }, n = { 0x93: 0, 0x95: 1 }[d[0]];
      if (bits === 7 && d.length === 1 && (d[0] === 0x26 || d[0] === 0x52)) { if (this.tag === 'idle') { this.tag = 'ready'; a = [T.uid.length === 7 ? 0x44 : 0x04, 0]; } else this.tag = 'idle'; }
      else if (n != null && this.tag === 'ready' && d[1] === 0x20 && !(n && T.uid.length === 4)) { const p = part(n); a = [...p, p[0] ^ p[1] ^ p[2] ^ p[3]]; }
      else if (n != null && this.tag === 'ready' && d[1] === 0x70 && d.length === 9 && ok()) { const p = part(n), more = T.uid.length === 7 && !n; if (p.every((v, i) => v === d[2 + i])) { const s = more ? 4 : T.sak; if (!more) this.tag = 'active'; a = [s, ...crcA([s])]; } }
      else if (this.tag === 'active' && d[0] === 0x30 && d.length === 4 && ok()) { if (T.mem && d[1] * 4 < T.mem.length) { const m = Array.from({ length: 16 }, (_, i) => T.mem[(d[1] * 4 + i) % T.mem.length]); a = [...m, ...crcA(m)]; } else { a = [4]; ab = 4; } }
    }
    this.ans = { at: this.w.t + air(d.length) + (a ? 90e-6 + air(a.length) : out), d: a, bits: ab };
  }
}
export class Pocket {
  /** hw comes from the build's wiring; see hardware() in pocket-checks.js. events: [{t, k:'ir'|'key'|'tag'|'probe', ...}] in time order. */
  constructor({ hw, events = [], limit = 10, onEnd }) {
    Object.assign(this, { hw, limit, onEnd }); this.t = 0; this.pin = Array.from({ length: 31 }, () => ({ f: 'in', out: 0, pull: 0 })); this.watch = {}; this.frames = []; this.ev = events; this.seed = 7; this.oled = new OLED(); this.reader = new Reader(this); this.next = null; this.seen = -1; this.edges = {}; this.adcs = 0;
    // infrared: the receiver's output idles high and drops while it sees flashes. It lags a little and stretches flashes a little.
    if (hw.ir?.on) { const E = []; let end = 0; for (const e of events) if (e.k === 'ir') { const R = REMOTES[e.r], f = flashes(R.p, R.a, e.c), many = R.p === 'sony' ? [0, 0.045, 0.09] : [0]; for (const w of many) { let t = Math.max(e.t + w, end + 0.02) + 0.0003; f.forEach((us, i) => { E.push([t, i % 2 ? 1 : 0]); const slop = (this.rnd() * 60 + 30) * (i % 2 ? -1 : 1); t += (us + slop) * 1e-6; }); E.push([t, 1]); end = t; } } this.edges[hw.ir.out] = E; }
    for (const k of ['next', 'ok']) if (hw.keys?.[k] != null) { const E = (this.edges[hw.keys[k]] ??= []); for (const e of events) if (e.k === 'key' && e.b === k) for (const [d, v] of [[0, 0], [0.0004, 1], [0.0009, 0], [0.15, 1], [0.1503, 0], [0.151, 1]]) E.push([e.t + d, v]); E.sort((a, b) => a[0] - b[0]); }
  }
  rnd() { this.seed = (this.seed * 1103515245 + 12345) & 0x7fffffff; return this.seed / 0x7fffffff; }
  last(k) { let r = null; for (const e of this.ev) { if (e.t > this.t) break; if (e.k === k) r = e; } return r; }
  get tag() { const e = this.last('tag'); return { id: e?.id || null, d: e?.d ?? 0 }; }
  line(n) { const E = this.edges[n]; if (!E) return null; let v = 1; for (let i = this.at?.[n] ?? 0; i < E.length && E[i][0] <= this.t; i++) v = E[i][1]; return v; }
  mode(n, m, pull) { const p = this.pin[n]; p.f = m ? 'out' : 'in'; p.pull = pull; }
  write(n, v) { this.pin[n].out = v ? 1 : 0; }
  read(n) { const p = this.pin[n]; if (p.f === 'out') return p.out; const E = this.edges[n]; if (E && (n === this.hw.ir?.out || p.pull === 1)) { let v = 1; for (const e of E) { if (e[0] > this.t) break; v = e[1]; } return v; } return p.pull === 1 ? 1 : 0; }
  irq(n, trig) { if (!trig) delete this.watch[n]; else { const E = this.edges[n] || []; let i = 0; while (i < E.length && E[i][0] <= this.t) i++; this.watch[n] = { trig, i }; } }
  /** Lets time pass. Returns what is left when an interrupt cuts in, or -1. */
  wait(s) {
    let best = null; for (const n in this.watch) { const w = this.watch[n], E = this.edges[n]; if (!E || (+n !== this.hw.ir?.out && this.pin[n].pull !== 1)) continue; while (w.i < E.length && !(w.trig & (E[w.i][1] ? 8 : 4))) w.i++; if (w.i < E.length && E[w.i][0] <= this.t + s && (!best || E[w.i][0] < best[0])) best = [E[w.i][0], +n]; }
    if (best) { const d = Math.max(0, best[0] - this.t); this.go(d); this.next = best[1]; this.watch[best[1]].i++; return Math.max(0, s - d); }
    this.go(s); return -1;
  }
  go(s) { this.t += s; const p = this.hw.probe; if (p?.on && p.hurt) { const e = this.last('probe'), v = e?.p ? POINTS[e.p].v(this.t) * p.k : 0; if (v > 3.6) { this.hurt = v; this.end('hurt'); throw new Error('END'); } } if (this.t >= this.limit) { this.end('time'); throw new Error('END'); } }
  end(why) { if (this.over) return; this.over = why; this.reader.field(); if (this.reader.onAt != null) { this.reader.on += this.t - this.reader.onAt; this.reader.onAt = this.t; } this.onEnd?.(why); }
  adc(n) { const p = this.hw.probe; this.adcs++; let v = 0.4 + this.rnd() * 0.2; if (n === 29) v = (this.hw.vsys || 0) / 3; else if (p?.on && p.pin === n) { const e = this.last('probe'); v = e?.p ? POINTS[e.p].v(this.t) * p.k * 0.997 + 0.002 : 0.004; } return Math.max(0, Math.min(65535, Math.round((v / 3.3) * 65535 + (this.rnd() - 0.5) * 90))) & 0xfff0; }
  /** One I2C transaction. Bytes go across as hex. null means nobody answered. */
  i2c(sda, scl, addr, hex, n) {
    const { screen: s, reader: r } = this.hw, w = []; for (let i = 0; i < hex.length; i += 2) w.push(parseInt(hex.substr(i, 2), 16));
    if (s?.on && s.sda === sda && s.scl === scl && s.addr === addr) { if (w.length) { this.oled.start(); for (const b of w) this.oled.write(b); } this.shot(); return n ? '43'.repeat(n) : ''; }
    if (r?.on && r.sda === sda && r.scl === scl && r.addr === addr) { if (w.length) this.reg = w[0] & 63; if (w.length > 1) this.reader.write(this.reg, w.slice(1)); let o = ''; for (let i = 0; i < n; i++) o += this.reader.read(this.reg).toString(16).padStart(2, '0'); return o; }
    return null;
  }
  shot() { if (this.oled.version === this.seen) return; this.seen = this.oled.version; const o = this.oled, F = this.frames, l = F.at(-1), f = { t: this.t, on: o.on, inv: !!o.inv, ram: o.ram.slice() }; if (l && l.on === f.on && l.inv === f.inv && l.ram.every((v, i) => v === f.ram[i])) return; if (l && f.t - l.t < 0.004) F[F.length - 1] = f; else F.push(f); }
}
