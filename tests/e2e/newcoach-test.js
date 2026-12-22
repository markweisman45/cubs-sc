// First-use clarity fixes: athlete panes stay on the Athlete Profile, off-season jump chip is FYI,
// sidebar label, reset needs typed RESET, plan row tooltips.
// node tests/e2e/newcoach-test.js [root] [port]
const L = require('./lib');
const root = process.argv[2] || L.ROOT, port = +(process.argv[3] || 8897);
(async () => {
  const srv = await L.serve(root, port); const base = 'http://localhost:' + port;
  const db = L.makeDB({});
  const b = await L.launch();
  const R = {}, ok = (k, cond, info) => { R[k] = cond ? 'PASS' : 'FAIL ' + JSON.stringify(info === undefined ? '' : info).slice(0, 400); };
  const c = await L.device(b, db, base); const p = c.page;
  let dialogs = [];
  p._onDialog = d => { dialogs.push(d.type()); return d.type() === 'prompt' ? d.accept('nope') : d.accept(); };
  await L.boot(p, base, 3500);
  const e0 = c.errors.length;

  // 1. Every dash-* pane lives inside the Athlete Profile page
  const panes = await p.evaluate(() => { const pd = document.getElementById('page-dashboard'); return [...document.querySelectorAll('[id^="dash-"]')].filter(e => !pd.contains(e)).map(e => e.id); });
  ok('athlete panes inside page-dashboard', panes.length === 0, panes);

  // Open Programs tab on the athlete, then go to Team / Inbox: Program History must not show
  const leak = await p.evaluate(() => {
    enterApp('dashboard');
    const tb = document.querySelector('#dashTabs .tab-btn[onclick*="\'programs\'"]'); if (tb) switchDashTab('programs', tb);
    const onAth = document.getElementById('dash-programs').offsetParent !== null;
    switchTab('team', document.querySelector('.nav-btn[onclick*="\'team\'"]'));
    const onTeam = document.getElementById('dash-programs').offsetParent !== null;
    switchTab('inbox', document.querySelector('.nav-btn[onclick*="\'inbox\'"]'));
    const onInbox = document.getElementById('dash-programs').offsetParent !== null;
    return { onAth, onTeam, onInbox };
  });
  ok('Program History only on Athlete Profile', leak.onAth && !leak.onTeam && !leak.onInbox, leak);

  // 2. Off-season jump chip is FYI
  const chip = await p.evaluate(() => { switchTab('team', document.querySelector('.nav-btn[onclick*="\'team\'"]')); return document.getElementById('page-team').textContent; });
  ok('off-season: no jump-test tile (nothing to act on)', !/Jump test due|No jump test/.test(chip), chip.slice(0, 300));
  ok('load column header explains units', await p.evaluate(() => [...document.querySelectorAll('#page-team th')].some(th => /Load 7d/.test(th.textContent) && /arbitrary units/.test((th.querySelector('.ap-info') || {}).title || ''))), '');

  // 3. Sidebar label
  const lbl = await p.evaluate(() => document.querySelector('.nav-btn[onclick*="\'dashboard\'"]').textContent.trim());
  ok('sidebar says Athlete Profile', lbl === 'Athlete Profile', lbl);

  // 4. Reset without typing RESET keeps data
  const reset = await p.evaluate(() => { localStorage.setItem('cubs_sc_nc_probe', '1'); hardReset(); return localStorage.getItem('cubs_sc_nc_probe'); });
  ok('reset needs typed RESET', reset === '1' && dialogs.includes('prompt'), { reset, dialogs });

  // 5. Annual plan row tooltips
  const tips = await p.evaluate(() => {
    const M = { weeks: [], rows: [], athlete: 'Nico Hoerner' };
    const h = Hooks.run('annual:grid', '<table><tr><td class="lbl">Block Phase</td><td class="lbl">Method</td><td class="lbl">Context (H/T/R)</td></tr></table>', M, { print: false });
    const pr = Hooks.run('annual:grid', '<td class="lbl">Method</td>', M, { print: true });
    return { n: (h.match(/title="/g) || []).length, print: /title=/.test(pr) };
  });
  ok('plan row labels have tooltips (not in print)', tips.n >= 3 && !tips.print, tips);

  // 6. Athlete Profile → Annual Plan on the same athlete
  const ann = await p.evaluate(async () => {
    selectPlayer('Michael Busch'); enterApp('dashboard');
    const tab = document.getElementById('nc-annual-tab'); if (!tab) return { tab: false };
    tab.click(); await new Promise(r => setTimeout(r, 400));
    return { tab: true, page: currentPage, annualShown: getComputedStyle(document.getElementById('prog-tab-annual')).display !== 'none', who: document.getElementById('annual-athlete').value };
  });
  ok('Athlete Profile opens his Annual Plan', ann.tab && ann.page === 'program' && ann.annualShown && ann.who === 'Michael Busch', ann);

  // 7. Unsaved Program Builder work comes back with no pop-up
  dialogs = [];
  const rs = await p.evaluate(async () => {
    PB_STATE = { athlete: 'Nico Hoerner', phase: 'accumulation', weeks: 1, weekData: [] };
    localStorage.setItem(PB_AUTOSAVE_KEY, JSON.stringify({ savedAt: Date.now(), state: { athlete: 'Nico Hoerner', phase: 'accumulation', weeks: 1, progression: 'linear', activeWeek: 0, weekData: [{ week: 1, label: 'W1', progMod: { sets: 1, reps: 1, load: 1 }, days: [] }] } }));
    planOpen('program'); await new Promise(r => setTimeout(r, 300));
    return { restored: PB_STATE.weekData.length === 1 };
  });
  ok('unsaved work restored without a pop-up', rs.restored && dialogs.length === 0, { rs, dialogs });

  ok('coach no errors', c.errors.length === e0, c.errors.slice(e0));
  console.log(JSON.stringify(R, null, 1));
  console.log(Object.values(R).every(v => v === 'PASS') ? 'ALL PASSED' : 'SOME FAILED');
  await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
