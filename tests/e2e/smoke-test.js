// Both pages load with no script errors: the coach dashboard (every main page and
// dashboard tab) and an athlete page from a sent program.
// node tests/e2e/smoke-test.js [root] [port]
const L = require('./lib');
const root = process.argv[2] || L.ROOT, port = +(process.argv[3] || 8889);
(async () => {
  const srv = await L.serve(root, port), base = 'http://localhost:' + port;
  const db = L.makeDB({}), b = await L.launch();
  const R = {}, ok = (k, c, info) => { R[k] = c ? 'PASS' : 'FAIL ' + JSON.stringify(info === undefined ? '' : info).slice(0, 600); };
  const d = await L.device(b, db, base); const p = d.page;
  p._onDialog = x => x.dismiss();
  await L.boot(p, base, 3000);
  const pages = ['team', 'spring', 'inbox', 'dashboard', 'program', 'programs', 'calendar', 'import'];
  for (const pg of pages) { await p.evaluate(x => enterApp(x), pg); await p.waitForTimeout(500); }
  await p.evaluate(() => planOpen('timeline')); await p.waitForTimeout(500);
  const tabs = await p.evaluate(() => [...document.querySelectorAll('#dashTabs .tab-btn')].map(t => (t.getAttribute('onclick').match(/'(\w+)'/) || [])[1]).filter(Boolean));
  await p.evaluate(() => enterApp('dashboard'));
  for (const t of tabs) { await p.evaluate(x => switchDashTab(x, document.querySelector('#dashTabs .tab-btn[onclick*="\'' + x + '\'"]')), t); await p.waitForTimeout(400); }
  await p.evaluate(() => sciOpenMethods()); await p.waitForTimeout(300);
  ok('dashboard: every page and tab opens with no script errors', d.errors.filter(e => !/favicon|Failed to load resource|net::ERR/.test(e)).length === 0, d.errors);
  ok('dashboard: visited ' + pages.length + ' pages + ' + tabs.length + ' tabs', tabs.length >= 6, tabs);
  const caught = await p.evaluate(() => window.__errLog.recent());
  ok('no errors caught inside hooks or renderers', caught.length === 0, caught);
  // A broken listener is reported (badge) and doesn't stop the others
  const iso = await p.evaluate(() => { let ran = false; Hooks.on('smoke:test', () => { throw new Error('boom'); }, 'smoke · broken'); Hooks.on('smoke:test', () => { ran = true; }, 'smoke · fine'); Hooks.emit('smoke:test'); return { ran, n: window.__errLog.recent().length }; });
  await p.waitForTimeout(100);
  const badge = await p.evaluate(() => (document.getElementById('ev-badge') || {}).textContent || '');
  ok('a broken hook is isolated and shows the error badge', iso.ran && iso.n === 1 && /1 error this session/.test(badge), { iso, badge });
  // Athlete page from a pushed program
  const a = await L.device(b, db, base); const ap = a.page;
  await ap.goto(base + '/cubs-sc/program.html?preview=1', { waitUntil: 'load' }); await ap.waitForTimeout(1500);
  ok('athlete page opens with no script errors', a.errors.filter(e => !/favicon|Failed to load resource|net::ERR/.test(e)).length === 0, a.errors);
  console.log(JSON.stringify(R, null, 1));
  console.log(Object.values(R).every(v => v === 'PASS') ? 'ALL PASSED' : 'FAILED');
  await b.close(); srv.close(); process.exit(Object.values(R).every(v => v === 'PASS') ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
