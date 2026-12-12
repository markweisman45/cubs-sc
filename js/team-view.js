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

function tvEsc(s) { return typeof escHtml === 'function' ? escHtml(String(s == null ? '' : s)) : String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
function tvJsq(s) { return String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'"); }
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
// Latest pain report in the last 14 days (program logs + ramp logs)
function tvPain(name) {
  var since = tvAdd(tvISO(), -14), best = null;
  (typeof PROGRAM_ROWS !== 'undefined' ? PROGRAM_ROWS : []).forEach(function (r) {
    if (r.athlete !== name) return;
    var log = r.log || {};
    Object.keys(log).forEach(function (k) {
      var d = log[k]; if (k.indexOf('day:') !== 0 || !d || !d.pain || !d.date || d.date < since) return;
      if (!best || d.date > best.date) best = { date: d.date, txt: (d.pain.areas || []).join(', ') || 'pain', level: d.pain.level };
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
  return { date: m.latest.d, v: m.latest.v, vsNorm: m.vsNorm, band: typeof sciBandPct === 'function' ? sciBandPct(name, 'jh', 'CMJ') : null };
}
function tvRow(name) {
  var t = tvISO(), st = typeof ofStats === 'function' ? ofStats(name) : null;
  var by = tvSrpeByDay(name), w0 = 0, w1 = 0;
  Object.keys(by).forEach(function (d) { var ago = tvDays(d, t); if (ago >= 0 && ago < 7) w0 += by[d]; else if (ago >= 7 && ago < 14) w1 += by[d]; });
  var pain = tvPain(name), jump = tvJump(name), off = typeof isOffseason === 'function' ? isOffseason() : true;
  var live = st && st.span && st.span.start <= t && st.span.end >= t;
  var started = st && st.span && st.span.start <= t;
  var logAgo = st && st.lastT ? Math.floor((Date.now() - st.lastT) / 864e5) : null;
  var notLogging = !!(live && (logAgo == null ? tvDays(st.span.start, t) >= 3 : logAgo >= 3));
  var ending = !!(st && !st.queued && st.daysLeft >= 0 && st.daysLeft <= 7);
  var ended = !!(st && st.daysLeft < 0);
  var loadChg = w0 > 0 && w1 > 0 ? (w0 - w1) / w1 : null;
  var jumpStale = !jump || tvDays(jump.date, t) > 30;
  var ramp = null;
  if (typeof rampWeekCompare === 'function' && typeof rampData === 'function' && rampData() && (rampData().athletes || {})[name]) {
    var mon = new Date(); mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7));
    var c = rampWeekCompare(name, tvISO(mon)); if (c && c.workDays) ramp = c;
  }
  var as = null; if (!off && typeof getAthleteStatus === 'function' && tvGroupOf(name) === 'position') { try { as = getAthleteStatus(name); } catch (e) {} }
  // Status light — red: pain in the last 7 days / red readiness / red in-season status;
  // amber: not logging, 2+ missed, load jump > 20%, block ending with nothing next; grey: no program
  var why = [], lvl = 'green';
  if (pain && tvDays(pain.date, t) <= 7) { lvl = 'red'; why.push('Pain: ' + pain.txt + ' (' + tvFmt(pain.date) + ')'); }
  if (st && st.ready && st.ready.level === 'red') { lvl = 'red'; why.push('Red check-in'); }
  if (as && as.status === 'RED') { lvl = 'red'; why = why.concat(as.reasons || ['In-season status red']); }
  var amber = [];
  if (notLogging) amber.push('No log in ' + (logAgo == null ? tvDays(st.span.start, t) : logAgo) + ' days');
  if (st && st.missed >= 2) amber.push(st.missed + ' missed in 14 days');
  if (loadChg != null && Math.abs(loadChg) > 0.2) amber.push('Session load ' + (loadChg > 0 ? '+' : '') + Math.round(loadChg * 100) + '% vs last week');
  if (ending) amber.push('Block ends ' + tvFmt(st.span.end) + ' — nothing queued');
  if (ramp && ramp.pain.length) amber.push('Ramp soreness');
  if (lvl !== 'red' && amber.length) lvl = 'amber';
  why = why.concat(amber);
  if (!st || ended && !st.queued) { if (lvl === 'green') lvl = 'none'; if (!st) why.push('No program'); else why.push('Last block ended ' + tvFmt(st.span.end)); }
  return { name: name, grp: tvGroupOf(name), st: st, live: live, started: started, w0: Math.round(w0), w1: Math.round(w1), loadChg: loadChg, pain: pain, jump: jump, jumpStale: jumpStale,
    notLogging: notLogging, logAgo: logAgo, ending: ending, ended: ended, ramp: ramp, as: as, lvl: lvl, why: why };
}

var TV_ORDER = { red: 0, amber: 1, green: 2, none: 3 };
function tvRows() {
  var rows = tvRoster().map(tvRow).filter(function (r) { return TV.grp === 'all' || r.grp === TV.grp; });
  if (TV.q) { var q = TV.q.toLowerCase(); rows = rows.filter(function (r) { return r.name.toLowerCase().indexOf(q) >= 0; }); }
  var key = {
    status: function (r) { return TV_ORDER[r.lvl] * 1000 + (r.why.length ? -r.why.length : 0); },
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
  var msg = 'Hey ' + first + ' — quick reminder to log your sessions on your program link'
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
  var counts = {
    pain: all.filter(function (r) { return r.pain; }).length,
    log: all.filter(function (r) { return r.notLogging; }).length,
    block: all.filter(function (r) { return r.ending || (r.ended && !(r.st && r.st.queued)); }).length,
    jump: all.filter(function (r) { return r.jumpStale && r.grp !== 'client'; }).length,
    none: all.filter(function (r) { return !r.st; }).length
  };
  var rows = tvRows();
  if (TV.flt) rows = rows.filter(function (r) {
    return TV.flt === 'pain' ? !!r.pain : TV.flt === 'log' ? r.notLogging : TV.flt === 'block' ? (r.ending || (r.ended && !(r.st && r.st.queued))) : TV.flt === 'jump' ? (r.jumpStale && r.grp !== 'client') : TV.flt === 'none' ? !r.st : true;
  });
  var dot = { red: '#ef4444', amber: '#f59e0b', green: '#22c55e', none: '#475569' };
  var chip = function (k, n, label, col) {
    var on = TV.flt === k;
    return '<button onclick="tvSetFilter(\'' + k + '\')" style="display:flex;flex-direction:column;align-items:flex-start;gap:2px;padding:10px 14px;border-radius:10px;cursor:pointer;min-width:120px;text-align:left;'
      + 'background:' + (on ? col + '22' : 'var(--bg3)') + ';border:1px solid ' + (on ? col : 'var(--border2)') + ';">'
      + '<span style="font-family:\'Bebas Neue\',sans-serif;font-size:26px;line-height:1;color:' + (n ? col : 'var(--text3)') + ';">' + n + '</span>'
      + '<span style="font-size:11px;color:var(--text2);font-weight:600;">' + label + '</span></button>';
  };
  var th = function (k, label, title) {
    var on = TV.sort === k;
    return '<th' + (k ? ' onclick="tvSetSort(\'' + k + '\')"' : '') + ' title="' + tvEsc(title || '') + '" style="text-align:left;padding:8px 10px;font-size:10px;letter-spacing:.06em;text-transform:uppercase;color:' + (on ? '#fff' : 'var(--text3)') + ';font-weight:700;white-space:nowrap;' + (k ? 'cursor:pointer;' : '') + 'border-bottom:1px solid var(--border2);">' + label + (on ? (TV.dir > 0 ? ' ↑' : ' ↓') : '') + '</th>';
  };
  var td = 'padding:9px 8px;border-bottom:1px solid var(--border);font-size:12px;vertical-align:middle;';
  var dim = '<span style="color:var(--text3);">—</span>';
  var body = rows.map(function (r) {
    var st = r.st, p = (PLAYERS[r.name] || {});
    var prog = !st ? '<span style="color:var(--text3);">No program</span>'
      : '<div style="color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:190px;" title="' + tvEsc(st.row.name || '') + '">' + tvEsc(st.row.name || '') + '</div>'
        + '<div style="font-size:10px;color:var(--text3);">' + (st.curWeek === 0 ? 'Starts ' + tvFmt(st.span.start) : 'Wk ' + Math.min(st.curWeek, st.span.weeks) + '/' + st.span.weeks) + '</div>';
    var week = st && st.wkSched ? '<b style="color:' + (st.wkDone >= st.wkSched ? '#4ade80' : st.wkDone ? '#fff' : (r.started ? '#f59e0b' : 'var(--text3)')) + ';">' + st.wkDone + '/' + st.wkSched + '</b>'
      + (st.missed ? '<div style="font-size:10px;color:#f59e0b;">' + st.missed + ' missed · 14d</div>' : '') : dim;
    var logged = !st ? dim : (st.lastT ? '<span style="color:' + (r.notLogging ? '#f59e0b' : 'var(--text2)') + ';">' + tvAgo(st.lastT) + '</span>' : '<span style="color:' + (r.notLogging ? '#f59e0b' : 'var(--text3)') + ';">never</span>')
      + (r.notLogging ? ' <button onclick="event.stopPropagation();tvNudge(\'' + tvJsq(r.name) + '\')" title="Text him a reminder with his link" style="margin-left:4px;padding:2px 7px;border-radius:5px;font-size:10px;font-weight:700;cursor:pointer;background:rgba(34,197,94,.14);border:1px solid rgba(34,197,94,.45);color:#4ade80;">📲 Nudge</button>' : '');
    var pain = r.pain ? '<span style="color:#f87171;font-weight:700;" title="' + tvEsc(r.pain.txt + (r.pain.level ? ' · ' + r.pain.level + '/10' : '') + (r.pain.ramp ? ' · baseball ramp' : '')) + '">🚩 ' + tvEsc(r.pain.txt.split(',')[0]) + '</span><div style="font-size:10px;color:var(--text3);">' + tvFmt(r.pain.date) + '</div>' : dim;
    var load = r.w0 || r.w1 ? '<b style="color:#fff;">' + r.w0.toLocaleString() + '</b>'
      + (r.loadChg != null ? ' <span style="font-size:10px;font-weight:700;color:' + (Math.abs(r.loadChg) > 0.2 ? '#f59e0b' : 'var(--text3)') + ';">' + (r.loadChg > 0 ? '+' : '') + Math.round(r.loadChg * 100) + '%</span>' : '')
      + '<div style="font-size:10px;color:var(--text3);">prev ' + r.w1.toLocaleString() + '</div>' : dim;
    var jump = r.jump ? '<b style="color:' + (r.jumpStale ? 'var(--text3)' : '#fff') + ';">' + r.jump.v.toFixed(1) + '</b>'
      + (r.jump.vsNorm != null && !r.jumpStale ? ' <span title="vs his 90-day norm · colour only when bigger than his noise band (±' + (r.jump.band != null ? r.jump.band.toFixed(1) : '5') + '%)" style="font-size:10px;font-weight:700;color:' + (r.jump.vsNorm < -(r.jump.band != null ? r.jump.band : 5) ? '#f87171' : r.jump.vsNorm > (r.jump.band != null ? r.jump.band : 3) ? '#4ade80' : 'var(--text3)') + ';">' + (r.jump.vsNorm > 0 ? '+' : '') + r.jump.vsNorm.toFixed(1) + '%</span>' : '')
      + '<div style="font-size:10px;color:' + (r.jumpStale ? '#f59e0b' : 'var(--text3)') + ';">cm · ' + tvFmt(r.jump.date) + (r.jumpStale ? ' · due' : '') + '</div>' : (r.grp === 'client' ? dim : '<span style="color:#f59e0b;font-size:11px;">no test</span>');
    var block = !st ? dim : (r.ending || r.ended
      ? '<span style="color:#f59e0b;font-weight:700;">' + (r.ended ? 'Ended ' : 'Ends ') + tvFmt(st.span.end) + '</span><div style="font-size:10px;color:var(--text3);">' + (st.queued ? 'next queued ✓' : 'nothing next') + '</div>'
      : '<span style="color:var(--text2);">' + tvFmt(st.span.end) + '</span><div style="font-size:10px;color:var(--text3);">' + (st.queued ? 'next queued ✓' : st.daysLeft + 'd left') + '</div>')
      + '<div style="margin-top:3px;"><button onclick="event.stopPropagation();brOpen(\'' + tvJsq(st.row.id) + '\')" style="padding:2px 7px;border-radius:5px;font-size:10px;font-weight:700;cursor:pointer;background:rgba(96,165,250,.12);border:1px solid rgba(96,165,250,.4);color:#60a5fa;">📊 Review</button>'
      + (r.ending || r.ended ? ' <button onclick="event.stopPropagation();ofNextBlock(\'' + tvJsq(r.name) + '\')" style="padding:2px 7px;border-radius:5px;font-size:10px;font-weight:700;cursor:pointer;background:rgba(245,158,11,.14);border:1px solid rgba(245,158,11,.45);color:#f59e0b;">⏭ Next</button>' : '') + '</div>';
    var extra = !off ? '<td style="' + td + '">' + (r.as ? '<b style="color:' + (typeof acwrColor === 'function' ? acwrColor(r.as.acwr) : '#fff') + ';">' + r.as.acwr.toFixed(2) + '</b><div style="font-size:10px;color:var(--text3);">strain ' + Math.round(r.as.strain).toLocaleString() + '</div>' : dim) + '</td>' : '';
    var rampTd = TV_HAS_RAMP ? '<td style="' + td + '">' + (r.ramp ? (r.ramp.due ? '<b style="color:#fff;">' + r.ramp.logged + '/' + r.ramp.due + '</b><span style="font-size:10px;color:var(--text3);"> days</span>' + (r.ramp.vol != null ? '<div style="font-size:10px;color:' + (r.ramp.vol >= 0.9 ? '#4ade80' : r.ramp.vol >= 0.6 ? '#f59e0b' : '#f87171') + ';">' + Math.round(r.ramp.vol * 100) + '% of plan</div>' : '') : '<span style="font-size:11px;color:var(--text3);">' + r.ramp.workDays + ' days planned</span>') : dim) + '</td>' : '';
    return '<tr onclick="tvOpen(\'' + tvJsq(r.name) + '\')" style="cursor:pointer;" onmouseover="this.style.background=\'rgba(255,255,255,.03)\'" onmouseout="this.style.background=\'\'">'
      + '<td style="' + td + 'white-space:nowrap;"><span title="' + tvEsc(r.why.join(' · ') || 'All good') + '" style="display:inline-block;width:10px;height:10px;border-radius:50%;background:' + dot[r.lvl] + ';margin-right:8px;vertical-align:middle;"></span>'
      + '<b style="color:#fff;">' + tvEsc(r.name) + '</b><div style="font-size:10px;color:var(--text3);margin-left:18px;">' + tvEsc(typeof posLabel === 'function' ? posLabel(p) : (p.pos || '')) + '</div>'
      + (r.why.length ? '<div style="font-size:10px;color:' + (r.lvl === 'red' ? '#f87171' : r.lvl === 'amber' ? '#fbbf24' : 'var(--text3)') + ';margin-left:18px;max-width:200px;white-space:normal;">' + tvEsc(r.why[0]) + (r.why.length > 1 ? ' +' + (r.why.length - 1) : '') + '</div>' : '') + '</td>'
      + '<td style="' + td + '">' + prog + '</td><td style="' + td + 'text-align:center;">' + week + '</td><td style="' + td + 'white-space:nowrap;">' + logged + '</td>'
      + '<td style="' + td + '">' + pain + '</td><td style="' + td + '">' + load + '</td><td style="' + td + '">' + jump + '</td>' + rampTd + extra + '<td style="' + td + 'min-width:128px;white-space:nowrap;">' + block + '</td></tr>';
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
    + chip('pain', counts.pain, 'Pain · last 14 days', '#ef4444') + chip('log', counts.log, 'Not logging 3+ days', '#f59e0b') + chip('block', counts.block, 'Block ending · nothing next', '#f59e0b')
    + chip('jump', counts.jump, 'Jump test due (30+ days)', '#60a5fa') + chip('none', counts.none, 'No program', '#94a3b8') + '</div>'
    + (TV.flt ? '<div style="font-size:11px;color:var(--text3);margin:-6px 0 10px;">Filtered — <a href="#" onclick="tvSetFilter(TV.flt);return false;" style="color:#60a5fa;">show everyone</a></div>' : '')
    + '<div class="card" style="padding:0;overflow-x:auto;"><table style="width:100%;border-collapse:collapse;"><thead><tr>'
    + th('status', 'Athlete', 'Sort by status: red, amber, green, no program') + th('', 'Program') + th('week', 'This week', 'Sessions finished / scheduled this week') + th('logged', 'Last logged')
    + th('', 'Pain 14d') + th('load', 'Load 7d', 'Session RPE × minutes this week vs last week; amber when it moves more than 20%') + th('jump', 'CMJ latest test', 'Jump height (cm) at his most recent CMJ session (see Data → Methods for how a session is summarised), vs his 90-day norm; coloured only when bigger than his noise band. Year in Review shows season averages.')
    + (TV_HAS_RAMP ? th('', 'Ramp wk', 'Baseball ramp days logged / due this week, volume vs plan') : '') + (!off ? th('', 'ACWR') : '') + th('block', 'Block')
    + '</tr></thead><tbody>' + (body || '<tr><td colspan="10" style="padding:30px;text-align:center;color:var(--text3);font-size:13px;">No athletes match.</td></tr>') + '</tbody></table></div>'
    + '<div style="font-size:11px;color:var(--text3);margin-top:10px;">Click an athlete to open him. Dot: red = pain in the last 7 days or a red check-in' + (off ? '' : ' / red in-season status') + '; amber = not logging, 2+ missed, load ±20%, or block ending with nothing next.</div>';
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
  function start() { if (typeof currentPage === 'undefined' || currentPage === 'team') { try { enterApp('team'); } catch (e) { console.error('[team view]', e); } } }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(start, 0); }); else setTimeout(start, 0);
  setTimeout(function () { if (typeof currentPage !== 'undefined' && currentPage === 'team') renderTeamView(); }, 4000);   // ramp logs land a few seconds in
})();
