// ═══════════════════════════════════════════════════════════════════════════
// 📏 Realization · 6-day — a second Realization layout (Mark's answers, Dec 17 2026)
//   Day 1 (Mon) Acceleration + max upper      · resisted → free contrast, steal starts (10–25 yd, 4–8 working reps)
//   Day 2 (Tue) Max velocity + max lower      · flying 10s at 80–90% (10-yd build) + 2–3 Sprint-Fly-Float-Fly (40–60 yd total)
//   Day 3 (Wed) Mobility / recovery menu      · FRC, easy bike / walk, soft tissue + breathing, sauna / cold / pool
//   Day 4 (Thu) Curvilinear / football routes + Dynamic Effort total body (50–60% + bands / chains, jumps and throws 30–45%)
//   Day 5 (Fri) Accel / decel / agility + higher-rep total body (assistance only)
//   Day 6 (Sat) Tempo runs 8–10 × 100 yd at 65–70% + mobility      Day 7 (Sun) off
// Max days work up to a heavy DOUBLE, 93% in week 4. Week 3 is the deload. Always 4 weeks.
// The 4-day and 3-day Realization are unchanged: this is mrBuild({ phase: 'realization', days: 6 }).
// Prefix: rz6…  Loaded after js/my-rules.js and js/athlete-rules.js.
// ═══════════════════════════════════════════════════════════════════════════
var RZ6 = {
  // One row per max lift: reps and % of every set (last = the heavy double)
  max: [{ r: [3, 2, 2, 2], p: [70, 77, 82, 85] }, { r: [3, 2, 2, 2], p: [72, 80, 85, 89] }, { r: [3, 2, 2], p: [65, 73, 80], dl: true }, { r: [3, 2, 2, 2], p: [75, 83, 89, 93] }],
  de: { pct: [50, 55, 50, 60], sets: [6, 6, 4, 6], jump: [30, 35, 30, 45], power: [4, 4, 3, 4] },
  tempo: [8, 9, 6, 10], tempoPct: ['65%', '65–70%', '65%', '70%'],
  flyPct: ['80–85%', '85–90%', '80%', '90%'],
  accelYd: [10, 25]
};
// Library exercises this phase needs (added the first time it is built)
[
  ['COD/Agility', 'Football Routes', '', 'Slant, out, curl, post, corner, go — catch every ball, change the route each rep'],
  ['COD/Agility', 'Mirror Dodge', '', 'Partner leads, you mirror — react, do not guess; stick the last stop'],
  ['COD/Agility', 'First-Step Reads / Rundown', '', 'Baseball reads: react to the ball off the bat or the runner, win the first step, stop under control'],
  ['Mobility', 'Shoulder CARs', '', 'Slow, biggest circle you own, no rib or low-back movement'],
  ['Mobility', 'Easy Bike or Walk', '', 'Nose-breathing pace — you should finish fresher than you started'],
  ['Mobility', 'Foam Roll - General', '', 'Quads, glutes, calves, lats — slow passes, about 1 min each area'],
  ['Mobility', 'PAILs / RAILs Hip ER/IR Phase 1', '', 'Hold the stretch 1–2 min. PAILs: press into the floor 10 s. RAILs: pull deeper 10 s'],
  ['Squat Variations', 'Cable SL Hip Flexion (standing)', '', 'Drive the knee up against the cable, stay tall'],
  ['Mobility', '90/90 Breathing', '', 'Feet on the wall, long exhale through the mouth, ribs down'],
  ['Mobility', 'Sauna, Cold Tub or Pool', '', 'Pick one']
].forEach(function (e) { MR_NEW_EX.push(e); });

