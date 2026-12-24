// ═══════════════════════════════════════════════════════════════════════════
// Program Builder — ▦ Day across weeks
//   • One day (Day 1, Day 2 …) with every week side by side: each exercise is a
//     row, each week a column (sets × reps, load / %, tempo — or sets × reps,
//     distance, % effort for speed rows). Edit any cell in place.
//   • Rows line up by exercise name inside each block, so a swap or a dropped
//     exercise in one week shows as its own row instead of shifting everything
//   • Change the exercise right in its row (same picker as the day editor): every week that has it changes,
//     each week keeps its own sets / reps / load, and the old exercise's cue is replaced
//   • Row tools: 🧪 / ⚡ method for the whole row, ⇢ copy Week 1 to the rest,
//     + add the exercise to a week that's missing it, × take it out of one week
//   • Progression bar: re-apply Linear / Wave / DUP / Block to this day or the
//     whole program at any time (not just when building from scratch)
//   • Methods picked in the day editor can now apply to this week, this week
//     and later, or every week. Wave methods (e.g. 50 / 55 / 60%) step their
//     load week to week; deload weeks get ~60% of the sets
//   • Copying a day / week to other weeks keeps a method's prescription
//     instead of scaling it, and no longer caps loads above 100% (supra-max)
//   • Week tabs always show (they were blank after a reload)
// Loaded by js/method-library.js
// ═══════════════════════════════════════════════════════════════════════════
var XW = { on: false, di: null, scopeKey: 'cubs_sc_method_scope_v1' };

function xwEsc(s) { return escHtml(s); }   // js/util.js
function xwWeeks() { return (typeof PB_STATE !== 'undefined' && PB_STATE.weekData) || []; }
function xwScope() { try { return localStorage.getItem(XW.scopeKey) || 'forward'; } catch (e) { return 'forward'; } }

// Training days: any day index that has work (or isn't off) in some week
function xwDays() {
  var W = xwWeeks(); if (!W.length) return [];
  var n = Math.max.apply(null, W.map(function (w) { return (w.days || []).length; }));
  var out = [];
  for (var di = 0; di < n; di++) {
    var lab = '', dayName = '', work = false;
    W.forEach(function (w) { var d = (w.days || [])[di]; if (!d) return; dayName = dayName || d.day; if (d.type !== 'off' || (d.blocks || []).length) { work = true; if (!lab && d.label) lab = d.label; } });
    if (work) out.push({ di: di, day: dayName, label: lab });
  }
  return out;
}

// Rows for one day: blocks by index, exercises lined up by name across weeks
function xwRows(di) {
  var W = xwWeeks(), blocks = [];
  W.forEach(function (w, wi) {
    var d = (w.days || [])[di]; if (!d) return;
    (d.blocks || []).forEach(function (b, bi) {
      if (!blocks[bi]) blocks[bi] = { bi: bi, label: b.label || b.blockType || ('Block ' + (bi + 1)), type: b.blockType, rows: [] };
      var used = {};
      (b.exercises || []).forEach(function (ex, ei) {
        if (!ex || !ex.name) return;
        var key = ex.name.toLowerCase(), k = 0;
        while (used[key + '#' + k]) k++;
        used[key + '#' + k] = 1;
        var rk = key + '#' + k, row = blocks[bi].rows.find(function (r) { return r.key === rk; });
        if (!row) { row = { key: rk, name: ex.name, type: ex.type, pair: ex.pair, cells: {} }; blocks[bi].rows.push(row); }
        row.cells[wi] = { ei: ei, ex: ex };
      });
    });
  });
  return blocks.filter(Boolean);
}

