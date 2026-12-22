// AMS polish (Dec 22): compact Team table that fits, icons for emoji, "is it real?" labels,
// Ctrl+K quick find, one athlete context, calmer sync indicator, one-tap RPE on his link.
// node tests/e2e/ams-polish-test.js [root] [port]
const L = require('./lib');
const wait = ms => new Promise(r => setTimeout(r, ms));
const root = process.argv[2] || L.ROOT, port = +(process.argv[3] || 8899);
const NOW = '2026-12-16T15:00:00';   // Wednesday
(async () => {
  const srv = await L.serve(root, port); const base = 'http://localhost:' + port;
  const db = L.makeDB({});
  const b = await L.launch();
  const clock = t => { const T = new Date(t).getTime(), _D = Date; let off = 0; class FD extends _D { constructor(...a) { if (!a.length) super(T + off); else super(...a); } static now() { return T + off; } } window.Date = FD; setInterval(() => { off += 50; }, 50); };
  const R = {}, ok = (k, cond, info) => { R[k] = cond ? 'PASS' : 'FAIL ' + JSON.stringify(info === undefined ? '' : info).slice(0, 500); };
  const c = await L.device(b, db, base); await c.ctx.addInitScript(clock, NOW); const p = c.page;
  await p.setViewportSize({ width: 1126, height: 763 });
  await L.boot(p, base, 3500);
  // Push two programs (same flow as team-test)
  const push = async (athlete, start, weeks, name) => p.evaluate(async ({ athlete, start, weeks, name }) => {
    enterApp('dashboard');
    const day = dn => ({ day: dn, type: dn[0] === 'S' ? 'off' : 'lift', label: dn, blocks: dn[0] === 'S' ? [] : [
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
  await push('Nico Hoerner', '2026-12-07', 3, 'Today Test Nico');
  await push('Michael Busch', '2026-11-30', 3, 'Today Test Busch');
  const nico = db.T.athlete_programs.find(r => r.athlete === 'Nico Hoerner'), busch = db.T.athlete_programs.find(r => r.athlete === 'Michael Busch');

  ok('programs pushed', !!db.T.athlete_programs.find(r => r.athlete === 'Michael Busch'));


  // 1. Team table fits a laptop screen, one line of actions, sticky names
  const tv = await p.evaluate(async () => {
    await loadProgramRows(); enterApp('team'); await new Promise(r => setTimeout(r, 500));
    const card = document.querySelector('#page-team .tv-card'), name = document.querySelector('#page-team td.tv-name');
    return { fit: card.scrollWidth <= card.clientWidth + 1, sw: card.scrollWidth, cw: card.clientWidth, sticky: getComputedStyle(name).position,
      tiles: [...document.querySelectorAll('#page-team .tv-tile')].map(x => x.innerText.replace(/\s+/g, ' ')), grp: !!document.querySelector('#page-team .tv-grp'),
      emoji: /[📲🚩👀⏭📊]/u.test(document.getElementById('page-team').textContent), icons: document.querySelectorAll('#page-team .mw-i').length,
      page: document.body.getAttribute('data-page'), athCard: getComputedStyle(document.getElementById('playerList')).display };
  });
  ok('Team table fits 1126 px wide (no sideways scroll)', tv.fit, tv);
  ok('athlete names stay put when scrolling sideways', tv.sticky === 'sticky', tv.sticky);
  ok('tiles: only things to act on (no jump / no-program tiles off-season)', tv.tiles.length === 4 && !tv.tiles.some(x => /jump|No program/i.test(x)), tv.tiles);
  ok('icons, not emoji, on the Team page', !tv.emoji && tv.icons > 3, tv);
  ok('one athlete context: athlete card hidden on Team', tv.page === 'team' && tv.athCard === 'none', tv);
  await L.shot(p, 'ams-polish', '01-team');
  const prof = await p.evaluate(() => { tvOpen('Michael Busch'); return { page: document.body.getAttribute('data-page'), athCard: getComputedStyle(document.getElementById('playerList')).display }; });
  ok('athlete card shows on the Athlete Profile', prof.page === 'dashboard' && prof.athCard !== 'none', prof);

  // 2. "Is it real?" — one label everywhere
  const v = await p.evaluate(() => ({ up: sciVerdictHTML(6, 3, { unit: '%' }), flat: sciVerdictHTML(-1.2, 3, { unit: '%' }), down: sciVerdictHTML(-0.4, 0.2, { lower: false, dec: 1 }),
    lowerGood: sciVerdictHTML(-0.1, 0.05, { lower: true, dec: 2 }), na: sciVerdictHTML(2, null, {}) }));
  ok('real gain / within noise / real drop labels', /ap-v-up/.test(v.up) && /real gain/.test(v.up) && /ap-v-flat/.test(v.flat) && /within noise/.test(v.flat) && /ap-v-down/.test(v.down) && /real drop/.test(v.down), v);
  ok('lower-is-better: a drop is a real gain', /ap-v-up/.test(v.lowerGood) && /real gain/.test(v.lowerGood), v.lowerGood);
  ok('no band → not judged', /ap-v-na/.test(v.na), v.na);
  const yr = await p.evaluate(() => {
    const r = { label: 'x', dec: 1, unit: 'ft/s', swc: 0.25, cells: { 2024: { v: 28.4 }, 2025: { v: 28.6 }, 2026: { v: 28.3 } } };
    const big = Object.assign({}, r, { cells: { 2024: { v: 28.4 }, 2026: { v: 27.6 } } });
    return { small: yrChange(r, ['2024', '2025', '2026']), big: yrChange(big, ['2024', '2025', '2026']), swc: yrSwc(function (n) { return { 'Nico Hoerner': 28, 'Michael Busch': 27, 'Pete Crow-Armstrong': 30, 'Dansby Swanson': 27.5 }[n]; }, ['2026']) };
  });
  ok('Year in Review: change judged against the smallest worthwhile change', /ap-v-flat/.test(yr.small) && /noise/.test(yr.small) && /ap-v-down/.test(yr.big) && /real/.test(yr.big), yr);
  ok('smallest worthwhile change = 0.2 × roster SD', yr.swc == null || (yr.swc > 0.2 && yr.swc < 0.4), yr.swc);

  // 3. Ctrl+K quick find
  await p.evaluate(() => enterApp('today')); await wait(200);
  await p.keyboard.press('Control+k'); await wait(200);
  const k1 = await p.evaluate(() => ({ open: !!document.getElementById('ap-k'), focus: document.activeElement && document.activeElement.id, items: document.querySelectorAll('#ap-k .ap-k-it').length }));
  ok('Ctrl+K opens quick find with focus in the box', k1.open && k1.focus === 'ap-k-q' && k1.items > 5, k1);
  await p.keyboard.type('busch'); await wait(150);
  const k2 = await p.evaluate(() => [...document.querySelectorAll('#ap-k .ap-k-it')].map(x => x.innerText.replace(/\s+/g, ' ')).slice(0, 3));
  ok('typing finds the athlete first', /^Michael Busch/.test(k2[0] || ''), k2);
  await L.shot(p, 'ams-polish', '02-quickfind');
  await p.keyboard.press('Enter'); await wait(400);
  const k3 = await p.evaluate(() => ({ open: !!document.getElementById('ap-k'), page: currentPage, who: typeof currentPlayer !== 'undefined' ? currentPlayer : (document.getElementById('topbarPlayer') || {}).textContent }));
  ok('Enter opens his profile and closes quick find', !k3.open && k3.page === 'dashboard' && /Busch/.test(k3.who || ''), k3);
  await p.keyboard.press('Control+k'); await p.keyboard.type('team'); await p.keyboard.press('Enter'); await wait(300);
  ok('pages are in quick find too', await p.evaluate(() => currentPage === 'team'));
  await p.keyboard.press('Control+k'); await wait(100); await p.keyboard.press('Escape');
  ok('Esc closes it', await p.evaluate(() => !document.getElementById('ap-k')));

  // 4. Sync indicator: a change from just now is "saving", only a stuck one warns
  const sy = await p.evaluate(() => {
    const m = syncMetaRead(); const k = 'cubs_sc_test_sync_v1'; localStorage.setItem(k, '1');
    m.modified[k] = Date.now(); m.pushed[k] = 0; localStorage.setItem(SYNC_META_KEY, JSON.stringify(m)); updateSyncIndicator();
    const now = document.getElementById('syncIndicator').textContent;
    const m2 = syncMetaRead(); m2.modified[k] = Date.now() - 5 * 60000; localStorage.setItem(SYNC_META_KEY, JSON.stringify(m2)); updateSyncIndicator();
    const old = document.getElementById('syncIndicator').textContent;
    localStorage.removeItem(k); updateSyncIndicator();
    return { now, old };
  });
  ok('sync: fresh change = "Saving to cloud…", stuck one = warning', /Saving to cloud/.test(sy.now) && /unsynced change/.test(sy.old), sy);

  // 5. Builder: Check / Save / Send groups
  const pb = await p.evaluate(() => { planOpen('program'); return { grp: [...document.querySelectorAll('.ap-grp-l')].map(x => x.textContent.trim()), send: !!document.querySelector('button.ap-send'), check: !!document.getElementById('pc-btn') }; });
  ok('builder panel grouped Check / Save / Send', pb.grp.join('|').replace(/\s*i$/gm, '').indexOf('Check') === 0 && pb.send && pb.check, pb);

  // 6. His link: one-tap RPE for a session the end-of-day auto-log filled in
  { const row = db.T.athlete_programs.find(r => r.id === busch.id); let L0 = row.completion_log || {}; if (typeof L0 === 'string') L0 = JSON.parse(L0);
    L0['day:2-0'] = { done: true, auto: true, date: '2026-12-14', t: new Date('2026-12-14T18:00:00').getTime(), week: 3, day: 'Mon' };
    L0['day:1-0'] = { done: true, date: '2026-12-07', t: new Date('2026-12-07T18:00:00').getTime(), rpe: 6, min: 70, week: 2, day: 'Mon' };
    row.completion_log = L0; }
  // B. His link: ✉️ Message coach (and the coach preview never sends)
  const ath = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true });
  await ath.exposeFunction('__mockdb', s => db.run(s)); await ath.addInitScript(clock, NOW);
  await ath.route('**/*', r => { const u = r.request().url(); if (/supabase-js|@supabase/.test(u)) return r.fulfill({ path: __dirname + '/mock-supabase.js', contentType: 'application/javascript' }); if (/^https?:\/\/localhost/.test(u)) return r.continue(); return r.fulfill({ status: 204, body: '' }); });

  const errs = []; const ap = await ath.newPage(); ap.on('pageerror', e => errs.push(e.message)); ap.on('dialog', d => d.accept());
  await ap.goto(base + '/cubs-sc/program.html?id=' + encodeURIComponent(busch.id)); await ap.waitForTimeout(3000);
  await ap.evaluate(() => { if (window.dpClose) dpClose(); });
  const ask = await ap.evaluate(() => { const a = document.querySelector('.rpe-ask'); return a ? a.innerText.replace(/\s+/g, ' ') : null; });
  ok('his link asks how hard Monday was, one tap', !!ask && /Monday/.test(ask) && /about 70 min/.test(ask), ask);
  await L.shot(ap, 'ams-polish', '03-rpe-ask');
  await ap.evaluate(() => { const b = [...document.querySelectorAll('.rpe-ask button')].find(x => x.textContent === '7'); b.click(); }); await wait(1500);
  const after = (() => { const r = db.T.athlete_programs.find(x => x.id === busch.id); let l = r.completion_log; l = typeof l === 'string' ? JSON.parse(l) : l; return l['day:2-0']; })();
  ok('one tap saves RPE × his usual minutes (and keeps the day he trained)', after && after.rpe === 7 && after.min === 70 && after.date === '2026-12-14', after);
  ok('card goes away once rated', await ap.evaluate(() => !document.querySelector('.rpe-ask')));
  await ap.goto(base + '/cubs-sc/program.html?id=' + encodeURIComponent(busch.id) + '&preview=1'); await ap.waitForTimeout(2500);
  ok('athlete page keeps its own look (no icon swap there)', await ap.evaluate(() => !document.querySelector('.ap-ico')));
  ok('athlete page no errors', !errs.length, errs);

  ok('coach no errors', !c.errors.length, c.errors);
  console.log(JSON.stringify(R, null, 1));
  const fails = Object.keys(R).filter(k => R[k] !== 'PASS');
  console.log(fails.length ? 'SOME FAILED' : 'ALL PASSED');
  await b.close(); srv.close(); process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
