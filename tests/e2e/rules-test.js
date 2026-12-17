// 📏 My Rules: generator follows Mark's rules, speed rules check, exercise pool, method tags, template swap
// node tests/e2e/rules-test.js [root] [port]
const L = require('./lib');
const wait = ms => new Promise(r => setTimeout(r, ms));
const root = process.argv[2] || L.ROOT, port = +(process.argv[3] || 8897);
(async () => {
  const srv = await L.serve(root, port); const base = 'http://localhost:' + port;
  const db = L.makeDB({}); const b = await L.launch();
  const R = {}, ok = (k, c, info) => { R[k] = c ? 'PASS' : 'FAIL ' + JSON.stringify(info === undefined ? '' : info).slice(0, 700); };
  const c = await L.device(b, db, base); const p = c.page;
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.dismiss());
  await p.setViewportSize({ width: 1400, height: 900 });
  await L.boot(p, base, 3500);
  const shot = n => L.shot(p, 'rules', n);
  await p.evaluate(() => new Promise(r => mtEnsure(r)));

  // Pool comes from his templates
  const pool = await p.evaluate(() => { const P = mrPool(); return { squat: P.squat.map(x => x.name).slice(0, 3), drill: P.drill.map(x => x.name).slice(0, 2), mb: P.mb[0] && P.mb[0].name, hinge: P.hinge[0] && P.hinge[0].name }; });
  ok('pool from his templates', pool.drill.includes('Dribbles (Ankle)') && pool.mb === 'Mb Ovhd Toss' && pool.squat.includes('Back Squat'), pool);

  // Accumulation, 4-day, 4 weeks
  const acc = await p.evaluate(() => {
    const st = mrBuild({ athlete: '(Sandbox)', phase: 'accumulation', weeks: 4, days: 4 });
    const main = w => { const d = st.weekData[w].days.find(x => x.day === 'Tue'); return d.blocks[1].exercises.find(e => e.pair === 'B'); };
    const days = st.weekData[0].days.filter(d => d.type === 'lift').map(d => d.day + ':' + d.label);
    const first = st.weekData[0].days.filter(d => d.type === 'lift').every(d => d.blocks[0].blockType === 'speed');
    const tueB2 = st.weekData[0].days.find(x => x.day === 'Tue').blocks[1].exercises.filter(e => e.pair === 'B')[1];
    const monB = st.weekData[0].days.find(x => x.day === 'Mon').blocks[1].exercises.filter(e => e.pair === 'B').map(e => e.name);
    const C = st.weekData[0].days.find(x => x.day === 'Mon').blocks[1].exercises.filter(e => e.pair === 'C').map(e => e.sets + 'x' + e.reps);
    return { schemes: [0, 1, 2, 3].map(w => main(w).sets + 'x' + main(w).reps + '@' + main(w).load + ' ' + main(w).tempo), dl: st.weekData.map(w => w.isDeload), days, first, tueB2: tueB2.name + '|' + mrGroup(tueB2.name, tueB2.cat), monB, C, check: mrCheck(st) };
  });
  ok('accumulation main lift 3x8/4x6/3x6/5x6 @70-80, 41X0', acc.schemes.join() === '3x8@70% 41X0,4x6@75% 41X0,3x6@70% 41X0,5x6@80% 41X0', acc.schemes);
  ok('week 3 deload', acc.dl.join() === 'false,false,true,false', acc.dl);
  ok('U/L/U/L with speed themes, speed first', /Mon:Lift 1 · Upper.*Acceleration/.test(acc.days[0]) && /Tue:Lift 2 · Lower.*Max velocity/.test(acc.days[1]) && /Thu:Lift 3 · Upper.*Agility/.test(acc.days[2]) && /Fri:Lift 4 · Lower.*Curvilinear/.test(acc.days[3]) && acc.first, acc.days);
  ok('lower compound paired with mobility', /\|mobility$/.test(acc.tueB2), acc.tueB2);
  ok('upper main + antagonist', acc.monB.length === 2, acc.monB);
  ok('C 3x8–12', acc.C.every(x => x === '3x8–12'), acc.C);
  ok('generated program passes his speed rules', acc.check.length === 0, acc.check);

  // Intensification + realization schemes, realization W4 3x3 then 2x2
  const ir = await p.evaluate(() => {
    const m = (st, w) => st.weekData[w].days.find(x => x.day === 'Tue').blocks[1].exercises.find(e => e.pair === 'B');
    const I = mrBuild({ phase: 'intensification', weeks: 4, days: 4 }), Rz = mrBuild({ phase: 'realization', weeks: 4, days: 4, realPair: 'bw' });
    const b2 = Rz.weekData[0].days.find(x => x.day === 'Tue').blocks[1].exercises.filter(e => e.pair === 'B')[1];
    return { I: [0, 1, 2, 3].map(w => m(I, w).sets + 'x' + m(I, w).reps + '@' + m(I, w).load + ' ' + m(I, w).tempo), R: [0, 1, 2, 3].map(w => m(Rz, w).sets + 'x' + m(Rz, w).reps), r4: m(Rz, 3).notes, b2: b2.name + '|' + b2.notes, ck: mrCheck(I).concat(mrCheck(Rz)) };
  });
  ok('intensification 3x6/4x5/3x5/5x4 @75-85, 20X0', ir.I.join() === '3x6@75% 20X0,4x5@80% 20X0,3x5@75% 20X0,5x4@85% 20X0', ir.I);
  ok('realization 3x4/4x3/2x3/3x3+2x2', ir.R.join() === '3x4,4x3,2x3,5x3,3,3,2,2' && /2 reps @ 92%/.test(ir.r4), ir);
  ok('realization contrast jump paired', /Contrast/.test(ir.b2), ir.b2);
  ok('intens + realization pass speed rules', ir.ck.length === 0, ir.ck);

  // French contrast: classic + overcoming, rounds 3/4/2/5, days squat / push / deadlift / pull
  const fc = await p.evaluate(() => {
    const A = st => st.weekData.map(w => w.days.find(x => x.day === 'Tue').blocks[1].exercises.filter(e => e.pair === 'A'));
    const cl = mrBuild({ phase: 'french', weeks: 4, days: 4, fcStyle: 'classic' }), ov = mrBuild({ phase: 'french', weeks: 4, days: 4, fcStyle: 'overcoming', eventAfter: true });
    const mains = ['Mon', 'Tue', 'Thu', 'Fri'].map(d => { const e = cl.weekData[0].days.find(x => x.day === d).blocks[1].exercises.filter(e => e.pair === 'A'); return mrGroup(e[0].name, e[0].cat); });
    return { rounds: A(cl).map(a => a[0].sets), classic: A(cl)[0].map(e => (e.notes || '').slice(0, 2)), over: A(ov)[0].map(e => e.name), mains, ovPct: mrWeekSpeed(ov.weekData[3]).maxPct, ck: mrCheck(ov) };
  });
  ok('French contrast rounds 3 → 4 → 2 → 5', fc.rounds.join() === '3,4,2,5', fc.rounds);
  ok('classic box 1-2-3-4', fc.classic.join() === '1 ,2 ,3 ,4 ', fc.classic);
  ok('overcoming option leads with iso', /Overcoming Iso Squat/.test(fc.over[0]) && fc.over.length === 4, fc.over);
  ok('FC days: squat / push / deadlift / pull', fc.mains.join() === 'hpush,squat,hpull,hinge', fc.mains);
  ok('event week stays ≤ 90%', fc.ovPct <= 90 && fc.ck.length === 0, fc);

  // 3-day + 5-week + pitcher
  const misc = await p.evaluate(() => {
    const t = mrBuild({ phase: 'intensification', weeks: 5, days: 3, pitcher: true });
    const lifts = t.weekData[0].days.filter(d => d.type === 'lift').map(d => d.label);
    const names = []; t.weekData.forEach(w => w.days.forEach(d => (d.blocks || []).forEach(b => b.exercises.forEach(e => names.push(e.name)))));
    const pr = t.weekData.map(w => /PR/.test(w.label));
    return { n: t.weekData.length, lifts, bench: names.includes('Bb Bench Press'), landmine: names.some(n => /Landmine|Cable Press/.test(n)), pr, ck: mrCheck(t) };
  });
  ok('3-day total body layout', misc.lifts.length === 3 && /lower emphasis/.test(misc.lifts[0]) && /upper emphasis/.test(misc.lifts[1]) && /lower compound first/.test(misc.lifts[2]), misc.lifts);
  ok('5 weeks, PRs never back to back', misc.n === 5 && misc.pr.join() === 'false,true,false,false,true', misc.pr);
  ok('pitcher swaps barbell bench', !misc.bench && misc.landmine, misc);
  ok('3-day 5-week pitcher passes rules', misc.ck.length === 0, misc.ck);

  // His Reload / Spring templates follow the speed rules, and the off-season flows into spring
  const cont = await p.evaluate(() => {
    const bad = MW_TEMPLATES.filter(t => /^(reload|spring)-/.test(t.key)).map(t => [t.key, mrCheck(t.pbState).map(i => i.text)]).filter(x => x[1].length);
    const gaps = [];
    [[4, 'spring-4'], [3, 'spring-3']].forEach(([days, key]) => {
      const fc = mrBuild({ phase: 'french', weeks: 4, days }), sp = MW_TEMPLATES.find(t => t.key === key).pbState;
      const a = mrWeekSpeed(fc.weekData[3]).hsd, b = mrWeekSpeed(sp.weekData[0]).hsd;
      Object.keys(b).forEach(d => { if (!a[d] || b[d] > a[d] * 1.1 + 0.5 || b[d] < a[d] * 0.9 - 0.5) gaps.push(key + ' ' + d + ': peak ' + a[d] + ' → spring ' + b[d]); });
      const prs = sp.weekData.map(w => mrWeekSpeed(w).maxPct >= 95);
      if (prs.join() !== 'false,true,false') gaps.push(key + ' PR weeks ' + prs.join());
    });
    return { bad, gaps };
  });
  ok('Reload + Spring templates follow the speed rules', !cont.bad.length, cont.bad);
  ok('French contrast peak → Spring Ramp week 1: same volume, PR in week 2, taper ≤ 90%', !cont.gaps.length, cont.gaps);

  // Speed starts from the athlete: last program he was sent (he did it) vs a level for athletes not on the program
  const sp = await p.evaluate(() => {
    const names = Object.keys(PLAYERS), trained = names[0], fresh = names[1];
    const prog = mrBuild({ athlete: '(Sandbox)', phase: 'french', weeks: 4, days: 4 });
    const d = new Date(); d.setDate(d.getDate() - 35);
    SAVED_PROGRAMS.push({ id: 990001, name: 'French Contrast Peak', athlete: trained, isAssigned: true, assignedDate: isoDate(d), pbState: prog });
    const st = mrSpeedStart(trained), un = mrSpeedStart(fresh, 'none');
    // live programs on the phone (PROGRAM_ROWS) count too
    const live = names[2], lp = mrBuild({ athlete: '(Sandbox)', phase: 'realization', weeks: 4, days: 4 }); lp.startDate = isoDate(d);
    if (typeof PROGRAM_ROWS !== 'undefined') PROGRAM_ROWS.push({ id: 'live-t', athlete: live, name: 'Realization live', pb: lp, updatedAt: new Date().toISOString() });
    const liveSt = mrSpeedStart(live); if (typeof PROGRAM_ROWS !== 'undefined') PROGRAM_ROWS.splice(PROGRAM_ROWS.findIndex(r => r.id === 'live-t'), 1);
    const acc = mrBuild({ athlete: trained, phase: 'accumulation', weeks: 4, days: 4 });
    const accU = mrBuild({ athlete: fresh, phase: 'accumulation', weeks: 4, days: 4, startLevel: 'none' });
    const hsd = (s, w) => mrWeekSpeed(s.weekData[w]).hsd;
    // Spring ramp fitted to each
    mrSetStartLevel(fresh, 'none');
    mtLoadIntoBuilder(mtItem('mw:spring-4'), trained); const rT = JSON.parse(JSON.stringify(PB_STATE));
    mtLoadIntoBuilder(mtItem('mw:spring-4'), fresh); const rF = JSON.parse(JSON.stringify(PB_STATE));
    return { liveSrc: liveSt && liveSt.src, liveLabel: liveSt && liveSt.label, trained, fresh, src: st.src, label: st.label, accel: st.themes.accel, maxv: st.themes.maxv, lastPR: st.lastPR, un: un.themes.accel,
      accW1: hsd(acc, 0), accUW1: hsd(accU, 0), accCk: mrCheck(acc).length + mrCheck(accU).length,
      rampT: [0, 1, 2].map(w => hsd(rT, w)), rampF: [0, 1, 2].map(w => hsd(rF, w)), shortT: rT.mrRamp, shortF: rF.mrRamp, ckF: mrCheck(rF).map(i => i.text), ckT: mrCheck(rT).length };
  });
  ok('start from a live program on his phone', sp.liveSrc === 'program' && /Realization live/.test(sp.liveLabel || ''), sp);
  ok('start from his last program (assumed done)', sp.src === 'program' && /French Contrast Peak/.test(sp.label) && sp.accel.join() === '6,15' && sp.maxv.join() === '4,30' && sp.lastPR, sp);
  ok('trained athlete keeps his volume into the next phase', sp.accW1.Tue === 120 && sp.accW1.Mon === 90, sp.accW1);
  ok('athlete not on the program starts low', sp.un.join() === '4,10' && sp.accUW1.Mon === 40 && sp.accUW1.Tue === 60 && sp.accCk === 0, sp);
  ok('Spring Ramp: trained athlete gets full volume', sp.rampT[0].Mon === 90 && sp.rampT[0].Tue === 120 && sp.shortT.weeksShort === 0 && sp.ckT === 0, { r: sp.rampT, s: sp.shortT });
  ok('Spring Ramp: untrained builds ≤10% and says how many weeks short', sp.rampF[0].Mon <= 40 && sp.rampF[1].Mon <= sp.rampF[0].Mon * 1.1 + 0.5 && sp.shortF.weeksShort > 0 && !sp.ckF.length, { r: sp.rampF, s: sp.shortF, ck: sp.ckF });
  await p.evaluate(() => { const i = SAVED_PROGRAMS.findIndex(x => x.id === 990001); if (i >= 0) SAVED_PROGRAMS.splice(i, 1); });

  // Annual Plan: blocks from the rules, ⚡ speed rows carried block to block, flags, Start Program
  const ann = await p.evaluate(async () => {
    const who = Object.keys(PLAYERS).find(n => !isPitcherPos(PLAYERS[n].pos));
    enterApp('program'); switchTab('program', document.querySelector('.nav-btn[onclick*="\'program\'"]')); switchProgTab('annual', document.getElementById('ptab-annual'));
    await new Promise(r => setTimeout(r, 800));
    const sel = document.getElementById('annual-athlete'); sel.value = who; sel.dispatchEvent(new Event('change'));
    await new Promise(r => setTimeout(r, 500));
    const end = (s, n) => { const d = new Date(s + 'T00:00:00'); d.setDate(d.getDate() + n * 7 - 1); return isoDate(d); };
    const blk = (id, ph, s, n, extra) => Object.assign({ id, type: ASP_TYPE[ph] || 'spring', startDate: s, endDate: end(s, n), weeks: n, speed: [40, 30, 15, 10, 5], esd: [50, 30, 20] }, ph ? { mrPhase: ph, mrDays: 4 } : {}, extra || {});
    const plan = apPlan(true);
    plan.blocks = [blk('t1', 'accumulation', '2026-11-02', 4), blk('t2', 'intensification', '2026-11-30', 4), blk('t3', 'realization', '2026-12-28', 4), blk('t4', 'french', '2027-01-25', 4), blk('t5', '', '2027-02-22', 3, { type: 'spring', tplKey: 'mw:spring-4' })];
    mrSetStartLevel(who, 'some');
    renderAnnualPlan(); await new Promise(r => setTimeout(r, 300));
    const cells = () => { const tr = [...document.querySelectorAll('#annual-grid tr.asp')].find(r => /High-speed/.test(r.querySelector('td.lbl').textContent)); return tr ? [...tr.querySelectorAll('td.c')].map(td => ({ t: td.textContent, flag: /ef4444/.test(td.getAttribute('style') || ''), title: td.title })).filter(x => x.t) : []; };
    const c1 = cells();
    const M = apModel(who, apYear(), apPlan()); const S = aspSpeedModel(M);
    const fcW4 = S['2027-02-15'], spW1 = S['2027-02-22'], spW2 = S['2027-03-01'], spW3 = S['2027-03-08'];
    const total = !![...document.querySelectorAll('#annual-grid tr.asp td.lbl')].find(x => /Total running/.test(x.textContent));
    // break it: a linked program for the French contrast block with a big Tue jump in its W2
    const prog = mrBuild({ athlete: who, phase: 'french', weeks: 4, days: 4 });
    prog.weekData[1].days.find(d => d.day === 'Tue').blocks[0].exercises.find(e => mrSpeedKind(e) === 'maxv').reps = '9';
    SAVED_PROGRAMS.push({ id: 990002, name: 'FC test', athlete: who, pbState: Object.assign(prog, { startDate: '2027-01-25' }) });
    plan.blocks[3].linkedProgramId = '990002'; plan.blocks[3].linkedProgramName = 'FC test';
    renderAnnualPlan(); await new Promise(r => setTimeout(r, 300));
    const c2 = cells();
    // block modal: switch a block to the rules and back
    annualEditBlock('t2'); await new Promise(r => setTimeout(r, 200));
    const hasSel = !!document.getElementById('asp-phase'); document.getElementById('asp-phase').value = 'realization'; document.getElementById('ab-save').click();
    const t2 = apPlan().blocks.find(b => b.id === 't2');
    // Start Program for the accumulation block → built from the rules for him
    annualStartProgramForBlock('t1'); await new Promise(r => setTimeout(r, 1200));
    const st = PB_STATE;
    const i = SAVED_PROGRAMS.findIndex(x => x.id === 990002); if (i >= 0) SAVED_PROGRAMS.splice(i, 1);
    return { who, n: c1.length, flags1: c1.filter(x => x.flag).map(x => x.title), stars: c1.filter(x => /★/.test(x.t)).length, fcW4: fcW4 && fcW4.hsd, spW1: spW1 && spW1.hsd, spSrc: spW1 && spW1.src, spPr: [spW1 && spW1.pr, spW2 && spW2.pr, spW3 && spW3.pr], total,
      flags2: c2.filter(x => x.flag).map(x => x.title.split('\n')[1] || ''), hasSel, t2: { ph: t2.mrPhase, type: t2.type }, built: st && st.mrRules && st.mrRules.phase, builtWeeks: st && st.weekData.length, athleteBuilt: st && st.athlete };
  });
  ok('annual: speed row across rule blocks + spring, no flags', ann.n >= 19 && !ann.flags1.length && ann.stars >= 4 && ann.total, ann);
  ok('annual: French contrast peak → Spring Ramp with no jump', ann.fcW4 === ann.spW1 && ann.spSrc === 'tpl' && ann.spPr.join() === 'false,true,false', ann);
  ok('annual: a linked program that jumps > 10% is flagged', ann.flags2.some(t => /more than 10%/.test(t)), ann.flags2);
  ok('annual: block can be set to my rules', ann.hasSel && ann.t2.ph === 'realization' && ann.t2.type === 'realization', ann.t2);
  ok('annual: Start Program builds from my rules', ann.built === 'accumulation' && ann.builtWeeks === 4 && ann.athleteBuilt === ann.who, ann);
  await shot('annual');

  // References page
  const refs = await p.evaluate(() => {
    refOpen(); const t = document.getElementById('ref-modal').innerText;
    const links = [...document.querySelectorAll('#ref-modal a[target=_blank]')].map(a => a.href);
    document.getElementById('ref-t').value = 'Test doc'; document.getElementById('ref-u').value = 'https://example.com/x'; refAdd();
    const added = /Test doc/.test(document.getElementById('ref-modal').innerText);
    refHide('https://example.com/x'); const gone = !/Test doc/.test(document.getElementById('ref-modal').innerText);
    const btn = !!document.querySelector('.nav-btn[onclick="refOpen()"]');
    document.getElementById('ref-modal').remove();
    return { ramp: /Position Player Ramp-Up 2027/.test(t), spec: /ALTIS Speed Programming Spec/.test(t), bio: /Biomechanics cheat sheet/.test(t), rules: /My Rules/.test(t), n: links.length, added, gone, btn };
  });
  ok('References: docs, dashboard pages, add/remove', refs.ramp && refs.spec && refs.bio && refs.rules && refs.n >= 5 && refs.added && refs.gone && refs.btn, refs);
  await p.evaluate(() => refOpen()); await shot('references'); await p.evaluate(() => document.getElementById('ref-modal').remove());

  // Rules check catches violations
  const bad = await p.evaluate(() => {
    const st = mrBuild({ phase: 'accumulation', weeks: 4, days: 4 });
    const fly = st.weekData[1].days.find(d => d.day === 'Tue').blocks[0].exercises.find(e => mrSpeedKind(e) === 'maxv'); fly.reps = '8';
    st.weekData[0].days.find(d => d.day === 'Tue').blocks[0].exercises.find(e => mrSpeedKind(e) === 'maxv').pct = '100%';
    st.mrRules.eventAfter = true; st.weekData[3].days.find(d => d.day === 'Tue').blocks[0].exercises.find(e => mrSpeedKind(e) === 'maxv').pct = '98%';
    const accelOnly = mrBuild({ phase: 'accumulation', weeks: 4, days: 4 }); accelOnly.weekData.forEach(w => w.days.forEach(d => (d.blocks[0] ? d.blocks[0].exercises : []).forEach(e => { if (mrSpeedKind(e) === 'accel') e.pct = '100%'; })));
    const dlOnly = mrBuild({ phase: 'accumulation', weeks: 4, days: 4 });
    return { L: mrCheck(st).map(i => i.text), dl: mrCheck(dlOnly).length, accel: mrCheck(accelOnly).length };
  });
  ok('flags +10% HSD jump', bad.L.some(t => /high-speed distance/.test(t)), bad.L);
  ok('flags back-to-back PR weeks', bad.L.some(t => /back to back/.test(t)), bad.L);
  ok('flags ≥ 95% before an event', bad.L.some(t => /before the event/.test(t)), bad.L);
  ok('deload never flags', bad.dl === 0, bad);
  ok('max-intent accels are not speed PRs', bad.accel === 0, bad);

  // UI: Program Builder → Template → Build from my rules
  await p.evaluate(() => { enterApp('programs'); });
  await wait(600);
  const ui = await p.evaluate(() => {
    const btn = document.querySelector('#mr-start button');
    mrOpenBuilder();
    return { btn: !!btn };
  });
  await wait(500);
  await shot('builder-modal');
  await p.evaluate(() => { MR.f.phase = 'realization'; mrRenderBuilder(); });
  const modal = await p.evaluate(() => { const t = document.getElementById('mr-build').innerText; return { contrast: /Contrast · BW jump/.test(t), adv: /· adv/.test(t) }; });
  await p.evaluate(() => document.getElementById('mr-go').click());
  await wait(800);
  const loaded = await p.evaluate(() => ({ onBuilder: !!document.querySelector('#plan-subtabs button.on') && /Program Builder/.test(document.querySelector('#plan-subtabs button.on').innerText), weeks: PB_STATE.weekData.length, rules: !!PB_STATE.mrRules, name: (document.getElementById('pb-program-name') || {}).value, phase: PB_STATE.phase }));
  ok('Build from my rules → Program Builder', ui.btn && modal.contrast && loaded.onBuilder && loaded.weeks === 4 && loaded.rules && /Realization/.test(loaded.name) && loaded.phase === 'realization', { ui, modal, loaded });
  await shot('loaded');

  // Send gate stops a rule break
  const gate = await p.evaluate(() => new Promise(res => {
    const fly = PB_STATE.weekData[1].days.find(d => d.day === 'Tue').blocks[0].exercises.find(e => mrSpeedKind(e) === 'maxv'); fly.reps = '9';
    let sent = false; Hooks.pass('pb:send', null, [], () => { sent = true; });
    setTimeout(() => { const g = document.getElementById('mr-gate'); res({ gate: !!g, sent, txt: g ? g.innerText.slice(0, 200) : '' }); if (g) g.remove(); }, 300);
  }));
  ok('send gate shows the speed rule', gate.gate && !gate.sent && /10%/.test(gate.txt), gate);
  const nogate = await p.evaluate(() => { const st = JSON.parse(JSON.stringify(PB_STATE)); delete PB_STATE.mrRules; const g = mrCheck(PB_STATE).length; let sent = false; Hooks.pass('pb:send', null, [], () => { sent = true; }); const shown = !!document.getElementById('mr-gate'); PB_STATE.mrRules = st.mrRules; return { g, shown }; });
  ok('other programs are not stopped by the speed gate', nogate.g > 0 && !nogate.shown, nogate);

  // My Rules page: tabs render; star moves to first; hide removes
  const page = await p.evaluate(() => {
    mrOpenRules('rules'); const r1 = /Never PR back-to-back/.test(document.getElementById('mr-rules').innerText);
    MR.tab = 'pool'; mrRenderRules();
    const before = mrPool().squat.map(x => x.name);
    mrPoolToggle('squat', before[1], 'star'); const after = mrPool().squat.map(x => x.name);
    mrPoolToggle('squat', before[2], 'off'); const hid = !mrPool().squat.some(x => x.name === before[2]);
    const synced = localStorage.getItem('cubs_sc_ex_pool_v1') != null;
    MR.tab = 'methods'; mrRenderRules(); const m = /Intensification · every athlete/i.test(document.getElementById('mr-rules').innerText);
    MR.tab = 'check'; mrRenderRules(); const ck = /speed rules|high-speed/.test(document.getElementById('mr-rules').innerText);
    mrPoolToggle('squat', before[1], 'star'); mrPoolToggle('squat', before[2], 'on');
    return { r1, starFirst: after[0] === before[1], hid, synced, m, ck };
  });
  ok('My Rules page: rules, pool star/hide, methods, check', page.r1 && page.starFirst && page.hid && page.synced && page.m && page.ck, page);
  await shot('rules-page');
  await p.evaluate(() => { const m = document.getElementById('mr-rules-modal'); if (m) m.remove(); });

  // Method picker tags
  const tags = await p.evaluate(() => {
    pbOpenDay(0, 1);
    const d = PB_STATE.weekData[0].days[1], bi = d.blocks.findIndex(b => b.blockType !== 'speed'), ei = d.blocks[bi].exercises.findIndex(e => e.pair === 'B');
    mtMethodMenu(bi, ei);
    const mo = document.getElementById('mt-method-modal'); const t = mo ? mo.innerText : ''; if (mo) mo.remove();
    return { quarter: /My use: 1¼ reps — intensification, every athlete/.test(t), adv: /My use: Advanced athletes only/.test(t) };
  });
  ok('method picker shows how he uses each method', tags.quarter && tags.adv, tags);

  // Method Library template loads with his exercises (toggle) — keeps the method's sets/reps
  const swap = await p.evaluate(() => {
    const t = mtGet('conjugate-4'); const orig = []; t.pbState.weekData[0].days.forEach(d => (d.blocks || []).forEach(b => b.exercises.forEach(e => orig.push(e.name + '|' + e.sets + 'x' + e.reps))));
    mtLoadIntoBuilder(t, '(Sandbox)');
    const now = []; PB_STATE.weekData[0].days.forEach(d => (d.blocks || []).forEach(b => b.exercises.forEach(e => now.push(e.name + '|' + e.sets + 'x' + e.reps))));
    const pool = mrPool(), mine = {}; Object.keys(pool).forEach(g => pool[g].forEach(x => mine[x.name] = 1));
    const changed = now.filter((x, i) => x !== orig[i]);
    const schemeKept = now.every((x, i) => x.split('|')[1] === orig[i].split('|')[1]);
    lsSave('cubs_sc_mr_swap_v1', 'off'); mtLoadIntoBuilder(t, '(Sandbox)');
    const off = []; PB_STATE.weekData[0].days.forEach(d => (d.blocks || []).forEach(b => b.exercises.forEach(e => off.push(e.name + '|' + e.sets + 'x' + e.reps))));
    lsSave('cubs_sc_mr_swap_v1', 'on');
    return { swapped: PB_STATE ? changed.length : 0, n: changed.length, schemeKept, offSame: off.join() === orig.join(), sample: changed.slice(0, 3), toMine: changed.every(x => mine[x.split('|')[0]]) };
  });
  ok('library templates load with his exercises, same scheme', swap.n > 0 && swap.schemeKept && swap.toMine && swap.offSame, swap);
  const bar = await p.evaluate(() => { mtOpenLibrary(); return new Promise(r => setTimeout(() => { const t = document.getElementById('mt-lib').innerText; document.querySelectorAll('.mt-modal').forEach(m => m.remove()); r(/My exercises ON/.test(t) && /Build from my rules/.test(t)); }, 400)); });
  ok('library bar has toggle + rules', bar);

  const caught = await p.evaluate(() => window.__errLog && __errLog.recent ? __errLog.recent().map(e => e.msg || String(e)) : []);
  ok('no page errors', !errs.length && !caught.length, { errs, caught });

  let fail = 0; for (const k of Object.keys(R)) { console.log((R[k] === 'PASS' ? '✓ ' : '✗ ') + k + (R[k] === 'PASS' ? '' : ' — ' + R[k])); if (R[k] !== 'PASS') fail++; }
  console.log(fail ? fail + ' FAILED' : 'ALL PASSED');
  await b.close(); srv.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
