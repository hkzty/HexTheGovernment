import { Bench } from './view3d.js?v=b6a537e4';
import { run, wiring, pinsOf, fmtH, LIMIT_EIRP } from './checks.js?v=b6a537e4';
import { PRESETS, ROBOT_WIRES, POCKET_WIRES } from './builds.js?v=b6a537e4';
import { driveTab } from './drive.js?v=b6a537e4';
import { pinsIn } from './robot-checks.js?v=b6a537e4';
import { tryTab } from './try.js?v=b6a537e4';
import { pinsIn as pocketPins } from './pocket-checks.js?v=b6a537e4';
import * as Mesh from './mesh.js?v=b6a537e4';
import { LATER } from './later.js?v=b6a537e4';
{
  const $ = (i) => document.getElementById(i), esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`), cl = (x) => JSON.parse(JSON.stringify(x)), money = (n) => '$' + n.toFixed(2);
  const load = async (f) => (await fetch('data/' + f + '?v=b6a537e4')).json();
  const TABS = [['parts', 'Parts'], ['wire', 'Wiring'], ['check', 'Check'], ['run', 'Run'], ['mesh', 'Mesh'], ['drive', 'Drive'], ['try', 'Try it'], ['order', 'Order'], ['next', 'Next']];
  const KIND = { brain: 'Processor', radio: 'Radio', screen: 'Screen', button: 'Button', gps: 'GPS', sensor: 'Sensor', battery: 'Battery', antenna: 'Antenna', lead: 'Antenna lead', box: 'Box', wire: 'Wires', cable: 'Cable', ready: 'Ready-made node', chassis: 'Base and motors', driver: 'Motor driver', sonar: 'Distance sensor', regulator: 'Regulator', breadboard: 'Breadboard', nfc: 'Tag reader', ir: 'Infrared receiver', keys: 'Buttons', divider: 'Resistors', probe: 'Probe leads', tag: 'NFC sticker', cells: 'Batteries' };
  const NODES = [{ x: 0, y: 0.1, pl: 'street' }, { x: 0.9, y: -0.15, pl: 'street' }, { x: 1.8, y: 0.15, pl: 'street' }];
  const start = async (snap) => {
    const [list, pico, rules] = await Promise.all([load('parts.json'), load('picopins.json'), load('rules.json')]), cat = Object.fromEntries(list.map((p) => [p.id, p]));
    let S = { b: cl(PRESETS.node), preset: 'node', qty: 1, nodes: cl(NODES), pick: {}, open: null }; const undo = [];
    try { const o = snap; if (o?.b?.parts?.every((p) => cat[p.id])) S = { ...S, ...o }; } catch {}
    const save = () => { const c = cl(S); window.claude?.hot?.snapshot(() => c); };
    let bench = null, R = null; try { bench = new Bench($('cv'), pico, cat); } catch (e) { console.warn(e); $('no3d').hidden = false; $('views').hidden = $('cam').hidden = true; }
    const nm = (u) => { const p = S.b.parts.find((x) => x.uid === u); return p ? cat[p.id].name : u; }, pn = (n) => n.replace(/#\d+$/, ''), c = (p) => cat[p.id];
    const change = (f) => { undo.push(cl(S.b)); if (undo.length > 40) undo.shift(); f(S.b); S.b.wires = S.b.wires.filter(([a, , z]) => S.b.parts.some((p) => p.uid === a) && S.b.parts.some((p) => p.uid === z)); draw(); };
    const tip = (t) => ($('tip').innerHTML = t ? `<span>${esc(t)}</span>` : '');

    const kindOf = () => S.b.type || 'node', tabs = () => TABS.filter(([k]) => !{ node: ['drive', 'try'], robot: ['run', 'mesh', 'try'], pocket: ['run', 'mesh', 'drive'] }[kindOf()].includes(k)); let D = null, Y = null, was = 'bench', forced = null;

    // ---------- tabs
    const show = () => { const t = tabs().find(([k]) => '#' + k === location.hash)?.[0] || 'parts'; document.querySelectorAll('[data-t]').forEach((x) => (x.hidden = x.dataset.t !== kindOf())); for (const [k] of TABS) $('p-' + k).hidden = k !== t; document.querySelectorAll('#nav a').forEach((a) => (a.getAttribute('href') === '#' + t ? (a.setAttribute('aria-current', 'page'), a.scrollIntoView({ block: 'nearest', inline: 'center' })) : a.removeAttribute('aria-current'))); if (t === 'mesh') map(); if (bench) { const want = { drive: 'drive', try: 'box' }[t] || null; if (want !== forced) { if (!forced) was = bench.mode; bench.mode = want || was; forced = want; $('views').hidden = !!want; bench.set(S.b, R?.num.fit); bench.view(want === 'box' ? 'use' : 'front'); if (t !== 'try') bench.hover(null); } } if (t === 'drive') D?.show(); if (t === 'try') Y?.show(); if (t !== 'wire') { pick = null; bench?.select(null); } tip(t === 'wire' ? 'Tap a pin to start a wire' : ''); };
    const nav = () => { const n = R.list.filter((x) => x.level === 'bad').length; $('nav').innerHTML = tabs().map(([k, l]) => `<a href="#${k}">${l}${k === 'check' ? `<b class="${n ? '' : 'g'}">${n || '✓'}</b>` : ''}</a>`).join(''); };
    addEventListener('hashchange', () => { show(); $('p-parts').parentElement.scrollTop = 0; });

    // ---------- parts
    const facts = (q) => `<dl>${q.facts.map(([k, v, u, l]) => `<dt>${esc(k)}</dt><dd>${esc(v)}${u ? ` <a href="${esc(u)}" target="_blank" rel="noopener">${l === 'maker' ? 'maker' : l === 'seller' ? 'shop' : 'source'}</a>` : ''}</dd>`).join('')}</dl>`;
    const price = (q) => (q.offers.length ? money(q.offers[Math.min(S.pick[q.id] || 0, q.offers.length - 1)].price * (q.need || 1)) : q.inbox ? 'in the radio’s box' : 'not sold here');
    const parts = () => {
      $('mine').innerHTML = S.b.parts.map((p) => `<li class="row" id="r-${p.uid}"><strong>${esc(c(p).name)}</strong><button class="t" data-del="${p.uid}" aria-label="Remove ${esc(c(p).name)}">Remove</button><details data-u="${p.uid}" ${S.open === p.uid ? 'open' : ''}><summary>${KIND[c(p).kind]}, ${price(c(p))}</summary>${facts(c(p))}</details></li>`).join('') || '<li class="s">Nothing yet. Add a processor and a radio, or start from a build at the top.</li>';
      $('cat').innerHTML = list.filter((q) => (!q.for || q.for === kindOf() || q.also?.includes(kindOf())) && !S.b.parts.some((p) => p.id === q.id)).map((q) => `<li class="row"><strong>${esc(q.name)}</strong><button data-add="${q.id}" aria-label="Add ${esc(q.name)}">Add</button><span class="s">${KIND[q.kind]}, ${price(q)}. ${q.mm[2] > 5 && q.mm[0] < 300 ? q.mm.slice(0, 3).join(' × ') + ' mm.' : ''} ${esc(q.tag || '')}</span></li>`).join('');
    };
    const UID = { radio: 'lora', antenna: 'ant', battery: 'bat', box: 'box', chassis: 'kit', driver: 'drv', sonar: 'eyes', regulator: 'reg', nfc: 'nfc', ir: 'ir', keys: 'keys', divider: 'div', probe: 'clip', tag: 'tag', cells: 'cells' };
    document.addEventListener('click', (e) => {
      const d = e.target.closest('[data-add],[data-del],[data-dw],[data-hot],[data-fixtx]'); if (!d) return; const { add, del, dw, hot } = d.dataset;
      if (add) change((b) => { const q = cat[add], one = ['brain', 'radio', 'antenna', 'battery', 'box', 'ready', 'screen', 'button', 'gps', 'lead', 'chassis', 'driver', 'sonar', 'regulator', 'breadboard', 'nfc', 'ir', 'keys', 'divider', 'probe', 'tag', 'cells'].includes(q.kind), old = one && b.parts.find((p) => c(p).kind === q.kind); if (old) old.id = add; else b.parts.push({ uid: UID[q.kind] || add, id: add }); if (q.stack) b.stack = true; if (q.pins && ['screen', 'button', 'gps', 'sensor', 'driver', 'sonar', 'regulator', 'chassis', 'nfc', 'ir', 'keys', 'divider', 'probe'].includes(q.kind) && !b.wires.some((w) => w[0] === (UID[q.kind] || add) || w[2] === (UID[q.kind] || add))) tip(`Added. Now wire the ${KIND[q.kind].toLowerCase()} on the Wiring tab.`); });
      if (del) change((b) => { b.parts = b.parts.filter((p) => p.uid !== del); });
      if (dw) change((b) => b.wires.splice(+dw, 1));
      if (hot != null) { bench?.light(hot ? hot.split(' ') : []); if (hot && matchMedia('(max-width:899px)').matches) scrollTo({ top: 0, behavior: 'smooth' }); }
      if (d.dataset.fixtx) { S.b.set.tx = +d.dataset.fixtx; draw(); }
    });

    // ---------- wiring
    let pick = null; const addWire = (a, x, z, y) => { if (a === z && x === y) return; const same = (w) => (w[0] === a && w[1] === x && w[2] === z && w[3] === y) || (w[0] === z && w[1] === y && w[2] === a && w[3] === x); if (S.b.wires.some(same)) return tip('Those two are already joined'); change((b) => b.wires.push([a, x, z, y])); tip(`Joined ${pn(x)} to ${pn(y)}`); };
    const wired = () => S.b.parts.filter((p) => c(p).pins40 || (c(p).pins && (c(p).kind !== 'battery' || c(p).pack)));
    const fillPins = (s, u, keep) => { const p = S.b.parts.find((x) => x.uid === u); $(s).innerHTML = p ? pinsOf(c(p), pico).map((n) => `<option value="${esc(n)}">${esc(pn(n))}${n.includes('#') ? ' (pin ' + n.split('#')[1] + ')' : ''}</option>`).join('') : ''; if (keep) $(s).value = keep; };
    const col = (n) => (/GND|Gnd|-$/.test(n) ? '#1b1d20' : /VCC|Vcc|3V3|VBUS|VSYS|VM|VIN|VOUT|\+/.test(n) ? '#d43a2f' : /SDA/.test(n) ? '#2f7de0' : /SCL/.test(n) ? '#f0c02b' : '#35a66b');
    const wires = () => {
      const can = S.b.parts.some((p) => p.id === 'pico') && S.b.parts.some((p) => c(p).stack); $('stack').checked = can && S.b.stack; $('stack').disabled = !can;
      $('wires').innerHTML = S.b.wires.map(([a, x, z, y], i) => `<li class="row"><span><i class="wire" style="background:${col(x + y)}"></i><strong>${esc(pn(x))}</strong> on ${esc(nm(a))} to <strong>${esc(pn(y))}</strong> on ${esc(nm(z))}</span><button class="t" data-dw="${i}" aria-label="Remove wire ${i + 1}">Remove</button></li>`).join('') || '<li class="s">No loose wires.</li>';
      const o = wired().map((p) => `<option value="${p.uid}">${esc(c(p).name)}</option>`).join(''), a = $('wa').value, z = $('wb').value; $('wa').innerHTML = $('wb').innerHTML = o; const U = wired().map((p) => p.uid); $('wa').value = U.includes(a) ? a : U.find((u) => u !== 'pico' && u !== 'lora') || U[0] || ''; $('wb').value = U.includes(z) ? z : U.includes('pico') ? 'pico' : U[0] || ''; fillPins('wx', $('wa').value, $('wx').value); fillPins('wy', $('wb').value, $('wy').value);
      $('undo').disabled = !undo.length;
    };
    $('wa').onchange = () => fillPins('wx', $('wa').value); $('wb').onchange = () => fillPins('wy', $('wb').value); $('addw').onclick = () => $('wx').value && $('wy').value && addWire($('wa').value, $('wx').value, $('wb').value, $('wy').value);
    $('stack').onchange = (e) => change((b) => (b.stack = e.target.checked)); $('undo').onclick = () => { if (undo.length) { S.b = undo.pop(); draw(); } };
    $('fixw').onclick = () => change((b) => { if (b.type === 'robot') { const at = pinsIn(b.code || ''), has = (u, n) => { const p = b.parts.find((x) => x.uid === u); return p && pinsOf(c(p), pico).includes(n); }; b.wires = ROBOT_WIRES.map(([a, x, z, y]) => [a, x, z, z === 'pico' && at[x] != null ? 'GP' + at[x] : y]).filter(([a, x, z, y]) => has(a, x) && has(z, y)); return; } if (b.type === 'pocket') { const at = pocketPins(b.code), w = { SDA: at.SDA, SCL: at.SCL, OUT: at.IR, NEXT: at.NEXT, OK: at.OK, '47k (other end)': at.PROBE, '10k': at.PROBE }, has = (u, n) => { const p = b.parts.find((x) => x.uid === u); return p && pinsOf(c(p), pico).includes(n); }; b.wires = POCKET_WIRES.map(([a, x, z, y]) => [a, x, z, w[x] != null && z === 'pico' ? 'GP' + w[x] : y]).filter(([a, x, z, y]) => has(a, x) && has(z, y)); return; } b.stack = b.parts.some((p) => c(p).stack); b.wires = []; for (const p of b.parts) { const k = c(p).kind, W = (m) => m.forEach(([x, y]) => b.wires.push([p.uid, x, 'pico', y])); if (k === 'screen' || k === 'sensor') W([['GND', 'GND#38'], [c(p).supply.pin, '3V3(OUT)'], ['SCL', 'GP5'], ['SDA', 'GP4']]); if (k === 'button') W([['A', 'GP17'], ['B', 'GND#23']]); if (k === 'gps') W([['GND', 'GND#13'], ['VCC', '3V3(OUT)'], ['TX', 'GP9'], ['RX', 'GP8']]); } });
    if (bench) {
      bench.onPin = (u, n) => { if (location.hash !== '#wire') { S.open = u; tip(`${pn(n)} on ${nm(u)}`); return; } if (!pick) { pick = [u, n]; bench.select(u, n); tip(`${pn(n)} on ${nm(u)}. Now tap where it goes.`); } else { const p = pick; pick = null; bench.select(null); if (p[0] === u && p[1] === n) return tip('Tap a pin to start a wire'); addWire(p[0], p[1], u, n); } };
      bench.onPart = (u) => { tip(nm(u)); bench.light([u]); if (['', '#parts'].includes(location.hash)) { S.open = u; parts(); $('r-' + u)?.scrollIntoView({ block: 'center', behavior: 'smooth' }); } };
      const mode = (m) => { bench.mode = m; document.querySelectorAll('#views button').forEach((x) => x.setAttribute('aria-pressed', x.dataset.m === m)); bench.set(S.b, R?.num.fit); if (m === 'box' && kindOf() === 'node') tip(R.num.fit ? (R.num.fit.ok ? 'One way it all fits' : R.num.fit.miss + ' doesn’t fit') : 'Add a box first'); };
      document.querySelectorAll('#views button').forEach((x) => (x.onclick = () => mode(x.dataset.m))); document.querySelectorAll('#cam button').forEach((x) => (x.onclick = () => bench.view(x.dataset.v))); $('views').querySelector('button').setAttribute('aria-pressed', 'true');
    }

    // ---------- checks
    const checks = () => {
      const n = (l) => R.list.filter((x) => x.level === l).length, bad = n('bad'), w = n('warn'); $('chead').textContent = bad ? `${bad} thing${bad > 1 ? 's' : ''} would stop this working` : S.b.parts.length ? 'This should work' : 'Nothing to check yet';
      const F = R.num, f = F.robot ? [[F.range ? `${Math.round(F.range[0])} to ${Math.round(F.range[1])}` : '–', 'hours on one set'], [F.speed ? F.speed.toFixed(1) + ' m/s' : '–', 'flat out'], [w, w === 1 ? 'thing to know' : 'things to know']] : F.pocket ? [[F.range ? `${Math.round(F.range[0])} to ${Math.round(F.range[1])}` : '–', F.range ? 'hours on one set' : 'no battery'], ['18 V', 'most it can measure'], [w, w === 1 ? 'thing to know' : 'things to know']] : [[F.range ? `${Math.round(F.range[0] < 48 ? F.range[0] : F.range[0] / 24)} to ${Math.round(F.range[0] < 48 ? F.range[1] : F.range[1] / 24)}` : '–', F.range ? (F.range[0] < 48 ? 'hours on battery' : 'days on battery') : 'no battery'], [F.eirp != null ? Math.round(10 ** (F.eirp / 10)) + ' mW' : '–', 'radiated, limit 25'], [w, w === 1 ? 'thing to know' : 'things to know']]; $('cfig').innerHTML = f.map(([a, b]) => `<div><div class="big">${a}</div><span>${b}</span></div>`).join('');
      $('txv').textContent = `${S.b.set.tx} dBm`; $('tx').value = S.b.set.tx; $('duv').textContent = `${S.b.set.duty}%`; $('duty').value = S.b.set.duty;
      const O = { bad: 0, warn: 1, ok: 2, info: 3 }; $('clist').innerHTML = [...R.list].sort((a, b) => O[a.level] - O[b.level]).map((x) => `<button class="lv ${x.level}" data-hot="${x.parts.join(' ')}"><i></i><span>${esc(x.text)}${x.fix ? `<em>${esc(x.fix)}</em>` : ''}</span></button>`).join('');
    };
    $('tx').oninput = (e) => { S.b.set.tx = +e.target.value; draw(1); }; $('duty').oninput = (e) => { S.b.set.duty = +e.target.value; draw(1); };

    // ---------- order
    const need = (id) => (id === 'jumpers' ? Math.ceil(S.qty / 6) : cat[id].pk ? Math.ceil((S.qty * cat[id].pk[0]) / cat[id].pk[1]) : id === 'jmm' || id === 'jmf' ? Math.ceil(S.qty / 2) : S.qty * (cat[id].need || 1));
    const order = () => {
      $('qty').value = S.qty; $('qv').textContent = S.qty; const shops = {}, none = []; let tot = 0;
      for (const p of S.b.parts) { const q = c(p); if (!q.offers.length) { none.push(q.inbox && S.b.parts.some((x) => x.id === q.inbox || c(x).stack) ? `${q.name}: included` : `${q.name}: no shop listed`); continue; } const o = q.offers[Math.min(S.pick[p.id] || 0, q.offers.length - 1)], n = need(p.id); (shops[o.shop] ??= []).push({ o, q, n }); tot += o.price * n; }
      const dates = [...new Set(S.b.parts.filter((p) => c(p).offers.length).map((p) => c(p).offers[0].read.replace(' Dec 2026', '')))].sort(); $('basket').innerHTML = Object.entries(shops).map(([s, L]) => { const sub = L.reduce((a, x) => a + x.o.price * x.n, 0), it = L.map((x) => `${encodeURIComponent(x.o.sku)}:${x.n}`).join(','), link = /core-elec|littlebird/.test(s) ? `https://${s}/cart/link?items=${it}` : null;
        return `<h3>${esc(s)}</h3><ul>${L.map(({ o, q, n }) => `<li class="row"><a href="${esc(o.url)}" target="_blank" rel="noopener">${esc(q.name)}</a><strong>${n > 1 ? n + ' × ' : ''}${money(o.price)}</strong><span class="s">${esc(o.sku)}. ${esc(o.stock)}.${o.gst === 'inc GST' ? '' : ' ' + esc(o.gst) + '.'}${q.offers.length > 1 ? ` <button class="t" data-sw="${q.id}">Other shop: ${money(q.offers[((S.pick[q.id] || 0) + 1) % q.offers.length].price)}</button>` : ''}</span></li>`).join('')}</ul><div class="tot"><span>Before freight</span><span>${money(sub)}</span></div>${link ? `<p><a class="buy" href="${esc(link)}" target="_blank" rel="noopener">Open this basket at ${s.startsWith("core") ? "Core Electronics" : "Little Bird"}</a></p><p class="s">${s.startsWith('core') ? 'Their page shows the basket and asks before adding it.' + (S.b.parts.some((p) => c(p).stack) ? ' The radio board needs a declaration of use at checkout, which is yours to read and tick.' : '') : 'This replaces anything already in your basket there.'}</p>` : `<p class="s">This shop has no basket link that we found, so open each part from the list.</p>`}`; }).join('') + `<div class="tot"><span>All shops, before freight</span><span>${money(tot)}</span></div>${none.length ? `<p class="s">${none.map(esc).join('. ')}.</p>` : ''}<p class="s">Prices read from the shops’ own pages on ${dates.join(' and ')} December 2026, in Australian dollars. Core’s freight starts at $6. You pay each shop directly, and this page never sees your card.</p>`;
      document.querySelectorAll('[data-sw]').forEach((x) => (x.onclick = () => { S.pick[x.dataset.sw] = ((S.pick[x.dataset.sw] || 0) + 1) % cat[x.dataset.sw].offers.length; draw(1); parts(); }));
    };
    $('qty').oninput = (e) => { S.qty = +e.target.value; draw(1); };

    // ---------- the simulator
    let fw = null, setups = null; const files = async (say) => { if (fw) return; say('Loading the firmware, 0.8 MB…'); const [[f], s] = await Promise.all([load('firmware.json'), load('setups.json')]); const gz = Uint8Array.from(atob(f.gz), (x) => x.charCodeAt(0)); fw = { base: f.base, bytes: new Uint8Array(await new Response(new Blob([gz]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()) }; setups = s; };
    class Sim { constructor(init) { this.w = new Worker('sim-worker.js?v=b6a537e4'); this.q = []; this.w.onmessage = (e) => { const r = this.q.shift(); e.data.error ? r?.[1](new Error(e.data.error)) : r?.[0](e.data); }; this.w.onerror = (e) => this.q.shift()?.[1](new Error(e.message || 'worker failed')); this.up = this.ask({ init }); } ask(m) { return new Promise((a, b) => { this.q.push([a, b]); this.w.postMessage(m); }); } stop() { this.w.terminate(); this.q = []; } }
    const drawOled = (cv, o) => { const x = cv.getContext('2d'), im = x.createImageData(128, 64); for (let i = 0; i < 8192; i++) { const on = o && o.on && ((o.ram[(i >> 10) * 128 + (i & 127)] >> ((i >> 7) & 7)) & 1) !== +!!o.inv; im.data.set(on ? [190, 232, 255, 255] : [4, 8, 14, 255], i * 4); } x.putImageData(im, 0, 0); };
    drawOled($('oled'), null); let sim = null, logs = [], down = false, seen = null;
    const simWiring = () => { const { w } = wiring(S.b, cat, pico), burnt = new Set(R.list.filter((x) => x.level === 'bad' && /Power|Voltage/.test(x.area)).flatMap((x) => x.parts)), scr = S.b.parts.find((p) => c(p).kind === 'screen'); const o = {}; if (w.lora) o.lora = w.lora; if (w.screen && w.screen.sda != null && w.screen.scl != null) o.oled = { ...w.screen, power: w.screen.power && !burnt.has(scr.uid) }; if (w.button?.pin != null) o.button = w.button; return o; };
    const stopRun = (t) => { sim?.stop(); sim = null; $('go').textContent = 'Start'; $('setup').hidden = true; if (t) $('rstat').textContent = t; };
    const verdict = (s) => {
      const has = (r) => logs.some(([, l]) => r.test(l)), T = [], t = (l, x, f) => T.push(`<div class="lv ${l}"><i></i><span>${esc(x)}${f ? `<em>${esc(f)}</em>` : ''}</span></div>`), mhz = s.radio?.freq / 1e6, done = s.now > 1500 || s.ready;
      if (has(/S T \/ C|Init NodeDB|Scan for i2c/i)) t('ok', 'The firmware started.'); if (has(/SSD1306 found|SH1106 found/)) t('ok', 'It found the screen.'); else if (done) t('bad', 'It found no screen.', S.b.parts.some((p) => c(p).kind === 'screen') ? 'Check the screen’s four wires.' : null);
      if (has(/SX1262 init success/)) { t('ok', 'It found the radio and set it up.'); if (seen.region && mhz >= 915 && mhz <= 928) t('ok', `It listens on ${mhz.toFixed(3)} MHz, inside our 915 to 928 band.`); else if (done) t('warn', 'No country is set yet, so it won’t transmit.', 'Press “Set it up for Australia”.'); const pw = [...logs].reverse().find(([, l]) => /Final Tx power/.test(l))?.[1].match(/power: (-?\d+)/)?.[1]; if (seen.region && pw) t(+pw + R.num.gain <= LIMIT_EIRP + 0.05 ? 'ok' : 'warn', `It set its own transmit power to ${pw} dBm.`, +pw !== S.b.set.tx ? `The Check tab is set to ${S.b.set.tx}. To load that, start with a brand new Pico.` : null); if (R.list.some((x) => x.level === 'bad' && x.area === 'Radio')) t('warn', 'The firmware can’t see a wrong-band board or antenna.', 'The Check tab can. Look there.'); } else if (done) t('bad', 'It can’t find the radio.', 'Look at the radio lines on the Check tab.');
      if (has(/Stack overflow|PANIC/)) t('bad', 'The firmware crashed.'); $('verdict').innerHTML = T.join('');
    };
    $('go').onclick = async () => {
      if (sim) return stopRun('Stopped.'); if (!S.b.parts.some((p) => p.id === 'pico')) return ($('rstat').textContent = 'Only the Pico can be simulated. The ready-made kit’s chip has no open simulator that runs this firmware.');
      $('go').disabled = true; try { await files((t) => ($('rstat').textContent = t)); const blank = $('blank').checked; logs = []; seen = { region: !blank }; const me = (sim = new Sim({ flash: fw, fs: blank ? null : setups[0].pages, wiring: simWiring(), name: 'node', uid: setups[0].uid })); await me.up; $('go').textContent = 'Stop'; $('go').disabled = false; const t0 = performance.now(); let send = null, sent = 0, held = false, heldAt = 0;
        me.setup = () => { send = [{ setup: { name: 'My node', short: 'ME', tx: S.b.set.tx } }]; seen.set = 1; $('setup').hidden = true; };
        while (sim === me) {
          const m = { budget: 45, max: performance.now() - t0 + 2500 }; if (send) { m.send = send; send = null; } if (down && !held) { held = true; m.press = true; heldAt = me.now || 0; } else if (!down && held && (me.now || 0) > heldAt + 150) { held = false; m.press = false; }
          const s = await me.ask(m); if (sim !== me) break; me.now = s.now; if (s.oled) { drawOled($('oled'), s.oled); bench?.oled(s.oled); } logs.push(...s.log); if (logs.length > 600) logs.splice(0, 200); if (s.log.some(([, l]) => /restarted/.test(l)) && seen.set) seen.region = true;
          if (s.log.length) { $('log').textContent = logs.slice(-120).map(([t, l]) => `${(t / 1000).toFixed(2)}  ${l.replace(/\| \?\?:\?\?:\?\? \d+ /, '')}`).join('\n'); $('log').scrollTop = 1e6; }
          $('rstat').textContent = `Simulated time ${(s.now / 1000).toFixed(1)} s, at ${Math.min(1, s.now / (performance.now() - t0)).toFixed(1)}× real speed.${s.reboots ? ' Restarted once to save its settings.' : ''}`; verdict(s);
          if (!sent && s.usb && s.now > 900) { sent = 1; send = [{ config: 1 }]; } if (blank && !seen.set && s.id && s.now > 2000) $('setup').hidden = false; if (s.halted) { stopRun('The simulated processor stopped.'); break; }
          await new Promise((r) => setTimeout(r, s.now >= m.max - 6 ? 30 : 0));
        }
      } catch (e) { stopRun('The simulator stopped: ' + e.message.split('\n')[0]); } $('go').disabled = false;
    };
    $('setup').onclick = () => sim?.setup(); const pr = $('press'); pr.onpointerdown = (e) => { down = true; pr.setPointerCapture(e.pointerId); }; pr.onpointerup = pr.onpointercancel = () => (down = false); pr.onkeydown = (e) => { if (e.key === ' ' || e.key === 'Enter') down = true; }; pr.onkeyup = () => (down = false); pr.oncontextmenu = (e) => e.preventDefault();

    // ---------- mesh
    const HOPS = 3; let drag = -1, cur = 0, scale = 1, ox = 0, oy = 0, busy = false;
    $('place').innerHTML = Object.entries(Mesh.PLACES).map(([k, v]) => `<option value="${k}">${v.name}</option>`).join('');
    const eg = () => [R.num.eirp ?? 13.6, R.num.gain ?? 2.6];
    const map = () => {
      const cv = $('map'), w = cv.clientWidth, h = cv.clientHeight; if (!w) return; const dp = Math.min(devicePixelRatio, 2); cv.width = w * dp; cv.height = h * dp; const x = cv.getContext('2d'); x.scale(dp, dp); const N = S.nodes, [e, g] = eg(), G = Mesh.graph(N, HOPS, e, g), css = getComputedStyle(document.body), ink = css.color, key = css.getPropertyValue('--mat').trim();
      const rr = N.map((n) => Mesh.reach(n.pl, e, g, 1.5)); if (drag < 0) { const m = 0.12, x0 = Math.min(...N.map((n, i) => n.x - rr[i])), x1 = Math.max(...N.map((n, i) => n.x + rr[i])), y0 = Math.min(...N.map((n, i) => n.y - rr[i])), y1 = Math.max(...N.map((n, i) => n.y + rr[i])); scale = Math.min(w / (x1 - x0), h / (y1 - y0)) * (1 - m); ox = w / 2 - ((x0 + x1) / 2) * scale; oy = h / 2 - ((y0 + y1) / 2) * scale; }
      const X = (n) => ox + n.x * scale, Y = (n) => oy + n.y * scale; N.forEach((n, i) => { x.beginPath(); x.arc(X(n), Y(n), rr[i] * scale, 0, 7); x.fillStyle = G.dist[i] <= HOPS ? key + '3a' : '#8883'; x.fill(); });
      x.lineWidth = 2.5; for (const [a, b] of G.links) { x.beginPath(); x.moveTo(X(N[a]), Y(N[a])); x.lineTo(X(N[b]), Y(N[b])); x.strokeStyle = key; x.stroke(); }
      N.forEach((n, i) => { x.beginPath(); x.arc(X(n), Y(n), i === cur ? 13 : 10, 0, 7); x.fillStyle = G.dist[i] <= HOPS + 1 ? key : '#8a8f92'; x.fill(); x.lineWidth = i === cur ? 3 : 0; x.strokeStyle = ink; if (i === cur) x.stroke(); x.fillStyle = ink; x.font = '600 14px Barlow,sans-serif'; x.textAlign = 'center'; x.fillText(i ? 'Friend ' + i : 'You', X(n), Y(n) - 18); });
      let u = 10 ** Math.floor(Math.log10((w * 0.4) / scale)); if (u * 5 * scale < w * 0.4) u *= 5; else if (u * 2 * scale < w * 0.4) u *= 2; x.fillRect(12, h - 14, u * scale, 3); x.textAlign = 'left'; x.fillText(u >= 1 ? u + ' km' : u * 1000 + ' m', 12, h - 20);
      const ok = G.dist.filter((d) => d <= HOPS + 1).length - 1, A = Mesh.area(N, HOPS, e, g), far = Math.max(0, ...N.map((n, i) => (G.dist[i] <= HOPS + 1 ? Math.hypot(n.x - N[0].x, n.y - N[0].y) : 0)));
      $('mstat').textContent = N.length < 2 ? 'Add someone to talk to.' : `You can reach ${ok} of ${N.length - 1}, up to ${far.toFixed(1)} km away. The mesh covers about ${A < 10 ? A.toFixed(1) : Math.round(A)} km².${Mesh.graph(N, 99, e, g).dist.some((d, i) => d < 99 && G.dist[i] > HOPS + 1) ? ' A message is passed on three times at most, so people past that miss out. Put someone up high to fix it.' : ''}`; $('place').value = N[cur]?.pl; $('deln').disabled = N.length < 2; $('addn').disabled = N.length > 9;
      const B = N.map((_, i) => Mesh.area(N.slice(0, i + 1), HOPS, e, g)), mx = Math.max(...B); $('bars').innerHTML = B.map((v, i) => `<div><span>${i + 1} ${i ? 'people' : 'person'}</span><u style="width:${(v / mx) * 100}%"></u><span>${v < 10 ? v.toFixed(1) : Math.round(v)} km²</span></div>`).join(''); $('relay').disabled = busy || N.length < 3;
    };
    const cv = $('map'), at = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left - ox) / scale, (e.clientY - r.top - oy) / scale]; };
    cv.onpointerdown = (e) => { const [x, y] = at(e); let b = 34 / scale; drag = -1; S.nodes.forEach((n, i) => { const d = Math.hypot(n.x - x, n.y - y); if (d < b) { b = d; drag = i; } }); if (drag >= 0) { cur = drag; cv.setPointerCapture(e.pointerId); map(); } }; cv.onpointermove = (e) => { if (drag >= 0) { [S.nodes[drag].x, S.nodes[drag].y] = at(e); map(); } }; cv.onpointerup = cv.onpointercancel = () => { drag = -1; map(); save(); };
    $('addn').onclick = () => { const a = S.nodes.at(-1), d = 0.85 * Mesh.reach(a.pl, ...eg()), t = (S.nodes.length % 2 ? -1 : 1) * 0.55; S.nodes.push({ x: a.x + d * Math.cos(t), y: a.y + d * Math.sin(t), pl: a.pl }); cur = S.nodes.length - 1; map(); save(); }; $('deln').onclick = () => { S.nodes.splice(cur > 0 ? cur : S.nodes.length - 1, 1); cur = 0; map(); save(); }; $('place').onchange = (e) => { S.nodes[cur].pl = e.target.value; map(); save(); }; new ResizeObserver(() => map()).observe(cv);
    $('relay').onclick = async () => {
      busy = true; $('relay').disabled = true; $('msgs').innerHTML = ''; const who = ['You', 'Friend 1', 'Friend 2'], id = {}, add = (h) => $('msgs').insertAdjacentHTML('beforeend', h); let sims = [];
      try {
        stopRun(''); await files((t) => ($('mrun').textContent = t)); const good = { lora: { sck: 10, mosi: 11, miso: 12, cs: 3, reset: 15, busy: 2, dio1: 20, power: true }, oled: { sda: 4, scl: 5, addr: 60, power: true } }; sims = setups.map((s) => new Sim({ flash: fw, fs: s.pages, wiring: good, name: s.short, uid: s.uid })); await Promise.all(sims.map((s) => s.up));
        const N = S.nodes.slice(0, 3), g = eg()[1], L = (i, j) => { const pl = Mesh.PLACES[N[i].pl].n < Mesh.PLACES[N[j].pl].n ? N[i].pl : N[j].pl, d = Math.hypot(N[i].x - N[j].x, N[i].y - N[j].y); return Mesh.loss(d, pl) + 10 + (d > Mesh.horizon(Mesh.PLACES[N[i].pl].h, Mesh.PLACES[N[j].pl].h) ? 60 : 0) - 2 * g; }; setups.forEach((s, i) => (id['!' + (s.num >>> 0).toString(16)] = i));
        const text = $('mtext').value.trim() || 'Hello', rx = [[], [], []]; let t = 0, got = {}, sentAt = 0, end = 30000; const w0 = performance.now();
        while (t < end) {
          t += 10; const send = t === 900 ? [{ config: 1 }] : null, r = await Promise.all(sims.map((s, i) => { const m = { until: t, rx: rx[i] }; rx[i] = []; if (send) m.send = send; if (i === 0 && t === 2500) { m.send = [{ text }]; sentAt = t; add(`<div class="msg"><b>You</b>typed “${esc(text)}”</div>`); } return s.ask(m); }));
          r.forEach((s, i) => { for (const x of s.tx) { r.forEach((_, j) => { if (j !== i) rx[j].push({ k: x.k, start: x.start, rssi: x.k.out - L(i, j) }); }); if (sentAt) add(`<div class="msg s">${who[i]} transmitted ${x.k.data.length} bytes for ${(x.k.ms / 1000).toFixed(2)} s</div>`); }
            for (const m of s.msg) if (m.text && !got[i]) { got[i] = m; const hops = m.start - m.hop; add(`<div class="msg"><b>${who[i]} got it</b>“${esc(m.text)}” after ${((m.at - sentAt) / 1000).toFixed(1)} s, ${hops ? `passed on ${hops === 1 ? 'once' : hops + ' times'}` : 'direct'}, signal ${m.rssi} dBm</div>`); if (i === 2) end = Math.min(end, t + 300); } if (i === 2 && s.oled) { drawOled($('oled'), s.oled); bench?.oled(s.oled); } });
          if (t % 100 === 0) $('mrun').textContent = `Simulated time ${(t / 1000).toFixed(1)} s, ${((performance.now() - w0) / 1000).toFixed(0)} s so far.`;
        }
        $('mrun').textContent = got[2] ? (got[2].start > got[2].hop ? 'It arrived through the middle node. The relaying was done by the real firmware.' : 'It arrived direct, because you put Friend 2 within your own range.') : got[1] ? 'Friend 1 got it. Friend 2 didn’t: too far from both of you.' : 'Nobody got it. Move the first three dots closer.';
      } catch (e) { $('mrun').textContent = 'The simulator stopped: ' + e.message.split('\n')[0]; } sims.forEach((s) => s.stop()); busy = false; map();
    };

    // ---------- what next
    $('next').innerHTML = LATER.map((x) => `<li class="row"><strong>${x.name}</strong><span class="s" style="grid-column:auto">${x.ok}</span><span style="grid-column:1/-1">${x.d}</span><span class="s">${x.n}. <a href="${x.u[0]}" target="_blank" rel="noopener">${x.u[1]}</a></span></li>`).join('');
    $('rules').innerHTML = rules.map((r) => `<li class="row"><span>${esc(r.plain)}</span><span class="s" style="grid-column:auto">${r.certainty === 'clear' ? '' : 'unclear'}</span><details><summary>The text</summary><p class="s">${r.quote ? '“' + esc(r.quote) + '” ' : ''}${esc(r.instrument)}, ${esc(r.item)}. <a href="${esc(r.url)}" target="_blank" rel="noopener">Read it</a></p></details></li>`).join('');
    $('preset').innerHTML = Object.entries(PRESETS).map(([k, v]) => `<option value="${k}">${v.name}</option>`).join(''); $('preset').value = S.preset; $('preset').onchange = (e) => { const k = e.target.value; S.preset = k; D?.clear(); Y?.clear(); change(() => (S.b = cl(PRESETS[k]))); };

    D = driveTab({ $, esc, load, S: () => S, R: () => R, cat, pico, bench, save, redraw: (l) => draw(l) });
    Y = tryTab({ $, esc, load, S: () => S, cat, pico, bench, redraw: (l) => draw(l), drawOled });
    const draw = (light) => { R = run(S.b, cat, pico); const bad = new Set(R.list.filter((x) => x.level === 'bad').flatMap((x) => x.parts)); if (!light) { parts(); wires(); if (bench) { bench.hot = [...bad]; bench.set(S.b, R.num.fit, bad); } if (sim) stopRun('The build changed. Start it again.'); if (D.run) D.clear('The build changed. Run it again.'); if (Y.on) Y.clear('The build changed. Switch it on again.'); $('views').querySelector('[data-m=box]').textContent = kindOf() === 'node' ? 'In the box' : 'Built'; } checks(); order(); nav(); show(); save(); };
    draw(); window.__eb = { get S() { return S; }, get R() { return R; }, bench, D, Y };
  };
  const go = (d) => start(d).catch((e) => { document.getElementById('tip').innerHTML = '<span>Couldn’t load the parts list. Reload the page.</span>'; console.error(e); });
  window.claude?.hot?.ready ? window.claude.hot.ready(go) : go(window.claude?.hot?.data);
}