// % of 1RM works when the lift has its own 1RM link or is in his load-ratio table (Bb Bench Press has no link in the live library)
function rz6Linked(name) { var d = mrDbEx(name); return !!((d && d.liftKey) || (typeof loadRatioFor === 'function' && loadRatioFor(name))); }
function rz6Load(name, pct) { return rz6Linked(name) ? { load: pct + '%', notes: '' } : mrLoad(name, pct, ''); }
// Max press = his first bench / floor press in the pool (never a cable or machine press)
function rz6Press(pool, used) {
  var x = (pool.hpush || []).find(function (p) { return /bench press|floor press|barbell press/i.test(p.name) && !/band|overcoming|\biso\b|eccentric|pause|\bSA\b|alt /i.test(p.name); });
  if (!x) return mrPick(pool, 'hpush', used, { needKey: true });
  used[x.name] = 1; return x;
}
function rz6On(opt) { return !!opt && opt.phase === 'realization' && +opt.days === 6; }
function rz6X(name, pool, group) {
  var hit = group ? (pool[group] || []).find(function (p) { return p.name === name; }) : null;
  var d = mrDbEx(name), n = MR_NEW_EX.find(function (e) { return e[1] === name; });
  return hit || { name: name, cat: (d && d.cat) || (n && n[0]) || '' };
}
// First of the names that is in his pool or library, else the pool's first pick
function rz6Pick(names, pool, group, used) {
  for (var i = 0; i < names.length; i++) if (!used[names[i]] && ((pool[group] || []).some(function (p) { return p.name === names[i]; }) || mrDbEx(names[i]))) { used[names[i]] = 1; return rz6X(names[i], pool, group); }
  return mrPick(pool, group, used);
}

