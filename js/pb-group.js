// ═══════════════════════════════════════════════════════════════════════════
// Program Builder — 👥 Compare athletes (pbg…)
// One base program, several athletes side by side: each column is what THAT athlete would get — his
// rules and equipment swaps, his pounds, RTP limits — built by the same prepareForAthlete() as Send.
// Click a cell to give one athlete something different (exercise, sets, reps, load), this week or
// every week. Those changes live in PB_STATE.pbgOv and are applied to his copy on Send
// ('send:prepare', after his athlete rules). They are always stripped from what an athlete receives.
// PB_STATE.pbgOv = { athlete: { exerciseUid: { name?, sets?, reps?, load? } } }
// Loaded after js/athlete-rules.js and js/pb-write.js.
// ═══════════════════════════════════════════════════════════════════════════
var PBG = { who: null, wi: 0, modal: null, cache: {}, edit: null, sendTo: null };
var PBG_FIELDS = ['name', 'sets', 'reps', 'load'];

function pbgEach(st, fn) { (st.weekData || []).forEach(function (w, wi) { (w.days || []).forEach(function (d, di) { (d.blocks || []).forEach(function (b, bi) { if (b.blockType !== 'session-header') (b.exercises || []).forEach(function (e, ei) { if (e && e.name) fn(e, wi, di, bi, ei, b, d); }); }); }); }); }
function pbgIndex(st) { var o = {}; pbgEach(st, function (e) { if (e.uid) o[e.uid] = e; }); return o; }

// His one-off changes → his copy
Hooks.transform('send:prepare', function (pre, player) {
  var st = pre.st; if (!st || !st.pbgOv) return pre;
  st = JSON.parse(JSON.stringify(st));
  var ov = st.pbgOv[player] || {}, names = {}; delete st.pbgOv;
  pbgEach(st, function (e) {
    var o = ov[e.uid]; if (!o) return; names[o.name || e.name] = 1;
    if (o.name && o.name !== e.name) { e.name = o.name; e.cat = (pbcDb(o.name) || {}).cat || e.cat; delete e.liftKey; delete e.base1RM; delete e.calcWeight; delete e.arFrom; }
    if (o.sets) { e.sets = o.sets; } if (o.reps) e.reps = o.reps; if (o.sets) pbwFitSets(e); if (o.load) { e.load = o.load; delete e.calcWeight; }
  });
  var n = Object.keys(names);
  return { st: st, notes: (pre.notes || []).concat(n.length ? ['✎ His own changes: ' + n.join(', ')] : []) };
}, 'compare athletes · one-off changes');

