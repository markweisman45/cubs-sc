// ═══════════════════════════════════════════════════════════════════════════
// Baseball ramp — position players' throwing / hitting / running ramp-up.
//  • The plan lives in the "Position Player Ramp-Up" Sheet. Download its
//    Daily Plan and Roster tabs as CSV and import both here (Annual Plan ›
//    Baseball ramp › ⬆ Update from Sheet). Saved in cubs_sc_ramp_v1 and pushed
//    to the cloud so each athlete sees it on his link (athlete_get_ramp).
//  • Annual plan: a Baseball Ramp section under the lifting blocks — ramp
//    phase, weekly throws / swings / live pitches / sprint yd, game context,
//    and a Spring / Lockout switch (per athlete, or the whole group at once).
//  • The athlete link gets a ⚾ BASEBALL tab with the day's work and his
//    targets in % of max, mph and RPE (js/ramp-athlete.js).
// Loaded after throwing.js.
// ═══════════════════════════════════════════════════════════════════════════
(function () {
  'use strict';
  var KEY = 'cubs_sc_ramp_v1';
  var R = null;
  function load() { try { R = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { R = null; } }
  load();
  window.rampData = function () { return R; };

  var esc = function (v) { return typeof escHtml === 'function' ? escHtml(v) : String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var pad = function (n) { return String(n).padStart(2, '0'); };
  var iso = function (d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  var D = function (s) { var m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? new Date(+m[1], +m[2] - 1, +m[3], 12) : null; };
  var add = function (d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; };
  var monday = function (d) { var x = new Date(d); x.setHours(12, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
  var fmt = function (s) { var d = D(s); return d ? d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : ''; };
  var num = function (n) { return Math.round(n).toLocaleString(); };

  // Day row layout (keep in sync with js/ramp-athlete.js)
  var F = ['date', 'track', 'week', 'phase', 'throwing', 'defense', 'hitting', 'running', 'note', 'tp', 'sp', 'rp', 'tc', 'hc', 'rc', 'throws', 'swings', 'sprintYd', 'accels', 'curved', 'pitches', 'totalFt', 'tof', 'maxThrow'];
  var IX = {}; F.forEach(function (k, i) { IX[k] = i; });
  window.RAMP_FIELDS = F;

  // ── CSV ────────────────────────────────────────────────────────────────
  function parseCSV(text) {
    var rows = [], row = [], cell = '', q = false;
    text = String(text || '').replace(/^﻿/, '');
    for (var i = 0; i < text.length; i++) {
      var c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
      else if (c === '"') q = true;
      else if (c === ',') { row.push(cell); cell = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
      else cell += c;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    return rows.filter(function (r) { return r.some(function (x) { return String(x).trim() !== ''; }); });
  }
  function toNum(v) { if (v == null) return 0; var s = String(v).replace(/[,\s]/g, ''); if (s === '' || s === '—') return 0; var pc = /%$/.test(s); var n = parseFloat(s); if (isNaN(n)) return 0; return pc ? n / 100 : n; }
  function toPct(v) { var s = String(v == null ? '' : v).trim(); if (!s || s === '—') return 0; var n = toNum(s); return n > 1.5 ? n / 100 : n; }
  function toDate(v) {
    var s = String(v || '').trim(), m;
    if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))) return m[1] + '-' + pad(+m[2]) + '-' + pad(+m[3]);
    if ((m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/))) { var y = +m[3]; if (y < 100) y += 2000; return y + '-' + pad(+m[1]) + '-' + pad(+m[2]); }
    // 'Jan 11' / 'Mon, Jan 11' (the Sheet's display format) — no year: take the one within ~6 months of today
    if ((m = s.match(/([A-Za-z]{3})[a-z]*\.?\s+(\d{1,2})(?:,?\s+(\d{4}))?\s*$/))) {
      var mo = 'janfebmaraprmayjunjulaugsepoctnovdec'.indexOf(m[1].toLowerCase()) / 3;
      if (mo >= 0 && mo === Math.floor(mo)) {
        var yr = m[3] ? +m[3] : new Date().getFullYear(), now = new Date();
        if (!m[3]) { var cand = new Date(yr, mo, +m[2], 12); if (cand - now > 183 * 864e5) yr--; else if (now - cand > 183 * 864e5) yr++; }
        return yr + '-' + pad(mo + 1) + '-' + pad(+m[2]);
      }
    }
    var d = new Date(s); return isNaN(d) ? '' : iso(d);
  }
  function col(head, names) {
    for (var n = 0; n < names.length; n++) {
      var want = names[n].toLowerCase();
      for (var i = 0; i < head.length; i++) if (String(head[i]).trim().toLowerCase().indexOf(want) === 0) return i;
    }
    return -1;
  }
  function trackCode(t) { t = String(t || '').toLowerCase(); return /spring|no lock/.test(t) ? 'S' : /lock/.test(t) ? 'L' : 'B'; }   // 'Spring (no lockout)' is the spring track
  function txt(v) { var s = String(v == null ? '' : v).trim(); return s === '—' ? '' : s; }

  function parseDailyPlan(rows) {
    var h = rows[0], C = {
      date: col(h, ['date']), track: col(h, ['track']), pos: col(h, ['position']), throwing: col(h, ['throwing']), defense: col(h, ['defense']),
      hitting: col(h, ['hitting']), running: col(h, ['running']), note: col(h, ['milestone']), week: col(h, ['week']), phase: col(h, ['phase']),
      tp: col(h, ['throw %']), sp: col(h, ['swing %']), rp: col(h, ['sprint %']), tc: col(h, ['throw context']), hc: col(h, ['hitting context']), rc: col(h, ['run context']),
      throws: col(h, ['throws']), swings: col(h, ['swings']), sprintYd: col(h, ['sprint yd']), accels: col(h, ['accels']), curved: col(h, ['curved']),
      pitches: col(h, ['decision pitches']), totalFt: col(h, ['total distance']), tof: col(h, ['time on feet']), maxThrow: col(h, ['max throw'])
    };
    ['date', 'track', 'pos', 'throwing', 'hitting', 'running', 'week'].forEach(function (k) { if (C[k] < 0) throw new Error('Daily Plan CSV is missing the "' + k + '" column.'); });
    var plans = {};
    rows.slice(1).forEach(function (r) {
      var dt = toDate(r[C.date]), pos = txt(r[C.pos]); if (!dt || !pos) return;
      var g = (k) => (C[k] >= 0 ? r[C[k]] : '');
      var d = [dt, trackCode(g('track')), toNum(g('week')), txt(g('phase')), txt(g('throwing')), txt(g('defense')), txt(g('hitting')), txt(g('running')), txt(g('note')),
        toPct(g('tp')), toPct(g('sp')), toPct(g('rp')), toNum(g('tc')), toNum(g('hc')), toNum(g('rc')),
        toNum(g('throws')), toNum(g('swings')), toNum(g('sprintYd')), toNum(g('accels')), toNum(g('curved')), toNum(g('pitches')), toNum(g('totalFt')), toNum(g('tof')), txt(g('maxThrow'))];
      (plans[pos] = plans[pos] || []).push(d);
    });
    Object.keys(plans).forEach(function (p) { plans[p].sort(function (a, b) { return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] < b[1] ? -1 : 1; }); });
    return plans;
  }
  function parseRoster(rows) {
    var h = rows[0], C = { name: col(h, ['athlete']), pos: col(h, ['position group']), p: col(h, ['position']), cap: col(h, ['long-toss']), mt: col(h, ['max throw']), mb: col(h, ['max bat']), ms: col(h, ['max sprint']), sw: col(h, ['swings']) };
    if (C.p === C.pos) C.p = h.findIndex(function (x) { return String(x).trim().toLowerCase() === 'position'; });
    if (C.name < 0 || C.pos < 0) throw new Error('Roster CSV needs Athlete and Position group columns.');
    var A = {};
    rows.slice(1).forEach(function (r) {
      var n = txt(r[C.name]); if (!n) return;
      A[n] = { pos: C.p >= 0 ? txt(r[C.p]) : '', group: txt(r[C.pos]), cap: C.cap >= 0 ? toNum(r[C.cap]) : 0, maxThrow: C.mt >= 0 ? toNum(r[C.mt]) : 0, maxBat: C.mb >= 0 ? toNum(r[C.mb]) : 0, maxSprint: C.ms >= 0 ? toNum(r[C.ms]) : 0, peakSwings: C.sw >= 0 ? toNum(r[C.sw]) : 0 };
    });
    return A;
  }

  // ── Save / sync ────────────────────────────────────────────────────────
  function save() {
    localStorage.setItem(KEY, JSON.stringify(R));
    try { if (typeof syncToSupabase === 'function') syncToSupabase(false); } catch (e) { console.warn('[ramp] sync', e); }
    rerender();
  }
  function rerender() { try { if (document.getElementById('annual-grid') && typeof renderAnnualPlan === 'function') renderAnnualPlan(); } catch (e) {} }

  window.rampPickFiles = function () {
    var f = document.getElementById('ramp-file');
    if (!f) { f = document.createElement('input'); f.type = 'file'; f.id = 'ramp-file'; f.accept = '.csv,text/csv'; f.multiple = true; f.style.display = 'none'; f.onchange = function () { var list = Array.prototype.slice.call(f.files); f.value = ''; rampImport(list); }; document.body.appendChild(f); }
    f.click();
  };
  function readFile(file) { return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(r.result); }; r.onerror = rej; r.readAsText(file); }); }
  window.rampImport = async function (files) {
    files = Array.prototype.slice.call(files || []);
    try {
      var plans = null, athletes = null, seen = [];
      for (var i = 0; i < files.length; i++) {
        var rows = parseCSV(await readFile(files[i])), kind = '';
        // The header may not be the first line (title rows) — look through the first 10
        for (var j = 0; j < Math.min(10, rows.length) && !kind; j++) {
          var h = rows[j].map(function (x) { return String(x).trim().toLowerCase(); });
          if (h.indexOf('throwing') >= 0 && h.indexOf('running') >= 0) { plans = parseDailyPlan(rows.slice(j)); kind = 'Daily Plan'; }
          else if (h.indexOf('athlete') >= 0 && h.some(function (x) { return x.indexOf('position group') === 0; })) { athletes = parseRoster(rows.slice(j)); kind = 'Roster'; }
        }
        seen.push(files[i].name + ' → ' + (kind || 'not recognized (starts: ' + (rows[0] || []).slice(0, 4).join(', ') + ')'));
      }
      if (!plans && !athletes) { alert('Pick the Daily Plan and/or Roster CSV downloaded from the ramp Sheet.\n\n' + seen.join('\n')); return; }
      if (!plans && !(R && R.plans && Object.keys(R.plans).length)) { alert('The Daily Plan CSV wasn\'t in the files you picked — pick both the Daily Plan and the Roster CSV.\n\n' + seen.join('\n')); return; }
      var old = R || { athletes: {}, plans: {} };
      var next = { v: 1, importedAt: new Date().toISOString(), plans: plans || old.plans || {}, athletes: {} };
      var src = athletes || old.athletes || {};
      Object.keys(src).forEach(function (n) { var o = (old.athletes || {})[n] || {}; next.athletes[n] = Object.assign({}, src[n], { track: o.track || 'L' }, o.start ? { start: o.start } : {}, o.runWeeks ? { runWeeks: o.runWeeks } : {}); });
      var groups = Object.keys(next.plans), days = groups.reduce(function (s, g) { return s + next.plans[g].length; }, 0);
      var miss = Object.keys(next.athletes).filter(function (n) { return !next.plans[next.athletes[n].group]; });
      if (!confirm('Update the baseball ramp?\n\n' + seen.join('\n') + '\n\n' + groups.length + ' position groups · ' + days + ' plan days\n' + Object.keys(next.athletes).length + ' athletes: ' + Object.keys(next.athletes).join(', ')
        + (miss.length ? '\n\n⚠ No plan for: ' + miss.join(', ') : '') + '\n\nTracks you already set (Spring / Lockout) are kept.')) return;
      R = next; save();
      if (typeof showStatus === 'function') showStatus('✅ Baseball ramp updated — on the annual plan and athletes\' links', 'success');
    } catch (e) { console.error('[ramp] import', e); alert('Couldn\'t read that file: ' + e.message); }
  };
  window.rampSetTrack = function (who, t) {
    if (!R) return;
    var names = who.indexOf('grp:') === 0 ? groupMembers(who.slice(4)) : [who];
    names.forEach(function (n) { if (R.athletes[n]) R.athletes[n].track = t; });
    save();
  };
  function groupMembers(gid) { try { return (typeof AG !== 'undefined' && AG[gid] && AG[gid].members) || []; } catch (e) { return []; } }

  // ── Model ──────────────────────────────────────────────────────────────
  function daysFor(a) {
    if (!R || !a) return [];
    var P = R.plans[a.group] || [];
    var days = P.filter(function (d) { return d[IX.track] === 'B' || d[IX.track] === (a.track || 'L'); });
    var name = a.name || Object.keys(R.athletes).filter(function (n) { return R.athletes[n] === a; })[0];
    return rampPersonal(name, a, days);   // his own starting point (js/ramp-start.js)
  }
  // Athletes whose running is their strength program: the weeks that program has speed work
  function syncRunWeeks() {
    // Saves made while the page is still loading aren't sent to the cloud — wait until it's done
    if (typeof _syncBooting !== 'undefined' && _syncBooting) { setTimeout(syncRunWeeks, 2000); return; }
    if (!R || !R.athletes || typeof PROGRAM_ROWS === 'undefined' || !PROGRAM_ROWS.length || typeof mrWeekSpeed !== 'function') return;
    var changed = false;
    Object.keys(R.athletes).forEach(function (n) {
      var a = R.athletes[n]; if (rsStart(n, a).run !== 'program') return;
      var set = {};
      PROGRAM_ROWS.forEach(function (row) {
        var pb = row.pb; if (row.athlete !== n || !pb || !pb.startDate || !pb.weekData) return;
        var ws = monday(D(pb.startDate));
        pb.weekData.forEach(function (w, i) { var t = 0; try { t = mrWeekSpeed(w).total; } catch (e) {} if (t > 0) set[iso(add(ws, i * 7))] = 1; });
      });
      var list = Object.keys(set).filter(function (w) { return w >= '2026-12-28'; }).sort();
      if (list.join() !== (a.runWeeks || []).join()) { a.runWeeks = list; changed = true; }
    });
    if (changed) save();
  }
  window.rampSyncRunWeeks = syncRunWeeks;
  Hooks.on('programs:rowsLoaded', syncRunWeeks, 'baseball ramp · running from the program');
  function startLabel(n) {
    var a = R.athletes[n], S = rsStart(n, a), t = [];
    if (S.all === 'plus') t.push('starts slightly above the plan');
    if (S.hit === 'ahead') t.push('hitting starts at week 3');
    if (S.run === 'program') t.push('running from his strength program');
    if (S.run === 'zero') t.push('running builds from zero');
    if (a.peakSwings) t.push('peak swing day ' + a.peakSwings);
    return t.length ? ' · ' + t.join(' · ') : '';
  }
  function weekAgg(days) {
    var W = {};
    days.forEach(function (d) {
      var ws = iso(monday(D(d[IX.date]))), w = W[ws];
      if (!w) w = W[ws] = { ws: ws, week: d[IX.week], phase: d[IX.phase], throws: 0, swings: 0, pitches: 0, sprintYd: 0, days: 0, tc: 0, hc: 0, rc: 0, tpMax: 0, spMax: 0, rpMax: 0, notes: [] };
      w.throws += d[IX.throws]; w.swings += d[IX.swings]; w.pitches += d[IX.pitches]; w.sprintYd += d[IX.sprintYd];
      if (d[IX.throws] || d[IX.swings] || d[IX.sprintYd]) w.days++;
      w.tc = Math.max(w.tc, d[IX.tc]); w.hc = Math.max(w.hc, d[IX.hc]); w.rc = Math.max(w.rc, d[IX.rc]);
      w.tpMax = Math.max(w.tpMax, d[IX.tp]); w.spMax = Math.max(w.spMax, d[IX.sp]); w.rpMax = Math.max(w.rpMax, d[IX.rp]);
      if (d[IX.note] && !/^off$/i.test(d[IX.note])) w.notes.push(fmt(d[IX.date]) + ': ' + d[IX.note]);
      w.phase = d[IX.phase] || w.phase;
    });
    return W;
  }
  window.rampDays = function (name) { var a = R && R.athletes[name]; return a ? daysFor(a) : []; };
  window.rampStartText = function (n) { return R && R.athletes[n] ? startLabel(n).replace(/^ · /, '') : ''; };
  window.rampWeekAgg = function (name) { var a = R && R.athletes[name]; return a ? weekAgg(daysFor(a)) : {}; };

  // ── Athletes' logs: what they actually did (ramp_logs; saved from their link) ──
  // log = { thr:{n,ft,mph,rpe}, hit:{n,live,mph,rpe}, run:{yd,mph,rpe}, pain, note, plan, skip, at }
  var RL = {}, RL_LOADED = false, RL_LOADING = null;
  window.rampLogs = function () { return RL; };
  function rlLoad(force) {
    if (RL_LOADING && !force) return RL_LOADING;
    RL_LOADING = (async function () {
      try {
        var db = typeof getSupaClient === 'function' ? getSupaClient() : null; if (!db) return;
        var q = await db.from('ramp_logs').select('athlete,day,log');
        if (q.error) { console.warn('[ramp logs]', q.error.message); return; }
        var next = {}; (q.data || []).forEach(function (x) { (next[x.athlete] = next[x.athlete] || {})[x.day] = x.log || {}; });
        RL = next; RL_LOADED = true;
        rerender();
        try { if (typeof renderInbox === 'function' && document.getElementById('inbox-body')) renderInbox(); else if (typeof updateInboxBadge === 'function') updateInboxBadge(); } catch (e) {}
      } catch (e) { console.warn('[ramp logs]', e); }
    })();
    return RL_LOADING;
  }
  window.rampLogsReload = function () { return rlLoad(true); };
  Hooks.emit('ramp:changed');   // this file loads late: anything already on screen can add the ramp
  setTimeout(function () { rlLoad(); }, 2500);
  setInterval(function () { if (document.visibilityState === 'visible') rlLoad(true); }, 5 * 60 * 1000);

  // RPE ↔ % of max — same scale the athlete page shows him (target RPE sits low on purpose)
  function pctRpe(x) { return Math.min(10, Math.max(2, Math.round(5 + (x - 0.78) / 0.22 * 5))); }
  function rpePct(r) { return r ? Math.max(0.5, Math.min(1, 0.78 + (r - 5) / 5 * 0.22)) : 0; }
  function actualPct(o, max, planPct, asPlanned) {
    if (!o) return { p: 0, est: false };
    if (o.mph && max) return { p: o.mph / max, est: false };
    if (asPlanned && planPct) return { p: planPct, est: false, rpe: o.rpe };
    if (o.rpe) return { p: rpePct(o.rpe), est: true, rpe: o.rpe };
    return { p: 0, est: false };
  }
  // Above plan: mph → more than 8 points of max over the plan; RPE → 2+ over the target RPE he was shown
  function overPlan(label, a, plan) {
    if (!plan || !a.p) return '';
    if (a.est) return a.rpe >= pctRpe(plan) + 2 ? label + ' RPE ' + a.rpe + ' vs target ' + pctRpe(plan) : '';
    return a.p > plan + 0.08 ? label + ' ' + Math.round(a.p * 100) + '% vs plan ' + Math.round(plan * 100) + '%' : '';
  }
  // One day: plan vs what he logged
  function dayCompare(a, d) {
    var L = ((RL[a.name] || {})[d[IX.date]]) || null;
    var mt = String(d[IX.maxThrow] || ''), ft = /^\d+$/.test(mt) ? +mt : (mt === 'cap' && a.cap ? a.cap : 0);
    var P = { thr: d[IX.throws], ft: ft, tp: d[IX.tp], hit: d[IX.swings], live: d[IX.pitches], sp: d[IX.sp], yd: d[IX.sprintYd], rp: d[IX.rp] };
    var work = !!(d[IX.throwing] || d[IX.hitting] || d[IX.running]);
    var out = { date: d[IX.date], d: d, plan: P, log: L, work: work };
    if (L && !L.skip) {
      var t = actualPct(L.thr, a.maxThrow, P.tp, L.plan), s = actualPct(L.hit, a.maxBat, P.sp, L.plan), r = actualPct(L.run, a.maxSprint, P.rp, L.plan);
      out.act = { thr: (L.thr || {}).n || 0, ft: (L.thr || {}).ft || 0, tp: t, hit: (L.hit || {}).n || 0, live: (L.hit || {}).live || 0, sp: s, yd: (L.run || {}).yd || 0, rp: r };
      out.over = [overPlan('throw', t, P.tp), overPlan('swing', s, P.sp), overPlan('sprint', r, P.rp)].filter(Boolean);
    }
    return out;
  }
  // A week for one athlete: planned vs done volume, days logged
  function weekCompare(name, wsISO) {
    var a = R && R.athletes[name]; if (!a) return null;
    a = Object.assign({ name: name }, a);
    var today = iso(new Date()), ws = D(wsISO), we = iso(add(ws, 6));
    var days = daysFor(a).filter(function (d) { return d[IX.date] >= wsISO && d[IX.date] <= we; });
    var w = { days: [], workDays: 0, due: 0, logged: 0, skipped: 0, pain: [], over: [], pT: 0, aT: 0, pS: 0, aS: 0, pY: 0, aY: 0 };
    days.forEach(function (d) {
      var c = dayCompare(a, d); w.days.push(c);
      if (!c.work) return;
      w.workDays++;
      if (d[IX.date] > today) return;
      w.due++;
      if (c.log) { w.logged++; if (c.log.skip) w.skipped++; if (c.log.pain && c.log.pain !== 'none') w.pain.push(c.date); if (c.over && c.over.length) w.over.push(c.date); }
      w.pT += c.plan.thr || 0; w.pS += c.plan.hit || 0; w.pY += c.plan.yd || 0;
      if (c.act) { w.aT += c.act.thr; w.aS += c.act.hit; w.aY += c.act.yd; }
    });
    var parts = [[w.aT, w.pT], [w.aS, w.pS], [w.aY, w.pY]].filter(function (x) { return x[1] > 0; });
    w.vol = parts.length ? parts.reduce(function (s, x) { return s + Math.min(1.5, x[0] / x[1]); }, 0) / parts.length : null;
    return w;
  }
  window.rampWeekCompare = weekCompare;
  function cellFor(name, w, wk) {
    var c = weekCompare(name, wk);
    if (!c || !c.workDays) return '';
    if (!c.due) return { html: '', title: '' };
    var col, txt;
    if (!c.logged) { col = '#475569'; txt = '–'; }
    else {
      var v = c.vol == null ? 1 : c.vol, cov = c.logged / c.due;
      col = c.pain.length ? '#ef4444' : (v >= 0.9 && cov >= 0.8) ? '#22c55e' : (v >= 0.6 && cov >= 0.5) ? '#f59e0b' : '#ef4444';
      txt = c.vol == null ? '✓' : Math.round(c.vol * 100);
    }
    var tip = name + ' · ' + c.logged + '/' + c.due + ' days logged' + (c.skipped ? ' (' + c.skipped + ' skipped)' : '')
      + (c.pT ? '\nThrows ' + num(c.aT) + ' / ' + num(c.pT) : '') + (c.pS ? '\nSwings ' + num(c.aS) + ' / ' + num(c.pS) : '') + (c.pY ? '\nSprint yd ' + num(c.aY) + ' / ' + num(c.pY) : '')
      + (c.pain.length ? '\n🚩 Sore: ' + c.pain.map(fmt).join(', ') : '') + (c.over.length ? '\n⚡ Above plan: ' + c.over.map(fmt).join(', ') : '') + '\nClick for day by day';
    return { html: '<div class="rmp-lv" style="background:' + col + '44;color:#fff;cursor:pointer;">' + (c.pain.length ? '🚩' : '') + txt + '</div>', title: tip };
  }

  // Day-by-day modal
  window.rampWeekOpen = function (name, wk) {
    var c = weekCompare(name, wk); if (!c) return;
    var a = R.athletes[name];
    var m = document.getElementById('rampLogModal');
    if (!m) { m = document.createElement('div'); m.id = 'rampLogModal'; m.className = 'modal-overlay'; m.style.display = 'none'; document.body.appendChild(m); }
    var cell = function (act, plan, unit) { if (!plan && !act) return '<td style="color:var(--text3);">—</td>'; var bad = plan && act != null && act < plan * 0.8, hi = plan && act > plan * 1.15; return '<td' + (bad ? ' style="color:#fbbf24;"' : hi ? ' style="color:#f87171;"' : '') + '>' + (act == null ? '<span style="color:var(--text3);">' + num(plan) + '</span>' : num(act) + (plan ? '<span style="color:var(--text3);"> / ' + num(plan) + '</span>' : '')) + (unit || '') + '</td>'; };
    var pcell = function (A, k, plan) {
      var x = A && A[k]; if (!plan && !(x && x.p)) return '<td style="color:var(--text3);">—</td>';
      var hi = x && overPlan('', x, plan);
      var shown = !x || !x.p ? '<span style="color:var(--text3);">—</span>' : x.est ? 'RPE ' + x.rpe : Math.round(x.p * 100) + '%';
      var tgt = plan ? (x && x.est ? 'RPE ' + pctRpe(plan) : Math.round(plan * 100) + '%') : '';
      return '<td' + (hi ? ' style="color:#f87171;font-weight:700;"' : '') + '>' + shown + (tgt ? '<span style="color:var(--text3);"> / ' + tgt + '</span>' : '') + '</td>';
    };
    var today = iso(new Date());
    var rows = c.days.map(function (x) {
      var d = x.d, L = x.log, A = x.act || null, dn = D(x.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
      if (!x.work) return '<tr style="color:var(--text3);"><td>' + dn + '</td><td colspan="8">Off</td></tr>';
      var status = !L ? (x.date > today ? '<span style="color:var(--text3);">upcoming</span>' : '<span style="color:#94a3b8;">not logged</span>') : L.skip ? '<span style="color:#fbbf24;">skipped</span>' : L.plan ? '<span style="color:#4ade80;">as planned</span>' : '<span style="color:#4ade80;">logged</span>';
      var pain = L && L.pain && L.pain !== 'none' ? ' <span style="color:#f87171;">🚩 ' + esc(L.pain === 'arm' ? 'arm/shoulder' : L.pain === 'leg' ? 'hamstring/leg' : 'other') + '</span>' : '';
      var r = '<tr><td style="white-space:nowrap;">' + dn + '<div style="font-size:10px;">' + status + pain + '</div></td>'
        + cell(A ? A.thr : null, x.plan.thr) + cell(A ? A.ft || null : null, x.plan.ft, ' ft') + pcell(A, 'tp', x.plan.tp)
        + cell(A ? A.hit : null, x.plan.hit) + pcell(A, 'sp', x.plan.sp)
        + cell(A ? A.yd : null, x.plan.yd) + pcell(A, 'rp', x.plan.rp) + '<td style="max-width:180px;font-size:11px;color:var(--text2);">' + esc((L && L.note) || '') + '</td></tr>';
      return r;
    }).join('');
    m.innerHTML = '<div class="modal-box" style="width:960px;max-width:96vw;max-height:88vh;overflow:auto;">'
      + '<div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:10px;"><div><div style="font-family:\'Bebas Neue\',sans-serif;font-size:22px;letter-spacing:1px;color:#6BA3F8;">⚾ ' + esc(name) + ' — week of ' + esc(fmt(wk)) + '</div>'
      + '<div style="font-size:11px;color:var(--text3);margin-top:2px;">' + esc(a.group + (a.pos ? ' · ' + a.pos : '')) + ' · max arm ' + (a.maxThrow || '—') + ' / bat ' + (a.maxBat || '—') + ' / sprint ' + (a.maxSprint || '—') + ' mph · done / plan · RPE = no radar, compared with the target RPE he was shown</div></div>'
      + '<button onclick="closeModal(\'rampLogModal\')" style="background:none;border:none;color:var(--text3);font-size:18px;cursor:pointer;">✕</button></div>'
      + '<table style="width:100%;border-collapse:collapse;font-size:12px;" class="rmp-tbl"><thead><tr style="color:var(--text3);font-size:10px;text-transform:uppercase;letter-spacing:.06em;text-align:left;"><th>Day</th><th>Throws</th><th>Longest</th><th>Throw %</th><th>Swings</th><th>Swing %</th><th>Sprint yd</th><th>Sprint %</th><th>Note</th></tr></thead><tbody>' + rows + '</tbody></table>'
      + '<div style="font-size:11px;color:var(--text3);margin-top:10px;">Yellow = under 80% of the planned volume · red = over 115% of planned volume, or effort above plan (mph: 8+ points of max over the planned %; RPE: 2+ over his target RPE).</div></div>';
    openModal('rampLogModal');
  };

  // ── Styles ─────────────────────────────────────────────────────────────
  var css = ''
    + '.apg tr.rmp td.c{padding:1px;}'
    + '.apg .rmp-bar{display:flex;align-items:flex-end;justify-content:center;height:22px;}'
    + '.apg .rmp-bar i{display:block;width:70%;border-radius:2px 2px 0 0;}'
    + '.apg .rmp-ph{font-size:8px;font-weight:700;border-radius:3px;padding:2px 0;}'
    + '.apg .rmp-lv{font-size:9px;font-weight:700;border-radius:3px;padding:1px 0;}'
    + '.rmp-pill{display:inline-block;padding:2px 9px;border-radius:100px;font-size:10px;font-weight:700;cursor:pointer;border:1px solid rgba(255,255,255,.15);color:var(--text2);margin-left:4px;background:transparent;}'
    + '.rmp-pill.on{background:#f59e0b;color:#111;border-color:#f59e0b;}'
    + '.rmp-pill.on.lk{background:#ef4444;color:#fff;border-color:#ef4444;}'
    + '.rmp-tbl td,.rmp-tbl th{padding:6px 8px;border-bottom:1px solid var(--border);vertical-align:top;}'
    + '.rmp-btn{display:inline-block;padding:2px 9px;border-radius:6px;font-size:10px;font-weight:700;cursor:pointer;border:1px solid rgba(255,255,255,.15);color:#fff;background:rgba(255,255,255,.06);margin-left:6px;}';
  var st = document.createElement('style'); st.id = 'rmp-css'; st.textContent = css; document.head.appendChild(st);

  var PH = function (p) {
    p = String(p || '').toLowerCase();
    if (/lockout/.test(p)) return { c: '#ef4444', s: /fully/.test(p) ? 'Full' : /game-ready/.test(p) ? 'GmRdy' : /rebuild/.test(p) ? 'Rbld' : /hold/.test(p) ? 'Hold' : '3inn' };
    if (/spring/.test(p)) return { c: '#f59e0b', s: 'ST' };
    if (/re-entry/.test(p)) return { c: '#5eead4', s: 'Entry' };
    if (/build/.test(p)) return { c: '#14b8a6', s: 'Base' };
    if (/extend/.test(p)) return { c: '#0ea5e9', s: 'Ext' };
    if (/position/.test(p)) return { c: '#3b82f6', s: 'Pos' };
    if (/game-like/.test(p)) return { c: '#8b5cf6', s: 'Game' };
    if (/camp/.test(p)) return { c: '#a855f7', s: 'Camp' };
    return { c: '#94a3b8', s: p.slice(0, 4) };
  };
  var LV = ['#475569', '#5eead4', '#14b8a6', '#3b82f6', '#8b5cf6', '#ef4444', '#ef4444'];

  // ── Annual plan rows ───────────────────────────────────────────────────
  function isPositionPlayer(name) {
    try { var pl = typeof PLAYERS !== 'undefined' ? PLAYERS[name] : null; if (!pl) return false; return !(typeof isPitcherPos === 'function' && isPitcherPos(pl.pos)) && !(typeof isClientPos === 'function' && isClientPos(pl.pos)); } catch (e) { return false; }
  }
  Hooks.transform('annual:grid', function (h, M, opts) {
      try {
        if (opts && opts.print && !(R && R.athletes)) return h;
        var who = String(M.athlete || ''), isGrp = who.indexOf('grp:') === 0;
        var members = isGrp ? groupMembers(who.slice(4)) : [who];
        var inRamp = R ? members.filter(function (n) { return R.athletes && R.athletes[n]; }) : [];
        var show = inRamp.length || (!R && (isGrp ? members.some(isPositionPlayer) : isPositionPlayer(who)));
        if (!show) return h;
        var W = M.weeks.slice(opts.from || 0, opts.to || M.weeks.length), P = !!opts.print;
        var td = function (w, inner, extra, title) { return '<td class="c' + (w.isToday ? ' today' : '') + '"' + (extra ? ' style="' + extra + '"' : '') + (title ? ' title="' + esc(title) + '"' : '') + '>' + (inner || '') + '</td>'; };
        var row = function (label, cells) { return '<tr class="rmp"><td class="lbl">' + label + '</td>' + cells + '</tr>'; };
        var key = function (w) { return iso(new Date(w.ws.getFullYear(), w.ws.getMonth(), w.ws.getDate(), 12)); };
        var head = function (inner) { return '<tr class="rmp-h"><td class="lbl" style="color:#fff;background:#1c2230;">⚾ Baseball Ramp</td><td colspan="' + W.length + '" style="text-align:left;padding:3px 8px;font-size:9px;color:var(--text3);background:rgba(255,255,255,.04);">' + inner + '</td></tr>'; };
        var imp = P ? '' : '<span class="rmp-btn" onclick="rampPickFiles()" title="Download the Daily Plan and Roster tabs of the ramp Sheet as CSV, then pick both files">⬆ Update from Sheet</span>';
        if (!inRamp.length) return insert(h, W, head('No ramp loaded yet.' + imp));

        // Whose numbers: the athlete, or (group) the first member in the ramp; the group header lists the rest
        var lead = R.athletes[inRamp[0]], days = daysFor(lead), A = weekAgg(days);
        var tracks = inRamp.map(function (n) { return R.athletes[n].track || 'L'; }), allL = tracks.every(function (t) { return t === 'L'; }), allS = tracks.every(function (t) { return t === 'S'; });
        var tgt = esc(who).replace(/'/g, '&#39;');
        var sw = P ? (allL ? 'Lockout track' : allS ? 'Spring track' : 'Mixed tracks')
          : 'Track: <span class="rmp-pill' + (allS ? ' on' : '') + '" onclick="rampSetTrack(\'' + tgt + '\',\'S\')">Spring</span><span class="rmp-pill lk' + (allL ? ' on' : '') + '" onclick="rampSetTrack(\'' + tgt + '\',\'L\')">Lockout</span>';
        var info = isGrp
          ? esc(inRamp.length + ' of ' + members.length + ' in the ramp' + (inRamp.length < members.length ? ' (add the rest to the Sheet Roster)' : '') + ' · numbers shown: ' + inRamp[0] + ' (' + lead.group + ')')
          : esc(lead.group + (lead.pos ? ' · ' + lead.pos : '') + (lead.cap ? ' · long-toss cap ' + lead.cap + ' ft' : '') + (lead.maxThrow ? ' · arm ' + lead.maxThrow + ' / bat ' + lead.maxBat + ' / sprint ' + lead.maxSprint + ' mph' : '') + startLabel(inRamp[0]));
        var rows = head(sw + ' · ' + info + (R.importedAt ? ' · updated ' + fmt(R.importedAt.slice(0, 10)) : '') + imp);
        var get = function (w) { return A[key(w)]; };
        var mx = { throws: 1, swings: 1, pitches: 1, sprintYd: 1 };
        Object.keys(A).forEach(function (k) { Object.keys(mx).forEach(function (m) { mx[m] = Math.max(mx[m], A[k][m]); }); });
        rows += row('Ramp Phase', W.map(function (w) {
          var a = get(w); if (!a) return td(w, '');
          var p = PH(a.phase);
          return td(w, '<div class="rmp-ph" style="background:' + p.c + '33;color:' + (P ? '#111' : p.c) + ';">' + esc(p.s) + '</div>', '', 'Wk ' + a.week + ' · ' + a.phase + (a.notes.length ? '\n' + a.notes.join('\n') : ''));
        }).join(''));
        var bar = function (label, k, color, unit) {
          return row(label, W.map(function (w) {
            var a = get(w); if (!a || !a[k]) return td(w, '');
            return td(w, '<div class="rmp-bar"><i style="height:' + Math.max(8, a[k] / mx[k] * 100) + '%;background:' + color + ';"></i></div>', '', 'Week of ' + fmt(a.ws) + ': ' + num(a[k]) + ' ' + unit);
          }).join(''));
        };
        rows += bar('Throws', 'throws', '#14b8a6', 'throws');
        rows += bar('Swings', 'swings', '#f59e0b', 'swings');
        rows += bar('Live Pitches', 'pitches', '#8b5cf6', 'decision pitches (mixed machine, live, games)');
        rows += bar('Sprint Yd', 'sprintYd', '#3b82f6', 'sprint yd');
        rows += row('Context (H/T/R)', W.map(function (w) {
          var a = get(w); if (!a) return td(w, '');
          return td(w, '<div class="rmp-lv" style="background:' + LV[a.hc] + '44;color:' + (P ? '#111' : '#fff') + ';">' + (a.hc || '–') + '</div>', '', 'Top game-context level this week — hitting ' + a.hc + '/6 · throwing ' + a.tc + '/5 · running ' + a.rc + '/5');
        }).join(''));
        rows += row('Top Intent', W.map(function (w) {
          var a = get(w); if (!a) return td(w, '');
          var t = Math.round(Math.max(a.tpMax, a.spMax, a.rpMax) * 100);
          return td(w, t ? t : '', 'font-size:9px;color:var(--text2);', 'Highest % of max this week — throw ' + Math.round(a.tpMax * 100) + '% · swing ' + Math.round(a.spMax * 100) + '% · sprint ' + Math.round(a.rpMax * 100) + '%');
        }).join(''));
        if (!P) {
          inRamp.forEach(function (n) {
            rows += row('Done vs plan' + (isGrp ? ' · ' + esc(n.split(' ').slice(-1)[0]) : ''), W.map(function (w) {
              var k = key(w), c = cellFor(n, w, k);
              if (!c || !c.html) return td(w, '');
              return '<td class="c' + (w.isToday ? ' today' : '') + '" title="' + esc(c.title) + '" onclick="rampWeekOpen(\'' + esc(n).replace(/'/g, '&#39;') + '\',\'' + k + '\')">' + c.html + '</td>';
            }).join(''));
          });
        }
        return insert(h, W, rows);
      } catch (e) { console.error('[ramp] annual', e); return h; }
  }, 'baseball ramp · plan rows');
  function insert(h, W, rows) {
    var notes = h.indexOf('<tr class="sec"><td colspan="' + (W.length + 1) + '">Notes</td></tr>');
    var at = notes >= 0 ? notes : h.lastIndexOf('</tbody>');
    return h.slice(0, at) + rows + h.slice(at);
  }

  // Inbox: soreness flags, skipped days with a reason, work well above the planned intensity
  Hooks.transform('inbox:items', function (items) {
    try {
      if (!R || !R.athletes) return items;
      var since = iso(add(new Date(), -21));
      Object.keys(RL).forEach(function (name) {
        var a = R.athletes[name]; if (!a) return;
        a = Object.assign({ name: name }, a);
        var byDate = {}; daysFor(a).forEach(function (d) { byDate[d[IX.date]] = d; });
        var row = (typeof PROGRAM_ROWS !== 'undefined' ? PROGRAM_ROWS : []).filter(function (r) { return r.athlete === name; }).slice(-1)[0];
        Object.keys(RL[name]).forEach(function (dk) {
          if (dk < since) return;
          var L = RL[name][dk] || {}, d = byDate[dk], base = { athlete: name, program: 'Baseball ramp', date: dk, rowId: row ? row.id : null, rampWeek: iso(monday(D(dk))) };
          var where = d ? 'Wk ' + d[IX.week] + ' · ' + (d[IX.phase] || '') : 'Ramp day';
          if (L.pain && L.pain !== 'none') items.push(Object.assign({ id: 'ramp|' + name + '|' + dk + '|pain', type: 'pain', pri: 1, title: '🚩 Ramp — sore: ' + (L.pain === 'arm' ? 'arm / shoulder' : L.pain === 'leg' ? 'hamstring / leg' : 'other'), detail: where + (L.note ? ' · "' + L.note + '"' : '') }, base));
          if (L.skip) items.push(Object.assign({ id: 'ramp|' + name + '|' + dk + '|skip', type: 'missed', pri: 3, title: '⏸ Skipped a ramp day', detail: where + (L.note ? ' · "' + L.note + '"' : '') }, base));
          else if (d) {
            var c = dayCompare(a, d);
            if (c.over && c.over.length) items.push(Object.assign({ id: 'ramp|' + name + '|' + dk + '|over', type: 'ramp', pri: 2, title: '⚡ Ramp — above planned intensity', detail: where + ' · ' + c.over.join(' · ') }, base));
            if (L.note && !(L.pain && L.pain !== 'none')) items.push(Object.assign({ id: 'ramp|' + name + '|' + dk + '|note', type: 'note', pri: 4, title: '💬 Ramp note', detail: where + ' · "' + L.note + '"' }, base));
          }
        });
      });
    } catch (e) { console.warn('[ramp inbox]', e); }
    return items;
  }, 'baseball ramp · athlete logs');

  // Cloud data loads after first paint — pick up the ramp key when it lands
  var _seen = localStorage.getItem(KEY);
  setInterval(function () { var v = localStorage.getItem(KEY); if (v !== _seen) { _seen = v; load(); rerender(); Hooks.emit('ramp:changed'); } }, 3000);
})();
