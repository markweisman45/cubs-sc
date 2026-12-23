// ═══════════════════════════════════════════════════════════════════════════
// ⚡ Speed session rules — what a speed day looks like when Mark programs it
//   Taken row by row from the programs he built and sent (Oct–Dec 2026: Accumulation 1 and
//   Intensification, position player and pitcher) and his Realization template / Spring Ramp:
//   A warm-up drills for that day's theme → B bounds / hops → C–E the main sprints, short to
//   resisted, plus his mobility / bike / tempo days between lifts. MR_RULES still decides HOW MUCH: the yards come from ctx.plans
//   (+10% cap, start from his last program, week-3 deload, PRs every other week). This file
//   only decides WHICH rows carry them.
//   • Fixed row  [names, pair, sets by week, reps, distance, %, rest, cue]
//   • Main row   { k: kind, n: names, p: pair, r: [min, usual, max], d: [min, usual, max], … }
//     Main rows of one kind share that kind's planned yards, in 5-yd steps. `opt` = can be dropped.
//   • names = first one in his library that he hasn't hidden (✕) in the exercise pool.
//   • He can replace any session with one he built: My Rules → Speed sessions (cubs_sc_speed_sessions_v1).
// Prefix: ssn…  Loaded after js/my-rules.js.
// ═══════════════════════════════════════════════════════════════════════════
var SSN = { key: 'cubs_sc_speed_sessions_v1', phase: 'realization' };
var SSN_WK = { warm: [2, 2, 1, 3, 3], hold: [2, 2, 1, 2, 2], one: [1, 1, 1, 1, 1] };
var SSN_X = {
  ankle1: [['Dribbles (Ankle)'], 'A', SSN_WK.hold, 2, '10yd', '75%', ':30', 'Fast, stiff ankle contacts'],
  askip: [['A-Skip'], 'A', SSN_WK.hold, 2, '10yd', '75%', ':30', 'Tall posture, knee to hip height, pawing action'],
  ankleV: [['Dribbles (Ankle)'], 'A', SSN_WK.hold, 1, '10yd', '70%', ':30', 'Rhythmic, stiff ankle contact'],
  calfV: [['Dribbles (Calf)'], 'A', SSN_WK.hold, 1, '10yd', '70%', ':30', 'Drive the ball of the foot'],
  kneeV: [['Dribbles (Knee)'], 'A', SSN_WK.hold, 1, '20yd', '80%', ':30', 'Cycle knees to hip height, quick ground contact'],
  skipV: [['Power Skips- Height'], 'A', SSN_WK.hold, 1, '20yd', '90%', ':30', 'Drive the knee up, explode off the ground'],
  skip: [['Power Skips- Height'], 'B', SSN_WK.hold, 2, '20yd', '85%', ':30', 'Max height each skip, triple extension'],
  broad: [['Broad Jump W/Catch', 'Broad Jump W/ Stick', 'Broad Jump'], 'B', SSN_WK.hold, 3, '10yd', '100%', '1:00', 'Load the hinge, explode out, stick it'],
  shuffle: [['Lateral Shuffle'], 'A', SSN_WK.hold, 1, '10yd', '70%', ':30', 'Low athletic base, drive off the outside foot'],
  carioca: [['Carioca'], 'A', SSN_WK.one, 1, '20yd', '75%', ':30', 'Tall hips, fast hip rotation, quiet arms'],
  latHop: [['SL Lateral Hop'], 'B', SSN_WK.hold, 3, '5yd', '75%', ':30', 'Stick each landing 1 s'],
  heiden: [['Heiden W/ Catch'], 'B', SSN_WK.hold, 3, '10yd', '80%', ':45', 'Max lateral distance, freeze the landing']
};
var SSN_STARTS = { k: 'accel', n: ['2pt Start (LSV)'], rest: '1:30', note: '45° lean, aggressive first 3 steps' };
function ssnMain(base, o) { return Object.assign({}, base, o); }
var SSN_CURVE = { k: 'curve', n: ['Curve Sprint', 'Curved Sprint (1st to 3rd)'], p: 'E', r: [1, 2, 4], d: [15, 30, 40], rest: '2:30', note: 'Lean in from the ankles, outside arm drives across' };
var SSN_SNAKE = { k: 'curve', n: ['Snake Sprint', 'Curve Sprint'], cat: 'Curvilinear', p: 'E', r: [1, 3, 5], d: [15, 20, 25], rest: '1:00', note: 'Drive through each cut, don\'t float the curves' };
var SSN_REAL = {
  accel: [SSN_X.ankle1, SSN_X.askip, SSN_X.skip, SSN_X.broad,
    ssnMain(SSN_STARTS, { p: 'C', r: [2, 6, 8], d: [10, 10, 15], rest: '2:00' }),
    [['Prowler Sprint', 'Sled Pull Sprint'], 'D', [3, 3, 2, 3, 3], 1, '10yd', '100%', '2:30', 'Lighter than intensification — speed of the push, not the load'],
    [['1080 Sprint', 'Resisted Sprint (sled or band)'], 'E', [3, 4, 2, 4, 4], 1, '10yd', '95%', '2:30', 'Minimal resistance, close to a free sprint']],
  maxv: [SSN_X.ankleV, SSN_X.calfV, SSN_X.kneeV, SSN_X.skipV,
    { k: 'maxv', n: ['Wickets'], p: 'B', r: [1, 2, 3], d: [20, 30, 30], rest: '3:00', pct: '90%', opt: 1, note: 'Front-side mechanics, set to his stride length' },
    { k: 'maxv', n: ['Build-Fly-Float-Fly'], p: 'C', r: [1, 2, 4], d: [20, 30, 40], rest: '4:00', main: 1, total: 1, note: 'Distance is the whole run: build, fly, float, fly' }],
  agility: [SSN_X.shuffle, SSN_X.carioca, SSN_X.latHop, SSN_X.heiden,
    { k: 'agility', n: ['Pro Agility Test', 'Pro Agility (5-10-5)'], p: 'C', r: [1, 3, 4], d: [20, 20, 20], rest: '2:30', note: 'Sharp plant and drive, low hips' },
    { k: 'agility', n: ['Sprint-Cut-Decel'], p: 'D', r: [1, 2, 3], d: [10, 20, 20], rest: '2:00', opt: 1, note: 'Full acceleration, then stop within 3 steps' }],
  accelcurve: [SSN_X.ankle1, SSN_X.askip, SSN_X.skip, SSN_X.broad,
    ssnMain(SSN_STARTS, { p: 'C', n: ['Ground Start Chaser Variations', '2pt Start (LSV)'], r: [2, 6, 8], d: [10, 10, 15], rest: '2:00', note: 'Ground start, 45° body angle at push-off' }),
    [['1080 Sprint', 'Resisted Sprint (sled or band)'], 'D', [3, 4, 2, 4, 4], 1, '10yd', '95%', '2:30', 'Minimal resistance, close to a free sprint'], SSN_CURVE],
  agilitycurve: null, acceldecel: null
};
SSN_REAL.agilitycurve = SSN_REAL.agility.concat([SSN_CURVE]);
SSN_REAL.acceldecel = [
  ssnMain(SSN_STARTS, { p: 'A', n: ['Ground Start Chaser Variations', '2pt Start (LSV)'], r: [2, 4, 8], d: [10, 10, 15], note: 'Ground start, 45° body angle at push-off' }),
  [['Prowler Push', 'Sled Push'], 'B', [3, 4, 2, 4, 4], 1, '6yd', '95%', '2:00', 'Drive the ground back, not the sled forward'],
  [['SL Horizontal Hop Test (10Yds Time)', 'SL Horizontal Hop'], 'C', SSN_WK.one, '1ea', '10yd', '100%', '1:00', 'Max horizontal intent, stick the last one'],
  { k: 'agility', n: ['Sprint (__yd) Decel (__yd)', 'Sprint-Cut-Decel'], p: 'D', r: [1, 3, 6], d: [10, 20, 20], rest: '1:30', note: 'Stop under control' }, SSN_SNAKE];
