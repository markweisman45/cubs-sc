// The saved program in My Programs (the master) and the athlete's live program always match (Mark, Dec 29): every edit to
// his live program (live editor, restoring a version) is saved to its master too, so re-sending can't bring old numbers back.
// Only when the master is his alone — one sent to several athletes stays as written. New 1RMs need nothing here: lbs are
// worked out again on every send. The other way round (master → his link) stays a deliberate Send.
function msMaster(st, rowId) {
  var id = String((st && st.sourceProgramId) || ''); if (!id || id === String(rowId)) return null;
  var m = SAVED_PROGRAMS.find(function (p) { return String(p.id) === id && !p.isAssigned && p.pbState; });
  if (!m || m.pbState.athlete !== st.athlete) return null;
  var other = function (a) { return a && a !== st.athlete; };
  if (PROGRAM_ROWS.some(function (r) { return r.pb && String(r.pb.sourceProgramId || '') === id && other(r.athlete); })) return null;
  if ((m.pushes || []).some(function (x) { return other(x.athlete); })) return null;
  return m;
}
// Live program → master: without his page data, dates, logs, equipment swaps, rehab limits or baked-in lbs.
// Exercise ids stay, so a re-send keeps his logs on the right lifts.
function msState(st, old) {
  var was = {}; ((old && old.weekData) || []).forEach(function (w) { (w.days || []).forEach(function (d) { (d.blocks || []).forEach(function (b) { (b.exercises || []).forEach(function (x) { if (x && x.uid) was[x.uid] = x; }); }); }); });
  var s = JSON.parse(JSON.stringify(st));
  ['startDate', 'pushNote', 'sourceProgramId', 'profile', 'speedSummary', 'liveEdited', 'remaps', 'messages', 'lastChange', 'activeWeek', '_savedProgId', 'structVer', 'daily'].forEach(function (k) { delete s[k]; });
  (s.weekData || []).forEach(function (w) { (w.days || []).forEach(function (d) { (d.blocks || []).forEach(function (b) { (b.exercises || []).forEach(function (x) {
    if (!x) return;
    if (x.swappedFrom) { x.name = x.swappedFrom; if (x.loadPct) x.load = x.loadPct; }
    if (x.rtpNote && !x.rtpSkip && was[x.uid]) { x.load = was[x.uid].load; x.pct = was[x.uid].pct; }   // a rehab cut is temporary: the master keeps the full load
    ['swappedFrom', 'swapLoc', 'loadPct', 'rtpSkip', 'rtpNote', 'calcWeight', 'calcWeightSource', 'base1RM', 'loadBase'].forEach(function (k) { delete x[k]; });
  }); }); }); });
  return s;
}
function msSync(st, rowId) {   // → the master it saved, or null
  var m = msMaster(st, rowId); if (!m) return null;
  m.pbState = msState(st, m.pbState); m.updated = new Date().toISOString();
  persistPrograms(); return m;
}
(function () {
  var _w = peWriteProgram;
  peWriteProgram = async function (db, rowId, newSt, opts) {
    var res = await _w.apply(this, arguments);
    if (/^(edit|restore)$/.test((opts && opts.by) || 'edit')) { try { msSync(res.st, rowId); } catch (e) { __errLog.caught(e, 'live edit → master'); alert('His live program is saved, but the copy in My Programs did NOT update: ' + (e.message || e)); } }
    return res;
  };
})();