// ── Speed volume: picks up where the last phase left off, ≤ +10% a session ──
// Each entry: r, d (yd) and yd = that day's high-speed yards
function rz6Plans(start) {
  var prog = !start || start.src === 'program', from = function (k) { return start ? start.themes[k] : (function () { var p = mrSpeedPlan(k, 'intensification', 4)[3]; return [p.r, p.d]; })(); };
  var a0 = from('accel'), m0 = from('maxv'), g0 = from('agility'), out = { accel: [], maxv: [], curve: [], agility: [] }, lo = RZ6.accelYd[0], hi = RZ6.accelYd[1];
  // Day 1: 4 free reps (2 contrast + 2 steal starts) + 2 resisted = 6 working reps; the distance builds
  var cap = a0[0] * a0[1] * (prog ? 1.10 : 1), d = Math.max(lo, Math.min(hi, a0[1] + 5, Math.floor(cap / 4 + 1e-9)));
  // Day 2: flying 10s + Sprint-Fly-Float-Fly, the biggest combination inside the cap
  var mix = function (max) {
    var best = null;
    [2, 3, 4].forEach(function (f) { (max < 100 ? [1] : [2, 3]).forEach(function (s) { for (var y = 40; y <= 60; y += 5) { var t = f * 10 + s * y; if (t <= max + 0.5 && (!best || t > best.yd || (t === best.yd && f > best.fly))) best = { fly: f, r: s, d: y, yd: t }; } }); });
    return best || { fly: 2, r: 1, d: 40, yd: 60 };
  };
  var mv = mix(m0[0] * m0[1] * (prog ? 1.10 : 1));
  var cv = start ? mrSpeedPlanFrom(start, 'curve', 4) : mrSpeedPlan('curve', 'realization', 4), small = g0[0] * g0[1] < 75;
  for (var w = 0; w < 4; w++) {
    var dl = w === 2;
    if (dl) { out.accel.push({ r: 2, d: d, yd: 2 * d, sets: 1, dl: true }); out.maxv.push({ fly: 2, r: 1, d: 40, yd: 60, dl: true }); }
    else {
      if (w > 0) { d = Math.min(hi, Math.floor(d * 1.10 + 1e-9)); mv = mix(mv.yd * 1.10); }
      out.accel.push({ r: 4, d: d, yd: 4 * d, sets: 2 }); out.maxv.push(Object.assign({}, mv));
    }
    out.curve.push({ r: cv[w].r, d: cv[w].d, yd: cv[w].r * cv[w].d });
    var k = small ? [3, 3, 2, 4] : [4, 4, 3, 5], rt = { r: k[w], d: small ? 10 : 15 };
    out.agility.push({ route: rt, reps: k[w], r: 1, d: 0, yd: rt.r * rt.d + 3 * k[w] * 10 });
  }
  return out;
}
function rz6Speed(P, wi, pool, ctx) {
  var dl = wi === 2, pr = ctx.pr[wi], cap90 = ctx.eventAfter && wi === 3, pct = dl ? '85%' : pr ? '95–100%' : cap90 ? '≤ 90%' : '90%';
  var mph = function (f) { return ctx.best ? ' (~' + (ctx.best * f).toFixed(1) + ' mph)' : ''; };
  var tag = dl ? 'Deload — smooth, no timing pressure' : pr ? 'PR week — all-out' + (ctx.goal ? ' · goal ' + ctx.goal + ' mph' : '') + (ctx.best ? ' (best ' + ctx.best.toFixed(1) + ' mph)' : '') : cap90 ? 'Week before the event — stay ≤ 90%' + mph(0.9) : 'Sub-max week — 90%' + mph(0.9);
  var warm = function (used, extra) {
    var a = mrPick(pool, 'drill', used), b = mrPick(pool, 'drill', used);
    return [mrSpd(a, 'A', 2, 2, 10, '75%', ':30', 'Dynamic warm-up first' + (extra || '')), mrSpd(b, 'A', 2, 2, 10, '75%', ':30')];
  };
  var A = P.accel[wi], M = P.maxv[wi], C = P.curve[wi], G = P.agility[wi], u1 = {}, u2 = {}, u4 = {}, u5 = {};
  var one = warm(u1).concat([
    mrSpd(rz6Pick(['Sled Pull Sprint', 'Prowler Sprint', '1080 Sprint'], pool, 'resisted', u1), 'B', A.sets, 1, Math.min(15, A.d), dl ? 'Light' : 'Moderate', '1:30', 'Contrast: one resisted, then one free. Sled, band or 1080 — drive angle stays the same'),
    mrSpd(rz6Pick(['2pt Start (LSV)'], pool, 'accel', u1), 'B', A.sets, 1, A.d, pct, '2:30', 'Free sprint right after the resisted one · ' + tag),
    mrSpd(rz6Pick(['Steal Start (3 steps)'], pool, 'accel', u1), 'C', dl ? 1 : 2, 1, A.d, pct, '2:00', 'Steal starts — lead, read, go. Run through the full distance · ' + tag)]);
  var sfff = mrSpd(rz6Pick(['Build-Fly-Float-Fly'], pool, 'maxv', u2), 'C', 1, M.r, M.d, pct, '4:00', 'Sprint-Fly-Float-Fly, ' + M.d + ' yd total: sprint, fly, float (relax, hold speed), fly again · ' + tag);
  sfff.totalDist = 1;   // distance = the whole run, not the fly zone
  var two = warm(u2).concat([mrSpd(rz6Pick(['Fly (variation)'], pool, 'maxv', u2), 'B', 1, M.fly, 10, RZ6.flyPct[wi], '3:00', 'Flying 10s — 10-yd build, then 10 yd tall and relaxed at 80–90%'), sfff]);
  var four = warm(u4).concat([
    mrSpd(rz6Pick(['Curved Sprint (1st to 3rd)', 'Curve Sprint'], pool, 'curve', u4), 'B', 1, C.r, C.d, pct === '95–100%' ? '90–95%' : pct, '2:30', 'Run the bases arc: first to third, or home to second. Lean from the ankles, outside arm drives across'),
    mrSpd(rz6X('Football Routes', pool), 'C', 1, G.route.r, G.route.d, dl ? '80%' : '90%', '1:30', 'With a ball — change the route every rep; stop under control after the catch')]);
  var five = warm(u5).concat([
    mrSpd(rz6Pick(['Sprint (__yd) Decel (__yd)', 'Sprint-Cut-Decel'], pool, 'agility', u5), 'B', 1, G.reps, 10, dl ? '85%' : '90%', '1:30', 'Sprint to stick: 5–10 yd, then stop dead and hold 2 s — one decel for every accel'),
    mrSpd(rz6X('Mirror Dodge', pool), 'C', 1, G.reps, 10, dl ? '80%' : '90%', '1:30', 'Reactive: mirror, ball drop or partner cue — every rep ends in a stop'),
    mrSpd(rz6X('First-Step Reads / Rundown', pool), 'C', 1, G.reps, 10, dl ? '80%' : '90%', '1:30', 'Alternate first-step reads and rundowns')]);
  return { 1: one, 2: two, 4: four, 5: five };
}

