// 📏 Realization · 6-day (js/realization6.js): layout, heavy double, speed rules, per-set loads, Annual Plan, athlete rules
// node tests/e2e/realization6-test.js [root] [port]
const L = require('./lib');
const wait = ms => new Promise(r => setTimeout(r, ms));
const root = process.argv[2] || L.ROOT, port = +(process.argv[3] || 8931);
(async () => {
  const srv = await L.serve(root, port); const base = 'http://localhost:' + port;
  const db = L.makeDB({}); const b = await L.launch();
  const R = {}, ok = (k, c, info) => { R[k] = c ? 'PASS' : 'FAIL ' + JSON.stringify(info === undefined ? '' : info).slice(0, 900); };
  const c = await L.device(b, db, base); const p = c.page;
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.dismiss());
  await p.setViewportSize({ width: 1400, height: 900 });
  await L.boot(p, base, 3500);
  await p.evaluate(() => new Promise(r => mtEnsure(r)));
  const st = await p.evaluate(() => mrBuild({ athlete: '(Sandbox)', phase: 'realization', weeks: 5, days: 6 }));
  if (process.env.DUMP) st.weekData.forEach(w => { console.log('\n## ' + w.label); w.days.forEach(d => { console.log(d.day, d.type, d.label); d.blocks.forEach(x => { console.log('   [' + x.label + ']'); x.exercises.forEach(e => console.log('     ', e.pair, e.name, '|', e.sets + 'x' + e.reps, e.distance || '', e.pct || '', e.load || '', e.ext || '', '|', e.notes || '')); }); }); });
  const day = (w, d) => st.weekData[w].days.find(x => x.day === d), ex = (w, d, i) => day(w, d).blocks[i].exercises;
  ok('4 weeks, 6 working days, Sunday off, week 3 deload', st.weekData.length === 4 && st.weekData.every(w => w.days.filter(d => d.type !== 'off').length === 6 && w.days[6].type === 'off') && st.weekData.map(w => w.isDeload).join() === 'false,false,true,false', st.weekData.map(w => w.label));
  ok('heavy double 85 / 89 / 80 / 93 upper and lower', [0, 1, 2, 3].map(w => ex(w, 'Tue', 1)[0].load).join() === '85%,89%,80%,93%' && ['Mon', 'Tue'].every(d => /2 @ 93%/.test(ex(3, d, 1)[0].notes) && [0, 1, 2, 3].every(w => /,2$/.test(ex(w, d, 1)[0].reps) && ex(w, d, 1)[0].setLoads.length === +ex(w, d, 1)[0].sets && ex(w, d, 1)[0].setLoads.slice(-1)[0] === 1)), ['Mon', 'Tue'].map(d => ex(3, d, 1)[0]));
  ok('row in the block after the press', ex(0, 'Mon', 1)[2].pair === 'B' && /row/i.test(ex(0, 'Mon', 1)[2].name), ex(0, 'Mon', 1)[2]);
  ok('day 1: 10–25 yd, 4–8 working reps', [0, 1, 2, 3].every(w => { const r = ex(w, 'Mon', 0).filter(e => e.pair !== 'A'), n = r.reduce((a, e) => a + e.sets * e.reps, 0); return n >= 3 && n <= 8 && r.every(e => parseInt(e.distance) >= 10 && parseInt(e.distance) <= 25); }), ex(3, 'Mon', 0));
  ok('day 2: flying 10s + Sprint-Fly-Float-Fly 40–60 yd', [0, 1, 2, 3].every(w => { const r = ex(w, 'Tue', 0); return r[2].distance === '10yd' && parseInt(r[3].distance) >= 40 && parseInt(r[3].distance) <= 60 && +r[3].reps <= 3 && (w === 2 || +r[3].reps >= 2); }), [0, 1, 2, 3].map(w => ex(w, 'Tue', 0).slice(2)));
  ok('day 3: four recovery options', day(0, 'Wed').blocks.length === 4 && day(0, 'Wed').blocks.every(x => x.blockType === 'mobility'));
  ok('day 4: speed pull + bench 50/55/50/60 with bands / chains', [0, 1, 2, 3].map(w => ex(w, 'Thu', 1)[0].load).join() === '50%,55%,50%,60%' && ex(0, 'Thu', 1)[0].ext === 'Light bands' && ex(0, 'Thu', 1)[1].ext === 'Chains', ex(0, 'Thu', 1));
  ok('day 5: no % loads', ex(0, 'Fri', 1).every(e => !/%/.test(e.load)), ex(0, 'Fri', 1));
  ok('day 6: tempo 8 / 9 / 6 / 10 × 100', [0, 1, 2, 3].map(w => ex(w, 'Sat', 0)[0].reps + 'x' + ex(w, 'Sat', 0)[0].distance).join() === '8x100yd,9x100yd,6x100yd,10x100yd');

  const chk = await p.evaluate(() => {
    const go = o => { const s = mrBuild(Object.assign({ phase: 'realization', days: 6 }, o)); return { bad: mrCheck(s).map(i => i.text), pairs: [].concat(...s.weekData.map(w => [].concat(...w.days.map(d => [].concat(...d.blocks.filter(b => b.blockType === 'lift').map(b => { const n = {}; b.exercises.forEach(e => n[e.pair] = (n[e.pair] || 0) + 1); return Object.keys(n).filter(k => n[k] !== 2).map(k => d.day + k); })))))), dup: [].concat(...s.weekData.map(w => [].concat(...w.days.map(d => { const z = {}; const o2 = []; d.blocks.forEach(b => b.exercises.forEach(e => { if (e.type !== 'speed') { if (z[e.name]) o2.push(d.day + ' ' + e.name); z[e.name] = 1; } })); return o2; })))), unknown: [...new Set([].concat(...s.weekData.map(w => [].concat(...w.days.map(d => [].concat(...d.blocks.map(b => b.exercises.map(e => e.name)))))))) ].filter(n => !mrDbEx(n) && !Object.values(mrPool()).some(g => g.some(x => x.name === n))) }; };
    const lv = k => go({ athlete: Object.keys(PLAYERS)[0], startLevel: k });
    const pit = mrBuild({ phase: 'realization', days: 6, pitcher: true });
    const four = mrBuild({ phase: 'realization', weeks: 4, days: 4 });
    const h = mrBuild({ athlete: 'Nico Hoerner', phase: 'realization', days: 6 }); arApply(h, 'Nico Hoerner', {}); rz6Tidy(h.weekData);
    const hx = (d, i) => h.weekData[3].days.find(x => x.day === d).blocks[1].exercises[i];
    return { sand: go({}), none: lv('none'), some: lv('some'), full: lv('full'), ev: go({ eventAfter: true }),
      pit: pit.weekData[0].days.map(d => d.blocks.map(b => b.exercises.filter(e => /^(Bb|Db) Bench Press$/.test(e.name) || (e.ext && /Landmine|Cable/.test(e.name))).length)).flat().reduce((a, v) => a + v, 0),
      four: four.weekData[0].days.filter(d => d.type === 'lift').length, hoer: [hx('Mon', 0), hx('Tue', 0), hx('Thu', 0), hx('Thu', 1)].map(e => [e.name, e.load, e.ext || ''].join('|')), chain: (() => { const s = mrBuild({ phase: 'realization', days: 6 }); return mrSpeedFromWeek(s.weekData[3]); })() };
  });
  ['sand', 'none', 'some', 'full', 'ev'].forEach(k => { ok('passes his speed rules: ' + k, !chk[k].bad.length, chk[k].bad); ok('pairs of 2, no lift twice a day, all in library: ' + k, !chk[k].pairs.length && !chk[k].dup.length && !chk[k].unknown.length, chk[k]); });
  ok('pitcher swaps, no chains on a landmine', chk.pit === 0, chk.pit);
  ok('4-day Realization unchanged', chk.four === 4);
  ok('athlete rules apply, no bands on dumbbells', /^Db Bench Press\|/.test(chk.hoer[0]) && /Safety Bar Squat/.test(chk.hoer[1]) && !/chains/i.test(chk.hoer[3]), chk.hoer);
  ok('next phase picks up fly zones, not whole runs', chk.chain.maxv[1] <= 30, chk.chain);

  // Mark's live library: no 1RM link on the benches, and some exercises missing — the press stays a bench, each slot keeps its movement
  const live = await p.evaluate(() => {
    const keep = EXERCISE_DB.slice(), keys = keep.map(e => e && e.liftKey);
    const gone = /^(Cable Wood Chop|Hanging Leg Raise|Trap Bar Jumps|Incline DB Press|DB Lateral Raise|Plyo Push Up)$/;
    EXERCISE_DB.splice(0, EXERCISE_DB.length, ...keep.filter(e => e && !gone.test(e.name))); EXERCISE_DB.forEach(e => { if (/^(Bb|Db) Bench Press$/.test(e.name)) e.liftKey = ''; });
    EXERCISE_DB.push({ cat: 'UB Horizontal Push', name: 'Seated SA Cable Press', liftKey: 'Seated SA Cable Press' });
    const s = mrBuild({ phase: 'realization', days: 6 }), d = (w, i) => s.weekData[w].days[i].blocks[1].exercises;
    const o = { press: [0, 1, 2, 3].map(w => d(w, 0)[0].name + ' ' + d(w, 0)[0].load), de: d(0, 3).map(e => e.name + ' ' + e.load), d2: d(0, 1).map(e => e.name + '|' + e.notes), dup: mrCheck(s).length };
    EXERCISE_DB.splice(0, EXERCISE_DB.length, ...keep); keep.forEach((e, i) => { if (e) e.liftKey = keys[i]; });
    return o;
  });
  ok('live library: bench is the max press at 85 / 89 / 80 / 93%', live.press.join() === 'Bb Bench Press 85%,Bb Bench Press 89%,Bb Bench Press 80%,Bb Bench Press 93%', live.press);
  ok('live library: dynamic effort + day 2 movements', live.de[0] === 'Trap Bar Deadlift 50%' && live.de[1] === 'Bb Bench Press 50%' && /^Trap Bar .*30% of trap bar DL/.test(live.de[2]) && live.d2.some(x => /Hip Flexion.*\|Hip flexion/.test(x)) && live.d2.some(x => /Chop|Rotation/.test(x.split('|')[0]) && /Transverse/.test(x)), live);

  // Builder screen → Program Builder
  await p.evaluate(() => { enterApp('programs'); }); await wait(600);
  const ui = await p.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms)), chip = (k, v) => document.querySelector('.mr-chip[data-k="' + k + '"][data-v="' + v + '"]');
    mrOpenBuilder(); await w(300);
    const hidden = !chip('days', 6); chip('phase', 'realization').click(); const shown = !!chip('days', 6); chip('days', 6).click();
    const txt = document.getElementById('mr-build').innerText; window.__shot = 1;
    return { hidden, shown, prev: /up to 2 @ 93%/.test(txt) };
  });
  await L.shot(p, 'realization6', 'builder');
  const built = await p.evaluate(async () => {
    const chip = (k, v) => document.querySelector('.mr-chip[data-k="' + k + '"][data-v="' + v + '"]');
    chip('phase', 'accumulation').click(); const back = MR.f.days === 4; chip('phase', 'realization').click(); chip('days', 6).click();
    document.getElementById('mr-go').click(); await new Promise(r => setTimeout(r, 900));
    return { back, days: PB_STATE.weekData[0].days.filter(d => d.type !== 'off').length, rules: PB_STATE.mrRules.days, loads: !!PB_STATE.weekData[3].days[0].blocks[1].exercises[0].setLoads, title: mrTitle(MR.last) };
  });
  await L.shot(p, 'realization6', 'program-builder');
  ok('builder: 6-day only with Realization, preview', ui.hidden && ui.shown && ui.prev, ui);
  ok('builder: lands in Program Builder', built.back && built.days === 6 && built.rules === 6 && built.loads && /6-day · 4 wk/.test(built.title), built);
  const rules = await p.evaluate(() => { mrOpenRules('rules'); const t = document.getElementById('mr-rules').innerText; document.getElementById('mr-rules-modal').remove(); return /6-day option/i.test(t); });
  ok('My Rules page shows it', rules);

  // Sent copy keeps per-set loads; phone math
  const sent = await p.evaluate(() => {
    const who = Object.keys(PLAYERS).find(n => !arRules(n).length && !mrIsPitcher(n)); ATHLETE_1RM[who] = { 'Back Squat': 400 };
    const s = JSON.parse(JSON.stringify(mrBuild({ athlete: who, phase: 'realization', days: 6, startLevel: 'some' })));
    s.weekData[3].days[1].blocks[1].exercises[0].name = 'Back Squat';
    const r = prepareForAthlete(s, who, {}), e = (r.st || r.state || r.pbState || r).weekData[3].days[1].blocks[1].exercises[0], a = TC.autoLoad(r.st || r, {}, e, 3, 1);
    return { lbs: a && a.lbs, sets: [0, 1, 2, 3].map(i => TC.setLbs(e, a && a.lbs, i)) };
  });
  ok('per-set weights build to the top double', sent.lbs === 370 && sent.sets[0] === 300 && sent.sets[3] === 370 && sent.sets[1] < sent.sets[2], sent);

  // Annual Plan projection
  const ann = await p.evaluate(() => {
    const iso = n => { const d = new Date(2027, 0, 4 + n * 7); return isoDate(d); };
    const M = { athlete: Object.keys(PLAYERS)[0], weeks: [0, 1, 2, 3].map(i => ({ iso: iso(i), wkInBlock: i + 1, b: { id: 'r6', mrPhase: 'realization', mrDays: 6, weeks: 4 } })) };
    const o = aspSpeedModel(M); return Object.keys(o).map(k => [o[k].hsd, o[k].flag || '', o[k].src]);
  });
  ok('annual plan projects it with no flags', ann.length === 4 && ann.every(x => x[0] > 0 && !x[1] && x[2] === 'rules'), ann);
  ok('no page errors', !errs.length, errs);
  let fail = 0; for (const k of Object.keys(R)) { console.log((R[k] === 'PASS' ? '✓ ' : '✗ ') + k + (R[k] === 'PASS' ? '' : ' — ' + R[k])); if (R[k] !== 'PASS') fail++; }
  console.log(fail ? fail + ' FAILED' : 'ALL PASSED');
  await b.close(); srv.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
