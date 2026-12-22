// Design pass (Dec 22): type floor, one menu in Plan, one solid button, 14-day strip, photo, profile verdict,
// pain resolved, pages open at the top, calendar shows all seven days.
// node tests/e2e/design-test.js [root] [port]
const L = require('./lib');
const wait = ms => new Promise(r => setTimeout(r, ms));
const root = process.argv[2] || L.ROOT, port = +(process.argv[3] || 8931);
const NOW = '2026-12-16T15:00:00';   // Wednesday
(async () => {
  const srv = await L.serve(root, port), base = 'http://localhost:' + port, b = await L.launch();
  const day = (dn, i) => ({ day: dn, type: i > 4 ? 'off' : 'lift', label: dn, blocks: i > 4 ? [] : [{ blockType: 'lift', label: 'Lift', exercises: [{ type: 'lift', name: 'DB Bench Press', pair: 'A', sets: '3', reps: '8', load: '60 lbs' }] }] });
  const weekData = [1, 2, 3].map(w => ({ week: w, label: 'W' + w, days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day) }));
  const at = d => ({ done: true, date: d, t: new Date(d + 'T18:00:00').getTime(), rpe: 6, min: 60 });
  const row = (id, athlete, start, log) => ({ id, athlete, name: 'Block ' + id, start_date: start, status: 'active', pb_state: { athlete, weeks: 3, startDate: start, weekData }, completion_log: log, created_at: start + 'T12:00:00Z', updated_at: start + 'T12:00:00Z' });
  const db = L.makeDB({ athlete_programs: [row('n1', 'Nico Hoerner', '2026-12-07', { 'day:0-0': at('2026-12-07'), 'day:0-1': Object.assign(at('2026-12-08'), { pain: { areas: ['Hamstring'], level: 3 } }), 'day:1-0': at('2026-12-14') })] });
  const R = {}, ok = (k, c, i) => { R[k] = c ? 'PASS' : 'FAIL ' + JSON.stringify(i === undefined ? '' : i).slice(0, 500); };
  const c = await L.device(b, db, base), p = c.page;
  await c.ctx.addInitScript(T => { const D = Date; window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(T); } static now() { return T; } }; }, new Date(NOW).getTime());
  await p.setViewportSize({ width: 1126, height: 763 });
  await L.boot(p, base, 3000);
  await p.evaluate(async () => { await loadProgramRows(); enterApp('today'); }); await wait(500);

  // 14-day strip: green = anything logged, yellow = opened, red = not opened, gray = before opens were tracked
  const st = await p.evaluate(() => {
    DZ_OPEN_FROM = '2026-12-10'; const L = PROGRAM_ROWS.find(x => x.athlete === 'Nico Hoerner').log, T = d => new Date(d + 'T09:00:00').getTime();
    L['open:2026-12-10'] = { t: T('2026-12-10') };                                                      // opened only
    L['open:2026-12-15'] = { t: T('2026-12-15') }; L['1-1-0-0-0'] = { done: true, t: T('2026-12-15') };  // one set, never finished
    L['0-4-0-0-0'] = { done: true, auto: true, t: T('2026-12-12') };                                     // filled by the auto-log, not him
    const D = Object.fromEntries(dzDays('Nico Hoerner').map(x => [x.iso.slice(5), x.s])), html = dzStrip('Nico Hoerner');
    ['open:2026-12-10', 'open:2026-12-15', '1-1-0-0-0', '0-4-0-0-0'].forEach(k => delete L[k]); DZ_OPEN_FROM = '2026-12-17';
    return { D, html, un: dzDays('Nico Hoerner').filter(x => x.s === 'n').length };
  });
  ok('strip: finished day and a single set are green', st.D['12-07'] === 'd' && st.D['12-14'] === 'd' && st.D['12-15'] === 'd', st.D);
  ok('strip: opened only is yellow, not opened is red (today too)', st.D['12-10'] === 'v' && st.D['12-11'] === 'n' && st.D['12-16'] === 'n', st.D);
  ok('strip: before tracking is gray, no plan is a dash, never a false red', st.D['12-09'] === 'u' && st.D['12-12'] === 'o' && st.un === 0, st);
  ok('strip: nothing drawn without a program', await p.evaluate(() => dzStrip('Dansby Swanson') === ''));

  // type floor on the main pages
  const small = {};
  for (const pg of ['today', 'team', 'spring', 'inbox', 'dashboard', 'program', 'programs']) {
    await p.evaluate(x => enterApp(x), pg); await wait(400);
    small[pg] = await p.evaluate(() => [...document.querySelectorAll('.content *, .sidebar *')].filter(e => e.offsetParent && !e.closest('#calendarGrid') && !e.classList.contains('ap-info') && [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()) && parseFloat(getComputedStyle(e).fontSize) < 12 && parseFloat(getComputedStyle(e).fontSize) > 0).map(e => e.className + '|' + e.textContent.slice(0, 30) + '|' + getComputedStyle(e).fontSize).slice(0, 4));
  }
  ok('no text under 12 px', Object.values(small).every(x => !x.length), small);

  // Team fits a laptop with every column at its fullest (real rows are wider than bare test rows)
  const fit = await p.evaluate(async () => {
    const f = tvRow; window.tvRow = function () { const r = f.apply(this, arguments); if (r && r.st && r.st.row) Object.assign(r, { w0: 1256, w1: 1182, loadChg: .06, rpe: { n: 6, k: 4, pct: .67 }, inProgress: true, never: false, notLogging: true, gap: 9, ending: true, fin: Object.assign({}, r.fin, { last: Date.now() - 864e5, lastAuto: true }), jump: { v: 47.6, date: '2026-09-15', vsNorm: 7.4, band: 2, rsi: { v: .63, vsNorm: 1 } } }); return r; };
    enterApp('team'); await new Promise(r => setTimeout(r, 300)); const c = document.querySelector('.tv-card'), o = { sw: c.scrollWidth, cw: c.clientWidth, full: /1,256/.test(c.innerText) && /RPE 4\/6/.test(c.innerText), acts: document.querySelectorAll('.tv-act .ap-btn').length };
    window.tvRow = f; return o;
  });
  ok('Team fits 1126 px with full rows, buttons on screen', fit.full && fit.acts >= 3 && fit.sw <= fit.cw + 1, fit);

  // pages open at the top
  const top = await p.evaluate(async () => { enterApp('dashboard'); await new Promise(r => setTimeout(r, 400)); window.scrollTo(0, 900); const was = window.scrollY; enterApp('spring'); return { was, now: window.scrollY }; });
  ok('a new page opens at the top', top.now === 0, top);

  // Plan: one menu, tools reachable, one solid button
  await p.evaluate(() => { PB_STATE.weekData = []; planTool('builder'); pbRenderDayGrid(true); }); await wait(300);
  const solid = () => p.evaluate(() => [...document.querySelectorAll('#page-program button')].filter(e => e.offsetParent && getComputedStyle(e).backgroundColor === 'rgb(255, 106, 19)').map(e => e.textContent.trim()));
  const s0 = await solid(); ok('empty builder: New block is the one solid button', s0.length === 1 && /New block/.test(s0[0]), s0);
  await p.evaluate(w => { PB_STATE.weekData = w; PB_STATE.athlete = 'Nico Hoerner'; pbRenderWeekTabs(); pbRenderDayGrid(true); }, weekData); await wait(300);
  const s1 = await solid(); ok('open program: Send is the one solid button', s1.length === 1 && /Send/.test(s1[0]), s1);
  const w = await p.evaluate(() => { const g = document.getElementById('pb-day-grid').getBoundingClientRect(), c = document.getElementById('page-program').getBoundingClientRect(); return { g: g.width, c: c.width }; });
  ok('week grid is full width', w.g >= w.c - 4, w);
  await L.shot(p, 'design', 'plan', { fullPage: true });
  const menu = await p.evaluate(async () => { const o = {}; for (const k of ['annual', '1rm', 'library', 'rtp', 'workload']) { [...document.querySelectorAll('#plan-subtabs button')].find(b => b.getAttribute('onclick').includes("'" + k + "'")).click(); await new Promise(r => setTimeout(r, 200)); o[k] = document.getElementById('prog-tab-' + k).offsetParent !== null && document.querySelectorAll('#plan-subtabs .on').length === 1; } planOpen('calendar'); planTool('builder'); o.back = currentPage === 'program' && document.getElementById('prog-tab-builder').offsetParent !== null; return o; });
  ok('every Plan tool opens from the one menu', Object.values(menu).every(Boolean), menu);
  const cal = await p.evaluate(async () => { planOpen('calendar'); await new Promise(r => setTimeout(r, 500)); const g = document.querySelector('.cal-grid-month'), r = g.getBoundingClientRect(); return { right: Math.max(...[...g.children].map(x => x.getBoundingClientRect().right)), edge: r.right, win: innerWidth }; });
  ok('calendar: Sunday is on screen', cal.right <= cal.edge + 1 && cal.right <= cal.win, cal);

  // photo: initials first, then his upload (small JPEG, synced key); anything that isn't an image is ignored
  const ph = await p.evaluate(async () => {
    const before = dzAvatar('Nico Hoerner', 40), cv = document.createElement('canvas'); cv.width = 600; cv.height = 900; cv.getContext('2d').fillRect(0, 0, 600, 900);
    const blob = await new Promise(r => cv.toBlob(r, 'image/png')); dzPhotoRead('Nico Hoerner', blob); await new Promise(r => setTimeout(r, 500));
    const src = dzPhotos()['Nico Hoerner'] || '', after = dzAvatar('Nico Hoerner', 40); const m = dzPhotos(); m['Matt Shaw'] = 'x" onerror="alert(1)'; localStorage.setItem(DZ_PHOTO_KEY, JSON.stringify(m)); const bad = dzAvatar('Matt Shaw', 40);
    dzPhotoSave('Nico Hoerner', null); return { before: />NH</.test(before), jpeg: /^data:image\/jpeg/.test(src), size: src.length, after: /<img/.test(after), bad: /onerror|<img/.test(bad), gone: !dzPhotos()['Nico Hoerner'] };
  });
  ok('photo: initials → upload → removed; bad data never drawn', ph.before && ph.jpeg && ph.size < 40000 && ph.after && !ph.bad && ph.gone, ph);

  // verdict: only claims a change beyond the smallest worthwhile change
  const v = await p.evaluate(() => {
    const ys = ['2024', '2025', '2026'], cells = a => ({ 2024: { v: a[0] }, 2025: { v: a[1] }, 2026: { v: a[2], tag: 'MLB 74th' } });
    const mk = (s, j) => ({ sections: [{ title: 'Speed', rows: [{ label: 'Sprint speed', unit: 'ft/s', dec: 1, swc: .2, cells: cells(s) }] }, { title: 'Jump (CMJ)', rows: [{ label: 'Jump height · season avg', unit: 'cm', dec: 1, swc: 1, cells: cells(j) }, { label: 'Peak power / BM · season avg', unit: 'W/kg', dec: 1, swc: null, cells: cells([60, 61, 62]) }] }] });
    const t = h => { const d = document.createElement('div'); d.innerHTML = h; return d.innerText.replace(/\s+/g, ' ') || d.textContent; };
    return { a: t(dzVerdict('Nico Hoerner', { seasons: { 2026: { g: 159 } }, il: [] }, ys, mk([28.4, 28.6, 28.3], [50, 52, 53]))), b: t(dzVerdict('X', null, ys, mk([28.9, 28.6, 28.3], [50, 50, 50.2]))), none: dzVerdict('X', null, ys, { sections: [] }) };
  });
  ok('verdict says what is real and stays quiet on what it cannot judge', /Jump is up\. Speed is holding steady\./.test(v.a) && !/[Pp]ower is/.test(v.a) && /159/.test(v.a) && /Speed is down\. Jump is holding steady\./.test(v.b) && v.none === '', v);

  // pain: resolved stops showing it everywhere; a new report shows again
  const pain = await p.evaluate(async () => {
    const id = tvPain('Nico Hoerner').id; phResolve(id, 'Nico Hoerner'); const after = tvPain('Nico Hoerner'), inbox = !!INBOX_DONE[id];
    const r = PROGRAM_ROWS.find(x => x.athlete === 'Nico Hoerner'); r.log['day:1-1'] = { done: true, date: '2026-12-15', t: Date.now(), pain: { areas: ['Calf'], level: 2 } };
    const again = tvPain('Nico Hoerner'); delete r.log['day:1-1']; return { after, inbox, again: again && again.txt };
  });
  ok('pain resolved clears it; a new report shows', pain.after === null && pain.inbox && pain.again === 'Calf', pain);
  ok('no page errors', !c.errors.length, c.errors);
  console.log(JSON.stringify(R, null, 1));
  const f = Object.keys(R).filter(k => R[k] !== 'PASS'); console.log(f.length ? 'SOME FAILED' : 'ALL PASSED');
  await b.close(); srv.close(); process.exit(f.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
