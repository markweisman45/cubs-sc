// ═════════════════════════════════════════════════════════════════════════════
// Block review — did the block work? One page per program block:
//   Completion — sessions done, missed, pain, session RPE load
//   Strength   — est. 1RM on each logged lift, first vs last session (Epley, ≤12 reps)
//   Jump       — CMJ at the start vs the end of the block (VALD)
//   Sprint     — 10 / 30 yd home tests and tracked top speed, start vs end
// The coach picks which of these count for each block (a locked-out remote
// athlete may only have lifts) — saved per block in cubs_sc_block_review_v1.
// Open with brOpen(programRowId) — Team view and the Inbox "block ends" item.
// ═════════════════════════════════════════════════════════════════════════════
var BR_KEY = 'cubs_sc_block_review_v1';
var BR_METRICS = [
  { k: 'comp', label: 'Completion', ico: '✅' },
  { k: 'lift', label: 'Strength', ico: '🏋️' },
  { k: 'jump', label: 'Jump', ico: '🦘' },
  { k: 'sprint', label: 'Sprint', ico: '⚡' }
];
function brAll() { try { return JSON.parse(localStorage.getItem(BR_KEY) || '{}') || {}; } catch (e) { return {}; } }
function brSaveAll(o) { if (typeof lsSave === 'function') lsSave(BR_KEY, JSON.stringify(o), 'block reviews'); else localStorage.setItem(BR_KEY, JSON.stringify(o)); if (typeof syncToSupabase === 'function') setTimeout(syncToSupabase, 800); }
function brEsc(s) { return typeof escHtml === 'function' ? escHtml(String(s == null ? '' : s)) : String(s == null ? '' : s); }
function brISO(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function brAdd(iso, n) { var p = iso.split('-'), d = new Date(+p[0], +p[1] - 1, +p[2]); d.setDate(d.getDate() + n); return brISO(d); }
function brFmt(iso) { if (!iso) return '—'; var p = String(iso).split('-'); return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); }
function brDateOf(x) { if (!x) return null; var s = String(x); if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10); var d = new Date(s); return isNaN(d) ? null : brISO(d); }
function brPct(a, b, dir) { return a && b != null ? (b - a) / Math.abs(a) * 100 * (dir || 1) : null; }
// band = his noise band in % (jumps, js/sci.js); without one, ±2% stays the cut-off
function brChg(p, unitTxt, band) {
  if (p == null) return '<span style="color:var(--text3);">—</span>';
  var b = band != null ? band : 2, col = p > b ? '#4ade80' : p < -b ? '#f87171' : 'var(--text2)';
  return '<b style="color:' + col + ';">' + (p > 0 ? '+' : '') + p.toFixed(1) + '%</b>' + (band != null && Math.abs(p) <= b ? ' <span style="color:var(--text3);font-size:11px;">within noise</span>' : '') + (unitTxt ? ' <span style="color:var(--text3);font-size:11px;">' + unitTxt + '</span>' : '');
}

