// ═══════════════════════════════════════════════════════════════════════════
// Data trust (Dec 2026, director review) — say when a number rests on old or missing data.
//  · 1RM dates: every 1RM gets a date when it changes (cubs_sc_1rm_dates_v1). src 'test' = typed in /
//    tested, 'est' = saved from an Inbox estimate. 1RMs already on file on Dec 16 2026 have no test date:
//    they're stamped "on file since" that day (known:false) — never a made-up test date.
//    Older than 12 weeks → "retest due" (his % loads all hang off it).
//  · Jumps: date of the newest VALD session on file — if nothing new in 7+ days, sync or test.
//  · Session load: Team marks a week "partial" when finished sessions have no RPE × minutes (team-view.js).
// ═══════════════════════════════════════════════════════════════════════════
var DT_RM_KEY = 'cubs_sc_1rm_dates_v1';
var DT_RETEST_DAYS = 84;   // 12 weeks
var _dtSnap = null;
function dtISO(d) { return typeof isoDate === 'function' ? isoDate(d || new Date()) : new Date().toISOString().slice(0, 10); }
function dtDays(iso) { if (!iso) return null; var p = iso.split('-'); return Math.floor((Date.now() - new Date(+p[0], +p[1] - 1, +p[2]).getTime()) / 864e5); }
function dtFmt(iso) { if (!iso) return ''; var p = iso.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }); }
function dtRmDates() { try { return JSON.parse(localStorage.getItem(DT_RM_KEY) || '{}') || {}; } catch (e) { return {}; } }
function dtRmSave(m) { lsSave(DT_RM_KEY, JSON.stringify(m), '1RM dates'); }
function dtRmMark(athlete, lift, src) {
  var m = dtRmDates(); m[athlete] = m[athlete] || {};
  m[athlete][lift] = { d: dtISO(), src: src || 'test', known: true };
  dtRmSave(m);
  _dtSnap = JSON.parse(JSON.stringify(typeof ATHLETE_1RM !== 'undefined' ? ATHLETE_1RM : {}));
}
// Stamp anything without a date (first run, or a 1RM saved on another device before this existed)
function dtRmSeed() {
  if (typeof ATHLETE_1RM === 'undefined') return;
  var m = dtRmDates(), ch = false, t = dtISO();
  Object.keys(ATHLETE_1RM).forEach(function (a) {
    Object.keys(ATHLETE_1RM[a] || {}).forEach(function (l) {
      if (!ATHLETE_1RM[a][l]) return;
      m[a] = m[a] || {};
      if (!m[a][l]) { m[a][l] = { d: t, src: 'test', known: false }; ch = true; }
    });
  });
  if (ch) dtRmSave(m);
  _dtSnap = JSON.parse(JSON.stringify(ATHLETE_1RM));
}
// Diff against the last snapshot: every changed value is a new 1RM today
function dtRmDiff() {
  if (typeof ATHLETE_1RM === 'undefined') return;
  if (!_dtSnap) { dtRmSeed(); return; }
  var m = dtRmDates(), ch = false, t = dtISO();
  Object.keys(ATHLETE_1RM).forEach(function (a) {
    Object.keys(ATHLETE_1RM[a] || {}).forEach(function (l) {
      var v = ATHLETE_1RM[a][l], old = (_dtSnap[a] || {})[l];
      if (v && v !== old) { m[a] = m[a] || {}; if (!(m[a][l] && m[a][l].d === t && m[a][l].src === 'est')) m[a][l] = { d: t, src: 'test', known: true }; ch = true; }
    });
  });
  if (ch) dtRmSave(m);
  _dtSnap = JSON.parse(JSON.stringify(ATHLETE_1RM));
}
// { d, src, known, age, due } for one lift, or null
function dtRmAge(athlete, lift) {
  var e = (dtRmDates()[athlete] || {})[lift]; if (!e) return null;
  var age = dtDays(e.d);
  return { d: e.d, src: e.src, known: !!e.known, age: age, due: age != null && age > DT_RETEST_DAYS };
}
function dtRmLabel(athlete, lift) {
  var a = dtRmAge(athlete, lift); if (!a) return '';
  var when = a.known ? (a.src === 'est' ? 'estimated ' : 'tested ') + dtFmt(a.d) : 'on file since ' + dtFmt(a.d) + ' (test date not recorded)';
  return when + (a.due ? ' · retest due' : '');
}
// Athletes with a live / upcoming program whose 1RMs are 12+ weeks old
function dtRmDue() {
  if (typeof ATHLETE_1RM === 'undefined') return [];
  var live = {};
  (typeof PROGRAM_ROWS !== 'undefined' ? PROGRAM_ROWS : []).forEach(function (r) { live[r.athlete] = 1; });
  var out = [];
  Object.keys(ATHLETE_1RM).forEach(function (a) {
    if (!live[a]) return;
    var lifts = Object.keys(ATHLETE_1RM[a] || {}).filter(function (l) { var x = ATHLETE_1RM[a][l] && dtRmAge(a, l); return x && x.due; });
    if (lifts.length) out.push({ athlete: a, lifts: lifts });
  });
  return out;
}
// Newest VALD session on file (any athlete), from the Jump Profile data
function dtJumpNewest() {
  if (typeof JP === 'undefined' || !JP.data || !JP.data.players) return null;
  var best = null;
  Object.keys(JP.data.players).forEach(function (n) { (JP.data.players[n] || []).forEach(function (s) { if (s && s.d && (!best || s.d > best)) best = s.d; }); });
  return best;
}

(function () {
  if (typeof document === 'undefined') return;
  // Every save of 1RMs goes through persist1RM — date whatever changed
  if (typeof persist1RM === 'function') {
    var _p = persist1RM;
    persist1RM = function () { try { dtRmDiff(); } catch (e) { __errLog.caught(e, 'data trust · 1RM dates'); } return _p.apply(this, arguments); };
  }
  Hooks.on('data:loaded', function () { try { if (!_dtSnap) dtRmSeed(); } catch (e) { __errLog.caught(e, 'data trust · seed'); } }, 'data trust · 1RM dates');
  // 1RM table: the date under every lift
  if (typeof render1RMTable === 'function') {
    var _r = render1RMTable;
    render1RMTable = function () {
      var out = _r.apply(this, arguments);
      try {
        var sel = document.getElementById('rm-athlete-select'), ath = sel && sel.value;
        document.querySelectorAll('#rm-table-wrap input[data-lift]').forEach(function (inp) {
          var lift = inp.getAttribute('data-lift'), card = inp.closest('div[style*="border-radius"]') || inp.parentNode.parentNode;
          if (!ath || !inp.value || !card || card.querySelector('.dt-rm-date')) return;
          var a = dtRmAge(ath, lift), d = document.createElement('div');
          d.className = 'dt-rm-date'; d.textContent = dtRmLabel(ath, lift);
          d.style.cssText = 'font-size:10px;margin-top:3px;color:' + (a && a.due ? '#f59e0b' : 'var(--text3)') + ';';
          card.appendChild(d);
        });
      } catch (e) { __errLog.caught(e, 'data trust · 1RM table'); }
      return out;
    };
  }
})();