var SSN_SEED = {
  accumulation: {
    accel: [SSN_X.ankle1, SSN_X.askip, SSN_X.skip, SSN_X.broad,
      ssnMain(SSN_STARTS, { p: 'C', r: [2, 4, 8], d: [10, 10, 15], rest: '1:00' }),
      [['Prowler Sprint', 'Sled Pull Sprint'], 'D', [4, 4, 2, 5, 5], 1, '10yd', '100%', '1:30', 'Moderate load (25–30% BW), low handles, drive posture'],
      [['1080 Sprint', 'Resisted Sprint (sled or band)'], 'E', [4, 5, 3, 6, 6], 1, '5yd', '95%', '2:00', 'Drive the knee, push the ground away']],
    maxv: [SSN_X.ankleV, SSN_X.calfV, SSN_X.kneeV, SSN_X.skipV,
      { k: 'maxv', n: ['Upright PVC Run'], p: 'B', r: [1, 2, 3], d: [15, 20, 20], rest: '1:30', pct: '80%', opt: 1, note: 'PVC across the shoulders locks out the arms, pure leg cycling' },
      { k: 'maxv', n: ['Wickets'], p: 'C', r: [1, 2, 3], d: [20, 30, 30], rest: '2:00', pct: '85%', opt: 1, note: 'Front-side mechanics, set to his stride length' },
      { k: 'maxv', n: ['Build Ups'], cat: 'Max Velocity Running', p: 'D', r: [1, 2, 5], d: [15, 15, 25], rest: '3:00', main: 1, note: 'Build the first third, then fly' }],
    agility: [SSN_X.shuffle, SSN_X.carioca, SSN_X.latHop, [['SL Medial Hop'], 'B', SSN_WK.hold, 3, '5yd', '75%', ':30', 'Drive off the big toe, land soft'], SSN_X.heiden,
      [['8 Vector Cuts'], 'C', SSN_WK.one, 2, '10yd', '85%', '1:00', 'React to the signal, plant hard on the outside foot'],
      { k: 'agility', n: ['Shuffle To Sprint'], cat: 'COD/Agility', p: 'D', r: [1, 2, 3], d: [15, 15, 20], rest: '1:00', opt: 1, note: 'Sharp weight transfer from shuffle to sprint' },
      { k: 'agility', n: ['Sprint-Cut-Decel'], p: 'D', r: [1, 3, 6], d: [10, 20, 20], rest: '1:30', note: 'Full acceleration, then stop within 3 steps' }],
    accelcurve: [
      ssnMain(SSN_STARTS, { p: 'A', n: ['Ground Start Chaser Variations', '2pt Start (LSV)'], r: [2, 4, 8], d: [10, 10, 15], note: 'Ground start, 45° body angle at push-off' }),
      [['Band Assisted Sprint'], 'B', [3, 3, 2, 3, 3], 1, '10yd', '90%', '2:00', 'Drive the ground back, not down', 'opt'],
      [['Prowler Push', 'Sled Push'], 'B', [3, 3, 2, 4, 4], 1, '10yd', '90%', '2:00', 'Drive the ground back, not the sled forward', 'alt'],   // stands in when his sprint volume is too low for the assisted sprints
      [['SL Horizontal Hop Test (10Yds Time)', 'SL Horizontal Hop'], 'C', SSN_WK.one, '1ea', '10yd', '100%', '1:00', 'Max horizontal intent, stick the last one'],
      [['Sprint (__yd) Decel (__yd)', 'Sprint-Cut-Decel'], 'D', [2, 2, 1, 3, 3], 1, '15yd', '95%', '1:30', 'Stop under control'], SSN_SNAKE],
    acceldecel: SSN_REAL.acceldecel
  },
  intensification: {
    accel: [
      [['Dribbles (Calf)'], 'A', SSN_WK.hold, 2, '10yd', '75%', ':30', 'Drive the ball of your foot into the ground'],
      [['Dribbles (Knee)'], 'A', SSN_WK.hold, 2, '20yd', '75%', ':30', 'Drive the knee, push the ground away'],
      [['Bound To Sprint'], 'B', SSN_WK.hold, 2, '20yd', '85%', ':30', 'Explode off the bound and drive through'],
      [['HK Broad Jump (DL land)', 'Broad Jump W/Catch'], 'B', SSN_WK.hold, '2ea', '10yd', '100%', '1:00', 'Stick the landing, load your hips back'],
      ssnMain(SSN_STARTS, { p: 'C', n: ['Steal Start (3 steps)', 'Push-Up Start'], np: ['Push-Up Start', 'Steal Start (3 steps)'], r: [1, 3, 4], d: [10, 10, 15], opt: 1, note: 'Max intent from the first step' }),
      ssnMain(SSN_STARTS, { p: 'D', r: [1, 3, 6], d: [10, 10, 15], rest: '2:00' }),
      [['Resisted Sprint (sled or band)', '1080 Sprint'], 'E', [3, 4, 3, 5, 5], 1, '10yd', '95%', '2:00', '15% BW. Drive the ground back, not down']],
    maxv: [SSN_X.calfV,
      [['Dribbles (Knee)'], 'A', SSN_WK.hold, 1, '10yd', '70%', ':30', 'Drive the knee up, snap it down fast'],
      [['Rudiment Hop Series'], 'A', SSN_WK.hold, '5ea', '20yd', '80%', ':30', 'Extensive, stiff and bouncy'],
      [['SL Horizontal Hop'], 'A', SSN_WK.hold, '5ea', '10yd', '90%', ':30', 'Stick the landing, then explode forward again'],
      { k: 'maxv', n: ['Upright PVC Run'], p: 'B', r: [1, 2, 3], d: [15, 15, 20], rest: '1:30', pct: '82%', opt: 1, note: 'PVC across the shoulders, pure leg cycling' },
      { k: 'maxv', n: ['Build Ups'], cat: 'Max Velocity Running', p: 'C', r: [1, 2, 3], d: [15, 20, 30], rest: '2:30', pct: '88%', opt: 1, note: 'Drive the ground back, build gradually' },
      { k: 'maxv', n: ['Build-Fly-Float-Fly'], p: 'D', r: [1, 2, 3], d: [20, 30, 40], rest: '3:30', main: 1, total: 1, note: 'Distance is the whole run: build, fly, float, fly' }],
    agility: [SSN_X.shuffle, SSN_X.carioca,
      [['Double Skater Bound (lateral)', 'SL Lateral Hop'], 'B', SSN_WK.hold, 3, '5yd', '75%', ':30', 'Stick and brace, don\'t let the trunk tilt'],
      [['Double Skater Bound (medial)', 'SL Medial Hop'], 'B', SSN_WK.hold, 3, '10yd', '80%', ':45', 'Stick the landing, load the hip, explode out'],
      [['Lateral Bound to SL Hop', 'Heiden W/ Catch'], 'B', SSN_WK.hold, 2, '10yd', '88%', '1:00', 'Stick it, then explode off one leg'],
      [['8 Vector Double Cuts', '8 Vector Cuts'], 'C', SSN_WK.hold, 2, '10yd', '88%', '1:00', 'Explode out of the cut, don\'t drift in'],
      [['Mirror Dodge'], 'D', SSN_WK.hold, 1, '10yd', '95%', '2:00', 'Stay low and react to the hips'],
      [['Football Routes', 'Sprint-Cut-Decel'], 'E', SSN_WK.hold, 4, '10yd', '90%', '1:30', 'Short-side routes, change it every rep']],
    accelcurve: [
      [['Rudiment Hop Series'], 'A', SSN_WK.hold, 2, '10yd', '75%', ':30', 'Land stiff, explode out fast and low'],
      [['Broad Jump-->Vertical Jump', 'Broad Jump W/Catch'], 'A', SSN_WK.hold, 2, '6yd', '75%', ':30', 'Stick the landing, then explode straight up'],
      [['Split Jump W/Catch'], 'B', SSN_WK.hold, '5ea', '20yd', '85%', ':30', 'Land soft, explode back up with intent'],
      [['Dl Horizontal Jump SL Land', 'Broad Jump W/Catch'], 'B', SSN_WK.hold, '3ea', '10yd', '85%', '1:00', 'Stick it on one leg, stay tall'],
      [['Resisted Curve Sprint', 'Curve Sprint'], 'C', [3, 3, 2, 3, 3], '1ea', '15yd', '85%', '2:00', 'Drive through the arc, stay low and powerful'],
      [['Assisted Sprint to Decel'], 'D', SSN_WK.hold, 1, '8yd', '92%', '2:30', 'Absorb the brakes with your whole body'],
      [['Sprint (__yd) Decel (__yd)', 'Sprint-Cut-Decel'], 'E', [3, 3, 2, 4, 4], 1, '20yd', '95%', '1:30', 'Stop under control']],
    acceldecel: SSN_REAL.acceldecel
  },
  realization: SSN_REAL, french: SSN_REAL
};
SSN_SEED.accumulation.agilitycurve = SSN_SEED.accumulation.agility.concat([SSN_SNAKE]);
SSN_SEED.intensification.agilitycurve = SSN_SEED.intensification.agility.concat([
  [['Resisted Curve Sprint', 'Curve Sprint'], 'F', [2, 2, 1, 2, 2], '1ea', '15yd', '85%', '2:00', 'Drive through the arc, stay low and powerful']]);
