// Plan sub tabs, Spring Readiness, off-season alarms, Inbox toolbar, metric labels
// node tests/e2e/spring-plan-test.js [root] [port]
const L = require('./lib');
const wait = ms => new Promise(r => setTimeout(r, ms));
const root = process.argv[2] || L.ROOT, port = +(process.argv[3] || 8894);
const NOW = '2026-12-16T15:00:00';
(async () => {
  const srv = await L.serve(root, port); const base = 'http://localhost:' + port;
  const db = L.makeDB({}); const b = await L.launch();
  const clock = t => { const T = new Date(t).getTime(), _D = Date; class FD extends _D { constructor(...a) { if (!a.length) super(T); else super(...a); } static now() { return T; } } window.Date = FD; };
  const R = {}, ok = (k, c, info) => { R[k] = c ? 'PASS' : 'FAIL ' + JSON.stringify(info === undefined ? '' : info).slice(0, 500); };
  const c = await L.device(b, db, base); await c.ctx.addInitScript(clock, NOW); const p = c.page;
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.dismiss());
  await p.setViewportSize({ width: 1400, height: 900 });
  await L.boot(p, base, 3500);
  const shot = n => L.shot(p, 'spring-plan', n);

  // ── Plan sub tabs
  const nav = await p.evaluate(() => [...document.querySelectorAll('.sidebar-nav .nav-btn, .nav-btn')].filter(b => b.offsetParent).map(b => b.textContent.trim()));
  ok('one Plan button, no separate plan pages', nav.indexOf('Plan') >= 0 && !nav.some(t => /^(Calendar|Program Builder|My Programs|Plan Timeline)$/.test(t)), nav);
  ok('Spring Readiness in nav', nav.indexOf('Spring Readiness') >= 0, nav);
  const visit = async sub => { await p.evaluate(s => planOpen(s), sub); await wait(500); return p.evaluate(() => ({
    page: currentPage, tabs: [...document.querySelectorAll('#plan-subtabs button')].map(b => b.textContent + (b.classList.contains('on') ? '*' : '')),
    bar: getComputedStyle(document.getElementById('plan-subtabs')).display, active: (document.querySelector('.nav-btn.active') || {}).id,
    shown: ['program', 'programs', 'calendar', 'timeline'].filter(x => { const e = document.getElementById('page-' + x); return e && e.classList.contains('active'); })
  })); };
  const v1 = await visit('program');
  ok('Program Builder sub tab', v1.page === 'program' && v1.bar === 'flex' && v1.tabs.join() === 'Program Builder*,My Programs,Team Week,Calendar,Timeline,Annual Plan,1RM,Exercises,RTP,Workload' && v1.active === 'nav-plan' && v1.shown.join() === 'program', v1);
  const v2 = await visit('calendar'); ok('Calendar sub tab', v2.page === 'calendar' && v2.shown.join() === 'calendar' && v2.tabs[3] === 'Calendar*', v2);
  const v3 = await visit('timeline'); ok('Plan Timeline sub tab', v3.page === 'timeline' && v3.shown.join() === 'timeline' && v3.tabs[4] === 'Timeline*' && v3.bar === 'flex', v3);
  await shot('timeline');
  const v4 = await visit('programs'); ok('My Programs sub tab', v4.page === 'programs' && v4.shown.join() === 'programs', v4);
  await p.evaluate(() => switchTab('team', document.querySelector('.nav-btn[onclick*="\'team\'"]'))); await wait(200);
  const back = await p.evaluate(() => { document.getElementById('nav-plan').click(); return { page: currentPage, bar: getComputedStyle(document.getElementById('plan-subtabs')).display }; });
  ok('Plan button reopens the last sub tab', back.page === 'programs' && back.bar === 'flex', back);
  await p.evaluate(() => switchTab('team', document.querySelector('.nav-btn[onclick*="\'team\'"]')));
  ok('sub tabs hidden elsewhere', await p.evaluate(() => getComputedStyle(document.getElementById('plan-subtabs')).display === 'none'));
  // old callers: switchTab('program', <no button>) and enterApp('calendar')
  const old = await p.evaluate(() => { switchTab('program', undefined); const a = currentPage, n = document.querySelector('.nav-btn.active').id; enterApp('calendar'); return { a, n, b: currentPage }; });
  ok('old callers still land in Plan', old.a === 'program' && old.n === 'nav-plan' && old.b === 'calendar', old);

  // ── Inbox: toolbar, no roster table
  await p.evaluate(() => enterApp('inbox')); await wait(800);
  const ib = await p.evaluate(() => ({ roster: /Roster this week/.test(document.getElementById('page-inbox').innerText), assign: !!document.querySelector('#of-board [onclick="ofBulkAssign()"]'), pct: !!document.querySelector('#of-board select') }));
  ok('Inbox: no roster table, toolbar kept', !ib.roster && ib.assign && ib.pct, ib);

  // ── Off-season alarms
  const fl = await p.evaluate(() => {
    const n = Object.keys(PLAYERS).find(x => (heRunsData[x] || []).length);
    const off = computePlayerFlags(n).map(f => f.type);
    localStorage.setItem(SEASON_KEY, 'in'); const on = computePlayerFlags(n).map(f => f.type); const lblIn = acwrLabel(0.07);
    localStorage.setItem(SEASON_KEY, 'off'); const lblOff = acwrLabel(0.07);
    return { n, off, on, lblIn, lblOff };
  });
  ok('off-season drops in-season flags', !fl.off.some(t => ['no_runs', 'speed', 'spike', 'exit_velo', 'bat_speed', 'speed_trend'].indexOf(t) >= 0) && fl.on.length >= fl.off.length, fl);
  ok('ACWR label', fl.lblIn === 'DELOAD / REST' && /OFF-SEASON/.test(fl.lblOff), fl);
  await p.evaluate(() => { enterApp('dashboard'); switchDashTab('overview', document.querySelector('#dashTabs .tab-btn[onclick*="\'overview\'"]')); }); await wait(800);
  const ban = await p.evaluate(() => { const e = document.querySelector('#dash-overview .off-season-only'); return { vis: e && getComputedStyle(e).display !== 'none', zone: document.getElementById('acwrZone').textContent, col: getComputedStyle(document.getElementById('acwrNum')).color }; });
  ok('off-season banner + neutral ACWR', ban.vis && /OFF-SEASON/.test(ban.zone), ban);
  await shot('insea-off');

  // ── Spring Readiness with known data: Nico published targets + jumps
  const sr = await p.evaluate(async () => {
    const n = 'Nico Hoerner';
    JP.data = JP.data || { players: {} }; JP.data.players = JP.data.players || {};
    JP.data.players[n] = [
      { d: '2026-06-01', t: 'CMJ', v: { jh: 50, ppbm: 60, rsi: 0.7, bw: 205 } },
      { d: '2026-10-20', t: 'CMJ', v: { jh: 53, ppbm: 70, rsi: 0.7, bw: 201 } },
      { d: '2026-12-01', t: 'CMJ', v: { jh: 55, ppbm: 68, rsi: 0.72, bw: 203 } }];
    const st = yrStore(); st[n] = st[n] || {}; st[n]['2026'] = { pub: { text: '', targets: [
      { goal: 'CMJ jump height', target: '≥ 53.4 cm', by: 'Spring Training testing' },     // avg 54.0 → met
      { goal: 'Peak power / BM', target: '≥ 70.5 W/kg', by: 'Spring Training testing' },    // avg 69.0 → close (1.5 ≤ 2)
      { goal: 'RSI-modified', target: '≥ 0.82 m/s', by: 'Spring Training testing' },        // avg 0.71 → behind
      { goal: 'Body weight', target: '≈ 202 (±2) lb', by: 'Spring Training report' },        // latest 203 → met
      { goal: 'Sprint speed', target: '≥ 28.8 ft/s', by: 'next season (in-season check)' }   // not scored
    ] } }; localStorage.setItem(YR_KEY, JSON.stringify(st));
    SR.fetched = true; enterApp('spring'); await new Promise(r => setTimeout(r, 300));
    const T = srTargets(n);
    return { page: currentPage, st: T.list.map(x => x.goal + ':' + x.status), player: srPlayerStatus(T), rows: document.querySelectorAll('#page-spring tr[onclick]').length,
      first: (document.querySelector('#page-spring tr[onclick] b') || {}).textContent, tiles: document.getElementById('page-spring').innerText.match(/Ready|On track|Behind|Needs test/g) };
  });
  ok('target scoring', sr.st.join('|') === 'CMJ jump height:met|Peak power / BM:close|RSI-modified:behind|Body weight:met|Sprint speed:season', sr.st);
  ok('player status = Behind', sr.player.k === 'behind', sr.player);
  ok('board lists the roster, Behind first', sr.page === 'spring' && sr.rows > 5 && sr.first === 'Nico Hoerner', sr);
  await p.evaluate(() => srToggle('Nico Hoerner')); await wait(200);
  const det = await p.evaluate(() => document.getElementById('page-spring').innerText);
  ok('detail rows', /off-season avg/i.test(det) && /54\.0/.test(det) && /Dec 1/.test(det) && /0\.11 m\/s to go/.test(det) && /In-season check/.test(det), det.slice(det.indexOf('GOAL'), det.indexOf('GOAL') + 700));
  await shot('spring');
  // Athlete page KPIs agree with Spring Readiness: goal "Now" = off-season avg; body weight = latest, dated
  const ap = await p.evaluate(() => { const P = apProfile('Nico Hoerner'); return { goals: P.goals.map(g => g.goal + '=' + (g.now || g.status || '')), bw: P.kpis.find(q => q.k === 'bw') }; });
  ok('phone goals: Now = Spring Readiness value', ap.goals.includes('CMJ jump height=54.0 cm') && ap.goals.includes('Peak power / BM=69.0 W/kg') && ap.goals.includes('Body weight=203 lb'), ap.goals);
  ok('phone body weight = latest weigh-in, dated', ap.bw && ap.bw.v === 203 && /Weighed Dec 1/.test(ap.bw.ctx), ap.bw);
  // Data Check: 10%+ weight change within 90 days flags the test (wrong athlete on the plate?)
  const dc = await p.evaluate(async () => {
    const n = 'Pedro Ramirez'; JP.data.players[n] = [{ d: '2026-09-18', t: 'CMJ', v: { jh: 40, ppbm: 60, bw: 196 } }, { d: '2026-11-10', t: 'CMJ', v: { jh: 39, ppbm: 59, bw: 158 } }];
    if (!PLAYERS[n]) return 'not on test roster';
    await dcRun(); const txt = JSON.stringify(DC.last); return /2026-11-10: body weight 196 → 158 lb in 53 days/.test(txt) || txt.slice(0, 300);
  });
  ok('Data Check flags a 10%+ weight change within 90 days', dc === true, dc);
  ok('Pedro Ramirez Nov 10 test dropped everywhere (wrong athlete)', await p.evaluate(() => { const D = dfFixVald({ players: { 'Pedro Ramirez': [{ d: '2026-09-18', t: 'CMJ', v: { jh: 40 } }, { d: '2026-11-10', t: 'CMJ', v: { jh: 30 } }, { d: '2026-11-10', t: 'ABCMJ', v: { jh: 33 } }] } }); return D.players['Pedro Ramirez'].length === 1 && D.players['Pedro Ramirez'][0].d === '2026-09-18'; }));
  const dt = await p.evaluate(() => { srSetDate('pc', '2027-02-11'); return { d: srDates(), txt: /57 days/.test(document.getElementById('page-spring').innerText) }; });
  ok('report date edits + countdown', dt.d.pc === '2027-02-11' && dt.d.est === false && dt.txt, dt);
  // suggested targets when none published (needs VA/JP only for suggestion; at least renders)
  ok('player without targets renders', await p.evaluate(() => { const n = Object.keys(PLAYERS).find(x => isTeamAthlete(x) && x !== 'Nico Hoerner'); const r = srRow(n); return !!r.S.txt; }));
  // year in review label
  const yr = await p.evaluate(() => { const B = yrBuild('Nico Hoerner'); const r = B.sections.flatMap(s => s.rows).find(x => /Jump height/.test(x.label)); return r && (r.label + ' | ' + r.src); });
  ok('YIR says season avg + latest best', /season avg/.test(yr) && /latest test 55\.0 \(Dec 1, 2026\)/.test(yr), yr);
  await p.evaluate(() => enterApp('team')); await wait(300);
  ok('Team column says CMJ vs norm', await p.evaluate(() => [...document.querySelectorAll('#page-team th')].some(th => /^CMJ/.test(th.textContent.trim()) && /90-day norm/.test((th.querySelector('.ap-info') || {}).title || ''))));

  ok('no page errors', !errs.length, errs);
  console.log(JSON.stringify(R, null, 1));
  console.log(Object.values(R).every(v => v === 'PASS') ? 'ALL PASSED' : 'FAILED');
  await b.close(); srv.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
