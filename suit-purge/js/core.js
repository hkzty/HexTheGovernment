// Shared helpers. No drawing, no DOM: the fight rules and the tests both use this.
(function (g) {
  var SP = g.SP = g.SP || {};
  SP.TAU = Math.PI * 2;
  SP.clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  SP.lerp = function (a, b, t) { return a + (b - a) * t; };
  // Frame-rate independent approach
  SP.damp = function (a, b, k, dt) { return a + (b - a) * (1 - Math.exp(-k * dt)); };
  SP.wrap = function (a) { while (a > Math.PI) a -= SP.TAU; while (a < -Math.PI) a += SP.TAU; return a; };
  SP.smooth = function (a, b, x) { x = SP.clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  SP.rng = function (seed) {
    var s = seed >>> 0 || 1;
    var f = function () { s = (s + 0x6D2B79F5) >>> 0; var t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    f.range = function (a, b) { return a + (b - a) * f(); };
    f.pick = function (arr) { return arr[(f() * arr.length) | 0]; };
    return f;
  };
})(typeof window !== 'undefined' ? window : globalThis);