// Days between lifts (Mark, Dec 23). 4-day: Wed mobility · Sat tempos + mobility.
// 3-day: Tue assault bike + mobility · Thu PAILs / RAILs · Sat tempos + mobility.
// t = tempo [sets, reps] by week (tp = pitchers); bike sets by week × 8. PAILs / RAILs video phase follows the training phase.
var SSN_ESD = {
  accumulation: { t: [[2, 6], [2, 7], [1, 6], [3, 5], [3, 5]], tp: [[1, 10], [1, 12], [1, 8], [2, 7], [2, 7]], pct: '65%', bike: [1, 2, 1, 2, 2], on: '20s', note: '20 s on / 10 s off, 3 min between sets', pr: 1 },
  intensification: { t: [[1, 10], [1, 12], [1, 6], [1, 12], [1, 12]], pct: '65%', bike: [2, 2, 1, 2, 2], on: '10s', note: '10 s on / 20 s off, 3 min between sets', pr: 2 },
  realization: { t: [[2, 6], [2, 6], [1, 6], [2, 6], [2, 6]], pct: '60%', bike: [1, 1, 1, 1, 1], on: '10s', note: '10 s on / 20 s off', pr: 3 }
};
SSN_ESD.french = SSN_ESD.realization;
var SSN_LABEL = { accel: 'Acceleration', maxv: 'Max velocity', agility: 'COD & agility', accelcurve: 'Acceleration 2 / Curvilinear', agilitycurve: 'COD & agility + Curvilinear', acceldecel: 'Acceleration + Decel' };

