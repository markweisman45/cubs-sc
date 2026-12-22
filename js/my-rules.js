// ═══════════════════════════════════════════════════════════════════════════
// 📏 My Rules — how Mark programs, as code (from the Dec 2026 interview)
//   • MR_RULES: phases, week-by-week main-lift prescriptions, day layouts, French contrast,
//     speed themes and the speed rules. Shown in plain language on the 📏 My Rules page.
//   • Exercise pool: built from Mark's own templates (data/mw-templates.js), grouped by
//     movement; ★ to make one his first choice, ✕ to hide it, + to add from the library.
//   • 🧩 Build from my rules: a whole phase (Accumulation / Intensification / Realization /
//     French contrast), 4- or 3-day, 4 or 5 weeks, position player or pitcher, with an
//     optional method on the main lift — his sets × reps × % come first, the method only
//     changes how the reps are done. Lands in Program Builder to edit before sending.
//   • Method Library: phase templates load with HIS exercises in place of the course's
//     (toggle in the browser); every method in the 🧪 picker shows how he uses it.
//   • Rules check before "Send" (programs built from his rules; any program on the My Rules page): high-speed distance +10% max session to session (same day,
//     deloads ignored), no back-to-back speed-PR weeks (max-velocity ≥ 95%), no ≥ 95% the week before an event,
//     weekly sprint volume build 10–20% max (deloads never flag).
// Prefix: mr…  Loaded after js/method-library.js and js/program-check.js.
// ═══════════════════════════════════════════════════════════════════════════
var MR = { swapKey: 'cubs_sc_mr_swap_v1', poolKey: 'cubs_sc_ex_pool_v1', goalKey: 'cubs_sc_speed_goals_v1', levelKey: 'cubs_sc_athlete_level_v1', last: null };

// ── The rules ────────────────────────────────────────────────────────────────
// Main compound lift, week by week. Week 3 = deload; week 4 = more intensity, less volume.
// w5: a 5-week phase adds one more week after week 4 (one set fewer, +2.5%).
var MR_RULES = {
  phases: {
    accumulation: { label: 'Accumulation', builder: 'accumulation', tempo: '41X0', rest: '2:00',
      weeks: [{ s: 3, r: '8', p: 70 }, { s: 4, r: '6', p: 75 }, { s: 3, r: '6', p: 70, dl: true }, { s: 5, r: '6', p: 80 }, { s: 4, r: '6', p: 82.5 }] },
    intensification: { label: 'Intensification', builder: 'transmutation', tempo: '20X0', rest: '2:30',
      weeks: [{ s: 3, r: '6', p: 75 }, { s: 4, r: '5', p: 80 }, { s: 3, r: '5', p: 75, dl: true }, { s: 5, r: '4', p: 85 }, { s: 4, r: '4', p: 87.5 }] },
    realization: { label: 'Realization', builder: 'realization', tempo: '10X0', rest: '3:00',
      weeks: [{ s: 3, r: '4', p: 80 }, { s: 4, r: '3', p: 85 }, { s: 2, r: '3', p: 80, dl: true }, { s: 5, r: '3,3,3,2,2', p: 88, top: 92, note: 'Sets 1–3: 3 reps @ 88% · sets 4–5: 2 reps @ 92%' }, { s: 3, r: '2', p: 93 }] },
    french: { label: 'French Contrast Peak', builder: 'realization', tempo: '10X0', rest: '3:00',
      // heavy compound reps / % by week; rounds 3 → 4 → 2 (deload) → 5
      weeks: [{ s: 3, r: '3', p: 85 }, { s: 4, r: '3', p: 87.5 }, { s: 2, r: '3', p: 80, dl: true }, { s: 5, r: '2', p: 90 }, { s: 5, r: '2', p: 92.5 }] }
  },
  order: ['accumulation', 'intensification', 'realization', 'french'],
  // Supporting lifts — C every phase, deload and week 4 cut sets
  c: { sets: [3, 3, 2, 2, 2], reps: '8–12', load: 'RPE 7–8', tempo: '3010', rest: '1:30' },
  d: { sets: [3, 3, 2, 2, 2], reps: '10–15', load: 'RPE 7', tempo: '2010', rest: '1:00' },
  e: { sets: [3, 3, 2, 2, 2], reps: '10–15', load: 'RPE 7', tempo: '', rest: ':45' },
  a: { sets: [3, 4, 2, 4, 4] },     // A1 jump / med ball + A2 core — plyo sets stay in the 3–6 range
  // Speed theme for each lift of the week (always before the lift)
  speed4: ['accel', 'maxv', 'agility', 'accelcurve'],
  speed3: ['accel', 'maxv', 'agilitycurve'],   // same order as his 3-day templates
  themeLabel: { accel: 'Acceleration', maxv: 'Max velocity', agility: 'Agility / Deceleration', accelcurve: 'Acceleration / Curvilinear', maxvcurve: 'Max velocity / Curvilinear', agilitycurve: 'Agility / Decel + Curvilinear' },
  speedHsdCap: 0.10,          // session to session
  speedWeekBuild: [0.10, 0.20],
  prPct: 95, eventMax: 90
};

// ── Small helpers ────────────────────────────────────────────────────────────
function mrEsc(s) { return escHtml(s); }   // js/util.js
function mrJsq(s) { return jsq(s); }
function mrStore(k) { try { return JSON.parse(localStorage.getItem(k) || '{}') || {}; } catch (e) { return {}; } }
function mrStoreSet(k, o, what) { return lsSave(k, JSON.stringify(o), what); }
function mrDB() { return typeof EXERCISE_DB !== 'undefined' ? EXERCISE_DB : []; }
function mrDbEx(name) { var l = mrDB(); for (var i = 0; i < l.length; i++) if (l[i] && l[i].name === name) return l[i]; return null; }
function mrIsPitcher(name) { try { var pl = PLAYERS[name]; return !!(pl && typeof isPitcherPos === 'function' && isPitcherPos(pl.pos)); } catch (e) { return false; } }

// Movement group of an exercise (lifts) or speed kind (speed rows)
function mrGroup(name, cat, type) {
  var n = String(name || ''), c = String(cat || '');
  if (type === 'speed') return mrSpeedKind({ name: n, cat: c, type: 'speed' });
  if (/Overcoming Iso/i.test(n)) return 'fc_iso';
  if (/P\/R|Pulses|Wall Walks|90\/90|Greatest|CARs|Stretch|Hip Flexor/i.test(n) || c === 'Mobility') return 'mobility';
  if (/\b(MB|Mb)\b|Med Ball/i.test(n)) return 'mb';
  if (c === 'UB Plyos' || /Plyo Push/i.test(n)) return 'ubplyo';
  if (c === 'LB Plyos' || c === 'Olympic Variations' || /Jump|Hop|Bound/i.test(n)) return 'jump';
  if (c === 'Deadlift Variations' || /Deadlift|Rack Pull/i.test(n)) return 'hinge';
  if (c === 'Squat Variations') return /Split|Lunge|Step|RFE|FFE|Single|Pistol|Cossack|Lateral|Stance|Hold|Iso|Prowler|Leg Ext|Leg Press|Frankenstein/i.test(n) ? 'single' : 'squat';
  if (c === 'Hamstring' || /Nordic|Hamstring|RDL|Hip Thrust|GHR|Glute/i.test(n)) return 'ham';
  if (c === 'Calf Ankle' || c === 'Hip ABD_ADD' || /Calf|Tib\b|TKE|Adductor/i.test(n)) return 'remedial';
  if (c === 'UB Horizontal Push' || /Bench|Push-Up|Push Up|Floor Press|Cable Press/i.test(n)) return 'hpush';
  if (c === 'UB Vertical Push' || /Overhead|Push Press|Landmine Press|Arnold/i.test(n)) return 'vpush';
  if (c === 'UB Horizontal Pull' || /Row\b/i.test(n)) return 'hpull';
  if (c === 'UB Vertical Pull' || /Pull Up|Pull-Up|Chin|Pulldown/i.test(n)) return 'vpull';
  if (c === 'Shoulder Complex' || /External Rotation|Face Pull|Powell|Y-T-W|Raise/i.test(n)) return 'shoulder';
  if (c === 'Grip' || /Farmer|Pinch|Wrist|Carry/i.test(n)) return 'grip';
  if (/^Core/.test(c) || /Pallof|Plank|Dead Bug|Crunch|Rotation|Superman|Side Bend|Rollout|Copenhagen/i.test(n)) return 'core';
  return 'other';
}
// Speed row kinds: drill (dribbles, skips, bounds), resisted, tempo, agility (COD/decel),
// accel, maxv, curve. High-speed distance = free sprints (accel, maxv, curve).
function mrSpeedKind(ex) {
  var n = String(ex.name || ''), c = String(ex.cat || '');
  if (/Prowler|1080|Sled|Hill Sprint|Vest|Wearable|Resisted/i.test(n)) return 'resisted';
  if (/Tempo|MAS|LiS|MiS|HiS|Bike|Erg|Rope|RSA|Zone/i.test(n) || c === 'ESD') return 'tempo';
  if (/Curve|Curved/i.test(n)) return 'curve';
  if (/Decel|Cut|Agility|Shuffle|Carioca|Vector|5-10-5/i.test(n) || /COD|Decel/.test(c)) return 'agility';
  if (/Fly|Wicket|Upright|Float|Segment|Dribble-Bleed/i.test(n) || c === 'Max Velocity Running' && !/Bound/i.test(n)) return 'maxv';
  if (/Start|Sprint|Accel|Chaser/i.test(n) || c === 'Acceleration') return 'accel';
  return 'drill';
}
var MR_GROUP_LABEL = {
  squat: 'Squat (main)', hinge: 'Deadlift / hinge (main)', hpush: 'Horizontal push', hpull: 'Horizontal pull', vpush: 'Vertical push', vpull: 'Vertical pull',
  single: 'Single-leg', ham: 'Hamstring', jump: 'Jumps / power', mb: 'Med ball', ubplyo: 'Upper-body plyo', mobility: 'Mobility (paired with lower compound)',
  core: 'Core', shoulder: 'Shoulder / scap', remedial: 'Remedial (calf, tib, adductor)', grip: 'Grip / forearm',
  drill: 'Speed warm-up drills', accel: 'Acceleration', maxv: 'Max velocity', agility: 'Agility / deceleration', curve: 'Curvilinear', resisted: 'Resisted sprints', tempo: 'Tempo',
  fc_lo_bw: 'French contrast · lower · bodyweight plyo', fc_lo_load: 'French contrast · lower · loaded jump', fc_lo_fast: 'French contrast · lower · overspeed jump',
  fc_push_bw: 'French contrast · push · bodyweight plyo', fc_push_load: 'French contrast · push · loaded throw', fc_push_fast: 'French contrast · push · overspeed',
  fc_pull_bw: 'French contrast · pull · bodyweight plyo', fc_pull_load: 'French contrast · pull · loaded throw', fc_pull_fast: 'French contrast · pull · overspeed',
  fc_iso: 'Overcoming isometric (mimic of the lift)'
};
var MR_GROUP_ORDER = ['squat', 'hinge', 'hpush', 'hpull', 'vpush', 'vpull', 'single', 'ham', 'jump', 'mb', 'ubplyo', 'mobility', 'core', 'shoulder', 'remedial', 'grip',
  'drill', 'accel', 'maxv', 'agility', 'curve', 'resisted', 'tempo',
  'fc_iso', 'fc_lo_bw', 'fc_lo_load', 'fc_lo_fast', 'fc_push_bw', 'fc_push_load', 'fc_push_fast', 'fc_pull_bw', 'fc_pull_load', 'fc_pull_fast'];
