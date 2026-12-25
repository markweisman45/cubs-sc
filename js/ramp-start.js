// ═══════════════════════════════════════════════════════════════════════════
// Baseball ramp — each athlete's own version of his position group's plan.
// rampPersonal(name, athlete, days) → the days with his starting point applied.
// Pure (no DOM / storage): used by js/ramp.js (coach) and js/ramp-athlete.js (his
// link), so both always show the same numbers. Row layout = RAMP_FIELDS.
//  • RS_START = Mark's answers, Dec 24 2026. athlete.start overrides it.
//      hit: 'ahead'  hitting starts at the week-3 level, back on plan by week 5
//      run: 'program' running is his strength program in weeks it has speed work
//                     (athlete.runWeeks, kept current by js/ramp.js); ramp otherwise
//      run: 'zero'   sprint work starts at 60% of the plan and builds ≤ 18% a week to the plan
//      run: 'build'  sprint work starts at about 3/4 of the plan (no sprints in his current program)
//      all: 'plus'   volume +10% / intent +5 points to start, on plan by week 4
//  • Swings build to his peak-day target (Sheet › Roster › Swings), ≤ 15% a week.
//  • Long toss goes up ≤ 30 ft a session to his cap; no throws to bases those days.
//  • Off the day before Feb 14 testing.
// ═══════════════════════════════════════════════════════════════════════════
var RS_START = {
  'Nico Hoerner': { run: 'program' }, 'Pete Crow-Armstrong': { run: 'program' },
  'Michael Busch': { run: 'program', hit: 'ahead' }, 'BJ Murray': { run: 'program', hit: 'ahead' },
  'Miguel Amaya': { all: 'plus', run: 'build' }, 'Dansby Swanson': { run: 'zero' },
  // no current program from Mark → lower starting point
  'James Triantos': { run: 'zero' }, 'Matt Shaw': { run: 'zero' }, 'Kevin Alcantara': { run: 'zero' }, 'Pedro Ramirez': { run: 'zero' }
};
var RS_F = { date: 0, week: 2, throwing: 4, defense: 5, hitting: 6, running: 7, note: 8, tp: 9, sp: 10, rp: 11, tc: 12, hc: 13, rc: 14, throws: 15, swings: 16, sprintYd: 17, accels: 18, curved: 19, pitches: 20, totalFt: 21, tof: 22, maxThrow: 23 };
var RS_TEST = '2027-02-14', RS_BASE_PEAK = 65;   // 65 = biggest practice day in the Sheet's plan
function rsStart(name, a) { return (a && a.start) || RS_START[name] || {}; }
function rsAddDays(s, n) { var p = s.split('-'), d = new Date(+p[0], +p[1] - 1, +p[2] + n, 12); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function rsMonday(s) { var p = s.split('-'), d = new Date(+p[0], +p[1] - 1, +p[2], 12); return rsAddDays(s, -((d.getDay() + 6) % 7)); }

// ── Hitting text: "Tee 25 + front toss 30 @ 75%" — the swing count ends each part ──
// Live ABs stay as written; only the cage work around them moves.
function rsScaleHit(text, f, was) {
  if (/live ABs/i.test(text) && /cage \d+/.test(text)) {
    var c = +text.match(/cage (\d+)/)[1], v = Math.round(c * f / 5) * 5;
    return { text: text.replace(/cage \d+/, 'cage ' + v), n: was - c + v };
  }
  var sum = 0, parts = text.split(' + ').map(function (p) {
    return p.replace(/(\d+)(?=\s*(?:@[^+]*|\([^)]*\))?$)/, function (n) { var v = Math.max(5, Math.round(+n * f / 5) * 5); sum += v; return v; });
  });
  return { text: parts.join(' + '), n: sum };
}
function rsUp(v, pts, top) { return Math.max(v, Math.min(top, v + pts)); }   // more intent, never past where week 4 sits
function rsBump(text, pts, top) { return text.replace(/(@ ≤?)(\d+)(?:–(\d+))?%/g, function (m, at, x, y) { var lo = rsUp(+x, pts, top), hi = y ? rsUp(+y, pts, top) : 0; return at + lo + (hi > lo ? '–' + hi : '') + '%'; }); }
function rsPct(v, pts, top) { return v ? rsUp(Math.round(v * 100), pts, top) / 100 : 0; }

