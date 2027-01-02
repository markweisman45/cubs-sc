// ═══════════════════════════════════════════════════════════════════════════
// Rehab dates on a return-to-play protocol: expected return, on track / delayed, and dated milestones (Mark, Jan 2).
// Overdue and delayed go to Today. Saved on the protocol itself (RTP_DATA, synced). Prefix: rd…
//   p.expReturn 'YYYY-MM-DD' · p.outlook 'on' | 'late' · p.miles [{ id, what, date, done }]
// ═══════════════════════════════════════════════════════════════════════════
function rdNext(p) { return (p.miles || []).filter(function (m) { return !m.done && m.date; }).sort(function (a, b) { return a.date < b.date ? -1 : 1; })[0] || null; }
// What needs him: [{ lvl: 'red' | 'amber', text }]
function rdIssues(p) {
  var t = tvISO(), out = [];
  (p.miles || []).forEach(function (m) { if (!m.done && m.date && m.date < t) out.push({ lvl: 'red', text: m.what + ' was due ' + tvFmt(m.date) }); });
  if (p.expReturn && p.expReturn < t) out.push({ lvl: 'red', text: 'Expected return ' + tvFmt(p.expReturn) + ' has passed' });
  if (p.outlook === 'late') out.push({ lvl: 'amber', text: 'Marked delayed' });
  if (!p.expReturn) out.push({ lvl: 'amber', text: 'No expected return date' });
  return out;
}
function rdActive() {   // every active protocol on the roster
  return tvRoster().map(function (n) { var r = rtpActive(n); return r && { name: n, p: r.protocol, phase: r.phase, idx: r.idx }; }).filter(Boolean);
}
function rdOpen(name) { var r = rtpActive(name); if (!r) return; planTool('rtp'); setTimeout(function () { rtpOpenProtocol(name, r.protocol.id); }, 60); }
function rdSet(k, v) { var p = RTP_ACTIVE_PROTOCOL; if (!p) return; if (v) p[k] = v; else delete p[k]; rtpSave(); rdDraw(); }
function rdAdd() {
  var p = RTP_ACTIVE_PROTOCOL, w = (document.getElementById('rd-what') || {}).value || '', d = (document.getElementById('rd-date') || {}).value || '';
  if (!p) return; if (!w.trim() || !d) { showStatus('⚠️ Add what it is and the date'); return; }
  (p.miles = p.miles || []).push({ id: Date.now(), what: w.trim(), date: d, done: false }); rtpSave(); rdDraw();
}
function rdMile(id, del) {
  var p = RTP_ACTIVE_PROTOCOL; if (!p) return;
  if (del) p.miles = p.miles.filter(function (m) { return m.id !== id; }); else p.miles.forEach(function (m) { if (m.id === id) m.done = !m.done; });
  rtpSave(); rdDraw();
}
function rdHTML(p) {
  var t = tvISO(), M = (p.miles || []).slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; });
  var b = function (v, l) { return '<button type="button" class="tw-b' + ((p.outlook || '') === v ? ' on' : '') + '" aria-pressed="' + ((p.outlook || '') === v) + '" onclick="rdSet(\'outlook\',\'' + v + '\')">' + l + '</button>'; };
  return '<div class="rd-top"><label>Expected return<input type="date" value="' + escHtml(p.expReturn || '') + '" onchange="rdSet(\'expReturn\',this.value)"></label>'
    + '<div><div class="rd-l">Outlook</div><div class="tw-nav">' + b('on', 'On track') + b('late', 'Delayed') + '</div></div></div>'
    + '<div class="rd-l">Milestones and follow-ups</div>'
    + (M.length ? M.map(function (m) {
      var late = !m.done && m.date < t;
      return '<div class="rd-m' + (m.done ? ' done' : '') + '"><label><input type="checkbox"' + (m.done ? ' checked' : '') + ' onchange="rdMile(' + (+m.id) + ')"><span>' + escHtml(m.what) + '</span></label><em' + (late ? ' class="late"' : '') + '>' + escHtml(tvFmt(m.date)) + (late ? ' · overdue' : '') + '</em><button type="button" class="rd-x" aria-label="Remove ' + escHtml(m.what) + '" onclick="rdMile(' + (+m.id) + ',1)">✕</button></div>';
    }).join('') : '<div class="ps-none">None yet. Add the next doctor follow-up, test or progression.</div>')
    + '<div class="rd-add"><input id="rd-what" type="text" maxlength="80" placeholder="MD follow-up, first bullpen…" aria-label="Milestone"><input id="rd-date" type="date" aria-label="Milestone date"><button type="button" class="ap-btn" onclick="rdAdd()">Add</button></div>';
}
function rdDraw() {
  var el = document.getElementById('rtp-detail'), p = RTP_ACTIVE_PROTOCOL; if (!el || !p || !p.phases || !p.phases.length) return;
  var c = document.getElementById('rd-card'); if (!c || !el.contains(c)) { c = document.createElement('section'); c.id = 'rd-card'; c.setAttribute('aria-label', 'Rehab dates'); el.insertBefore(c, el.children[1] || null); }
  c.innerHTML = rdHTML(p);
}
(function () {
  var _r = rtpRenderDetail; rtpRenderDetail = function () { var r = _r.apply(this, arguments); rdDraw(); return r; };
})();
