// ═══════════════════════════════════════════════════════════════════════════
// Annual Plan × Mark's rules (js/my-rules.js)
//   1. 📏 Blocks from his rules: a block can be "Accumulation / Intensification / Realization /
//      French contrast — from my rules". 🚀 Start Program builds it for the athlete (his speed
//      starting point included) instead of loading a course template.
//   2. ⚡ Speed rows under the lifting blocks: high-speed yards per week and speed-PR weeks (★),
//      read from the live / linked program — or projected from the rules for blocks not built
//      yet, carrying each block's volume into the next. A jump > 10% (or back-to-back PRs) across
//      weeks or blocks is outlined red.
//   3. 🏃 Total running: lifting-day sprint yards + the Baseball Ramp sheet's sprint yards.
// Prefix: asp…  Loaded after js/my-rules.js (js/ramp.js loads later, so its rows land below these).
// ═══════════════════════════════════════════════════════════════════════════
var ASP_PHASES = [['', 'Phase template / build it myself'], ['accumulation', '📏 Accumulation — from my rules'], ['intensification', '📏 Intensification — from my rules'],
  ['realization', '📏 Realization — from my rules'], ['french', '📏 French contrast peak — from my rules']];
var ASP_TYPE = { accumulation: 'accumulation', intensification: 'transmutation', realization: 'realization', french: 'realization' };

// ── 1. Block modal: "Program from" ──────────────────────────────────────────
Hooks.on('annual:blockModal', function (m, b) {
  var grid = m.querySelector('#ab-weeks'); if (!grid) return;
  var box = document.createElement('div'); box.id = 'asp-box';
  box.style.cssText = 'margin-bottom:12px;padding:10px;border-radius:6px;background:rgba(245,158,11,0.07);border:1px solid rgba(245,158,11,0.3);';
  var sel = 'background:#0d1117;border:1px solid rgba(255,255,255,0.1);border-radius:6px;padding:6px 8px;color:#fff;font-size:12px;';
  box.innerHTML = '<label style="font-size:10px;color:#fbbf24;text-transform:uppercase;letter-spacing:.5px;display:block;margin-bottom:5px;">Program for this block</label>'
    + '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;"><select id="asp-phase" style="' + sel + 'flex:1;min-width:220px;">'
    + ASP_PHASES.map(function (p) { return '<option value="' + p[0] + '"' + ((b.mrPhase || '') === p[0] ? ' selected' : '') + '>' + escHtml(p[1]) + '</option>'; }).join('') + '</select>'
    + '<select id="asp-days" style="' + sel + '"><option value="4"' + (b.mrDays !== 3 && b.mrDays !== 6 ? ' selected' : '') + '>4-day U/L</option><option value="3"' + (b.mrDays === 3 ? ' selected' : '') + '>3-day total body</option><option value="6"' + (b.mrDays === 6 ? ' selected' : '') + '>6-day (Realization only)</option></select></div>'
    + '<div style="font-size:10.5px;color:var(--text3);margin-top:5px;">🚀 Start Program builds it from your rules for the athlete — his speed volume picks up from his last program. Weeks over 5 repeat the phase.</div>'
    + (b.tplKey && !b.mrPhase ? '<div style="font-size:10.5px;color:var(--text3);margin-top:3px;">Now: loads the phase template "' + escHtml(b.tplKey) + '".</div>' : '');
  var anchor = grid.closest('div[style*="grid-template-columns"]');
  if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(box, anchor.nextSibling);
}, 'annual speed · block program');
Hooks.transform('annual:blockSave', function (b, m) {
  var ph = m && m.querySelector('#asp-phase'); if (!ph) return b;
  var v = ph.value, days = +(m.querySelector('#asp-days') || {}).value || 4;
  if (v) { b.mrPhase = v; b.mrDays = days === 6 && v !== 'realization' ? 4 : days; b.type = ASP_TYPE[v] || b.type; if (b.tplKey) { b.tplKeyWas = b.tplKey; delete b.tplKey; } }
  else if (b.mrPhase) { delete b.mrPhase; delete b.mrDays; if (b.tplKeyWas) { b.tplKey = b.tplKeyWas; delete b.tplKeyWas; } }
  return b;
}, 'annual speed · block program');
// 🚀 Start Program → build from the rules
Hooks.on('annual:start', function (ctx) {
  var b = ctx.block, ath = ctx.athlete || '';
  if (!b || !b.mrPhase) return;
  var go = function () {
    setTimeout(function () {
      var who = ath.indexOf('grp:') === 0 ? '(Sandbox)' : ath;
      var opt = { athlete: who, phase: b.mrPhase, weeks: (b.weeks || 4) >= 5 ? 5 : 4, days: b.mrDays === 3 || b.mrDays === 6 ? b.mrDays : 4, pitcher: mrIsPitcher(who), advanced: mrLevel(who) === 'advanced', fcStyle: 'classic', realPair: 'bw', eventAfter: false };
      var st; try { st = mrBuild(opt); } catch (e) { __errLog.caught(e, 'annual build from rules'); return; }
      mtLoadIntoBuilder({ name: mrTitle(opt), notes: 'Built from your rules', pbState: st, mr: true }, who, { weeks: b.weeks, startDate: b.startDate, name: (BLOCK_TYPES[b.type] || {}).label + ' — ' + (who === '(Sandbox)' ? 'group' : who) });
      if (typeof PB_STATE !== 'undefined' && PB_STATE) PB_STATE.mrRules = st.mrRules;
    }, 300);
  };
  if (typeof mtEnsure === 'function') mtEnsure(go); else go();
}, 'annual speed · build from rules');
Hooks.on('annual:editBlock', function (id) {
  try {
    var b = apPlan().blocks.find(function (x) { return x.id === id; }); if (!b || !b.mrPhase) return;
    document.querySelectorAll('button').forEach(function (btn) {
      if (/Start Program/.test(btn.textContent)) btn.innerHTML = '🚀 Start Program — build ' + escHtml(MR_RULES.phases[b.mrPhase].label) + ' from my rules';
    });
  } catch (e) { __errLog.caught(e, 'annual speed · button'); }
}, 'annual speed · button');

