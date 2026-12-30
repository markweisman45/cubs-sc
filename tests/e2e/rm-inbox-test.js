// Inbox → "Save as 1RM" carries the new 1RM into the days he has left on his sent program (that lift only)
// node tests/e2e/rm-inbox-test.js [root] [port]
const L = require('./lib');
const root = process.argv[2] || L.ROOT, port = +(process.argv[3] || 8908);
const NOW = '2026-12-14T15:00:00';   // Monday
(async () => {
  const srv = await L.serve(root, port), base = 'http://localhost:' + port, db = L.makeDB({}), b = await L.launch();
  const clock = t => { const T = new Date(t).getTime(), _D = Date; let off = 0; class FD extends _D { constructor(...a) { if (!a.length) super(T + off); else super(...a); } static now() { return T + off; } } window.Date = FD; setInterval(() => { off += 50; }, 50); };
  const R = {}, ok = (k, cond, info) => { R[k] = cond ? 'PASS' : 'FAIL ' + JSON.stringify(info === undefined ? '' : info).slice(0, 500); };
  const c = await L.device(b, db, base); await c.ctx.addInitScript(clock, NOW); const p = c.page, errs = []; p.on('pageerror', e => errs.push(e.message));
  await L.boot(p, base, 3500);
  await p.evaluate(async () => {
    enterApp('dashboard');
    ATHLETE_1RM['Nico Hoerner'] = { 'Safety Bar Squat': 340, 'DB Bench Press': 110 };
    const day = dn => ({ day: dn, type: dn[0] === 'S' ? 'off' : 'lift', label: dn, blocks: dn[0] === 'S' ? [] : [{ blockType: 'lift', label: 'Lift', exercises: [{ type: 'lift', name: 'Safety Bar Squat', pair: 'A', sets: '4', reps: '4', load: '80%' }, { type: 'lift', name: 'DB Bench Press', pair: 'B', sets: '3', reps: '8', load: '70%' }] }] });
    PB_STATE = { athlete: 'Nico Hoerner', phase: 'accumulation', weeks: 2, progression: 'linear', activeWeek: 0, weekData: [0, 1].map(w => ({ week: w + 1, label: 'W' + (w + 1), progMod: { sets: 1, reps: 1, load: 1 }, days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day) })) };
    document.getElementById('pb-program-name').value = '1RM Test';
    pbAssignAndPush(); await new Promise(r => setTimeout(r, 400));
    if (document.querySelector('[onclick="pcSendAnyway()"]')) pcSendAnyway(); await new Promise(r => setTimeout(r, 300)); if (document.getElementById('pbu-loads')) pbuLoadsSend(); await new Promise(r => setTimeout(r, 200));
    const inp = document.getElementById('push-start-date'); inp.value = '2026-12-14'; inp.dispatchEvent(new Event('change'));
    document.querySelectorAll('.push-ath').forEach(x => { if (x.checked !== (x.value === 'Nico Hoerner')) x.click(); });
    document.getElementById('push-confirm').click(); await new Promise(r => setTimeout(r, 2000));
    const dn = document.getElementById('push-done-btn'); if (dn) dn.click();
  });
  const row = () => db.T.athlete_programs.find(r => r.athlete === 'Nico Hoerner');
  const lbs = () => { const st = typeof row().pb_state === 'string' ? JSON.parse(row().pb_state) : row().pb_state; return st.weekData.map(w => w.days.slice(0, 5).map(d => d.blocks[0].exercises.map(e => +e.calcWeight).join('/')).join(' ')).join(' | '); };
  const before = lbs();
  // Monday done with 345×4 where 270 was written; the bench 1RM on file has since changed but was not saved from the Inbox
  row().completion_log = { 'day:0-0': { done: true, date: '2026-12-14', rpe: 7, min: 60, t: 1 }, '0-0-0-0-0': { done: true, weight: '345', actual_reps: '4', t: 1 } };
  const r = await p.evaluate(async () => { await loadProgramRows(); ATHLETE_1RM['Nico Hoerner']['DB Bench Press'] = 90; localStorage.setItem(RM_KEY, JSON.stringify(ATHLETE_1RM)); const i = inboxItems().find(x => x.type === 'strength'); await inboxAccept1RM(i.id); return { est: i.est, rm: get1RM('Nico Hoerner', 'Safety Bar Squat') }; });
  const after = lbs();
  ok('1RM saved', r.est === 390 && r.rm === 390, r);
  ok('sent at the old 1RM', before.split(' ')[0] === '270/75' && !/310/.test(before), before);
  ok('days left updated; the finished day and other lifts untouched', after === '270/75 310/75 310/75 310/75 310/75 | 310/75 310/75 310/75 310/75 310/75', { before, after });
  const st = JSON.parse(row().pb_state);
  ok('he is told what changed; his log is kept', /Safety Bar Squat 270 → 310/.test(JSON.stringify(st.lastChange)) && row().completion_log['0-0-0-0-0'].weight === '345', st.lastChange);
  // Any other save does the same: builder / 1RM page (persist1RM), only the lift that changed, a ratio lift follows its parent
  const any = await p.evaluate(async () => {
    ATHLETE_1RM['Nico Hoerner']['Safety Bar Squat'] = 465; persist1RM(); await new Promise(r => setTimeout(r, 3500));
    persist1RM(); return { diff: rmLiveDiff({ A: { x: 1, y: 2 } }, { A: { x: 1, y: 3 }, B: { z: 4 } }), q: Object.keys(RM_LIVE.q).length };
  });
  ok('any 1RM save updates his program on its own', /^270\/75 370\//.test(lbs()) && !/310/.test(lbs()) && any.q === 0 && JSON.stringify(any.diff) === '{"A":["y"],"B":["z"]}', { lbs: lbs(), any });
  // Live edit → the master in My Programs matches; a re-send brings back the edit; a shared master is left alone
  const ms = await p.evaluate(async () => {
    const db = getSupaClient(), row = PROGRAM_ROWS.find(r => r.athlete === 'Nico Hoerner'), src = String(row.pb.sourceProgramId), M = () => SAVED_PROGRAMS.find(x => String(x.id) === src);
    const ex = st => st.weekData[1].days[1].blocks[0].exercises[0];
    const edit = async load => { const q = await db.from('athlete_programs').select('pb_state').eq('id', row.id).maybeSingle(), st = peParse(q.data.pb_state); ex(st).load = load; await peWriteProgram(db, row.id, st, { by: 'edit' }); return st; };
    const o = { was: ex(M().pbState).load }; const st = await edit('60%');
    o.master = ex(M().pbState).load; o.uid = ex(M().pbState).uid === ex(st).uid && !!ex(st).uid;
    o.clean = !['startDate', 'messages', 'daily', 'structVer', 'sourceProgramId'].some(k => k in M().pbState) && !('calcWeight' in ex(M().pbState)) && M().pbState.athlete === 'Nico Hoerner';
    o.resend = ex(prepareForAthlete(M().pbState, 'Nico Hoerner', { startDate: '2026-12-14' }).st).calcWeight;
    const cut = JSON.parse(JSON.stringify(st)); ex(cut).load = '30%'; ex(cut).rtpNote = 'Load reduced for your rehab'; o.rehab = ex(msState(cut, M().pbState)).load;
    M().pushes = (M().pushes || []).concat([{ athlete: 'Michael Busch', id: 'x' }]); await edit('65%'); o.shared = ex(M().pbState).load; return o;
  });
  ok('live edit is saved to his master too, ready to re-send; a shared master is not touched', ms.was === '80%' && ms.master === '60%' && ms.uid && ms.clean && +ms.resend === 280 && ms.rehab === '60%' && ms.shared === '60%', ms);
  ok('no page errors', !errs.length, errs);
  let fail = 0; for (const k of Object.keys(R)) { console.log((R[k] === 'PASS' ? '✓ ' : '✗ ') + k + (R[k] === 'PASS' ? '' : ' — ' + R[k])); if (R[k] !== 'PASS') fail++; }
  console.log(fail ? fail + ' FAILED' : 'ALL PASSED');
  await b.close(); srv.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
