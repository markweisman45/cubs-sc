// ═════════════════════════════════════════════════════════════════════════════
// Program Builder — easier day-to-day building
//   1. Loads step before Send: lifts that would reach the athlete as a bare %
//      (no 1RM, no parent lift) get fixed in one place — enter a max, link a
//      parent lift once (the library remembers), use body weight, or switch to RPE.
//      The same panel opens from the one-line "N lifts will show as %" banner.
//   2. Exercise picker: filters by movement pattern and equipment, recently used,
//      video thumbnails, keyboard friendly. Replaces the 1,000-name datalist.
//   3. Compact rows: per-lift ⋯ holds method / external load / velocity / TUT,
//      AI note, sync, move, duplicate and the week-by-week line.
//   4. Week at a glance: exercise names in the week grid, click to edit that lift.
// Loaded right after js/app/13 (before init runs); everything else it uses is looked up when called.
// ═════════════════════════════════════════════════════════════════════════════
var PBU = { open: {}, weeks: false };

function pbuEsc(s) { return escHtml(s); }   // js/util.js
function pbuJsq(s) { return jsq(s); }   // js/util.js
function pbuRefresh() {
  if (typeof pbRenderDayGrid === 'function') pbRenderDayGrid();
  if (typeof PB_ACTIVE_DAY !== 'undefined' && PB_ACTIVE_DAY && typeof pbOpenDay === 'function') pbOpenDay(PB_ACTIVE_DAY.weekIdx, PB_ACTIVE_DAY.dayIdx);
}

// ── Main lifts (session coverage) ────────────────────────────────────────────
// Library bucket when it's tagged; otherwise squat / hinge / Olympic / barbell press patterns.
function pbIsMainLift(name, dbEx) {
  if (dbEx && dbEx.bucket === 'primary_compound') return true;
  var cat = (dbEx && dbEx.cat) || '';
  if (/^(Squat Variations|Deadlift Variations|Olympic Variations)$/.test(cat)) return true;
  var n = String(name || '').toLowerCase();
  if (/goblet|band|cable|machine|plyo|jump|throw|toss|mb |med ball/.test(n)) return false;
  return /\bclean\b|\bsnatch\b|\bjerk\b|squat|deadlift|\bdl\b|\brdl\b|trap bar|bench press|floor press|overhead press|\boh press\b|push press|\bbb\b.*(press|row)|barbell .*(press|row)|pull.?up \(weighted\)|weighted pull/.test(n);
}

// ── 1. Loads ─────────────────────────────────────────────────────────────────
// Every % lift in the program that has no load for this athlete (grouped by name).
function pbuMissingLoads(st, ath) {
  st = st || PB_STATE; ath = ath || (st && st.athlete);
  if (!st || !st.weekData || !ath || ath === '(Sandbox)' || typeof resolve1RM !== 'function') return [];
  var by = {}, order = [];
  st.weekData.forEach(function (wk, wi) {
    (wk.days || []).forEach(function (d) {
      (d.blocks || []).forEach(function (b) {
        if (b.blockType === 'speed' || b.blockType === 'session-header') return;
        (b.exercises || []).forEach(function (ex) {
          if (!ex || !ex.name || !/\d\s*%/.test(String(ex.load || ''))) return;
          var k = ex.name.toLowerCase();
          if (!by[k]) {
            if (resolve1RM(ath, ex.name)) { by[k] = false; return; }
            by[k] = { name: ex.name, n: 0, weeks: {}, load: ex.load }; order.push(k);
          }
          if (!by[k]) return;
          by[k].n++; by[k].weeks[wi + 1] = 1;
        });
      });
    });
  });
  return order.map(function (k) { var x = by[k]; x.why = pbuWhy(ath, x.name); return x; });
}
// "Barbell Bench Press" is the BB Bench Press max, "Trap Bar Deadlift" the Trap Bar DL…
function pbuCanonLift(name) {
  var n = String(name || '').toLowerCase().replace(/\(video\)/g, '').replace(/\bbarbell\b/g, 'bb').replace(/\bdumbbell\b/g, 'db').replace(/\bdeadlift\b/g, 'dl').replace(/\boverhead\b/g, 'oh').replace(/\s+/g, ' ').trim();
  return (typeof RM_LIFTS !== 'undefined' ? RM_LIFTS : []).find(function (l) { return l.toLowerCase() === n; }) || '';
}
// Ratio rule unless it points at the lift itself
function pbuRule(name) {
  var r = typeof loadRatioFor === 'function' ? loadRatioFor(name) : null;
  var dbx = typeof _lrDbEx === 'function' ? _lrDbEx(name) : null, own = String((dbx && dbx.liftKey) || name).toLowerCase();
  return r && r[0].toLowerCase() !== own && r[0].toLowerCase() !== String(name).toLowerCase() ? r : null;
}
// What's missing, in coach words
function pbuWhy(ath, name) {
  var dbx = typeof _lrDbEx === 'function' ? _lrDbEx(name) : null;
  var own = (dbx && dbx.liftKey) || pbuCanonLift(name);
  var rule = pbuRule(name);
  if ((own && isBWLift(own)) || (rule && isBWLift(rule[0]))) return 'no body weight on file for ' + ath;
  if (own && rule) return 'no ' + own + ' 1RM (or ' + rule[0] + ' 1RM to estimate it)';
  if (own) return 'no ' + own + ' 1RM' + (own.toLowerCase() !== String(name).toLowerCase() && !(dbx && dbx.liftKey) ? ' (same lift)' : '');
  if (rule) return 'no ' + rule[0] + ' 1RM — it\'s set to ' + Math.round(rule[1] * 100) + '% of that';
  return 'no max and no parent lift';
}
function pbuWeeksText(weeks, total) {
  var w = Object.keys(weeks).map(Number).sort(function (a, b) { return a - b; });
  if (total && w.length === total && total > 1) return 'all ' + total + ' weeks';
  if (w.length > 2 && w[w.length - 1] - w[0] === w.length - 1) return 'W' + w[0] + '–W' + w[w.length - 1];
  return w.map(function (x) { return 'W' + x; }).join(', ');
}
// Parent-lift guess from the movement (only a starting point in the picker)
function pbuGuessParent(name) {
  var canon = pbuCanonLift(name); if (canon) return [canon, 100];
  var dbx = typeof _lrDbEx === 'function' ? _lrDbEx(name) : null, c = (dbx && dbx.cat) || '', n = String(name).toLowerCase();
  if (/pull.?up|chin.?up|\bdip|push.?up|vest|sled|carry|nordic/.test(n)) return ['Body Weight', 100];
  if (/landmine/.test(n)) return ['Landmine Press', 60];
  if (/UB Horizontal Push/.test(c) || /bench|chest press|cable press/.test(n)) return ['BB Bench Press', 40];
  if (/UB Vertical Push/.test(c) || /overhead|oh press|shoulder press/.test(n)) return ['BB OH Press', 40];
  if (/UB Horizontal Pull|UB Vertical Pull/.test(c) || /row|pulldown/.test(n)) return ['BB Row', 40];
  if (/Olympic/.test(c) || /clean|snatch|jerk/.test(n)) return ['Power Clean', 80];
  if (/Deadlift|Hamstring/.test(c) || /rdl|deadlift|hinge|good morning/.test(n)) return ['Trap Bar DL', 50];
  if (/Squat/.test(c) || /squat|lunge|split|step.?up/.test(n)) return ['Back Squat', 40];
  if (/^Core/.test(c) || /rotation|rotational|chop|lift|pallof/.test(n)) return ['Landmine Press', 50];
  return ['Back Squat', 40];
}
function pbuParentOptions(cur) {
  var list = ['Body Weight'].concat(typeof RM_LIFTS !== 'undefined' ? RM_LIFTS : []);
  return list.map(function (l) { return '<option value="' + pbuEsc(l) + '"' + (l === cur ? ' selected' : '') + '>' + pbuEsc(l) + '</option>'; }).join('');
}

