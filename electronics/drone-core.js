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

// sim/vr/core.mjs
var mul = (a, b) => [a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3], a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2], a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1], a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0]];
var conj = (q) => [q[0], -q[1], -q[2], -q[3]];
var unit = (q) => {
  const n = Math.hypot(...q) || 1;
  return q.map((v) => v / n);
};
var turnOf = (x, y, z) => {
  const a = Math.hypot(x, y, z);
  if (a < 1e-9) return [1, 0, 0, 0];
  const s = Math.sin(a / 2) / a;
  return [Math.cos(a / 2), x * s, y * s, z * s];
};
var spin = (q, v) => {
  const r = mul(mul(q, [0, ...v]), conj(q));
  return [r[1], r[2], r[3]];
};
var apart = (a, b) => {
  let d = mul(conj(a), b);
  if (d[0] < 0) d = d.map((v) => -v);
  const s = Math.hypot(d[1], d[2], d[3]), k = s < 1e-9 ? 2 : 2 * Math.atan2(s, d[0]) / s;
  return [d[1] * k, d[2] * k, d[3] * k];
};
var MPU6050 = class {
  constructor(w) {
    this.w = w;
    this.r = new Uint8Array(128);
    this.r[117] = 104;
    this.r[107] = 64;
    this.q = [1, 0, 0, 0];
    this.want = [1, 0, 0, 0];
    this.rate = [0, 0, 0];
    this.at = 0;
    this.bias = [1.7, -0.9, 0.6].map((v) => v * Math.PI / 180);
    this.seed = 5;
  }
  rnd() {
    this.seed = this.seed * 1103515245 + 12345 & 2147483647;
    return this.seed / 1073741823 - 1;
  }
  /** A neck can't jump, so the head follows the hand on the page a moment behind it. */
  move() {
    let dt = Math.min(0.5, this.w.t - this.at);
    this.at = this.w.t;
    while (dt > 1e-6) {
      const s = Math.min(dt, 4e-3), e = apart(this.q, this.want), k = 1 - Math.exp(-s / 0.09), v = e.map((x) => x * k / s), n = Math.hypot(...v), c = n > 7 ? 7 / n : 1;
      this.rate = v.map((x) => x * c);
      this.q = unit(mul(this.q, turnOf(...this.rate.map((x) => x * s))));
      dt -= s;
    }
  }
  sample() {
    this.move();
    if (this.r[107] & 64) return;
    const g = 16384 / (1 << (this.r[28] >> 3 & 3)), d = 131.072 / (1 << (this.r[27] >> 3 & 3)) * 180 / Math.PI, up = spin(conj(this.q), [0, 0, 1]), put = (i, v) => {
      v = Math.max(-32768, Math.min(32767, Math.round(v))) & 65535;
      this.r[i] = v >> 8;
      this.r[i + 1] = v & 255;
    };
    up.forEach((v, i) => put(59 + i * 2, v * g + this.rnd() * 60));
    put(65, (24 - 36.53) * 340);
    this.rate.forEach((v, i) => put(67 + i * 2, (v + this.bias[i]) * d + this.rnd() * 3));
  }
  read(a, n) {
    if (a <= 72 && a + n > 59) this.sample();
    let o = "";
    for (let i = 0; i < n; i++) o += this.r[a + i & 127].toString(16).padStart(2, "0");
    return o;
  }
  write(a, b) {
    b.forEach((v, i) => {
      const k = a + i & 127;
      if (k !== 117 && k < 59 || k > 96 && k !== 117) this.r[k] = v;
      if (k === 107 && v & 128) {
        this.r.fill(0);
        this.r[117] = 104;
        this.r[107] = 64;
      }
    });
  }
};

