// A whole node: Pico + the parts the user wired to it. The wiring decides what the firmware can reach.
import { Pico } from './pico.mjs';
import { SX1262 } from './sx1262.mjs';
import { OLED } from './oled.mjs';
import * as P from './proto.mjs';
export const GOOD = { lora: { sck: 10, mosi: 11, miso: 12, cs: 3, reset: 15, busy: 2, dio1: 20, power: true }, oled: { sda: 4, scl: 5, power: true } };
const SPI1 = { sck: [10, 14, 26], tx: [11, 15, 27], rx: [8, 12, 28] };
const I2C = (sda, scl) => (sda % 2 === 0 && scl === sda + 1 && sda < 29 ? (sda >> 1) % 2 : -1);
const REBOOT = { reboot: true };
export class Node {
  constructor({ uf2, wiring = GOOD, uid, name = 'node', onLog = () => {}, onFrame = () => {}, onTx = () => {}, air, fs }) {
    Object.assign(this, { uf2, wiring, uid, name, onLog, onFrame, onTx, air, fs }); this.t0 = 0; this.reboots = 0; this.build();
  }
  build(flash) {
    const p = (this.pico = new Pico({ uniqueId: this.uid })); if (flash) p.rp.flash.set(flash); else { (this.uf2.base ? p.rp.flash.set(this.uf2.bytes, this.uf2.base - 0x10000000) : p.loadUF2(this.uf2)); for (const [a, b] of this.fs || []) p.rp.flash.set(typeof b === 'string' ? Uint8Array.from(atob(b), (c) => c.charCodeAt(0)) : b, a); }
    const w = this.wiring, g = p.rp.gpio; this.split = new P.Splitter((l) => this.onLog(l, this), (f) => this.frame(f));
    p.usb.onSerialData = (b) => this.split.push(b); this.usbUp = false; p.usb.onDeviceConnected = () => (this.usbUp = true);
    const wd = p.rp.peripherals[0x40058]; wd.onWatchdogTrigger = () => { throw REBOOT; };
    p.onHalt = (h) => this.onLog(`!! processor stopped at ${h.pc.toString(16)}`, this);
    this.radio = null; this.oled = null;
    const spi = p.rp.spi[1]; spi.onTransmit = () => spi.completeTransmit(0);
    if (w.lora?.power) {
      const L = w.lora, drive = (pin, v) => { if (pin != null && g[pin]) g[pin].setInputValue(v); };
      const r = (this.radio = new SX1262(p.clock, { dio1: (v) => drive(L.dio1, v), busy: (v) => drive(L.busy, v), tx: (k) => { this.onTx(k, this); this.air?.send(this, k); }, channelBusy: () => this.air?.busyFor(this), rssiNow: () => this.air?.rssiNow(this) }));
      const clocked = SPI1.sck.includes(L.sck), tx = SPI1.tx.includes(L.mosi), rx = SPI1.rx.includes(L.miso);
      spi.onTransmit = (v) => {
        const on = (pin) => pin != null && g[pin].functionSelect === 1;
        const out = clocked && on(L.sck) ? r.spi(tx && on(L.mosi) ? v : 0) : 0; spi.completeTransmit(rx && on(L.miso) ? out : 0);
      };
      // 0 = driven low, 1 = driven high; anything else floats high through the module's pull-up
      const watch = (pin, fn) => { if (pin == null) return; g[pin].addListener((s) => fn(s !== 0)); };
      watch(L.cs, (v) => r.nss(v)); watch(L.reset, (v) => r.nreset(v));
    }
    // Idle levels: a pin with its pull-up on, or driving high, reads high unless a part drives it.
    const driven = new Set(w.lora?.power ? [w.lora.dio1, w.lora.busy] : []);
    g.forEach((pin, i) => { if (!driven.has(i)) pin.addListener((s) => { if (this.pressed && i === w.button?.pin) return; if (!this.sdaLow || i !== w.oled?.sda) pin.setInputValue(s === 1 || s === 3); }); });
    if (w.oled?.power) {
      const bus = I2C(w.oled.sda, w.oled.scl);
      if (bus >= 0) {
        const o = (this.oled = new OLED(w.oled)), i = p.rp.i2c[bus]; let sel = false;
        const on = () => g[w.oled.sda].functionSelect === 3 && g[w.oled.scl].functionSelect === 3;
        i.onConnect = (a) => { sel = a === (w.oled.addr ?? 0x3c) && on(); if (sel) o.start(); i.completeConnect(sel); };
        i.onWriteByte = (b) => { if (sel) o.write(b); i.completeWrite(sel); }; i.onReadByte = () => i.completeRead(sel ? o.read() : 0xff);
        // The Arduino core probes addresses by bit-banging the pins, so answer that too.
        const SDA = g[w.oled.sda], SCL = g[w.oled.scl], lvl = (p) => !(p.functionSelect === 5 && p.value === 0); let d = true, c = true, n = -1, sh = 0;
        const pull = (v) => { this.sdaLow = v; SDA.setInputValue(!v && lvl(SDA)); };
        const edge = () => {
          const nd = lvl(SDA), nc = lvl(SCL);
          if (c && nc && d && !nd) { n = 0; sh = 0; } else if (c && nc && !d && nd) { n = -1; if (this.sdaLow) pull(false); }
          else if (n >= 0 && !c && nc) { if (n < 8) sh = (sh << 1) | (nd ? 1 : 0); n++; }
          else if (n >= 0 && c && !nc) { if (n === 8 && sh >> 1 === (w.oled.addr ?? 0x3c)) pull(true); if (n === 9) { pull(false); n = -1; } }
          d = nd; c = nc;
        };
        SDA.addListener(edge); SCL.addListener(edge);
      }
    }
  }
  get now() { return this.t0 + this.pico.clock.nanos / 1e6; }
  /** Advance to absolute simulated time `t` (ms). */
  until(t, budget) {
    while (this.now < t && !this.pico.halted) {
      let again = false;
      try { this.pico.run(Math.min(t - this.now, 5), budget); } catch (e) { if (e !== REBOOT) throw e; again = true; }
      if (again) { this.reboots++; this.t0 = this.now; const fl = this.pico.rp.flash.slice(0, 2 << 20); this.build(fl); this.onReboot?.(this); }
      if (budget) break;
    }
  }
  sendBytes(a) { for (const b of a) this.txq = [...(this.txq || []), b]; this.pump(); }
  pump() { const q = this.txq || []; while (q.length && !this.pico.usb.txFIFO.full) this.pico.usb.sendSerialByte(q.shift()); }
  send(p) { this.sendBytes(P.frame(p)); }
  frame(fr) { if (fr[3]) this.num = P.decode(fr[3][0])[1]?.[0] ?? this.num; this.onFrame(fr, this); }
  press(down) { const b = this.wiring.button?.pin; if (b == null) return; this.pressed = down; this.pico.rp.gpio[b].setInputValue(!down); }
}