var PBU_LOADS = { next: null, sending: false };
function pbuLoadsOpen(sending, next) {
  PBU_LOADS.sending = !!sending; PBU_LOADS.next = next || null;
  pbuLoadsRender();
}
function pbuLoadsClose() { var m = document.getElementById('pbu-loads'); if (m) m.remove(); }
function pbuLoadsRender() {
  var ath = PB_STATE.athlete, L = pbuMissingLoads(PB_STATE, ath), total = PB_STATE.weekData.length;
  var m = document.getElementById('pbu-loads');
  if (!m) { m = document.createElement('div'); m.id = 'pbu-loads'; document.body.appendChild(m); }
  var inp = 'background:var(--bg3);border:1px solid var(--border);border-radius:5px;padding:4px 6px;color:var(--text);font-size:11px;font-family:\'DM Mono\',monospace;';
  var btn = 'padding:4px 9px;border-radius:5px;border:1px solid var(--border);background:rgba(255,255,255,0.05);color:var(--text);font-size:11px;font-weight:600;cursor:pointer;white-space:nowrap;';
  var rows = L.map(function (x, i) {
    var dbx = _lrDbEx(x.name), own = (dbx && dbx.liftKey) || pbuCanonLift(x.name) || x.name, rule = pbuRule(x.name);
    var g = rule && !isBWLift(rule[0]) ? [rule[0], Math.round(rule[1] * 100)] : pbuGuessParent(x.name);
    var bwish = /pull.?up|chin.?up|\bdip|push.?up|vest|weighted/i.test(x.name);
    var maxFor = '<select id="pbu-mf-' + i + '" style="' + inp + 'max-width:150px;"><option value="' + pbuEsc(own) + '">' + pbuEsc(own) + '</option>'
      + (rule && !isBWLift(rule[0]) ? '<option value="' + pbuEsc(rule[0]) + '">' + pbuEsc(rule[0]) + ' (estimates it)</option>' : '') + '</select>';
    return '<div style="padding:10px 0;border-bottom:1px solid rgba(255,255,255,0.06);">'
      + '<div style="display:flex;justify-content:space-between;gap:10px;align-items:baseline;flex-wrap:wrap;">'
      + '<div><b style="font-size:13px;">' + pbuEsc(x.name) + '</b> <span style="font-size:11px;color:var(--text3);">' + pbuEsc(x.load) + ' · ' + x.n + '× · ' + pbuWeeksText(x.weeks, total) + '</span></div>'
      + '<div style="font-size:11px;color:#fbbf24;">' + pbuEsc(x.why) + '</div></div>'
      + '<div style="display:flex;gap:14px;flex-wrap:wrap;margin-top:7px;align-items:center;font-size:11px;color:var(--text3);">'
      + '<span style="display:flex;gap:5px;align-items:center;">Max ' + maxFor + '<input id="pbu-rm-' + i + '" type="number" min="0" step="5" placeholder="lbs" style="' + inp + 'width:64px;"><button onclick="pbuSaveMax(' + i + ')" style="' + btn + '">Save</button></span>'
      + '<span style="display:flex;gap:5px;align-items:center;">or <input id="pbu-pct-' + i + '" type="number" min="1" max="300" value="' + g[1] + '" style="' + inp + 'width:50px;">% of <select id="pbu-par-' + i + '" style="' + inp + 'max-width:140px;">' + pbuParentOptions(g[0]) + '</select><button onclick="pbuSaveParent(' + i + ')" title="Remembered in the Exercise Library for every athlete" style="' + btn + '">Link</button></span>'
      + (bwish ? '<button onclick="pbuUseBW(' + i + ')" title="The % becomes added weight = % of his body weight" style="' + btn + '">⚖️ % of body weight</button>' : '')
      + '<button onclick="pbuToRPE(' + i + ')" title="Prescribe by effort instead: 70% → RPE 7, 80% → RPE 8, 88%+ → RPE 9" style="' + btn + '">Use RPE</button>'
      + '</div></div>';
  }).join('');
  var n = L.length;
  m.innerHTML = '<div style="position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:9999;display:flex;align-items:center;justify-content:center;" onclick="if(event.target===this)pbuLoadsClose()">'
    + '<div style="background:var(--bg2,#13161d);border:1px solid var(--border);border-radius:12px;width:min(820px,95vw);max-height:86vh;display:flex;flex-direction:column;">'
    + '<div style="padding:14px 18px;border-bottom:1px solid var(--border);display:flex;justify-content:space-between;gap:10px;">'
    + '<div><div style="font-weight:800;font-size:15px;">🏋️ Loads for ' + pbuEsc(ath) + '</div><div style="font-size:11px;color:var(--text3);margin-top:2px;">'
    + (n ? n + ' lift' + (n > 1 ? 's' : '') + ' would show him a bare % (no max to work from). Fix them here, or send as is.' : 'Every % lift has a load in pounds.') + '</div></div>'
    + '<button onclick="pbuLoadsClose()" style="background:none;border:none;color:var(--text3);font-size:18px;cursor:pointer;">✕</button></div>'
    + '<div style="padding:0 18px;overflow:auto;flex:1;">' + (rows || '<div style="padding:26px 0;text-align:center;color:var(--green);font-size:13px;">✅ All loads resolve to pounds</div>') + '</div>'
    + '<div style="padding:12px 18px;border-top:1px solid var(--border);display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;align-items:center;">'
    + (n > 1 ? '<button onclick="pbuToRPE(-1)" style="padding:8px 12px;border-radius:7px;border:1px solid var(--border);background:var(--bg3);color:var(--text);font-size:12px;cursor:pointer;margin-right:auto;">Use RPE for all ' + n + '</button>' : '')
    + (PBU_LOADS.sending
      ? '<button onclick="pbuLoadsClose()" style="padding:8px 14px;border-radius:7px;border:1px solid var(--border);background:none;color:var(--text3);font-size:12px;cursor:pointer;">Cancel</button>'
        + '<button onclick="pbuLoadsSend()" style="padding:8px 16px;border-radius:7px;border:none;background:' + (n ? '#b45309' : '#16a34a') + ';color:#fff;font-weight:700;font-size:12px;cursor:pointer;">' + (n ? 'Send — ' + n + ' still as %' : 'Send →') + '</button>'
      : '<button onclick="pbuLoadsClose()" style="padding:8px 16px;border-radius:7px;border:none;background:#16a34a;color:#fff;font-weight:700;font-size:12px;cursor:pointer;">Done</button>')
    + '</div></div></div>';
  pbuLoadsRender._list = L;
}
function pbuLoadsSend() { var nx = PBU_LOADS.next; pbuLoadsClose(); PBU_LOADS.next = null; if (nx) nx(); }
function pbuAfterLoadsChange(msg) { if (msg && typeof showStatus === 'function') showStatus(msg); pbuRefresh(); pbuLoadsRender(); }
function pbuSaveMax(i) {
  var x = (pbuLoadsRender._list || [])[i]; if (!x) return;
  var v = parseInt((document.getElementById('pbu-rm-' + i) || {}).value, 10);
  if (!(v > 0)) { if (typeof showStatus === 'function') showStatus('⚠️ Enter a max in lbs'); return; }
  var lift = (document.getElementById('pbu-mf-' + i) || {}).value || x.name, ath = PB_STATE.athlete;
  var canon = (typeof RM_LIFTS !== 'undefined' ? RM_LIFTS : []).find(function (l) { return l.toLowerCase() === String(lift).toLowerCase(); });
  if (canon) lift = canon;
  if (!ATHLETE_1RM[ath]) ATHLETE_1RM[ath] = {};
  ATHLETE_1RM[ath][lift] = v;
  persist1RM();
  // A max saved under the library name ("BB Bench Press" for "Barbell Bench Press") — link them once
  if (!resolve1RM(ath, x.name) && lift.toLowerCase() !== x.name.toLowerCase()) pbuLink(x.name, lift, 100);
  pbuAfterLoadsChange('✅ ' + lift + ' 1RM ' + v + ' lbs saved for ' + ath);
}
function pbuLink(name, parent, pct) {
  var ex = _lrDbEx(name);
  if (ex) {
    ex.rmParent = parent; ex.rmRatio = pct;
    var ov = loadRatioOverrides(); delete ov[name.toLowerCase()]; saveLoadRatioOverrides(ov);
    if (typeof persistExerciseDB === 'function') persistExerciseDB();
  } else {
    var o = loadRatioOverrides(); o[name.toLowerCase()] = [parent, pct]; saveLoadRatioOverrides(o);
  }
}
function pbuSaveParent(i) {
  var x = (pbuLoadsRender._list || [])[i]; if (!x) return;
  var pct = parseFloat((document.getElementById('pbu-pct-' + i) || {}).value), par = (document.getElementById('pbu-par-' + i) || {}).value;
  if (!(pct > 0) || !par) return;
  pbuLink(x.name, par, pct);
  pbuAfterLoadsChange('📐 ' + x.name + ' = ' + pct + '% of ' + par + ' — saved to the library');
}
function pbuUseBW(i) {
  var x = (pbuLoadsRender._list || [])[i]; if (!x) return;
  pbuLink(x.name, 'Body Weight', 100);
  pbuAfterLoadsChange('⚖️ ' + x.name + ' loads are now % of body weight');
}
// % → RPE on every occurrence (i = -1: every listed lift)
function pbuToRPE(i) {
  var L = pbuLoadsRender._list || [], names = {};
  (i < 0 ? L : [L[i]]).forEach(function (x) { if (x) names[x.name.toLowerCase()] = 1; });
  var n = 0, conv = typeof pctToRPE === 'function' ? pctToRPE : function (l) { return l; };
  PB_STATE.weekData.forEach(function (wk) { (wk.days || []).forEach(function (d) { (d.blocks || []).forEach(function (b) {
    (b.exercises || []).forEach(function (ex) {
      if (ex && ex.name && names[ex.name.toLowerCase()] && /\d\s*%/.test(String(ex.load || ''))) { ex.load = conv(ex.load); if (ex.loadType) ex.loadType = 'rpe'; n++; }
    });
  }); }); });
  pbuAfterLoadsChange('🎯 ' + n + ' prescription' + (n === 1 ? '' : 's') + ' switched to RPE');
}
// One line at the top of the day editor in place of a warning under every row
function pbuLoadsBanner() {
  var L = pbuMissingLoads();
  if (!L.length) return '';
  var names = L.slice(0, 4).map(function (x) { return pbuEsc(x.name); }).join(', ') + (L.length > 4 ? ' +' + (L.length - 4) : '');
  return '<div style="display:flex;align-items:center;gap:10px;margin-bottom:10px;padding:7px 10px;border-radius:6px;background:rgba(245,158,11,0.07);border:1px solid rgba(245,158,11,0.25);font-size:11px;">'
    + '<span style="flex:1;min-width:0;color:#fbbf24;">⚠ ' + L.length + ' lift' + (L.length > 1 ? 's' : '') + ' will show ' + pbuEsc(PB_STATE.athlete) + ' a % instead of lbs <span style="color:var(--text3);">— ' + names + '</span></span>'
    + '<button onclick="pbuLoadsOpen(false)" style="padding:3px 10px;border-radius:5px;border:1px solid rgba(245,158,11,0.45);background:rgba(245,158,11,0.12);color:#fbbf24;font-size:11px;font-weight:700;cursor:pointer;white-space:nowrap;">Fix loads</button></div>';
}

