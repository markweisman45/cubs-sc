// ═══════════════════════════════════════════════════════════════════════════
// Program Builder — what a coach needs to see while writing (pbc…)
//   1. Last time: under every row, what he last logged for that exercise (or what was last written)
//   2. Live week totals above the day cards: sets by movement, high-speed yards, accels : decels,
//      jump contacts, minutes a day, with the change from the last full week
//   3. Program Check additions: main lift with no max, day / week set jumps > 20%, high-speed distance
//      > 10%, deloads that don't deload, long accessory rests, per-set loads that don't match the sets,
//      another athlete's swaps, work on a holiday
//   4. Real dates on the day cards, from "Week 1 starts"
// Loaded after js/realization6.js. Nothing here saves or sends a program.
// ═══════════════════════════════════════════════════════════════════════════
var PBC = { all: false, hist: null, histKey: '', asked: false };
var PBC_WEEK_CAP = 0.20;      // Mark: no week up more than 20%
var PBC_REST_MAX = 210;       // s — accessory rests longer than this are flagged

// ── Small helpers ────────────────────────────────────────────────────────────
var PBC_DB = { src: null, n: -1, map: {} };
function pbcDb(name) {
  var db = typeof EXERCISE_DB !== 'undefined' ? EXERCISE_DB : [];
  if (PBC_DB.src !== db || PBC_DB.n !== db.length) {
    PBC_DB = { src: db, n: db.length, map: {} };
    db.forEach(function (e) { if (e && e.name && !PBC_DB.map[e.name.toLowerCase()]) PBC_DB.map[e.name.toLowerCase()] = e; });
  }
  return PBC_DB.map[String(name || '').toLowerCase()] || null;
}
function pbcCat(ex) { return (pbcDb(ex.name) || {}).cat || ex.cat || ''; }
function pbcIsSpeed(b, ex) { return ex.type === 'speed' || b.blockType === 'speed'; }
function pbcIsLiftBlock(b) { return !b.blockType || b.blockType === 'lift'; }
function pbcSets(ex) { return parseInt(ex.sets, 10) || 0; }
function pbcPairL(ex) { return String(ex.pair || '').charAt(0).toUpperCase(); }
function pbcIsMain(ex) { return /[AB]/.test(pbcPairL(ex)) && pbIsMainLift(ex.name, pbcDb(ex.name)); }
function pbcDeload(w) { return mrIsDeload(w); }
function pbcPctText(a, b) { return (b > a ? '+' : '') + Math.round((b / a - 1) * 100) + '%'; }
// Last non-deload week before wi (-1 = none)
function pbcPrevFull(W, wi) { for (var i = wi - 1; i >= 0; i--) if (!pbcDeload(W[i])) return i; return -1; }
function pbcWho() { return typeof PB_STATE !== 'undefined' && PB_STATE && PB_STATE.athlete !== '(Sandbox)' ? PB_STATE.athlete : ''; }

