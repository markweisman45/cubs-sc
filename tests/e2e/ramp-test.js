// End-to-end: athlete logs ramp days on his link, coach sees done vs plan.
// node ramp-test.js <root> <port>
const L = require('./lib');
const wait = ms => new Promise(r => setTimeout(r, ms));
const root = process.argv[2] || L.ROOT, port = +(process.argv[3] || 8892);
const NOW = '2027-01-06T15:00:00';
const F = ['date', 'track', 'week', 'phase', 'throwing', 'defense', 'hitting', 'running', 'note', 'tp', 'sp', 'rp', 'tc', 'hc', 'rc', 'throws', 'swings', 'sprintYd', 'accels', 'curved', 'pitches', 'totalFt', 'tof', 'maxThrow'];
function day(date, o) { const r = F.map(k => (['tp', 'sp', 'rp', 'tc', 'hc', 'rc', 'throws', 'swings', 'sprintYd', 'accels', 'curved', 'pitches', 'totalFt', 'tof', 'week'].includes(k) ? 0 : '')); r[0] = date; r[1] = 'B'; r[2] = 1; r[3] = 'Build'; Object.keys(o || {}).forEach(k => { r[F.indexOf(k)] = o[k]; }); return r; }
const plan = [
  day('2027-01-04', { throwing: 'Catch play to 90 ft', throws: 40, maxThrow: '90', tp: 0.6, tc: 1, hitting: 'Tee & flips', swings: 60, sp: 0.6, hc: 1, running: 'Linear build-ups', sprintYd: 200, rp: 0.7, rc: 1 }),
  day('2027-01-05', { throwing: 'Catch play to 120 ft', throws: 45, maxThrow: '120', tp: 0.65, hitting: 'Tee & flips', swings: 70, sp: 0.65, hc: 1 }),
  day('2027-01-06', { running: 'Accels + decels', sprintYd: 240, rp: 0.75, rc: 1 }),
  day('2027-01-07', { throwing: 'Long toss to cap', throws: 50, maxThrow: 'cap', tp: 0.7, hitting: 'Front toss', swings: 80, sp: 0.7, hc: 2 }),
  day('2027-01-08', { throwing: 'Catch play', throws: 40, tp: 0.6, hitting: 'Tee', swings: 60, sp: 0.6, running: 'Curved runs', sprintYd: 220, rp: 0.75 }),
  day('2027-01-09', {}), day('2027-01-10', {})
];
const RAMP = { v: 1, importedAt: '2026-12-01T00:00:00Z', plans: { 'Middle IF': plan }, athletes: { 'Nico Hoerner': { pos: '2B', group: 'Middle IF', cap: 180, maxThrow: 84, maxBat: 74.2, maxSprint: 20.9, track: 'S' } } };

