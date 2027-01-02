// ═══════════════════════════════════════════════════════════════════════════
// Plan → Team Week: every athlete a row, Mon–Sun the columns, each day's session in the box (Mark, Jan 2).
// Same colors as the 14-day strip: green = logged, yellow = opened, red = not opened, no color = still to come.
// Click a box to see the session. Reads PROGRAM_ROWS (what is on their links). Prefix: tw…
// ═══════════════════════════════════════════════════════════════════════════
var TW = { off: 0, grp: 'all', show: 'work', q: '' };
var TW_SHOW = [['work', 'With work this week'], ['ending', 'Block ending, nothing next'], ['none', 'Nothing planned this week'], ['all', 'Everyone']];
function twMonday(iso) { var d = ofParse(iso); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return ofISO(d); }
// Sessions of one athlete between two dates → { iso: [{ row, wi, di, d, done, started }] }
function twSessions(name, from, to) {
  var by = {};
  ofRowsFor(name).forEach(function (row) {
    var pb = row.pb, log = row.log || {}; if (!pb || !pb.startDate || !pb.weekData) return;
    pb.weekData.forEach(function (wk, wi) { (wk.days || []).forEach(function (d, di) {
      if (!TC.dayHasWork(d)) return;
      var dt = TC.dayDate(pb, wi, di), iso = dt && ofISO(dt); if (!iso || iso < from || iso > to) return;
      (by[iso] = by[iso] || []).push({ row: row, wi: wi, di: di, d: d, done: !!(log['day:' + wi + '-' + di] || {}).done,
        started: Object.keys(log).some(function (k) { return k.indexOf(wi + '-' + di + '-') === 0 && log[k] && log[k].done && !log[k].auto; }) });
    }); });
  });
  Object.keys(by).forEach(function (iso) {   // a replaced duplicate: only the newest block counts, as on his link
    var s = by[iso].map(function (x) { return x.row.pb.startDate; }).sort().pop(); by[iso] = by[iso].filter(function (x) { return x.row.pb.startDate === s; }).slice(0, 2);
  });
  return by;
}
function twState(name, iso, list, opened) {
  var t = tvISO();
  if (list.some(function (x) { return x.done || x.started; })) return 'd';
  if (opened[iso]) return 'v';
  return iso > t ? 'f' : iso < DZ_OPEN_FROM ? 'u' : 'n';
}
function twOpened(name) {
  var o = {}; ofRowsFor(name).forEach(function (r) { Object.keys(r.log || {}).forEach(function (k) { if (k.indexOf('open:') === 0) o[k.slice(5)] = 1; }); }); return o;
}
function twParts(d) {   // the session in two lines: theme + lift
  var l = String(d.label || d.day || 'Session').replace(/^(Lift|Day)\s*\d+\s*[·:]\s*/i, '').replace(/\s*—\s*pick .*$/i, '').replace(/\s*·\s*/g, ' · ');
  var n = 0, main = typeof dnMain === 'function' ? dnMain(d) : null;
  (d.blocks || []).forEach(function (b) { if (b.blockType !== 'session-header') n += (b.exercises || []).filter(function (e) { return e && e.name; }).length; });
  return { l: l, main: main ? dnName(main.name) + (dnPct(main.load) ? ' ' + dnPct(main.load) + '%' : '') : '', n: n };
}
function twRow(name, from) {
  var to = tvAdd(from, 6), S = twSessions(name, from, to), cur = ofCurrent(name), t = tvISO(), here = null;
  Object.keys(S).sort().forEach(function (iso) { here = here || S[iso][0]; });
  var span = cur && cur.s, ending = !!(span && span.end >= t && span.end <= tvAdd(from > t ? from : t, 13) && !ofQueuedAfter(name, cur));
  return { name: name, S: S, n: Object.keys(S).length, here: here, end: here ? ofSpan(here.row).end : span && span.end, ending: ending };
}
function twRows(from) {
  return tvRoster().filter(function (n) { return (TW.grp === 'all' || tvGroupOf(n) === TW.grp) && (!TW.q || n.toLowerCase().indexOf(TW.q.toLowerCase()) >= 0); }).map(function (n) { return twRow(n, from); });
}
function twSet(k, v) { TW[k] = v; twDraw(k === 'q'); }
function twCell(name, iso, x, st) {   // one session box, also on the Profile tab
  var t = tvISO(), lbl = { d: 'logged', v: 'opened, nothing logged', n: 'not opened' + (iso === t ? ' yet' : ''), f: 'planned', u: 'nothing logged' }[st];
  var p = twParts(x.d);
  return '<button type="button" class="tw-c ' + st + '" title="' + escHtml(p.l + ' · ' + lbl) + '" aria-label="' + escHtml(name + ', ' + tvFmt(iso) + ': ' + p.l + ', ' + lbl) + '" onclick="twOpen(\'' + jsq(x.row.id) + '\',' + x.wi + ',' + x.di + ')"><b>' + escHtml(p.l) + '</b>' + (p.main ? '<span>' + escHtml(p.main) + '</span>' : '') + '<small>' + p.n + ' exercise' + (p.n === 1 ? '' : 's') + '</small></button>';
}
function twDraw(keep) {
  var el = document.getElementById('page-week'); if (!el) return;
  var t = tvISO(), from = tvAdd(twMonday(t), TW.off * 7), all = twRows(from), days = [0, 1, 2, 3, 4, 5, 6].map(function (i) { return tvAdd(from, i); });
  var cnt = { work: 0, ending: 0, none: 0, all: all.length }; all.forEach(function (r) { if (r.n) cnt.work++; else cnt.none++; if (r.ending) cnt.ending++; });
  var rows = all.filter(function (r) { return TW.show === 'all' || (TW.show === 'work' ? r.n : TW.show === 'none' ? !r.n : r.ending); });
  rows.sort(function (a, b) { return (b.n > 0) - (a.n > 0) || a.name.split(' ').pop().localeCompare(b.name.split(' ').pop()); });
  var btn = function (on, label, fn) { return '<button type="button" class="tw-b' + (on ? ' on' : '') + '" aria-pressed="' + !!on + '" onclick="' + fn + '">' + label + '</button>'; };
  var body = rows.map(function (r) {
    var op = twOpened(r.name), pb = r.here && r.here.row.pb;
    var sub = r.here ? escHtml(tvProgName(r.here.row.name, r.name)) + ' · week ' + (r.here.wi + 1) + ' of ' + pb.weekData.length : 'Nothing planned this week';
    return '<tr><th scope="row"><div class="tw-who">' + dzAvatar(r.name, 32) + '<div><button type="button" class="tw-n" onclick="tvOpen(\'' + jsq(r.name) + '\')">' + escHtml(r.name) + '</button><div class="tw-sub">' + sub + '</div>'
      + (r.ending ? '<div class="tw-end">Ends ' + escHtml(tvFmt(r.end)) + ', nothing next</div>' : '') + '</div></div></th>'
      + days.map(function (iso, i) {
        var L = r.S[iso]; if (!L) return '<td class="' + (iso === t ? 'now' : '') + '"><span class="tw-off" aria-label="Nothing planned">–</span></td>';
        var st = twState(r.name, iso, L, op);
        return '<td class="' + (iso === t ? 'now' : '') + '">' + L.map(function (x) { return twCell(r.name, iso, x, st); }).join('') + '</td>';
      }).join('') + '</tr>';
  }).join('');
  var k = function (c, l) { return '<span><i class="' + c + '"></i>' + l + '</span>'; };
  el.innerHTML = '<div class="tw-h"><div><div class="tw-t">Team Week</div><div class="tw-s">' + escHtml(tvFmt(from) + ' – ' + tvFmt(days[6])) + (TW.off === 0 ? ' · this week' : TW.off === 1 ? ' · next week' : '') + '</div></div>'
    + '<div class="tw-nav">' + btn(0, '‹', 'twSet(\'off\',' + (TW.off - 1) + ')').replace('>‹', ' aria-label="Week before">‹') + btn(TW.off === 0, 'This week', 'twSet(\'off\',0)') + btn(0, '›', 'twSet(\'off\',' + (TW.off + 1) + ')').replace('>›', ' aria-label="Week after">›') + '</div></div>'
    + '<div class="tw-f">' + [['all', 'All'], ['position', 'Position'], ['pitcher', 'Pitchers'], ['client', 'Clients']].map(function (g) { return btn(TW.grp === g[0], g[1], 'twSet(\'grp\',\'' + g[0] + '\')'); }).join('')
    + '<select aria-label="Show" onchange="twSet(\'show\',this.value)">' + TW_SHOW.map(function (s) { return '<option value="' + s[0] + '"' + (TW.show === s[0] ? ' selected' : '') + '>' + s[1] + ' (' + cnt[s[0]] + ')</option>'; }).join('') + '</select>'
    + '<input id="tw-q" type="search" placeholder="Find athlete" aria-label="Find athlete" value="' + escHtml(TW.q) + '" oninput="twSet(\'q\',this.value)"></div>'
    + (rows.length ? '<div class="tw-scroll"><table class="tw-g"><thead><tr><th>Athlete</th>' + days.map(function (iso) { return '<th class="' + (iso === t ? 'now' : '') + '">' + ofParse(iso).toLocaleDateString('en-US', { weekday: 'short' }) + ' <small>' + ofParse(iso).getDate() + '</small></th>'; }).join('') + '</tr></thead><tbody>' + body + '</tbody></table></div>'
      + '<div class="tw-k">' + k('d', 'logged') + k('v', 'opened') + k('n', 'not opened') + k('f', 'still to come') + '</div>'
      : '<div class="tw-none">' + (TW.show === 'ending' ? 'Everyone with a block ending has the next one queued ✓' : 'No athletes match.') + '</div>');
  if (keep) { var q = document.getElementById('tw-q'); if (q) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); } }
}
function twClose() { var m = document.getElementById('tw-modal'); if (m) m.remove(); }
function twOpen(rowId, wi, di) {
  var row = PROGRAM_ROWS.find(function (r) { return String(r.id) === String(rowId); }); if (!row) return; twClose();
  var wk = row.pb.weekData[wi], d = wk.days[di], log = (row.log || {})['day:' + wi + '-' + di] || {}, dt = TC.dayDate(row.pb, wi, di);
  var body = (d.blocks || []).filter(function (b) { return b.blockType !== 'session-header' && (b.exercises || []).some(function (e) { return e && e.name; }); }).map(function (b) {
    return '<div class="tw-bl">' + escHtml(b.label || b.blockType || '') + '</div>' + b.exercises.filter(function (e) { return e && e.name; }).map(function (e) {
      var rx = [e.sets && e.reps ? e.sets + '×' + e.reps : '', e.distance || '', e.type === 'speed' ? e.pct || '' : e.load || '', e.calcWeight ? e.calcWeight + ' lbs' : ''].filter(Boolean).join(' · ');
      return '<div class="tw-ex"><i>' + escHtml(e.pair || '') + '</i><span>' + escHtml(e.name) + '</span><em>' + escHtml(rx) + '</em></div>';
    }).join('');
  }).join('');
  var m = document.createElement('div'); m.id = 'tw-modal'; m.className = 'mt-modal'; m.onclick = function (e) { if (e.target === m) twClose(); };
  m.innerHTML = '<div role="dialog" aria-modal="true" aria-label="Session" class="tw-d"><div class="tw-dh"><div><b>' + escHtml(row.athlete) + '</b><div class="tw-sub">' + escHtml((dt ? tvFmt(ofISO(dt)) + ' · ' : '') + (d.label || d.day) + ' · week ' + (wi + 1) + ' of ' + row.pb.weekData.length) + (log.done ? ' · done' + (log.rpe ? ', RPE ' + escHtml(log.rpe) : '') : '') + '</div></div>'
    + '<button type="button" class="tw-b" aria-label="Close" onclick="twClose()">✕</button></div>' + body + '<div class="tw-da"><button type="button" class="ap-btn ap-btn-key" onclick="twClose();peOpenLive(\'' + jsq(row.id) + '\')">Edit his live program</button></div></div>';
  document.body.appendChild(m); m.querySelector('button').focus();
}
function twPage(on) {
  var el = document.getElementById('page-week');
  if (!el) { var c = document.getElementById('page-calendar'); if (!c) return; el = document.createElement('div'); el.id = 'page-week'; c.parentElement.insertBefore(el, c); }
  el.className = on ? 'active' : 'page'; if (!on) return;
  twDraw(); loadProgramRows().then(function () { if (currentPage === 'week') twDraw(); });
}
Hooks.on('nav:tab', function (page) { twPage(page === 'week'); }, 'team week');
document.addEventListener('keydown', function (e) { if (e.key === 'Escape') twClose(); });
(function () {
  var st = document.createElement('style'); st.textContent = `
.tw-h{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;flex-wrap:wrap;margin:6px 0 12px}
.tw-t{font-family:'Bebas Neue',sans-serif;font-size:30px;letter-spacing:.03em;color:#fff;line-height:1}
.tw-s,.tw-sub{font-size:12px;color:var(--text3);margin-top:3px}.tw-nav,.tw-f{display:flex;gap:6px;flex-wrap:wrap;align-items:center}.tw-f{margin-bottom:12px}
.tw-b,.tw-f select,.tw-f input{background:rgba(255,255,255,.05);border:1px solid var(--border2);border-radius:8px;color:var(--text);font-size:13px;padding:7px 11px;min-height:34px}
.tw-b{cursor:pointer}.tw-b:hover{background:rgba(255,255,255,.1)}.tw-b.on{background:#e8eaf0;color:#111318;border-color:#e8eaf0;font-weight:600}.tw-f select option{background:#191c23}
.tw-scroll{overflow-x:auto}.tw-g{border-collapse:separate;border-spacing:0;width:100%;min-width:820px;table-layout:fixed}
.tw-g thead th{font-size:13px;font-weight:600;color:var(--text2);text-align:left;padding:8px 6px;border-bottom:1px solid var(--border2)}.tw-g thead th small{font-size:12px;color:var(--text3);font-weight:500}
.tw-g th:first-child{width:182px;position:sticky;left:0;background:var(--bg,#0b0d11);z-index:1}.tw-g .now{background:rgba(255,255,255,.035)}.tw-g thead .now{color:#fff;box-shadow:inset 0 -2px 0 var(--mw-accent)}
.tw-g tbody th{text-align:left;font-weight:400;padding:10px 8px 10px 0;border-bottom:1px solid var(--border);vertical-align:top}.tw-g td{padding:8px 3px;border-bottom:1px solid var(--border);vertical-align:top}
.tw-who{display:flex;gap:9px;align-items:flex-start}.tw-who>div{min-width:0}.tw-n{background:none;border:0;padding:0;color:#fff;font-size:14px;font-weight:700;cursor:pointer;text-align:left;line-height:1.2}.tw-n:hover{text-decoration:underline}
.tw-end{font-size:12px;color:#fbbf24;margin-top:3px}.tw-off{display:block;color:#4b5263;padding:6px 8px}
.tw-c{display:block;width:100%;text-align:left;border:0;border-left:3px solid #4b5263;border-radius:6px;background:rgba(255,255,255,.055);padding:7px 8px;cursor:pointer;color:var(--text2);font-size:12px;line-height:1.3;margin-bottom:4px;overflow-wrap:anywhere}
.tw-c:hover{background:rgba(255,255,255,.11)}.tw-c b{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden;color:var(--text);font-weight:600}.tw-c span{display:block;margin-top:2px}.tw-c small{display:block;font-size:12px;color:var(--text3);margin-top:2px}
.tw-c.d{border-left-color:var(--mw-good)}.tw-c.v{border-left-color:#fbbf24}.tw-c.n{border-left-color:#ef4444}
.tw-k{display:flex;gap:16px;flex-wrap:wrap;font-size:12px;color:var(--text3);margin-top:12px}.tw-k span{display:inline-flex;gap:6px;align-items:center}.tw-k i{width:4px;height:14px;border-radius:2px;background:#4b5263}.tw-k .d{background:var(--mw-good)}.tw-k .v{background:#fbbf24}.tw-k .n{background:#ef4444}
.tw-none{padding:36px 0;color:var(--text3);font-size:14px}
#tw-modal{position:fixed;inset:0;background:rgba(0,0,0,.65);z-index:9998;overflow:auto;padding:30px 16px}.tw-d{background:#191c23;border:1px solid var(--border2);border-radius:14px;max-width:620px;margin:0 auto;padding:18px 20px}
.tw-dh{display:flex;justify-content:space-between;gap:10px;margin-bottom:8px}.tw-dh b{font-size:17px;color:#fff}.tw-bl{font-size:13px;font-weight:700;color:var(--text2);margin:14px 0 4px}
.tw-ex{display:flex;gap:10px;font-size:13px;padding:5px 0;border-top:1px solid var(--border)}.tw-ex i{font-style:normal;color:var(--text3);width:14px}.tw-ex span{flex:1;color:var(--text)}.tw-ex em{font-style:normal;color:var(--text2);text-align:right}.tw-da{margin-top:16px}`;
  document.head.appendChild(st);
})();
