// The glasses' world: a small screen, a motion sensor, two buttons, a Wi-Fi router and a pretend computer with a pretend AI.
import { OLED } from '../oled.mjs'; import { MPU6050, head, turnOf, mul, spin, conj } from '../vr/core.mjs'; export { wakeful } from '../console/core.mjs'; export { head };
export const KEY = 'pick your own key', HOST = 'http://192.168.1.20:8080';
export const ANSWERS = {
  'What should I do first?': 'Pack the lens in a soft cloth, then solder the motion sensor. The rest can wait until the glue on the holder has dried overnight.',
  'What resistor for a red LED on 3.3 V?': 'About 130 ohms for 10 milliamps. 3.3 minus 2 leaves 1.3 volts, and 1.3 divided by 0.01 is 130. Use 150, the next common size.',
  'How do I say thank you in Japanese?': 'Arigatou gozaimasu. Say it: ah-ree-gah-toh go-zai-mass.',
  'How long do I boil an egg?': 'From boiling water, about 6 minutes for a soft yolk and 10 for a hard one. Then straight into cold water.',
};
const NOPE = 'The pretend AI on this page only knows the questions in its list. The one on your own computer would answer this.';
export const SPEECH = 'Good evening everyone, and thanks for coming out tonight. I will keep this short, because the food is getting cold. A year ago this was a sketch on the back of a receipt. Tonight it runs. To everyone who lent a hand, a tool or a couch, this one is for you. Cheers.';
const plain = (s) => s.replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/\u2026/g, '...').replace(/[\u2013\u2014]/g, '-').normalize('NFKD').replace(/[^\x20-\x7e\n]/g, '').trim();
export class Glasses {
  constructor({ hw }) { this.hw = hw; this.t = 0; this.pin = Array.from({ length: 30 }, () => ({ f: 'in', out: 0, pull: 0 })); this.down = {}; this.oled = new OLED(); this.imu = new MPU6050(this); this.net = { router: true, desk: true }; this.want = ''; this.joinAt = 0; this.words = { id: 41, kind: 'answer', text: 'Ready. Ask me something from your phone.' }; this.next = null; this.asks = 0; this.nodAt = -9; }
  mode(n, m, pull) { const p = this.pin[n]; p.f = m ? 'out' : 'in'; p.pull = pull; } write(n, v) { this.pin[n].out = v ? 1 : 0; } pwm() {} spi() {} out() {}
  read(n) { const p = this.pin[n]; if (p.f === 'out') return p.out; for (const k in this.hw.keys) if (this.hw.keys[k] === n && this.down[k]) return 0; return p.pull === 1 ? 1 : 0; }
  i2c(sda, scl, addr, hex, n) { const s = this.hw.screen, m = this.hw.imu, w = []; for (let i = 0; i < hex.length; i += 2) w.push(parseInt(hex.substr(i, 2), 16)); if (s?.on && s.sda === sda && s.scl === scl && s.addr === addr) { if (w.length) { this.oled.start(); for (const b of w) this.oled.write(b); } return n ? '43'.repeat(n) : ''; } if (m?.on && m.sda === sda && m.scl === scl && m.addr === addr) { this.nodding(); if (w.length) this.reg = w[0]; if (w.length > 1) this.imu.write(this.reg, w.slice(1)); return n ? this.imu.read(this.reg || 0, n) : ''; } return null; }
  /** A nod is the head dipping about 14 degrees and coming back, over half a second, on top of wherever it was looking. */
  nod() { this.nodAt = this.t; } nodding() { const s = this.t - this.nodAt, dip = s >= 0 && s < 0.26 ? -16 : 0; this.imu.want = mul(this.look || [1, 0, 0, 0], turnOf((dip * Math.PI) / 180, 0, 0)); }
  join(s) { this.want = s; this.joinAt = this.t + 2.2; } linked() { return this.net.router && !!this.want && this.t >= this.joinAt; }
  put(kind, text) { this.words = { id: this.words.id + 1, kind, text: plain(text).slice(0, 4000) || '(nothing)' }; this.next = null; }
  ask(q) { this.asks++; this.put('answer', 'Thinking...'); this.next = { at: this.t + 1.6, text: ANSWERS[q] ?? NOPE }; }
  http(method, url, body, heads, timeout) {
    const late = () => { this.t += timeout || 15; return null; }; if (!this.linked()) return (this.t += 0.02), null; if (!this.net.desk || !url.startsWith(HOST + '/')) return late(); this.t += 0.045; if (this.next && this.t >= this.next.at) this.put('answer', this.next.text);
    const h = JSON.parse(heads), path = url.slice(HOST.length); if (h['X-Key'] !== KEY && h['x-key'] !== KEY) return '401\n{}'; if (method === 'GET' && path === '/words') { const m = this.clock ?? new Date(); return '200\n' + JSON.stringify({ ...this.words, time: `${m.getHours() % 12 || 12}:${String(m.getMinutes()).padStart(2, '0')}` }); }
    try { const d = JSON.parse(body); if (method === 'POST' && path === '/ask' && String(d.q).trim()) return this.ask(String(d.q)), '200\n{}'; if (method === 'POST' && path === '/say') return this.put(d.kind, String(d.text)), '200\n{}'; } catch {} return '400\n{}';
  }
}
