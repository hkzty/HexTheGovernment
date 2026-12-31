// sim/console/core.mjs
var W = 240;
var H = 280;
var spiHz = (want) => {
  let d = 2;
  while (48e6 / d > want && d < 65e3) d += 2;
  return 48e6 / d;
};
var ST7789 = class {
  constructor() {
    this.mem = new Uint16Array(240 * 320);
    for (let i = 0, s = 9; i < this.mem.length; i++) {
      s = s * 1103515245 + 12345 & 2147483647;
      this.mem[i] = s >> 9;
    }
    this.reset();
  }
  reset() {
    Object.assign(this, { cmd: 0, arg: [], awake: false, on: false, inv: false, c0: 0, c1: 239, r0: 0, r1: 319, x: 0, y: 0, hi: -1, bits: 18, mad: 0, dirty: true });
  }
  command(c) {
    this.cmd = c;
    this.arg = [];
    this.hi = -1;
    if (c === 1) this.reset();
    else if (c === 17) this.awake = true;
    else if (c === 16) this.awake = false;
    else if (c === 41) this.on = true;
    else if (c === 40) this.on = false;
    else if (c === 33) this.inv = true;
    else if (c === 32) this.inv = false;
    else if (c === 44) {
      this.x = this.c0;
      this.y = this.r0;
      return;
    } else return;
    this.dirty = true;
  }
  data(b) {
    if (this.cmd === 44) return this.pixels(b);
    const a = this.arg;
    for (const v of b) a.push(v);
    if (a.length > 4096) a.length = 4096;
    if (this.cmd === 42 && a.length === 4) {
      this.c0 = a[0] << 8 | a[1];
      this.c1 = a[2] << 8 | a[3];
    }
    if (this.cmd === 43 && a.length === 4) {
      this.r0 = a[0] << 8 | a[1];
      this.r1 = a[2] << 8 | a[3];
    }
    if (this.cmd === 58) this.bits = (a[0] & 7) === 5 ? 16 : 18;
    if (this.cmd === 54) this.mad = a[0];
  }
  pixels(b) {
    if (this.bits !== 16 || this.c1 < this.c0 || this.r1 < this.r0) return;
    const m = this.mem, sw = this.mad & 32, fx = this.mad & 64, fy = this.mad & 128;
    let { x, y, hi } = this;
    for (let i = 0; i < b.length; i++) {
      if (hi < 0) {
        hi = b[i];
        continue;
      }
      let c = sw ? y : x, r = sw ? x : y;
      if (fx) c = 239 - c;
      if (fy) r = 319 - r;
      if (c >= 0 && c < 240 && r >= 0 && r < 320) m[r * 240 + c] = hi << 8 | b[i];
      hi = -1;
      if (++x > this.c1) {
        x = this.c0;
        if (++y > this.r1) y = this.r0;
      }
    }
    this.x = x;
    this.y = y;
    this.hi = hi;
    this.dirty = true;
  }
  /** What the glass shows, as RGBA. This panel looks right with inversion switched on. */
  shot(lit) {
    const o = new Uint8ClampedArray(W * H * 4), m = this.mem, show = this.on && this.awake && lit, bgr = this.mad & 8;
    for (let i = 0, p = 20 * 240; i < W * H; i++, p++) {
      let v = show ? m[p] : 0;
      if (show && !this.inv) v ^= 65535;
      let r = (v >> 11) * 8.226, g = (v >> 5 & 63) * 4.048, b = (v & 31) * 8.226;
      if (bgr) [r, b] = [b, r];
      o[i * 4] = r;
      o[i * 4 + 1] = g;
      o[i * 4 + 2] = b;
      o[i * 4 + 3] = 255;
    }
    return o;
  }
};
function wakeful(code) {
  let def = -1, n = 0;
  const src = code.split("\n").map((l) => {
    if (!l.trim() || /^\s*#/.test(l)) return l;
    const ind = l.match(/^[ \t]*/)[0].length;
    if (def >= 0 && ind <= def) def = -1;
    if (def < 0 && /^\s*(async\s+def|def|class)\b/.test(l)) {
      def = ind;
      return l;
    }
    if (def >= 0 || /\blambda\b/.test(l)) return l;
    return l.replace(/\b(u?time)\.sleep(_ms|_us)?\(/g, (_, m, u) => {
      n++;
      return `await ${m}._a${u || ""}(`;
    });
  }).join("\n");
  return { src, n };
}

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
var head = (yaw, pitch, roll) => mul(mul(turnOf(0, 0, yaw), turnOf(pitch, 0, 0)), turnOf(0, roll, 0));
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
var Headset = class {
  constructor({ hw }) {
    this.hw = hw;
    this.t = 0;
    this.pin = Array.from({ length: 30 }, () => ({ f: "in", out: 0, pull: 0, pwm: null }));
    this.eyes = [new ST7789(), new ST7789()];
    this.down = {};
    this.hz = {};
    this.sent = 0;
    this.lit = [false, false];
    this.rst = [1, 1];
    this.imu = new MPU6050(this);
    this.look();
  }
  level(n) {
    const p = this.pin[n];
    return p?.pwm ? p.pwm[1] > 0 ? 1 : 0 : p?.f === "out" ? p.out : null;
  }
  look() {
    (this.hw.eyes || []).forEach((s, i) => {
      const e = this.eyes[i], r = this.level(s.rst);
      if (r === 0) e.reset();
      this.rst[i] = r;
      const on = !!(s.on && (s.bl === "on" || this.level(s.bl) === 1));
      if (on !== this.lit[i]) {
        this.lit[i] = on;
        e.dirty = true;
      }
    });
  }
  mode(n, m, pull) {
    const p = this.pin[n];
    p.f = m ? "out" : "in";
    p.pull = pull;
    p.pwm = null;
    this.look();
  }
  write(n, v) {
    this.pin[n].out = v ? 1 : 0;
    this.look();
  }
  pwm(n, f, d) {
    const p = this.pin[n];
    p.f = "out";
    p.pwm = f ? [f, d] : null;
    this.look();
  }
  read(n) {
    const p = this.pin[n];
    if (p.f === "out") return p.out;
    for (const k in this.hw.keys) if (this.hw.keys[k] === n && this.down[k]) return 0;
    return p.pull === 1 ? 1 : 0;
  }
  spi(c, d, hz, mode) {
    this.hz[c] = [spiHz(hz), mode];
  }
  out(c, d, b) {
    const [hz, mode] = this.hz[c] || [1e6, 0];
    this.t += b.length * 8 / hz + 8e-6;
    this.sent += b.length;
    if (mode) return;
    (this.hw.eyes || []).forEach((s, i) => {
      if (!s.on || s.sck !== c || s.din !== d || this.rst[i] !== 1 || this.level(s.cs) !== 0) return;
      const dc = this.level(s.dc);
      if (dc == null) return;
      if (dc) this.eyes[i].data(b);
      else for (const v of b) this.eyes[i].command(v);
    });
  }
  i2c(sda, scl, addr, hex, n) {
    const m = this.hw.imu, w = [];
    for (let i = 0; i < hex.length; i += 2) w.push(parseInt(hex.substr(i, 2), 16));
    if (!m?.on || m.sda !== sda || m.scl !== scl || m.addr !== addr) return null;
    if (w.length) this.reg = w[0];
    if (w.length > 1) this.imu.write(this.reg, w.slice(1));
    return n ? this.imu.read(this.reg || 0, n) : "";
  }
};
export {
  H,
  Headset,
  MPU6050,
  W,
  conj,
  head,
  mul,
  spiHz,
  spin,
  turnOf,
  unit,
  wakeful
};
