// Loads from 1RMs, progression models, week-to-week scaling and the
// week-to-week Program Check — what athletes actually see on their page.
const test = require('node:test'), assert = require('node:assert');
const { context, loadFiles, loadNames } = require('./helpers');

const tc = loadFiles(context(), ['js/training-core.js']).TC;

test('Epley 1RM estimate', () => {
  assert.strictEqual(tc.epley(100, 1), 100);
  assert.strictEqual(+tc.epley(100, 5).toFixed(2), 116.67);
  assert.strictEqual(tc.epley(100, 13), null, 'more than 12 reps is too far out to estimate');
  assert.strictEqual(tc.epley(0, 5), null);
});

test('Loads round to the nearest 5 lb (MROUND)', () => {
  assert.strictEqual(tc.mround(137), 135);
  assert.strictEqual(tc.mround(138), 140);
  assert.strictEqual(tc.mround(141, 2.5), 140);
});

test('% of 1RM is read from the load text', () => {
  assert.strictEqual(tc.pctOf({ load: '75%' }), 75);
  assert.strictEqual(tc.pctOf({ load: '50% + light bands' }), 50);
  assert.strictEqual(tc.pctOf({ load: 'RPE 8' }), null);
});

const pb = loadNames(context(), ['js/app/12-program-builder.js'], ['pbGetProgression']);
test('Progression: Week 1 is the baseline for every model', () => {
  ['linear', 'wave', 'dup', 'block'].forEach(m => {
    const w = pb.pbGetProgression(m, 1, 4, false);
    if (m !== 'dup' && m !== 'block') assert.deepStrictEqual([w.sets, w.reps, w.load], [1, 1, 1], m);
  });
});
test('Progression: linear load climbs every week; deload drops sets and load', () => {
  const loads = [1, 2, 3].map(w => pb.pbGetProgression('linear', w, 4, false).load);
  assert.ok(loads[0] < loads[1] && loads[1] < loads[2], loads.join(' < '));
  const d = pb.pbGetProgression('linear', 4, 4, true);
  assert.deepStrictEqual([d.sets, d.load], [0.6, 0.7]);
  assert.match(d.label, /Deload/);
});

// Program Builder tools: Day across weeks + week-to-week checks
const xw = loadFiles(context(), ['js/app/00-hooks.js', 'js/pb-weeks.js', 'js/pb-tools.js']);   // the week tools register on Hooks
test('Scaling a % load: capped at 100% unless it started above 100%', () => {
  assert.strictEqual(xw.xwScale({ load: '70%' }, { load: 1 }, { load: 1.05 }).load, '74%');
  assert.strictEqual(xw.xwScale({ load: '98%' }, { load: 1 }, { load: 1.05 }).load, '100%');
  assert.strictEqual(xw.xwScale({ load: '105% eccentric' }, { load: 1 }, { load: 1.05 }).load, '110% eccentric');
  assert.strictEqual(xw.xwScale({ sets: '4', reps: '5' }, { sets: 1, reps: 1 }, { sets: 1.25, reps: 0.8 }).sets, '5');
});

function ex(name, load, extra) { return Object.assign({ name, type: 'lift', sets: '3', reps: '5', load }, extra || {}); }
function day(exs) { return { day: 'Mon', type: 'lift', label: 'Lower', blocks: [{ blockType: 'lift', label: 'Main', exercises: exs }] }; }
function prog(weeks) { return { athlete: '(Sandbox)', weekData: weeks.map((exs, i) => ({ week: i + 1, isDeload: false, label: 'W' + (i + 1), days: [day(exs)] })) }; }

test('Day across weeks: rows line up by exercise name, not position', () => {
  xw.PB_STATE = prog([[ex('Squat', '70%'), ex('RDL', '65%')], [ex('RDL', '67%'), ex('Squat', '72%')]]);
  const r = xw.xwRows(0)[0].rows;
  assert.deepStrictEqual([...r.map(x => x.name)], ['Squat', 'RDL']);
  assert.strictEqual(r[0].cells[1].ex.load, '72%');
});

test('Week-to-week check: a lift missing from a middle week is flagged', () => {
  xw.PB_STATE = prog([[ex('Squat', '70%'), ex('RDL', '65%')], [ex('Squat', '72%')], [ex('Squat', '74%'), ex('RDL', '67%')]]);
  const msgs = xw.pcWeekChecks(xw.PB_STATE).map(c => c.msg);
  assert.ok(msgs.some(m => /RDL is missing from Week 2/.test(m)), msgs.join(' | '));
});

