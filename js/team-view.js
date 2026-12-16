// ═════════════════════════════════════════════════════════════════════════════
// Team view — the home screen. One row per athlete with what a coach checks
// first: status, program + week, sessions done this week, last logged, pain,
// session-RPE load vs last week (his ±20% rule), latest jump vs his norm,
// block ending, and (in season) ACWR. Click a row to open the athlete.
// Reads only what other modules already compute:
//   ofStats()            — offseason.js   (program, week, done, missed, pain, readiness, last logged, home tests)
//   PROGRAM_ROWS[].log   — session RPE × minutes from his link
//   JP.rows              — jump-profile.js (latest CMJ vs his 90-day norm)
//   rampWeekCompare()    — ramp.js         (baseball ramp done vs plan)
//   getAthleteStatus()   — in season only  (ACWR / strain light)
// ═════════════════════════════════════════════════════════════════════════════
var TV = { grp: 'all', q: '', sort: 'status', dir: 1, flt: null, loading: false, fetched: false };
var TV_KEY = 'mw_team_view';   // this browser's filters only (not synced)
try { Object.assign(TV, JSON.parse(localStorage.getItem(TV_KEY) || '{}'), { loading: false, flt: null }); } catch (e) {}
function tvSave() { try { localStorage.setItem(TV_KEY, JSON.stringify({ grp: TV.grp, sort: TV.sort, dir: TV.dir })); } catch (e) {} }

function tvEsc(s) { return escHtml(s); }   // js/util.js
function tvJsq(s) { return jsq(s); }   // js/util.js
function tvISO(d) { d = d || new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function tvAdd(iso, n) { var p = iso.split('-'), d = new Date(+p[0], +p[1] - 1, +p[2]); d.setDate(d.getDate() + n); return tvISO(d); }
function tvDays(a, b) { var p = a.split('-'), q = b.split('-'); return Math.round((new Date(+q[0], +q[1] - 1, +q[2]) - new Date(+p[0], +p[1] - 1, +p[2])) / 864e5); }
function tvFmt(iso) { if (!iso) return ''; var p = iso.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); }
function tvAgo(t) { if (!t) return null; var d = Math.floor((Date.now() - t) / 864e5); return d <= 0 ? 'today' : d === 1 ? 'yesterday' : d + 'd ago'; }

function tvGroupOf(name) {
  var p = (typeof PLAYERS !== 'undefined' && PLAYERS[name]) || {};
  if (typeof isClientPos === 'function' && isClientPos(p.pos)) return 'client';
  if (typeof isPitcherPos === 'function' && isPitcherPos(p.pos)) return 'pitcher';
  return 'position';
}
function tvRoster() {
  if (typeof PLAYERS === 'undefined') return [];
  return Object.keys(PLAYERS).filter(function (n) { return !PLAYERS[n].inactive; });
}

