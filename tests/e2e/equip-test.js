const L = require('./lib');
const wait = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const root = process.argv[2] || L.ROOT; const srv = await L.serve(root, 8850); const base = 'http://localhost:8850';
  const db = L.makeDB({}); const b = await L.launch(); const d = await L.device(b, db, base); const p = d.page;
  const res = {}; const ok = (k, v) => { res[k] = v; console.log((v === true ? 'PASS ' : v === false ? 'FAIL ' : 'info ') + k + (typeof v === 'boolean' ? '' : ' = ' + JSON.stringify(v))); };
  await L.boot(p, base, 3000);
  const iso = off => p.evaluate(o => { const x = new Date(); x.setDate(x.getDate() + o); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); }, off);
  const from = await iso(-16), to = await iso(4);
  // a program with barbell lifts for Nico
  await p.evaluate(async ({ from, to }) => {
    const nav = [...document.querySelectorAll('.nav-btn')].find(x => /Program Builder/.test(x.textContent)); switchTab('program', nav);
    if (typeof arSetRules === 'function') arSetRules('Nico Hoerner', []);   // this suite tests equipment swaps only (athlete rules: athlete-rules-test.js)
    EQUIP['Nico Hoerner'] = { list: ['db', 'kb', 'bench', 'cable', 'bands', 'pullup', 'machines', 'field'], note: 'Hotel gyms', from, to, updated: new Date().toISOString() }; saveEquip();
    PB_STATE = { athlete: 'Nico Hoerner', phase: 'accumulation', weeks: 2, progression: 'linear', activeWeek: 0, weekData: [0, 1].map(w => ({ week: w + 1, label: 'W' + (w + 1), progMod: { sets: 1, reps: 1, load: 1 },
      days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(dn => ({ day: dn, type: dn === 'Sat' || dn === 'Sun' ? 'off' : 'lift', label: dn, blocks: dn === 'Sat' || dn === 'Sun' ? [] : [{ blockType: 'lift', label: 'A', exercises: [{ type: 'lift', name: 'Box Squat', cat: 'Squat Variations', pair: 'A1', sets: '4', reps: '4', load: '75%' }, { type: 'lift', name: 'BB Pendlay Row', cat: 'UB Horizontal Pull', pair: 'A2', sets: '3', reps: '6', load: '70%' }] }] })) })) };
    const sel = document.getElementById('pb-athlete'); if (sel) sel.value = 'Nico Hoerner';
    pbRenderWeekTabs(); pbRenderDayGrid();
  }, { from, to });
  let banner = await p.evaluate(() => document.getElementById('pb-equip-banner').innerText);
  ok('banner shows when his list is on (no start date yet → today)', /equipment list is on/.test(banner) && /Turn off/.test(banner));
  // dates of a send starting next Monday-ish: today+1 .. +12  → window covers only days up to `to`
  const sendAt = async (start) => p.evaluate(async (start) => {
    document.getElementById('pb-program-name').value = 'Equip Test ' + start;
    PB_STATE._savedProgId = null;
    pbAssignAndPush(); await new Promise(r => setTimeout(r, 400));
    if (document.querySelector('[onclick="pcSendAnyway()"]')) pcSendAnyway(); if (document.getElementById('pbu-loads')) pbuLoadsSend();
    await new Promise(r => setTimeout(r, 300));
    const inp = document.getElementById('push-start-date'); inp.value = start; inp.dispatchEvent(new Event('change'));
    const cb = [...document.querySelectorAll('.push-ath')].find(x => x.value === 'Nico Hoerner'); if (cb && !cb.checked) cb.click();
    document.getElementById('push-confirm').click(); await new Promise(r => setTimeout(r, 2000));
    const done = document.getElementById('push-done-btn'); if (done) done.click();
  }, start);
  const lastRow = () => { const r = db.T.athlete_programs[db.T.athlete_programs.length - 1]; const s = JSON.parse(r.pb_state); return s.weekData.map((w, wi) => w.days.map(dd => (dd.blocks[0] || { exercises: [] }).exercises.map(x => x.name + (x.swappedFrom ? '*' : '')).join('+')).join(' | ')); };
  const startIn = await iso(-2);   // week 1 starts 2 days ago → days up to +4 inside the window, week 2 mostly after
  await sendAt(startIn);
  const rows1 = lastRow();
  ok('send: days inside the trip are swapped', /\*/.test(rows1[0]));
  ok('send: days after the trip are as written', !/\*/.test(rows1[1]) && /Box Squat/.test(rows1[1]));
  ok('builder copy itself untouched by send', await p.evaluate(() => pbSwappedExercises(PB_STATE).length === 0));
  // turn off → full gym
  p._onDialog = dlg => dlg.accept();
  await p.evaluate(() => pbEquipTurnOff('Nico Hoerner'));
  banner = await p.evaluate(() => document.getElementById('pb-equip-banner').innerText);
  ok('after Turn off: banner says it has ended', /has ended/.test(banner) && !/Turn off/.test(banner));
  ok('list and notes kept', await p.evaluate(() => EQUIP['Nico Hoerner'].list.length === 8 && EQUIP['Nico Hoerner'].note === 'Hotel gyms'));
  await sendAt(await iso(0));
  ok('send after Turn off (starting today): nothing swapped', !lastRow().join(' ').includes('*'));
  // a program that already has swaps (like Monday's) → banner + undo
  const undo = await p.evaluate(() => {
    const ex = PB_STATE.weekData[0].days[0].blocks[0].exercises[0]; ex.swappedFrom = ex.name; ex.name = 'Pendulum Squat'; ex.swapLoc = 'auto';
    pbRenderDayGrid(); const t = document.getElementById('pb-equip-banner').innerText;
    pbUndoEquipSwaps(); return { t, after: PB_STATE.weekData[0].days[0].blocks[0].exercises[0].name, left: pbSwappedExercises(PB_STATE).length, t2: document.getElementById('pb-equip-banner').innerText };
  });
  ok('swapped program → banner names the swap', /1 exercise was swapped/.test(undo.t) && /Box Squat → Pendulum Squat/.test(undo.t));
  ok('Put back restores what you wrote', undo.after === 'Box Squat' && undo.left === 0 && !/swapped/.test(undo.t2));
  // equipment modal has dates
  const modal = await p.evaluate(() => { openEquipmentModal('Nico Hoerner'); const m = document.getElementById('equip-modal'); const r = { from: m.querySelector('#eq-from').value, to: m.querySelector('#eq-to').value, title: m.innerText.slice(0, 40) }; m.remove(); return r; });
  ok('equipment window shows the dates', !!modal.from && !!modal.to);
  ok('no errors', d.errors.length === 0); if (d.errors.length) console.log(d.errors);
  console.log(Object.values(res).filter(v => v === false).length ? 'SOME FAILED' : 'ALL PASSED');
  await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
