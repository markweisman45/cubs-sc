// One 1RM per lift — every program follows it (Mark, Dec 29). Sent programs carry their lbs, so each time a 1RM is
// saved anywhere (1RM page, builder, Inbox), the % loads that use that lift are worked out again on all of his
// live and queued programs: days from today on that he hasn't finished. Only the lifts that changed are touched.
var RM_LIVE = { q: {}, timer: null, busy: Promise.resolve() };
function rmLiveDiff(before, after) {   // → { athlete: [lifts whose 1RM changed] }
  var out = {};
  Object.keys(after || {}).forEach(function (a) {
    var o = (before || {})[a] || {}, n = after[a] || {};
    var ch = Object.keys(n).filter(function (l) { return n[l] && String(n[l]) !== String(o[l] || ''); }); if (ch.length) out[a] = ch;
  });
  return out;
}
(function () {
  var _p = persist1RM;
  persist1RM = function () {
    var before = null; try { before = JSON.parse(localStorage.getItem(RM_KEY) || 'null'); } catch (e) { __errLog.caught(e, '1RM → programs'); }
    var r = _p.apply(this, arguments);
    if (!before) return r;   // nothing to compare with (new device, first save)
    var d = rmLiveDiff(before, ATHLETE_1RM);
    Object.keys(d).forEach(function (a) { RM_LIVE.q[a] = (RM_LIVE.q[a] || []).concat(d[a].filter(function (l) { return (RM_LIVE.q[a] || []).indexOf(l) < 0; })); });
    clearTimeout(RM_LIVE.timer);
    if (Object.keys(RM_LIVE.q).length) RM_LIVE.timer = setTimeout(function () {   // pages that show the result flush it themselves first
      Object.keys(RM_LIVE.q).forEach(function (a) {
        rmLiveFlush(a).then(function (done) { showStatus('✅ ' + rmLiveText(done, a)); })
          .catch(function (e) { __errLog.caught(e, '1RM → programs'); alert('1RM saved, but ' + a + '\'s program did NOT update: ' + (e.message || e)); });
      });
    }, 1200);
    return r;
  };
})();
// Update his programs now; writes run one after another. → what rmRefreshLivePrograms returns
function rmLiveFlush(athlete) {
  var lifts = RM_LIVE.q[athlete]; delete RM_LIVE.q[athlete];
  if (!lifts || !lifts.length) return Promise.resolve([]);
  var run = RM_LIVE.busy.then(async function () {
    var done = await rmRefreshLivePrograms(athlete, false, lifts), bad = done.filter(function (r) { return r.err; });
    if (bad.length) throw new Error(bad[0].name + ' — ' + bad[0].err);
    return done;
  });
  RM_LIVE.busy = run.catch(function () {});
  return run;
}
function rmLiveText(done, athlete) {
  var ch = []; done.forEach(function (r) { ch = ch.concat(r.changes); });
  if (!ch.length) return athlete + ': no sessions left that use it';
  return athlete + '\'s program' + (done.length > 1 ? 's' : '') + ' updated: ' + ch.slice(0, 4).map(function (c) { return c.name + ' ' + (c.from ? c.from + ' → ' : '') + c.to; }).join(', ') + (ch.length > 4 ? ' + ' + (ch.length - 4) + ' more' : '');
}