// sim/drone/core.mjs
var MASS = 0.081;
var ARM = 0.045;
var TOP = 0.35;
var ROOM = [4, 3, 2.4];
var HOOP = { x: 1.8, y: 0, z: 1, r: 0.42 };
var SPOT = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
var TURN = [1, -1, 1, -1];
var G = 9.81;
var I = [8e-5, 8e-5, 14e-5];
var R2D = 180 / Math.PI;
var cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
var qmul = (a, b) => [a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3], a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2], a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1], a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0]];
var turnBy = (q, v) => {
  const u = [q[1], q[2], q[3]], t = cross(u, v).map((x) => 2 * x), c = cross(u, t);
  return v.map((x, i) => x + q[0] * t[i] + c[i]);
};
var back = (q) => [q[0], -q[1], -q[2], -q[3]];
var Tof = class {
  // answers like the real chip, about twenty times a second
  constructor(w) {
    this.w = w;
    this.r = new Uint8Array(272);
    this.r[271] = 234;
    this.n = 0;
    this.next = 0;
    this.mm = 0;
    this.ok = 9;
  }
  tick() {
    const w = this.w;
    if (w.t < this.next) return;
    this.next = w.t + 0.05;
    this.n = this.n + 1 & 255 || 128;
    const up = turnBy(w.q, [0, 0, 1])[2];
    const d = up > 0.3 ? (w.p[2] + 0.015) / up : 9;
    this.ok = d < 3.6 ? 9 : 4;
    this.mm = Math.max(0, Math.round(d * 1e3 + w.rnd() * 8));
  }
  io(hex, n) {
    const b = hex.match(/../g)?.map((x) => parseInt(x, 16)) || [], a = b[0] << 8 | b[1];
    if (!n) {
      b.slice(2).forEach((v, i) => a + i < 272 && (this.r[a + i] = v));
      if (a <= 135 && a + b.length - 2 > 135) this.on = !!(b[2 + 135 - a] & 64);
      return "";
    }
    if (a === 271) return "eacc";
    if (a === 137) {
      const d = [this.on ? this.ok : 0, 0, this.on ? this.n : 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, this.mm >> 8, this.mm & 255, 0, 0];
      return d.slice(0, n).map((x) => x.toString(16).padStart(2, "0")).join("");
    }
    return Array.from(this.r.slice(a, a + n), (x) => x.toString(16).padStart(2, "0")).join("");
  }
};
var Drone = class extends Board {
  constructor(o) {
    super(o);
    this.dt = 5e-4;
    this.p = [0, 0, 0];
    this.v = [0, 0, 0];
    this.q = [1, 0, 0, 0];
    this.w = [0, 0, 0];
    this.a = [0, 0, G];
    this.s = [0, 0, 0, 0];
    this.seed = 7;
    this.imu = new MPU6050(this);
    this.tof = new Tof(this);
    this.charge = o.set?.charge ?? 1;
    this.amps = 0;
    this.vb = 4.2;
    this.crash = "";
    this.crashes = 0;
    this.hoops = 0;
    this.top = 0;
    this.gust = [0, 0];
    this.fl = [[0, 0, 0, 0, 0, 0]];
    this.imu.sample = () => {
      const r = this.imu.r;
      if (r[107] & 64) return;
      const g = 16384 / (1 << (r[28] >> 3 & 3)), d = 131.072 / (1 << (r[27] >> 3 & 3)), f = this.lp || [0, 0, 1, 0, 0, 0], shake = this.s.reduce((x, y) => x + y, 0) / 4, put = (i, v) => {
        v = Math.max(-32768, Math.min(32767, Math.round(v))) & 65535;
        r[i] = v >> 8;
        r[i + 1] = v & 255;
      };
      for (let i = 0; i < 3; i++) {
        put(59 + i * 2, f[i] * g + this.rnd() * g * 0.05 * shake + this.rnd() * 6);
        put(67 + i * 2, f[i + 3] * d + [1.7, -0.9, 0.6][i] * d + this.rnd() * d * (0.1 + 1.2 * shake));
      }
      put(65, (24 - 36.53) * 340);
    };
    this.stick = [0, 0, 0, 0];
    this.sent = 0;
    this.out = [];
    this.here = true;
    this.knock = ["GET / HTTP/1.1\r\nHost: 192.168.4.1\r\n\r\n", "GET /w HTTP/1.1\r\nHost: 192.168.4.1\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Version: 13\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\n\r\n"];
    this.line = false;
    this.said1 = "";
  }
  rnd() {
    this.seed = this.seed * 1103515245 + 12345 & 2147483647;
    return this.seed / 1073741823 - 1;
  }
  msg(m) {
    if (m.stick) this.stick = m.stick.slice();
    if (m.go) this.frame(m.go);
    if (m.gust) {
      const a = m.gust;
      this.w[0] += a[0];
      this.w[1] += a[1];
      this.v[0] += a[1] * 0.12;
      this.v[1] -= a[0] * 0.12;
    }
    if (m.here != null) this.here = !!m.here;
    if (m.home) {
      Object.assign(this, { p: [0, 0, 0], v: [0, 0, 0], q: [1, 0, 0, 0], w: [0, 0, 0], crash: "" });
    }
    if (m.charge != null) this.charge = m.charge;
  }
  /** One message from the phone, masked the way a browser masks it. */
  frame(s) {
    if (!this.line || !this.here) return;
    const M = [55, 250, 33, 61], b = [...s].map((c) => c.charCodeAt(0));
    this.out.push(129, 128 | b.length, ...M, ...b.map((c, i) => c ^ M[i & 3]));
  }
  door() {
    this.move();
    return this.radio === "ap" && this.here ? this.knock.shift() || "" : "";
  }
  frames(n) {
    this.move();
    if (!this.out.length) return "";
    return this.out.splice(0, n).map((x) => x.toString(16).padStart(2, "0")).join("");
  }
  told(h) {
    if (!h) return;
    const b = h.match(/../g).map((x) => parseInt(x, 16));
    if (b[0] !== 129) {
      const s = String.fromCharCode(...b);
      this.line = /^HTTP\/1\.1 101 /.test(s) && /Sec-WebSocket-Accept: s3pPLMBiTxaQ9kYGzzhZRbK\+xOo=\r\n/.test(s);
      return;
    }
    if (this.here) this.said1 = String.fromCharCode(...b.slice(2, 2 + b[1]));
  }
  chip(d, c, a, hex, n) {
    const S = this.hw.imu, F = this.hw.tof;
    if (S?.on && S.sda === d && S.scl === c && a === 104) {
      if (!hex && !n) return "";
      const m = parseInt(hex.slice(0, 2), 16);
      if (n) return this.imu.read(m, n);
      this.imu.write(m, hex.slice(2).match(/../g)?.map((x) => parseInt(x, 16)) || []);
      return "";
    }
    if (F?.on && F.sda === d && F.scl === c && a === 41) return this.tof.io(hex, n);
    return null;
  }
  volts(n) {
    return this.hw.sense?.pin === n ? this.vb * (this.hw.sense.k ?? 1 / 5.7) : null;
  }
  step(dt) {
    const M = this.hw.motors || [];
    let amps = 0.12;
    const T = [0, 1, 2, 3].map((i) => {
      const m = M[i], p = m?.pin != null ? this.pin[m.pin] : null, d = m?.on && p ? p.pwm ? p.pwm[1] / 65535 : p.f === "out" ? p.out : 0 : 0, want = d * this.vb / 3.7;
      this.s[i] += (want - this.s[i]) * dt / (want > this.s[i] ? 0.035 : 0.05);
      amps += 2.75 * d * Math.min(1, this.s[i] + (d - this.s[i]) * 0.5);
      const f2 = TOP * (m?.k ?? 1) * this.s[i] ** 2;
      return m?.back ? -0.4 * f2 : f2;
    });
    this.amps += (amps - this.amps) * 0.01;
    this.charge = Math.max(0, this.charge - this.amps * dt / (0.45 * 3600));
    const c = this.charge, rest = 3.3 + 0.9 * c - (c < 0.12 ? (0.12 - c) * 4 : 0);
    this.vb += (rest - this.amps * 0.055 - this.vb) * 0.02;
    const q = this.q, w = this.w, [px, py, pz] = this.p, F = T.reduce((a, b) => a + b, 0), up = turnBy(q, [0, 0, 1]);
    let tq = [0, 0, 0];
    T.forEach((f2, i) => {
      tq[0] += SPOT[i][1] * ARM * f2;
      tq[1] -= SPOT[i][0] * ARM * f2;
      tq[2] += TURN[i] * (M[i]?.spin ?? 1) * 65e-4 * Math.abs(f2);
    });
    const near = pz < 0.1 ? 1 + 0.12 * (1 - pz / 0.1) : 1, drag = this.v.map((v, i) => -v * (i < 2 ? 0.045 : 0.06)), acc = [0, 1, 2].map((i) => (up[i] * F * near + drag[i]) / MASS);
    let sup = 0;
    if (pz <= 0) {
      const flat = up[2] > 0.7, vz = this.v[2];
      if (!this.crash && (vz < -2.2 || up[2] < 0.5 && Math.abs(vz) + Math.hypot(...w) > 0.6)) this.bang(up[2] < 0.5 ? "It flipped" : "It hit the floor hard");
      if (acc[2] < G) {
        sup = G - acc[2];
        this.v[0] *= 0.99;
        this.v[1] *= 0.99;
        if (vz < 0) this.v[2] = -vz * 0.1;
        if (flat) {
          const k2 = Math.min(1, sup / G);
          for (let i = 0; i < 3; i++) w[i] *= 1 - 0.03 * k2;
          const t = cross(up, [0, 0, 1]), b = turnBy(back(q), t);
          w[0] += b[0] * 300 * dt * k2;
          w[1] += b[1] * 300 * dt * k2;
        } else for (let i = 0; i < 3; i++) w[i] *= 0.98;
      }
    }
    this.a = [acc[0], acc[1], acc[2] + sup];
    for (let i = 0; i < 3; i++) this.v[i] += (acc[i] + (i === 2 ? sup - G : 0)) * dt;
    for (let i = 0; i < 3; i++) this.p[i] += this.v[i] * dt;
    if (this.p[2] < 0) this.p[2] = 0;
    for (let i = 0; i < 2; i++) if (Math.abs(this.p[i]) > ROOM[i]) {
      if (Math.abs(this.v[i]) > 1.6 && !this.crash) this.bang("It hit the wall");
      this.p[i] = Math.sign(this.p[i]) * ROOM[i];
      this.v[i] *= -0.3;
    }
    if (this.p[2] > ROOM[2]) {
      this.p[2] = ROOM[2];
      this.v[2] = Math.min(0, this.v[2]);
    }
    const H2 = HOOP;
    if ((px - H2.x) * (this.p[0] - H2.x) < 0 && Math.hypot(this.p[1] - H2.y, this.p[2] - H2.z) < H2.r - 0.05) this.hoops++;
    this.top = Math.max(this.top, this.p[2]);
    const Iw = [w[0] * I[0], w[1] * I[1], w[2] * I[2]], gy = cross(w, Iw);
    for (let i = 0; i < 3; i++) w[i] += (tq[i] - gy[i] - w[i] * 12e-5) / I[i] * dt;
    const dq = qmul(q, [0, w[0], w[1], w[2]]), n = q.map((x, i) => x + dq[i] * 0.5 * dt), l = Math.hypot(...n);
    this.q = n.map((x) => x / l);
    const f = turnBy(back(this.q), this.a.map((x) => x / G)), k = dt / 35e-4;
    this.lp ||= [...f, 0, 0, 0];
    for (let i = 0; i < 3; i++) {
      this.lp[i] += (f[i] - this.lp[i]) * k;
      this.lp[i + 3] += (w[i] * R2D - this.lp[i + 3]) * k;
    }
    this.tof.tick();
    if (this.line && this.here && this.t - this.sent >= 0.05) {
      this.sent = this.t;
      this.frame(this.stick.join());
    }
  }
  bang(x) {
    this.crash = x;
    this.crashes++;
  }
  state() {
    const u = turnBy(this.q, [0, 0, 1]), f = turnBy(this.q, [1, 0, 0]);
    return { p: this.p.slice(), q: this.q.slice(), s: this.s.slice(), v: this.vb, amps: this.amps, charge: this.charge, crash: this.crash, hoops: this.hoops, tilt: Math.acos(Math.min(1, u[2])) * R2D, yaw: Math.atan2(f[1], f[0]), spin: this.w[2] * R2D, line: this.line, here: this.here, says: this.said1 };
  }
};
export {
  ARM,
  Drone,
  HOOP,
  MASS,
  ROOM,
  SPOT,
  TOP,
  TURN,
  turnBy
};