test('Week-to-week check: load up more than 10% is flagged, a normal step is not', () => {
  xw.PB_STATE = prog([[ex('Squat', '70%'), ex('Bench', '70%')], [ex('Squat', '80%'), ex('Bench', '73%')]]);
  const msgs = xw.pcWeekChecks(xw.PB_STATE).map(c => c.msg);
  assert.ok(msgs.some(m => /Squat load jumps 70% → 80%/.test(m)), msgs.join(' | '));
  assert.ok(!msgs.some(m => /Bench load jumps/.test(m)));
});

test('Week-to-week check: 4+ weeks with no deload is flagged; marking one clears it', () => {
  const p = prog([[ex('Squat', '70%')], [ex('Squat', '72%')], [ex('Squat', '74%')], [ex('Squat', '76%')]]);
  xw.PB_STATE = p;
  assert.ok(xw.pcWeekChecks(p).some(c => /No deload/.test(c.msg)));
  p.weekData[3].isDeload = true;
  assert.ok(!xw.pcWeekChecks(p).some(c => /No deload/.test(c.msg)));
});

test('Weekly method waves step 50 → 55 → 60% and reset after a deload', () => {
  xw.mtMethod = id => id === 'ws-de-lower' ? ['ws-de-lower', 'Westside', 'DE lower', '12', '2', '50%', '', '', '3-week wave 50 / 55 / 60%'] : null;
  const p = prog([1, 2, 3, 4, 5].map(() => [ex('Box Squat', '50% + light bands', { method: 'ws-de-lower' })]));
  p.weekData[3].isDeload = true;
  xw.PB_STATE = p;
  xw.xwRewave([0]);
  assert.deepStrictEqual([...p.weekData.map(w => w.days[0].blocks[0].exercises[0].load)],
    ['50% + light bands', '55% + light bands', '60% + light bands', '50% + light bands', '50% + light bands']);
});

