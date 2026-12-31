// The deck's world: sliders, a dial, eight keys, and a pretend computer with a keyboard port, three apps and a text box.
import { Board } from '../kit/board.mjs';
const MOD = ['Ctrl', 'Shift', 'Alt', 'Win'], KEY = { 40: 'Enter', 41: 'Esc', 42: 'Backspace', 43: 'Tab', 44: 'Space', 76: 'Delete', 70: 'PrtScn', 79: 'Right', 80: 'Left', 81: 'Down', 82: 'Up' }, SIGN = { 45: '-_', 46: '=+', 47: '[{', 48: ']}', 49: '\\|', 51: ';:', 52: '\'"', 53: '`~', 54: ',<', 55: '.>', 56: '/?' }, NUM = '1234567890', TOP = '!@#$%^&*()';
export const MEDIA = { 0xe2: 'Mute', 0xcd: 'Play or pause', 0xb5: 'Next track', 0xb6: 'Previous track', 0xe9: 'Volume up', 0xea: 'Volume down' };
/** What one key code types, or its name. */
export const glyph = (c, shift) => (c >= 4 && c <= 29 ? String.fromCharCode((shift ? 65 : 97) + c - 4) : c >= 30 && c <= 39 ? (shift ? TOP : NUM)[c - 30] : SIGN[c] ? SIGN[c][+shift] : c === 44 ? ' ' : c === 40 ? '\n' : null);
export class Deck extends Board {
  constructor(o) { super(o); this.dt = 0.001; this.want = [0.6, 0.4, 0.8]; this.at = [0.6, 0.4, 0.8]; this.q = []; this.enc = [1, 1]; this.hold = 0; this.itf = {}; this.pc = { vol: 50, mute: false, apps: [null, null, null], text: '', log: [], play: true, track: 1, up: false }; }
  msg(m) { if (m.s) this.want = m.s.slice(); if (m.turn && this.q.length < 80) for (let i = 0; i < Math.abs(m.turn); i++) this.q.push(...(m.turn > 0 ? [[0, 1], [0, 0], [1, 0], [1, 1]] : [[1, 0], [0, 0], [0, 1], [1, 1]])); if (m.clear) this.pc.text = ''; }
  step(dt) { for (let i = 0; i < 3; i++) { const e = this.want[i] - this.at[i], m = 4 * dt; this.at[i] += Math.abs(e) < m ? e : Math.sign(e) * m; } if ((this.hold -= dt) <= 0 && this.q.length) { this.enc = this.q.shift(); this.hold = 0.005; } }
  input(n) { const E = this.hw.enc; if (!E?.on) return null; if (E.clk === n) return this.enc[0]; if (E.dt === n) return this.enc[1]; if (E.sw === n) return this.down.push ? 0 : 1; return null; }
  volts(n) { const S = (this.hw.sliders || []).find((x) => x?.pin === n); if (!S || (S.v0 == null && S.v1 == null)) return null; const i = this.hw.sliders.indexOf(S), a = S.v0 ?? S.v1, b = S.v1 ?? S.v0; return Math.min(3.3, a + (b - a) * this.at[i] + 0.003 * Math.sin(this.t * 7000 + i * 2)); }
  said(s) { if (!/^\d{1,4}(\|\d{1,4})*$/.test(s)) return false; this.pc.apps = s.split('|').map((x) => +x / 1023); this.line = s; return true; }
  usbup(cdc) { this.pc.up = true; this.pc.cdc = !!cdc; this.itf = {}; }
  usbitf(ep, proto, hex) { this.itf[ep] = { kind: proto === 1 ? 'keyboard' : /^050c/i.test(hex) ? 'media' : 'other', hex, down: [] }; }
  usb(ep, hex) {
    const I = this.itf[ep], b = hex.match(/../g).map((x) => parseInt(x, 16)), P = this.pc; if (!I) return; const log = (x) => { P.log.push([+this.t.toFixed(2), x]); if (P.log.length > 60) P.log.shift(); };
    if (I.kind === 'media') { const u = b[0] | (b[1] << 8); if (!u) return; log(MEDIA[u] || 'Media key ' + u); if (u === 0xe9) P.vol = Math.min(100, P.vol + 2), (P.mute = false); if (u === 0xea) P.vol = Math.max(0, P.vol - 2); if (u === 0xe2) P.mute = !P.mute; if (u === 0xcd) P.play = !P.play; if (u === 0xb5) P.track++; if (u === 0xb6) P.track = Math.max(1, P.track - 1); return; }
    if (I.kind !== 'keyboard') return; const mods = MOD.filter((_, i) => (b[0] | (b[0] >> 4)) & (1 << i)), keys = b.slice(2).filter(Boolean), fresh = keys.filter((k) => !I.down.includes(k)); I.down = keys; for (const k of fresh) { const only = mods.every((m) => m === 'Shift'), g = glyph(k, mods.includes('Shift')); if (only && g != null) { P.text = (P.text + g).slice(-300); this.typing = this.t; } else log([...mods, KEY[k] || (g ? g.toUpperCase().trim() : k >= 58 && k <= 69 ? 'F' + (k - 57) : 'key ' + k)].join(' + ')); if (P.log.at(-1)?.[1] === 'Win + L') P.locked = this.t; }
  }
  state() { const P = this.pc; return { s: this.at.slice(), pc: { ...P, apps: P.apps.slice(), log: P.log.slice(-6), locked: P.locked != null && this.t - P.locked < 1.5 }, line: this.line || '', enc: this.enc.slice(), down: { ...this.down } }; }
}
