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

// sim/flap/core.mjs
var FLAPS = " ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.!?";
var TURN = 2037.89;
var ONE = TURN / FLAPS.length;
var FAST = 580;
var NEAR = 40;
var OFF = [0, 18, -9, 30];
var START = [700, 1500, 300, 1200];
var LOOK = [0.09, 0.105, 0.08, 0.12];
var wrap = (x, m) => (x % m + m) % m;
var V = [[1, 0], [0, 1], [-1, 0], [0, -1]];
var Flap = class extends Board {
  constructor(o) {
    super(o);
    this.dt = 4e-4;
    this.u = OFF.map((off, i) => ({ off, pos: o.hw.start?.[i] ?? START[i], top: 0, next: LOOK[i] * 0.3, low: false, jam: false, held: false, amps: 0, slips: 0 }));
    this.u.forEach((u) => (u.top = u.pos, u.rot = wrap(u.pos, 4)));
    this.ntp = this.set.now ?? 1798709400;
  }
  msg(m) {
    if (m.words != null) (this.asks ||= []).push("/w/" + encodeURIComponent(m.words));
    if (m.clock) (this.asks ||= []).push("/clock");
    if (m.hold != null) this.u[m.hold].held = !!m.on;
  }
  wall() {
    return this.hw.wifi ? this.ntp + this.t : 0;
  }
  step(dt) {
    this.u.forEach((u, i) => {
      const M = this.hw.motors?.[i], near = () => {
        const d = wrap(u.pos + TURN / 2, TURN) - TURN / 2;
        return Math.abs(d) <= NEAR;
      };
      if (M?.on) {
        let x = 0, y = 0, n = 0;
        M.pins.forEach((p, k) => {
          if (p != null && this.level(p)) {
            x += V[k][0];
            y += V[k][1];
            n++;
          }
        });
        u.amps = n * 0.09;
        if (Math.abs(x) + Math.abs(y) > 0.1 && !u.held) {
          const want = Math.atan2(y, x) / (Math.PI / 2);
          let d = wrap(want - u.rot + 2, 4) - 2;
          if (Math.abs(d) > 1.98) {
            u.slips++;
            d = 0;
          }
          const m = FAST * dt, g = Math.abs(d) < m ? d : Math.sign(d) * m;
          const to = u.pos + g;
          if (to < u.top - 12) {
            u.jam = true;
          } else {
            u.pos = to;
            u.rot = wrap(u.rot + g, 4);
            if (to > u.top) {
              u.top = to;
              if (g > 0.01) u.jam = false;
            }
          }
        }
      } else u.amps = 0;
      if (this.t >= u.next) {
        u.next = this.t + LOOK[i];
        u.low = near();
      }
    });
  }
  input(n) {
    const i = (this.hw.sensors || []).findIndex((s2) => s2?.pin === n);
    if (i < 0) return null;
    const s = this.hw.sensors[i];
    return s.on ? this.u[i].low && s.magnet !== 0 ? 0 : null : null;
  }
  /** Which flap faces you, and how far the drum is towards the next. */
  face(i) {
    const u = this.u[i], f = (u.pos - u.off) / ONE;
    return [wrap(Math.floor(f), FLAPS.length), f - Math.floor(f)];
  }
  get text() {
    return this.u.map((_, i) => FLAPS[this.face(i)[0]]).join("");
  }
  state() {
    return { f: this.u.map((_, i) => this.face(i)), jam: this.u.map((u) => u.jam), held: this.u.map((u) => u.held), low: this.u.map((u) => u.low), amps: this.u.reduce((a, u) => a + u.amps, 0), text: this.text, wifi: this.radio || "" };
  }
};
export {
  FAST,
  FLAPS,
  Flap,
  NEAR,
  ONE,
  TURN
};