// Compact load line inside the LOAD cell (lbs, or a short note — full text on hover)
function pbLoadHint(ex) {
  if (!ex || !ex.name || typeof resolve1RM !== 'function') return '';
  var m = String(ex.load || '').match(/(\d+(?:\.\d+)?)\s*%/);
  if (!m) return '';
  var pct = parseFloat(m[1]), ath = PB_STATE && PB_STATE.athlete;
  var sty = 'flex:1;min-width:0;font-size:9.5px;font-family:\'DM Mono\',monospace;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;';
  var rule = loadRatioFor(ex.name), dbx = _lrDbEx(ex.name), bw = !!(dbx && isBWLift(dbx.liftKey));
  var suf = (typeof TC !== 'undefined' && TC.loadSuffix) ? TC.loadSuffix(ex) : '';
  if (!ath || ath === '(Sandbox)') {
    var t = bw ? pct + '% of body weight' : rule ? pct + '% × ' + Math.round(rule[1] * 100) + '% of ' + rule[0] : '';
    return t ? '<div title="' + pbuEsc(t + ' — pick an athlete to see lbs') + '" style="' + sty + 'color:var(--text3);">' + (bw || (rule && isBWLift(rule[0])) ? '% BW' : '📐 ' + pbuEsc(rule[0])) + '</div>' : '';
  }
  var r = resolve1RM(ath, ex.name);
  if (r) return '<div title="' + pbuEsc(r.source === 'tested' ? r.label : pct + '% × ' + r.label) + '" style="' + sty + 'color:#5DCAA5;">= ' + calcMROUND(pct, r.oneRM) + suf + '</div>';
  return '<div title="' + pbuEsc(pbuWhy(ath, ex.name) + ' — use Fix loads at the top') + '" style="' + sty + 'color:var(--text3);">% only</div>';
}