// ── The numbers ─────────────────────────────────────────────────────────────
function brData(row) {
  var name = row.athlete, pb = row.pb || {}, log = row.log || {}, today = brISO(new Date());
  var span = typeof ofSpan === 'function' ? ofSpan(row) : null;
  if (!span) return null;
  var asOf = span.end < today ? span.end : today;
  var win = { from: brAdd(span.start, -10), startTo: brAdd(span.start, 6), endFrom: brAdd(asOf, -13), to: brAdd(asOf, span.end < today ? 7 : 0) };
  // Completion
  var sched = 0, toDate = 0, done = 0, missed = 0, pain = [], au = 0, rpes = [], mins = [];
  (pb.weekData || []).forEach(function (wk, wi) {
    (wk.days || []).forEach(function (d, di) {
      if (!TC.dayHasWork(d)) return;
      sched++;
      var dt = TC.dayDate(pb, wi, di), iso = dt ? brISO(dt) : null, dd = log['day:' + wi + '-' + di] || {};
      // Due = days before today, plus today once it's finished (today isn't missed yet)
      if (iso && (iso < today || (iso === today && dd.done))) { toDate++; if (dd.done) done++; else missed++; }
      else if (dd.done) { toDate++; done++; }
      if (dd.done && dd.rpe && dd.min) { au += dd.rpe * dd.min; rpes.push(+dd.rpe); mins.push(+dd.min); }
      if (dd.pain) pain.push({ date: dd.date, areas: (dd.pain.areas || []).join(', '), level: dd.pain.level });
    });
  });
  var comp = { sched: sched, toDate: toDate, done: done, missed: missed, pain: pain, au: Math.round(au), rpe: rpes.length ? rpes.reduce(function (a, b) { return a + b; }, 0) / rpes.length : null, min: mins.length ? Math.round(mins.reduce(function (a, b) { return a + b; }, 0) / mins.length) : null, nRpe: rpes.length };
  // Strength — est. 1RM per lift, first vs last logged session (any lift with weight + reps logged)
  var lifts = [];
  var ls = brLiftSessions(pb, log);
  Object.keys(ls).forEach(function (id) {
    var s = ls[id]; if (!s.length) return;
    var first = s[0], last = s[s.length - 1];
    var base = first.base || (typeof get1RM === 'function' ? get1RM(name, first.name) : null);
    lifts.push({ name: first.name, n: s.length, first: first.e1rm, last: last.e1rm, base: base || null, chg: s.length >= 2 ? brPct(first.e1rm, last.e1rm) : null,
      firstW: 'Wk ' + (first.wi + 1) + ' ' + ((((pb.weekData[first.wi] || {}).days || [])[first.di] || {}).day || ''), lastW: 'Wk ' + (last.wi + 1) + ' ' + ((((pb.weekData[last.wi] || {}).days || [])[last.di] || {}).day || '') });
  });
  lifts.sort(function (a, b) { return b.n - a.n || b.last - a.last; });
  // Jump — CMJ tests from VALD
  var jump = null, tests = [];
  if (typeof JP !== 'undefined' && JP.data && JP.data.players && Array.isArray(JP.data.players[name])) {
    tests = JP.data.players[name].filter(function (t) { return t.t === 'CMJ' && t.v && t.v.jh != null && t.d >= win.from && t.d <= win.to; });
    var pre = tests.filter(function (t) { return t.d <= win.startTo; }), post = tests.filter(function (t) { return t.d >= win.endFrom && t.d > win.startTo; });
    var avg = function (arr, k) { var v = arr.map(function (t) { return t.v[k]; }).filter(function (x) { return x != null; }); return v.length ? v.reduce(function (a, b) { return a + b; }, 0) / v.length : null; };
    jump = { n: tests.length, pre: pre, post: post, keys: ['jh', 'rsi', 'ppbm'].map(function (k) { var m = JP_M.find(function (x) { return x.k === k; }); var a = avg(pre, k), b = avg(post, k); return { k: k, m: m, a: a, b: b, chg: a != null && b != null ? brPct(a, b, m.dir) : null }; }) };
  }
  // Sprint — home tests (lower is better) and tracked top speed
  var home = typeof ofTests === 'function' ? ofTests(name).filter(function (t) { return t.date >= win.from && t.date <= win.to; }).sort(function (a, b) { return a.date < b.date ? -1 : 1; }) : [];
  var firstLast = function (f) { var v = home.filter(function (t) { return parseFloat(t[f]) > 0; }); return v.length ? { a: parseFloat(v[0][f]), ad: v[0].date, b: parseFloat(v[v.length - 1][f]), bd: v[v.length - 1].date, n: v.length } : null; };
  var t10 = firstLast('t10'), t30 = firstLast('t30');
  var he = (typeof heRunsData !== 'undefined' && heRunsData[name] || []).map(function (r) { return { d: brDateOf(r.date), v: parseFloat(r.speed) }; }).filter(function (r) { return r.d && r.v > 0 && r.d >= win.from && r.d <= win.to; });
  var heA = he.filter(function (r) { return r.d <= win.startTo; }), heB = he.filter(function (r) { return r.d >= win.endFrom && r.d > win.startTo; });
  var mx = function (a) { return a.length ? Math.max.apply(null, a.map(function (r) { return r.v; })) : null; };
  var sprint = { t10: t10, t30: t30, he: { a: mx(heA), b: mx(heB), n: he.length } };
  return { name: name, row: row, span: span, asOf: asOf, win: win, comp: comp, lifts: lifts, jump: jump, sprint: sprint, live: span.end >= today };
}

