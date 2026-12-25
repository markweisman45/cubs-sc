// ═══════════════════════════════════════════════════════════════════════════
// Athlete link — ⚾ BASEBALL tab: the position-player ramp (throwing, defense,
// hitting, running) for each day, with targets as % of his max, mph and RPE.
// Data: athlete_get_ramp(tok) → { athlete, plan } (coach preview reads the
// cubs_sc_ramp_v1 key directly). Row layout matches js/ramp.js.
// Loaded at the end of program.html.
// ═══════════════════════════════════════════════════════════════════════════
(function () {
  'use strict';
  var F = ['date', 'track', 'week', 'phase', 'throwing', 'defense', 'hitting', 'running', 'note', 'tp', 'sp', 'rp', 'tc', 'hc', 'rc', 'throws', 'swings', 'sprintYd', 'accels', 'curved', 'pitches', 'totalFt', 'tof', 'maxThrow'];
  var IX = {}; F.forEach(function (k, i) { IX[k] = i; });
  var RAMP = null, DAYS = [], SEL = null, LOADED = false;
  var LOGS = {}, PENDING = {}, SAVED_AT = {}, LK = '';  // his ramp logs { 'YYYY-MM-DD': log }, unsent days, last save time

  var pad = function (n) { return String(n).padStart(2, '0'); };
  var iso = function (d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  var D = function (s) { var m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? new Date(+m[1], +m[2] - 1, +m[3], 12) : null; };
  var add = function (d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; };
  var monday = function (d) { var x = new Date(d); x.setHours(12, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
  var e = function (v) { return typeof esc === 'function' ? esc(v) : String(v == null ? '' : v).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var todayISO = function () { return typeof localISO === 'function' ? localISO() : iso(new Date()); };
  var rpe = function (x) { return Math.min(10, Math.max(2, Math.round(5 + (x - 0.78) / 0.22 * 5))); };

  var st = document.createElement('style');
  st.textContent = ''
    + '.rp-top{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;}.rp-top .hero-date{letter-spacing:0;text-transform:none;font-size:13px;color:var(--text2);}'
    + '.rp-wkn{text-align:right;}.rp-wkn b{display:block;font:400 23px/1 "Bebas Neue",sans-serif;color:var(--blue-l);letter-spacing:.02em;}.rp-wkn span{font-size:13px;color:var(--text2);}'
    + '.rp-days{display:grid;grid-template-columns:repeat(7,1fr);gap:5px;margin-top:16px;}'
    + '.rp-d{position:relative;text-align:center;cursor:pointer;padding:6px 3px 5px;border-radius:10px;border:1px solid transparent;}'
    + '.rp-d .v{height:42px;display:flex;align-items:flex-end;}.rp-d i{display:block;width:100%;border-radius:3px;background:#454B59;}'
    + '.rp-d .a{font-size:12px;color:var(--text2);margin-top:6px;}.rp-d .b{font:400 20px/1.1 "Bebas Neue",sans-serif;color:#fff;}'
    + '.rp-d.on{border-color:rgba(249,115,22,.6);background:rgba(249,115,22,.1);}.rp-d.on i{background:var(--blue-l);}.rp-d.on .a{color:#fff;}.rp-d.td .a{color:#fff;font-weight:700;}.rp-d.off .b{color:var(--text3);}'
    + '.rp-d .ck{position:absolute;top:2px;right:4px;font-size:12px;font-weight:800;color:#4ade80;}'
    + '.rp-wk{display:flex;align-items:center;justify-content:space-between;margin:6px 0 12px;font-size:12px;color:var(--text3);}.rp-wk button{background:var(--surface);border:1px solid var(--border2);color:var(--text);border-radius:10px;width:44px;height:36px;font-size:18px;cursor:pointer;}'
    + '.rp-c{margin:0 0 10px;padding:15px;border-radius:14px;background:var(--surface);border:1px solid var(--border);}'
    + '.rp-c .l{display:inline-flex;align-items:center;gap:8px;font-size:14px;font-weight:600;color:var(--text);}.rp-c .l .al-i{color:var(--blue-l);}'
    + '.rp-c .h{display:flex;justify-content:space-between;align-items:center;gap:10px;font-size:12px;color:var(--text2);}.rp-c .h>span:last-child{text-align:right;}'
    + '.rp-c .m{display:flex;justify-content:space-between;align-items:flex-end;margin-top:10px;}.rp-big{font:400 54px/.9 "Bebas Neue",sans-serif;color:#fff;}.rp-u{font-size:14px;color:var(--text2);}'
    + '.rp-c .s{text-align:right;}.rp-c .s b{display:block;font:400 30px/1 "Bebas Neue",sans-serif;color:#fff;}.rp-c .s span{font-size:13px;color:var(--text2);}'
    + '.rp-c .p{height:6px;border-radius:3px;background:var(--surface3);margin-top:12px;overflow:hidden;}.rp-c .p i{display:block;height:100%;background:var(--blue-l);}.rp-c .c{font-size:12.5px;color:var(--text2);margin-top:6px;}'
    + '.rp-c .t{font-size:15px;line-height:1.45;color:var(--text);margin-top:10px;}'
    + '.rp-rows>div{display:flex;justify-content:space-between;align-items:flex-start;gap:16px;font-size:14px;line-height:1.4;}.rp-rows>div+div{border-top:1px solid var(--border);margin-top:12px;padding-top:12px;}.rp-rows>div>span:last-child{text-align:right;}'
    + '.rp-rows>div.lg{display:block;}.rp-rows>div.lg>span:last-child{display:block;text-align:left;margin-top:8px;}ul.t{list-style:none;}ul.t li{padding:7px 0;border-top:1px solid var(--border);}ul.t li:first-child{border-top:none;padding-top:2px;}ul.t li:last-child{padding-bottom:0;}'
    + '.rp-ms{display:grid;grid-template-columns:1fr 1fr;gap:9px 12px;margin-top:14px;font-size:13px;font-weight:600;}.rp-ms b{display:inline-flex;width:17px;height:17px;border-radius:50%;background:var(--text);color:#14161D;font-size:11px;align-items:center;justify-content:center;margin-right:7px;}.rp-ms span{display:block;margin-left:24px;font-weight:400;color:var(--text2);}'
    + '.rp-note{margin:0 0 10px;padding:12px 14px;border-radius:12px;background:var(--surface2);border:1px solid var(--border2);color:var(--text);font-size:14px;line-height:1.4;}'
    + '.rp-off{padding:30px 14px;text-align:center;color:var(--text2);font-size:15px;border-radius:14px;background:var(--surface);border:1px solid var(--border);margin-bottom:12px;}'
    + '.rp-key{font-size:13px;color:var(--text2);line-height:1.55;margin:14px 2px 60px;}.rp-key summary{display:flex;align-items:center;gap:7px;cursor:pointer;padding:8px 0;list-style:none;}.rp-key summary::-webkit-details-marker{display:none;}.rp-key p{margin:6px 0;}.rp-key b{color:var(--text);}'
    + '.rp-log{margin:14px 0 12px;}.rp-log .more{display:none;margin-top:10px;padding:14px;border-radius:14px;background:var(--surface);border:1px solid var(--border);}.rp-log.open .more{display:block;}'
    + '.rp-log .q button{font-size:14px;font-weight:600;cursor:pointer;border:none;background:none;color:var(--text2);padding:12px 8px;}.rp-log .q .pl{width:100%;padding:16px;border-radius:14px;background:var(--blue-l);color:var(--on-key);font-size:17px;font-weight:700;}.rp-log .q .pl.did{background:none;border:1px solid var(--border2);color:var(--text);font-size:15px;padding:12px;}.rp-log .q2{display:flex;justify-content:center;gap:22px;margin-top:4px;}'
    + '.rp-log .sec{font-size:13px;font-weight:700;color:var(--text);margin:14px 0 6px;}.rp-log .more .sec:first-child{margin-top:0;}'
    + '.rp-log .row{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;}'
    + '.rp-log label{display:block;font-size:10px;color:var(--text3);font-weight:600;letter-spacing:.04em;}'
    + '.rp-log input,.rp-log select,.rp-log textarea{width:100%;box-sizing:border-box;margin-top:3px;padding:9px 8px;border-radius:10px;border:1px solid var(--border);background:var(--surface2);color:#fff;font-size:16px;font-family:inherit;}'
    + '.rp-log .pc{font-size:10px;color:var(--text3);margin-top:3px;min-height:12px;}'
    + '.rp-log .pc.hi{color:#fbbf24;}'
    + '.rp-log .chips{display:flex;gap:6px;flex-wrap:wrap;}'
    + '.rp-log .chips button{padding:7px 12px;border-radius:100px;border:1px solid var(--border);background:var(--surface2);color:var(--text2);font-size:12px;font-weight:700;cursor:pointer;}'
    + '.rp-log .chips button.on{background:rgba(248,113,113,.18);border-color:#f87171;color:#fca5a5;}'
    + '.rp-log .chips button.on.ok{background:rgba(74,222,128,.14);border-color:#4ade80;color:#4ade80;}'
    + '.rp-log .sv{margin-top:12px;width:100%;padding:12px;border-radius:12px;border:none;background:var(--blue-l);color:var(--on-key);font-size:15px;font-weight:800;cursor:pointer;}'
    + '.rp-log .st{font-size:11px;color:var(--text3);text-align:center;margin-top:8px;}'
    + '.rp-log .st.ok{color:#4ade80;}'
    + '.rp-log .st.bad{color:#fbbf24;}';
  document.head.appendChild(st);

  // ── Load ───────────────────────────────────────────────────────────────
  async function loadRamp() {
    LOADED = true;
    var ck = 'cramp_' + (LINK_TOK || (PROG && PROG.athlete) || '');
    try { RAMP = JSON.parse(localStorage.getItem(ck) || 'null'); } catch (x) {}
    try {
      if (typeof SUPA !== 'undefined' && SUPA) {
        var got = null, done = false;
        if (LINK_TOK) { var r = await SUPA.rpc('athlete_get_ramp', { tok: LINK_TOK }); if (!r.error) { got = r.data; done = true; } }
        if (!done && PROG && PROG.athlete) {
          var m = await SUPA.from('cubs_sc_data').select('value').eq('key', 'cubs_sc_ramp_v1').maybeSingle();
          if (!m.error) { done = true; if (m.data) { try { var all = JSON.parse(m.data.value) || {}, a = (all.athletes || {})[PROG.athlete]; got = a ? { athlete: a, plan: (all.plans || {})[a.group] || [] } : null; } catch (x) {} } }
        }
        if (done) { RAMP = got; try { localStorage.setItem(ck, JSON.stringify(got)); } catch (x) {} }
      }
    } catch (x) { console.warn('[ramp]', x); }
    prep();
    await loadLogs();
    tabBtn();
    try { if (localStorage.getItem('ctab') === 'ramp' && DAYS.length) TAB = 'ramp'; } catch (x) {}
    if (typeof renderAll === 'function' && PROG) renderAll();
  }
  function prep() {
    DAYS = [];
    if (!RAMP || !RAMP.athlete || !RAMP.plan) return;
    var t = RAMP.athlete.track || 'L';
    DAYS = RAMP.plan.filter(function (d) { return d[IX.track] === 'B' || d[IX.track] === t; });
    DAYS = rampPersonal((PROG && PROG.athlete) || '', RAMP.athlete, DAYS);   // his own starting point (js/ramp-start.js)
    if (!SEL) {
      var td = todayISO(), first = DAYS.length ? DAYS[0][IX.date] : td, last = DAYS.length ? DAYS[DAYS.length - 1][IX.date] : td;
      SEL = td < first ? first : td > last ? last : td;
    }
  }
  function dayOf(dk) { for (var i = 0; i < DAYS.length; i++) if (DAYS[i][IX.date] === dk) return DAYS[i]; return null; }
  function tabBtn() {
    var bar = document.getElementById('tabbar'); if (!bar || document.getElementById('tab-ramp') || !DAYS.length) return;
    var b = document.createElement('button'); b.id = 'tab-ramp'; b.innerHTML = '<span class="ti" data-ico="ball"></span>Baseball';
    b.onclick = function () { setTab('ramp'); };
    var prof = document.getElementById('tab-profile'); bar.insertBefore(b, prof || null);
  }

  // ── His logs: what he actually did each ramp day ───────────────────────
  // log = { thr:{n,ft,mph,rpe}, hit:{n,live,mph,rpe}, run:{yd,mph,rpe}, pain:'none'|'arm'|'leg'|'other', note, plan:1 (as planned), skip:1, at }
  function lsGet(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (x) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (x) {} }
  async function loadLogs() {
    LK = 'crlog_' + (LINK_TOK || (PROG && PROG.athlete) || '');
    LOGS = lsGet(LK, {}); PENDING = lsGet(LK + '_p', {});
    try {
      if (typeof SUPA === 'undefined' || !SUPA) return;
      if (LINK_TOK) {
        var r = await SUPA.rpc('athlete_get_ramp_logs', { tok: LINK_TOK });
        if (!r.error && r.data) { var cloud = r.data; Object.keys(PENDING).forEach(function (k) { if (LOGS[k]) cloud[k] = LOGS[k]; }); LOGS = cloud; lsSet(LK, LOGS); }
        flush();
      } else if (PROG && PROG.athlete) {   // coach preview (signed in): read only
        var q = await SUPA.from('ramp_logs').select('day,log').eq('athlete', PROG.athlete);
        if (!q.error && q.data) { LOGS = {}; q.data.forEach(function (x) { LOGS[x.day] = x.log; }); }
      }
    } catch (x) { console.warn('[ramp logs]', x); }
  }
  async function flush() {
    if (!LINK_TOK || typeof SUPA === 'undefined' || !SUPA) return;
    var keys = Object.keys(PENDING);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      try { var r = await SUPA.rpc('athlete_save_ramp_log', { tok: LINK_TOK, day: k, log: LOGS[k] || {} }); if (r.error) throw r.error; delete PENDING[k]; SAVED_AT[k] = 'ok'; }
      catch (x) { SAVED_AT[k] = 'bad'; console.warn('[ramp log save]', x); }
    }
    lsSet(LK + '_p', PENDING);
  }
  function planned(d) {
    var A = RAMP.athlete, mt = String(d[IX.maxThrow] || '');
    var ft = /^\d+$/.test(mt) ? +mt : (mt === 'cap' && A.cap ? A.cap : 0);
    return {
      thr: d[IX.throwing] ? { n: d[IX.throws] || 0, ft: ft, pct: d[IX.tp] || 0 } : null,
      hit: d[IX.hitting] ? { n: d[IX.swings] || 0, live: d[IX.pitches] || 0, pct: d[IX.sp] || 0 } : null,
      run: d[IX.running] ? { yd: d[IX.sprintYd] || 0, pct: d[IX.rp] || 0 } : null
    };
  }
  window.rampPct = function (k, max) {   // live "% of max" under an mph box
    var inp = document.getElementById('rl-' + k + '-mph'), out = document.getElementById('rl-' + k + '-pc'); if (!inp || !out) return;
    var v = parseFloat(inp.value), d = dayOf(SEL), P = d ? planned(d) : null, want = P && P[k] ? P[k].pct : 0;
    if (!v || !max) { out.textContent = ''; out.className = 'pc'; return; }
    var pc = Math.round(v / max * 100);
    out.textContent = pc + '% of your max' + (want ? ' · plan ' + Math.round(want * 100) + '%' : '');
    out.className = 'pc' + (want && pc > Math.round(want * 100) + 8 ? ' hi' : '');
  };
  var PAIN = null;
  window.rampPain = function (p) { PAIN = p; document.querySelectorAll('#rl-pain button').forEach(function (b) { var on = b.getAttribute('data-p') === p; b.className = on ? ('on' + (p === 'none' ? ' ok' : '')) : ''; }); };
  function val(id) { var el = document.getElementById(id); if (!el) return undefined; var v = String(el.value || '').trim(); if (v === '') return undefined; var n = parseFloat(v); return isNaN(n) ? undefined : n; }
  function clean(o) { Object.keys(o).forEach(function (k) { if (o[k] === undefined || o[k] === null || o[k] === '') delete o[k]; }); return o; }
  async function store(dk, log) {
    log.at = new Date().toISOString();
    LOGS[dk] = log; PENDING[dk] = 1; SAVED_AT[dk] = 'saving';
    lsSet(LK, LOGS); lsSet(LK + '_p', PENDING);
    renderAll();
    await flush();
    renderAll();
  }
  window.rampLogSave = function () {
    var dk = SEL, d = dayOf(dk); if (!d) return;
    var P = planned(d), log = {};
    if (P.thr) log.thr = clean({ n: val('rl-thr-n'), ft: val('rl-thr-ft'), mph: val('rl-thr-mph'), rpe: val('rl-thr-rpe') });
    if (P.hit) log.hit = clean({ n: val('rl-hit-n'), live: val('rl-hit-live'), mph: val('rl-hit-mph'), rpe: val('rl-hit-rpe') });
    if (P.run) log.run = clean({ yd: val('rl-run-yd'), mph: val('rl-run-mph'), rpe: val('rl-run-rpe') });
    ['thr', 'hit', 'run'].forEach(function (k) { if (log[k] && !Object.keys(log[k]).length) delete log[k]; });
    var note = (document.getElementById('rl-note') || {}).value; if (note && note.trim()) log.note = note.trim().slice(0, 500);
    var prev = LOGS[dk] || {};
    log.pain = PAIN || prev.pain || 'none';
    if (!log.thr && !log.hit && !log.run && !log.note && log.pain === 'none') { alert('Fill in what you did (or tap "Did it as planned").'); return; }
    store(dk, log);
  };
  window.rampLogPlanned = function () {
    var dk = SEL, d = dayOf(dk); if (!d) return;
    var P = planned(d), log = { plan: 1, pain: PAIN || 'none' };
    if (P.thr) log.thr = clean({ n: P.thr.n || undefined, ft: P.thr.ft || undefined, rpe: P.thr.pct ? rpe(P.thr.pct) : undefined });
    if (P.hit) log.hit = clean({ n: P.hit.n || undefined, live: P.hit.live || undefined, rpe: P.hit.pct ? rpe(P.hit.pct) : undefined });
    if (P.run) log.run = clean({ yd: P.run.yd || undefined, rpe: P.run.pct ? rpe(P.run.pct) : undefined });
    var note = (document.getElementById('rl-note') || {}).value; if (note && note.trim()) log.note = note.trim().slice(0, 500);
    store(dk, log);
  };
  window.rampLogSkip = function () {
    var dk = SEL; if (!dayOf(dk)) return;
    var note = (document.getElementById('rl-note') || {}).value;
    if (!note || !note.trim()) { note = prompt('Skipped today — what happened? (optional)') || ''; }
    store(dk, clean({ skip: 1, pain: PAIN || 'none', note: note.trim().slice(0, 500) }));
  };
  function logHTML(d) {
    var dk = SEL, A = RAMP.athlete, P = planned(d), L = LOGS[dk] || {}, pv = function (o, k) { return o && o[k] != null ? o[k] : ''; };
    if (dk > todayISO()) return '';
    if (!P.thr && !P.hit && !P.run) return '';
    PAIN = L.pain || null;
    var preview = !LINK_TOK;
    var inp = function (id, label, v, ph, extra) { return '<div><label>' + label + '</label><input id="' + id + '" type="number" inputmode="decimal" value="' + e(v) + '" placeholder="' + e(ph) + '"' + (extra || '') + (preview ? ' disabled' : '') + '>'; };
    var rpeSel = function (id, v) { var o = '<option value="">—</option>'; for (var i = 1; i <= 10; i++) o += '<option' + (+v === i ? ' selected' : '') + '>' + i + '</option>'; return '<div><label>OR EFFORT (RPE)</label><select id="' + id + '"' + (preview ? ' disabled' : '') + '>' + o + '</select><div class="pc"></div></div>'; };
    var mph = function (k, v, max) { return inp('rl-' + k + '-mph', 'TOP MPH', v, max ? 'max ' + max : 'radar / sensor', ' step="0.1" oninput="rampPct(\'' + k + '\',' + (max || 0) + ')"') + '<div class="pc" id="rl-' + k + '-pc"></div></div>'; };
    var st = SAVED_AT[dk], saved = L.at ? new Date(L.at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : '';
    var status = st === 'saving' ? '<div class="st">Saving…</div>'
      : (st === 'bad' || PENDING[dk]) ? '<div class="st bad">Saved on your phone — will send when you\'re back online.</div>'
      : saved ? '<div class="st ok">✓ Logged ' + (L.skip ? '(skipped) ' : L.plan ? '(as planned) ' : '') + saved + '</div>' : '';
    var h = '<div class="rp-log' + (OPEN || preview ? ' open' : '') + '">';
    if (preview) h += '<div class="st" style="margin:0 0 10px;">Coach preview — athletes log this on their link.</div>';
    else h += '<div class="q"><button class="pl' + (L.at ? ' did' : '') + '" onclick="rampLogPlanned()">' + (L.at ? 'Log again as planned' : 'Did it as planned') + '</button><div class="q2"><button class="ch" onclick="rampLogOpen()" aria-expanded="' + OPEN + '">' + (OPEN ? 'Hide details' : 'Change something') + '</button><button onclick="rampLogSkip()">Skipped today</button></div></div>';
    h += status + '<div class="more">';
    if (P.thr) h += '<div class="sec">Throwing</div><div class="row">' + inp('rl-thr-n', 'THROWS', pv(L.thr, 'n'), P.thr.n || '') + '</div>' + inp('rl-thr-ft', 'LONGEST (FT)', pv(L.thr, 'ft'), P.thr.ft || '') + '</div>' + mph('thr', pv(L.thr, 'mph'), A.maxThrow) + '</div><div class="row" style="margin-top:6px;">' + rpeSel('rl-thr-rpe', pv(L.thr, 'rpe')) + '</div>';
    if (P.hit) h += '<div class="sec">Hitting</div><div class="row">' + inp('rl-hit-n', 'SWINGS', pv(L.hit, 'n'), P.hit.n || '') + '</div>' + (P.hit.live ? inp('rl-hit-live', 'LIVE PITCHES', pv(L.hit, 'live'), P.hit.live) + '</div>' : '<div></div>') + mph('hit', pv(L.hit, 'mph'), A.maxBat) + '</div><div class="row" style="margin-top:6px;">' + rpeSel('rl-hit-rpe', pv(L.hit, 'rpe')) + '</div>';
    if (P.run) h += '<div class="sec">Running</div><div class="row">' + inp('rl-run-yd', 'SPRINT YD', pv(L.run, 'yd'), P.run.yd || '') + '</div><div></div>' + mph('run', pv(L.run, 'mph'), A.maxSprint) + '</div><div class="row" style="margin-top:6px;">' + rpeSel('rl-run-rpe', pv(L.run, 'rpe')) + '</div>';
    var chip = function (p, t) { var on = (L.pain || '') === p; return '<button data-p="' + p + '" class="' + (on ? 'on' + (p === 'none' ? ' ok' : '') : '') + '"' + (preview ? ' disabled' : ' onclick="rampPain(\'' + p + '\')"') + '>' + t + '</button>'; };
    h += '<div class="sec">Anything sore or tight?</div><div class="chips" id="rl-pain">' + chip('none', 'All good') + chip('arm', 'Arm / shoulder') + chip('leg', 'Hamstring / leg') + chip('other', 'Other') + '</div>';
    h += '<div class="sec">Note (optional)</div><textarea id="rl-note" rows="2" maxlength="500" placeholder="How did it feel?"' + (preview ? ' disabled' : '') + '>' + e(L.note || '') + '</textarea>';
    if (!preview) h += '<button class="sv" onclick="rampLogSave()">Save</button>';
    return h + '</div></div>';
  }

  // ── View ───────────────────────────────────────────────────────────────
  var HL = ['', 'Tee & flips', 'Front toss / BP', 'Velo machine', 'Mixed pitch / Trajekt', 'Live arm', 'Game / sim'];
  var TL = ['', 'Catch play / long toss', 'Position throws', 'Off fielding', 'To bases', 'Game'];
  var RL = ['', 'Linear', 'Curved / decels', 'Reaction', 'Game-speed reads', 'Game running'];
  var OPEN = false, ic = function (n, z) { return typeof alIcon === 'function' ? alIcon(n, z || 18) : ''; };
  var nm = function (n, u) { return '<span class="rp-big">' + Number(n).toLocaleString() + '</span> <span class="rp-u">' + u + '</span>'; };
  var plain = function (t) { return String(t || '').replace(/ · \d+$/, ''); };
  // One card: the number that matters, his target, then what to do
  function card(o) {
    if (!o.text) return '';
    var pc = Math.round((o.pct || 0) * 100);
    return '<div class="rp-c"><div class="h"><span class="l">' + ic(o.icon) + o.label + '</span><span>' + (o.lv ? e(o.lv) : '') + (o.pct ? (o.lv ? ' · ' : '') + 'RPE ' + rpe(o.pct) : '') + '</span></div>'
      + (o.main || o.side ? '<div class="m"><div>' + (o.main || '') + '</div>' + (o.side ? '<div class="s"><b>' + o.side[0] + '</b><span>' + e(o.side[1]) + '</span></div>' : '') + '</div>' : '')
      + (pc ? '<div class="p"><i style="width:' + pc + '%"></i></div><div class="c">' + (o.cap ? e(o.cap) : pc + '% of your ' + (o.max ? o.max + ' mph ' : '') + 'max') + (o.extra ? ' · ' + e(o.extra) : '') + '</div>' : '')
      + (function (L) { return L.length > 2 ? '<ul class="t">' + L.map(function (x) { return '<li>' + e(x.charAt(0).toUpperCase() + x.slice(1)) + '</li>'; }).join('') + '</ul>' : '<div class="t">' + e(o.text) + '</div>'; })(String(o.text).split(' + ')) + '</div>';
  }
  function rampHTML() {
    var A = RAMP.athlete, d = dayOf(SEL), sel = D(SEL), ws = monday(sel), td = todayISO(), wks = DAYS.length ? DAYS[DAYS.length - 1][IX.week] : 0, tot = [], mx = 1, i;
    for (i = 0; i < 7; i++) { var x0 = dayOf(iso(add(ws, i))); tot.push(x0 ? x0[IX.throws] + x0[IX.swings] : 0); mx = Math.max(mx, tot[i]); }
    var h = '<div class="hero"><div class="rp-top"><div><div class="hero-date">' + e(sel.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })) + (SEL === td ? ' <span class="today-pill">Today</span>' : '') + '</div><div class="hero-name">Baseball</div></div>'
      + (d ? '<div class="rp-wkn"><b>Week ' + d[IX.week] + ' of ' + wks + '</b><span>' + e(String(d[IX.phase]).replace(/^Lockout:\s*/, '').replace(/\s*[—(].*$/, '').replace(/^./, function (c) { return c.toUpperCase(); })) + '</span></div>' : '') + '</div>';
    h += '<div class="rp-days">';
    for (i = 0; i < 7; i++) {
      var dt = add(ws, i), dk = iso(dt), x = dayOf(dk), work = x && (x[IX.throws] || x[IX.swings] || x[IX.sprintYd] || x[IX.running] || x[IX.defense]);
      h += '<div class="rp-d' + (dk === SEL ? ' on' : '') + (dk === td ? ' td' : '') + (!work ? ' off' : '') + '" onclick="rampSel(\'' + dk + '\')" role="button" tabindex="0" aria-label="' + dt.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' }) + '"><div class="v"><i style="height:' + (tot[i] ? Math.max(6, Math.round(tot[i] / mx * 40)) : 3) + 'px"></i></div>' + (LOGS[dk] ? '<span class="ck">✓</span>' : '') + '<div class="a">' + dt.toLocaleDateString('en-US', { weekday: 'short' }) + '</div><div class="b">' + dt.getDate() + '</div></div>';
    }
    h += '</div><div class="rp-wk"><button onclick="rampNav(-7)" aria-label="Previous week">‹</button><span>Bar height = throws + swings</span><button onclick="rampNav(7)" aria-label="Next week">›</button></div>';
    if (!d) {
      h += '<div class="rp-off">' + (DAYS.length && SEL < DAYS[0][IX.date] ? 'The ramp starts ' + D(DAYS[0][IX.date]).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + '.' : 'Nothing on the ramp this day.') + '</div>';
    } else {
      if (d[IX.note] && !/^off$/i.test(d[IX.note])) h += '<div class="rp-note">' + e(d[IX.note]) + '</div>';
      var prog = rsStart((PROG && PROG.athlete) || '', A).run === 'program' && (A.runWeeks || []).indexOf(iso(ws)) >= 0 && !/^off$/i.test(d[IX.note]);
      var rest = !prog && !d[IX.throwing] && !d[IX.hitting] && !d[IX.running] && !d[IX.defense];
      if (rest) h += '<div class="rp-off">Off. Recover well.</div>';
      else {
        var ft = planned(d).thr, mph = function (p, m, dec) { return m ? (p * m).toFixed(dec || 0) + ' mph' : Math.round(p * 100) + '%'; };
        h += card({ icon: 'ball', label: 'Throwing', lv: TL[d[IX.tc]], text: plain(String(d[IX.throwing] || '').replace(/position cap/i, A.cap ? A.cap + ' ft' : 'position cap')), main: d[IX.throws] ? nm(d[IX.throws], 'throws') : '', side: d[IX.tp] ? [mph(d[IX.tp], A.maxThrow), ft && ft.ft ? 'out to ' + ft.ft + ' ft' : 'top velo'] : null, pct: d[IX.tp], max: A.maxThrow });
        h += card({ icon: 'bat', label: 'Hitting', lv: HL[d[IX.hc]], text: d[IX.hitting], main: d[IX.swings] ? nm(d[IX.swings], 'swings') : '', side: d[IX.sp] ? [mph(d[IX.sp], A.maxBat), 'bat speed'] : null, pct: d[IX.sp], max: A.maxBat, extra: d[IX.pitches] ? d[IX.pitches] + ' live pitches' : '' });
        // Short accels can't reach a % of top speed, so running leads with effort; the mph is for flys and longer runs
        if (!prog) h += card({ icon: 'run', label: 'Running', lv: RL[d[IX.rc]], text: d[IX.running], main: d[IX.running] && d[IX.sprintYd] ? nm(d[IX.sprintYd], 'sprint yd') : '', side: d[IX.running] && d[IX.rp] ? [Math.round(d[IX.rp] * 100) + '%', 'effort'] : null, pct: d[IX.running] ? d[IX.rp] : 0, cap: Math.round(d[IX.rp] * 100) + '% effort' + (/fly|Tempo|curved/i.test(d[IX.running]) && A.maxSprint ? ' · about ' + (d[IX.rp] * A.maxSprint).toFixed(1) + ' mph on the longer runs (max ' + A.maxSprint + ')' : '') });
        var rows = [];
        if (d[IX.defense]) rows.push(['glove', 'Defense', d[IX.defense]]);
        if (prog) rows.push(['run', 'Running', 'In your strength program']);
        if (rows.length) h += '<div class="rp-c rp-rows">' + rows.map(function (r) { return '<div' + (r[2].length > 38 ? ' class="lg"' : '') + '><span class="l">' + ic(r[0]) + r[1] + '</span><span>' + e(r[2]) + '</span></div>'; }).join('') + '</div>';
        h += logHTML(d);
      }
    }
    h += '<details class="rp-key"><summary>' + ic('info', 15) + 'How to read this</summary><p><b>Target</b> is a % of your own max. No radar or bat sensor? Go by RPE (10 = all-out). It is set lower than the % because a throw or swing that feels like 75% usually comes out much harder.</p><p><b>Live pitches</b> are pitches where you have to decide. Takes and check swings count.</p><p><b>Any arm or hamstring issue:</b> stop, log it with your numbers, and get it checked before you go again.</p></details>';
    return h + '</div>';
  }
  window.rampLogOpen = function () { OPEN = !OPEN; renderAll(); };
  // Profile tab: the whole ramp in one picture
  window.rampProfileHTML = function () {
    if (!DAYS.length || typeof rcSVG !== 'function') return '';
    var A = RAMP.athlete, prog = rsStart((PROG && PROG.athlete) || '', A).run === 'program' ? A.runWeeks || [] : [], W = rcWeeks(DAYS);
    return '<div class="rp-c" style="margin-top:14px;"><div class="h"><span class="l">' + ic('ball') + 'Your ramp</span><span>' + W.length + ' weeks</span></div><div style="margin-top:12px;">' + rcSVG(W, { w: 330, now: todayISO(), prog: prog, bg: '#14161D' }) + '</div>' + rcKey(false, prog.length)
      + '<div class="rp-ms">' + RC_MARKS.map(function (m, i) { return '<div><b>' + (i + 1) + '</b>' + m[1] + '<span>' + m[2] + '</span></div>'; }).join('') + '</div></div>';
  };
  window.rampNav = function (n) { SEL = iso(add(D(SEL), n)); renderAll(); window.scrollTo({ top: 0 }); };
  window.rampSel = function (dk) { SEL = dk; OPEN = false; renderAll(); };

  // ── Hooks into program.html (js/app/00-hooks.js) ───────────────────────
  Hooks.on('page:hero', function () {
    if (!LOADED) loadRamp();
    if (TAB === 'ramp' && DAYS.length) { var el = document.getElementById('hero'); if (el) el.innerHTML = rampHTML(); applyTab(); }
  }, 'ramp · hero');
  Hooks.on('page:beforeTab', function () { if (TAB === 'ramp' && !DAYS.length) TAB = 'today'; }, 'ramp · no ramp yet');
  Hooks.on('page:tab', function () {
    var on = TAB === 'ramp';
    var nav = document.querySelector('.nav'), ses = document.getElementById('session'), bot = document.getElementById('bottom');
    if (on) { if (nav) nav.style.display = 'none'; if (ses) ses.style.display = 'none'; if (bot) bot.style.display = 'none'; }
    var a = document.getElementById('tab-today'), r = document.getElementById('tab-ramp');
    if (on && a) a.className = '';
    if (r) r.className = on ? 'on' : '';
  }, 'ramp · tab');
  Hooks.on('page:session', function () { if (TAB === 'ramp') { var bot = document.getElementById('bottom'); if (bot) bot.style.display = 'none'; } }, 'ramp · session');
  Hooks.on('page:setTab', function (t) { try { if (t === 'ramp') localStorage.setItem('ctab', 'ramp'); } catch (x) {} }, 'ramp · remember tab');
})();