// ── Running text → sprint yards the way the Sheet counts them (a 10 yd fly = 30 with its build-up) ──
function rsRunYd(text) {
  var y = 0; if (/^Tempo/.test(text)) return 0;
  text.split(' + ').forEach(function (p) {
    if (/accel-decel|decel-to-stick|^Steal|banana/.test(p)) return;
    var m = p.match(/(\d+)×\s*(?:curved )?(\d+) yd/); if (m) y += m[1] * (/ fly/.test(p) ? 30 : +m[2]);
  });
  return y;
}
function rsScaleRun(text, f) {
  if (/^Tempo|^Testing|game running/.test(text)) return null;
  var starts = 0, ad = 0, curved = 0, parts = text.split(' + ').map(function (p) {
    if (/decel-to-stick/.test(p)) return p;
    var q = p.replace(/(\d+)×(?=\s*(?:\d+ yd|curved|crossover|shuffle))/, function (m, n) { return Math.max(1, Math.round(n * f)) + '×'; });
    var n = +(q.match(/(\d+)×/) || [])[1] || 0;
    if (/curved/.test(q)) curved += n;
    else if (/accel-decel/.test(q)) { ad += n; starts += n; }
    else if (/accel|crossover|shuffle/.test(q)) starts += n;
    else if (/^Steal starts \d+×/.test(q)) starts += n;
    if (/^(home-to-first|1st-to)/.test(q)) starts += +(q.match(/×(\d+)/) || [])[1] || 0;
    return q;
  });
  parts = parts.map(function (p) { return /decel-to-stick/.test(p) ? p.replace(/\d+×/, Math.max(1, starts - ad) + '×') : p; });   // stops match starts 1:1
  return { text: parts.join(' + '), starts: starts, curved: curved };
}