// ── Pick a session ──────────────────────────────────────────────────────────
function ssnThemes(days, pitcher) { return days === 3 ? (pitcher ? MR_RULES.speed3p : MR_RULES.speed3) : MR_RULES.speed4; }
function ssnId(phase, theme, pitcher) { return phase + '|' + theme + (pitcher ? '|p' : ''); }
function ssnSaved(phase, theme, pitcher) { var s = mrStore(SSN.key)[ssnId(phase, theme, pitcher)]; return s && Array.isArray(s.rows) && s.rows.length ? s : null; }
function ssnName(names, used) {
  if (used) { names = names.filter(function (n) { return !used[n]; }); if (!names.length) return null; }
  var off = mrPoolPrefs().off, hid = function (n) { return Object.keys(off).some(function (k) { return k.slice(k.indexOf('|') + 1) === n; }); };
  return names.find(function (n) { return mrDbEx(n) && !hid(n); }) || names.find(function (n) { return mrDbEx(n); }) || names[0];
}
// One list for both sources: { name, cat, pair, rest, note, w: [{s,r,d,pct}] } for fixed rows, + main fields for yard-carrying rows
function ssnRows(phase, theme, pitcher) {
  var own = ssnSaved(phase, theme, pitcher);
  if (own) return own.rows.map(function (e) {
    var kind = mrSpeedKind({ name: e.name, cat: e.cat }), f = e.w[0] || {}, yd = mrYd(f.d), n = (parseInt(f.s, 10) || 1) * (parseInt(f.r, 10) || 1);
    var o = { name: e.name, cat: e.cat, pair: e.pair, rest: e.rest, note: e.note, kind: kind, w: e.w, total: e.total };
    if (yd >= 5 && /^(accel|maxv|curve)$/.test(kind)) Object.assign(o, { main: 1, by: 1, r: [1, n, Math.max(n, 8)], d: [Math.min(10, yd), Math.round(yd), Math.round(yd)], pct: f.pct, own: n * yd, opt: 1 });
    return o;
  });
  var used = {}, seed = (SSN_SEED[phase] || {})[theme] || [];
  seed.forEach(function (x) { if (!Array.isArray(x)) used[ssnName(pitcher && x.np ? x.np : x.n)] = 1; });   // sprints first, so a stand-in never repeats one
  return seed.map(function (x) {
    if (Array.isArray(x)) {
      var nm = ssnName(x[0], used); if (!nm) return null;
      used[nm] = 1; var cat = (mrDbEx(nm) || {}).cat || '';
      return { name: nm, cat: cat, pair: x[1], rest: x[6], note: x[7], kind: mrSpeedKind({ name: nm, cat: cat }), optFixed: x[8] === 'opt', alt: x[8] === 'alt',
        w: x[2].map(function (s) { return { s: s, r: x[3], d: x[4], pct: x[5] }; }) };
    }
    var n2 = ssnName(pitcher && x.np ? x.np : x.n);
    return { name: n2, cat: x.cat || (mrDbEx(n2) || {}).cat || '', pair: x.p, rest: x.rest, note: x.note, kind: x.k, main: 1, top: x.main, by: x.by || 1, r: x.r, d: x.d, pct: x.pct, total: x.total, opt: x.opt };
  }).filter(Boolean);
}

