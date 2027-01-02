// ═══════════════════════════════════════════════════════════════════════════
// Athlete page → Testing → What Moves Together: do his jump qualities rise and fall with sprint speed, bat speed
// and exit velo? (Mark, Jan 2.) Every athlete is compared with HIMSELF over time, never with the others:
//   2-week windows → mean jump metric and mean result in each → both centered on that athlete's season average →
//   correlation. "Whole roster" pools those within-athlete differences (repeated-measures correlation).
// With 24 pairs on screen some would look linked by luck, so "Linked" needs a 99.8% interval that leaves out 0
// (0.05 / 24) and "Maybe" a 95% one. An association, never a cause. Prefix: dv…
// ═══════════════════════════════════════════════════════════════════════════
var DV = { who: 'all', cell: null, cache: {} };
var DV_X = ['jh', 'ppbm', 'rsi', 'edrfd', 'cmf', 'p1', 'p2', 'bw'];
var DV_Y = [{ k: 'spd', label: 'Sprint speed', unit: 'ft/s', dec: 2 }, { k: 'bat', label: 'Bat speed', unit: 'mph', dec: 1 }, { k: 'ev', label: 'Exit velo', unit: 'mph', dec: 1 }];
var DV_MIN = 8;   // windows needed before anything is said
function dvWin(iso) { return Math.floor(sciDays('2020-01-06', iso) / 14); }
function dvBin(list) {   // [{ d, v }] → { 'season|window': mean } ; 2+ readings a window for game data
  var o = {}; list.forEach(function (x) { var k = x.d.slice(0, 4) + '|' + dvWin(x.d); (o[k] = o[k] || []).push(x.v); }); return o;
}
function dvResults(name) {
  var runs = ((typeof heRunsData !== 'undefined' && heRunsData[name]) || []).filter(function (r) { return sciComparableRun(r) && +r.speed > 15 && +r.speed < 34; }).map(function (r) { return { d: sciISO(r.date), v: +r.speed }; });
  var H = (importedData.hitting && importedData.hitting[name]) || [], col = function (f) { return H.filter(function (h) { return +h[f] > 0; }).map(function (h) { return { d: sciISO(h.date), v: +h[f] }; }); };
  return { spd: dvBin(runs.filter(function (x) { return x.d; })), bat: dvBin(col('bat').filter(function (x) { return x.d; })), ev: dvBin(col('exit').filter(function (x) { return x.d; })) };
}
// Pairs for one athlete, both sides centered on his own season mean
function dvPairs(name) {
  if (DV.cache[name]) return DV.cache[name];
  var R = dvResults(name), T = sciTests(name, 'CMJ'), out = {};
  DV_X.forEach(function (x) {
    var J = dvBin(T.filter(function (t) { return t.v[x] != null; }).map(function (t) { return { d: t.d, v: t.v[x] }; }));
    DV_Y.forEach(function (y) {
      var P = []; Object.keys(J).forEach(function (w) { var r = R[y.k][w]; if (r && r.length >= 3) P.push({ s: w.slice(0, 4), w: w, x: sciMean(J[w]), y: sciMean(r), n: name }); });
      var by = {}; P.forEach(function (p) { (by[p.s] = by[p.s] || []).push(p); });
      var keep = []; Object.keys(by).forEach(function (s) { if (by[s].length < 3) return; var mx = sciMean(by[s].map(function (p) { return p.x; })), my = sciMean(by[s].map(function (p) { return p.y; })); by[s].forEach(function (p) { p.dx = p.x - mx; p.dy = p.y - my; keep.push(p); }); });
      out[x + '|' + y.k] = { P: keep, g: Object.keys(by).filter(function (s) { return by[s].length >= 3; }).length };
    });
  });
  return (DV.cache[name] = out);
}
function dvCorr(P, g) {   // centered pairs, g = means removed → { r, n, lo, hi, lvl }
  var n = P.length, sxx = 0, syy = 0, sxy = 0; P.forEach(function (p) { sxx += p.dx * p.dx; syy += p.dy * p.dy; sxy += p.dx * p.dy; });
  if (n < DV_MIN || !(sxx > 0) || !(syy > 0)) return { n: n, lvl: 'few' };
  var r = Math.max(-.999, Math.min(.999, sxy / Math.sqrt(sxx * syy))), df = n - g - 1; if (df < 5) return { n: n, lvl: 'few' };
  var z = Math.atanh(r), se = 1 / Math.sqrt(df - 1), ci = function (q) { return [Math.tanh(z - q * se), Math.tanh(z + q * se)]; }, a = ci(1.96), b = ci(3.08);
  var out0 = function (c) { return c[0] > 0 || c[1] < 0; };
  return { r: r, n: n, lo: a[0], hi: a[1], lvl: out0(b) ? 'yes' : out0(a) ? 'maybe' : 'no', slope: sxy / sxx };
}
function dvData(x, y) {
  var names = DV.who === 'all' ? Object.keys((JP.data && JP.data.players) || {}) : [DV.who], P = [], g = 0, who = {};
  names.forEach(function (n) { var d = dvPairs(n)[x + '|' + y]; if (d && d.P.length) { P = P.concat(d.P); g += d.g; who[n] = 1; } });
  var c = dvCorr(P, g); c.P = P; c.who = Object.keys(who).length; return c;
}
function dvFirst() { return DV.who === 'all' ? 'an athlete' : DV.who.split(' ')[0]; }
function dvLow(l) { return /^[A-Z][a-z]/.test(l) ? l.charAt(0).toLowerCase() + l.slice(1) : l; }   // keeps P2, RSI
function dvSay(x, y, c) {
  var X = jpM(x), Y = DV_Y.find(function (q) { return q.k === y; });
  if (c.lvl === 'few') return 'Only ' + c.n + ' two-week windows have both a jump test and game results. It needs at least ' + DV_MIN + '.';
  var step = (sciNoise(DV.who === 'all' ? '' : DV.who, x, 'CMJ') || {}).band || X.step, dy = Math.abs(c.slope * step);
  if (c.lvl === 'no') return 'No clear link. ' + X.label + ' going up or down says little about ' + Y.label.toLowerCase() + ' here.';
  return (c.lvl === 'yes' ? 'Linked. ' : 'Maybe, could still be chance. ') + 'In weeks when ' + dvFirst() + (DV.who === 'all' ? ' is' : ' was') + ' above his own average ' + dvLow(X.label) + ', ' + Y.label.toLowerCase() + ' tended to be ' + (c.r > 0 ? 'higher' : 'lower') + ' too: about ' + dy.toFixed(Y.dec) + ' ' + Y.unit + ' per ' + jpFmt(X, step) + ' ' + X.unit + '.';
}
function dvPlot(x, y, c) {
  if (c.P.length < 3) return ''; var X = jpM(x), Y = DV_Y.find(function (q) { return q.k === y; }), W = 560, H = 260, l = 52, b = 40;
  var mx = Math.max.apply(0, c.P.map(function (p) { return Math.abs(p.dx); })) * 1.08, my = Math.max.apply(0, c.P.map(function (p) { return Math.abs(p.dy); })) * 1.08;
  var px = function (v) { return l + (W - l - 10) * (v + mx) / (2 * mx); }, py = function (v) { return 8 + (H - b - 8) * (my - v) / (2 * my); }, sg = function (v, d) { return (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(d); };
  var e = c.slope != null ? Math.min(mx, Math.abs(c.slope) > 0 ? my / Math.abs(c.slope) : mx) : 0;
  return '<svg class="ps-svg" style="max-width:560px" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + escHtml(Y.label + ' against ' + X.label + ', each dot two weeks') + '"><line x1="' + l + '" x2="' + (W - 10) + '" y1="' + py(0) + '" y2="' + py(0) + '" stroke="rgba(255,255,255,.18)"/><line x1="' + px(0) + '" x2="' + px(0) + '" y1="8" y2="' + (H - b) + '" stroke="rgba(255,255,255,.18)"/>'
    + c.P.map(function (p) { return '<circle cx="' + px(p.dx).toFixed(1) + '" cy="' + py(p.dy).toFixed(1) + '" r="3.4" fill="#aeb6c6" fill-opacity=".6"><title>' + escHtml(p.n + ', ' + tvFmt(sciAdd('2020-01-06', +p.w.split('|')[1] * 14)) + ' ' + p.s + ': ' + jpFmt(X, p.x) + ' ' + X.unit + ', ' + p.y.toFixed(Y.dec) + ' ' + Y.unit) + '</title></circle>'; }).join('')
    + (c.slope != null && c.lvl !== 'no' ? '<line x1="' + px(-e) + '" y1="' + py(-e * c.slope) + '" x2="' + px(e) + '" y2="' + py(e * c.slope) + '" stroke="#ff6a13" stroke-width="2.5"/>' : '')
    + '<text x="' + (l - 6) + '" y="' + (py(my) + 12) + '" text-anchor="end">' + sg(my, Y.dec) + '</text><text x="' + (l - 6) + '" y="' + py(-my) + '" text-anchor="end">' + sg(-my, Y.dec) + '</text><text x="' + l + '" y="' + (H - 22) + '">' + sg(-mx, X.dec) + '</text><text x="' + (W - 10) + '" y="' + (H - 22) + '" text-anchor="end">' + sg(mx, X.dec) + '</text>'
    + '<text x="' + px(0) + '" y="' + (H - 6) + '" text-anchor="middle">' + escHtml(X.label + ' vs his season average (' + X.unit + ')') + '</text></svg>';
}
function dvPick(x, y) { DV.cell = [x, y]; dvRender(); }
function dvWho(v) { DV.who = v; DV.cell = null; dvRender(); }
function dvRender() {
  var el = document.getElementById('dash-drives'); if (!el) return;
  if (!JP.data) { el.innerHTML = '<div class="tw-none">Loading jump tests…</div>'; return; }
  var names = tvRoster().filter(function (n) { var p = dvPairs(n); return Object.keys(p).some(function (k) { return p[k].P.length; }); });
  if (DV.who !== 'all' && names.indexOf(DV.who) < 0) DV.who = 'all';
  var best = null, T = {}; DV_X.forEach(function (x) { DV_Y.forEach(function (y) { var c = T[x + y.k] = dvData(x, y.k); var w = c.r == null ? -1 : { yes: 2, maybe: 1, no: 0 }[c.lvl] + Math.abs(c.r); if (w >= 0 && (!best || w > best[2])) best = [x, y.k, w]; }); });
  var sel = DV.cell || (best ? [best[0], best[1]] : ['jh', 'spd']), sc = T[sel[0] + sel[1]], word = { yes: 'Linked', maybe: 'Maybe', no: 'No clear link', few: 'Not enough data' };
  el.innerHTML = '<div class="tw-h"><div><div class="tw-t">What Moves Together</div><div class="tw-s">When his jump numbers go up, does he run or hit better? Each athlete is compared with himself.</div></div>'
    + '<label class="tw-f" style="margin:0"><span class="rd-l" style="margin:0">Athlete</span><select onchange="dvWho(this.value)"><option value="all">Whole roster</option>' + names.map(function (n) { return '<option' + (DV.who === n ? ' selected' : '') + '>' + escHtml(n) + '</option>'; }).join('') + '</select></label></div>'
    + '<div class="dv-2"><table class="dv-t"><thead><tr><th>Jump quality</th>' + DV_Y.map(function (y) { return '<th>' + y.label + '</th>'; }).join('') + '</tr></thead><tbody>'
    + DV_X.map(function (x) { return '<tr><th scope="row">' + escHtml(jpM(x).label) + '</th>' + DV_Y.map(function (y) { var c = T[x + y.k], on = sel[0] === x && sel[1] === y.k; return '<td><button type="button" class="dv-c ' + c.lvl + (on ? ' on' : '') + '" aria-pressed="' + on + '" onclick="dvPick(\'' + x + '\',\'' + y.k + '\')"><b>' + word[c.lvl] + '</b><small>' + (c.r == null ? c.n + ' windows' : (c.r < 0 ? '−' : '+') + Math.abs(c.r).toFixed(2)) + '</small></button></td>'; }).join('') + '</tr>'; }).join('')
    + '</tbody></table><section class="dv-d" aria-live="polite"><b>' + escHtml(jpM(sel[0]).label + ' and ' + DV_Y.find(function (y) { return y.k === sel[1]; }).label.toLowerCase()) + '</b><p>' + escHtml(dvSay(sel[0], sel[1], sc)) + '</p>' + dvPlot(sel[0], sel[1], sc)
    + '<div class="ps-note">' + sc.n + ' two-week windows' + (DV.who === 'all' ? ', ' + sc.who + ' athletes' : '') + (sc.r != null ? ' · correlation ' + sc.r.toFixed(2) + ', likely range ' + sc.lo.toFixed(2) + ' to ' + sc.hi.toFixed(2) : '') + '</div></section></div>'
    + '<div class="ps-note" style="max-width:760px;margin-top:16px">Moving together doesn\'t mean one causes the other. Fatigue, injury or the time of year can move both. “Linked” is held to a stricter standard because 24 pairs are checked at once.</div>';
}
Hooks.on('dash:tab', function (t) { if (t !== 'drives') return; dvRender(); if (!JP.data && typeof jpLoad === 'function') jpLoad().then(dvRender); }, 'what moves together');
Hooks.on('data:loaded', function () { DV.cache = {}; }, 'what moves together');
Hooks.on('sci:changed', function () { DV.cache = {}; if (currentDashTab === 'drives') dvRender(); }, 'what moves together');
(function () {
  var st = document.createElement('style'); st.textContent = `
.dv-2{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:28px;align-items:start}.dv-t{border-collapse:collapse;width:100%}.dv-t th{font-size:13px;font-weight:600;color:var(--text2);text-align:left;padding:8px 6px 8px 0}.dv-t tbody th{font-weight:500;color:var(--text)}.dv-t tr{border-bottom:1px solid var(--border)}.dv-t td{padding:3px 4px 3px 0}
.dv-c{width:100%;text-align:left;background:none;border:1px solid transparent;border-radius:8px;padding:6px 0 6px 6px;white-space:nowrap;cursor:pointer;color:var(--text3);font-size:12px;line-height:1.3}.dv-c:hover{background:rgba(255,255,255,.05)}.dv-c b{font-size:13px;font-weight:500;margin-right:7px}.dv-c small{font-size:12px}.dv-c.yes{background:rgba(255,255,255,.12);color:var(--text)}.dv-c.yes b{font-weight:700;color:#fff}.dv-c.maybe{color:var(--text2)}.dv-c.on{border-color:var(--mw-accent)}
.dv-d b{font-size:16px;color:#fff}.dv-d p{font-size:14px;line-height:1.5;color:var(--text);margin:6px 0 12px}@media(max-width:900px){.dv-2{grid-template-columns:1fr}}`;
  document.head.appendChild(st);
})();
