// ☀️ Today screen, ✉️ Message coach on his link, data-trust labels (partial load, 1RM dates), simpler sidebar.
// node tests/e2e/today-test.js [root] [port]
const L = require('./lib');
const wait = ms => new Promise(r => setTimeout(r, ms));
const root = process.argv[2] || L.ROOT, port = +(process.argv[3] || 8897);
const NOW = '2026-12-16T15:00:00';   // Wednesday
(async () => {
  const srv = await L.serve(root, port); const base = 'http://localhost:' + port;
  const db = L.makeDB({});
  const b = await L.launch();
  const clock = t => { const T = new Date(t).getTime(), _D = Date; let off = 0; class FD extends _D { constructor(...a) { if (!a.length) super(T + off); else super(...a); } static now() { return T + off; } } window.Date = FD; setInterval(() => { off += 50; }, 50); };
  const R = {}, ok = (k, cond, info) => { R[k] = cond ? 'PASS' : 'FAIL ' + JSON.stringify(info === undefined ? '' : info).slice(0, 500); };
  const c = await L.device(b, db, base); await c.ctx.addInitScript(clock, NOW); const p = c.page;
  await L.boot(p, base, 3500);

  // A. Landing + sidebar
  const nav = await p.evaluate(() => {
    const labels = [...document.querySelectorAll('.sidebar-nav > .mw-nav-label')].map(x => x.textContent);
    const top = [...document.querySelectorAll('.sidebar-nav > .nav-btn')].map(x => x.textContent.trim());
    const more = document.getElementById('nav-more'), inMore = more ? [...more.querySelectorAll('.nav-btn')].map(x => x.textContent.trim()) : [];
    return { page: currentPage, shown: document.getElementById('page-today').classList.contains('active'), labels, top, inMore, icon: !!document.querySelector('#nav-today .mw-i') };
  });
  ok('lands on Today', nav.page === 'today' && nav.shown && nav.icon, nav);
  ok('sidebar: Today · Athletes · Programs, Daily Play kept under Today', nav.labels.join('|') === 'Today|Athletes|Programs' && nav.top[0] === 'Today' && nav.top.indexOf('Daily Play') > 0 && nav.top.indexOf('Daily Play') < nav.top.indexOf('Athlete Profile'), nav);
  ok('More holds Data Import, Data Check, Methods, References (nothing removed)', ['Data Import', 'Methods', 'References'].every(x => nav.inMore.includes(x)) && nav.inMore.some(x => /Data Check/.test(x)), nav.inMore);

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
  ok('programs pushed', !!nico && !!busch);
  // Inbox overlap alert: queued next block = no alert; two running = Fix (never lists the queued one); queued too early = dates only
  const ov = await p.evaluate(async () => {
    await loadProgramRows(); if (!document.getElementById("of-board")) { enterApp("inbox"); await new Promise(r => setTimeout(r, 500)); }
    const keep = PROGRAM_ROWS.slice(), mk = (id, start, weeks) => { const r = JSON.parse(JSON.stringify(keep.find(x => x.athlete === 'Nico Hoerner'))); r.id = id; r.name = id; r.athlete = 'Dansby Swanson'; r.pb.startDate = start; r.pb.weekData = Array.from({ length: weeks }, () => JSON.parse(JSON.stringify(r.pb.weekData[0]))); r.log = {}; return r; };
    const run = L => { PROGRAM_ROWS = L; renderRosterBoard(); return [...document.querySelectorAll('.of-dupe')].map(x => x.textContent); };
    const o = { queued: run([mk('Now', '2026-12-07', 3), mk('Next', '2026-12-28', 4), mk('After', '2027-01-25', 4)]), two: run([mk('Now', '2026-12-07', 3), mk('Now 2', '2026-12-14', 2), mk('Next', '2026-12-28', 4)]), early: run([mk('Now', '2026-12-07', 3), mk('Next', '2026-12-21', 4)]) };
    PROGRAM_ROWS = [mk('Now', '2026-12-07', 3), mk('Now 2', '2026-12-14', 2), mk('Next', '2026-12-28', 4)];
    const _c = window.confirm; window.confirm = m => { o.ask = m; return false; }; ofFixDupes('Dansby Swanson'); window.confirm = _c;
    PROGRAM_ROWS = keep; renderRosterBoard(); return o;
  });
  ok('queued blocks are not flagged', ov.queued.length === 0, ov);
  ok('two running: counted right, Fix never lists the queued block', ov.two.length === 1 && /has 2 programs running/.test(ov.two[0]) && /Fix$/.test(ov.two[0]) && /• Now \(/.test(ov.ask) && !/Next/.test(ov.ask), ov);
  ok('queued too early: shows dates, no take-down', ov.early.length === 1 && /overlap/.test(ov.early[0]) && !/Fix/.test(ov.early[0]), ov);

  // B. His link: ✉️ Message coach (and the coach preview never sends)
  const ath = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true });
  await ath.exposeFunction('__mockdb', s => db.run(s)); await ath.addInitScript(clock, NOW);
  await ath.route('**/*', r => { const u = r.request().url(); if (/supabase-js|@supabase/.test(u)) return r.fulfill({ path: __dirname + '/mock-supabase.js', contentType: 'application/javascript' }); if (/^https?:\/\/localhost/.test(u)) return r.continue(); return r.fulfill({ status: 204, body: '' }); });
  const errs = []; const ap = await ath.newPage(); ap.on('pageerror', e => errs.push(e.message)); ap.on('dialog', d => d.accept());
  await ap.goto(base + '/cubs-sc/program.html?id=' + encodeURIComponent(busch.id) + '&preview=1'); await ap.waitForTimeout(3000);
  await ap.evaluate(() => { if (window.dpClose) dpClose(); ASK = { cat: 'schedule', text: 'preview msg' }; renderHero(); askSend(); }); await wait(1500);
  const logOf = row => { const r = db.T.athlete_programs.find(x => x.id === row.id); let l = (r && r.completion_log) || {}; return typeof l === 'string' ? JSON.parse(l) : l; };
  ok('preview: Message coach sends nothing', !Object.keys(logOf(busch)).some(k => /^msg:/.test(k)));
  await ap.goto(base + '/cubs-sc/program.html?id=' + encodeURIComponent(busch.id)); await ap.waitForTimeout(3000);
  await ap.evaluate(() => { if (window.dpClose) dpClose(); });
  const btn = await ap.evaluate(() => [...document.querySelectorAll('#hero button')].some(x => /Message coach/.test(x.textContent)));
  ok('his link has ✉️ Message coach', btn);
  await ap.evaluate(() => { ASK = { cat: null, text: '' }; renderHero(); });
  await ap.evaluate(() => { const o = [...document.querySelectorAll('#hero .opt')].find(x => /Schedule/.test(x.textContent)); if (o) o.click(); else ASK.cat = 'schedule';
    const t = document.getElementById('ask-text'); t.value = "Can't train Thursday — traveling"; t.dispatchEvent(new Event('input')); });
  await ap.evaluate(() => askSend()); await wait(2500);
  const sent = await ap.evaluate(() => (document.getElementById('hero').innerText.match(/Sent ✓[^\n]*/) || [''])[0]);
  const bl = logOf(busch), mk = Object.keys(bl).find(k => /^msg:\d+$/.test(k));
  ok('message saved to his log + confirmation', !!mk && bl[mk].cat === 'schedule' && /Thursday/.test(bl[mk].text) && bl[mk].date === '2026-12-16' && /Sent ✓/.test(sent), { mk, v: mk && bl[mk], sent });
  ok('athlete page no errors', !errs.length, errs);

  // C. Coach-side data: Nico pain (unhandled) + a session with RPE + an auto-logged one without
  {
    const row = db.T.athlete_programs.find(r => r.id === nico.id); let Lg = logOf(nico);
    Lg['day:1-0'] = { done: true, date: '2026-12-14', t: new Date('2026-12-14T17:00:00').getTime(), week: 2, day: 'Mon', dayLabel: 'Mon', rpe: 7, min: 60, pain: { areas: ['Hamstring'], level: 4, note: 'tight on the last set' } };
    Lg['day:1-1'] = { done: true, auto: true, date: '2026-12-15', t: new Date('2026-12-15T23:00:00').getTime(), week: 2, day: 'Tue', dayLabel: 'Tue', rpe: null, min: null };
    Lg['day:0-0'] = { done: true, date: '2026-12-07', t: new Date('2026-12-07T17:00:00').getTime(), week: 1, day: 'Mon', dayLabel: 'Mon', rpe: 6, min: 50 };
    Lg['day:0-1'] = { done: true, date: '2026-12-08', t: new Date('2026-12-08T17:00:00').getTime(), week: 1, day: 'Tue', dayLabel: 'Tue', rpe: 6, min: 50 };
    Lg['open:2026-12-16'] = { t: new Date('2026-12-16T08:00:00').getTime() };
    row.completion_log = Lg;
  }
  await p.evaluate(async () => { await loadProgramRows(); TD.fetched = false; enterApp('today'); }); await wait(2500);
  const td = await p.evaluate(() => {
    const el = document.getElementById('page-today'), cards = [...el.querySelectorAll('.card')].map(x => x.innerText.replace(/\s+/g, ' '));
    const card = t => cards.find(x => x.toLowerCase().indexOf(t.toLowerCase()) >= 0) || '';
    return { now: card('Needs you now'), week: card('This week'), out: card('Going out'), train: card('Training today'), trust: card('trust the numbers'), sys: card('System'), head: el.innerText.slice(0, 300).replace(/\s+/g, ' '),
      painBtn: !!el.querySelector('button[onclick*="tdAfter(phSend("]'), replyBtns: el.querySelectorAll('button[onclick*="inboxReply"]').length, badge: (document.getElementById('td-badge') || {}).textContent };
  });
  await L.shot(p, 'today', 'today-screen', { fullPage: true });
  ok('Needs you now: Busch message + Nico pain, with actions', /Busch/.test(td.now) && /Schedule/.test(td.now) && /Thursday/.test(td.now) && /Nico Hoerner/.test(td.now) && /Pain/.test(td.now) && td.painBtn && td.replyBtns >= 2, td);
  ok('Today badge counts them', td.badge === '2', td.badge);
  ok('header: opened their link today (Busch real open + Nico)', /2 opened their link today/.test(td.head), td.head);
  ok('Going out: Daily Play line', /Daily Play/.test(td.out), td.out);
  ok('Training today: Nico scheduled Wed', /Hoerner/.test(td.train), td.train);
  ok('trust: partial session load named', /1 session this week finished without RPE/.test(td.trust) && /Hoerner/.test(td.trust), td.trust);
  ok('system: nightly job + backup + errors', /Nightly auto-log ran/.test(td.sys) && /Weekly cloud backup ok/.test(td.sys) && /27 MB of 500/.test(td.sys), td.sys);
  db.api.health = { autolog: { at: '2026-12-13T06:05:00Z', status: 'succeeded' }, backup: { at: '2026-12-14T08:10:00Z', n: 1 }, db_mb: 27 };
  const stale = await p.evaluate(async () => { await tdLoadHealth(); renderToday(); return [...document.querySelectorAll('#page-today .card')].map(x => x.innerText).find(x => /system/i.test(x)).replace(/\s+/g, ' '); });
  ok('system: stale nightly job shows red', /hasn't run in \d+ h/.test(stale), stale);

  // D. Sent to AT from Today → pain handled, no longer in Needs you now; Team stops red
  await p.evaluate(async () => { const b = document.querySelector('#page-today button[onclick*="tdAfter(phSend("]'); b.click(); await new Promise(r => setTimeout(r, 900)); });
  const after = await p.evaluate(() => ({ now: [...document.querySelectorAll('#page-today .card')].map(x => x.innerText).find(x => /needs you now/i.test(x)).replace(/\s+/g, ' '), lvl: tvRow('Nico Hoerner').lvl }));
  ok('Sent to AT from Today clears it', !/Pain/.test(after.now) && after.lvl !== 'red', after);

  // E. Team load cell says partial
  const team = await p.evaluate(async () => { enterApp('team'); await new Promise(r => setTimeout(r, 400)); const tr = [...document.querySelectorAll('#page-team tbody tr')].find(t => /Nico Hoerner/.test(t.textContent)); return tr ? tr.innerText.replace(/\s+/g, ' ') : ''; });
  ok('Team: load marked partial, no % change', /RPE \d\/\d/.test(team) && !/[+-]\d+%\s*prev/.test(team), team);

  // F. Inbox shows the message with Reply
  const ib = await p.evaluate(async () => { enterApp('inbox'); await new Promise(r => setTimeout(r, 600)); const card = [...document.querySelectorAll('#inbox-body .card')].find(x => /Schedule/.test(x.innerText)); return card ? { t: card.innerText.replace(/\s+/g, ' '), reply: !!card.querySelector('button[onclick^="inboxReply"]') } : null; });
  ok('Inbox: athlete message with Reply', ib && /Michael Busch/.test(ib.t) && /Thursday/.test(ib.t) && ib.reply, ib);

  // G. 1RM dates
  const rm = await p.evaluate(() => {
    ATHLETE_1RM['Nico Hoerner'] = Object.assign(ATHLETE_1RM['Nico Hoerner'] || {}, { 'Back Squat': 300 });
    _dtSnap = null; dtRmSeed();   // first run: already on file → "on file since", no made-up test date
    const seeded = dtRmLabel('Nico Hoerner', 'Back Squat');
    ATHLETE_1RM['Nico Hoerner']['Trap Bar DL'] = 405; persist1RM();
    const tested = dtRmLabel('Nico Hoerner', 'Trap Bar DL');
    const m = dtRmDates(); m['Nico Hoerner']['Back Squat'] = { d: '2026-08-01', src: 'test', known: true }; dtRmSave(m);
    return { seeded, tested, due: dtRmDue(), old: dtRmLabel('Nico Hoerner', 'Back Squat') };
  });
  ok('1RM: existing ones "on file since", not a fake test date', /on file since Dec 16, 2026 \(test date not recorded\)/.test(rm.seeded), rm);
  ok('1RM: a new one is dated', rm.tested === 'tested Dec 16, 2026', rm);
  ok('1RM: 12+ weeks old → retest due (athlete on a program)', /retest due/.test(rm.old) && rm.due.some(d => d.athlete === 'Nico Hoerner' && d.lifts.includes('Back Squat')), rm);
  const rmTab = await p.evaluate(async () => { const s = document.getElementById('rm-athlete-select'); if (!s) return 'no select'; if (![...s.options].some(o => o.value === 'Nico Hoerner')) return 'no option'; s.value = 'Nico Hoerner'; render1RMTable(); return [...document.querySelectorAll('#rm-table-wrap .dt-rm-date')].map(x => x.textContent); });
  ok('1RM table shows the date under each lift', Array.isArray(rmTab) && rmTab.some(x => /retest due/.test(x)) && rmTab.some(x => /tested Dec 16/.test(x)), rmTab);

  await L.shot(p, 'today', 'today', { fullPage: true });
  ok('coach no errors', !c.errors.length, c.errors);
  console.log(JSON.stringify(R, null, 1));
  const fails = Object.keys(R).filter(k => R[k] !== 'PASS');
  console.log(fails.length ? 'SOME FAILED' : 'ALL PASSED');
  await b.close(); srv.close(); process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
