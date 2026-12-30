// Two-core Raspberry Pi Pico (RP2040) on top of rp2040js (MIT, Uri Shaked).
// Added here: second core, inter-core FIFO, flash erase/program, flash unique id, USB serial.
import { RP2040 } from './vendor/rp2040js/rp2040.js';
import { SimulationClock } from './vendor/rp2040js/clock/simulation-clock.js';
import { CortexM0Core } from './vendor/rp2040js/cortex-m0-core.js';
import { RPPPB } from './vendor/rp2040js/peripherals/ppb.js';
import { RPSIO } from './vendor/rp2040js/sio.js';
import { USBCDC } from './vendor/rp2040js/usb/cdc.js';
import { bootromB1 } from './vendor/bootrom.js';

const FLASH = 0x10000000;
const quiet = { debug() {}, info() {}, warn() {}, error() {} };

/** SIO block: shared GPIO and spinlocks, private divider/interpolator/FIFO per core. */
class DualSIO {
  constructor(pico) {
    this.p = pico;
    this.bank = [new RPSIO(pico.rp), new RPSIO(pico.rp)];
    this.fifo = [[], []]; // fifo[n] = words waiting to be read by core n
    this.wof = [0, 0]; this.roe = [0, 0];
  }
  // GPIOPin reads these two
  get gpioValue() { return this.bank[0].gpioValue; }
  get gpioOutputEnable() { return this.bank[0].gpioOutputEnable; }
  irq(n) {
    this.p.cores[n].setInterrupt(15 + n, this.fifo[n].length > 0 || !!this.wof[n] || !!this.roe[n]);
  }
  readUint32(o) {
    const c = this.p.active;
    if (o === 0) return c;
    if (o === 0x50) return (this.fifo[c].length ? 1 : 0) | (this.fifo[c ^ 1].length < 8 ? 2 : 0) | (this.wof[c] << 2) | (this.roe[c] << 3);
    if (o === 0x58) {
      if (!this.fifo[c].length) { this.roe[c] = 1; return 0; }
      const v = this.fifo[c].shift(); this.irq(c); return v;
    }
    if ((o >= 0x60 && o < 0x100)) return this.bank[c].readUint32(o);
    return this.bank[0].readUint32(o);
  }
  writeUint32(o, v) {
    const c = this.p.active;
    if (o === 0x54) {
      if (this.fifo[c ^ 1].length < 8) { this.fifo[c ^ 1].push(v >>> 0); this.irq(c ^ 1); }
      else this.wof[c] = 1;
      this.p.sev();
      return;
    }
    if (o === 0x50) { this.wof[c] = 0; this.roe[c] = 0; this.irq(c); return; }
    if (o >= 0x60 && o < 0x100) return this.bank[c].writeUint32(o, v);
    this.bank[0].writeUint32(o, v);
  }
}

/** Serial flash behind the SSI: answers the few raw commands the SDK sends. */
class FlashSSI {
  constructor(old, id) { this.old = old; this.id = id; this.rx = []; this.n = 0; this.cmd = 0; this.regs = {}; }
  readUint32(o) {
    if (o === 0x28) return 0x6 | (this.rx.length ? 0x8 : 0);
    if (o === 0x24) return this.rx.length;
    if (o === 0x20) return 0;
    if (o === 0x60) return this.rx.length ? this.rx.shift() : 0;
    return this.regs[o] ?? this.old.readUint32(o);
  }
  writeUint32(o, v) {
    if (o === 0x60) {
      if (this.n === 0) this.cmd = v & 0xff;
      let r = 0;
      if (this.cmd === 0x4b && this.n >= 5) r = this.id[(this.n - 5) & 7];
      if (this.cmd === 0x9f) r = [0, 0xef, 0x40, 0x15][this.n] ?? 0; // W25Q16
      if (this.cmd === 0x35) r = 2; // quad enabled
      this.n++; this.rx.push(r); return;
    }
    if (o === 8) { this.n = 0; this.rx = []; }
    this.regs[o] = v;
  }
  writeUint32Atomic(o, v) { this.writeUint32(o, v); }
  cs() { this.n = 0; }
}

