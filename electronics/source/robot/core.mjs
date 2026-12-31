// Two-wheel robot: pins, motor driver, motors, battery, distance sensor and a flat room.
// Units: metres, seconds, volts, amps. Motor figures: one yellow 1:48 motor bench-tested by Adafruit (product 3777).
export const MOTOR = { R: 4, ke: 0.2047, i0: 0.16, iStart: 0.3, stallT: 0.0785, stallI: 1.5 }; // iStart (breakaway) is assumed
export const BODY = { m: 0.42, r: 0.035, track: 0.12, L: 0.22, W: 0.147, axle: 0.045, mu: 0.6, roll: 0.03 }; // track, axle and friction are assumed
const KT = MOTOR.stallT / (MOTOR.stallI - MOTOR.i0), G = 9.81, DT = 0.001;
export const REC = 20, COLS = 11; // one record each 20 ms: x,y,th,wheelL,wheelR,seen(cm),pack V,iL,iR,led,flags
const norm = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/** Distance along a ray to the nearest wall or box, with the angle it hits at. */
export function ray(room, x, y, a) {
  const dx = Math.cos(a), dy = Math.sin(a); let d = Infinity, n = 0; const hit = (t, c) => { if (t > 1e-6 && t < d) { d = t; n = c; } };
  if (dx > 0) hit((room.w - x) / dx, dx); else if (dx < 0) hit(-x / dx, -dx); if (dy > 0) hit((room.h - y) / dy, dy); else if (dy < 0) hit(-y / dy, -dy);
  for (const [bx, by, bw, bh] of room.boxes) { const t1 = (bx - x) / dx, t2 = (bx + bw - x) / dx, t3 = (by - y) / dy, t4 = (by + bh - y) / dy, a0 = Math.min(t1, t2), b0 = Math.min(t3, t4), s = Math.max(a0, b0), e = Math.min(Math.max(t1, t2), Math.max(t3, t4)); if (s <= e && s > 0) hit(s, a0 > b0 ? Math.abs(dx) : Math.abs(dy)); }
  return { d, cos: n };
}
/** Does the robot's outline touch a wall or a box? */
export function touches(room, x, y, th) {
  const c = Math.cos(th), s = Math.sin(th), f = BODY.L / 2 - BODY.axle, b = -BODY.L / 2 - BODY.axle, h = BODY.W / 2, P = [[f, h], [f, -h], [b, -h], [b, h]].map(([u, v]) => [x + u * c - v * s, y + u * s + v * c]);
  for (const [px, py] of P) if (px < 0 || py < 0 || px > room.w || py > room.h) return true;
  const cx = x + ((f + b) / 2) * c, cy = y + ((f + b) / 2) * s;
  for (const [bx, by, bw, bh] of room.boxes) {
    const xs = P.map((p) => p[0]), ys = P.map((p) => p[1]); if (Math.max(...xs) <= bx || Math.min(...xs) >= bx + bw || Math.max(...ys) <= by || Math.min(...ys) >= by + bh) continue;
    const Q = [[bx, by], [bx + bw, by], [bx, by + bh], [bx + bw, by + bh]].map(([u, v]) => [(u - cx) * c + (v - cy) * s, -(u - cx) * s + (v - cy) * c]);
    if (Math.max(...Q.map((q) => q[0])) <= -BODY.L / 2 || Math.min(...Q.map((q) => q[0])) >= BODY.L / 2 || Math.max(...Q.map((q) => q[1])) <= -h || Math.min(...Q.map((q) => q[1])) >= h) continue; return true;
  }
  return false;
}
export class Robot {
  /** hw comes from the build's wiring; see hardware() in robot-checks.js. */
  constructor({ hw, room, start, trim = 0.03, limit = 60, onEnd, onTick }) {
    Object.assign(this, { hw, room, limit, onEnd, onTick }); [this.x, this.y, this.th] = start; this.t = 0; this.acc = 0; this.v = this.w = 0; this.wl = this.wr = this.il = this.ir = 0; this.k = [1 + trim / 2, 1 - trim / 2];
    this.pin = Array.from({ length: 30 }, () => ({ f: 'in', out: 0, pull: 0, duty: 0 })); this.freq = Array(8).fill(0); this.pack = hw.pack ? hw.pack.v : 0; this.ip = 0; this.rec = []; this.next = 0; this.seen = -1; this.echo = [0, 0]; this.trigAt = null; this.bumps = []; this.block = false; this.used = 0; this.path = 0; this.minV = this.pack; this.maxI = 0; this.log = []; this.pings = 0; this.lost = 0;
  }
  // ---- pins
  level(src) { if (src == null || src === 'GND') return 0; if (src === '3V3' || src === '5V' || src === 'PACK') return 1; const p = this.pin[src]; return p.f === 'pwm' ? p.duty : p.f === 'out' ? p.out : 0; }
  mode(n, m, pull) { const p = this.pin[n]; p.f = m ? 'out' : 'in'; p.pull = pull; this.edge(n); }
  write(n, v) { const p = this.pin[n]; p.out = v ? 1 : 0; if (p.f === 'pwm') p.f = 'out'; this.edge(n); }
  read(n) { const p = this.pin[n]; if (p.f === 'out') return p.out; const s = this.hw.sonar; if (s && s.echo === n && s.on) return this.t >= this.echo[0] && this.t < this.echo[1] ? 1 : 0; return p.pull === 1 ? 1 : 0; }
  pwm(n, duty) { const p = this.pin[n]; p.f = 'pwm'; p.duty = Math.max(0, Math.min(1, duty)); const o = this.pin[n ^ 16]; if (n < 14 && o?.f === 'pwm') o.duty = p.duty; }
  edge(n) { const s = this.hw.sonar; if (!s || !s.on || s.trig !== n) return; const p = this.pin[n], hi = p.f === 'out' && p.out; if (hi) this.trigAt ??= this.t; else if (this.trigAt != null) { const w = this.t - this.trigAt; this.trigAt = null; if (w >= 9.5e-6 && this.t >= this.echo[1]) this.ping(); } }
  ping() {
    const f = BODY.L / 2 - BODY.axle, sx = this.x + f * Math.cos(this.th), sy = this.y + f * Math.sin(this.th); let d = Infinity;
    for (let a = -15; a <= 15; a += 3) { const h = ray(this.room, sx, sy, this.th + (a * Math.PI) / 180); if (h.cos > 0.77 && h.d < d) d = h.d; } // glances past 40 degrees bounce away (assumed)
    this.pings++; if (d > 4.5) { this.lost++; this.echo = [this.t + 450e-6, this.t + 450e-6 + 0.038]; this.seen = -1; } else { d = Math.max(0.02, d); this.seen = d * 100; this.echo = [this.t + 450e-6, this.t + 450e-6 + d * 100 * 58e-6]; }
  }
  /** Python's time_pulse_us */
  pulse(n, level, timeout) {
    const s = this.hw.sonar, T = timeout / 1e6, live = s && s.on && s.echo === n && this.pin[n].f !== 'out', [a, b] = this.echo; const t0 = this.t;
    if (!live || !level) { if (this.read(n) === level) { this.run(T); return -1; } this.run(T); return -2; }
    if (this.t >= b || a > t0 + T) { this.run(T); return -2; } if (this.t < a) this.run(a - this.t); const from = this.t; if (b > from + T) { this.run(T); return -1; } this.run(b - from); return Math.round((b - from) * 1e6);
  }
  // ---- time
  run(s) { this.acc += s; while (this.acc >= DT) { this.acc -= DT; this.step(); if (this.t >= this.limit) { this.end('time'); throw new Error('END'); } } this.t = this.base + this.acc; }
  get base() { return this._b ?? 0; }
  end(why) { if (this.over) return; this.over = why; this.onEnd?.(why); }
  step() {
    this._b = this.base + DT; this.t = this._b; const { hw } = this, d = hw.drv, P = hw.pack; let on = d && d.vm && this.level(d.slp) > 0.5 && this.pack > (d.min ?? 2.6); const V = this.pack;
    const wheel = (M, k, om) => {
      if (!M || !on) return [0, 0]; const [a, b] = M.in.map((s) => this.level(s)); if (d.en && !this.level(M.en)) return [0, 0]; if (a < 0.004 && b < 0.004) return [0, 0]; const u = (a - b) * M.dir;
      const lim = d.limit ?? 9; let i; if (d.drop) { const raw = u * V, e = MOTOR.ke * k * om; const s = Math.sign(raw - e) || 1; i = (raw - e - s * d.drop[0] * Math.min(1, Math.abs(u) * 4)) / (MOTOR.R + d.drop[1]); if (i * s < 0) i = 0; } else i = (u * V - MOTOR.ke * k * om) / (MOTOR.R + d.r); i = Math.max(-lim, Math.min(lim, i)); return [i, Math.abs(u)];
    };
    const half = BODY.track / 2, oL = (this.v - this.w * half) / BODY.r, oR = (this.v + this.w * half) / BODY.r; let [iL, uL] = wheel(hw.motors?.L, 1 / this.k[0], this.block ? this.wl : oL), [iR, uR] = wheel(hw.motors?.R, 1 / this.k[1], this.block ? this.wr : oR);
    const N = (BODY.m * G * 0.75) / 2, slip = BODY.mu * N; const drive = (i, om) => { const s = Math.abs(om) > 0.05 ? Math.sign(om) : 0; let q = Math.abs(i); if (!s && q < MOTOR.iStart) return 0; const f = s ? i - s * MOTOR.i0 : Math.sign(i) * (q - MOTOR.i0); return Math.max(-slip, Math.min(slip, (f * KT) / BODY.r)); };
    const FL = drive(iL, oL), FR = drive(iR, oR), roll = BODY.roll * BODY.m * G, sg = (v, e) => Math.max(-1, Math.min(1, v / e)); let v = this.v + ((FL + FR - roll * sg(this.v, 0.02)) / BODY.m) * DT, w = this.w + (((FR - FL) * half - 0.004 * sg(this.w, 0.2)) / (BODY.m * 0.006)) * DT;
    if (!FL && !FR) { if (Math.abs(v) < 0.004) v = 0; if (Math.abs(w) < 0.03) w = 0; }
    const th = norm(this.th + w * DT), nx = this.x + v * Math.cos(th) * DT, ny = this.y + v * Math.sin(th) * DT;
    if (touches(this.room, nx, ny, th)) { if (!this.block && Math.abs(v) + Math.abs(w) * 0.1 > 0.05) this.bumps.push([+this.t.toFixed(2), +nx.toFixed(3), +ny.toFixed(3), Math.abs(v)]); this.block = true; this.free = 0; const push = !w ? null : [0, 1, 2, 3, 4, 5, 6, 7].map((q) => (q * Math.PI) / 4).find((q) => !touches(this.room, this.x + 0.0006 * Math.cos(q), this.y + 0.0006 * Math.sin(q), th)); if (push != null && Math.abs(w) > 0.3 && touches(this.room, this.x, this.y, th)) { this.x += 0.0006 * Math.cos(push); this.y += 0.0006 * Math.sin(push); this.th = th; this.w = w * 0.995; this.v = 0; } else if (!touches(this.room, this.x, this.y, th)) { this.th = th; this.w = w; this.v = 0; } else if (!touches(this.room, nx, ny, this.th)) { this.path += Math.abs(v) * DT; this.x = nx; this.y = ny; this.v = v; this.w = 0; } else this.v = this.w = 0; } else { this.path += Math.hypot(nx - this.x, ny - this.y); [this.x, this.y, this.th, this.v, this.w] = [nx, ny, th, v, w]; if (this.block && ++this.free > 150) this.block = false; }
    // wheels: rolling, or slipping against an obstacle
    const spin = (now, i, om, u, F) => (this.block && Math.abs(F) >= slip * 0.99 ? now + Math.sign(i) * 0.05 : om); this.wl = Math.max(-28, Math.min(28, spin(this.wl, iL, oL, uL, FL))); this.wr = Math.max(-28, Math.min(28, spin(this.wr, iR, oR, uR, FR)));
    // battery
    if (P) { const pico = hw.brain ? (hw.brain * 0.031 * 5) / 0.85 / Math.max(3, V) : 0; this.ip += (uL * Math.abs(iL) + uR * Math.abs(iR) + pico - this.ip) * 0.05; this.used += (this.ip * DT) / 3.6; this.pack = P.v - P.fall * this.used - this.ip * P.r; this.minV = Math.min(this.minV, this.pack); if (hw.reg && this.pack < 2.7) { this.log.push('brownout'); this.end('brownout'); throw new Error('END'); } }
    this.il = iL; this.ir = iR; this.maxI = Math.max(this.maxI, Math.abs(iL), Math.abs(iR)); if (this.t * 1000 >= this.next) { this.next += REC; this.aL = (this.aL || 0) + this.wl * REC / 1000; this.aR = (this.aR || 0) + this.wr * REC / 1000; this.rec.push(this.x, this.y, this.th, this.aL, this.aR, this.seen, this.pack, iL, iR, this.level(25) > 0.5 ? 1 : 0, this.block ? 1 : 0); if (this.rec.length % (COLS * 250) === 0) this.onTick?.(this.t); }
  }
}
