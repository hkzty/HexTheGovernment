// sim/oled.mjs
var OLED = class {
  constructor({ sh1106 = false } = {}) {
    this.sh = sh1106;
    this.ram = new Uint8Array(1024);
    this.col = this.page = 0;
    this.c0 = 0;
    this.c1 = 127;
    this.p0 = 0;
    this.p1 = 7;
    this.mode = sh1106 ? 2 : 2;
    this.on = false;
    this.need = 0;
    this.args = [];
    this.version = 0;
    this.writes = 0;
  }
  start() {
    this.first = true;
  }
  write(b) {
    if (this.first) {
      this.data = !!(b & 64);
      this.first = false;
      return;
    }
    this.data ? this.pix(b) : this.cmd(b);
  }
  read() {
    return this.sh ? 8 : 67;
  }
  pix(b) {
    const x = this.sh ? this.col - 2 : this.col;
    if (x >= 0 && x < 128) this.ram[this.page * 128 + x] = b;
    this.version++;
    this.col++;
    if (this.mode !== 2 && this.col > this.c1) {
      this.col = this.c0;
      if (++this.page > this.p1) this.page = this.p0;
    }
  }
  cmd(b) {
    if (this.need) {
      this.args.push(b);
      if (--this.need === 0) this.done();
      return;
    }
    const n = { 32: 1, 33: 2, 34: 2, 129: 1, 168: 1, 211: 1, 213: 1, 217: 1, 218: 1, 219: 1, 141: 1, 173: 1 }[b];
    if (n) {
      this.op = b;
      this.need = n;
      this.args = [];
      return;
    }
    if (b >= 176 && b <= 183) this.page = b & 7;
    else if (b < 16) this.col = this.col & 240 | b;
    else if (b < 32) this.col = this.col & 15 | (b & 15) << 4;
    else if (b === 174) this.on = false;
    else if (b === 175) this.on = true;
    else if (b === 166) this.inv = false;
    else if (b === 167) this.inv = true;
    else if ((b & 254) === 160) this.flipX = !(b & 1);
    else if (b === 192) this.flipY = true;
    else if (b === 200) this.flipY = false;
    this.version++;
  }
  done() {
    const a = this.args;
    if (this.op === 32) this.mode = a[0];
    if (this.op === 33) [this.c0, this.c1] = a, this.col = a[0];
    if (this.op === 34) [this.p0, this.p1] = a, this.page = a[0];
  }
  ascii() {
    let s = "";
    for (let y = 0; y < 64; y += 2) {
      for (let x = 0; x < 128; x++) {
        const t = this.ram[(y >> 3) * 128 + x] >> (y & 7) & 3;
        s += [" ", "▀", "▄", "█"][t];
      }
      s += "\n";
    }
    return s;
  }
};

// sim/kit/board.mjs
var Board = class {
  constructor({ hw, set }) {
    Object.assign(this, { hw, set: set || {}, t: 0, done: 0, down: {}, dt: 1e-3, oled: new OLED(), sent: 0 });
    this.pin = Array.from({ length: 30 }, () => ({ f: "in", out: 0, pull: 0, pwm: null }));
  }
  level(n) {
    const p = this.pin[n];
    return p?.pwm ? p.pwm[1] > 0 ? 1 : 0 : p?.f === "out" ? p.out : null;
  }
  look() {
  }
  step() {
  }
  msg() {
  }
  /** Let the world move up to now. */
  move() {
    while (this.done + this.dt <= this.t) {
      this.done += this.dt;
      this.step(this.dt);
    }
  }
  mode(n, m, pull) {
    this.move();
    const p = this.pin[n];
    p.f = m ? "out" : "in";
    p.pull = pull;
    p.pwm = null;
    this.look(n);
  }
  write(n, v) {
    this.move();
    this.pin[n].out = v ? 1 : 0;
    this.look(n);
  }
  pwm(n, f, d) {
    this.t += 6e-6;
    this.move();
    const p = this.pin[n];
    p.f = "out";
    p.pwm = f ? [f, d] : null;
    this.look(n);
  }
  /** How long a pulse is on this pin, in microseconds, or null when there is none. */
  pulse(n) {
    const p = this.pin[n]?.pwm;
    return p && p[1] ? p[1] / 65535 * (1e6 / p[0]) : null;
  }
  input() {
    return null;
  }
  read(n) {
    this.move();
    const p = this.pin[n];
    if (p.f === "out") return p.out;
    for (const k in this.hw.keys || {}) if (this.hw.keys[k] === n && this.down[k]) return 0;
    const v = this.input(n);
    return v ?? (p.pull === 1 ? 1 : 0);
  }
  volts() {
    return null;
  }
  adc(n) {
    this.t += 5e-6;
    this.move();
    const v = this.volts(n);
    return v == null ? 9e3 + this.t * 1e6 % 97 * 60 : Math.max(0, Math.min(65535, Math.round(v / 3.3 * 65535)));
  }
  spi() {
  }
  out(c, d, b) {
    this.t += b.length * 4e-7;
  }
  i2c(d, c, a, hex, n) {
    const s = this.hw.screen;
    if (s?.on && s.sda === d && s.scl === c && s.addr === a) {
      if (n) return "00".repeat(n);
      if (hex) {
        this.oled.start();
        for (let i = 0; i < hex.length; i += 2) this.oled.write(parseInt(hex.slice(i, i + 2), 16));
      }
      return "";
    }
    return this.chip(d, c, a, hex, n);
  }
  chip() {
    return null;
  }
  screen() {
    const o = this.oled;
    return { on: o.on && !!this.hw.screen?.on, inv: !!o.inv, flipX: !!o.flipX, flipY: !!o.flipY, ram: o.ram.slice() };
  }
  state() {
    return {};
  }
};

