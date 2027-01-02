// ═══════════════════════════════════════════════════════════════════════════
// Status strip on top of every athlete page: availability, today, testing, body weight, rehab (Mark, Jan 2).
// Each box opens its detail. Color only when something needs him. Prefix: ps…
// ═══════════════════════════════════════════════════════════════════════════
var PS = { bw: false };
function psAgo(iso) { var d = sciDays(iso, tvISO()); return d <= 0 ? 'today' : d === 1 ? 'yesterday' : d < 60 ? d + ' days ago' : Math.round(d / 30.4) + ' months ago'; }
function psCheckin(name) {   // his check-in on the link today
  var c = ofCurrent(name), t = tvISO(), log = c && c.r.log || {}, out = null;
  Object.keys(log).forEach(function (k) { var v = log[k]; if (k.indexOf('ready:') === 0 && v && !v.skipped && v.date === t) out = v; }); return out;
}
function psBoxes(name) {
  var B = [], pain = tvPain(name), rt = rtpActive(name), rdy = psCheckin(name), s = tdSession(name);
  // 1. Availability
  if (rt) B.push({ k: 'Availability', v: 'In rehab', s: rt.protocol.injury || '', c: 'amber', go: 'rdOpen(\'' + jsq(name) + '\')' });
  else if (pain) B.push({ k: 'Availability', v: 'Pain reported', s: pain.txt + (pain.level ? ' ' + pain.level + '/10' : '') + ', ' + tvFmt(pain.date), c: 'red', go: 'enterApp(\'inbox\')' });
  else B.push({ k: 'Availability', v: 'Available', s: rdy ? 'Checked in ' + ({ green: 'green', yellow: 'yellow', red: 'red' }[rdy.level] || '') + ' today' : 'No pain in 14 days', c: rdy && rdy.level === 'red' ? 'red' : rdy && rdy.level === 'yellow' ? 'amber' : 'green', go: 'enterApp(\'team\')' });
  // 2. Today
  var c = ofCurrent(name), t = tvISO(), live = c && c.s.start <= t && c.s.end >= t, op = twOpened(name)[t];
  B.push(s ? { k: 'Today', v: s.label.replace(/^(Lift|Day)\s*\d+\s*[·:]\s*/i, ''), s: s.done ? 'Done' : s.started ? 'In progress' : op ? 'Opened, nothing logged' : 'Not opened yet', c: s.done || s.started ? 'green' : op ? 'amber' : '', go: 'psWeek(\'' + jsq(name) + '\')' }
    : { k: 'Today', v: live ? 'Off day' : c && c.s.start > t ? 'Next block ' + tvFmt(c.s.start) : 'No program', s: live ? tvProgName(c.r.name, name) : '', c: '', go: live ? 'psWeek(\'' + jsq(name) + '\')' : 'planOpen(\'programs\')' });
  // 3. Testing: latest jump against his norm, judged by his noise band
  var j = tvJump(name), jgo = 'psTab(\'jumps\')';
  if (!j) B.push({ k: 'Jump testing', v: 'None on file', s: '', c: '', go: jgo });
  else {
    var real = j.vsNorm != null && j.band != null && Math.abs(j.vsNorm) > j.band, old = sciDays(j.date, t) > 28;
    B.push({ k: 'Jump testing', v: j.v.toFixed(1) + ' cm', s: (j.vsNorm == null ? '' : real ? (j.vsNorm > 0 ? 'Up ' : 'Down ') + Math.abs(j.vsNorm).toFixed(1) + '% vs his norm, ' : 'In his normal range, ') + psAgo(j.date), c: real && !old ? (j.vsNorm > 0 ? 'green' : 'red') : '', go: jgo });
  }
  // 4. Body weight
  var b = bwState(name);
  B.push(!b ? { k: 'Body weight', v: 'None on file', s: '', c: '' } : { k: 'Body weight', v: b.last.v.toFixed(1) + ' lb', s: (b.fast ? 'Check the scale' : b.ch == null ? 'No trend yet' : Math.abs(b.ch) > b.band ? (b.ch > 0 ? 'Up ' : 'Down ') + Math.abs(b.ch).toFixed(1) + ' lb' : 'Steady') + ', ' + psAgo(b.last.d), c: (b.fast || b.real) && b.age <= 28 ? 'amber' : '', go: 'psBw()', bw: 1 });
  // 5. Rehab
  if (rt) { var p = rt.protocol, n = rdNext(p), is = rdIssues(p); B.push({ k: 'Rehab', v: 'Phase ' + (rt.idx + 1) + ' of ' + p.phases.length + (p.expReturn ? ', back ' + tvFmt(p.expReturn) : ''), s: is.length ? is[0].text : n ? 'Next: ' + n.what + ', ' + tvFmt(n.date) : 'On track', c: is.some(function (i) { return i.lvl === 'red'; }) ? 'red' : is.length ? 'amber' : 'green', go: 'rdOpen(\'' + jsq(name) + '\')' }); }
  else B.push({ k: 'Rehab', v: 'None active', s: '', c: '', go: 'planTool(\'rtp\')' });
  return B;
}
function psTab(tab) { var b = document.querySelector('#dashTabs .tab-btn[onclick*="\'' + tab + '\'"]'); if (b) switchDashTab(tab, b); }
function psWeek(name) { TW.q = name; TW.off = 0; TW.grp = 'all'; TW.show = 'all'; planOpen('week'); }
function psBw() { PS.bw = !PS.bw; psDraw(); }
function psDraw() {
  var pg = document.getElementById('page-dashboard'); if (!pg || typeof currentPage === 'undefined' || currentPage !== 'dashboard' || !currentPlayer) return;
  var el = document.getElementById('ps-strip'); if (!el) { el = document.createElement('div'); el.id = 'ps-strip'; pg.insertBefore(el, pg.firstChild); }
  var h; try { h = psBoxes(currentPlayer).map(function (b) {
    var tag = b.go ? 'button type="button"' + (b.bw ? ' aria-expanded="' + PS.bw + '"' : '') + ' onclick="' + b.go + '"' : 'div';
    return '<' + tag + ' class="ps-b"><span class="ps-k">' + (b.c ? '<i class="' + b.c + '"></i>' : '') + b.k + '</span><b>' + escHtml(b.v) + '</b><small' + (b.c === 'red' || b.c === 'amber' ? ' class="' + b.c + '"' : '') + '>' + escHtml(b.s) + '</small></' + (b.go ? 'button' : 'div') + '>';
  }).join(''); } catch (e) { __errLog.caught(e, 'profile strip'); el.innerHTML = ''; return; }
  var bw = PS.bw ? bwState(currentPlayer) : null;
  el.innerHTML = '<div class="ps-row">' + h + '</div>' + (bw ? '<section class="ps-bw" aria-label="Body weight"><div class="ps-bt"><b>Body weight, last 12 months</b><span>' + escHtml(bwSay(bw)) + '</span></div>' + bwChart(bw) + '<div class="ps-note">Dots are weigh-ins, the line is his trend, the shaded band is his usual range.</div></section>' : '');
}
['nav:tab', 'player:selected', 'data:loaded', 'programs:rowsLoaded'].forEach(function (e) { Hooks.on(e, function () { setTimeout(psDraw, 0); }, 'profile strip'); });
(function () {
  if (typeof jpLoad === 'function') { var _j = jpLoad; jpLoad = async function () { var r = await _j.apply(this, arguments); psDraw(); return r; }; }
  var st = document.createElement('style'); st.textContent = `
#ps-strip{margin:0 0 20px}.ps-row{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:0;border-top:1px solid var(--border);border-bottom:1px solid var(--border)}
.ps-b{display:flex;flex-direction:column;justify-content:flex-start;text-align:left;background:none;border:0;border-left:1px solid var(--border);padding:12px 14px;color:var(--text);font-size:14px;min-width:0}.ps-b:first-child{border-left:0;padding-left:2px}button.ps-b{cursor:pointer}button.ps-b:hover{background:rgba(255,255,255,.04)}
.ps-k{display:flex;align-items:center;gap:6px;font-size:12px;color:var(--text3)}.ps-k i{width:8px;height:8px;border-radius:50%}.ps-k .green{background:var(--mw-good)}.ps-k .amber{background:#fbbf24}.ps-k .red{background:#ef4444}
.ps-b b{display:block;font-size:16px;font-weight:700;color:#fff;line-height:1.25;margin:4px 0 2px;overflow-wrap:anywhere}.ps-b small{display:block;font-size:12px;color:var(--text2);line-height:1.35}.ps-b small.red{color:#f87171}.ps-b small.amber{color:#fbbf24}
.ps-bw{padding:16px 2px 4px}.ps-bt{display:flex;gap:6px 14px;flex-wrap:wrap;align-items:baseline;margin-bottom:8px;font-size:14px;color:var(--text2)}.ps-bt b{color:#fff}.ps-svg{width:100%;height:auto;display:block}.ps-svg text{fill:#949cae;font-size:12px;font-family:'DM Sans',sans-serif}.ps-note,.ps-none{font-size:12px;color:var(--text3);margin-top:6px}
#rd-card{border:1px solid var(--border2);border-radius:12px;padding:16px;margin-bottom:18px}.rd-top{display:flex;gap:24px;flex-wrap:wrap;margin-bottom:16px}.rd-l,.rd-top label{font-size:12px;color:var(--text3)}.rd-l{margin-bottom:5px}.rd-top label input{display:block;margin-top:5px}
#rd-card input[type=date],#rd-card input[type=text]{background:rgba(255,255,255,.05);border:1px solid var(--border2);border-radius:8px;color:var(--text);font-size:13px;padding:7px 10px;min-height:34px;color-scheme:dark}
.rd-m{display:flex;gap:10px;align-items:center;padding:8px 0;border-top:1px solid var(--border);font-size:14px}.rd-m label{flex:1;display:flex;gap:9px;align-items:center;cursor:pointer}.rd-m em{font-style:normal;font-size:13px;color:var(--text2)}.rd-m em.late{color:#f87171}.rd-m.done span{text-decoration:line-through;color:var(--text3)}.rd-x{background:none;border:0;color:var(--text3);cursor:pointer;padding:4px 6px}
.rd-add{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}.rd-add input[type=text]{flex:1;min-width:180px}
@media(max-width:900px){.ps-row{grid-template-columns:repeat(2,1fr)}.ps-b:nth-child(odd){border-left:0}}`;
  document.head.appendChild(st);
})();
