// The game console's Play tab. MicroPython runs in a worker in step with the clock, so you play it live.
import { hardware } from './console-checks.js?v=eed0cec7';
import { MAIN } from './console-program.js?v=eed0cec7';
import { W, H } from './console-core.js?v=eed0cec7';
const KEY = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', x: 'a', z: 'b', Enter: 'start', m: 'sound' };
export function playTab({ $, load, S, cat, pico, bench, redraw }) {
  let wasm = null, w = null, on = false, seen = 0, dog = 0, lines = [], shown = false, held = {}, last = null, ac = null, osc = null, gain = null, noisy = false, tone = 0; const b = () => S().b, cv = $('glcd'), cx = cv.getContext('2d'), box = $('gbox'), say = (x) => ($('gstat').textContent = x);
  const paint = (px) => { last = px; if (px) cx.putImageData(new ImageData(px, W, H), 0, 0); else { cx.fillStyle = '#05070a'; cx.fillRect(0, 0, W, H); } bench?.lcd(px); };
  // sound
  const hum = () => { if (!ac) return; const go = noisy && on && shown && !document.hidden && tone; if (go) osc.frequency.setValueAtTime(tone, ac.currentTime); gain.gain.setTargetAtTime(go ? 0.06 : 0, ac.currentTime, 0.004); };
  $('gsnd').onclick = async () => { noisy = !noisy; $('gsnd').textContent = noisy ? 'Turn its sound off' : 'Turn its sound on'; $('gsnd').setAttribute('aria-pressed', noisy); try { if (noisy && !ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); osc = ac.createOscillator(); osc.type = 'square'; gain = ac.createGain(); gain.gain.value = 0; osc.connect(gain).connect(ac.destination); osc.start(); } await ac?.resume?.(); } catch { noisy = false; } hum(); };
  // buttons: fingers, mouse and keyboard all end up here
  const from = {}, set = (k, d, who) => { const s = (from[k] ??= new Set()); d ? s.add(who) : s.delete(who); const now = s.size > 0; if (!!held[k] === now) return; held[k] = now; w?.postMessage({ k, d: now ? 1 : 0 }); document.querySelector(`[data-g="${k}"]`).classList.toggle('down', now); bench?.press(k, now); };
  const free = () => { for (const k in from) { from[k].clear(); set(k, 0, ''); } }, pad = $('gpad'), at = (e) => document.elementFromPoint(e.clientX, e.clientY)?.closest?.('[data-g]')?.dataset.g, touch = {};
  pad.onpointerdown = (e) => { const k = at(e); if (!k || !on) return; e.preventDefault(); touch[e.pointerId] = k; set(k, 1, e.pointerId); try { pad.setPointerCapture(e.pointerId); } catch {} };
  pad.onpointermove = (e) => { const o = touch[e.pointerId]; if (!o) return; const k = at(e); if (k && k !== o) { set(o, 0, e.pointerId); set(k, 1, e.pointerId); touch[e.pointerId] = k; } };
  pad.onpointerup = pad.onpointercancel = pad.onlostpointercapture = (e) => { const k = touch[e.pointerId]; if (k) { delete touch[e.pointerId]; set(k, 0, e.pointerId); } }; pad.oncontextmenu = (e) => e.preventDefault();
  const typing = (e) => /^(TEXTAREA|SELECT|INPUT)$/.test(e.target.tagName), keyOf = (e) => { const g = e.target.closest?.('[data-g]'); if (g && (e.key === ' ' || e.key === 'Enter')) return g.dataset.g; if (e.target.closest?.('button,a') && e.key === 'Enter') return null; return KEY[e.key] || KEY[e.key.toLowerCase()]; };
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && box.classList.contains('big')) return big(false); if (!on || !shown || typing(e) || e.metaKey || e.ctrlKey || e.altKey) return; const k = keyOf(e); if (!k) return; e.preventDefault(); if (!e.repeat) set(k, 1, 'key ' + e.key.toLowerCase()); });
  addEventListener('keyup', (e) => { for (const k in from) if (from[k].has('key ' + e.key.toLowerCase())) set(k, 0, 'key ' + e.key.toLowerCase()); }); addEventListener('blur', free);
  const big = (x) => { box.classList.toggle('big', x); document.documentElement.style.overflow = x ? 'hidden' : ''; $('gbig').textContent = x ? 'Close' : 'Play it big'; if (!x) $('gbig').focus({ preventScroll: true }); }; $('gbig').onclick = () => { const x = !box.classList.contains('big'); big(x); if (x && !on) $('gon').click(); };
  const enable = () => { pad.querySelectorAll('button').forEach((x) => (x.disabled = !on)); $('gon').textContent = on ? 'Switch off' : 'Switch it on'; $('gon').classList.toggle('k', !on); };
  const kill = () => { clearInterval(dog); w?.terminate(); w = null; tone = 0; hum(); }, halt = (x) => { if (on && x) big(false); on = false; free(); kill(); enable(); say(x); };
  const clear = (x) => { halt(x || ''); lines = []; paint(null); $('glog').textContent = 'Not started.'; };
  const hold = () => { const h = !shown || document.hidden; if (h) free(); if (w) { seen = performance.now(); w.postMessage({ hold: h }); } hum(); }; document.addEventListener('visibilitychange', hold);
  const print = (t) => { if (lines.length > 300) lines.shift(); lines.push(t); $('glog').textContent = lines.join('\n'); $('glog').scrollTop = 1e6; };
  $('gon').onclick = async () => {
    if (on) { big(false); return clear('Off.'); } if (matchMedia('(max-width:899px)').matches) big(true); clear(); const h = hardware(b(), cat, pico); if (!h.brain || !h.hw.brain) return big(false), say(h.brain ? 'The Pico never gets safe power, so nothing runs. The Check tab says why.' : 'Add a Pico first.'); if (h.hw.screen && h.hw.screen.drv !== 'ST7789') return big(false), say('This program draws for the 1.69 inch screen. Swap the screen to play it.'); $('gon').disabled = true;
    try {
      if (!wasm) { say('Loading MicroPython, 0.3 MB…'); const [f] = await load('micropython.json'); wasm = new Uint8Array(await new Response(new Blob([Uint8Array.from(atob(f.gz), (x) => x.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); }
      const me = (w = new Worker('console-worker.js?v=eed0cec7')); on = true; seen = performance.now(); let up = false, lit = false; say('Starting…'); enable();
      dog = setInterval(() => { if (w !== me || document.hidden) return; if (performance.now() - seen > (up ? 6000 : 20000)) return halt('The program got stuck in a loop with no waiting in it. Its main loop needs a time.sleep_ms, outside any function.'); me.postMessage({ ping: 1 }); }, 1000);
      me.onerror = (e) => w === me && halt('The simulator stopped: ' + (e.message || 'it couldn’t start in this browser'));
      me.onmessage = ({ data: m }) => {
        if (w !== me) return; seen = performance.now(); if (m.fail) return halt('The simulator stopped: ' + m.fail.split('\n')[0]); if (m.px) { paint(m.px); if (m.lit && !lit) { lit = true; say('On. Up and Down choose a game, A starts it.'); } } if ('tone' in m) { tone = m.tone; hum(); } if (m.line) print(`${m.line[0].toFixed(2).padStart(6)}  ${m.line[1]}`);
        if (m.up) { up = true; if (!shown) hold(); setTimeout(() => { if (w === me && on && !lit) say('It’s running, but the screen is dark. The Check tab says why.'); }, 1500); }
        if (m.done) { if (m.done === 'finished') return halt('The program ended by itself.'); print('\n' + m.err); const ls = m.err.trim().split('\n'), line = [...m.err.matchAll(/main\.py", line (\d+)/g)].pop()?.[1]; halt(`The program stopped${line ? ' on line ' + line : ''}: ${ls.at(-1)}`); }
      };
      me.postMessage({ wasm, hw: h.hw, code: b().code ?? MAIN });
    } catch (e) { halt('The simulator couldn’t start: ' + e.message.split('\n')[0]); } $('gon').disabled = false;
  };
  // the program
  let later; const C = $('gcode'); C.oninput = () => { b().code = C.value; clearTimeout(later); later = setTimeout(() => { if (on) clear('The program changed. Switch it on again.'); redraw(1); }, 350); }; C.onkeydown = (e) => { if (e.key === 'Tab' && !e.shiftKey && !e.altKey && !matchMedia('(pointer:coarse)').matches) { const a = C.selectionStart; e.preventDefault(); C.setRangeText('    ', a, C.selectionEnd, 'end'); C.oninput(); } if (e.key === 'Escape') C.blur(); };
  $('greset').onclick = () => { b().code = C.value = MAIN; clear('The original program is back.'); redraw(1); }; $('gcopy').onclick = () => navigator.clipboard?.writeText(C.value).then(() => { $('gcopy').textContent = 'Copied'; setTimeout(() => ($('gcopy').textContent = 'Copy'), 1500); }, () => { C.focus(); C.select(); }) ?? C.select();
  enable(); paint(null);
  return { clear, get on() { return on || !!last; }, show() { if (document.activeElement !== C) C.value = b().code ?? MAIN; if (!shown) { shown = true; hold(); } }, hide() { if (!shown) return; shown = false; big(false); hold(); }, get state() { return { on, held, tone, last, lines }; } };
}
