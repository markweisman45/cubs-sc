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
    + '.rp-wk{display:flex;align-items:center;justify-content:space-between;margin:14px 0 8px;}'
    + '.rp-wk button{background:var(--surface2);border:1px solid var(--border);color:var(--text2);border-radius:10px;padding:6px 12px;font-size:14px;cursor:pointer;}'
    + '.rp-wk span{font-size:11px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--text3);}'
    + '.rp-days{display:grid;grid-template-columns:repeat(7,1fr);gap:5px;margin-bottom:14px;}'
    + '.rp-d{background:var(--surface);border:1px solid var(--border);border-radius:12px;padding:7px 0 6px;text-align:center;cursor:pointer;}'
    + '.rp-d .a{font-size:9px;font-weight:700;color:var(--text3);letter-spacing:.08em;}'
    + '.rp-d .b{font-family:"Bebas Neue",sans-serif;font-size:20px;color:#fff;line-height:1.1;}'
    + '.rp-d i{display:block;height:4px;border-radius:2px;margin:3px 8px 0;background:var(--c,transparent);}'
    + '.rp-d.on{border-color:var(--blue-l);background:rgba(91,140,245,.14);}'
    + '.rp-d.td .a{color:var(--blue-l);}'
    + '.rp-d.off{opacity:.45;}'
    + '.rp-c{margin:0 0 12px;padding:14px;border-radius:16px;background:var(--surface);border:1px solid var(--border);border-left:3px solid var(--k,var(--blue-l));}'
    + '.rp-c .h{display:flex;justify-content:space-between;align-items:center;font-size:10px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--text3);margin-bottom:6px;}'
    + '.rp-c .t{font-size:15px;color:#fff;line-height:1.45;}'
    + '.rp-c .g{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:12px;}'
    + '.rp-c .g div{background:var(--surface2);border-radius:10px;padding:8px 10px;}'
    + '.rp-c .g b{display:block;font-family:"DM Mono",monospace;font-size:17px;color:#fff;font-weight:500;}'
    + '.rp-c .g span{font-size:10px;color:var(--text3);font-weight:600;letter-spacing:.04em;}'
    + '.rp-lv{display:inline-block;padding:2px 8px;border-radius:100px;font-size:10px;font-weight:700;letter-spacing:.04em;background:rgba(255,255,255,.08);color:var(--text2);}'
    + '.rp-note{margin:0 0 12px;padding:12px 14px;border-radius:14px;background:rgba(252,211,77,.1);border:1px solid rgba(252,211,77,.3);color:#FCD34D;font-size:13px;font-weight:600;}'
    + '.rp-off{padding:28px 14px;text-align:center;color:var(--text2);font-size:15px;border-radius:16px;background:var(--surface);border:1px solid var(--border);margin-bottom:12px;}'
    + '.rp-key{font-size:11px;color:var(--text3);line-height:1.6;margin:6px 2px 90px;}'
    + '.rp-key b{color:var(--text2);}'
    + '.rp-d .ck{position:absolute;top:3px;right:5px;font-size:9px;color:#4ade80;}'
    + '.rp-d{position:relative;}'
    + '.rp-log{margin:0 0 12px;padding:14px;border-radius:16px;background:var(--surface);border:1px solid var(--border);border-left:3px solid #4ade80;}'
    + '.rp-log .h{font-size:10px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--text3);margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;}'
    + '.rp-log .q{display:flex;gap:8px;margin-bottom:12px;}'
    + '.rp-log .q button{flex:1;padding:10px 6px;border-radius:12px;border:1px solid var(--border);background:var(--surface2);color:#fff;font-size:13px;font-weight:700;cursor:pointer;}'
    + '.rp-log .q button.pl{background:rgba(74,222,128,.14);border-color:rgba(74,222,128,.45);color:#4ade80;}'
    + '.rp-log .sec{font-size:11px;font-weight:700;color:var(--text2);margin:10px 0 6px;}'
    + '.rp-log .row{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;}'
    + '.rp-log label{display:block;font-size:10px;color:var(--text3);font-weight:600;letter-spacing:.04em;}'
    + '.rp-log input,.rp-log select,.rp-log textarea{width:100%;box-sizing:border-box;margin-top:3px;padding:9px 8px;border-radius:10px;border:1px solid var(--border);background:var(--surface2);color:#fff;font-size:16px;font-family:inherit;}'
    + '.rp-log .pc{font-size:10px;color:var(--text3);margin-top:3px;min-height:12px;}'
    + '.rp-log .pc.hi{color:#fbbf24;}'
    + '.rp-log .chips{display:flex;gap:6px;flex-wrap:wrap;}'
    + '.rp-log .chips button{padding:7px 12px;border-radius:100px;border:1px solid var(--border);background:var(--surface2);color:var(--text2);font-size:12px;font-weight:700;cursor:pointer;}'
    + '.rp-log .chips button.on{background:rgba(248,113,113,.18);border-color:#f87171;color:#fca5a5;}'
    + '.rp-log .chips button.on.ok{background:rgba(74,222,128,.14);border-color:#4ade80;color:#4ade80;}'
    + '.rp-log .sv{margin-top:12px;width:100%;padding:12px;border-radius:12px;border:none;background:var(--blue-l);color:#fff;font-size:15px;font-weight:800;cursor:pointer;}'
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
    var b = document.createElement('button'); b.id = 'tab-ramp'; b.innerHTML = '<span class="ti">⚾</span>BASEBALL';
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
    var h = '<div class="rp-log"><div class="h"><span>📝 What you did</span>' + (L.at ? '<span style="color:#4ade80;">✓ LOGGED</span>' : '') + '</div>';
    if (preview) h += '<div class="st" style="margin:0 0 10px;">Coach preview — athletes log this on their link.</div>';
    else h += '<div class="q"><button class="pl" onclick="rampLogPlanned()">✓ Did it as planned</button><button onclick="rampLogSkip()">Skipped today</button></div>';
    if (P.thr) h += '<div class="sec">🎯 Throwing</div><div class="row">' + inp('rl-thr-n', 'THROWS', pv(L.thr, 'n'), P.thr.n || '') + '</div>' + inp('rl-thr-ft', 'LONGEST (FT)', pv(L.thr, 'ft'), P.thr.ft || '') + '</div>' + mph('thr', pv(L.thr, 'mph'), A.maxThrow) + '</div><div class="row" style="margin-top:6px;">' + rpeSel('rl-thr-rpe', pv(L.thr, 'rpe')) + '</div>';
    if (P.hit) h += '<div class="sec">🏏 Hitting</div><div class="row">' + inp('rl-hit-n', 'SWINGS', pv(L.hit, 'n'), P.hit.n || '') + '</div>' + (P.hit.live ? inp('rl-hit-live', 'LIVE PITCHES', pv(L.hit, 'live'), P.hit.live) + '</div>' : '<div></div>') + mph('hit', pv(L.hit, 'mph'), A.maxBat) + '</div><div class="row" style="margin-top:6px;">' + rpeSel('rl-hit-rpe', pv(L.hit, 'rpe')) + '</div>';
    if (P.run) h += '<div class="sec">🏃 Running</div><div class="row">' + inp('rl-run-yd', 'SPRINT YD', pv(L.run, 'yd'), P.run.yd || '') + '</div><div></div>' + mph('run', pv(L.run, 'mph'), A.maxSprint) + '</div><div class="row" style="margin-top:6px;">' + rpeSel('rl-run-rpe', pv(L.run, 'rpe')) + '</div>';
    var chip = function (p, t) { var on = (L.pain || '') === p; return '<button data-p="' + p + '" class="' + (on ? 'on' + (p === 'none' ? ' ok' : '') : '') + '"' + (preview ? ' disabled' : ' onclick="rampPain(\'' + p + '\')"') + '>' + t + '</button>'; };
    h += '<div class="sec">Anything sore or tight?</div><div class="chips" id="rl-pain">' + chip('none', 'All good') + chip('arm', 'Arm / shoulder') + chip('leg', 'Hamstring / leg') + chip('other', 'Other') + '</div>';
    h += '<div class="sec">Note (optional)</div><textarea id="rl-note" rows="2" maxlength="500" placeholder="Anything your coach should know"' + (preview ? ' disabled' : '') + '>' + e(L.note || '') + '</textarea>';
    if (!preview) h += '<button class="sv" onclick="rampLogSave()">Save</button>';
    return h + status + '</div>';
  }

  // ── View ───────────────────────────────────────────────────────────────
  var KC = ['#5A6680', '#5EEAD4', '#2DD4BF', '#5B8CF5', '#A78BFA', '#F87171', '#F87171'];
  var HL = ['', 'Tee & flips', 'Front toss / BP', 'Velo machine', 'Mixed pitch / Trajekt', 'Live arm', 'Game / sim'];
  var TL = ['', 'Catch play / long toss', 'Position throws', 'Off fielding', 'To bases', 'Game'];
  var RL = ['', 'Linear', 'Curved / decels', 'Reaction', 'Game-speed reads', 'Game running'];
  function target(pct, max, dec) {
    if (!pct) return '';
    var mph = max ? (pct * max).toFixed(dec || 0) + ' mph' : '';
    return '<div class="g"><div><b>' + Math.round(pct * 100) + '%</b><span>OF MAX</span></div><div><b>' + (mph || '—') + '</b><span>TARGET</span></div><div><b>' + rpe(pct) + '</b><span>RPE /10</span></div></div>';
  }
  function card(icon, label, k, text, extra, lv, lvl) {
    if (!text) return '';
    return '<div class="rp-c" style="--k:' + KC[lv || 0] + ';"><div class="h"><span>' + icon + ' ' + label + '</span>' + (lv ? '<span class="rp-lv">Lvl ' + lv + ' · ' + e(lvl[lv] || '') + '</span>' : '') + '</div><div class="t">' + e(text) + '</div>' + (extra || '') + '</div>';
  }
  function rampHTML() {
    var A = RAMP.athlete, d = dayOf(SEL), sel = D(SEL), ws = monday(sel), td = todayISO();
    var trk = (A.track || 'L') === 'L' ? 'Lockout track' : 'Spring track';
    var h = '<div class="hero"><div class="hero-date">⚾ BASEBALL RAMP' + (SEL === td ? ' <span class="today-pill">TODAY</span>' : '') + '</div>'
      + '<div class="hero-name">' + e(sel.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })) + '</div>'
      + '<div class="hero-prog">' + (d ? 'Week ' + d[IX.week] + ' · ' + e(d[IX.phase]) + ' · ' : '') + trk + '</div>';
    h += '<div class="rp-wk"><button onclick="rampNav(-7)">‹</button><span>Week of ' + e(ws.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })) + '</span><button onclick="rampNav(7)">›</button></div><div class="rp-days">';
    for (var i = 0; i < 7; i++) {
      var dt = add(ws, i), dk = iso(dt), x = dayOf(dk), work = x && (x[IX.throws] || x[IX.swings] || x[IX.sprintYd] || x[IX.running] || x[IX.defense]);
      var c = !x ? 'transparent' : /game|sim/i.test(x[IX.throwing] + x[IX.hitting]) ? '#F87171' : work ? '#5B8CF5' : 'rgba(255,255,255,.12)';
      h += '<div class="rp-d' + (dk === SEL ? ' on' : '') + (dk === td ? ' td' : '') + (!work ? ' off' : '') + '" style="--c:' + c + ';" onclick="rampSel(\'' + dk + '\')">' + (LOGS[dk] ? '<span class="ck">✓</span>' : '') + '<div class="a">' + dt.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase() + '</div><div class="b">' + dt.getDate() + '</div><i></i></div>';
    }
    h += '</div>';
    if (!d) {
      h += '<div class="rp-off">' + (DAYS.length && SEL < DAYS[0][IX.date] ? 'The ramp starts ' + D(DAYS[0][IX.date]).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + '.' : 'Nothing on the ramp this day.') + '</div>';
    } else {
      if (d[IX.note] && !/^off$/i.test(d[IX.note])) h += '<div class="rp-note">📌 ' + e(d[IX.note]) + '</div>';
      var prog = rsStart((PROG && PROG.athlete) || '', A).run === 'program' && (A.runWeeks || []).indexOf(iso(ws)) >= 0 && !/^off$/i.test(d[IX.note]);
      var rest = !prog && !d[IX.throwing] && !d[IX.hitting] && !d[IX.running] && !d[IX.defense];
      if (rest) h += '<div class="rp-off">🛌 Off — recover.</div>';
      else {
        var thr = String(d[IX.throwing] || '').replace(/position cap/i, A.cap ? A.cap + ' ft' : 'position cap');
        h += card('🎯', 'Throwing', 'tc', thr, target(d[IX.tp], A.maxThrow, 0) + (d[IX.throws] ? '<div class="g"><div><b>' + d[IX.throws] + '</b><span>THROWS</span></div><div><b>' + e(/^\d+$/.test(d[IX.maxThrow]) ? d[IX.maxThrow] + ' ft' : (String(d[IX.maxThrow]) === 'cap' && A.cap ? A.cap + ' ft' : (String(d[IX.maxThrow] || '—').replace(/^\w/, function (c) { return c.toUpperCase(); })))) + '</b><span>LONGEST</span></div><div><b>' + (A.maxThrow || '—') + '</b><span>YOUR MAX MPH</span></div></div>' : ''), d[IX.tc], TL);
        h += card('🧤', 'Defense', '', d[IX.defense], '', 0, TL);
        h += card('🏏', 'Hitting', 'hc', d[IX.hitting], target(d[IX.sp], A.maxBat, 0) + (d[IX.swings] ? '<div class="g"><div><b>' + d[IX.swings] + '</b><span>SWINGS</span></div><div><b>' + (d[IX.pitches] || '—') + '</b><span>LIVE PITCHES</span></div><div><b>' + (A.maxBat || '—') + '</b><span>YOUR MAX MPH</span></div></div>' : ''), d[IX.hc], HL);
        if (prog) h += card('🏃', 'Running', '', 'Follow the speed work in your strength program (TODAY tab).', '', 0, RL);
        else h += card('🏃', 'Running', 'rc', d[IX.running], target(d[IX.rp], A.maxSprint, 1) + (d[IX.sprintYd] || d[IX.accels] ? '<div class="g"><div><b>' + (d[IX.sprintYd] || 0) + '</b><span>SPRINT YD</span></div><div><b>' + (d[IX.accels] || 0) + '</b><span>ACCELS</span></div><div><b>' + (d[IX.curved] || 0) + '</b><span>CURVED</span></div></div>' : ''), d[IX.rc], RL);
        h += logHTML(d);
      }
    }
    h += '<div class="rp-key"><b>Target</b> = % of your max and the mph that means for you. <b>No radar, bat sensor or GPS?</b> Go by RPE (1–10, 10 = all-out): it\'s set lower than the % because a "75% effort" throw or swing usually comes out much harder than 75%. <b>Lvl</b> = how game-like the work is. <b>Live pitches</b> = pitches where you have to decide (takes and check swings count). Any arm or hamstring issue — stop, tap it in <b>What you did</b>, and tell your coach. <b>Did it as planned</b> logs the day\'s numbers in one tap; change any box and Save if it was different.</div>';
    return h + '</div>';
  }
  window.rampNav = function (n) { SEL = iso(add(D(SEL), n)); renderAll(); window.scrollTo({ top: 0 }); };
  window.rampSel = function (dk) { SEL = dk; renderAll(); };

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
