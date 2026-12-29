// ═══════════════════════════════════════════════════════════════════════════
// 🎬 Daily Play — the goal of the day, written the way Mark writes it (from the 60 notes he edited
// in Dec 2026): where he is in the phase → focus of the day → what changed from last week (or what
// is new in a new phase) → a short note to stick to the process.
//   dnNote(name, iso, x) → text.  x = dpDayAt(): { pb, wk, day, row }
// Everything it says comes from the program itself: same weekday last week (after a deload, the last
// full week), or the previous program for week 1 of a new phase. Used by dpDraft (js/daily-play.js).
// It never asks him to text or message back (lockout).
// ═══════════════════════════════════════════════════════════════════════════
var DN_PHASE = {
  accumulation: 'building the foundation: more reps, controlled tempo',
  intensification: 'heavier weights with fewer reps',
  realization: 'max strength and power',
  french: 'peak power: heavy, then explosive',
  inseason: 'staying strong and fresh',
  deload: 'recovering while you keep moving well'
};
var DN_CLOSE = {
  build: ['Keep stacking good days!', 'Intent with every rep.', 'Take the proper rest and attack each set.', 'Good day to get better.', 'Trust the process!', 'Keep building the foundation.', 'Keep up the good work!'],
  fresh: ['We will build throughout this phase. Trust the process!', 'Learn the movements and own every rep.', 'Build the foundation now!'],
  deload: ['Trust the process, this is where the work pays off.', 'Move well and recover. Keep stacking good days!', 'You should feel great coming out of this week. Trust the process!'],
  last: ['Finish strong!', 'Make it your best!', 'Finish the phase the right way. Keep stacking good days!'],
  easy: ['Keep stacking good days!', 'Recovery is part of the process.', 'Take care of the body and stick to the process.', 'The little things add up. Trust the process!']
};

