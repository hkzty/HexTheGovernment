// The pocket tool's Try it tab. Python can't be interrupted from outside while it runs, so each press
// is added to a list and the whole session is worked out again from the start. The past comes out the same.
import { REMOTES, TAGS, POINTS, REACH } from './pocket-core.js?v=c7267020';
import { hardware } from './pocket-checks.js?v=c7267020';
import { MAIN } from './pocket-program.js?v=c7267020';
const LONG = 150, AFTER = { ir: 1, key: 0.8, tag: 1.2, probe: 2.4 };
export function tryTab({ $, esc, load, S, cat, pico, bench, redraw, drawOled }) {
  let wasm = null, W = null, dog = 0, on = false, busy = false, ev = [], frames = [], out = [], end = 0, H = 0, t = 0, last = 0, ran = null, shown = null, tag = null, probe = null, raf = 0; const b = () => S().b;
  const say = (x) => ($('tstat').textContent = x), keys = () => document.querySelectorAll('#tpad button, #tpad input, #tpad select');
  $('tremote').innerHTML = Object.entries(REMOTES).map(([k, r]) => `<option value="${k}">${esc(r.name)} remote</option>`).join('');
  const pads = () => ($('tkeys').innerHTML = Object.keys(REMOTES[$('tremote').value].k).map((n) => `<button data-ir="${esc(n)}">${esc(n)}</button>`).join('')); $('tremote').onchange = () => { pads(); enable(); }; pads();
  $('ttags').innerHTML = Object.entries(TAGS).map(([k, v]) => `<button data-tag="${k}" aria-pressed="false">${esc(v.name)}</button>`).join(''); $('tpts').innerHTML = Object.entries(POINTS).map(([k, v]) => `<button data-pt="${k}" aria-pressed="false" aria-label="${esc(v.name)}, ${esc(v.say)}">${esc(v.name)}</button>`).join('');
  const enable = () => { keys().forEach((x) => (x.disabled = !on)); $('ton').textContent = on ? 'Switch off' : 'Switch it on'; document.querySelectorAll('[data-tag]').forEach((x) => x.setAttribute('aria-pressed', x.dataset.tag === tag)); document.querySelectorAll('[data-pt]').forEach((x) => x.setAttribute('aria-pressed', x.dataset.pt === probe)); $('tfar').textContent = $('tdist').value + ' mm away'; };
  const paint = (f) => { if (f === shown) return; shown = f; const o = f ? { on: f.on, inv: f.inv, ram: f.ram } : null; drawOled($('toled'), o); bench?.oled(o); };
  const frame = () => { let lo = 0, hi = frames.length; while (lo < hi) { const m = (lo + hi) >> 1; frames[m].t <= t ? (lo = m + 1) : (hi = m); } paint(frames[lo - 1] || null); const p = out.filter(([a]) => a <= t).map(([a, l]) => `${a.toFixed(2).padStart(6)}  ${l}`).join('\n') + (ran === 'error' && t >= end - 0.02 ? '\n\n' + err : ''); if ($('tlog').textContent !== p) { $('tlog').textContent = p || 'Nothing yet.'; $('tlog').scrollTop = 1e6; } };
  let err = '';
  const loop = (now) => { raf = 0; if (!on || busy) return; t = Math.min(end, t + Math.max(0, Math.min(100, now - last)) / 1000); last = now; frame(); if (t >= end) rest(); else raf = requestAnimationFrame(loop); };
  const rest = () => { if (ran === 'error') { const ls = err.trim().split('\n'), line = [...err.matchAll(/main\.py", line (\d+)/g)].pop()?.[1]; return halt(`The program stopped${line ? ' on line ' + line : ''}: ${ls.at(-1)}`); } if (ran === 'hurt') return halt(hurt); if (ran === 'finished') return halt('The program ended by itself. What it prints says why.'); const moving = frames.length && end - frames.at(-1).t < 0.4 && frames.at(-1).t > (ev.at(-1)?.t ?? 0) + 0.4; if (moving && end - (ev.at(-1)?.t ?? 0) < 12 && end < LONG) { H = end + 3; return work(); } say('Waiting for you. Time stops until you press something.'); };
  let hurt = ''; const halt = (x) => { on = false; kill(); enable(); say(x); };
  const kill = () => { clearTimeout(dog); W?.terminate(); W = null; busy = false; };
  const work = () => {
    kill(); busy = true; const w = (W = new Worker('pocket-worker.js?v=c7267020')), hw = hardware(b(), cat, pico).hw; dog = setTimeout(() => W === w && halt('The program got stuck in a loop with no waiting in it. Add a time.sleep.'), 15000);
    w.onerror = (e) => W === w && halt('The simulator stopped: ' + (e.message || 'it couldn’t start in this browser'));
    w.onmessage = ({ data: m }) => { if (W !== w) return; if (m.fail) return halt('The simulator stopped: ' + m.fail.split('\n')[0]); if (!m.done) return; kill(); frames = m.frames; out = m.out; end = m.t; ran = m.done; err = m.err || ''; shown = null; if (m.hurt) hurt = `${POINTS[probe]?.name || 'That'} put ${m.hurt.toFixed(1)} V on the Pico’s pin and killed it. The Check tab shows the missing resistor.`; say(t < 0.6 ? 'Starting…' : 'Running.'); last = performance.now(); if (!raf) raf = requestAnimationFrame(loop); };
    w.postMessage({ wasm, hw, events: ev, code: b().code ?? MAIN, limit: H });
  };
  const act = (e) => { if (!on) return; if (t > LONG) return halt('That was a long session. Switch it on again to start fresh.'); e.t = Math.max(t, ev.at(-1)?.t ?? 0) + 0.03; if (e.k === 'key') e.t = Math.max(e.t, (ev.filter((x) => x.k === 'key').at(-1)?.t ?? -1) + 0.25); ev.push(e); H = e.t + AFTER[e.k]; say('Running.'); work(); };
  const clear = (x) => { on = false; kill(); ev = []; frames = []; out = []; t = end = 0; ran = null; tag = probe = null; bench?.hover(null); shown = undefined; paint(null); $('tlog').textContent = 'Not started.'; enable(); say(x || ''); };
  $('ton').onclick = async () => {
    if (on) return clear('Off.'); clear(); const h = hardware(b(), cat, pico); if (!h.hw.brain) return say(h.brain ? 'The Pico never gets safe power, so nothing runs. The Check tab says why.' : 'Add a Pico first.'); $('ton').disabled = true;
    try { if (!wasm) { say('Loading MicroPython, 0.3 MB…'); const [f] = await load('micropython.json'); wasm = new Uint8Array(await new Response(new Blob([Uint8Array.from(atob(f.gz), (x) => x.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); } on = true; H = (b().code ?? MAIN) === MAIN ? 0.8 : 3; say('Starting…'); enable(); work(); } catch (e) { halt('The simulator couldn’t start: ' + e.message.split('\n')[0]); } $('ton').disabled = false;
  };
  $('tpad').onclick = (e) => { const x = e.target.closest('button'); if (!x || !on) return; const d = x.dataset; if (d.key) act({ k: 'key', b: d.key }); if (d.ir) { const r = $('tremote').value; bench?.flash(); act({ k: 'ir', r, c: REMOTES[r].k[d.ir] }); } if (d.tag) { tag = tag === d.tag ? null : d.tag; put(); } if (d.pt) { probe = probe === d.pt ? null : d.pt; act({ k: 'probe', p: probe }); enable(); } };
  const put = () => { const d = +$('tdist').value; bench?.hover(tag, d); act({ k: 'tag', id: tag, d }); enable(); }; $('tdist').oninput = () => { $('tfar').textContent = $('tdist').value + ' mm away'; bench?.hover(tag, +$('tdist').value); }; $('tdist').onchange = () => { if (tag) put(); };
  $('treach').textContent = REACH;
  // the program
  let later; const C = $('tcode'); C.oninput = () => { b().code = C.value; clearTimeout(later); later = setTimeout(() => { if (on) clear('The program changed. Switch it on again.'); redraw(1); }, 350); }; C.onkeydown = (e) => { if (e.key === 'Tab' && !e.shiftKey && !e.altKey && !matchMedia('(pointer:coarse)').matches) { const a = C.selectionStart; e.preventDefault(); C.setRangeText('    ', a, C.selectionEnd, 'end'); C.oninput(); } if (e.key === 'Escape') C.blur(); };
  $('treset').onclick = () => { b().code = C.value = MAIN; clear('The original program is back.'); redraw(1); }; $('tcopy').onclick = () => navigator.clipboard?.writeText(C.value).then(() => { $('tcopy').textContent = 'Copied'; setTimeout(() => ($('tcopy').textContent = 'Copy'), 1500); }, () => { C.focus(); C.select(); }) ?? C.select();
  enable();
  return { clear, get on() { return on || frames.length > 0; }, show() { if (document.activeElement !== C) C.value = b().code ?? MAIN; shown = undefined; frame(); }, get state() { return { on, busy, t, end, ev, frames, ran, out }; } };
}
