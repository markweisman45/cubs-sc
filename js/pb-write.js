// ═══════════════════════════════════════════════════════════════════════════
// Program Builder — faster writing (pbw…)
//   1. Type-in boxes: sets, reps, load, tempo, rest, distance, %. Tab = next box, Enter = same box
//      on the next row, or click a value in the list. "90" in Rest → 1:30, "20x0" → 20X0.
//   2. ▤ Set scheme: fill one lift in every week from Mark's rules (deload week included)
//   3. 💾 Saved blocks: keep one block (arm care, med ball series…) and drop it into any day
//   4. ☑ Select rows: change sets / reps / load / tempo / rest on many rows, this week or every week
// Loaded after js/pb-context.js. pbFieldSelect (js/app/13) draws the boxes.
// ═══════════════════════════════════════════════════════════════════════════
var PBW = { inp: null, pop: null, opts: [], hi: -1, typed: false, down: false, pend: null, sel: {}, selOn: false, selDay: '' };
var PBW_BLOCKS_KEY = 'cubs_sc_saved_blocks_v1';
var PBW_TEMPO = ['X', '10X0', '20X0', '30X0', '31X0', '40X0', '41X0', '2010', '3010', '4010', '2011', '3011', '30X1', '5010'];

// ── 1. Type-in boxes ─────────────────────────────────────────────────────────
function pbwKeyOf(inp) { var p = String(inp.getAttribute('data-pbf') || '').split('-'); return { bi: +p[0], ei: +p[1], field: p[2] }; }
function pbwEx(bi, ei) { var d = pbDayRef(), b = d && d.blocks[bi]; return b ? b.exercises[ei] : null; }
// What was typed → how the rest of the app writes it
function pbwNorm(field, v, ex) {
  v = String(v == null ? '' : v).trim(); if (!v) return '';
  if (field === 'rest') { if (/^\d+$/.test(v)) return pbFormatRestSeconds(+v < 10 ? +v * 60 : +v); return v; }
  if (field === 'tempo') { var t = v.toUpperCase(); return /^[\dX][\s\-\/]?[\dX][\s\-\/]?[\dX][\s\-\/]?[\dX]$/.test(t) ? t.replace(/[\s\-\/]/g, '') : v === 'x' ? 'X' : v; }
  if (field === 'pct') return /^\d+(\.\d+)?(\s*[–-]\s*\d+(\.\d+)?)?$/.test(v) ? v.replace(/\s*-\s*/, '–') + '%' : v;
  if (field === 'distance') return /^\d+(\.\d+)?$/.test(v) ? v + 'yd' : v;
  if (field === 'load') {
    if (/^bw$/i.test(v)) return 'BW';
    var r = v.match(/^r(?:pe)?\s*(\d.*)$/i); if (r) return 'RPE ' + r[1].replace(/-/, '–');
    // a bare number: % if this row already used % (or is a main lift), otherwise pounds as typed
    if (/^\d+(\.\d+)?$/.test(v) && +v <= 110 && (/%/.test(ex.load || '') || (!ex.load && pbIsMainLift(ex.name, pbcDb(ex.name))))) return v + '%';
  }
  return v;
}
// Per-set weights and rep lists follow a change in sets (first set + the heaviest ones stay)
function pbwFitSets(ex) {
  var n = parseInt(ex.sets, 10); if (!(n > 0 && n <= 15)) return;
  if (ex.setLoads && ex.setLoads.length !== n) {
    var L = ex.setLoads; ex.setLoads = n === 1 ? [1] : n < L.length ? [L[0]].concat(L.slice(L.length - (n - 1))) : Array(n - L.length).fill(L[0]).concat(L);
  }
  var r = String(ex.reps || ''); if (/^\d+(\s*,\s*\d+)+$/.test(r)) {
    var a = r.split(',').map(function (x) { return x.trim(); });
    if (a.length > n) a = a.slice(0, n); while (a.length < n) a.push(a[a.length - 1]);
    ex.reps = a.join(',');
  }
}
function pbwSet(ex, field, v) {
  if ((field === 'sets' || field === 'reps') && /^\d+$/.test(v)) v = String(parseInt(v, 10));
  ex[field] = v;
  if (field === 'sets') pbwFitSets(ex);
}
function pbwOptions(field, ex) {
  var base = PB_PRESETS[field] || [], used = {}, out = [];
  var add = function (v) { v = String(v || '').trim(); if (v && !used[v.toLowerCase()]) { used[v.toLowerCase()] = 1; out.push(v); } };
  if (field === 'tempo') PBW_TEMPO.forEach(add);
  if (field === 'load') ['RPE 7', 'RPE 8', 'RPE 9'].forEach(add);
  if (field !== 'tempo') base.forEach(add);
  PB_STATE.weekData.forEach(function (w) { w.days.forEach(function (d) { (d.blocks || []).forEach(function (b) { (b.exercises || []).forEach(function (e) { if (e && (e.type === 'speed') === (ex.type === 'speed')) add(e[field]); }); }); }); });
  if (field === 'tempo') base.forEach(add);
  return out;
}
function pbwFocus(inp) {
  // the click that lands in the box selects its value, so typing replaces it; a second click places the cursor
  if (PBW.inp === inp) { if (!PBW.pop) pbwPopOpen(); if (inp._fresh && !PBW.typed && inp.classList.contains('pbw-f')) inp.select(); inp._fresh = false; return; }
  PBW.inp = inp; inp._was = inp.value; inp._fresh = PBW.down; PBW.typed = false;
  if (!inp.classList.contains('pbw-f')) return;
  inp.select();
  pbwPopOpen();
}
function pbwPopOpen() {
  var inp = PBW.inp; pbwPopClose(); if (!inp || !inp.classList.contains('pbw-f')) return;
  var r = inp.getBoundingClientRect(), el = document.createElement('div'), below = window.innerHeight - r.bottom > 230 || r.top < 230;
  el.id = 'pbw-pop';
  el.style.cssText = 'position:fixed;z-index:10000;left:' + Math.max(4, r.left) + 'px;' + (below ? 'top:' + (r.bottom + 2) + 'px;' : 'bottom:' + (window.innerHeight - r.top + 2) + 'px;') + 'min-width:' + Math.max(84, r.width) + 'px;max-height:210px;overflow-y:auto;background:var(--bg2,#13161d);border:1px solid rgba(99,102,241,.45);border-radius:6px;box-shadow:0 8px 24px rgba(0,0,0,.5);padding:3px;';
  el.addEventListener('mousedown', function (e) { e.preventDefault(); var o = e.target.closest('[data-v]'); if (o) pbwPick(o.getAttribute('data-v')); });
  document.body.appendChild(el); PBW.pop = el; PBW.hi = -1; pbwFilter();
}
function pbwPopClose() { if (PBW.pop) PBW.pop.remove(); PBW.pop = null; PBW.hi = -1; }
function pbwFilter(typed) {
  if (typed) { PBW.typed = true; PBW.hi = -1; if (!PBW.pop) { pbwPopOpen(); return; } }
  if (!PBW.pop || !PBW.inp) return;
  var k = pbwKeyOf(PBW.inp), ex = pbwEx(k.bi, k.ei); if (!ex) return;
  var q = PBW.typed ? PBW.inp.value.trim().toLowerCase() : '', all = pbwOptions(k.field, ex);
  PBW.opts = (q ? all.filter(function (o) { return o.toLowerCase().indexOf(q) === 0; }).concat(all.filter(function (o) { return o.toLowerCase().indexOf(q) > 0; })) : all).slice(0, 40);
  PBW.pop.style.display = PBW.opts.length ? 'block' : 'none';
  PBW.pop.innerHTML = PBW.opts.map(function (o, i) { var on = i === PBW.hi || (!PBW.typed && o === PBW.inp.value); return '<div data-v="' + escHtml(o) + '" style="padding:4px 8px;border-radius:4px;cursor:pointer;font-size:11px;font-family:\'DM Mono\',monospace;color:var(--text);background:' + (i === PBW.hi ? 'rgba(99,102,241,.35)' : on ? 'rgba(255,255,255,.08)' : 'transparent') + ';">' + escHtml(o) + '</div>'; }).join('');
  var h = PBW.pop.children[PBW.hi]; if (h) h.scrollIntoView({ block: 'nearest' });
}
function pbwPick(v) { var inp = PBW.inp; if (!inp) return; inp.value = v; pbwCommit(inp); pbwPopClose(); }
function pbwCommit(inp) {
  var k = pbwKeyOf(inp), ex = pbwEx(k.bi, k.ei); if (!ex || !inp.isConnected || inp.value === inp._was) return;
  var v = k.field === 'notes' ? inp.value : pbwNorm(k.field, inp.value, ex);
  inp.value = v; inp._was = v;
  if (String(ex[k.field] == null ? '' : ex[k.field]) === v) return;
  pbwSet(ex, k.field, v); pbwLater();
}
function pbwBlur(inp) { pbwCommit(inp); if (PBW.inp === inp) { PBW.inp = null; pbwPopClose(); } }
function pbwKey(e) {
  var inp = e.target, pop = PBW.pop && PBW.opts.length;
  if (e.key === 'Escape') { inp.value = inp._was; pbwPopClose(); return; }
  if (pop && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); PBW.hi = Math.max(0, Math.min(PBW.opts.length - 1, PBW.hi + (e.key === 'ArrowDown' ? 1 : -1))); pbwFilter(); return; }
  if ((e.key === 'Enter' || e.key === 'Tab') && PBW.hi >= 0 && pop) inp.value = PBW.opts[PBW.hi];
  if (e.key === 'Enter') {
    e.preventDefault(); var k = pbwKeyOf(inp), nx = document.querySelector('#pb-session-editor [data-pbf="' + k.bi + '-' + (k.ei + 1) + '-' + k.field + '"]');
    if (nx) nx.focus(); else inp.blur();
  }
}
// The editor redraws after an edit. Wait until a click in progress lands, then put the cursor back.
function pbwLater() {
  if (PBW.pend) return;
  PBW.pend = setTimeout(function go() {
    if (PBW.down) { PBW.pend = setTimeout(go, 40); return; }
    PBW.pend = null; if (!PB_ACTIVE_DAY) { pbRenderDayGrid(); return; }
    var a = document.activeElement, ed = document.getElementById('pb-session-editor'), attr = a && ed && ed.contains(a) ? (a.hasAttribute('data-pbf') ? 'data-pbf' : a.hasAttribute('data-pb-ex') ? 'data-pb-ex' : '') : '';
    var key = attr ? a.getAttribute(attr) : '', typed = attr ? a.value : '', was = attr ? a._was : '';
    PBW.inp = null; pbwPopClose();
    pbuRefresh();
    var el = key && ed.querySelector('[' + attr + '="' + key + '"]');
    if (el) { el.focus({ preventScroll: true }); if (attr === 'data-pbf' && typed !== was) { el.value = typed; PBW.typed = true; pbwFilter(); setTimeout(function () { try { el.setSelectionRange(typed.length, typed.length); } catch (e) {} }, 0); } }
  }, 0);
}
document.addEventListener('pointerdown', function () { PBW.down = true; }, true);
['pointerup', 'pointercancel'].forEach(function (n) { document.addEventListener(n, function () { setTimeout(function () { PBW.down = false; }, 20); }, true); });
window.addEventListener('scroll', function (e) { if (PBW.pop && e.target !== PBW.pop) pbwPopClose(); }, true);