Hooks.gate('pb:send', function (next) {
  try {
    if (typeof PB_STATE !== 'undefined' && PB_STATE && PB_STATE.weekData && pbuMissingLoads().length) { pbuLoadsOpen(true, next); return; }
  } catch (e) { console.warn('[loads step]', e); }
  return next();
}, 15, 'loads step');

// ── 3. Compact rows ──────────────────────────────────────────────────────────
function pbuHasAdvanced(ex) { return !!(ex && (ex.method || ex.ext || ex.vel || ex.loadType)); }
function pbRowTools(bi, ei, ex, n) {
  var k = bi + '-' + ei, open = !!PBU.open[k], adv = pbuHasAdvanced(ex);
  return '<div class="pbw-tools" style="display:flex;gap:2px;justify-content:flex-end;align-items:center;">'
    + (ex && ex.type !== 'speed' && ex.name ? '<button onclick="pbwSchemeOpen(' + bi + ',' + ei + ')" title="Set scheme — fill this lift in every week from your rules" style="background:none;border:none;color:#a5b4fc;cursor:pointer;font-size:12px;padding:0 2px;line-height:18px;">▤</button>' : '')
    + '<button onclick="pbuToggleRow(\'' + k + '\')" title="' + (adv ? 'Method / external load / velocity set — ' : '') + 'More: method, external load, velocity, TUT, AI note, sync, move, duplicate, weeks" '
    + 'style="background:' + (open ? 'rgba(99,102,241,0.2)' : 'none') + ';border:none;border-radius:4px;color:' + (adv ? '#a5b4fc' : 'var(--text3)') + ';cursor:pointer;font-size:13px;font-weight:700;padding:0 5px;line-height:18px;">⋯' + (adv ? '<span style="font-size:8px;vertical-align:super;">●</span>' : '') + '</button>'
    + '<button onclick="pbRemoveEx(' + bi + ',' + ei + ')" title="Remove" style="background:none;border:none;color:var(--text3);cursor:pointer;font-size:13px;padding:1px 3px;">✕</button></div>';
}
function pbuToggleRow(k) { if (PBU.open[k]) delete PBU.open[k]; else PBU.open[k] = 1; pbuRefresh(); }
function pbuToggleWeeks() { PBU.weeks = !PBU.weeks; pbuRefresh(); }
function pbRowExtra(dayIdx, bi, ei, ex, isSpeed, n) {
  var k = bi + '-' + ei, open = !!PBU.open[k], out = '';
  var pv = (open || PBU.weeks) && typeof pbProgressionPreview === 'function' ? pbProgressionPreview(dayIdx, bi, ei) : '';
  if (open) {
    var b = 'background:rgba(255,255,255,0.04);border:1px solid var(--border);border-radius:4px;color:var(--text2);cursor:pointer;font-size:10px;padding:2px 7px;';
    out += '<div style="margin:-2px 0 8px 44px;padding:7px 9px;border-radius:6px;background:rgba(99,102,241,0.06);border:1px solid rgba(99,102,241,0.2);">'
      + (!isSpeed && typeof pbLoadTypeSelect === 'function' && /\d/.test(String(ex.load || '')) ? '<div style="display:flex;align-items:center;gap:6px;margin-bottom:6px;font-size:9.5px;color:var(--text3);">⚖️ Weight is <span style="width:110px;">' + pbLoadTypeSelect(bi, ei, ex).replace('font-size:8px', 'font-size:10px').replace('padding:1px 1px', 'padding:2px 4px') + '</span></div>' : '')
      + (!isSpeed && typeof pcMethodStrip === 'function' ? (function () { try { return pcMethodStrip(ex).replace('margin:-3px 0 7px 44px;', 'margin:0 0 6px;flex-wrap:wrap;'); } catch (e) { return ''; } })() : '')
      + '<div data-pbu-panel="' + k + '" style="display:flex;gap:5px;flex-wrap:wrap;align-items:center;">'
      + '<button onclick="pbGenerateExerciseNote(' + bi + ',' + ei + ')" style="' + b + 'color:var(--yellow);">✨ AI note</button>'
      + '<button onclick="pbOpenSyncModal(' + bi + ',' + ei + ')" style="' + b + 'color:#60a5fa;">🔁 Sync to weeks</button>'
      + (ei > 0 ? '<button onclick="pbuMove(' + bi + ',' + ei + ',-1)" style="' + b + '">↑ Up</button>' : '')
      + (ei < n - 1 ? '<button onclick="pbuMove(' + bi + ',' + ei + ',1)" style="' + b + '">↓ Down</button>' : '')
      + '<button onclick="pbDupEx(' + bi + ',' + ei + ')" style="' + b + '">⧉ Duplicate</button>'
      + '</div>'
      + (pv ? '<div style="font-size:9.5px;color:var(--text3);margin-top:6px;font-family:\'DM Mono\',monospace;">' + pbuEsc(pv) + '</div>' : '')
      + '</div>';
  } else if (pv) {
    out += '<div style="font-size:9px;color:var(--text3);margin:-3px 0 7px 44px;font-family:\'DM Mono\',monospace;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + pbuEsc(pv) + '</div>';
  }
  return out;
}
// Moving a row keeps its ⋯ panel with it
function pbuMove(bi, ei, dir) {
  var a = bi + '-' + ei, b = bi + '-' + (ei + dir), wasA = PBU.open[a], wasB = PBU.open[b];
  delete PBU.open[a]; delete PBU.open[b];
  if (wasA) PBU.open[b] = 1; if (wasB) PBU.open[a] = 1;
  pbMoveEx(bi, ei, dir);
}
// Opening a different day closes the ⋯ panels
var _pbuLastDay = '';
function pbuNoteDay(wi, di) { var k = wi + '-' + di; if (k !== _pbuLastDay) { PBU.open = {}; _pbuLastDay = k; } }

