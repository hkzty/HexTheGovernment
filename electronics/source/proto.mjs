// The small part of Meshtastic's serial protocol we need (field numbers from meshtastic/protobufs).
const te = new TextEncoder(), td = new TextDecoder();
const vi = (n) => { const o = []; n = BigInt(n); if (n < 0n) n += 1n << 64n; do { let b = Number(n & 127n); n >>= 7n; if (n) b |= 128; o.push(b); } while (n); return o; };
export const f = { v: (k, n) => [...vi(k << 3), ...vi(n)], b: (k, a) => [...vi((k << 3) | 2), ...vi(a.length), ...a], s: (k, s) => f.b(k, [...te.encode(s)]), x: (k, n) => [...vi((k << 3) | 5), n & 255, (n >>> 8) & 255, (n >>> 16) & 255, (n >>> 24) & 255] };
export function decode(u8) {
  const o = {}; let i = 0; const rv = () => { let r = 0n, s = 0n, b; do { b = u8[i++]; r |= BigInt(b & 127) << s; s += 7n; } while (b & 128 && i <= u8.length); return r; };
  while (i < u8.length) {
    const t = Number(rv()), k = t >> 3, w = t & 7; let v;
    if (w === 0) v = Number(BigInt.asIntN(64, rv())); else if (w === 2) { const n = Number(rv()); v = u8.slice(i, i + n); i += n; }
    else if (w === 5) { v = (u8[i] | (u8[i + 1] << 8) | (u8[i + 2] << 16) | (u8[i + 3] << 24)) >>> 0; i += 4; } else if (w === 1) { v = u8.slice(i, i + 8); i += 8; } else break;
    (o[k] ??= []).push(v);
  }
  return o;
}
export const text = (a) => td.decode(a);
export const frame = (p) => [0x94, 0xc3, p.length >> 8, p.length & 255, ...p];
export const BROADCAST = 0xffffffff, ANZ = 6;
let id = (Math.random() * 1e9) | 0;
export const packet = ({ to, port, payload, wantResponse, wantAck, hop = 3 }) => f.b(1, [...f.x(2, to), ...f.b(4, [...f.v(1, port), ...f.b(2, payload), ...(wantResponse ? f.v(3, 1) : [])]), ...f.x(6, ++id), ...f.v(9, hop), ...(wantAck ? f.v(10, 1) : [])]);
export const wantConfig = (n) => f.v(3, n);
export const admin = (me, msg) => packet({ to: me, port: 6, payload: msg, wantAck: false });
export const setOwner = (l, s) => f.b(32, [...f.s(2, l), ...f.s(3, s)]);
export const setLora = ({ region = ANZ, preset = 0, txPower = 14, hops = 3 }) => f.b(34, f.b(6, [...f.v(1, 1), ...f.v(2, preset), ...f.v(7, region), ...f.v(8, hops), ...f.v(9, 1), ...f.v(10, txPower)]));
/** Splits a serial stream into log text and protobuf frames. */
export class Splitter {
  constructor(onLog, onFrame) { this.b = []; this.onLog = onLog; this.onFrame = onFrame; this.line = []; }
  push(u8) {
    for (const c of u8) {
      this.b.push(c); const b = this.b;
      if (b[0] !== 0x94) { b.length = 0; this.ch(c); continue; }
      if (b.length === 2 && b[1] !== 0xc3) { b.length = 0; this.ch(c); continue; }
      if (b.length >= 4) { const n = (b[2] << 8) | b[3]; if (n > 512) { b.length = 0; continue; } if (b.length === 4 + n) { const p = Uint8Array.from(b.slice(4)); b.length = 0; this.onFrame(decode(p)); } }
    }
  }
  ch(c) { if (c === 10) { const s = td.decode(Uint8Array.from(this.line)).replace(/\x1b\[[0-9;]*m/g, '').trim(); this.line = []; if (s) this.onLog(s); } else if (c !== 13) this.line.push(c); }
}