// The same exercise in every week: same day, same name (same block first)
function pbwTwins(di, bi, ex) {
  var same = function (b) { return (b && b.exercises || []).filter(function (e) { return e && e.name === ex.name && (e.type === 'speed') === (ex.type === 'speed'); }); };
  var wk = PB_STATE.weekData.find(function (w) { var b = (w.days[di] || {}).blocks; return b && b[bi] && b[bi].exercises.indexOf(ex) >= 0; }), nth = wk ? same(wk.days[di].blocks[bi]).indexOf(ex) : 0;
  return PB_STATE.weekData.map(function (w, wi) {
    var B = (w.days[di] || {}).blocks || [], hit = same(B[bi])[nth];
    if (!hit) B.some(function (b) { return (hit = same(b)[0]); });
    return hit ? { wi: wi, ex: hit } : null;
  }).filter(Boolean);
}

// ── 2. ▤ Set schemes ─────────────────────────────────────────────────────────
function pbwSchemes() {
  var out = [], P = MR_RULES.phases;
  MR_RULES.order.forEach(function (k) { var p = P[k]; out.push({ id: k, grp: 'Main lift', label: p.label, tempo: p.tempo, rest: p.rest, weeks: p.weeks }); });
  if (typeof RZ6 !== 'undefined') out.push({ id: 'double', grp: 'Main lift', label: 'Realization · heavy double', tempo: '10X0', rest: ':20', weeks: RZ6.max.map(function (w) { var top = w.p[w.p.length - 1]; return { s: w.r.length, r: w.r.join(','), p: top, dl: !!w.dl, steps: w.p, note: 'Work up to a heavy double — ' + w.p.map(function (x, i) { return w.r[i] + ' @ ' + x + '%'; }).join(' · ') }; }) });
  [['c', 'C · assistance'], ['d', 'D · remedial'], ['e', 'E · grip / core']].forEach(function (x) {
    var R = MR_RULES[x[0]]; out.push({ id: x[0], grp: 'Supporting lift', label: x[1], tempo: R.tempo, rest: R.rest, weeks: R.sets.map(function (s, i) { return { s: s, r: R.reps, load: R.load, dl: i === 2 }; }) });
  });
  return out;
}
// Deload weeks take the scheme's deload; the other weeks go in order (extra weeks repeat the last one)
function pbwSchemeWeeks(sc) {
  var full = sc.weeks.filter(function (w) { return !w.dl; }), dl = sc.weeks.filter(function (w) { return w.dl; })[0], n = 0;
  return PB_STATE.weekData.map(function (w) { return mrIsDeload(w) ? dl : full[Math.min(n++, full.length - 1)]; });
}
function pbwSchemeText(sc) {
  return pbwSchemeWeeks(sc).map(function (w, i) { return 'W' + (i + 1) + ' ' + w.s + '×' + w.r + (w.p ? ' @ ' + w.p + '%' : ' ' + w.load) + (w.dl ? ' (deload)' : ''); }).join('  ·  ');
}
function pbwSchemeOpen(bi, ei) {
  var ex = pbwEx(bi, ei); if (!ex) return;
  var main = pbcIsMain(ex), L = pbwSchemes(), grps = main ? ['Main lift', 'Supporting lift'] : ['Supporting lift', 'Main lift'];
  var m = mtModal('▤ Set scheme · ' + escHtml(ex.name), '<div style="font-size:11.5px;color:var(--text3);margin-bottom:10px;">Fills sets, reps, load, tempo and rest in all ' + PB_STATE.weekData.length + ' weeks, from your rules. Your notes stay. Undo with ↶.</div>'
    + grps.map(function (g) {
      return '<div style="font-size:10px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#a5b4fc;margin:10px 0 5px;">' + g + '</div>' + L.filter(function (s) { return s.grp === g; }).map(function (s) {
        return '<button class="pbw-sc" data-id="' + s.id + '" style="display:block;width:100%;text-align:left;margin-bottom:5px;padding:8px 10px;background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.1);border-radius:7px;color:var(--text);cursor:pointer;"><div style="font-size:12.5px;font-weight:700;">' + escHtml(s.label) + ' <span style="font-weight:400;color:var(--text3);font-size:11px;">' + escHtml([s.tempo, 'rest ' + s.rest].filter(Boolean).join(' · ')) + '</span></div><div style="font-size:11px;color:var(--text2);font-family:\'DM Mono\',monospace;margin-top:3px;">' + escHtml(pbwSchemeText(s)) + '</div></button>';
      }).join('');
    }).join(''), 640);
  m.id = 'pbw-scheme';
  m.querySelectorAll('.pbw-sc').forEach(function (b) { b.onclick = function () { m.remove(); pbwSchemeApply(bi, ei, b.getAttribute('data-id')); }; });
}
function pbwSchemeApply(bi, ei, id) {
  var ex = pbwEx(bi, ei), sc = pbwSchemes().find(function (s) { return s.id === id; }); if (!ex || !sc) return;
  var W = pbwSchemeWeeks(sc), T = pbwTwins(PB_ACTIVE_DAY.dayIdx, bi, ex);
  var linked = typeof rz6Linked === 'function' && rz6Linked(ex.name), auto = /^(≈\d|Work up to a heavy|Sets 1–3:)/;
  T.forEach(function (t) {
    var w = W[t.wi], e = t.ex, note = w.note || '';
    e.sets = String(w.s); e.reps = String(w.r); e.tempo = sc.tempo || ''; e.rest = sc.rest; delete e.method; delete e.setLoads; delete e.calcWeight;
    if (w.p) { if (linked) e.load = w.p + '%'; else { var lo = mrLoad(e.name, w.p, note); e.load = lo.load; note = lo.notes; } } else e.load = w.load;
    if (w.steps) e.setLoads = w.steps.map(function (p) { return Math.round(p / w.p * 1000) / 1000; });
    if (!e.notes || auto.test(e.notes)) e.notes = note;
  });
  pbuRefresh();
  var miss = PB_STATE.weekData.length - T.length;
  showStatus('▤ ' + sc.label + ' on ' + ex.name + ' in ' + T.length + ' week' + (T.length === 1 ? '' : 's') + (miss ? ' — it isn\'t in the other ' + miss : ''));
}