// ── 4. Week at a glance ──────────────────────────────────────────────────────
function pbuGridNames(wi, di, d, col) {
  var labels = typeof pbPairLabels === 'function' ? pbPairLabels(d) : {}, items = [];
  (d.blocks || []).forEach(function (b, bi) {
    if (b.blockType === 'session-header') return;
    (b.exercises || []).forEach(function (ex, ei) { if (ex && ex.name) items.push({ bi: bi, ei: ei, ex: ex, spd: b.blockType === 'speed', lbl: labels[bi + '-' + ei] || '' }); });
  });
  if (!items.length) return '';
  var MAX = PBU_CARD.max;   // pbuFitCards raises it while there is room beside the left panel
  return '<div style="margin-top:5px;display:flex;flex-direction:column;gap:1px;">' + items.map(function (it, i) {
    return '<div class="pbu-gx' + (it.spd ? ' dz-spd' : '') + '"' + (i >= MAX ? ' hidden' : '') + ' onclick="event.stopPropagation();pbuJump(' + wi + ',' + di + ',' + it.bi + ',' + it.ei + ')" title="Edit ' + pbuEsc(it.ex.name) + '" '
      + 'style="font-size:11px;line-height:1.3;color:var(--text2);white-space:normal;overflow-wrap:anywhere;cursor:pointer;border-radius:3px;padding:1px 2px 1px 22px;text-indent:-20px;">'
      + (it.lbl ? '<span style="color:var(--text3);font-family:\'DM Mono\',monospace;font-size:10px;display:inline-block;width:18px;text-indent:0;">' + it.lbl + '</span>' : '') + pbuEsc(it.ex.name) + '</div>';
  }).join('') + (items.length > MAX ? '<div class="pbu-gmore" style="font-size:9px;color:var(--text3);padding:0 2px;">+' + (items.length - MAX) + ' more</div>' : '') + '</div>';
}
// Day cards list 8 exercises, or as many as fit down to the bottom of the left panel (no blank card bottoms)
var PBU_CARD = { max: 99 };
function pbuFitCards() {
  var grid = document.getElementById('pb-day-grid'), panel = document.getElementById('pb-week-panel'), left = panel && panel.previousElementSibling;
  if (!grid || !left || !grid.offsetParent) return;
  var show = function (n) {
    Array.prototype.forEach.call(grid.children, function (c) {
      var x = c.querySelectorAll('.pbu-gx'), m = c.querySelector('.pbu-gmore');
      Array.prototype.forEach.call(x, function (e, i) { e.hidden = i >= n; });
      if (m) { m.hidden = x.length <= n; m.textContent = '+' + (x.length - n) + ' more'; }
    });
  };
  var most = Math.max.apply(null, [0].concat(Array.prototype.map.call(grid.children, function (c) { return c.querySelectorAll('.pbu-gx').length; })));
  var last = Array.prototype.filter.call(left.children, function (c) { return c.offsetHeight; }).pop(), n = PBU_CARD.max;
  show(n); if (!last || most <= n) return;
  grid.style.flex = 'none';   // measure the cards' own height, not the stretched one
  var end = last.getBoundingClientRect().bottom;
  while (n < most) { show(n + 1); if (grid.getBoundingClientRect().bottom > end) { show(n); break; } n++; }
  grid.style.flex = '';
}
Hooks.on('pb:dayGrid', pbuFitCards, 'day cards · fill the height');
window.addEventListener('resize', pbuFitCards);
if (window.ResizeObserver) (function () {
  var panel = document.getElementById('pb-week-panel'), left = panel && panel.previousElementSibling; if (!left) return;
  var ro = new ResizeObserver(function () { requestAnimationFrame(pbuFitCards); });
  Array.prototype.forEach.call(left.children, function (c) { ro.observe(c); });
})();
function pbuJump(wi, di, bi, ei) {
  pbOpenDay(wi, di);
  var ed = document.getElementById('pb-session-editor');
  var el = ed && ed.querySelector('[data-pb-ex="' + bi + '-' + ei + '"]');
  if (!el) return;
  var row = el.parentNode;
  row.scrollIntoView({ behavior: 'smooth', block: 'center' });
  row.style.transition = 'background .6s'; row.style.background = 'rgba(99,102,241,0.25)'; row.style.borderRadius = '6px';
  setTimeout(function () { row.style.background = ''; }, 1100);
}