// ── 4. Dates ─────────────────────────────────────────────────────────────────
// Live edit → his start date; a date picked here → PB_STATE.startDate; otherwise a suggestion
// (the Monday after his current block, else next Monday). A suggestion is never saved.
function pbcStart() {
  var pe = typeof PE_LIVE !== 'undefined' && PE_LIVE ? PE_LIVE : null;
  if (pe) return { iso: (document.getElementById('pe-start') || {}).value || pe.startDate || '', live: true };
  if (PB_STATE.startDate) return { iso: PB_STATE.startDate };
  var d = new Date(), today = isoDate(d), iso = ofNextMonday(today), who = pbcWho();
  if (who) ofRowsFor(who).forEach(function (r) { var s = ofSpan(r); if (s && s.end >= today) { var n = ofNextMonday(s.end); if (n > iso) iso = n; } });
  return { iso: iso, guess: true };
}
function pbcSetStart(v) {
  if (v) PB_STATE.startDate = v; else delete PB_STATE.startDate;
  pbuRefresh();
}
function pbcDayISO(st, start, wi, di) { return start ? pbDayISO({ startDate: start, weekData: st.weekData }, wi, di) : null; }
function pbcHoliday(iso) {
  if (!iso) return '';
  var md = iso.slice(5), fixed = { '12-24': 'Christmas Eve', '12-25': 'Christmas', '12-31': "New Year's Eve", '01-01': "New Year's Day", '07-04': 'July 4th' };
  if (fixed[md]) return fixed[md];
  var d = TC.parseISO(iso);
  return d.getMonth() === 10 && d.getDay() === 4 && d.getDate() >= 22 && d.getDate() <= 28 ? 'Thanksgiving' : '';
}
function pbcReportISO() {
  var who = pbcWho(); if (!who || typeof srDates !== 'function') return '';
  var pl = PLAYERS[who]; if (!pl || (typeof isClientPos === 'function' && isClientPos(pl.pos))) return '';
  var d = srDates() || {};
  return (/^(SP|RP|P|C|LHP|RHP)$/i.test(pl.pos || '') || mrIsPitcher(who) ? d.pc : d.pp) || '';
}
function pbcDecorateCards() {
  var grid = document.getElementById('pb-day-grid'), wk = PB_STATE.weekData[PB_STATE.activeWeek]; if (!grid || !wk) return;
  var s = pbcStart(), rep = pbcReportISO();
  Array.prototype.forEach.call(grid.children, function (card, di) {
    var day = wk.days[di]; if (!day || !card.firstElementChild) return;
    var iso = pbcDayISO(PB_STATE, s.iso, PB_STATE.activeWeek, di), hol = pbcHoliday(iso), loc = day.location || wk.location, li = loc && loc !== 'auto' && loc !== 'facility' ? locationInfo(loc) : null;
    if (iso) card.firstElementChild.insertAdjacentHTML('beforeend', ' <span class="pbc-date" title="' + (s.guess ? 'If Week 1 starts ' + escHtml(ofFmt(s.iso)) : escHtml(iso)) + '" style="color:var(--text' + (s.guess ? '3' : '2') + ');letter-spacing:0;font-weight:600;text-transform:none;">' + escHtml(ofFmt(iso)) + '</span>');
    var tags = [];
    if (hol) tags.push([hol, TC.dayHasWork(day) ? '#fbbf24' : 'var(--text3)']);
    if (iso && iso === rep) tags.push(['Report day', '#f87171']);
    if (li) tags.push([li.icon + ' ' + li.label, '#93c5fd']);
    if (tags.length) card.firstElementChild.insertAdjacentHTML('afterend', '<div class="pbc-tags" style="font-size:9px;font-weight:700;margin-bottom:2px;">' + tags.map(function (t) { return '<span style="color:' + t[1] + ';">' + escHtml(t[0]) + '</span>'; }).join(' · ') + '</div>');
  });
}