// Starting picks where his own templates have none (French contrast, overcoming isos, main lifts)
var MR_SEED = {
  squat: ['Back Squat', 'Front Squat', 'Safety Bar Squat'], hinge: ['Trap Bar Deadlift', 'Snatch Grip Deadlift'],
  hpush: ['Bb Bench Press', 'Db Bench Press'], hpull: ['Barbell Row', 'Chest Supported DB Row'], vpull: ['Pull Up', 'Chin Up'], vpush: ['Landmine Push Press (video)'],
  single: ['RFE Split Squat (BB)', 'Db Step-Up'], ham: ['Nordic Curl', 'Snatch Grip RDL'], jump: ['Box Jump', 'Trap Bar Jumps'], mb: ['Mb Ovhd Toss', 'MB Side Toss'],
  mobility: ['Squat P/R', 'Supine Hamstring P/R', 'Hip 90/90 Series', 'T-Spine Wall Walks'], core: ['Pallof Press', 'Dead Bug'], shoulder: ['Cable External Rotation', 'Face Pull'],
  remedial: ['Copenhagen Plank', 'SL Calf Raise (slant board)'], grip: ['Farmer Carry', 'Plate Pinch'],
  drill: ['Dribbles (Ankle)', 'A-Skip'], accel: ['2pt Start (LSV)'], maxv: ['Build-Fly-Float-Fly', 'Fly (variation)'], agility: ['Sprint-Cut-Decel', 'Pro Agility (5-10-5)'], curve: ['Curve Sprint', 'Curved Sprint (1st to 3rd)'],
  resisted: ['Prowler Sprint', 'Sled Pull Sprint'], tempo: ['Tempo Runs'],
  fc_iso: ['Overcoming Iso Squat (pins)', 'Overcoming Iso Pull (pins)', 'Overcoming Iso Bench (pins)', 'Overcoming Iso Row (strap)'],
  fc_lo_bw: ['Hurdle Hop', 'Box Jump', 'Broad Jump'], fc_lo_load: ['Trap Bar Jumps', 'DB Squat Jump'], fc_lo_fast: ['Band-Assisted Squat Jump', 'Pogo Jumps'],
  fc_push_bw: ['Plyo Push Up'], fc_push_load: ['Med Ball Chest Pass'], fc_push_fast: ['Bench Elevated Plyo Push-Up'],
  fc_pull_bw: ['Med Ball Overhead Slam'], fc_pull_load: ['MB Soccer Throw'], fc_pull_fast: ['SS MB Slam']
};
// New library exercises the rules need (added the first time they're used)
var MR_NEW_EX = [
  ['Squat Variations', 'Overcoming Iso Squat (pins)', '', 'Push the bar up into pins at your sticking point, 3–6 s at max intent — same position as the squat that follows'],
  ['Deadlift Variations', 'Overcoming Iso Pull (pins)', '', 'Bar under pins just below the knee, pull 3–6 s at max intent — mimic the deadlift that follows'],
  ['UB Horizontal Push', 'Overcoming Iso Bench (pins)', '', 'Bar 2–3 in off the chest under pins, press 3–6 s at max intent'],
  ['UB Horizontal Pull', 'Overcoming Iso Row (strap)', '', 'Strap or pins fixed at mid-range, row 3–6 s at max intent'],
  ['LB Plyos', 'Band-Assisted Squat Jump', '', 'Bands overhead pull you up — accelerated (overspeed) plyo for French contrast']
];
// Pitchers: barbell pressing / overhead / catches swapped (same list as the phase templates)
var MR_PITCHER_SWAP = {
  'Bb Bench Press': 'Half Kneeling Landmine Press', 'Swiss Bar Bench Press': 'Half Kneeling Landmine Press', 'Bb Close Grip Bench Press': 'Half Kneeling Cable Press',
  'Db Bench Press': 'Half Kneeling Landmine Press', 'DB Floor Press': 'Half Kneeling Landmine Press', 'Incline DB Press': 'Half Kneeling Cable Press', 'Db Incline Bench Press': 'Half Kneeling Cable Press',
  'Push Press': 'Landmine Push Press (video)', 'Arnold Press': 'Half Kneeling Landmine Press', 'Dip (Weighted)': 'Push-Up', 'Power Clean': 'High Pull', 'Hang Clean': 'High Pull',
  'Med Ball Chest Pass': 'MB Step Back Side Toss', 'Neutral Grip DB Bench Press': 'Half Kneeling Landmine Press', 'Swiss Bar Floor Press': 'Half Kneeling Landmine Press',
  'Bb Overhead Press': 'Half Kneeling Landmine Press', 'Incline Barbell Press': 'Half Kneeling Cable Press', 'Overcoming Iso Bench (pins)': 'Half Kneeling Landmine Press',
  'Plyo Push Up': 'MB Shotput Side Toss', 'Bench Elevated Plyo Push-Up': 'MB Side Toss'
};

// How Mark uses each method (shown in the 🧪 picker and the Methods tab; filters the generator)
// level: 'all' or 'adv' (advanced athletes only). phase: where it goes.
var MR_METHOD_USE = [
  [/^hc-/, 'accumulation', 'adv', 'Hypertrophy clusters — accumulation, advanced athletes'],
  [/^(ext-14|ext-d14)$/, 'intensification', 'all', '1¼ reps — intensification, every athlete'],
  [/^(contrast|complex|sim-contrast|st-heavylight|st-afterthrow|st-statdyn|bp-pap)$/, 'realization', 'all', 'Contrast / complex — realization, every athlete'],
  [/^tp-fc$/, 'french', 'all', 'French contrast — the peak before spring, every athlete'],
  [/^(tp-ecc|ecc-|8v-ecc)/, 'accumulation', 'adv', 'Eccentric emphasis — accumulation, advanced athletes'],
  [/^(tp-iso|yield-|over-|8v-iso|zk-iso)/, 'intensification', 'adv', 'Isometric emphasis — intensification, advanced athletes'],
  [/^(tp-rea|ss-|react-|vbt-|ws-de|sim-|zk-de|zk-rfd|tp-z-)/, 'realization', 'adv', 'Speed-strength / reactive — realization, advanced athletes'],
  [/./, '', 'adv', 'Advanced athletes only']
];
function mrMethodUse(id) { for (var i = 0; i < MR_METHOD_USE.length; i++) if (MR_METHOD_USE[i][0].test(id)) return { phase: MR_METHOD_USE[i][1], level: MR_METHOD_USE[i][2], text: MR_METHOD_USE[i][3] }; return null; }
// Main-lift methods offered by the generator for each phase (his rules stay; the method changes how reps are done)
var MR_GEN_METHODS = {
  accumulation: ['hc-cluster', 'tp-ecc', 'ecc-extended'],
  intensification: ['ext-14', 'ext-d14', 'tp-iso', 'yield-mechdis', 'pq-wave-rs'],
  realization: ['tp-rea', 'vbt-dynamic', 'ws-de-lower', 'yield-stato'],
  french: []
};
var MR_TEMPO_METHODS = /^(tp-ecc|ecc-|tp-iso|yield-|over-)/;   // these methods set the tempo; others keep his

// ── Exercise pool (his templates + stars / hides / adds) ─────────────────────
function mrPoolPrefs() { var o = mrStore(MR.poolKey); o.star = o.star || {}; o.off = o.off || {}; o.add = o.add || {}; return o; }
function mrPool() {
  var count = {}, catOf = {}, prefs = mrPoolPrefs();
  var tpl = typeof MW_TEMPLATES !== 'undefined' ? MW_TEMPLATES : [];
  tpl.forEach(function (t) {
    (t.pbState && t.pbState.weekData || []).forEach(function (w) { (w.days || []).forEach(function (d) { (d.blocks || []).forEach(function (b) { (b.exercises || []).forEach(function (e) {
      if (!e || !e.name) return;
      var g = mrGroup(e.name, e.cat, e.type); (count[g] = count[g] || {}); count[g][e.name] = (count[g][e.name] || 0) + 1; catOf[e.name] = e.cat;
    }); }); }); });
  });
  var out = {};
  MR_GROUP_ORDER.forEach(function (g) {
    var names = Object.keys(count[g] || {}).sort(function (a, b) { return count[g][b] - count[g][a]; });
    (MR_SEED[g] || []).forEach(function (n) { if (names.indexOf(n) < 0) names.push(n); });
    (prefs.add[g] || []).forEach(function (n) { if (names.indexOf(n) < 0) names.push(n); });
    var starred = names.filter(function (n) { return prefs.star[g + '|' + n]; });
    out[g] = starred.concat(names.filter(function (n) { return !prefs.star[g + '|' + n]; })).filter(function (n) { return !prefs.off[g + '|' + n]; })
      .map(function (n) { return { name: n, cat: catOf[n] || ((mrDbEx(n) || {}).cat) || '', uses: (count[g] || {})[n] || 0, star: !!prefs.star[g + '|' + n] }; });
  });
  return out;
}
function mrPoolToggle(g, name, what) {
  var p = mrPoolPrefs(), k = g + '|' + name;
  if (what === 'star') { if (p.star[k]) delete p.star[k]; else p.star[k] = 1; }
  else if (what === 'off') { p.off[k] = 1; delete p.star[k]; }
  else if (what === 'on') delete p.off[k];
  mrStoreSet(MR.poolKey, p, 'exercise pool');
  mrRenderRules();
}
function mrPoolAdd(g) {
  var el = document.getElementById('mr-add-' + g); if (!el) return;
  var n = el.value.trim(); if (!n) return;
  var ex = mrDB().find(function (e) { return e && e.name.toLowerCase() === n.toLowerCase(); });
  if (!ex) { if (typeof showStatus === 'function') showStatus('⚠️ "' + n + '" isn\'t in your exercise library — add it there first', 'error'); return; }
  var p = mrPoolPrefs(); (p.add[g] = p.add[g] || []); if (p.add[g].indexOf(ex.name) < 0) p.add[g].push(ex.name); delete p.off[g + '|' + ex.name]; p.star[g + '|' + ex.name] = 1;
  mrStoreSet(MR.poolKey, p, 'exercise pool');
  mrRenderRules();
}
// Pick n exercises from a group: starred first, then the ones he uses most. Skips names already used today.
function mrPick(pool, g, used, opts) {
  opts = opts || {};
  var list = (pool[g] || []).filter(function (x) { return !used[x.name]; });
  if (opts.needKey) { var k = list.filter(function (x) { var d = mrDbEx(x.name); return d && d.liftKey; }); if (k.length) list = k; }
  if (opts.prefer) { var re = opts.prefer, pr = list.filter(function (x) { return re.test(x.name); }); if (pr.length) list = pr.concat(list.filter(function (x) { return pr.indexOf(x) < 0; })); }
  var x = list[opts.nth || 0] || list[0] || (pool[g] || [])[0];
  if (!x) return null;
  used[x.name] = 1;
  return x;
}
function mrEnsureExercises(names) {
  var db = mrDB(); if (!db.length) return 0;
  var have = {}; db.forEach(function (e) { if (e && e.name) have[e.name.toLowerCase()] = 1; });
  var add = MR_NEW_EX.filter(function (e) { return !have[e[1].toLowerCase()] && names[e[1]]; });
  add.forEach(function (e) { db.push({ cat: e[0], name: e[1], liftKey: e[2], video: '', notes: e[3] }); });
  if (add.length) { try { if (typeof persistExerciseDB === 'function') persistExerciseDB(); } catch (x) { __errLog.caught(x, 'my-rules add exercises'); } }
  return add.length;
}

// ── Rows ────────────────────────────────────────────────────────────────────
// % only drives the load when the lift has a 1RM link; otherwise RPE with the % in the notes
function mrLoad(name, pct, notes) {
  var d = mrDbEx(name);
  if (d && d.liftKey) return { load: pct + '%', notes: notes || '' };
  var rpe = pct >= 92.5 ? 'RPE 9–10' : pct >= 87.5 ? 'RPE 9' : pct >= 82.5 ? 'RPE 8–9' : pct >= 77.5 ? 'RPE 8' : pct >= 70 ? 'RPE 7' : 'RPE 6';
  return { load: rpe, notes: (notes ? notes + ' · ' : '') + '≈' + pct + '% 1RM' };
}
var MR_ONE_SIDE = /\b(sl|single[- ]leg|single[- ]arm|sa|1[- ]arm|one[- ]arm|split squat|lunge|step[- ]?ups?|rfe|bulgarian|copenhagen|side plank|suitcase)\b/i;
function mrLift(x, pair, sets, reps, load, tempo, rest, notes) {
  if (!x) return null;
  // One-side lifts say "ea" so the athlete knows reps are per side
  if (/^\s*\d+(\s*[–-]\s*\d+)?\s*$/.test(String(reps)) && MR_ONE_SIDE.test(x.name) && !/\b(hop|bound|jump|mb|med ball|throw|toss)\b/i.test(x.name)) reps = String(reps).trim() + 'ea';
  var o = { type: 'lift', name: x.name, cat: x.cat || ((mrDbEx(x.name) || {}).cat) || '', pair: pair, sets: String(sets), reps: String(reps), load: load || '', tempo: tempo || '', rest: rest || '' };
  if (notes) o.notes = notes;
  return o;
}
function mrSpd(x, pair, sets, reps, dist, pct, rest, notes) {
  if (!x) return null;
  var o = { type: 'speed', name: x.name, cat: x.cat || ((mrDbEx(x.name) || {}).cat) || '', pair: pair, sets: String(sets), reps: String(reps), distance: dist ? dist + 'yd' : '', pct: pct || '', rest: rest || '' };
  if (notes) o.notes = notes;
  return o;
}

