// Two "devices" (separate browsers) sharing one cloud: My Programs + templates must
// reach both, merge when both change, and deletions must not come back.
const L = require('./lib');
const wait = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const root = process.argv[2] || L.ROOT; const srv = await L.serve(root, 8840); const base = 'http://localhost:8840';
  const db = L.makeDB({}); const b = await L.launch();
  const out = {}; const ok = (k, v) => { out[k] = v; console.log((v === true ? 'PASS ' : (v === false ? 'FAIL ' : 'info ')) + k + (typeof v === 'boolean' ? '' : ' = ' + JSON.stringify(v))); };
  const cloudProgs = () => { const r = db.T.cubs_sc_data.find(x => x.key === 'cubs_sc_programs_v1'); return r ? JSON.parse(r.value) : null; };
  const names = arr => (arr || []).map(p => p.name).sort();

  const A = await L.device(b, db, base); await L.boot(A.page, base, 3000);
  const saveTpl = (pg, name) => pg.evaluate(async (name) => {
    await new Promise(res => mtEnsure(res));
    const t = mtItems().find(i => i.kind === 'method');
    mtLoadIntoBuilder(t, '(Sandbox)', {}); await new Promise(r => setTimeout(r, 300));
    document.getElementById('pb-program-name').value = name; pbSaveAsTemplate();
    [...document.querySelectorAll('button')].find(x => /pbConfirmSaveAsTemplate/.test(x.getAttribute('onclick') || '')).click();
  }, name);
  const saveDraft = (pg, name) => pg.evaluate((name) => { document.getElementById('pb-program-name').value = name; PB_STATE._savedProgId = null; return pbSaveDraftOnly().id; }, name);

  await saveTpl(A.page, 'Tpl A'); await saveDraft(A.page, 'Draft A'); await wait(2500);
  ok('A: template + draft reach the cloud', JSON.stringify(names(cloudProgs()).filter(n => /^(Tpl|Draft) A$/.test(n))) === JSON.stringify(['Draft A', 'Tpl A']));

  const B = await L.device(b, db, base); await L.boot(B.page, base, 4000);
  const bHas = await B.page.evaluate(async () => { await new Promise(res => mtEnsure(res)); return { saved: SAVED_PROGRAMS.map(p => p.name), lib: mtItems().filter(i => i.kind === 'mine').map(i => i.name) }; });
  ok('B (new browser) sees A\'s draft + template', bHas.saved.includes('Draft A') && bHas.saved.includes('Tpl A'));
  ok('B library lists Tpl A under My templates', bHas.lib.includes('Tpl A'));

  // both change without reloading
  await saveTpl(B.page, 'Tpl B'); await wait(2500);
  await saveDraft(A.page, 'Draft A2'); await wait(3000);
  const c1 = names(cloudProgs());
  ok('both browsers\' changes merged in the cloud', ['Draft A', 'Draft A2', 'Tpl A', 'Tpl B'].every(n => c1.includes(n)));
  const aNow = await A.page.evaluate(() => SAVED_PROGRAMS.map(p => p.name));
  ok('A picked up B\'s template during its sync (no reload)', aNow.includes('Tpl B'));

  // delete on A; B must not bring it back
  await A.page.evaluate(() => { const p = SAVED_PROGRAMS.find(x => x.name === 'Draft A'); deleteProgram(p.id); });
  await wait(2500);
  await saveDraft(B.page, 'Draft B'); await wait(3000);   // B still has Draft A in memory and pushes
  const c2 = names(cloudProgs());
  ok('deleted draft stays deleted after the other browser saves', !c2.includes('Draft A') && c2.includes('Draft B'));
  await B.page.reload(); await L.boot(B.page, base, 4000);
  const bAfter = await B.page.evaluate(() => SAVED_PROGRAMS.map(p => p.name));
  ok('B after reload: no deleted draft, has everything else', !bAfter.includes('Draft A') && ['Draft A2', 'Tpl A', 'Tpl B', 'Draft B'].every(n => bAfter.includes(n)));

  // A device like Mark's Chrome today: local-only My Programs (21 legacy + a local draft), templates in cubs_sc_my_templates_v1, no programs row in the cloud
  const db2 = L.makeDB({}); const srv2 = await L.serve(root, 8841); const base2 = 'http://localhost:8841';
  const legacy = await A.page.evaluate(() => SAVED_PROGRAMS.filter(p => p.archived).map(p => { const c = Object.assign({}, p); delete c.archived; delete c._ts; return c; }));
  const tpls = [1, 2].map(i => ({ id: 1796900000000 + i, name: 'Rebuilt Tpl ' + i, category: 'General / Uncategorized', isTemplate: true, created: new Date().toISOString(),
    pbState: { athlete: '(Sandbox)', phase: 'accumulation', weeks: 1, progression: 'linear', weekData: [{ week: 1, label: 'W1', progMod: { sets: 1, reps: 1, load: 1 }, days: [{ day: 'Mon', type: 'lift', label: 'Lift', blocks: [{ blockType: 'lift', label: 'A', exercises: [{ type: 'lift', name: 'Back Squat', sets: '3', reps: '5' }] }] }] }] } }));
  db2.T.cubs_sc_data = [{ key: 'cubs_sc_my_templates_v1', value: JSON.stringify(tpls) }, { key: 'cubs_sc_templates_v6', value: '1' }];
  const localDraft = { id: 1796800000000, name: 'Local Only Draft', athlete: 'Nico Hoerner', created: '2026-12-01T00:00:00Z', isTemplate: false, pbState: tpls[0].pbState };
  const C = await L.device(b, db2, base2, { localStorage: { cubs_sc_programs_v1: JSON.stringify([localDraft].concat(legacy)), cubs_sc_templates_v6: '1' } });
  await L.boot(C.page, base2, 6000);
  const cState = await C.page.evaluate(async () => { await new Promise(res => mtEnsure(res)); return {
    names: SAVED_PROGRAMS.map(p => p.name), archived: SAVED_PROGRAMS.filter(p => p.archived).length,
    lib: mtItems().filter(i => i.kind === 'mine').map(i => i.name),
    useButtons: (document.getElementById('pb-drafts-list') || { innerHTML: '' }).innerHTML.split('Use This Template').length - 1 }; });
  ok('upgrade: local-only draft kept', cState.names.includes('Local Only Draft'));
  ok('upgrade: rebuilt templates imported into My Programs', cState.names.includes('Rebuilt Tpl 1') && cState.names.includes('Rebuilt Tpl 2'));
  ok('upgrade: 2024-25 programs archived (21)', cState.archived === 21);
  ok('upgrade: library shows only real templates', JSON.stringify(cState.lib.sort()) === JSON.stringify(['Rebuilt Tpl 1', 'Rebuilt Tpl 2']));
  await wait(3000);
  const c3 = (() => { const r = db2.T.cubs_sc_data.find(x => x.key === 'cubs_sc_programs_v1'); return r ? JSON.parse(r.value).map(p => p.name) : []; })();
  ok('upgrade: everything pushed to the cloud', c3.includes('Local Only Draft') && c3.includes('Rebuilt Tpl 1') && c3.length === 24);
  // delete an imported template, reload: must not be re-imported
  await C.page.evaluate(() => { const p = SAVED_PROGRAMS.find(x => x.name === 'Rebuilt Tpl 2'); deleteProgram(p.id); }); await wait(2500);
  await C.page.reload(); await L.boot(C.page, base2, 5000);
  ok('deleted imported template not re-imported', !(await C.page.evaluate(() => SAVED_PROGRAMS.map(p => p.name))).includes('Rebuilt Tpl 2'));

  // a save that fails: the template dialog stays open and a red notice shows
  const fail = await A.page.evaluate(async () => {
    const real = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) { if (k === 'cubs_sc_programs_v1') { const e = new Error('quota'); e.name = 'QuotaExceededError'; throw e; } return real.apply(this, arguments); };
    document.getElementById('pb-program-name').value = 'Will Fail'; pbSaveAsTemplate();
    [...document.querySelectorAll('button')].find(x => /pbConfirmSaveAsTemplate/.test(x.getAttribute('onclick') || '')).click();
    await new Promise(r => setTimeout(r, 300));
    Storage.prototype.setItem = real;
    const toast = document.getElementById('save-error-toast');
    return { toast: toast ? toast.textContent : null, dialogOpen: !!document.getElementById('pb-template-category'), statusSaid: (document.getElementById('importStatusStrip') || {}).textContent || '' };
  });
  ok('failed save shows a red notice', !!fail.toast && /Couldn't save My Programs/.test(fail.toast));
  ok('failed template save keeps the dialog open, no "Saved"', fail.dialogOpen && !/Saved template "Will Fail"/.test(fail.statusSaid));
  console.log('errors A', A.errors, 'B', B.errors, 'C', C.errors);
  console.log(Object.values(out).filter(v => v === false).length ? 'SOME FAILED' : 'ALL PASSED');
  await b.close(); srv.close(); srv2.close();
})().catch(e => { console.error(e); process.exit(1); });