// ── 2. Week totals ───────────────────────────────────────────────────────────
var PBC_PAT = { squat: 'Squat', hinge: 'Hinge', ham: 'Hinge', single: 'Single-leg', hpush: 'Push', vpush: 'Push', hpull: 'Pull', vpull: 'Pull' };
// Lowest % written on a speed row ("90–95%" → 90); "Max" = 100; blank = unknown
function pbcRowPct(ex) { var s = String(ex.pct || ''), m = s.match(/\d+(?:\.\d+)?/); return m ? +m[0] : /max/i.test(s) ? 100 : null; }
function pbcDayStats(day) {
  var o = { sets: 0, pat: { Squat: 0, Hinge: 0, 'Single-leg': 0, Push: 0, Pull: 0 }, fast: 0, acc: 0, dec: 0, min: 0 };
  if (!day || day.type === 'off') return o;
  (day.blocks || []).forEach(function (b) {
    if (b.blockType === 'session-header') return;
    (b.exercises || []).forEach(function (ex) {
      if (!ex || !ex.name) return;
      if (pbcIsSpeed(b, ex)) {
        var k = mrSpeedKind({ name: ex.name, cat: pbcCat(ex) }), n = (pbcSets(ex) || 1) * (parseInt(ex.reps, 10) || 1), p = pbcRowPct(ex);
        if (k === 'drill' || k === 'tempo') return;
        if ((k === 'accel' || k === 'maxv' || k === 'curve') && (p === null || p >= 90)) o.fast += mrRowYd(ex);
        o.acc += n;
        if (k === 'agility' || /decel|stop|cut|shuttle|dodge|rundown|route/i.test(ex.name)) o.dec += n;
        return;
      }
      if (!pbcIsLiftBlock(b)) return;
      var s = pbcSets(ex), g = PBC_PAT[mrGroup(ex.name, pbcCat(ex), 'lift')];
      o.sets += s; if (g) o.pat[g] += s;
    });
  });
  var t = pbCalcSessionTime(day); o.min = Math.round((t.totalTUT + t.totalRestSec) / 60);
  return o;
}
function pbcWeekStats(st) {
  var contacts = typeof pcWeekly === 'function' ? pcWeekly(st) : [];
  return (st.weekData || []).map(function (w, wi) {
    var o = { deload: pbcDeload(w), sets: 0, pat: {}, fast: 0, acc: 0, dec: 0, jumps: (contacts[wi] || {}).contacts || 0, days: [] };
    (w.days || []).forEach(function (d) {
      var x = pbcDayStats(d); o.days.push(x);
      o.sets += x.sets; o.fast += x.fast; o.acc += x.acc; o.dec += x.dec;
      Object.keys(x.pat).forEach(function (k) { o.pat[k] = (o.pat[k] || 0) + x.pat[k]; });
    });
    o.fast = Math.round(o.fast);
    return o;
  });
}
// "+12%" beside a number; red when it climbs past 20%. Deloads never flag.
function pbcDelta(S, wi, key, min) {
  var W = PB_STATE.weekData, p = pbcPrevFull(W, wi); if (p < 0 || !(S[p][key] > 0)) return '';
  var a = S[p][key], b = S[wi][key], hot = !S[wi].deload && a >= min && b > a * (1 + PBC_WEEK_CAP) + 0.5;
  return ' <span class="' + (hot ? 'pbc-hot' : 'pbc-chg') + '" title="vs Week ' + (p + 1) + ' (' + a + ')' + (hot ? ' — more than 20% up' : '') + '" style="font-size:10px;color:' + (hot ? '#f87171' : 'var(--text3)') + ';' + (hot ? 'font-weight:800;' : '') + '">' + pbcPctText(a, b) + '</span>';
}
function pbcRenderTotals() {
  var el = document.getElementById('pbc-totals'); if (!el) return;
  if (!PB_STATE.weekData || !PB_STATE.weekData.length || !TC) { el.innerHTML = ''; return; }
  var S = pbcWeekStats(PB_STATE), wi = Math.min(PB_STATE.activeWeek || 0, S.length - 1), o = S[wi], W = PB_STATE.weekData, s = pbcStart();
  var item = function (lab, val, tip) { return '<span title="' + escHtml(tip || '') + '" style="white-space:nowrap;"><span style="color:var(--text3);">' + lab + '</span> <b style="color:var(--text);font-family:\'DM Mono\',monospace;">' + val + '</b></span>'; };
  var pats = Object.keys(o.pat).map(function (k) { return '<span style="white-space:nowrap;">' + k + ' <b style="color:var(--text);font-family:\'DM Mono\',monospace;">' + o.pat[k] + '</b></span>'; }).join(' · ');
  var mins = W[wi].days.map(function (d, di) { var m = o.days[di].min; return m ? '<span style="white-space:nowrap;">' + escHtml(d.day) + ' <b style="color:' + (m > 90 ? '#fbbf24' : 'var(--text)') + ';font-family:\'DM Mono\',monospace;">' + m + '</b></span>' : ''; }).filter(Boolean).join(' · ');
  var date = s.live ? '<span style="color:var(--text3);">Week 1 ' + escHtml(ofFmt(s.iso)) + '</span>'
    : '<label style="color:var(--text3);display:inline-flex;align-items:center;gap:5px;">Week 1 starts <input id="pbc-start" type="date" value="' + escHtml(s.iso) + '" onchange="pbcSetStart(this.value)" style="background:var(--bg3);border:1px solid ' + (s.guess ? 'var(--border)' : 'rgba(99,102,241,.6)') + ';border-radius:5px;padding:2px 5px;color:' + (s.guess ? 'var(--text3)' : 'var(--text)') + ';font-size:11px;"></label>' + (s.guess ? '<span style="color:var(--text3);font-size:10px;">suggested</span>' : '');
  el.innerHTML = '<div style="margin-bottom:10px;padding:9px 12px;border:1px solid var(--border);border-radius:8px;background:rgba(255,255,255,0.02);font-size:11px;color:var(--text2);line-height:1.9;">'
    + '<div style="display:flex;flex-wrap:wrap;gap:2px 16px;align-items:center;"><b style="color:#a5b4fc;">Week ' + (wi + 1) + (o.deload ? ' · deload' : '') + '</b>'
    + item('Lift sets', o.sets, 'All sets in lift blocks') .replace(/<\/span>$/, pbcDelta(S, wi, 'sets', 20) + '</span>')
    + item('Sprint yd 90%+', o.fast, 'Free sprints (acceleration, max velocity, curves) written at 90% or more').replace(/<\/span>$/, pbcDelta(S, wi, 'fast', 50) + '</span>')
    + item('Accel : decel', o.acc + ' : ' + o.dec, 'Sprint and agility reps : reps with a programmed stop or cut')
    + item('Jump contacts', o.jumps, 'Foot contacts in jumps and hops').replace(/<\/span>$/, pbcDelta(S, wi, 'jumps', 40) + '</span>')
    + '<span style="margin-left:auto;display:inline-flex;gap:8px;align-items:center;flex-wrap:wrap;">' + date
    + (S.length > 1 ? '<a href="#" onclick="PBC.all=!PBC.all;pbcRenderTotals();return false;" style="color:#a5b4fc;text-decoration:none;">' + (PBC.all ? 'Hide weeks' : 'All weeks') + '</a>' : '') + '</span></div>'
    + '<div><span style="color:var(--text3);">Sets</span> ' + pats + '</div>'
    + (mins ? '<div><span style="color:var(--text3);">Est. minutes</span> ' + mins + '</div>' : '')
    + (PBC.all ? pbcAllWeeks(S) : '') + '</div>';
}
function pbcAllWeeks(S) {
  var pk = ['Squat', 'Hinge', 'Single-leg', 'Push', 'Pull'], td = 'padding:3px 7px;text-align:right;font-family:\'DM Mono\',monospace;white-space:nowrap;', th = 'padding:3px 7px;text-align:right;color:var(--text3);font-weight:600;font-size:10px;white-space:nowrap;';
  return '<div style="overflow-x:auto;margin-top:4px;"><table id="pbc-all" style="border-collapse:collapse;width:100%;font-size:11px;"><tr><th style="' + th + 'text-align:left;">Week</th>' + ['Lift sets', 'Sprint yd 90%+', 'Accel : decel', 'Jumps'].concat(pk).map(function (h) { return '<th style="' + th + '">' + h + '</th>'; }).join('') + '</tr>'
    + S.map(function (o, i) {
      return '<tr style="border-top:1px solid var(--border);"><td style="padding:3px 7px;">W' + (i + 1) + (o.deload ? ' 🔄' : '') + '</td><td style="' + td + '">' + o.sets + pbcDelta(S, i, 'sets', 20) + '</td><td style="' + td + '">' + o.fast + pbcDelta(S, i, 'fast', 50) + '</td><td style="' + td + '">' + o.acc + ' : ' + o.dec + '</td><td style="' + td + '">' + o.jumps + pbcDelta(S, i, 'jumps', 40) + '</td>'
        + pk.map(function (k) { return '<td style="' + td + '">' + (o.pat[k] || 0) + '</td>'; }).join('') + '</tr>';
    }).join('') + '</table></div>';
}

