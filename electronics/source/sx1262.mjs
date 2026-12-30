// Behaviour model of the Semtech SX1262 LoRa radio, as firmware sees it over SPI.
// Written from Semtech's public driver (BSD) and datasheet. It models commands, registers, buffer,
// IRQ lines, BUSY and time on air. It does NOT model analogue radio behaviour.
const BW = { 0: 7.81, 8: 10.42, 1: 15.63, 9: 20.83, 2: 31.25, 0x0a: 41.67, 3: 62.5, 4: 125, 5: 250, 6: 500 };
export function airtimeMs({ sf, bw, cr, ldro, preamble, len, crc = 1, implicit = 0 }) {
  const lo = sf <= 6, bits = 8 * len + 16 * crc - 4 * sf + (lo ? 0 : 8) + (implicit ? 0 : 20);
  const sym = preamble + (lo ? 6.25 : 4.25) + 8 + Math.ceil(Math.max(bits, 0) / (4 * (sf - (ldro && !lo ? 2 : 0)))) * (cr + 4);
  return (sym * 2 ** sf) / bw;
}
export class SX1262 {
  constructor(clock, hooks = {}) {
    this.clock = clock; this.hooks = hooks; // hooks: dio1(bool), busy(bool), tx(packet), log(text)
    this.reg = new Uint8Array(0x10000); this.buf = new Uint8Array(256);
    this.tx = clock.createAlarm(() => this.txDone());
    this.rxT = clock.createAlarm(() => { if (this.mode === 'rx' && !this.incoming) { this.irq(1 << 9); this.mode = 'stdby'; } });
    this.cadT = clock.createAlarm(() => this.cadDone());
    this.busyT = clock.createAlarm(() => this.setBusy(false));
    this.seen = {}; this.txCount = 0; this.rxCount = 0; this.txMs = 0; this.rxMs = 0;
    this.powered = true; this.reset();
  }
  reset() {
    this.mode = 'stdby'; this.irqs = 0; this.mask = 0; this.dio1Mask = 0; this.base = [0, 0]; this.errors = 0;
    this.p = { sf: 7, bw: 125, cr: 1, ldro: 0, preamble: 8, implicit: 0, len: 255, crc: 1, iq: 0 }; this.freq = 0; this.dbm = 14;
    this.reg.fill(0); this.reg.set(new TextEncoder().encode('SX1261 V2D 2D02'), 0x320);
    this.reg[0x740] = 0x14; this.reg[0x741] = 0x24; this.reg[0x8ac] = 0x94; this.reg[0x8e7] = 0x38;
    this.rxLen = 0; this.rxStart = 0; this.last = { rssi: -120, snr: -20 }; this.incoming = null;
    this.tx.cancel(); this.rxT.cancel(); this.cadT.cancel(); this.selected = false; this.bytes = [];
    this.setBusy(false); this.dio();
  }
  setBusy(v) { this.busyV = v; this.hooks.busy?.(v); }
  dio() { const v = !!(this.irqs & this.dio1Mask); this.hooks.dio1?.(v); }
  irq(bits) { this.irqs |= bits & this.mask; this.dio(); }
  status() { return ({ stdby: 2, fs: 4, rx: 5, tx: 6, sleep: 2, cad: 5 }[this.mode] << 4) | 0x02; }
  nreset(level) { if (!level) this.held = true; else if (this.held) { this.held = false; this.seen.reset = 1; this.reset(); } }
  nss(level) {
    if (!level) { this.selected = true; this.bytes = []; if (this.mode === 'sleep') this.mode = 'stdby'; return; }
    if (this.selected) { this.selected = false; if (this.bytes.length) this.exec(this.bytes); }
  }
  /** One SPI byte in, one out. */
  spi(b) {
    if (!this.selected || this.held || !this.powered) return 0;
    const n = this.bytes.push(b) - 1, [op, a, c] = this.bytes;
    if (n === 0) return this.status();
    switch (op) {
      case 0x1d: return n >= 4 ? this.readReg(((a << 8) | c) + n - 4) : this.status();
      case 0x1e: return n >= 3 ? this.buf[(a + n - 3) & 255] : this.status();
      case 0x12: return n === 2 ? this.irqs >> 8 : n === 3 ? this.irqs & 255 : this.status();
      case 0x13: return n === 2 ? this.rxLen : n === 3 ? this.rxStart : this.status();
      case 0x14: return n === 2 || n === 4 ? Math.min(255, Math.round(-this.last.rssi * 2)) : n === 3 ? (Math.round(this.last.snr * 4) & 255) : this.status();
      case 0x15: return n === 2 ? Math.min(255, Math.round(-(this.hooks.rssiNow?.() ?? -115) * 2)) : this.status();
      case 0x11: return n === 2 ? 1 : this.status();
      case 0x17: return n >= 2 ? 0 : this.status();
      case 0x10: return n >= 2 ? 0 : this.status();
    }
    return this.status();
  }
  readReg(a) { if (a >= 0x819 && a <= 0x81c) return (Math.random() * 256) | 0; return this.reg[a & 0xffff]; }
  exec(b) {
    const op = b[0], u16 = (i) => (b[i] << 8) | b[i + 1], u24 = (i) => (b[i] << 16) | (b[i + 1] << 8) | b[i + 2];
    this.seen[op] = (this.seen[op] || 0) + 1; let busyUs = 1;
    switch (op) {
      case 0x80: this.stop(); this.mode = 'stdby'; break;
      case 0xc1: this.stop(); this.mode = 'fs'; busyUs = 50; break;
      case 0x84: this.stop(); this.mode = 'sleep'; break;
      case 0x86: this.freq = (((b[1] * 2 ** 24) + u24(2)) * 32e6) / 2 ** 25; break;
      case 0x8b: this.p.sf = b[1]; this.p.bw = BW[b[2]]; this.p.cr = b[3]; this.p.ldro = b[4]; break;
      case 0x8c: this.p.preamble = u16(1); this.p.implicit = b[3]; this.p.len = b[4]; this.p.crc = b[5]; this.p.iq = b[6]; break;
      case 0x8e: this.dbm = (b[1] << 24) >> 24; break;
      case 0x95: this.pa = b.slice(1, 5); break;
      case 0x8f: this.base = [b[1], b[2]]; break;
      case 0x0e: for (let i = 2; i < b.length; i++) this.buf[(b[1] + i - 2) & 255] = b[i]; break;
      case 0x0d: for (let i = 3; i < b.length; i++) this.reg[(u16(1) + i - 3) & 0xffff] = b[i]; break;
      case 0x08: this.mask = u16(1); this.dio1Mask = u16(3); this.dio(); break;
      case 0x02: this.irqs &= ~u16(1); this.dio(); break;
      case 0x97: this.tcxo = [1.6, 1.7, 1.8, 2.2, 2.4, 2.7, 3.0, 3.3][b[1] & 7]; break;
      case 0x9d: this.dio2switch = !!b[1]; break;
      case 0x89: case 0x98: busyUs = 3500; break;
      case 0x83: this.startTx(); busyUs = 100; break;
      case 0x82: this.startRx(u24(1)); busyUs = 80; break;
      case 0x94: this.startRx(0xffffff); this.duty = [u24(1), u24(4)]; busyUs = 80; break;
      case 0xc5: this.stop(); this.mode = 'cad'; this.cadT.schedule((2 * 2 ** this.p.sf / this.p.bw) * 1e6); break;
    }
    this.setBusy(true); this.busyT.schedule(busyUs * 1000);
  }
  stop() { this.accountRx(); this.tx.cancel(); this.rxT.cancel(); this.cadT.cancel(); if (this.mode === 'rx') this.incoming = null; }
  accountRx() { if (this.rxSince != null) { this.rxMs += (this.clock.nanos - this.rxSince) / 1e6; this.rxSince = null; } }
  power() { // dBm actually asked for, following the PA table RadioLib/Meshtastic uses
    return this.dbm;
  }
  startTx() {
    this.stop(); this.mode = 'tx'; const len = this.p.len;
    const data = Uint8Array.from({ length: len }, (_, i) => this.buf[(this.base[0] + i) & 255]);
    const ms = airtimeMs({ ...this.p, len }); this.txCount++; this.txMs += ms;
    this.tx.schedule(ms * 1e6);
    this.hooks.tx?.({ data, ms, freq: this.freq, ...this.p, len, dbm: this.dbm, pa: this.pa, sync: (this.reg[0x740] << 8) | this.reg[0x741], at: this.clock.nanos / 1e6 });
  }
  txDone() { this.mode = 'stdby'; this.irq(1); }
  startRx(t) {
    this.stop(); this.mode = 'rx'; this.rxSince = this.clock.nanos;
    if (t && t !== 0xffffff) this.rxT.schedule(t * 15625);
  }
  cadDone() { this.mode = 'stdby'; this.irq((1 << 7) | (this.hooks.channelBusy?.() ? 1 << 8 : 0)); }
  matches(k) { return this.mode === 'rx' && Math.abs(k.freq - this.freq) < this.p.bw * 250 && k.sf === this.p.sf && k.bw === this.p.bw && k.sync === ((this.reg[0x740] << 8) | this.reg[0x741]) && k.iq === this.p.iq; }
  /** Called by the shared air when a packet starts arriving. Returns true if this radio locks on. */
  hear(k) { if (this.incoming || !this.matches(k)) return false; this.incoming = k; this.irq(1 << 2); return true; }
  header(k) { if (this.incoming === k) this.irq(1 << 4); }
  /** Packet finished. ok=false means a collision or too weak to decode. */
  finish(k, ok, rssi, snr) {
    if (this.incoming !== k) return; this.incoming = null;
    this.last = { rssi, snr };
    if (!ok) { this.irq((1 << 6) | (1 << 1)); return; }
    this.rxStart = this.base[1]; this.rxLen = k.data.length; k.data.forEach((v, i) => (this.buf[(this.base[1] + i) & 255] = v));
    this.reg[0x749] = k.cr << 4; this.rxCount++; this.irq(1 << 1);
  }
}
