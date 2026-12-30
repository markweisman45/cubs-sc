// ⚡ Bar speed (VBT): the target Mark programs (ex.vel) and the m/s the athlete logs per set (log e.vel).
// The athlete gets an m/s box per set on any lift with a bar-speed target (program.html, vbtOn);
// Mark sees it in the Inbox and under the lift in the builder ("Last …"). Speeds never change a 1RM.
function vbtNorm(v) {   // "0.65" / ".5-.6" / "<0.5 m /s" → "0.65 m/s" …; '' when there is no number in it
  var s = String(v || '').replace(/m\s*\/\s*s(ec)?/ig, '').replace(/\s*(?:-|–|to)\s*/g, '–').replace(/(^|[^\d.])\.(\d)/g, '$10.$2').replace(/([<>≤≥])\s*/g, '$1 ').trim();
  return /\d/.test(s) && !/[a-z]/i.test(s) ? s + ' m/s' : '';
}
function vbtRange(v) {
  var s = String(v || ''), n = (s.match(/\d*\.?\d+/g) || []).map(Number); if (!n.length) return null;
  return /[<≤]/.test(s) ? [0, n[0]] : /[>≥]/.test(s) ? [n[0], 9] : n.length > 1 ? [n[0], n[1]] : null;   // one exact number = no range to judge
}
function vbtSets(log, wi, di, bi, ei, ex) {
  var out = []; for (var s = 0; s < TC.setCount(ex); s++) { var e = log[TC.lk(wi, di, bi, ei, s)], v = e && parseFloat(e.vel); if (v > 0) out.push({ v: v, w: parseFloat(e.weight) || 0, r: parseInt(e.actual_reps, 10) || 0 }); }
  return out;
}
function vbtText(sets, target) {
  var r = vbtRange(target), slow = r && sets.filter(function (x) { return x.v < r[0]; }).length, fast = r && sets.filter(function (x) { return x.v > r[1]; }).length;
  return sets.map(function (x) { return (x.w ? x.w + (x.r ? '×' + x.r : '') + ' @ ' : '') + x.v.toFixed(2); }).join(' · ') + ' m/s'
    + (target ? ' · target ' + target + (r ? (slow || fast ? ' (' + [slow ? slow + ' slower' : '', fast ? fast + ' faster' : ''].filter(Boolean).join(', ') + ')' : ' ✓') : '') : '');
}
Hooks.transform('inbox:items', function (items) {
  var since = new Date(); since.setDate(since.getDate() - 21); since = isoDate(since);
  PROGRAM_ROWS.forEach(function (row) {
    var pb = row.pb, log = row.log || {};
    if (!Object.keys(log).some(function (k) { return log[k] && log[k].vel; })) return;
    pb.weekData.forEach(function (wk, wi) { (wk.days || []).forEach(function (d, di) { (d.blocks || []).forEach(function (b, bi) { TC.namedExs(b).forEach(function (ex, ei) {
      var S = vbtSets(log, wi, di, bi, ei, ex); if (!S.length) return;
      var date = loggedDayDate(row, wi, di), key = 'vbt:' + [wi, di, bi, ei].join('-'); if (date && date < since) return;
      items.push({ id: row.id + '|note|' + key, type: 'note', pri: 4, date: date || '', athlete: row.athlete, program: row.name, rowId: row.id, ref: key,
        title: '⚡ Bar speed — ' + ex.name, detail: vbtText(S, ex.vel), replied: (pb.messages || []).some(function (m) { return m.ref === key; }) });
    }); }); }); });
  });
  return items;
}, 'vbt · bar speed');