// ── 2. Exercise picker ───────────────────────────────────────────────────────
var PBU_PATTERNS = [
  ['Squat', /^Squat Variations$/], ['Hinge', /^(Deadlift Variations|Hamstring)$/], ['Push', /^UB (Horizontal|Vertical) Push$/],
  ['Pull', /^UB (Horizontal|Vertical) Pull$/], ['Power', /^(Olympic Variations|Strongman Variations)$/], ['Plyo', /Plyos$/],
  ['Speed', /^(Acceleration|Max Velocity Running|COD\/Agility|Deceleration|Curvilinear)$/], ['Core', /^Core/],
  ['Arms & shoulder', /^(Shoulder Complex|Biceps Triceps|Grip)$/], ['Hip & lower leg', /^(Calf Ankle|Hip ABD_ADD)$/],
  ['Prep & mobility', /^(Performance Prep|Mobility)$/], ['ESD', /^ESD$/]
];
var PBU_RECENT_KEY = 'pb_recent_ex_v1';   // per device, not synced
var PBP = { el: null, inp: null, bi: 0, ei: 0, pat: '', eq: '', hi: -1, list: [], orig: '' };
var _pbuEqCache = {};
function pbuPattern(cat) { for (var i = 0; i < PBU_PATTERNS.length; i++) if (PBU_PATTERNS[i][1].test(cat || '')) return PBU_PATTERNS[i][0]; return 'Other'; }
function pbuEquip(name) {
  if (_pbuEqCache[name]) return _pbuEqCache[name];
  var r = []; try { r = typeof exEquipment === 'function' ? exEquipment(name) : []; } catch (e) {}
  return (_pbuEqCache[name] = r);
}
function pbuRecent() { try { return JSON.parse(localStorage.getItem(PBU_RECENT_KEY) || '[]') || []; } catch (e) { return []; } }
function pbuPushRecent(name) {
  var r = pbuRecent().filter(function (n) { return n.toLowerCase() !== name.toLowerCase(); });
  r.unshift(name); try { localStorage.setItem(PBU_RECENT_KEY, JSON.stringify(r.slice(0, 15))); } catch (e) {}
}
function pbuYT(url) { var m = String(url || '').match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/); return m ? m[1] : ''; }