// ── Speed: volumes that never jump more than 10% session to session ──────────
// One "main sprint" per theme carries the high-speed distance (HSD). Its volume chains through
// the phases in order (accumulation → intensification → realization → French contrast).
// Sized so the French contrast peak ends where the 🌵 Spring Training Ramp starts (6 × 15 starts,
// 4 × 30 max-V, 2 × 40 curves) — the ramp then holds volume, PRs in week 2 and tapers into camp.
var MR_SPEED_BASE = { accel: [6, 10, 15], maxv: [4, 20, 30], agility: [6, 15, 20], curve: [2, 30, 40] };   // reps, yd, yd cap
function mrStepUp(v, cap) {
  var r = v[0], d = v[1];
  if (r >= 10 && (r + 1) / r <= 1.10 + 1e-9) return [r + 1, d];
  var nd = Math.min(cap, Math.floor(d * 1.10 + 1e-9));
  return [r, Math.max(d, nd)];
}
function mrSpeedPlan(theme, phase, nWeeks) {
  var b = MR_SPEED_BASE[theme], cap = b[2], cur = null;
  for (var pi = 0; pi < MR_RULES.order.length; pi++) {
    var ph = MR_RULES.order[pi], n = ph === phase ? nWeeks : 4, wk = [];
    for (var w = 0; w < n; w++) {
      var dl = w === 2;
      if (dl) { wk.push({ r: Math.max(2, Math.round(cur[0] * 0.6)), d: cur[1], dl: true }); continue; }
      cur = cur ? mrStepUp(cur, cap) : [b[0], b[1]];
      wk.push({ r: cur[0], d: cur[1] });
    }
    if (ph === phase) return wk;
  }
  return [];
}
// ── Where an athlete's speed volume starts ────────────────────────────────────
// Programmed by Mark → assume he did it: pick up from the last full week of his most recent sent
// program (as of today). Not programmed by Mark → a level Mark sets per athlete.
MR.startKey = 'cubs_sc_speed_start_v1';
var MR_START_LEVELS = {
  none: { label: 'Not sprinting yet (layoff / nothing in the last month)', themes: { accel: [4, 10], maxv: [3, 20], agility: [3, 20], curve: [1, 30] } },
  some: { label: 'Some sprinting, not on my program', themes: { accel: [6, 10], maxv: [4, 20], agility: [6, 15], curve: [2, 30] } },
  full: { label: 'Full off-season sprint volume elsewhere', themes: { accel: [6, 15], maxv: [4, 30], agility: [6, 20], curve: [2, 40] } }
};
// Programs he was sent: the live ones on his phone (PROGRAM_ROWS) + sent copies in My Programs. Newest start first.
function mrAssigned(athlete) {
  var out = [];
  (typeof PROGRAM_ROWS !== 'undefined' ? PROGRAM_ROWS : []).forEach(function (r) {
    if (r && r.athlete === athlete && r.pb && (r.pb.weekData || []).length) out.push({ name: r.name, start: r.pb.startDate || null, pbState: r.pb, upd: r.updatedAt || '' });
  });
  (typeof SAVED_PROGRAMS !== 'undefined' ? SAVED_PROGRAMS : []).forEach(function (p) {
    if (p && p.isAssigned && p.athlete === athlete && p.pbState && (p.pbState.weekData || []).length) out.push({ name: p.name, start: p.assignedDate || p.pbState.startDate || null, pbState: p.pbState, upd: p.modified || p.created || '' });
  });
  return out.filter(function (x) { return x.start; })
    .sort(function (a, b) { return String(b.start).localeCompare(String(a.start)) || String(b.upd).localeCompare(String(a.upd)); });
}
// Per kind: the session with the most yards of that kind → [reps, yd] (reps rounded to the longest row's distance)
function mrSpeedFromWeek(w) {
  var best = {};
  (w.days || []).forEach(function (d) {
    var by = {};
    (d.blocks || []).forEach(function (b) { (b.exercises || []).forEach(function (e) {
      if (!e || e.type !== 'speed') return;
      var k = mrSpeedKind(e); if (!/^(accel|maxv|agility|curve)$/.test(k)) return;
      var yd = mrRowYd(e), dist = mrYd(e.distance); if (!yd || !dist) return;
      if (e.totalDist) dist = Math.min(dist, 30);   // distance is the whole run (Sprint-Fly-Float-Fly), not a fly zone
      var o = (by[k] = by[k] || { yd: 0, d: 0 }); o.yd += yd; if (dist > o.d) o.d = dist;
    }); });
    Object.keys(by).forEach(function (k) { if (!best[k] || by[k].yd > best[k].yd) best[k] = by[k]; });
  });
  var out = {}; Object.keys(best).forEach(function (k) { var d = Math.round(best[k].d); out[k] = [Math.max(1, Math.round(best[k].yd / d)), d]; });
  return out;
}
function mrSpeedStart(athlete, level, today) {
  if (!athlete || athlete === '(Sandbox)') return null;
  today = today || new Date();
  var progs = mrAssigned(athlete);
  for (var i = 0; i < progs.length; i++) {
    var p = progs[i], W = p.pbState.weekData, st = p.start ? new Date(String(p.start).slice(0, 10) + 'T00:00:00') : null;
    if (st && st > today) continue;                               // not started yet — the one before it is "last"
    var idx = st ? Math.floor((today - st) / 864e5 / 7) : W.length - 1;
    idx = Math.max(0, Math.min(W.length - 1, idx));
    if (st && idx < W.length - 1 && (today - st) / 864e5 < (idx + 1) * 7) idx = Math.max(0, idx - 1);   // current week isn't done yet
    for (var wi = idx; wi >= 0; wi--) {
      if (mrIsDeload(W[wi])) continue;
      var th = mrSpeedFromWeek(W[wi]); if (!Object.keys(th).length) continue;
      ['accel', 'maxv', 'agility', 'curve'].forEach(function (k) { if (!th[k]) th[k] = MR_START_LEVELS.none.themes[k].slice(); });
      return { src: 'program', label: (p.name || 'his last program') + ' · ' + (W[wi].label || 'W' + (wi + 1)), themes: th, lastPR: mrWeekSpeed(W[wi]).maxPct >= MR_RULES.prPct };
    }
  }
  level = level || mrStore(MR.startKey)[athlete] || 'some';
  var L = MR_START_LEVELS[level] || MR_START_LEVELS.some;
  return { src: 'level', level: level, label: L.label, themes: JSON.parse(JSON.stringify(L.themes)), lastPR: false };
}
// Weekly plan from an athlete's own start: never more than +10% a session, deload week 3, same caps
function mrSpeedPlanFrom(start, theme, nWeeks) {
  var v0 = start.themes[theme], cap = Math.max(MR_SPEED_BASE[theme][2], v0[1]), cur = null, wk = [];
  for (var w = 0; w < nWeeks; w++) {
    if (w === 2) { wk.push({ r: Math.max(2, Math.round(cur[0] * 0.6)), d: cur[1], dl: true }); continue; }
    cur = cur ? mrStepUp(cur, cap) : (start.src === 'program' ? mrStepUp(v0, cap) : v0.slice());
    wk.push({ r: cur[0], d: cur[1] });
  }
  return wk;
}

// Which weeks are speed-PR weeks: never back to back, never the last week before an event
function mrPrWeeks(n, eventAfter) {
  var pr = [];
  for (var w = 0; w < n; w++) pr.push(false);
  if (n >= 2) pr[1] = true;                 // W2
  if (n === 4) pr[3] = true;                // W4 (W3 deload between)
  if (n === 5) pr[4] = true;                // W5 — W4 stays sub-max so the PRs never touch
  if (eventAfter) pr[n - 1] = false;        // week before the event: no PR, nothing ≥ 95%
  return pr;
}
function mrSpeedBlock(theme, phase, wi, nWeeks, pool, ctx) {
  var used = {}, rows = [], plan = ctx.plans, pr = ctx.pr[wi], dl = wi === 2, last = wi === nWeeks - 1;
  var cap90 = ctx.eventAfter && last;
  var pctFor = function (kind) {
    if (dl) return '85%';
    if (kind === 'agility') return '90%';
    return pr ? '95–100%' : (cap90 ? '≤ 90%' : '90%');
  };
  var goal = ctx.goal, best = ctx.best;
  var goalNote = function (kind) {
    if (dl) return 'Deload — smooth, no timing pressure';
    if (kind === 'agility') return 'Cuts at 90% — sharp and under control; speed PRs are for straight sprints';
    if (pr) return 'PR week — all-out' + (goal ? ' · goal ' + goal + ' mph' : '') + (best ? ' (best ' + best.toFixed(1) + ' mph)' : '');
    if (cap90) return 'Week before the event — no PR attempts, stay ≤ 90%' + (best ? ' (~' + (best * 0.9).toFixed(1) + ' mph)' : '');
    return 'Sub-max week — 90%' + (best ? ' (~' + (best * 0.9).toFixed(1) + ' mph)' : '') + '; PRs every other week';
  };
  // warm-up drills (his: dribbles, A-skips)
  var d1 = mrPick(pool, 'drill', used), d2 = mrPick(pool, 'drill', used);
  rows.push(mrSpd(d1, 'A', 2, 2, 10, '75%', ':30'), mrSpd(d2, 'A', 2, 2, 10, '75%', ':30'));
  var main = function (kind, poolGroup, names, rest, note) {
    var v = plan[kind][wi], x = null;
    (names || []).some(function (n) { var hit = (pool[poolGroup] || []).find(function (p) { return p.name === n; }) || (mrDbEx(n) ? { name: n, cat: mrDbEx(n).cat } : null); if (hit && !used[hit.name]) { x = hit; used[x.name] = 1; return true; } return false; });
    if (!x) x = mrPick(pool, poolGroup, used);
    // "Sprint (__yd) Decel (__yd)": the note gives this week's split (about 70 / 30), so the athlete isn't left with blanks
    var split = /_{2,}/.test(x.name) && v.d ? 'Sprint ' + Math.round(v.d * 0.7) + ' yd, stop within ' + (v.d - Math.round(v.d * 0.7)) + ' yd · ' : '';
    rows.push(mrSpd(x, 'C', 1, v.r, v.d, pctFor(kind), rest, split + goalNote(kind) + (note ? ' · ' + note : '')));
  };
  var early = phase === 'accumulation', mid = phase === 'intensification';
  if (theme === 'accel' || theme === 'accelcurve') {
    if (early || mid) { var rs = mrPick(pool, 'resisted', used); if (rs) rows.push(mrSpd(rs, 'B', 1, dl ? 3 : 4, early ? 10 : 15, early ? 'Heavy' : 'Light', '2:00', early ? 'Resisted early — horizontal force, drive posture' : 'Lighter sled — transfer to free sprints')); }
    main('accel', 'accel', null, '1:30', 'Free sprint from a 2-point start');
    if (theme === 'accelcurve') main('curve', 'curve', ['Curve Sprint', 'Curved Sprint (1st to 3rd)'], '2:30', 'Lean in from the ankles, outside arm drives across');
  } else if (theme === 'maxv' || theme === 'maxvcurve') {
    if (early) { var tp = mrPick(pool, 'tempo', used); if (tp) rows.push(mrSpd(tp, 'B', 1, dl ? 4 : 6, 50, '65%', ':45', 'Tempo — not high speed')); }
    main('maxv', 'maxv', early ? ['Build-Fly-Float-Fly', 'Wickets'] : ['Build-Fly-Float-Fly', 'Fly (variation)'], '3:00', 'Distance = the fly zone; full build-up before it · rest 30–60 s per second of sprinting');
    if (theme === 'maxvcurve') main('curve', 'curve', ['Curve Sprint', 'Curved Sprint (1st to 3rd)'], '2:30', 'Lean in from the ankles, outside arm drives across');
  } else if (theme === 'agility' || theme === 'agilitycurve') {
    var names = early ? ['Sprint (__yd) Decel (__yd)', 'Sprint-Cut-Decel'] : mid ? ['Sprint-Cut-Decel'] : phase === 'realization' ? ['Pro Agility Test', 'Pro Agility (5-10-5)'] : ['8 Vector Cuts', 'Shuffle To Sprint'];
    main('agility', 'agility', names, '1:30', 'Decelerations matched 1:1 with accelerations');
    if (theme === 'agilitycurve') main('curve', 'curve', ['Curve Sprint', 'Curved Sprint (1st to 3rd)'], '2:30', 'Lean in from the ankles, outside arm drives across');
  }
  return { blockType: 'speed', label: '⚡ ' + MR_RULES.themeLabel[theme], exercises: rows.filter(Boolean) };
}