// ── 3. 💾 Saved blocks ───────────────────────────────────────────────────────
function pbwBlocks() { try { var a = JSON.parse(localStorage.getItem(PBW_BLOCKS_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
function pbwBlocksSave(a) { var ok = lsSave(PBW_BLOCKS_KEY, JSON.stringify(a), 'saved blocks'); if (ok && typeof syncToSupabase === 'function') setTimeout(syncToSupabase, 800); return ok; }
function pbwClean(b) {
  var c = JSON.parse(JSON.stringify(b));
  c.exercises = (c.exercises || []).filter(function (e) { return e && e.name; }).map(function (e) {
    if (e.swappedFrom) e.name = e.swappedFrom;
    ['uid', 'calcWeight', 'calcWeightSource', 'base1RM', 'swappedFrom', 'swapLoc', 'rtpSkip', 'rtpNote', 'arFrom'].forEach(function (k) { delete e[k]; });
    return e;
  });
  return c;
}
function pbwSaveBlock(bi) {
  var d = pbDayRef(), b = d && d.blocks[bi]; if (!b) return;
  var c = pbwClean(b); if (!c.exercises.length) { showStatus('⚠️ Add an exercise to this block first'); return; }
  var m = mtModal('💾 Save block', '<input id="pbw-bn" value="' + escHtml(b.label || '') + '" placeholder="Name — e.g. Arm care A" style="width:100%;box-sizing:border-box;background:var(--bg3);border:1px solid var(--border);border-radius:6px;padding:9px 10px;color:var(--text);font-size:13px;">'
    + '<div style="font-size:11.5px;color:var(--text3);margin:8px 0 14px;line-height:1.5;">' + escHtml(c.exercises.map(function (e) { return e.name; }).join(', ')) + '</div><div style="text-align:right;"><button id="pbw-bs" style="padding:8px 18px;background:#6366f1;border:none;border-radius:7px;color:#fff;font-size:12px;font-weight:700;cursor:pointer;">Save</button></div>', 440);
  m.id = 'pbw-save'; var inp = m.querySelector('#pbw-bn'); inp.focus(); inp.select();
  var go = function () {
    var n = inp.value.trim(); if (!n) { inp.focus(); return; }
    var all = pbwBlocks(), old = all.findIndex(function (x) { return x.name.toLowerCase() === n.toLowerCase(); });
    if (old >= 0 && !m._ok) { m._ok = true; m.querySelector('#pbw-bs').textContent = 'Replace "' + all[old].name + '"'; return; }
    if (old >= 0) all.splice(old, 1);
    c.label = n; all.unshift({ id: 'b' + Date.now().toString(36), name: n, at: isoDate(new Date()), block: c });
    if (pbwBlocksSave(all)) { m.remove(); showStatus('💾 Saved "' + n + '" — 📚 Saved blocks on any day'); }
  };
  inp.oninput = function () { m._ok = false; m.querySelector('#pbw-bs').textContent = 'Save'; };
  inp.onkeydown = function (e) { if (e.key === 'Enter') go(); }; m.querySelector('#pbw-bs').onclick = go;
}
function pbwBlocksOpen() {
  var old = document.getElementById('pbw-blocks'); if (old) old.remove();
  var all = pbwBlocks(), icon = { speed: '⚡', mobility: '🧘', esd: '❤️', prep: '🔥' };
  var m = mtModal('📚 Saved blocks', all.length ? '<label style="display:flex;gap:7px;align-items:center;font-size:12px;color:var(--text2);margin-bottom:10px;cursor:pointer;"><input type="checkbox" id="pbw-every"> Add it to this day in every week (deload weeks get about 40% fewer sets)</label>'
    + all.map(function (x) {
      return '<div style="display:flex;gap:8px;align-items:center;padding:8px 10px;margin-bottom:5px;border:1px solid rgba(255,255,255,0.1);border-radius:7px;background:rgba(255,255,255,0.03);"><div style="flex:1;min-width:0;"><div style="font-size:12.5px;font-weight:700;color:var(--text);">' + (icon[x.block.blockType] || '🏋️') + ' ' + escHtml(x.name) + '</div><div style="font-size:10.5px;color:var(--text3);line-height:1.45;">' + escHtml(x.block.exercises.map(function (e) { return e.name + (e.sets ? ' ' + e.sets + '×' + (e.reps || '') : ''); }).join(' · ')) + '</div></div>'
        + '<button data-add="' + escHtml(x.id) + '" style="padding:6px 12px;background:#6366f1;border:none;border-radius:6px;color:#fff;font-size:11.5px;font-weight:700;cursor:pointer;">Add</button><button data-del="' + escHtml(x.id) + '" title="Delete this saved block (programs that use it keep their copy)" style="background:none;border:none;color:var(--text3);font-size:12px;cursor:pointer;">🗑</button></div>';
    }).join('') : '<div style="font-size:12.5px;color:var(--text2);line-height:1.6;">No saved blocks yet. Press 💾 on any block to keep it here.</div>', 560);
  m.id = 'pbw-blocks';
  m.querySelectorAll('[data-add]').forEach(function (b) { b.onclick = function () { pbwInsert(b.getAttribute('data-add'), (m.querySelector('#pbw-every') || {}).checked); m.remove(); }; });
  m.querySelectorAll('[data-del]').forEach(function (b) { b.onclick = function () {
    if (!b._ok) { b._ok = true; b.textContent = 'Delete?'; b.style.color = '#f87171'; return; }
    pbwBlocksSave(pbwBlocks().filter(function (x) { return x.id !== b.getAttribute('data-del'); })); pbwBlocksOpen();
  }; });
}
function pbwInsert(id, every) {
  var x = pbwBlocks().find(function (b) { return b.id === id; }); if (!x || !PB_ACTIVE_DAY) return;
  var di = PB_ACTIVE_DAY.dayIdx, n = 0;
  PB_STATE.weekData.forEach(function (w, wi) {
    if (wi !== PB_ACTIVE_DAY.weekIdx && !every) return;
    var d = w.days[di], b = pbwClean(x.block); if (!d) return;
    if (every && mrIsDeload(w)) b.exercises.forEach(function (e) { var s = parseInt(e.sets, 10); if (s > 1) { e.sets = String(Math.max(1, Math.round(s * 0.6))); pbwFitSets(e); } });
    if (d.type === 'off') { d.type = b.blockType === 'speed' ? 'speed' : 'lift'; if (/^off/i.test(d.label || '')) d.label = b.label; }
    d.blocks = d.blocks || []; d.blocks.push(b); n++;
  });
  pbuRefresh(); showStatus('📚 Added "' + x.name + '" to ' + n + ' week' + (n === 1 ? '' : 's'));
}

// ── 4. ☑ Select rows ─────────────────────────────────────────────────────────
function pbwSelToggle() { PBW.selOn = !PBW.selOn; PBW.sel = {}; pbuRefresh(); pbwBar(); }
function pbwSelList() {
  return Object.keys(PBW.sel).map(function (k) { var p = k.split('-'), ex = pbwEx(+p[0], +p[1]); return ex && ex.name === PBW.sel[k] ? { bi: +p[0], ei: +p[1], ex: ex } : null; }).filter(Boolean);
}
function pbwTick(cb) { var k = cb.getAttribute('data-k'), p = k.split('-'), ex = pbwEx(+p[0], +p[1]); if (cb.checked && ex) PBW.sel[k] = ex.name; else delete PBW.sel[k]; pbwBar(); }
function pbwSelBlock(bi) {
  var d = pbDayRef(), ex = d.blocks[bi].exercises, on = ex.some(function (e, i) { return e.name && !PBW.sel[bi + '-' + i]; });
  ex.forEach(function (e, i) { if (on && e.name) PBW.sel[bi + '-' + i] = e.name; else delete PBW.sel[bi + '-' + i]; });
  document.querySelectorAll('.pbw-cb').forEach(function (c) { c.checked = !!PBW.sel[c.getAttribute('data-k')]; }); pbwBar();
}
function pbwBar() {
  var bar = document.getElementById('pbw-bar'), pane = document.getElementById('prog-tab-builder'), L = PBW.selOn && PB_ACTIVE_DAY && pane && pane.offsetParent ? pbwSelList() : [];
  if (!L.length) { if (bar) bar.remove(); return; }
  var lift = L.some(function (x) { return x.ex.type !== 'speed'; }), spd = L.some(function (x) { return x.ex.type === 'speed'; });
  if (!bar) {
    bar = document.createElement('div'); bar.id = 'pbw-bar'; document.body.appendChild(bar);
    var box = function (f, ph, w) { return '<input data-bf="' + f + '" placeholder="' + ph + '" autocomplete="off" style="width:' + w + 'px;background:var(--bg3,#1a1f2e);border:1px solid var(--border2,#334);border-radius:5px;padding:6px 4px;color:var(--text);font-size:11.5px;text-align:center;font-family:\'DM Mono\',monospace;">'; };
    bar.innerHTML = '<b id="pbw-n" style="font-size:12px;color:#c7d2fe;white-space:nowrap;"></b>' + box('sets', 'Sets ±', 56) + box('reps', 'Reps', 60) + box('load', 'Load', 66) + box('tempo', 'Tempo', 60) + box('distance', 'Dist', 56) + box('pct', '%', 50) + box('rest', 'Rest', 54)
      + '<label style="font-size:11.5px;color:var(--text2);white-space:nowrap;cursor:pointer;"><input type="checkbox" id="pbw-all"> every week</label><button onclick="pbwBulkApply()" style="padding:7px 16px;background:#6366f1;border:none;border-radius:6px;color:#fff;font-size:12px;font-weight:700;cursor:pointer;">Apply</button><button onclick="pbwSelToggle()" style="background:none;border:none;color:var(--text3);font-size:12px;cursor:pointer;">Done</button>';
    bar.onkeydown = function (e) { if (e.key === 'Enter') pbwBulkApply(); };
  }
  bar.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:' + (typeof PE_LIVE !== 'undefined' && PE_LIVE ? 100 : 16) + 'px;z-index:950;max-width:96vw;display:flex;flex-wrap:wrap;gap:7px;align-items:center;justify-content:center;padding:10px 14px;background:rgba(15,23,42,.98);border:1px solid rgba(99,102,241,.6);border-radius:10px;box-shadow:0 10px 30px rgba(0,0,0,.5);';
  bar.querySelector('#pbw-n').textContent = L.length + ' row' + (L.length === 1 ? '' : 's');
  ['load', 'tempo'].forEach(function (f) { bar.querySelector('[data-bf="' + f + '"]').style.display = lift ? '' : 'none'; });
  ['distance', 'pct'].forEach(function (f) { bar.querySelector('[data-bf="' + f + '"]').style.display = spd ? '' : 'none'; });
}
// Only the boxes that are filled change. Sets takes +1 / -1 as well as a number.
function pbwBulkApply() {
  var bar = document.getElementById('pbw-bar'), L = pbwSelList(); if (!bar || !L.length) return;
  var every = bar.querySelector('#pbw-all').checked, vals = {}, n = 0, di = PB_ACTIVE_DAY.dayIdx;
  bar.querySelectorAll('[data-bf]').forEach(function (i) { if (i.value.trim()) vals[i.getAttribute('data-bf')] = i.value.trim(); });
  if (!Object.keys(vals).length) { showStatus('Fill at least one box to change'); return; }
  L.forEach(function (x) {
    (every ? pbwTwins(di, x.bi, x.ex).map(function (t) { return t.ex; }) : [x.ex]).forEach(function (e) {
      Object.keys(vals).forEach(function (f) {
        var spd = e.type === 'speed'; if (spd ? /^(load|tempo)$/.test(f) : /^(distance|pct)$/.test(f)) return;
        var v = vals[f];
        if (f === 'sets' && /^[+\-]\d+$/.test(v)) { var s = parseInt(e.sets, 10); if (!(s > 0)) return; v = String(Math.max(1, s + parseInt(v, 10))); }
        pbwSet(e, f, pbwNorm(f, v, e));
      });
      n++;
    });
  });
  bar.querySelectorAll('[data-bf]').forEach(function (i) { i.value = ''; });
  pbuRefresh(); showStatus('☑ Changed ' + L.length + ' exercise' + (L.length === 1 ? '' : 's') + (every ? ' in every week (' + n + ' rows)' : ''));
}

// ── Wiring: buttons on the day editor ────────────────────────────────────────
function pbwDecorate(wi, di) {
  var ed = document.getElementById('pb-session-editor'), day = pbDayRef(); if (!ed || !day) return;
  if (PBW.selDay !== wi + '-' + di) { PBW.selDay = wi + '-' + di; PBW.sel = {}; }
  var bar = ed.querySelector('button[onclick="pbAddSession()"]'), b = 'padding:5px 10px;border-radius:6px;font-size:10px;font-weight:600;cursor:pointer;';
  if (bar) bar.insertAdjacentHTML('beforebegin', '<button onclick="pbwSelToggle()" title="Change sets, reps, load, tempo or rest on many rows at once" style="' + b + 'background:' + (PBW.selOn ? '#6366f1' : 'rgba(99,102,241,0.12)') + ';border:1px solid rgba(99,102,241,0.5);color:' + (PBW.selOn ? '#fff' : '#a5b4fc') + ';">☑ Select rows</button><button onclick="pbwBlocksOpen()" title="Drop in a block you saved" style="' + b + 'background:rgba(255,255,255,0.05);border:1px solid var(--border2);color:var(--text2);">📚 Saved blocks</button>');
  day.blocks.forEach(function (bk, bi) {
    var dup = ed.querySelector('button[onclick="pbDupBlock(' + bi + ')"]'); if (!dup) return;
    dup.insertAdjacentHTML('afterend', '<button onclick="pbwSaveBlock(' + bi + ')" title="Save this block to use on any day" style="font-size:9px;color:var(--text2);background:rgba(255,255,255,0.04);border:1px solid var(--border);border-radius:4px;padding:2px 8px;cursor:pointer;">💾 Save</button>' + (PBW.selOn ? '<button onclick="pbwSelBlock(' + bi + ')" style="font-size:9px;color:#a5b4fc;background:rgba(99,102,241,0.12);border:1px solid rgba(99,102,241,0.4);border-radius:4px;padding:2px 8px;cursor:pointer;">☑ All</button>' : ''));
  });
  if (PBW.selOn) ed.querySelectorAll('.pbw-row').forEach(function (row) {
    row.style.position = 'relative'; row.style.paddingLeft = '22px';
    var i = row.querySelector('[data-pb-ex]'); if (!i) return;
    var k = i.getAttribute('data-pb-ex'); row.insertAdjacentHTML('beforeend', '<input type="checkbox" class="pbw-cb" data-k="' + k + '"' + (PBW.sel[k] && PBW.sel[k] === i.value ? ' checked' : '') + ' onchange="pbwTick(this)" style="position:absolute;left:2px;top:6px;width:15px;height:15px;accent-color:#6366f1;cursor:pointer;">');
  });
  pbwBar();
}
(function () {
  var css = document.createElement('style'); css.id = 'pbw-css';
  // Narrow window (side panel open): notes drop to their own line instead of running off the edge
  css.textContent = '#pb-session-editor{container-type:inline-size;}'
    + '.pbw-f:focus,.pbw-notes:focus{outline:none;border-color:#818cf8!important;}'
    + '@container (max-width:860px){.pbw-lift{grid-template-columns:38px minmax(96px,1fr) 34px 50px 92px 46px 42px 58px!important;}'
    + '.pbw-speed{grid-template-columns:38px minmax(96px,1fr) 34px 38px 50px 54px 44px 58px!important;}'
    + '.pbw-row>.pbw-notes{grid-row:2;grid-column:2/-1;}.pbw-row>.pbw-nh{display:none;}}';
  document.head.appendChild(css);
})();
Hooks.on('pb:dayOpened', pbwDecorate, 'saved blocks + select rows');
Hooks.on('pb:dayGrid', function () { if (!PB_ACTIVE_DAY) pbwBar(); }, 'select rows · bar');
Hooks.on('nav:tab', function () { setTimeout(pbwBar, 50); }, 'select rows · bar');
