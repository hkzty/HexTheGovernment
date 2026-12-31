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
var Servo = class {
  constructor(at = 90, speed = 500) {
    this.at = at;
    this.speed = speed;
    this.want = null;
    this.busy = 0;
  }
  go(us, dt, v = 1) {
    this.want = us == null || us < 400 || us > 2600 ? null : Math.max(0, Math.min(180, (us - 500) / 2e3 * 180));
    if (this.want == null) {
      this.busy = 0;
      return this.at;
    }
    const e = this.want - this.at, m = this.speed * v * dt;
    this.busy = Math.min(1, Math.abs(e) / 8);
    this.at += Math.abs(e) <= m ? e : Math.sign(e) * m;
    return this.at;
  }
};

// sim/glove/core.mjs
var D = Math.PI / 180;
var add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
var unit = (a) => {
  const l = Math.hypot(...a);
  return a.map((x) => x / l);
};
var HAND = [{ at: [2, -36, 4], d: unit([0.72, -0.62, 0.1]), u: unit([-0.1, 0.72, 0.66]), l: [34, 28, 22], b: [58, 45, 40], s: 6 }, ...[[46, -27], [49, -9], [47, 9], [42, 26]].map(([x, y], i) => ({ at: [x, y, 0], d: unit([1, [-0.1, -0.03, 0.03, 0.12][i], 0.06]), u: [0, 0, 1], l: [[36, 23, 18], [40, 26, 19], [37, 24, 18], [29, 18, 16]][i], b: [82, 95, 62], s: 4 }))];
var NAMES = ["Thumb", "Index", "Middle", "Ring", "Little"];
function finger(i, c) {
  const f = HAND[i], o = [f.at];
  let a = f.s * D;
  f.l.forEach((l, k) => {
    a += c * f.b[k] * D;
    const v = add(f.d.map((x) => x * Math.cos(a)), f.u, Math.sin(a));
    o.push(add(o[k], v, l));
  });
  return o;
}
var THINGS = { none: { name: "nothing" }, ball: { name: "a ball", r: 33, at: [34, 0, 40] }, egg: { name: "an egg", r: 25, at: [44, -8, 36], egg: 1 }, can: { name: "a can", r: 25, at: [34, 0, 44], long: 1 } };
function touch(i, thing) {
  const T = THINGS[thing];
  if (!T?.r) return 1.01;
  for (let c = 0; c <= 1; c += 0.01) {
    const p = finger(i, c);
    for (let k = 0; k < 3; k++) for (let m = 1; m <= 6; m++) {
      const q = add(p[k], [p[k + 1][0] - p[k][0], p[k + 1][1] - p[k][1], p[k + 1][2] - p[k][2]], m / 6), dy = T.long ? Math.max(0, Math.abs(q[1]) - 48) : q[1] - T.at[1];
      if (Math.hypot(q[0] - T.at[0], dy, q[2] - T.at[2]) < T.r + 7) return c;
    }
  }
  return 1.01;
}
var Glove = class extends Board {
  constructor(o) {
    super(o);
    this.dt = 4e-3;
    this.sv = Array.from({ length: 5 }, () => new Servo(10, 500));
    this.want = [0, 0, 0, 0, 0];
    this.real = [0, 0, 0, 0, 0];
    this.seen = [0, 0, 0, 0, 0];
    this.typed = [];
    this.thing = "none";
    this.lim = [1, 1, 1, 1, 1];
    this.line = "";
    this.lines = 0;
    this.sent = 0;
  }
  msg(m) {
    if (m.f) this.want = m.f.slice();
    if (m.thing) {
      this.thing = m.thing;
      this.crack = false;
      this.lim = this.want.map((_, i) => Math.min(1, touch(i, m.thing)));
    }
  }
  /** The computer reads the glove's lines and answers with how far each finger may close. */
  said(s) {
    const m = s.match(/^A(\d+)B(\d+)C(\d+)D(\d+)E(\d+)$/);
    if (!m) return false;
    this.line = s;
    this.lines++;
    this.seen = m.slice(1).map((x) => +x / 4095);
    if (this.typed.length < 200 && this.t - this.sent > 0.03) {
      this.sent = this.t;
      for (const c of this.lim.map((v, i) => "ABCDE"[i] + Math.round(v * 4095)).join("") + "\n") this.typed.push(c.charCodeAt(0));
    }
    return true;
  }
  volts(n) {
    const M = this.hw.mux;
    if (!M || !M.on || M.sig !== n) return null;
    let ch = 0;
    M.s.forEach((p, k) => {
      if (p != null && this.level(p)) ch |= 1 << k;
    });
    const i = M.ch.indexOf(ch);
    if (i < 0) return 0.9;
    const { v0, v1 } = M.dials[i];
    if (v0 == null || v1 == null) return v0 ?? v1 ?? 0.7;
    const x = 0.12 + 0.72 * this.real[i];
    return v0 + (v1 - v0) * x + 3e-3 * Math.sin(this.t * 8e3 + i);
  }
  step(dt) {
    const v = this.hw.power || 0;
    for (let i = 0; i < 5; i++) {
      const p = (this.hw.servos || [])[i], s = this.sv[i];
      if (v < 4 || p == null) s.want = null;
      else s.go(this.pulse(p), dt, v / 4.8);
      const stop = v < 4 || p == null ? 1 : 1 - (s.at - 10) / 160, go = Math.min(this.want[i], Math.max(stop, 0)), e = go - this.real[i], m = 3.2 * dt;
      this.real[i] += Math.abs(e) < m ? e : Math.sign(e) * m;
      s.stop = stop;
    }
    if (this.thing === "egg" && !this.crack && this.seen.some((c, i) => i < 4 && c > this.lim[i] + 0.17)) this.crack = true;
  }
  state() {
    return { real: this.real.slice(), want: this.want.slice(), seen: this.seen.slice(), stop: this.sv.map((s) => s.stop ?? 1), sv: this.sv.map((s) => s.at), line: this.line, thing: this.thing, crack: !!this.crack };
  }
};
export {
  Glove,
  HAND,
  NAMES,
  THINGS,
  finger,
  touch
};
