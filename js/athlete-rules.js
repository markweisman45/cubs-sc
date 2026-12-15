// ═══════════════════════════════════════════════════════════════════════════
// 🧍 Athlete rules — exercises each athlete likes or won't do (Mark, Dec 2026)
//
// Applied to every NEW program for that athlete, in two places:
//   • when a program loads into Program Builder for him (My Rules build, Method Library,
//     Annual Plan "Start Program") — the 'mt:template' transform, so you see his exercises
//   • when you Send (each athlete's own copy) — the 'send:prepare' transform in
//     prepareForAthlete(), before loads are worked out, so % loads use the right 1RM.
//     Each swap is listed under his name in the Send window.
// Programs already sent are left alone unless you send them again.
//
// A rule: { what, slot, use, why }
//   what  — a movement class (AR_CLASSES) or 'ex:<exact exercise name>'
//   slot  — 'any' | 'main' (A/B pairs: the main lift) | 'support' (C/D/E)
//   use   — { one: name }                       always this exercise
//           { phase: { accumulation, intensification, realization, french, inseason } }
//           { alt: [a, b] }                     alternate each block (vs his last program)
//           { db: 1 }                           the dumbbell version of a barbell bench
//           { dbv: 1 }                          the dumbbell / goblet version (bar on back → DB)
// First matching rule wins for each exercise. Stored per athlete in cubs_sc_athlete_rules_v1;
// athletes not in the store use AR_SEED (Mark's Dec 15 answers).
// ═══════════════════════════════════════════════════════════════════════════
var AR_KEY = 'cubs_sc_athlete_rules_v1';
var AR_PHASES = [['accumulation', 'Accumulation'], ['intensification', 'Intensification'], ['realization', 'Realization'], ['french', 'French Contrast Peak'], ['inseason', 'In-season']];
var AR_NO_LOAD = /belt|goblet|\bdb\b|dumbbell|\bkb\b|kettlebell|jump|\biso\b|pulses|p\/r|leg press|hack|sissy|landmine|zercher|band|air squat|bodyweight|rhythmic|cossack|pistol|skater|deep squat|overcoming|single leg|\bsl\b/i;   // bodyweight drills & mobility aren't barbell squats
var AR_CLASSES = {
  'bb-squat': { label: 'Barbell squats (back, front, box, safety bar)', test: function (n, c) { return /squat/i.test(n) && arGroup(n, c) === 'squat' && !AR_NO_LOAD.test(n); } },
  'squat-belt': { label: 'Barbell squats + belt squat', test: function (n, c) { return AR_CLASSES['bb-squat'].test(n, c) || /^belt squat$/i.test(n); } },
  'main-lb': { label: 'Main lower-body barbell lift (squats, barbell lunges / split squats)', test: function (n, c) { return AR_CLASSES['bb-squat'].test(n, c) || /^(bb|barbell)\b.*(lunge|split squat)|\(bb\)/i.test(n) && !/lateral|jump/i.test(n); } },
  'bar-on-back': { label: 'Bar on back or front rack (squats, lunges, split squats, step-ups, good mornings)', test: function (n, c) {
    return AR_CLASSES['bb-squat'].test(n, c) || /^(bb|barbell|safety bar|ssb|fr)\b.*(lunge|split|step)|\((bb|fr)\)|good morning/i.test(n) && !/zercher|cable|\bdb\b|goblet/i.test(n); } },
  'bb-bench': { label: 'Barbell bench (flat, close-grip, incline, Swiss bar)', test: function (n) { return /bench press/i.test(n) && !/\bdb\b|dumbbell|band|overcoming|plyo|jump|\biso\b/i.test(n); } },
  // staggered / B-stance / kickstand pulls are single-leg-bias accessories, not the main deadlift
  'floor-dl': { label: 'Straight-bar deadlifts from the floor', test: function (n) { return /deadlift/i.test(n) && !/trap bar|romanian|rdl|\bsl\b|\bss\b|single|staggered|stance|kickstand|offset|suitcase|\bkb\b|\bdb\b|elevated|block|rack|zercher|jump|\biso\b|overcoming/i.test(n); } },
  'trap-dl': { label: 'Trap bar deadlifts from the floor', test: function (n) { return /trap bar deadlift/i.test(n) && !/elevated|\bsl\b|single|jump/i.test(n); } },
  'any-floor-dl': { label: 'Any deadlift from the floor (straight or trap bar)', test: function (n, c) { return AR_CLASSES['floor-dl'].test(n, c) || AR_CLASSES['trap-dl'].test(n, c); } },
  'prone-curl': { label: 'Prone (lying) leg curl machine', test: function (n) { return /(lying|prone) leg curl/i.test(n); } }
};
var AR_DBV = {   // bar on back / front rack → his version without the bar
  'Bb Split Squat': 'Db Split Squat', 'RFE Split Squat (BB)': 'RFE Split Squat (DB)', 'RFE Split Squat (FR)': 'RFE Split Squat (DB)',
  'Bb Step-Up': 'Db Step-Up', 'BB Lunge (reverse)': 'Db Lunge (reverse)', 'Bb Lunge (reverse)': 'Db Lunge (reverse)', 'Bb Reverse Lunge': 'Db Lunge (reverse)', 'Bb Lateral Lunge': 'Goblet Lateral Lunge', 'FR Lateral Lunge': 'Goblet Lateral Lunge',
  'Bb Good Morning': 'Bb RDL', 'Seated Good Morning': 'Bb RDL'
};
var AR_NEW_EX = [   // [category, name, 1RM link] — added to the library the first time a rule uses them
  ['Deadlift Variations', 'Elevated Trap Bar Deadlift', 'Trap Bar DL'],
  ['Squat Variations', 'Safety Bar Reverse Lunge', ''],
  ['Squat Variations', 'Safety Bar Split Squat', '']
];
var AR_DB_BENCH = 'DB bench instead of barbell bench';
var AR_SEED = {
  'Nico Hoerner': [
    { what: 'bb-squat', slot: 'main', use: { one: 'Safety Bar Squat' }, why: 'Main squat: safety bar' },
    { what: 'bb-bench', slot: 'any', use: { db: 1 }, why: AR_DB_BENCH },
    { what: 'any-floor-dl', slot: 'any', use: { one: 'Elevated Trap Bar Deadlift' }, why: 'Elevated trap bar — no straight-bar deadlifts' },
    { what: 'prone-curl', slot: 'any', use: { one: 'SL SB Leg Curl' }, why: 'Doesn\'t like the prone leg curl machine' }
  ],
  'Michael Busch': [
    { what: 'bb-squat', slot: 'main', use: { one: 'Belt Squat' }, why: 'No bar on his back or front rack — main squat: belt squat' },
    { what: 'bb-squat', slot: 'support', use: { one: 'Goblet Squat' }, why: 'Goblet squat only as high-volume supporting work' },
    { what: 'bar-on-back', slot: 'any', use: { dbv: 1 }, why: 'No bar on his back or front rack' },
    { what: 'bb-bench', slot: 'any', use: { db: 1 }, why: AR_DB_BENCH },
    { what: 'any-floor-dl', slot: 'any', use: { one: 'Elevated Trap Bar Deadlift' }, why: 'Elevated trap bar — no straight-bar deadlifts' }
  ],
  'Pete Crow-Armstrong': [
    { what: 'bb-squat', slot: 'main', use: { phase: { accumulation: 'Front Squat', intensification: 'Front Squat', realization: 'Box Squat', french: 'Box Squat' } }, why: 'Front squat first 2 phases, then box squat' },
    { what: 'any-floor-dl', slot: 'any', use: { phase: { accumulation: 'Snatch Grip Deadlift', intensification: 'Conventional Deadlift', realization: 'Trap Bar Deadlift', french: 'Trap Bar Deadlift', inseason: 'Trap Bar Deadlift' } }, why: 'Snatch grip / conventional — trap bar saved for peaking and in-season' },
    { what: 'bb-bench', slot: 'any', use: { db: 1 }, why: AR_DB_BENCH }
  ],
  'Ryan Rolison': [
    { what: 'main-lb', slot: 'main', use: { alt: ['Safety Bar Reverse Lunge', 'Safety Bar Split Squat'] }, why: 'Main lower-body lift: safety bar reverse lunge / split squat, alternating each block' },
    { what: 'bb-bench', slot: 'any', use: { db: 1 }, why: AR_DB_BENCH }
  ],
  'Colin Rea': [
    { what: 'any-floor-dl', slot: 'any', use: { one: 'Bb RDL' }, why: 'Doesn\'t deadlift from the floor — RDL' },
    { what: 'squat-belt', slot: 'main', use: { alt: ['Back Squat', 'Belt Squat'] }, why: 'Squat alternates back squat / belt squat each block' },
    { what: 'bb-bench', slot: 'any', use: { db: 1 }, why: AR_DB_BENCH }
  ]
};