// ── Split a kind's yards over its rows: 5-yd steps, as close to the plan as fits, then as close to his usual sets ──
function ssnFit(rows, target, last) {   // last = last full week's rows: change as little as possible
  var best = null, pick = [];
  var walk = function (i, sum, cost) {
    if (sum > target + 0.5) return;
    if (i === rows.length) { if (sum > 0) { var c = (target - sum) / target * (last ? 150 : 400) + cost; if (!best || c < best.c - 1e-9) best = { c: c, yd: sum, v: pick.slice() }; } return; }
    var x = rows[i], was = last && last[i], ur = was ? was[0] : x.r[1], ud = was ? was[1] : x.d[1], k = last ? 3 : 1, add = last && !was ? 4 : 0;
    for (var r = x.r[0]; r <= x.r[2]; r++) for (var d = x.d[0]; d <= x.d[2]; d += 5) {
      pick[i] = [r, d]; walk(i + 1, sum + x.by * r * d, cost + add + k * (Math.abs(r - ur) + Math.abs(d - ud) / 5 * (x.kind === 'accel' ? 2.2 : 1)));
    }
    if (x.opt && rows.length > 1) { pick[i] = null; walk(i + 1, sum, cost + (last && !was ? 0 : 4 * k)); }
  };
  walk(0, 0, 0);
  if (best) return best;
  // less than one of his usual rows: one short row
  var z = rows.length - 1, dd = Math.max(5, Math.min(rows[z].d[1], Math.floor(target / rows[z].by / 5) * 5)), rr = Math.max(1, Math.floor(target / rows[z].by / dd));
  return { yd: rows[z].by * rr * dd, v: rows.map(function (x, i) { return i === z ? [rr, dd] : null; }) };
}
// Every week of one session. plans = { accel: [{r,d,dl}], … } from the +10% rules
function ssnPlan(phase, theme, nWeeks, plans, pitcher) {
  var rows = ssnRows(phase, theme, pitcher), out = [], kinds = {}, drop = {};
  rows.forEach(function (x) { if (x.main) (kinds[x.kind] = kinds[x.kind] || []).push(x); });
  var fixedYd = function (k, w) { return rows.reduce(function (a, x) { if (x.main || x.kind !== k || drop[x.name]) return a; var c = x.w[Math.min(w, x.w.length - 1)]; return a + mrRowYd({ sets: c.s, reps: c.r, distance: c.d }); }, 0); };
  Object.keys(kinds).forEach(function (k) { rows.forEach(function (x) { if (x.optFixed && x.kind === k && fixedYd(k, 0) > plans[k][0].r * plans[k][0].d * 0.5) drop[x.name] = 1; }); });
  var swapped = Object.keys(drop).length > 0; rows.forEach(function (x) { if (x.alt && !swapped) drop[x.name] = 1; });
  var prev = {}, held = {}, prevV = {};
  for (var w = 0; w < nWeeks; w++) {
    var wk = {};
    Object.keys(kinds).forEach(function (k) {
      var L = kinds[k], p = plans[k][w], fx = fixedYd(k, w), t = p.r * p.d - fx, own = L.reduce(function (a, x) { return a + (x.own || 0); }, 0);
      if (own) t = Math.min(t, own * (p.dl ? 0.6 : 1));
      if (!p.dl && prev[k]) t = Math.min(t, (prev[k] + prev[k + 'fx']) * (1 + MR_RULES.speedHsdCap) - fx);
      t = Math.max(5, t);
      if (p.dl && prevV[k]) {   // deload: the same rows and distances, about 60% of the reps
        var v = prevV[k].map(function (x) { return x && [Math.max(1, Math.round(x[0] * 0.6)), x[1]]; });
        wk[k] = v; return;
      }
      var f = ssnFit(L, t, prevV[k]);
      // no 5-yd step fits under +10%: hold. In the building phases, a second hold adds a yard or two per rep so he still builds
      if (prev[k] && f.yd <= prev[k] && !own) {
        if (held[k] && /^(accumulation|intensification)$/.test(phase)) {
          var g = prevV[k].map(function (x) { return x && x.slice(); }), li = g.length - 1; while (li > 0 && !g[li]) li--;
          var add = Math.floor((t - prev[k]) / (L[li].by * g[li][0]) + 1e-9), room = L[li].d[2] - g[li][1];
          if (add > 0 && room > 0) { g[li][1] += Math.min(add, room); }
          f = { v: g, yd: g.reduce(function (a, x, i) { return a + (x ? L[i].by * x[0] * x[1] : 0); }, 0) }; held[k] = 0;
        } else { held[k] = 1; f = { v: prevV[k], yd: prev[k] }; }
      }
      prev[k] = f.yd; prev[k + 'fx'] = fx; prevV[k] = f.v; wk[k] = f.v;
    });
    out.push(rows.map(function (x) {
      if (drop[x.name]) return null;
      if (!x.main) { var c = x.w[Math.min(w, x.w.length - 1)]; return { x: x, s: c.s, r: c.r, d: c.d, pct: c.pct }; }
      var v = wk[x.kind][kinds[x.kind].indexOf(x)]; return v ? { x: x, s: v[0], r: x.by, d: v[1] + 'yd', pct: x.pct } : null;
    }).filter(Boolean));
  }
  return out;
}
// % effort. Top-speed rows hit 95%+ only in PR weeks; nothing at 95% the week before an event; deload 85%.
function ssnPct(row, phase, wi, nWeeks, ctx) {
  var x = row.x, pr = ctx.pr[wi], dl = wi === 2, ev = ctx.eventAfter && wi === nWeeks - 1, p = parseFloat(row.pct);
  if (x.main || /^(maxv|curve)$/.test(x.kind)) {
    if (dl) return (p && p < 85 ? p : 85) + '%';
    if (x.kind === 'maxv') { if (x.top || (x.own && !(p < 88))) return pr ? '95–100%' : ev ? '≤ 90%' : '90%'; return Math.min(p || 90, 90) + '%'; }
    if (x.kind === 'agility') return '90%';
    if (x.kind === 'curve') return '90%';
    var a = p || (phase === 'accumulation' ? 85 : phase === 'intensification' ? 95 : 92);
    return ev ? '≤ 90%' : a + '%';
  }
  if (x.kind === 'drill' || x.kind === 'tempo' || !p) return row.pct;
  return (dl ? Math.min(p, x.kind === 'resisted' ? p : 85) : ev ? Math.min(p, x.kind === 'resisted' ? p : 90) : p) + '%';
}
function ssnBlock(theme, phase, wi, nWeeks, ctx) {
  var id = ssnId(phase, theme, ctx.pitcher), mem = (ctx.ssn = ctx.ssn || {}), P = mem[id] = mem[id] || ssnPlan(phase, theme, nWeeks, ctx.plans, ctx.pitcher);
  var pr = ctx.pr[wi], dl = wi === 2, ev = ctx.eventAfter && wi === nWeeks - 1, best = ctx.best, mph = best ? ' (~' + (best * 0.9).toFixed(1) + ' mph)' : '';
  var lastV = -1; P[wi].forEach(function (r, i) { if (r.x.kind === 'maxv' && r.x.main) lastV = i; });
  var ex = P[wi].map(function (r, i) {
    var x = r.x, note = x.note || '', yd = mrYd(r.d);
    if (/_{2,}/.test(x.name) && yd) note = 'Sprint ' + Math.round(yd * 0.7) + ' yd, stop within ' + (Math.round(yd) - Math.round(yd * 0.7)) + ' yd' + (x.own || !note ? '' : ' · ' + note);
    if (i === lastV) note = (dl ? 'Deload — smooth, no timing pressure' : pr ? 'PR week — all-out' + (ctx.goal ? ' · goal ' + ctx.goal + ' mph' : '') + (best ? ' (best ' + best.toFixed(1) + ' mph)' : '')
      : ev ? 'Week before the event — no PR attempts, stay ≤ 90%' + mph : 'Sub-max week — 90%' + mph + '; PRs every other week') + (note ? ' · ' + note : '');
    var o = { type: 'speed', name: x.name, cat: x.cat, pair: x.pair, sets: String(r.s), reps: String(r.r), distance: String(r.d || ''), pct: ssnPct(r, phase, wi, nWeeks, ctx) || '', rest: x.rest || '' };
    if (note) o.notes = note; if (x.total) o.totalDist = 1;
    return o;
  });
  return { blockType: 'speed', label: '⚡ ' + SSN_LABEL[theme], exercises: ex };
}
function ssnMob(L) { return { blockType: 'mobility', label: 'Mobility', exercises: L.map(function (x) { return mrLift({ name: x[0], cat: 'Mobility' }, x[1], x[2], x[3], 'BW', '', x[4] || ':20', x[5] || ''); }) }; }
function ssnPails(k, pair, n) { return [k === 'hip' ? 'PAILs / RAILs Hip ER/IR Phase ' + n : n === 2 ? 'PAILs / RAILs Ankle, ADD, UB Phase 2' : 'PAILs / RAILs Ankle, ADD/ABD Phase ' + n, pair, 1, '1', ':30', 'Follow the full video']; }
// { Tue: day, … } for one week
function ssnOffDays(days, phase, wi, pitcher) {
  var E = SSN_ESD[phase], t = (pitcher && E.tp ? E.tp : E.t)[wi];
  var tempo = { blockType: 'speed', label: 'Tempo runs', exercises: [mrSpd({ name: ssnName(['Tempo Runs']) }, 'A', t[0], t[1], 50, E.pct, '1:00', 'Upright, relaxed arms, never a sprint')] };
  var m9090 = ['Hip 90/90 Series', 'A', 2, '5ea'], wgs = ['World\'s Greatest Stretch', 'A', 2, '5ea'], ham = ['Supine Hamstring P/R', 'B', 2, '3ea', ':20', 'Contract-relax'], dors = ['HK Dorsiflexion P/R', 'B', 2, '3ea', ':20', 'Drive the knee past the toes with control'],
    ts = ['T-Spine Wall Walks', 'B', 2, '8'], jeff = ['Jefferson Curls', 'B', 2, '5', ':30', 'Light. Curl down one vertebra at a time'], hipC = ['Quadruped Hip CARs', 'A', 2, '3ea', ':20', 'Biggest circle you own'], shC = ['Shoulder CARs', 'A', 2, '3ea', ':20', 'Ribs down, no low-back movement'];
  if (days === 4) return {
    Wed: { type: 'recovery', label: 'Mobility', blocks: [ssnMob([m9090, wgs, ts, jeff, ssnPails('hip', 'C', E.pr)])] },
    Sat: { type: 'esd', label: 'Tempo runs + Mobility', blocks: [tempo, ssnMob([hipC, shC, ham, dors, ssnPails('ankle', 'C', E.pr)])] } };
  var bike = mrSpd({ name: ssnName(['Assault Bike']) }, 'A', E.bike[wi], 8, '', '', '3:00', E.note); bike.distance = E.on;
  return {
    Tue: { type: 'esd', label: 'Assault bike + Mobility', blocks: [{ blockType: 'speed', label: 'Assault bike', exercises: [bike] }, ssnMob([m9090, wgs, ts, jeff])] },
    Thu: { type: 'recovery', label: 'PAILs / RAILs', blocks: [Object.assign(ssnMob([ssnPails('hip', 'A', E.pr), ssnPails('ankle', 'B', E.pr)]), { label: 'PAILs / RAILs' })] },
    Sat: { type: 'esd', label: 'Tempo runs + Mobility', blocks: [tempo, ssnMob([hipC, shC, ham, dors])] } };
}

