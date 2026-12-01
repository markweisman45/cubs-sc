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
    + '.rp-key b{color:var(--text2);}';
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
    tabBtn();
    try { if (localStorage.getItem('ctab') === 'ramp' && DAYS.length) TAB = 'ramp'; } catch (x) {}
    if (typeof renderAll === 'function' && PROG) renderAll();
  }
  function prep() {
    DAYS = [];
    if (!RAMP || !RAMP.athlete || !RAMP.plan) return;
    var t = RAMP.athlete.track || 'S';
    DAYS = RAMP.plan.filter(function (d) { return d[IX.track] === 'B' || d[IX.track] === t; });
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
    var trk = (A.track || 'S') === 'L' ? 'Lockout track' : 'Spring track';
    var h = '<div class="hero"><div class="hero-date">⚾ BASEBALL RAMP' + (SEL === td ? ' <span class="today-pill">TODAY</span>' : '') + '</div>'
      + '<div class="hero-name">' + e(sel.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })) + '</div>'
      + '<div class="hero-prog">' + (d ? 'Week ' + d[IX.week] + ' · ' + e(d[IX.phase]) + ' · ' : '') + trk + '</div>';
    h += '<div class="rp-wk"><button onclick="rampNav(-7)">‹</button><span>Week of ' + e(ws.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })) + '</span><button onclick="rampNav(7)">›</button></div><div class="rp-days">';
    for (var i = 0; i < 7; i++) {
      var dt = add(ws, i), dk = iso(dt), x = dayOf(dk), work = x && (x[IX.throws] || x[IX.swings] || x[IX.sprintYd] || x[IX.running] || x[IX.defense]);
      var c = !x ? 'transparent' : /game|sim/i.test(x[IX.throwing] + x[IX.hitting]) ? '#F87171' : work ? '#5B8CF5' : 'rgba(255,255,255,.12)';
      h += '<div class="rp-d' + (dk === SEL ? ' on' : '') + (dk === td ? ' td' : '') + (!work ? ' off' : '') + '" style="--c:' + c + ';" onclick="rampSel(\'' + dk + '\')"><div class="a">' + dt.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase() + '</div><div class="b">' + dt.getDate() + '</div><i></i></div>';
    }
    h += '</div>';
    if (!d) {
      h += '<div class="rp-off">' + (DAYS.length && SEL < DAYS[0][IX.date] ? 'The ramp starts ' + D(DAYS[0][IX.date]).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + '.' : 'Nothing on the ramp this day.') + '</div>';
    } else {
      if (d[IX.note] && !/^off$/i.test(d[IX.note])) h += '<div class="rp-note">📌 ' + e(d[IX.note]) + '</div>';
      var rest = !d[IX.throwing] && !d[IX.hitting] && !d[IX.running] && !d[IX.defense];
      if (rest) h += '<div class="rp-off">🛌 Off — recover.</div>';
      else {
        var thr = String(d[IX.throwing] || '').replace(/position cap/i, A.cap ? A.cap + ' ft' : 'position cap');
        h += card('🎯', 'Throwing', 'tc', thr, target(d[IX.tp], A.maxThrow, 0) + (d[IX.throws] ? '<div class="g"><div><b>' + d[IX.throws] + '</b><span>THROWS</span></div><div><b>' + e(/^\d+$/.test(d[IX.maxThrow]) ? d[IX.maxThrow] + ' ft' : (String(d[IX.maxThrow]) === 'cap' && A.cap ? A.cap + ' ft' : (String(d[IX.maxThrow] || '—').replace(/^\w/, function (c) { return c.toUpperCase(); })))) + '</b><span>LONGEST</span></div><div><b>' + (A.maxThrow || '—') + '</b><span>YOUR MAX MPH</span></div></div>' : ''), d[IX.tc], TL);
        h += card('🧤', 'Defense', '', d[IX.defense], '', 0, TL);
        h += card('🏏', 'Hitting', 'hc', d[IX.hitting], target(d[IX.sp], A.maxBat, 0) + (d[IX.swings] ? '<div class="g"><div><b>' + d[IX.swings] + '</b><span>SWINGS</span></div><div><b>' + (d[IX.pitches] || '—') + '</b><span>LIVE PITCHES</span></div><div><b>' + (A.maxBat || '—') + '</b><span>YOUR MAX MPH</span></div></div>' : ''), d[IX.hc], HL);
        h += card('🏃', 'Running', 'rc', d[IX.running], target(d[IX.rp], A.maxSprint, 1) + (d[IX.sprintYd] || d[IX.accels] ? '<div class="g"><div><b>' + (d[IX.sprintYd] || 0) + '</b><span>SPRINT YD</span></div><div><b>' + (d[IX.accels] || 0) + '</b><span>ACCELS</span></div><div><b>' + (d[IX.curved] || 0) + '</b><span>CURVED</span></div></div>' : ''), d[IX.rc], RL);
      }
    }
    h += '<div class="rp-key"><b>Target</b> = % of your max and the mph that means for you. <b>No radar, bat sensor or GPS?</b> Go by RPE (1–10, 10 = all-out): it\'s set lower than the % because a "75% effort" throw or swing usually comes out much harder than 75%. <b>Lvl</b> = how game-like the work is. <b>Live pitches</b> = pitches where you have to decide (takes and check swings count). Any arm or hamstring issue — stop and tell your coach.</div>';
    return h + '</div>';
  }
  window.rampNav = function (n) { SEL = iso(add(D(SEL), n)); renderAll(); window.scrollTo({ top: 0 }); };
  window.rampSel = function (dk) { SEL = dk; renderAll(); };

  // ── Hooks into program.html ────────────────────────────────────────────
  var _rh = renderHero;
  renderHero = function () {
    _rh.apply(this, arguments);
    if (!LOADED) loadRamp();
    if (TAB === 'ramp' && DAYS.length) { var el = document.getElementById('hero'); if (el) el.innerHTML = rampHTML(); applyTab(); }
  };
  var _at = applyTab;
  applyTab = function () {
    if (TAB === 'ramp' && !DAYS.length) TAB = 'today';
    _at.apply(this, arguments);
    var on = TAB === 'ramp';
    var nav = document.querySelector('.nav'), ses = document.getElementById('session'), bot = document.getElementById('bottom');
    if (on) { if (nav) nav.style.display = 'none'; if (ses) ses.style.display = 'none'; if (bot) bot.style.display = 'none'; }
    var a = document.getElementById('tab-today'), r = document.getElementById('tab-ramp');
    if (on && a) a.className = '';
    if (r) r.className = on ? 'on' : '';
  };
  var _rs = renderSession;
  renderSession = function () {
    _rs.apply(this, arguments);
    if (TAB === 'ramp') { var bot = document.getElementById('bottom'); if (bot) bot.style.display = 'none'; }
  };
  var _st = setTab;
  setTab = function (t) {
    _st.apply(this, arguments);
    try { if (t === 'ramp') localStorage.setItem('ctab', 'ramp'); } catch (x) {}
  };
})();