// ── Program Builder: quieter checks, main lifts, pairs, lift names ──────────
const ck = loadNames(context({ TC: tc, EXERCISE_DB: [] }), ['js/coach-loop.js'], ['pbCheckRulesCore', 'pbGroupChecks', 'HEAVY_LB_CATS']);
const pbDay = (dn, type, blocks) => ({ day: dn, type, label: '', blocks });
const pbBlk = (blockType, names) => ({ blockType, exercises: names.map(n => ({ name: n[0], pair: n[1], sets: '3', reps: '5', load: '' })) });
test('Checks: conditioning (ESD) days skip the speed-first and pairing rules', () => {
  const wk = w => ({ week: w, days: [
    pbDay('Mon', 'lift', [pbBlk('lift', [['Squat', 'A']]), pbBlk('speed', [['Sprint', 'A']])]),
    pbDay('Sat', 'esd', [pbBlk('lift', [['Hip 90/90', 'A']]), pbBlk('speed', [['Tempo Run', 'B']])])
  ] });
  const msgs = ck.pbCheckRulesCore({ weekData: [wk(1), wk(2)] }).map(x => x.msg);
  assert.ok(msgs.some(m => /^W1 Mon: speed block isn't first/.test(m)), msgs.join(' | '));
  assert.ok(msgs.some(m => /^W1 Mon: pair A has one exercise/.test(m)));
  assert.ok(!msgs.some(m => / Sat:/.test(m)), 'nothing on the ESD day: ' + msgs.join(' | '));
});
test('Checks: the same issue across weeks is one line', () => {
  const L = [1, 2, 3, 4].map(w => ({ wi: w - 1, di: 5, level: 'info', msg: 'W' + w + ' Sat: pair A has one exercise' }))
    .concat([{ wi: 0, di: 0, level: 'warn', msg: 'W1 Mon: speed block isn\'t first' }, { wi: 2, di: 0, level: 'warn', msg: 'W3 Mon: speed block isn\'t first' }]);
  assert.deepStrictEqual([...ck.pbGroupChecks(L, 4).map(g => g.label)],
    ['Mon, W1, W3: speed block isn\'t first', 'Sat, all 4 weeks: pair A has one exercise']);
});

const ux = loadNames(context(), ['js/app/10-1rm-exercise-library.js', 'js/pb-ux.js'], ['RM_LIFTS', 'pbIsMainLift', 'pbuCanonLift']);
test('Session coverage counts clean and barbell bench as main lifts', () => {
  assert.ok(ux.pbIsMainLift('Power Clean', { cat: 'Olympic Variations' }));
  assert.ok(ux.pbIsMainLift('Barbell Bench Press', null));
  assert.ok(ux.pbIsMainLift('Trap Bar Deadlift', null));
  assert.ok(!ux.pbIsMainLift('Half Kneeling Cable Press', { cat: 'UB Horizontal Push' }));
  assert.ok(!ux.pbIsMainLift('Goblet Squat', null));
});
test('Library names map to the tracked max ("Barbell Bench Press" → BB Bench Press)', () => {
  assert.strictEqual(ux.pbuCanonLift('Barbell Bench Press'), 'BB Bench Press');
  assert.strictEqual(ux.pbuCanonLift('Trap Bar Deadlift'), 'Trap Bar DL');
  assert.strictEqual(ux.pbuCanonLift('Barbell Overhead Press'), 'BB OH Press');
  assert.strictEqual(ux.pbuCanonLift('Landmine Rotations'), '');
});

const pr = loadNames(context(), ['js/app/13-pb-presets-editor.js'], ['pbNextPair', 'PB_PAIR_LETTERS']);
test('A new lift fills the block\'s open pair before starting a new letter', () => {
  const d = { blocks: [{ blockType: 'lift', exercises: [{ pair: 'A' }, { pair: 'A' }, { pair: 'B' }, { pair: 'C' }, { pair: 'C' }] }] };
  assert.strictEqual(pr.pbNextPair(d, 0), 'B');
  d.blocks[0].exercises.splice(2, 0, { pair: 'B' });
  assert.strictEqual(pr.pbNextPair(d, 0), 'D');
  const s = { blocks: [{ blockType: 'speed', exercises: [{ pair: 'A' }, { pair: 'A' }, { pair: 'B' }, { pair: 'C' }] }] };
  assert.strictEqual(pr.pbNextPair(s, 0), 'C', 'speed blocks keep single sprint letters');
});

// ── Spring Readiness: target parsing and scoring ─────────────────────────────
const sr = loadNames(context(), ['js/spring-readiness.js'], ['srParseTarget', 'srScore', 'srMetricFor', 'srInSeason', 'SR_METRICS']);
test('Spring targets parse ≥ / ≤ / ≈ (±)', () => {
  assert.deepStrictEqual({ ...sr.srParseTarget('≥ 68.2 W/kg') }, { op: 'ge', v: 68.2, tol: null });
  assert.deepStrictEqual({ ...sr.srParseTarget('≤ 4.30 s') }, { op: 'le', v: 4.3, tol: null });
  assert.deepStrictEqual({ ...sr.srParseTarget('≈ 202 (±2) lb') }, { op: 'eq', v: 202, tol: 2 });
  assert.strictEqual(sr.srParseTarget('hold steady'), null);
});
test('Spring targets score Met / Close / Behind / Needs test', () => {
  const pp = sr.srMetricFor('Peak power / BM'), bw = sr.srMetricFor('Body weight');
  assert.strictEqual(pp.k, 'ppbm');
  assert.strictEqual(sr.srMetricFor('Concentric peak power / BM').k, 'cppbm');
  assert.strictEqual(sr.srScore({ op: 'ge', v: 68.2 }, pp, 69), 'met');
  assert.strictEqual(sr.srScore({ op: 'ge', v: 68.2 }, pp, 66.5), 'close');
  assert.strictEqual(sr.srScore({ op: 'ge', v: 68.2 }, pp, 64), 'behind');
  assert.strictEqual(sr.srScore({ op: 'ge', v: 68.2 }, pp, null), 'test');
  assert.strictEqual(sr.srScore({ op: 'eq', v: 202, tol: 2 }, bw, 203.5), 'met');
  assert.strictEqual(sr.srScore({ op: 'eq', v: 202, tol: 2 }, bw, 206), 'close');
  assert.strictEqual(sr.srScore({ op: 'eq', v: 202, tol: 2 }, bw, 210), 'behind');
  assert.ok(sr.srInSeason('next season (in-season check)', 'Sprint speed'));
  assert.ok(!sr.srInSeason('Spring Training testing', 'CMJ jump height'));
});

// ── Sports science: typical error from repeat tests ──────────────────────────
const sci = loadNames(context(), ['js/sci.js'], ['sciMean', 'sciSd', 'sciMed', 'sciDays', 'sciPairs', 'SCI_PAIR_DAYS', 'sciComparableRun', 'SCI_SPEED_TYPES']);
test('Typical error uses repeat tests ≤ 10 days apart with 2+ trials', () => {
  const T = [
    { d: '2026-01-01', n: 3, v: { jh: 50 } }, { d: '2026-01-05', n: 3, v: { jh: 52 } },   // pair: +2
    { d: '2026-01-09', n: 1, v: { jh: 40 } },                                              // one trial → skipped both ways
    { d: '2026-01-12', n: 2, v: { jh: 51 } }, { d: '2026-01-15', n: 3, v: { jh: 50 } },    // pair: −1
    { d: '2026-03-01', n: 3, v: { jh: 60 } }                                               // 45 days later → no pair
  ];
  assert.deepStrictEqual([...sci.sciPairs(T, 'jh')], [2, -1]);
  const te = sci.sciSd([2, -1]) / Math.SQRT2;
  assert.ok(Math.abs(te - 1.5) < 1e-9, 'SD(2,−1)=2.12 → TE 1.5');
});
test('Comparable speed runs: GB to 1st, XBH, steals, 1st→3rd only', () => {
  assert.ok(sci.sciComparableRun({ pos: 'Batter', context: 'GB OUT' }));
  assert.ok(sci.sciComparableRun({ pos: 'Runner 1B', context: 'SB' }));
  assert.ok(sci.sciComparableRun({ pos: 'Runner 1B', context: 'First to Third' }));
  assert.ok(sci.sciComparableRun({ pos: 'Batter', context: 'LD 2B' }));
  assert.ok(!sci.sciComparableRun({ pos: 'Batter', context: 'LD 1B' }));
  assert.ok(!sci.sciComparableRun({ pos: 'Runner 2B', context: 'Did not advance' }));
});

// Mark, Dec 16: a 1RM never changes lift to lift on its own; a deload or a session at the prescribed
// weight says nothing about it. Only a real strength lift, outside a deload, lifted ≥10% off the prescription.
test('1RM rules: tested 1RM holds; deload / on-prescription sessions are not informative', () => {
  const ex = { name: 'DB Bench Press', liftKey: 'DB Bench Press', load: '70%', sets: '3', reps: '7', base1RM: '110' };
  const day = (e) => ({ day: 'Wed', blocks: [{ blockType: 'lift', exercises: [e] }] });
  const pb = { weekData: [
    { days: [day(ex)] },                                                        // W1: did it as written (75 × 7)
    { isDeload: true, days: [day(Object.assign({}, ex, { load: '49%', reps: '8' }))] },   // W2 deload: 50 × 8 (Rea's real case)
    { days: [day(Object.assign({}, ex, { load: '75%', reps: '5' }))] },             // W3: went much heavier: 105 × 5 vs 85 prescribed
    { days: [day(ex)] }
  ] };
  const log = {
    '0-0-0-0-0': { done: true, weight: '75', actual_reps: '7' }, '0-0-0-0-1': { done: true, weight: '75', actual_reps: '7' },
    '1-0-0-0-0': { done: true, weight: '50', actual_reps: '8' },
    '2-0-0-0-0': { done: true, weight: '105', actual_reps: '5' }
  };
  const ss = tc.liftSessions(pb, log)['DB Bench Press'];
  assert.strictEqual(ss.length, 3);
  assert.strictEqual(JSON.stringify(ss.map(s => s.informative)), '[false,false,true]', 'as written → no; deload → no; 105 vs 85 (+24%) → yes');
  assert.strictEqual(ss[1].deload, true);
  assert.strictEqual(ss[2].presc, 85);
  // loads stay on the tested 1RM whatever he logged
  const w = tc.working1RM(pb, log, pb.weekData[3].days[0].blocks[0].exercises[0], 3, 0);
  assert.strictEqual(w.oneRM, 110); assert.strictEqual(w.source, 'test');
  assert.strictEqual(tc.autoLoad(pb, log, pb.weekData[3].days[0].blocks[0].exercises[0], 3, 0).lbs, 75, '70% of 110 → 75');
});

test('1RM rules: only real strength lifts; auto-filled sets ignored', () => {
  ['Approach MB Soccer Toss', 'Trap Bar Counter Movement Jump', 'Dumbbell Elbow on Knee External Rotation', 'Overcoming Bench Press (pins)', 'Nordic Curl', 'Band Bench Press']
    .forEach(n => assert.strictEqual(tc.isStrengthLift({ name: n, load: '70%' }, { blockType: 'lift' }), false, n));
  ['Back Squat', 'Trap Bar Deadlift', 'DB Bench Press', 'Neutral-grip Pulldown'].forEach(n => assert.strictEqual(tc.isStrengthLift({ name: n, load: '70%' }, { blockType: 'lift' }), true, n));
  const pb = { weekData: [{ days: [{ day: 'Mon', blocks: [{ blockType: 'lift', exercises: [{ name: 'Back Squat', load: '70%', sets: '2', reps: '5', base1RM: '300' }] }] }] }] };
  assert.strictEqual(tc.liftSessions(pb, { '0-0-0-0-0': { done: true, auto: true, weight: '210', actual_reps: '5' } })['Back Squat'], undefined, 'auto-filled = the prescription, not what he did');
});

test('Cue corrections: PAILs/RAILs no longer shows the generic breathing cue', () => {
  assert.match(tc.cueFor({ name: 'PAILs / RAILs Hip ER/IR Phase 2', notes: 'Push the floor away as you breathe out' }), /^PAILs: press into the floor/);
  assert.strictEqual(tc.cueFor({ name: 'Back Squat', notes: 'Push the floor away as you breathe out' }), 'Push the floor away as you breathe out', 'other exercises keep their cue');
});
