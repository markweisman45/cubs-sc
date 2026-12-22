// ═══════════════════════════════════════════════════════════════════════════
// Program Builder — 🔎 Alignment check (pa…)
// Everything on a row has to say the same thing, and every week has to follow from the last:
//   📝 Notes vs the row — %, "≈N% 1RM", work-up sets ("3 @ 70% · 2 @ 77%…"), Sub-max / PR week, yards in
//      the note (totals, phase splits, "Week 2 (15/5yd)", "5–10 yd"), sets / reps / rest the note names,
//      and equipment (a dumbbell cue on a barbell lift)
//   📈 Progressions — main-lift % that drops or jumps, a week after the deload that isn't heavier with less
//      volume, % → RPE switches, tempo changes, a lift missing from a middle week, a speed deload that's
//      faster or longer, a % that can't be lifted for those reps
//   ❓ Unclear rows — "__" blanks, sprints with no distance, lifts with no load, one-side lifts without
//      "ea", jumps and throws written with a slow tempo
// Feeds pbcIssues (js/pb-context.js): the sidebar count, the ✓ Program Check window (red stops Send) and
// a flag under the row itself. Fixes are text edits applied to the row as it is now, so they stack.
// ═══════════════════════════════════════════════════════════════════════════
var PA_EQUIP = [['dumbbell', 'dumbbells', 'db'], ['barbell', 'bb'], ['kettlebell', 'kb'], ['cable'], ['band', 'bands'], ['sled', 'prowler'],
  ['med ball', 'medicine ball', 'mb'], ['trap bar'], ['landmine'], ['safety bar', 'ssb']];
var PA_ONE_SIDE = /\b(sl|single[- ]leg|single[- ]arm|sa|1[- ]arm|one[- ]arm|1[- ]leg|split squat|lunge|step[- ]?ups?|rfe|bulgarian|copenhagen|side[- ]lying|side plank|lateral bound|skater|suitcase)\b/i;
var PA_EXPLOSIVE = /\b(jump|jumps|hop|hops|bound|bounds|plyo|throw|throws|toss|slam|slams|pogo|pogos|cmj|power clean|hang clean)\b/i;
var PA_NOT_LIFT = /\b(mb|med ball|medicine ball|band|bw|iso|isometric|overcoming|yielding|imtp|hold|plank|stretch|cars?|pails|rails|hip flexor|90\/90|roll|breath|mobility|activation|walk|carry|bike|row(er|ing)? erg|ski|sled|prowler|test)\b/i;
var PA_STRENGTH_CAT = /(squat|hinge|deadlift|push|pull|press|row|lunge|single leg|split|olympic|posterior chain|knee dominant|hip dominant)/i;
var PA_COND = /\b(bike|assault|airdyne|rower|ski ?erg|erg|treadmill|tempo run|conditioning)\b/i;

function paNum(s) { return parseFloat(String(s).replace(/[^\d.]/g, '')); }
// Distance of one rep in yards ("40yd", "15 yds", "30m"); null when there's no number
function paYd(s) { var m = String(s || '').match(/(\d+(?:\.\d+)?)\s*(yds?|yards?|m|meters?)?\b/i); if (!m) return null; var v = +m[1]; return m[2] && /^m/i.test(m[2]) ? Math.round(v * 1.0936) : v; }
// Speed row % → [low, high]; "Max" = 100; words ("Moderate") = null
function paRange(ex) {
  var p = (String(ex.pct || '').match(/\d+(?:\.\d+)?/g) || []).map(Number).filter(function (x) { return x >= 40 && x <= 105; });
  return p.length ? [Math.min.apply(null, p), Math.max.apply(null, p)] : /max/i.test(ex.pct || '') ? [100, 100] : null;
}
function paLoadKind(ex) { var l = String(ex.load || ''); return !l.trim() ? '' : /rpe/i.test(l) ? 'RPE' : /%\s*of/i.test(l) ? '% of' : /%/.test(l) ? '%' : /^bw$/i.test(l.trim()) ? 'BW' : /\d/.test(l) ? 'lbs' : 'words'; }
function paRepList(ex) { return String(ex.reps || '').split(',').map(function (x) { return parseInt(x, 10); }).filter(function (x) { return x > 0; }); }
function paEquip(text) {
  var t = ' ' + String(text || '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ') + ' ', out = [];
  PA_EQUIP.forEach(function (g, i) { if (g.some(function (w) { return t.indexOf(' ' + w + ' ') >= 0; })) out.push(i); });
  return out;
}
// Brzycki: most reps at a % of 1RM
function paMaxReps(p) { return 37 - 36 * p / 100; }
function paRound(x) { return Math.round(x * 2) / 2; }
var PA_PR_TAG = /PR week — all-out( · goal [\d.]+ mph)?( \(best [\d.]+ mph\))?/;