function pbExSearch(bi, ei, ex) {
  var known = ex.name && EXERCISE_DB.some(function (e) { return e && e.name === ex.name; });
  return '<input data-pb-ex="' + bi + '-' + ei + '" value="' + pbuEsc(ex.name || '') + '" placeholder="Search or pick an exercise…" autocomplete="off" '
    + 'onfocus="pbuPickOpen(this,' + bi + ',' + ei + ',false)" onclick="pbuPickOpen(this,' + bi + ',' + ei + ',true)" oninput="pbuPickFilter()" onkeydown="pbuPickKey(event)" onblur="pbuPickBlur(event)" '
    + 'title="' + pbuEsc(ex.cat || '') + '" '
    + 'style="background:var(--bg3);border:1px solid ' + (ex.name && !known ? 'rgba(245,158,11,0.5)' : 'var(--border)') + ';border-radius:4px;padding:5px 7px;color:var(--text);font-size:11px;font-family:\'DM Sans\',sans-serif;min-width:0;width:100%;box-sizing:border-box;">';
}
// force = opened by a click (always); a plain focus opens only on an empty row
// cb(name) = what to do with the pick (Day across weeks); without it the open day's row changes
function pbuPickOpen(inp, bi, ei, force, cb) {
  if (PBP.inp === inp && PBP.el) return;
  if (!force && inp.value) return;
  pbuPickClose();
  PBP.inp = inp; PBP.cb = cb || null; PBP.bi = bi; PBP.ei = ei; PBP.orig = inp.value; PBP.hi = -1; PBP.eq = PBP.eq || '';
  var day = typeof pbDayRef === 'function' ? pbDayRef() : null, blk = day && day.blocks[bi];
  PBP.pat = blk && blk.blockType === 'speed' && !inp.value ? 'Speed' : '';
  var el = document.createElement('div'); el.id = 'pbu-pick'; PBP.el = el;
  el.addEventListener('mousedown', function (e) { if (e.target.tagName !== 'SELECT' && e.target.tagName !== 'OPTION') e.preventDefault(); });
  document.body.appendChild(el);
  pbuPickPlace(); pbuPickFilter(true);
}
function pbuPickPlace() {
  if (!PBP.el || !PBP.inp) return;
  var r = PBP.inp.getBoundingClientRect(), w = Math.max(r.width, 420), h = 340;
  var below = window.innerHeight - r.bottom > h + 10 || r.top < h;
  PBP.el.style.cssText = 'position:fixed;z-index:10000;left:' + Math.max(6, Math.min(r.left, window.innerWidth - w - 6)) + 'px;' + (below ? 'top:' + (r.bottom + 3) : 'bottom:' + Math.max(6, window.innerHeight - r.top + 3)) + 'px;width:' + w + 'px;max-height:' + h + 'px;'
    + 'display:flex;flex-direction:column;background:var(--bg2,#13161d);border:1px solid rgba(99,102,241,0.45);border-radius:8px;box-shadow:0 10px 30px rgba(0,0,0,.5);font-family:\'DM Sans\',sans-serif;';
}
function pbuPickClose() {
  if (PBP.el) PBP.el.remove();
  PBP.el = null; PBP.inp = null; PBP.list = [];
}
function pbuPickFilter(keepHi) {
  if (!PBP.el || !PBP.inp) return;
  var q = PBP.inp.value === PBP.orig && PBP.orig ? '' : PBP.inp.value.trim().toLowerCase();
  var terms = q.split(/\s+/).filter(Boolean), seen = {}, all = [];
  EXERCISE_DB.forEach(function (e) { if (e && e.name && !seen[e.name.toLowerCase()]) { seen[e.name.toLowerCase()] = 1; all.push(e); } });
  var pats = {}; all.forEach(function (e) { pats[pbuPattern(e.cat)] = 1; });
  var fit = function (e) {
    if (PBP.pat && pbuPattern(e.cat) !== PBP.pat) return false;
    if (PBP.eq) {
      var need = pbuEquip(e.name);
      if (PBP.eq === 'none') { if (need.length) return false; }
      else if (!need.some(function (n) { return n.split('|').indexOf(PBP.eq) >= 0; })) return false;
    }
    return true;
  };
  var list;
  if (terms.length) {
    list = all.filter(function (e) { var n = e.name.toLowerCase() + ' ' + (e.cat || '').toLowerCase(); return fit(e) && terms.every(function (t) { return n.indexOf(t) >= 0; }); })
      .map(function (e) { var n = e.name.toLowerCase(); return { e: e, s: n.indexOf(q) === 0 ? 0 : (' ' + n).indexOf(' ' + terms[0]) >= 0 ? 1 : 2 }; })
      .sort(function (a, b) { return a.s - b.s || a.e.name.length - b.e.name.length || a.e.name.localeCompare(b.e.name); })
      .map(function (x) { return x.e; });
  } else list = all.filter(fit).sort(function (a, b) { return a.name.localeCompare(b.name); });
  var recent = [];
  if (!terms.length) pbuRecent().forEach(function (n) { var e = all.find(function (x) { return x.name.toLowerCase() === n.toLowerCase(); }); if (e && fit(e)) recent.push(e); });
  var MAX = 80, total = list.length;
  PBP.list = recent.slice(0, 8).concat(list.slice(0, MAX));
  if (!keepHi || PBP.hi >= PBP.list.length) PBP.hi = terms.length && PBP.list.length ? 0 : -1;
  var chip = function (v, label) {
    var on = PBP.pat === v;
    return '<button onclick="pbuPickPat(\'' + pbuJsq(v) + '\')" style="padding:2px 8px;border-radius:10px;border:1px solid ' + (on ? '#6366f1' : 'rgba(255,255,255,0.12)') + ';background:' + (on ? 'rgba(99,102,241,0.25)' : 'transparent') + ';color:' + (on ? '#fff' : 'var(--text3)') + ';font-size:10px;cursor:pointer;white-space:nowrap;">' + label + '</button>';
  };
  var eqList = typeof EQUIP_LIST !== 'undefined' ? EQUIP_LIST : [];
  var head = '<div style="padding:7px 8px 6px;border-bottom:1px solid rgba(255,255,255,0.08);display:flex;flex-wrap:wrap;gap:4px;align-items:center;">'
    + chip('', 'All') + PBU_PATTERNS.filter(function (p) { return pats[p[0]]; }).map(function (p) { return chip(p[0], p[0]); }).join('') + (pats.Other ? chip('Other', 'Other') : '')
    + '<select onchange="pbuPickEq(this.value)" onblur="pbuPickBlur(event)" style="margin-left:auto;background:var(--bg3);border:1px solid var(--border);border-radius:4px;color:var(--text2);font-size:10px;padding:2px 4px;max-width:150px;">'
    + '<option value="">Any equipment</option><option value="none"' + (PBP.eq === 'none' ? ' selected' : '') + '>No equipment</option>'
    + eqList.map(function (x) { return '<option value="' + x[0] + '"' + (PBP.eq === x[0] ? ' selected' : '') + '>' + pbuEsc(x[1]) + '</option>'; }).join('') + '</select></div>';
  var row = function (e, i) {
    var yt = pbuYT(e.video), eq = pbuEquip(e.name).map(function (n) { var f = eqList.find(function (x) { return x[0] === n.split('|')[0]; }); return f ? f[1].split(/[ (/]/)[0] : n; }).join(', ');
    var thumb = yt ? '<img src="https://i.ytimg.com/vi/' + yt + '/default.jpg" loading="lazy" alt="" onerror="this.style.visibility=\'hidden\'""" style="width:36px;height:27px;object-fit:cover;border-radius:3px;flex-shrink:0;">'
      : '<div style="width:36px;height:27px;border-radius:3px;flex-shrink:0;background:rgba(255,255,255,0.04);display:flex;align-items:center;justify-content:center;font-size:10px;color:' + (e.video ? '#60a5fa' : 'transparent') + ';">▶</div>';
    return '<div class="pbu-pi" data-i="' + i + '" onclick="pbuPickChoose(' + i + ')" onmouseenter="pbuPickHi(' + i + ')" style="display:flex;gap:8px;align-items:center;padding:4px 8px;cursor:pointer;' + (i === PBP.hi ? 'background:rgba(99,102,241,0.22);' : '') + '">'
      + thumb + '<div style="min-width:0;flex:1;"><div style="font-size:12px;color:var(--text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + pbuEsc(e.name) + '</div>'
      + '<div style="font-size:9.5px;color:var(--text3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + pbuEsc([e.cat, eq].filter(Boolean).join(' · ')) + '</div></div></div>';
  };
  var nR = Math.min(recent.length, 8), body = '';
  if (nR) body += '<div style="font-size:9px;font-weight:700;color:#94a3b8;text-transform:uppercase;letter-spacing:.6px;padding:6px 8px 2px;">Recently used</div>' + PBP.list.slice(0, nR).map(function (e, i) { return row(e, i); }).join('')
    + '<div style="font-size:9px;font-weight:700;color:#94a3b8;text-transform:uppercase;letter-spacing:.6px;padding:8px 8px 2px;">' + (PBP.pat || 'All exercises') + '</div>';
  body += PBP.list.slice(nR).map(function (e, i) { return row(e, i + nR); }).join('');
  if (total > MAX) body += '<div style="font-size:10px;color:var(--text3);padding:6px 8px;">+' + (total - MAX) + ' more — keep typing to narrow</div>';
  if (!PBP.list.length) body = '<div style="font-size:11px;color:var(--text3);padding:12px 10px;">' + (terms.length ? 'No library match — press Enter to use “' + pbuEsc(PBP.inp.value.trim()) + '” as typed.' : 'Nothing with these filters.') + '</div>';
  PBP.el.innerHTML = head + '<div id="pbu-pick-list" style="overflow-y:auto;flex:1;padding-bottom:4px;">' + body + '</div>';
}
function pbuPickPat(v) { PBP.pat = v; pbuPickFilter(); if (PBP.inp) PBP.inp.focus(); }
function pbuPickEq(v) { PBP.eq = v; PBP.busy = true; if (PBP.inp) PBP.inp.focus(); pbuPickFilter(); PBP.busy = false; }
function pbuPickHi(i) {
  if (!PBP.el || i === PBP.hi) return;
  PBP.hi = i;
  PBP.el.querySelectorAll('.pbu-pi').forEach(function (r) { r.style.background = +r.getAttribute('data-i') === i ? 'rgba(99,102,241,0.22)' : ''; });
}
function pbuPickDone(bi, ei, name, cb) { if (cb) cb(name); else pbPickExercise(bi, ei, name); }
function pbuPickChoose(i) {
  var e = PBP.list[i], cb = PBP.cb, bi = PBP.bi, ei = PBP.ei; if (!e) return;
  pbuPushRecent(e.name);
  if (PBP.inp) PBP.inp.value = e.name;
  PBP.orig = e.name;
  pbuPickClose();
  pbuPickDone(bi, ei, e.name, cb);
}
function pbuPickCommit() {
  var inp = PBP.inp, cb = PBP.cb, bi = PBP.bi, ei = PBP.ei, orig = PBP.orig;
  pbuPickClose();
  if (inp && inp.value.trim() !== orig) { if (inp.value.trim()) pbuPushRecent(inp.value.trim()); pbuPickDone(bi, ei, inp.value, cb); }
}
function pbuPickKey(ev) {
  if (!PBP.el) { if (ev.key === 'ArrowDown' && ev.target) { ev.target.click(); ev.preventDefault(); } else if (ev.key === 'Enter') ev.target.blur(); return; }
  var n = PBP.list.length;
  if (ev.key === 'ArrowDown') { ev.preventDefault(); pbuPickHi(Math.min(n - 1, PBP.hi + 1)); pbuPickScroll(); }
  else if (ev.key === 'ArrowUp') { ev.preventDefault(); pbuPickHi(Math.max(0, PBP.hi - 1)); pbuPickScroll(); }
  else if (ev.key === 'Enter') { ev.preventDefault(); if (PBP.hi >= 0 && PBP.list[PBP.hi]) pbuPickChoose(PBP.hi); else pbuPickCommit(); }
  else if (ev.key === 'Escape') { ev.preventDefault(); if (PBP.inp) PBP.inp.value = PBP.orig; pbuPickClose(); }
  else if (ev.key === 'Tab') pbuPickCommit();
}
function pbuPickScroll() { var r = PBP.el && PBP.el.querySelector('.pbu-pi[data-i="' + PBP.hi + '"]'); if (r) r.scrollIntoView({ block: 'nearest' }); }
function pbuPickBlur(ev) {
  if (!PBP.el || PBP.busy) return;
  var to = ev.relatedTarget;
  if (to && (PBP.el.contains(to) || to === PBP.inp)) return;
  pbuPickCommit();
}
window.addEventListener('resize', function () { pbuPickPlace(); });
document.addEventListener('scroll', function (e) { if (PBP.el && !PBP.el.contains(e.target)) pbuPickPlace(); }, true);

// ── 5. Template names / phase label ─────────────────────────────────────────
// "💪 Intensification — Position Player" → "Intensification — Position Player"
function pbuTemplateTitle(name) { return String(name || '').replace(/^[^A-Za-z0-9(]+/, '').trim(); }
function pbuPhaseText(st) {
  st = st || PB_STATE;
  if (st.phaseLabel) return st.phaseLabel;
  var p = String(st.phase || ''); return p.charAt(0).toUpperCase() + p.slice(1);
}
function pbuTrainDays(st) {
  var w = (st.weekData || [])[0]; if (!w) return 0;
  return (w.days || []).filter(function (d) { return d.type !== 'off' && (d.blocks || []).some(function (b) { return (b.exercises || []).length; }); }).length;
}