// ── 1. Last time ─────────────────────────────────────────────────────────────
// { exercise name (lower) → newest entry } for one athlete: what he logged, else what was last written
function pbcHistory(who) {
  var rows = (typeof PROGRAM_ROWS !== 'undefined' ? PROGRAM_ROWS : []), today = isoDate(new Date());
  if (PBC.hist && PBC.histKey === who && PBC.histRows === rows) return PBC.hist;
  var out = { log: {}, wrote: {}, lift: {} };
  var keep = function (o, k, e) { if (k && (!o[k] || o[k].date < e.date)) o[k] = e; };
  rows.forEach(function (row) {
    if (row.athlete !== who || !row.pb) return;
    var log = row.log || {};
    (row.pb.weekData || []).forEach(function (wk, wi) { (wk.days || []).forEach(function (d, di) {
      var iso = loggedDayDate({ pb: row.pb, log: log }, wi, di); if (!iso || iso > today) return;
      var rpe = (log['day:' + wi + '-' + di] || {}).rpe;
      (d.blocks || []).forEach(function (b, bi) {
        if (b.blockType === 'session-header') return;
        TC.namedExs(b).forEach(function (ex, ei) {
          if (ex.rtpSkip) return;
          var sets = [], auto = false;
          for (var s = 0; s < TC.setCount(ex); s++) {
            var e = log[TC.lk(wi, di, bi, ei, s)]; if (!e || !e.done) continue;
            if (e.auto) { auto = true; continue; }
            if (parseFloat(e.weight) > 0 || parseInt(e.actual_reps, 10) > 0 || parseFloat(e.time) > 0) sets.push({ w: parseFloat(e.weight) || 0, r: parseInt(e.actual_reps, 10) || 0, t: parseFloat(e.time) || 0, v: parseFloat(e.vel) || 0 });
          }
          var k = ex.name.toLowerCase(), db = pbcDb(ex.name), rec = { date: iso, ex: ex, sets: sets, rpe: rpe, deload: TC.isDeloadWeek(wk), auto: auto };
          if (sets.length) { keep(out.log, k, rec); if (db && db.liftKey) keep(out.lift, db.liftKey.toLowerCase(), rec); }
          keep(out.wrote, k, rec);
        });
      });
    }); });
  });
  PBC.hist = out; PBC.histKey = who; PBC.histRows = rows;
  return out;
}
function pbcSetsText(rec) {
  var S = rec.sets, suf = TC.loadSuffix(rec.ex) || ' lbs';
  if (S.every(function (x) { return x.t && !x.w; })) { var best = Math.min.apply(null, S.map(function (x) { return x.t; })); return 'best ' + best.toFixed(2) + ' s' + (rec.ex.distance ? ' for ' + rec.ex.distance : '') + (S.length > 1 ? ' (' + S.length + ' reps)' : ''); }
  var same = S.every(function (x) { return x.w === S[0].w && x.r === S[0].r; });
  if (same) return S.length + (S[0].r ? '×' + S[0].r : ' sets') + (S[0].w ? ' @ ' + S[0].w + suf : '');
  return S.map(function (x) { return (x.r || '?') + (x.w ? '@' + x.w : ''); }).join(', ') + (S.some(function (x) { return x.w; }) ? suf : '');
}
function pbcLastText(who, ex) {
  var H = pbcHistory(who), k = String(ex.name || '').toLowerCase(), db = pbcDb(ex.name);
  var r = H.log[k], alt = '';
  if (!r && db && db.liftKey && H.lift[db.liftKey.toLowerCase()]) { r = H.lift[db.liftKey.toLowerCase()]; if (r.ex.name.toLowerCase() !== k) alt = r.ex.name + ' '; }
  if (r) return { logged: true, text: 'Last ' + ofFmt(r.date) + ': ' + alt + pbcSetsText(r) + (r.sets.some(function (x) { return x.v; }) ? ' · ' + r.sets.map(function (x) { return x.v ? x.v.toFixed(2) : '–'; }).join(', ') + ' m/s' : '') + (r.rpe ? ' · session RPE ' + r.rpe : '') + (r.deload ? ' · deload' : '') };
  r = H.wrote[k];
  if (r) return { logged: false, text: 'Last written ' + ofFmt(r.date) + ': ' + TC.rxText(r.ex) + (r.ex.calcWeight ? ' (' + r.ex.calcWeight + (TC.loadSuffix(r.ex) || ' lbs') + ')' : '') + (r.auto ? ' · done as written' : ' · no numbers logged') };
  return null;
}
function pbcDecorateRows() {
  var ed = document.getElementById('pb-session-editor'), day = pbDayRef(), who = pbcWho(); if (!ed || !day) return;
  ed.querySelectorAll('.pbc-last').forEach(function (x) { x.remove(); });
  if (!who) return;
  if (!PROGRAM_ROWS.length) { if (!PBC.asked && typeof loadProgramRows === 'function') { PBC.asked = true; loadProgramRows(); } return; }
  ed.querySelectorAll('[data-pb-ex]').forEach(function (inp) {
    var p = inp.getAttribute('data-pb-ex').split('-'), b = day.blocks[+p[0]], ex = b && b.exercises[+p[1]], row = inp.closest('.pbw-row');
    if (!ex || !ex.name || !row || b.blockType === 'mobility' || b.blockType === 'prep') return;
    var t = pbcLastText(who, ex); if (!t) return;
    row.insertAdjacentHTML('afterend', '<div class="pbc-last" style="margin:-3px 0 7px 48px;font-size:10px;color:' + (t.logged ? '#86efac' : 'var(--text3)') + ';">' + escHtml(t.text) + '</div>');
  });
}

