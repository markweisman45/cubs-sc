// 🔎 Alignment check (js/pb-align.js): notes vs rows, progressions, unclear rows — and nothing flagged on your own templates
const L = require('./lib');
const wait = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (c, m, x) => { console.log((c ? 'PASS ' : 'FAIL ') + m + (x !== undefined && !c ? ' → ' + JSON.stringify(x).slice(0, 1200) : '')); if (!c) fails++; };
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const lift = (name, pair, sets, reps, load, o) => Object.assign({ type: 'lift', name, pair, sets, reps, load, tempo: '20X0', rest: '2:00', notes: '' }, o || {});
const spd = (name, cat, pair, sets, reps, distance, pct, notes) => ({ type: 'speed', name, cat, pair, sets, reps, distance, pct, rest: '3:00', notes: notes || '' });
function block() {
  const W = [0, 1, 2, 3].map(w => {
    const sq = ['85%', '87%', '70%', '88%'][w], bn = ['75%', '80%', '65%', '85%'][w];
    const mon = [{ blockType: 'speed', label: 'Max V', exercises: [
      spd('Build-Fly-Float-Fly', 'Max Velocity Running', 'A', '3', '1', ['40yd', '40yd', '30yd', '40yd'][w], ['92%', '90%', '80%', '95%'][w], 'Sprint-Fly-Float-Fly (10yds each phase, build, fly, hold 10yds, final fly 10yd) 60 yd total · Sub-max week — 90% (~18.2 mph)'),
      spd('Sprint (__yd) Decel (__yd)', 'Deceleration', 'B', '1', '4', ['20yd', '30yd', '20yd', '20yd'][w], '90%', 'Week 1 (14/6yd), Week 2 (15/5yd), Week 3 (15/5yd)'),
      spd('Shuffle To Sprint', 'Acceleration', 'C', '2', '1', ['15yd', '15yd', '20yd', '15yd'][w], '90%')] },
    { blockType: 'lift', label: 'Lower', exercises: [
      lift('Belt Squat', 'A', '4', '3,2,2,2', ['89%', '89%', '75%', '93%'][w], { tempo: '10X0', rest: ':20', setLoads: [.809, .899, .955, 1], notes: '≈85% 1RM · Work up to a heavy double — 3 @ 70% · 2 @ 77% · 2 @ 82% · 2 @ 85%. Then 20 s to the contrast' }),
      lift('Plyo Push-Up', 'A', '4', '3', 'BW', { tempo: '31X0' }),
      lift('Back Squat', 'B', ['3', '4', '2', '4'][w], w === 0 ? '8' : w === 3 ? '6' : '5', sq),
      lift('DB Bench Press', 'B', ['3', '4', '2', '3'][w], '5', w === 3 ? '85%%' : bn),
      lift('SL DB RDL', 'C', '3', '8', 'RPE 7', { tempo: w === 3 ? '2010' : '3010' }),
      lift('Ug Barbell Row', 'C', '3', '6', 'RPE 7', { notes: 'Drive the dumbbells through the ceiling' })] }];
    return { week: w + 1, isDeload: false, label: 'W' + (w === 3 ? 3 : w + 1), progMod: { label: 'W' + (w + 1), sets: 1, reps: 1, load: 1 }, days: DAYS.map(x => ({ day: x, type: x === 'Mon' ? 'lift' : 'off', label: x === 'Mon' ? 'Day 1' : 'OFF', blocks: x === 'Mon' ? mon : [] })) };
  });
  return { athlete: '(Sandbox)', phase: 'intensification', weeks: 4, progression: 'linear', activeWeek: 0, weekData: W };
}
(async () => {
  const srv = await L.serve(process.argv[2] || L.ROOT, 8953), base = 'http://localhost:8953';
  const db = L.makeDB({}), b = await L.launch(), p = (await L.device(b, db, base)).page, errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.setViewportSize({ width: 1440, height: 1000 });
  await L.boot(p, base, 3500);

  // Nothing flagged on programs built from your own rules
  const clean = await p.evaluate(() => {
    const out = [];
    [['accumulation', 4], ['intensification', 4], ['realization', 4], ['accumulation', 3], ['intensification', 3], ['realization', 3], ['realization', 6], ['french', 4]].forEach(([ph, d]) => {
      let s; try { s = mrBuild({ athlete: '(Sandbox)', phase: ph, weeks: 4, days: d }); } catch (e) { return; }
      paIssues(s).forEach(i => out.push(ph + d + ' ' + i.lvl + ' ' + i.msg));
    });
    return out;
  });
  ok(!clean.some(x => / red /.test(x)), 'no red flags on programs built from your rules', clean.filter(x => / red /.test(x)));
  ok(clean.length <= 3, 'almost nothing flagged on your own templates (' + clean.length + ')', clean);

  await p.evaluate(s => { enterApp('program'); PB_STATE = s; pbRenderWeekTabs(); pbRenderDayGrid(); pbOpenDay(0, 0); }, block());
  await wait(400);
  const iss = await p.evaluate(() => paIssues(PB_STATE).map(i => i.lvl + ' ' + i.msg + (i.fix ? ' [' + i.fixLabel + ']' : '')));
  const has = (re, m) => ok(iss.some(x => re.test(x)), m, iss);
  has(/^red 📝 Build-Fly-Float-Fly: note says 90%, the row is 92% .*\[Note → 92%\]/, 'note % vs row %');
  has(/^red 📝 Build-Fly-Float-Fly: note says total 60 yd, the distance is 40yd .*\[Note → 40 yd total\]/, 'note total vs distance (10 yd × 4 phases)');
  has(/^red ❓ Sprint \(__yd\) Decel \(__yd\): the name has blanks and the note doesn't give Week 4's yards/, 'blanks in a name when the note doesn\'t fill them');
  ok(!iss.some(x => /blanks.*Weeks? 1\b/.test(x)), 'blanks are fine when the note gives the week\'s yards');
  has(/^red 📝 Sprint \(__yd\) Decel \(__yd\): note says Week 2 is 15\/5yd \(20 yd\), the distance is 30yd \[Distance → 20yd\]/, 'week split in the note vs distance');
  has(/^red 📝 Belt Squat: note says ≈85% 1RM, the load is 89% · Weeks 1, 2/, 'one line for the same problem in several weeks');
  has(/^red 📝 Belt Squat: work-up in the note doesn't match the row/, 'work-up sets vs load');
  has(/^red 📈 Back Squat: 8 reps at 85% is more than most/, 'too many reps for the %');
  has(/^red ❓ DB Bench Press: load is typed "85%%" \[Load → 85%\]/, 'typo');
  has(/^yellow ❓ SL DB RDL: 8 reps — each side or total\? · Weeks 1, 2, 3, 4 \[Reps → 8ea\]/, 'one side without ea');
  ok(!iss.some(x => /slow tempo|Plyo Push-Up/.test(x)), 'no tempo flags when the tempo stays the same', iss);
  has(/^yellow 📈 SL DB RDL tempo changes from 3010 to 2010 \(Week 2 → 4\)/, 'tempo flagged only when it changes');
  ok(await p.evaluate(() => !pcScan(PB_STATE).some(i => / s a set/.test(i.msg))), 'no time-under-tension flags');
  has(/^yellow 📝 Ug Barbell Row: note talks about dumbbells, the exercise uses a barbell/, 'cue for a different implement');
  has(/^yellow ❓ Week 4 is labeled "W3" \[Label → W4\]/, 'week label');
  has(/^yellow 📈 Week 3 drops the load and volume .*\[Mark as deload\]/, 'a deload that isn\'t marked');
  has(/^yellow 📈 Shuffle To Sprint is faster or longer in the deload/, 'speed deload longer than the week before');
  has(/^yellow 📈 Back Squat: Week 4 should be heavier with fewer reps a set than Week 2 \(your rule after a deload\) — 4×5 → 4×6/, 'your after-deload rule');
  ok(!iss.some(x => /Shuffle To Sprint.*no distance|Belt Squat.*too|Depth/.test(x)), 'no false flags on good rows');

  // Flags under the row, with the fix
  const ui = await p.evaluate(() => [...document.querySelectorAll('.pa-flag')].map(x => x.innerText));
  ok(ui.some(x => /note says 90%, the row is 92%/.test(x)) && ui.some(x => /each side or total/.test(x)), 'flags show under the rows', ui);
  await L.shot(p, 'align', '01-row-flags');
  await p.evaluate(() => { [...document.querySelectorAll('.pa-flag button')].find(b => /Note → ≈89%/.test(b.textContent)).click(); });
  await wait(200);
  await p.evaluate(() => { [...document.querySelectorAll('.pa-flag button')].find(b => /Note → 3 @/.test(b.textContent)).click(); });
  await wait(200);
  const note = await p.evaluate(() => PB_STATE.weekData[0].days[0].blocks[1].exercises[0].notes);
  ok(note === '≈89% 1RM · Work up to a heavy double — 3 @ 72% · 2 @ 80% · 2 @ 85% · 2 @ 89%. Then 20 s to the contrast', 'two fixes on one note stack', note);
  ok(await p.evaluate(() => PB_STATE.weekData[1].days[0].blocks[1].exercises[0].notes.indexOf('≈89% 1RM') === 0), 'a grouped fix fixes every week');
  await p.evaluate(() => pbUndo()); ok(await p.evaluate(() => /3 @ 70%/.test(PB_STATE.weekData[0].days[0].blocks[1].exercises[0].notes)), 'undo');

  // ✎ Edit right there: change the note once, every week whose note said the same thing follows
  await p.evaluate(() => paEditOpen(0, 0, 1, 5)); await wait(150);
  ok(await p.evaluate(() => !!document.querySelector('.pa-edit') && /Same change in Weeks 2, 3, 4/.test(document.querySelector('.pa-edit').innerText)), 'inline editor opens under the row');
  await L.shot(p, 'align', '03-edit');
  await p.evaluate(() => { const t = document.querySelector('.pa-edit [data-pa="notes"]'); t.value = 'Pull the bar to your hip'; document.querySelector('.pa-edit [data-pa="rest"]').value = '90'; paEditSave(); });
  const ed = await p.evaluate(() => PB_STATE.weekData.map(w => { const e = w.days[0].blocks[1].exercises[5]; return e.notes + '|' + e.rest; }));
  ok(ed.every(x => x === 'Pull the bar to your hip|1:30') && !(await p.evaluate(() => paIssues(PB_STATE).some(i => /dumbbells/.test(i.msg)))), 'edit saved in every week and the flag is gone', ed);
  // Week-level checks have their fix in the day box
  const box = await p.evaluate(() => { pbSelectWeek(3); pbOpenDay(3, 0); const b = document.getElementById('pa-daybox'); return b ? b.innerText : ''; });
  ok(/Week 4 is labeled "W3"\s*Label → W4/.test(box) && /on rows below/.test(box), 'day box: week checks with their fix, row checks under the rows', box);
  // Ignore
  const ig = await p.evaluate(() => { const n0 = pbCheckRules(PB_STATE).length; const b = [...document.querySelectorAll('#pa-daybox button')].find(x => x.textContent === 'Ignore' && /labeled/.test(x.parentNode.textContent)); b.click(); return { n0, n1: pbCheckRules(PB_STATE).length, still: paIssues(PB_STATE).some(i => /labeled/.test(i.msg)) && pbcIssues(PB_STATE).some(i => /labeled/.test(i.msg)), ok: Object.keys(PB_STATE.chkOk || {}) }; });
  ok(ig.n1 === ig.n0 - 1 && !ig.still, 'Ignore removes it from this program', ig);

  // Program Check window: Fix all, then Send isn't blocked by these
  await p.evaluate(() => pcOpen(false)); await wait(200);
  ok(await p.evaluate(() => /Build-Fly-Float-Fly: note says 90%/.test(document.body.innerText)), 'in the Program Check window');
  ok(await p.evaluate(() => [...document.querySelectorAll('#pc-modal button')].filter(b => /Edit/.test(b.textContent)).length > 5), 'every item in the window has ✎ Edit');
  await p.evaluate(() => { const r = [...document.querySelectorAll('#pc-modal div')].filter(d => /8 reps at 85%/.test(d.textContent) && d.querySelector('button')).pop(); [...r.querySelectorAll('button')].find(b => /Edit/.test(b.textContent)).click(); }); await wait(200);
  ok(await p.evaluate(() => /Back Squat/.test((document.querySelector('.pa-edit') || {}).innerText || '')), 'Edit from the window opens that row');
  await p.evaluate(() => { paEditClose(); pcOpen(false); }); await wait(150);
  await L.shot(p, 'align', '02-check');
  const after = await p.evaluate(() => { pcFixAll(0); pcClose(); const W = PB_STATE.weekData; return { left: paIssues(PB_STATE).filter(i => i.lvl === 'red').map(i => i.msg), dl: W[2].isDeload, lab: W[3].label, name: W[0].days[0].blocks[0].exercises[1].name, d2: W[1].days[0].blocks[0].exercises[1].distance, bf: W[0].days[0].blocks[0].exercises[0].notes, ea: W[0].days[0].blocks[1].exercises[4].reps, ld: W[3].days[0].blocks[1].exercises[3].load }; });
  ok(after.dl && after.lab === 'W3' && after.d2 === '20yd' && /40 yd total · Sub-max week — 92%$/.test(after.bf) && after.ea === '8ea' && after.ld === '85%', 'Fix all applies every fix', after);
  ok(after.left.every(m => /blanks|reps at|parts add to 40 yd, the distance is 30yd/.test(m)), 'only the ones that need your call are left', after.left);
  ok(!errs.length, 'no page errors', errs);
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); await b.close(); srv.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