// ── Lifts ───────────────────────────────────────────────────────────────────
// Heavy double: the load is the top set; setLoads = each set's share of it, so the phone shows the right weight per set
function rz6Max(x, wi, complex) {
  var W = RZ6.max[wi], top = W.p[W.p.length - 1], lo = rz6Load(x.name, top);
  var o = mrLift(x, 'A', W.r.length, W.r.join(','), lo.load, '10X0', complex ? '3:00' : ':20', (W.dl ? 'Deload — ' : 'Work up to a heavy double — ') + W.r.map(function (r, i) { return r + ' @ ' + W.p[i] + '%'; }).join(' · ') + (complex ? '. Complex — all lift sets first, then the jumps or throws' : '. Then 20 s to the contrast'));
  o.setLoads = W.p.map(function (p) { return Math.round(p / top * 1000) / 1000; });
  return o;
}
function rz6Lifts(wi, opt, pool, mains) {
  var n = RZ6.max[wi].r.length, D = RZ6.de, block = function () { var u = {}; Object.keys(mains).forEach(function (k) { if (mains[k]) u[mains[k].name] = 1; }); return u; };
  var u1 = block(), u2 = block(), u4 = block(), u5 = block(), acc = function (k, x, p, r) { return mrAcc(k, x, p, wi, r); };
  var push = opt.realPair === 'mb' || opt.realPair === 'loaded' ? rz6Pick(['Med Ball Chest Pass'], pool, 'fc_push_load', u1) : rz6Pick(['Plyo Push Up'], pool, 'fc_push_bw', u1);
  var jump = opt.realPair === 'loaded' ? mrPick(pool, 'fc_lo_load', u2) : mrPick(pool, 'fc_lo_bw', u2);
  var cue = opt.realPair === 'complex' ? 'Complex — after all the lift sets' : 'Contrast — max intent right after each heavy set';
  var row = function (x, r, s) { return mrLift(x, 'B', s, r, 'RPE 8', '20X0', '2:00', 'Heavy row — own the top position'); };
  var g1 = mrPick(pool, 'grip', u1), g5 = mrPick(pool, 'grip', u5);
  var one = [rz6Max(mains.hpush, wi, opt.realPair === 'complex'), mrLift(push, 'A', n, '3', /MB|Ball/i.test(push.name) ? 'Heavy ball' : 'BW', 'X', '3:00', cue),
    row(mains.hpull, wi === 2 ? '5' : '4–6', wi === 2 ? 2 : 4), mrLift(mrPick(pool, 'core', u1), 'B', wi === 2 ? 2 : 3, '8ea', 'BW', '', '1:00'),
    acc('d', mrPick(pool, 'shoulder', u1), 'C'), acc('d', mrPick(pool, 'shoulder', u1), 'C'),
    acc('e', g1, 'D', mrGripReps(g1)), acc('e', mrPick(pool, 'core', u1), 'D', '8ea')];
  var sq = rz6Max(mains.squat, wi, opt.realPair === 'complex'), two = [sq, mrLift(jump, 'A', n, '3', opt.realPair === 'loaded' ? '10–20% BW' : 'BW', 'X', '3:00', cue),
    acc('c', rz6Pick(['Nordic Curl'], pool, 'ham', u2), 'B', '4–6'), acc('c', rz6Pick(['Goblet Lateral Lunge', 'Lateral Lunge (deficit)'], pool, 'single', u2), 'B', '6–8ea'),
    acc('d', rz6Pick(['Half Kneeling Cable Chop', 'Cable Wood Chop', 'Landmine Rotations'], pool, 'core', u2), 'C', '8ea'), acc('d', rz6X('Cable SL Hip Flexion (standing)', pool), 'C', '8–10ea'),
    acc('d', rz6Pick(['Barbell Hip Thrust', 'Bb Hip Bridge'], pool, 'ham', u2), 'D', '8–10'), acc('d', rz6Pick(['Copenhagen Plank'], pool, 'remedial', u2), 'D', '20 s ea')];
  [['Hamstring', 2], ['Frontal plane', 3], ['Transverse plane', 4], ['Hip flexion', 5], ['Hip extension', 6], ['Adductor', 7]].forEach(function (t) { if (two[t[1]]) two[t[1]].notes = t[0]; });
  // Day 4: Dynamic Effort — speed pull + speed bench with bands / chains, then jumps and throws at 30–45%, then sled contrast
  var tb = rz6X('Trap Bar Deadlift', pool, 'hinge'), de = function (x, reps, ext) { var l = rz6Load(x.name, D.pct[wi]), o = mrLift(x, 'A', D.sets[wi], reps, l.load, '10X0', '1:00', 'Dynamic effort — bar speed is the goal; slows down → take weight off' + (l.notes ? ' · ' + l.notes : '')); o.ext = ext; return o; };
  var jx = rz6Pick(['Trap Bar Counter Movement Jump', 'Trap Bar Squat Jump', 'Trap Bar Jumps'], pool, 'fc_lo_load', u4);
  var four = [de(tb, '2', 'Light bands'), de(mains.hpush, '3', 'Chains'),
    mrLift(jx, 'B', D.power[wi], '3', D.jump[wi] + '% of trap bar DL', 'X', '1:00', 'Loaded jump, 30–45% — or swap in a hang clean or high pull'), mrLift(rz6Pick(['Mb Ovhd Toss'], pool, 'mb', u4), 'B', D.power[wi], '3', '8–12 lb', 'X', '1:30', 'Max-intent throw'),
    mrLift(rz6X('Prowler Push', pool, 'single'), 'C', D.power[wi], '15yd', 'Heavy', 'X', ':20', 'Contrast — heavy push, strip weight, then the drag'), mrLift(rz6X('Reverse Sled March', pool), 'C', D.power[wi], '15yd', 'Moderate', '', '2:00', 'Drag back, fast feet')];
  // Day 5: higher reps, assistance only
  var five = [acc('c', rz6Pick(['RFE Split Squat (DB)', 'Db Split Squat'], pool, 'single', u5), 'A', '8–12ea'), acc('c', rz6Pick(['Db Incline Bench Press', 'Incline DB Press', 'Neutral Grip DB Bench Press'], pool, 'hpush', u5), 'A'),
    acc('c', rz6Pick(['Bb RDL', 'Split Stance DB RDL'], pool, 'ham', u5), 'B'), acc('c', rz6Pick(['Lat Pulldown', 'Chest Supported DB Row'], pool, 'vpull', u5), 'B'),
    acc('d', rz6Pick(['Powell Raise', 'DB Lateral Raise'], pool, 'shoulder', u5), 'C'), acc('d', rz6X('DB Hammer Curl', pool), 'C'),
    acc('d', rz6X('Rope Pushdown', pool), 'D'), acc('d', rz6Pick(['Cable External Rotation', 'Band External Rotation'], pool, 'shoulder', u5), 'D'),
    acc('e', g5, 'E', mrGripReps(g5)), acc('e', mrPick(pool, 'core', u5), 'E', '8ea')];
  return { 1: one.filter(Boolean), 2: two.filter(Boolean), 4: four.filter(Boolean), 5: five.filter(Boolean) };
}
function rz6Mob(name, pair, sets, reps, rest, notes) { return mrLift(rz6X(name, {}), pair, sets, reps, 'BW', '', rest || '', notes || ''); }
function rz6Recovery() {
  return [
    { blockType: 'mobility', label: 'Option 1 · FRC — CARs, PAILs / RAILs', exercises: [
      rz6Mob('Quadruped Hip CARs', 'A', 2, '3ea', ':15', 'Slow, biggest circle you own'), rz6Mob('Shoulder CARs', 'A', 2, '3ea', ':15', 'Ribs down, no low-back movement'),
      rz6Mob('PAILs / RAILs Hip ER/IR Phase 1', 'B', 2, '2ea', ':30', 'PAILs / RAILs: hold the stretch 1–2 min, push into the floor 10 s, then pull deeper 10 s'), rz6Mob('HK Dorsiflexion P/R', 'B', 2, '2ea', ':30', 'PAILs / RAILs: push 10 s, then pull deeper 10 s')] },
    { blockType: 'mobility', label: 'Option 2 · Easy bike or walk', exercises: [rz6Mob('Easy Bike or Walk', 'A', 1, '15–20 min', '', 'Conversation pace')] },
    { blockType: 'mobility', label: 'Option 3 · Soft tissue + breathing', exercises: [rz6Mob('Foam Roll - General', 'A', 1, '8–10 min', '', 'Foam roll or ball — quads, glutes, calves, lats'), rz6Mob('90/90 Breathing', 'A', 2, '5 breaths', ':30', 'Long exhale')] },
    { blockType: 'mobility', label: 'Option 4 · Sauna, cold tub or pool', exercises: [rz6Mob('Sauna, Cold Tub or Pool', 'A', 1, '10–15 min', '', 'Pick one')] }
  ];
}

