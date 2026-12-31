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

// sim/speaker/core.mjs
var IDX = [-1, -1, -1, -1, 2, 4, 6, 8];
var ST = [7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 19, 21, 23, 25, 28, 31, 34, 37, 41, 45, 50, 55, 60, 66, 73, 80, 88, 97, 107, 118, 130, 143, 157, 173, 190, 209, 230, 253, 279, 307, 337, 371, 408, 449, 494, 544, 598, 658, 724, 796, 876, 963, 1060, 1166, 1282, 1411, 1552, 1707, 1878, 2066, 2272, 2499, 2749, 3024, 3327, 3660, 4026, 4428, 4871, 5358, 5894, 6484, 7132, 7845, 8630, 9493, 10442, 11487, 12635, 13899, 15289, 16818, 18500, 20350, 22385, 24623, 27086, 29794, 32767];
function clip(b64) {
  const b = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)), o = new Int16Array(b.length * 4);
  let p = 0, i = 0, last = 0;
  for (let n = 0; n < b.length * 2; n++) {
    const c = n & 1 ? b[n >> 1] >> 4 : b[n >> 1] & 15, s = ST[i];
    let v = s >> 3;
    if (c & 4) v += s;
    if (c & 2) v += s >> 1;
    if (c & 1) v += s >> 2;
    p = Math.max(-32768, Math.min(32767, c & 8 ? p - v : p + v));
    i = Math.max(0, Math.min(88, i + IDX[c & 7]));
    o[n * 2] = last + p >> 1;
    o[n * 2 + 1] = p;
    last = p;
  }
  return o;
}
var shape = (a, n = 640) => {
  const o = [];
  for (let i = 0; i + n <= a.length; i += n) {
    let s = 0;
    for (let k = i; k < i + n; k += 4) s += a[k] * a[k];
    o.push(Math.sqrt(s / (n / 4)));
  }
  return o;
};
function alike(a, b) {
  let best = 0;
  const m = (x) => x.reduce((s, v) => s + v, 0) / x.length;
  if (a.length < b.length * 0.6) return 0;
  for (let d = -4; d <= a.length - b.length + 4; d++) {
    const x = b.map((_, i) => a[i + d] ?? 0), mx = m(x), mb = m(b);
    let n = 0, p = 1e-9, q = 1e-9;
    x.forEach((v, i) => {
      n += (v - mx) * (b[i] - mb);
      p += (v - mx) ** 2;
      q += (b[i] - mb) ** 2;
    });
    best = Math.max(best, n / Math.sqrt(p * q));
  }
  return best;
}
var Speaker = class extends Board {
  constructor(o) {
    super(o);
    this.pc = true;
    this.src = null;
    this.line = null;
    this.busyTill = 0;
    this.heard = "";
    this.bus = {};
    this.level = 0;
    this.out = 0;
    this.words = (this.set.voices || []).map((v) => ({ ...v, Q: v.qv ? clip(v.qv) : null, A: clip(v.av) }));
    for (const w of this.words) if (w.Q) w.S = shape(w.Q);
  }
  level_(a) {
    let m = 0;
    for (let i = 0; i < a.length; i += 16) m = Math.max(m, Math.abs(a[i]));
    return m;
  }
  msg(m) {
    if (m.ask) {
      const w = this.words.find((x) => x.k === m.ask);
      this.src = w && { a: w.Q, t: this.t + 0.12 };
      this.own = false;
    }
    if (m.mic) {
      this.own = true;
      (this.queue ||= []).push(m.mic);
      this.queued = (this.queued || 0) + m.mic.length;
      while (this.queued > 48e3) this.queued -= this.queue.shift().length;
    }
    if ("own" in m) {
      this.own = m.own;
      this.queue = [];
      this.queued = 0;
    }
    if ("pc" in m) this.pc = m.pc;
  }
  i2s(id, sck, sd, mode, bits, fmt, rate) {
    this.bus[id] = sck < 0 ? null : { sck, ws: sck + 1, sd, tx: mode === 1, bits, rate };
  }
  i2sin(id, buf) {
    const B = this.bus[id], n = buf.length / 4, M = this.hw.mic, on = M?.on && B && M.sck === B.sck && M.ws === B.ws && M.sd === B.sd && !M.right, v = new DataView(buf.buffer, buf.byteOffset, buf.length);
    let top = 0;
    const from = Math.max(this.ear ?? 0, this.t - 0.25);
    this.ear = from + n / B.rate;
    this.t = Math.max(this.t, this.ear);
    for (let i = 0; i < n; i++) {
      let x = 0;
      if (this.own) {
        const q = this.queue?.[0];
        if (q) {
          x = q[this.qi ||= 0];
          this.queued--;
          if (++this.qi >= q.length) {
            this.queue.shift();
            this.qi = 0;
          }
        }
      } else if (this.src) {
        const k = Math.round((from + i / B.rate - this.src.t) * 16e3);
        x = k >= 0 && k < this.src.a.length ? this.src.a[k] : 0;
      }
      top = Math.max(top, Math.abs(x));
      x = on ? Math.round(x / 8 + 6 * Math.sin(i * 1.7 + this.t * 900)) : 0;
      v.setInt32(i * 4, x * 65536 | i * 7919 & 65280, true);
    }
    this.level = top / 32768;
    this.move();
    return buf.length;
  }
  i2sout(id, buf) {
    const B = this.bus[id], d = buf.length / 2 / B.rate, A = this.hw.amp, on = A?.on && A.sck === B.sck && A.ws === B.ws && A.sd === B.sd, at = Math.max(this.busyTill, this.t);
    this.busyTill = at + d;
    if (this.busyTill - this.t > 0.5) this.t = this.busyTill - 0.5;
    const a = new Int16Array(buf.length / 2);
    new Uint8Array(a.buffer).set(buf);
    const m = on ? this.level_(a) : 0;
    this.out = m / 32768;
    if (on) {
      this.played = (this.played || 0) + (m > 200 ? d : 0);
      this.post?.({ pcm: a, at });
    }
    this.move();
    return buf.length;
  }
  dial(h, p) {
    if (!this.pc || !this.hw.wifi) return 0;
    this.line = { in: [], n: 0, got: [], stage: 0, out: null, at: 0 };
    return 1;
  }
  hang() {
    this.line = null;
  }
  put(b) {
    const L = this.line;
    if (!L || L.stage > 2) return;
    for (const x of b) {
      if (L.stage === 0) {
        if (x === 10) L.stage = 1;
        else L.in.push(x);
      } else if (L.stage === 1) {
        L.lo = x;
        L.stage = 2;
      } else if (L.stage === 2) {
        L.need = L.lo | x << 8;
        L.stage = L.need ? 3 : 9;
        if (L.need) {
          L.buf = new Uint8Array(L.need);
          L.n = 0;
        } else return this.reply();
      }
    }
  }
  feed(b) {
    const L = this.line;
    if (!L) return;
    let i = 0;
    while (i < b.length) {
      if (L.stage === 3) {
        const k = Math.min(L.need - L.n, b.length - i);
        L.buf.set(b.subarray(i, i + k), L.n);
        L.n += k;
        i += k;
        if (L.n === L.need) {
          L.got.push(L.buf);
          L.stage = 1;
        }
      } else {
        this.put(b.subarray(i, i + 1));
        i++;
      }
    }
  }
  reply() {
    const L = this.line, N = L.got.reduce((s, b) => s + b.length / 4, 0), a = new Int16Array(N);
    let k = 0;
    for (const b of L.got) {
      const v = new DataView(b.buffer);
      for (let i = 0; i < b.length; i += 4) a[k++] = Math.max(-32768, Math.min(32767, (v.getInt32(i, true) >> 16) * 8));
    }
    const S = shape(a), loud = S.length ? Math.max(...S) : 0, W = this.words, w = (n) => W.find((x) => x.k === n);
    let q = "(nothing)", A = w("sorry"), pcm = A.A;
    this.took = N / 16e3;
    if (loud > 400 && this.own) {
      q = "(your own voice)";
      A = { a: "You said:" };
      pcm = new Int16Array(w("echo").A.length + a.length);
      pcm.set(w("echo").A);
      pcm.set(a, w("echo").A.length);
    } else if (loud > 400) {
      const r = W.filter((x) => x.S).map((x) => [alike(S, x.S), x]).sort((x, y) => y[0] - x[0])[0];
      this.sure = r[0];
      if (r[0] > 0.7) {
        A = r[1];
        q = A.q;
        pcm = A.A;
      }
    }
    const T = new TextEncoder().encode(q + "\n" + A.a + "\n"), o = new Uint8Array(T.length + pcm.length * 2);
    o.set(T);
    o.set(new Uint8Array(pcm.buffer, pcm.byteOffset, pcm.length * 2), T.length);
    Object.assign(L, { out: o, pos: 0, at: this.t + 1.2 });
    this.heard = q;
  }
  take(buf) {
    const L = this.line;
    if (!L) return 0;
    if (!L.out || this.t < L.at) return -1;
    const k = Math.min(buf.length, L.out.length - L.pos);
    buf.set(L.out.subarray(L.pos, L.pos + k));
    L.pos += k;
    return k;
  }
  state() {
    if (this.t > this.busyTill) this.out = 0;
    const L = this.line;
    return { mic: this.line && L.stage < 9 ? this.level : 0, out: this.out, net: L ? L.out ? this.t < L.at ? "think" : "answer" : L.stage >= 9 ? "think" : "send" : "", heard: this.heard, wifi: this.radio === "sta" };
  }
};
export {
  Speaker,
  alike,
  clip,
  shape
};
