// Program Builder UX: loads step, quieter checks, week at a glance, compact rows, picker, names
const L = require('./lib'); const fs = require('fs');
const wait = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (c, m, x) => { console.log((c ? 'PASS ' : 'FAIL ') + m + (x !== undefined && !c ? ' → ' + JSON.stringify(x).slice(0, 400) : '')); if (!c) fails++; };
(async () => {
  const srv = await L.serve(process.argv[2] || L.ROOT, 8897); const base = 'http://localhost:8897';
  const db = L.makeDB({}); const b = await L.launch(); const d = await L.device(b, db, base); const p = d.page;
  await p.setViewportSize({ width: 1440, height: 900 });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('dialog', x => x.dismiss());
  await L.boot(p, base, 3500);
  const shot = async n => { await wait(300); await L.shot(p, 'builder', n); };
  await p.evaluate(() => enterApp('program'));
  await p.evaluate(() => { const bt = [...document.querySelectorAll('button')].find(x => x.offsetParent && /^\s*👤 Athlete\s*$/.test(x.textContent)); if (bt) bt.click(); else pbSetMode('athlete'); });
  await p.evaluate(() => { const el = document.getElementById('pb-athlete'); el.value = 'Nico Hoerner'; el.dispatchEvent(new Event('change')); });
  // ── template names
  await p.evaluate(() => { const bt = [...document.querySelectorAll('button')].find(x => /Browse Phase Templates/.test(x.textContent)); bt.click(); });
  await wait(800);
  await p.evaluate(() => { const q = document.getElementById('mt-q'); q.value = 'intensification'; q.dispatchEvent(new Event('input', { bubbles: true })); });
  await wait(500);
  const titles = await p.evaluate(() => [...document.querySelectorAll('.mt-open')].map(e => e.innerText.split('\n')[0]));
  ok(titles.length && titles.every(t => /\d-day/.test(t)), 'template titles carry the day count', titles);
  const pp = titles.filter(t => /Intensification — Position Player/.test(t));
  ok(new Set(pp).size === pp.length, 'Position Player templates are now distinguishable', pp);
  await shot('01-templates');
  // load the 4-day one
  await p.evaluate(() => { const r = [...document.querySelectorAll('.mt-load')].find(x => /Position Player.*4-day/.test(x.closest('div[style]').innerText)) || document.querySelector('.mt-load'); r.click(); });
  await wait(900);
  const sum = await p.evaluate(() => document.getElementById('pb-setup-summary-text').innerText);
  ok(/Intensification — Position Player/.test(sum) && !/transmutation|linear/.test(sum) && /days\/wk/.test(sum), 'setup card shows the template phase name', sum);
  // ── checks
  const checks = await p.evaluate(() => { const g = pbGroupChecks(pbCheckRules(PB_STATE), PB_STATE.weekData.length); return { raw: pbCheckRules(PB_STATE).map(x => x.msg), grouped: g.map(x => x.label), esd: PB_STATE.weekData[0].days.filter(d => d.type === 'esd').map(d => d.day) }; });
  ok(!checks.raw.some(m => checks.esd.some(dd => m.indexOf(' ' + dd + ':') > 0 && /speed block|pair|not paired/.test(m))), 'no order/pairing checks on ESD days', checks);
  ok(checks.grouped.length <= checks.raw.length, 'checks grouped', checks.grouped);
  const grp = await p.evaluate(() => pbGroupChecks([{ wi: 0, di: 5, level: 'info', msg: 'W1 Sat: pair A has one exercise' }, { wi: 1, di: 5, level: 'info', msg: 'W2 Sat: pair A has one exercise' }, { wi: 2, di: 5, level: 'info', msg: 'W3 Sat: pair A has one exercise' }, { wi: 3, di: 5, level: 'info', msg: 'W4 Sat: pair A has one exercise' }, { wi: 0, di: 0, level: 'warn', msg: 'W1 Mon: x' }], 4).map(x => x.label));
  ok(JSON.stringify(grp) === JSON.stringify(['Mon, W1: x', 'Sat, all 4 weeks: pair A has one exercise']), 'grouping label', grp);
  // ── week at a glance
  const grid = await p.evaluate(() => [...document.querySelectorAll('#pb-day-grid > div')].map(c => [...c.querySelectorAll('.pbu-gx')].map(x => x.innerText)));
  ok(grid.some(c => c.length >= 3), 'week grid lists exercise names', grid);
  await shot('02-week-grid');
  // click a lift name in Monday → opens the day at that row
  const jumped = await p.evaluate(() => { const x = document.querySelectorAll('#pb-day-grid > div')[0].querySelectorAll('.pbu-gx'); const t = x[x.length - 1]; const name = t.innerText.replace(/^[A-H]\d\s*/, ''); t.click(); return { name, open: PB_ACTIVE_DAY }; });
  await wait(500);
  const atRow = await p.evaluate(n => [...document.querySelectorAll('#pb-session-editor [data-pb-ex]')].some(i => i.value === n), jumped.name);
  ok(jumped.open && jumped.open.dayIdx === 0 && atRow, 'clicking a name opens that day', jumped);
  // ── compact editor
  const ed = await p.evaluate(() => {
    const e = document.getElementById('pb-session-editor');
    return {
      datalist: !!e.querySelector('datalist'), dots: e.querySelectorAll('button[onclick^="pbuToggleRow"]').length,
      sparkle: [...e.querySelectorAll('button[onclick^="pbGenerateExerciseNote"]')].length,
      method: !!e.querySelector('select[onchange^="pcPickMethod"]'),
      warnRows: [...e.querySelectorAll('div')].filter(x => /^⚠ no .* 1RM/.test(x.textContent.trim())).length,
      banner: (([...e.querySelectorAll('div')].find(x => /lifts? will show .* a % instead of lbs/.test(x.textContent) && x.querySelector('button')) || {}).innerText || ''),
      coverage: /No primary compound lift/.test(e.innerText), weekLines: [...e.querySelectorAll('div')].filter(x => /^W1 .*·\s+W2/.test(x.textContent.trim()) && !x.children.length).length
    };
  });
  ok(!ed.datalist, 'no 1,000-name datalist');
  ok(ed.dots > 3 && ed.sparkle === 0 && !ed.method, 'advanced tools behind ⋯', ed);
  ok(ed.warnRows === 0 && /Fix loads/.test(ed.banner), 'missing maxes rolled into one banner', ed);
  ok(!ed.coverage, 'clean/bench day has a main lift', ed);
  ok(ed.weekLines === 0, '4-week lines hidden by default', ed);
  await shot('03-day-compact');
  // open ⋯ on a lift row
  const liftBi = await p.evaluate(() => PB_STATE.weekData[0].days[0].blocks.findIndex(b => b.blockType !== 'speed' && b.blockType !== 'session-header' && b.exercises.length));
  await p.evaluate(bi => pbuToggleRow(bi + '-0'), liftBi); await wait(300);
  const panel = await p.evaluate(() => { const e = document.getElementById('pb-session-editor'); return { method: !!e.querySelector('select[onchange^="pcPickMethod"]'), sparkle: !!e.querySelector('button[onclick^="pbGenerateExerciseNote"]'), weeks: /W1 .*W2/.test((e.querySelector('[data-pbu-panel]') || {}).parentNode.innerText) }; });
  ok(panel.method && panel.sparkle && panel.weeks, '⋯ shows method, AI note, week line', panel);
  await shot('04-row-open');
  await p.evaluate(() => pbuToggleWeeks()); await wait(200);
  ok(await p.evaluate(() => [...document.querySelectorAll('#pb-session-editor div')].filter(x => /^W1 .*·\s+W2/.test(x.textContent.trim()) && !x.children.length).length > 3), 'week-by-week toggle shows the lines');
  await p.evaluate(() => pbuToggleWeeks());
  // ── picker
  const before = await p.evaluate(bi => PB_STATE.weekData[0].days[0].blocks[bi].exercises.map(e => e.pair), liftBi);
  await p.evaluate(bi => { const ex = PB_STATE.weekData[0].days[0].blocks[bi].exercises; ex.push({ type: 'lift', name: 'Lone Row', pair: 'Z', sets: '3', reps: '8' }); ex[ex.length - 1].pair = 'G'; pbOpenDay(0, 0); }, liftBi);
  await p.click('#pb-session-editor [onclick="pbAddEx(' + liftBi + ')"]'); await wait(400);
  const pick = await p.evaluate(bi => ({ pair: PB_STATE.weekData[0].days[0].blocks[bi].exercises.slice(-1)[0].pair, open: !!document.getElementById('pbu-pick'), chips: [...document.querySelectorAll('#pbu-pick button')].map(b => b.textContent) }), liftBi);
  ok(pick.pair === 'G', 'new row joins the open pair', { before, pick: pick.pair });
  ok(pick.open && pick.chips.indexOf('Push') >= 0 && pick.chips.indexOf('Hinge') >= 0, 'picker opens with pattern chips', pick.chips);
  await p.keyboard.type('bench', { delay: 20 }); await wait(250);
  const res = await p.evaluate(() => [...document.querySelectorAll('#pbu-pick .pbu-pi')].map(r => r.children[1].children[0].textContent));
  ok(res.length > 2 && res.every(r => /bench/i.test(r)), 'typing filters', res.slice(0, 8));
  await shot('05-picker');
  await p.keyboard.press('ArrowDown'); await p.keyboard.press('Enter'); await wait(400);
  const picked = await p.evaluate(bi => { const e = PB_STATE.weekData[0].days[0].blocks[bi].exercises.slice(-1)[0]; return { name: e.name, sets: e.sets, closed: !document.getElementById('pbu-pick') }; }, liftBi);
  ok(picked.name === res[1] && picked.closed, 'arrow + Enter picks', picked);
  ok(await p.evaluate(n => JSON.parse(localStorage.getItem('pb_recent_ex_v1'))[0] === n, picked.name), 'goes to recently used');
  // pattern + equipment filters
  await p.click('#pb-session-editor [onclick="pbAddEx(' + liftBi + ')"]'); await wait(300);
  await p.evaluate(() => { pbuPickPat('Hinge'); }); await wait(150);
  const hinge = await p.evaluate(() => [...document.querySelectorAll('#pbu-pick .pbu-pi')].map(r => r.children[1].children[1].textContent));
  const hingeOnly = hinge.slice(1);   // first block may be "recently used" filtered too
  ok(hingeOnly.length && hingeOnly.every(c => /Deadlift|Hamstring|Recently/i.test(c) || c === ''), 'pattern filter', hinge.slice(0, 10));
  await p.evaluate(() => { const s = document.querySelector('#pbu-pick select'); s.value = 'trapbar'; s.dispatchEvent(new Event('change')); }); await wait(150);
  const tb = await p.evaluate(() => [...document.querySelectorAll('#pbu-pick .pbu-pi')].map(r => r.children[1].children[0].textContent));
  ok(tb.length && tb.every(n => /trap|hex/i.test(n)), 'equipment filter', tb);
  ok(await p.evaluate(() => !!document.getElementById('pbu-pick')), 'picker stays open after the equipment select');
  await p.keyboard.press('Escape'); await wait(100);
  ok(await p.evaluate(() => !document.getElementById('pbu-pick')), 'Escape closes');
  // free text commits on blur
  await p.evaluate(bi => { pbAddEx(bi); }, liftBi); await wait(300);
  await p.keyboard.type('Custom Sled Drag Thing'); await p.evaluate(() => document.getElementById('pb-day-label-input').focus()); await wait(300);
  ok(await p.evaluate(bi => PB_STATE.weekData[0].days[0].blocks[bi].exercises.slice(-1)[0].name === 'Custom Sled Drag Thing', liftBi), 'free text commits on blur');
  // ── loads step
  const miss = await p.evaluate(() => pbuMissingLoads().map(x => x.name + ' | ' + x.why));
  ok(miss.length >= 3, 'missing loads found', miss);
  ok(!miss.some(m => /^Power Clean \| no Back Squat/.test(m)), 'Power Clean names its own max first', miss.filter(m => /Clean/.test(m)));
  const bb = await p.evaluate(() => ({ why: pbuWhy('Nico Hoerner', 'Barbell Bench Press'), canon: pbuCanonLift('Barbell Bench Press'), td: pbuCanonLift('Trap Bar Deadlift') }));
  ok(bb.canon === 'BB Bench Press' && /BB Bench Press 1RM/.test(bb.why) && bb.td === 'Trap Bar DL', 'Barbell Bench Press is the BB Bench max', bb);
  let pushed = 0; await p.evaluate(() => { window.__pushed = 0; window.showPushProgramModal = function () { window.__pushed++; }; });
  await p.evaluate(() => pbAssignAndPush()); await wait(500);
  const pcUp = await p.evaluate(() => { const m = document.getElementById('pc-modal'); return !!(m && m.innerHTML); });
  if (pcUp) { await p.evaluate(() => pcSendAnyway()); await wait(400); }   // Program Check runs first
  const modal = await p.evaluate(() => { const m = document.getElementById('pbu-loads'); return m ? m.innerText : ''; });
  ok(/Loads for Nico Hoerner/.test(modal) && /Send — \d+ still as %/.test(modal), 'Send opens the loads step', modal.slice(0, 300));
  await shot('06-loads');
  const L0 = await p.evaluate(() => pbuLoadsRender._list.map(x => x.name));
  // 1: enter a max for the first lift
  await p.evaluate(() => { document.getElementById('pbu-rm-0').value = '200'; pbuSaveMax(0); });
  const L1 = await p.evaluate(() => pbuLoadsRender._list.map(x => x.name));
  ok(L1.length < L0.length && L1.indexOf(L0[0]) < 0, 'saving a max resolves that lift', { L0, L1 });
  // the Barbell Bench row's max goes in as BB Bench Press and the name gets linked
  const bbi = await p.evaluate(() => pbuLoadsRender._list.findIndex(x => x.name === 'Barbell Bench Press'));
  if (bbi >= 0) {
    await p.evaluate(i => { document.getElementById('pbu-rm-' + i).value = '250'; pbuSaveMax(i); }, bbi);
    ok(await p.evaluate(() => { const r = resolve1RM('Nico Hoerner', 'Barbell Bench Press'); return r && Math.round(r.oneRM) === 250 && ATHLETE_1RM['Nico Hoerner']['BB Bench Press'] === 250; }), 'Barbell Bench max resolves via BB Bench Press');
  }
  // 2: link a parent (Back Squat needs a max too) → give Nico a Back Squat and BB Bench
  await p.evaluate(() => { ATHLETE_1RM['Nico Hoerner'] = Object.assign(ATHLETE_1RM['Nico Hoerner'] || {}, { 'Back Squat': 315, 'BB Bench Press': 250, 'Landmine Press': 120 }); });
  const L1b = await p.evaluate(() => pbuLoadsRender._list.map(x => x.name));
  await p.evaluate(() => { document.getElementById('pbu-par-0').value = 'BB Bench Press'; document.getElementById('pbu-pct-0').value = '45'; pbuSaveParent(0); });
  const L2 = await p.evaluate(() => pbuLoadsRender._list.map(x => x.name));
  ok(L2.length < L1b.length && L2.indexOf(L1b[0]) < 0, 'linking a parent lift resolves it', { L1b, L2 });
  const remembered = await p.evaluate(n => { const r = loadRatioFor(n); return r && r[0] === 'BB Bench Press' && Math.round(r[1] * 100) === 45; }, L1b[0]);
  ok(remembered, 'library remembers the link');
  // 3: rest to RPE
  const rpeBefore = await p.evaluate(() => pbuLoadsRender._list.length);
  if (rpeBefore) { await p.evaluate(() => pbuToRPE(-1)); }
  const after = await p.evaluate(() => ({ n: pbuLoadsRender._list.length, txt: document.getElementById('pbu-loads').innerText }));
  ok(after.n === 0 && /Send →/.test(after.txt), 'RPE clears the rest', after.txt.slice(0, 200));
  ok(await p.evaluate(() => PB_STATE.weekData.some(w => w.days.some(d => d.blocks.some(b => (b.exercises || []).some(e => /^RPE \d/.test(e.load || '')))))), 'loads now read RPE');
  await p.evaluate(() => pbuLoadsSend()); await wait(400);
  ok(await p.evaluate(() => window.__pushed === 1 && !document.getElementById('pbu-loads')), 'Send continues to the push step');
  // nothing missing → send skips the step
  await p.evaluate(() => pbAssignAndPush()); await wait(400);
  if (pcUp) { await p.evaluate(() => pcSendAnyway()); await wait(300); }
  ok(await p.evaluate(() => window.__pushed === 2 && !document.getElementById('pbu-loads')), 'no loads step when every load resolves');
  // banner gone
  ok(await p.evaluate(() => !/will show .* a % instead/.test(document.getElementById('pb-session-editor').innerText)), 'banner clears');
  // lbs shown in the load cell
  ok(await p.evaluate(() => [...document.querySelectorAll('#pb-session-editor div')].some(x => /^= \d+/.test(x.textContent.trim()))), 'lbs show in the load cell');
  // sandbox: never a loads step
  await shot('07-done');
  ok(!errs.filter(e => !/favicon|Failed to load resource|net::|ERR_|pbGenerateExerciseNote/.test(e)).length, 'no console errors', errs);
  await b.close(); srv.close();
  console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
