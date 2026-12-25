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
function tvSave() { try { localStorage.setItem(TV_KEY, JSON.stringify({ grp: TV.grp, sort: TV.sort, dir: TV.dir, showNone: !!TV.showNone })); } catch (e) {} }
function tvToggleNone() { TV.showNone = !TV.showNone; tvSave(); renderTeamView(); }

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
// RPE compliance — finished sessions in the last 14 days that have RPE × minutes (the load numbers depend on it)
function tvRpeRate(name) {
  var t = tvISO(), n = 0, k = 0;
  (typeof PROGRAM_ROWS !== 'undefined' ? PROGRAM_ROWS : []).forEach(function (r) {
    if (r.athlete !== name) return;
    Object.keys(r.log || {}).forEach(function (key) {
      var d = r.log[key]; if (key.indexOf('day:') !== 0 || !d || !d.done || !d.date) return;
      var ago = tvDays(d.date, t); if (ago < 0 || ago >= 14) return;
      n++; if (parseFloat(d.rpe) > 0 && parseFloat(d.min) > 0) k++;
    });
  });
  return { n: n, k: k, pct: n ? k / n : null };
}
// Latest pain report in the last 14 days (program logs + ramp logs)
function tvPainOver(id) { var h = typeof phState === 'function' ? phState(id) : null; return !!h && h.how === 'resolved'; }   // marked ✓ Resolved (pain-handoff.js)
function tvPain(name) {
  var since = tvAdd(tvISO(), -14), best = null;
  (typeof PROGRAM_ROWS !== 'undefined' ? PROGRAM_ROWS : []).forEach(function (r) {
    if (r.athlete !== name) return;
    var log = r.log || {};
    Object.keys(log).forEach(function (k) {
      var d = log[k]; if (k.indexOf('day:') !== 0 || !d || !d.pain || !d.date || d.date < since) return;
      if (tvPainOver(r.id + '|pain|' + k)) return;
      if (!best || d.date > best.date) best = { date: d.date, txt: (d.pain.areas || []).join(', ') || 'pain', level: d.pain.level, id: r.id + '|pain|' + k };
    });
  });
  var rl = typeof rampLogs === 'function' ? (rampLogs()[name] || {}) : {};
  Object.keys(rl).forEach(function (day) {
    var L = rl[day]; if (!L || !L.pain || L.pain === 'none' || day < since) return;
    if (tvPainOver('ramp|' + name + '|' + day + '|pain')) return;
    if (!best || day > best.date) best = { date: day, txt: L.pain === 'arm' ? 'arm / shoulder' : L.pain === 'leg' ? 'hamstring / leg' : 'other', level: null, ramp: true, id: 'ramp|' + name + '|' + day + '|pain' };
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
// Team table: just the phase ("Phase 2 Intensification (C. Rea)" → "Intensification"); the full name is on hover
function tvProgShort(prog, athlete) {
  var s = tvProgName(prog, athlete), m = s.match(/accumulation|intensification|realization|french contrast|in-season|structural balance|deload|reload|spring ramp|return to performance/i);
  return m ? m[0].charAt(0).toUpperCase() + m[0].slice(1).toLowerCase() : s.replace(/^[\s·—–-]+/, '') || 'Program';
}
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
  if (never) amber.push('Never logged since ' + tvFmt(st.span.start));
  if (notLogging) (gap >= 7 ? amber : watch).push(logAgo != null && logAgo > sinceStart
    ? 'Nothing since ' + tvFmt(st.span.start)
    : 'No session in ' + gap + ' days');
  if (ending) amber.push('Ends ' + tvFmt(st.span.end) + ', none next');
  if (inProgress) watch.push('Session started, not finished');
  if (painSeen && tvDays(pain.date, t) <= 7) watch.unshift('Pain: ' + pain.txt + ' (' + tvFmt(pain.date) + ') · ' + (painSeen.how === 'at' ? '🩺 AT notified' : 'seen ✓'));
  if (st && st.missed >= 2 && !never) watch.push(st.missed + ' missed, 14 days');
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
    ending: ending, ended: ended, ramp: ramp, noRpe: noRpe, partial: partial, rpe: tvRpeRate(name), as: as, lvl: lvl, why: why };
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
  var showPain = false;   // pain shows on the athlete's line (red dot + why) and on the tile — no extra column
  var rows = tvRows();
  if (TV.flt) rows = rows.filter(function (r) {
    return TV.flt === 'pain' ? !!r.pain : TV.flt === 'log' ? r.notLogging : TV.flt === 'never' ? r.never : TV.flt === 'block' ? (r.ending || (r.ended && !(r.st && r.st.queued))) : TV.flt === 'jump' ? (r.jumpStale && r.grp !== 'client') : true;
  });
  // Athletes on a program first; no program / own trainer / last block ended go in a group at the bottom
  var onProg = rows.filter(function (r) { return r.lvl !== 'none'; }), offProg = rows.filter(function (r) { return r.lvl === 'none'; });
  var I = function (n, s) { return typeof mwIcon === 'function' ? mwIcon(n, s || 13) : ''; };
  var dot = { red: '#ef4444', amber: '#f59e0b', watch: 'transparent', green: '#22c55e', none: '#475569' };
  var ring = { watch: 'box-shadow:inset 0 0 0 2px #eab308;' };
  var whyCol = { red: '#f87171', amber: '#fbbf24', watch: '#d6c26b' };
  var tile = function (k, n, label, col, sub) {
    var on = TV.flt === k;
    return '<button class="tv-tile' + (on ? ' on' : '') + '" onclick="tvSetFilter(\'' + k + '\')" title="' + tvEsc(sub ? label + ' — ' + sub : label) + ' · click to show only these" style="--c:' + col + ';">'
      + '<span class="tv-tile-n" style="color:' + (n ? col : 'var(--text3)') + ';">' + n + '</span><span class="tv-tile-l">' + label + (sub ? '<span class="tv-tile-s">' + sub + '</span>' : '') + '</span></button>';
  };
  var info = function (txt) { return '<span class="ap-info" title="' + tvEsc(txt) + '" onclick="event.stopPropagation()">i</span>'; };
  var th = function (k, label, title, cls) {
    var on = TV.sort === k;
    return '<th class="' + (cls || '') + (on ? ' on' : '') + '"' + (k ? ' onclick="tvSetSort(\'' + k + '\')"' : '') + '>' + label + (on ? (TV.dir > 0 ? ' ↑' : ' ↓') : '') + (title ? ' ' + info(title) : '') + '</th>';
  };
  var dim = '<span class="tv-dim">—</span>';
  var sub = function (html, col) { return '<div class="tv-sub"' + (col ? ' style="color:' + col + ';"' : '') + '>' + html + '</div>'; };
  var chg = function (vs, band, defBand) {
    if (vs == null) return '';
    return typeof sciVerdictHTML === 'function' ? sciVerdictHTML(vs, band != null ? band : defBand, { unit: '%', short: true, what: 'vs his 90-day norm' }) : '';
  };
  var rowHTML = function (r) {
    var st = r.st, p = (PLAYERS[r.name] || {});
    var name = '<td class="tv-name"><div class="tv-n1"><span class="tv-av">' + (typeof dzAvatar === 'function' ? dzAvatar(r.name, 28) : '') + '<span class="tv-dot" title="' + tvEsc(r.why.join(' · ') || 'All good') + '" style="background:' + dot[r.lvl] + ';' + (ring[r.lvl] || '') + '"></span></span>'
      + '<b>' + tvEsc(r.name) + '</b></div><div class="tv-pos">' + tvEsc(typeof posLabel === 'function' ? posLabel(p) : (p.pos || '')) + '</div>'
      + (r.why.length && r.lvl !== 'none' ? '<div class="tv-sub" title="' + tvEsc(r.why.join(' · ')) + '" style="color:' + (whyCol[r.lvl] || 'var(--text3)') + ';">' + tvEsc(r.why[0]) + (r.why.length > 1 ? ' +' + (r.why.length - 1) : '') + '</div>' : '') + '</td>';
    if (r.lvl === 'none') {
      var prog0 = r.external ? 'Own trainer · <a href="#" onclick="event.stopPropagation();tvSetExternal(\'' + tvJsq(r.name) + '\',false);return false;">undo</a>'
        : (st ? 'Last block ended ' + tvFmt(st.span.end) : 'No program') + (st ? '' : ' · <a href="#" title="He trains with his own trainer — not a gap in your programming" onclick="event.stopPropagation();tvSetExternal(\'' + tvJsq(r.name) + '\',true);return false;">own trainer?</a>');
      var jump0 = r.jump ? r.jump.v.toFixed(1) + ' cm ' + chg(r.jump.vsNorm, r.jump.band, 5) + ' <span class="tv-dim">' + tvFmt(r.jump.date) + '</span>' : dim;
      var nxt = st && st.row ? '<button class="ap-btn" onclick="event.stopPropagation();ofNextBlock(\'' + tvJsq(r.name) + '\')">' + I('right') + 'Next block</button>' : '';
      return '<tr class="tv-row tv-off" onclick="tvOpen(\'' + tvJsq(r.name) + '\')">' + name + '<td colspan="' + (COLS - 3) + '" class="tv-dim2">' + prog0 + '</td><td>' + jump0 + '</td><td class="tv-act">' + nxt + '</td></tr>';
    }
    var prog = '<div class="tv-clip" title="' + tvEsc(st.row.name || '') + '">' + tvEsc(tvProgShort(st.row.name, r.name)) + '</div>'
      + sub(st.curWeek === 0 ? 'Starts ' + tvFmt(st.span.start) : 'Wk ' + Math.min(st.curWeek, st.span.weeks) + '/' + st.span.weeks + ' · ends ' + tvFmt(st.span.end));
    var week = st.wkSched ? '<b style="color:' + (st.wkDone >= st.wkSched ? '#4ade80' : '#fff') + ';">' + st.wkDone + '/' + st.wkSched + '</b>'
      + (typeof dzStrip === 'function' ? '<div style="line-height:1;margin-top:3px;">' + dzStrip(r.name) + '</div>' : st.missed && !r.never ? sub(st.missed + ' missed') : '') : dim;
    var o = tvOpened(r.name), oAgo = o ? Math.floor((Date.now() - o) / 864e5) : null;
    var logCol = '#fff';
    var logged = (r.fin.last ? '<span style="color:' + logCol + ';" title="Last finished session' + (r.inProgress ? ' · a newer one is started, not finished' : '') + '">' + tvAgo(r.fin.last) + '</span>' + (r.fin.lastAuto ? ' <span class="tv-tag" title="He checked off part of it; the whole session was logged as written at end of day (no RPE)">auto</span>' : '')
        : '<span style="color:' + 'var(--text2)' + ';">never</span>')
      + sub((o ? '<span title="Last time he opened his program link (and saw the Daily Play goal)"' + '>' + I('eye', 11) + ' ' + (oAgo < 1 ? 'today' : oAgo === 1 ? '1d ago' : tvAgo(o)) + '</span>' : 'link not opened'));
    var pain = r.pain ? '<span style="color:#f87171;font-weight:700;" title="' + tvEsc(r.pain.txt + (r.pain.level ? ' · ' + r.pain.level + '/10' : '') + (r.pain.ramp ? ' · baseball ramp' : '')) + '">' + I('flag', 12) + ' ' + tvEsc(r.pain.txt.split(',')[0]) + '</span>' + sub(tvFmt(r.pain.date) + (r.pain.seen ? ' · <span style="color:#4ade80;">' + (r.pain.seen.how === 'at' ? 'AT notified' : 'seen') + '</span>' : '')) : dim;
    var rp = r.rpe, rpTxt = rp.n && rp.pct < 0.8 ? '<span title="Finished sessions in the last 14 days with RPE × minutes: ' + rp.k + ' of ' + rp.n + '. Without it a session adds 0 to load, so totals read low." style="color:' + 'var(--text2)' + ';">RPE ' + rp.k + '/' + rp.n + '</span>' : '';
    var load = (r.w0 || r.w1 ? '<b>' + r.w0.toLocaleString() + '</b>' + (r.loadChg != null ? ' <span class="tv-chg" style="color:' + (Math.abs(r.loadChg) > 0.2 ? '#fbbf24' : 'var(--text2)') + ';">' + (r.loadChg > 0 ? '+' : '') + Math.round(r.loadChg * 100) + '%</span>' : '')
        : dim) + (r.w1 ? sub('prev ' + r.w1.toLocaleString()) : '') + (rpTxt ? sub(rpTxt) : '');
    var jump = r.jump ? '<b title="Jump height, cm" style="color:' + (r.jumpStale ? 'var(--text2)' : '#fff') + ';">' + r.jump.v.toFixed(1) + '</b> ' + chg(r.jump.vsNorm, r.jump.band, 5)
      + sub('<span' + (r.jump.rsi ? ' title="RSI-mod ' + r.jump.rsi.v.toFixed(2) + (r.jump.rsi.vsNorm != null ? ' (' + (r.jump.rsi.vsNorm > 0 ? '+' : '') + r.jump.rsi.vsNorm.toFixed(1) + '% vs norm)' : '') + '"' : '') + '>' + tvFmt(r.jump.date) + '' + '</span>' + (r.jumpStale && !off ? ' · <span style="color:#fbbf24;">due</span>' : ''))
      : (r.grp === 'client' ? dim : '<span class="tv-dim">no test</span>');
    var acts = (r.pain && r.pain.seen && typeof phResolveBtn === 'function' ? phResolveBtn(r.pain, r.name, true) : '') + (r.notLogging || r.never ? '<button class="ap-btn ap-btn-icon" title="' + (r.never ? 'Nudge — text him his link and how to log' : 'Nudge — text him a reminder with his link') + '" onclick="event.stopPropagation();tvNudge(\'' + tvJsq(r.name) + '\')" aria-label="Nudge">' + I('phone', 14) + '</button>' : '')
      + (r.ending || r.ended ? '<button class="ap-btn ap-btn-key ap-btn-icon" title="Next block — build his next block" aria-label="Next block" onclick="event.stopPropagation();ofNextBlock(\'' + tvJsq(r.name) + '\')">' + I('right', 14) + '</button>' : '')
      + (r.ending || r.ended ? '<button class="ap-btn ap-btn-icon" title="Block review — what moved this block (sprint, lifts, jumps)" aria-label="Block review" onclick="event.stopPropagation();brOpen(\'' + tvJsq(st.row.id) + '\')">' + I('chart', 14) + '</button>' : '');
    var extra = !off ? '<td>' + (r.as ? '<b style="color:' + (typeof acwrColor === 'function' ? acwrColor(r.as.acwr) : '#fff') + ';">' + r.as.acwr.toFixed(2) + '</b>' + sub('strain ' + Math.round(r.as.strain).toLocaleString()) : dim) + '</td>' : '';
    var rampTd = TV_HAS_RAMP ? '<td>' + (r.ramp ? (r.ramp.due ? '<b>' + r.ramp.logged + '/' + r.ramp.due + '</b><span class="tv-u"> days</span>' + (r.ramp.vol != null ? sub(Math.round(r.ramp.vol * 100) + '% of plan', r.ramp.vol >= 0.9 ? '#4ade80' : r.ramp.vol >= 0.6 ? '#fbbf24' : '#f87171') : '') : '<span class="tv-dim">' + r.ramp.workDays + ' days planned</span>') : dim) + '</td>' : '';
    return '<tr class="tv-row" onclick="tvOpen(\'' + tvJsq(r.name) + '\')">' + name + '<td>' + prog + '</td><td>' + week + '</td><td>' + logged + '</td>'
      + (showPain ? '<td>' + pain + '</td>' : '') + '<td>' + load + '</td><td>' + jump + '</td>' + rampTd + extra + '<td class="tv-act">' + acts + '</td></tr>';
  };
  var COLS = 7 + (showPain ? 1 : 0) + (TV_HAS_RAMP ? 1 : 0) + (!off ? 1 : 0);
  var body = onProg.map(rowHTML).join('');
  var offBody = offProg.length ? '<tr class="tv-grp" onclick="tvToggleNone()"><td colspan="' + COLS + '">' + (TV.showNone ? '▾' : '▸') + ' Not on a program <span class="tv-dim">(' + offProg.length + ')</span>'
      + (counts.ext ? ' <span class="tv-dim">· ' + counts.ext + ' with own trainer</span>' : '') + '</td></tr>' + (TV.showNone ? offProg.map(rowHTML).join('') : '') : '';
  var grpBtn = function (g, l) { return '<button class="ap-seg' + (TV.grp === g ? ' on' : '') + '" onclick="tvSetGrp(\'' + g + '\')">' + l + '</button>'; };
  var dateTxt = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  var q = document.getElementById('tv-q'), hadFocus = keepFocus && q && document.activeElement === q, pos = hadFocus ? q.selectionStart : 0;
  el.innerHTML = '<div class="tv-head">'
    + '<div><div class="ap-h1">Team</div>'
    + '<div class="ap-meta">' + dateTxt + ' · ' + (off ? 'Off-season' : 'In-season') + ' · ' + all.filter(function (r) { return r.lvl !== 'none'; }).length + ' on a program' + (TV.loading ? ' · loading…' : '') + '</div></div>'
    + '<div class="tv-ctl"><div class="ap-segs">' + grpBtn('all', 'All') + grpBtn('position', 'Position') + grpBtn('pitcher', 'Pitchers') + grpBtn('client', 'Clients') + '</div>'
    + '<input id="tv-q" class="ap-input" placeholder="Search" value="' + tvEsc(TV.q) + '" oninput="tvSearch(this.value)"><button class="ap-btn" onclick="dzPhotosOpen()">' + I('user', 14) + 'Photos</button></div></div>'
    + '<div class="tv-tiles">'
    + tile('pain', counts.pain, 'Pain · 14 days', '#ef4444', counts.reporting + ' of ' + all.filter(function (r) { return r.st; }).length + ' logging')
    + tile('never', counts.never, 'Never logged', '#f59e0b')
    + tile('log', counts.log, 'Stopped logging', '#f59e0b', '3+ days')
    + tile('block', counts.block, 'Block ending', '#f59e0b', 'nothing next')
    + (off ? '' : tile('jump', counts.jump, 'Jump test due', '#60a5fa', '30+ days')) + '</div>'
    + (TV.flt ? '<div class="ap-meta" style="margin:-4px 0 10px;">Showing only this group — <a href="#" onclick="tvSetFilter(TV.flt);return false;">show everyone</a></div>' : '')
    + '<div class="card tv-card"><table class="tv-table"><thead><tr>'
    + th('status', 'Athlete', '', 'tv-name') + th('', 'Program') + th('week', 'Last 14 days', '', '') + th('logged', 'Last logged')
    + (showPain ? th('', 'Pain') : '') + th('load', 'Load 7d', 'Session RPE × minutes this week (Foster, 2001), in arbitrary units. % vs last week shows only with 2+ logs each week and every session rated; amber beyond ±20% (your rule). RPE k/n (shown when under 80%) = sessions with RPE in the last 14 days.')
    + th('jump', 'CMJ cm', 'Latest CMJ (mean of the 2 best jumps) vs his own 90-day norm. "Real" only when the change is bigger than his noise band — the larger of his typical error and the smallest worthwhile change (Hopkins). Otherwise ≈ = within noise.')
    + (TV_HAS_RAMP ? th('', 'Ramp') : '') + (!off ? th('', 'ACWR') : '') + th('block', '', '', 'tv-act')
    + '</tr></thead><tbody>' + (body || '<tr><td colspan="' + COLS + '" class="tv-empty">No athletes match.</td></tr>') + offBody + '</tbody></table></div>'
    + '<div class="ap-foot"><span style="color:#ef4444;">●</span> act today · <span style="color:#f59e0b;">●</span> act this week · <span class="tv-dot" style="box-shadow:inset 0 0 0 2px #eab308;width:8px;height:8px;"></span> watch · hover a dot for why · "Last logged" = last finished session.</div>';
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
