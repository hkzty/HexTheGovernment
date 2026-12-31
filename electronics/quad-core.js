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

// sim/quad/core.mjs
var HIP = [[38, 30], [38, -30], [-38, 30], [-38, -30]];
var BASE = [45, -45, 135, -135];
var L1 = 26;
var L2 = 52;
var FACE = [1, -1, -1, 1];
var D = Math.PI / 180;
var ROOM = [900, 600];
var GOAL = 170;
var BALL = 20;
var BELLY = [[48, 32], [48, -32], [-48, 32], [-48, -32]].map((p) => [...p, -14]);
function leg(i, hip, foot) {
  const t = (BASE[i] + hip - 90) * D, f = (foot - 90) * FACE[i] * D, r = L1 + L2 * Math.cos(f), [x, y] = HIP[i];
  return { knee: [x + L1 * Math.cos(t), y + L1 * Math.sin(t), 0], foot: [x + r * Math.cos(t), y + r * Math.sin(t), -L2 * Math.sin(f)] };
}
var TRI = [];
for (let a = 0; a < 8; a++) for (let b = a + 1; b < 8; b++) for (let c = b + 1; c < 8; c++) TRI.push([a, b, c]);
function stand(P) {
  let best = null;
  for (const [a, b, c] of TRI) {
    const [x1, y1, z1] = P[a], [x2, y2, z2] = P[b], [x3, y3, z3] = P[c], d = (y2 - y3) * (x1 - x3) + (x3 - x2) * (y1 - y3);
    if (Math.abs(d) < 200) continue;
    const u = ((y2 - y3) * -x3 + (x3 - x2) * -y3) / d, v = ((y3 - y1) * -x3 + (x1 - x3) * -y3) / d, w = 1 - u - v;
    if (u < -1e-6 || v < -1e-6 || w < -1e-6) continue;
    const z = u * z1 + v * z2 + w * z3;
    if (!best || z < best.z - 1e-9) best = { z, on: [[a, u], [b, v], [c, w]], n: [((z1 - z3) * (y2 - y3) - (z2 - z3) * (y1 - y3)) / d, ((z2 - z3) * (x1 - x3) - (z1 - z3) * (x2 - x3)) / d] };
  }
  return best;
}
var Quad = class extends Board {
  constructor(o) {
    super(o);
    this.dt = 4e-3;
    this.sv = Array.from({ length: 8 }, (_, i) => new Servo(i % 2 ? 90 + 20 * FACE[i >> 1] : 90));
    Object.assign(this, { x: 0, y: 0, th: 0, z: 14, pitch: 0, roll: 0, ball: [260, 0, 0, 0], goals: 0, odo: 0, feet: null, load: [] });
  }
  msg(m) {
    if (m.go != null) (this.asks ||= []).push("/" + m.go);
  }
  step(dt) {
    const S = this.hw.servos || [], v = this.hw.power || 0;
    let busy = 0;
    for (let i = 0; i < 8; i++) {
      const s2 = this.sv[i], p = S[i];
      if (v < 4 || p == null) s2.want = null;
      else {
        s2.go(this.pulse(p), dt, v / 4.8);
        busy += s2.busy;
      }
    }
    this.busy = busy;
    const F = [0, 1, 2, 3].map((i) => leg(i, this.sv[i * 2].at, this.sv[i * 2 + 1].at).foot), P = [...F, ...BELLY], s = stand(P), old = this.feet || F;
    this.feet = F;
    if (!s) return;
    this.load = s.on;
    let px = 0, py = 0, ux = 0, uy = 0;
    const Q = s.on.map(([i, w]) => {
      const u = i < 4 ? [(F[i][0] - old[i][0]) / dt, (F[i][1] - old[i][1]) / dt] : [0, 0];
      px += w * P[i][0];
      py += w * P[i][1];
      ux += w * u[0];
      uy += w * u[1];
      return [P[i][0], P[i][1], u[0], u[1], w];
    });
    let n = 0, m = 1e-9;
    for (const [x, y, a, b, w] of Q) {
      n += w * ((x - px) * (b - uy) - (y - py) * (a - ux));
      m += w * ((x - px) ** 2 + (y - py) ** 2);
    }
    const o = -n / m, vx = -(ux - o * py), vy = -(uy + o * px), c = Math.cos(this.th), z = Math.sin(this.th), wx = vx * c - vy * z, wy = vx * z + vy * c;
    this.x += wx * dt;
    this.y += wy * dt;
    this.th += o * dt;
    this.odo += vx * dt;
    const k = 1 - Math.exp(-dt / 0.05);
    this.z += (-s.z - this.z) * k;
    this.pitch += (Math.atan(s.n[0]) - this.pitch) * k;
    this.roll += (Math.atan(s.n[1]) - this.roll) * k;
    const lim = (a, b) => Math.max(-b, Math.min(b, a));
    this.x = lim(this.x, ROOM[0] - 90);
    this.y = lim(this.y, ROOM[1] - 90);
    const B = this.ball, dx = B[0] - this.x, dy = B[1] - this.y, d = Math.hypot(dx, dy) || 1, near = 84 + BALL;
    if (d < near) {
      B[0] = this.x + dx / d * near;
      B[1] = this.y + dy / d * near;
      const push = Math.max(60, Math.hypot(wx, wy) * 1.6);
      B[2] = dx / d * push;
      B[3] = dy / d * push;
    }
    B[0] += B[2] * dt;
    B[1] += B[3] * dt;
    const slow = Math.max(0, 1 - 0.9 * dt);
    B[2] *= slow;
    B[3] *= slow;
    if (B[0] > ROOM[0] - BALL && Math.abs(B[1]) < GOAL) {
      this.goals++;
      this.ball = [0, this.y > 0 ? -260 : 260, 0, 0];
    } else for (const i of [0, 1]) if (Math.abs(B[i]) > ROOM[i] - BALL) {
      B[i] = Math.sign(B[i]) * (ROOM[i] - BALL);
      B[i + 2] *= -0.6;
    }
  }
  state() {
    return { p: [this.x, this.y, this.th], z: this.z, pitch: this.pitch, roll: this.roll, a: this.sv.map((s) => s.at), ball: this.ball.slice(0, 2), goals: this.goals, on: this.radio === "ap", busy: this.busy };
  }
};
export {
  BALL,
  BASE,
  D,
  FACE,
  GOAL,
  HIP,
  L1,
  L2,
  Quad,
  ROOM,
  leg,
  stand
};