// ── 3. Program Check ─────────────────────────────────────────────────────────
function pbcEffort(ex) {
  var s = String(ex.load || ''), p = TC.pctOf(ex); if (p !== null) return p;
  var m = s.match(/RPE\s*(\d+(?:\.\d+)?)(?:\s*[–-]\s*(\d+(?:\.\d+)?))?/i); if (!m) return null;
  var r = m[2] ? (+m[1] + +m[2]) / 2 : +m[1];
  return r >= 9 ? 88 : r >= 8 ? 80 : r >= 7 ? 70 : 60;       // same scale as pctToRPE
}
function pbcReps(ex) {
  var list = String(ex.reps || '').split(',').map(function (x) { return parseInt(x, 10); }).filter(function (x) { return x > 0; }), n = pbcSets(ex), t = 0;
  if (!list.length) return 0; for (var i = 0; i < n; i++) t += list[Math.min(i, list.length - 1)]; return t;
}
function pbcIssues(st) {
  var out = [], W = (st && st.weekData) || []; if (!W.length) return out;
  var add = function (lvl, wi, di, msg, fix, fixLabel, whole) { out.push({ lvl: lvl, wi: wi, di: di, msg: msg, fix: fix || null, fixLabel: fixLabel || '', whole: !!whole }); };
  var F = function (op, wi, di, bi, ei, v) { return { type: 'pbc', op: op, wi: wi, di: di, bi: bi || 0, ei: ei || 0, v: v }; };
  var S = pbcWeekStats(st), who = st.athlete && st.athlete !== '(Sandbox)' ? st.athlete : '';

  // Built with another athlete's rules
  var ar = st.arApplied;
  if (who && ar && ar.athlete && ar.athlete !== who && (ar.swaps || []).length && pbcSwapRows(st).length)
    add('red', 0, 0, 'This block has ' + ar.athlete + '\'s exercises (' + ar.swaps.map(function (s) { return s[1]; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).join(', ') + '), but it is for ' + who, F('reswap', 0, 0), 'Use ' + who.split(' ').slice(-1)[0] + '\'s rules', true);

  // Main lift with nothing to work pounds out from
  if (who) pbuMissingLoads(st, who).forEach(function (x) {
    var at = null;
    W.forEach(function (w, wi) { (w.days || []).forEach(function (d, di) { (d.blocks || []).forEach(function (b) { if (!at && pbcIsLiftBlock(b) && (b.exercises || []).some(function (e) { return e && e.name === x.name && pbcIsMain(e); })) at = [wi, di]; }); }); });
    if (at) { add('yellow', at[0], at[1], x.name + ' is a main lift with no max — ' + who + ' will see ' + x.load + ', not pounds', null, '', true); out[out.length - 1].act = 'loads'; }
  });

  W.forEach(function (w, wi) {
    var p = pbcPrevFull(W, wi), dl = pbcDeload(w);
    if (p >= 0 && !dl && S[p].sets >= 20 && S[wi].sets > S[p].sets * (1 + PBC_WEEK_CAP) + 0.5)
      add('yellow', wi, 0, 'Week ' + (wi + 1) + ' has ' + S[wi].sets + ' lift sets, up from ' + S[p].sets + ' in Week ' + (p + 1) + ' (' + pbcPctText(S[p].sets, S[wi].sets) + ')', null, '', true);
    var ya = p >= 0 ? mrWeekSpeed(W[p]).hsd : {}, yb = mrWeekSpeed(w).hsd;
    (w.days || []).forEach(function (d, di) {
      if (!d || d.type === 'off') return;
      var prev = p >= 0 ? (W[p].days || [])[di] : null, a = p >= 0 && S[p].days[di], b = S[wi].days[di];
      if (a && !dl && a.sets >= 10 && b.sets - a.sets >= 4 && b.sets > a.sets * (1 + PBC_WEEK_CAP))
        add('red', wi, di, b.sets + ' lift sets, up from ' + a.sets + ' in Week ' + (p + 1) + ' (' + pbcPctText(a.sets, b.sets) + ')', F('trim', wi, di, 0, 0, Math.floor(a.sets * (1 + PBC_WEEK_CAP))), 'Trim to ' + Math.floor(a.sets * (1 + PBC_WEEK_CAP)) + ' sets');
      if (!dl && ya[d.day] > 0 && yb[d.day] > ya[d.day] * (1 + MR_RULES.speedHsdCap) + 0.5)
        add('yellow', wi, di, 'high-speed distance ' + Math.round(ya[d.day]) + ' → ' + Math.round(yb[d.day]) + ' yd from Week ' + (p + 1) + ' (' + pbcPctText(ya[d.day], yb[d.day]) + ', your cap is +10%)', F('hsd', wi, di, 0, 0, Math.floor(ya[d.day] * (1 + MR_RULES.speedHsdCap))), 'Cut to ' + Math.floor(ya[d.day] * (1 + MR_RULES.speedHsdCap)) + ' yd');
      var long = [], longMin = 0;
      (d.blocks || []).forEach(function (bk, bi) {
        if (!pbcIsLiftBlock(bk)) return;
        (bk.exercises || []).forEach(function (ex, ei) {
          if (!ex || !ex.name || ex.type === 'speed') return;
          var n = pbcSets(ex), rest = pbParseRestSeconds(ex.rest), main = pbcIsMain(ex);
          if (rest > PBC_REST_MAX && !/[AB]/.test(pbcPairL(ex)) && !main) { long.push({ bi: bi, ei: ei, ex: ex }); longMin += n * rest / 60; }
          if (ex.setLoads && n && ex.setLoads.length !== n)
            add('red', wi, di, ex.name + ' has ' + n + ' sets but weights for ' + ex.setLoads.length, F('setloads', wi, di, bi, ei), 'Sets → ' + ex.setLoads.length);
          if (!dl || !prev) return;
          var q = null; (prev.blocks || []).forEach(function (pb) { (pb.exercises || []).forEach(function (e) { if (!q && e && e.name === ex.name && e.type !== 'speed') q = e; }); });
          if (!q) return;
          var ea = pbcEffort(q), eb = pbcEffort(ex);
          if (ea !== null && eb !== null && eb > ea) add('red', wi, di, 'deload is harder than Week ' + (p + 1) + ' — ' + ex.name + ' goes from ' + q.load + ' to ' + ex.load);
          else if (pbcSets(q) && n > pbcSets(q)) add('red', wi, di, 'deload has more sets than Week ' + (p + 1) + ' — ' + ex.name + ' ' + pbcSets(q) + ' → ' + n);
          else if (main && n >= 3 && pbcReps(ex) >= pbcReps(q) && pbcReps(q) && n >= pbcSets(q)) add('yellow', wi, di, ex.name + ' keeps Week ' + (p + 1) + '\'s sets and reps in the deload (' + n + '×' + ex.reps + ')');
        });
      });
      if (long.length) add(longMin >= 20 ? 'red' : 'yellow', wi, di, long[0].ex.rest + ' rest on ' + (long.length > 1 ? long.length + ' accessory lifts' : long[0].ex.name) + ' = ' + Math.round(longMin) + ' min of rest', F('rest', wi, di), 'Rest → 1:00');
    });
  });

  // Holidays: only against a date he picked (or a live program's)
  var start = st === PB_STATE ? pbcStart() : { iso: st.startDate || '', guess: !st.startDate };
  if (start.iso && !start.guess) W.forEach(function (w, wi) { (w.days || []).forEach(function (d, di) {
    var h = TC.dayHasWork(d) ? pbcHoliday(pbcDayISO(st, start.iso, wi, di)) : '';
    if (h) add('info', wi, di, 'lands on ' + h + ' (' + S[wi].days[di].sets + ' lift sets)');
  }); });
  // Notes vs rows, progressions, unclear rows (js/pb-align.js)
  if (typeof paIssues === 'function') { try { out = out.concat(paIssues(st)); } catch (e) { __errLog.caught(e, 'alignment check'); } }
  // "Ignore" — on purpose in this program
  if (typeof chkIgnored === 'function') out = out.filter(function (i) { return !chkIgnored(st, i.di, i.msg); });
  return out;
}
function pbcTag(st, i) { var d = st.weekData[i.wi].days[i.di] || {}; return i.whole ? 'Whole program' : i.weekOnly ? 'Week ' + (i.wi + 1) : 'W' + (i.wi + 1) + ' · ' + (d.day || '') + ' ' + (d.label || ''); }
// For the ✓ Program Check window (js/program-check.js)
function pbcCheckItems(st) {
  return pbcIssues(st).map(function (i) { var r = (i.rows || []).filter(function (x) { return x.wi === i.wi; })[0]; return { lvl: i.lvl === 'red' ? 'red' : 'yellow', where: { wi: i.wi, di: i.di, bi: r ? r.bi : null, ei: r ? r.ei : null }, tag: pbcTag(st, i), msg: i.msg, fix: i.fix, fixLabel: i.fixLabel, act: i.act }; });
}
function pbcSwapRows(st) {
  var to = {}, rows = []; ((st.arApplied || {}).swaps || []).forEach(function (s) { to[s[1]] = 1; });
  st.weekData.forEach(function (w) { (w.days || []).forEach(function (d) { (d.blocks || []).forEach(function (b) { (b.exercises || []).forEach(function (e) { if (e && e.arFrom && to[e.name]) rows.push(e); }); }); }); });
  return rows;
}
function pbcFix(st, f) {
  if (f.op === 'pa') return paApply(st, f);
  if (f.op === 'reswap') {
    pbcSwapRows(st).forEach(function (e) { e.name = e.arFrom; e.cat = (pbcDb(e.name) || {}).cat || e.cat; delete e.arFrom; delete e.liftKey; delete e.base1RM; delete e.calcWeight; });
    delete st.arApplied; arApply(st, st.athlete, { startDate: st.startDate }); return true;
  }
  var d = st.weekData[f.wi] && st.weekData[f.wi].days[f.di]; if (!d) return false;
  if (f.op === 'rest') {
    (d.blocks || []).forEach(function (b) { if (pbcIsLiftBlock(b)) (b.exercises || []).forEach(function (e) { if (e && pbParseRestSeconds(e.rest) > PBC_REST_MAX && !/[AB]/.test(pbcPairL(e)) && !pbcIsMain(e)) e.rest = '1:00'; }); });
    return true;
  }
  if (f.op === 'trim') return pbcTrim(d, f.v);
  if (f.op === 'hsd') return pbcHsd(st.weekData[f.wi], d, f.v);
  var e = d.blocks[f.bi] && d.blocks[f.bi].exercises[f.ei]; if (!e || !e.setLoads) return false;
  var n = e.setLoads.length; e.sets = String(n);
  if (String(e.reps).indexOf(',') > 0) e.reps = String(e.reps).split(',').slice(0, n).map(function (x) { return x.trim(); }).join(',');
  return true;
}

// Take a set off supporting lifts (C, D, E… — never the main pairs), last rows first, until the day is at the cap
function pbcTrim(d, cap) {
  var rows = []; (d.blocks || []).forEach(function (b) { if (pbcIsLiftBlock(b)) (b.exercises || []).forEach(function (e) { if (e && e.name && e.type !== 'speed' && !/[AB]/.test(pbcPairL(e)) && !pbcIsMain(e)) rows.push(e); }); });
  var guard = 0, changed = false;
  while (pbcDayStats(d).sets > cap && guard++ < 60) {
    var r = rows.slice().reverse().filter(function (e) { return pbcSets(e) > 1; }).sort(function (a, b) { return pbcSets(b) - pbcSets(a); })[0]; if (!r) break;
    r.sets = String(pbcSets(r) - 1); if (typeof pbwFitSets === 'function') pbwFitSets(r); changed = true;
  }
  return changed;
}
// Bring the day's high-speed yards (acceleration, max velocity, curves) down to the cap: take reps off the biggest
// row first (so runs and their notes stay as written); shorten distances only if reps can't get there
function pbcHsd(w, d, cap) {
  var cur = function () { return (mrWeekSpeed({ days: [d] }).hsd[d.day]) || 0; }; if (!(cur() > cap)) return false;
  var rows = []; (d.blocks || []).forEach(function (b) { (b.exercises || []).forEach(function (e) { var k = e && e.type === 'speed' && mrSpeedKind(e); if (k === 'accel' || k === 'maxv' || k === 'curve') rows.push(e); }); });
  var guard = 0;
  while (cur() > cap && guard++ < 40) {
    var r = rows.filter(function (e) { return (parseInt(e.sets, 10) || 1) * (parseInt(e.reps, 10) || 1) > 1; }).sort(function (a, b) { return mrRowYd(b) - mrRowYd(a); })[0]; if (!r) break;
    if ((parseInt(r.reps, 10) || 1) > 1) r.reps = String(parseInt(r.reps, 10) - 1); else r.sets = String((parseInt(r.sets, 10) || 1) - 1);
  }
  guard = 0;
  while (cur() > cap && guard++ < 60) { var big = rows.filter(function (e) { return !e.totalDist && !/float/i.test(e.name); }).sort(function (a, b) { return mrYd(b.distance) - mrYd(a.distance); })[0]; if (!big || mrYd(big.distance) <= 5) break; big.distance = (mrYd(big.distance) - 1) + 'yd'; }
  return true;
}

// ── Wiring ───────────────────────────────────────────────────────────────────
Hooks.transform('pb:checkRules', function (out, state) {
  return out.concat(pbcIssues(state).map(function (i) {
    var d = state.weekData[i.wi].days[i.di] || {};
    return { wi: i.wi, di: i.di, iss: i, level: i.lvl === 'info' ? 'info' : 'warn', msg: (i.whole || i.weekOnly ? '' : 'W' + (state.weekData[i.wi].week || i.wi + 1) + ' ' + d.day + ': ') + i.msg };
  }));
}, 'builder checks');
Hooks.on('pb:dayGrid', function () { pbcRenderTotals(); pbcDecorateCards(); }, 'week totals + dates');
Hooks.on('pb:dayOpened', function () { pbcDecorateRows(); }, 'last time');
Hooks.on('programs:rowsLoaded', function () { PBC.hist = null; if (PB_ACTIVE_DAY && PB_STATE.weekData.length) pbcDecorateRows(); }, 'last time · refresh');
// The Send window starts on the date he picked here (first send only — a re-send keeps its date)
Hooks.on('pb:pushModal', function (progId) {
  var p = SAVED_PROGRAMS.find(function (x) { return String(x.id) === String(progId); }), el = document.getElementById('push-start-date');
  if (!p || !el || (p.pushes || []).length || !p.pbState || !p.pbState.startDate) return;
  el.value = p.pbState.startDate; el.dispatchEvent(new Event('change'));
}, 'builder start date');

// ── Athlete switched → redraw everything that names him (checks, open day, dates, last logged sets) ──
Hooks.on('pb:athlete', function () {
  if (typeof PB_STATE === 'undefined' || !PB_STATE || !(PB_STATE.weekData || []).length) return;
  if (typeof pbRenderDayGrid === 'function') pbRenderDayGrid();
  if (typeof pbRenderChecks === 'function') pbRenderChecks();
  var a = typeof PB_ACTIVE_DAY !== 'undefined' ? PB_ACTIVE_DAY : null;
  if (a && PB_STATE.weekData[a.weekIdx] && PB_STATE.weekData[a.weekIdx].days[a.dayIdx] && typeof pbOpenDay === 'function') pbOpenDay(a.weekIdx, a.dayIdx);
}, 'builder context · athlete switched');
