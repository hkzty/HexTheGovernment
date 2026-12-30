// 128x64 I2C display (SSD1306 / SH1106 command set) as firmware sees it.
export class OLED {
  constructor({ sh1106 = false } = {}) { this.sh = sh1106; this.ram = new Uint8Array(1024); this.col = this.page = 0; this.c0 = 0; this.c1 = 127; this.p0 = 0; this.p1 = 7; this.mode = sh1106 ? 2 : 2; this.on = false; this.need = 0; this.args = []; this.version = 0; this.writes = 0; }
  start() { this.first = true; }
  write(b) {
    if (this.first) { this.data = !!(b & 0x40); this.first = false; return; }
    this.data ? this.pix(b) : this.cmd(b);
  }
  read() { return this.sh ? 0x08 : 0x43; }
  pix(b) {
    const x = this.sh ? this.col - 2 : this.col; if (x >= 0 && x < 128) this.ram[this.page * 128 + x] = b;
    this.version++; this.col++;
    if (this.mode !== 2 && this.col > this.c1) { this.col = this.c0; if (++this.page > this.p1) this.page = this.p0; }
  }
  cmd(b) {
    if (this.need) { this.args.push(b); if (--this.need === 0) this.done(); return; }
    const n = { 0x20: 1, 0x21: 2, 0x22: 2, 0x81: 1, 0xa8: 1, 0xd3: 1, 0xd5: 1, 0xd9: 1, 0xda: 1, 0xdb: 1, 0x8d: 1, 0xad: 1 }[b];
    if (n) { this.op = b; this.need = n; this.args = []; return; }
    if (b >= 0xb0 && b <= 0xb7) this.page = b & 7;
    else if (b < 0x10) this.col = (this.col & 0xf0) | b;
    else if (b < 0x20) this.col = (this.col & 0x0f) | ((b & 15) << 4);
    else if (b === 0xae) this.on = false; else if (b === 0xaf) this.on = true;
    else if (b === 0xa6) this.inv = false; else if (b === 0xa7) this.inv = true;
    else if ((b & 0xfe) === 0xa0) this.flipX = !(b & 1); else if (b === 0xc0) this.flipY = true; else if (b === 0xc8) this.flipY = false;
    this.version++;
  }
  done() {
    const a = this.args;
    if (this.op === 0x20) this.mode = a[0]; if (this.op === 0x21) [this.c0, this.c1] = a, this.col = a[0];
    if (this.op === 0x22) [this.p0, this.p1] = a, this.page = a[0];
  }
  ascii() { let s = ''; for (let y = 0; y < 64; y += 2) { for (let x = 0; x < 128; x++) { const t = (this.ram[(y >> 3) * 128 + x] >> (y & 7)) & 3; s += [' ', '▀', '▄', '█'][t]; } s += '\n'; } return s; }
}