// ── Reading a session ───────────────────────────────────────────────────────
function dnKey(s) { return String(s || '').trim().toLowerCase(); }
function dnName(s) { return String(s || '').replace(/\(?_+\s*yd\)?/gi, '').replace(/\([^)]*\)/g, '').replace(/^Mb\b/, 'MB').replace(/\bSa\b/, 'SA').replace(/(\w)- /g, '$1 ').replace(/\s*-+>\s*/g, ' to ').replace(/^Sprint\s+Decel\b/i, 'Sprint to Decel').replace(/\s{2,}/g, ' ').trim(); }
function dnExs(day) {
  var out = [];
  ((day && day.blocks) || []).forEach(function (b) {
    if (/^(prep|mobility|session-header)$/.test(b.blockType || '')) return;
    (b.exercises || []).forEach(function (e) { if (e && e.name && !e.rtpSkip) out.push({ e: e, b: b, kind: e.type === 'speed' ? mrSpeedKind(e) : 'lift' }); });
  });
  return out;
}
var DN_NOTMAIN = /jump|\biso\b|throw|toss|overcoming|yielding|jerk|rotation|plyo|push-?up|band assist|hip flexion|curl|raise|extension|plank/i;
var DN_COMPOUND = /squat|deadlift|\bdl\b|bench|press|lunge|clean|\brdl\b|\brow\b|pull-?up|chin-?up|pulldown|thrust/i;
var DN_BIG = /squat|deadlift|\bdl\b|bench|lunge|clean|\brdl\b/i;
// The lift the day is built on: the first loaded compound (squat, deadlift, bench, lunge, row)
function dnMain(day) {
  var c = dnExs(day).filter(function (o) { return o.kind === 'lift' && !/^(speed|esd)$/.test(o.b.blockType || '') && DN_COMPOUND.test(o.e.name) && !DN_NOTMAIN.test(o.e.name); });
  c = c.map(function (o, i) { return { o: o, i: i, p: String(o.e.pair || 'Z').charAt(0).toUpperCase() }; }).sort(function (a, b) { return a.p < b.p ? -1 : a.p > b.p ? 1 : a.i - b.i; }).map(function (q) { return q.o; });   // by pair: rows are not always saved in order
  var big = c.filter(function (q) { return DN_BIG.test(q.e.name); }), first = c[0];
  var o = first && (dnPct(first.e.load) != null || DN_BIG.test(first.e.name)) ? first : big[0];
  return o && (DN_BIG.test(o.e.name) || /\brow\b/i.test(o.e.name)) ? o.e : null;
}
function dnPct(v) { var m = String(v || '').match(/(\d+(?:\.\d+)?)\s*%/); return m ? +m[1] : null; }
// The sprint / agility work the warm-up leads into: the last free sprint of the speed block
function dnRun(day) {
  var L = dnExs(day).filter(function (o) { return /^(accel|maxv|curve|agility)$/.test(o.kind) && !/warm|dribble|shuffle|carioca/i.test(o.e.name); });
  return L.length ? L[L.length - 1].e : null;
}
function dnRx(e) {
  var s = e.sets && e.reps ? e.sets + 'x' + String(e.reps).replace(/\s*ea\b/, ' each') : '', p = dnPct(e.load), r = !p && /rpe/i.test(e.load || '') ? String(e.load) : '';
  return [s, p ? 'at ' + p + '%' : r ? 'at ' + r : ''].filter(Boolean).join(' ');
}
function dnList(a) { return a.length < 2 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; }
function dnTheme(day) {
  var l = [day.label, day.title, day.name].join(' ');
  if (/light speed/i.test(l)) return 'light';
  if (/mobility|recover|pails/i.test(l) && !/speed|tempo|bike|core|esd|lift \d/i.test(l)) return 'mob';
  if (/max\s*-?v|top speed/i.test(l)) return 'maxv';
  if (/curv|football routes|base ?run/i.test(l) && !/accel/i.test(l)) return 'curve';
  if (/agil|change of direction|\bcod\b/i.test(l)) return 'agility';
  if (/decel/i.test(l)) return 'decel';
  if (/curv/i.test(l)) return 'accelcurve';
  if (/accel/i.test(l)) return 'acc';
  if (/mb core|arms/i.test(l)) return 'core';
  if (/tempo|esd|condition|aerobic|bike/i.test(l) && !/full body/i.test(l)) return 'esd';
  return 'lift';
}
function dnSide(day) {
  var l = [day.label, day.title, day.name].join(' ');
  if (/dynamic effort/i.test(l)) return 'dynamic';
  if (/higher-rep/i.test(l)) return 'volume';
  if (/total body|\bTB lift|full body/i.test(l)) return 'total body';
  if (/upper|\bUB\b/i.test(l)) return 'UB';
  if (/lower|\bLB\b/i.test(l)) return 'LB';
  return '';
}