// ── Speed only: redo the open program's speed from these rules, lifts untouched ──
function ssnRedo() {
  var st = typeof PB_STATE !== 'undefined' ? PB_STATE : null, say = function (t, k) { if (typeof showStatus === 'function') showStatus(t, k); };
  if (!st || !st.mrRules || !(st.weekData || []).length || +st.mrRules.days === 6) { say('Open a 3- or 4-day program built from your rules first', 'error'); return false; }
  var R = st.mrRules, fresh = mrBuild(Object.assign({}, R, { athlete: st.athlete, weeks: st.weekData.length, goal: mrStore(MR.goalKey)[st.athlete] || '' })), n = 0;
  st.weekData.forEach(function (w, wi) {
    var F = fresh.weekData[wi]; if (!F) return;
    var src = F.days.filter(function (d) { return d.type === 'lift'; }), mine = w.days.filter(function (d) { return d.type === 'lift'; });
    mine.forEach(function (d, i) {
      if (!src[i]) return;
      var nb = src[i].blocks[0], at = d.blocks.findIndex(function (b) { return b.blockType === 'speed'; });
      if (at >= 0) d.blocks[at] = nb; else d.blocks.unshift(nb);
      n++;
    });
    F.days.forEach(function (d) { if (d.type === 'lift' || d.type === 'off') return; var o = w.days.find(function (x) { return x.day === d.day; }); if (o && o.type === 'off' && !(o.blocks || []).length) Object.assign(o, d); });
  });
  R.speedStart = fresh.mrRules.speedStart;
  if (typeof pbRenderWeekTabs === 'function') pbRenderWeekTabs();
  if (typeof pbRenderDayGrid === 'function') pbRenderDayGrid();
  if (typeof pbCloseEditor === 'function') pbCloseEditor();
  var m = document.getElementById('mr-rules-modal'); if (m) m.remove();
  say('⚡ Speed redone on ' + n + ' sessions — lifts unchanged. Undo puts it back.');
  return true;
}

