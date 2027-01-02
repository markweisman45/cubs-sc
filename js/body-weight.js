// ═══════════════════════════════════════════════════════════════════════════
// Body weight trend: one value a day from his jump tests, home tests and check-ins (Mark, Jan 2).
// A change is real only when it is beyond his own noise band AND not a one-day jump no body makes — those read
// "check the scale". Prefix: bw…
// ═══════════════════════════════════════════════════════════════════════════
var BW_FAST = 0.02;   // > 2% between weigh-ins a week or less apart = more likely the scale than him
function bwSeries(name) {
  var by = {}, add = function (d, v, src) { d = sciISO(d); v = +v; if (!d || !(v > 80 && v < 400)) return; (by[d] = by[d] || { a: [], src: src }).a.push(v); };
  ['CMJ', 'ABCMJ'].forEach(function (t) { sciTests(name, t).forEach(function (x) { add(x.d, x.v.bw, 'jump test'); }); });
  if (!Object.keys(by).length && typeof jumpRows === 'function') (jumpRows(name, 'CMJ') || []).forEach(function (r) { add(r.date, r.bw, 'jump test'); });
  ofTests(name).forEach(function (r) { add(r.date, r.bw, 'home test'); });
  ((typeof wellnessLog !== 'undefined' && wellnessLog[name]) || []).forEach(function (w) { if (w && !w._cmjOnly) add(w.date, w.bw, 'check-in'); });
  return Object.keys(by).sort().map(function (d) { return { d: d, v: sciMed(by[d].a), src: by[d].src }; });
}
function bwBand(name) { var n = sciNoise(name, 'bw', 'CMJ'); return Math.max(2, (n && n.band) || 4); }
// His last weigh-ins (10 days) against the median of those 1–8 weeks before. Two that agree make it real; one alone doesn't.
function bwState(name) {
  var S = bwSeries(name); if (!S.length) return null;
  var L = S[S.length - 1], P = S[S.length - 2] || null, band = bwBand(name);
  var base = S.filter(function (x) { var g = sciDays(x.d, L.d); return g > 10 && g <= 60; }).map(function (x) { return x.v; });
  var rec = S.filter(function (x) { return sciDays(x.d, L.d) <= 10; }).map(function (x) { return x.v; });
  var ref = base.length >= 3 ? sciMed(base) : null, ch = ref != null ? sciMed(rec) - ref : null;
  var out = ref == null ? 0 : rec.filter(function (v) { return (v - ref) * ch > 0 && Math.abs(v - ref) > band; }).length;
  var fast = !!(P && sciDays(P.d, L.d) <= 7 && Math.abs(L.v - P.v) > Math.max(band, BW_FAST * P.v));
  return { S: S, last: L, prev: P, band: band, ref: ref, ch: ch, fast: fast, age: sciDays(L.d, tvISO()), n: rec.length, real: ch != null && Math.abs(ch) > band && !fast && out > 1 };
}
function bwSay(b) {
  if (b.fast) return 'Moved ' + Math.abs(b.last.v - b.prev.v).toFixed(1) + ' lb in ' + sciDays(b.prev.d, b.last.d) + ' days. Check the scale before you act on it.';
  if (b.ch == null) return 'Not enough weigh-ins before this one to call a trend.';
  var s = (b.n > 1 ? 'His last ' + b.n + ' weigh-ins are ' : 'His last weigh-in is ') + Math.abs(b.ch).toFixed(1) + ' lb ' + (b.ch > 0 ? 'above' : 'below') + ' his usual ' + b.ref.toFixed(1) + ' (the two months before)';
  if (!b.real && Math.abs(b.ch) > b.band) return s + (b.n > 1 ? '. Only one of them is outside his normal swing.' : '. That is one weigh-in.') + ' Weigh him again to confirm.';
  return b.real ? s + '. That is a real change.' : 'Steady. ' + s + ', within his normal day-to-day swing (±' + b.band.toFixed(1) + ').';
}
function bwChart(b) {
  var from = sciAdd(b.last.d, -365), S = b.S.filter(function (x) { return x.d >= from; }); if (S.length < 2) return '<div class="ps-none">Needs two weigh-ins to draw.</div>';
  var W = 900, H = 190, l = 44, r = 12, t = 12, bt = 26, v = S.map(function (x) { return x.v; }), lo = Math.floor(Math.min.apply(0, v) - 3), hi = Math.ceil(Math.max.apply(0, v) + 3), n = Math.max(1, sciDays(S[0].d, b.last.d));
  var X = function (d) { return l + (W - l - r) * sciDays(S[0].d, d) / n; }, Y = function (y) { return t + (H - t - bt) * (hi - y) / (hi - lo); };
  // trend = median of the weigh-ins within two weeks either side, broken where he wasn't weighed for 6+ weeks
  var tr = '', lastD = null; S.forEach(function (x) { var m = sciMed(S.filter(function (y) { return Math.abs(sciDays(x.d, y.d)) <= 14; }).map(function (y) { return y.v; })); tr += (!lastD || sciDays(lastD, x.d) > 42 ? 'M' : 'L') + X(x.d).toFixed(1) + ',' + Y(m).toFixed(1); lastD = x.d; });
  var ticks = [lo, Math.round((lo + hi) / 2), hi].map(function (y) { return '<line x1="' + l + '" x2="' + (W - r) + '" y1="' + Y(y) + '" y2="' + Y(y) + '" stroke="rgba(255,255,255,.08)"/><text x="' + (l - 8) + '" y="' + (Y(y) + 4) + '" text-anchor="end">' + y + '</text>'; }).join('');
  var mo = '', d = S[0].d.slice(0, 8) + '01'; for (var i = 0; i < 14; i++) { var p = d.split('-'), nx = new Date(+p[0], +p[1], 1, 12); d = isoDate(nx); if (d > b.last.d) break; mo += '<text x="' + X(d) + '" y="' + (H - 6) + '" text-anchor="middle">' + nx.toLocaleDateString('en-US', { month: 'short' }) + '</text>'; }
  return '<svg class="ps-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Body weight over the last year">' + ticks + mo
    + (b.ref != null ? '<rect x="' + l + '" width="' + (W - l - r) + '" y="' + Y(Math.min(hi, b.ref + b.band)) + '" height="' + Math.max(1, Y(Math.max(lo, b.ref - b.band)) - Y(Math.min(hi, b.ref + b.band))) + '" fill="rgba(255,255,255,.05)"/>' : '')
    + S.map(function (x) { return '<circle cx="' + X(x.d).toFixed(1) + '" cy="' + Y(x.v).toFixed(1) + '" r="2.6" fill="#8b93a5"><title>' + escHtml(tvFmt(x.d) + ': ' + x.v.toFixed(1) + ' lb, ' + x.src) + '</title></circle>'; }).join('')
    + '<path d="' + tr + '" fill="none" stroke="#e8eaf0" stroke-width="2.2" stroke-linejoin="round"/><circle cx="' + X(b.last.d) + '" cy="' + Y(b.last.v) + '" r="5" fill="' + (b.fast ? '#fbbf24' : '#ff6a13') + '"/></svg>';
}