// ── Where he is ─────────────────────────────────────────────────────────────
function dnDayOf(wk, dn) { return ((wk && wk.days) || []).find(function (d) { return d.day === dn; }) || null; }
function dnLifts(day) { return TC.dayHasWork(day) && dnExs(day).some(function (o) { return o.kind === 'lift'; }) && !/^(mob|esd|core|light)$/.test(dnTheme(day)); }
// Same weekday last week; right after a deload, the last full week
function dnBefore(pb, wi, dn) {
  for (var w = wi - 1, skipped = false; w >= 0; w--) {
    if (mrIsDeload(pb.weekData[w]) && !mrIsDeload(pb.weekData[wi]) && w > 0) { skipped = true; continue; }
    var d = dnDayOf(pb.weekData[w], dn); return d && TC.dayHasWork(d) ? { day: d, wk: w, skipped: skipped } : null;
  }
  return null;
}
// The program he was on before this one (ended before this one starts, within 3 weeks)
function dnPrevProgram(name, pb) {
  var best = null;
  (typeof PROGRAM_ROWS !== 'undefined' ? PROGRAM_ROWS : []).forEach(function (r) {
    if (r.athlete !== name || !r.pb || !r.pb.startDate || !pb.startDate || r.pb === pb || r.pb.startDate >= pb.startDate) return;
    var sp = ofSpan(r); if (!sp || sp.end >= dpAdd(pb.startDate, 6) || sp.end < dpAdd(pb.startDate, -21)) return;
    if (!best || r.pb.startDate > best.startDate) best = r.pb;
  });
  return best;
}
function dnPhase(pb) {
  var p = String((pb.mrRules && pb.mrRules.phase) || pb.phase || '').toLowerCase();
  if (/french/i.test([p, pb.name, pb.phaseLabel].join(' '))) return 'french';
  return /transmut/.test(p) ? 'intensification' : p === 'restore' ? 'deload' : p;
}
function dnRampStart(name, iso) {
  var R = typeof rampData === 'function' ? rampData() : null, a = R && R.athletes && R.athletes[name], plan = a && R.plans && R.plans[a.group];
  return !!(plan && plan.length && plan[0][0] === iso);
}

// The main lift, against the same day last week (or alone when there is nothing to compare)
function dnLiftLine(day, main, was, deload) {
  var side = dnSide(day), head = (side ? side.charAt(0).toUpperCase() + side.slice(1) + ' lift' : 'Lift'), nm = dnName(main.name);
  var m0 = was && dnExs(was).map(function (o) { return o.e; }).find(function (e) { return dnKey(e.name) === dnKey(main.name); });
  if (!m0) return head + ' is built around the ' + nm + (was ? ', new from last week.' : '.');
  var now = dnRx(main), old = dnRx(m0), p = dnPct(main.load), q = dnPct(m0.load), up = p && q && p > q;
  var t = now && old && now !== old
    ? (deload && up ? 'Lighter week, but the ' + nm + ' still goes up to ' : head + ': ' + nm + (up ? ' goes up to ' : ' is ')) + now + ' (was ' + old + ').'
    : head + ' is built around the ' + nm + ', same numbers as last time, so own it.';
  if ((main.method || '') !== (m0.method || '') || (main.tempo && m0.tempo && main.tempo !== m0.tempo)) t += ' Look at how it is done, that changed.';
  return t;
}

// ── What changed from last week ─────────────────────────────────────────────
function dnChanges(day, was, main) {
  var A = dnExs(was), B = dnExs(day), out = [], skip = dnKey(main && main.name), had = {}, has = {};
  A.forEach(function (o) { had[dnKey(o.e.name)] = o.e; }); B.forEach(function (o) { has[dnKey(o.e.name)] = 1; });
  // new movements (drills and warm-ups don't count)
  var fresh = B.filter(function (o) { return o.kind !== 'drill' && dnKey(o.e.name) !== skip && !had[dnKey(o.e.name)]; }), gone = A.filter(function (o) { return o.kind !== 'drill' && !has[dnKey(o.e.name)]; });
  if (fresh.length === 1 && gone.length === 1) out.push(dnName(fresh[0].e.name) + ' replaces ' + dnName(gone[0].e.name) + '.');
  else if (fresh.length) out.push('New today: ' + dnList(fresh.slice(0, 3).map(function (o) { return dnName(o.e.name); })) + (fresh.length > 3 ? ', plus a few more' : '') + '.');
  // the main run: distance, reps or intensity
  var run = dnRun(day), r0 = run && had[dnKey(run.name)];
  if (r0) {
    var n = (parseInt(run.sets, 10) || 1) * (parseInt(run.reps, 10) || 1), n0 = (parseInt(r0.sets, 10) || 1) * (parseInt(r0.reps, 10) || 1), y = parseFloat(run.distance), y0 = parseFloat(r0.distance), bits = [];
    var yd = /yd/i.test(run.distance || '') && /yd/i.test(r0.distance || '');
    if (yd && y !== y0) bits.push(y + ' yd (was ' + y0 + ')');
    if (n !== n0) bits.push(n + (n === 1 ? ' rep' : ' reps') + ' (was ' + n0 + ')');
    var i = mrRowPct(run), i0 = mrRowPct(r0);
    if (i && i0 && i !== i0) bits.push(i + '% effort (was ' + i0 + '%)');
    if (bits.length) out.push(dnName(run.name) + ': ' + bits.slice(0, 2).join(', ') + '.');
  }
  return out;
}

