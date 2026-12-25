// Canvas interface kit: buttons, scrollers, text, ink symbols. Works the same for touch, mouse and keys.
(function () {
  var JR = window.JR, K = JR.INK = { ink: '#150a24', bone: '#f5eeff', dim: 'rgba(230,218,250,.68)', gold: '#ffd24a', red: '#ff4a62', green: '#35e070', violet: '#7a2fd0', lilac: '#c9a4ff', plate: 'rgba(24,12,42,.86)', plate2: 'rgba(58,32,92,.9)', edge: 'rgba(201,164,255,.24)' };
  var BIG = '"New Rocker", "UnifrakturCook", Georgia, serif', SMALL = '"IBM Plex Sans Condensed", "Arial Narrow", sans-serif';
  function UI(c) { this.c = c; this.rects = []; this.ptr = {}; this.clicks = {}; this.sc = {}; this.focus = null; this.keys = false; this.clip = null; }
  var U = UI.prototype;
  U.font = function (px, big, w) { this.c.font = big ? '400 ' + px + 'px ' + BIG : (w || 600) + ' ' + px + 'px ' + SMALL; };
  U.text = function (s, x, y, px, o) { o = o || {}; var c = this.c; this.font(px, o.big, o.w); if (o.max) { var w = c.measureText(s).width; if (w > o.max) { px *= o.max / w; this.font(px, o.big, o.w); } } c.textAlign = o.al || 'left'; c.textBaseline = o.base || 'middle'; if (o.stroke) { c.lineJoin = 'round'; c.lineWidth = o.sw || px * 0.22; c.strokeStyle = o.stroke; c.strokeText(s, x, y); } c.fillStyle = o.col || K.bone; c.fillText(s, x, y); return px; };
  U.width = function (s, px, big, w) { this.font(px, big, w); return this.c.measureText(s).width; };
  U.wrap = function (s, x, y, px, lh, max, o) { var c = this.c, ws = s.split(' '), l = '', n = 0; o = o || {}; this.font(px, o.big, o.w); for (var i = 0; i < ws.length; i++) { var t = l ? l + ' ' + ws[i] : ws[i]; if (c.measureText(t).width > max && l) { this.text(l, x, y + n * lh, px, o); n++; l = ws[i]; this.font(px, o.big, o.w); } else l = t; } this.text(l, x, y + n * lh, px, o); return n + 1; };
  U.lines = function (s, px, max, w) { var c = this.c, n = 1, l = ''; this.font(px, 0, w); s.split(' ').forEach(function (q) { var t = l ? l + ' ' + q : q; if (c.measureText(t).width > max && l) { n++; l = q; } else l = t; }); return n; };
  U.box = function (x, y, w, h, r, col, line, lw) { var c = this.c; c.beginPath(); r = Math.max(0, Math.min(r, w / 2, h / 2)); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); if (col) { c.fillStyle = col; c.fill(); } if (line) { c.strokeStyle = line; c.lineWidth = lw || 1.5; c.stroke(); } };
  U.begin = function (w, h, t) { this.w = w; this.h = h; this.t = t; this.rects = []; for (var k in this.sc) if (this.sc[k]) this.sc[k].live = false; };
  U.end = function () { this.clicks = {}; };
  U.hot = function (id) { for (var k in this.ptr) if (this.ptr[k].id === id) return true; return false; };
  // now: fires on touch-down, for things used in the middle of a fight
  U.hit = function (id, x, y, w, h, now) { var q = this.clip; if (q && (x + w < q.x || x > q.x + q.w || y + h < q.y || y > q.y + q.h)) return false; this.rects.push({ id: id, x: x, y: y, w: w, h: h, clip: q, now: now }); return !!this.clicks[id]; };
  U.ring = function (id, x, y, w, h, r) { if (this.keys && this.focus === id) this.box(x - 4, y - 4, w + 8, h + 8, r + 4, null, '#ffffff', 3); };
  U.btn = function (id, x, y, w, h, label, o) {
    o = o || {}; var on = this.hot(id) && !o.off, r = o.r == null ? 12 : o.r, d = o.flat ? 0 : 4, y1 = y + (on ? d * 0.75 : 0); if (!o.flat) this.box(x, y + d, w, h, r, 'rgba(6,2,14,.8)'); this.box(x, y1, w, h, r, o.col || K.plate2, o.line || (o.flat ? null : K.edge), 1.5);
    if (!o.flat && !o.off) { var c = this.c, g = c.createLinearGradient(0, y1, 0, y1 + h); g.addColorStop(0, 'rgba(255,255,255,.16)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); this.box(x + 1, y1 + 1, w - 2, h - 2, r - 1, g); } var px = o.px || Math.min(22, h * 0.42); if (o.off) this.c.globalAlpha = 0.5;
    if (label) this.text(label, x + w / 2, y1 + h / 2 + (o.sub ? -h * 0.14 : 1), px, { al: 'center', big: o.big, col: o.fg || K.bone, max: w - 16, w: 700 }); if (o.sub) this.text(o.sub, x + w / 2, y1 + h * 0.73, Math.max(12, px * 0.62), { al: 'center', col: o.fg || K.bone, max: w - 14, w: 600 }); this.c.globalAlpha = 1;
    this.ring(id, x, y1, w, h, r); return this.hit(id, x, y, w, h);
  };
  // Scroller, sideways or (o.v) up and down
  U.scroll = function (id, x, y, w, h, size, draw, v) {
    var s = this.sc[id] || (this.sc[id] = { o: 0, v: 0, to: null }), c = this.c, max = Math.max(0, size - (v ? h : w)); s.max = max; s.box = [x, y, w, h]; s.live = true; s.up = !!v; if (s.to != null) { s.o += (JR.clamp(s.to, 0, max) - s.o) * 0.2; if (Math.abs(s.o - JR.clamp(s.to, 0, max)) < 1) s.to = null; } else if (!s.drag) { s.o += s.v; s.v *= 0.93; if (s.o < 0) s.o *= 0.8; if (s.o > max) s.o = max + (s.o - max) * 0.8; }
    c.save(); c.beginPath(); c.rect(x - (v ? 6 : 0), y - (v ? 0 : 8), w + (v ? 12 : 0), h + (v ? 0 : 16)); c.clip(); this.clip = { x: x, y: y, w: w, h: h }; draw((v ? y : x) - s.o); this.clip = null; c.restore();
    if (max > 4) { var L = v ? h : w, tw = Math.max(30, L * L / size), p = (L - tw) * JR.clamp(s.o / max, 0, 1); if (v) { this.box(x + w + 4, y, 3, h, 1.5, K.edge); this.box(x + w + 4, y + p, 3, tw, 1.5, K.lilac); } else { this.box(x, y + h + 9, w, 3, 1.5, K.edge); this.box(x + p, y + h + 9, tw, 3, 1.5, K.lilac); } }
  };
  U.at = function (x, y) { for (var i = this.rects.length - 1; i >= 0; i--) { var r = this.rects[i], q = r.clip; if (q && (x < q.x || x > q.x + q.w || y < q.y || y > q.y + q.h)) continue; if (x >= r.x - 3 && x <= r.x + r.w + 3 && y >= r.y - 3 && y <= r.y + r.h + 3) return r; } return null; };
  U.down = function (id, x, y) { this.keys = false; var r = this.at(x, y), sc = null; for (var k in this.sc) { var b = this.sc[k] && this.sc[k].box; if (b && this.sc[k].live && x >= b[0] && x <= b[0] + b[2] && y >= b[1] - 4 && y <= b[1] + b[3] + 12) sc = this.sc[k]; } if (!r && !sc) return false; if (r && r.now) { this.clicks[r.id] = 1; this.ptr[id] = { id: r.id, x: x, y: y, sx: x, sy: y, moved: true, now: 1 }; return true; } this.ptr[id] = { id: r && r.id, x: x, y: y, sx: x, sy: y, sc: sc, o: sc && sc.o, moved: false }; if (sc) { sc.drag = true; sc.v = 0; sc.to = null; } return true; };
  U.move = function (id, x, y) { var p = this.ptr[id]; if (!p || p.now) return; if (p.sc) { if (p.sc.up) { p.sc.v = p.y - y; p.sc.o = p.o - (y - p.sy); } else { p.sc.v = p.x - x; p.sc.o = p.o - (x - p.sx); } } p.x = x; p.y = y; if (Math.abs(x - p.sx) > 9 || Math.abs(y - p.sy) > (p.sc && p.sc.up ? 9 : 30)) { p.moved = true; p.id = null; } };
  U.up = function (id, x, y) { var p = this.ptr[id]; if (!p) return null; delete this.ptr[id]; if (p.sc) p.sc.drag = false; if (p.id && !p.moved) { var r = this.at(x, y); if (r && r.id === p.id) { this.clicks[p.id] = 1; return p.id; } } return null; };
  U.wheel = function (x, y, d) { for (var k in this.sc) { var s = this.sc[k], b = s && s.box; if (b && s.live && x >= b[0] && x <= b[0] + b[2] && y >= b[1] - 10 && y <= b[1] + b[3] + 14) { s.to = null; s.v = 0; s.o = JR.clamp(s.o + d, 0, s.max); return true; } } return false; };
  U.nav = function (dx, dy) {
    this.keys = true; var cur = null, R = this.rects, i; for (i = 0; i < R.length; i++) if (R[i].id === this.focus) cur = R[i]; if (!cur) { this.focus = R.length ? (R.filter(function (r) { return /^main/.test(r.id); })[0] || R[0]).id : null; return; }
    var cx = cur.x + cur.w / 2, cy = cur.y + cur.h / 2, best = null, bs = 1e9; R.forEach(function (r) { if (r === cur) return; var ex = r.x + r.w / 2 - cx, ey = r.y + r.h / 2 - cy, al = ex * dx + ey * dy, off = Math.abs(ex * dy) + Math.abs(ey * dx); if (al < 6) return; var sc = al + off * 2.4; if (sc < bs) { bs = sc; best = r; } });
    if (best) { this.focus = best.id; if (best.clip) for (var k in this.sc) { var s = this.sc[k]; if (s && s.live && s.box[1] === best.clip.y) { if (s.up) { if (best.y < best.clip.y + 8) s.to = s.o - (best.clip.y - best.y) - 30; if (best.y + best.h > best.clip.y + best.clip.h - 8) s.to = s.o + best.y + best.h - best.clip.y - best.clip.h + 30; } else { if (best.x < best.clip.x + 10) s.to = s.o - (best.clip.x - best.x) - 40; if (best.x + best.w > best.clip.x + best.clip.w - 10) s.to = s.o + best.x + best.w - best.clip.x - best.clip.w + 40; } } } }
  };
  U.press = function () { this.keys = true; if (this.focus) this.clicks[this.focus] = 1; else this.nav(0, 1); };
  // A sign for each ink, so nobody has to tell them apart by colour
  U.sym = function (ink, x, y, r, col) {
    var c = this.c, i; c.save(); c.translate(x, y); c.scale(r, r); c.fillStyle = c.strokeStyle = col || JR.INKS[ink].col; c.lineWidth = 0.26; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath();
    if (ink === 'fire') { c.moveTo(0, -1); c.bezierCurveTo(0.2, -0.4, 0.85, -0.1, 0.7, 0.45); c.bezierCurveTo(0.6, 0.95, 0.2, 1, 0, 1); c.bezierCurveTo(-0.3, 1, -0.75, 0.85, -0.7, 0.35); c.bezierCurveTo(-0.68, 0, -0.4, -0.1, -0.35, -0.35); c.bezierCurveTo(-0.1, -0.2, -0.1, -0.6, 0, -1); c.fill(); }
    else if (ink === 'ice') { for (i = 0; i < 3; i++) { var a = i * Math.PI / 3 + Math.PI / 2; c.moveTo(Math.cos(a) * 0.92, Math.sin(a) * 0.92); c.lineTo(-Math.cos(a) * 0.92, -Math.sin(a) * 0.92); } c.stroke(); }
    else if (ink === 'acid') { c.moveTo(0, -1); c.bezierCurveTo(0.3, -0.45, 0.75, 0, 0.75, 0.35); c.arc(0, 0.3, 0.75, 0, Math.PI); c.bezierCurveTo(-0.75, 0, -0.3, -0.45, 0, -1); c.fill(); }
    else if (ink === 'hex') { for (i = 0; i <= 6; i++) { var b = i * Math.PI / 3 + Math.PI / 6; c[i ? 'lineTo' : 'moveTo'](Math.cos(b) * 0.85, Math.sin(b) * 0.85); } c.stroke(); c.beginPath(); c.arc(0, 0, 0.26, 0, 7); c.fill(); }
    else if (ink === 'gold') { c.arc(0, 0, 0.85, 0, 7); c.fill(); }
    else { c.arc(0, 0, 0.5, 0, 7); c.fill(); }
    c.restore();
  };
  // Little flask, filled to size, in one or two inks
  U.flask = function (x, y, s, j, glow) {
    var c = this.c, path = function () { c.beginPath(); c.moveTo(-0.26, -0.92); c.lineTo(-0.26, -0.5); c.bezierCurveTo(-0.26, -0.3, -0.72, -0.2, -0.72, 0.2); c.lineTo(-0.72, 0.68); c.quadraticCurveTo(-0.72, 0.95, -0.45, 0.95); c.lineTo(0.45, 0.95); c.quadraticCurveTo(0.72, 0.95, 0.72, 0.68); c.lineTo(0.72, 0.2); c.bezierCurveTo(0.72, -0.2, 0.26, -0.3, 0.26, -0.5); c.lineTo(0.26, -0.92); c.closePath(); };
    c.save(); c.translate(x, y); c.scale(s, s); path(); c.fillStyle = 'rgba(210,225,255,.13)'; c.fill(); if (j && j.size > 0) { c.save(); path(); c.clip(); var h = 1.45 * j.size, top = 0.95 - h; if (j.bands && j.bands.length) { var n = j.bands.length; j.bands.forEach(function (b, i) { c.fillStyle = JR.INKS[b].col; c.fillRect(-1, 0.95 - h * (i + 1) / n, 2, h / n + 0.02); }); } else { c.fillStyle = JR.INKS[j.ink].col; c.fillRect(-1, top, 2, h); if (j.two) { c.fillStyle = JR.INKS[j.two].col; c.beginPath(); c.moveTo(1, top); c.lineTo(1, 1); c.lineTo(-1, 1); c.closePath(); c.fill(); } } c.fillStyle = 'rgba(255,255,255,.45)'; c.fillRect(-1, top, 2, 0.06); c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(-0.55, -0.2, 0.14, 1); c.restore(); }
    path(); c.lineWidth = 0.1; c.strokeStyle = glow || 'rgba(235,240,255,.8)'; c.stroke(); if (j && j.cork) { c.fillStyle = '#c98a4a'; c.fillRect(-0.24, -1.12, 0.48, 0.3); } c.restore();
  };
  U.medal = function (x, y, r, on, n) { var c = this.c; c.beginPath(); for (var i = 0; i < 12; i++) { var a = i * Math.PI / 6, q = i % 2 ? r * 0.82 : r; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fillStyle = on ? K.gold : 'rgba(255,255,255,.1)'; c.fill(); if (on) { c.beginPath(); c.arc(x, y, r * 0.55, 0, 7); c.strokeStyle = '#8a5a08'; c.lineWidth = r * 0.14; c.stroke(); } };
  JR.UI = UI;
})();
