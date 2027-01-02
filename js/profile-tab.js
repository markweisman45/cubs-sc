// ═══════════════════════════════════════════════════════════════════════════
// Athlete page → Profile: the landing tab, how he is doing NOW (Mark, Jan 2). Under the status strip: his week, his
// last sessions in his own words, his ramp. Looking back lives in Year in Review. Prefix: ptb…
// ═══════════════════════════════════════════════════════════════════════════
function ptbWeek(name) {
  var t = tvISO(), from = twMonday(t), r = twRow(name, from), op = twOpened(name), cur = ofCurrent(name), live = cur && cur.s.start <= t && cur.s.end >= t;
  var head = live ? tvProgName(cur.r.name, name) + ' · week ' + (Math.floor(sciDays(twMonday(cur.s.start), from) / 7) + 1) + ' of ' + cur.r.pb.weekData.length + ' · ends ' + tvFmt(cur.s.end)
    : cur && cur.s.start > t ? 'Next block starts ' + tvFmt(cur.s.start) : 'No program running';
  var days = [0, 1, 2, 3, 4, 5, 6].map(function (i) {
    var iso = tvAdd(from, i), L = r.S[iso];
    return '<div class="ptb-d' + (iso === t ? ' now' : '') + '"><div class="ptb-dh">' + ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i] + ' <small>' + +iso.slice(8) + '</small></div>'
      + (L ? L.map(function (x) { return twCell(name, iso, x, twState(name, iso, L, op)); }).join('') : '<span class="tw-off" aria-label="Nothing planned">–</span>') + '</div>';
  }).join('');
  return '<section class="ptb-s"><div class="ptb-h"><div><h3>This week</h3><div class="tw-sub">' + escHtml(head) + (r.ending ? '<span class="ptb-end">Nothing queued after it</span>' : '') + '</div></div>'
    + (live ? '<button type="button" class="ap-btn" onclick="peOpenLive(\'' + jsq(cur.r.id) + '\')">Edit live program</button>' : '') + '</div>'
    + '<div class="ptb-w">' + days + '</div><div class="tw-k"><span><i class="d"></i>Logged</span><span><i class="v"></i>Opened</span><span><i class="n"></i>Not opened</span><span><i></i>Still to come</span></div></section>';
}
function ptbSessions(name) {   // finished sessions, newest first
  var out = [];
  ofRowsFor(name).forEach(function (r) {
    var log = r.log || {};
    Object.keys(log).forEach(function (k) {
      var v = log[k]; if (k.indexOf('day:') !== 0 || !v || !v.done) return;
      var id = k.slice(4), m = id.split('-'), wk = r.pb && r.pb.weekData && r.pb.weekData[+m[0]], d = wk && wk.days[+m[1]], dt = r.pb && r.pb.startDate ? TC.dayDate(r.pb, +m[0], +m[1]) : null, iso = v.date || (dt && ofISO(dt)); if (!iso) return;
      var notes = Object.keys(log).filter(function (n) { return n.indexOf('n:' + id + '-') === 0 && log[n] && log[n].text; }).map(function (n) { return log[n].text; });
      if (v.note) notes.unshift(v.note);
      out.push({ iso: sciISO(iso), row: r, wi: +m[0], di: +m[1], has: !!d, l: d ? twParts(d).l : v.dayLabel || 'Session', rpe: v.rpe, min: v.min, pain: v.pain, notes: notes });
    });
  });
  return out.sort(function (a, b) { return a.iso < b.iso ? 1 : a.iso > b.iso ? -1 : b.di - a.di; });
}
function ptbRecent(name) {
  var L = ptbSessions(name).slice(0, 5);
  return '<section class="ptb-s"><div class="ptb-h"><h3>Last finished sessions</h3></div>' + (L.length ? L.map(function (x) {
    var hd = '<b>' + escHtml(x.l) + '</b>';
    return '<div class="ptb-r"><span class="ptb-dt">' + escHtml(tvFmt(x.iso)) + '</span><div>' + (x.has ? '<button type="button" onclick="twOpen(\'' + jsq(x.row.id) + '\',' + x.wi + ',' + x.di + ')">' + hd + '</button>' : hd)
      + x.notes.map(function (n) { return '<p>' + escHtml(n) + '</p>'; }).join('') + '</div><span class="ptb-x">' + (x.rpe ? 'RPE ' + escHtml(x.rpe) : 'No RPE') + (x.min ? ' · ' + escHtml(x.min) + ' min' : '') + '</span></div>';
  }).join('') : '<div class="tw-none">Nothing logged yet.</div>') + '</section>';
}
function ptbDraw() {
  var el = document.getElementById('dash-profile'); if (!el || currentPage !== 'dashboard' || currentDashTab !== 'profile' || !currentPlayer) return;
  el.innerHTML = [ptbWeek, ptbRecent, rcCardHTML].map(function (f) { try { return f(currentPlayer); } catch (e) { __errLog.caught(e, 'profile tab'); return ''; } }).join('');
}
['dash:tab', 'player:selected', 'programs:rowsLoaded', 'ramp:changed', 'data:loaded'].forEach(function (e) { Hooks.on(e, function () { setTimeout(ptbDraw, 0); }, 'profile tab'); });
Hooks.on('nav:tab', function (page) {
  // Year in Review is never where the page opens: leaving the athlete page puts it back on Profile
  if (page !== 'dashboard' && currentDashTab === 'review') psTab('profile');
  if (page === 'dashboard') setTimeout(ptbDraw, 0);
}, 'profile tab');
(function () {
  var st = document.createElement('style'); st.textContent = `
.ptb-s{margin:0 0 26px}.ptb-h{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;margin-bottom:10px}.ptb-h h3{font-size:16px;font-weight:700;color:#fff;margin:0}.ptb-end{color:#fbbf24;margin-left:10px}
.ptb-w{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));border-top:1px solid var(--border2);border-bottom:1px solid var(--border)}.ptb-d{padding:8px 3px}.ptb-d.now{background:rgba(255,255,255,.035);box-shadow:inset 0 2px 0 var(--mw-accent)}
.ptb-dh{font-size:13px;font-weight:600;color:var(--text2);padding:0 6px 7px}.ptb-dh small{font-size:12px;color:var(--text3);font-weight:500}
.ptb-r{display:grid;grid-template-columns:64px minmax(0,1fr) auto;gap:12px;padding:10px 0;border-top:1px solid var(--border);font-size:14px;color:var(--text2)}.ptb-r b{color:var(--text);font-weight:600}.ptb-r button{background:none;border:0;padding:0;font-size:14px;text-align:left;cursor:pointer}.ptb-r button:hover b{text-decoration:underline}
.ptb-r p{margin:4px 0 0;line-height:1.45}.ptb-dt,.ptb-x{font-size:13px;color:var(--text3)}
@media(max-width:800px){.ptb-w{grid-template-columns:repeat(2,minmax(0,1fr))}}`;
  document.head.appendChild(st);
  setTimeout(ptbDraw, 0);
})();