// ── Lift days ───────────────────────────────────────────────────────────────
function mrMainRow(x, pair, P, w, wi, method, pitcherNote) {
  var lo = mrLoad(x.name, w.p, w.note || '');
  var tempo = P.tempo, notes = lo.notes;
  if (method) {
    var m = typeof mtMethod === 'function' ? mtMethod(method) : null;
    if (m) {
      if (MR_TEMPO_METHODS.test(method) && m[6]) tempo = m[6];
      notes = m[2] + ' — ' + (m[8] || '') + (notes ? ' · ' + notes : '');
    }
  }
  var r = mrLift(x, pair, w.s, w.r, lo.load, tempo, P.rest, notes);
  if (method) r.method = method;
  return r;
}
function mrAcc(kind, x, pair, wi, reps) {
  var R = MR_RULES[kind];
  return mrLift(x, pair, R.sets[wi], reps || R.reps, R.load, R.tempo, R.rest);
}
function mrGripReps(x) { return x && /Carry|Walk/i.test(x.name) ? '40yd' : '10–15'; }
// role: 'upper-push' | 'upper-pull' | 'lower-squat' | 'lower-hinge' | 'tb-lower' | 'tb-upper' | 'tb-split'
function mrLiftDay(role, phaseKey, wi, opt, pool, mains) {
  var P = MR_RULES.phases[phaseKey], w = P.weeks[wi], used = {}, ex = [], A = MR_RULES.a.sets[wi];
  // the other days' main lifts aren't used as accessories
  Object.keys(mains).forEach(function (k) { if (mains[k]) used[mains[k].name] = 1; });
  var real = phaseKey === 'realization', fc = phaseKey === 'french';
  var lower = /lower|squat|hinge|tb-split/.test(role), main;
  var mainKey = { 'upper-push': 'hpush', 'upper-pull': 'hpull', 'lower-squat': 'squat', 'lower-hinge': 'hinge', 'tb-lower': 'squat', 'tb-upper': 'hpush', 'tb-split': 'hinge' }[role];
  main = mains[mainKey]; used[main.name] = 1;
  if (fc) {
    // French contrast box: classic 1 heavy · 2 BW plyo · 3 loaded · 4 overspeed — or overcoming: 1 iso · 2 heavy · 3 loaded · 4 overspeed
    var side = mainKey === 'hpush' ? 'push' : mainKey === 'hpull' ? 'pull' : 'lo';
    var rounds = w.s, iso = null;
    if (opt.fcStyle === 'overcoming') {
      var isoName = { squat: 'Overcoming Iso Squat (pins)', hinge: 'Overcoming Iso Pull (pins)', hpush: 'Overcoming Iso Bench (pins)', hpull: 'Overcoming Iso Row (strap)' }[mainKey];
      iso = (pool.fc_iso || []).find(function (p) { return p.name === isoName; }) || { name: isoName, cat: '' };
      ex.push(mrLift(iso, 'A', rounds, '1 × 3–6 s', 'Max intent', 'iso', ':20', '1 · Overcoming isometric — same position as the lift, then 20 s to the heavy set'));
    }
    var lo = mrLoad(main.name, w.p, '');
    var heavy = mrLift(main, 'A', rounds, w.r, lo.load, P.tempo, ':20', (iso ? '2' : '1') + ' · Heavy compound — then 20 s to the next' + (lo.notes ? ' · ' + lo.notes : ''));
    ex.push(heavy);
    if (!iso) ex.push(mrLift(mrPick(pool, 'fc_' + side + '_bw', used), 'A', rounds, '3', 'BW', 'X', ':20', '2 · Bodyweight plyo — max intent, quick off the ground'));
    ex.push(mrLift(mrPick(pool, 'fc_' + side + '_load', used), 'A', rounds, '5', side === 'lo' ? '10–20% BW' : 'Heavy ball', 'X', ':20', '3 · Loaded jump / throw'));
    ex.push(mrLift(mrPick(pool, 'fc_' + side + '_fast', used), 'A', rounds, '5', side === 'lo' ? 'Band-assisted' : 'Light / assisted', 'X', '3:00–4:00', '4 · Overspeed — then 3–4 min before the next round'
      + (wi === 2 ? ' · Deload: 2 rounds' : ' · Rounds build 3 → 4 → 5 through the phase')));
  } else {
    // A1 jump / med ball + A2 core
    var a1 = lower ? mrPick(pool, 'jump', used) : mrPick(pool, 'mb', used);
    ex.push(mrLift(a1, 'A', A, lower ? '3' : '5ea', lower ? 'BW' : '6–10 lb', 'X', ':45', 'Max intent'));
    ex.push(mrLift(mrPick(pool, 'core', used), 'A', A, '8ea', 'BW', '', '1:00'));
    // B1 main
    var b1 = mrMainRow(main, 'B', P, w, wi, opt.method);
    if (real && opt.realPair === 'complex') b1.notes = 'Complex — all lift sets first, then the jump sets · ' + (b1.notes || '');
    else if (real) { b1.rest = ':20'; b1.notes = 'Contrast — 20 s, then B2 · ' + (b1.notes || ''); }
    ex.push(b1);
    // B2: lower → mobility (or the contrast jump in realization); upper → antagonist (or contrast throw)
    if (real) {
      var side2 = !lower ? (mainKey === 'hpull' ? 'pull' : 'push') : 'lo';
      var g = opt.realPair === 'mb' ? 'mb' : opt.realPair === 'loaded' ? 'fc_' + side2 + '_load' : 'fc_' + side2 + '_bw';
      var b2x = mrPick(pool, g, used);
      ex.push(mrLift(b2x, 'B', w.s, opt.realPair === 'bw' || opt.realPair === 'complex' ? '3' : '5', g === 'mb' ? 'Heavy ball' : /load/.test(g) ? '10–20% BW' : 'BW', 'X', P.rest, opt.realPair === 'complex' ? 'Complex — after all the lift sets' : 'Contrast — max intent right after the heavy set'));
    } else if (lower) {
      var mob = mrPick(pool, 'mobility', used, { prefer: mainKey === 'hinge' ? /Hamstring|T-Spine|90\/90/ : /Squat|Hip|90\/90/ });
      ex.push(mrLift(mob, 'B', w.s, '5ea', 'BW', '', ':30', 'Between sets of the compound'));
    } else {
      var ant = mainKey === 'hpush' ? mrPick(pool, 'hpull', used) : mrPick(pool, 'hpush', used);
      ex.push(mrLift(ant, 'B', w.s, w.r.indexOf(',') >= 0 ? '3' : w.r, 'RPE 7–8', '20X0', P.rest, 'Antagonist'));
    }
  }
  // C assistance
  if (role === 'tb-split' && !fc) {
    // TB split: lower compound first (B), then the upper pull at the main-lift scheme
    var up = mains.hpull; used[up.name] = 1;
    ex.push(mrMainRow(up, 'C', P, w, wi, null));
    ex.push(mrAcc('c', mrPick(pool, 'hpush', used), 'C', wi));
  } else if (lower) {
    ex.push(mrAcc('c', mrPick(pool, 'single', used), 'C', wi, '8–12ea'));
    ex.push(mrAcc('c', role === 'tb-lower' ? mrPick(pool, 'hpush', used) : mrPick(pool, 'ham', used), 'C', wi));
  } else if (role === 'tb-upper') {
    ex.push(mrAcc('c', mrPick(pool, 'single', used), 'C', wi, '8–12ea'));
    ex.push(mrAcc('c', mrPick(pool, 'ham', used), 'C', wi));
  } else if (real) {
    // realization upper: B2 became the contrast throw, so the antagonist moves to C
    ex.push(mrAcc('c', mainKey === 'hpush' ? mrPick(pool, 'hpull', used) : mrPick(pool, 'hpush', used), 'C', wi));
    ex.push(mrAcc('c', mrPick(pool, 'vpull', used), 'C', wi));
  } else {
    ex.push(mrAcc('c', mrPick(pool, 'vpull', used), 'C', wi));
    ex.push(mrAcc('c', mrPick(pool, 'vpush', used), 'C', wi));
  }
  // D remedial
  if (lower) { ex.push(mrAcc('d', mrPick(pool, 'remedial', used), 'D', wi)); ex.push(mrAcc('d', mrPick(pool, 'shoulder', used), 'D', wi)); }
  else { ex.push(mrAcc('d', mrPick(pool, 'shoulder', used), 'D', wi)); ex.push(mrAcc('d', mrPick(pool, 'shoulder', used), 'D', wi)); }
  // E grip / forearm + core
  var gx = mrPick(pool, 'grip', used);
  ex.push(mrAcc('e', gx, 'E', wi, mrGripReps(gx)));
  ex.push(mrAcc('e', mrPick(pool, 'core', used), 'E', wi, '8ea'));
  return ex.filter(Boolean);
}

function mrPitcherSwap(weekData) {
  weekData.forEach(function (w) { w.days.forEach(function (d) { (d.blocks || []).forEach(function (b) { b.exercises.forEach(function (e) {
    var s = MR_PITCHER_SWAP[e.name]; if (!s) return;
    e.notes = 'Pitcher swap for ' + e.name + (e.notes ? ' · ' + e.notes : ''); e.name = s; e.cat = ((mrDbEx(s) || {}).cat) || e.cat;
    if (/%$/.test(e.load || '') && !((mrDbEx(s) || {}).liftKey)) { var pv = parseFloat(e.load); var l2 = mrLoad(s, pv, ''); e.load = l2.load; e.notes += ' · ' + l2.notes; }
  }); }); if (d.type === 'lift') d.label += ' · plan around the throwing schedule'; }); });
}

