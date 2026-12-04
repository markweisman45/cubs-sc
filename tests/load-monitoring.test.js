// ACWR (EWMA), monotony / strain (Foster) and zones — the numbers behind every
// status light on the dashboard (js/app/06-flags-load-core.js).
const test = require('node:test'), assert = require('node:assert');
const { context, loadNames, rows } = require('./helpers');

const ctx = loadNames(context(), ['js/app/06-flags-load-core.js', 'js/app/16-data-import.js'], [
  'ACWR_LA', 'ACWR_LC', 'ACWR_GREEN_LO', 'ACWR_GREEN_HI', 'safeParseDate',
  '_dayKey', '_addDays', 'acwrWorst', '_byDayFromRows', '_ewmaState', '_acwrFromState', 'calcACWR', '_strainAt', 'acwrZone',
]);
const REF = '2026-11-30';

// Independent EWMA, written from the definition (Williams et al. 2017):
// λa = 2/(7+1), λc = 2/(28+1); seed both with the mean of the first 7 days.
function ewma(loads) {
  const la = 2 / 8, lc = 2 / 29;
  const seed = loads.slice(0, 7).reduce((a, v) => a + v, 0) / 7;
  let a = seed, c = seed;
  loads.forEach(v => { a = la * v + (1 - la) * a; c = lc * v + (1 - lc) * c; });
  return +(a / c).toFixed(3);
}

test('ACWR: steady load every day is 1.0', () => {
  const r = ctx.calcACWR(rows(Array(60).fill(500), REF), REF);
  assert.strictEqual(r.acwr, 1);
  assert.strictEqual(r.heAcwr, 1);
});

test('ACWR: no data is 1.0, not an error', () => {
  assert.deepStrictEqual({ ...ctx.calcACWR([], REF) }, { acwr: 1, heAcwr: 1, tdAcwr: 1 });
});

test('ACWR: a one-week spike matches the EWMA formula', () => {
  const loads = Array(28).fill(400).concat(Array(7).fill(900));
  const r = ctx.calcACWR(rows(loads, REF), REF);
  assert.strictEqual(r.heAcwr, ewma(loads));
  assert.ok(r.heAcwr > 1.25, 'a doubled week should read red-high, got ' + r.heAcwr);
});

test('ACWR: days off count as zero load (they pull the acute average down)', () => {
  const loads = Array(28).fill(400).concat([0, 0, 0, 0, 0, 0, 0]);
  const r = ctx.calcACWR(rows(loads, REF), REF);
  assert.strictEqual(r.heAcwr, ewma(loads));
  assert.ok(r.heAcwr < 0.75);
});

test('ACWR: reports the stream further from 1.0 (HE vs total distance)', () => {
  assert.strictEqual(ctx.acwrWorst(1.1, 0.7), 0.7);
  assert.strictEqual(ctx.acwrWorst(1.4, 0.8), 1.4);
});

test('ACWR zones: green 0.85–1.15, yellow to 0.75 / 1.25, red beyond', () => {
  const z = v => ctx.acwrZone(v);
  assert.deepStrictEqual([0.74, 0.75, 0.84, 0.85, 1.0, 1.15, 1.16, 1.25, 1.26].map(z),
    ['red', 'yellow', 'yellow', 'green', 'green', 'green', 'yellow', 'yellow', 'red']);
});

test('Monotony & strain (Foster): identical days → monotony 0', () => {
  const b = ctx._byDayFromRows(rows(Array(7).fill(300), REF));
  const s = ctx._strainAt(b.byDay, ctx._dayKey(REF));
  assert.strictEqual(s.weeklyHE, 2100);
  assert.strictEqual(s.monotony, 0);
  assert.strictEqual(s.strain, 0);
});

test('Monotony & strain (Foster): alternating days match mean / SD × weekly load', () => {
  const week = [0, 600, 0, 600, 0, 600, 0];
  const b = ctx._byDayFromRows(rows(week, REF));
  const s = ctx._strainAt(b.byDay, ctx._dayKey(REF));
  const mean = 1800 / 7, sd = Math.sqrt(week.reduce((a, v) => a + (v - mean) ** 2, 0) / 7);
  const mono = +(mean / sd).toFixed(2);
  assert.strictEqual(s.monotony, mono);
  assert.strictEqual(s.strain, +(1800 * mono).toFixed(0));
});

test('Daily totals: two sessions on one day add together', () => {
  const b = ctx._byDayFromRows([{ date: REF, heDist: 100, dist: 300 }, { date: REF, heDist: 50, dist: 200 }]);
  const day = b.byDay[ctx._dayKey(REF)];
  assert.deepStrictEqual({ ...day }, { he: 150, td: 500 });
});