// ── Store ───────────────────────────────────────────────────────────────────
function arStore() { try { return JSON.parse(localStorage.getItem(AR_KEY) || '{}') || {}; } catch (e) { return {}; } }
function arRules(name) { var s = arStore(); return Array.isArray(s[name]) ? s[name] : (AR_SEED[name] || []); }
function arSetRules(name, list) {
  var s = arStore(); s[name] = list;
  lsSave(AR_KEY, JSON.stringify(s), 'Athlete rules');
  if (typeof syncToSupabase === 'function') setTimeout(syncToSupabase, 800);
}
function arAthletes() { var s = arStore(), o = {}; Object.keys(AR_SEED).forEach(function (n) { o[n] = 1; }); Object.keys(s).forEach(function (n) { o[n] = 1; }); return Object.keys(o).filter(function (n) { return arRules(n).length; }).sort(); }

// ── Matching ────────────────────────────────────────────────────────────────
function arGroup(n, c) {
  if (!c && typeof mrDbEx === 'function') c = (mrDbEx(n) || {}).cat || '';   // typed-in rows may carry no category
  return typeof mrGroup === 'function' ? mrGroup(n, c, 'lift') : '';
}
function arMatches(rule, ex) {
  var n = String(ex.name || ''); if (!n) return false;
  if (String(rule.what).indexOf('ex:') === 0) return n.toLowerCase() === rule.what.slice(3).toLowerCase();
  var C = AR_CLASSES[rule.what]; return !!(C && C.test(n, ex.cat || ''));
}
function arSlot(ex, block) {
  var L = String(ex.pair || '').trim().charAt(0).toUpperCase();
  if ('AB'.indexOf(L) >= 0 && L) return 'main';
  if ('CDEFG'.indexOf(L) >= 0 && L) return 'support';
  var first = (block.exercises || []).filter(function (x) { return x && x.name && x.type !== 'speed'; })[0];
  return first === ex ? 'main' : 'support';
}
// Phase of a program: his rules build → template phase → name → season
function arPhase(st, ctx) {
  ctx = ctx || {};
  var txt = [st.phaseLabel, st.name, ctx.name].join(' ');
  if (/in-?season/i.test(txt)) return 'inseason';
  if (/french/i.test(txt)) return 'french';
  if (st.mrRules && st.mrRules.phase) return st.mrRules.phase;
  var p = String(st.phase || '').toLowerCase();
  if (/accum/.test(p)) return 'accumulation';
  if (/transmut|intensif/.test(p)) return 'intensification';
  if (/realiz|peak/.test(p)) return 'realization';
  if (typeof isOffseason === 'function' && !isOffseason()) return 'inseason';
  return null;
}
function arNames(pb) {
  var o = {}; ((pb && pb.weekData) || []).forEach(function (w) { (w.days || []).forEach(function (d) { (d.blocks || []).forEach(function (b) { (b.exercises || []).forEach(function (e) { if (e && e.name) o[e.name] = 1; }); }); }); });
  return o;
}
// Alternate each block: whichever he did NOT use in his most recent earlier program
function arAltPick(athlete, names, beforeISO) {
  var before = beforeISO || (typeof isoDate === 'function' ? isoDate(new Date(Date.now() + 864e5)) : '9999');
  var rows = (typeof PROGRAM_ROWS !== 'undefined' ? PROGRAM_ROWS : []).filter(function (r) { return r.athlete === athlete && r.pb; }).map(function (r) {
    var sp = typeof ofSpan === 'function' ? ofSpan(r) : null; return { r: r, start: (sp && sp.start) || r.pb.startDate || '' };
  }).filter(function (x) { return x.start && x.start < before; }).sort(function (a, b) { return a.start < b.start ? 1 : -1; });
  for (var i = 0; i < rows.length; i++) {
    var have = arNames(rows[i].r.pb);
    for (var j = 0; j < names.length; j++) if (have[names[j]]) return { name: names[(j + 1) % names.length], last: names[j], from: rows[i].r.name };
  }
  return { name: names[0], last: null, from: null };
}
function arDbBench(n) { return /close/i.test(n) || /swiss|football|neutral/i.test(n) ? 'Neutral Grip DB Bench Press' : /incline/i.test(n) ? 'Db Incline Bench Press' : 'Db Bench Press'; }
// What this rule turns the exercise into ('' = leave it; {skip:msg} = can't decide)
function arTarget(rule, ex, phase, athlete, ctx) {
  var u = rule.use || {};
  if (u.one) return { name: u.one };
  if (u.db) return { name: arDbBench(ex.name) };
  if (u.dbv) return AR_DBV[ex.name] ? { name: AR_DBV[ex.name] } : { skip: ex.name + ' — no bar-free version on file, left as written' };
  if (u.phase) {
    if (!phase) return { skip: ex.name + ' — phase unknown, left as written' };
    return u.phase[phase] ? { name: u.phase[phase] } : { name: '' };
  }
  if (u.alt && u.alt.length) {
    ctx.alt = ctx.alt || {};
    var k = u.alt.join('|');
    if (!ctx.alt[k]) ctx.alt[k] = arAltPick(athlete, u.alt, ctx.startDate);
    return { name: ctx.alt[k].name, alt: ctx.alt[k] };
  }
  return { name: '' };
}
function arEnsureExercises(st) {
  var db = typeof EXERCISE_DB !== 'undefined' ? EXERCISE_DB : null; if (!db) return;
  var have = {}; db.forEach(function (e) { if (e && e.name) have[e.name.toLowerCase()] = 1; });
  var used = arNames(st), add = AR_NEW_EX.filter(function (e) { return used[e[1]] && !have[e[1].toLowerCase()]; });
  add.forEach(function (e) { var o = { cat: e[0], name: e[1], video: '', notes: 'Added for athlete rules' }; if (e[2]) o.liftKey = e[2]; db.push(o); });
  if (add.length && typeof persistExerciseDB === 'function') { try { persistExerciseDB(); } catch (x) { __errLog.caught(x, 'athlete rules add exercises'); } }
}
// Apply his rules to st (changed in place). Returns { n, notes, swaps:[[from,to,why]] }
function arApply(st, athlete, ctx) {
  ctx = ctx || {};
  var rules = athlete ? arRules(athlete) : [], out = { n: 0, notes: [], swaps: [] };
  if (!rules.length || !st || !st.weekData) return out;
  var phase = arPhase(st, ctx), seen = {}, skipped = {}, alts = {};
  st.weekData.forEach(function (w) { (w.days || []).forEach(function (d) { (d.blocks || []).forEach(function (b) {
    if (/^(speed|prep|mobility|esd|session-header)$/.test(b.blockType || '')) return;
    (b.exercises || []).forEach(function (ex) {
      if (!ex || !ex.name || ex.type === 'speed') return;
      var slot = arSlot(ex, b);
      for (var i = 0; i < rules.length; i++) {
        var r = rules[i];
        if (r.slot && r.slot !== 'any' && r.slot !== slot) continue;
        if (!arMatches(r, ex)) continue;
        var t = arTarget(r, ex, phase, athlete, ctx);
        if (t.skip) { skipped[t.skip] = 1; break; }
        if (t.alt) alts[t.alt.name] = t.alt;
        if (!t.name || t.name === ex.name) break;
        var from = ex.name, dbx = typeof mrDbEx === 'function' ? mrDbEx(t.name) : null;
        ex.arFrom = ex.arFrom || from; ex.name = t.name;
        if (dbx && dbx.cat) ex.cat = dbx.cat;
        delete ex.liftKey; delete ex.calcWeight; delete ex.base1RM;
        // % only works with a 1RM link; otherwise effort, with the % kept in the notes
        var linked = (dbx && dbx.liftKey) || AR_NEW_EX.some(function (e) { return e[1] === t.name && e[2]; });
        if (/%/.test(String(ex.load || '')) && !linked && typeof mrLoad === 'function') {
          var pv = parseFloat(ex.load), lo = mrLoad(t.name, pv, '');
          if (lo && lo.load && !/%/.test(lo.load)) { ex.load = lo.load; ex.notes = lo.notes + (ex.notes ? ' · ' + ex.notes : ''); }
        }
        out.n++;
        var key = from + '→' + t.name; if (!seen[key]) { seen[key] = 1; out.swaps.push([from, t.name, r.why || '']); }
        break;
      }
    });
  }); }); });
  if (out.n) arEnsureExercises(st);
  var nm = athlete.split(' ').slice(-1)[0];
  if (out.swaps.length) out.notes.push('🧍 ' + nm + '\'s rules — ' + out.swaps.map(function (s) { return s[0] + ' → ' + s[1]; }).join('; '));
  Object.keys(alts).forEach(function (k) { var a = alts[k]; out.notes.push('🔁 ' + k + ' this block' + (a.last ? ' (last block: ' + a.last + ')' : ' (first block on this rule)')); });
  Object.keys(skipped).forEach(function (s) { out.notes.push('⚠ ' + nm + '\'s rules: ' + s); });
  st.arApplied = { athlete: athlete, phase: phase, swaps: out.swaps, at: new Date().toISOString() };
  return out;
}

