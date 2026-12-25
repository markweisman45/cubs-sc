const test = require('node:test'), assert = require('node:assert');
require('../js/ramp-start.js');
const { rampPersonal, RS_F: X } = globalThis.rsExports;
const day = (date, week, o) => { const d = Array(24).fill(0); [3, 4, 5, 6, 7, 8, 23].forEach(i => { d[i] = ''; }); d[0] = date; d[1] = 'B'; d[2] = week; Object.keys(o).forEach(k => { d[X[k]] = o[k]; }); return d; };
const iso = n => { const d = new Date(2027, 0, 4 + n, 12); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const base = () => Array.from({ length: 49 }, (_, i) => {
  const wk = Math.floor(i / 7) + 1, dow = i % 7;
  if (dow === 6 && i !== 41) return day(iso(i), wk, { note: 'Off' });
  if (dow === 0) return day(iso(i), wk, { throwing: wk < 5 ? 'Long toss to 150 ft @ ≤75% max velo · 50' : 'Long toss to position cap @ ≤85% max velo · 50', maxThrow: wk < 5 ? '150' : 'cap', throws: 50, tp: 0.7, defense: wk < 5 ? '' : '(light) Fly balls 25 + throws to bases ×8', running: '6×10 yd accel @ 80% + 4× curved 30 yd + 6× decel-to-stick', sprintYd: 180, accels: 6, curved: 4, rp: 0.8 });
  return day(iso(i), wk, { throwing: 'Recovery catch 60 ft · 20', throws: 20, tp: 0.65, maxThrow: '60', hitting: 'Tee ' + (20 + wk * 5) + ' + flips 15 @ 60%', swings: 35 + wk * 5, sp: 0.6 });
});
const at = (D, n) => D.find(d => d[0] === iso(n));

test('running comes from the strength program only in weeks it has speed work', () => {
  const D = rampPersonal('Nico Hoerner', { cap: 180, runWeeks: ['2027-01-04'] }, base());
  assert.equal(at(D, 0)[X.running], ''); assert.equal(at(D, 0)[X.sprintYd], 0);
  assert.match(at(D, 7)[X.running], /6×10 yd accel/); assert.equal(at(D, 1)[X.swings], 40);   // baseball from zero, untouched
});
test('hitting ahead: week 1 is week 3, throwing is not', () => {
  const D = rampPersonal('Michael Busch', { cap: 150 }, base());
  assert.equal(at(D, 1)[X.swings], 50); assert.equal(at(D, 1)[X.throws], 20); assert.equal(at(D, 36)[X.swings], 65);
});
test('sprint work from zero starts at 60% with stops matching starts', () => {
  const D = rampPersonal('Dansby Swanson', { cap: 210 }, base()), d = at(D, 0);
  assert.match(d[X.running], /^4×10 yd accel @ 80% \+ 2× curved 30 yd \+ 4× decel-to-stick$/);
  assert.equal(d[X.accels], 4); assert.equal(d[X.sprintYd], 100);
});
test('slightly above plan never passes week-4 intent', () => {
  const D = rampPersonal('Miguel Amaya', { cap: 190 }, base());
  assert.equal(at(D, 0)[X.throws], 55); assert.equal(at(D, 0)[X.rp], 0.85); assert.equal(at(D, 1)[X.tp], 0.65);
  assert.ok(at(D, 0)[X.sprintYd] < 180 && at(D, 0)[X.sprintYd] > 100, 'sprint work starts under the plan');   // no sprints in his program yet
});
test('long toss: ≤ 30 ft a session, to his cap, no throws to bases', () => {
  const D = rampPersonal('Pete Crow-Armstrong', { cap: 300 }, base());
  assert.deepEqual([21, 28, 35, 42].map(n => +at(D, n)[X.maxThrow]), [150, 180, 210, 240]);
  assert.match(at(D, 28)[X.throwing], /to 180 ft/); assert.doesNotMatch(at(D, 28)[X.defense], /throws to bases/);
});
test('swings build toward his peak ≤ 15% a week; day before testing is off; input untouched', () => {
  const src = base(), copy = JSON.stringify(src), D = rampPersonal('X', { cap: 180, peakSwings: 125 }, src);
  const wk = n => D.slice(n * 7, n * 7 + 7).reduce((s, d) => s + d[X.swings], 0);
  for (let i = 1; i < 7; i++) assert.ok(wk(i) <= wk(i - 1) * 1.151, 'week ' + (i + 1));
  assert.ok(wk(4) > 5 * 60); assert.equal(at(D, 40)[X.note], 'Off'); assert.equal(at(D, 40)[X.swings], 0);
  assert.equal(JSON.stringify(src), copy);
});