// ── Build a phase ───────────────────────────────────────────────────────────
// opt: athlete, phase, weeks (4|5), days (4|3), pitcher, advanced, method, fcStyle ('classic'|'overcoming'),
//      realPair ('bw'|'loaded'|'mb'|'complex'), eventAfter, goal (mph)
function mrBuild(opt) {
  var P = MR_RULES.phases[opt.phase]; if (!P) throw new Error('Unknown phase ' + opt.phase);
  if (mrIs6(opt)) return rz6Build(opt);   // Realization · 6-day (js/realization6.js)
  var pool = mrPool(), n = opt.weeks === 5 ? 5 : 4, days = opt.days === 3 ? 3 : 4;
  if (opt.method && !opt.advanced) { var u = mrMethodUse(opt.method); if (u && u.level === 'adv') opt.method = ''; }
  var mainUsed = {};
  var mains = {
    squat: mrPick(pool, 'squat', mainUsed, { needKey: true }),
    hinge: mrPick(pool, 'hinge', mainUsed, opt.phase === 'french' ? { prefer: /Trap Bar Deadlift|Conventional/ } : {}),
    hpush: mrPick(pool, 'hpush', mainUsed, { needKey: true }),
    hpull: mrPick(pool, 'hpull', mainUsed)
  };
  var best = null; try { var mss = typeof mtMSS === 'function' ? mtMSS(opt.athlete) : null; if (mss) best = mss.v * 2.237; } catch (e) {}
  var ctx = { pr: mrPrWeeks(n, opt.eventAfter), eventAfter: !!opt.eventAfter, goal: opt.goal || null, best: best, plans: {} };
  var start = mrSpeedStart(opt.athlete, opt.startLevel);
  ['accel', 'maxv', 'agility', 'curve'].forEach(function (t) { ctx.plans[t] = start ? mrSpeedPlanFrom(start, t, n) : mrSpeedPlan(t, opt.phase, n); });
  var layout = days === 4
    ? [['Mon', 'upper-push', 'Lift 1 · Upper (push)'], ['Tue', 'lower-squat', 'Lift 2 · Lower (squat)'], ['Thu', 'upper-pull', 'Lift 3 · Upper (pull)'], ['Fri', 'lower-hinge', 'Lift 4 · Lower (deadlift)']]
    : [['Mon', 'tb-lower', 'Lift 1 · Total body — lower emphasis'], ['Wed', 'tb-upper', 'Lift 2 · Total body — upper emphasis'], ['Fri', 'tb-split', 'Lift 3 · Total body split — lower compound first']];
  var themes = days === 4 ? MR_RULES.speed4 : MR_RULES.speed3;
  var weekData = [];
  for (var wi = 0; wi < n; wi++) {
    var wr = P.weeks[wi], byDay = {};
    layout.forEach(function (L, li) {
      var lift = mrLiftDay(L[1], opt.phase, wi, opt, pool, mains);
      var label = L[2] + ' · ' + MR_RULES.themeLabel[themes[li]];
      byDay[L[0]] = { type: 'lift', label: label, blocks: [mrSpeedBlock(themes[li], opt.phase, wi, n, pool, ctx), { blockType: 'lift', label: opt.phase === 'french' ? 'French contrast + assistance' : 'Lift', exercises: lift }] };
    });
    var lab = 'W' + (wi + 1) + ' ' + P.label + (wr.dl ? ' · Deload' : '') + (ctx.pr[wi] ? ' · Speed PR week' : '') + (opt.eventAfter && wi === n - 1 ? ' · Pre-event' : '');
    weekData.push({ week: wi + 1, isDeload: !!wr.dl, label: lab, progMod: { label: 'W' + (wi + 1), sets: 1, reps: 1, load: 1 },
      days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(function (d) { return byDay[d] ? Object.assign({ day: d }, byDay[d]) : { day: d, type: 'off', label: 'OFF', blocks: [] }; }) });
  }
  // Pitchers: swap barbell pressing / overhead / catches
  if (opt.pitcher) mrPitcherSwap(weekData);
  var names = {}; weekData.forEach(function (w) { w.days.forEach(function (d) { (d.blocks || []).forEach(function (b) { b.exercises.forEach(function (e) { names[e.name] = 1; }); }); }); });
  mrEnsureExercises(names);
  return {
    athlete: opt.athlete || '(Sandbox)', phase: P.builder, weeks: n, progression: 'linear', activeWeek: 0, weekData: weekData,
    mrRules: { phase: opt.phase, days: days, pitcher: !!opt.pitcher, advanced: !!opt.advanced, method: opt.method || '', fcStyle: opt.fcStyle || 'classic', realPair: opt.realPair || 'bw', eventAfter: !!opt.eventAfter, speedStart: start ? start.label : 'Off-season chain (sandbox)', built: new Date().toISOString() }
  };
}
function mrIs6(opt) { return typeof rz6On === 'function' && rz6On(opt); }
function mrTitle(opt) {
  var P = MR_RULES.phases[opt.phase], m = opt.method && typeof mtMethod === 'function' ? mtMethod(opt.method) : null;
  return '📏 ' + P.label + (opt.phase === 'french' ? ' (' + (opt.fcStyle === 'overcoming' ? 'overcoming' : 'classic') + ')' : '') + (m ? ' · ' + m[2] : '') + ' · ' + (mrIs6(opt) ? 6 : opt.days === 3 ? 3 : 4) + '-day · ' + (opt.weeks === 5 && !mrIs6(opt) ? 5 : 4) + ' wk' + (opt.pitcher ? ' · pitcher' : '');
}

// ── Rules check (speed) ─────────────────────────────────────────────────────
function mrYd(dist) {
  var s = String(dist || '').toLowerCase(), m = s.match(/(\d+(?:\.\d+)?)/); if (!m) return 0;
  var v = +m[1]; return /\bm\b|m$|meter|metre/.test(s) && !/yd/.test(s) ? v * 1.0936 : v;
}
function mrRowYd(e) { var s = parseInt(e.sets, 10) || 1, r = parseInt(e.reps, 10) || 1; return s * r * mrYd(e.distance); }
function mrRowPct(e) { var m = String(e.pct || '').match(/(\d+(?:\.\d+)?)/); return m ? +m[1] : null; }
function mrIsDeload(w) { return !!(w && (w.isDeload || /deload/i.test(w.label || ''))); }
function mrWeekSpeed(w) {
  var o = { hsd: {}, total: 0, maxPct: 0 };
  (w.days || []).forEach(function (d) {
    (d.blocks || []).forEach(function (b) { (b.exercises || []).forEach(function (e) {
      if (!e || e.type !== 'speed') return;
      var k = mrSpeedKind(e), yd = mrRowYd(e);
      if (k !== 'drill' && k !== 'tempo' && k !== 'resisted') o.total += yd;   // sprint yards: free sprints + agility
      if (k === 'accel' || k === 'maxv' || k === 'curve') o.hsd[d.day] = (o.hsd[d.day] || 0) + yd;
      // a speed PR = a max-velocity (top-speed) exposure at ≥ 95%; short accels are always max intent
      if (k === 'maxv') { var p = mrRowPct(e); if (p != null && p > o.maxPct) o.maxPct = p; }
    }); });
  });
  return o;
}
// Returns [{lvl:'red'|'amber', text}]
function mrCheck(st) {
  var out = [], W = (st && st.weekData) || []; if (!W.length) return out;
  var S = W.map(mrWeekSpeed), lastFull = null;
  for (var i = 0; i < W.length; i++) {
    var dl = mrIsDeload(W[i]);
    if (!dl && lastFull != null) {
      var a = S[lastFull], b = S[i];
      Object.keys(b.hsd).forEach(function (day) {
        var prev = a.hsd[day] || 0, cur = b.hsd[day];
        if (prev > 0 && cur > prev * (1 + MR_RULES.speedHsdCap) + 0.5)
          out.push({ lvl: 'red', text: day + ' W' + (lastFull + 1) + ' → W' + (i + 1) + ': high-speed distance ' + Math.round(prev) + ' → ' + Math.round(cur) + ' yd (+' + Math.round((cur / prev - 1) * 100) + '%). Rule: never more than +10% session to session.' });
      });
      if (a.total > 0 && b.total > a.total * (1 + MR_RULES.speedWeekBuild[1]) + 0.5)
        out.push({ lvl: 'amber', text: 'W' + (lastFull + 1) + ' → W' + (i + 1) + ': weekly sprint volume ' + Math.round(a.total) + ' → ' + Math.round(b.total) + ' yd (+' + Math.round((b.total / a.total - 1) * 100) + '%). Rule: build 10–20% a week.' });
    }
    if (!dl) lastFull = i;
    if (i > 0 && S[i].maxPct >= MR_RULES.prPct && S[i - 1].maxPct >= MR_RULES.prPct && !dl && !mrIsDeload(W[i - 1]))
      out.push({ lvl: 'red', text: 'W' + i + ' and W' + (i + 1) + ' are both speed-PR weeks (≥ 95%). Rule: PRs every other week, never back to back.' });
  }
  if (st.mrRules && st.mrRules.eventAfter && S[W.length - 1].maxPct >= MR_RULES.prPct)
    out.push({ lvl: 'red', text: 'Last week (W' + W.length + ') has sprints at ≥ 95% right before the event. Rule: no PRs or 95% the week before.' });
  return out;
}