// ── Hooks ───────────────────────────────────────────────────────────────────
var AR_LAST = null;
// Program Builder: a program loaded for an athlete gets his exercises right away
Hooks.transform('mt:template', function (st, t, athlete) {
  if (!athlete || athlete === '(Sandbox)' || String(athlete).indexOf('grp:') === 0) return st;
  var r = arApply(st, athlete, { name: t && t.name });
  AR_LAST = r.n ? { athlete: athlete, r: r } : null;
  return st;
}, 'athlete rules · build');
Hooks.on('pb:loaded', function () {
  if (!AR_LAST) return; var a = AR_LAST; AR_LAST = null;
  setTimeout(function () { if (typeof showStatus === 'function') showStatus('🧍 ' + a.athlete + '\'s rules applied — ' + a.r.swaps.map(function (s) { return s[0] + ' → ' + s[1]; }).join('; ')); }, 1200);
}, 'athlete rules · status');
// Send: every athlete's own copy, before loads are worked out
Hooks.transform('send:prepare', function (pre, player, opts) {
  var st = JSON.parse(JSON.stringify(pre.st));
  var r = arApply(st, player, { startDate: opts && opts.startDate });
  return { st: st, notes: (pre.notes || []).concat(r.notes) };
}, 'athlete rules · send');
// Program Check: anything his rules will still change (e.g. added by hand after the build)
Hooks.transform('pb:checkRules', function (out, state) {
  var who = state && state.athlete; if (!who || who === '(Sandbox)' || !arRules(who).length) return out;
  var copy = JSON.parse(JSON.stringify(state)), r = arApply(copy, who, { startDate: state.startDate });
  r.swaps.forEach(function (s) { out.push({ level: 'warn', msg: who + '\'s rule: ' + s[0] + ' → ' + s[1] + ' when sent' + (s[2] ? ' (' + s[2] + ')' : '') }); });
  return out;
}, 'athlete rules · check');

