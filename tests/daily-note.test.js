// 🎬 Daily Play notes: phase / week → focus → what changed → stick to the process (js/daily-note.js)
const test = require('node:test'), assert = require('node:assert'), H = require('./helpers.js');
const lift = (name, sets, reps, load, o) => Object.assign({ type: 'lift', name, pair: 'B', sets, reps, load }, o);
const run = (name, sets, reps, distance, pct) => ({ type: 'speed', name, pair: 'C', sets, reps, distance, pct });
const day = (d, label, speed, lifts) => ({ day: d, type: 'lift', label, blocks: [{ blockType: 'speed', exercises: speed }, { blockType: 'lift', exercises: lifts }] });
const off = d => ({ day: d, type: 'off', label: 'OFF', blocks: [] });
const wk = (n, rx, yd, o, extra) => Object.assign({ label: 'W' + n, days: [
  day('Mon', 'Lift 1 · Upper (push) · Acceleration', [run('Steal Start', '2', '1', yd + 'yd', '95%')], [lift('Depth Jump', '3', '3', 'BW', { pair: 'A' }), lift('DB Bench Press', ...rx)].concat(extra || [])),
  day('Fri', 'Lift 4 · Lower (deadlift) · Acceleration + Decel', [run('Sprint (__yd) Decel (__yd)', '3', '1', '15yd', '95%')], [lift('Trap Bar Deadlift', '3', '5', '75%')]), off('Sun')] }, o);
const pb = (start, phase, weeks) => ({ startDate: start, phase, weekData: weeks });
const oldP = pb('2026-11-30', 'transmutation', [wk(1, ['3', '6', '75%'], 10), wk(2, ['3', '5', '80%'], 10), wk(3, ['3', '4', '85%'], 10), wk(4, ['3', '4', '85%'], 10)]);
const newP = pb('2026-12-28', 'realization', [wk(1, ['3', '4', '80%'], 20, {}, [lift('Hammer Row', '3', '5', 'RPE 7', { pair: 'C' })]), wk(2, ['4', '3', '85%'], 25), wk(3, ['3', '4', '70%'], 15, { isDeload: true }), wk(4, ['4', '2', '90%'], 30)]);
const ctx = H.context({ PROGRAM_ROWS: [{ id: '1', athlete: 'A B', pb: oldP }, { id: '2', athlete: 'A B', pb: newP }] });
H.loadFiles(ctx, ['js/training-core.js', 'js/daily-note.js']);
H.loadNames(ctx, ['js/my-rules.js', 'js/offseason.js', 'js/daily-play.js', 'js/app/16-data-import.js', 'js/util.js'].concat(SAFE()), ['mrSpeedKind', 'mrYd', 'mrRowYd', 'mrRowPct', 'mrIsDeload', 'mrWeekSpeed', 'ofSpan', 'ofISO', 'ofAddDays', 'dpRowsFor', 'dpDayAt', 'dpDraft', 'dpAdd', 'dpISO', 'isoDate', 'safeParseDate']);
function SAFE() { const fs = require('fs'), path = require('path'), d = path.join(H.ROOT || path.join(__dirname, '..'), 'js/app'); return fs.readdirSync(d).filter(f => /function safeParseDate/.test(fs.readFileSync(path.join(d, f), 'utf8'))).map(f => 'js/app/' + f); }
const note = iso => ctx.dpDraft('A B', iso);

test('new phase: says so, the focus, the main lift and what is new', () => {
  const t = note('2026-12-28');
  assert.match(t, /^NEW PHASE! The focus of this 4-week block is max strength and power\./);
  assert.match(t, /Running volume goes up/); assert.match(t, /UB lift is built around the DB Bench Press/); assert.match(t, /New today: Hammer Row/);
});
test('week 2: what changed from last week', () => {
  const t = note('2027-01-04');
  assert.match(t, /^Week 2 of 4\./); assert.match(t, /DB Bench Press goes up to 4x3 at 85% \(was 3x4 at 80%\)/); assert.match(t, /Steal Start: 25 yd \(was 20\)/);
});
test('deload week says deload', () => { assert.match(note('2027-01-11'), /^Deload week\. .*is 3x4 at 70% \(was 4x3 at 85%\)/); });
test('after a deload it compares to the last full week, and calls the heaviest day', () => {
  const t = note('2027-01-18');
  assert.match(t, /^Final week of the phase/); assert.match(t, /goes up to 4x2 at 90% \(Week 2 was 4x3 at 85%\)/); assert.match(t, /Heaviest DB Bench Press of the phase/);
});
test('last lift of the phase; blanks in exercise names are cleaned up', () => { const t = note('2027-01-22'); assert.match(t, /^Last lift of this phase\./); assert.doesNotMatch(t, /__/); });
test('off day = recovery, and every note ends on a closing line without asking for a reply', () => {
  assert.match(note('2027-01-03'), /^Recovery day/);
  for (let i = 0; i < 28; i++) { const t = note(ctx.dpAdd('2026-12-28', i)); assert.doesNotMatch(t, /text me|message me|let me know|undefined|null|NaN/i); assert.match(t, /[.!]$/); assert.ok(t.split(' ').length < 80, t); }
});