function pbgRoster() { return Object.keys(PLAYERS).filter(function (n) { return !PLAYERS[n].inactive; }).sort(); }
function pbgOpen() {
  if (!PB_STATE.weekData || !PB_STATE.weekData.length) { showStatus('⚠️ Build or load a program first'); return; }
  if (typeof PE_LIVE !== 'undefined' && PE_LIVE) { showStatus('⚠️ You are editing one athlete\'s live program — close it to compare athletes'); return; }
  TC.ensureUids(PB_STATE);
  var who = {}, sp = SAVED_PROGRAMS.find(function (p) { return String(p.id) === String(PB_STATE._savedProgId); });
  Object.keys(PB_STATE.pbgOv || {}).concat((sp && sp.pushes || []).map(function (x) { return x.athlete; }), PB_STATE.athlete).forEach(function (n) { if (PLAYERS[n]) who[n] = 1; });
  if (!PBG.who || !PBG.who.length) PBG.who = Object.keys(who);
  PBG.wi = PB_STATE.activeWeek || 0; PBG.cache = {}; PBG.edit = null;
  if (PBG.modal) PBG.modal.remove();
  var m = document.createElement('div'); m.id = 'pbg-modal'; PBG.modal = m;
  m.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.8);z-index:9990;display:flex;align-items:center;justify-content:center;padding:14px;';
  m.innerHTML = '<div id="pbg-box" style="background:var(--bg2,#13161d);border:1px solid var(--border2);border-radius:12px;width:min(1300px,97vw);height:92vh;display:flex;flex-direction:column;"></div>';
  document.body.appendChild(m); m.addEventListener('click', function (e) { if (e.target === m) pbgClose(); });
  pbgRender();
}
function pbgClose() { if (PBG.modal) PBG.modal.remove(); PBG.modal = null; PBG.edit = null; pbuRefresh(); }
function pbgPrep(n) {
  if (!PBG.cache[n]) { var r = prepareForAthlete(PB_STATE, n, { startDate: pbcStart().iso }); PBG.cache[n] = { ix: pbgIndex(r.st), st: r.st, notes: r.notes }; }
  return PBG.cache[n];
}
function pbgToggle(n) { var i = PBG.who.indexOf(n); if (i >= 0) PBG.who.splice(i, 1); else PBG.who.push(n); PBG.edit = null; pbgRender(); }
function pbgWeek(wi) { PBG.wi = wi; PBG.edit = null; pbgRender(); }
// Pounds for a lift: "315 lbs", or the work-up "255 → 340 lbs"
function pbgLbs(e) {
  if (!e.calcWeight) return '';
  var suf = TC.loadSuffix(e) || ' lbs';
  return (e.setLoads ? TC.setLbs(e, e.calcWeight, 0) + ' → ' : '') + e.calcWeight + suf;
}
function pbgCell(n, base) {
  var e = pbgPrep(n).ix[base.uid]; if (!e) return { html: '—' };
  var ov = ((PB_STATE.pbgOv || {})[n] || {})[base.uid], swap = e.name !== base.name, spd = e.type === 'speed';
  var rx = [e.sets && e.reps ? e.sets + '×' + e.reps : e.sets || e.reps, spd ? e.distance : ''].filter(Boolean).join(' · '), brx = [base.sets && base.reps ? base.sets + '×' + base.reps : base.sets || base.reps, spd ? base.distance : ''].filter(Boolean).join(' · ');
  var lbs = spd ? '' : pbgLbs(e), pct = /%/.test(e.load || '') && TC.pctOf(e) !== null && !/%\s*of/i.test(e.load), miss = !spd && pct && !lbs;
  var load = spd ? (e.pct || '') : lbs || e.load || '';
  return { miss: miss, html: (e.rtpSkip ? '<div style="color:#f87171;font-weight:700;">On hold</div>' : '')
    + (swap ? '<div style="color:#c4b5fd;font-weight:700;">' + escHtml(e.name) + '</div>' : '')
    + '<div style="font-family:\'DM Mono\',monospace;"><span style="color:' + (rx !== brx ? '#93c5fd' : 'var(--text3)') + ';">' + escHtml(rx) + '</span> <b style="color:' + (miss ? '#fbbf24' : 'var(--text)') + ';">' + escHtml(load) + (miss ? ' · no max' : '') + '</b></div>'
    + (e.rtpNote ? '<div style="color:#fca5a5;font-size:10px;">' + escHtml(e.rtpNote) + '</div>' : '') + (ov ? '<div style="color:#93c5fd;font-size:10px;">✎ his own</div>' : '') };
}
function pbgRender() {
  var box = document.getElementById('pbg-box'); if (!box) return;
  var sc = box.querySelector('#pbg-scroll'), top = sc ? sc.scrollTop : 0, left = sc ? sc.scrollLeft : 0;
  var W = PB_STATE.weekData, wk = W[PBG.wi], who = PBG.who, chip = 'padding:4px 10px;border-radius:13px;font-size:11.5px;cursor:pointer;border:1px solid ';
  var miss = {}, swaps = {}, body = '';
  who.forEach(function (n) { miss[n] = {}; swaps[n] = {}; });
  wk.days.forEach(function (d) {
    var rows = '', lbl = pbPairLabels(d);
    (d.blocks || []).forEach(function (b, bi) { if (b.blockType === 'session-header') return; (b.exercises || []).forEach(function (e, ei) {
      if (!e || !e.name) return;
      rows += '<tr><td style="padding:6px 8px;position:sticky;left:0;background:var(--bg2,#13161d);border-top:1px solid var(--border);min-width:170px;max-width:230px;"><span style="color:#a5b4fc;font-family:\'DM Mono\',monospace;font-size:10px;">' + escHtml(lbl[bi + '-' + ei] || '') + '</span> <b style="font-weight:600;color:' + (e.type === 'speed' ? '#fbbf24' : 'var(--text)') + ';">' + escHtml(e.name) + '</b><div style="color:var(--text3);font-family:\'DM Mono\',monospace;font-size:10.5px;">' + escHtml([e.sets && e.reps ? e.sets + '×' + e.reps : '', e.type === 'speed' ? [e.distance, e.pct].filter(Boolean).join(' ') : e.load].filter(Boolean).join(' · ')) + '</div></td>'
        + who.map(function (n) {
          var c = pbgCell(n, e), on = PBG.edit && PBG.edit.n === n && PBG.edit.uid === e.uid, p = pbgPrep(n).ix[e.uid]; if (c.miss) miss[n][p.name] = 1; if (p && p.name !== e.name) swaps[n][p.name] = 1;
          return '<td data-n="' + escHtml(n) + '" data-u="' + escHtml(e.uid) + '" title="Click to change it for ' + escHtml(n) + ' only" style="padding:6px 8px;border-top:1px solid var(--border);border-left:1px solid var(--border);cursor:pointer;vertical-align:top;min-width:135px;' + (on ? 'outline:2px solid #818cf8;outline-offset:-2px;' : '') + '">' + c.html + '</td>';
        }).join('') + '</tr>';
    }); });
    if (rows) body += '<tr><td colspan="' + (who.length + 1) + '" style="padding:12px 8px 4px;font-weight:800;color:#86efac;font-size:12px;">' + escHtml(d.day + ' · ' + d.label) + '</td></tr>' + rows;
  });
  var head = '<tr><th style="padding:8px;text-align:left;position:sticky;left:0;top:0;z-index:3;background:var(--bg2,#13161d);color:var(--text3);font-size:11px;">Base program</th>' + who.map(function (n) {
    var m = Object.keys(miss[n]).length, s = Object.keys(swaps[n]).length;
    return '<th title="' + escHtml(pbgPrep(n).notes.join('\n')) + '" style="padding:8px;text-align:left;position:sticky;top:0;z-index:2;background:var(--bg2,#13161d);border-left:1px solid var(--border);"><div style="color:var(--text);font-size:12.5px;">' + escHtml(n) + '</div><div style="font-size:10px;font-weight:600;"><span style="color:#c4b5fd;">' + s + ' swap' + (s === 1 ? '' : 's') + '</span>' + (m ? ' · <span style="color:#fbbf24;">' + m + ' without a max</span>' : '') + '</div></th>';
  }).join('') + '</tr>';
  box.innerHTML = '<div style="padding:13px 16px;border-bottom:1px solid var(--border);"><div style="display:flex;justify-content:space-between;gap:10px;align-items:center;"><div><b style="font-size:15px;color:var(--text);">👥 Compare athletes</b> <span style="font-size:11.5px;color:var(--text3);">What each one would get. Click a cell to change it for him only. Nothing is sent from here.</span></div><button onclick="pbgClose()" style="background:none;border:none;color:var(--text3);font-size:18px;cursor:pointer;">✕</button></div>'
    + '<div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:9px;max-height:92px;overflow-y:auto;">' + pbgRoster().map(function (n) { var on = who.indexOf(n) >= 0; return '<span class="pbg-ath" onclick="pbgToggle(\'' + jsq(n) + '\')" style="' + chip + (on ? '#818cf8;background:rgba(99,102,241,.25);color:#fff;' : 'var(--border);color:var(--text3);') + '">' + escHtml(n) + '</span>'; }).join('') + '</div>'
    + '<div style="display:flex;gap:5px;margin-top:9px;">' + W.map(function (w, i) { return '<button onclick="pbgWeek(' + i + ')" style="padding:5px 12px;border-radius:6px;font-size:11.5px;font-weight:700;cursor:pointer;border:1px solid #818cf8;background:' + (i === PBG.wi ? '#818cf8;color:#0b1020' : 'transparent;color:#a5b4fc') + ';">Week ' + (i + 1) + (mrIsDeload(w) ? ' 🔄' : '') + '</button>'; }).join('') + '</div></div>'
    + '<div id="pbg-scroll" style="flex:1;overflow:auto;padding:0 8px;">' + (who.length ? '<table style="border-collapse:separate;border-spacing:0;font-size:11.5px;width:100%;">' + head + body + '</table>' : '<div style="padding:40px;text-align:center;color:var(--text3);font-size:13px;">Pick athletes above.</div>') + '</div>'
    + '<div id="pbg-foot" style="padding:11px 16px;border-top:1px solid var(--border);">' + (PBG.edit ? pbgEditHTML() : '<div style="display:flex;justify-content:flex-end;gap:8px;"><button onclick="pbgClose()" style="padding:8px 14px;background:none;border:1px solid var(--border2);border-radius:7px;color:var(--text2);font-size:12px;cursor:pointer;">Back to the builder</button>' + (who.length ? '<button onclick="pbgSend()" title="Opens the Send window with these athletes checked — you confirm there" style="padding:8px 16px;background:#6366f1;border:none;border-radius:7px;color:#fff;font-size:12px;font-weight:700;cursor:pointer;">Open Send for ' + who.length + ' →</button>' : '') + '</div>') + '</div>';
  box.querySelectorAll('td[data-u]').forEach(function (t) { t.onclick = function () { PBG.edit = { n: t.getAttribute('data-n'), uid: t.getAttribute('data-u') }; pbgRender(); var f = box.querySelector('#pbg-foot input'); if (f) f.focus(); }; });
  sc = box.querySelector('#pbg-scroll'); sc.scrollTop = top; sc.scrollLeft = left;
}
function pbgEditHTML() {
  var E = PBG.edit, e = pbgPrep(E.n).ix[E.uid]; if (!e) return '';
  var inp = function (f, w, v, ph) { return '<input id="pbg-' + f + '"' + (f === 'name' ? ' list="pbg-ex"' : '') + ' value="' + escHtml(v || '') + '" placeholder="' + ph + '" style="width:' + w + 'px;background:var(--bg3);border:1px solid var(--border2);border-radius:6px;padding:7px 8px;color:var(--text);font-size:12px;">'; };
  var has = ((PB_STATE.pbgOv || {})[E.n] || {})[E.uid];
  return '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;font-size:12px;color:var(--text2);"><b style="color:#c7d2fe;">' + escHtml(E.n) + ' only</b>' + inp('name', 220, e.name, 'Exercise') + inp('sets', 52, e.sets, 'Sets') + inp('reps', 66, e.reps, 'Reps') + (e.type === 'speed' ? '' : inp('load', 80, e.load, 'Load'))
    + '<label style="cursor:pointer;"><input type="checkbox" id="pbg-every" checked> every week</label><span style="margin-left:auto;display:inline-flex;gap:8px;">' + (has ? '<button onclick="pbgSave(true)" style="padding:7px 12px;background:none;border:1px solid var(--border2);border-radius:7px;color:var(--text2);font-size:12px;cursor:pointer;">Back to the base</button>' : '')
    + '<button onclick="PBG.edit=null;pbgRender();" style="padding:7px 12px;background:none;border:none;color:var(--text3);font-size:12px;cursor:pointer;">Cancel</button><button onclick="pbgSave()" style="padding:7px 16px;background:#6366f1;border:none;border-radius:7px;color:#fff;font-size:12px;font-weight:700;cursor:pointer;">Save for him</button></span>'
    + '<datalist id="pbg-ex">' + EXERCISE_DB.map(function (x) { return x && x.name ? '<option value="' + escHtml(x.name) + '">' : ''; }).join('') + '</datalist></div>';
}
// Every uid the change covers: this row, or the same exercise on that day in every week
function pbgTargets(uid, every) {
  var at = null; pbgEach(PB_STATE, function (e, wi, di, bi) { if (e.uid === uid) at = { e: e, di: di, bi: bi }; });
  if (!at) return []; return every ? pbwTwins(at.di, at.bi, at.e).map(function (t) { return t.ex.uid; }) : [uid];
}
function pbgSave(clear) {
  var E = PBG.edit, every = (document.getElementById('pbg-every') || {}).checked, cur = pbgPrep(E.n).ix[E.uid], o = {};
  if (!clear) {
    PBG_FIELDS.forEach(function (f) { var el = document.getElementById('pbg-' + f); if (!el) return; var v = el.value.trim(); if (f === 'load') v = pbwNorm('load', v, cur); if (v && v !== String(cur[f] || '')) o[f] = v; });
    if (!Object.keys(o).length) { PBG.edit = null; pbgRender(); return; }
  }
  var all = PB_STATE.pbgOv = PB_STATE.pbgOv || {}, mine = all[E.n] = all[E.n] || {};
  pbgTargets(E.uid, every).forEach(function (u) { if (clear) delete mine[u]; else mine[u] = Object.assign({}, mine[u], o); });
  if (!Object.keys(mine).length) delete all[E.n]; if (!Object.keys(all).length) delete PB_STATE.pbgOv;
  PBG.cache = {}; PBG.edit = null; pbRenderDayGrid(); pbgRender();
}
// The Send window opens with these athletes checked (Program Check / Loads may stop first — the picks wait 3 minutes)
function pbgSend() { PBG.sendTo = { list: PBG.who.slice(), t: Date.now() }; pbgClose(); pbAssignAndPush(); }
Hooks.on('pb:pushModal', function () {
  var s = PBG.sendTo; PBG.sendTo = null; if (!s || Date.now() - s.t > 180000) return; var want = s.list;
  document.querySelectorAll('.push-ath').forEach(function (cb) { cb.checked = want.indexOf(cb.value) >= 0; });
  var f = document.querySelector('.push-ath'); if (f) f.dispatchEvent(new Event('change'));
}, 'compare athletes · send');
