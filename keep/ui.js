// A small canvas interface kit: buttons, scrollers, text. Works the same for touch, mouse, keys and gamepad.
(function () {
  var HK = window.HK, K = HK.INK = { ink: '#170824', bone: '#f3ebff', red: '#e0304a', vio: '#9a4dff', lit: '#d0a4ff', green: '#5fe08a', gold: '#ffc93a', dim: 'rgba(243,235,255,.72)', plate: 'rgba(28,12,46,.88)', soft: 'rgba(208,164,255,.16)', edge: 'rgba(208,164,255,.3)' };
  function UI(c) { this.c = c; this.rects = []; this.prev = []; this.ptr = {}; this.clicks = {}; this.sc = {}; this.focus = null; this.keys = false; this.clip = null; }
  var U = UI.prototype;
  U.font = function (px, big, w) { this.c.font = big ? '400 ' + px + 'px "New Rocker", Georgia, serif' : (w || 500) + ' ' + px + 'px "Grenze", Georgia, serif'; };
  U.text = function (s, x, y, px, o) {
    o = o || {}; var c = this.c; this.font(px, o.big, o.w); if (o.max) { var w = c.measureText(s).width; if (w > o.max) { px *= o.max / w; this.font(px, o.big, o.w); } }
    c.textAlign = o.al || 'left'; c.textBaseline = o.base || 'middle'; if (o.stroke) { c.lineJoin = 'round'; c.lineWidth = o.sw || px * .22; c.strokeStyle = o.stroke; c.strokeText(s, x, y); } c.fillStyle = o.col || K.bone; c.fillText(s, x, y); return px;
  };
  U.wrap = function (s, x, y, px, lh, max, o) { var c = this.c, ws = s.split(' '), l = '', n = 0; o = o || {}; this.font(px, o.big, o.w); for (var i = 0; i < ws.length; i++) { var t = l ? l + ' ' + ws[i] : ws[i]; if (c.measureText(t).width > max && l) { this.text(l, x, y + n * lh, px, o); n++; l = ws[i]; this.font(px, o.big, o.w); } else l = t; } this.text(l, x, y + n * lh, px, o); return n + 1; };
  U.lines = function (s, px, max, w) { var c = this.c, n = 1, l = ''; this.font(px, 0, w); s.split(' ').forEach(function (q) { var t = l ? l + ' ' + q : q; if (c.measureText(t).width > max && l) { n++; l = q; } else l = t; }); return n; };
  U.box = function (x, y, w, h, r, col, line, lw) { var c = this.c; c.beginPath(); r = Math.min(r, w / 2, h / 2); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); if (col) { c.fillStyle = col; c.fill(); } if (line) { c.strokeStyle = line; c.lineWidth = lw || 1.5; c.stroke(); } };
  U.begin = function (w, h, t) { this.w = w; this.h = h; this.t = t; this.prev = this.rects; this.rects = []; for (var k in this.sc) if (this.sc[k]) this.sc[k].live = false; };
  U.end = function () { this.clicks = {}; };
  U.hot = function (id) { for (var k in this.ptr) if (this.ptr[k].id === id) return true; return false; };
  U.hit = function (id, x, y, w, h) { var q = this.clip; if (q && (x + w < q.x || x > q.x + q.w)) return false; this.rects.push({ id: id, x: x, y: y, w: w, h: h, clip: q }); return !!this.clicks[id]; };
  U.ring = function (id, x, y, w, h, r) { if (this.keys && this.focus === id) this.box(x - 4, y - 4, w + 8, h + 8, r + 4, null, '#ffffff', 3); };
  // o: col, fg, big, px, sub, off
  U.btn = function (id, x, y, w, h, label, o) {
    o = o || {}; var on = this.hot(id), r = o.r == null ? 10 : o.r, d = o.flat ? 0 : 4, y1 = y + (on ? d * .75 : 0); if (!o.flat) this.box(x, y + d, w, h, r, 'rgba(10,2,20,.8)');
    this.box(x, y1, w, h, r, o.col || K.plate, o.line, 2); var px = o.px || Math.min(22, h * .42);
    if (label) this.text(label, x + w / 2, y1 + h / 2 + (o.sub ? -h * (o.big ? .17 : .13) : 1), px, { al: 'center', big: o.big, col: o.fg || K.bone, max: w - 14, w: 700 }); if (o.sub) this.text(o.sub, x + w / 2, y1 + h * (o.big ? .79 : .73), px * (o.big ? .56 : .62), { al: 'center', col: o.fg || K.bone, max: w - 12, w: 600 });
    this.ring(id, x, y1, w, h, r); return this.hit(id, x, y, w, h);
  };
  // Horizontal scroller. draw(offsetX) paints and registers its children.
  U.scroll = function (id, x, y, w, h, cw, draw) {
    var s = this.sc[id] || (this.sc[id] = { o: 0, v: 0, to: null }), c = this.c, max = Math.max(0, cw - w); s.max = max; s.box = [x, y, w, h]; s.live = true;
    if (s.to != null) { s.o += (Math.max(0, Math.min(max, s.to)) - s.o) * .2; if (Math.abs(s.o - s.to) < 1) s.to = null; } else if (!s.drag) { s.o += s.v; s.v *= .93; if (s.o < 0) s.o *= .8; if (s.o > max) s.o = max + (s.o - max) * .8; }
    c.save(); c.beginPath(); c.rect(x, y - 6, w, h + 12); c.clip(); this.clip = { x: x, y: y, w: w, h: h }; draw(x - s.o); this.clip = null; c.restore();
    if (max > 4) { var tw = Math.max(30, w * w / cw), tx = x + (w - tw) * Math.max(0, Math.min(1, s.o / max)); this.box(x, y + h + 7, w, 3, 1.5, K.edge); this.box(tx, y + h + 7, tw, 3, 1.5, K.bone); }
  };
  U.at = function (x, y) { for (var i = this.rects.length - 1; i >= 0; i--) { var r = this.rects[i], q = r.clip; if (q && (x < q.x || x > q.x + q.w)) continue; if (x >= r.x - 3 && x <= r.x + r.w + 3 && y >= r.y - 3 && y <= r.y + r.h + 3) return r; } return null; };
  U.down = function (id, x, y) { this.keys = false; var r = this.at(x, y), sc = null; for (var k in this.sc) { var b = this.sc[k] && this.sc[k].box; if (b && this.sc[k].live && x >= b[0] && x <= b[0] + b[2] && y >= b[1] - 4 && y <= b[1] + b[3] + 12) sc = this.sc[k]; } if (!r && !sc) return false; this.ptr[id] = { id: r && r.id, x: x, y: y, sx: x, sc: sc, o: sc && sc.o, moved: false }; if (sc) { sc.drag = true; sc.v = 0; sc.to = null; } return true; };
  U.move = function (id, x, y) { var p = this.ptr[id]; if (!p) return; if (p.sc) { p.sc.v = p.x - x; p.sc.o = p.o - (x - p.sx); } p.x = x; if (Math.abs(x - p.sx) > 8 || (!p.sc && Math.abs(y - p.y) > 34)) { p.moved = true; p.id = null; } };
  U.up = function (id, x, y) { var p = this.ptr[id]; if (!p) return null; delete this.ptr[id]; if (p.sc) p.sc.drag = false; if (p.id && !p.moved) { var r = this.at(x, y); if (r && r.id === p.id) { this.clicks[p.id] = 1; return p.id; } } return null; };
  U.wheel = function (x, y, d) { for (var k in this.sc) { var s = this.sc[k], b = s && s.box; if (b && s.live && x >= b[0] && x <= b[0] + b[2] && y >= b[1] - 10 && y <= b[1] + b[3] + 14) { s.to = null; s.v = 0; s.o = Math.max(0, Math.min(s.max, s.o + d)); return true; } } return false; };
  // Arrow keys and d-pad: jump to the nearest control in that direction
  U.nav = function (dx, dy) {
    this.keys = true; var cur = null, R = this.rects, i; for (i = 0; i < R.length; i++) if (R[i].id === this.focus) cur = R[i]; if (!cur) { this.focus = R.length ? (R.filter(function (r) { return /^main/.test(r.id); })[0] || R[0]).id : null; return; }
    var cx = cur.x + cur.w / 2, cy = cur.y + cur.h / 2, best = null, bs = 1e9; R.forEach(function (r) { if (r === cur) return; var ex = r.x + r.w / 2 - cx, ey = r.y + r.h / 2 - cy, al = ex * dx + ey * dy, off = Math.abs(ex * dy) + Math.abs(ey * dx); if (al < 6) return; var sc = al + off * 2.4; if (sc < bs) { bs = sc; best = r; } });
    if (best) { this.focus = best.id; if (best.clip) for (var k in this.sc) { var s = this.sc[k]; if (s && s.live && s.box[1] === best.clip.y) { if (best.x < best.clip.x + 10) s.to = s.o - (best.clip.x - best.x) - 40; if (best.x + best.w > best.clip.x + best.clip.w - 10) s.to = s.o + best.x + best.w - best.clip.x - best.clip.w + 40; } } }
  };
  U.press = function () { this.keys = true; if (this.focus) this.clicks[this.focus] = 1; else this.nav(0, 1); };
  HK.UI = UI;
})();