// ── The note ────────────────────────────────────────────────────────────────
function dnFocus(day, main, deload, was) {
  var th = dnTheme(day), side = dnSide(day), names = dnExs(day).map(function (o) { return o.e.name; }).join(' | ');
  if (th === 'mob') return 'Mobility and recovery day. Do it with intent and you will come out feeling better.';
  if (th === 'esd') return /bike/i.test(names) && !/tempo/i.test(names) ? 'Conditioning day on the bike, build the engine. Mobility should have intent.' : 'Conditioning day' + (/tempo/i.test(names) ? ': smooth tempo runs to build the engine.' : ', build the engine.') + ' Mobility should have intent.';
  if (th === 'light') return 'Light speed and mobility. Smooth and relaxed, then get your mobility in.';
  if (th === 'core') return 'Core, arms and mobility fill in the gaps left out of the main lifts. Do it with intent.';
  var s = {
    maxv: 'Full dynamic warm-up for the max-velocity reps. Perfect mechanics, upright running' + (/float/i.test(names) ? ', and hold your speed during the float.' : '.'),
    acc: 'Today is acceleration: win your first three steps and drive out.',
    accelcurve: 'Today is acceleration with some curved running. Lean into the curve and accelerate through.',
    curve: 'Today is curved running. Lean into the curve and accelerate through.',
    decel: 'Speed emphasis is the decel: sprint through the distance, then stop as fast as possible.',
    agility: 'Today is agility: plant, sink the hips and re-accelerate, every rep crisp and fast.',
    lift: ''
  }[th] || '';
  var L = side === 'dynamic' ? 'The lift is a dynamic day, so move the weight fast.'
    : side === 'volume' ? 'Higher-rep lift to fill in the gaps with accessory work.'
    : main ? dnLiftLine(day, main, was, deload)
    : side && !deload ? side.charAt(0).toUpperCase() + side.slice(1) + ' lift, intent with every rep.' : th === 'lift' ? 'Strength day, intent with every rep.' : '';
  return [s, L].filter(Boolean).join(' ');
}
function dnNote(name, iso, x) {
  var dayN = Math.round(new Date(iso + 'T12:00:00').getTime() / 864e5), pick = function (k) { var a = DN_CLOSE[k]; return a[dayN % a.length]; };
  var ramp = dnRampStart(name, iso) ? 'Baseball ramp starts today, check the Baseball tab on your link.' : '';
  if (!x || !TC.dayHasWork(x.day)) return ['Recovery day. Sleep, hydrate and get some easy movement in.', ramp, pick('easy')].filter(Boolean).join(' ');
  var pb = x.pb, wi = pb.weekData.indexOf(x.wk), N = pb.weekData.length, dn = x.day.day, deload = mrIsDeload(x.wk), phase = dnPhase(pb);
  var easy = /^(mob|esd|core|light)$/.test(dnTheme(x.day)), main = easy || /^(dynamic|volume)$/.test(dnSide(x.day)) ? null : dnMain(x.day);
  var week = (x.wk.days || []).filter(TC.dayHasWork), first = week[0] === x.day, lifts = (x.wk.days || []).filter(dnLifts);
  var lastWeek = N > 1 && wi === N - 1, lastLift = lastWeek && !deload && lifts[lifts.length - 1] === x.day;
  var prev = wi === 0 ? dnPrevProgram(name, pb) : null, S = [], close = easy ? 'easy' : 'build';

  // 1. Where he is
  if (wi === 0 && phase === 'deload') { if (first) S.push('Deload week. Lighter on purpose, but intent with every rep.'); close = easy ? 'easy' : 'deload'; }
  else if (wi === 0) {
    if (first) {
      S.push('NEW PHASE! ' + (N > 1 ? 'The focus of this ' + N + '-week block is ' : 'The focus is ') + (DN_PHASE[phase] || 'building on the work you have put in') + '.');
      if (prev) {
        var full = prev.weekData.filter(function (w) { return !mrIsDeload(w); }), pw = full[full.length - 1];
        var was = pw ? pw.days.filter(dnLifts) : [];
        if (was.length && lifts.length && was.length !== lifts.length) S.push('You move to ' + lifts.length + ' lifts a week (' + lifts.map(function (d) { return d.day; }).join('/') + ').');
        var y1 = mrWeekSpeed(x.wk).total, y0 = pw ? mrWeekSpeed(pw).total : 0;
        if (y0 > 0 && y1 > y0 * 1.05) S.push('Running volume goes up.');
      }
    } else if (!easy) S.push('First week of the new phase.');
    if (!easy) close = 'fresh';
  } else if (deload) { S.push(first ? 'Deload week. Lighter on purpose, but intent with every rep.' : easy ? '' : 'Deload lift, still intent with every rep.'); if (!easy) close = 'deload'; }
  else if (lastLift) { S.push('Last lift of this phase.'); close = 'last'; }
  else if (lastWeek && first) S.push('Final week of the phase. This should be your best week.');
  else if (first) S.push('Week ' + (wi + 1) + ' of ' + N + '.');
  if (ramp) S.push(ramp);

  // 2. Focus of the day
  var b = wi > 0 ? dnBefore(pb, wi, dn) : null;
  S.push(dnFocus(x.day, main, deload, b && b.day));

  // 3. What changed
  var ch = [];
  if (wi === 0 && prev && phase !== 'deload' && !easy) {
    var seen = {}; prev.weekData.forEach(function (w) { (w.days || []).forEach(function (d) { dnExs(d).forEach(function (o) { seen[dnKey(o.e.name)] = 1; }); }); });
    var fresh = dnExs(x.day).filter(function (o) { return o.kind !== 'drill' && !seen[dnKey(o.e.name)] && dnKey(o.e.name) !== dnKey(main && main.name); }).map(function (o) { return dnName(o.e.name); });
    if (fresh.length) ch.push('New today: ' + dnList(fresh.slice(0, 3)) + (fresh.length > 3 ? ', plus a few more' : '') + '. Check the videos and the tempo.');
  } else if (wi > 0) {
    if (b) {
      ch = dnChanges(x.day, b.day, main).slice(0, 2);
      if (!ch.length && !main && !deload && !easy) ch.push('Same work as ' + (b.skipped ? 'Week ' + (b.wk + 1) : 'last week') + ', so do it better.');
    }
    // the heaviest this lift gets all phase
    var p = main && dnPct(main.load);
    if (p && !deload && !lastLift) {
      var others = pb.weekData.filter(function (w, i) { return i !== wi && !mrIsDeload(w); }).map(function (w) { var d = dnDayOf(w, dn), m = d && dnMain(d); return m && dnKey(m.name) === dnKey(main.name) ? dnPct(m.load) : null; }).filter(function (v) { return v != null; });
      if (others.length && others.every(function (v) { return v < p; })) ch.push('Heaviest ' + dnName(main.name) + ' of the phase, so push the weight.');
    }
  }
  // 4. Stick to the process
  var out = S.concat(ch, pick(close)).filter(Boolean).join(' ');
  return b && b.skipped ? out.replace(/\(was /g, '(Week ' + (b.wk + 1) + ' was ') : out;   // after a deload, say which week it compares to
}