// ── Panel ────────────────────────────────────────────────────────────────────
function xwHost() {
  var h = document.getElementById('pb-xw');
  if (!h) {
    var ed = document.getElementById('pb-session-editor'); if (!ed) return null;
    h = document.createElement('div'); h.id = 'pb-xw'; h.style.cssText = 'min-width:0;';
    ed.parentNode.insertBefore(h, ed);   // full width under the week, where the day editor goes
  }
  return h;
}
function xwToggle(on) {
  XW.on = on == null ? !XW.on : on;
  var h = xwHost(); if (!h) return;
  var ed = document.getElementById('pb-session-editor'), hint = document.getElementById('pb-empty-hint');
  if (XW.on) {
    if (XW.di == null) XW.di = (typeof PB_ACTIVE_DAY !== 'undefined' && PB_ACTIVE_DAY) ? PB_ACTIVE_DAY.dayIdx : ((xwDays()[0] || {}).di || 0);
    if (ed) ed.style.display = 'none'; if (hint) hint.style.display = 'none';
    xwRender();
  } else {
    h.innerHTML = '';
    if (hint) hint.style.display = '';
    if (typeof PB_ACTIVE_DAY !== 'undefined' && PB_ACTIVE_DAY) pbOpenDay(PB_ACTIVE_DAY.weekIdx, PB_ACTIVE_DAY.dayIdx);
  }
  if (typeof pbRenderWeekTabs === 'function') pbRenderWeekTabs();
}
function xwPick(di) { XW.di = di; xwRender(); }

var XW_IN = 'background:var(--bg3);border:1px solid var(--border);border-radius:4px;color:var(--text);font-size:11px;padding:3px 2px;text-align:center;font-family:\'DM Mono\',monospace;box-sizing:border-box;';
function xwInput(wi, bi, ei, field, val, w, ph) {
  return '<input value="' + xwEsc(val || '') + '" placeholder="' + ph + '" title="' + field + '" onchange="xwSet(' + wi + ',' + bi + ',' + ei + ',\'' + field + '\',this.value)" style="' + XW_IN + 'width:' + w + 'px;">';
}

