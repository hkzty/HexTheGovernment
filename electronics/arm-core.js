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

// sim/arm/core.mjs
var BASE = 70;
var REACH = 150;
var D = Math.PI / 180;
var BLOCK = 24;
var BIN = { a: 50, r: 132, w: 74 };
var FLAT = 60;
function tip(turn, lift) {
  const a = (turn - 90) * D, b = (lift - FLAT) * D, r = REACH * Math.cos(b);
  return [r * Math.cos(a), r * Math.sin(a), BASE + REACH * Math.sin(b)];
}
var on = (deg, r) => [r * Math.cos(deg * D), r * Math.sin(deg * D)];
var SPOTS = [-48, -20, -65, 5, -35, -80];
var Arm = class extends Board {
  constructor(o) {
    super(o);
    this.dt = 4e-3;
    this.sv = [new Servo(90, 300), new Servo(90, 300), new Servo(120, 300)];
    this.dial = [0.5, 0.5, 0.5];
    this.hand = [0.5, 0.5, 0.5];
    this.done1 = 0;
    this.vz = 0;
    this.held = false;
    this.fresh();
  }
  fresh() {
    const [x, y] = on(SPOTS[(this.spot ||= 0) % SPOTS.length], BIN.r);
    this.block = [x, y, BLOCK / 2];
    this.held = false;
    this.vz = 0;
  }
  msg(m) {
    if (m.shift) {
      this.spot++;
      this.fresh();
    }
    if (m.dial) this.hand = m.dial.map((v) => Math.max(0, Math.min(1, v)));
  }
  volts(n) {
    const i = (this.hw.dials || []).findIndex((d) => d?.pin === n);
    if (i < 0) return null;
    const { v0, v1 } = this.hw.dials[i], x = this.dial[i];
    if (v0 == null && v1 == null) return null;
    return Math.min(3.3, (v0 ?? v1) + ((v1 ?? v0) - (v0 ?? v1)) * x + 4e-3 * Math.sin(this.t * 9100 + i));
  }
  step(dt) {
    for (let i = 0; i < 3; i++) {
      const e = this.hand[i] - this.dial[i], m = 1.6 * dt;
      this.dial[i] += Math.abs(e) < m ? e : Math.sign(e) * m;
      const p = (this.hw.arm || [])[i], s = this.sv[i];
      if ((this.hw.power || 0) < 4.5 || p == null) s.want = null;
      else s.go(this.pulse(p), dt, this.hw.power / 5);
    }
    if (!this.hw.power && this.sv[1].at > 32) this.sv[1].at -= 60 * dt;
    const T = tip(this.sv[0].at, this.sv[1].at), shut = this.sv[2].at > 128, B = this.block;
    this.tip = T;
    if (T[2] < 3) {
      this.sv[1].at = FLAT + Math.asin((3 - BASE) / REACH) / D;
    }
    const d = Math.hypot(T[0] - B[0], T[1] - B[1], T[2] - B[2]);
    if (!this.held && shut && this.was === false && d < 20) this.held = true;
    if (this.held && !shut) this.held = false;
    this.was = shut;
    if (this.held) {
      this.block = [T[0], T[1], Math.max(BLOCK / 2, T[2])];
      this.vz = 0;
    } else if (B[2] > BLOCK / 2) {
      this.vz -= 9810 * dt;
      B[2] = Math.max(BLOCK / 2, B[2] + this.vz * dt);
    } else {
      this.vz = 0;
      const [x, y] = on(BIN.a, BIN.r);
      if (Math.hypot(B[0] - x, B[1] - y) < BIN.w / 2 - 4) {
        if (this.wait == null) this.wait = this.t + 0.7;
        else if (this.t > this.wait) {
          this.wait = null;
          this.done1++;
          this.fresh();
        }
      }
    }
  }
  state() {
    return { spot: this.spot, a: this.sv.map((s) => s.at), dial: this.dial.slice(), block: this.block.slice(), held: this.held, n: this.done1, led: this.pin[25].out };
  }
};
export {
  Arm,
  BASE,
  BIN,
  BLOCK,
  D,
  FLAT,
  REACH,
  tip
};
