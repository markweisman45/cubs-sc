// 🧍 Athlete rules: per-athlete likes / won't-do applied on build and on send, phase rules, block alternation, editor
// node tests/e2e/athlete-rules-test.js [root] [port]
const L = require('./lib');
const root = process.argv[2] || L.ROOT, port = +(process.argv[3] || 8899);
(async () => {
  const srv = await L.serve(root, port); const base = 'http://localhost:' + port;
  const db = L.makeDB({}); const b = await L.launch();
  const R = {}, ok = (k, c, info) => { R[k] = c ? 'PASS' : 'FAIL ' + JSON.stringify(info === undefined ? '' : info).slice(0, 700); };
  const c = await L.device(b, db, base); const p = c.page;
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.dismiss());
  await p.setViewportSize({ width: 1400, height: 900 });
  await L.boot(p, base, 3500);
  await p.evaluate(() => new Promise(r => mtEnsure(r)));

  // helpers in the page: main lift of a day (pair B, or A in French contrast) and every name
  await p.evaluate(() => {
    window.T = {
      main: (st, day) => { const d = st.weekData[0].days.find(x => x.day === day); const ex = d.blocks[1].exercises; return (ex.find(e => e.pair === 'B' && e.type !== 'speed') || {}).name; },
      names: st => { const o = []; st.weekData.forEach(w => w.days.forEach(d => (d.blocks || []).forEach(b => (b.exercises || []).forEach(e => e && e.name && o.push(e.name))))); return o; },
      build: (who, phase) => { const st = mrBuild({ athlete: who, phase: phase, weeks: 4, days: 4 }); const r = arApply(st, who, {}); return { st, r }; },
      day: (exs) => ({ weeks: 1, phase: 'accumulation', weekData: [{ week: 1, days: [{ day: 'Mon', type: 'lift', label: 'Lift', blocks: [{ blockType: 'lift', label: 'Lift', exercises: exs }] }] }] })
    };
  });

  // 1. Hoerner through Program Builder (My Rules build → template step)
  const ho = await p.evaluate(async () => {
    mrBuildIntoBuilder({ athlete: 'Nico Hoerner', phase: 'accumulation', weeks: 4, days: 4 });
    await new Promise(r => setTimeout(r, 400));
    const st = PB_STATE, n = T.names(st);
    const el = EXERCISE_DB.find(e => e.name === 'Elevated Trap Bar Deadlift');
    const d = T.day([{ type: 'lift', name: 'Lying Leg Curl', pair: 'C', sets: '3', reps: '10' }, { type: 'lift', name: 'Bb RDL', pair: 'C', sets: '3', reps: '8' }]); arApply(d, 'Nico Hoerner', {});
    return { squat: T.main(st, 'Tue'), hinge: T.main(st, 'Fri'), push: T.main(st, 'Mon'), noBB: !n.some(x => /^Bb Bench|Bb Close Grip Bench|Swiss Bar Bench/.test(x)),
      noFloorDL: !n.some(x => AR_CLASSES['any-floor-dl'].test(x)), elev: el && el.liftKey, curl: d.weekData[0].days[0].blocks[0].exercises.map(e => e.name), applied: st.arApplied && st.arApplied.athlete };
  });
  ok('Hoerner: safety bar squat main', ho.squat === 'Safety Bar Squat', ho);
  ok('Hoerner: DB bench, no barbell bench anywhere', /^(Db Bench Press|Neutral Grip DB Bench Press|Db Incline Bench Press)$/.test(ho.push) && ho.noBB, ho);
  ok('Hoerner: elevated trap bar, no floor deadlifts; new exercise added with trap bar 1RM', ho.hinge === 'Elevated Trap Bar Deadlift' && ho.noFloorDL && ho.elev === 'Trap Bar DL', ho);
  ok('Hoerner: lying leg curl → SL SB Leg Curl, straight-bar RDL kept', ho.curl.join() === 'SL SB Leg Curl,Bb RDL', ho.curl);

  // 2. Busch: no bar on back / front rack
  const bu = await p.evaluate(() => {
    const { st } = T.build('Michael Busch', 'intensification');
    const d = T.day([{ type: 'lift', name: 'Back Squat', pair: 'B', load: '80%' }, { type: 'lift', name: 'Front Squat', pair: 'C' }, { type: 'lift', name: 'Bb Split Squat', pair: 'C' },
      { type: 'lift', name: 'RFE Split Squat (FR)', pair: 'D' }, { type: 'lift', name: 'Trap Bar Deadlift', pair: 'B', load: '80%' }, { type: 'lift', name: 'Bb Bench Press', pair: 'B' }, { type: 'lift', name: 'Bb Close Grip Bench Press', pair: 'C' }]);
    arApply(d, 'Michael Busch', {});
    const ex = d.weekData[0].days[0].blocks[0].exercises;
    return { squat: T.main(st, 'Tue'), list: ex.map(e => e.name), beltLoad: ex[0].load, elevLoad: ex[4].load, from: ex[0].arFrom };
  });
  ok('Busch: belt squat main, goblet only supporting', bu.squat === 'Belt Squat' && bu.list[0] === 'Belt Squat' && bu.list[1] === 'Goblet Squat', bu);
  ok('Busch: bar-on-back / front-rack singles → DB', bu.list[2] === 'Db Split Squat' && bu.list[3] === 'RFE Split Squat (DB)', bu.list);
  ok('Busch: elevated TBDL, DB bench (close grip → neutral DB)', bu.list[4] === 'Elevated Trap Bar Deadlift' && bu.list[5] === 'Db Bench Press' && bu.list[6] === 'Neutral Grip DB Bench Press', bu.list);
  ok('swapped to a lift with no 1RM → effort; with a 1RM link → % kept', /RPE/.test(bu.beltLoad) && bu.elevLoad === '80%' && bu.from === 'Back Squat', bu);

  // 3. PCA by phase
  const pca = await p.evaluate(() => ['accumulation', 'intensification', 'realization', 'french'].map(ph => { const { st } = T.build('Pete Crow-Armstrong', ph); const sq = st.weekData[0].days.find(x => x.day === 'Tue').blocks[1].exercises.find(e => e.pair === (ph === 'french' ? 'A' : 'B') && e.type !== 'speed'); const hi = st.weekData[0].days.find(x => x.day === 'Fri').blocks[1].exercises.find(e => e.pair === (ph === 'french' ? 'A' : 'B') && e.type !== 'speed'); return ph + ':' + sq.name + '/' + hi.name; }));
  ok('PCA: front squat + SGDL (Acc), front + conventional (Int), box squat + trap bar (Real, French)',
    pca.join('|') === 'accumulation:Front Squat/Snatch Grip Deadlift|intensification:Front Squat/Conventional Deadlift|realization:Box Squat/Trap Bar Deadlift|french:Box Squat/Trap Bar Deadlift', pca);

  // 4. Alternate each block, vs his most recent earlier program
  const alt = await p.evaluate(() => {
    const fake = (id, who, start, name) => ({ id, athlete: who, name: 'old ' + name, pb: { startDate: start, weekData: [{ week: 1, days: [{ day: 'Mon', blocks: [{ blockType: 'lift', exercises: [{ name, pair: 'B' }] }] }] }] } });
    const first = T.build('Ryan Rolison', 'accumulation');
    PROGRAM_ROWS.push(fake('t-ro', 'Ryan Rolison', '2026-11-02', 'Safety Bar Reverse Lunge'));
    const second = T.build('Ryan Rolison', 'accumulation');
    PROGRAM_ROWS.push(fake('t-rea', 'Colin Rea', '2026-11-02', 'Back Squat'));
    const rea = T.build('Colin Rea', 'accumulation');
    // re-sending the block that started 11-02 doesn't count itself
    const resend = arAltPick('Colin Rea', ['Back Squat', 'Belt Squat'], '2026-11-02').name;
    PROGRAM_ROWS.splice(PROGRAM_ROWS.findIndex(r => r.id === 't-ro'), 1); PROGRAM_ROWS.splice(PROGRAM_ROWS.findIndex(r => r.id === 't-rea'), 1);
    return { ro1: T.main(first.st, 'Tue'), ro2: T.main(second.st, 'Tue'), notes: second.r.notes, rea: T.main(rea.st, 'Tue'), reaDL: T.main(rea.st, 'Fri'), resend };
  });
  ok('Rolison: reverse lunge first block, split squat after a reverse-lunge block', alt.ro1 === 'Safety Bar Reverse Lunge' && alt.ro2 === 'Safety Bar Split Squat' && alt.notes.some(n => /last block: Safety Bar Reverse Lunge/.test(n)), alt);
  ok('Rea: belt squat after a back-squat block; RDL instead of floor deadlift', alt.rea === 'Belt Squat' && alt.reaDL === 'Bb RDL' && alt.resend === 'Back Squat', alt);
  // From the Dec 15 preview on real programs: drills aren't squats, staggered-stance pulls aren't the main deadlift,
  // and Rolison's barbell reverse lunge is his main lower-body lift
  const real = await p.evaluate(() => {
    const d = T.day([{ type: 'lift', name: 'BB Lunge (reverse)', pair: 'A' }, { type: 'lift', name: 'Romanian Rhythmic Squats', pair: 'E' }, { type: 'lift', name: 'SS BB Deadlift', pair: 'B' }, { type: 'lift', name: 'Squat Overcoming ISO', pair: 'A' }]);
    const busch = JSON.parse(JSON.stringify(d)), pca = JSON.parse(JSON.stringify(d));
    arApply(d, 'Ryan Rolison', {}); arApply(busch, 'Michael Busch', {}); arApply(pca, 'Pete Crow-Armstrong', {});
    const nm = x => x.weekData[0].days[0].blocks[0].exercises.map(e => e.name).join();
    return { ro: nm(d), busch: nm(busch), pca: nm(pca) };
  });
  ok('Rolison: BB reverse lunge → safety bar version', real.ro.split(',')[0] === 'Safety Bar Reverse Lunge', real);
  ok('drills / staggered-stance pulls / isos left alone; Busch\'s BB reverse lunge → DB', real.busch === 'Db Lunge (reverse),Romanian Rhythmic Squats,SS BB Deadlift,Squat Overcoming ISO' && real.pca === 'BB Lunge (reverse),Romanian Rhythmic Squats,SS BB Deadlift,Squat Overcoming ISO', real);

  // 5. Send: his copy changed, the saved program untouched, swaps listed under his name
  const send = await p.evaluate(() => {
    const st = T.day([{ type: 'lift', name: 'Bb Bench Press', pair: 'B', sets: '4', reps: '5', load: '80%' }, { type: 'lift', name: 'Back Squat', pair: 'B', load: '75%' }]);
    st.athlete = 'Nico Hoerner';
    const r = prepareForAthlete(st, 'Nico Hoerner', { startDate: '2026-12-21' });
    const ex = r.st.weekData[0].days[0].blocks[0].exercises;
    const other = prepareForAthlete(st, 'Matt Shaw', { startDate: '2026-12-21' }).st.weekData[0].days[0].blocks[0].exercises.map(e => e.name);
    return { names: ex.map(e => e.name), orig: st.weekData[0].days[0].blocks[0].exercises.map(e => e.name), notes: r.notes, other, check: pbCheckRules(st).filter(x => /rule/.test(x.msg)).map(x => x.msg) };
  });
  ok('send: Hoerner\'s copy swapped, saved program untouched, others unchanged', send.names.join() === 'Db Bench Press,Safety Bar Squat' && send.orig.join() === 'Bb Bench Press,Back Squat' && send.other.join() === 'Bb Bench Press,Back Squat', send);
  ok('send window note lists the swaps', send.notes.some(n => /Hoerner's rules — Bb Bench Press → Db Bench Press; Back Squat → Safety Bar Squat/.test(n)), send.notes);
  ok('Program Check flags what will change on send', send.check.length === 2 && /Nico Hoerner's rule: Bb Bench Press → Db Bench Press when sent/.test(send.check[0]), send.check);

  // 6. Sandbox / athletes without rules are untouched
  const sb = await p.evaluate(() => { const a = mrBuild({ athlete: '(Sandbox)', phase: 'accumulation', weeks: 4, days: 4 }); const before = T.names(a).join(); arApply(a, 'Matt Shaw', {}); return before === T.names(a).join(); });
  ok('no rules → nothing changes', sb);

  // 7. Editor: My Rules → 🧍 Athlete rules
  const ed = await p.evaluate(async () => {
    mrOpenRules('athletes'); await new Promise(r => setTimeout(r, 300));
    const txt = document.getElementById('mr-rules').innerText;
    arPick('Matt Shaw'); await new Promise(r => setTimeout(r, 100));
    document.getElementById('ar-what').value = 'bb-bench'; document.getElementById('ar-slot').value = 'any';
    document.getElementById('ar-use').value = 'one'; document.getElementById('ar-one').value = 'Neutral Grip DB Bench Press'; document.getElementById('ar-why').value = 'shoulder';
    arAdd();
    const shaw = arRules('Matt Shaw');
    arPick('Nico Hoerner'); arDel(0); const after = arRules('Nico Hoerner').length; arReset(); const reset = arRules('Nico Hoerner').length;
    const synced = localStorage.getItem('cubs_sc_athlete_rules_v1');
    return { txt: txt.slice(0, 2000), shaw, after, reset, synced: !!synced, chips: (txt.match(/· \d/g) || []).length };
  });
  ok('editor lists the 5 athletes and their rules', /Nico Hoerner · 4/.test(ed.txt) && /Michael Busch · 5/.test(ed.txt) && /Pete Crow-Armstrong · 3/.test(ed.txt) && /Ryan Rolison · 2/.test(ed.txt) && /Colin Rea · 3/.test(ed.txt) && /→ Bb RDL/.test(ed.txt) && /Back Squat ↔ Belt Squat/.test(ed.txt), ed.txt);
  ok('editor: add a rule for a new athlete, delete, reset to Dec 15', ed.shaw.length === 1 && ed.shaw[0].use.one === 'Neutral Grip DB Bench Press' && ed.after === 3 && ed.reset === 4 && ed.synced, ed);
  await L.shot(p, 'athlete-rules', 'editor');

  const caught = await p.evaluate(() => window.__errLog && __errLog.recent ? __errLog.recent().map(e => e.msg || String(e)) : []);
  ok('no page errors', !errs.length && !caught.length, { errs, caught });

  let fail = 0; for (const k of Object.keys(R)) { console.log((R[k] === 'PASS' ? '✓ ' : '✗ ') + k + (R[k] === 'PASS' ? '' : ' — ' + R[k])); if (R[k] !== 'PASS') fail++; }
  console.log(fail ? fail + ' FAILED' : 'ALL PASSED');
  await b.close(); srv.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