export class Pico {
  constructor({ uniqueId = [0xe6, 0x61, 1, 2, 3, 4, 5, 6], quantum = 16 } = {}) {
    this.clock = new SimulationClock();
    const rp = (this.rp = new RP2040(this.clock));
    rp.logger = quiet;
    this.active = 0; this.quantum = quantum; this.instructions = 0; this.idleNs = 0; this.spin = [0, 0]; this.snap = [];
    const core1 = new CortexM0Core(rp);
    this.cores = [rp.core, core1];
    const facade = Object.create(rp, { core: { value: core1 } });
    this.ppb = [rp.ppb, new RPPPB(facade, 'PPB1')];
    const pico = this;
    rp.ppb = {
      readUint32: (o) => pico.ppb[pico.active].readUint32(o),
      writeUint32: (o, v) => pico.ppb[pico.active].writeUint32(o, v),
      systickTimer: { set frequency(f) { pico.ppb[0].systickTimer.frequency = f; pico.ppb[1].systickTimer.frequency = f; } },
    };
    rp.sio = new DualSIO(this);
    rp.setInterrupt = (irq, v) => { this.cores[0].setInterrupt(irq, v); this.cores[1].setInterrupt(irq, v); };
    rp.onSEV = () => this.sev();
    rp.onBreak = (code) => this.trap(code);
    rp.loadBootrom(bootromB1);
    this.patchRom();
    this.ssi = new FlashSSI(rp.peripherals[0x18000], uniqueId);
    rp.peripherals[0x18000] = this.ssi;
    // IO_QSPI chip-select override marks the start of each raw flash command
    const q = rp.peripherals[0x40018], qw = q.writeUint32Atomic.bind(q);
    q.writeUint32Atomic = (o, v, t) => { this.ssi.cs(); qw(o, v, t); };
    q.readUint32 = () => 0; q.writeUint32 = () => {};
    // PSM: forcing core 1 off resets it
    const psm = rp.peripherals[0x40010], pw = psm.writeUint32.bind(psm);
    psm.writeUint32 = (o, v) => {
      const was = psm.frceOff & (1 << 16); pw(o, v);
      if (o === 4 && was && !(psm.frceOff & (1 << 16))) this.resetCore1();
      if (o === 4 && psm.frceOff & (1 << 16)) this.core1Off = true;
    };
    this.halted = false; this.onHalt = () => {};
    this.usb = new USBCDC(rp.usbCtrl);
    this.cores[0].PC = FLASH; this.resetCore1();
  }
  sev() { for (const c of this.cores) { c.eventRegistered = true; if (c.waiting) c.waiting = false; } }
  resetCore1() {
    const c = this.cores[1]; this.core1Off = false;
    c.VTOR = 0; c.reset(); c.PM = false; c.IPSR = 0; c.currentMode = 0; c.SPSEL = 0; c.waiting = false;
    c.enabledInterrupts = 0; c.pendingInterrupts = 0;
    this.rp.sio.fifo[0].length = 0; this.rp.sio.fifo[1].length = 0;
  }
  // Replace bootrom flash routines with a breakpoint we service here.
  patchRom() {
    const rom = new DataView(this.rp.bootrom.buffer);
    let t = rom.getUint16(0x14, true); this.romFn = {};
    for (; rom.getUint16(t, true); t += 4) {
      const code = String.fromCharCode(rom.getUint8(t), rom.getUint8(t + 1)), fn = rom.getUint16(t + 2, true) & ~1;
      const n = { IF: 0xe0, EX: 0xe1, RE: 0xe2, RP: 0xe3, FC: 0xe4, CX: 0xe5 }[code];
      if (n) { rom.setUint16(fn, 0xbe00 | n, true); this.romFn[n] = fn; }
    }
  }
  trap(code) {
    const c = this.cores[this.active], r = c.registers;
    if (code >= 0xe0 && code <= 0xe5) {
      const f = this.rp.flash;
      if (code === 0xe2) f.fill(0xff, r[0], r[0] + r[1]);
      if (code === 0xe3) for (let i = 0; i < r[2]; i++) f[r[0] + i] &= this.rp.readUint8(r[1] + i);
      if (code === 0xe2 || code === 0xe3) this.flashWrites = (this.flashWrites || 0) + 1;
      this.trapReturn = true; return;
    }
    this.halted = true; this.haltInfo = { code, core: this.active, pc: r[15] >>> 0, lr: r[14] >>> 0 }; this.onHalt(this.haltInfo);
  }
  loadUF2(u8) {
    const d = new DataView(u8.buffer, u8.byteOffset, u8.byteLength); let n = 0;
    for (let i = 0; i + 512 <= u8.length; i += 512) {
      if (d.getUint32(i, true) !== 0x0a324655) throw new Error('not a UF2 file');
      const addr = d.getUint32(i + 12, true), len = d.getUint32(i + 16, true);
      if (addr >>> 24 !== 0x10) continue;
      this.rp.flash.set(u8.subarray(i + 32, i + 32 + len), addr - FLASH); n += len;
    }
    return n;
  }
  step(n) {
    const c = this.cores[n]; this.active = n; let cyc = 0;
    if (c.waiting && c.interruptsUpdated && c.checkForInterrupts()) c.waiting = false;
    for (let i = 0; i < this.quantum && !c.waiting && !this.halted; i++) {
      cyc += c.executeInstruction(); this.instructions++;
      if (this.trapReturn) { this.trapReturn = false; c.PC = c.LR & ~1; cyc += 2000; }
    }
    return cyc;
  }
  /** A core that comes back to the same instruction with identical registers is only spinning:
   *  nothing but an interrupt or the other core can change the outcome, so we may skip time. */
  detectSpin(n) {
    const c = this.cores[n]; if (c.waiting) return;
    const pc = c.PC, r = c.registers, s = (this.snap[n] ??= new Uint32Array(16)); s.set(r); const fl = c.APSR; this.active = n; let cyc = 0;
    for (let i = 1; i <= 40; i++) {
      cyc += c.executeInstruction(); this.instructions++;
      if (this.trapReturn) { this.trapReturn = false; c.PC = c.LR & ~1; break; }
      if (c.waiting || this.halted) break;
      if (c.PC === pc) { if (c.APSR === fl && r.every((v, j) => v === s[j])) this.spin[n] = i; break; }
    }
    return cyc;
  }
  spinOnce(n) {
    const c = this.cores[n], s = this.snap[n], r = c.registers; this.active = n;
    for (let i = this.spin[n]; i--; ) { c.executeInstruction(); this.instructions++; if (this.trapReturn) { this.trapReturn = false; c.PC = c.LR & ~1; } }
    for (let j = 0; j < 16; j++) if (r[j] !== s[j]) { this.spin[n] = 0; return; }
  }
  /** Run until the simulated clock has moved `ms`, or until `budget` wall-clock ms are used. */
  run(ms, budget = Infinity) {
    const end = this.clock.nanos + ms * 1e6, t0 = Date.now(), [c0, c1] = this.cores, sp = this.spin; let k = 0;
    while (this.clock.nanos < end && !this.halted) {
      let a = 0, b = 0;
      if (sp[0]) this.spinOnce(0); else a = this.step(0);
      if (sp[1]) this.spinOnce(1); else if (!this.core1Off) b = this.step(1);
      const cyc = Math.max(a, b);
      if (cyc) this.clock.tick((cyc * 1e9) / this.rp.clkSys);
      else { const j = Math.max(1, Math.min(this.clock.nanosToNextAlarm || 1000, end - this.clock.nanos, 50000)); this.idleNs += j; this.clock.tick(j); }
      if ((++k & 127) === 0) { for (const n of [0, 1]) if (!sp[n] && !(n && this.core1Off)) this.detectSpin(n); if ((k & 4095) === 0 && Date.now() - t0 > budget) break; }
    }
    return this.clock.nanos / 1e6;
  }
}
