// ⚡ Speed session rules (js/speed-sessions.js): sessions look like Mark's own programs, speed rules still hold, redo speed only, save his own
// node tests/e2e/speed-sessions-test.js [root] [port]
const L = require('./lib');
const root = process.argv[2] || L.ROOT, port = +(process.argv[3] || 8911);
(async () => {
  const srv = await L.serve(root, port); const base = 'http://localhost:' + port;
  const b = await L.launch(), R = {}, ok = (k, c, info) => { R[k] = c ? 'PASS' : 'FAIL ' + JSON.stringify(info === undefined ? '' : info).slice(0, 900); };
  const c = await L.device(b, L.makeDB({}), base), p = c.page, errs = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.dismiss());
  await p.setViewportSize({ width: 1126, height: 760 });
  await L.boot(p, base, 3500);
  await p.evaluate(() => new Promise(r => mtEnsure(r)));
  await p.evaluate(() => {
    window.T = {
      ex: (s, w, d) => { const x = s.weekData[w].days.find(z => z.day === d); return x.blocks[0].exercises; },
      grid: (s, d) => { const W = s.weekData.map((w, i) => T.ex(s, i, d)), n = []; W.forEach(l => l.forEach(e => n.indexOf(e.pair + ' ' + e.name) < 0 && n.push(e.pair + ' ' + e.name)));
        return n.map(k => k + ': ' + W.map(l => { const e = l.find(z => z.pair + ' ' + z.name === k); return e ? e.sets + 'x' + e.reps + ' ' + e.distance + ' ' + e.pct : '-'; }).join(' > ')); }
    };
    // exercises in Mark's live library that the default one doesn't have (checked Dec 23)
    [['LB Plyos', 'Rudiment Hop Series'], ['Max Velocity Running', 'Build-Fly-Float-Fly'], ['Curvilinear', 'Resisted Curve Sprint'], ['COD/Agility', 'Football Routes'], ['COD/Agility', '8 Vector Double Cuts'], ['COD/Agility', 'Pro Agility Test'],
      ['LB Plyos', 'SL Horizontal Hop Test (10Yds Time)'], ['LB Plyos', 'Broad Jump-->Vertical Jump'], ['LB Plyos', 'Dl Horizontal Jump SL Land'], ['LB Plyos', 'Lateral Bound to SL Hop'], ['Deceleration', 'Assisted Sprint to Decel'], ['Hamstring', 'HK Broad Jump (DL land)']]
      .forEach(x => { if (!mrDbEx(x[1])) EXERCISE_DB.push({ cat: x[0], name: x[1], liftKey: '', video: '', notes: '' }); });
    // Colin Rea's shape: last week of a pitcher intensification
    const s = (name, cat, pair, sets, reps, distance, pct) => ({ type: 'speed', name, cat, pair, sets, reps, distance, pct, rest: '2:00' });
    const wk = i => ({ week: i + 1, isDeload: i === 2, label: 'W' + (i + 1), days: [
      { day: 'Mon', type: 'lift', label: 'Max V Run / LB Lift', blocks: [{ blockType: 'speed', label: 'Max V', exercises: [s('Dribbles (Ankle)', 'Performance Prep', 'A', '3', '1', '10yd', '70%'), s('Build Ups', 'Max Velocity Running', 'D', '5', '1', '25yds', '95%')] }] },
      { day: 'Wed', type: 'lift', label: 'Acceleration / UB Lift', blocks: [{ blockType: 'speed', label: 'Accel', exercises: [s('A-Skip', 'Performance Prep', 'A', '2', '2', '10yd', '75%'), s('Prowler Sprint', 'Acceleration', 'C', '3', '1', '10yd', '100%')] }] },
      { day: 'Fri', type: 'lift', label: 'Accel + Decel / TB Lift', blocks: [{ blockType: 'speed', label: 'Accel 2', exercises: [s('Ground Start Chaser Variations', 'Acceleration', 'A', '4', '1', '10yd', '85%'), s('Sprint (__yd) Decel (__yd)', 'Deceleration', 'D', '5', '1', '20yd', '95%'), s('Snake Sprint', 'Curvilinear', 'E', '5', '1', '25yds', '90%')] }] }] });
    const d = new Date(); d.setDate(d.getDate() - 23);
    T.pit = Object.keys(PLAYERS).find(n => isPitcherPos(PLAYERS[n].pos)) || Object.keys(PLAYERS)[0];
    SAVED_PROGRAMS.push({ id: 990100, name: 'Phase 2', athlete: T.pit, isAssigned: true, assignedDate: isoDate(d), pbState: { weekData: [0, 1, 2, 3].map(wk) } });
    // he starred pogos and resisted sprints in the pool — they must not become every warm-up / the "free sprint"
    mrStoreSet(MR.poolKey, { star: { 'drill|Pogo Jumps': 1, 'accel|1080 Sprint': 1 }, off: {}, add: { drill: ['Pogo Jumps'], accel: ['1080 Sprint'] } }, 'pool');
  });

  const rea = await p.evaluate(() => {
    const st = mrBuild({ athlete: T.pit, phase: 'realization', weeks: 4, days: 3, pitcher: true });
    return { start: mrSpeedStart(T.pit).themes, Mon: T.grid(st, 'Mon'), Wed: T.grid(st, 'Wed'), Sat: T.grid(st, 'Sat'), Fri: T.grid(st, 'Fri'), ck: mrCheck(st), iss: pbcIssues(st).filter(i => /speed|sprint|yd/i.test(i.msg)).map(i => i.lvl + ' ' + i.msg), names: T.ex(st, 0, 'Mon').map(e => e.name), kinds: T.ex(st, 0, 'Mon').filter(e => mrSpeedKind(e) === 'accel').map(e => e.name) };
  });
  if (process.env.SHOW) console.log(JSON.stringify(rea, null, 1));
  ok('accel day: A drills → B bounds → C–E sprints', rea.names.length === 7 && /^A Dribbles/.test(rea.Mon[0]) && /^C 2pt Start/.test(rea.Mon[4]) && !/Pogo/.test(rea.names.join()), rea.Mon);
  ok('the free sprint is a start, never the 1080', rea.kinds.join() === '2pt Start (LSV)', rea.kinds);
  ok('pitcher day 3 = accel + decel + snake sprint', /Ground Start/.test(rea.Fri[0]) && /Prowler Push/.test(rea.Fri[1]) && rea.Fri.some(x => /Sprint \(__yd\) Decel/.test(x)) && rea.Fri.some(x => /Snake/.test(x)), rea.Fri);
  const off = await p.evaluate(() => { const f = (days, phase) => mrBuild({ athlete: T.pit, phase, weeks: 5, days, pitcher: days === 3 }).weekData.map(w => w.days.filter(d => d.type !== 'lift').map(d => d.day + ' ' + d.label + ' [' + d.blocks.map(b => b.blockType + ' ' + b.exercises.map(e => e.name).join('+')).join(' / ') + ']')); return { d3: f(3, 'realization'), d4: f(4, 'intensification') }; });
  if (process.env.SHOW) console.log(JSON.stringify([off.d3[0], off.d4[0]], null, 1));
  ok('3-day: Tue bike + mobility, Thu PAILs / RAILs, Sat tempos + mobility, every week', off.d3.every(w => w.length === 4 && /^Tue .*speed Assault Bike \/ mobility Hip/.test(w[0]) && /^Thu PAILs.*Hip ER\/IR Phase 3\+PAILs/.test(w[1]) && /^Sat .*speed Tempo Runs \/ mobility/.test(w[2]) && /^Sun OFF/.test(w[3])), off.d3);
  ok('4-day: Wed mobility, Sat tempos + mobility, every week', off.d4.every(w => w.length === 3 && /^Wed Mobility \[mobility/.test(w[0]) && /Phase 2/.test(w[0]) && /^Sat .*speed Tempo Runs \/ mobility/.test(w[1])), off.d4);
  ok('passes his speed rules', !rea.ck.length, rea.ck);

  // Every phase × layout × start: rules hold, letters in order, whole reps, nothing missing from the library
  const all = await p.evaluate(() => {
    const bad = [], show = {}, fresh = Object.keys(PLAYERS).find(n => n !== T.pit), W0 = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    ['accumulation', 'intensification', 'realization', 'french'].forEach(phase => [3, 4].forEach(days => [false, true].forEach(pitcher => [4, 5].forEach(weeks => [['(Sandbox)'], [T.pit], [fresh, 'none'], [fresh, 'some'], [fresh, 'full'], [fresh, 'some', true]].forEach(([athlete, startLevel, eventAfter]) => {
      const id = [phase, days, pitcher ? 'P' : 'pos', weeks, athlete === '(Sandbox)' ? 'chain' : startLevel || 'prog', eventAfter ? 'event' : ''].join(' ');
      const st = mrBuild({ athlete, phase, days, pitcher, weeks, startLevel, eventAfter });
      mrCheck(st).forEach(i => bad.push(id + ': ' + i.text));
      pbcIssues(st).filter(i => i.lvl === 'red').forEach(i => bad.push(id + ' red: ' + i.msg));
      st.weekData.forEach((w, wi) => w.days.forEach(d => (d.blocks || []).filter(b => b.blockType === 'speed').forEach(b => {
        const l = b.exercises.map(e => e.pair).join(''); if (l !== l.split('').sort().join('')) bad.push(id + ' order ' + l);
        const n = b.exercises.map(e => e.name); if (new Set(n).size !== n.length) bad.push(id + ' twice in a day: ' + n.join());
        b.exercises.forEach(e => { if (!mrDbEx(e.name)) bad.push(id + ' not in library ' + e.name); if (!(+e.sets >= 1) || /NaN|undefined|^0/.test(e.distance + e.reps + e.pct)) bad.push(id + ' ' + JSON.stringify(e)); });
        if (d.type === 'lift' && (b.exercises.length < 5 || b.exercises.length > 9)) bad.push(id + ' ' + d.day + ' ' + b.exercises.length + ' rows');
      })));
      if (weeks === 4 && (athlete === '(Sandbox)' || startLevel === 'some' && !eventAfter)) show[id] = W0.reduce((o, d) => { try { o[d] = T.grid(st, d); } catch (e) { /* off */ } return o; }, {});
    })))));
    return { bad: [...new Set(bad)], show };
  });
  if (process.env.SHOW) console.log(JSON.stringify(all.show, null, 1));
  ok('all phases, layouts and starts follow the rules', !all.bad.length, all.bad.slice(0, 8).concat(all.bad.length));

  // Redo speed only
  const redo = await p.evaluate(async () => {
    mrBuildIntoBuilder({ athlete: T.pit, phase: 'realization', weeks: 4, days: 3, pitcher: true });
    const day = PB_STATE.weekData[0].days[0]; day.blocks[0].exercises = [{ type: 'speed', name: '1080 Sprint', cat: 'Acceleration', pair: 'C', sets: '1', reps: '7', distance: '25yd', pct: '90%' }];
    day.blocks[1].exercises[0].name = 'MY LIFT EDIT'; [1, 3, 5].forEach(i => Object.assign(PB_STATE.weekData[0].days[i], { type: 'off', label: 'OFF', blocks: [] }));
    pbRenderDayGrid(); await new Promise(r => setTimeout(r, 700));
    MR.tab = 'speed'; mrOpenRules('speed'); await new Promise(r => setTimeout(r, 300));
    const cards = document.querySelectorAll('.ssn-card').length, btn = !!document.getElementById('ssn-redo'); document.getElementById('ssn-redo').click();
    const d2 = PB_STATE.weekData[0].days[0];
    const out = { cards, btn, n: d2.blocks[0].exercises.length, lift: d2.blocks[1].exercises[0].name, esd: [1, 3, 5].map(i => PB_STATE.weekData[0].days[i].type).join() };
    await new Promise(r => setTimeout(r, 700)); pbUndo(); out.undo = PB_STATE.weekData[0].days[0].blocks[0].exercises.length; pbRedo(); return out;
  });
  ok('speed tab + redo speed only, lifts kept, undo works', redo.cards >= 5 && redo.btn && redo.n === 7 && redo.lift === 'MY LIFT EDIT' && redo.esd === 'esd,recovery,esd' && redo.undo === 1, redo);

  // Save his own session from the open program, use it, reset it
  const own = await p.evaluate(() => {
    PB_STATE.weekData.forEach((w, i) => { w.days[0].blocks[0].exercises = [
      { type: 'speed', name: 'Pogo Jumps', cat: 'LB Plyos', pair: 'A', sets: '2', reps: '10', distance: '', pct: '', rest: ':30' },
      { type: 'speed', name: 'Steal Start (3 steps)', cat: 'Acceleration', pair: 'B', sets: '3', reps: '1', distance: '10yd', pct: '95%', rest: '2:00', notes: 'mine' }]; });
    SSN.phase = 'realization'; SSN.pitcher = true; mrOpenRules('speed');
    const sel = document.getElementById('ssn-day-accel'); sel.value = '0'; ssnSave('accel');
    const s1 = mrBuild({ athlete: T.pit, phase: 'realization', weeks: 4, days: 3, pitcher: true }), g = T.grid(s1, 'Mon'), ck = mrCheck(s1).length, txt = document.getElementById('mr-rules').innerText;
    ssnReset('accel'); const g2 = T.grid(mrBuild({ athlete: T.pit, phase: 'realization', weeks: 4, days: 3, pitcher: true }), 'Mon');
    return { g, ck, yours: /Yours, saved/.test(txt), back: g2.length };
  });
  ok('his own saved session is used, then reset', own.g.length === 2 && /Pogo Jumps: 2x10/.test(own.g[0]) && /3x1 10yd/.test(own.g[1]) && !own.ck && own.yours && own.back === 7, own);
  await L.shot(p, 'speed', 'sessions-tab');
  ok('no page errors', !errs.length, errs);
  Object.keys(R).forEach(k => console.log((R[k] === 'PASS' ? '✓ ' : '✗ ') + k + (R[k] === 'PASS' ? '' : '  ' + R[k])));
  const fail = Object.values(R).filter(x => x !== 'PASS').length; console.log(fail ? fail + ' FAILED' : 'ALL PASSED');
  await b.close(); srv.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