function xwRender() {
  var r = xwRenderCore();
  Hooks.emit('pb:xwRendered');
  return r;
}
function xwRenderCore() {
  var h = xwHost(); if (!h || !XW.on) return;
  var W = xwWeeks();
  if (!W.length) { h.innerHTML = '<div class="card" style="padding:14px;color:var(--text3);font-size:12px;">Build or load a program first.</div>'; return; }
  var days = xwDays();
  if (!days.some(function (d) { return d.di === XW.di; })) XW.di = days.length ? days[0].di : 0;
  var di = XW.di, blocks = xwRows(di), prog = PB_STATE.progression || 'linear';
  var th = 'padding:6px 6px;font-size:10px;color:var(--text3);text-transform:uppercase;letter-spacing:.04em;text-align:center;border-bottom:1px solid var(--border);white-space:nowrap;';
  var chip = function (on) { return 'padding:5px 11px;border-radius:14px;font-size:11px;font-weight:700;cursor:pointer;border:1px solid ' + (on ? '#a78bfa' : 'rgba(255,255,255,0.14)') + ';background:' + (on ? 'rgba(167,139,250,0.2)' : 'transparent') + ';color:' + (on ? '#fff' : 'var(--text2)') + ';'; };
  var btn = 'padding:3px 7px;border-radius:5px;font-size:10px;cursor:pointer;background:rgba(255,255,255,0.05);border:1px solid var(--border2);color:var(--text2);';

  var html = '<div class="card" style="padding:14px;">'
    + '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px;">'
    + '<div style="font-size:14px;font-weight:800;color:#fff;">▦ Day across weeks</div>'
    + '<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;font-size:11px;color:var(--text3);">Progression '
    + '<select id="xw-prog" style="background:var(--bg3);border:1px solid var(--border);border-radius:5px;color:var(--text);font-size:11px;padding:4px;">'
    + [['linear', 'Linear'], ['wave', 'Wave'], ['dup', 'Daily undulating'], ['block', 'Block']].map(function (o) { return '<option value="' + o[0] + '"' + (prog === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>'
    + '<button onclick="xwApplyProg(\'day\')" style="' + btn + 'color:#c4b5fd;border-color:rgba(167,139,250,0.5);">Apply to this day</button>'
    + '<button onclick="xwApplyProg(\'all\')" style="' + btn + '">Apply to every day</button></div></div>'
    + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px;">'
    + days.map(function (d, i) { return '<button onclick="xwPick(' + d.di + ')" style="' + chip(d.di === di) + '">Day ' + (i + 1) + ' · ' + xwEsc(d.day) + (d.label ? ' <span style="font-weight:500;color:var(--text3);">' + xwEsc(d.label.length > 22 ? d.label.slice(0, 21) + '…' : d.label) + '</span>' : '') + '</button>'; }).join('')
    + '</div>';

  if (!blocks.length) {
    html += '<div style="color:var(--text3);font-size:12px;padding:8px 0;">Nothing on this day yet — open it in the week view to add exercises, then come back.</div></div>';
    h.innerHTML = html; return;
  }

  html += '<div style="overflow-x:auto;"><table style="border-collapse:collapse;min-width:100%;"><tr><th style="' + th + 'text-align:left;min-width:190px;position:sticky;left:0;z-index:1;background:var(--bg2);">Exercise</th>'
    + W.map(function (w, wi) {
      var m = w.progMod || {};
      return '<th style="' + th + (w.isDeload ? 'color:#94a3b8;' : '') + '">'
        + '<div style="font-size:11px;color:' + (w.isDeload ? '#94a3b8' : '#c4b5fd') + ';font-weight:800;">W' + (wi + 1) + '</div>'
        + '<div style="text-transform:none;letter-spacing:0;font-size:9px;">' + (w.isDeload ? 'deload' : (m.load && m.load !== 1 ? 'load ×' + (+m.load).toFixed(2) : '&nbsp;')) + '</div>'
        + '<a href="#" onclick="xwDeload(' + wi + ');return false;" title="Mark / unmark as a deload week" style="font-size:9px;color:var(--text3);text-transform:none;">' + (w.isDeload ? 'undo 🔄' : '🔄 deload') + '</a></th>';
    }).join('') + '</tr>';

  blocks.forEach(function (b) {
    html += '<tr><td colspan="' + (W.length + 1) + '" style="padding:10px 6px 4px;font-size:11px;font-weight:800;color:' + (b.type === 'speed' ? '#f59e0b' : '#a5b4fc') + ';">' + xwEsc(b.label) + '</td></tr>';
    b.rows.forEach(function (r, ri) {
      var speed = r.type === 'speed', first = null, firstWi = null;
      for (var wi = 0; wi < W.length; wi++) if (r.cells[wi]) { first = r.cells[wi]; firstWi = wi; break; }
      var meth = first && first.ex.method ? (speed ? (typeof mtSpeedPreset === 'function' ? mtSpeedPreset(first.ex.method) : null) : (typeof mtMethod === 'function' ? mtMethod(first.ex.method) : null)) : null;
      html += '<tr><td style="padding:6px;border-bottom:1px solid rgba(255,255,255,0.05);vertical-align:top;position:sticky;left:0;z-index:1;background:var(--bg2);">'
        + '<div style="display:flex;align-items:center;gap:5px;">' + (r.pair ? '<span style="color:var(--text3);font-family:\'DM Mono\',monospace;font-size:12px;">' + xwEsc(r.pair) + '</span>' : '') + xwNameInput(b.bi, ri, r) + '</div>'
        + (meth ? '<div style="font-size:10px;color:#fbbf24;margin-top:2px;">' + xwEsc(meth[2]) + '</div>' : '')
        + '<div style="display:flex;gap:4px;margin-top:4px;">'
        + (typeof mtMethodMenu === 'function' ? '<button onclick="xwMethod(' + firstWi + ',' + b.bi + ',' + first.ei + ')" title="Pick a method for this row — applies to the weeks you choose" style="' + btn + '">' + (speed ? '⚡' : '🧪') + ' method</button>' : '')
        + '<button onclick="xwFill(' + b.bi + ',' + ri + ')" title="Copy Week ' + (firstWi + 1) + '\'s prescription to every later week (deload weeks get fewer sets)" style="' + btn + '">⇢ W' + (firstWi + 1) + ' to all</button>'
        + '</div></td>';
      W.forEach(function (w, wi) {
        var c = r.cells[wi], td = 'padding:6px 4px;border-bottom:1px solid rgba(255,255,255,0.05);vertical-align:top;text-align:center;' + (w.isDeload ? 'background:rgba(148,163,184,0.05);' : '');
        if (!c) { html += '<td style="' + td + '"><button onclick="xwAdd(' + wi + ',' + b.bi + ',' + ri + ')" title="Add ' + xwEsc(r.name) + ' to Week ' + (wi + 1) + '" style="' + btn + 'opacity:.7;">+ add</button></td>'; return; }
        var ex = c.ex, ei = c.ei;
        html += '<td style="' + td + '"><div style="display:flex;gap:2px;justify-content:center;align-items:center;">'
          + xwInput(wi, b.bi, ei, 'sets', ex.sets, 30, 'S') + '<span style="color:var(--text3);font-size:10px;">×</span>' + xwInput(wi, b.bi, ei, 'reps', ex.reps, 42, 'R') + '</div>'
          + '<div style="display:flex;gap:2px;justify-content:center;margin-top:3px;">'
          + (speed ? xwInput(wi, b.bi, ei, 'distance', ex.distance, 44, 'dist') + xwInput(wi, b.bi, ei, 'pct', ex.pct, 38, '%')
                   : xwInput(wi, b.bi, ei, 'load', ex.load, 52, 'load') + xwInput(wi, b.bi, ei, 'tempo', ex.tempo, 46, 'tempo'))
          + '</div>'
          + '<a href="#" onclick="xwRemove(' + wi + ',' + b.bi + ',' + ei + ');return false;" title="Take it out of Week ' + (wi + 1) + '" style="font-size:9px;color:var(--text3);">remove</a></td>';
      });
      html += '</tr>';
    });
  });
  html += '</table></div><div style="font-size:10px;color:var(--text3);margin-top:8px;line-height:1.5;">Edits save as you go. Click a day card above (or switch this view off) to edit rest, notes, order and new exercises in the full day editor.</div></div>';
  h.innerHTML = html;
}

// ── Change the exercise for every week ───────────────────────────────────────
function xwNameInput(bi, ri, r) {
  return '<input class="xw-name" data-xw="' + bi + '-' + ri + '" value="' + xwEsc(r.name) + '" autocomplete="off" title="' + xwEsc(r.name) + ' — click to change it in every week" '
    + 'onclick="xwNameOpen(this,' + bi + ',' + ri + ')" oninput="pbuPickFilter()" onkeydown="pbuPickKey(event)" onblur="pbuPickBlur(event)" '
    + 'style="flex:1;min-width:0;width:100%;box-sizing:border-box;background:var(--bg3);border:1px solid var(--border);border-radius:4px;padding:5px 7px;color:var(--text);font-size:12px;font-weight:600;font-family:\'DM Sans\',sans-serif;text-overflow:ellipsis;">';
}
function xwNameOpen(inp, bi, ri) {
  var r = xwFindRow(bi, ri); if (!r || typeof pbuPickOpen !== 'function') return;
  if (typeof PBP !== 'undefined' && PBP.inp === inp && PBP.el) return;
  var di = XW.di;
  pbuPickOpen(inp, bi, 0, true, function (name) { if (XW.di === di) xwRename(bi, r.key, name); });
  inp.select();
}
function xwRename(bi, key, name) {
  var b = xwRows(XW.di).find(function (x) { return x.bi === bi; }), r = b && b.rows.find(function (x) { return x.key === key; }); if (!r) return;
  name = String(name || '').trim();
  if (!name || name === r.name) { xwRender(); return; }
  var db = typeof EXERCISE_DB !== 'undefined' ? EXERCISE_DB.find(function (e) { return e && e.name && e.name.toLowerCase() === name.toLowerCase(); }) : null, old = r.name, twice = [];
  if (db) name = db.name;
  var wks = Object.keys(r.cells).map(Number).sort(function (a, c) { return a - c; }), rows = [], W = xwWeeks();
  wks.forEach(function (wi) {
    var ex = r.cells[wi].ex;
    if (W[wi].days[XW.di].blocks[bi].exercises.some(function (e) { return e && e !== ex && e.name === name; })) twice.push(wi + 1);
    ex.name = name; if (db && db.cat) ex.cat = db.cat;
    ex.notes = ''; delete ex.totalDist;   // the old exercise's cue and run layout don't fit the new one
    if (/Float/i.test(name) && ex.type === 'speed') ex.totalDist = 1;
    rows.push(ex);
  });
  xwAfter();
  var all = wks.length === W.length;
  if (typeof showStatus === 'function') showStatus((twice.length ? '⚠️ ' : '✓ ') + old + ' → ' + name + ' in ' + (all ? 'all ' + W.length + ' weeks' : 'Week' + (wks.length === 1 ? ' ' : 's ') + wks.map(function (i) { return i + 1; }).join(', ')) + (twice.length ? ' — it was already in this block in Week ' + twice.join(', ') : ''));
  // one new cue for the row, written once and put in every week (unless he typed his own meanwhile)
  if (typeof pbCueFor === 'function') pbCueFor(rows[0], W[wks[0]].days[XW.di]).then(function (t) {
    var n = 0; rows.forEach(function (ex) { if (ex.name === name && !ex.notes && t) { ex.notes = t; n++; } });
    if (n && typeof pbRenderDayGrid === 'function') pbRenderDayGrid();
  }).catch(function (e) { console.warn('[xwRename] no cue:', e.message); });
}

// ── Edits ────────────────────────────────────────────────────────────────────
function xwAfter() { if (typeof pbRenderDayGrid === 'function') pbRenderDayGrid(); xwRender(); }
function xwEx(wi, bi, ei) { var d = (xwWeeks()[wi] || {}).days; d = d && d[XW.di]; return d && d.blocks[bi] && d.blocks[bi].exercises[ei]; }
function xwSet(wi, bi, ei, field, val) {
  var ex = xwEx(wi, bi, ei); if (!ex) return;
  val = String(val).trim();
  if ((field === 'sets' || field === 'reps') && /^\d+$/.test(val)) val = String(parseInt(val));
  ex[field] = val;
  if (typeof pbRenderDayGrid === 'function') pbRenderDayGrid();
}
function xwFindRow(bi, ri) { var b = xwRows(XW.di).find(function (x) { return x.bi === bi; }); return b && b.rows[ri]; }
var XW_FIELDS = ['sets', 'reps', 'load', 'tempo', 'rest', 'notes', 'method', 'pct', 'distance', 'zone', 'loadType'];
function xwCopyRx(src, dst, deload) {
  XW_FIELDS.forEach(function (f) { if (src[f] != null && src[f] !== '') dst[f] = src[f]; else delete dst[f]; });
  if (deload && /^\d+$/.test(String(dst.sets || ''))) dst.sets = String(Math.max(1, Math.round(parseInt(dst.sets) * 0.6)));
}
function xwFill(bi, ri) {
  var r = xwFindRow(bi, ri); if (!r) return;
  var W = xwWeeks(), firstWi = null;
  for (var wi = 0; wi < W.length; wi++) if (r.cells[wi]) { firstWi = wi; break; }
  var src = r.cells[firstWi].ex, n = 0;
  W.forEach(function (w, wi) { if (wi <= firstWi || !r.cells[wi]) return; xwCopyRx(src, r.cells[wi].ex, w.isDeload); n++; });
  xwWave(r, firstWi);
  xwAfter();
  if (typeof showStatus === 'function') showStatus('⇢ ' + r.name + ': Week ' + (firstWi + 1) + ' copied to ' + n + ' week' + (n === 1 ? '' : 's'));
}
function xwAdd(wi, bi, ri) {
  var r = xwFindRow(bi, ri), blocks = xwRows(XW.di); if (!r) return;
  var W = xwWeeks(), near = null, best = 99;
  Object.keys(r.cells).forEach(function (k) { var d = Math.abs(+k - wi) + (+k > wi ? 0.5 : 0); if (d < best) { best = d; near = r.cells[k].ex; } });
  var day = W[wi].days[XW.di]; if (!day) return;
  while (day.blocks.length <= bi) { var ref = blocks.find(function (x) { return x.bi === day.blocks.length; }) || {}; day.blocks.push({ blockType: ref.type || 'lift', label: ref.label || 'Block', exercises: [] }); }
  var copy = JSON.parse(JSON.stringify(near)); delete copy.uid;
  if (W[wi].isDeload && /^\d+$/.test(String(copy.sets || ''))) copy.sets = String(Math.max(1, Math.round(parseInt(copy.sets) * 0.6)));
  day.blocks[bi].exercises = day.blocks[bi].exercises || [];
  day.blocks[bi].exercises.push(copy);
  if (day.type === 'off') day.type = (W.find(function (w) { return w.days[XW.di] && w.days[XW.di].type !== 'off'; }) || { days: [] }).days[XW.di].type || 'lift';
  xwAfter();
}
function xwRemove(wi, bi, ei) {
  var day = xwWeeks()[wi].days[XW.di], ex = day.blocks[bi].exercises[ei];
  if (!confirm('Take ' + ex.name + ' out of Week ' + (wi + 1) + '?')) return;
  day.blocks[bi].exercises.splice(ei, 1);
  xwAfter();
}
function xwDeload(wi) {
  var w = xwWeeks()[wi]; w.isDeload = !w.isDeload;
  w.progMod = typeof pbGetProgression === 'function' ? pbGetProgression(PB_STATE.progression || 'linear', wi + 1, xwWeeks().length, w.isDeload) : w.progMod;
  w.label = w.progMod && w.progMod.label || w.label;
  if (typeof pbRenderWeekTabs === 'function') pbRenderWeekTabs();
  xwAfter();
  if (typeof showStatus === 'function') showStatus('Week ' + (wi + 1) + (w.isDeload ? ' is a deload week — use Apply progression to resize it' : ' is a normal week again'));
}

// ── Method for a row, from this view ─────────────────────────────────────────
function xwMethod(wi, bi, ei) {
  PB_ACTIVE_DAY = { weekIdx: wi, dayIdx: XW.di };
  mtMethodMenu(bi, ei);
}

// ── Progression: re-scale weeks 2…N from the first week each row appears ─────
// Method rows keep their method (only wave loads and deload sets change);
// speed rows keep their prescription (deload weeks get fewer reps of it).
function xwApplyProg(scope) {
  var model = (document.getElementById('xw-prog') || {}).value || PB_STATE.progression || 'linear';
  var W = xwWeeks(), N = W.length;
  var dis = scope === 'all' ? xwDays().map(function (d) { return d.di; }) : [XW.di];
  if (!confirm('Apply ' + model + ' progression to ' + (scope === 'all' ? 'every day' : 'this day') + '?\n\nEach exercise\'s first week stays as it is; the later weeks are rewritten from it. Rows with a method keep the method.')) return;
  PB_STATE.progression = model;
  W.forEach(function (w, wi) { w.progMod = pbGetProgression(model, wi + 1, N, w.isDeload); w.label = w.progMod.label; });
  var keep = XW.di, n = 0;
  dis.forEach(function (di) {
    XW.di = di;
    xwRows(di).forEach(function (b) {
      b.rows.forEach(function (r) {
        var firstWi = null; for (var i = 0; i < N; i++) if (r.cells[i]) { firstWi = i; break; }
        var src = r.cells[firstWi].ex, mSrc = W[firstWi].progMod || {};
        for (var wi = firstWi + 1; wi < N; wi++) {
          var c = r.cells[wi]; if (!c) continue;
          var dst = c.ex, deload = W[wi].isDeload;
          xwCopyRx(src, dst, false);
          if (src.method || src.type === 'speed') { if (deload && /^\d+$/.test(String(dst.sets || ''))) dst.sets = String(Math.max(1, Math.round(parseInt(dst.sets) * 0.6))); }
          else xwScale(dst, mSrc, W[wi].progMod || {});
          n++;
        }
        xwWave(r, firstWi);
      });
    });
  });
  XW.di = keep;
  if (typeof pbRenderWeekTabs === 'function') pbRenderWeekTabs();
  if (typeof pbRenderWeekTargets === 'function') try { pbRenderWeekTargets(); } catch (e) {}
  xwAfter();
  if (typeof showStatus === 'function') showStatus('📈 ' + model + ' progression applied · ' + n + ' cells updated');
}
function xwScale(ex, mSrc, mDst) {
  var r = function (k) { return (mDst[k] || 1) / (mSrc[k] || 1); };
  if (ex.sets && /^\d+$/.test(String(ex.sets).trim())) ex.sets = String(Math.max(1, Math.round(parseInt(ex.sets) * r('sets'))));
  if (ex.reps && /^\d+$/.test(String(ex.reps).trim())) ex.reps = String(Math.max(1, Math.round(parseInt(ex.reps) * r('reps'))));
  if (ex.load && /%/.test(String(ex.load))) {
    var m = String(ex.load).match(/(\d+(?:\.\d+)?)/);
    if (m) { var v = parseFloat(m[1]), nv = Math.round(v * r('load')); if (v <= 100) nv = Math.min(100, nv); ex.load = String(ex.load).replace(m[1], String(nv)); }
  }
  return ex;
}
// Methods with a built-in wave ("3-week wave 50 / 55 / 60%", "Pendulum 50 / 55 / 60%") step the load each week
function xwWaveOf(id, speed) {
  var m = id ? (speed ? (typeof mtSpeedPreset === 'function' ? mtSpeedPreset(id) : null) : (typeof mtMethod === 'function' ? mtMethod(id) : null)) : null;
  var t = m ? String(m[8] || '') + ' ' + String(m[2] || '') : '';
  var w = t.match(/(\d{2,3})\s*\/\s*(\d{2,3})\s*\/\s*(\d{2,3})\s*%/);
  return w ? [+w[1], +w[2], +w[3]] : null;
}
function xwWave(r, firstWi) {
  var W = xwWeeks(), src = r.cells[firstWi] && r.cells[firstWi].ex; if (!src || !src.method) return;
  var wave = xwWaveOf(src.method, src.type === 'speed'); if (!wave) return;
  var step = 0;
  for (var wi = firstWi; wi < W.length; wi++) {
    var c = r.cells[wi]; if (!c || c.ex.method !== src.method) continue;
    if (W[wi].isDeload) { step = 0; continue; }
    var pct = wave[step % wave.length], ld = String(c.ex.load || '');
    c.ex.load = /\d+(\.\d+)?\s*%/.test(ld) ? ld.replace(/\d+(\.\d+)?\s*%/, pct + '%') : pct + '%' + (ld ? ' ' + ld.replace(/^\s*\+?/, '+ ') : '');
    step++;
  }
}

function xwRewave(dis) {
  var keep = XW.di;
  dis.forEach(function (di) {
    XW.di = di;
    xwRows(di).forEach(function (b) { b.rows.forEach(function (r) {
      var ks = Object.keys(r.cells).map(Number).sort(function (a, c) { return a - c; });
      if (ks.length) xwWave(r, ks[0]);
    }); });
  });
  XW.di = keep;
}

// ── Method scope in the 🧪 / ⚡ picker: this week · this week + later · every week ──
function xwMatchIn(day, bi, name, ei) {
  var b = day && day.blocks && day.blocks[bi]; if (!b) return null;
  var ex = (b.exercises || [])[ei];
  if (ex && ex.name === name) return ex;
  return (b.exercises || []).find(function (x) { return x && x.name === name; }) || null;
}
function xwPropagate(bi, ei) {
  if (typeof PB_ACTIVE_DAY === 'undefined' || !PB_ACTIVE_DAY) return 0;
  var scope = xwScope(); if (scope === 'week') return 0;
  var W = xwWeeks(), cw = PB_ACTIVE_DAY.weekIdx, di = PB_ACTIVE_DAY.dayIdx;
  var src = W[cw].days[di].blocks[bi].exercises[ei]; if (!src || !src.method) return 0;
  var n = 0;
  W.forEach(function (w, wi) {
    if (wi === cw || (scope === 'forward' && wi < cw)) return;
    var dst = xwMatchIn(w.days[di], bi, src.name, ei); if (!dst) return;
    xwCopyRx(src, dst, w.isDeload); n++;
  });
  // Wave loads step from the week the method was picked on
  var keep = XW.di; XW.di = di;
  var b = xwRows(di).find(function (x) { return x.bi === bi; });
  var r = b && b.rows.find(function (x) { return x.cells[cw] && x.cells[cw].ex === src; });
  if (r) xwWave(r, scope === 'all' ? Object.keys(r.cells).map(Number).sort(function (a, c) { return a - c; })[0] : cw);
  XW.di = keep;
  return n;
}

// ── Hooks (js/app/00-hooks.js) ───────────────────────────────────────────────
(function () {
  // Week tabs: add the ▦ toggle
  Hooks.on('pb:weekTabs', function () {
    var t = document.getElementById('pb-week-tabs');
    if (t && xwWeeks().length && !document.getElementById('xw-toggle')) {
      t.insertAdjacentHTML('afterbegin', '<button id="xw-toggle" onclick="xwToggle()" title="See one day across every week" style="padding:5px 12px;border-radius:6px;font-size:11px;font-weight:700;cursor:pointer;margin-right:6px;border:1px solid ' + (XW.on ? '#a78bfa' : 'rgba(167,139,250,0.4)') + ';background:' + (XW.on ? '#a78bfa' : 'rgba(167,139,250,0.12)') + ';color:#fff;">▦ ' + (XW.on ? 'Week view' : 'Day across weeks') + '</button>');
    }
  }, 'day across weeks · toggle');
  // Day grid: week tabs always drawn when there are weeks; leave the view when the program is cleared
  Hooks.on('pb:dayGrid', function () {
    var t = document.getElementById('pb-week-tabs');
    if (t && xwWeeks().length && !t.innerHTML.trim()) pbRenderWeekTabs();
    if (!xwWeeks().length && XW.on) { XW.on = false; var h = document.getElementById('pb-xw'); if (h) h.innerHTML = ''; }
  }, 'day across weeks · tabs');
  // In the across-weeks view, clicking a day card picks that day
  Hooks.on('pb:dayOpened', function (wi, di) {
    if (XW.on) { var ed = document.getElementById('pb-session-editor'); if (ed) ed.style.display = 'none'; XW.di = di; xwRender(); }
  }, 'day across weeks · pick day');
  // Methods: apply to the chosen weeks (scope picked in the method menu), then refresh this view
  Hooks.on('pb:method', function (ctx) {
    var cw = ctx.week;
    if (PB_ACTIVE_DAY && PB_ACTIVE_DAY.weekIdx !== cw) PB_ACTIVE_DAY.weekIdx = cw;
    var n = xwPropagate(ctx.bi, ctx.ei);
    pbRenderDayGrid();
    if (!XW.on && PB_ACTIVE_DAY) pbOpenDay(PB_ACTIVE_DAY.weekIdx, PB_ACTIVE_DAY.dayIdx);
    if (XW.on) xwRender();
    if (n && typeof showStatus === 'function') showStatus('🧪 Method applied to Week ' + (cw + 1) + ' + ' + n + ' more week' + (n === 1 ? '' : 's'));
  }, 'method scope · apply');
  Hooks.on('pb:methodMenu', function () {
    var mo = document.getElementById('mt-method-modal'), body = mo && mo.querySelector('.mt-body');
    if (!body || xwWeeks().length <= 1) return;
    var s = xwScope(), cw = (PB_ACTIVE_DAY || {}).weekIdx || 0;
    var opt = function (v, l) { return '<label style="display:inline-flex;gap:5px;align-items:center;cursor:pointer;"><input type="radio" name="xw-scope" value="' + v + '"' + (s === v ? ' checked' : '') + ' style="accent-color:#f59e0b;">' + l + '</label>'; };
    body.insertAdjacentHTML('afterbegin', '<div style="display:flex;gap:14px;flex-wrap:wrap;align-items:center;font-size:12px;color:var(--text2);padding:8px 10px;margin-bottom:10px;border-radius:8px;background:rgba(245,158,11,0.07);border:1px solid rgba(245,158,11,0.3);">'
      + '<b style="color:#fbbf24;">Apply to</b>' + opt('week', 'Week ' + (cw + 1) + ' only') + opt('forward', 'Week ' + (cw + 1) + ' and later') + opt('all', 'Every week') + '</div>');
    body.querySelectorAll('input[name="xw-scope"]').forEach(function (r) { r.onchange = function () { lsSave(XW.scopeKey, r.value, 'method scope'); }; });
  }, 'method scope · menu');
  // After copying a day / week to the other weeks, step wave methods again (the copy flattens them)
  Hooks.on('pb:copiedToWeeks', function (dayIdxs) { xwRewave(dayIdxs); if (XW.on) xwRender(); }, 'wave methods · rewave');
  // Building / loading a program: keep the view in sync
  Hooks.on('pb:loaded', function () { if (XW.on) { XW.di = null; xwRender(); } }, 'day across weeks · reset');
  try { if (xwWeeks().length) pbRenderWeekTabs(); } catch (e) {}
})();

// ── Undo, week-to-week checks, weekly totals, View as athlete (js/pb-tools.js) ──
(function () {
  if (typeof pbUndo === 'function') return;
  var s = document.createElement('script'); s.src = 'js/pb-tools.js?v=044928f9';
  document.head.appendChild(s);
})();
