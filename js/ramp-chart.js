// ═══════════════════════════════════════════════════════════════════════════
// Baseball ramp in one picture — throws, swings and sprint yards, week by week, with
// his checkpoints marked.  Prefix rc…  Shared by the coach's Athlete Profile
// (js/ramp-chart-coach.js: card + one-pager) and the athlete's Profile tab. Input = his own days (rampPersonal).
// ═══════════════════════════════════════════════════════════════════════════
var RC_MARKS = [['2027-02-14', 'Feb 14', 'Testing'], ['2027-02-19', 'Feb 19', '3 innings'], ['2027-03-15', 'Mar 15', 'Game-ready'], ['2027-04-01', 'Apr 1', 'Fully ramped']];
function rcTime(s) { var p = s.split('-'); return Date.UTC(+p[0], +p[1] - 1, +p[2]); }
function rcShort(s) { return new Date(rcTime(s)).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }); }
function rcEsc(v) { return String(v == null ? '' : v).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
// lift = { 'YYYY-MM-DD' Monday: sprint yards in his strength program that week }
function rcWeeks(days, lift) {
  var W = [], by = {};
  (days || []).forEach(function (d) {
    var ws = rsMonday(d[0]), w = by[ws]; if (!w) { w = by[ws] = { ws: ws, week: d[2], phase: d[3], throws: 0, swings: 0, yd: 0, lift: 0, toss: 0, lt: false, intent: 0, n: 0 }; W.push(w); }
    w.n++; w.throws += d[15]; w.swings += d[16]; w.yd += d[17]; if (/toss|catch/i.test(d[4])) w.toss = Math.max(w.toss, +d[23] || 0); if (/long toss/i.test(d[4]) || w.week <= 2) w.lt = true; w.intent = Math.max(w.intent, d[9], d[10], d[11]);
  });
  W.forEach(function (w) { w.lift = (lift && lift[w.ws]) || 0; });
  return W;
}
function rcSVG(W, o) {
  o = o || {}; var small = o.w < 500, L = !!o.light, w = o.w || 960, ph = small ? 78 : 92, head = small ? 24 : 26, top = small ? 34 : 40, gap = 14, bot = 22;
  var ink = L ? '#14161D' : '#F2F3F5', mut = L ? '#5B6170' : '#A6ACB8', line = L ? '#D5D8DF' : '#2E323D', bar = '#F97316', alt = L ? '#9AA0AE' : '#5D6474', fs = small ? 11 : 12;
  var t0 = rcTime(W[0].ws), span = W.length * 7 * 864e5, bw = w / W.length, X = function (d) { return (rcTime(d) + 43200000 - t0) / span * w; };
  var P = [['throws', 'Throws'], ['swings', 'Swings'], ['yd', 'Sprint yards']], H = top + P.length * (head + ph + gap) + bot, s = '';
  var marks = RC_MARKS.filter(function (m) { return X(m[0]) > 0 && X(m[0]) <= w; });
  marks.forEach(function (m, i) {
    var x = X(m[0]), end = x > w - 90 || small && i === 0, near = i === 1 && !small ? 6 : 5;
    s += '<line x1="' + x + '" x2="' + x + '" y1="' + (small ? 16 : 6) + '" y2="' + (H - bot) + '" stroke="' + mut + '" stroke-width="1" stroke-dasharray="3 3"/>';
    if (small) s += '<circle cx="' + x + '" cy="8" r="7.5" fill="' + ink + '"/><text x="' + x + '" y="12" font-size="11" font-weight="700" text-anchor="middle" fill="' + (L ? '#fff' : '#14161D') + '">' + (i + 1) + '</text>';
    else { end = end || i === 0; s += '<text x="' + (x + (end ? -near : near)) + '" y="14" font-size="12" font-weight="700" text-anchor="' + (end ? 'end' : 'start') + '" fill="' + ink + '">' + m[1] + '</text><text x="' + (x + (end ? -near : near)) + '" y="28" font-size="12" text-anchor="' + (end ? 'end' : 'start') + '" fill="' + mut + '">' + m[2] + '</text>'; }
  });
  P.forEach(function (p, i) {
    var k = p[0], y0 = top + i * (head + ph + gap) + head + ph, tot = function (x) { return x[k] + (k === 'yd' ? x.lift : 0); }, mx = Math.max.apply(null, W.map(tot).concat(1)), peak = W.map(tot).indexOf(mx);
    s += '<text x="0" y="' + (y0 - ph - 12) + '" font-size="' + (small ? 13 : 14) + '" font-weight="700" fill="' + ink + '"' + (L ? '' : ' paint-order="stroke" stroke="' + (o.bg || '#14161D') + '" stroke-width="4"') + '>' + p[1] + '</text>';
    W.forEach(function (x, j) {
      var v = tot(x), hh = Math.round(v / mx * (ph - 16)), h1 = v ? Math.round(x[k] / mx * (ph - 16)) : 0, bx = j * bw + bw * .14, ww = bw * .72, now = o.now && rsMonday(o.now) === x.ws;
      var tip = 'Week ' + x.week + ' (' + rcShort(x.ws) + '): ' + x[k].toLocaleString() + ' ' + p[1].toLowerCase() + (k === 'yd' && x.lift ? ' in the ramp + ' + x.lift.toLocaleString() + ' in his strength program' : '') + (x.n < 7 ? ' · ' + x.n + ' days' : '');
      s += '<g><title>' + rcEsc(tip) + '</title><rect x="' + (j * bw) + '" y="' + (y0 - ph) + '" width="' + bw + '" height="' + ph + '" fill="transparent"/>';
      if (hh > h1) s += '<rect x="' + bx + '" y="' + (y0 - hh) + '" width="' + ww + '" height="' + (hh - h1) + '" rx="2" fill="' + alt + '"/>';
      if (h1) s += '<rect x="' + bx + '" y="' + (y0 - h1) + '" width="' + ww + '" height="' + h1 + '" rx="2" fill="' + bar + '"/>';
      if (k === 'yd' && o.prog && o.prog.indexOf(x.ws) >= 0 && !x.lift) s += '<rect x="' + (bx + .5) + '" y="' + (y0 - 30) + '" width="' + (ww - 1) + '" height="29.5" rx="2" fill="none" stroke="' + alt + '" stroke-dasharray="3 2"/>';
      else if (v && (!small || j === 0 || j === peak || now)) s += '<text x="' + (bx + ww / 2) + '" y="' + (y0 - hh - 4) + '" font-size="' + fs + '" font-weight="' + (now ? 700 : 500) + '" text-anchor="middle" fill="' + ink + '" paint-order="stroke" stroke="' + (L ? '#fff' : o.bg || '#14161D') + '" stroke-width="3">' + v.toLocaleString() + '</text>';
      s += '</g>';
    });
    s += '<line x1="0" x2="' + w + '" y1="' + y0 + '" y2="' + y0 + '" stroke="' + line + '"/>';
  });
  W.forEach(function (x, j) { if (small && j % 3 && j !== W.length - 1 || small && j === W.length - 2) return; var now = o.now && rsMonday(o.now) === x.ws; s += '<text x="' + (j * bw + bw / 2) + '" y="' + (H - 6) + '" font-size="' + fs + '" font-weight="' + (now ? 700 : 400) + '" text-anchor="middle" fill="' + (now ? ink : mut) + '">' + (small ? 'W' + x.week : rcShort(x.ws)) + '</text>'; });
  var pk = function (k) { return Math.max.apply(null, W.map(function (x) { return x[k]; })); };
  return '<svg viewBox="0 0 ' + w + ' ' + H + '" width="100%" role="img" aria-label="Weekly ramp: throws ' + W[0].throws + ' to a peak of ' + pk('throws') + ', swings ' + W[0].swings + ' to ' + pk('swings') + ', ramp sprint yards ' + W[0].yd + ' to ' + pk('yd') + '" style="display:block;font-family:\'DM Sans\',sans-serif;">' + s + '</svg>';
}
function rcKey(hasLift, prog, light) {
  var c = light ? '#5B6170' : 'var(--text2)', sw = function (st) { return '<i style="display:inline-block;width:11px;height:11px;border-radius:2px;margin:0 6px 0 0;vertical-align:-1px;' + st + '"></i>'; };
  if (!hasLift && !prog) return '';
  return '<div style="font-size:12px;color:' + c + ';margin-top:8px;">' + sw('background:#F97316') + 'Baseball ramp &nbsp; ' + (hasLift ? sw('background:' + (light ? '#9AA0AE' : '#5D6474')) + 'Sprints in his strength program' : sw('border:1px dashed #7E8594') + 'Running is in your strength program') + '</div>';
}

