// Builder for coaches (js/pb-context.js, pb-write.js, pb-group.js): last time, week totals, checks, dates,
// type-in boxes, set schemes, saved blocks, select rows, compare athletes
const L = require('./lib');
const wait = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (c, m, x) => { console.log((c ? 'PASS ' : 'FAIL ') + m + (x !== undefined && !c ? ' → ' + JSON.stringify(x).slice(0, 900) : '')); if (!c) fails++; };
const lift = (name, pair, sets, reps, load, rest, o) => Object.assign({ type: 'lift', name, pair, sets, reps, load, tempo: '2010', rest, notes: '' }, o || {});
const spd = (name, cat, pair, sets, reps, distance, pct) => ({ type: 'speed', name, cat, pair, sets, reps, distance, pct, rest: '2:00', notes: '' });
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
// The problems found in a real block: no max, 5:00 rests, a deload that isn't, a 39 → 52 set day, sprints +25%
function block() {
  const W = [0, 1, 2, 3].map(w => {
    const dl = w === 2, n = [3, 4, 2, 3][w] + '';
    const d = { Mon: [{ blockType: 'speed', label: 'Max velocity', exercises: [spd('Build-Fly-Float-Fly', 'Max Velocity Running', 'A', '3', '1', [40, 50, 40, 60][w] + 'yd', ['90%', '92%', '85%', '95%'][w]), spd('Sled Pull Sprint', 'Acceleration', 'B', '2', '1', '15yd', 'Moderate')] },
      { blockType: 'lift', label: 'Max', exercises: [lift('Belt Squat', 'A', '4', '3,2,2,2', ['85%', '89%', '75%', '93%'][w], ':20', { arFrom: 'Back Squat' }), lift('Depth Jump', 'A', '4', '3', 'BW', '3:00'),
        lift('DB Bench Press', 'B', '4', '3,2,2,2', ['80%', '85%', '75%', '90%'][w], ':20', { setLoads: dl ? [.8, .9, 1] : [.8, .9, .95, 1] }), lift('Ug Barbell Row', 'B', '3', '5', ['60%', '65%', 'RPE 8', '70%'][w], '2:00')] }],
    Fri: [{ blockType: 'lift', label: 'Assistance', exercises: ['RFE Split Squat (DB)', 'Lat Pulldown', 'DB Hammer Curl', 'Rope Pushdown'].map((x, i) => lift(x, 'ABCD'[i >> 1], n, '8', 'RPE 7', '1:00')).concat([lift('MB Side Toss', 'C', '4', '3ea', '', '5:00'), lift('Band TKE (toe up)', 'C', '3', '15ea', 'BW', '5:00')]) }] };
    return { week: w + 1, isDeload: dl, label: 'W' + (w + 1) + (dl ? ' Deload' : ''), progMod: { label: 'W' + (w + 1), sets: 1, reps: 1, load: 1 }, days: DAYS.map(x => ({ day: x, type: d[x] ? 'lift' : 'off', label: d[x] ? x + ' work' : 'OFF', blocks: d[x] || [] })) };
  });
  return { athlete: 'Nico Hoerner', phase: 'realization', weeks: 4, progression: 'linear', activeWeek: 0, weekData: W, arApplied: { athlete: 'Michael Busch', swaps: [['Back Squat', 'Belt Squat', '']] } };
}
(async () => {
  const srv = await L.serve(process.argv[2] || L.ROOT, 8951), base = 'http://localhost:8951';
  // An earlier program with logged sets and one auto-filled lift
  const past = new Date(Date.now() - 12 * 864e5); while (past.getDay() !== 1) past.setDate(past.getDate() - 1);
  const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const old = { startDate: iso(past), weekData: [{ week: 1, days: DAYS.map(x => ({ day: x, type: x === 'Mon' ? 'lift' : 'off', label: x, blocks: x === 'Mon' ? [{ blockType: 'lift', label: 'L', exercises: [lift('DB Bench Press', 'A', '3', '4', '80%', '2:00'), lift('Lat Pulldown', 'B', '2', '10', 'RPE 7', '1:00'), lift('Ug Barbell Row', 'B', '3', '5', '70%', '1:00')] }] : [] })) }] };
  const log = { 'day:0-0': { done: true, rpe: 8, min: 60 } }; [85, 85, 85].forEach((w, s) => log['0-0-0-0-' + s] = { done: true, weight: w, actual_reps: 4, t: 1 }); [0, 1, 2].forEach(s => log['0-0-0-2-' + s] = { done: true, auto: true });
  const db = L.makeDB({ athlete_programs: [{ id: '900', athlete: 'Nico Hoerner', name: 'Old', pb_state: JSON.stringify(old), completion_log: log, updated_at: new Date().toISOString() }] });
  const b = await L.launch(), p = (await L.device(b, db, base)).page, errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.setViewportSize({ width: 1440, height: 1000 });
  await L.boot(p, base, 3500);
  await p.evaluate(async s => { enterApp('program'); await loadProgramRows(); ATHLETE_1RM['Nico Hoerner'] = { 'DB Bench Press': 110, 'Db Bench Press': 110, 'BB Row': 275 }; PB_STATE = s; pbRenderWeekTabs(); pbRenderDayGrid(); pbOpenDay(0, 0); }, block());
  await wait(500); await L.shot(p, 'builder-coach', '01-editor');

  // ── 1 last time
  const last = await p.evaluate(() => [...document.querySelectorAll('.pbc-last')].map(x => x.textContent));
  ok(last.some(x => /^Last [A-Z][a-z]+ \d+: 3×4 @ 85.* · session RPE 8$/.test(x)), 'last logged sets and session RPE under the row', last);
  ok(last.some(x => /^Last written .*3×5.*done as written/.test(x)), 'auto-filled sets say "done as written", not a lifted weight', last);
  // ── 2 totals
  const tot = await p.evaluate(() => document.getElementById('pbc-totals').innerText);
  ok(/Lift sets 34/.test(tot) && /Squat 4/.test(tot) && /Push 4/.test(tot) && /Pull 6/.test(tot) && /Sprint yd 90%\+ 120/.test(tot), 'week totals', tot);
  await p.evaluate(() => { pbSelectWeek(1); }); await wait(200);
  ok(await p.evaluate(() => [...document.querySelectorAll('#pbc-totals .pbc-hot')].some(x => x.textContent === '+25%')), 'a 25% sprint jump is red');
  await p.evaluate(() => { PBC.all = true; pbcRenderTotals(); }); ok(await p.evaluate(() => document.querySelectorAll('#pbc-all tr').length === 5), 'all weeks table');
  ok(!(await p.evaluate(() => /Muscles:/.test(document.getElementById('pb-session-editor').innerText))), 'muscle list gone');
  // ── 3 checks
  const iss = await p.evaluate(() => pbcIssues(PB_STATE).map(i => [i.lvl, 'W' + (i.wi + 1), i.msg].join(' ')));
  const has = (re, m) => ok(iss.some(x => re.test(x)), 'check: ' + m, iss);
  has(/red .*Michael Busch's exercises \(Belt Squat\).*for Nico Hoerner/, "another athlete's exercises"); has(/Belt Squat is a main lift with no max/, 'main lift with no max');
  has(/red W3 DB Bench Press has 4 sets but weights for 3/, 'sets vs per-set weights'); has(/red W3 deload is harder than Week 2 — Ug Barbell Row goes from 65% to RPE 8/, 'deload harder than last week');
  has(/yellow W3 Belt Squat keeps Week 2/, 'deload keeps the main lift volume'); has(/red W1 5:00 rest on 2 accessory lifts = 35 min/, 'long accessory rest'); has(/red W2 23 lift sets, up from 19/, 'day set jump'); has(/high-speed distance 120 → 150 yd.*\+25%/, '10% sprint rule');
  const oldIss = iss.filter(x => !/[❓📝📈]/.test(x));
  ok(!oldIss.some(x => /W4 .*deload/.test(x)) && !oldIss.some(x => /Depth Jump/.test(x)), 'contrast rest and full weeks are not flagged', oldIss);
  const auto = await p.evaluate(() => { const st = JSON.parse(JSON.stringify(PB_STATE)); const L = pbcIssues(st); const h = L.find(i => /high-speed distance 120/.test(i.msg)), t = L.find(i => /23 lift sets/.test(i.msg)); pbcFix(st, h.fix); pbcFix(st, t.fix); return { hsd: mrWeekSpeed(st.weekData[1]).hsd.Mon, sets: pbcDayStats(st.weekData[1].days[4]).sets, main: st.weekData[1].days[0].blocks[1].exercises[0].sets }; });
  ok(auto.hsd <= 132 && auto.hsd >= 100 && auto.sets <= 22 && auto.main === '4', 'one-click fixes: sprint yards to +10%, sets to +20% (main lifts untouched)', auto);
  ok(await p.evaluate(() => { const t = document.getElementById('pb-checks').innerText; return /program check/.test(t) && !/passed/.test(t); }), 'sidebar no longer says passed');
  await p.evaluate(() => pcOpen(false)); await wait(200); await L.shot(p, 'builder-coach', '02-check');
  const fixed = await p.evaluate(() => { pcFixAll(0); pcClose(); const W = PB_STATE.weekData; return { squat: W[0].days[0].blocks[1].exercises[0].name, dl: W[2].days[0].blocks[1].exercises[2], rest: W[0].days[4].blocks[0].exercises.slice(-2).map(e => e.rest), left: pbcIssues(PB_STATE).map(i => i.msg) }; });
  ok(/Safety Bar Squat/.test(fixed.squat), "fix: Hoerner's own rules", fixed); ok(fixed.dl.sets === '3' && fixed.dl.reps === '3,2,2', 'fix: deload sets match the weights', fixed.dl); ok(fixed.rest.every(r => r === '1:00'), 'fix: rests', fixed.rest);
  // ── 8 dates
  await p.evaluate(() => { pbSelectWeek(0); const i = document.getElementById('pbc-start'); i.value = '2026-12-21'; i.dispatchEvent(new Event('change')); }); await wait(200);
  const cards = await p.evaluate(() => [...document.querySelectorAll('#pb-day-grid > div')].map(c => c.innerText.replace(/\n/g, ' ')));
  ok(/Dec 21/i.test(cards[0]) && /Dec 25/i.test(cards[4]) && /Christmas/i.test(cards[4]), 'dates and holidays on the cards', cards);
  ok(await p.evaluate(() => pbcIssues(PB_STATE).some(i => i.lvl === 'info' && /lands on Christmas/.test(i.msg) && i.wi === 0 && i.di === 4) && pbcIssues(PB_STATE).some(i => /New Year's Day/.test(i.msg) && i.wi === 1)), 'holiday notes');
  await L.shot(p, 'builder-coach', '03-dates');
  // ── 7 type-in boxes
  await p.evaluate(() => pbOpenDay(0, 0)); await wait(400);
  await p.evaluate(() => document.querySelector('[data-pbf="1-3-tempo"]').scrollIntoView({ block: 'center' })); await wait(300);
  await p.click('[data-pbf="1-3-tempo"]'); await wait(100); ok(await p.evaluate(() => document.querySelectorAll('#pbw-pop [data-v]').length > 8), 'list opens on click');
  await p.keyboard.type('20x0'); await p.keyboard.press('Tab'); await wait(150);
  ok(await p.evaluate(() => document.activeElement.getAttribute('data-pbf')) === '1-3-rest', 'Tab moves to the next box after the redraw', await p.evaluate(() => document.activeElement.outerHTML.slice(0, 200)));
  await p.keyboard.type('90'); await p.keyboard.press('Tab'); await wait(150);
  await p.keyboard.type('say "go" <fast>'); await p.keyboard.press('Tab'); await wait(200);
  const typed = await p.evaluate(() => { const e = PB_STATE.weekData[0].days[0].blocks[1].exercises[3]; return [e.tempo, e.rest, e.notes, document.querySelector('[data-pbf="1-3-notes"]').value]; });
  ok(typed[0] === '20X0' && typed[1] === '1:30' && typed[2] === 'say "go" <fast>' && typed[3] === typed[2], 'tempo, rest and notes typed straight through', typed);
  await p.click('[data-pbf="1-3-load"]'); await p.keyboard.type('77'); await p.click('button[onclick="pbuToggleRow(\'1-3\')"]'); await wait(250);
  ok(await p.evaluate(() => PB_STATE.weekData[0].days[0].blocks[1].exercises[3].load === '77%' && !!PBU.open['1-3']), 'typing then clicking a button does both'); await p.evaluate(() => pbuToggleRow('1-3'));
  await p.click('[data-pbf="1-2-sets"]'); await p.keyboard.type('3'); await p.keyboard.press('Enter'); await wait(150);
  const s3 = await p.evaluate(() => { const e = PB_STATE.weekData[0].days[0].blocks[1].exercises[2]; return [e.sets, e.reps, e.setLoads, document.activeElement.getAttribute('data-pbf')]; });
  ok(s3[0] === '3' && s3[1] === '3,2,2' && s3[2].join() === '0.8,0.95,1' && s3[3] === '1-3-sets', 'fewer sets keeps the top weights; Enter goes down a row', s3);
  await p.click('[data-pbf="1-3-rest"]'); await p.click('#pbw-pop [data-v="2:30"]'); await wait(150);
  ok(await p.evaluate(() => PB_STATE.weekData[0].days[0].blocks[1].exercises[3].rest) === '2:30', 'picking from the list');
  await p.evaluate(() => pbUndo()); ok(await p.evaluate(() => PB_STATE.weekData[0].days[0].blocks[1].exercises[3].rest) === '1:30', 'undo');
  // ── 4 schemes
  const sch = await p.evaluate(() => { pbOpenDay(0, 0); pbwSchemeApply(1, 2, 'double'); const a = PB_STATE.weekData.map(w => w.days[0].blocks[1].exercises[2]).map(e => [e.load, e.sets, e.setLoads.length].join('/')); pbwSchemeApply(1, 2, 'intensification'); const x = PB_STATE.weekData.map(w => w.days[0].blocks[1].exercises[2]); return { a, b: x.map(e => e.sets + 'x' + e.reps + '@' + e.load), clean: x.every(e => !e.setLoads && e.tempo === '20X0') }; });
  ok(sch.a.join() === '85%/4/4,89%/4/4,80%/3/3,93%/4/4' && sch.b.join() === '3x6@75%,4x5@80%,3x5@75%,5x4@85%' && sch.clean, 'set schemes fill all four weeks with the deload', sch);
  await p.evaluate(() => pbwSchemeOpen(1, 2)); await wait(150); await L.shot(p, 'builder-coach', '04-scheme'); await p.evaluate(() => document.getElementById('pbw-scheme').remove());
  // ── 5 saved blocks
  await p.evaluate(() => { pbOpenDay(0, 4); pbwSaveBlock(0); document.getElementById('pbw-bn').value = 'Arm care'; document.getElementById('pbw-bs').click(); pbOpenDay(0, 2); pbwBlocksOpen(); }); await wait(150); await L.shot(p, 'builder-coach', '05-blocks');
  const blk = await p.evaluate(() => { document.getElementById('pbw-every').checked = true; document.querySelector('#pbw-blocks [data-add]').click(); const W = PB_STATE.weekData; return { n: W.map(w => (w.days[2].blocks[0] || { exercises: [] }).exercises.length), type: W[0].days[2].type, sets: W.map(w => w.days[2].blocks[0].exercises[4].sets), uid: W[0].days[2].blocks[0].exercises[0].uid, src: W[0].days[4].blocks[0].exercises[0].uid || 'none', key: JSON.parse(localStorage.getItem('cubs_sc_saved_blocks_v1')).length }; });
  ok(blk.n.join() === '6,6,6,6' && blk.type === 'lift' && blk.sets.join() === '4,4,2,4' && blk.uid !== blk.src && blk.key === 1, 'saved block into every week, lighter in the deload', blk);
  // ── 6 select rows
  await p.evaluate(() => { pbOpenDay(0, 4); pbwSelToggle(); pbwSelBlock(0); }); await wait(150); await L.shot(p, 'builder-coach', '06-select');
  const bulk = await p.evaluate(() => { const b = document.getElementById('pbw-bar'); b.querySelector('[data-bf="sets"]').value = '-1'; b.querySelector('[data-bf="rest"]').value = '45'; b.querySelector('#pbw-all').checked = true; pbwBulkApply(); const r = PB_STATE.weekData.map(w => w.days[4].blocks[0].exercises.slice(0, 2).map(e => e.sets + '/' + e.rest).join(' ')); pbwSelToggle(); return { r, bar: !!document.getElementById('pbw-bar') }; });
  ok(bulk.r.join() === '2/:45 2/:45,3/:45 3/:45,1/:45 1/:45,2/:45 2/:45' && !bulk.bar, 'many rows, every week, at once', bulk);
  // ── 9 compare athletes
  const cmp = await p.evaluate(() => {
    ATHLETE_1RM['Michael Busch'] = { 'DB Bench Press': 90, 'Db Bench Press': 90 }; PB_STATE.weekData[0].days[0].blocks[1].exercises[2].load = '80%';
    PBG.who = ['Nico Hoerner', 'Michael Busch']; pbgOpen(); const u = PB_STATE.weekData[0].days[0].blocks[1].exercises, cell = (n, i) => document.querySelector('td[data-n="' + n + '"][data-u="' + u[i].uid + '"]').innerText;
    return { base: u[0].name, busch: cell('Michael Busch', 0), nico: cell('Nico Hoerner', 0), lbs: [cell('Nico Hoerner', 2), cell('Michael Busch', 2)] };
  });
  ok(/Belt Squat/.test(cmp.busch) && /RPE 8/.test(cmp.busch) && /no max/.test(cmp.nico) && !/Belt/.test(cmp.nico) && /90\D/.test(cmp.lbs[0]) && /70\D/.test(cmp.lbs[1]), 'each athlete: his swaps and his pounds', cmp);
  await L.shot(p, 'builder-coach', '07-compare');
  const ov = await p.evaluate(() => {
    const u = PB_STATE.weekData[0].days[0].blocks[1].exercises[3]; PBG.edit = { n: 'Michael Busch', uid: u.uid }; pbgRender();
    document.getElementById('pbg-name').value = 'Lat Pulldown'; document.getElementById('pbg-load').value = 'r7'; pbgSave();
    const get = n => { const s = prepareForAthlete(PB_STATE, n, {}).st; return { names: s.weekData.map(w => w.days[0].blocks[1].exercises[3]).map(e => e.name + ' ' + e.load), leak: JSON.stringify(s).indexOf('pbgOv') >= 0 }; };
    const r = { b: get('Michael Busch'), n: get('Nico Hoerner'), base: PB_STATE.weekData[0].days[0].blocks[1].exercises[3].name, tpl: JSON.stringify(pbTemplateState(PB_STATE)).indexOf('pbgOv') < 0 }; pbgClose(); return r;
  });
  ok(ov.b.names.every(x => x === 'Lat Pulldown RPE 7') && ov.n.names.every(x => /Ug Barbell Row/.test(x)) && ov.base === 'Ug Barbell Row', 'a change for one athlete stays with him, every week', ov);
  ok(!ov.b.leak && !ov.n.leak && ov.tpl, "other athletes' changes never reach an athlete or a template", ov);
  // Send from here only opens the window, with the picks and the date
  db.log.length = 0;
  const send = await p.evaluate(async () => { pbgOpen(); pbgSend(); const w = ms => new Promise(r => setTimeout(r, ms)); await w(300); if (document.querySelector('#pc-modal > div')) pcSendAnyway(); await w(200); if (document.getElementById('pbu-loads')) pbuLoadsSend(); await w(300); const g = document.querySelector('#mr-gate .mr-send'); if (g) g.click(); await w(300); return { on: [...document.querySelectorAll('.push-ath:checked')].map(x => x.value).sort(), date: (document.getElementById('push-start-date') || {}).value }; });
  ok(send.on.join() === 'Michael Busch,Nico Hoerner' && send.date === '2026-12-21', 'Send opens with both checked on the chosen date', send);
  ok(!db.log.some(x => /(insert|upsert|update) athlete_programs/.test(x)), 'nothing sent until he confirms', db.log);
  await p.evaluate(() => { const c = document.getElementById('push-cancel'); if (c) c.click(); });
  // Speed targets
  const tg = await p.evaluate(() => { mtSetSpeedProfile('Nico Hoerner', 'fly10', 1.0); const f = (n, c, p) => { const e = { type: 'speed', name: n, cat: c, pct: p }; return mtRowTarget(e, mtSpeedZone(e), 9); }; return [f('Sled Pull Sprint', 'Acceleration', 'Moderate'), f('Steal Start (3 steps)', 'Acceleration', '90%'), f('Curved Sprint (1st to 3rd)', 'Max Velocity Running', '90%')]; });
  ok(tg[0] === '' && tg[1] === '' && tg[2] === '🎯 90% = 18.1 mph', 'no top-speed target on sleds and starts; runs use the written %', tg);
  // ── layout: no empty space beside the week or the day editor, at laptop and side-panel widths
  await p.evaluate(() => { pbgClose(); pbSelectWeek(0); pbOpenDay(0, 0); }); await wait(300);
  for (const w of [1440, 1126, 815]) {
    await p.setViewportSize({ width: w, height: 800 }); await wait(150);
    const g = await p.evaluate(() => { const r = e => e.getBoundingClientRect(), id = x => document.getElementById(x), grid = r(id('pb-day-grid')), pane = r(id('prog-tab-builder').firstElementChild), ed = r(id('pb-session-editor')), left = r(id('prog-tab-builder').firstElementChild.children[0]);
      const rows = {}; [...id('pb-day-grid').children].forEach(c => { const q = r(c), k = Math.round(q.top); rows[k] = Math.max(rows[k] || 0, q.right); });
      return { holes: Object.values(rows).filter(x => grid.right - x > 2).length, edL: Math.round(ed.left - pane.left), edR: Math.round(pane.right - ed.right), gap: Math.round(ed.top - grid.bottom), under: ed.top >= left.bottom - 1 }; });
    await p.evaluate(() => document.getElementById('pb-week-panel').scrollIntoView()); await L.shot(p, 'builder-coach', '01b-top-' + w);
    ok(!g.holes && g.edL === 0 && g.edR === 0 && g.gap <= 20 && g.under, 'no dead space at ' + w + ' px', g); await L.shot(p, 'builder-coach', '01b-layout-' + w);
  }
  // a long day lists everything when there is room beside the left panel
  await p.setViewportSize({ width: 1440, height: 1000 }); await wait(200);
  const full = await p.evaluate(() => { const d = PB_STATE.weekData[0].days[4].blocks[0], keep = d.exercises; d.exercises = keep.concat(keep); pbRenderDayGrid(true); const c = document.getElementById('pb-day-grid').children[4], x = [...c.querySelectorAll('.pbu-gx')], r = { all: x.length, shown: x.filter(e => e.offsetHeight).length, more: !!(c.querySelector('.pbu-gmore') || {}).offsetHeight }; d.exercises = keep; pbRenderDayGrid(true); return r; });
  ok(full.all >= 12 && full.shown === full.all && !full.more, 'long day card fills its height with the full list', full);
  // Narrow (side panel open): notes stay inside the editor
  await p.setViewportSize({ width: 1126, height: 763 }); await p.evaluate(() => pbOpenDay(0, 0)); await wait(300);
  const nar = await p.evaluate(() => { const e = document.getElementById('pb-session-editor').getBoundingClientRect(); return [...document.querySelectorAll('.pbw-notes')].every(n => { const r = n.getBoundingClientRect(); return r.width > 150 && r.right <= e.right; }); });
  ok(nar, 'notes fit a narrow window'); await L.shot(p, 'builder-coach', '08-narrow');
  // Building for B while the dropdown still shows A: the program is B's at once, and no check names A
  const sw = await p.evaluate(async () => {
    const zz = ms => new Promise(r => setTimeout(r, ms)), sel = document.getElementById('pb-athlete'), names = [...sel.options].map(o => o.value).filter(v => PLAYERS[v]);
    const A = 'Nico Hoerner', B = names.find(n => n !== A && !isPitcherPos(PLAYERS[n].pos)), red = () => pbcIssues(PB_STATE).map(i => i.msg), page = () => ['pb-checks', 'pa-daybox', 'pb-session-editor'].map(i => { const e = document.getElementById(i); if (!e) return ''; const c = e.cloneNode(true); c.querySelectorAll('option').forEach(o => o.remove()); return c.textContent; }).join(' ');
    await new Promise(r => mtEnsure(r));
    sel.value = A; pbAthleteChanged(); await zz(100);
    mrBuildIntoBuilder({ athlete: B, phase: 'realization', weeks: 4, days: 4 });
    const out = { B, st: PB_STATE.athlete, sel: sel.value, name: document.getElementById('pb-program-name').value }; pbOpenDay(0, 0); await zz(500); out.a1 = page().includes(A);
    sel.value = A; sel.dispatchEvent(new Event('change')); await zz(500); out.toA = PB_STATE.athlete; pbOpenDay(0, 0); await zz(300); out.showsA = page().includes(A);
    sel.value = B; sel.dispatchEvent(new Event('change')); await zz(500); out.back = PB_STATE.athlete; out.staleA = page().includes(A); out.name2 = document.getElementById('pb-program-name').value; return out;
  });
  ok(sw.st === sw.B && sw.sel === sw.B && sw.name.includes(sw.B) && !sw.a1, 'a program built for B is his, whoever was picked before', sw);
  ok(sw.toA === 'Nico Hoerner' && sw.showsA && sw.back === sw.B && !sw.staleA && sw.name2.includes(sw.B), 'switching athlete refreshes the checks and the open day', sw);
  // Day across weeks: change the exercise in its row → every week, each week's numbers kept
  await p.setViewportSize({ width: 1126, height: 763 });
  const x0 = await p.evaluate(async () => {
    mrBuildIntoBuilder({ athlete: 'Nico Hoerner', phase: 'realization', weeks: 4, days: 4 }); await new Promise(r => setTimeout(r, 700));
    window._cue = 0; window.pbCueFor = async () => { window._cue++; return 'Test cue'; };
    XW.di = 0; xwToggle(true); const row = xwRows(0)[0].rows, ri = row.findIndex(r => r.name === 'Prowler Sprint');
    return { ri, rx: Object.values(row[ri].cells).map(c => c.ex.sets + 'x' + c.ex.reps + ' ' + c.ex.distance + ' ' + c.ex.pct) };
  });
  await p.click('.xw-name[data-xw="0-' + x0.ri + '"]'); await p.keyboard.type('steal start'); await wait(150); await L.shot(p, 'builder-coach', '09-xw-pick');
  await p.click('#pbu-pick .pbu-pi'); await wait(500);
  const x1 = await p.evaluate(() => { const r = xwRows(0)[0].rows.find(r => /Steal Start/.test(r.name)); return { n: r && Object.keys(r.cells).length, rx: r && Object.values(r.cells).map(c => c.ex.sets + 'x' + c.ex.reps + ' ' + c.ex.distance + ' ' + c.ex.pct), notes: r && Object.values(r.cells).map(c => c.ex.notes), gone: !/Prowler Sprint/.test(JSON.stringify(PB_STATE.weekData.map(w => w.days[0]))), cue: window._cue, open: !!document.getElementById('pbu-pick') }; });
  ok(x1.n === 4 && x1.rx.join() === x0.rx.join() && x1.gone && x1.cue === 1 && x1.notes.every(n => n === 'Test cue') && !x1.open, 'day across weeks: pick a new exercise → all 4 weeks, sets / reps / yards kept, one new cue', { x0, x1 });
  await p.click('.xw-name[data-xw="0-0"]'); await p.keyboard.type('zzz'); await p.keyboard.press('Escape'); await wait(100);
  const x2 = await p.evaluate(() => { const same = xwRows(0)[0].rows[0].name; pbUndo(); return { same, undo: /Prowler Sprint/.test(JSON.stringify(PB_STATE.weekData[0].days[0])) || (pbUndo(), /Prowler Sprint/.test(JSON.stringify(PB_STATE.weekData[0].days[0]))) }; });
  ok(/Dribbles/.test(x2.same) && x2.undo, 'Escape changes nothing; undo brings the old exercise back', x2);
  // Reload: the draft comes back with its athlete and name
  const nm = await p.evaluate(async () => { document.getElementById('pb-program-name').value = 'My block'; xwToggle(false); pbRenderDayGrid(); await new Promise(r => setTimeout(r, 1700));
    PB_STATE = Object.assign({}, PB_STATE, { athlete: '(Sandbox)', weekData: [] }); document.getElementById('pb-program-name').value = ''; pbSetMode('sandbox'); pbCheckAutoSaveRestore();
    return { mode: pbMode, ath: PB_STATE.athlete, sel: document.getElementById('pb-athlete').value, name: document.getElementById('pb-program-name').value }; });
  ok(nm.mode === 'athlete' && nm.ath === 'Nico Hoerner' && nm.sel === 'Nico Hoerner' && nm.name === 'My block', 'a restored draft keeps its athlete and name', nm);
  ok(!errs.length, 'no page errors', errs);
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); await b.close(); srv.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