// sim/deck/core.mjs
var MOD = ["Ctrl", "Shift", "Alt", "Win"];
var KEY = { 40: "Enter", 41: "Esc", 42: "Backspace", 43: "Tab", 44: "Space", 76: "Delete", 70: "PrtScn", 79: "Right", 80: "Left", 81: "Down", 82: "Up" };
var SIGN = { 45: "-_", 46: "=+", 47: "[{", 48: "]}", 49: "\\|", 51: ";:", 52: `'"`, 53: "`~", 54: ",<", 55: ".>", 56: "/?" };
var NUM = "1234567890";
var TOP = "!@#$%^&*()";
var MEDIA = { 226: "Mute", 205: "Play or pause", 181: "Next track", 182: "Previous track", 233: "Volume up", 234: "Volume down" };
var glyph = (c, shift) => c >= 4 && c <= 29 ? String.fromCharCode((shift ? 65 : 97) + c - 4) : c >= 30 && c <= 39 ? (shift ? TOP : NUM)[c - 30] : SIGN[c] ? SIGN[c][+shift] : c === 44 ? " " : c === 40 ? "\n" : null;
var Deck = class extends Board {
  constructor(o) {
    super(o);
    this.dt = 1e-3;
    this.want = [0.6, 0.4, 0.8];
    this.at = [0.6, 0.4, 0.8];
    this.q = [];
    this.enc = [1, 1];
    this.hold = 0;
    this.itf = {};
    this.pc = { vol: 50, mute: false, apps: [null, null, null], text: "", log: [], play: true, track: 1, up: false };
  }
  msg(m) {
    if (m.s) this.want = m.s.slice();
    if (m.turn && this.q.length < 80) for (let i = 0; i < Math.abs(m.turn); i++) this.q.push(...m.turn > 0 ? [[0, 1], [0, 0], [1, 0], [1, 1]] : [[1, 0], [0, 0], [0, 1], [1, 1]]);
    if (m.clear) this.pc.text = "";
  }
  step(dt) {
    for (let i = 0; i < 3; i++) {
      const e = this.want[i] - this.at[i], m = 4 * dt;
      this.at[i] += Math.abs(e) < m ? e : Math.sign(e) * m;
    }
    if ((this.hold -= dt) <= 0 && this.q.length) {
      this.enc = this.q.shift();
      this.hold = 5e-3;
    }
  }
  input(n) {
    const E = this.hw.enc;
    if (!E?.on) return null;
    if (E.clk === n) return this.enc[0];
    if (E.dt === n) return this.enc[1];
    if (E.sw === n) return this.down.push ? 0 : 1;
    return null;
  }
  volts(n) {
    const S = (this.hw.sliders || []).find((x) => x?.pin === n);
    if (!S || S.v0 == null && S.v1 == null) return null;
    const i = this.hw.sliders.indexOf(S), a = S.v0 ?? S.v1, b = S.v1 ?? S.v0;
    return Math.min(3.3, a + (b - a) * this.at[i] + 3e-3 * Math.sin(this.t * 7e3 + i * 2));
  }
  said(s) {
    if (!/^\d{1,4}(\|\d{1,4})*$/.test(s)) return false;
    this.pc.apps = s.split("|").map((x) => +x / 1023);
    this.line = s;
    return true;
  }
  usbup(cdc) {
    this.pc.up = true;
    this.pc.cdc = !!cdc;
    this.itf = {};
  }
  usbitf(ep, proto, hex) {
    this.itf[ep] = { kind: proto === 1 ? "keyboard" : /^050c/i.test(hex) ? "media" : "other", hex, down: [] };
  }
  usb(ep, hex) {
    const I = this.itf[ep], b = hex.match(/../g).map((x) => parseInt(x, 16)), P = this.pc;
    if (!I) return;
    const log = (x) => {
      P.log.push([+this.t.toFixed(2), x]);
      if (P.log.length > 60) P.log.shift();
    };
    if (I.kind === "media") {
      const u = b[0] | b[1] << 8;
      if (!u) return;
      log(MEDIA[u] || "Media key " + u);
      if (u === 233) P.vol = Math.min(100, P.vol + 2), P.mute = false;
      if (u === 234) P.vol = Math.max(0, P.vol - 2);
      if (u === 226) P.mute = !P.mute;
      if (u === 205) P.play = !P.play;
      if (u === 181) P.track++;
      if (u === 182) P.track = Math.max(1, P.track - 1);
      return;
    }
    if (I.kind !== "keyboard") return;
    const mods = MOD.filter((_, i) => (b[0] | b[0] >> 4) & 1 << i), keys = b.slice(2).filter(Boolean), fresh = keys.filter((k) => !I.down.includes(k));
    I.down = keys;
    for (const k of fresh) {
      const only = mods.every((m) => m === "Shift"), g = glyph(k, mods.includes("Shift"));
      if (only && g != null) {
        P.text = (P.text + g).slice(-300);
        this.typing = this.t;
      } else log([...mods, KEY[k] || (g ? g.toUpperCase().trim() : k >= 58 && k <= 69 ? "F" + (k - 57) : "key " + k)].join(" + "));
      if (P.log.at(-1)?.[1] === "Win + L") P.locked = this.t;
    }
  }
  state() {
    const P = this.pc;
    return { s: this.at.slice(), pc: { ...P, apps: P.apps.slice(), log: P.log.slice(-6), locked: P.locked != null && this.t - P.locked < 1.5 }, line: this.line || "", enc: this.enc.slice(), down: { ...this.down } };
  }
};
export {
  Deck,
  MEDIA,
  glyph
};
