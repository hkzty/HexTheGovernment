// sim/console/core.mjs
var W = 240;
var H = 280;
var KEYS = ["up", "down", "left", "right", "a", "b", "start", "sound"];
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
var Console = class {
  /** hw comes from the build's wiring; see hardware() in console-checks.js. */
  constructor({ hw }) {
    this.hw = hw;
    this.t = 0;
    this.pin = Array.from({ length: 30 }, () => ({ f: "in", out: 0, pull: 0, pwm: null }));
    this.lcd = new ST7789();
    this.down = {};
    this.hz = {};
    this.tone = 0;
    this.sent = 0;
    this.lit = false;
    this.rst = 1;
    this.look();
  }
  level(n) {
    const p = this.pin[n];
    return p?.pwm ? p.pwm[1] > 0 ? 1 : 0 : p?.f === "out" ? p.out : null;
  }
  look() {
    const s = this.hw.screen, r = s ? this.level(s.rst) : null;
    if (s && r === 0) this.lcd.reset();
    this.rst = r;
    const bl = s && s.on && (s.bl === "on" || this.level(s.bl) === 1);
    if (!!bl !== this.lit) {
      this.lit = !!bl;
      this.lcd.dirty = true;
    }
    const z = this.hw.buzzer, w = z ? this.pin[z.pin]?.pwm : null, high = z ? this.level(z.pin) : 0;
    this.tone = !z?.on ? 0 : z.active ? high ? 2300 : 0 : w && w[1] > 0 && w[1] < 65535 ? w[0] : 0;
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
    for (const k of KEYS) if (this.hw.keys?.[k] === n && this.down[k]) return 0;
    return p.pull === 1 ? 1 : 0;
  }
  spi(c, d, hz, mode) {
    this.hz[c] = [spiHz(hz), mode];
  }
  out(c, d, b) {
    const s = this.hw.screen, [hz, mode] = this.hz[c] || [1e6, 0];
    this.t += b.length * 8 / hz + 8e-6;
    this.sent += b.length;
    if (!s?.on || s.sck !== c || s.din !== d || this.rst !== 1 || this.level(s.cs) !== 0 || mode) return;
    const dc = this.level(s.dc);
    if (dc == null) return;
    if (dc) this.lcd.data(b);
    else for (const v of b) this.lcd.command(v);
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
export {
  Console,
  H,
  KEYS,
  ST7789,
  W,
  spiHz,
  wakeful
};