// One row against itself. add(lvl, kind, msg, fix?) — fix = list of edits for paApply
function paRow(ex, b, w, wi, add) {
  var n = String(ex.notes || ''), spd = ex.type === 'speed' || b.blockType === 'speed', name = ex.name;
  var pct = spd ? null : TC.pctOf(ex), kind = paLoadKind(ex), sets = parseInt(ex.sets, 10) || 0, reps = paRepList(ex), D = paYd(ex.distance), R = spd ? paRange(ex) : null;
  var lite = b.blockType === 'mobility' || b.blockType === 'prep' || b.blockType === 'esd';

  // ❓ Unclear
  // Blanks the athlete would see ("Sprint (__yd) Decel (__yd)"). A library name keeps its blanks (its video is found by
  // name) as long as the note gives this week's yards.
  ['name', 'notes', 'reps', 'distance'].forEach(function (f) {
    if (!/_{2,}/.test(ex[f] || '')) return;
    if (f === 'name' && (new RegExp('Week\\s*' + (wi + 1) + '\\s*\\(', 'i').test(n) || (!/Week\s*\d\s*\(/i.test(n) && /\d+\s*(yds?|yards?|m)\b/i.test(n)))) return;
    add('red', '❓', f === 'name' ? name + ': the name has blanks and the note doesn\'t give Week ' + (wi + 1) + '\'s yards — write them in the note' : name + ': ' + f + ' has blanks ("' + ex[f] + '") — fill them in');
  });
  if (spd && !lite && D === null && !/\d+\s*(s|sec|min)\b/i.test((ex.reps || '') + ' ' + (ex.distance || '')) && !/dodge|mirror|read|reaction|tempo|drill|march|skip|a-?walk|\bmb\b|med ball|throw|toss/i.test(name) && !PA_COND.test(name))
    add('yellow', '❓', name + ' has no distance');
  if (!spd && !lite && !kind && sets && (pbcIsMain(ex) || PA_STRENGTH_CAT.test(pbcCat(ex))) && !PA_NOT_LIFT.test(name) && !PA_EXPLOSIVE.test(name) && !/(push-?up|pull-?up|chin-?up|dip|nordic|ghd)/i.test(name))
    add('yellow', '❓', name + ' has no load — write a %, RPE, lbs or BW');
  if (reps.length === 1 && /^\s*\d+(\s*[–-]\s*\d+)?\s*$/.test(ex.reps || '') && PA_ONE_SIDE.test(name) && !spd && !PA_EXPLOSIVE.test(name) && !/\b(mb|med ball|test|hop|bound|skater)\b/i.test(name) && !/\b(ea|each|per side|per leg|\/side|\/leg)\b/i.test(n))
    add('yellow', '❓', name + ': ' + ex.reps + ' reps — each side or total?', [{ f: 'reps', to: String(ex.reps).trim() + 'ea' }], 'Reps → ' + String(ex.reps).trim() + 'ea');
  ['load', 'pct', 'reps', 'distance', 'rest', 'sets'].forEach(function (f) {
    var v = String(ex[f] == null ? '' : ex[f]), t = v.replace(/(%|yds?|lbs?|kg|ea)(\s*\1)+/gi, '$1').replace(/\s{2,}/g, ' ').trim();
    if (t !== v.trim()) add('red', '❓', name + ': ' + f + ' is typed "' + v + '"', [{ f: f, to: t }], f.charAt(0).toUpperCase() + f.slice(1) + ' → ' + t);
  });
  // 📈 Too heavy for the reps (straight sets on a main lift)
  if (pct !== null && kind === '%' && !ex.method && pbcIsMain(ex) && reps.length && !PA_ONE_SIDE.test(name) && !PA_EXPLOSIVE.test(name)) {
    var worst = null;
    for (var s = 0; s < (sets || 1); s++) {
      var p = pct * (ex.setLoads && ex.setLoads[s] ? ex.setLoads[s] : 1), r = reps[Math.min(s, reps.length - 1)];
      if (r > paMaxReps(p) + 1 && (!worst || r - paMaxReps(p) > worst.d)) worst = { p: Math.round(p), r: r, d: r - paMaxReps(p) };
    }
    if (worst) add('red', '📈', name + ': ' + worst.r + ' reps at ' + worst.p + '% is more than most athletes can lift (about ' + Math.floor(paMaxReps(worst.p)) + ')');
  }
  if (!n) return;

  // 📝 Notes vs the row — lifts
  if (!spd) {
    var approx = n.match(/≈\s*(\d+(?:\.\d+)?)%\s*1RM/);
    if (approx && kind === '%' && pct !== null && Math.abs(+approx[1] - pct) >= 0.5)
      add('red', '📝', name + ': note says ≈' + approx[1] + '% 1RM, the load is ' + ex.load, [{ f: 'notes', from: approx[0], to: '≈' + paRound(pct) + '% 1RM' }], 'Note → ≈' + paRound(pct) + '%');
    if (approx && kind === 'RPE') {
      var want = mrLoad('__none__', +approx[1]).load;
      if (want.replace(/\s/g, '') !== String(ex.load).replace(/\s/g, '')) add('yellow', '📝', name + ': note says ≈' + approx[1] + '% 1RM, that\'s ' + want + ', the load is ' + ex.load, [{ f: 'load', to: want }], 'Load → ' + want);
    }
    // Work-up sets in the note: "3 @ 70% · 2 @ 77% · …"
    var steps = [], re = /(\d+)\s*@\s*(\d+(?:\.\d+)?)%/g, m;
    while ((m = re.exec(n))) steps.push({ r: +m[1], p: +m[2], at: m.index, end: m.index + m[0].length });
    if (steps.length >= 2 && sets) {
      var top = pct !== null && kind === '%' ? pct : approx ? +approx[1] : null, why = [];
      var shares = ex.setLoads && ex.setLoads.length === sets ? ex.setLoads : null;
      var want2 = top === null ? null : Array.apply(null, Array(sets)).map(function (_, i) { return { r: reps[Math.min(i, reps.length - 1)] || steps[Math.min(i, steps.length - 1)].r, p: shares ? Math.round(top * shares[i]) : (steps[i] ? steps[i].p : top) }; });
      if (steps.length !== sets) why.push(steps.length + ' sets in the note, ' + sets + ' on the row');
      if (reps.length > 1 && steps.some(function (s, i) { return reps[Math.min(i, reps.length - 1)] !== s.r; })) why.push('reps ' + steps.map(function (s) { return s.r; }).join(',') + ' vs ' + ex.reps);
      if (top !== null && Math.abs(steps[steps.length - 1].p - top) >= 1) why.push('top set ' + steps[steps.length - 1].p + '% vs ' + top + '%');
      else if (top !== null && shares && steps.length === sets && steps.some(function (s, i) { return Math.abs(s.p - want2[i].p) >= 2; })) why.push('the sets in the note don\'t match the weights on the row');
      if (why.length) {
        var txt = want2 ? want2.map(function (s) { return s.r + ' @ ' + s.p + '%'; }).join(' · ') : '';
        add('red', '📝', name + ': work-up in the note doesn\'t match the row (' + why.join('; ') + ')', want2 ? [{ f: 'notes', from: n.slice(steps[0].at, steps[steps.length - 1].end), to: txt }] : null, want2 ? 'Note → ' + txt : '');
      }
    } else if (steps.length === 1 && kind === '%' && pct !== null && Math.abs(steps[0].p - pct) >= 1 && !/\d+\s*%\s*of/i.test(n))
      add('red', '📝', name + ': note says ' + steps[0].r + ' @ ' + steps[0].p + '%, the row is ' + ex.reps + ' @ ' + ex.load, [{ f: 'notes', from: n.slice(steps[0].at, steps[0].end), to: steps[0].r + ' @ ' + paRound(pct) + '%' }], 'Note → ' + paRound(pct) + '%');
    var rg = n.match(/(\d+)\s*[–-]\s*(\d+)\s*%/);
    if (rg && pct !== null && (pct < +rg[1] || pct > +rg[2]) && !steps.length && pbcIsMain(ex) && !PA_NOT_LIFT.test(name) && !PA_EXPLOSIVE.test(name)) add('yellow', '📝', name + ': note says ' + rg[1] + '–' + rg[2] + '%, the load is ' + ex.load);
  }

  // 📝 Notes vs the row — speed
  if (spd) {
    if (R) {
      var sub = n.match(/Sub-max week — (\d+)%( \(~[\d.]+ mph\))?/), pr = n.match(PA_PR_TAG);
      if (sub && +sub[1] < 95 && R[0] >= 95) add('red', '📝', name + ': note says sub-max ' + sub[1] + '%, the row is ' + ex.pct, [{ f: 'notes', from: sub[0], to: 'PR week — all-out' }], 'Note → PR week');
      else if (sub && (+sub[1] < R[0] - 0.5 || +sub[1] > R[1] + 0.5)) add('red', '📝', name + ': note says ' + sub[1] + '%, the row is ' + ex.pct, [{ f: 'notes', from: sub[0], to: 'Sub-max week — ' + R[1] + '%' }], 'Note → ' + R[1] + '%');
      if (pr && R[1] < 95) add('red', '📝', name + ': note says PR week, the row is ' + ex.pct, [{ f: 'notes', from: pr[0], to: 'Sub-max week — ' + R[1] + '%' }], 'Note → sub-max');
      if (!sub && !pr) {
        var pm, pre = /(\d+(?:\.\d+)?)\s*%(?!\s*(of|body|bw|1rm))/gi;
        while ((pm = pre.exec(n))) {
          var before = n.slice(Math.max(0, pm.index - 2), pm.index);
          if (/[–-]\s*$/.test(before) || /^\d/.test(n.slice(pm.index + pm[0].length))) continue;
          var rr = n.slice(pm.index).match(/^(\d+)\s*[–-]\s*(\d+)\s*%/), lo = rr ? +rr[1] : +pm[1], hi = rr ? +rr[2] : +pm[1];
          if (hi < R[0] - 0.5 || lo > R[1] + 0.5) { add('red', '📝', name + ': note says ' + (rr ? rr[1] + '–' + rr[2] : pm[1]) + '%, the row is ' + ex.pct); break; }
        }
      }
    }
    if (/\bdeload\b/i.test(n) && !mrIsDeload(w)) add('yellow', '📝', name + ': note says deload, Week ' + (wi + 1) + ' isn\'t a deload');
    if (D !== null) {
      // "Week 2 (15/5yd)" — the split for this week has to add up to the distance
      var wk2 = n.match(new RegExp('Week\\s*' + (wi + 1) + '\\s*\\(([^)]*)\\)', 'i'));
      if (wk2) {
        var sum = (wk2[1].match(/\d+(?:\.\d+)?/g) || []).reduce(function (a, x) { return a + +x; }, 0);
        if (sum && Math.abs(sum - D) >= 1) add('red', '📝', name + ': note says Week ' + (wi + 1) + ' is ' + wk2[1].trim() + ' (' + sum + ' yd), the distance is ' + ex.distance, [{ f: 'distance', to: sum + 'yd' }], 'Distance → ' + sum + 'yd');
      } else if (/Week\s*\d\s*\(/i.test(n)) add('yellow', '📝', name + ': note lists other weeks but not Week ' + (wi + 1));
      // Run broken into parts: "(build 10, fly 15, hold 15yds, final fly 10yd) 60 yd total"
      var paren = n.match(/\(([^)]*\b(fly|float|build|hold)\b[^)]*)\)/i), parts2 = paren ? (paren[1].match(/\d+(?:\.\d+)?/g) || []).map(Number) : [];
      var each = paren && /each phase/i.test(paren[1]) && parts2.length ? parts2[0] * Math.max(1, (paren[1].replace(/each phase/i, '').match(/\b(sprint|build|fly|float|hold)\b/gi) || []).length) : null;
      var S = each !== null ? each : parts2.length >= 3 ? parts2.reduce(function (a, x) { return a + x; }, 0) : each, tot = n.match(/(\d+(?:\.\d+)?)\s*(yds?|yards?)\s*tot(al)?\b/i), T = tot ? +tot[1] : null;
      var whole = ex.totalDist || /float/i.test(name) || S !== null;
      if (whole && (T !== null || S !== null)) {
        var bits = [], fix = null;
        if (T !== null && Math.abs(T - D) >= 1) bits.push('total ' + T + ' yd');
        if (S !== null && Math.abs(S - D) >= 1) bits.push('parts add to ' + S + ' yd');
        if (T !== null && S !== null && Math.abs(S - T) >= 1 && !bits.length) bits.push('parts ' + S + ' yd vs total ' + T + ' yd');
        if (bits.length) {
          if (S !== null && Math.abs(S - D) < 1 && T !== null) fix = [{ f: 'notes', from: tot[0], to: D + ' yd total' }];
          else if (S !== null && T !== null && Math.abs(S - T) < 1) fix = [{ f: 'distance', to: T + 'yd' }];
          add('red', '📝', name + ': note says ' + bits.join(' and ') + ', the distance is ' + ex.distance, fix, fix ? (fix[0].f === 'distance' ? 'Distance → ' + T + 'yd' : 'Note → ' + D + ' yd total') : '');
        }
      }
      var yr = n.match(/(\d+)\s*[–-]\s*(\d+)\s*(yds?|yards?)\b/i);
      if (yr && !wk2 && (D < +yr[1] - 0.5 || D > +yr[2] + 0.5)) add('yellow', '📝', name + ': note says ' + yr[1] + '–' + yr[2] + ' yd, the distance is ' + ex.distance);
    }
  }

  // 📝 Sets, reps, rest the note names
  var ns = n.match(/(?:^|[^\d–-])(\d+)\s*sets\b/i);
  if (ns && sets && +ns[1] !== sets && !/sets?\s*\d\s*[–-]/i.test(n)) add('yellow', '📝', name + ': note says ' + ns[1] + ' sets, the row has ' + sets);
  var nx = n.match(/(?:^|[^\d.@:])(\d+)\s*[x×]\s*(\d+)(?![\d.]|\s*(yd|yds|m\b|lb|kg|%|s\b|sec|min|"))/i);
  if (nx && sets && reps.length === 1 && (+nx[1] !== sets || +nx[2] !== reps[0]) && !(+nx[1] === reps[0])) add('yellow', '📝', name + ': note says ' + nx[1] + '×' + nx[2] + ', the row is ' + sets + '×' + ex.reps);
  var restSec = pbParseRestSeconds(ex.rest), cont = n.match(/(\d+)\s*s(?:ec)?\s+to the contrast/i);
  if (cont && ex.rest && Math.abs(+cont[1] - restSec) >= 5) add('red', '📝', name + ': note says ' + cont[1] + ' s to the contrast, rest is ' + ex.rest, [{ f: 'notes', from: cont[0], to: restSec + ' s to the contrast' }], 'Note → ' + restSec + ' s');
  var nr = n.match(/\brest\s*(\d+(?:\.\d+)?)\s*(min|minutes?|s|sec|seconds?)\b|(\d+(?:\.\d+)?)\s*(min|minutes?)\s*rest\b/i);
  if (nr && ex.rest && !/\d+\s*:\s*\d+/.test(n.replace(nr[0], ''))) { var v = nr[1] ? +nr[1] * (/^m/i.test(nr[2]) ? 60 : 1) : +nr[3] * 60; if (Math.abs(v - restSec) >= 15) add('yellow', '📝', name + ': note says ' + nr[0].trim() + ', the row says ' + ex.rest); }

  // 📝 Equipment — a cue written for a different implement
  var en = paEquip(name), eo = /m\/s/.test(n) ? [] : paEquip(n.replace(/paired with [^—.;,()]+/gi, ''));
  if (en.length && eo.length && !eo.some(function (i) { return en.indexOf(i) >= 0; }) && !/\b(or|swap|instead)\b/i.test(n))
    add('yellow', '📝', name + ': note talks about ' + PA_EQUIP[eo[0]][0] + (/s$/.test(PA_EQUIP[eo[0]][0]) ? '' : 's') + ', the exercise uses a ' + PA_EQUIP[en[0]][0]);

}

// The same exercise across the weeks: same day, same name
function paSeries(st) {
  var map = {};
  st.weekData.forEach(function (w, wi) { (w.days || []).forEach(function (d, di) { (d.blocks || []).forEach(function (b, bi) {
    if (b.blockType === 'session-header' || b.blockType === 'mobility' || b.blockType === 'prep') return;
    (b.exercises || []).forEach(function (ex, ei) {
      if (!ex || !ex.name) return; var k = di + '|' + ex.name.toLowerCase() + '|' + (ex.type === 'speed' || b.blockType === 'speed' ? 's' : 'l');
      var s = map[k] = map[k] || { di: di, name: ex.name, spd: k.slice(-1) === 's', w: {} };
      if (!s.w[wi]) s.w[wi] = { ex: ex, bi: bi, ei: ei };
    });
  }); }); });
  return Object.keys(map).map(function (k) { return map[k]; });
}
// Main lifts on % in a week: { name: { pct, vol } }
function paMains(w) {
  var o = {};
  (w.days || []).forEach(function (d, di) { (d.blocks || []).forEach(function (b) { if (!pbcIsLiftBlock(b)) return; (b.exercises || []).forEach(function (e) {
    if (!e || !e.name || e.type === 'speed' || paLoadKind(e) !== '%' || !pbcIsMain(e) || PA_EXPLOSIVE.test(e.name) || PA_NOT_LIFT.test(e.name)) return;
    var r = paRepList(e); o[di + '|' + e.name] = { pct: TC.pctOf(e), vol: (parseInt(e.sets, 10) || 0) * (r.length ? r.reduce(function (a, x) { return a + x; }, 0) / r.length : 0) };
  }); }); });
  return o;
}
// A week that isn't marked as a deload but is one: every main lift lighter, none with more volume
function paLooksDeload(W, i) {
  if (mrIsDeload(W[i])) return false;
  var p = -1; for (var k = i - 1; k >= 0; k--) if (!mrIsDeload(W[k])) { p = k; break; } if (p < 0) return false;
  var a = paMains(W[p]), b = paMains(W[i]), keys = Object.keys(b).filter(function (k) { return a[k]; });
  var sum = function (o) { return keys.reduce(function (t, k) { return t + o[k].vol; }, 0); };
  var lighter = keys.filter(function (k) { return b[k].pct < a[k].pct - 2; }).length;
  return keys.length >= 2 && lighter >= 2 && lighter > keys.length / 2 && sum(b) < sum(a) - 0.5;
}
function paProgress(st, push) {
  var W = st.weekData, soft = {};
  W.forEach(function (w, i) {
    var lab = String(w.label || ''), m = lab.match(/^\s*W(?:eek)?\s*(\d+)\b/i);
    if (m && +m[1] !== i + 1) push('yellow', '❓', i, 0, null, 'Week ' + (i + 1) + ' is labeled "' + lab + '"', [{ f: 'label', from: m[0], to: lab.slice(0, m.index) + (/week/i.test(m[0]) ? 'Week ' : 'W') + (i + 1) }], 'Label → W' + (i + 1), true);
    if (paLooksDeload(W, i)) { soft[i] = 1; push('yellow', '📈', i, 0, null, 'Week ' + (i + 1) + ' drops the load and volume on its main lifts but isn\'t marked as a deload — the athlete won\'t see it as one and the checks can\'t treat it as one', [{ f: 'isDeload', to: true }], 'Mark as deload', true); }
  });
  var full = W.map(function (w, i) { return mrIsDeload(w) || soft[i] ? -1 : i; }).filter(function (i) { return i >= 0; });
  paSeries(st).forEach(function (s) {
    var at = function (wi) { return s.w[wi]; }, main = !s.spd && pbcIsMain(at(Object.keys(s.w)[0]).ex) && !PA_EXPLOSIVE.test(s.name) && !PA_NOT_LIFT.test(s.name);
    // Missing from a middle week
    var have = full.filter(function (i) { return at(i); });
    if (main && have.length >= 2 && have.length === full.length - 1) full.forEach(function (i) { if (!at(i) && i > have[0] && i < have[have.length - 1]) { var sw = have.filter(function (x) { return x < i; }).pop(), src = at(sw); push('yellow', '📈', i, s.di, null, s.name + ' is in Weeks ' + have.map(function (x) { return x + 1; }).join(', ') + ' but not Week ' + (i + 1), [{ add: { wi: sw, di: s.di, bi: src.bi, ei: src.ei } }], 'Add it to Week ' + (i + 1), true); } });
    var prev = null;
    full.forEach(function (i) {
      var c = at(i); if (!c) return;
      if (prev) {
        var a = prev.ex, b = c.ex, pi = prev.wi;
        if (!s.spd) {
          var ka = paLoadKind(a), kb = paLoadKind(b);
          if (main && ka && kb && ka !== kb) push('yellow', '📈', i, s.di, c, s.name + ' switches from ' + ka + ' (' + a.load + ') in Week ' + (pi + 1) + ' to ' + kb + ' (' + b.load + ')');
          if (main && ka === '%' && kb === '%') {
            var pa = TC.pctOf(a), pb = TC.pctOf(b);
            if (pb < pa - 0.5) push('yellow', '📈', i, s.di, c, s.name + ' drops from ' + a.load + ' in Week ' + (pi + 1) + ' to ' + b.load + ' (not a deload week)');
            else if (pb - pa > 7.5) push('yellow', '📈', i, s.di, c, s.name + ' jumps ' + (pb - pa) + ' points, ' + a.load + ' → ' + b.load);
          }
          if (a.tempo && b.tempo && !/^x$/i.test(a.tempo + b.tempo) && a.tempo !== b.tempo && !a.method && !b.method) push('yellow', '📈', i, s.di, c, s.name + ' tempo changes from ' + a.tempo + ' to ' + b.tempo + ' (Week ' + (pi + 1) + ' → ' + (i + 1) + ')');
        }
        // The week after a deload: heavier, less volume (your rule)
        var gap = W.slice(pi + 1, i).some(function (w, k) { return mrIsDeload(w) || soft[pi + 1 + k]; });
        if (gap && main && paLoadKind(a) === '%' && paLoadKind(b) === '%') {
          var va = (parseInt(a.sets, 10) || 0) * (paRepList(a).reduce(function (x, y) { return x + y; }, 0) / Math.max(1, paRepList(a).length)), vb = (parseInt(b.sets, 10) || 0) * (paRepList(b).reduce(function (x, y) { return x + y; }, 0) / Math.max(1, paRepList(b).length));
          var rpa = Math.max.apply(null, paRepList(a).concat(0)), rpb = Math.max.apply(null, paRepList(b).concat(0));
          if (TC.pctOf(b) <= TC.pctOf(a)) push('yellow', '📈', i, s.di, c, s.name + ': Week ' + (i + 1) + ' should be heavier than Week ' + (pi + 1) + ' (your rule after a deload) — ' + a.load + ' → ' + b.load);
          else if (rpb > rpa) push('yellow', '📈', i, s.di, c, s.name + ': Week ' + (i + 1) + ' should be heavier with fewer reps a set than Week ' + (pi + 1) + ' (your rule after a deload) — ' + a.sets + '×' + a.reps + ' → ' + b.sets + '×' + b.reps);
        }
      }
      prev = { ex: c.ex, wi: i };
    });
    // Speed deloads: never faster or longer than the week before
    if (s.spd) W.forEach(function (w, i) {
      if (!(mrIsDeload(w) || soft[i]) || !at(i)) return; var p = pbcPrevFull(W, i), a = p >= 0 && at(p); if (!a) return;
      var ra = paRange(a.ex), rb = paRange(at(i).ex), da = paYd(a.ex.distance), db = paYd(at(i).ex.distance), why = [];
      if (ra && rb && rb[1] > ra[1]) why.push(a.ex.pct + ' → ' + at(i).ex.pct);
      if (da && db && db > da) why.push(a.ex.distance + ' → ' + at(i).ex.distance);
      if (why.length) push('yellow', '📈', i, s.di, at(i), s.name + ' is faster or longer in the deload than Week ' + (p + 1) + ' (' + why.join(', ') + ')');
    });
  });

}

// Everything, in the shape pbcIssues uses. The same row problem in several weeks is one line ("Weeks 1–4"),
// and its fix fixes every week.
function paIssues(st) {
  var raw = [], W = (st && st.weekData) || [];
  var push = function (lvl, kind, wi, di, at, msg, fix, label, week) {
    raw.push({ lvl: lvl, kind: kind, wi: wi, di: di, at: at, msg: kind + ' ' + msg, label: label || '',
      fix: fix ? (week ? { wi: wi, week: true, v: fix } : { wi: wi, di: di, bi: at.bi, ei: at.ei, name: at.ex.name, v: fix }) : null });
  };
  W.forEach(function (w, wi) { (w.days || []).forEach(function (d, di) { if (d.type === 'off') return; (d.blocks || []).forEach(function (b, bi) {
    if (b.blockType === 'session-header') return;
    (b.exercises || []).forEach(function (ex, ei) {
      if (!ex || !ex.name) return; var at = { bi: bi, ei: ei, ex: ex };
      paRow(ex, b, w, wi, function (lvl, kind, msg, fix, label) { push(lvl, kind, wi, di, at, msg, fix, label); });
    });
  }); }); });
  paProgress(st, push);
  var by = {}, out = [];
  raw.forEach(function (r) {
    var k = r.at && !/Week \d/.test(r.msg) ? r.di + '|' + r.msg : r.wi + '|' + r.di + '|' + r.msg + '|' + (r.at ? r.at.bi + '-' + r.at.ei : '');
    var g = by[k]; if (!g) { g = by[k] = { lvl: r.lvl, kind: r.kind, wi: r.wi, di: r.di, bi: r.at ? r.at.bi : null, ei: r.at ? r.at.ei : null, rows: [], wis: [], msg: r.msg, fixLabel: r.label, weekOnly: !r.at, fixes: [] }; out.push(g); }
    if (g.wis.indexOf(r.wi) < 0) g.wis.push(r.wi);
    if (r.at) g.rows.push({ wi: r.wi, di: r.di, bi: r.at.bi, ei: r.at.ei });
    if (r.fix) g.fixes.push(r.fix);
    if (r.lvl === 'red') g.lvl = 'red';
  });
  out.forEach(function (g) {
    if (g.wis.length > 1) g.msg += ' · Weeks ' + g.wis.map(function (x) { return x + 1; }).join(', ');
    g.fix = g.fixes.length ? { type: 'pbc', op: 'pa', list: g.fixes } : null; delete g.fixes;
  });
  return out;
}
// Apply a fix's edits to the rows as they are now (so several fixes on one note stack)
function paApply(st, f) {
  var ok = false;
  (f.list || []).forEach(function (one) {
    var w = st.weekData[one.wi], e;
    if (one.week) e = w;
    else { var d = w && w.days[one.di], b = d && d.blocks[one.bi]; e = b && b.exercises[one.ei]; if (!e || e.name !== one.name) return; }
    if (!e) return;
    one.v.forEach(function (x) {
      if (x.add) {   // copy that week's row into this week, same day and block
        var src = ((st.weekData[x.add.wi].days[x.add.di] || {}).blocks || [])[x.add.bi], row = src && src.exercises[x.add.ei], day = e.days[x.add.di]; if (!row || !day) return;
        var c = JSON.parse(JSON.stringify(row)); delete c.uid; day.blocks = day.blocks || [];
        var tb = day.blocks[x.add.bi] && day.blocks[x.add.bi].blockType === src.blockType ? day.blocks[x.add.bi] : day.blocks.filter(function (b) { return b.blockType === src.blockType; })[0];
        if (!tb) { tb = { blockType: src.blockType, label: src.label, exercises: [] }; day.blocks.push(tb); }
        tb.exercises.splice(Math.min(x.add.ei, tb.exercises.length), 0, c); if (day.type === 'off') day.type = 'lift'; ok = true; return;
      }
      if (x.from !== undefined) { var cur = String(e[x.f] || ''); if (cur.indexOf(x.from) >= 0) { e[x.f] = cur.replace(x.from, x.to); ok = true; } }
      else { e[x.f] = x.to; ok = true; }
      if (x.f === 'isDeload' && x.to && !/deload/i.test(e.label || '')) e.label = (e.label || 'W' + (one.wi + 1)) + ' · Deload';
    });
  });
  return ok;
}
// Under the row in the open day: what doesn't line up, with its fix
function paDecorate(wi, di) {
  var ed = document.getElementById('pb-session-editor'); if (!ed || !PB_STATE.weekData[wi]) return;
  ed.querySelectorAll('.pa-flag').forEach(function (x) { x.remove(); });
  var by = {};
  pbcIssues(PB_STATE).forEach(function (i) { (i.rows || []).forEach(function (r) { if (r.wi === wi && r.di === di) (by[r.bi + '-' + r.ei] = by[r.bi + '-' + r.ei] || []).push(i); }); });
  Object.keys(by).forEach(function (k) {
    var inp = ed.querySelector('[data-pb-ex="' + k + '"]'), row = inp && inp.closest('.pbw-row'); if (!row) return;
    var red = by[k].some(function (i) { return i.lvl === 'red'; }), c = red ? '#f87171' : '#fbbf24';
    row.style.boxShadow = 'inset 3px 0 0 ' + c;
    var after = row.nextElementSibling && row.nextElementSibling.classList.contains('pbc-last') ? row.nextElementSibling : row;
    after.insertAdjacentHTML('afterend', '<div class="pa-flag" style="margin:-3px 0 7px 48px;font-size:10.5px;color:' + c + ';line-height:1.5;">' + by[k].map(function (i) {
      var p = k.split('-');
      return '<div>' + escHtml(i.msg.replace(/^\S+ /, '')) + paBtns(i, c, { wi: wi, di: di, bi: +p[0], ei: +p[1] }) + '</div>';
    }).join('') + '</div>');
  });
}
// ── Ignore: "that's on purpose" — per program, by message (PB_STATE.chkOk) ───────
function chkKey(di, msg) { return (di || 0) + '|' + String(msg || '').replace(/^W\d+ \w+: /, '').replace(/ · Weeks [\d, ]+$/, ''); }
function chkIgnored(st, di, msg) { return !!(st && st.chkOk && st.chkOk[chkKey(di, msg)]); }
function chkIgnore(di, msg) { PB_STATE.chkOk = PB_STATE.chkOk || {}; PB_STATE.chkOk[chkKey(di, msg)] = 1; pbuRefresh(); if (typeof showStatus === 'function') showStatus('Ignored in this program — it won\'t be flagged again'); }
Hooks.transform('pb:checkRules', function (out, st) { return out.filter(function (x) { return !chkIgnored(st, x.di, x.msg); }); }, 'ignored checks');

// ── Fix it here ──────────────────────────────────────────────────────────────
var PA_KEYS = [];
function paFind(key) { return pbcIssues(PB_STATE).find(function (i) { return chkKey(i.di, i.msg) + '|' + i.wi === key; }); }
function paFixKey(n) {
  var i = paFind(PA_KEYS[n]); if (!i || !i.fix) return;
  if (pbcFix(PB_STATE, i.fix)) { pbuRefresh(); showStatus('✓ ' + (i.fixLabel || 'Fixed')); }
}
function paIgnoreKey(n) { var k = PA_KEYS[n], i = paFind(k); if (i) chkIgnore(i.di, i.msg); else if (k) { PB_STATE.chkOk = PB_STATE.chkOk || {}; PB_STATE.chkOk[k.replace(/\|\d+$/, '')] = 1; pbuRefresh(); } }
function paBtn(c, label, js, title) { return '<button onclick="' + escHtml(js) + '"' + (title ? ' title="' + escHtml(title) + '"' : '') + ' style="margin-left:5px;font-size:10px;padding:1px 7px;border-radius:4px;border:1px solid ' + c + ';background:transparent;color:' + c + ';cursor:pointer;white-space:nowrap;">' + escHtml(label) + '</button>'; }
// Buttons for one check: its fix, Edit (open the row), Ignore. Keys are kept in PA_KEYS so no text goes into onclick.
function paBtns(i, c, row) {
  var n = PA_KEYS.push(chkKey(i.di, i.msg) + '|' + i.wi) - 1;
  return (i.fix ? paBtn(c, i.fixLabel || 'Fix', 'paFixKey(' + n + ')') : '')
    + (i.act === 'loads' ? paBtn(c, 'Fix loads', 'pbuLoadsOpen()') : '')
    + (row ? paBtn('#a5b4fc', '✎ Edit', 'paEditOpen(' + row.wi + ',' + row.di + ',' + row.bi + ',' + row.ei + ')', 'Change the row right here') : '')
    + paBtn('var(--text3)', 'Ignore', 'paIgnoreKey(' + n + ')', "It's on purpose — stop flagging it in this program");
}
// The box at the top of the day: checks that aren't about one row, each with its fix
function paDayChecksHTML(wi, di) {
  PA_KEYS = [];
  var mine = function (x) { return x.iss && (x.iss.rows || []).some(function (r) { return r.wi === wi && r.di === di; }); };
  var all = pbCheckRules(PB_STATE).filter(function (x) { return x.wi === wi && x.di === di; });
  var onRows = all.filter(mine).length, list = all.filter(function (x) { return !mine(x); });
  if (!list.length && !onRows) return '';
  return '<div id="pa-daybox" style="margin-bottom:10px;padding:8px 10px;border-radius:6px;background:rgba(245,158,11,0.06);border:1px solid rgba(245,158,11,0.25);">'
    + list.map(function (x) {
      var c = x.level === 'warn' ? '#fbbf24' : 'var(--text2)', i = x.iss || { di: di, wi: wi, msg: x.msg };
      return '<div style="font-size:10.5px;line-height:1.9;color:' + c + ';">' + (x.level === 'warn' ? '⚠ ' : 'ⓘ ') + escHtml(x.msg.replace(/^W\d+ \w+: /, '')) + paBtns(i, c, null) + '</div>';
    }).join('')
    + (onRows ? '<div style="font-size:10.5px;color:var(--text2);line-height:1.9;">↓ ' + onRows + ' check' + (onRows === 1 ? '' : 's') + ' on rows below — fix each one under its row</div>' : '') + '</div>';
}

// ── ✎ Edit the row right here ───────────────────────────────────────────────
// Change any field. "Same change in Weeks …" copies only the fields you changed, and only onto weeks where that
// field still says what this row said before — a week you set differently on purpose is left alone.
var PA_EDIT = null;
function paEditOpen(wi, di, bi, ei) {
  if (!PB_ACTIVE_DAY || PB_ACTIVE_DAY.weekIdx !== wi || PB_ACTIVE_DAY.dayIdx !== di) { if (typeof pbSelectWeek === 'function') pbSelectWeek(wi); pbOpenDay(wi, di); }
  var d = PB_STATE.weekData[wi].days[di], b = d && d.blocks[bi], ex = b && b.exercises[ei]; if (!ex) return;
  var ed = document.getElementById('pb-session-editor'), inp = ed && ed.querySelector('[data-pb-ex="' + bi + '-' + ei + '"]'), row = inp && inp.closest('.pbw-row'); if (!row) return;
  ed.querySelectorAll('.pa-edit').forEach(function (x) { x.remove(); });
  var spd = ex.type === 'speed' || b.blockType === 'speed';
  var F = spd ? [['sets', 'Sets', 50], ['reps', 'Reps', 62], ['distance', 'Distance', 72], ['pct', '%', 70], ['rest', 'Rest', 56]] : [['sets', 'Sets', 50], ['reps', 'Reps', 70], ['load', 'Load', 80], ['tempo', 'Tempo', 62], ['rest', 'Rest', 56]];
  var twins = pbwTwins(di, bi, ex).filter(function (t) { return t.ex !== ex; });
  PA_EDIT = { ex: ex, was: JSON.parse(JSON.stringify(ex)), twins: twins };
  var box = 'background:var(--bg3);border:1px solid var(--border2);border-radius:5px;padding:5px 6px;color:var(--text);font-size:11.5px;font-family:\'DM Mono\',monospace;';
  var after = row; while (after.nextElementSibling && /pbc-last|pa-flag/.test(after.nextElementSibling.className)) after = after.nextElementSibling;
  after.insertAdjacentHTML('afterend', '<div class="pa-edit" style="margin:0 0 10px 40px;padding:10px 12px;border:1px solid rgba(129,140,248,.55);border-radius:8px;background:rgba(99,102,241,.07);">'
    + '<div style="font-size:11px;font-weight:700;color:#c7d2fe;margin-bottom:7px;">✎ ' + escHtml(ex.name) + ' · Week ' + (wi + 1) + '</div>'
    + '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:flex-end;">' + F.map(function (f) { return '<label style="font-size:9.5px;color:var(--text3);display:flex;flex-direction:column;gap:3px;">' + f[1] + '<input data-pa="' + f[0] + '" value="' + escHtml(ex[f[0]] == null ? '' : ex[f[0]]) + '" style="' + box + 'width:' + f[2] + 'px;"></label>'; }).join('') + '</div>'
    + '<label style="font-size:9.5px;color:var(--text3);display:flex;flex-direction:column;gap:3px;margin-top:8px;">Notes<textarea data-pa="notes" rows="2" style="' + box + 'width:100%;box-sizing:border-box;font-family:inherit;resize:vertical;">' + escHtml(ex.notes || '') + '</textarea></label>'
    + '<div style="display:flex;gap:10px;align-items:center;margin-top:8px;flex-wrap:wrap;">' + (twins.length ? '<label style="font-size:11px;color:var(--text2);cursor:pointer;"><input type="checkbox" id="pa-every" checked> Same change in Week' + (twins.length > 1 ? 's ' : ' ') + twins.map(function (t) { return t.wi + 1; }).join(', ') + '</label>' : '')
    + '<span style="margin-left:auto;display:inline-flex;gap:8px;"><button onclick="paEditClose()" style="padding:5px 12px;background:none;border:1px solid var(--border2);border-radius:6px;color:var(--text3);font-size:11px;cursor:pointer;">Cancel</button><button id="pa-save" onclick="paEditSave()" style="padding:5px 14px;background:#6366f1;border:none;border-radius:6px;color:#fff;font-size:11px;font-weight:700;cursor:pointer;">Save</button></span></div></div>');
  var el = ed.querySelector('.pa-edit');
  el.addEventListener('keydown', function (e) { if (e.key === 'Escape') paEditClose(); if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA') { e.preventDefault(); paEditSave(); } });
  el.scrollIntoView({ block: 'center' }); var first = el.querySelector('[data-pa]'); if (first) first.focus();
}
function paEditClose() { PA_EDIT = null; document.querySelectorAll('.pa-edit').forEach(function (x) { x.remove(); }); }
function paEditSave() {
  var E = PA_EDIT, el = document.querySelector('.pa-edit'); if (!E || !el) return;
  var every = (el.querySelector('#pa-every') || {}).checked, ch = {}, n = 0, val = function (o, f) { return String(o[f] == null ? '' : o[f]).trim(); };
  el.querySelectorAll('[data-pa]').forEach(function (i) {
    var f = i.getAttribute('data-pa'), v = f === 'notes' ? i.value.trim() : pbwNorm(f, i.value, E.ex);
    if (val(E.was, f) !== v) ch[f] = v;
  });
  var put = function (e, f) { if (f === 'sets') pbwSet(e, 'sets', ch[f]); else e[f] = ch[f]; };
  Object.keys(ch).forEach(function (f) { put(E.ex, f); });
  if (every) E.twins.forEach(function (t) { var any = false; Object.keys(ch).forEach(function (f) { if (val(t.ex, f) === val(E.was, f)) { put(t.ex, f); any = true; } }); if (any) n++; });
  PA_EDIT = null; pbuRefresh();
  showStatus(Object.keys(ch).length ? '✓ Saved' + (n ? ' — and in ' + n + ' other week' + (n === 1 ? '' : 's') : '') : 'Nothing changed');
}
Hooks.on('pb:dayOpened', paDecorate, 'alignment flags');