// ── My Rules → Speed sessions ───────────────────────────────────────────────
function ssnOpenDays() {
  var W = typeof PB_STATE !== 'undefined' && PB_STATE ? PB_STATE.weekData || [] : [];
  return !W.length ? [] : W[0].days.map(function (d, i) { return { i: i, label: d.day + ' · ' + String(d.label || '').slice(0, 50), has: (d.blocks || []).some(function (b) { return b.blockType === 'speed' && (b.exercises || []).some(function (e) { return e.type === 'speed' && e.name; }); }) }; }).filter(function (d) { return d.has; });
}
function ssnTake(theme, dayIdx) {
  var W = PB_STATE.weekData, get = function (w) { var o = []; ((W[w].days[dayIdx] || {}).blocks || []).forEach(function (b) { (b.exercises || []).forEach(function (e) { if (e && e.type === 'speed' && e.name) o.push(e); }); }); return o; };
  var all = W.map(function (w, i) { return get(i); }), cell = function (e) { return { s: e.sets || '1', r: e.reps || '1', d: e.distance || '', pct: e.pct || '' }; };
  return all[0].map(function (e, i) {
    var last = null;
    return { name: e.name, cat: e.cat || '', pair: e.pair || 'A', rest: e.rest || '', note: String(e.notes || '').replace(/^(Deload|PR week|Sub-max week|Week before the event) — .*?( · |$)/, ''), total: e.totalDist ? 1 : 0,
      w: all.map(function (L) { var h = (L[i] && L[i].name === e.name ? L[i] : null) || L.find(function (z) { return z.name === e.name; }); if (h) last = cell(h); return last; }) };
  });
}
function ssnSave(theme) {
  var el = document.getElementById('ssn-day-' + theme); if (!el || el.value === '') return;
  var rows = ssnTake(theme, +el.value); if (!rows.length) return;
  var o = mrStore(SSN.key); o[ssnId(SSN.phase, theme, SSN.pitcher)] = { rows: rows, from: ((document.getElementById('pb-program-name') || {}).value) || 'Program Builder', at: isoDate(new Date()) };
  mrStoreSet(SSN.key, o, 'speed session'); mrRenderRules();
}
function ssnReset(theme) { var o = mrStore(SSN.key); delete o[ssnId(SSN.phase, theme, SSN.pitcher)]; mrStoreSet(SSN.key, o, 'speed session'); mrRenderRules(); }
function ssnSet(k, v) { SSN[k] = v; mrRenderRules(); }
function ssnTab() {
  var chip = function (k, v, l) { return '<span onclick="ssnSet(\'' + k + '\',' + (typeof v === 'boolean' ? v : '\'' + v + '\'') + ')" style="' + ((k === 'pitcher' ? !!SSN.pitcher : SSN[k]) === v ? MT_CHIP_ON : MT_CHIP) + '">' + l + '</span>'; };
  var days = ssnOpenDays(), opts = days.map(function (d) { return '<option value="' + d.i + '">' + escHtml(d.label) + '</option>'; }).join('');
  var plans = {}; ['accel', 'maxv', 'agility', 'curve'].forEach(function (t) { plans[t] = mrSpeedPlan(t, SSN.phase, 4); });
  var ctx = { pr: mrPrWeeks(4, false), plans: plans, pitcher: !!SSN.pitcher }, themes = MR_RULES.speed4.concat(SSN.pitcher ? MR_RULES.speed3p : MR_RULES.speed3).filter(function (t, i, a) { return a.indexOf(t) === i; });
  var td = 'padding:3px 8px;font-size:12px;color:var(--text2);white-space:nowrap;';
  var redo = typeof PB_STATE !== 'undefined' && PB_STATE && PB_STATE.mrRules && +PB_STATE.mrRules.days !== 6 && (PB_STATE.weekData || []).length;
  return '<div style="font-size:12px;color:var(--text2);line-height:1.5;margin-bottom:10px;">Every generated speed day uses these rows, taken from your own programs and templates. Yards below are the standard off-season chain; each athlete\'s own come from his last program, never more than +10% a session.</div>'
    + (redo ? '<div style="margin-bottom:12px;"><button id="ssn-redo" onclick="ssnRedo()" class="ap-btn-key" style="padding:8px 14px;border-radius:7px;font-size:12px;font-weight:700;cursor:pointer;">Redo speed in the open program</button> <span style="font-size:12px;color:var(--text2);">Lifts stay as they are; empty days get your bike, tempo and mobility work. Undo works.</span></div>' : '')
    + '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;">' + MR_RULES.order.map(function (p) { return chip('phase', p, MR_RULES.phases[p].label); }).join('') + '<span style="width:10px;"></span>' + chip('pitcher', false, 'Position player') + chip('pitcher', true, 'Pitcher') + '</div>'
    + themes.map(function (t) {
      var own = ssnSaved(SSN.phase, t, SSN.pitcher), W = [0, 1, 2, 3].map(function (w) { return ssnBlock(t, SSN.phase, w, 4, ctx).exercises; }), names = [];
      W.forEach(function (L) { L.forEach(function (e) { if (names.indexOf(e.pair + '|' + e.name) < 0) names.push(e.pair + '|' + e.name); }); }); names.sort(function (a, b) { return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0; });
      return '<div class="ssn-card" data-t="' + t + '" style="border:1px solid var(--border);border-radius:8px;padding:10px;margin-bottom:8px;overflow-x:auto;"><div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:6px;"><b style="font-size:13px;color:var(--text);">' + SSN_LABEL[t] + '</b>'
        + '<span style="font-size:12px;color:var(--text2);">' + (own ? 'Yours, saved ' + escHtml(own.at) + ' from ' + escHtml(own.from) : (/^(accumulation|intensification)$/.test(SSN.phase) ? 'From your past programs' : 'From your realization template + spring ramp')) + '</span>'
        + (own ? '<a href="#" onclick="ssnReset(\'' + t + '\');return false;" style="font-size:12px;color:var(--text2);">Reset</a>' : '')
        + (opts ? '<span style="margin-left:auto;display:inline-flex;gap:5px;"><select id="ssn-day-' + t + '" style="background:var(--bg3);border:1px solid var(--border);border-radius:5px;color:var(--text);font-size:12px;padding:3px 6px;max-width:210px;"><option value="">Copy a day from the open program…</option>' + opts + '</select><button onclick="ssnSave(\'' + t + '\')" style="padding:3px 10px;border-radius:5px;border:1px solid var(--border);background:transparent;color:var(--text);font-size:12px;cursor:pointer;">Use it</button></span>' : '')
        + '</div><table style="border-collapse:collapse;"><tr>' + ['', '', 'W1', 'W2', 'W3 deload', 'W4'].map(function (h) { return '<td style="' + td + '">' + h + '</td>'; }).join('') + '</tr>'
        + names.map(function (k) { var p = k[0], n = k.slice(2); return '<tr><td style="' + td + '">' + p + '</td><td style="' + td + 'color:var(--text);">' + escHtml(n) + '</td>' + W.map(function (L) { var e = L.find(function (z) { return z.pair === p && z.name === n; }); return '<td style="' + td + '">' + (e ? escHtml(e.sets + '×' + e.reps + (e.distance ? ' · ' + e.distance : '') + (e.pct ? ' · ' + e.pct : '')) : '–') + '</td>'; }).join('') + '</tr>'; }).join('') + '</table></div>';
    }).join('');
}