// Best e1RM per lift per session from every set he logged with a weight and 1–12 reps
function brLiftSessions(pb, log) {
  var out = {};
  (pb.weekData || []).forEach(function (wk, wi) {
    (wk.days || []).forEach(function (day, di) {
      (day.blocks || []).forEach(function (b, bi) {
        if (b.blockType === 'session-header') return;
        (b.exercises || []).filter(function (e) { return e && e.name; }).forEach(function (ex, ei) {
          var best = null;
          for (var s = 0; s < 12; s++) {
            var e = log[wi + '-' + di + '-' + bi + '-' + ei + '-' + s];
            if (!e || !e.done) continue;
            var v = TC.epley(e.weight, e.actual_reps);
            if (v && (!best || v > best)) best = v;
          }
          if (!best) return;
          var id = ex.liftKey || String(ex.name).trim().toLowerCase();
          (out[id] = out[id] || []).push({ wi: wi, di: di, e1rm: best, name: ex.name, base: parseFloat(ex.base1RM) || null });
        });
      });
    });
  });
  return out;
}
// What has data (used for the default ticks)
function brHas(D) {
  return {
    comp: true,
    lift: D.lifts.some(function (l) { return l.n >= 2; }),
    jump: !!(D.jump && D.jump.pre.length && D.jump.post.length),
    sprint: !!((D.sprint.t10 && D.sprint.t10.n >= 2) || (D.sprint.t30 && D.sprint.t30.n >= 2) || (D.sprint.he.a && D.sprint.he.b))
  };
}
function brPrefs(rowId, D) {
  var all = brAll(), p = all[rowId];
  if (p && p.metrics) return p;
  var h = brHas(D); return { metrics: { comp: 1, lift: 1, jump: h.jump ? 1 : 0, sprint: h.sprint ? 1 : 0 }, note: '' };
}
function brToggle(rowId, k) {
  var all = brAll(), row = (typeof PROGRAM_ROWS !== 'undefined' ? PROGRAM_ROWS : []).find(function (r) { return String(r.id) === String(rowId); });
  var D = row ? brData(row) : null; if (!D) return;
  var p = brPrefs(rowId, D); p.metrics[k] = p.metrics[k] ? 0 : 1; all[rowId] = p; brSaveAll(all); brOpen(rowId);
}
function brNote(rowId, v) { var all = brAll(), row = (PROGRAM_ROWS || []).find(function (r) { return String(r.id) === String(rowId); }); var D = row ? brData(row) : null; if (!D) return; var p = brPrefs(rowId, D); p.note = String(v || '').slice(0, 2000); all[rowId] = p; brSaveAll(all); }

