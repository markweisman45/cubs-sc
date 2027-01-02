// ═══════════════════════════════════════════════════════════════════════════
// ☀️ Today — the landing screen (Dec 2026, director review).
// One page that answers: who needs me, what's going out, what's late, and can I trust the numbers.
// Every line has its action right there (Sent to AT, Reply, Nudge, Next block, Approve goals…).
// Reads only what other pages already build: tvRow (Team), inboxItems (Inbox), dpPending (Daily Play),
// dtRmDue / dtJumpNewest (data-trust.js), coach_health() RPC (supabase/backups-health.sql).
// ═══════════════════════════════════════════════════════════════════════════
var TD = { health: null, healthAt: 0, errs: null, loading: false, fetched: false };

function tdISO(d) { return typeof isoDate === 'function' ? isoDate(d || new Date()) : tvISO(d); }
function tdBtn(label, onclick, col, title) {
  // One button style; the main move on a line (next block, approve goals) gets the brand outline
  var key = col === '#f59e0b', quiet = label === 'Open';
  return '<button class="ap-btn' + (key ? ' ap-btn-key' : quiet ? ' ap-btn-quiet' : '') + '" onclick="' + onclick + '"' + (title ? ' title="' + escHtml(title) + '"' : '') + '>' + label + '</button>';
}
function tdLine(col, who, what, sub, btns) {
  // An athlete's line leads with him (photo, name, last 14 days); a system line leads with its status dot
  var dot = '<span class="td-dot" style="background:' + col + ';"></span>';
  return '<div class="td-line"><div class="td-body">' + (who && typeof dzAvatar === 'function' ? '<span class="tv-av">' + dzAvatar(who, 38) + '<span class="tv-dot" style="background:' + col + ';border-color:#191c24;"></span></span>' : dot) + '<div>'
    + (who ? '<div class="td-who"><b>' + escHtml(who) + '</b> ' + (typeof dzStrip === 'function' ? dzStrip(who) : '') + '</div>' : '') + '<div class="td-what">' + what + '</div>'
    + (sub ? '<div class="td-sub">' + sub + '</div>' : '') + '</div></div>'
    + '<div class="td-acts">' + (btns || []).join('') + '</div></div>';
}
// kind: 'focus' = a filled panel (only while something needs him), 'quiet' = one calm line
function tdCard(title, sub, body, empty, kind) {
  return '<div class="card' + (kind ? ' td-' + kind : '') + '">'
    + '<div class="td-h"><div>' + title + '</div>' + (sub ? '<div>' + sub + '</div>' : '') + '</div>'
    + (body || '<div style="padding:10px 0 2px;font-size:12px;color:var(--text3);">' + (empty || 'Nothing here ✓') + '</div>') + '</div>';
}
// His session today: scheduled / finished / started (any set checked) on the current program
function tdSession(name) {
  var st = typeof ofStats === 'function' ? ofStats(name) : null; if (!st || !st.row || !st.row.pb) return null;
  var pb = st.row.pb, log = st.row.log || {}, t = tdISO(), out = null;
  (pb.weekData || []).forEach(function (wk, wi) {
    (wk.days || []).forEach(function (d, di) {
      if (out || !TC.dayHasWork(d)) return;
      var dt = TC.dayDate(pb, wi, di); if (!dt || tdISO(dt) !== t) return;
      var done = !!(log['day:' + wi + '-' + di] || {}).done;
      var started = Object.keys(log).some(function (k) { return k.indexOf(wi + '-' + di + '-') === 0 && log[k] && log[k].done && !log[k].auto; });
      out = { label: d.label || d.day || 'Session', done: done, started: started };
    });
  });
  return out;
}
async function tdLoadHealth() {
  var db = typeof getSupaClient === 'function' ? getSupaClient() : null; if (!db) return;
  try { var r = await db.rpc('coach_health'); if (!r.error) TD.health = r.data; } catch (e) { __errLog.caught(e, 'today · health'); }
  try {
    var since = new Date(Date.now() - 7 * 864e5).toISOString();
    var c = await db.from('client_errors').select('created_at', { count: 'exact', head: true }).gte('created_at', since);
    if (!c.error) TD.errs = c.count || 0;
  } catch (e) {}
  TD.healthAt = Date.now();
}
function tdAgoH(iso) { if (!iso) return null; return (Date.now() - Date.parse(iso)) / 36e5; }
function tdWhen(iso) { if (!iso) return '—'; return new Date(iso).toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }); }