// Session-RPE load (RPE × minutes) by day, from every program row's log
function tvSrpeByDay(name) {
  var by = {};
  (typeof PROGRAM_ROWS !== 'undefined' ? PROGRAM_ROWS : []).forEach(function (r) {
    if (r.athlete !== name) return;
    var log = r.log || {};
    Object.keys(log).forEach(function (k) {
      var d = log[k]; if (k.indexOf('day:') !== 0 || !d || !d.done || !d.date) return;
      var rpe = parseFloat(d.rpe), min = parseFloat(d.min); if (!(rpe > 0) || !(min > 0)) return;
      by[d.date] = (by[d.date] || 0) + rpe * min;
    });
  });
  return by;
}
// Finished sessions with NO session load (auto-logged or no RPE / minutes) — this week (0) and last week (1)
function tvNoRpe(name) {
  var t = tvISO(), out = [0, 0];
  (typeof PROGRAM_ROWS !== 'undefined' ? PROGRAM_ROWS : []).forEach(function (r) {
    if (r.athlete !== name) return;
    Object.keys(r.log || {}).forEach(function (k) {
      var d = r.log[k]; if (k.indexOf('day:') !== 0 || !d || !d.done || !d.date) return;
      if (parseFloat(d.rpe) > 0 && parseFloat(d.min) > 0) return;
      var ago = tvDays(d.date, t); if (ago >= 0 && ago < 7) out[0]++; else if (ago >= 7 && ago < 14) out[1]++;
    });
  });
  return out;
}
// Latest pain report in the last 14 days (program logs + ramp logs)
function tvPain(name) {
  var since = tvAdd(tvISO(), -14), best = null;
  (typeof PROGRAM_ROWS !== 'undefined' ? PROGRAM_ROWS : []).forEach(function (r) {
    if (r.athlete !== name) return;
    var log = r.log || {};
    Object.keys(log).forEach(function (k) {
      var d = log[k]; if (k.indexOf('day:') !== 0 || !d || !d.pain || !d.date || d.date < since) return;
      if (!best || d.date > best.date) best = { date: d.date, txt: (d.pain.areas || []).join(', ') || 'pain', level: d.pain.level, id: r.id + '|pain|' + k };
    });
  });
  var rl = typeof rampLogs === 'function' ? (rampLogs()[name] || {}) : {};
  Object.keys(rl).forEach(function (day) {
    var L = rl[day]; if (!L || !L.pain || L.pain === 'none' || day < since) return;
    if (!best || day > best.date) best = { date: day, txt: L.pain === 'arm' ? 'arm / shoulder' : L.pain === 'leg' ? 'hamstring / leg' : 'other', level: null, ramp: true };
  });
  return best;
}
function tvJump(name) {
  if (typeof JP === 'undefined' || !JP.rows) return null;
  var r = JP.rows.find(function (x) { return x.name === name && x.type === 'CMJ'; });
  var m = r && r.metrics && r.metrics.jh; if (!m) return null;
  var rs = r.metrics.rsi && r.metrics.rsi.latest && r.metrics.rsi.latest.d === m.latest.d ? r.metrics.rsi : null;
  var bp = function (k) { return typeof sciBandPct === 'function' ? sciBandPct(name, k, 'CMJ') : null; };
  return { date: m.latest.d, v: m.latest.v, vsNorm: m.vsNorm, band: bp('jh'),
    rsi: rs ? { v: rs.latest.v, vsNorm: rs.vsNorm, band: bp('rsi') } : null };
}
// Athletes Mark has marked "own trainer / external" — not his to program, so not a gap
var TV_EXT_KEY = 'cubs_sc_tv_external_v1';
function tvExternal() { try { return JSON.parse(localStorage.getItem(TV_EXT_KEY) || '{}'); } catch (e) { return {}; } }
function tvSetExternal(name, on) {
  var m = tvExternal(); if (on) m[name] = 1; else delete m[name];
  lsSave(TV_EXT_KEY, JSON.stringify(m), 'Team view · own-trainer list');
  if (typeof syncToSupabase === 'function') setTimeout(syncToSupabase, 800);
  renderTeamView();
}
// Finished sessions (not single sets) across every program he's had
function tvFinished(name) {
  var n = 0, last = 0, lastAuto = false;
  (typeof PROGRAM_ROWS !== 'undefined' ? PROGRAM_ROWS : []).forEach(function (r) {
    if (r.athlete !== name) return;
    var log = r.log || {};
    Object.keys(log).forEach(function (k) {
      var d = log[k]; if (k.indexOf('day:') !== 0 || !d || !d.done) return;
      n++; var t = d.t || (d.date ? new Date(d.date + 'T12:00:00').getTime() : 0); if (t > last) { last = t; lastAuto = !!d.auto; }
    });
  });
  return { n: n, last: last, lastAuto: lastAuto };
}
// Last time he opened his link (program.html marks 'open:YYYY-MM-DD' once a day; not the coach's preview)
function tvOpened(name) {
  var last = 0;
  (typeof PROGRAM_ROWS !== 'undefined' ? PROGRAM_ROWS : []).forEach(function (r) {
    if (r.athlete !== name) return;
    Object.keys(r.log || {}).forEach(function (k) { var v = r.log[k]; if (k.indexOf('open:') === 0 && v && v.t > last) last = v.t; });
  });
  return last;
}
// Display name: drop a leading emoji and the athlete's own name (he's already in the row)
function tvProgName(prog, athlete) {
  var s = String(prog || '').replace(/^[^A-Za-z0-9(]+/, '').trim();
  var parts = String(athlete || '').toLowerCase().split(/\s+/).filter(Boolean), first = parts[0] || '', last = parts[parts.length - 1] || '';
  var initials = String(athlete || '').toLowerCase().split(/[\s-]+/).filter(Boolean).map(function (x) { return x[0]; }).join('');
  var isHim = function (x) {
    x = x.toLowerCase().trim(); if (!x || /\d/.test(x)) return false;
    var toks = x.split(/[\s.]+/).filter(Boolean);
    return x.replace(/[\s.]/g, '') === initials || toks.indexOf(last) >= 0 || toks.indexOf(first) >= 0 || x === parts.join(' ');
  };
  for (var i = 0; i < 2; i++) {
    var m = s.match(/^(.*?)[\s—–-]*\(([^)]*)\)\s*$/);
    if (m && isHim(m[2])) { s = m[1]; continue; }
    var w = s.match(/^(.*?)[\s—–-]+([A-Za-z.'-]+)\s*$/);
    if (w && w[1] && isHim(w[2])) { s = w[1]; continue; }
    break;
  }
  return s.replace(/[\s—–-]+$/, '').trim() || String(prog || '');
}
function tvRow(name) {
  var t = tvISO(), st = typeof ofStats === 'function' ? ofStats(name) : null;
  var by = tvSrpeByDay(name), w0 = 0, w1 = 0, n0 = 0, n1 = 0;
  Object.keys(by).forEach(function (d) { var ago = tvDays(d, t); if (ago >= 0 && ago < 7) { w0 += by[d]; n0++; } else if (ago >= 7 && ago < 14) { w1 += by[d]; n1++; } });
  var pain = tvPain(name), jump = tvJump(name), off = typeof isOffseason === 'function' ? isOffseason() : true;
  var live = st && st.span && st.span.start <= t && st.span.end >= t;
  var started = st && st.span && st.span.start <= t;
  var fin = tvFinished(name);
  // "Last logged" = last FINISHED session. Sets checked without Finish show as "in progress", not as a log.
  var logAgo = fin.last ? Math.floor((Date.now() - fin.last) / 864e5) : null;
  var actAgo = st && st.lastT ? Math.floor((Date.now() - st.lastT) / 864e5) : null;
  var inProgress = actAgo != null && (logAgo == null || actAgo < logAgo) && actAgo <= 1;
  var sinceStart = started ? tvDays(st.span.start, t) : 0;
  var never = !!(live && !fin.n && sinceStart >= 3);   // never finished a session on any program → onboarding problem
  var gap = logAgo == null ? sinceStart : Math.min(logAgo, sinceStart);
  var notLogging = !!(live && !never && fin.n && gap >= 3);
  var ending = !!(st && !st.queued && st.daysLeft >= 0 && st.daysLeft <= 7);
  var ended = !!(st && st.daysLeft < 0);
  // % change only when both weeks have at least 2 logged sessions — one or two logs is noise
  // …and only when every finished session in both weeks has RPE × minutes — otherwise the total is partial
  var noRpe = tvNoRpe(name), partial = !!(noRpe[0] || noRpe[1]);
  var loadChg = w0 > 0 && w1 > 0 && n0 >= 2 && n1 >= 2 && !partial ? (w0 - w1) / w1 : null;
  var external = !st && !!tvExternal()[name];
  var jumpStale = !jump || tvDays(jump.date, t) > 30;
  var ramp = null;
  if (typeof rampWeekCompare === 'function' && typeof rampData === 'function' && rampData() && (rampData().athletes || {})[name]) {
    var mon = new Date(); mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7));
    var c = rampWeekCompare(name, tvISO(mon)); if (c && c.workDays) ramp = c;
  }
  var as = null; if (!off && typeof getAthleteStatus === 'function' && tvGroupOf(name) === 'position') { try { as = getAthleteStatus(name); } catch (e) {} }
  // Status light, in tiers so the colour means something:
  //   red   = act today: pain in the last 7 days / red check-in / red in-season status
  //   amber = act this week: never onboarded, no finished session in 7+ days, block ending with nothing next
  //   watch = keep an eye on it: 3–6 days quiet, 2+ missed, load ±20% (on enough logs), ramp soreness
  //   none  = no program
  var why = [], lvl = 'green';
  // pain in the last 7 days = red until handled (Inbox ✓ Done or 🩺 Sent to AT) — then it's watch, marked as seen
  var painSeen = pain && typeof phState === 'function' ? phState(pain.id) : null;
  if (pain) pain.seen = painSeen;
  if (pain && tvDays(pain.date, t) <= 7 && !painSeen) { lvl = 'red'; why.push('Pain: ' + pain.txt + ' (' + tvFmt(pain.date) + ')'); }
  if (st && st.ready && st.ready.level === 'red') { lvl = 'red'; why.push('Red check-in'); }
  if (as && as.status === 'RED') { lvl = 'red'; why = why.concat(as.reasons || ['In-season status red']); }
  var amber = [], watch = [];
  if (never) amber.push('Never logged a session · started ' + tvFmt(st.span.start));
  if (notLogging) (gap >= 7 ? amber : watch).push(logAgo != null && logAgo > sinceStart
    ? 'Nothing since this block started ' + tvFmt(st.span.start)
    : 'No finished session in ' + gap + ' days');
  if (ending) amber.push('Block ends ' + tvFmt(st.span.end) + ' — nothing queued');
  if (inProgress) watch.push('Session started, not finished');
  if (painSeen && tvDays(pain.date, t) <= 7) watch.unshift('Pain: ' + pain.txt + ' (' + tvFmt(pain.date) + ') · ' + (painSeen.how === 'at' ? '🩺 AT notified' : 'seen ✓'));
  if (st && st.missed >= 2 && !never) watch.push(st.missed + ' missed in 14 days');
  if (loadChg != null && Math.abs(loadChg) > 0.2) watch.push('Session load ' + (loadChg > 0 ? '+' : '') + Math.round(loadChg * 100) + '% vs last week');
  if (ramp && ramp.pain.length) watch.push('Ramp soreness');
  if (lvl !== 'red') lvl = amber.length ? 'amber' : watch.length ? 'watch' : lvl;
  why = why.concat(amber, watch);
  if (!st || ended && !st.queued) {
    if (lvl === 'green') lvl = 'none';
    if (!st) why.push(external ? 'Own trainer · external' : 'No program'); else why.push('Last block ended ' + tvFmt(st.span.end));
  }
  return { name: name, grp: tvGroupOf(name), st: st, live: live, started: started, w0: Math.round(w0), w1: Math.round(w1), n0: n0, n1: n1, loadChg: loadChg, pain: pain, jump: jump, jumpStale: jumpStale,
    notLogging: notLogging, never: never, inProgress: inProgress, fin: fin, logAgo: logAgo, actAgo: actAgo, gap: gap, external: external,
    ending: ending, ended: ended, ramp: ramp, noRpe: noRpe, partial: partial, as: as, lvl: lvl, why: why };
}

var TV_ORDER = { red: 0, amber: 1, watch: 2, green: 3, none: 4 };
function tvRows() {
  var rows = tvRoster().map(tvRow).filter(function (r) { return TV.grp === 'all' || r.grp === TV.grp; });
  if (TV.q) { var q = TV.q.toLowerCase(); rows = rows.filter(function (r) { return r.name.toLowerCase().indexOf(q) >= 0; }); }
  var key = {
    status: function (r) { return TV_ORDER[r.lvl] * 1000 + (r.external ? 500 : 0) + (r.why.length ? -r.why.length : 0); },
    name: function (r) { return r.name.split(' ').slice(-1)[0]; },
    week: function (r) { return r.st && r.st.wkSched ? r.st.wkDone / r.st.wkSched : -1; },
    logged: function (r) { return r.logAgo == null ? 9999 : r.logAgo; },
    load: function (r) { return r.w0; },
    jump: function (r) { return r.jump && r.jump.vsNorm != null ? r.jump.vsNorm : -999; },
    block: function (r) { return r.st ? r.st.daysLeft : 9999; }
  }[TV.sort] || function () { return 0; };
  rows.sort(function (a, b) { var x = key(a), y = key(b); return (x < y ? -1 : x > y ? 1 : a.name.localeCompare(b.name)) * TV.dir; });
  return rows;
}

function tvSetSort(k) { if (TV.sort === k) TV.dir = -TV.dir; else { TV.sort = k; TV.dir = 1; } tvSave(); renderTeamView(); }
function tvSetGrp(g) { TV.grp = g; tvSave(); renderTeamView(); }
function tvSetFilter(f) { TV.flt = TV.flt === f ? null : f; renderTeamView(); }
function tvSearch(v) { TV.q = v; renderTeamView(true); }
function tvOpen(name) {
  if (typeof selectPlayer === 'function') selectPlayer(name);
  if (typeof enterApp === 'function') enterApp('dashboard');
}
function tvNudge(name) {
  var r = tvRow(name), first = name.split(' ')[0];
  if (!r.st || typeof llShare !== 'function') return;
  var link = typeof ofAthleteURL === 'function' ? ofAthleteURL(name) : '';
  var msg = r.never
    ? 'Hey ' + first + ' — here\'s your program link. Save it to your home screen (Share → Add to Home Screen) so it\'s one tap away.'
      + ' After each session tap "Did it all as written" (or check off what you did), then Finish — takes 30 seconds. New blocks show up on this same link.' + (link ? '\n' + link : '')
    : 'Hey ' + first + ' — quick reminder to log your sessions on your program link'
      + (r.st.wkSched ? ' (' + r.st.wkDone + ' of ' + r.st.wkSched + ' done this week)' : '')
      + '. After each one, tap "Did it all as written" (or check off what you did), then Finish — takes 30 seconds.' + (link ? '\n' + link : '');
  llShare(r.st.row.id, { msg: msg, title: '📲 Nudge ' + first });
}

function renderTeamView(keepFocus) {
  var el = document.getElementById('page-team'); if (!el) return;
  // First open: fetch program logs + jump data once, then redraw
  if (!TV.fetched && !TV.loading) {
    TV.loading = true;
    Promise.all([
      typeof loadProgramRows === 'function' ? loadProgramRows().catch(function () {}) : null,
      typeof JP !== 'undefined' && !JP.rows && typeof jpLoad === 'function' ? jpLoad().catch(function () {}) : null
    ]).then(function () { TV.loading = false; TV.fetched = true; renderTeamView(); });
  }
  var t = tvISO(), off = typeof isOffseason === 'function' ? isOffseason() : true;
  var all = tvRoster().map(tvRow).filter(function (r) { return TV.grp === 'all' || r.grp === TV.grp; });
  var since14 = Date.now() - 14 * 864e5;
  var counts = {
    pain: all.filter(function (r) { return r.pain; }).length,
    reporting: all.filter(function (r) { return r.fin.last >= since14; }).length,   // finished a session (where pain is asked) in 14 days
    never: all.filter(function (r) { return r.never; }).length,
    log: all.filter(function (r) { return r.notLogging; }).length,
    block: all.filter(function (r) { return r.ending || (r.ended && !(r.st && r.st.queued)); }).length,
    jump: all.filter(function (r) { return r.jumpStale && r.grp !== 'client'; }).length,
    none: all.filter(function (r) { return !r.st && !r.external; }).length,
    ext: all.filter(function (r) { return r.external; }).length
  };
  var showPain = counts.pain > 0;   // no column of dashes when nobody reported pain — the tile says it
  var rows = tvRows();
  if (TV.flt) rows = rows.filter(function (r) {
    return TV.flt === 'pain' ? !!r.pain : TV.flt === 'log' ? r.notLogging : TV.flt === 'never' ? r.never : TV.flt === 'ext' ? r.external : TV.flt === 'block' ? (r.ending || (r.ended && !(r.st && r.st.queued))) : TV.flt === 'jump' ? (r.jumpStale && r.grp !== 'client') : TV.flt === 'none' ? (!r.st && !r.external) : true;
  });
  var dot = { red: '#ef4444', amber: '#f59e0b', watch: 'transparent', green: '#22c55e', none: '#475569' };
  var ring = { watch: 'box-shadow:inset 0 0 0 2px #eab308;' };
  var whyCol = { red: '#f87171', amber: '#fbbf24', watch: '#d6c26b' };
  var chip = function (k, n, label, col, sub) {
    var on = TV.flt === k;
    return '<button onclick="tvSetFilter(\'' + k + '\')" style="display:flex;flex-direction:column;align-items:flex-start;gap:2px;padding:10px 14px;border-radius:10px;cursor:pointer;min-width:120px;text-align:left;'
      + 'background:' + (on ? col + '22' : 'var(--bg3)') + ';border:1px solid ' + (on ? col : 'var(--border2)') + ';">'
      + '<span style="font-family:\'Bebas Neue\',sans-serif;font-size:26px;line-height:1;color:' + (n ? col : 'var(--text3)') + ';">' + n + '</span>'
      + '<span style="font-size:11px;color:var(--text2);font-weight:600;">' + label + '</span>' + (sub ? '<span style="font-size:10px;color:var(--text3);">' + sub + '</span>' : '') + '</button>';
  };
  var th = function (k, label, title) {
    var on = TV.sort === k;
    return '<th' + (k ? ' onclick="tvSetSort(\'' + k + '\')"' : '') + ' title="' + tvEsc(title || '') + '" style="text-align:left;padding:8px 10px;font-size:10px;letter-spacing:.06em;text-transform:uppercase;color:' + (on ? '#fff' : 'var(--text3)') + ';font-weight:700;white-space:nowrap;' + (k ? 'cursor:pointer;' : '') + 'border-bottom:1px solid var(--border2);">' + label + (on ? (TV.dir > 0 ? ' ↑' : ' ↓') : '') + '</th>';
  };
  var td = 'padding:8px 7px;border-bottom:1px solid var(--border);font-size:12px;vertical-align:middle;';
  var dim = '<span style="color:var(--text3);">—</span>';
  var body = rows.map(function (r) {
    var st = r.st, p = (PLAYERS[r.name] || {});
    var prog = !st ? (r.external
        ? '<span style="color:var(--text2);">Own trainer</span><div style="font-size:10px;"><a href="#" onclick="event.stopPropagation();tvSetExternal(\'' + tvJsq(r.name) + '\',false);return false;" style="color:var(--text3);">undo</a></div>'
        : '<span style="color:var(--text3);">No program</span><div style="font-size:10px;"><a href="#" title="He trains with his own trainer — not a gap in your programming" onclick="event.stopPropagation();tvSetExternal(\'' + tvJsq(r.name) + '\',true);return false;" style="color:#60a5fa;">own trainer?</a></div>')
      : '<div style="color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:165px;" title="' + tvEsc(st.row.name || '') + '">' + tvEsc(tvProgName(st.row.name, r.name)) + '</div>'
        + '<div style="font-size:10px;color:var(--text3);">' + (st.curWeek === 0 ? 'Starts ' + tvFmt(st.span.start) : 'Wk ' + Math.min(st.curWeek, st.span.weeks) + '/' + st.span.weeks) + '</div>';
    var week = st && st.wkSched ? '<b style="color:' + (st.wkDone >= st.wkSched ? '#4ade80' : st.wkDone ? '#fff' : (r.started ? '#f59e0b' : 'var(--text3)')) + ';">' + st.wkDone + '/' + st.wkSched + '</b>'
      + (st.missed && !r.never ? '<div style="font-size:10px;color:#f59e0b;">' + st.missed + ' missed · 14d</div>' : '') : dim;
    var nudgeBtn = r.notLogging || r.never ? '<div><button onclick="event.stopPropagation();tvNudge(\'' + tvJsq(r.name) + '\')" title="' + (r.never ? 'Text him his link and how to log' : 'Text him a reminder with his link') + '" style="margin-top:3px;padding:2px 7px;border-radius:5px;font-size:10px;font-weight:700;cursor:pointer;background:rgba(34,197,94,.14);border:1px solid rgba(34,197,94,.45);color:#4ade80;">📲 Nudge</button></div>' : '';
    var logCol = r.never || (r.notLogging && r.gap >= 7) ? '#f59e0b' : r.notLogging ? '#eab308' : 'var(--text2)';
    var logged = !st ? dim : (r.fin.last ? '<span style="color:' + logCol + ';" title="Last finished session (sets checked without Finish don\'t count until the end-of-day auto-log)">' + tvAgo(r.fin.last) + '</span>' + (r.fin.lastAuto ? '<div style="font-size:10px;color:var(--text3);" title="He checked off part of it; the whole session was logged as written at end of day (no RPE)">auto-logged</div>' : '') : '<span style="color:' + (r.never ? '#f59e0b' : 'var(--text3)') + ';">never</span>')
      + (r.inProgress ? '<div style="font-size:10px;color:var(--text3);" title="He checked sets ' + tvAgo(st.lastT) + ' but hasn\'t tapped Finish">started ' + tvAgo(st.lastT) + ', not finished</div>' : '')
      + (function () { var o = tvOpened(r.name); if (!o) return ''; var ago = Math.floor((Date.now() - o) / 864e5);
          return '<div style="font-size:10px;color:' + (ago < 1 ? '#4ade80' : 'var(--text3)') + ';" title="Last time he opened his program link (and saw the Daily Play goal)">👀 opened ' + (ago < 1 ? 'today' : tvAgo(o)) + '</div>'; })()
      + nudgeBtn;
    var pain = r.pain ? '<span style="color:#f87171;font-weight:700;" title="' + tvEsc(r.pain.txt + (r.pain.level ? ' · ' + r.pain.level + '/10' : '') + (r.pain.ramp ? ' · baseball ramp' : '')) + '">🚩 ' + tvEsc(r.pain.txt.split(',')[0]) + '</span><div style="font-size:10px;color:var(--text3);">' + tvFmt(r.pain.date) + (r.pain.seen ? ' · <span style="color:#4ade80;">' + (r.pain.seen.how === 'at' ? '🩺 AT' : 'seen ✓') + '</span>' : '') + '</div>' : dim;
    var load = !r.w0 && r.w1 ? '<span style="color:var(--text3);">none</span><div style="font-size:10px;color:var(--text3);">prev ' + r.w1.toLocaleString() + '</div>'
      : r.w0 || r.w1 ? '<b style="color:#fff;">' + r.w0.toLocaleString() + '</b>'
      + (r.loadChg != null ? ' <span style="font-size:10px;font-weight:700;color:' + (Math.abs(r.loadChg) > 0.2 ? '#f59e0b' : 'var(--text3)') + ';">' + (r.loadChg > 0 ? '+' : '') + Math.round(r.loadChg * 100) + '%</span>' : '')
      + '<div style="font-size:10px;color:var(--text3);">prev ' + r.w1.toLocaleString() + (r.loadChg == null && r.w1 && !r.partial && (r.n0 < 2 || r.n1 < 2) ? ' · too few logs for %' : '') + '</div>' : dim;
    // Data trust: sessions done without RPE × minutes add no load, so the total reads low
    if (r.partial) load = (load === dim ? '' : load) + '<div style="font-size:10px;color:#d6c26b;" title="Finished sessions with no RPE × minutes (auto-logged as written, or he skipped it) add 0 AU, so this total is low and % change is hidden. This week ' + r.noRpe[0] + ' · last week ' + r.noRpe[1] + '.">⚠ partial · ' + (r.noRpe[0] + r.noRpe[1]) + ' w/o RPE</div>';
    // Change vs HIS 90-day norm leads; coloured only beyond his noise band (max of typical error, SWC)
    var chg = function (vs, band, defBand) {
      if (vs == null) return '';
      var b = band != null ? band : defBand, col = vs < -b ? '#f87171' : vs > b ? '#4ade80' : 'var(--text3)';
      return '<span title="vs his 90-day norm · coloured only beyond his noise band (±' + b.toFixed(1) + '%)" style="font-size:10px;font-weight:700;color:' + col + ';">' + (vs > 0 ? '+' : '') + vs.toFixed(1) + '%</span>';
    };
    var jump = r.jump ? '<b style="color:' + (r.jumpStale ? 'var(--text3)' : '#fff') + ';">' + r.jump.v.toFixed(1) + '</b><span style="font-size:10px;color:var(--text3);"> cm</span> ' + chg(r.jump.vsNorm, r.jump.band, 5)
      + (r.jump.rsi ? '<div style="font-size:10px;color:var(--text3);">RSI-mod ' + r.jump.rsi.v.toFixed(2) + ' ' + chg(r.jump.rsi.vsNorm, r.jump.rsi.band, 3) + '</div>' : '')
      + '<div style="font-size:10px;color:' + (r.jumpStale && !off ? '#f59e0b' : 'var(--text3)') + ';">' + tvFmt(r.jump.date) + (r.jumpStale && !off ? ' · due' : '') + '</div>' : (r.grp === 'client' ? dim : '<span style="color:' + (off ? 'var(--text3)' : '#f59e0b') + ';font-size:11px;">no test</span>');
    var block = !st ? dim : (r.ending || r.ended
      ? '<span style="color:#f59e0b;font-weight:700;">' + (r.ended ? 'Ended ' : 'Ends ') + tvFmt(st.span.end) + '</span><div style="font-size:10px;color:var(--text3);">' + (st.queued ? 'next queued ✓' : 'nothing next') + '</div>'
      : '<span style="color:var(--text2);">' + tvFmt(st.span.end) + '</span><div style="font-size:10px;color:var(--text3);">' + (st.queued ? 'next queued ✓' : st.daysLeft + 'd left') + '</div>')
      + '<div style="margin-top:3px;display:flex;flex-wrap:wrap;gap:3px;"><button onclick="event.stopPropagation();brOpen(\'' + tvJsq(st.row.id) + '\')" style="padding:2px 7px;border-radius:5px;font-size:10px;font-weight:700;cursor:pointer;background:rgba(96,165,250,.12);border:1px solid rgba(96,165,250,.4);color:#60a5fa;">📊 Review</button>'
      + (r.ending || r.ended ? '<button onclick="event.stopPropagation();ofNextBlock(\'' + tvJsq(r.name) + '\')" style="padding:2px 7px;border-radius:5px;font-size:10px;font-weight:700;cursor:pointer;background:rgba(245,158,11,.14);border:1px solid rgba(245,158,11,.45);color:#f59e0b;">⏭ Next</button>' : '') + '</div>';
    var extra = !off ? '<td style="' + td + '">' + (r.as ? '<b style="color:' + (typeof acwrColor === 'function' ? acwrColor(r.as.acwr) : '#fff') + ';">' + r.as.acwr.toFixed(2) + '</b><div style="font-size:10px;color:var(--text3);">strain ' + Math.round(r.as.strain).toLocaleString() + '</div>' : dim) + '</td>' : '';
    var rampTd = TV_HAS_RAMP ? '<td style="' + td + '">' + (r.ramp ? (r.ramp.due ? '<b style="color:#fff;">' + r.ramp.logged + '/' + r.ramp.due + '</b><span style="font-size:10px;color:var(--text3);"> days</span>' + (r.ramp.vol != null ? '<div style="font-size:10px;color:' + (r.ramp.vol >= 0.9 ? '#4ade80' : r.ramp.vol >= 0.6 ? '#f59e0b' : '#f87171') + ';">' + Math.round(r.ramp.vol * 100) + '% of plan</div>' : '') : '<span style="font-size:11px;color:var(--text3);">' + r.ramp.workDays + ' days planned</span>') : dim) + '</td>' : '';
    return '<tr onclick="tvOpen(\'' + tvJsq(r.name) + '\')" style="cursor:pointer;" onmouseover="this.style.background=\'rgba(255,255,255,.03)\'" onmouseout="this.style.background=\'\'">'
      + '<td style="' + td + 'white-space:nowrap;"><span title="' + tvEsc(r.why.join(' · ') || 'All good') + '" style="display:inline-block;width:10px;height:10px;border-radius:50%;background:' + dot[r.lvl] + ';' + (ring[r.lvl] || '') + 'margin-right:8px;vertical-align:middle;"></span>'
      + '<b style="color:#fff;">' + tvEsc(r.name) + '</b><div style="font-size:10px;color:var(--text3);margin-left:18px;">' + tvEsc(typeof posLabel === 'function' ? posLabel(p) : (p.pos || '')) + '</div>'
      + (r.why.length ? '<div style="font-size:10px;color:' + (whyCol[r.lvl] || 'var(--text3)') + ';margin-left:18px;max-width:200px;white-space:normal;">' + tvEsc(r.why[0]) + (r.why.length > 1 ? ' +' + (r.why.length - 1) : '') + '</div>' : '') + '</td>'
      + '<td style="' + td + '">' + prog + '</td><td style="' + td + 'text-align:center;">' + week + '</td><td style="' + td + 'white-space:nowrap;">' + logged + '</td>'
      + (showPain ? '<td style="' + td + '">' + pain + '</td>' : '') + '<td style="' + td + '">' + load + '</td><td style="' + td + '">' + jump + '</td>' + rampTd + extra + '<td style="' + td + 'min-width:104px;max-width:120px;">' + block + '</td></tr>';
  }).join('');
  var grpBtn = function (g, l) { return '<button onclick="tvSetGrp(\'' + g + '\')" style="padding:6px 12px;border-radius:7px;font-size:12px;font-weight:700;cursor:pointer;border:1px solid ' + (TV.grp === g ? 'var(--blue)' : 'var(--border2)') + ';background:' + (TV.grp === g ? 'rgba(59,130,246,.18)' : 'transparent') + ';color:' + (TV.grp === g ? '#fff' : 'var(--text2)') + ';">' + l + '</button>'; };
  var dateTxt = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  var q = document.getElementById('tv-q'), hadFocus = keepFocus && q && document.activeElement === q, pos = hadFocus ? q.selectionStart : 0;
  el.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:12px;margin-bottom:14px;">'
    + '<div><div style="font-family:\'Bebas Neue\',sans-serif;font-size:30px;letter-spacing:.03em;color:#fff;line-height:1;">Team</div>'
    + '<div style="font-size:12px;color:var(--text3);margin-top:4px;">' + dateTxt + ' · ' + (off ? '🌙 Off-season' : '⚾ In-season') + (TV.loading ? ' · loading…' : '') + '</div></div>'
    + '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">' + grpBtn('all', 'All') + grpBtn('position', 'Position players') + grpBtn('pitcher', 'Pitchers') + grpBtn('client', 'Clients')
    + '<input id="tv-q" placeholder="Search" value="' + tvEsc(TV.q) + '" oninput="tvSearch(this.value)" style="margin-left:6px;padding:6px 10px;border-radius:7px;border:1px solid var(--border2);background:var(--bg3);color:#fff;font-size:12px;width:140px;"></div></div>'
    + '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:14px;">'
    + chip('pain', counts.pain, 'Pain · last 14 days', '#ef4444', counts.reporting + ' of ' + all.filter(function (r) { return r.st; }).length + ' logging')
    + chip('never', counts.never, 'Never logged', '#f59e0b', 'link not set up')
    + chip('log', counts.log, 'Stopped logging 3+ days', '#f59e0b')
    + chip('block', counts.block, 'Block ending · nothing next', '#f59e0b')
    + chip('jump', counts.jump, off ? 'No jump test 30+ days' : 'Jump test due (30+ days)', off ? '#94a3b8' : '#60a5fa', off ? 'off-season, FYI' : '')
    + chip('none', counts.none, 'No program', '#94a3b8', counts.ext ? counts.ext + ' with own trainer' : '') + '</div>'
    + (TV.flt ? '<div style="font-size:11px;color:var(--text3);margin:-6px 0 10px;">Filtered — <a href="#" onclick="tvSetFilter(TV.flt);return false;" style="color:#60a5fa;">show everyone</a></div>' : '')
    + '<div class="card" style="padding:0;overflow-x:auto;"><table style="width:100%;border-collapse:collapse;"><thead><tr>'
    + th('status', 'Athlete', 'Sort by status: red, amber, green, no program') + th('', 'Program') + th('week', 'This week', 'Sessions finished / scheduled this week') + th('logged', 'Last logged')
    + (showPain ? th('', 'Pain 14d') : '') + th('load', 'Load 7d (AU)', 'Session RPE × minutes this week vs last week, in arbitrary units (AU); amber when it moves more than 20%') + th('jump', 'CMJ vs norm', 'Most recent CMJ session: jump height and RSI-mod, each as % change vs his own 90-day norm. Coloured only when the change is bigger than his noise band (see Data → Methods). Year in Review shows season averages.')
    + (TV_HAS_RAMP ? th('', 'Ramp wk', 'Baseball ramp days logged / due this week, volume vs plan') : '') + (!off ? th('', 'ACWR') : '') + th('block', 'Block')
    + '</tr></thead><tbody>' + (body || '<tr><td colspan="10" style="padding:30px;text-align:center;color:var(--text3);font-size:13px;">No athletes match.</td></tr>') + '</tbody></table></div>'
    + '<div style="font-size:11px;color:var(--text3);margin-top:10px;line-height:1.6;">Click an athlete to open him. '
    + '<span style="color:#ef4444;">●</span> act today: pain in the last 7 days or a red check-in' + (off ? '' : ' / red in-season status')
    + ' · <span style="color:#f59e0b;">●</span> act this week: never logged, no finished session in 7+ days, or block ending with nothing next'
    + ' · <span style="display:inline-block;width:8px;height:8px;border-radius:50%;box-shadow:inset 0 0 0 2px #eab308;"></span> watch: 3–6 days quiet, 2+ missed, a session started but not finished, or load ±20% (needs 2+ logs each week). '
    + '"Last logged" = last finished session.</div>';
  if (hadFocus) { var q2 = document.getElementById('tv-q'); if (q2) { q2.focus(); try { q2.setSelectionRange(pos, pos); } catch (e) {} } }
}
// Ramp column only while a ramp is loaded and running this week (or about to)
var TV_HAS_RAMP = false;
function tvRampActive() {
  if (typeof rampData !== 'function' || !rampData()) return false;
  var R = rampData(), t = tvISO(), start = null, end = null;
  Object.keys(R.plans || {}).forEach(function (g) { var p = R.plans[g] || []; if (p.length) { if (!start || p[0][0] < start) start = p[0][0]; if (!end || p[p.length - 1][0] > end) end = p[p.length - 1][0]; } });
  return !!start && t >= tvAdd(start, -7) && t <= end;
}
Hooks.on('nav:tab', function (page) { if (page === 'team') { TV_HAS_RAMP = tvRampActive(); renderTeamView(); } }, 'team view · render');
Hooks.on('season:toggled', function () { if (typeof currentPage !== 'undefined' && currentPage === 'team') renderTeamView(); }, 'team view · season');
// Re-render when cloud data / program logs / ramp logs arrive
Hooks.on('data:loaded', function () { if (typeof currentPage !== 'undefined' && currentPage === 'team') renderTeamView(); }, 'team view · cloud data');
// Open on the Team view
(function () {
  function start() { if (typeof currentPage === 'undefined' || currentPage === 'team' || currentPage === 'today') { try { enterApp(document.getElementById('nav-today') ? 'today' : 'team'); } catch (e) { console.error('[team view]', e); } } }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(start, 0); }); else setTimeout(start, 0);
  setTimeout(function () { if (typeof currentPage !== 'undefined' && currentPage === 'team') renderTeamView(); }, 4000);   // ramp logs land a few seconds in
})();
