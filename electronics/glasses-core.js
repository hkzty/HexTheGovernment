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

// sim/console/core.mjs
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

// sim/glasses/core.mjs
var KEY = "pick your own key";
var HOST = "http://192.168.1.20:8080";
var ANSWERS = {
  "What should I do first?": "Pack the lens in a soft cloth, then solder the motion sensor. The rest can wait until the glue on the holder has dried overnight.",
  "What resistor for a red LED on 3.3 V?": "About 130 ohms for 10 milliamps. 3.3 minus 2 leaves 1.3 volts, and 1.3 divided by 0.01 is 130. Use 150, the next common size.",
  "How do I say thank you in Japanese?": "Arigatou gozaimasu. Say it: ah-ree-gah-toh go-zai-mass.",
  "How long do I boil an egg?": "From boiling water, about 6 minutes for a soft yolk and 10 for a hard one. Then straight into cold water."
};
var NOPE = "The pretend AI on this page only knows the questions in its list. The one on your own computer would answer this.";
var SPEECH = "Good evening everyone, and thanks for coming out tonight. I will keep this short, because the food is getting cold. A year ago this was a sketch on the back of a receipt. Tonight it runs. To everyone who lent a hand, a tool or a couch, this one is for you. Cheers.";
var plain = (s) => s.replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/\u2026/g, "...").replace(/[\u2013\u2014]/g, "-").normalize("NFKD").replace(/[^\x20-\x7e\n]/g, "").trim();
var Glasses = class {
  constructor({ hw }) {
    this.hw = hw;
    this.t = 0;
    this.pin = Array.from({ length: 30 }, () => ({ f: "in", out: 0, pull: 0 }));
    this.down = {};
    this.oled = new OLED();
    this.imu = new MPU6050(this);
    this.net = { router: true, desk: true };
    this.want = "";
    this.joinAt = 0;
    this.words = { id: 41, kind: "answer", text: "Ready. Ask me something from your phone." };
    this.next = null;
    this.asks = 0;
    this.nodAt = -9;
  }
  mode(n, m, pull) {
    const p = this.pin[n];
    p.f = m ? "out" : "in";
    p.pull = pull;
  }
  write(n, v) {
    this.pin[n].out = v ? 1 : 0;
  }
  pwm() {
  }
  spi() {
  }
  out() {
  }
  read(n) {
    const p = this.pin[n];
    if (p.f === "out") return p.out;
    for (const k in this.hw.keys) if (this.hw.keys[k] === n && this.down[k]) return 0;
    return p.pull === 1 ? 1 : 0;
  }
  i2c(sda, scl, addr, hex, n) {
    const s = this.hw.screen, m = this.hw.imu, w = [];
    for (let i = 0; i < hex.length; i += 2) w.push(parseInt(hex.substr(i, 2), 16));
    if (s?.on && s.sda === sda && s.scl === scl && s.addr === addr) {
      if (w.length) {
        this.oled.start();
        for (const b of w) this.oled.write(b);
      }
      return n ? "43".repeat(n) : "";
    }
    if (m?.on && m.sda === sda && m.scl === scl && m.addr === addr) {
      this.nodding();
      if (w.length) this.reg = w[0];
      if (w.length > 1) this.imu.write(this.reg, w.slice(1));
      return n ? this.imu.read(this.reg || 0, n) : "";
    }
    return null;
  }
  /** A nod is the head dipping about 14 degrees and coming back, over half a second, on top of wherever it was looking. */
  nod() {
    this.nodAt = this.t;
  }
  nodding() {
    const s = this.t - this.nodAt, dip = s >= 0 && s < 0.26 ? -16 : 0;
    this.imu.want = mul(this.look || [1, 0, 0, 0], turnOf(dip * Math.PI / 180, 0, 0));
  }
  join(s) {
    this.want = s;
    this.joinAt = this.t + 2.2;
  }
  linked() {
    return this.net.router && !!this.want && this.t >= this.joinAt;
  }
  put(kind, text) {
    this.words = { id: this.words.id + 1, kind, text: plain(text).slice(0, 4e3) || "(nothing)" };
    this.next = null;
  }
  ask(q) {
    this.asks++;
    this.put("answer", "Thinking...");
    this.next = { at: this.t + 1.6, text: ANSWERS[q] ?? NOPE };
  }
  http(method, url, body, heads, timeout) {
    const late = () => {
      this.t += timeout || 15;
      return null;
    };
    if (!this.linked()) return this.t += 0.02, null;
    if (!this.net.desk || !url.startsWith(HOST + "/")) return late();
    this.t += 0.045;
    if (this.next && this.t >= this.next.at) this.put("answer", this.next.text);
    const h = JSON.parse(heads), path = url.slice(HOST.length);
    if (h["X-Key"] !== KEY && h["x-key"] !== KEY) return "401\n{}";
    if (method === "GET" && path === "/words") {
      const m = this.clock ?? /* @__PURE__ */ new Date();
      return "200\n" + JSON.stringify({ ...this.words, time: `${m.getHours() % 12 || 12}:${String(m.getMinutes()).padStart(2, "0")}` });
    }
    try {
      const d = JSON.parse(body);
      if (method === "POST" && path === "/ask" && String(d.q).trim()) return this.ask(String(d.q)), "200\n{}";
      if (method === "POST" && path === "/say") return this.put(d.kind, String(d.text)), "200\n{}";
    } catch {
    }
    return "400\n{}";
  }
};
export {
  ANSWERS,
  Glasses,
  HOST,
  KEY,
  SPEECH,
  head,
  wakeful
};
