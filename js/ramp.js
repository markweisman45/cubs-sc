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
  function trackCode(t) { t = String(t || '').toLowerCase(); return /lock/.test(t) ? 'L' : /spring/.test(t) ? 'S' : 'B'; }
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
    var h = rows[0], C = { name: col(h, ['athlete']), pos: col(h, ['position group']), p: col(h, ['position']), cap: col(h, ['long-toss']), mt: col(h, ['max throw']), mb: col(h, ['max bat']), ms: col(h, ['max sprint']) };
    if (C.p === C.pos) C.p = h.findIndex(function (x) { return String(x).trim().toLowerCase() === 'position'; });
    if (C.name < 0 || C.pos < 0) throw new Error('Roster CSV needs Athlete and Position group columns.');
    var A = {};
    rows.slice(1).forEach(function (r) {
      var n = txt(r[C.name]); if (!n) return;
      A[n] = { pos: C.p >= 0 ? txt(r[C.p]) : '', group: txt(r[C.pos]), cap: C.cap >= 0 ? toNum(r[C.cap]) : 0, maxThrow: C.mt >= 0 ? toNum(r[C.mt]) : 0, maxBat: C.mb >= 0 ? toNum(r[C.mb]) : 0, maxSprint: C.ms >= 0 ? toNum(r[C.ms]) : 0 };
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
      Object.keys(src).forEach(function (n) { next.athletes[n] = Object.assign({}, src[n], { track: (old.athletes && old.athletes[n] && old.athletes[n].track) || 'S' }); });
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
    return P.filter(function (d) { return d[IX.track] === 'B' || d[IX.track] === (a.track || 'S'); });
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
  window.rampWeekAgg = function (name) { var a = R && R.athletes[name]; return a ? weekAgg(daysFor(a)) : {}; };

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
  if (typeof apGridHTML === 'function') {
    var _ag = apGridHTML;
    apGridHTML = function (M, opts) {
      var h = _ag.apply(this, arguments);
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
        var tracks = inRamp.map(function (n) { return R.athletes[n].track || 'S'; }), allL = tracks.every(function (t) { return t === 'L'; }), allS = tracks.every(function (t) { return t === 'S'; });
        var tgt = esc(who).replace(/'/g, '&#39;');
        var sw = P ? (allL ? 'Lockout track' : allS ? 'Spring track' : 'Mixed tracks')
          : 'Track: <span class="rmp-pill' + (allS ? ' on' : '') + '" onclick="rampSetTrack(\'' + tgt + '\',\'S\')">Spring</span><span class="rmp-pill lk' + (allL ? ' on' : '') + '" onclick="rampSetTrack(\'' + tgt + '\',\'L\')">Lockout</span>';
        var info = isGrp
          ? esc(inRamp.length + ' of ' + members.length + ' in the ramp' + (inRamp.length < members.length ? ' (add the rest to the Sheet Roster)' : '') + ' · numbers shown: ' + inRamp[0] + ' (' + lead.group + ')')
          : esc(lead.group + (lead.pos ? ' · ' + lead.pos : '') + (lead.cap ? ' · long-toss cap ' + lead.cap + ' ft' : '') + (lead.maxThrow ? ' · arm ' + lead.maxThrow + ' / bat ' + lead.maxBat + ' / sprint ' + lead.maxSprint + ' mph' : ''));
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
        return insert(h, W, rows);
      } catch (e) { console.error('[ramp] annual', e); return h; }
    };
  }
  function insert(h, W, rows) {
    var notes = h.indexOf('<tr class="sec"><td colspan="' + (W.length + 1) + '">Notes</td></tr>');
    var at = notes >= 0 ? notes : h.lastIndexOf('</tbody>');
    return h.slice(0, at) + rows + h.slice(at);
  }

  // Cloud data loads after first paint — pick up the ramp key when it lands
  var _seen = localStorage.getItem(KEY);
  setInterval(function () { var v = localStorage.getItem(KEY); if (v !== _seen) { _seen = v; load(); rerender(); } }, 3000);
})();
