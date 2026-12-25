// Baseball ramp chart, coach side: the card on the Athlete Profile and the printable one-pager.
// Drawing itself is js/ramp-chart.js (shared with the athlete's page).
// ── Coach: Athlete Profile card + one-pager ─────────────────────────────────
function rcLift(name) {
  var out = {};
  if (typeof PROGRAM_ROWS === 'undefined' || typeof mrWeekSpeed !== 'function') return out;
  PROGRAM_ROWS.forEach(function (r) {
    var pb = r.pb; if (r.athlete !== name || !pb || !pb.startDate || !pb.weekData) return; var ws = rsMonday(pb.startDate);
    pb.weekData.forEach(function (w, i) { var t = 0; try { t = Math.round(mrWeekSpeed(w).total); } catch (e) {} if (t) out[rsAddDays(ws, i * 7)] = t; });
  });
  return out;
}
function rcCoach(name) {
  var R = typeof rampData === 'function' ? rampData() : null, a = R && R.athletes && R.athletes[name]; if (!a || typeof rampDays !== 'function') return null;
  var W = rcWeeks(rampDays(name), rcLift(name)); return W.length ? { a: a, W: W, start: typeof rampStartText === 'function' ? rampStartText(name) : '' } : null;
}
function rcCardHTML(name) {
  var C = rcCoach(name); if (!C) return '';
  return '<section class="card rc-card" style="margin-bottom:16px;"><div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:12px;"><div><div style="font-size:16px;font-weight:700;color:var(--text);">Baseball ramp</div>'
    + '<div style="font-size:13px;color:var(--text2);margin-top:2px;">' + rcEsc(C.a.group + ' · ' + ((C.a.track || 'L') === 'L' ? 'Lockout track' : 'Spring track') + (C.start ? ' · ' + C.start : '')) + '</div></div>'
    + '<button class="ap-btn yr-noprint" onclick="rcPrint(\'' + jsq(name) + '\')">' + (typeof mwIcon === 'function' ? mwIcon('printer', 14) : '') + ' Print one-pager</button></div>'
    + rcSVG(C.W, { w: 960, now: isoDate(new Date()), bg: '#0a0b0f' }) + rcKey(C.W.some(function (w) { return w.lift; })) + '</section>';
}
function rcPageHTML(name) {
  var C = rcCoach(name); if (!C) return ''; var a = C.a, td = function (v, l) { return '<td' + (l ? ' class="l"' : '') + '>' + v + '</td>'; }, last = C.W[C.W.length - 1];
  return '<header><div><h1>' + rcEsc(name) + '</h1><p>Baseball ramp · ' + rcShort(C.W[0].ws) + ' to Apr 1 · ' + rcEsc(a.group) + ' · ' + ((a.track || 'L') === 'L' ? 'Lockout track' : 'Spring track') + '</p></div><div class="r"><b>Mark Weisman Strength &amp; Conditioning</b><br>Max throw ' + (a.maxThrow || '—') + ' · bat ' + (a.maxBat || '—') + ' · sprint ' + (a.maxSprint || '—') + ' mph · long toss to ' + (a.cap || '—') + ' ft</div></header>'
    + rcSVG(C.W, { w: 960, light: true }) + rcKey(C.W.some(function (w) { return w.lift; }), 0, true)
    + '<table><thead><tr><th class="l">Week</th><th class="l">Phase</th><th>Throws</th><th>Longest toss</th><th>Swings</th><th>Ramp sprints</th><th>Program sprints</th><th>Top intent</th></tr></thead><tbody>'
    + C.W.map(function (w) { return '<tr>' + td(w.week + ' · ' + rcShort(w.ws), 1) + td(rcEsc(String(w.phase).replace(/^Lockout:\s*/, '').replace(/\s*\(.*$/, '').replace(/^./, function (c) { return c.toUpperCase(); })), 1) + td(w.throws) + td(w.lt && w.toss ? w.toss + ' ft' : 'Game throws') + td(w.swings) + td(w.yd) + td(w.lift || '—') + td(Math.round(w.intent * 100) + '%') + '</tr>'; }).join('') + '</tbody></table>'
    + (last.n < 7 ? '<p class="n">Week ' + last.week + ' covers ' + last.n + ' days, ending Apr 1.</p>' : '');
}
var RC_PRINT_CSS = '@page{size:letter portrait;margin:.45in}*{box-sizing:border-box}body{margin:0;font:12px/1.35 "DM Sans",Arial,sans-serif;color:#14161D;-webkit-print-color-adjust:exact;print-color-adjust:exact}header{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:3px solid #F97316;padding-bottom:10px;margin-bottom:16px}h1{font:400 38px/1 "Bebas Neue",sans-serif;margin:0}header p{margin:4px 0 0;font-size:13px}.r{text-align:right;color:#4A505E}.r b{color:#14161D}table{width:100%;border-collapse:collapse;margin-top:16px}th{font-size:11px;text-align:right;color:#4A505E;border-bottom:1.5px solid #14161D;padding:5px 6px}td,th{white-space:nowrap}td{text-align:right;padding:5px 6px;border-bottom:1px solid #E1E3E8;font-variant-numeric:tabular-nums}.l{text-align:left}.n{color:#4A505E;margin:8px 0 0}';
function rcPrint(name) {
  var h = rcPageHTML(name); if (!h) return; var w = window.open('', '_blank'); if (!w) return;
  w.document.write('<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Baseball ramp — ' + rcEsc(name) + '</title><link href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=DM+Sans:wght@400;500;700&display=swap" rel="stylesheet"><style>' + RC_PRINT_CSS + '</style></head><body>' + h + '<script>setTimeout(function(){window.print()},700)<\/script></body></html>');
  w.document.close();
}
