// ⚡ Bar speed: exact m/s target in the builder → m/s box on his link → Inbox + builder history
// node tests/e2e/vbt-test.js [root] [port]
const L = require('./lib');
const wait = ms => new Promise(r => setTimeout(r, ms));
const root = process.argv[2] || L.ROOT, port = +(process.argv[3] || 8907);
const NOW = '2026-12-14T15:00:00';   // Monday
(async () => {
  const srv = await L.serve(root, port), base = 'http://localhost:' + port, db = L.makeDB({}), b = await L.launch();
  const clock = t => { const T = new Date(t).getTime(), _D = Date; let off = 0; class FD extends _D { constructor(...a) { if (!a.length) super(T + off); else super(...a); } static now() { return T + off; } } window.Date = FD; setInterval(() => { off += 50; }, 50); };
  const R = {}, ok = (k, cond, info) => { R[k] = cond ? 'PASS' : 'FAIL ' + JSON.stringify(info === undefined ? '' : info).slice(0, 500); };
  const c = await L.device(b, db, base); await c.ctx.addInitScript(clock, NOW); const p = c.page, errs = [];
  p.on('pageerror', e => errs.push(e.message)); 
  await L.boot(p, base, 3500);
  const norm = await p.evaluate(() => [vbtNorm('0.65'), vbtNorm('.5-.6'), vbtNorm('<.5 m /s'), vbtNorm('fast'), JSON.stringify(vbtRange('0.5–0.75 m/s')), JSON.stringify(vbtRange('< 0.5 m/s')), vbtRange('0.65 m/s')]);
  ok('typed speeds are cleaned up', JSON.stringify(norm) === JSON.stringify(['0.65 m/s', '0.5–0.6 m/s', '< 0.5 m/s', '', '[0.5,0.75]', '[0,0.5]', null]), norm);
  const vel = await p.evaluate(async () => {
    enterApp('dashboard');
    const day = dn => ({ day: dn, type: dn[0] === 'S' ? 'off' : 'lift', label: dn, blocks: dn[0] === 'S' ? [] : [{ blockType: 'lift', label: 'Lift', exercises: [{ type: 'lift', name: 'Trap Bar Deadlift', pair: 'A', sets: '3', reps: '4', load: '275 lbs' }, { type: 'lift', name: 'DB Bench Press', pair: 'B', sets: '3', reps: '8', load: '60 lbs' }] }] });
    PB_STATE = { athlete: 'Nico Hoerner', phase: 'accumulation', weeks: 1, progression: 'linear', activeWeek: 0, weekData: [{ week: 1, label: 'W1', progMod: { sets: 1, reps: 1, load: 1 }, days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day) }] };
    document.getElementById('pb-program-name').value = 'VBT Test';
    pbOpenDay(0, 0); const pr = window.prompt; window.prompt = () => '.6-.7'; pcSetVel(0, 0, '__own'); window.prompt = pr; return PB_STATE.weekData[0].days[0].blocks[0].exercises[0].vel;
  });
  ok('builder: exact target typed in', vel === '0.6–0.7 m/s', vel);
  await p.evaluate(async () => {
    pbAssignAndPush(); await new Promise(r => setTimeout(r, 400));
    if (document.querySelector('[onclick="pcSendAnyway()"]')) pcSendAnyway(); await new Promise(r => setTimeout(r, 300)); if (document.getElementById('pbu-loads')) pbuLoadsSend(); await new Promise(r => setTimeout(r, 200));
    const inp = document.getElementById('push-start-date'); inp.value = '2026-12-14'; inp.dispatchEvent(new Event('change'));
    document.querySelectorAll('.push-ath').forEach(x => { if (x.checked !== (x.value === 'Nico Hoerner')) x.click(); });
    document.getElementById('push-confirm').click(); await new Promise(r => setTimeout(r, 2000));
    const dn = document.getElementById('push-done-btn'); if (dn) dn.click();
  });
  const row = () => db.T.athlete_programs.find(r => r.athlete === 'Nico Hoerner');
  const ath = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true });
  await ath.exposeFunction('__mockdb', s => db.run(s)); await ath.addInitScript(clock, NOW);
  await ath.route('**/*', r => { const u = r.request().url(); if (/supabase-js|@supabase/.test(u)) return r.fulfill({ path: __dirname + '/mock-supabase.js', contentType: 'application/javascript' }); if (/^https?:\/\/localhost/.test(u)) return r.continue(); return r.fulfill({ status: 204, body: '' }); });
  const ap = await ath.newPage(); ap.on('pageerror', e => errs.push('athlete: ' + e.message)); ap.on('dialog', d => d.accept());
  await ap.goto(base + '/cubs-sc/program.html?id=' + encodeURIComponent(row().id)); await ap.waitForTimeout(3500);
  await ap.evaluate(() => { if (typeof skipReady === 'function') skipReady(); selWeek(0); selDay(0); }); await wait(300);
  const boxes = ap.locator('input[data-f="vel"]');
  ok('m/s box on each set of the VBT lift only', await boxes.count() === 3, await boxes.count());
  for (const [i, v] of ['.73', '.65', '.55'].entries()) await boxes.nth(i).fill(v);
  await ap.evaluate(() => { [0, 1, 2].forEach(s => toggleSet(0, 0, 0, 0, s)); }); await wait(1500);
  const fits = await ap.evaluate(() => { const r = document.querySelector('.set.vbt'); return r.scrollWidth <= r.clientWidth + 1 && [...r.querySelectorAll('input')].every(i => i.offsetWidth >= 55) && document.documentElement.scrollWidth <= 391; });
  ok('row fits a phone', fits);
  await ap.evaluate(() => document.querySelector('.set.vbt').closest('.ex').scrollIntoView()); await L.shot(ap, 'vbt', 'phone');
  await ap.evaluate(() => pushLog()); await wait(1200);
  let log = row().completion_log; if (typeof log === 'string') log = JSON.parse(log);
  ok('speeds saved with the sets', log['0-0-0-0-0'].vel === '.73' && log['0-0-0-0-2'].vel === '.55' && log['0-0-0-0-0'].weight === '275', log['0-0-0-0-0']);
  ok('"mark as written" never invents a speed', await ap.evaluate(() => { markSetDone(0, 1, 0, 0, 0); return LOG['0-1-0-0-0'].done && !LOG['0-1-0-0-0'].vel; }));
  const coach = await p.evaluate(async () => { await loadProgramRows(); const i = inboxItems().find(x => /Bar speed/.test(x.title)); PBC.hist = null; return { t: i && i.title, d: i && i.detail, last: pbcLastText('Nico Hoerner', { name: 'Trap Bar Deadlift' }).text }; });
  ok('Inbox: his speeds against the target', /Trap Bar Deadlift/.test(coach.t) && /275×4 @ 0\.73 · 275×4 @ 0\.65 · 275×4 @ 0\.55 m\/s · target 0\.6–0\.7 m\/s \(1 slower, 1 faster\)/.test(coach.d), coach);
  ok('builder "Last" line shows the speeds', /0\.73, 0\.65, 0\.55 m\/s/.test(coach.last), coach);
  ok('no page errors', !errs.length, errs);
  let fail = 0; for (const k of Object.keys(R)) { console.log((R[k] === 'PASS' ? '✓ ' : '✗ ') + k + (R[k] === 'PASS' ? '' : ' — ' + R[k])); if (R[k] !== 'PASS') fail++; }
  console.log(fail ? fail + ' FAILED' : 'ALL PASSED');
  await b.close(); srv.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
