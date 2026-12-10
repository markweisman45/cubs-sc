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