// ── Build ───────────────────────────────────────────────────────────────────
function rz6Build(opt) {
  var pool = mrPool(), mu = {}, best = null;
  var mains = { squat: mrPick(pool, 'squat', mu, { needKey: true }), hpush: rz6Press(pool, mu), hpull: mrPick(pool, 'hpull', mu) };
  try { var mss = typeof mtMSS === 'function' ? mtMSS(opt.athlete) : null; if (mss) best = mss.v * 2.237; } catch (e) { __errLog.caught(e, 'realization 6-day top speed'); }
  var start = mrSpeedStart(opt.athlete, opt.startLevel), P = rz6Plans(start), ctx = { pr: mrPrWeeks(4, opt.eventAfter), eventAfter: !!opt.eventAfter, goal: opt.goal || null, best: best };
  var W = [];
  for (var wi = 0; wi < 4; wi++) {
    var S = rz6Speed(P, wi, pool, ctx), L = rz6Lifts(wi, opt, pool, mains), dl = wi === 2;
    var day = function (d, label, sp, spLabel, liftLabel) { return { day: d, type: 'lift', label: label, blocks: [{ blockType: 'speed', label: '⚡ ' + spLabel, exercises: S[sp].filter(Boolean) }, { blockType: 'lift', label: liftLabel, exercises: L[sp] }] }; };
    W.push({ week: wi + 1, isDeload: dl, label: 'W' + (wi + 1) + ' Realization' + (dl ? ' · Deload' : '') + (ctx.pr[wi] ? ' · Speed PR week' : '') + (opt.eventAfter && wi === 3 ? ' · Pre-event' : ''), progMod: { label: 'W' + (wi + 1), sets: 1, reps: 1, load: 1 },
      days: [
        day('Mon', 'Day 1 · Acceleration + Max upper', 1, 'Acceleration', 'Max upper — heavy double'),
        day('Tue', 'Day 2 · Max velocity + Max lower', 2, 'Max velocity', 'Max lower — heavy double'),
        { day: 'Wed', type: 'recovery', label: 'Day 3 · Mobility / Recovery — pick 2 or 3', blocks: rz6Recovery() },
        day('Thu', 'Day 4 · Curvilinear / Football routes + Dynamic Effort total body', 4, 'Curvilinear / Football routes', 'Dynamic Effort — total body'),
        day('Fri', 'Day 5 · Accel / Decel / Agility + Higher-rep total body', 5, 'Accel / Decel / Agility', 'Higher-rep total body — assistance only'),
        { day: 'Sat', type: 'speed', label: 'Day 6 · Tempo runs + Mobility', blocks: [
          { blockType: 'speed', label: '⚡ Tempo runs', exercises: [mrSpd(rz6X('Tempo Runs', pool, 'tempo'), 'A', 1, RZ6.tempo[wi], 100, RZ6.tempoPct[wi], '1:00', 'Walk-back rest. Smooth and relaxed — never a sprint')] },
          { blockType: 'mobility', label: 'Mobility', exercises: [rz6Mob('Hip 90/90 Series', 'A', 2, '5ea', ':15'), rz6Mob('T-Spine Wall Walks', 'A', 2, '5', ':15'), rz6Mob('Supine Hamstring P/R', 'B', 2, '2ea', ':15'), rz6Mob('HK Dorsiflexion P/R', 'B', 2, '2ea', ':15')] }] },
        { day: 'Sun', type: 'off', label: 'OFF', blocks: [] }] });
  }
  if (opt.pitcher) mrPitcherSwap(W);
  rz6Tidy(W);
  var names = {}; W.forEach(function (w) { w.days.forEach(function (d) { d.blocks.forEach(function (b) { b.exercises.forEach(function (e) { names[e.name] = 1; }); }); }); });
  mrEnsureExercises(names);
  return { athlete: opt.athlete || '(Sandbox)', phase: 'realization', weeks: 4, progression: 'linear', activeWeek: 0, weekData: W,
    mrRules: { phase: 'realization', days: 6, pitcher: !!opt.pitcher, advanced: !!opt.advanced, method: '', fcStyle: 'classic', realPair: opt.realPair || 'bw', eventAfter: !!opt.eventAfter, speedStart: start ? start.label : 'Off-season chain (sandbox)', built: new Date().toISOString() } };
}
// Bands / chains only belong on a barbell or trap bar — drop them when a swap makes it dumbbells, a landmine or a cable
function rz6Tidy(W) {
  (W || []).forEach(function (w) { (w.days || []).forEach(function (d) { (d.blocks || []).forEach(function (b) { (b.exercises || []).forEach(function (e) { if (e && e.ext && /\bdb\b|dumbbell|landmine|cable|push-?up|\bmb\b/i.test(e.name || '')) delete e.ext; }); }); }); });
}
Hooks.transform('mt:template', function (st) { if (st && st.mrRules && st.mrRules.days === 6) rz6Tidy(st.weekData); return st; }, 'realization 6-day · bands after swaps');
Hooks.transform('send:prepare', function (pre) { if (pre && pre.st && pre.st.mrRules && pre.st.mrRules.days === 6) rz6Tidy(pre.st.weekData); return pre; }, 'realization 6-day · bands after swaps');