// ── UI: 🧩 Build from my rules ──────────────────────────────────────────────
function mrAthleteNow() { return (typeof pbMode !== 'undefined' && pbMode === 'sandbox') ? '(Sandbox)' : ((document.getElementById('pb-athlete') || {}).value || '(Sandbox)'); }
function mrLevel(name) { var o = mrStore(MR.levelKey); if (o[name]) return o[name]; var ta = typeof mtTrainingAge === 'function' ? mtTrainingAge(name) : null; return ta != null && ta >= 3 ? 'advanced' : 'developing'; }
function mrOpenBuilder() {
  var go = function () {
    var who = mrAthleteNow();
    MR.f = Object.assign({ phase: 'accumulation', weeks: 4, days: 4, method: '', fcStyle: 'classic', realPair: 'bw', eventAfter: false }, MR.f || {}, { athlete: who });
    MR.f.pitcher = mrIsPitcher(who);
    MR.f.advanced = mrLevel(who) === 'advanced';
    MR.f.goal = (mrStore(MR.goalKey)[who] || '');
    var m = mtModal('🧩 Build from my rules', '<div id="mr-build"></div>', 720); m.id = 'mr-build-modal';
    mrRenderBuilder();
  };
  if (typeof mtEnsure === 'function') mtEnsure(go); else go();
}
function mrRenderBuilder() {
  var host = document.getElementById('mr-build'); if (!host) return;
  var f = MR.f; if (+f.days === 6 && f.phase !== 'realization') f.days = 4;
  var six = mrIs6(f); if (six) { f.weeks = 4; f.method = ''; }
  var sel = 'background:#0f1320;border:1px solid rgba(255,255,255,0.14);border-radius:6px;padding:6px 9px;color:#e2e8f0;font-size:12px;';
  var chip = function (k, v, label) { return '<span class="mr-chip" data-k="' + k + '" data-v="' + mrEsc(String(v)) + '" style="' + (String(f[k]) === String(v) ? MT_CHIP_ON : MT_CHIP) + '">' + label + '</span>'; };
  var methods = (MR_GEN_METHODS[f.phase] || []).map(function (id) { var m = mtMethod(id), u = mrMethodUse(id); return m ? [id, m[2], u] : null; }).filter(Boolean);
  var mss = null; try { mss = mtMSS(f.athlete); } catch (e) {}
  var P = MR_RULES.phases[f.phase];
  var preview = six ? RZ6.max.map(function (w, i) { return '<span style="display:inline-block;margin:0 8px 4px 0;font-family:\'DM Mono\',monospace;font-size:11px;color:' + (w.dl ? '#94a3b8' : '#e2e8f0') + ';">W' + (i + 1) + ' up to 2 @ ' + w.p[w.p.length - 1] + '%' + (w.dl ? ' (deload)' : '') + '</span>'; }).join('') : P.weeks.slice(0, f.weeks).map(function (w, i) {
    return '<span style="display:inline-block;margin:0 8px 4px 0;font-family:\'DM Mono\',monospace;font-size:11px;color:' + (w.dl ? '#94a3b8' : '#e2e8f0') + ';">W' + (i + 1) + ' ' + (f.phase === 'french' ? w.s + ' rounds · ' + w.r + ' @ ' + w.p + '%' : w.s + '×' + (w.r.indexOf(',') >= 0 ? '3 + 2×2' : w.r) + ' @ ' + w.p + '%' + (w.top ? '/' + w.top + '%' : '')) + (w.dl ? ' (deload)' : '') + '</span>';
  }).join('');
  host.innerHTML = '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:10px;padding:10px;background:rgba(99,102,241,0.08);border:1px solid rgba(99,102,241,0.25);border-radius:8px;">'
    + '<span style="font-size:11px;color:#c7d2fe;font-weight:700;">For</span><select id="mr-who" style="' + sel + 'min-width:170px;">'
    + mtWhoOptions().map(function (n) { return '<option value="' + mrEsc(n) + '"' + (n === f.athlete ? ' selected' : '') + '>' + (n === '(Sandbox)' ? '🧪 Sandbox' : mrEsc(n)) + '</option>'; }).join('') + '</select>'
    + '<label style="font-size:11px;color:var(--text2);display:inline-flex;gap:5px;align-items:center;"><input type="checkbox" id="mr-pitch"' + (f.pitcher ? ' checked' : '') + '> Pitcher</label>'
    + '<label style="font-size:11px;color:var(--text2);display:inline-flex;gap:5px;align-items:center;"><input type="checkbox" id="mr-adv"' + (f.advanced ? ' checked' : '') + '> Advanced athlete</label></div>'
    + '<div style="font-size:10px;font-weight:700;color:#94a3b8;text-transform:uppercase;letter-spacing:.6px;margin:4px 0 6px;">Phase</div><div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;">'
    + chip('phase', 'accumulation', 'Accumulation') + chip('phase', 'intensification', 'Intensification') + chip('phase', 'realization', 'Realization') + chip('phase', 'french', 'French contrast peak')
    + '<span style="width:10px;"></span>' + chip('weeks', 4, '4 weeks') + (six ? '' : chip('weeks', 5, '5 weeks')) + '<span style="width:10px;"></span>' + chip('days', 4, '4-day U/L') + chip('days', 3, '3-day total body') + (f.phase === 'realization' && typeof rz6On === 'function' ? chip('days', 6, '6-day: speed / max / dynamic effort') : '') + '</div>'
    + '<div style="margin-bottom:10px;">' + preview + '<div style="font-size:10.5px;color:var(--text3);">' + (six ? 'Max upper (Day 1) and max lower (Day 2)' : 'Main lift') + ' · tempo ' + P.tempo + (f.phase === 'french' ? ' · rounds 3 → 4 → 2 (deload) → 5' : '') + ' · week 3 deload, week 4 heavier with less volume' + (f.weeks === 5 ? ' · week 5: one set fewer, +2.5%' : '') + '</div></div>'
    + (f.phase === 'french' ? '<div style="font-size:10px;font-weight:700;color:#94a3b8;text-transform:uppercase;letter-spacing:.6px;margin:4px 0 6px;">French contrast</div><div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;">'
      + chip('fcStyle', 'classic', 'Classic: heavy → BW plyo → loaded jump → overspeed') + chip('fcStyle', 'overcoming', 'Overcoming: iso → heavy → loaded jump → overspeed') + '</div>' : '')
    + (f.phase === 'realization' ? '<div style="font-size:10px;font-weight:700;color:#94a3b8;text-transform:uppercase;letter-spacing:.6px;margin:4px 0 6px;">Pair the main lift with</div><div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;">'
      + chip('realPair', 'bw', 'Contrast · BW jump') + chip('realPair', 'loaded', 'Contrast · loaded jump') + chip('realPair', 'mb', 'Contrast · med ball') + chip('realPair', 'complex', 'Complex (lift sets, then jumps)') + '</div>' : '')
    + (methods.length && !six ? '<div style="font-size:10px;font-weight:700;color:#94a3b8;text-transform:uppercase;letter-spacing:.6px;margin:4px 0 6px;">Method on the main lift <span style="text-transform:none;font-weight:400;">— your sets × reps × % stay; the method changes how the reps are done</span></div><div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;">'
      + chip('method', '', 'None (straight sets)') + methods.map(function (m) { var adv = m[2] && m[2].level === 'adv'; return adv && !f.advanced ? '<span title="Advanced athletes only" style="' + MT_CHIP + 'opacity:.4;cursor:not-allowed;">' + mrEsc(m[1]) + ' · adv</span>' : chip('method', m[0], mrEsc(m[1]) + (adv ? ' · adv' : '')); }).join('') + '</div>' : '')
    + '<div style="font-size:10px;font-weight:700;color:#94a3b8;text-transform:uppercase;letter-spacing:.6px;margin:4px 0 6px;">Speed</div>'
    + '<div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-bottom:12px;font-size:11.5px;color:var(--text2);">'
    + mrStartHTML(f.athlete)
    + '<span>' + (mss ? 'Best ' + (mss.v * 2.237).toFixed(1) + ' mph (' + mrEsc(mss.src) + ')' : 'No top speed on file yet') + '</span>'
    + '<label>Goal <input id="mr-goal" type="number" step="0.1" min="10" max="30" value="' + mrEsc(String(f.goal || '')) + '" placeholder="mph" style="width:64px;' + sel + 'padding:4px 6px;"> mph</label>'
    + '<label style="display:inline-flex;gap:5px;align-items:center;"><input type="checkbox" id="mr-event"' + (f.eventAfter ? ' checked' : '') + '> Event right after this phase (spring report / competition)</label></div>'
    + '<div style="font-size:10.5px;color:var(--text3);line-height:1.5;margin-bottom:12px;">' + (six ? 'Mon acceleration + max upper · Tue max-V + max lower · Wed mobility / recovery · Thu curvilinear / football routes + dynamic effort total body · Fri accel / decel / agility + higher-rep total body · Sat tempo + mobility · Sun off.' : f.days === 4 ? 'Lift 1 acceleration · Lift 2 max-V (lower) · Lift 3 agility/decel · Lift 4 acceleration/curvilinear.' : 'Lift 1 acceleration · Lift 2 max-V · Lift 3 agility/decel + curvilinear.')
    + ' High-speed distance never rises more than 10% session to session; speed PRs every other week; deloads never flag. Exercises come from your pool — <a href="#" onclick="mrOpenRules(\'pool\');return false;" style="color:#a5b4fc;">edit your pool</a>.</div>'
    + '<div style="display:flex;gap:8px;justify-content:flex-end;"><button onclick="mrOpenRules(\'rules\')" style="padding:8px 14px;background:none;border:1px solid rgba(255,255,255,0.14);border-radius:7px;color:var(--text2);font-size:12px;cursor:pointer;">📏 My rules</button>'
    + '<button id="mr-go" style="padding:8px 18px;background:#6366f1;border:none;border-radius:7px;color:#fff;font-size:12px;font-weight:700;cursor:pointer;">Build it → Program Builder</button></div>';
  host.querySelectorAll('.mr-chip').forEach(function (el) { el.onclick = function () { var k = el.getAttribute('data-k'), v = el.getAttribute('data-v'); MR.f[k] = /^(weeks|days)$/.test(k) ? +v : v; if (k === 'phase') MR.f.method = ''; mrRenderBuilder(); }; });
  host.querySelector('#mr-who').onchange = function () { MR.f.athlete = this.value; MR.f.pitcher = mrIsPitcher(this.value); MR.f.advanced = mrLevel(this.value) === 'advanced'; MR.f.goal = mrStore(MR.goalKey)[this.value] || ''; mrRenderBuilder(); };
  host.querySelector('#mr-pitch').onchange = function () { MR.f.pitcher = this.checked; };
  host.querySelector('#mr-adv').onchange = function () {
    MR.f.advanced = this.checked; if (!this.checked) MR.f.method = '';
    if (MR.f.athlete !== '(Sandbox)') { var o = mrStore(MR.levelKey); o[MR.f.athlete] = this.checked ? 'advanced' : 'developing'; mrStoreSet(MR.levelKey, o, 'athlete level'); }
    mrRenderBuilder();
  };
  host.querySelector('#mr-event').onchange = function () { MR.f.eventAfter = this.checked; };
  var lv = host.querySelector('#mr-start-level'); if (lv) lv.onchange = function () { mrSetStartLevel(MR.f.athlete, this.value); mrRenderBuilder(); };
  host.querySelector('#mr-goal').onchange = function () {
    MR.f.goal = parseFloat(this.value) || '';
    if (MR.f.athlete !== '(Sandbox)') { var o = mrStore(MR.goalKey); if (MR.f.goal) o[MR.f.athlete] = MR.f.goal; else delete o[MR.f.athlete]; mrStoreSet(MR.goalKey, o, 'speed goal'); }
  };
  host.querySelector('#mr-go').onclick = function () { mrBuildIntoBuilder(Object.assign({}, MR.f)); };
}
function mrBuildIntoBuilder(opt) {
  var st;
  try { st = mrBuild(opt); } catch (e) { __errLog.caught(e, 'my-rules build'); if (typeof showStatus === 'function') showStatus('⚠️ Couldn\'t build: ' + e.message, 'error'); return; }
  var m = document.getElementById('mr-build-modal'); if (m) m.remove();
  MR.last = opt;
  // always land on Program Builder (the generator can be opened from the My Rules page or the library)
  try { if (typeof planOpen === 'function' && !document.querySelector('#page-program.active, #page-program[style*="block"]')) planOpen('program'); } catch (e) { __errLog.caught(e, 'my-rules open builder'); }
  mtLoadIntoBuilder({ name: mrTitle(opt), notes: 'Built from your rules', pbState: st, mr: true }, opt.athlete || '(Sandbox)');
  if (typeof PB_STATE !== 'undefined' && PB_STATE) PB_STATE.mrRules = st.mrRules;
}

function mrFmtStart(st) {
  var t = st.themes, f = function (k, n) { return t[k] ? n + ' ' + t[k][0] + ' × ' + t[k][1] : ''; };
  return [f('accel', 'starts'), f('maxv', 'max-V'), f('curve', 'curves'), f('agility', 'agility')].filter(Boolean).join(' · ') + ' yd';
}
function mrSetStartLevel(athlete, level) { if (!athlete || athlete === '(Sandbox)') return; var o = mrStore(MR.startKey); o[athlete] = level; mrStoreSet(MR.startKey, o, 'speed starting point'); }
function mrStartHTML(athlete) {
  var st = mrSpeedStart(athlete);
  var box = 'flex-basis:100%;padding:7px 9px;border-radius:7px;background:rgba(56,189,248,0.07);border:1px solid rgba(56,189,248,0.25);font-size:11.5px;color:var(--text2);';
  if (!st) return '<div style="' + box + '">Starts from: the end of your off-season chain (sandbox — pick an athlete to start from his own volume)</div>';
  if (st.src === 'program') return '<div style="' + box + '"><b style="color:#7dd3fc;">Starts from his last program</b> — ' + mrEsc(st.label) + ' · ' + mrEsc(mrFmtStart(st)) + (st.lastPR ? ' · that week was a PR week, so week 1 is sub-max' : '') + '</div>';
  return '<div style="' + box + '"><b style="color:#7dd3fc;">Not on your program</b> — start from <select id="mr-start-level" style="background:#0f1320;border:1px solid rgba(255,255,255,0.14);border-radius:5px;color:#e2e8f0;font-size:11.5px;padding:2px 5px;">'
    + Object.keys(MR_START_LEVELS).map(function (k) { return '<option value="' + k + '"' + (k === st.level ? ' selected' : '') + '>' + mrEsc(MR_START_LEVELS[k].label) + '</option>'; }).join('') + '</select> · ' + mrEsc(mrFmtStart(st)) + '</div>';
}