// ── 2 + 3. Speed rows ───────────────────────────────────────────────────────
function aspProgWeek(b, w, athlete) {
  // the linked / sent program's week for this calendar week (same lookup as the Sets × Reps row)
  if (typeof alResolve !== 'function') return null;
  var prog = alResolve(b, athlete); if (!prog || !prog.pbState || !prog.pbState.weekData) return null;
  var idx = w.wkInBlock - 1, s = alLocal(alStart(prog));
  if (s) idx = Math.round((w.ws - s) / (7 * 864e5));
  return idx >= 0 ? prog.pbState.weekData[idx] || null : null;
}
function aspTplWeek(b, w) {
  if (!b.tplKey || typeof mtGet !== 'function' || typeof METHOD_TEMPLATES === 'undefined' || typeof MW_TEMPLATES === 'undefined') return null;
  var t = mtGet(b.tplKey); if (!t) return null;
  var W = t.pbState.weekData; return W[(w.wkInBlock - 1) % W.length] || null;
}
// One entry per grid week: { hsd, days, pr, dl, total, src: 'live'|'linked'|'rules'|'tpl', flag }
function aspSpeedModel(M) {
  var out = {}, cur = null, curDays = 4, prev = null, prevWeek = null, plans = {}, athlete = M.athlete;
  var startOf = function () { return cur ? { src: 'program', themes: cur } : (mrSpeedStart(athlete) || { src: 'level', themes: MR_START_LEVELS.some.themes }); };
  M.weeks.forEach(function (w) {
    var e = null, wk = null, src = '';
    if (w.live && w.live.wk) { wk = w.live.wk; src = 'live'; }
    else if (w.b) { wk = aspProgWeek(w.b, w, athlete); if (wk) src = 'linked'; }
    if (!wk && w.b && w.b.tplKey) { wk = aspTplWeek(w.b, w); if (wk) src = 'tpl'; }
    if (wk) {
      var s = mrWeekSpeed(wk), sum = 0; Object.keys(s.hsd).forEach(function (d) { sum += s.hsd[d]; });
      e = { hsd: Math.round(sum), days: s.hsd, pr: s.maxPct >= MR_RULES.prPct, dl: mrIsDeload(wk), total: Math.round(s.total), src: src };
      var th = mrSpeedFromWeek(wk); if (!e.dl && Object.keys(th).length) { cur = cur || {}; Object.keys(th).forEach(function (k) { cur[k] = th[k]; }); }
    } else if (w.b && w.b.mrPhase && MR_RULES.phases[w.b.mrPhase]) {
      // projection from the rules, carried on from wherever the last week left off
      var key = w.b.id;
      if (!plans[key]) {
        var six = mrIs6({ phase: w.b.mrPhase, days: w.b.mrDays }), n = (w.b.weeks || 4) >= 5 && !six ? 5 : 4, st = startOf(), P = six ? rz6Plans(st) : {};
        if (!six) ['accel', 'maxv', 'agility', 'curve'].forEach(function (t) { P[t] = mrSpeedPlanFrom(st, t, n); });
        plans[key] = { P: P, n: n, pr: mrPrWeeks(n, false), days: six ? 6 : w.b.mrDays === 3 ? 3 : 4 };
      }
      var pl = plans[key], i = (w.wkInBlock - 1) % pl.n, v = function (t) { var x = pl.P[t][i]; return x.yd != null ? x.yd : x.r * x.d; };
      // 4-day intensification: his second accel day is resisted curves + decels, so no free-sprint yards there
      var noFri = w.b.mrPhase === 'intensification' && pl.days !== 6, hsd = (pl.days === 4 && !noFri ? 2 : 1) * v('accel') + v('maxv') + (noFri ? 0 : v('curve'));
      e = { hsd: Math.round(hsd), days: null, pr: pl.pr[i], dl: i === 2, total: Math.round(hsd + v('agility')), src: 'rules' };
      if (i !== 2) { cur = {}; ['accel', 'maxv', 'agility', 'curve'].forEach(function (t) { cur[t] = pl.days === 6 && t === 'maxv' ? [Math.max(1, Math.round(v(t) / 30)), 30] : pl.days === 6 && t === 'agility' ? [Math.max(1, Math.round(v(t) / 20)), 20] : [pl.P[t][i].r, pl.P[t][i].d]; }); }
    }
    if (e) {
      // rule checks against the last full week (deloads never flag)
      if (prev && !e.dl) {
        var over = [];
        if (e.days && prev.days) Object.keys(e.days).forEach(function (d) { if (prev.days[d] > 0 && e.days[d] > prev.days[d] * 1.1 + 0.5) over.push(d + ' ' + Math.round(prev.days[d]) + '→' + Math.round(e.days[d]) + ' yd'); });
        else if (e.src !== 'rules' && prev.hsd > 0 && e.hsd > prev.hsd * 1.1 + 0.5) over.push(Math.round(prev.hsd) + '→' + e.hsd + ' yd a week');
        if (over.length) e.flag = 'High-speed distance up more than 10%: ' + over.join(', ');
      }
      if (e.pr && prevWeek && prevWeek.pr && !e.dl && !prevWeek.dl) e.flag = (e.flag ? e.flag + ' · ' : '') + 'Speed PRs in back-to-back weeks';
      if (!e.dl) prev = e;
    }
    prevWeek = e;
    out[w.iso] = e;
  });
  return out;
}
Hooks.transform('annual:grid', function (h, M, opts) {
  try {
    var who = String(M.athlete || ''); if (!who || who.indexOf('grp:') === 0) return h;
    var W = M.weeks.slice(opts.from || 0, opts.to || M.weeks.length), P = !!opts.print;
    var S = aspSpeedModel(M), ramp = typeof rampWeekAgg === 'function' ? rampWeekAgg(who) : {};
    var any = W.some(function (w) { return S[w.iso] || (ramp[w.iso] && ramp[w.iso].sprintYd); }); if (!any) return h;
    var td = function (w, inner, extra, title) { return '<td class="c' + (w.isToday ? ' today' : '') + '"' + (extra ? ' style="' + extra + '"' : '') + (title ? ' title="' + escHtml(title) + '"' : '') + '>' + (inner || '') + '</td>'; };
    var row = function (label, cells) { return '<tr class="asp"><td class="lbl">' + label + '</td>' + cells + '</tr>'; };
    var SRC = { live: 'from the live program', linked: 'from the linked program', tpl: 'from the block\'s template (not built yet)', rules: 'projected from your rules (not built yet)' };
    var rows = '<tr class="sec"><td colspan="' + (W.length + 1) + '">⚡ Speed <span class="hint">high-speed yd a week · ★ speed-PR week · outlined = breaks a speed rule · faded = projected</span></td></tr>';
    rows += row('⚡ High-speed yd', W.map(function (w) {
      var e = S[w.iso]; if (!e || !e.hsd) return td(w, '');
      var real = e.src === 'live' || e.src === 'linked';
      var st = (real ? 'color:#fff;font-weight:700;background:rgba(56,189,248,.14);' : 'opacity:.7;') + (e.dl ? 'color:#94a3b8;' : '') + (e.flag && !P ? 'box-shadow:inset 0 0 0 1.5px #ef4444;' : '');
      return td(w, (e.pr ? '★' : '') + e.hsd, st + 'font-size:8.5px;', 'Week of ' + apFmt(w.ws) + ': ' + e.hsd + ' yd high-speed' + (e.pr ? ' · speed-PR week' : '') + (e.dl ? ' · deload' : '') + ' — ' + SRC[e.src] + (e.flag ? '\n⚠ ' + e.flag : ''));
    }).join(''));
    var rampAny = W.some(function (w) { return ramp[w.iso] && ramp[w.iso].sprintYd; });
    rows += row('🏃 Total running yd', W.map(function (w) {
      var e = S[w.iso], lift = e ? e.total : 0, r = ramp[w.iso] ? Math.round(ramp[w.iso].sprintYd) : 0, t = lift + r;
      if (!t) return td(w, '');
      return td(w, String(t), 'font-size:8.5px;' + (e && (e.src === 'live' || e.src === 'linked') || r ? 'color:var(--text2);' : 'opacity:.7;'),
        'Week of ' + apFmt(w.ws) + ': ' + t + ' yd running = lifting-day sprints ' + lift + ' yd (free sprints + agility)' + (rampAny ? ' + Baseball Ramp ' + r + ' yd' : ''));
    }).join(''));
    var notes = h.indexOf('<tr class="sec"><td colspan="' + (W.length + 1) + '">Notes</td></tr>');
    var ramp0 = h.indexOf('<tr class="rmp-h">');
    var at = ramp0 >= 0 ? ramp0 : notes >= 0 ? notes : h.lastIndexOf('</tbody>');
    return h.slice(0, at) + rows + h.slice(at);
  } catch (e) { __errLog.caught(e, 'annual speed rows'); return h; }
}, 'annual speed · rows');