// ── The page ────────────────────────────────────────────────────────────────
function brSection(ico, title, sub, body) {
  return '<div style="margin-top:14px;padding:14px;border:1px solid var(--border2);border-radius:10px;background:rgba(255,255,255,.02);">'
    + '<div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px;margin-bottom:8px;"><div style="font-size:14px;font-weight:800;color:#fff;">' + ico + ' ' + title + '</div><div style="font-size:11px;color:var(--text3);">' + sub + '</div></div>' + body + '</div>';
}
function brHTML(D, P) {
  var c = D.comp, today = brISO(new Date()), td = 'padding:6px 8px;border-bottom:1px solid var(--border);font-size:12px;';
  var h = '';
  var chips = BR_METRICS.map(function (m) {
    var on = !!P.metrics[m.k];
    return '<button onclick="brToggle(\'' + String(D.row.id).replace(/'/g, "\\'") + '\',\'' + m.k + '\')" style="padding:6px 12px;border-radius:100px;font-size:12px;font-weight:700;cursor:pointer;border:1px solid ' + (on ? '#60a5fa' : 'var(--border2)') + ';background:' + (on ? 'rgba(96,165,250,.16)' : 'transparent') + ';color:' + (on ? '#fff' : 'var(--text3)') + ';">' + (on ? '✓ ' : '') + m.ico + ' ' + m.label + '</button>';
  }).join('');
  h += '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;"><span style="font-size:11px;color:var(--text3);margin-right:4px;">Counts for this block:</span>' + chips + '</div>';
  if (P.metrics.comp) {
    var pct = c.toDate ? Math.round(c.done / c.toDate * 100) : null;
    h += brSection('✅', 'Completion', D.live ? 'so far · ' + c.toDate + ' of ' + c.sched + ' sessions due' : c.sched + ' sessions',
      '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;">'
      + [[pct == null ? '—' : pct + '%', 'sessions done', pct == null ? '' : pct >= 85 ? '#4ade80' : pct >= 65 ? '#f59e0b' : '#f87171'], [c.done + '/' + c.toDate, 'done / due', ''], [c.missed, 'missed', c.missed ? '#f59e0b' : ''], [c.pain.length, 'pain reports', c.pain.length ? '#f87171' : '']]
        .map(function (x) { return '<div><div style="font-family:\'Bebas Neue\',sans-serif;font-size:28px;line-height:1;color:' + (x[2] || '#fff') + ';">' + x[0] + '</div><div style="font-size:11px;color:var(--text3);">' + x[1] + '</div></div>'; }).join('') + '</div>'
      + '<div style="font-size:12px;color:var(--text2);margin-top:10px;">' + (c.nRpe ? 'Session load ' + c.au.toLocaleString() + ' AU over ' + c.nRpe + ' rated sessions · avg RPE ' + c.rpe.toFixed(1) + ' · avg ' + c.min + ' min' : 'No session RPE logged yet.') + '</div>'
      + (c.pain.length ? '<div style="font-size:12px;color:#fca5a5;margin-top:6px;">🚩 ' + c.pain.map(function (p) { return brEsc(brFmt(p.date) + ' ' + (p.areas || 'pain') + (p.level ? ' ' + p.level + '/10' : '')); }).join(' · ') + '</div>' : ''));
  }
  if (P.metrics.lift) {
    var L = D.lifts.filter(function (l) { return l.n >= 2; }).slice(0, 8), one = D.lifts.filter(function (l) { return l.n === 1; });
    h += brSection('🏋️', 'Strength', 'est. 1RM from his logged sets (Epley, ≤12 reps) · first vs last session',
      L.length ? '<table style="width:100%;border-collapse:collapse;"><tr style="color:var(--text3);font-size:10px;text-transform:uppercase;letter-spacing:.05em;text-align:left;"><th style="' + td + '">Lift</th><th style="' + td + '">Sessions</th><th style="' + td + '">First</th><th style="' + td + '">Last</th><th style="' + td + '">Change</th><th style="' + td + '">Tested 1RM</th></tr>'
        + L.map(function (l) { return '<tr><td style="' + td + 'color:#fff;font-weight:600;">' + brEsc(l.name) + '</td><td style="' + td + '">' + l.n + '</td><td style="' + td + '">' + Math.round(l.first) + ' <span style="color:var(--text3);font-size:10px;">' + l.firstW + '</span></td><td style="' + td + '">' + Math.round(l.last) + ' <span style="color:var(--text3);font-size:10px;">' + l.lastW + '</span></td><td style="' + td + '">' + brChg(l.chg) + '</td><td style="' + td + 'color:var(--text3);">' + (l.base ? Math.round(l.base) : '—') + '</td></tr>'; }).join('') + '</table>'
        + (one.length ? '<div style="font-size:11px;color:var(--text3);margin-top:6px;">Logged once (no change yet): ' + one.slice(0, 6).map(function (l) { return brEsc(l.name); }).join(', ') + '</div>' : '')
      : '<div style="font-size:12px;color:var(--text3);">No loaded lift logged in two sessions yet — this needs weights entered on his link.' + (one.length ? ' Logged once: ' + one.slice(0, 6).map(function (l) { return brEsc(l.name); }).join(', ') + '.' : '') + '</div>');
  }
  if (P.metrics.jump) {
    var J = D.jump;
    var jb = !J ? '<div style="font-size:12px;color:var(--text3);">Jump data still loading — reopen in a moment.</div>'
      : (J.pre.length && J.post.length)
        ? '<table style="width:100%;border-collapse:collapse;"><tr style="color:var(--text3);font-size:10px;text-transform:uppercase;letter-spacing:.05em;text-align:left;"><th style="' + td + '">CMJ</th><th style="' + td + '">Start (' + J.pre.length + ')</th><th style="' + td + '">End (' + J.post.length + ')</th><th style="' + td + '">Change</th></tr>'
          + J.keys.filter(function (x) { return x.a != null && x.b != null; }).map(function (x) { return '<tr><td style="' + td + 'color:#fff;font-weight:600;">' + brEsc(x.m.label) + '</td><td style="' + td + '">' + x.a.toFixed(x.m.dec) + ' ' + brEsc(x.m.unit) + '</td><td style="' + td + '">' + x.b.toFixed(x.m.dec) + ' ' + brEsc(x.m.unit) + '</td><td style="' + td + '">' + brChg(x.chg, '', typeof sciBandPct === 'function' ? sciBandPct(D.name, x.k, 'CMJ') : null) + '</td></tr>'; }).join('') + '</table>'
        : '<div style="font-size:12px;color:var(--text3);">' + (J.n ? J.n + ' CMJ in this window, but not at both the start (by ' + brFmt(D.win.startTo) + ') and the end (from ' + brFmt(D.win.endFrom) + ').' : 'No CMJ tests between ' + brFmt(D.win.from) + ' and ' + brFmt(D.win.to) + '.') + ' Test him at the start and end of the block, or untick Jump for this block.</div>';
    h += brSection('🦘', 'Jump', 'average of the tests in the first week vs the last two weeks · coloured only beyond his noise band', jb);
  }
  if (P.metrics.sprint) {
    var S = D.sprint, rowsS = [];
    if (S.t10 && S.t10.n >= 2) rowsS.push(['10 yd (home test)', S.t10.a.toFixed(2) + 's · ' + brFmt(S.t10.ad), S.t10.b.toFixed(2) + 's · ' + brFmt(S.t10.bd), brPct(S.t10.a, S.t10.b, -1)]);
    if (S.t30 && S.t30.n >= 2) rowsS.push(['30 yd (home test)', S.t30.a.toFixed(2) + 's · ' + brFmt(S.t30.ad), S.t30.b.toFixed(2) + 's · ' + brFmt(S.t30.bd), brPct(S.t30.a, S.t30.b, -1)]);
    if (S.he.a && S.he.b) rowsS.push(['Top speed (tracked)', S.he.a.toFixed(1) + ' ft/s', S.he.b.toFixed(1) + ' ft/s', brPct(S.he.a, S.he.b, 1)]);
    h += brSection('⚡', 'Sprint', 'first vs last test · faster = green',
      rowsS.length ? '<table style="width:100%;border-collapse:collapse;"><tr style="color:var(--text3);font-size:10px;text-transform:uppercase;letter-spacing:.05em;text-align:left;"><th style="' + td + '">Test</th><th style="' + td + '">Start</th><th style="' + td + '">End</th><th style="' + td + '">Change</th></tr>'
        + rowsS.map(function (r) { return '<tr><td style="' + td + 'color:#fff;font-weight:600;">' + r[0] + '</td><td style="' + td + '">' + r[1] + '</td><td style="' + td + '">' + r[2] + '</td><td style="' + td + '">' + brChg(r[3]) + '</td></tr>'; }).join('') + '</table>'
        : '<div style="font-size:12px;color:var(--text3);">No sprint test at both ends of this block. Remote athletes can log a 10 or 30 yd time on their link (Profile → Home test), or untick Sprint for this block.</div>');
  }
  if (!BR_METRICS.some(function (m) { return P.metrics[m.k]; })) h += '<div style="margin-top:14px;font-size:12px;color:var(--text3);">Pick at least one measure above.</div>';
  h += '<div style="margin-top:14px;"><div style="font-size:12px;font-weight:700;color:var(--text2);margin-bottom:4px;">Coach notes</div><textarea oninput="brNote(\'' + String(D.row.id).replace(/'/g, "\\'") + '\',this.value)" rows="3" placeholder="What worked, what to change next block" style="width:100%;box-sizing:border-box;padding:8px 10px;border-radius:8px;border:1px solid var(--border2);background:var(--bg3);color:#fff;font-size:12px;font-family:inherit;">' + brEsc(P.note || '') + '</textarea></div>';
  return h;
}
function brSummaryText(D, P) {
  var c = D.comp, out = [D.name + ' — ' + (D.row.name || 'Block') + ' (' + brFmt(D.span.start) + ' – ' + brFmt(D.span.end) + ')'];
  if (P.metrics.comp) out.push('Completion: ' + c.done + '/' + c.toDate + ' sessions' + (c.toDate ? ' (' + Math.round(c.done / c.toDate * 100) + '%)' : '') + (c.missed ? ', ' + c.missed + ' missed' : '') + (c.pain.length ? ', ' + c.pain.length + ' pain reports' : '') + (c.nRpe ? '; avg session RPE ' + c.rpe.toFixed(1) : ''));
  if (P.metrics.lift) { var L = D.lifts.filter(function (l) { return l.n >= 2 && l.chg != null; }).slice(0, 5); out.push('Strength (est. 1RM): ' + (L.length ? L.map(function (l) { return l.name + ' ' + Math.round(l.first) + '→' + Math.round(l.last) + ' (' + (l.chg > 0 ? '+' : '') + l.chg.toFixed(1) + '%)'; }).join('; ') : 'not enough logged sets')); }
  if (P.metrics.jump) { var J = D.jump, k = J && J.keys.filter(function (x) { return x.chg != null; }); out.push('Jump (CMJ): ' + (k && k.length ? k.map(function (x) { return x.m.label + ' ' + x.a.toFixed(x.m.dec) + '→' + x.b.toFixed(x.m.dec) + ' ' + x.m.unit + ' (' + (x.chg > 0 ? '+' : '') + x.chg.toFixed(1) + '%)'; }).join('; ') : 'no start/end tests')); }
  if (P.metrics.sprint) { var S = D.sprint, s = []; if (S.t10 && S.t10.n >= 2) s.push('10 yd ' + S.t10.a.toFixed(2) + '→' + S.t10.b.toFixed(2) + 's'); if (S.t30 && S.t30.n >= 2) s.push('30 yd ' + S.t30.a.toFixed(2) + '→' + S.t30.b.toFixed(2) + 's'); if (S.he.a && S.he.b) s.push('top speed ' + S.he.a.toFixed(1) + '→' + S.he.b.toFixed(1) + ' ft/s'); out.push('Sprint: ' + (s.length ? s.join('; ') : 'no start/end tests')); }
  if (P.note) out.push('Notes: ' + P.note);
  return out.join('\n');
}
function brCopy(rowId) {
  var row = (PROGRAM_ROWS || []).find(function (r) { return String(r.id) === String(rowId); }); var D = row ? brData(row) : null; if (!D) return;
  var txt = brSummaryText(D, brPrefs(rowId, D));
  (navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(txt) : Promise.reject()).then(function () { if (typeof showStatus === 'function') showStatus('📋 Block summary copied'); }, function () { prompt('Copy the summary:', txt); });
}
function brOpen(rowId) {
  var go = function () {
    var row = (typeof PROGRAM_ROWS !== 'undefined' ? PROGRAM_ROWS : []).find(function (r) { return String(r.id) === String(rowId); });
    if (!row) { if (typeof showStatus === 'function') showStatus('⚠️ Program not found'); return; }
    var D = brData(row); if (!D) { if (typeof showStatus === 'function') showStatus('⚠️ This program has no start date'); return; }
    var P = brPrefs(rowId, D);
    var m = document.getElementById('blockReviewModal');
    if (!m) { m = document.createElement('div'); m.id = 'blockReviewModal'; m.className = 'modal-overlay'; m.style.display = 'none'; document.body.appendChild(m); }
    var scroll = m.querySelector('.modal-box') ? m.querySelector('.modal-box').scrollTop : 0;
    m.innerHTML = '<div class="modal-box" style="width:820px;max-width:96vw;max-height:90vh;overflow:auto;">'
      + '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;margin-bottom:12px;"><div>'
      + '<div style="font-family:\'Bebas Neue\',sans-serif;font-size:24px;letter-spacing:1px;color:#6BA3F8;line-height:1;">📊 Block review · ' + brEsc(D.name) + '</div>'
      + '<div style="font-size:12px;color:var(--text3);margin-top:4px;">' + brEsc(row.name || '') + ' · ' + brFmt(D.span.start) + ' – ' + brFmt(D.span.end) + ' · ' + D.span.weeks + ' wk' + (D.live ? ' · in progress, as of today' : '') + '</div></div>'
      + '<div style="display:flex;gap:6px;"><button onclick="brCopy(\'' + String(rowId).replace(/'/g, "\\'") + '\')" style="padding:6px 10px;border-radius:7px;font-size:12px;font-weight:700;cursor:pointer;background:rgba(255,255,255,.06);border:1px solid var(--border2);color:var(--text2);">📋 Copy summary</button>'
      + '<button onclick="closeModal(\'blockReviewModal\')" style="background:none;border:none;color:var(--text3);font-size:18px;cursor:pointer;">✕</button></div></div>'
      + brHTML(D, P) + '</div>';
    openModal('blockReviewModal');
    var box = m.querySelector('.modal-box'); if (box && scroll) box.scrollTop = scroll;
  };
  var need = [];
  if (typeof JP !== 'undefined' && !JP.data && typeof jpLoad === 'function') need.push(jpLoad().catch(function () {}));
  if ((typeof PROGRAM_ROWS === 'undefined' || !PROGRAM_ROWS.length) && typeof loadProgramRows === 'function') need.push(loadProgramRows().catch(function () {}));
  if (need.length) Promise.all(need).then(go); else go();
}
window.brOpen = brOpen;