function rampPersonal(name, a, days) {
  var X = RS_F, S = rsStart(name, a), src = {}, D;
  if (!a || !days || !days.length) return days || [];
  days.forEach(function (d) { src[d[0]] = d; });
  D = days.map(function (d) { return d.slice(); });
  var runWeeks = a.runWeeks || [], cap = +a.cap || 0, longest = 0, weeks = {}, order = [], off = null;

  D.forEach(function (d) {
    var wk = d[X.week];
    // Hitting ahead of the group: weeks 1–2 = week 3, week 3 = week 4, week 4 = week 5
    if (S.hit === 'ahead' && wk >= 1 && wk <= 4) {
      var from = src[rsAddDays(d[0], wk === 1 ? 14 : 7)];
      if (from) ['hitting', 'sp', 'hc', 'swings', 'pitches'].forEach(function (k) { d[X[k]] = from[X[k]]; });
    }
    if (S.all === 'plus' && wk <= 3) {
      var f = wk <= 2 ? 1.1 : 1.05, pts = wk <= 2 ? 5 : 3;
      if (d[X.throws]) { var add = 0; d[X.throwing] = d[X.throwing].replace(/· (\d+)$/, function (m, n) { add = Math.round(n * f) - n; return '· ' + Math.round(n * f); }); d[X.throws] += add; }
      if (d[X.throwing] && !/^Recovery/.test(d[X.throwing])) { d[X.tp] = rsPct(d[X.tp], pts, 80); d[X.throwing] = rsBump(d[X.throwing], pts, 80); }
      if (d[X.swings]) { var h = rsScaleHit(d[X.hitting], f); d[X.hitting] = rsBump(h.text, pts, 85); d[X.swings] = h.n; d[X.sp] = rsPct(d[X.sp], pts, 85); }
      var r = d[X.running] ? rsScaleRun(d[X.running], S.run ? 1 : f) : null;
      if (r) { d[X.sprintYd] += rsRunYd(r.text) - rsRunYd(d[X.running]); d[X.accels] = r.starts; d[X.curved] = r.curved; d[X.running] = rsBump(r.text, pts, 90); d[X.rp] = rsPct(d[X.rp], pts, 90); }
    }
    // Running
    if (S.run === 'program' && runWeeks.indexOf(rsMonday(d[0])) >= 0) {
      if (d[X.running]) {
        d[X.sprintYd] = Math.max(0, d[X.sprintYd] - rsRunYd(d[X.running]));   // fielding routes stay
        if (!d[X.defense]) { d[X.accels] = 0; d[X.curved] = 0; }
        d[X.running] = ''; d[X.rp] = 0; d[X.rc] = 0;
      }
    }
    // Long toss: ≤ 30 ft a session up to his cap, and no throws to bases on those days
    var lt = /long toss/i.test(d[X.throwing]);
    if (lt) {
      var want = d[X.maxThrow] === 'cap' ? cap : +d[X.maxThrow] || 0;
      if (cap && want) {
        var ft = Math.min(want, cap, longest ? longest + 30 : want);
        d[X.throwing] = d[X.throwing].replace(/position cap|\d+ ft/, ft + ' ft'); d[X.maxThrow] = String(ft); longest = Math.max(longest, ft);
      }
      if (/throws to|throw-downs|DP turns|relays|picks|feeds|bare-hand/.test(d[X.defense])) {
        d[X.defense] = d[X.defense].replace(/ \+ (full )?throw-downs[^+]*?(?= \+|$)/, '').replace(/ \+ throws to [^+]*?(?= \+|$)/, '').replace(/ \+ relays ×\d+/, '').replace('DP turns', 'DP footwork') + (/^(\(light\) )?Receiv/.test(d[X.defense]) ? ' — receive and hold, no throws' : ' — field and hold, no throws');
        d[X.tc] = 1;
      }
    }
    if (d[0] === RS_TEST && off) ['throwing', 'hitting', 'tp', 'sp', 'tc', 'hc', 'throws', 'swings', 'maxThrow'].forEach(function (k) { d[X[k]] = off[X[k]]; });
    if (d[0] === RS_TEST && off && a.group === 'Catcher') { d[X.throwing] = d[X.throwing].replace('· 20', '· 15'); d[X.throws] = 15; }   // Saturday's easy catch and tee move here
    if (d[0] === rsAddDays(RS_TEST, -1)) { off = d.slice(); for (var i = X.throwing; i <= X.maxThrow; i++) d[i] = i <= X.note || i === X.maxThrow ? '' : 0; d[X.note] = 'Off'; }
    if (d[0] === RS_TEST) d[X.note] = d[1] === 'B' && (a.track || 'L') === 'L' ? 'Feb 14 — Testing day: ramp checkpoint' : d[X.note];
    if (!weeks[wk]) { weeks[wk] = []; order.push(wk); } weeks[wk].push(d);
  });

  // Week by week: the most of the plan he can take while the week is ≤ up% over the last and ACWR stays ≤ 1.3
  function build(top, first, up, fit) {
    var done = [], prev = 0, prevF = first;
    order.forEach(function (wk) {
      var W = weeks[wk], n = W.length, hi = !prev ? first : n < 7 ? Math.min(top, prevF) : top, lo = Math.min(1, first), f, v;
      var fits = function (v) {
        if (!prev) return true;
        if (v.reduce(function (s, x) { return s + x.n; }, 0) / n > prev * up) return false;
        if (done.length < 28) return true;
        var L = done.concat(v.map(function (x) { return x.n; }));
        for (var i = done.length; i < L.length; i++) { var a7 = 0, c28 = 0; for (var j = 0; j < 28; j++) { c28 += L[i - j]; if (j < 7) a7 += L[i - j]; } if (a7 > 1.29 * c28 / 4) return false; }
        return true;
      };
      for (f = hi; ; f -= 0.02) { v = W.map(function (d) { return fit(d, Math.max(lo, f)); }); if (fits(v) || f <= lo) break; }
      // Round-off room left: bring single days up toward the plan
      if (prev && fits(v)) W.forEach(function (d, i) { for (var g = hi; g > f; g -= 0.05) { var t = v.slice(); t[i] = fit(d, g); if (t[i].n > v[i].n && fits(t)) { v = t; break; } } });
      W.forEach(function (d, i) { if (v[i].set) v[i].set(); done.push(v[i].n); });
      prev = v.reduce(function (s, x) { return s + x.n; }, 0) / n; prevF = Math.max(first, f);
    });
  }
  // Swings build to his own peak day
  if (a.peakSwings > RS_BASE_PEAK) build(a.peakSwings / RS_BASE_PEAK, 1, 1.15, function (d, f) {
    if (!d[X.swings] || f <= 1) return { n: d[X.swings] };
    var h = rsScaleHit(d[X.hitting], f, d[X.swings]); return { n: h.n, set: function () { d[X.hitting] = h.text; d[X.swings] = h.n; } };
  });
  // Sprint work from zero: 60% the first week, then up to the plan
  var from = { zero: 0.6, build: 0.75 }[S.run];
  if (from) build(1, from, 1.18, function (d, f) {
    var z = d[X.running] && f < 1 ? rsScaleRun(d[X.running], f) : null; if (!z) return { n: d[X.sprintYd] };
    var was = rsRunYd(d[X.running]), yd = Math.max(0, Math.round((d[X.sprintYd] - (was ? Math.min(was, d[X.sprintYd]) : 0)) + (was ? Math.min(was, d[X.sprintYd]) * rsRunYd(z.text) / was : 0)));
    return { n: yd, set: function () { d[X.sprintYd] = yd; d[X.accels] = z.starts; d[X.curved] = z.curved; d[X.running] = z.text; } };
  });
  return D;
}
if (typeof globalThis.module === 'object' || typeof require === 'function') globalThis.rsExports = { rampPersonal: rampPersonal, rsRunYd: rsRunYd, rsScaleHit: rsScaleHit, RS_F: RS_F };
