/* Plan Timeline — one row per athlete, each assigned program drawn as a bar
   across the weeks, with a "today" line. Reads athlete_programs (Supabase).
   Adds a "Plan Timeline" nav button under PLAN and a tile on the start screen. */
(function () {
  'use strict';

  var WEEK_MS = 7 * 864e5;
  var COL_W = 34;           // px per week
  var NAME_W = 190;         // px for athlete column
  var ptl = { offset: -8, span: 30, showInactive: false, q: '', rows: null, loading: false };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function monday(d) { d = new Date(d.getFullYear(), d.getMonth(), d.getDate()); var w = (d.getDay() + 6) % 7; d.setDate(d.getDate() - w); return d; }
  function parseDay(s) { if (!s) return null; var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; }
  function fmt(d) { return (d.getMonth() + 1) + '/' + d.getDate(); }
  function fmtLong(d) { return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }); }
  function addDays(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }

  function phaseColor(p) {
    var s = ((p.phase || '') + ' ' + (p.name || '')).toLowerCase();
    if (/deload|restore|vacation|🔃/.test(s)) return '#4C8DFF';
    if (/in-?season/.test(s)) return '#2FBF71';
    if (/rtp|rehab|return/.test(s)) return '#E04F5F';
    if (/intensif|transmut|realiz|peak|💪/.test(s)) return '#FF6A13';
    if (/accum|hypertroph|gpp|foundation/.test(s)) return '#9B6BFF';
    if (/running|speed|sprint/.test(s)) return '#F2C14E';
    return '#8892AA';
  }

  function inactive(name) {
    try { var r = (typeof rosterRead === 'function') ? rosterRead() : {}; return r && r[name] && r[name].active === false; } catch (e) { return false; }
  }

  async function loadRows() {
    var db = (typeof getSupaClient === 'function') ? getSupaClient() : null;
    if (!db) throw new Error('Cloud not loaded yet');
    var res = await db.from('athlete_programs').select('id,athlete,name,phase,notes,pb_state,created_at').order('created_at', { ascending: true });
    if (res.error) throw res.error;
    var out = [];
    (res.data || []).forEach(function (d) {
      if (!d.athlete || /^\(sandbox\)$|^template library$/i.test(d.athlete.trim())) return;
      var s = {};
      try { s = typeof d.pb_state === 'string' ? JSON.parse(d.pb_state || '{}') : (d.pb_state || {}); } catch (e) { s = {}; }
      var weeks = +s.weeks;
      if (!weeks) { var m = /(\d+)\s*weeks?/i.exec(d.notes || ''); weeks = m ? +m[1] : 4; }
      var start = parseDay(s.startDate) || monday(new Date(d.created_at));
      var end = addDays(start, weeks * 7 - 1);
      out.push({ id: d.id, athlete: d.athlete.trim(), name: d.name || 'Program', phase: d.phase || s.phase || '', weeks: weeks, start: start, end: end, created: d.created_at });
    });
    return out;
  }

  function lanes(progs) {
    // stack overlapping programs for one athlete into lanes
    var lanesEnd = [];
    progs.sort(function (a, b) { return a.start - b.start; }).forEach(function (p) {
      for (var i = 0; i < lanesEnd.length; i++) { if (p.start > lanesEnd[i]) { p.lane = i; lanesEnd[i] = p.end; return; } }
      p.lane = lanesEnd.length; lanesEnd.push(p.end);
    });
    return lanesEnd.length || 1;
  }

  function render() {
    var page = document.getElementById('page-timeline');
    if (!page) return;
    var body = page.querySelector('.ptl-body');
    if (!ptl.rows) { body.innerHTML = '<div class="ptl-empty">' + (ptl.loading ? 'Loading programs…' : 'No programs yet.') + '</div>'; return; }

    var today = new Date(); today = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    var w0 = addDays(monday(today), ptl.offset * 7);
    var wEnd = addDays(w0, ptl.span * 7);
    var soon = addDays(today, 14);

    // group by athlete
    var by = {};
    ptl.rows.forEach(function (p) { (by[p.athlete] = by[p.athlete] || []).push(p); });
    var names = Object.keys(by).filter(function (n) {
      if (!ptl.showInactive && inactive(n)) return false;
      if (ptl.q && n.toLowerCase().indexOf(ptl.q.toLowerCase()) < 0) return false;
      return true;
    }).sort(function (a, b) { var la = a.split(' ').slice(-1)[0], lb = b.split(' ').slice(-1)[0]; return la.localeCompare(lb) || a.localeCompare(b); });

    // status per athlete
    var nActive = 0, nEnding = 0, nNone = 0;
    var status = {};
    names.forEach(function (n) {
      var cur = by[n].filter(function (p) { return p.start <= today && p.end >= today; });
      var future = by[n].filter(function (p) { return p.start > today; });
      var st = '';
      if (cur.length) {
        nActive++;
        var lastEnd = cur.reduce(function (m, p) { return p.end > m ? p.end : m; }, cur[0].end);
        if (lastEnd <= soon && !future.length) { st = 'ending'; nEnding++; status[n] = { st: st, d: lastEnd }; return; }
      } else if (!future.length) { st = 'none'; nNone++; }
      status[n] = { st: st };
    });

    // header: months + weeks
    var months = '', weeksRow = '';
    for (var i = 0; i < ptl.span; i++) {
      var wd = addDays(w0, i * 7);
      var isThis = today >= wd && today < addDays(wd, 7);
      weeksRow += '<div class="ptl-wk' + (isThis ? ' now' : '') + '" title="Week of ' + fmtLong(wd) + '">' + fmt(wd) + '</div>';
    }
    var mStart = 0;
    for (var j = 1; j <= ptl.span; j++) {
      var a = addDays(w0, mStart * 7), b = addDays(w0, j * 7);
      if (j === ptl.span || b.getMonth() !== a.getMonth()) {
        var cols = j - mStart;
        months += '<div class="ptl-mo" style="width:' + (cols * COL_W) + 'px">' + (cols > 1 ? a.toLocaleDateString(undefined, { month: 'short' }).toUpperCase() : '') + '</div>';
        mStart = j;
      }
    }
    var todayX = ((today - w0) / WEEK_MS) * COL_W;
    var gridW = ptl.span * COL_W;

    var rowsHtml = names.map(function (n) {
      var list = by[n];
      var nl = lanes(list);
      var h = Math.max(1, nl) * 26 + 8;
      var bars = list.map(function (p) {
        if (p.end < w0 || p.start >= wEnd) return '';
        var x = Math.max(0, (p.start - w0) / WEEK_MS * COL_W);
        var x2 = Math.min(gridW, ((addDays(p.end, 1) - w0) / WEEK_MS) * COL_W);
        var past = p.end < today;
        var c = phaseColor(p);
        return '<div class="ptl-bar' + (past ? ' past' : '') + '" data-id="' + esc(p.id) + '" style="left:' + x + 'px;width:' + Math.max(8, x2 - x - 2) + 'px;top:' + (4 + p.lane * 26) + 'px;background:' + c + (past ? '55' : 'dd') + ';border-color:' + c + '" title="' + esc(p.name + ' · ' + fmtLong(p.start) + ' – ' + fmtLong(p.end) + ' · ' + p.weeks + ' wk') + '">' + esc(p.name) + '</div>';
      }).join('');
      var s = status[n] || {};
      var badge = s.st === 'ending' ? '<span class="ptl-badge warn" title="Current block ends ' + fmtLong(s.d) + ' and nothing is scheduled after it">Next block due ' + fmt(s.d) + '</span>'
        : s.st === 'none' ? '<span class="ptl-badge off" title="No current or upcoming program">No program</span>' : '';
      return '<div class="ptl-row" style="height:' + h + 'px"><div class="ptl-name" style="width:' + NAME_W + 'px"><div class="ptl-n">' + esc(n) + (inactive(n) ? ' <span class="ptl-dim">(inactive)</span>' : '') + '</div>' + badge + '</div>' +
        '<div class="ptl-lane" style="width:' + gridW + 'px">' + bars + '</div></div>';
    }).join('');

    body.innerHTML =
      '<div class="ptl-chips">' +
        '<div class="ptl-chip"><b>' + nActive + '</b> in a program this week</div>' +
        '<div class="ptl-chip warn"><b>' + nEnding + '</b> need the next block (ends within 14 days)</div>' +
        '<div class="ptl-chip off"><b>' + nNone + '</b> with no current or upcoming program</div>' +
      '</div>' +
      '<div class="ptl-scroll"><div class="ptl-grid" style="width:' + (NAME_W + gridW) + 'px">' +
        '<div class="ptl-head"><div style="width:' + NAME_W + 'px" class="ptl-hl">MONTH</div><div class="ptl-mos">' + months + '</div></div>' +
        '<div class="ptl-head"><div style="width:' + NAME_W + 'px" class="ptl-hl">WEEK OF</div><div class="ptl-wks">' + weeksRow + '</div></div>' +
        '<div class="ptl-rows">' + (rowsHtml || '<div class="ptl-empty">No athletes match.</div>') +
          (todayX >= 0 && todayX <= gridW ? '<div class="ptl-today" style="left:' + (NAME_W + todayX) + 'px"><span>TODAY</span></div>' : '') +
        '</div>' +
      '</div></div>' +
      '<div class="ptl-legend">' + [['Intensification', '#FF6A13'], ['Accumulation', '#9B6BFF'], ['In-Season', '#2FBF71'], ['Deload / Restore', '#4C8DFF'], ['RTP / Rehab', '#E04F5F'], ['Running / Speed', '#F2C14E'], ['Other', '#8892AA']].map(function (l) { return '<span><i style="background:' + l[1] + '"></i>' + l[0] + '</span>'; }).join('') + '</div>';

    body.querySelectorAll('.ptl-bar').forEach(function (el) { el.addEventListener('click', function (ev) { showPop(el.getAttribute('data-id'), ev); }); });
    var sc = body.querySelector('.ptl-scroll');
    if (sc && ptl._scrollToday) { sc.scrollLeft = Math.max(0, todayX - 3 * COL_W); ptl._scrollToday = false; }
  }

  function showPop(id, ev) {
    var p = (ptl.rows || []).find(function (r) { return String(r.id) === String(id); });
    if (!p) return;
    closePop();
    var today = new Date();
    var wk = Math.floor((today - p.start) / WEEK_MS) + 1;
    var when = today < p.start ? 'Starts ' + fmtLong(p.start) : today > p.end ? 'Finished ' + fmtLong(p.end) : 'Week ' + wk + ' of ' + p.weeks;
    var d = document.createElement('div');
    d.className = 'ptl-pop';
    d.innerHTML = '<div class="ptl-pop-t">' + esc(p.name) + '</div>' +
      '<div class="ptl-pop-r">' + esc(p.athlete) + '</div>' +
      '<div class="ptl-pop-r">' + fmtLong(p.start) + ' – ' + fmtLong(p.end) + ' · ' + p.weeks + ' wk</div>' +
      '<div class="ptl-pop-r"><b>' + when + '</b></div>' +
      '<div class="ptl-pop-b"><button type="button" data-a="open">Open in My Programs</button><button type="button" data-a="close">Close</button></div>';
    document.body.appendChild(d);
    var x = Math.min(ev.clientX + 8, window.innerWidth - 300), y = Math.min(ev.clientY + 8, window.innerHeight - 170);
    d.style.left = x + 'px'; d.style.top = y + 'px';
    d.addEventListener('click', function (e) {
      var a = e.target.getAttribute('data-a');
      if (a === 'close') closePop();
      if (a === 'open') {
        closePop();
        var b = [].find.call(document.querySelectorAll('.nav-btn'), function (x) { return x.textContent.trim() === 'My Programs'; });
        if (typeof switchTab === 'function') switchTab('programs', b);
      }
    });
    setTimeout(function () { document.addEventListener('mousedown', outside); }, 0);
  }
  function outside(e) { var pop = document.querySelector('.ptl-pop'); if (pop && !pop.contains(e.target)) closePop(); }
  function closePop() { var pop = document.querySelector('.ptl-pop'); if (pop) pop.remove(); document.removeEventListener('mousedown', outside); }

  async function refresh() {
    ptl.loading = true; render();
    try { ptl.rows = await loadRows(); }
    catch (e) { ptl.rows = null; var b = document.querySelector('#page-timeline .ptl-body'); if (b) b.innerHTML = '<div class="ptl-empty">Could not load programs: ' + esc(e.message || e) + '</div>'; ptl.loading = false; return; }
    ptl.loading = false; render();
  }

  function buildPage() {
    if (document.getElementById('page-timeline')) return;
    var cal = document.getElementById('page-calendar');
    if (!cal || !cal.parentElement) return;
    var page = document.createElement('div');
    page.id = 'page-timeline';
    page.className = 'page';
    page.innerHTML =
      '<div class="section-header"><div class="section-title">Plan Timeline</div></div>' +
      '<div class="ptl-bar-top">' +
        '<button type="button" data-a="prev" title="Back 4 weeks">‹</button>' +
        '<button type="button" data-a="today">Today</button>' +
        '<button type="button" data-a="next" title="Forward 4 weeks">›</button>' +
        '<input type="search" placeholder="Find athlete" class="ptl-q">' +
        '<label class="ptl-tg"><input type="checkbox" class="ptl-inact"> Show inactive</label>' +
        '<button type="button" data-a="reload" title="Reload from cloud">↻</button>' +
      '</div>' +
      '<div class="ptl-body"></div>';
    cal.parentElement.insertBefore(page, cal.nextSibling);
    page.querySelector('.ptl-bar-top').addEventListener('click', function (e) {
      var a = e.target.getAttribute && e.target.getAttribute('data-a');
      if (a === 'prev') { ptl.offset -= 4; render(); }
      if (a === 'next') { ptl.offset += 4; render(); }
      if (a === 'today') { ptl.offset = -8; ptl._scrollToday = true; render(); }
      if (a === 'reload') refresh();
    });
    page.querySelector('.ptl-q').addEventListener('input', function (e) { ptl.q = e.target.value; render(); });
    page.querySelector('.ptl-inact').addEventListener('change', function (e) { ptl.showInactive = e.target.checked; render(); });
  }

  var ICON = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="3" y1="6" x2="14" y2="6"/><line x1="7" y1="12" x2="20" y2="12"/><line x1="5" y1="18" x2="16" y2="18"/></svg>';

  function open(btn) {
    buildPage();
    if (!btn) btn = document.getElementById('ptl-nav');
    if (typeof switchTab === 'function' && btn) switchTab('timeline', btn);   // hides the other pages
    showOwn(true);
    ptl._scrollToday = true;
    if (!ptl.rows) refresh(); else render();
  }
  window.openPlanTimeline = open;

  function showOwn(on) {
    var p = document.getElementById('page-timeline');
    if (!p) return;
    p.classList.toggle('page', !on);
    p.classList.toggle('active', on);
    if (!on) closePop();
  }

  // switchTab only knows its own fixed page list, so hide the timeline
  // whenever any other tab is opened.
  function wrapSwitch() {
    if (typeof window.switchTab !== 'function' || window.switchTab._ptl) return;
    var orig = window.switchTab;
    var w = function (page, btn) { var r = orig.apply(this, arguments); if (page !== 'timeline') showOwn(false); return r; };
    w._ptl = true;
    window.switchTab = w;
  }

  function addNav() {
    if (document.getElementById('ptl-nav')) return;
    var cal = [].find.call(document.querySelectorAll('.sidebar-nav .nav-btn'), function (b) { return b.textContent.trim() === 'Calendar'; });
    if (!cal) return;
    var b = document.createElement('button');
    b.className = 'nav-btn';
    b.id = 'ptl-nav';
    b.type = 'button';
    b.innerHTML = ICON + ' Plan Timeline';
    b.addEventListener('click', function () { open(b); });
    cal.parentElement.insertBefore(b, cal.nextSibling);
  }

  function addTile() {
    var grid = document.getElementById('landing-grid');
    if (!grid || document.getElementById('ptl-tile')) return;
    var cal = [].find.call(grid.children, function (c) { return /^Calendar/.test(c.textContent.trim()); });
    if (!cal) return;
    var t = cal.cloneNode(true);
    t.id = 'ptl-tile';
    t.removeAttribute('onclick');
    if (t.children[0]) t.children[0].innerHTML = ICON.replace('width="18" height="18"', 'width="22" height="22" style="color:#FF6A13"');
    if (t.children[1]) t.children[1].textContent = 'Plan Timeline';
    if (t.children[2]) t.children[2].textContent = 'Every athlete\'s program blocks on one season timeline';
    t.addEventListener('click', function () {
      if (typeof enterApp === 'function') enterApp('calendar');
      setTimeout(function () { open(); }, 50);
    });
    cal.parentElement.insertBefore(t, cal.nextSibling);
  }

  function css() {
    if (document.getElementById('ptl-css')) return;
    var s = document.createElement('style');
    s.id = 'ptl-css';
    s.textContent =
      '#page-timeline .ptl-bar-top{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:4px 0 14px}' +
      '#page-timeline .ptl-bar-top button{background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.12);color:#fff;border-radius:8px;padding:6px 12px;font:inherit;font-size:13px;cursor:pointer}' +
      '#page-timeline .ptl-bar-top button:hover{border-color:#FF6A13}' +
      '#page-timeline .ptl-q{background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.12);color:#fff;border-radius:8px;padding:6px 10px;font:inherit;font-size:13px;width:180px}' +
      '#page-timeline .ptl-tg{color:#8892AA;font-size:12.5px;display:flex;gap:6px;align-items:center;cursor:pointer}' +
      '.ptl-chips{display:flex;gap:10px;flex-wrap:wrap;margin-bottom:14px}' +
      '.ptl-chip{background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.08);border-radius:10px;padding:8px 12px;font-size:12.5px;color:#8892AA}' +
      '.ptl-chip b{color:#fff;font-size:15px;margin-right:4px}.ptl-chip.warn b{color:#F2C14E}.ptl-chip.off b{color:#E04F5F}' +
      '.ptl-scroll{overflow-x:auto;border:1px solid rgba(255,255,255,.08);border-radius:12px;background:rgba(255,255,255,.02)}' +
      '.ptl-grid{position:relative}' +
      '.ptl-head{display:flex;border-bottom:1px solid rgba(255,255,255,.08);position:sticky;top:0;background:#10131a;z-index:3}' +
      '.ptl-hl{flex:none;font-size:10.5px;letter-spacing:1px;color:#5d667c;padding:6px 12px;position:sticky;left:0;background:#10131a;z-index:4}' +
      '.ptl-mos,.ptl-wks{display:flex}' +
      '.ptl-mo{flex:none;font-size:11px;font-weight:700;color:#8892AA;padding:6px 0 6px 6px;border-left:1px solid rgba(255,255,255,.08);box-sizing:border-box}' +
      '.ptl-wk{flex:none;width:' + COL_W + 'px;text-align:center;font-size:10.5px;color:#5d667c;padding:5px 0;border-left:1px solid rgba(255,255,255,.05);box-sizing:border-box}' +
      '.ptl-wk.now{color:#FF6A13;font-weight:700}' +
      '.ptl-rows{position:relative}' +
      '.ptl-row{display:flex;border-bottom:1px solid rgba(255,255,255,.05)}' +
      '.ptl-row:hover{background:rgba(255,255,255,.02)}' +
      '.ptl-name{flex:none;padding:6px 12px;position:sticky;left:0;background:#0d1015;z-index:2;border-right:1px solid rgba(255,255,255,.08);box-sizing:border-box}' +
      '.ptl-n{font-size:13px;font-weight:600;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
      '.ptl-dim{color:#5d667c;font-weight:400;font-size:11px}' +
      '.ptl-badge{display:inline-block;margin-top:3px;font-size:10.5px;padding:1px 7px;border-radius:20px}' +
      '.ptl-badge.warn{background:#F2C14E22;color:#F2C14E}.ptl-badge.off{background:#E04F5F22;color:#E04F5F}' +
      '.ptl-lane{position:relative;flex:none;background-image:repeating-linear-gradient(90deg,rgba(255,255,255,.04) 0 1px,transparent 1px ' + COL_W + 'px)}' +
      '.ptl-bar{position:absolute;height:22px;border-radius:6px;border:1px solid;box-sizing:border-box;color:#0a0c10;font-size:11px;font-weight:700;line-height:20px;padding:0 7px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer}' +
      '.ptl-bar.past{color:#cfd5e2;font-weight:500}' +
      '.ptl-bar:hover{filter:brightness(1.15)}' +
      '.ptl-today{position:absolute;top:0;bottom:0;width:2px;background:#FF6A13;z-index:1;pointer-events:none}' +
      '.ptl-today span{position:absolute;top:-1px;left:4px;font-size:9px;font-weight:700;letter-spacing:1px;color:#FF6A13}' +
      '.ptl-empty{padding:30px;text-align:center;color:#8892AA;font-size:13px}' +
      '.ptl-legend{display:flex;gap:14px;flex-wrap:wrap;margin-top:10px;font-size:11.5px;color:#8892AA}' +
      '.ptl-legend i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:5px;vertical-align:-1px}' +
      '.ptl-pop{position:fixed;z-index:9999;width:280px;background:#161a23;border:1px solid rgba(255,255,255,.14);border-radius:12px;padding:14px;box-shadow:0 12px 30px rgba(0,0,0,.5);font-family:"DM Sans",sans-serif}' +
      '.ptl-pop-t{font-weight:700;color:#fff;font-size:14px;margin-bottom:6px}' +
      '.ptl-pop-r{font-size:12.5px;color:#8892AA;margin-bottom:3px}.ptl-pop-r b{color:#FF6A13}' +
      '.ptl-pop-b{display:flex;gap:8px;margin-top:10px}' +
      '.ptl-pop-b button{flex:1;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.12);color:#fff;border-radius:8px;padding:6px;font:inherit;font-size:12px;cursor:pointer}' +
      '.ptl-pop-b button:first-child{background:#FF6A13;border-color:#FF6A13;color:#0a0c10;font-weight:700}';
    document.head.appendChild(s);
  }

  function init() { try { css(); buildPage(); addNav(); addTile(); wrapSwitch(); } catch (e) { console.warn('plan-timeline init', e); } }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  // the sidebar/landing can be rebuilt after sign-in; re-check a few times
  [800, 2500, 6000].forEach(function (t) { setTimeout(init, t); });
})();
