// Coverage sums for the mesh map. Planning estimates, not measurements.
export const PLACES = {
  street: { name: 'Suburb, held in the hand', n: 3.5, h: 1.5 }, roof: { name: 'Suburb, on the roof', n: 2.9, h: 6 }, open: { name: 'Open paddock or water', n: 2.8, h: 2 }, ridge: { name: 'Hilltop to hilltop', n: 2.05, h: 60 },
};
export const SNR = { 11: -17.5 }; // SF11, the LongFast setting
const MARGIN = 10; // dB held back for bad luck
export const noise = -174 + 10 * Math.log10(250e3) + 6;
export const loss = (km, pl) => 31.7 + 10 * PLACES[pl].n * Math.log10(Math.max(km * 1000, 1)); // 31.7 dB = free space at 1 m, 920 MHz
export const horizon = (a, b) => 4.12 * (Math.sqrt(a) + Math.sqrt(b)); // km, radio horizon over smooth earth
export function reach(pl, eirp = 13.6, gain = 2.6, hb = null) {
  const budget = eirp + gain - (noise + SNR[11]) - MARGIN, d = 10 ** ((budget - 31.7) / (10 * PLACES[pl].n)) / 1000; return Math.min(d, horizon(PLACES[pl].h, hb ?? PLACES[pl].h));
}
/** Which nodes hear each other, and who is within `hops` relays of node 0. */
export function graph(nodes, hops, eirp, gain) {
  const link = (a, b) => { const d = Math.hypot(a.x - b.x, a.y - b.y); return d <= Math.min((reach(a.pl, eirp, gain, PLACES[b.pl].h) + reach(b.pl, eirp, gain, PLACES[a.pl].h)) / 2, horizon(PLACES[a.pl].h, PLACES[b.pl].h)); };
  const L = []; for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) if (link(nodes[i], nodes[j])) L.push([i, j]);
  const dist = nodes.map((_, i) => (i ? Infinity : 0)), q = [0]; while (q.length) { const i = q.shift(); if (dist[i] > hops) continue; for (const [a, b] of L) { const j = a === i ? b : b === i ? a : -1; if (j >= 0 && dist[j] === Infinity) { dist[j] = dist[i] + 1; q.push(j); } } }
  return { links: L, dist }; // dist = radio hops from node 0; reachable when <= hops + 1
}
/** Ground covered by the part of the mesh node 0 can use, by grid sampling. */
export function area(nodes, hops, eirp, gain) {
  if (!nodes.length) return 0; const g = graph(nodes, hops, eirp, gain), on = nodes.filter((_, i) => g.dist[i] <= hops).map((n) => ({ ...n, r: reach(n.pl, eirp, gain, 1.5) })); if (!on.length) return 0;
  const x0 = Math.min(...on.map((n) => n.x - n.r)), x1 = Math.max(...on.map((n) => n.x + n.r)), y0 = Math.min(...on.map((n) => n.y - n.r)), y1 = Math.max(...on.map((n) => n.y + n.r)), K = 90, dx = (x1 - x0) / K, dy = (y1 - y0) / K; let c = 0;
  for (let i = 0; i < K; i++) for (let j = 0; j < K; j++) { const x = x0 + (i + 0.5) * dx, y = y0 + (j + 0.5) * dy; if (on.some((n) => (n.x - x) ** 2 + (n.y - y) ** 2 < n.r ** 2)) c++; } return c * dx * dy;
}