(async () => {
  const srv = await L.serve(root, port); const base = 'http://localhost:' + port;
  const db = L.makeDB({ cubs_sc_data: [{ key: 'cubs_sc_ramp_v1', value: JSON.stringify(RAMP), updated_at: '2026-12-01T00:00:00Z' }] });
  const b = await L.launch();
  const clock = t => { const T = new Date(t).getTime(), _D = Date; let off = 0; class FD extends _D { constructor(...a) { if (!a.length) super(T + off); else super(...a); } static now() { return T + off; } } window.Date = FD; setInterval(() => { off += 50; }, 50); };
  const R = {}, ok = (k, cond, info) => { R[k] = cond ? 'PASS' : 'FAIL ' + JSON.stringify(info === undefined ? '' : info).slice(0, 300); };

  // Coach: push a program to Nico so he has a link
  const c = await L.device(b, db, base); await c.ctx.addInitScript(clock, NOW); const p = c.page;
  await L.boot(p, base, 3500);
  await p.evaluate(async () => {
    enterApp('dashboard');
    PB_STATE = { athlete: 'Nico Hoerner', phase: 'accumulation', weeks: 1, progression: 'linear', activeWeek: 0, weekData: [{ week: 1, label: 'W1', progMod: { sets: 1, reps: 1, load: 1 }, days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(dn => ({ day: dn, type: dn[0] === 'S' ? 'off' : 'lift', label: dn, blocks: dn[0] === 'S' ? [] : [{ blockType: 'lift', label: 'A', exercises: [{ type: 'lift', name: 'Box Squat', pair: 'A1', sets: '3', reps: '5', load: '70%' }] }] })) }] };
    document.getElementById('pb-program-name').value = 'Ramp Test';
    pbAssignAndPush(); await new Promise(r => setTimeout(r, 400));
    if (document.querySelector('[onclick="pcSendAnyway()"]')) pcSendAnyway(); await new Promise(r => setTimeout(r, 300)); if (document.getElementById('pbu-loads')) pbuLoadsSend(); await new Promise(r => setTimeout(r, 200));
    const inp = document.getElementById('push-start-date'); inp.value = '2027-01-04'; inp.dispatchEvent(new Event('change'));
    const cb = [...document.querySelectorAll('.push-ath')].find(x => x.value === 'Nico Hoerner'); if (cb && !cb.checked) cb.click();
    document.getElementById('push-confirm').click(); await new Promise(r => setTimeout(r, 2000));
    const dn = document.getElementById('push-done-btn'); if (dn) dn.click();
  });
  const row = db.T.athlete_programs[db.T.athlete_programs.length - 1];
  ok('program pushed', !!row, db.T.athlete_programs && db.T.athlete_programs.length);

  // Athlete phone
  const ath = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true });
  await ath.exposeFunction('__mockdb', s => db.run(s));
  await ath.addInitScript(clock, NOW);
  await ath.route('**/*', r => { const u = r.request().url(); if (/supabase-js|@supabase/.test(u)) return r.fulfill({ path: __dirname + '/mock-supabase.js', contentType: 'application/javascript' }); if (/^https?:\/\/localhost/.test(u)) return r.continue(); if (/fonts\.|cdn|jsdelivr|cdnjs|unpkg/.test(u)) return r.continue().catch(() => r.abort()); return r.abort(); });
  const errs = []; const ap = await ath.newPage(); ap.on('pageerror', e => errs.push(e.message)); ap.on('dialog', d => d.accept('Felt flat'));
  await ap.goto(base + '/cubs-sc/program.html?id=' + encodeURIComponent(row.id)); await ap.waitForTimeout(3500);
  const tok = await ap.evaluate(() => typeof LINK_TOK !== 'undefined' ? LINK_TOK : '');
  ok('athlete link token', tok && tok.length >= 8, tok);
  ok('baseball tab shown', await ap.evaluate(() => !!document.getElementById('tab-ramp')));
  await ap.evaluate(() => { setTab('ramp'); rampSel('2027-01-08'); }); await wait(300);
  ok('future day has no log form', await ap.evaluate(() => !document.querySelector('.rp-log')));
  await ap.evaluate(() => rampSel('2027-01-04')); await wait(300);
  const form = await ap.evaluate(() => ({ form: !!document.querySelector('.rp-log'), thr: !!document.getElementById('rl-thr-n'), hit: !!document.getElementById('rl-hit-n'), run: !!document.getElementById('rl-run-yd'), live: !!document.getElementById('rl-hit-live'), ph: (document.getElementById('rl-hit-n') || {}).placeholder }));
  ok('Mon form shows throw/hit/run', form.form && form.thr && form.hit && form.run && !form.live && form.ph === '60', form);
  await ap.evaluate(() => document.querySelector('.rp-log .q .pl').click()); await wait(800);
  let saved = db.T.ramp_logs && db.T.ramp_logs.find(r => r.day === '2027-01-04');
  ok('as planned saved to cloud', saved && saved.athlete === 'Nico Hoerner' && saved.log.plan === 1 && saved.log.hit.n === 60 && saved.log.thr.ft === 90 && saved.log.run.yd === 200 && saved.log.hit.rpe === 2 && saved.log.run.rpe === 3, saved);
  ok('Mon shows logged + check in strip', await ap.evaluate(() => /Logged \(as planned\)/.test(document.querySelector('.rp-log .st').textContent) && !!document.querySelector('.rp-d.on .ck')));

  // Tue: typed values, hard swing, sore arm
  await ap.evaluate(() => rampSel('2027-01-05')); await wait(300); await ap.click('.rp-log .q .ch'); await wait(200);
  const tue = await ap.evaluate(() => ({ run: !!document.getElementById('rl-run-yd'), thr: !!document.getElementById('rl-thr-n') }));
  ok('Tue form: no running box (not planned)', tue.thr && !tue.run, tue);
  await ap.fill('#rl-thr-n', '45'); await ap.fill('#rl-thr-ft', '110'); await ap.fill('#rl-hit-n', '75'); await ap.fill('#rl-hit-mph', '70');
  const pc = await ap.evaluate(() => ({ t: document.getElementById('rl-hit-pc').textContent, hi: document.getElementById('rl-hit-pc').className }));
  ok('live % of max shows and flags high', /94% of your max · plan 65%/.test(pc.t) && /hi/.test(pc.hi), pc);
  await ap.evaluate(() => rampPain('arm')); await ap.fill('#rl-note', 'Arm tight at the end');
  await ap.evaluate(() => document.querySelector('.rp-log .sv').click()); await wait(800);
  saved = db.T.ramp_logs.find(r => r.day === '2027-01-05');
  ok('typed log saved', saved && saved.log.thr.n === 45 && saved.log.thr.ft === 110 && saved.log.hit.n === 75 && saved.log.hit.mph === 70 && saved.log.pain === 'arm' && saved.log.note === 'Arm tight at the end' && !saved.log.run, saved && saved.log);

  // Wed: offline save, then back online on next open
  db.api.offline = true;
  await ap.evaluate(() => rampSel('2027-01-06')); await wait(300); await ap.click('.rp-log .q .ch'); await wait(200);
  await ap.fill('#rl-run-yd', '240'); await ap.evaluate(() => { document.getElementById('rl-run-rpe').value = '5'; rampPain('none'); document.querySelector('.rp-log .sv').click(); }); await wait(800);
  ok('offline: kept on phone, not in cloud', !db.T.ramp_logs.find(r => r.day === '2027-01-06') && await ap.evaluate(() => /will send/.test(document.querySelector('.rp-log .st').textContent)));
  db.api.offline = false;
  await ap.reload(); await ap.waitForTimeout(3500);
  saved = db.T.ramp_logs.find(r => r.day === '2027-01-06');
  ok('back online: sent on next open', saved && saved.log.run.yd === 240 && saved.log.run.rpe === 5, saved && saved.log);
  await ap.evaluate(() => { setTab('ramp'); rampSel('2027-01-05'); }); await wait(300);
  ok('reopen shows his saved values', await ap.evaluate(() => document.getElementById('rl-hit-mph').value === '70' && document.getElementById('rl-note').value === 'Arm tight at the end' && document.querySelector('#rl-pain button.on').getAttribute('data-p') === 'arm'));
  const look = await ap.evaluate(() => { const o = { big: (document.querySelector('.rp-big') || {}).textContent, emoji: /[⚾🎯🏏📊📋]/u.test(document.getElementById('hero').textContent + document.getElementById('tabbar').textContent) }; setTab('profile'); o.chart = document.querySelectorAll('#hero svg[role=img] g').length; setTab('ramp'); return o; });
  ok('new look: big number, line icons, ramp chart on his profile', look.big === '45' && !look.emoji && look.chart >= 3, look);
  ok('athlete page no errors', errs.length === 0, errs);

  // Bad token can't write
  const bad = JSON.parse(db.run(JSON.stringify({ rpc: 'athlete_save_ramp_log', args: { tok: 'nope12345', day: '2027-01-04', log: {} } })));
  ok('bad token refused', bad.error && /not allowed/.test(bad.error.message), bad);

  // Coach
  const e0 = c.errors.length;
  await p.evaluate(async () => { await rampLogsReload(); });
  const coach = await p.evaluate(async () => {
    const w = rampWeekCompare('Nico Hoerner', '2027-01-04');
    enterApp('program'); switchTab('program', document.querySelector('.nav-btn[onclick*="\'program\'"]')); switchProgTab('annual', document.getElementById('ptab-annual'));
    await new Promise(r => setTimeout(r, 800));
    const sel = document.getElementById('annual-athlete'); if (sel) { sel.value = 'Nico Hoerner'; sel.dispatchEvent(new Event('change')); }
    await new Promise(r => setTimeout(r, 800));
    const rows = [...document.querySelectorAll('#annual-grid tr.rmp td.lbl')].map(x => x.textContent);
    const cell = document.querySelector('#annual-grid tr.rmp td[onclick*="rampWeekOpen"]');
    rampWeekOpen('Nico Hoerner', '2027-01-04');
    const m = document.getElementById('rampLogModal'); const mt = m.innerText.replace(/\s+/g, ' ');
    closeModal('rampLogModal');
    const items = inboxItems().filter(i => /^ramp\|/.test(i.id)).map(i => i.type + ':' + i.title + ' — ' + i.detail);
    enterApp('inbox'); switchTab('inbox', document.querySelector('.nav-btn[onclick*="\'inbox\'"]')); await new Promise(r => setTimeout(r, 500));
    const btns = document.querySelectorAll('#inbox-body button[onclick^="rampWeekOpen"]').length;
    return { w: { due: w.due, logged: w.logged, pain: w.pain, over: w.over, vol: Math.round(w.vol * 100), aS: w.aS, pS: w.pS }, rows, cellTitle: cell && cell.title, cellText: cell && cell.innerText, modalOpen: !!m, mt: mt.slice(0, 700), items, btns };
  });
  ok('week compare: 3 due, 3 logged, Tue pain + over', coach.w.due === 3 && coach.w.logged === 3 && coach.w.pain.join() === '2027-01-05' && coach.w.over.join() === '2027-01-05', coach.w);
  ok('annual plan has Done vs plan row', coach.rows.includes('Done vs plan') && !!coach.cellTitle, coach.rows);
  const run = await p.evaluate(async () => {
    enterApp('program'); switchTab('program', document.querySelector('.nav-btn[onclick*="\'program\'"]')); switchProgTab('annual', document.getElementById('ptab-annual'));
    await new Promise(r => setTimeout(r, 600));
    const sel = document.getElementById('annual-athlete'); sel.value = 'Nico Hoerner'; sel.dispatchEvent(new Event('change')); await new Promise(r => setTimeout(r, 500));
    const tr = [...document.querySelectorAll('#annual-grid tr.asp')].find(r => /Total running/.test(r.textContent));
    const td = tr && [...tr.querySelectorAll('td.c')].find(x => x.textContent);
    const ag = rampWeekAgg('Nico Hoerner')['2027-01-04'];
    return { row: !!tr, title: td && td.title, text: td && td.textContent, ramp: ag && ag.sprintYd };
  });
  ok('annual plan: total running includes the Baseball Ramp sprint yards', run.row && /Baseball Ramp \d+ yd/.test(run.title || ''), run);
  ok('cell tooltip has volumes', /3\/3 days logged/.test(coach.cellTitle || '') && /Swings 135 \/ 130/.test(coach.cellTitle || ''), coach.cellTitle);
  ok('modal day by day', /as planned/.test(coach.mt) && /arm\/shoulder/.test(coach.mt) && /Arm tight at the end/.test(coach.mt) && /94%/.test(coach.mt) && /upcoming/.test(coach.mt), coach.mt);
  ok('inbox: pain + above plan, with week button', coach.items.some(x => /^pain:🚩 Ramp — sore: arm/.test(x)) && coach.items.some(x => /^ramp:⚡ Ramp — above planned intensity.*swing 94% vs plan 65%/.test(x)) && coach.btns >= 2, { items: coach.items, btns: coach.btns });
  // Import: 'Spring (no lockout)' is the spring track, new athletes start on Lockout, peak swings come in
  const im = await p.evaluate(async () => {
    window.confirm = () => true;
    const plan = 'Date,Track,Position,Throwing,Hitting,Running,Week,Phase,Throws,Swings\n2027-02-15,Spring (no lockout),CF,Camp,Cage 50,x,7,Spring training,25,50\n2027-02-15,Lockout,CF,Own,Cage 40,x,7,Lockout,50,40\n';
    const ros = 'Athlete,Position,Position group,Long-toss cap (ft),Throws,Swings\nPete Crow-Armstrong,CF,CF,300,90,110\n';
    await rampImport([new File([plan], 'Daily Plan.csv'), new File([ros], 'Roster.csv')]);
    const a = rampData().athletes['Pete Crow-Armstrong'];
    return { track: a.track, peak: a.peakSwings, codes: rampData().plans.CF.map(d => d[1]).join(''), wk: rampWeekAgg('Pete Crow-Armstrong')['2027-02-15'].throws };
  });
  ok('import: spring and lockout days kept apart, lockout by default', im.track === 'L' && im.peak === 110 && im.codes === 'LS' && im.wk === 50, im);
  // Running weeks: a save made during page load would never reach the cloud, so it waits
  const rw = await p.evaluate(async () => {
    PROGRAM_ROWS.push({ id: 'rw', athlete: 'Pete Crow-Armstrong', name: 'Speed', log: {}, pb: { startDate: '2027-01-04', weekData: [{ days: [{ day: 'Mon', type: 'lift', blocks: [{ blockType: 'speed', exercises: [{ type: 'speed', name: '2pt Start (LSV)', cat: 'Acceleration', sets: '3', reps: '1', distance: '20yd', pct: '95%' }] }] }] }] } });
    _syncBooting = true; rampSyncRunWeeks(); const during = (rampData().athletes['Pete Crow-Armstrong'].runWeeks || []).length;
    _syncBooting = false; await new Promise(r => setTimeout(r, 5000));
    return { during, after: rampData().athletes['Pete Crow-Armstrong'].runWeeks };
  });
  const cloudRamp = JSON.parse(db.T.cubs_sc_data.find(r => r.key === 'cubs_sc_ramp_v1').value);
  ok('running weeks wait for page load, then reach the cloud', rw.during === 0 && (rw.after || []).join() === '2027-01-04' && ((cloudRamp.athletes['Pete Crow-Armstrong'] || {}).runWeeks || []).join() === '2027-01-04', { rw, cloud: cloudRamp.athletes });
  const chart = await p.evaluate(async () => { selectPlayer('Pete Crow-Armstrong'); enterApp('dashboard'); await new Promise(r => setTimeout(r, 1800)); return { card: !!document.querySelector('.rc-card svg'), page: /<table>/.test(rcPageHTML('Pete Crow-Armstrong')) && !/undefined|NaN/.test(rcPageHTML('Pete Crow-Armstrong')) }; });
  ok('ramp chart on Athlete Profile and one-pager', chart.card && chart.page, chart);
  ok('coach no errors', c.errors.length === e0, c.errors.slice(e0));
  console.log(JSON.stringify(R, null, 1));
  console.log(Object.values(R).every(v => v === 'PASS') ? 'ALL PASSED' : 'SOME FAILED');
  await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