function renderToday() {
  var el = document.getElementById('page-today'); if (!el) return;
  if (!TD.fetched && !TD.loading) {
    TD.loading = true;
    Promise.all([
      typeof loadProgramRows === 'function' ? loadProgramRows().catch(function () {}) : null,
      typeof JP !== 'undefined' && !JP.rows && typeof jpLoad === 'function' ? jpLoad().catch(function () {}) : null,
      tdLoadHealth()
    ]).then(function () { TD.loading = false; TD.fetched = true; if (currentPage === 'today') renderToday(); });
  }
  var off = typeof isOffseason === 'function' ? isOffseason() : true;
  var roster = typeof tvRoster === 'function' ? tvRoster() : [];
  var rows = roster.map(function (n) { try { return tvRow(n); } catch (e) { __errLog.caught(e, 'today · ' + n); return null; } }).filter(Boolean);
  var items = typeof inboxItems === 'function' ? inboxItems() : [];
  var done = typeof INBOX_DONE !== 'undefined' ? INBOX_DONE : {};
  var open = items.filter(function (i) { return !done[i.id]; });
  var shown = {};   // inbox ids already on this page

  // ── 1. Needs you now ───────────────────────────────────────────────────────
  var now = [];
  open.filter(function (i) { return i.type === 'msg' || i.type === 'pain' || i.type === 'ready'; }).forEach(function (i) {
    shown[i.id] = 1;
    var col = i.type === 'msg' && !/hurts/.test(i.title) ? '#a5b4fc' : '#ef4444';
    var b = [];
    if (i.type === 'pain' && typeof phButton === 'function') b.push(phButton(i).replace('phSend(', 'tdAfter(phSend(').replace(/\)"/, '))"'));
    if (i.rowId) b.push(tdBtn('Reply', 'tdAfter(inboxReply(\'' + jsq(i.id) + '\'))', '#a5b4fc'));
    b.push(tdBtn('✓ Done', 'inboxToggleDone(\'' + jsq(i.id) + '\');renderToday()', '#22c55e'));
    now.push(tdLine(col, i.athlete, escHtml(i.title), escHtml(i.detail) + (i.date ? ' · ' + escHtml(typeof fmtDate === 'function' ? fmtDate(i.date) : i.date) : ''), b));
  });
  rows.filter(function (r) { return r.lvl === 'red' && !(r.pain && !r.pain.seen); }).forEach(function (r) {
    if (now.some(function (h) { return h.indexOf('>' + escHtml(r.name) + '<') >= 0; })) return;
    now.push(tdLine('#ef4444', r.name, escHtml(r.why[0] || 'Red'), escHtml(r.why.slice(1).join(' · ')), [tdBtn('Open', 'tvOpen(\'' + jsq(r.name) + '\')')]));
  });

  // Rehab: overdue follow-ups and passed return dates now, delays and missing dates this week (js/rtp-dates.js)
  var rehabWk = [];
  rdActive().forEach(function (a) {
    var is = rdIssues(a.p); if (!is.length) return;
    var red = is.some(function (i) { return i.lvl === 'red'; });
    (red ? now : rehabWk).push(tdLine(red ? '#ef4444' : '#f59e0b', a.name, 'Rehab: ' + escHtml(is[0].text), escHtml([a.p.injury, a.phase.name].concat(is.slice(1).map(function (i) { return i.text; })).filter(Boolean).join(' · ')), [tdBtn('Open rehab', 'rdOpen(\'' + jsq(a.name) + '\')')]));
  });

  // ── 2. This week (amber) ───────────────────────────────────────────────────
  var week = rows.filter(function (r) { return r.lvl === 'amber'; }).map(function (r) {
    var b = [];
    if (r.never || r.notLogging) b.push(tdBtn('📲 Nudge', 'tvNudge(\'' + jsq(r.name) + '\')', '#22c55e', 'Text him a reminder with his link'));
    if ((r.ending || r.ended) && !(r.st && r.st.queued) && typeof ofNextBlock === 'function') b.push(tdBtn('⏭ Next block', 'ofNextBlock(\'' + jsq(r.name) + '\')', '#f59e0b'));
    b.push(tdBtn('Open', 'tvOpen(\'' + jsq(r.name) + '\')'));
    return tdLine('#f59e0b', r.name, escHtml(r.why.filter(function (w) { return !/^Pain/.test(w); })[0] || r.why[0] || ''), escHtml(r.why.slice(1).join(' · ')), b);
  });
  week = week.concat(rehabWk);
  var watchN = rows.filter(function (r) { return r.lvl === 'watch'; }).length;
  open.filter(function (i) { return i.type === 'missed'; }).forEach(function (i) { shown[i.id] = 1; });

  // ── 3. Going out ───────────────────────────────────────────────────────────
  var out = [];
  var dpN = typeof dpPending === 'function' ? dpPending() : 0;
  if (typeof dpOpen === 'function') out.push(tdLine(dpN ? '#f59e0b' : '#22c55e', '', dpN ? '🎬 <b style="color:#fff;">' + dpN + '</b> Daily Play goal' + (dpN > 1 ? 's' : '') + ' waiting for your OK' : '🎬 Daily Play goals approved for today and tomorrow',
    'Only approved goals reach his link; the clip shows either way.', [tdBtn(dpN ? 'Approve goals' : 'Open Daily Play', 'dpOpen()', dpN ? '#f59e0b' : '')]));
  var t = tdISO(), in7 = tvAdd(t, 7);
  (typeof PROGRAM_ROWS !== 'undefined' ? PROGRAM_ROWS : []).forEach(function (r) {
    var s = typeof ofSpan === 'function' ? ofSpan(r) : null; if (!s || s.start <= t || s.start > in7) return;
    out.push(tdLine('#60a5fa', r.athlete, 'new block starts ' + escHtml(tvFmt(s.start)), escHtml(tvProgName(r.name, r.athlete)) + ' · ' + s.weeks + ' wk · it opens on his link that day', [tdBtn('📊 Look', 'brOpen(\'' + jsq(r.id) + '\')')]));
  });
  open.filter(function (i) { return i.type === 'block'; }).forEach(function (i) {
    shown[i.id] = 1;
    if (rows.some(function (r) { return r.name === i.athlete && r.lvl === 'amber' && r.ending; })) return;   // already under This week
    out.push(tdLine('#f59e0b', i.athlete, escHtml(i.title), escHtml(i.detail), [tdBtn('⏭ Next block', 'ofNextBlock(\'' + jsq(i.athlete) + '\')', '#f59e0b'), tdBtn('✓ Done', 'inboxToggleDone(\'' + jsq(i.id) + '\');renderToday()', '#22c55e')]));
  });

  // ── 4. Training today ──────────────────────────────────────────────────────
  var sched = [], opened = 0, liveN = 0, startOfDay = new Date(); startOfDay.setHours(0, 0, 0, 0);
  rows.forEach(function (r) {
    if (r.live) liveN++;
    var o = typeof tvOpened === 'function' ? tvOpened(r.name) : 0; if (o >= startOfDay.getTime()) opened++;
    var s = tdSession(r.name); if (s) sched.push({ r: r, s: s, o: o >= startOfDay.getTime(), any: typeof dzDays === 'function' && dzDays(r.name).pop().s === 'd' });
  });
  var chips = sched.map(function (x) {
    var col = x.s.done || x.s.started || x.any ? '#4ade80' : x.o ? '#fbbf24' : '#f87171';   // same rule as the 14-day strip
    var st = x.s.done ? '✓ done' : x.s.started ? 'in progress' : x.any ? 'logged' : x.o ? '👀 opened' : 'not opened';
    return '<button onclick="tvOpen(\'' + jsq(x.r.name) + '\')" title="' + escHtml(x.s.label) + '" style="padding:6px 10px;border-radius:8px;cursor:pointer;background:var(--bg3);border:1px solid var(--border2);border-left:3px solid ' + col + ';text-align:left;">'
      + '<div style="font-size:12px;font-weight:700;color:#fff;">' + escHtml(x.r.name.split(' ').slice(-1)[0]) + '</div><div style="font-size:10.5px;color:' + col + ';">' + st + '</div></button>';
  }).join('');
  var doneN = sched.filter(function (x) { return x.s.done; }).length;

  // ── 5. Can I trust the numbers? ────────────────────────────────────────────
  var trust = [];
  var newest = typeof dtJumpNewest === 'function' ? dtJumpNewest() : null, jAge = newest && typeof dtDays === 'function' ? dtDays(newest) : null;
  trust.push(tdLine(newest && jAge <= 7 ? '#22c55e' : '#eab308', '', newest ? 'Newest jump test on file: <b style="color:#fff;">' + escHtml(dtFmt(newest)) + '</b> (' + (jAge <= 0 ? 'today' : jAge + ' days ago') + ')' : 'No jump tests loaded yet',
    newest && jAge > 7 ? 'If you tested since then, run the VALD bookmark (Testing → Jumps) — CMJ vs norm and Spring Readiness use the latest synced test.' : 'CMJ columns use this data.', []));
  var partial = rows.filter(function (r) { return r.partial; }), nrN = partial.reduce(function (a, r) { return a + r.noRpe[0]; }, 0);
  trust.push(tdLine(partial.length ? '#eab308' : '#22c55e', '', partial.length ? '<b style="color:#fff;">' + nrN + '</b> session' + (nrN === 1 ? '' : 's') + ' this week finished without RPE × minutes' : 'Every finished session in the last 2 weeks has RPE × minutes',
    partial.length ? 'Session load is low for ' + escHtml(partial.map(function (r) { return r.name.split(' ').slice(-1)[0]; }).join(', ')) + ' (marked “partial” on Team, % change hidden). Usually auto-logged days — he can still add RPE on his link.' : '', []));
  var due = typeof dtRmDue === 'function' ? dtRmDue() : [];
  trust.push(tdLine(due.length ? '#eab308' : '#22c55e', '', due.length ? '<b style="color:#fff;">' + due.length + '</b> athlete' + (due.length > 1 ? 's' : '') + ' on a program with a 1RM 12+ weeks old' : '1RMs on file are under 12 weeks old',
    due.length ? escHtml(due.map(function (d) { return d.athlete.split(' ').slice(-1)[0] + ' (' + d.lifts.slice(0, 2).join(', ') + (d.lifts.length > 2 ? ' +' + (d.lifts.length - 2) : '') + ')'; }).join(' · ')) + ' — % loads hang off these. Retest or save a new one.' : 'Dates are kept from Dec 16, 2026 on — 1RMs already on file show “on file since” that day.', []));

  // ── 6. System ──────────────────────────────────────────────────────────────
  var H = TD.health, sys = '';
  if (H) {
    var a = H.autolog || {}, ah = tdAgoH(a.at), b = H.backup || {}, bh = tdAgoH(b.at);
    var aOK = a.status === 'succeeded' && ah != null && ah < 26, bOK = bh != null && bh < 24 * 8;
    sys = tdLine(aOK ? '#22c55e' : '#ef4444', '', 'Nightly auto-log ' + (aOK ? 'ran ✓' : a.status && a.status !== 'succeeded' ? '<b style="color:#f87171;">failed</b>' : '<b style="color:#f87171;">hasn\'t run in ' + Math.round(ah || 0) + ' h</b>'), 'Last run ' + escHtml(tdWhen(a.at)) + (aOK ? '' : ' — tell Claude; started-but-unfinished sessions aren\'t being logged.'), [])
      + tdLine(bOK ? '#22c55e' : '#ef4444', '', 'Weekly cloud backup ' + (bOK ? 'ok ✓' : '<b style="color:#f87171;">overdue</b>'), 'Last copy ' + escHtml(tdWhen(b.at)) + ' · ' + (b.n || 0) + ' kept (Sundays, newest 6) · database ' + (H.db_mb || '?') + ' MB of 500', [])
      + tdLine(TD.errs ? '#eab308' : '#22c55e', '', TD.errs ? '<b style="color:#fff;">' + TD.errs + '</b> app error' + (TD.errs > 1 ? 's' : '') + ' in 7 days' : 'No app errors in 7 days', TD.errs ? 'Details in Data Check → App errors.' : '', TD.errs && typeof dcOpen === 'function' ? [tdBtn('Data Check', 'dcOpen()')] : []);
  }

  var restInbox = open.filter(function (i) { return !shown[i.id]; });
  var byType = {}; restInbox.forEach(function (i) { byType[i.type] = (byType[i.type] || 0) + 1; });
  var tName = { note: 'notes', reps: 'missed reps', strength: '1RM checks', speed: 'speed', test: 'home tests', ramp: 'ramp', missed: 'missed sessions' };
  var dateTxt = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  el.innerHTML = '<div style="max-width:980px;">'
    + '<div style="display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:10px;margin-bottom:14px;">'
    + '<div><div style="font-family:\'Bebas Neue\',sans-serif;font-size:30px;letter-spacing:.03em;color:#fff;line-height:1;">Today</div>'
    + '<div style="font-size:12px;color:var(--text3);margin-top:4px;">' + dateTxt + ' · ' + (off ? '🌙 Off-season' : '⚾ In-season') + (TD.loading ? ' · loading…' : '')
    + ' · ' + liveN + ' on a program · <b style="color:#4ade80;">' + opened + '</b> opened their link today</div></div>'
    + '<div style="display:flex;gap:6px;">' + tdBtn('Team table', 'enterApp(\'team\')') + tdBtn('Inbox' + (open.length ? ' · ' + open.length : ''), 'enterApp(\'inbox\')', '#a5b4fc') + '</div></div>'
    + tdCard('Needs you now', now.length ? now.length + ' item' + (now.length > 1 ? 's' : '') : '', now.join(''), 'Nobody needs you right now ✓ — no open pain, messages or red check-ins.', now.length ? 'focus' : 'quiet')
    + tdCard('This week', (week.length ? week.length + ' athlete' + (week.length > 1 ? 's' : '') : '') + (watchN ? (week.length ? ' · ' : '') + watchN + ' to watch on Team' : ''), week.join('') + (week.length && typeof dzKey === 'function' ? '<div style="padding-top:12px;border-top:1px solid var(--border);">' + dzKey() + '</div>' : ''), 'Everyone is logging and has a block lined up ✓', week.length ? 'focus' : '')
    + tdCard('Going out', '', out.join(''))
    + tdCard('Training today', sched.length ? doneN + ' of ' + sched.length + ' done' : '', chips ? '<div style="display:flex;gap:6px;flex-wrap:wrap;padding-top:10px;">' + chips + '</div>' : '', 'No sessions scheduled today.')
    + (restInbox.length ? tdCard('Also in the Inbox', restInbox.length + ' open', '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;padding-top:10px;"><div style="font-size:12px;color:var(--text2);">'
        + Object.keys(byType).map(function (k) { return byType[k] + ' ' + (tName[k] || k); }).join(' · ') + '</div>' + tdBtn('Open Inbox', 'enterApp(\'inbox\')', '#a5b4fc') + '</div>') : '')
    + tdCard('Can I trust the numbers?', '', trust.join(''))
    + tdCard('System', '', sys || '<div style="padding:10px 0 2px;font-size:12px;color:var(--text3);">' + (TD.loading ? 'Checking…' : 'Sign in to see the nightly job and backups.') + '</div>')
    + '</div>';
}
function tdAfter(p) { Promise.resolve(p).then(function () { setTimeout(renderToday, 150); }); }

// ── Page + sidebar ───────────────────────────────────────────────────────────
(function () {
  if (typeof document === 'undefined') return;
  function setup() {
    var nav = document.querySelector('.sidebar-nav'); if (!nav || document.getElementById('nav-today')) return;
    // page
    var team = document.getElementById('page-team');
    if (team && !document.getElementById('page-today')) { var pg = document.createElement('div'); pg.id = 'page-today'; pg.className = 'page'; pg.style.padding = '4px 2px 30px'; team.parentNode.insertBefore(pg, team); }
    // ☀️ Today first under "Today"
    var teamBtn = nav.querySelector('.nav-btn[onclick*="\'team\'"]');
    var b = document.createElement('button'); b.className = 'nav-btn'; b.id = 'nav-today'; b.setAttribute('data-ico', 'sun');
    b.setAttribute('onclick', "switchTab('today', this)"); b.title = 'Who needs you, what\'s going out, what\'s late — one screen';
    b.innerHTML = 'Today<span id="td-badge" style="display:none;margin-left:auto;background:#ef4444;color:#fff;border-radius:9px;padding:0 6px;font-size:10px;font-weight:800;"></span>';
    if (teamBtn) teamBtn.parentNode.insertBefore(b, teamBtn);
    // Simpler sidebar: Today · Athletes · Programs · More (tucked away, not removed)
    var labels = nav.querySelectorAll('.mw-nav-label');
    labels.forEach(function (l) {
      if (l.textContent === 'Athlete') l.textContent = 'Athletes';
      if (l.textContent === 'Plan') l.textContent = 'Programs';
    });
    var spring = nav.querySelector('.nav-btn[onclick*="\'spring\'"]'), prof = nav.querySelector('.nav-btn[onclick*="\'dashboard\'"]');
    if (spring && prof) prof.parentNode.insertBefore(spring, prof.nextSibling);
    labels.forEach(function (l) { if (l.textContent === 'Team' || l.textContent === 'Data') l.remove(); });
    var more = document.createElement('details'); more.id = 'nav-more'; more.className = 'mw-nav-more';
    more.innerHTML = '<summary class="mw-nav-label" style="cursor:pointer;list-style:none;">More ▸</summary>';
    nav.appendChild(more);
    [nav.querySelector('.nav-btn[onclick*="\'import\'"]'), nav.querySelector('.nav-btn[onclick*="sciOpenMethods"]'), nav.querySelector('.nav-btn[onclick*="refOpen"]')].forEach(function (x) { if (x) more.appendChild(x); });
    tdTuck();
  }
  // Data Check adds its button later — tuck it under More too
  function tdTuck() { var dc = document.getElementById('dc-nav'), more = document.getElementById('nav-more'); if (dc && more && dc.parentNode !== more) more.insertBefore(dc, more.children[1] || null); }
  window.tdTuck = tdTuck;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setup); else setup();
  var nav0 = document.querySelector('.sidebar-nav');
  if (nav0 && window.MutationObserver) new MutationObserver(function () { if (document.getElementById('dc-nav') && document.getElementById('dc-nav').parentNode === document.querySelector('.sidebar-nav')) tdTuck(); }).observe(nav0, { childList: true });
  Hooks.on('nav:tab', function (page) {
    var pg = document.getElementById('page-today'); if (!pg) return;
    pg.classList.toggle('page', page !== 'today'); pg.classList.toggle('active', page === 'today');
    if (page === 'today') renderToday();
  }, 'today · page');
  Hooks.on('data:loaded', function () { if (typeof currentPage !== 'undefined' && currentPage === 'today') renderToday(); }, 'today · cloud data');
  Hooks.on('programs:rowsLoaded', function () { tdBadge(); if (typeof currentPage !== 'undefined' && currentPage === 'today' && TD.fetched) renderToday(); }, 'today · rows');
})();
// Red badge on ☀️ Today = items in "Needs you now"
function tdBadge() {
  var b = document.getElementById('td-badge'); if (!b || typeof inboxItems !== 'function') return;
  var done = typeof INBOX_DONE !== 'undefined' ? INBOX_DONE : {};
  var n = inboxItems().filter(function (i) { return !done[i.id] && (i.type === 'msg' || i.type === 'pain' || i.type === 'ready'); }).length;
  b.textContent = n || ''; b.style.display = n ? '' : 'none';
}
