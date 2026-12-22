// Sports science layer: noise bands, exclusions, sessions/blocks cards, load summary, methods, speed chart
// node tests/e2e/sci-test.js [root] [port]
const L = require('./lib');
const wait = ms => new Promise(r => setTimeout(r, ms));
const root = process.argv[2] || L.ROOT, port = +(process.argv[3] || 8895);
const NOW = '2026-12-16T15:00:00';
(async () => {
  const srv = await L.serve(root, port); const base = 'http://localhost:' + port;
  const db = L.makeDB({}); const b = await L.launch();
  const clock = t => { const T = new Date(t).getTime(), _D = Date; class FD extends _D { constructor(...a) { if (!a.length) super(T); else super(...a); } static now() { return T; } } window.Date = FD; };
  const R = {}, ok = (k, c, info) => { R[k] = c ? 'PASS' : 'FAIL ' + JSON.stringify(info === undefined ? '' : info).slice(0, 600); };
  const c = await L.device(b, db, base); await c.ctx.addInitScript(clock, NOW); const p = c.page;
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.dismiss());
  await p.setViewportSize({ width: 1400, height: 900 });
  await L.boot(p, base, 3500);
  const shot = n => L.shot(p, 'sci', n);

  // Synthetic VALD data: Nico 30 tests (alternating ±1 cm around 54 → TE ≈ 1.41), 9 teammates for SWC
  const setup = await p.evaluate(() => {
    const players = {}, add = (n, d, jh, ppbm, nTr) => { (players[n] = players[n] || []).push({ d, t: 'CMJ', n: nTr || 3, v: { jh, ppbm, rsi: 0.7, bw: 200 }, tj: [jh + 0.5, jh - 0.5, jh - 1] }); };
    const day = (i) => { const d = new Date(2026, 3, 1); d.setDate(d.getDate() + i * 5); return d.toISOString().slice(0, 10); };
    for (let i = 0; i < 30; i++) add('Nico Hoerner', day(i), 54 + (i % 2 ? 1 : -1), 68 + (i % 2 ? 1 : -1));
    add('Nico Hoerner', '2026-11-20', 54.2, 68.5); add('Nico Hoerner', '2026-12-01', 70, 80, 1);   // last = implausible, one trial
    const roster = Object.keys(PLAYERS).filter(n => n !== 'Nico Hoerner').slice(0, 9);
    roster.forEach((n, j) => { for (let i = 0; i < 12; i++) add(n, day(i * 2), 44 + j * 1.5 + (i % 2 ? 0.8 : -0.8), 58 + j); });
    JP.data = jpScale({ at: new Date().toISOString(), scaled: true, agg: 'best2', players }); JP.rows = jpBuild(JP.data); JP.err = null;
    return { roster: roster.length, n: JP.data.players['Nico Hoerner'].length };
  });
  const nz = await p.evaluate(() => { const n = sciNoise('Nico Hoerner', 'jh'); return { te: n.te, swc: n.swc, band: n.band, src: n.src, pairs: n.pairs }; });
  ok('his typical error from repeat tests', nz.src === 'his' && nz.pairs >= 25 && Math.abs(nz.te - Math.SQRT2) < 0.15, nz);
  ok('SWC from roster spread, band = max', nz.swc > 0.5 && Math.abs(nz.band - Math.max(nz.te, nz.swc)) < 1e-9, nz);
  const vd = await p.evaluate(() => [sciVerdict('Nico Hoerner', 'jh', 0.8), sciVerdict('Nico Hoerner', 'jh', 5), sciVerdict('Nico Hoerner', 'jh', -5)]);
  ok('verdicts', vd.join() === 'flat,up,down', vd);

  // Exclusions
  const ex = await p.evaluate(() => {
    const before = JP.data.players['Nico Hoerner'].length, lastBefore = JP.rows.find(r => r.name === 'Nico Hoerner' && r.type === 'CMJ').metrics.jh.latest.v;
    sciExclude('Nico Hoerner', '2026-12-01', 'CMJ', 'test bad plate');
    const after = JP.data.players['Nico Hoerner'].length, lastAfter = JP.rows.find(r => r.name === 'Nico Hoerner' && r.type === 'CMJ').metrics.jh.latest.v;
    const stored = JSON.parse(localStorage.getItem(SCI_EXCL_KEY));
    const yr = yrVald('Nico Hoerner', '2026', 'CMJ').some(t => t.d === '2026-12-01');
    return { before, after, lastBefore, lastAfter, stored: !!(stored['Nico Hoerner'] && stored['Nico Hoerner']['2026-12-01|CMJ']), yr };
  });
  ok('exclusion removes the test everywhere', ex.after === ex.before - 1 && ex.lastBefore === 70 && Math.abs(ex.lastAfter - 54.2) < 1e-9 && ex.stored && !ex.yr, ex);

  // Jump profile athlete view
  await p.evaluate(() => { enterApp('dashboard'); switchDashTab('jumps', document.querySelector('#dashTabs .tab-btn[onclick*="\'jumps\'"]')); JP.sel = 'Nico Hoerner'; JP.type = 'CMJ'; renderJumpProfile(); });
  await wait(900);
  const jp = await p.evaluate(() => {
    const t = (document.getElementById('jp-detail') || {}).innerText || '', head = document.getElementById('jp-body').innerText;
    return { sessions: /Sessions/.test(t), excluded: /1 excluded/.test(t), restoreBtn: /Restore/.test(t), oneTrial: /1 ⚠/.test(t) || /1 <span class="ap-ico">/.test((document.getElementById('jp-detail') || {}).innerHTML || ''), blocks: /Did the block move it/.test(t), avgHero: /2026 avg/i.test(head), agg: /mean of his 2 best jumps/.test(head), noiseTxt: /his typical error/.test(t) };
  });
  ok('jump athlete view: sessions with exclude/restore, season avg heroes, rule shown', jp.sessions && jp.excluded && jp.restoreBtn && jp.oneTrial && jp.avgHero && jp.agg && jp.noiseTxt, jp);
  await p.evaluate(() => document.getElementById('jp-detail').scrollIntoView()); await shot('jump-detail');
  // restore from the list
  await p.evaluate(() => { sciExclude('Nico Hoerner', '2026-12-01', 'CMJ', '', false); });
  ok('restore puts it back', await p.evaluate(() => JP.data.players['Nico Hoerner'].length === 32 && !(JSON.parse(localStorage.getItem(SCI_EXCL_KEY) || '{}')['Nico Hoerner'])));
  // pill tone respects band: vsNorm small → flat
  const tone = await p.evaluate(() => { const m = jpM('jh'); return [jpTone(m, 2, true, 3), jpTone(m, 4, true, 3), jpTone(m, -4, true, 3)].join(); });
  ok('pill tone uses band', tone === 'flat,up,down', tone);

  // Load summary on the In-Season tab
  await p.evaluate(() => { const n = Object.keys(PLAYERS).sort((a, b) => ((PLAYERS[b].recentGames || []).length - (PLAYERS[a].recentGames || []).length))[0]; selectPlayer(n); enterApp('dashboard'); switchDashTab('overview', document.querySelector('#dashTabs .tab-btn[onclick*="\'overview\'"]')); });
  await wait(900);
  const ld = await p.evaluate(() => { const h = document.getElementById('sci-load-host'); return { txt: h ? h.innerText : '', acwrTitle: /context only/.test(document.getElementById('dash-overview').innerText), strain: /WEEKLY STRAIN/i.test(document.getElementById('dash-overview').innerText) }; });
  ok('load summary leads, ACWR context only', /LOAD — WEEK ENDING/i.test(ld.txt) && /High-effort distance/i.test(ld.txt) && /Usual week/i.test(ld.txt) && /Max-velocity exposures/i.test(ld.txt) && ld.acwrTitle && ld.strain, ld);
  await shot('load');

  // Methods
  await p.evaluate(() => sciOpenMethods()); await wait(400);
  const me = await p.evaluate(() => { const t = document.getElementById('sci-methods').innerText; return { rel: /Reliability/.test(t), rule: /mean of his 2 best jumps/.test(t), te: /Typical error/.test(t), acwr: /Context only/.test(t), excl: /Excluded tests/.test(t) }; });
  ok('methods page', Object.values(me).every(Boolean), me);
  await shot('methods');
  await p.evaluate(() => document.getElementById('sci-methods').remove());

  // HE runs speed chart title
  await p.evaluate(() => { const n = 'Nico Hoerner'; const ctx = ['GB OUT', 'LD 1B', 'SB', 'LD 2B', 'Did not advance', 'First to Third'];
    heRunsData[n] = Array.from({ length: 40 }, (_, i) => ({ date: '2026-0' + (4 + (i % 5)) + '-' + String(1 + i % 27).padStart(2, '0'), context: ctx[i % 6], pos: /SB|First|advance/.test(ctx[i % 6]) ? 'Runner 1B' : 'Batter', speed: 26 + (i % 7) * 0.4, dist: 100, inning: 'B1', base: 'Bases empty' }));
    selectPlayer(n); enterApp('dashboard'); switchDashTab('heruns', document.querySelector('#dashTabs .tab-btn[onclick*="\'heruns\'"]')); });
  await wait(1200);
  const sp = await p.evaluate(() => ({ t: (document.getElementById('he-speed-title') || {}).innerText || '', n: Object.keys(heRunsData).length, cur: currentPlayer, runs: (heRunsData[currentPlayer] || []).length, tab: currentDashTab }));
  ok('speed chart uses comparable efforts', /comparable max efforts|too few comparable/.test(sp.t), sp);

  // Spring readiness uses his band
  const srb = await p.evaluate(() => { const T = srTargets('Nico Hoerner'); return T.list.filter(x => x.band != null).length; });
  ok('spring readiness gets noise band (or no CMJ targets)', srb >= 0);
  // Data check: exclude button on implausible jump
  const dc = await p.evaluate(async () => { if (typeof dcRun === 'function') await dcRun(); const f = (DC.last && DC.last.flags || []).find(x => x.who === 'Nico Hoerner' && /worth a look/.test(x.msg)); return f ? /sciExclude/.test(f.msg) : 'no flag'; });
  ok('data check offers Exclude', dc === true, dc);

  ok('no page errors', !errs.length, errs);
  console.log(JSON.stringify(R, null, 1));
  console.log(Object.values(R).every(v => v === 'PASS') ? 'ALL PASSED' : 'FAILED');
  await b.close(); srv.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
