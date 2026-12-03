// ═══════════════════════════════════════════════════════════════════════════
// Program Builder tools
//   1. ↶ Undo / ↷ Redo — buttons by the week tabs, Ctrl+Z / Ctrl+Shift+Z (Ctrl+Y).
//      Keeps the last 40 changes to the program (edits, methods, progression,
//      copies, loading a template). Switching weeks or days isn't a change.
//   2. Week-to-week checks, added to ✓ Program Check: an exercise missing from a
//      week in the middle of a block or dropping out early, a day that's empty in
//      one week, % load jumping more than 10% week to week, a method that stops
//      partway through, and a 4+ week block with no deload
//   3. Weekly totals under ▦ Day across weeks: lift sets, sprint metres and
//      95%+ sprint metres per week — for the day and for the whole week
//   4. In-Season (2-day) from scratch builds 2 lift days (it built 3)
//   5. Day cards and the day editor fit the screen instead of running off the
//      right edge; day labels get 3 lines instead of being cut off
//   6. 👁 View as athlete: pick an athlete, week 1 date and where he trains, and
//      see his page — lbs from his 1RMs, home / hotel swaps, RTP limits — before
//      you send. Lists lifts with no 1RM. Nothing is sent or saved to him.
// Loaded by js/pb-weeks.js
// ═══════════════════════════════════════════════════════════════════════════
(function () {
  function esc(s) { return typeof escHtml === 'function' ? escHtml(String(s == null ? '' : s)) : String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function st() { return typeof PB_STATE !== 'undefined' ? PB_STATE : null; }
  function weeks() { var s = st(); return (s && s.weekData) || []; }
  function num(v) { var m = String(v == null ? '' : v).match(/\d+(\.\d+)?/); return m ? parseFloat(m[0]) : 0; }
  function pct(load) { var m = String(load || '').match(/^\s*(\d+(?:\.\d+)?)\s*%/); return m ? +m[1] : null; }
  function status(t) { if (typeof showStatus === 'function') showStatus(t); }

  // ── 1. Undo / redo ─────────────────────────────────────────────────────────
  var U = { past: [], future: [], last: null, busy: false, max: 40 };
  window.PB_UNDO = U;
  function snap() {
    var s = st(); if (!s || !s.weekData) return null;
    var keep = s.activeWeek; s.activeWeek = 0;
    var j = JSON.stringify(s); s.activeWeek = keep; return j;
  }
  function record() {
    if (U.busy) return;
    var j = snap(); if (j == null) return;
    if (U.last == null) { U.last = j; return; }
    if (j === U.last) return;
    U.past.push(U.last); if (U.past.length > U.max) U.past.shift();
    U.last = j; U.future = [];
    buttons();
  }
  function restore(j) {
    U.busy = true;
    try {
      var aw = st() ? st().activeWeek : 0;
      PB_STATE = JSON.parse(j);
      PB_STATE.activeWeek = Math.min(aw || 0, Math.max(0, PB_STATE.weekData.length - 1));
      U.last = j;
      if (typeof pbRenderWeekTabs === 'function') pbRenderWeekTabs();
      if (typeof pbRenderDayGrid === 'function') pbRenderDayGrid();
      var a = typeof PB_ACTIVE_DAY !== 'undefined' ? PB_ACTIVE_DAY : null;
      if (a && PB_STATE.weekData[a.weekIdx] && PB_STATE.weekData[a.weekIdx].days[a.dayIdx]) pbOpenDay(a.weekIdx, a.dayIdx);
      else if (typeof pbCloseEditor === 'function') pbCloseEditor();
      if (typeof XW !== 'undefined' && XW.on && typeof xwRender === 'function') xwRender();
      if (typeof pbRenderWeekTargets === 'function') try { pbRenderWeekTargets(); } catch (e) {}
    } finally { U.busy = false; }
    buttons();
  }
  window.pbUndo = function () {
    record();   // catch anything not yet recorded
    if (!U.past.length) { status('Nothing to undo'); return; }
    U.future.push(U.last); restore(U.past.pop());
    status('↶ Undone · ' + U.past.length + ' more');
  };
  window.pbRedo = function () {
    if (!U.future.length) { status('Nothing to redo'); return; }
    U.past.push(U.last); restore(U.future.pop());
    status('↷ Redone');
  };
  function buttons() {
    var t = document.getElementById('pb-week-tabs'); if (!t || !weeks().length) return;
    var b = 'padding:5px 9px;border-radius:6px;font-size:12px;font-weight:700;cursor:pointer;border:1px solid var(--border2);background:rgba(255,255,255,0.05);color:var(--text2);';
    var off = 'opacity:.35;cursor:default;';
    var html = '<span id="pb-undo-btns" style="display:inline-flex;gap:3px;margin-right:6px;">'
      + '<button onclick="pbUndo()" title="Undo (Ctrl+Z)" style="' + b + (U.past.length ? '' : off) + '">↶</button>'
      + '<button onclick="pbRedo()" title="Redo (Ctrl+Shift+Z)" style="' + b + (U.future.length ? '' : off) + '">↷</button></span>';
    var old = document.getElementById('pb-undo-btns');
    if (old) old.outerHTML = html; else t.insertAdjacentHTML('afterbegin', html);
  }
  document.addEventListener('keydown', function (e) {
    if (!(e.ctrlKey || e.metaKey)) return;
    var k = String(e.key || '').toLowerCase(); if (k !== 'z' && k !== 'y') return;
    var pane = document.getElementById('prog-tab-builder'); if (!pane || !pane.offsetParent) return;
    var tg = e.target, tag = tg && tg.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (tg && tg.isContentEditable)) return;   // the browser's own text undo
    if (document.querySelector('.mt-modal, #pc-modal > div, .ba-modal, #pbt-view')) return;
    e.preventDefault();
    if (k === 'y' || e.shiftKey) pbRedo(); else pbUndo();
  });

  // ── 2. Week-to-week checks (✓ Program Check) ───────────────────────────────
  function rowsFor(di) { return typeof xwRows === 'function' ? xwRows(di) : []; }
  function dayIdxs() { return typeof xwDays === 'function' ? xwDays().map(function (d) { return d.di; }) : []; }
  window.pcWeekChecks = function (S) {
    if (!S || S !== st()) return [];   // only for the program open in the builder
    var W = weeks(), N = W.length, out = [];
    if (N < 2) return out;
    var hasDeload = W.some(function (w) { return w.isDeload || /deload|taper|unload/i.test(w.label || ''); });
    if (N >= 4 && !hasDeload) out.push({ lvl: 'yellow', where: { wi: N - 1, di: 0 }, tag: 'Whole block', msg: 'No deload in a ' + N + '-week block — mark one with 🔄 in ▦ Day across weeks or use 🔄 Insert deload week' });
    dayIdxs().forEach(function (di) {
      var dayName = '', label = '';
      W.forEach(function (w) { var d = w.days[di]; if (d) { dayName = dayName || d.day; label = label || d.label; } });
      // a day that's empty in one week but has work in others
      var work = W.map(function (w) { var d = w.days[di]; return !!(d && (d.blocks || []).some(function (b) { return (b.exercises || []).some(function (x) { return x && x.name; }); })); });
      var any = work.filter(Boolean).length;
      work.forEach(function (on, wi) {
        if (!on && any >= 2 && !W[wi].isDeload) out.push({ lvl: 'yellow', where: { wi: wi, di: di }, tag: 'W' + (wi + 1) + ' · ' + dayName + ' ' + (label || ''), msg: dayName + ' is empty in Week ' + (wi + 1) + ' but has work in ' + any + ' other week' + (any === 1 ? '' : 's') });
      });
      rowsFor(di).forEach(function (b) {
        b.rows.forEach(function (r) {
          var have = Object.keys(r.cells).map(Number).sort(function (a, c) { return a - c; });
          if (!have.length) return;
          var first = have[0], last = have[have.length - 1], tag = dayName + ' · ' + r.name;
          // missing in the middle
          for (var wi = first + 1; wi < last; wi++) {
            if (r.cells[wi] || !work[wi] || W[wi].isDeload) continue;
            var prev = have.filter(function (h) { return h < wi; }).pop(), next = have.filter(function (h) { return h > wi; })[0];
            out.push({ lvl: 'yellow', where: { wi: wi, di: di }, tag: 'W' + (wi + 1) + ' · ' + tag, msg: r.name + ' is missing from Week ' + (wi + 1) + ' (it\'s in Week ' + (prev + 1) + ' and Week ' + (next + 1) + ')' });
          }
          // drops out with 2+ normal weeks left
          var left = []; for (var k = last + 1; k < N; k++) if (work[k] && !W[k].isDeload) left.push(k + 1);
          if (have.length >= 2 && left.length >= 2) out.push({ lvl: 'yellow', where: { wi: last + 1, di: di }, tag: tag, msg: r.name + ' stops after Week ' + (last + 1) + ' — not in Weeks ' + left.join(', ') });
          // load jumps and method changes, week to week
          for (var i = 1; i < have.length; i++) {
            var a = have[i - 1], c = have[i];
            if (W[a].isDeload || W[c].isDeload) continue;
            var ea = r.cells[a].ex, ec = r.cells[c].ex;
            var pa = pct(ea.load), pc = pct(ec.load);
            if (pa && pc && pc > pa * 1.10 + 0.01) out.push({ lvl: 'yellow', where: { wi: c, di: di }, tag: 'W' + (c + 1) + ' · ' + tag, msg: r.name + ' load jumps ' + pa + '% → ' + pc + '% from Week ' + (a + 1) + ' to Week ' + (c + 1) + ' (+' + Math.round((pc / pa - 1) * 100) + '%)' });
            if (ea.method && ea.method !== ec.method) {
              var m = typeof mtMethod === 'function' ? (mtMethod(ea.method) || (typeof mtSpeedPreset === 'function' ? mtSpeedPreset(ea.method) : null)) : null;
              out.push({ lvl: 'yellow', where: { wi: c, di: di }, tag: 'W' + (c + 1) + ' · ' + tag, msg: r.name + ': ' + (m ? m[2] : ea.method) + ' in Week ' + (a + 1) + ', ' + (ec.method ? 'a different method' : 'straight sets') + ' in Week ' + (c + 1) + ' — use 🧪 method → Every week to carry it through' });
            }
          }
        });
      });
    });
    return out;
  };

  // ── 3. Weekly totals for ▦ Day across weeks ────────────────────────────────
  function metres(d) { return typeof mtMetres === 'function' ? (mtMetres(d) || 0) : (/yd/i.test(d) ? num(d) * 0.9144 : num(d)); }
  function dayTotals(day) {
    var o = { sets: 0, sprint: 0, fast: 0 };
    if (!day) return o;
    (day.blocks || []).forEach(function (b) {
      (b.exercises || []).forEach(function (e) {
        if (!e || !e.name) return;
        var sets = num(e.sets) || 1;
        if (e.type === 'speed' || b.blockType === 'speed') {
          var m = metres(String(e.distance || '')); if (!m) return;
          var v = sets * (num(e.reps) || 1) * m;
          o.sprint += v;
          if (/9[5-9]|100|max|\+/i.test(String(e.pct || '')) && !/[1-8]\d\s*[–-]/.test(String(e.pct || ''))) o.fast += v;
        } else o.sets += sets;
      });
    });
    return o;
  }
  function totalsHTML(di) {
    var W = weeks(); if (!W.length) return '';
    var dayT = W.map(function (w) { return dayTotals(w.days[di]); });
    var wkT = W.map(function (w) { var o = { sets: 0, sprint: 0, fast: 0 }; (w.days || []).forEach(function (d) { var t = dayTotals(d); o.sets += t.sets; o.sprint += t.sprint; o.fast += t.fast; }); return o; });
    var td = 'padding:5px 4px;text-align:center;font-family:\'DM Mono\',monospace;font-size:11px;border-top:1px solid var(--border);';
    var lab = 'padding:5px 6px;font-size:10px;color:var(--text3);border-top:1px solid var(--border);position:sticky;left:0;background:var(--bg2);white-space:nowrap;';
    function row(name, arr, key, unit, strong) {
      return '<tr><td style="' + lab + (strong ? 'color:var(--text2);font-weight:700;' : '') + '">' + name + '</td>' + arr.map(function (o, wi) {
        var v = Math.round(o[key]), p = wi ? Math.round(arr[wi - 1][key]) : null, hot = p && v > p * 1.3 && !W[wi].isDeload && !W[wi - 1].isDeload;
        return '<td style="' + td + (hot ? 'color:#fbbf24;' : strong ? 'color:var(--text);' : 'color:var(--text2);') + '" title="' + (hot ? 'Up ' + Math.round((v / p - 1) * 100) + '% from last week' : '') + '">' + (v ? v + unit : '—') + (hot ? ' ▲' : '') + '</td>';
      }).join('') + '</tr>';
    }
    return '<tr><td colspan="' + (W.length + 1) + '" style="padding:12px 6px 4px;font-size:11px;font-weight:800;color:#86efac;">Weekly totals</td></tr>'
      + row('This day · lift sets', dayT, 'sets', '', true) + row('This day · sprint m', dayT, 'sprint', '', false) + row('This day · 95%+ m', dayT, 'fast', '', false)
      + row('Whole week · lift sets', wkT, 'sets', '', true) + row('Whole week · sprint m', wkT, 'sprint', '', false) + row('Whole week · 95%+ m', wkT, 'fast', '', false);
  }
  if (typeof xwRender === 'function') {
    var _xr = xwRender;
    xwRender = function () {
      var x = _xr.apply(this, arguments);
      try {
        var h = document.getElementById('pb-xw'), tb = h && h.querySelector('table');
        if (tb && XW.on) tb.insertAdjacentHTML('beforeend', totalsHTML(XW.di));
      } catch (e) { console.warn('[pb totals]', e); }
      return x;
    };
  }

  // ── 4. In-Season (2-day) builds 2 lift days ────────────────────────────────
  if (typeof pbBuild === 'function') {
    var _b = pbBuild;
    pbBuild = function () {
      var sel = document.getElementById('pb-phase'), opt = sel && sel.options[sel.selectedIndex];
      var two = !!(opt && opt.value === 'inseason' && /2-day/i.test(opt.text));
      var x = _b.apply(this, arguments);
      if (two) {
        weeks().forEach(function (w) {
          (w.days || []).forEach(function (d) {
            if (d.day === 'Fri' && d.type === 'lift' && !(d.blocks || []).length) { d.type = 'off'; d.label = 'OFF / Game'; }
          });
        });
        st().inseasonDays = 2;
        if (typeof pbRenderDayGrid === 'function') pbRenderDayGrid();
        status('🔨 In-Season 2-day: Mon + Wed lift days');
      }
      return x;
    };
  }

  // ── 5. Fit the screen ──────────────────────────────────────────────────────
  if (!document.getElementById('pbt-css')) {
    var css = document.createElement('style'); css.id = 'pbt-css';
    css.textContent = ''
      + '#prog-tab-builder > div[style*="grid-template-columns:260px"]{grid-template-columns:260px minmax(0,1fr)!important;}'
      + '#prog-tab-builder > div > div{min-width:0;}'
      + '#pb-day-grid{grid-template-columns:repeat(auto-fill,minmax(108px,1fr))!important;}'
      + '#pb-day-grid > div > div:nth-child(2){-webkit-line-clamp:3!important;font-size:11px!important;}'
      + '#pb-session-editor{overflow-x:auto;max-width:100%;box-sizing:border-box;}'
      + '@media (max-width:1180px){#prog-tab-builder > div[style*="grid-template-columns:260px"]{grid-template-columns:230px minmax(0,1fr)!important;gap:12px!important;}}';
    document.head.appendChild(css);
  }

  // ── 6. 👁 View as athlete ──────────────────────────────────────────────────
  var VIEW_KEY = 'mw_draft_preview';   // not cubs_sc_* — the dashboard compresses and cloud-syncs those keys
  function nextMonday() { var d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + ((8 - d.getDay()) % 7 || 7)); return typeof TC !== 'undefined' && TC.localISO ? TC.localISO(d) : d.toISOString().slice(0, 10); }
  function prepped(ath, loc, start) {
    var p = prepareForAthlete(st(), ath, { location: loc });
    var s = p.st; s.athlete = ath; s.startDate = start;
    var no1rm = {};
    (s.weekData || []).forEach(function (w) { (w.days || []).forEach(function (d) { (d.blocks || []).forEach(function (b) { (b.exercises || []).forEach(function (e) {
      if (e && e.name && e.type !== 'speed' && /%/.test(String(e.loadPct || e.load || '')) && !e.calcWeight) no1rm[e.name] = 1;
    }); }); }); });
    return { st: s, notes: p.notes, no1rm: Object.keys(no1rm) };
  }
  window.pbViewAsAthlete = function () {
    if (!weeks().length) { status('⚠️ Build or load a program first'); return; }
    if (typeof prepareForAthlete !== 'function') { alert('Still loading — try again in a moment.'); return; }
    var names = Object.keys(typeof PLAYERS !== 'undefined' ? PLAYERS : {}).filter(function (n) { return !PLAYERS[n].inactive; }).sort();
    var cur = st().athlete && st().athlete !== '(Sandbox)' ? st().athlete : (typeof currentPlayer !== 'undefined' && PLAYERS[currentPlayer] ? currentPlayer : names[0]);
    var inp = 'background:#0d1117;border:1px solid rgba(255,255,255,0.1);border-radius:6px;padding:7px 9px;color:#fff;font-size:12px;box-sizing:border-box;width:100%;';
    var lab = 'font-size:10px;color:#94a3b8;text-transform:uppercase;letter-spacing:.5px;display:block;margin-bottom:4px;';
    var m = document.createElement('div'); m.id = 'pbt-view';
    m.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.85);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px;';
    m.innerHTML = '<div style="background:#1a1f2e;border:1px solid rgba(255,255,255,0.1);border-radius:14px;padding:22px;width:520px;max-width:100%;max-height:90vh;overflow-y:auto;">'
      + '<div style="display:flex;justify-content:space-between;align-items:flex-start;"><div><div style="font-size:17px;font-weight:700;color:#fff;">👁 View as athlete</div>'
      + '<div style="font-size:12px;color:var(--text3);margin-top:2px;">His page with this program — his lbs, swaps and RTP limits. Nothing is sent or saved to him.</div></div>'
      + '<button data-x style="background:none;border:none;color:#94a3b8;font-size:20px;cursor:pointer;">✕</button></div>'
      + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:14px;">'
      + '<div style="grid-column:1/-1;"><label style="' + lab + '">Athlete</label><select id="pbt-ath" style="' + inp + '">' + names.map(function (n) { return '<option' + (n === cur ? ' selected' : '') + '>' + esc(n) + '</option>'; }).join('') + '</select></div>'
      + '<div><label style="' + lab + '">Week 1 starts</label><input type="date" id="pbt-start" value="' + (st().startDate || nextMonday()) + '" style="' + inp + '"></div>'
      + '<div><label style="' + lab + '">Where he trains</label><select id="pbt-loc" style="' + inp + '">'
      + [['auto', '📍 Auto (home equipment if set)'], ['facility', '🏟 Facility — no swaps'], ['home', '🏠 Home gym'], ['hotel_gym', '🏨 Hotel gym'], ['hotel_room', '🧳 Hotel room']].map(function (o) { return '<option value="' + o[0] + '">' + o[1] + '</option>'; }).join('') + '</select></div></div>'
      + '<div id="pbt-sum" style="margin-top:12px;font-size:11px;line-height:1.55;"></div>'
      + '<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:14px;">'
      + '<button data-x style="padding:9px 16px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#94a3b8;font-size:12px;cursor:pointer;">Close</button>'
      + '<button id="pbt-open" style="padding:9px 18px;background:#6366f1;border:none;border-radius:8px;color:#fff;font-size:13px;font-weight:700;cursor:pointer;">Open his page ↗</button></div></div>';
    document.body.appendChild(m);
    var q = function (s) { return m.querySelector(s); };
    m.addEventListener('click', function (e) { if (e.target === m || e.target.hasAttribute('data-x')) m.remove(); });
    function summary() {
      var p; try { p = prepped(q('#pbt-ath').value, q('#pbt-loc').value, q('#pbt-start').value); } catch (e) { q('#pbt-sum').innerHTML = '<span style="color:#f87171;">' + esc(e.message) + '</span>'; return null; }
      var lines = p.notes.map(function (n) { return '<div style="color:var(--text2);">' + esc(n) + '</div>'; });
      if (p.no1rm.length) lines.push('<div style="color:#fbbf24;">⚠ No 1RM for ' + p.no1rm.length + ' lift' + (p.no1rm.length === 1 ? '' : 's') + ' — he\'ll see % instead of lbs: ' + esc(p.no1rm.slice(0, 8).join(', ')) + (p.no1rm.length > 8 ? ' +' + (p.no1rm.length - 8) + ' more' : '') + '</div>');
      if (!lines.length) lines.push('<div style="color:#86efac;">✓ Every % lift has lbs from his 1RMs · no equipment swaps</div>');
      q('#pbt-sum').innerHTML = lines.join('');
      return p;
    }
    ['#pbt-ath', '#pbt-loc', '#pbt-start'].forEach(function (s) { q(s).onchange = summary; });
    summary();
    q('#pbt-open').onclick = function () {
      var p = summary(); if (!p) return;
      var row = { id: 'draft', athlete: q('#pbt-ath').value, name: (document.getElementById('pb-program-name') || {}).value || 'Draft program', notes: '', pb_state: p.st, updated_at: new Date().toISOString() };
      try { localStorage.setItem(VIEW_KEY, JSON.stringify(row)); } catch (e) { alert('Couldn\'t store the preview — browser storage is full.'); return; }
      window.open('program.html?draft=1&preview=1', '_blank');
    };
  };
  function addViewButton() {
    if (document.getElementById('pbt-view-btn')) return;
    var send = Array.prototype.find.call(document.querySelectorAll('button[onclick]'), function (b) { return b.getAttribute('onclick') === 'pbAssignAndPush()'; });
    if (!send) return;
    var b = document.createElement('button');
    b.id = 'pbt-view-btn'; b.textContent = '👁 View as athlete';
    b.title = 'See his page with this program — his lbs, swaps and RTP limits — before you send';
    b.setAttribute('onclick', 'pbViewAsAthlete()');
    b.style.cssText = 'width:100%;padding:8px;background:rgba(96,165,250,0.12);border:1px solid rgba(96,165,250,0.4);border-radius:7px;color:#93c5fd;font-size:11.5px;font-weight:700;cursor:pointer;';
    send.parentNode.insertBefore(b, send.nextSibling);
  }

  // ── Hooks ──────────────────────────────────────────────────────────────────
  if (typeof pbRenderDayGrid === 'function') {
    var _g = pbRenderDayGrid;
    pbRenderDayGrid = function () { var x = _g.apply(this, arguments); try { record(); } catch (e) {} return x; };
  }
  if (typeof pbOpenDay === 'function') {
    var _o = pbOpenDay;
    pbOpenDay = function () { var x = _o.apply(this, arguments); try { record(); } catch (e) {} return x; };
  }
  if (typeof pbRenderWeekTabs === 'function') {
    var _t = pbRenderWeekTabs;
    pbRenderWeekTabs = function () { var x = _t.apply(this, arguments); try { buttons(); } catch (e) {} return x; };
  }
  // The week tabs can draw before these scripts load (or not at all after a reload) — keep them filled in
  function ensureTabs() {
    var t = document.getElementById('pb-week-tabs');
    if (t && t.offsetParent && weeks().length && !t.querySelector('button[onclick^="pbSelectWeek"]') && typeof pbRenderWeekTabs === 'function') pbRenderWeekTabs();
  }
  record(); buttons(); addViewButton(); ensureTabs();
  setInterval(function () { addViewButton(); ensureTabs(); }, 1000);
})();