// ── 🌵 Spring Training Ramp fitted to the athlete ────────────────────────────
// The ramp is written for someone coming off the French contrast peak. Anyone starting lower builds
// from his own volume (≤ +10% a session) and gets told how many weeks short of full volume he is.
function mrFillRows(rows, target) {
  var unit = rows.map(function (e) { return (parseInt(e.reps, 10) || 1) * mrYd(e.distance); });
  var sets = rows.map(function () { return 0; }), tot = 0, grew = true;
  while (grew) { grew = false; for (var i = 0; i < rows.length; i++) if (unit[i] && tot + unit[i] <= target + 0.5) { sets[i]++; tot += unit[i]; grew = true; } }
  if (!tot && rows.length) {   // shorter than one rep: shorten the first row to fit (5-yd steps)
    var d = Math.max(5, Math.floor(target / 5) * 5); rows[0].distance = d + 'yd'; rows[0].reps = '1'; sets[0] = 1; tot = d;
  }
  rows.forEach(function (e, i) { if (sets[i]) e.sets = String(sets[i]); else e._drop = 1; });
  return tot;
}
function mrRampFit(st, t, athlete) {
  if (!t || !/^mw:spring-/.test(t.key || '') || !athlete || athlete === '(Sandbox)') return st;
  var start = mrSpeedStart(athlete); if (!start) return st;
  var W = st.weekData, short = {}, kinds = ['accel', 'maxv', 'curve'];
  var prev = {};   // day|kind → yards last week
  W.forEach(function (w, wi) {
    w.days.forEach(function (d) {
      kinds.forEach(function (k) {
        var rows = []; (d.blocks || []).forEach(function (b) { (b.exercises || []).forEach(function (e) { if (e && e.type === 'speed' && mrSpeedKind(e) === k) rows.push(e); }); });
        if (!rows.length) return;
        var tpl = rows.reduce(function (a, e) { return a + mrRowYd(e); }, 0), key = d.day + '|' + k, s0 = start.themes[k][0] * start.themes[k][1];
        var last = prev[key] != null ? prev[key] : s0;
        var cap = wi === 0 ? (start.src === 'program' ? s0 * 1.10 : s0) : wi === 1 ? last * 1.10 : last * 0.6;
        var target = Math.min(tpl, cap);
        if (wi === 0 && target < tpl - 0.5) { var n = 0, x = s0; while (x < tpl - 0.5 && n < 20) { x *= 1.1; n++; } short[k] = Math.max(short[k] || 0, n); }
        prev[key] = target < tpl - 0.5 ? mrFillRows(rows, target) : tpl;
      });
      (d.blocks || []).forEach(function (b) { b.exercises = (b.exercises || []).filter(function (e) { return !e._drop; }); });
    });
  });
  var ks = Object.keys(short);
  var weeksShort = ks.length ? Math.max.apply(null, ks.map(function (k) { return short[k]; })) - 2 : 0;   // the ramp itself builds 2 sessions
  st.mrRamp = { start: start.label, weeksShort: Math.max(0, weeksShort) };
  var msg = start.src === 'program' ? 'Spring Ramp picks up from ' + start.label : 'Spring Ramp built up from: ' + start.label;
  if (weeksShort > 0) msg += ' — ' + weeksShort + ' week' + (weeksShort === 1 ? '' : 's') + ' short of full spring volume; start his speed work ' + weeksShort + ' week' + (weeksShort === 1 ? '' : 's') + ' earlier to reach it';
  else if (ks.length) msg += ' — reaches full spring volume';
  setTimeout(function () { if (typeof showStatus === 'function') showStatus('🌵 ' + msg); }, 60);
  return st;
}

