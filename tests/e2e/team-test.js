// Team view home, Daily Brief off-season, one-tap logging, block review.
// node tests/e2e/team-test.js [root] [port]
const L = require('./lib');
const wait = ms => new Promise(r => setTimeout(r, ms));
const root = process.argv[2] || L.ROOT, port = +(process.argv[3] || 8893);
const NOW = '2026-12-16T15:00:00';   // Wednesday
(async () => {
  const srv = await L.serve(root, port); const base = 'http://localhost:' + port;
  const db = L.makeDB({});
  const b = await L.launch();
  const clock = t => { const T = new Date(t).getTime(), _D = Date; let off = 0; class FD extends _D { constructor(...a) { if (!a.length) super(T + off); else super(...a); } static now() { return T + off; } } window.Date = FD; setInterval(() => { off += 50; }, 50); };
  const R = {}, ok = (k, cond, info) => { R[k] = cond ? 'PASS' : 'FAIL ' + JSON.stringify(info === undefined ? '' : info).slice(0, 400); };
  const c = await L.device(b, db, base); await c.ctx.addInitScript(clock, NOW); const p = c.page;
  p.on('dialog', d => d.accept());
  await L.boot(p, base, 3500);

  // A. Home is ☀️ Today; Team is one click away; Daily Brief hidden off-season
  ok('home = Today', await p.evaluate(() => currentPage === 'today' && document.getElementById('page-today').classList.contains('active') && /Today/.test((document.querySelector('.nav-btn.active') || {}).textContent)));
  await p.evaluate(() => enterApp('team')); await wait(400);
  const home = await p.evaluate(() => ({
    page: currentPage, teamShown: document.getElementById('page-team').classList.contains('active'),
    dashHidden: !document.getElementById('page-dashboard').classList.contains('active'),
    activeNav: (document.querySelector('.nav-btn.active') || {}).textContent, briefVisible: (() => { const b = document.querySelector('.nav-btn[onclick*="\'brief\'"]'); return b && getComputedStyle(b).display !== 'none'; })(),
    landing: !!document.getElementById('landing-screen'), rows: document.querySelectorAll('#page-team tbody tr').length, grp: !!document.querySelector('#page-team .tv-grp')
  }));
  ok('Team view one click away', home.page === 'team' && home.teamShown && home.dashHidden && /Team/.test(home.activeNav) && !home.landing && home.rows >= 2 && home.grp, home);
  // athletes with no program sit in one collapsed group at the bottom
  ok('no-program athletes grouped and collapsed', await p.evaluate(() => { const g = document.querySelector('#page-team .tv-grp'); const n0 = document.querySelectorAll('#page-team tr.tv-off').length; g.click(); const n1 = document.querySelectorAll('#page-team tr.tv-off').length; document.querySelector('#page-team .tv-grp').click(); return n0 === 0 && n1 > 0 && /Not on a program/.test(g.textContent); }));
  ok('Daily Brief hidden off-season', home.briefVisible === false, home);
  const redirect = await p.evaluate(() => { switchTab('brief', document.querySelector('.nav-btn[onclick*="\'brief\'"]')); return currentPage; });
  ok('Daily Brief link goes to Team off-season', redirect === 'team', redirect);

  // Push two programs: Nico (started Dec 14, 2 wk) with a speed drill + a main lift; Busch (Nov 30, 3 wk → ends Dec 20, no logs)
  const push = async (athlete, start, weeks, name) => p.evaluate(async ({ athlete, start, weeks, name }) => {
    enterApp('dashboard');
    const day = dn => ({ day: dn, type: dn[0] === 'S' ? 'off' : 'lift', label: dn, blocks: dn[0] === 'S' ? [] : [
      { blockType: 'speed', label: 'Speed', exercises: [{ type: 'speed', name: 'Dribbles (Ankle)', pair: 'A', sets: '2', reps: '1', distance: '10yd', pct: '70', rest: ':30' }] },
      { blockType: 'lift', label: 'Lift', exercises: [{ type: 'lift', name: 'Trap Bar Deadlift', pair: 'B', sets: '3', reps: '5', load: '75%' }, { type: 'lift', name: 'DB Bench Press', pair: 'B', sets: '3', reps: '8', load: '60 lbs' }] }] });
    PB_STATE = { athlete, phase: 'accumulation', weeks, progression: 'linear', activeWeek: 0, weekData: Array.from({ length: weeks }, (_, w) => ({ week: w + 1, label: 'W' + (w + 1), progMod: { sets: 1, reps: 1, load: 1 }, days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day) })) };
    document.getElementById('pb-program-name').value = name;
    pbAssignAndPush(); await new Promise(r => setTimeout(r, 400));
    if (document.querySelector('[onclick="pcSendAnyway()"]')) pcSendAnyway(); await new Promise(r => setTimeout(r, 300)); if (document.getElementById('pbu-loads')) pbuLoadsSend(); await new Promise(r => setTimeout(r, 200));
    const inp = document.getElementById('push-start-date'); inp.value = start; inp.dispatchEvent(new Event('change'));
    document.querySelectorAll('.push-ath').forEach(x => { if (x.checked !== (x.value === athlete)) x.click(); });
    document.getElementById('push-confirm').click(); await new Promise(r => setTimeout(r, 2000));
    const dn = document.getElementById('push-done-btn'); if (dn) dn.click();
  }, { athlete, start, weeks, name });
  await push('Nico Hoerner', '2026-12-14', 2, 'Team Test Nico');
  await push('Michael Busch', '2026-11-30', 3, 'Team Test Busch');
  const nicoRow = db.T.athlete_programs.find(r => r.athlete === 'Nico Hoerner'), buschRow = db.T.athlete_programs.find(r => r.athlete === 'Michael Busch');
  ok('programs pushed', !!nicoRow && !!buschRow, (db.T.athlete_programs || []).map(r => r.athlete));

  // C. Athlete page (Nico): one-tap logging
  const ath = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true });
  await ath.exposeFunction('__mockdb', s => db.run(s)); await ath.addInitScript(clock, NOW);
  await ath.route('**/*', r => { const u = r.request().url(); if (/supabase-js|@supabase/.test(u)) return r.fulfill({ path: __dirname + '/mock-supabase.js', contentType: 'application/javascript' }); if (/^https?:\/\/localhost/.test(u)) return r.continue(); return r.fulfill({ status: 204, body: '' }); });
  const errs = []; const ap = await ath.newPage(); ap.on('pageerror', e => errs.push(e.message)); ap.on('dialog', d => d.accept());
  await ap.goto(base + '/cubs-sc/program.html?id=' + encodeURIComponent(nicoRow.id)); await ap.waitForTimeout(3500);
  // Mon Dec 14: "Did it all as written"
  await ap.evaluate(() => { selWeek(0); selDay(0); });
  const ui = await ap.evaluate(() => ({ quick: !!document.querySelector('.quick-all'), blk: document.querySelectorAll('.blk-done').length, oneCheck: document.querySelectorAll('[id^="setall"]').length, setRows: document.querySelectorAll('.set').length }));
  ok('session shows quick + block buttons + one check for the drill', ui.quick && ui.blk === 2 && ui.oneCheck === 1, ui);
  await ap.evaluate(() => quickAll()); await wait(200);
  const sheet = await ap.evaluate(() => ({ open: document.getElementById('sheet').classList.contains('open'), rest: (document.getElementById('f-rest') || {}).checked }));
  ok('quick opens Finish with "mark the rest" ticked', sheet.open && sheet.rest === true, sheet);
  await ap.evaluate(() => { setRPE(6); document.getElementById('f-min').value = '50'; F.pain = false; saveFinish(); }); await wait(1200);
  let log = (db.T.athlete_programs.find(r => r.id === nicoRow.id) || {}).completion_log || {};
  if (typeof log === 'string') log = JSON.parse(log);
  const monSets = Object.keys(log).filter(k => /^0-0-\d+-\d+-\d+$/.test(k) && log[k].done);
  const tb = log['0-0-1-0-0'] || {};
  ok('all Mon sets logged at prescribed numbers', monSets.length === 2 + 3 + 3 && tb.actual_reps === '5' && log['day:0-0'] && log['day:0-0'].rpe === 6 && log['day:0-0'].min === 50, { n: monSets.length, tb, day: log['day:0-0'] });
  // Tue Dec 15: Block as written on the lift block, drill via one check
  await ap.evaluate(() => selDay(1));
  await ap.evaluate(() => { const b = document.querySelectorAll('.blk-done')[1]; b.click(); }); await wait(200);
  await ap.evaluate(() => { const c = document.querySelector('[id^="setall"] .chk'); c.click(); }); await wait(200);
  const tue = await ap.evaluate(() => ({ cnt: document.getElementById('count').textContent, blkAll: document.querySelectorAll('.blk-done.all').length, dr: !!document.querySelector('[id^="setall"].done') }));
  ok('block button + drill check log Tue', tue.cnt === '8/8 sets' && tue.blkAll === 2 && tue.dr, tue);
  await ap.evaluate(() => { openFinish(); setRPE(8); document.getElementById('f-min').value = '60'; F.pain = true; F.areas = ['Hamstring']; F.level = 3; saveFinish(); }); await wait(1500);
  ok('athlete page no errors', errs.length === 0, errs);
  // Preview (coach "Preview as athlete" / next-block peek): buttons show, taps never save
  const before = JSON.stringify((db.T.athlete_programs.find(r => r.id === nicoRow.id) || {}).completion_log || {});
  await ap.goto(base + '/cubs-sc/program.html?id=' + encodeURIComponent(nicoRow.id) + '&preview=1'); await ap.waitForTimeout(3000);
  await ap.evaluate(() => { selWeek(0); selDay(2); });
  const pv = await ap.evaluate(() => ({ preview: PREVIEW, quick: !!document.querySelector('.quick-all'), blk: document.querySelectorAll('.blk-done').length }));
  ok('preview shows Did it all + Block as written', pv.preview && pv.quick && pv.blk >= 1, pv);
  await ap.evaluate(() => { document.querySelector('.blk-done').click(); quickAll(); setRPE(7); document.getElementById('f-min').value = '40'; F.pain = false; saveFinish(); }); await wait(2000);
  const after = JSON.stringify((db.T.athlete_programs.find(r => r.id === nicoRow.id) || {}).completion_log || {});
  ok('preview taps never save', before === after);
  { let L0 = (db.T.athlete_programs.find(r => r.id === nicoRow.id) || {}).completion_log || {}; if (typeof L0 === 'string') L0 = JSON.parse(L0);
    ok('his link marks "opened" once a day (not from the coach preview)', Object.keys(L0).filter(k => /^open:2026-12-16$/.test(k)).length === 1 && L0['open:2026-12-16'].t > 0, Object.keys(L0).filter(k => /^open:/.test(k))); }

  // E. End-of-day auto-log: the nightly job wrote day:0-3 (auto, autoFill) after he checked one set Thu
  {
    const row = db.T.athlete_programs.find(r => r.id === nicoRow.id);
    let L = row.completion_log || {}; if (typeof L === 'string') L = JSON.parse(L);
    L['0-3-1-0-0'] = { done: true, t: new Date('2026-12-10T18:00:00').getTime(), weight: '225', actual_reps: '5' };
    L['day:0-3'] = { done: true, auto: true, autoFill: true, date: '2026-12-17', t: new Date('2026-12-17T18:00:00').getTime(), week: 1, day: 'Thu', dayLabel: 'Thu', rpe: null, min: null, pain: null, note: '' };
    row.completion_log = L;
  }
  await ap.goto(base + '/cubs-sc/program.html?id=' + encodeURIComponent(nicoRow.id)); await ap.waitForTimeout(3500);
  await ap.evaluate(() => { selWeek(0); selDay(3); });
  const au = await ap.evaluate(() => ({ banner: (document.querySelector('.done-banner') || {}).innerText || '', quick: !!document.querySelector('.quick-all'),
    sets: Object.keys(LOG).filter(k => /^0-3-\d+-\d+-\d+$/.test(k) && LOG[k].done).length, autoSets: Object.keys(LOG).filter(k => /^0-3-/.test(k) && LOG[k].auto).length,
    kept: LOG['0-3-1-0-0'].weight, fill: LOG['day:0-3'].autoFill }));
  ok('auto-logged day: banner + every set filled, his own set kept', /Logged as written at end of day/.test(au.banner) && !au.quick && au.sets === 8 && au.autoSets === 7 && au.kept === '225' && au.fill === false, au);
  await wait(2000);
  let L2 = (db.T.athlete_programs.find(r => r.id === nicoRow.id) || {}).completion_log || {}; if (typeof L2 === 'string') L2 = JSON.parse(L2);
  ok('auto-filled sets saved to the cloud', L2['day:0-3'] && L2['day:0-3'].autoFill === false && Object.keys(L2).filter(k => /^0-3-/.test(k) && L2[k].auto).length === 7, L2['day:0-3']);
  await ap.evaluate(() => { openFinish(); setRPE(5); document.getElementById('f-min').value = '45'; F.pain = false; saveFinish(); }); await wait(1500);
  let L3 = (db.T.athlete_programs.find(r => r.id === nicoRow.id) || {}).completion_log || {}; if (typeof L3 === 'string') L3 = JSON.parse(L3);
  ok('rating it later keeps the training day, drops auto', L3['day:0-3'].rpe === 5 && L3['day:0-3'].min === 45 && !L3['day:0-3'].auto && L3['day:0-3'].date === '2026-12-17', L3['day:0-3']);
  // tidy up so the block review below sees only Mon + Tue
  { const row = db.T.athlete_programs.find(r => r.id === nicoRow.id); const L = typeof row.completion_log === 'string' ? JSON.parse(row.completion_log) : row.completion_log; Object.keys(L).filter(k => /^0-3-|^day:0-3$/.test(k)).forEach(k => delete L[k]); row.completion_log = L; }

  // D. Team view picks it up; block review
  const e0 = c.errors.length;
  const tv = await p.evaluate(async () => {
    await loadProgramRows(); enterApp('team'); await new Promise(r => setTimeout(r, 300));
    const row = n => { const tr = [...document.querySelectorAll('#page-team tbody tr')].find(t => t.textContent.indexOf(n) >= 0); return tr ? tr.innerText.replace(/\s+/g, ' ') : null; };
    const chips = [...document.querySelectorAll('#page-team button[onclick^="tvSetFilter"]')].map(b => b.innerText.replace(/\s+/g, ' '));
    return { nico: row('Nico Hoerner'), busch: row('Michael Busch'), chips, nudge: !!document.querySelector('#page-team button[onclick*="tvNudge(\'Michael Busch\')"]'), next: !!document.querySelector('#page-team button[onclick*="ofNextBlock(\'Michael Busch\')"]') };
  });
  ok('Team row: Nico 2/5 this week, pain shown, load', /2\/5/.test(tv.nico || '') && /Hamstring/.test(tv.nico || '') && /780/.test(tv.nico || ''), tv.nico);
  ok('Team row: Busch not logging + block ending + Nudge', /never/.test(tv.busch || '') && /ends Dec 18/.test(tv.busch || '') && tv.next && tv.nudge, tv.busch);
  ok('summary chips count', tv.chips.some(x => /^1 Pain/.test(x)) && tv.chips.some(x => /^1 Block ending/.test(x)) && tv.chips.some(x => /^[1-9]\d* Never logged/.test(x)), tv.chips);
  ok('pain tile shows how many are logging', tv.chips.some(x => /^1 Pain · 14 days 1 of \d+ logging/.test(x)), tv.chips);
  // Review fixes: tiers, finished-session logging, load % guard, program names, own-trainer status
  const rv = await p.evaluate(async () => {
    const nico = tvRow('Nico Hoerner'), busch = tvRow('Michael Busch');
    const nameCell = [...document.querySelectorAll('#page-team tbody tr')].find(t => t.textContent.indexOf('Nico Hoerner') >= 0).children[1].innerText;
    // A set checked on his link without Finish: shows as started, not as a log
    const row = PROGRAM_ROWS.find(r => r.athlete === 'Michael Busch'); row.log = row.log || {}; row.log['2-2-1-0-0'] = { done: true, t: Date.now() };
    const b2 = tvRow('Michael Busch'); delete row.log['2-2-1-0-0'];
    // sets the end-of-day auto-log filled (auto:true) or sets he un-checked aren't "started"
    row.log['2-2-1-0-1'] = { done: true, auto: true, t: Date.now() }; row.log['2-2-1-0-2'] = { done: false, t: Date.now() };
    const b3 = tvRow('Michael Busch'); delete row.log['2-2-1-0-1']; delete row.log['2-2-1-0-2'];
    const noProg = tvRoster().find(n => !ofStats(n) && tvGroupOf(n) !== 'client');
    const before = tvRows().filter(r => !r.st && !r.external).length;
    tvSetExternal(noProg, true); const ext = tvRow(noProg); const after = tvRows().filter(r => !r.st && !r.external).length;
    const extChip = ((document.querySelector('#page-team .tv-grp') || {}).innerText || '').replace(/\s+/g, ' ');
    tvSetExternal(noProg, false);
    return { nicoLvl: nico.lvl, nicoChg: nico.loadChg, buschLvl: busch.lvl, buschNever: busch.never, buschLog: busch.notLogging, b2: { inProg: b2.inProgress, fin: b2.fin.n, never: b2.never },
      nameCell, extOk: ext.external && after === before - 1, extChip, sync: typeof syncUnsyncedKeys === 'function', autoNotStarted: !b3.inProgress };
  });
  ok('tiers: pain = red, never logged = amber (not "stopped logging")', rv.nicoLvl === 'red' && rv.buschLvl === 'amber' && rv.buschNever && !rv.buschLog, rv);
  ok('load % hidden with < 2 logs in either week', rv.nicoChg === null, rv);
  ok('a checked set without Finish = "started, not finished", not a log', rv.b2.inProg && rv.b2.fin === 0 && rv.b2.never, rv.b2);
  ok('auto-filled or un-checked sets are not "started, not finished"', rv.autoNotStarted, rv);
  // Dec 16 review: pain handled → not red; Sent to AT; opened today; missed sessions summarised per week; no 1RM items from sessions done as written
  const rv2 = await p.evaluate(async () => {
    const before = tvRow('Nico Hoerner'), item = inboxItems().find(i => i.type === 'pain' && i.athlete === 'Nico Hoerner');
    try { navigator.clipboard.writeText = async () => {}; } catch (e) {}
    await phSend(item.id);
    const after = tvRow('Nico Hoerner');
    const busch = inboxItems().filter(i => i.athlete === 'Michael Busch' && i.type === 'missed');
    const nicoStr = inboxItems().filter(i => i.athlete === 'Nico Hoerner' && i.type === 'strength');
    renderTeamView(); const cell = [...document.querySelectorAll('#page-team tbody tr')].find(t => t.textContent.indexOf('Nico Hoerner') >= 0).innerText;
    return { before: before.lvl, after: after.lvl, why: after.why.join(' | '), handoff: !!phStore()[item.id], done: !!INBOX_DONE[item.id], btn: phButton(item),
      buschMissed: busch.map(i => i.title), nicoStr: nicoStr.map(i => i.title), opened: /today/.test(cell) && /opened his program link/.test(document.querySelector('#page-team tbody').innerHTML), cell: cell.slice(0, 300) };
  });
  ok('pain: red until handled → 🩺 Sent to AT marks it handled, AT notified shown', rv2.before === 'red' && rv2.after !== 'red' && /AT notified/.test(rv2.why) && rv2.handoff && rv2.done && /AT notified/.test(rv2.btn), rv2);
  ok('Team shows 👀 opened today', rv2.opened, rv2.cell);
  ok('missed sessions: one item per program week, not per session', rv2.buschMissed.length >= 1 && rv2.buschMissed.every(t => /^⏸ Missed \d+ sessions? — Week \d$/.test(t)) && rv2.buschMissed.length <= 3, rv2.buschMissed);
  ok('no 1RM suggestions from sessions done as written', rv2.nicoStr.length === 0, rv2.nicoStr);
  ok('program name drops the athlete\'s own name', /^Team Test\b/.test(rv.nameCell) && !/Nico/.test(rv.nameCell), rv.nameCell);
  ok('own trainer: out of "No program", counted on the group', rv.extOk && /1 with own trainer/.test(rv.extChip || ''), rv);
  const filt = await p.evaluate(() => { tvSetFilter('pain'); const n = document.querySelectorAll('#page-team tbody tr').length; tvSetFilter('pain'); return n; });
  ok('filter chip narrows the table', filt === 1, filt);
  const nudge = await p.evaluate(async () => { tvNudge('Michael Busch'); await new Promise(r => setTimeout(r, 200)); const m = document.querySelector('.ll-share'); const t = m ? m.innerText : ''; const msg = (document.getElementById('ll-msg') || {}).value || ''; if (m) m.remove(); return { t: t.slice(0, 60), msg }; });
  ok('Nudge opens a text with his link', /Nudge Michael/.test(nudge.t) && /here's your program link/.test(nudge.msg) && /program\.html\?a=/.test(nudge.msg), nudge);
  const br = await p.evaluate(async rid => {
    brOpen(rid); await new Promise(r => setTimeout(r, 600));
    const m = document.getElementById('blockReviewModal'); const t1 = m.innerText.replace(/\s+/g, ' ');
    const chipsOn = [...m.querySelectorAll('button[onclick^="brToggle"]')].map(b => b.textContent);
    brToggle(rid, 'jump'); await new Promise(r => setTimeout(r, 100));
    const saved = JSON.parse(localStorage.getItem('cubs_sc_block_review_v1') || '{}')[rid];
    const txt = brSummaryText(brData(PROGRAM_ROWS.find(r => String(r.id) === String(rid))), saved);
    closeModal('blockReviewModal');
    return { t1: t1.slice(0, 3000), chipsOn, saved, txt };
  }, String(nicoRow.id));
  ok('block review: completion', /100%/.test(br.t1) && /2\/2/.test(br.t1) && /1 pain reports|pain reports/.test(br.t1) && /avg RPE 7\.0/.test(br.t1), br.t1);
  ok('block review: strength from logged sets', /DB Bench Press 2 76 Wk 1 Mon 76 Wk 1 Tue 0\.0%/.test(br.t1), br.t1);
  ok('block review: metric choice saved per block', br.saved && br.saved.metrics && br.saved.metrics.jump === 1 && br.chipsOn.some(x => /Completion/.test(x)), br);
  ok('block review: copy summary text', /Nico Hoerner — Team Test Nico/.test(br.txt) && /Completion: 2\/2/.test(br.txt) && /Jump \(CMJ\): no start\/end tests/.test(br.txt), br.txt);
  const inbox = await p.evaluate(async () => { enterApp('inbox'); switchTab('inbox', document.querySelector('.nav-btn[onclick*="\'inbox\'"]')); await new Promise(r => setTimeout(r, 600)); return document.querySelectorAll('#inbox-body button[onclick^="brOpen"]').length; });
  ok('Inbox block-ending item has Review', inbox >= 1, inbox);

  // G. In-season: Daily Brief back, ACWR column
  const ins = await p.evaluate(async () => {
    toggleSeasonMode(); enterApp('team'); await new Promise(r => setTimeout(r, 300));
    const b = document.querySelector('.nav-btn[onclick*="\'brief\'"]'); const vis = b && getComputedStyle(b).display !== 'none';
    const hasAcwr = [...document.querySelectorAll('#page-team th')].some(t => /ACWR/.test(t.textContent));
    switchTab('brief', b); const pg = currentPage;
    toggleSeasonMode(); const back = currentPage;
    return { vis, hasAcwr, pg, back };
  });
  ok('in-season: Daily Brief + ACWR column; back off-season leaves Brief', ins.vis && ins.hasAcwr && ins.pg === 'brief' && ins.back === 'team', ins);
  // Old landing callers still work
  const logo = await p.evaluate(() => { showLandingScreen(); return currentPage; });
  ok('logo / showLandingScreen → Today', logo === 'today', logo);
  ok('coach no errors', c.errors.length === e0, c.errors.slice(e0));
  console.log(JSON.stringify(R, null, 1));
  console.log(Object.values(R).every(v => v === 'PASS') ? 'ALL PASSED' : 'SOME FAILED');
  await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
