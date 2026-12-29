// 🎬 Daily Play: clips from (mocked) Baseball Savant, goal drafts, approval, push to his link, pop-up on his page
// node tests/e2e/daily-play-test.js [root] [port]
const L = require('./lib');
const wait = ms => new Promise(r => setTimeout(r, ms));
const root = process.argv[2] || L.ROOT, port = +(process.argv[3] || 8901);
const NOW = '2026-12-16T15:00:00';   // Wednesday
const U = n => ('00000000-0000-3000-8000-' + String(n).padStart(12, '0'));
const ID = { hrBig: U(1), hrSmall: U(2), dbl: U(3), single: U(4), catch5: U(5), catch1: U(6), otherCatch: U(7), notHim: U(8) };
// Savant pages embed one JSON object per play; these mimic their shape
const hitting = [
  { game_pk: '1', play_id: ID.notHim, name: 'Somebody, Big', gd: '2026-09-01', event: 'home_run', ev: '110.0', dist: '470', is_hr: '1', is_2b: '0', is_3b: '0', so: '0', ab_num: '1' },   // best HR — but Savant's title names someone else
  { game_pk: '2', play_id: ID.hrBig, name: 'Santillan, Tony', gd: '2026-08-29', event: 'home_run', ev: '105.3', dist: '444', is_hr: '1', is_2b: '0', is_3b: '0', so: '0', ab_num: '68' },
  { game_pk: '3', play_id: ID.hrSmall, name: 'Mikolas, Miles', gd: '2026-06-02', event: 'home_run', ev: '99.1', dist: '380', is_hr: '1', is_2b: '0', is_3b: '0', so: '0', ab_num: '12' },
  { game_pk: '4', play_id: ID.dbl, name: 'Gray, Sonny', gd: '2026-05-10', event: 'double', ev: '101.0', dist: '300', is_hr: '0', is_2b: '1', is_3b: '0', so: '0', ab_num: '20' },
  { game_pk: '5', play_id: ID.single, name: 'Gray, Sonny', gd: '2026-05-11', event: 'single', ev: '90.0', dist: '150', is_hr: '0', is_2b: '0', is_3b: '0', so: '0', ab_num: '21' }
];
const fielding = [
  { player_id: 691718, play_id: ID.catch5, stars: 5, out: 1, catch_rate: '0.12', distance: '96' },
  { player_id: 691718, play_id: ID.catch1, stars: 1, out: 1, catch_rate: '0.95', distance: '20' },
  { player_id: 123456, play_id: ID.otherCatch, stars: 5, out: 1, catch_rate: '0.10', distance: '90' }
];
const page = objs => '<html><script>var data = ' + JSON.stringify(objs) + ';</script></html>';
const TITLE = { [ID.notHim]: 'Big Somebody\'s home run (40)', [ID.hrBig]: 'Pete Crow-Armstrong\'s two-run home run (45)', [ID.hrSmall]: 'Pete Crow-Armstrong\'s solo homer (12)', [ID.dbl]: 'Pete Crow-Armstrong\'s RBI double', [ID.catch5]: 'Pete Crow-Armstrong\'s sliding catch' };
async function savantRoutes(ctx) {
  await ctx.route(/statsapi\.mlb\.com\/api\/v1\/people\/search/, r => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ people: [{ id: 691718, fullName: 'Pete Crow-Armstrong', active: true }] }) }));
  await ctx.route(/baseballsavant\.mlb\.com\/savant-player\/.*hitting/, r => r.fulfill({ contentType: 'text/html', body: page(hitting) }));
  await ctx.route(/baseballsavant\.mlb\.com\/savant-player\/.*fielding/, r => r.fulfill({ contentType: 'text/html', body: page(fielding) }));
  await ctx.route(/baseballsavant\.mlb\.com\/sporty-videos/, r => { const id = new URL(r.request().url()).searchParams.get('playId'); r.fulfill({ contentType: 'text/html', body: '<html><head><title>' + (TITLE[id] || 'x') + ' | Baseball Savant Videos | baseballsavant.com</title></head><body><video src="https://sporty-clips.mlb.com/' + id + '.mp4"></video></body></html>' }); });
}
(async () => {
  const srv = await L.serve(root, port); const base = 'http://localhost:' + port;
  const db = L.makeDB({}); const b = await L.launch();
  const clock = t => { const T = new Date(t).getTime(), _D = Date; let off = 0; class FD extends _D { constructor(...a) { if (!a.length) super(T + off); else super(...a); } static now() { return T + off; } } window.Date = FD; setInterval(() => { off += 50; }, 50); };
  const R = {}, ok = (k, cond, info) => { R[k] = cond ? 'PASS' : 'FAIL ' + JSON.stringify(info === undefined ? '' : info).slice(0, 600); };
  const c = await L.device(b, db, base); await c.ctx.addInitScript(clock, NOW); await savantRoutes(c.ctx); const p = c.page;
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  p.on('dialog', d => d.accept());
  await L.boot(p, base, 3500);

  // PCA on a live block: Wed = max-velocity lower day, main lift trap bar (his athlete rules make it Snatch Grip DL in accumulation)
  await p.evaluate(async () => {
    enterApp('dashboard');
    const day = dn => ({ day: dn, type: dn[0] === 'S' ? 'off' : 'lift', label: dn === 'Wed' ? 'Lift 2 · Lower · Max velocity' : dn === 'Mon' ? 'Lift 1 · Upper · Acceleration' : dn, blocks: dn[0] === 'S' ? [] : [
      { blockType: 'speed', label: 'Speed', exercises: [{ type: 'speed', name: 'Fliers', pair: 'A', sets: '3', reps: '1', distance: '20yd', pct: '95%', rest: '2:00' }] },
      { blockType: 'lift', label: 'Lift', exercises: [{ type: 'lift', name: 'Trap Bar Deadlift', pair: 'B', sets: '3', reps: '8', load: '70%' }] }] });
    PB_STATE = { athlete: 'Pete Crow-Armstrong', phase: 'accumulation', weeks: 2, progression: 'linear', activeWeek: 0, weekData: [0, 1].map(w => ({ week: w + 1, label: 'W' + (w + 1), progMod: { sets: 1, reps: 1, load: 1 }, days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day) })) };
    document.getElementById('pb-program-name').value = 'Daily Play Test';
    pbAssignAndPush(); await new Promise(r => setTimeout(r, 400));
    if (document.querySelector('[onclick="pcSendAnyway()"]')) pcSendAnyway(); await new Promise(r => setTimeout(r, 300)); if (document.getElementById('pbu-loads')) pbuLoadsSend(); await new Promise(r => setTimeout(r, 200));
    const inp = document.getElementById('push-start-date'); inp.value = '2026-12-14'; inp.dispatchEvent(new Event('change'));
    document.querySelectorAll('.push-ath').forEach(x => { if (x.checked !== (x.value === 'Pete Crow-Armstrong')) x.click(); });
    document.getElementById('push-confirm').click(); await new Promise(r => setTimeout(r, 2000));
    const dn = document.getElementById('push-done-btn'); if (dn) dn.click();
    await loadProgramRows(); await new Promise(r => setTimeout(r, 500));
  });
  const row = () => db.T.athlete_programs.find(r => r.athlete === 'Pete Crow-Armstrong');
  ok('program sent', !!row());

  // 1. Clip pool: HRs + doubles + 3–5★ catches of HIS; singles, 1★ and other fielders' catches left out
  const pool = await p.evaluate(async () => { const P = await dpCollect('Pete Crow-Armstrong'); return { id: P.id, kinds: P.clips.map(c => c.k).sort().join(), n: P.clips.length, hr: P.clips.find(c => c.k === 'hr' && /444-ft/.test(c.t)) && P.clips.find(c => /444-ft/.test(c.t)).t }; });
  ok('clip pool from Savant: 3 HR, 1 double, one 5★ catch', pool.id === 691718 && pool.n === 5 && pool.kinds === 'catch,hr,hr,hr,xbh' && /444-ft home run · 105\.3 mph off Tony Santillan/.test(pool.hr), pool);

  // 2. Plan: 14 days, drafts from the session, best clips first with kinds alternating; a clip not naming him is never used
  const plan = await p.evaluate(async () => {
    dpEnsure('Pete Crow-Armstrong'); await dpResolveDays('Pete Crow-Armstrong', 7);
    const P = dpPlan()['Pete Crow-Armstrong'], t = isoDate(new Date());
    return { days: Object.keys(P).length, today: P[t], tomorrow: P[dpAdd(t, 1)], fri: P[dpAdd(t, 2)], off: dpGet(DP_OFF)['Pete Crow-Armstrong'] || {}, sat: P[dpAdd(t, 3)].text, satClip: P[dpAdd(t, 3)].clip || null, sunClip: P[dpAdd(t, 4)].clip || null, clips: [0, 1, 2, 5].map(i => (P[dpAdd(t, i)].clip || {}).title) };
  });
  ok('14 days planned', plan.days === 14, plan.days);
  ok('today\'s draft: phase + max-velocity focus + his main lift + a closing note', /max-velocity reps/.test(plan.today.text) && /LB lift is built around the Snatch Grip Deadlift/.test(plan.today.text) && /First week of the new phase/.test(plan.today.text) && !plan.today.ok, plan.today.text);
  ok('off day draft = recovery', /^Recovery day/.test(plan.sat), plan.sat);
  ok('clip not naming him dropped for good; best HR first, then catch, then double', plan.off[U(8)] === 1 && /two-run home run/.test(plan.today.clip.title) && plan.today.clip.mp4 === 'https://sporty-clips.mlb.com/' + U(1) + '.mp4'
    && /sliding catch/.test(plan.tomorrow.clip.title) && /RBI double/.test(plan.fri.clip.title), plan.clips);
  ok('no clip on off days (Sat/Sun) — not wasted; training days Wed/Thu/Fri/Mon get 4 different plays', !plan.satClip && !plan.sunClip && new Set(plan.clips).size === 4 && plan.clips.every(Boolean), plan.clips);
  // Real-data rules (Dec 15 live check): strikeouts are often titled by the batter; his fielding page also lists balls he hit
  const okr = await p.evaluate(() => {
    const m = 'https://sporty-clips.mlb.com/x.mp4', T = (k, title) => dpClipOk(k === 'k' ? 'Ryan Rolison' : 'Nico Hoerner', { k, title, mp4: m });
    return [T('k', 'Taylor Ward strikes out swinging.'), T('k', 'Jonah Heim called out on strikes.'), T('catch', 'Nico Hoerner lines out to center fielder TJ Friedl.'), T('catch', "Nico Hoerner's RBI forceout"),
      T('catch', "Nico Hoerner's diving grab"), T('hr', "Nico Hoerner's two-run home run (2)"), T('hr', "Big Somebody's home run"), dpClipOk('Nico Hoerner', { k: 'hr', title: "Nico Hoerner's homer", mp4: '' })].join();
  });
  ok('clip checks: K by batter title OK; his own at-bats are not catches; other players / no video never', okr === 'true,true,false,false,true,true,false,false', okr);
  // an already-loaded clip that fails the check (or repeats another day's video) is replaced, not kept
  const recheck = await p.evaluate(async () => {
    const a = 'Pete Crow-Armstrong', t = isoDate(new Date()), plan = dpPlan(), d3 = dpAdd(t, 5), d4 = dpAdd(t, 6);   // Mon / Tue (training days)
    plan[a][d3].clip = { id: '00000000-0000-3000-8000-000000000099', k: 'catch', mp4: 'https://sporty-clips.mlb.com/z.mp4', title: 'Pete Crow-Armstrong lines out to center fielder', at: new Date().toISOString() };
    plan[a][d4].clip = Object.assign({}, plan[a][t].clip, { id: '00000000-0000-3000-8000-000000000098' });   // same video as today under another id
    dpPut(DP_PLAN, plan, 't'); await dpResolveDays(a, 7);
    const P = dpPlan()[a], off = dpGet(DP_OFF)[a]; return { d3: P[d3].clip && P[d3].clip.title, d4id: P[d4].clip && P[d4].clip.id, today: P[t].clip.title, offBad: off['00000000-0000-3000-8000-000000000099'], offAlias: off['00000000-0000-3000-8000-000000000098'] };
  });
  ok('bad clip / same video under another id already on the schedule → dropped and replaced', recheck.d3 && !/lines out/.test(recheck.d3) && recheck.offBad === 1 && recheck.offAlias === 1 && recheck.d4id && recheck.d4id !== '00000000-0000-3000-8000-000000000098' && /two-run/.test(recheck.today), recheck);

  // 3. Push: clip on his link, text only once approved
  const pushed1 = await p.evaluate(async () => { await dpPush(); return true; });
  let pb = JSON.parse(row().pb_state), today = pb.daily && pb.daily.days['2026-12-16'];
  ok('pushed: clip yes, unapproved text no', pushed1 && today && today.clip && /two-run/.test(today.clip.title) && !today.text, today);

  // 4. Daily Play page: edit + approve
  const ui = await p.evaluate(async () => {
    const btn = document.getElementById('nav-dp'); const badge = (document.getElementById('dp-badge') || {}).textContent;
    dpOpen(); await new Promise(r => setTimeout(r, 400));
    const txt = document.getElementById('dp-modal').innerText;
    document.getElementById('dp-tx-PeteCrowArmstrong').value = 'Fliers at 95% today — then snatch grip pulls. Be fast.';
    dpApprove('Pete Crow-Armstrong'); await new Promise(r => setTimeout(r, 1500));
    const e = dpPlan()['Pete Crow-Armstrong'][isoDate(new Date())];
    return { nav: !!btn, badge, hasDraft: /Draft — not on his link yet/.test(txt), hasVideo: !!document.querySelector('#dp-modal video'), ok: e.ok, edited: e.edited, text: e.text,
      session: /Daily Play Test · Week 1 of 2 · Accumulation/.test(txt) && /Lift 2 · Lower · Max velocity/.test(txt) && /Fliers/.test(txt) && /3×1 · 20yd · 95%(?!%)/.test(txt) && /Snatch Grip Deadlift/.test(txt) && /3×8/.test(txt) };
  });
  await L.shot(p, 'daily-play', 'page');
  ok('sidebar 🎬 Daily Play with pending count', ui.nav && +ui.badge >= 1, ui);
  ok('page shows draft + his clip; approve saves the edit', ui.hasDraft && ui.hasVideo && ui.ok && ui.edited && /Be fast/.test(ui.text), ui);
  ok('page shows that day\'s session: week/phase, day, speed + lift with doses (his rule swaps included)', ui.session, ui);
  pb = JSON.parse(row().pb_state); today = pb.daily.days['2026-12-16'];
  ok('approved goal on his link', today.text === 'Fliers at 95% today — then snatch grip pulls. Be fast.', today);
  const redraft = await p.evaluate(() => { dpEnsure('Pete Crow-Armstrong'); return dpPlan()['Pete Crow-Armstrong'][isoDate(new Date())].text; });
  ok('approved / edited text is never overwritten by a new draft', /Be fast/.test(redraft), redraft);
  const swap = await p.evaluate(async () => { const t = isoDate(new Date()); dpOpen(dpAdd(t, 1)); await new Promise(r => setTimeout(r, 300)); const before = dpPlan()['Pete Crow-Armstrong'][dpAdd(t, 1)].clip.id; await dpSwap('Pete Crow-Armstrong', true); const after = dpPlan()['Pete Crow-Armstrong'][dpAdd(t, 1)].clip; document.getElementById('dp-modal').remove(); return { before, after: after && after.id, off: !!dpGet(DP_OFF)['Pete Crow-Armstrong'][before] }; });
  ok('✕ Remove clip: replaced and never used again', swap.off && swap.after && swap.after !== swap.before, swap);

  // 5. His page: pop-up every time it opens; 🎬 Today button brings it back
  const ath = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true });
  await ath.exposeFunction('__mockdb', s => db.run(s)); await ath.addInitScript(clock, NOW);
  await ath.route('**/*', r => { const u = r.request().url(); if (/supabase-js|@supabase/.test(u)) return r.fulfill({ path: __dirname + '/mock-supabase.js', contentType: 'application/javascript' }); if (/^https?:\/\/localhost/.test(u)) return r.continue(); return r.fulfill({ status: 204, body: '' }); });
  const ap = await ath.newPage(); ap.on('pageerror', e => errs.push('athlete: ' + e.message));
  await ap.goto(base + '/cubs-sc/program.html?id=' + encodeURIComponent(row().id)); await ap.waitForTimeout(3500);
    // (the test serves no real video, so the player removes itself after the error — the clip data is checked instead)
  const pop = await ap.evaluate(() => { const o = document.getElementById('dp-ov'); return o ? { text: o.innerText, clip: (dpToday().clip || {}).title, mp4: (dpToday().clip || {}).mp4 } : null; });
  ok('pop-up on open: goal + his play', pop && /Today's goal, Pete/.test(pop.text) && /Be fast/.test(pop.text) && /two-run home run/.test(pop.clip) && /sporty-clips\.mlb\.com/.test(pop.mp4), pop);
  await L.shot(ap, 'daily-play', 'popup');
  const closed = await ap.evaluate(() => { dpClose(); return { gone: !document.getElementById('dp-ov'), fab: !!document.getElementById('dp-fab') }; });
  ok('close → 🎬 Today button to see it again', closed.gone && closed.fab, closed);
  await ap.reload(); await ap.waitForTimeout(3500);
  ok('shows again on every open (same day, same play)', await ap.evaluate(() => !!document.getElementById('dp-ov') && /Be fast/.test(document.getElementById('dp-ov').innerText) && /two-run home run/.test(dpToday().clip.title)));

  ok('no page errors', !errs.length, errs);
  let fail = 0; for (const k of Object.keys(R)) { console.log((R[k] === 'PASS' ? '✓ ' : '✗ ') + k + (R[k] === 'PASS' ? '' : ' — ' + R[k])); if (R[k] !== 'PASS') fail++; }
  console.log(fail ? fail + ' FAILED' : 'ALL PASSED');
  await b.close(); srv.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
