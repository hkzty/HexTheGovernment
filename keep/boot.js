// Page glue: sizes, pointers, keys, the animation loop.
(function () {
  var HK = window.HK, G = HK.G, gl = document.getElementById('gl'), hud = document.getElementById('hud'), boot = document.getElementById('boot'), msg = document.getElementById('msg'), stage = document.getElementById('stage');
  function fail(t) { boot.hidden = false; msg.textContent = t; }
  if (!window.THREE) return fail('The 3D library did not load. Check the connection and reload.');
  var fonts = document.fonts && document.fonts.load ? Promise.race([Promise.all([document.fonts.load('40px "New Rocker"'), document.fonts.load('500 18px "Grenze"'), document.fonts.load('700 18px "Grenze"')]), new Promise(function (r) { setTimeout(r, 2500); })]).catch(function () { }) : Promise.resolve();
  fonts.then(function () { setTimeout(start, 30); });
  function size() { G.resize(Math.max(200, stage.clientWidth), Math.max(200, stage.clientHeight), window.devicePixelRatio || 1); }
  function start() {
    var small = Math.min(screen.width || 999, screen.height || 999) < 600; try { G.w = 800; G.h = 600; G.init(gl, hud, { lite: small }); size(); var out = stage.getAttribute && stage.getAttribute('data-exit'); if (out) G.exit = function () { location.href = out; }; } catch (e) { console.error(e); return fail('This browser could not start 3D graphics.'); }
    addEventListener('resize', size); if (window.ResizeObserver) new ResizeObserver(size).observe(stage); boot.hidden = true; try { hud.focus({ preventScroll: true }); } catch (x) { }
    var pos = function (e) { var r = hud.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    hud.addEventListener('pointerdown', function (e) { e.preventDefault(); hud.focus({ preventScroll: true }); try { hud.setPointerCapture(e.pointerId); } catch (x) { } var p = pos(e); G.onDown(e.pointerId, p[0], p[1], e.pointerType, e.button); });
    hud.addEventListener('pointermove', function (e) { var p = pos(e); G.onMove(e.pointerId, p[0], p[1]); });
    hud.addEventListener('pointerup', function (e) { var p = pos(e); G.onUp(e.pointerId, p[0], p[1]); G.audio.wake(); }); hud.addEventListener('pointercancel', function (e) { G.onUp(e.pointerId, -99, -99, true); });
    // iOS: these are what actually stop page scroll, zoom and the text loupe
    ['touchstart', 'touchmove', 'touchend', 'gesturestart', 'dblclick', 'contextmenu'].forEach(function (k) { stage.addEventListener(k, function (e) { if (e.cancelable) e.preventDefault(); }, { passive: false }); });
    hud.addEventListener('wheel', function (e) { var p = pos(e); if (G.wheel(p[0], p[1], e.deltaY)) e.preventDefault(); }, { passive: false }); addEventListener('keydown', function (e) { G.onKey(e, true); }); addEventListener('keyup', function (e) { G.onKey(e, false); });
    document.addEventListener('visibilitychange', function () { if (document.hidden) { G.pause(); if (G.audio.ctx && G.audio.ctx.suspend) G.audio.ctx.suspend(); } else if (G.audio.ctx) G.audio.wake(); last = 0; });
    var lost = false; gl.addEventListener('webglcontextlost', function (e) { e.preventDefault(); lost = true; fail('The graphics were reset. Reload to carry on, your run is saved.'); });
    var last = 0; (function loop(now) { requestAnimationFrame(loop); if (lost || document.hidden) return; if (!last) last = now; var ms = now - last; if (ms < 3 && last) return; last = now; try { G.frame(ms / 1000); } catch (e) { lost = true; console.error(e); return fail('Something broke: ' + e.message); } if (ms > 0 && ms < 200) G.tune(ms); })(performance.now());
  }
})();
