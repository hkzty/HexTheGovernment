// Page glue: sizes, pointers, keys, the animation loop.
(function () {
  'use strict';
  var HS = window.HS, G = HS.G, $ = function (i) { return document.getElementById(i); }, gl = $('gl'), hud = $('hud'), boot = $('boot'), msg = $('msg'), stage = $('stage'), last = 0, lost = false;
  function fail(t) { boot.hidden = false; msg.textContent = t; }
  if (!window.THREE) return fail('The 3D library did not load. Check the connection and reload.');
  var f = document.fonts, fonts = f && f.load ? Promise.race([Promise.all([f.load('40px "New Rocker"'), f.load('600 18px "Barlow Condensed"'), f.load('700 18px "Barlow Condensed"'), f.load('italic 700 18px "Barlow Condensed"')]), new Promise(function (r) { setTimeout(r, 2500); })]).catch(function () { }) : Promise.resolve();
  fonts.then(function () { setTimeout(start, 40); });
  function size() { try { var c = getComputedStyle($('safe')); G.safe = [c.paddingTop, c.paddingRight, c.paddingBottom, c.paddingLeft].map(function (v) { return parseFloat(v) || 0; }); } catch (e) { } G.resize(Math.max(200, stage.clientWidth), Math.max(200, stage.clientHeight), window.devicePixelRatio || 1); }
  function start() {
    var out = stage.getAttribute('data-exit'), small = Math.min(screen.width || 999, screen.height || 999) < 600, coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches; G.touch = !!coarse; if (out) G.exit = function () { window.location.href = out; };
    try { G.init(gl, hud, { lite: small || coarse }); } catch (e) { console.error(e); return fail('This browser could not start 3D graphics.'); }
    size(); addEventListener('resize', size); if (window.ResizeObserver) new ResizeObserver(size).observe(stage); boot.hidden = true; try { hud.focus({ preventScroll: true }); } catch (x) { }
    if (navigator.vibrate) G.haptic = function (ms) { try { navigator.vibrate(ms); } catch (e) { } };
    var pos = function (e) { var r = hud.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    hud.addEventListener('pointerdown', function (e) { e.preventDefault(); hud.focus({ preventScroll: true }); try { hud.setPointerCapture(e.pointerId); } catch (x) { } var p = pos(e); G.onDown(e.pointerId, p[0], p[1], e.pointerType); });
    hud.addEventListener('pointermove', function (e) { var p = pos(e); G.onMove(e.pointerId, p[0], p[1]); });
    var up = function (e) { var p = pos(e); G.onUp(e.pointerId, p[0], p[1]); G.audio.wake(); }; hud.addEventListener('pointerup', up); hud.addEventListener('pointercancel', up);
    // iOS: these are what actually stop page scroll, zoom and the text loupe
    ['touchstart', 'touchmove', 'touchend', 'gesturestart', 'dblclick', 'contextmenu'].forEach(function (k) { document.addEventListener(k, function (e) { if (e.cancelable) e.preventDefault(); }, { passive: false }); });
    hud.addEventListener('wheel', function (e) { var p = pos(e); if (G.ui.wheel(p[0], p[1], Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY)) e.preventDefault(); }, { passive: false });
    addEventListener('keydown', function (e) { if (!e.metaKey && !e.ctrlKey && !(e.repeat && G.playing())) G.onKey(e, true); }); addEventListener('keyup', function (e) { G.onKey(e, false); });
    var away = function () { G.keys = {}; G.pads = {}; G.ptr = {}; }; addEventListener('blur', away);
    document.addEventListener('visibilitychange', function () { if (document.hidden) { away(); G.pause(); G.save(); if (G.audio.ctx && G.audio.ctx.suspend) G.audio.ctx.suspend(); } else if (G.audio.ctx) G.audio.wake(); last = 0; });
    gl.addEventListener('webglcontextlost', function (e) { e.preventDefault(); lost = true; G.save(); fail('The graphics were reset. Reload to carry on, your cars are saved.'); });
    (function loop(now) { requestAnimationFrame(loop); if (lost || document.hidden) return; if (!last) last = now; var ms = now - last; if (ms < 3) return; last = now; try { G.frame(ms / 1000); } catch (e) { lost = true; console.error(e); return fail('Something broke: ' + e.message); } if (ms < 200) G.tune(ms); })(performance.now());
  }
})();
