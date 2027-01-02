// Team Week, status strip, body weight, rehab dates, What Moves Together
// node tests/e2e/ivy-ideas-test.js [root] [port]
const L = require('./lib');
const wait = ms => new Promise(r => setTimeout(r, ms));
const root = process.argv[2] || L.ROOT, port = +(process.argv[3] || 8909);
const NOW = '2026-12-16T15:00:00';   // Wednesday
(async () => {
  const srv = await L.serve(root, port), base = 'http://localhost:' + port, b = await L.launch();
  const day = (dn, i) => ({ day: dn, type: i > 4 ? 'off' : 'lift', label: 'Lift ' + (i + 1) + ' · Upper', blocks: i > 4 ? [] : [{ blockType: 'lift', label: 'Lift', exercises: [{ type: 'lift', name: 'DB Bench Press', pair: 'A', sets: '3', reps: '8', load: '70%' }] }] });
  const wk = n => Array.from({ length: n }, (_, w) => ({ week: w + 1, label: 'W' + (w + 1), days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day) }));
  const row = (id, athlete, start, n, log) => ({ id, athlete, name: 'Block ' + id, pb_state: { athlete, weeks: n, startDate: start, weekData: wk(n) }, completion_log: log || {}, created_at: start + 'T12:00:00Z', updated_at: start + 'T12:00:00Z' });
  const at = d => ({ done: true, date: d, t: new Date(d + 'T18:00:00').getTime(), rpe: 6, min: 60 });
  const db = L.makeDB({ athlete_programs: [row('n1', 'Nico Hoerner', '2026-12-07', 2, { 'day:1-0': at('2026-12-14'), 'open:2026-12-15': { t: 1 } }), row('b1', 'Michael Busch', '2026-12-14', 4), row('b2', 'Michael Busch', '2027-01-11', 2)] });
  const R = {}, ok = (k, c, i) => { R[k] = c ? 'PASS' : 'FAIL ' + JSON.stringify(i === undefined ? '' : i).slice(0, 600); };
  const c = await L.device(b, db, base), p = c.page, errs = []; p.on('pageerror', e => errs.push(e.message));
  await c.ctx.addInitScript(T => { const D = Date; window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(T); } static now() { return T; } }; }, new Date(NOW).getTime());
  await p.setViewportSize({ width: 1126, height: 800 });
  await L.boot(p, base, 3000);
  // ── Team Week
  const w = await p.evaluate(async () => {
    DZ_OPEN_FROM = '2026-12-10'; await loadProgramRows(); planOpen('week'); await new Promise(r => setTimeout(r, 500)); const rows = () => [...document.querySelectorAll('.tw-g tbody tr')], of = n => rows().find(r => r.innerText.includes(n));
    const o = { tab: !!document.querySelector('#plan-subtabs .on') && document.querySelector('#plan-subtabs .on').textContent, n: rows().length, nico: [...of('Nico Hoerner').querySelectorAll('.tw-c')].map(x => x.className.replace('tw-c ', '')), off: of('Nico Hoerner').querySelectorAll('.tw-off').length, end: /nothing next/.test(of('Nico Hoerner').innerText), busch: /nothing next/.test(of('Michael Busch').innerText), text: of('Nico Hoerner').querySelector('.tw-c').innerText };
    const s = document.querySelector('.tw-scroll'); o.fit = s.scrollWidth <= s.clientWidth + 1;
    of('Nico Hoerner').querySelector('.tw-c').click(); o.modal = /DB Bench Press/.test((document.getElementById('tw-modal') || {}).innerText); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); o.closed = !document.getElementById('tw-modal');
    twSet('show', 'ending'); o.ending = rows().map(r => r.querySelector('.tw-n').textContent); twSet('show', 'none'); o.none = rows().length; twSet('show', 'work'); twSet('off', 1); o.next = rows().map(r => r.querySelector('.tw-n').textContent); o.future = [...new Set([...document.querySelectorAll('.tw-c')].map(x => x.className))]; twSet('off', 0);
    enterApp('today'); o.hidden = !document.getElementById('page-week').offsetParent; return o;
  });
  ok('Team Week: a Plan tab, one row per athlete with work', /Team Week/.test(w.tab) && w.n === 2, w);
  ok('day boxes: logged, opened, not opened, still to come (before tracking = no verdict)', w.nico[0] === 'd' && w.nico[1] === 'v' && w.nico[2] === 'n' && w.nico[3] === 'f' && w.off === 2, w.nico);
  ok('box says theme and main lift, without the lift number', /^Upper\s+DB Bench Press 70%\s+1 exercise$/.test(w.text), w.text);
  ok('block ending with nothing next is called out; a queued block is not', w.end && !w.busch && w.ending.join() === 'Nico Hoerner', w);
  ok('session opens and closes', w.modal && w.closed); ok('next week: only who has work, nothing judged', w.next.join() === 'Michael Busch' && w.future.join() === 'tw-c f', w);
  ok('fits a laptop, leaves with the page', w.fit && w.hidden && w.none > 2, w);
  // ── Body weight + strip
  const bw = await p.evaluate(() => {
    const T = (d, lb, x) => ({ d, t: 'CMJ', n: 3, v: Object.assign({ bw: lb, jh: 50 }, x) }), set = L => { JP.data = { scaled: true, agg: 'best2', players: { 'Nico Hoerner': L } }; SCI.cache = null; };
    const pre = ['2026-10-20', '2026-10-27', '2026-11-03', '2026-11-10', '2026-11-17', '2026-11-24'].map((d, i) => T(d, 200 + (i % 2)));
    const S = L => { set(pre.concat(L)); const b = bwState('Nico Hoerner'); return { fast: b.fast, real: b.real, say: bwSay(b) }; };
    const o = { steady: S([T('2026-12-08', 201), T('2026-12-10', 200)]), real: S([T('2026-12-08', 192), T('2026-12-10', 191)]), one: S([T('2026-12-10', 192)]), fast: S([T('2026-12-08', 201), T('2026-12-10', 191)]) };
    enterApp('dashboard'); selectPlayer('Nico Hoerner'); psDraw(); const bx = () => [...document.querySelectorAll('.ps-b')]; o.boxes = bx().map(x => x.innerText.replace(/\s*\n\s*/g, ' | '));
    bx()[3].click(); o.chart = !!document.querySelector('.ps-bw svg path'); bx()[3].click(); o.shut = !document.querySelector('.ps-bw'); return o;
  });
  ok('weight: steady / real with two weigh-ins / one alone is not enough / a 3-day drop = check the scale', !bw.steady.real && /^Steady/.test(bw.steady.say) && bw.real.real && !bw.one.real && /Weigh him again/.test(bw.one.say) && bw.fast.fast && !bw.fast.real && /Check the scale/.test(bw.fast.say), bw);
  ok('strip: five boxes for the athlete on screen', bw.boxes.length === 5 && /Available/.test(bw.boxes[0]) && /Upper \| Not opened yet/.test(bw.boxes[1]) && /^Jump testing/.test(bw.boxes[2]) && /191\.0 lb/.test(bw.boxes[3]) && /None active/.test(bw.boxes[4]), bw.boxes);
  ok('weight box opens the chart and closes it', bw.chart && bw.shut);
  // ── Profile is the landing tab; Year in Review is its own tab
  const pf = await p.evaluate(async () => {
    const z = ms => new Promise(r => setTimeout(r, ms)), tab = () => document.querySelector('#mwTabs .mw-tab.on, #mwTabs .mw-tab.active'), o = {};
    enterApp('team'); enterApp('dashboard'); await z(300); const el = document.getElementById('dash-profile');
    o.first = document.querySelector('#mwTabs .mw-tab').textContent; o.cur = currentDashTab; o.boxes = el.querySelectorAll('.ptb-d').length; o.last = el.querySelector('.ptb-r').innerText; o.text = el.innerText; o.yr = !!document.getElementById('dash-review').offsetParent;
    o.week = /week 2 of 2 · ends Dec 18/.test(el.innerText) && /Nothing queued/.test(el.innerText);
    psTab('review'); await z(300); o.rev = !!document.getElementById('dash-review').offsetParent && !el.offsetParent; enterApp('team'); enterApp('dashboard'); await z(200); o.back = currentDashTab;
    psTab('jumps'); enterApp('team'); enterApp('dashboard'); o.keep = currentDashTab; psTab('review'); const pit = Object.keys(PLAYERS).find(n => isPitcherPos(PLAYERS[n].pos)); selectPlayer(pit); await z(200); o.pit = currentDashTab; selectPlayer('Nico Hoerner'); psTab('profile'); return o;
  });
  ok('athlete page opens on Profile: his week and last sessions', pf.first === 'Profile' && pf.cur === 'profile' && pf.boxes === 7 && /Dec 14[\s\S]*Upper[\s\S]*RPE 6 · 60 min/.test(pf.last) && pf.week && !pf.yr, pf);
  ok('Year in Review opens on its own tab and never stays the landing tab', pf.rev && pf.back === 'profile' && pf.keep === 'jumps' && pf.pit === 'profile', pf);
  // ── Rehab dates
  const rd = await p.evaluate(async () => {
    const ph = n => ({ index: 0, name: n, status: 'active', criteria: [], exercises: [] });
    RTP_DATA['Nico Hoerner'] = [{ id: 'r1', athlete: 'Nico Hoerner', injury: 'Hamstring strain', severity: 'Grade 1', mechanism: 'Sprint', status: 'active', created: '2026-12-01', currentPhase: 0, phases: [ph('Protect'), ph('Load')] }];
    const o = {}, tod = () => { enterApp('today'); renderToday(); return document.getElementById('page-today').innerText; };
    o.noDate = /No expected return date/.test(tod());
    rdOpen('Nico Hoerner'); await new Promise(r => setTimeout(r, 400)); o.card = !!document.querySelector('#rtp-detail #rd-card');
    rdSet('expReturn', '2027-02-01'); rdSet('outlook', 'on'); document.getElementById('rd-what').value = 'MD follow-up <b>x</b>'; document.getElementById('rd-date').value = '2026-12-10'; rdAdd();
    o.esc = !document.querySelector('#rd-card .rd-m b'); o.saved = JSON.parse(localStorage.getItem(RTP_KEY))['Nico Hoerner'][0].miles.length; const t = tod(), need = t.indexOf('Needs you now'), wkI = t.indexOf('This week'), at = t.indexOf('MD follow-up'); o.now = at > need && at < wkI;
    enterApp('dashboard'); psDraw(); o.strip = [...document.querySelectorAll('.ps-b')].map(x => x.innerText.replace(/\s*\n\s*/g, ' | '));
    rdOpen('Nico Hoerner'); await new Promise(r => setTimeout(r, 300)); rdMile(RTP_DATA['Nico Hoerner'][0].miles[0].id); o.clear = !/MD follow-up|Rehab:/.test(tod()); return o;
  });
  ok('rehab: no return date is flagged; dates are kept on the protocol', rd.noDate && rd.card && rd.saved === 1 && rd.esc, rd);
  ok('overdue follow-up goes to Needs you now and clears when done', rd.now && rd.clear, rd);
  ok('strip shows rehab, phase and return date', /In rehab \| Hamstring/.test(rd.strip[0]) && /Phase 1 of 2, back Feb 1 \| MD follow-up/.test(rd.strip[4]), rd.strip);
  // ── What Moves Together: a real within-athlete link is found; differences BETWEEN athletes alone are not called one
  const dv = await p.evaluate(async () => {
    let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647 - .5; const P = {}; heRunsData = {};
    const mk = (n, base, link) => { P[n] = []; heRunsData[n] = []; for (let w = 0; w < 14; w++) { const d = sciAdd('2026-03-23', w * 14), up = Math.sin(w * 1.7); P[n].push({ d, t: 'CMJ', n: 3, v: { jh: base + 3 * up + rnd(), ppbm: base + 4 * rnd(), bw: 200 } }); for (let i = 0; i < 4; i++) heRunsData[n].push({ date: sciAdd(d, i), pos: 'Batter', context: 'GB', speed: base / 2 + link * .5 * up + rnd() * .3 }); } };
    mk('Nico Hoerner', 56, 1); mk('Michael Busch', 50, 1); mk('Matt Shaw', 53, 1); JP.data = { scaled: true, agg: 'best2', players: P }; SCI.cache = null; DV.cache = {};
    enterApp('dashboard'); switchDashTab('drives', document.querySelector('#dashTabs .tab-btn[onclick*="\'drives\'"]')); await new Promise(r => setTimeout(r, 200));
    const g = (x, y) => { const c = dvData(x, y); return { r: c.r, n: c.n, lvl: c.lvl }; }, o = { link: g('jh', 'spd'), noise: g('ppbm', 'spd'), none: g('jh', 'bat'), text: document.getElementById('dash-drives').innerText };
    dvWho('Michael Busch'); o.one = g('jh', 'spd'); return o;
  });
  ok('a true link is found, in the group and for one athlete', dv.link.lvl === 'yes' && dv.link.r > .7 && dv.one.lvl === 'yes', dv);
  ok('athletes who simply differ from each other do not make a link', dv.noise.lvl !== 'yes' && dv.none.lvl === 'few', dv);
  ok('plain words on the page', /Linked\. In weeks when/.test(dv.text) && /doesn't mean one causes the other/.test(dv.text), dv.text);
  ok('no text under 12 px on the new pages', await p.evaluate(async () => { let n = 0; for (const go of [() => planOpen('week'), () => enterApp('dashboard')]) { go(); await new Promise(r => setTimeout(r, 300)); n += [...document.querySelectorAll('#page-week *, #ps-strip *, #dash-profile *, #dash-drives *')].filter(e => e.offsetParent && [...e.childNodes].some(x => x.nodeType === 3 && x.data.trim()) && parseFloat(getComputedStyle(e).fontSize) < 12).length; } return n === 0; }));
  ok('no page errors', !errs.length, errs);
  let fail = 0; for (const k of Object.keys(R)) { console.log((R[k] === 'PASS' ? '✓ ' : '✗ ') + k + (R[k] === 'PASS' ? '' : ' — ' + R[k])); if (R[k] !== 'PASS') fail++; }
  console.log(fail ? fail + ' FAILED' : 'ALL PASSED');
  await b.close(); srv.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