// ── UI: 📏 My Rules page (rules · exercise pool · methods · check) ───────────
function mrOpenRules(tab) {
  var go = function () {
    MR.tab = tab || MR.tab || 'rules';
    var old = document.getElementById('mr-rules-modal'); if (old) old.remove();
    var m = mtModal('📏 My Rules', '<div id="mr-rules"></div>', 860); m.id = 'mr-rules-modal';
    mrRenderRules();
  };
  if (typeof mtEnsure === 'function') mtEnsure(go); else go();
}
function mrRuleList(items) { return '<ul style="margin:4px 0 12px 18px;padding:0;font-size:12px;color:var(--text2);line-height:1.6;">' + items.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul>'; }
function mrH(t) { return '<div style="font-size:11px;font-weight:700;color:#a5b4fc;text-transform:uppercase;letter-spacing:.6px;margin:12px 0 4px;">' + t + '</div>'; }
function mrRulesTab() {
  var ph = function (k) {
    var P = MR_RULES.phases[k];
    return '<tr><td style="padding:4px 8px;color:#fff;font-weight:600;">' + P.label + '</td>' + P.weeks.slice(0, 4).map(function (w) { return '<td style="padding:4px 8px;font-family:\'DM Mono\',monospace;color:' + (w.dl ? '#94a3b8' : '#e2e8f0') + ';">' + (k === 'french' ? w.s + ' rds · ' + w.r + '@' + w.p : w.s + '×' + (w.r.indexOf(',') >= 0 ? '3, 2×2' : w.r) + ' @' + w.p + (w.top ? '/' + w.top : '')) + '%</td>'; }).join('') + '<td style="padding:4px 8px;font-family:\'DM Mono\',monospace;">' + P.tempo + '</td></tr>';
  };
  return mrH('Off-season year')
    + mrRuleList(['Prep 2–3 wk → Accumulation 4 → Intensification 4 (or 5) → Realization 3–4 (or 5) → French contrast peak 2–3 → spring training', 'Off-season: 4 lifts a week (Upper / Lower / Upper / Lower) until spring training. 3-day weeks: total body — lower emphasis / upper emphasis / split with the lower compound first', 'In season: 2 lifts a week — one per 3-game series (your in-season templates)'])
    + mrH('Main compound lift — week by week')
    + '<table style="border-collapse:collapse;font-size:12px;margin-bottom:4px;"><tr style="color:#94a3b8;font-size:10px;text-transform:uppercase;"><td style="padding:4px 8px;">Phase</td><td style="padding:4px 8px;">W1</td><td style="padding:4px 8px;">W2</td><td style="padding:4px 8px;">W3 deload</td><td style="padding:4px 8px;">W4</td><td style="padding:4px 8px;">Tempo</td></tr>'
    + MR_RULES.order.map(ph).join('') + '</table>'
    + mrRuleList(['Load by % of 1RM, with RPE as the check', 'Week 3 is the deload; week 4 goes up in intensity and down in overall volume', 'A 5-week phase adds one more week after week 4: one set fewer, +2.5%', 'Realization week 4: 3 × 3, then 2 × 2', 'Realization · 6-day option: max upper and max lower work up to a heavy double — 85% → 89% → 80% (deload) → 93%'])
    + mrH('Day layout')
    + mrRuleList(['Speed always comes first', 'Upper day: A1 jump / med ball + A2 core · B1 main lift + B2 antagonist · C assistance · D remedial · E grip / forearm',
      'Lower day: the compound is paired with mobility (or an explosive jump)', 'Realization: the pairings move to contrast and complex — heavy lift → BW jump, loaded jump or med ball; or complex (lift sets, then jumps)',
      'Supporting lifts: C 3 × 8–12 · D 2–3 × 10–15 · E 2–3 sets (deload and week 4 drop a set)'])
    + mrH('Realization · 6-day option')
    + mrRuleList(['Day 1: resisted → free sprint contrast and steal starts (10–25 yd, 4–8 working reps) · horizontal press to a heavy double + plyo push-up or med ball · heavy row · cuff, grip, core',
      'Day 2: flying 10s at 80–90% with a 10-yd build, then Sprint-Fly-Float-Fly (40–60 yd total) · squat to a heavy double + jump · hamstring, frontal plane, transverse plane, hip flexion, hip extension, adductor',
      'Day 3: mobility / recovery menu — FRC, easy bike or walk, soft tissue + breathing, sauna / cold tub / pool', 'Day 4: curved sprints and football routes with a ball · dynamic effort: speed trap bar + speed bench at 50 → 55 → 60% with bands / chains, loaded jumps and throws at 30–45%, sled push / drag contrast',
      'Day 5: sprint to stick, reactive, first-step reads / rundowns · higher-rep total body, assistance only (2–3 × 8–12)', 'Day 6: tempo 8–10 × 100 yd at 65–70% + mobility · Day 7 off'])
    + mrH('French contrast peak')
    + mrRuleList(['Lower 1 squat variation · Upper 1 horizontal push · Lower 2 deadlift from the floor · Upper 2 horizontal pull', 'Classic: 1 heavy compound · 2 bodyweight plyo · 3 loaded jump · 4 overspeed jump', 'Overcoming option: 1 overcoming mimic isometric · 2 heavy compound · 3 loaded jump · 4 overspeed jump', '3 → 5 rounds through the phase; the deload week is 2 rounds'])
    + mrH('Speed')
    + mrRuleList(['4-day: Lift 1 acceleration · Lift 2 max velocity (lower) · Lift 3 agility / deceleration · Lift 4 acceleration / curvilinear', '3-day: Lift 1 acceleration · Lift 2 max velocity · Lift 3 agility / deceleration + curvilinear',
      'Continuity: the French contrast peak ends where the Spring Training Ramp starts; the ramp holds that volume, PRs in week 2 and tapers into camp (≤ 90%)',
      'Every athlete starts from his own volume: on my program → the last full week of his most recent program (he did it); not on my program → a starting level I pick. From there it builds ≤ 10% a session — and the Spring Ramp says how many weeks short of full volume he is', 'Resisted sprints early → free sprints → flys / max speed; accels + tempo → flys → max velocity → game speed / curves', 'Intensity by ALTIS zones (% of max speed) and total yards a week, building 10–20%',
      '<b>High-speed distance never goes up more than 10% from session to session</b> (deload weeks ignored)', '<b>Never PR back-to-back weeks</b> — every other week (Les Spellman)', '<b>The week before an event: no PRs and nothing at 95% of max</b>', 'A deload never causes a flag', 'Decelerations matched 1:1 with accelerations'])
    + mrH('Methods')
    + mrRuleList(['Your rules come first; a method changes how the reps are done, not your sets × reps × %', 'Your exercise selection with the method — not the course\'s exercises', 'Hypertrophy clusters: accumulation, advanced athletes · 1¼ reps: intensification · everything else in the library: advanced athletes'])
    + mrH('Pitchers')
    + mrRuleList(['Same structure; barbell pressing, overhead pressing and catches are swapped', 'Lift days work around the throwing schedule — matters most as spring gets close']);
}
function mrPoolTab() {
  var pool = mrPool(), prefs = mrPoolPrefs();
  var hidden = Object.keys(prefs.off);
  var dl = '<datalist id="mr-ex-list">' + mrDB().map(function (e) { return '<option value="' + mrEsc(e.name) + '">'; }).join('') + '</datalist>';
  return '<div style="font-size:11.5px;color:var(--text3);margin-bottom:10px;line-height:1.5;">Built from your own templates (most-used first). ★ = first choice when a program is built · ✕ = never use · + = add from your exercise library. Phase templates from the Method Library load with these too.</div>' + dl
    + MR_GROUP_ORDER.map(function (g) {
      var list = pool[g] || [];
      return '<div style="border:1px solid rgba(255,255,255,0.07);border-radius:8px;padding:8px 10px;margin-bottom:6px;"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;"><div style="font-size:11px;font-weight:700;color:#c7d2fe;">' + mrEsc(MR_GROUP_LABEL[g] || g) + '</div>'
        + '<div style="display:flex;gap:4px;"><input id="mr-add-' + g + '" list="mr-ex-list" placeholder="Add exercise…" style="width:170px;background:var(--bg3);border:1px solid var(--border);border-radius:5px;color:var(--text);font-size:11px;padding:3px 6px;"><button onclick="mrPoolAdd(\'' + g + '\')" style="padding:2px 8px;border-radius:5px;border:1px solid rgba(99,102,241,.5);background:transparent;color:#c7d2fe;font-size:11px;cursor:pointer;">+</button></div></div>'
        + '<div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:6px;">' + (list.length ? list.map(function (x) {
          return '<span class="mr-ex" style="display:inline-flex;align-items:center;gap:4px;padding:3px 8px;border-radius:12px;font-size:11px;border:1px solid ' + (x.star ? '#f59e0b' : 'rgba(255,255,255,0.12)') + ';background:' + (x.star ? 'rgba(245,158,11,0.12)' : 'rgba(255,255,255,0.03)') + ';color:var(--text2);">'
            + '<a href="#" title="First choice" onclick="mrPoolToggle(\'' + g + '\',\'' + mrJsq(x.name) + '\',\'star\');return false;" style="color:' + (x.star ? '#fbbf24' : '#64748b') + ';text-decoration:none;">★</a>' + mrEsc(x.name)
            + (x.uses ? '<span style="color:#64748b;font-size:9.5px;">' + x.uses + '</span>' : '')
            + '<a href="#" title="Never use" onclick="mrPoolToggle(\'' + g + '\',\'' + mrJsq(x.name) + '\',\'off\');return false;" style="color:#64748b;text-decoration:none;">✕</a></span>';
        }).join('') : '<span style="font-size:11px;color:var(--text3);">None — add one</span>') + '</div></div>';
    }).join('')
    + (hidden.length ? '<div style="font-size:11px;color:var(--text3);margin-top:10px;">Hidden: ' + hidden.map(function (k) { var i = k.indexOf('|'); return '<a href="#" onclick="mrPoolToggle(\'' + mrJsq(k.slice(0, i)) + '\',\'' + mrJsq(k.slice(i + 1)) + '\',\'on\');return false;" style="color:#93c5fd;">' + mrEsc(k.slice(i + 1)) + ' ↺</a>'; }).join(' · ') + '</div>' : '');
}
function mrMethodsTab() {
  var all = typeof MT_METHODS !== 'undefined' ? MT_METHODS : [];
  var by = {}; all.forEach(function (m) { var u = mrMethodUse(m[0]); var k = (u.phase || 'any') + '|' + u.level; (by[k] = by[k] || []).push(m); });
  var sec = [['accumulation|adv', 'Accumulation · advanced'], ['intensification|all', 'Intensification · every athlete'], ['intensification|adv', 'Intensification · advanced'], ['realization|all', 'Realization · every athlete'], ['realization|adv', 'Realization · advanced'], ['french|all', 'French contrast peak'], ['any|adv', 'Other — advanced athletes only'], ['accumulation|all', 'Accumulation · every athlete']];
  return '<div style="font-size:11.5px;color:var(--text3);margin-bottom:8px;line-height:1.5;">How you use the methods. The 🧪 method picker in Program Builder shows the same tag on every method. Your sets × reps × % come first; the method changes how the reps are done. Phase templates load with your exercises.</div>'
    + sec.filter(function (s) { return (by[s[0]] || []).length; }).map(function (s) {
      return mrH(s[1] + ' (' + by[s[0]].length + ')') + '<div style="font-size:11.5px;color:var(--text2);line-height:1.6;">' + by[s[0]].map(function (m) { return mrEsc(m[2]); }).join(' · ') + '</div>';
    }).join('');
}
function mrCheckTab() {
  var st = typeof PB_STATE !== 'undefined' ? PB_STATE : null;
  if (!st || !(st.weekData || []).length) return '<div style="font-size:12px;color:var(--text3);">Open a program in Program Builder, then check it here.</div>';
  var L = mrCheck(st);
  return '<div style="font-size:12px;color:var(--text2);margin-bottom:8px;">' + mrEsc(((document.getElementById('pb-program-name') || {}).value) || 'Program in the builder') + ' · ' + st.weekData.length + ' weeks</div>'
    + (L.length ? L.map(function (i) { return '<div style="padding:7px 10px;margin-bottom:5px;border-radius:6px;font-size:12px;border:1px solid ' + (i.lvl === 'red' ? 'rgba(239,68,68,.45)' : 'rgba(245,158,11,.45)') + ';color:' + (i.lvl === 'red' ? '#fca5a5' : '#fcd34d') + ';">' + mrEsc(i.text) + '</div>'; }).join('')
      : '<div style="padding:8px 10px;border-radius:6px;font-size:12px;border:1px solid rgba(34,197,94,.45);color:#86efac;">✓ Follows your speed rules</div>');
}
function mrRenderRules() {
  var host = document.getElementById('mr-rules'); if (!host) return;
  var tab = MR.tab || 'rules';
  var t = function (k, l) { return '<span class="mr-tab" data-t="' + k + '" style="' + (tab === k ? MT_CHIP_ON : MT_CHIP) + '">' + l + '</span>'; };
  host.innerHTML = '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px;align-items:center;">' + t('rules', '📏 Rules') + t('pool', '🧢 My exercise pool') + t('methods', '🧪 Methods — how I use them') + t('check', '✓ Check the program') + t('athletes', '🧍 Athlete rules')
    + '<button onclick="mrOpenBuilder()" style="margin-left:auto;padding:6px 12px;background:#6366f1;border:none;border-radius:6px;color:#fff;font-size:11.5px;font-weight:700;cursor:pointer;">🧩 Build from my rules</button></div>'
    + '<div>' + (tab === 'athletes' && typeof arTab === 'function' ? arTab() : tab === 'pool' ? mrPoolTab() : tab === 'methods' ? mrMethodsTab() : tab === 'check' ? mrCheckTab() : mrRulesTab()) + '</div>';
  host.querySelectorAll('.mr-tab').forEach(function (el) { el.onclick = function () { MR.tab = el.getAttribute('data-t'); mrRenderRules(); }; });
}

// ── Method Library: his exercises in the phase templates ─────────────────────
function mrSwapOn() { return localStorage.getItem(MR.swapKey) !== 'off'; }
function mrToggleSwap() { lsSave(MR.swapKey, mrSwapOn() ? 'off' : 'on', 'template setting'); var b = document.getElementById('mr-swap-btn'); if (b) b.outerHTML = mrSwapBtn(); }
function mrSwapBtn() { var on = mrSwapOn(); return '<span id="mr-swap-btn" onclick="mrToggleSwap()" title="Load phase templates with the exercises from your pool, keeping the method\'s sets, reps, load and tempo" style="' + (on ? MT_CHIP_ON : MT_CHIP) + '">🧢 My exercises ' + (on ? 'ON' : 'OFF') + '</span>'; }
// Swap a course template's lifts for his pool, by movement. Keeps sets / reps / load / tempo / method.
function mrPersonalize(st, t) {
  if (!mrSwapOn() || !t || t.mr || (t.key && /^(mw:|mine:|bi:)/.test(t.key)) || t.kind === 'mine' || t.kind === 'lib') return st;
  if (!t.key && !t.source) return st;
  var pool = mrPool(), pitcher = t.variant === 'pitcher' || /-p$/.test(t.key || ''), n = 0;
  (st.weekData || []).forEach(function (w) { (w.days || []).forEach(function (d) {
    var used = {}; (d.blocks || []).forEach(function (b) { (b.exercises || []).forEach(function (e) { if (e && e.name) used[e.name] = 1; }); });
    (d.blocks || []).forEach(function (b) { (b.exercises || []).forEach(function (e) {
      if (!e || e.type === 'speed' || /Pitcher swap/i.test(e.notes || '')) return;
      var g = mrGroup(e.name, e.cat, e.type); if (!pool[g] || /^(other|fc_)/.test(g)) return;
      if (pool[g].some(function (x) { return x.name === e.name; })) return;    // already one of his
      var pct = /%/.test(e.load || '') && /^\s*\d/.test(e.load || '');
      var cands = pool[g].filter(function (x) { return !used[x.name] && !(pitcher && MR_PITCHER_SWAP[x.name]) && mrDbEx(x.name) && (!pct || mrDbEx(x.name).liftKey); });
      var x = cands[0]; if (!x) return;
      e.notes = 'Your exercise (template: ' + e.name + ')' + (e.notes ? ' · ' + e.notes : '');
      used[x.name] = 1; e.name = x.name; e.cat = mrDbEx(x.name).cat; n++;
    }); });
  }); });
  st.mrSwapped = n;
  return st;
}

// ── Wiring ──────────────────────────────────────────────────────────────────
Hooks.transform('mt:template', function (st, t) { return mrPersonalize(st, t); }, 'my rules · my exercises');
Hooks.transform('mt:template', function (st, t, athlete) { return mrRampFit(st, t, athlete); }, 'my rules · spring ramp start');
Hooks.transform('mt:libBar', function (bar) {
  return bar.replace(/<\/div>$/, '') + '<span style="width:6px;"></span>' + mrSwapBtn()
    + '<span onclick="mrOpenRules(\'rules\')" style="' + MT_CHIP + '">📏 My rules</span><span onclick="mrOpenBuilder()" style="' + MT_CHIP + '">🧩 Build from my rules</span></div>';
}, 'my rules · library bar');
// 🧪 picker: how Mark uses each method
Hooks.on('pb:methodMenu', function () {
  var mo = document.getElementById('mt-method-modal'); if (!mo) return;
  mo.querySelectorAll('.mt-meth').forEach(function (b) {
    var id = b.getAttribute('data-id'), m = typeof mtMethod === 'function' ? mtMethod(id) : null; if (!m) return;   // speed presets have no tag
    var u = mrMethodUse(id); if (!u || b.querySelector('.mr-use')) return;
    var tag = document.createElement('div'); tag.className = 'mr-use';
    tag.style.cssText = 'font-size:10px;margin-top:3px;color:' + (u.level === 'adv' ? '#fca5a5' : '#86efac') + ';';
    tag.textContent = '📏 My use: ' + u.text;
    b.appendChild(tag);
  });
}, 'my rules · method tags');
// Before "Send": the speed rules
// Only programs built from his rules stop here; any program can be checked on the My Rules page
Hooks.gate('pb:send', function (next) {
  var L = [];
  try { L = typeof PB_STATE !== 'undefined' && PB_STATE && PB_STATE.mrRules ? mrCheck(PB_STATE) : []; } catch (e) { __errLog.caught(e, 'my-rules check'); }
  if (!L.some(function (i) { return i.lvl === 'red'; })) return next();
  var m = mtModal('📏 This breaks your speed rules', '<div style="font-size:12px;color:var(--text2);margin-bottom:10px;">Fix it in the builder, or send it anyway.</div>'
    + L.map(function (i) { return '<div style="padding:7px 10px;margin-bottom:5px;border-radius:6px;font-size:12px;border:1px solid ' + (i.lvl === 'red' ? 'rgba(239,68,68,.45)' : 'rgba(245,158,11,.45)') + ';color:' + (i.lvl === 'red' ? '#fca5a5' : '#fcd34d') + ';">' + mrEsc(i.text) + '</div>'; }).join('')
    + '<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px;"><button class="mr-back" style="padding:8px 14px;background:none;border:1px solid rgba(255,255,255,0.14);border-radius:7px;color:var(--text2);font-size:12px;cursor:pointer;">Go back and fix</button>'
    + '<button class="mr-send" style="padding:8px 14px;background:#ef4444;border:none;border-radius:7px;color:#fff;font-size:12px;font-weight:700;cursor:pointer;">Send anyway</button></div>', 560);
  m.id = 'mr-gate';
  m.querySelector('.mr-back').onclick = function () { m.remove(); };
  m.querySelector('.mr-send').onclick = function () { m.remove(); next(); };
}, 12, 'my rules · speed');
// Program Builder → Start: ONE main way in — "＋ New block" (built from his rules) — with the other ways
// (template / scratch / saved, phase templates, My rules, recent) tucked under "Other ways to start" (Dec 16 review)
(function () {
  var tabs = document.getElementById('pb-start-tabs'); if (!tabs) return;
  var main = document.createElement('button'); main.id = 'mr-new-block'; main.setAttribute('onclick', 'mrOpenBuilder()');
  main.title = 'Build a block from your rules (phase, days, his exercises and athlete rules) — it opens here to edit before you send';
  main.style.cssText = 'width:100%;margin-top:4px;padding:12px 8px;background:#f59e0b;border:none;border-radius:8px;color:#111;font-size:13.5px;font-weight:800;cursor:pointer;';
  main.textContent = '＋ New block';
  var more = document.createElement('details'); more.id = 'pb-start-more';
  more.innerHTML = '<summary style="cursor:pointer;font-size:11px;color:var(--text3);padding:4px 2px;">Other ways to start — template · scratch · saved · my rules</summary>';
  tabs.parentNode.insertBefore(main, tabs);
  tabs.parentNode.insertBefore(more, tabs);
  var moved = [tabs].concat([].slice.call(document.querySelectorAll('.pb-start-pane')));
  moved.forEach(function (el) { more.appendChild(el); });
  var pane = document.getElementById('pb-pane-tpl');
  if (pane) {
    var box = document.createElement('div'); box.id = 'mr-start';
    box.innerHTML = '<button onclick="mrOpenRules(\'rules\')" style="width:100%;padding:8px 6px;background:rgba(255,255,255,0.04);border:1px solid var(--border2);border-radius:7px;color:var(--text2);font-size:12px;cursor:pointer;">📏 My rules</button>';
    var lib = pane.querySelector('button[onclick="mtOpenLibrary()"]');
    if (lib && lib.nextSibling) pane.insertBefore(box, lib.nextSibling); else pane.appendChild(box);
  }
  more.style.marginTop = '2px';
})();
