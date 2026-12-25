// Page glue: sizes, pointers, keys, the animation loop.
(function () {
  var JR = window.JR, G = JR.G0, $ = function (i) { return document.getElementById(i); }, gl = $('gl'), hud = $('hud'), boot = $('boot'), msg = $('msg'), stage = $('stage'), site = $('site'); // site: links that a host page shows over the title screen
  function fail(t) { boot.hidden = false; msg.textContent = t; }
  if (!window.THREE) return fail('The 3D library did not load. Check the connection and reload.');
  var ff = document.fonts && document.fonts.load ? Promise.race([Promise.all(['40px "New Rocker"', '500 18px "IBM Plex Sans Condensed"', '600 18px "IBM Plex Sans Condensed"', '700 18px "IBM Plex Sans Condensed"', '700 40px "IBM Plex Mono"'].map(function (f) { return document.fonts.load(f); })), new Promise(function (r) { setTimeout(r, 2500); })]).catch(function () { }) : Promise.resolve();
  ff.then(function () { setTimeout(start, 30); });
  function size() { G.resize(Math.max(200, stage.clientWidth), Math.max(200, stage.clientHeight), window.devicePixelRatio || 1); }
  function start() {
    var small = Math.min(screen.width || 999, screen.height || 999) < 600, still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    try { G.w = stage.clientWidth || 390; G.h = stage.clientHeight || 700; G.init(gl, hud, { lite: small, still: still }); size(); } catch (e) { console.error(e); return fail('This browser could not start 3D graphics.'); }
    addEventListener('resize', size); if (window.ResizeObserver) new ResizeObserver(size).observe(stage); boot.hidden = true; try { hud.focus({ preventScroll: true }); } catch (x) { }
    var pos = function (e) { var r = hud.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    hud.addEventListener('pointerdown', function (e) { e.preventDefault(); hud.focus({ preventScroll: true }); try { hud.setPointerCapture(e.pointerId); } catch (x) { } var p = pos(e); G.onDown(e.pointerId, p[0], p[1], e.pointerType, e.button); });
    hud.addEventListener('pointermove', function (e) { var p = pos(e); G.onMove(e.pointerId, p[0], p[1], e.pointerType); });
    var up = function (e) { var p = pos(e); G.onUp(e.pointerId, p[0], p[1]); G.audio.wake(); }; hud.addEventListener('pointerup', up); hud.addEventListener('pointercancel', function (e) { delete G.ptr[e.pointerId]; delete G.ui.ptr[e.pointerId]; });
    // iOS: these are what actually stop page scroll, zoom and the text loupe
    ['touchstart', 'touchmove', 'touchend', 'gesturestart', 'dblclick', 'contextmenu'].forEach(function (k) { document.addEventListener(k, function (e) { if (e.target && e.target.closest && e.target.closest('a')) return; if (e.cancelable) e.preventDefault(); }, { passive: false }); });
    hud.addEventListener('wheel', function (e) { var p = pos(e), d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; if (G.state === 'play') { var n = performance.now(); if (n - (G.whl || 0) > 90 && Math.abs(d) > 3) { G.whl = n; G.cycle(d > 0 ? 1 : -1); } } else G.ui.wheel(p[0], p[1], d); e.preventDefault(); }, { passive: false });
    addEventListener('keydown', function (e) { if (e.target && e.target.closest && e.target.closest('a') && e.key !== 'Escape') return; G.onKey(e, true); }); addEventListener('keyup', function (e) { G.onKey(e, false); });
    var last = 0, lost = false; addEventListener('blur', function () { G.keys = {}; G.ptr = {}; }); document.addEventListener('visibilitychange', function () { if (document.hidden) { G.pause(); if (G.audio.ctx && G.audio.ctx.suspend) G.audio.ctx.suspend(); } else if (G.audio.ctx) G.audio.wake(); last = 0; });
    gl.addEventListener('webglcontextlost', function (e) { e.preventDefault(); lost = true; fail('The graphics were reset. Reload to carry on. Your place is saved.'); });
    (function loop(now) { requestAnimationFrame(loop); if (lost || document.hidden) return; if (!last) last = now; var ms = now - last; if (ms < 3) return; last = now; try { G.frame(ms / 1000); if (site && site.hidden !== (G.state !== 'home')) site.hidden = G.state !== 'home'; } catch (e) { lost = true; console.error(e); return fail('Something broke: ' + e.message); } if (ms < 200) G.tune(ms); })(performance.now());
  }
})();