// ── Editor (My Rules → 🧍 Athlete rules) ─────────────────────────────────────
var AR_UI = { athlete: null };
function arUseText(u) {
  u = u || {};
  if (u.one) return u.one;
  if (u.db) return 'DB version (Db Bench / Neutral Grip DB / Db Incline)';
  if (u.dbv) return 'DB / goblet version without the bar';
  if (u.phase) return AR_PHASES.filter(function (p) { return u.phase[p[0]]; }).map(function (p) { return p[1] + ': ' + u.phase[p[0]]; }).join(' · ') || '—';
  if (u.alt) return 'Alternate each block: ' + u.alt.join(' ↔ ');
  return '—';
}
function arWhatText(w) { return String(w).indexOf('ex:') === 0 ? w.slice(3) : (AR_CLASSES[w] ? AR_CLASSES[w].label : w); }
function arSlotText(s) { return s === 'main' ? 'main lift (A/B)' : s === 'support' ? 'supporting lifts (C/D/E)' : 'anywhere'; }
function arTab() {
  var list = arAthletes(), who = AR_UI.athlete || list[0] || '';
  var roster = typeof PLAYERS !== 'undefined' ? Object.keys(PLAYERS).sort() : [];
  var chips = list.map(function (n) { return '<span onclick="arPick(\'' + jsq(n) + '\')" style="' + (n === who ? MT_CHIP_ON : MT_CHIP) + '">' + escHtml(n) + ' · ' + arRules(n).length + '</span>'; }).join(' ');
  var add = '<select onchange="if(this.value){arPick(this.value);}" style="background:#0f1320;border:1px solid rgba(255,255,255,0.14);border-radius:6px;color:#cbd5e1;font-size:11px;padding:4px 6px;"><option value="">+ Add an athlete…</option>'
    + roster.filter(function (n) { return list.indexOf(n) < 0; }).map(function (n) { return '<option>' + escHtml(n) + '</option>'; }).join('') + '</select>';
  var rules = who ? arRules(who) : [];
  var rows = rules.map(function (r, i) {
    return '<tr><td style="padding:7px 8px;color:#e2e8f0;font-size:12px;">' + escHtml(arWhatText(r.what)) + '<div style="font-size:10.5px;color:var(--text3);">' + escHtml(arSlotText(r.slot)) + '</div></td>'
      + '<td style="padding:7px 8px;color:#fbbf24;font-size:12px;">→ ' + escHtml(arUseText(r.use)) + '</td>'
      + '<td style="padding:7px 8px;color:var(--text2);font-size:11px;">' + escHtml(r.why || '') + '</td>'
      + '<td style="padding:7px 8px;text-align:right;white-space:nowrap;"><button onclick="arMove(' + i + ',-1)" title="Earlier — the first rule that matches wins" style="background:none;border:none;color:var(--text3);cursor:pointer;">▲</button><button onclick="arMove(' + i + ',1)" style="background:none;border:none;color:var(--text3);cursor:pointer;">▼</button><button onclick="arDel(' + i + ')" title="Remove" style="background:none;border:none;color:#f87171;cursor:pointer;">✕</button></td></tr>';
  }).join('');
  var sel = 'background:#0f1320;border:1px solid rgba(255,255,255,0.14);border-radius:6px;color:#e2e8f0;font-size:11.5px;padding:5px 6px;';
  var exList = '<datalist id="ar-ex">' + (typeof EXERCISE_DB !== 'undefined' ? EXERCISE_DB : []).map(function (e) { return e && e.name ? '<option value="' + escHtml(e.name) + '">' : ''; }).join('') + AR_NEW_EX.map(function (e) { return '<option value="' + escHtml(e[1]) + '">'; }).join('') + '</datalist>';
  var form = who ? '<div style="margin-top:12px;padding:10px;border-radius:8px;background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.08);">'
    + '<div style="font-size:11px;font-weight:700;color:#a5b4fc;text-transform:uppercase;letter-spacing:.5px;margin-bottom:8px;">Add a rule for ' + escHtml(who) + '</div>'
    + '<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:11.5px;color:var(--text2);">When the program has '
    + '<select id="ar-what" style="' + sel + '">' + Object.keys(AR_CLASSES).map(function (k) { return '<option value="' + k + '">' + escHtml(AR_CLASSES[k].label) + '</option>'; }).join('') + '<option value="ex">this exercise…</option></select>'
    + '<input id="ar-what-ex" list="ar-ex" placeholder="exercise name" style="' + sel + 'display:none;width:190px;">'
    + ' as <select id="ar-slot" style="' + sel + '"><option value="any">anywhere</option><option value="main">the main lift (A/B)</option><option value="support">a supporting lift (C/D/E)</option></select>'
    + ' use <select id="ar-use" style="' + sel + '"><option value="one">this exercise</option><option value="phase">by phase</option><option value="alt">alternate each block</option><option value="db">DB bench version</option><option value="dbv">DB / goblet version</option></select></div>'
    + '<div id="ar-use-one" style="margin-top:6px;"><input id="ar-one" list="ar-ex" placeholder="e.g. Belt Squat" style="' + sel + 'width:220px;"></div>'
    + '<div id="ar-use-phase" style="margin-top:6px;display:none;">' + AR_PHASES.map(function (p) { return '<label style="display:inline-block;margin:0 8px 4px 0;font-size:11px;color:var(--text3);">' + p[1] + '<br><input id="ar-ph-' + p[0] + '" list="ar-ex" placeholder="leave as written" style="' + sel + 'width:150px;"></label>'; }).join('') + '</div>'
    + '<div id="ar-use-alt" style="margin-top:6px;display:none;"><input id="ar-alt-a" list="ar-ex" placeholder="first" style="' + sel + 'width:170px;"> ↔ <input id="ar-alt-b" list="ar-ex" placeholder="second" style="' + sel + 'width:170px;"></div>'
    + '<div style="margin-top:6px;display:flex;gap:6px;"><input id="ar-why" placeholder="Why (shows in the Send window) — e.g. low back, no bar on his back" style="' + sel + 'flex:1;"><button onclick="arAdd()" style="padding:6px 12px;background:#6366f1;border:none;border-radius:6px;color:#fff;font-size:11.5px;font-weight:700;cursor:pointer;">Add rule</button></div></div>' : '';
  setTimeout(arWireForm, 0);
  return '<div style="font-size:12px;color:var(--text2);margin-bottom:10px;line-height:1.55;">What each athlete likes or won\'t do. New programs for him use these automatically — when you build one for him (My Rules, Method Library, Annual Plan) and again when you Send, where each swap is listed under his name. Programs already sent stay as they are until you send them again. The first rule that matches an exercise wins.</div>'
    + '<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:10px;">' + chips + ' ' + add + '</div>'
    + (who ? '<table style="width:100%;border-collapse:collapse;"><tbody>' + (rows || '<tr><td style="padding:8px;color:var(--text3);font-size:12px;">No rules yet.</td></tr>') + '</tbody></table>'
      + (AR_SEED[who] ? '<div style="margin-top:6px;font-size:10.5px;"><a href="#" onclick="arReset();return false;" style="color:var(--text3);">Reset ' + escHtml(who) + ' to the rules from Dec 15</a></div>' : '') : '')
    + form + exList;
}
function arWireForm() {
  var u = document.getElementById('ar-use'), w = document.getElementById('ar-what'); if (!u || !w) return;
  var show = function () { ['one', 'phase', 'alt'].forEach(function (k) { var el = document.getElementById('ar-use-' + k); if (el) el.style.display = u.value === k ? 'block' : 'none'; }); };
  u.onchange = show; show();
  w.onchange = function () { var e = document.getElementById('ar-what-ex'); if (e) e.style.display = w.value === 'ex' ? 'inline-block' : 'none'; };
}
function arPick(n) { AR_UI.athlete = n; if (!arAthletes().length || arAthletes().indexOf(n) < 0) { /* new athlete: empty list until a rule is added */ } arRefresh(); }
function arRefresh() { if (typeof mrRenderRules === 'function') mrRenderRules(); }
function arAdd() {
  var who = AR_UI.athlete || arAthletes()[0]; if (!who) return;
  var v = function (id) { var e = document.getElementById(id); return e ? String(e.value || '').trim() : ''; };
  var what = v('ar-what'); if (what === 'ex') { if (!v('ar-what-ex')) { alert('Type the exercise name'); return; } what = 'ex:' + v('ar-what-ex'); }
  var useK = v('ar-use'), use = {};
  if (useK === 'one') { if (!v('ar-one')) { alert('Pick the exercise to use'); return; } use.one = v('ar-one'); }
  else if (useK === 'phase') { use.phase = {}; AR_PHASES.forEach(function (p) { if (v('ar-ph-' + p[0])) use.phase[p[0]] = v('ar-ph-' + p[0]); }); if (!Object.keys(use.phase).length) { alert('Fill in at least one phase'); return; } }
  else if (useK === 'alt') { if (!v('ar-alt-a') || !v('ar-alt-b')) { alert('Pick both exercises'); return; } use.alt = [v('ar-alt-a'), v('ar-alt-b')]; }
  else use[useK] = 1;
  var list = arRules(who).slice(); list.push({ what: what, slot: v('ar-slot') || 'any', use: use, why: v('ar-why') });
  arSetRules(who, list); AR_UI.athlete = who; arRefresh();
}
function arDel(i) { var who = AR_UI.athlete || arAthletes()[0], list = arRules(who).slice(); list.splice(i, 1); arSetRules(who, list); arRefresh(); }
function arMove(i, d) { var who = AR_UI.athlete || arAthletes()[0], list = arRules(who).slice(), j = i + d; if (j < 0 || j >= list.length) return; var t = list[i]; list[i] = list[j]; list[j] = t; arSetRules(who, list); arRefresh(); }
function arReset() { var who = AR_UI.athlete; if (!who || !AR_SEED[who]) return; var s = arStore(); delete s[who]; lsSave(AR_KEY, JSON.stringify(s), 'Athlete rules'); if (typeof syncToSupabase === 'function') setTimeout(syncToSupabase, 800); arRefresh(); }
