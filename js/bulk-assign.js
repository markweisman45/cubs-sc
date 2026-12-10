// ═══════════════════════════════════════════════════════════════════════════
// 📦 Bulk assign — one template per group, sent to many athletes at once
//   Roster board (Inbox) → 📦 Assign a block
//   • Athletes with no program are pre-checked; athletes whose block has ended
//     (or ends within 7 days) with nothing queued are listed unchecked
//   • Pick a template for each group that has someone checked
//     (Position players / Pitchers / Private clients) — 4- or 3-day filter
//   • Every athlete still gets his own copy, the same as 📤 Send:
//     1RM loads, equipment swaps for where he trains, RTP limits, his permanent link
//   • If his current block is still running, his Week 1 moves to the Monday after it
// Uses: mtEnsure / mtItems (method-library.js), prepareForAthlete (coach-loop.js),
//       ofStats / ofAthleteURL (offseason.js), phRecord (program-history.js)
// ═══════════════════════════════════════════════════════════════════════════
var BA = { sel: {}, tpl: { pos: '', pit: '', client: '' }, days: { pos: '4', pit: '4', client: '3' } };
var BA_GROUPS = [['pos', '⚾ Position players'], ['pit', '🎯 Pitchers'], ['client', '👤 Private clients']];

function baEsc(s) { return typeof escHtml === 'function' ? escHtml(String(s == null ? '' : s)) : String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function baGroup(name) {
  var p = PLAYERS[name] || {};
  if (typeof isClientPos === 'function' && isClientPos(p.pos)) return 'client';
  if (typeof isPitcherPos === 'function' && isPitcherPos(p.pos)) return 'pit';
  return 'pos';
}
function baNextMonday() { var d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + ((8 - d.getDay()) % 7 || 7)); return TC.localISO(d); }

// Who can get a block: never had one (checked), or block over / ending with nothing queued (unchecked)
function baCandidates() {
  var have = {}, out = [];
  (typeof PROGRAM_ROWS !== 'undefined' ? PROGRAM_ROWS : []).forEach(function (r) { have[r.athlete] = 1; });
  Object.keys(PLAYERS).forEach(function (n) {
    if (PLAYERS[n].inactive) return;
    if (!have[n]) { out.push({ name: n, group: baGroup(n), why: 'No program', check: true }); return; }
    var s = typeof ofStats === 'function' ? ofStats(n) : null;
    if (s && !s.queued && s.daysLeft <= 7) {
      var ended = s.daysLeft < 0;
      out.push({ name: n, group: baGroup(n), why: (ended ? 'Block ended ' : 'Block ends ') + ofFmt(s.span.end), check: false,
        after: ended ? null : ofNextMonday(s.span.end) });
    }
  });
  return out.sort(function (a, b) { return (b.check - a.check) || a.name.localeCompare(b.name); });
}

// Templates that fit a group, filtered by days per week
function baTemplates(group, days) {
  var items = typeof mtItems === 'function' ? mtItems() : [];
  var keys = {}; items.forEach(function (x) { keys[x.key] = 1; });
  return items.filter(function (x) {
    if (!x.pbState || !(x.pbState.weekData || []).length) return false;
    if (days !== 'all' && String(x.days) !== days) return false;
    if (group === 'client') return x.group === 'client';
    if (x.group === 'client') return false;
    if (group === 'pos') return x.variant !== 'pitcher';
    // Pitchers: pitcher versions, plus anything with no pitcher version of its own
    return x.variant === 'pitcher' || !keys[x.key + '-p'];
  });
}

function baOpen() {
  if (typeof mtEnsure !== 'function') { alert('Template library not loaded yet — try again in a few seconds.'); return; }
  mtEnsure(function () {
    BA.cands = baCandidates();
    BA.sel = {}; BA.cands.forEach(function (c) { if (c.check) BA.sel[c.name] = 1; });
    BA.start = baNextMonday();
    document.querySelectorAll('.ba-modal').forEach(function (m) { m.remove(); });
    var m = document.createElement('div'); m.className = 'ba-modal';
    m.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.85);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px;';
    m.innerHTML = '<div class="ba-box" style="background:#1a1f2e;border:1px solid rgba(255,255,255,0.1);border-radius:14px;padding:22px;width:640px;max-width:100%;max-height:92vh;overflow-y:auto;"></div>';
    document.body.appendChild(m);
    m.addEventListener('click', function (e) { if (e.target === m) m.remove(); });
    BA.modal = m;
    baRender();
  });
}

function baRender() {
  var box = BA.modal.querySelector('.ba-box');
  var lab = 'font-size:10px;color:#94a3b8;text-transform:uppercase;letter-spacing:.5px;';
  var inp = 'background:#0d1117;border:1px solid rgba(255,255,255,0.1);border-radius:6px;padding:7px 9px;color:#fff;font-size:12px;box-sizing:border-box;';
  var chosen = function (g) { return BA.cands.filter(function (c) { return c.group === g && BA.sel[c.name]; }); };
  var html = '<div style="display:flex;justify-content:space-between;align-items:flex-start;">'
    + '<div><div style="font-size:17px;font-weight:700;color:#fff;">📦 Assign a block</div>'
    + '<div style="font-size:12px;color:var(--text3);margin-top:2px;">One template per group. Every athlete still gets his own loads, equipment swaps and RTP limits, on his permanent link.</div></div>'
    + '<button data-x style="background:none;border:none;color:#94a3b8;font-size:20px;cursor:pointer;">✕</button></div>';

  if (!BA.cands.length) {
    BA.modal.querySelector('.ba-box').innerHTML = html + '<div style="color:var(--text3);font-size:13px;padding:24px 0;">Everyone has a program with the next block covered ✓</div>';
    BA.modal.querySelector('[data-x]').onclick = function () { BA.modal.remove(); };
    return;
  }

  BA_GROUPS.forEach(function (g) {
    var list = BA.cands.filter(function (c) { return c.group === g[0]; });
    if (!list.length) return;
    var on = chosen(g[0]);
    html += '<div style="margin-top:16px;padding:12px;border-radius:10px;background:rgba(255,255,255,0.025);border:1px solid rgba(255,255,255,0.07);">'
      + '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">'
      + '<div style="font-size:13px;font-weight:700;color:#fff;">' + g[1] + ' <span style="font-size:11px;color:var(--text3);font-weight:500;">' + on.length + ' of ' + list.length + '</span></div>'
      + '<div style="font-size:11px;"><a href="#" data-all="' + g[0] + '" style="color:#6BA3F8;">all</a> · <a href="#" data-none="' + g[0] + '" style="color:#6BA3F8;">none</a></div></div>'
      + '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:4px;">'
      + list.map(function (c) {
          return '<label style="display:flex;align-items:center;gap:7px;padding:5px 6px;border-radius:6px;cursor:pointer;font-size:12px;color:#fff;">'
            + '<input type="checkbox" data-ath="' + baEsc(c.name) + '"' + (BA.sel[c.name] ? ' checked' : '') + ' style="accent-color:#6366f1;">'
            + '<span style="flex:1;min-width:0;">' + baEsc(c.name) + '<div style="font-size:10px;color:' + (c.check ? 'var(--text3)' : '#f59e0b') + ';">' + baEsc(c.why) + (c.after ? ' → starts ' + ofFmt(c.after) : '') + '</div></span></label>';
        }).join('') + '</div>';
    if (on.length) {
      var tpls = baTemplates(g[0], BA.days[g[0]]);
      if (BA.tpl[g[0]] && !tpls.some(function (t) { return t.key === BA.tpl[g[0]]; })) BA.tpl[g[0]] = '';
      var cats = [], byCat = {};
      tpls.forEach(function (t) { if (!byCat[t.category]) { byCat[t.category] = []; cats.push(t.category); } byCat[t.category].push(t); });
      html += '<div style="display:flex;gap:8px;margin-top:10px;align-items:center;">'
        + '<select data-days="' + g[0] + '" style="' + inp + 'width:86px;">' + [['4', '4-day'], ['3', '3-day'], ['2', '2-day'], ['all', 'Any']].map(function (o) { return '<option value="' + o[0] + '"' + (BA.days[g[0]] === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>'
        + '<select data-tpl="' + g[0] + '" style="' + inp + 'flex:1;min-width:0;"><option value="">— Pick a template (' + tpls.length + ') —</option>'
        + cats.map(function (c) { return '<optgroup label="' + baEsc(c) + '">' + byCat[c].map(function (t) { return '<option value="' + baEsc(t.key) + '"' + (BA.tpl[g[0]] === t.key ? ' selected' : '') + '>' + baEsc(t.name) + ' · ' + t.weeks + ' wk · ' + t.days + 'd</option>'; }).join('') + '</optgroup>'; }).join('')
        + '</select></div>';
      var t = BA.tpl[g[0]] ? tpls.find(function (x) { return x.key === BA.tpl[g[0]]; }) : null;
      if (t) {
        var warns = (typeof pbCheckRules === 'function' ? pbCheckRules(t.pbState) : []).filter(function (x) { return x.level === 'warn'; });
        html += '<div style="font-size:11px;color:var(--text3);line-height:1.5;margin-top:6px;">' + baEsc(String(t.notes || '').slice(0, 220)) + (String(t.notes || '').length > 220 ? '…' : '') + '</div>'
          + (warns.length ? '<div style="font-size:11px;color:#fbbf24;margin-top:4px;">' + warns.slice(0, 2).map(function (w) { return '⚠ ' + baEsc(w.msg); }).join('<br>') + '</div>' : '');
        var no1rm = baNo1RM(t, on);
        if (no1rm.length) html += '<div style="font-size:11px;color:#fbbf24;margin-top:4px;">⚠ No 1RM yet — % loads show as %, then adjust from what he logs: ' + no1rm.map(baEsc).join(', ') + '</div>';
      }
    }
    html += '</div>';
  });

  html += '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:16px;">'
    + '<div><div style="' + lab + 'margin-bottom:4px;">Week 1 starts</div><input type="date" id="ba-start" value="' + BA.start + '" style="' + inp + 'width:100%;"></div>'
    + '<div><div style="' + lab + 'margin-bottom:4px;">Where they train</div><select id="ba-loc" style="' + inp + 'width:100%;">'
    + [['auto', '📍 Auto (home equipment if set)'], ['facility', '🏟 Facility — no swaps'], ['home', '🏠 Home gym'], ['hotel_gym', '🏨 Hotel gym'], ['hotel_room', '🧳 Hotel room']].map(function (o) { return '<option value="' + o[0] + '"' + ((BA.loc || 'auto') === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('')
    + '</select></div></div>'
    + '<div style="margin-top:10px;"><div style="' + lab + 'margin-bottom:4px;">Message on their page</div><input type="text" id="ba-note" value="' + baEsc(BA.note || '') + '" placeholder="e.g. Off-season block 1 — log every session, send me a video of your first top set" style="' + inp + 'width:100%;"></div>';

  var plan = baPlan();
  var ready = plan.groups.length && !plan.missing.length;
  html += '<div style="font-size:12px;color:' + (plan.missing.length ? '#fbbf24' : 'var(--text3)') + ';margin-top:14px;">'
    + (!plan.count ? 'Check at least one athlete.' : plan.missing.length ? 'Pick a template for: ' + plan.missing.join(', ') : plan.count + ' athlete' + (plan.count === 1 ? '' : 's') + ' · ' + plan.groups.length + ' template' + (plan.groups.length === 1 ? '' : 's')) + '</div>'
    + '<div style="display:flex;gap:8px;margin-top:12px;justify-content:flex-end;">'
    + '<button data-x style="padding:9px 16px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#94a3b8;font-size:12px;cursor:pointer;">Cancel</button>'
    + '<button id="ba-go" ' + (ready ? '' : 'disabled ') + 'style="padding:9px 20px;background:' + (ready ? '#6366f1' : 'rgba(99,102,241,0.3)') + ';border:none;border-radius:8px;color:#fff;font-size:13px;font-weight:700;cursor:' + (ready ? 'pointer' : 'default') + ';">📤 Send to ' + plan.count + '</button></div>';

  box.innerHTML = html;
  var keep = function () {
    var s = box.querySelector('#ba-start'), l = box.querySelector('#ba-loc'), n = box.querySelector('#ba-note');
    if (s) BA.start = s.value; if (l) BA.loc = l.value; if (n) BA.note = n.value;
  };
  box.querySelectorAll('[data-x]').forEach(function (b) { b.onclick = function () { BA.modal.remove(); }; });
  box.querySelectorAll('[data-ath]').forEach(function (cb) { cb.onchange = function () { keep(); if (cb.checked) BA.sel[cb.getAttribute('data-ath')] = 1; else delete BA.sel[cb.getAttribute('data-ath')]; baRender(); }; });
  box.querySelectorAll('[data-all],[data-none]').forEach(function (a) {
    a.onclick = function (e) {
      e.preventDefault(); keep();
      var g = a.getAttribute('data-all') || a.getAttribute('data-none'), on = a.hasAttribute('data-all');
      BA.cands.forEach(function (c) { if (c.group === g) { if (on) BA.sel[c.name] = 1; else delete BA.sel[c.name]; } });
      baRender();
    };
  });
  box.querySelectorAll('[data-days]').forEach(function (s) { s.onchange = function () { keep(); BA.days[s.getAttribute('data-days')] = s.value; baRender(); }; });
  box.querySelectorAll('[data-tpl]').forEach(function (s) { s.onchange = function () { keep(); BA.tpl[s.getAttribute('data-tpl')] = s.value; baRender(); }; });
  var go = box.querySelector('#ba-go'); if (go) go.onclick = function () { keep(); baSend(); };
}

// Athletes whose % lifts in this template can't be turned into lbs (no tested or estimated 1RM)
function baNo1RM(t, athletes) {
  var key = t.key + '|' + athletes.map(function (a) { return a.name; }).join(',');
  BA.rmCache = BA.rmCache || {};
  if (BA.rmCache[key]) return BA.rmCache[key];
  var out = [];
  athletes.forEach(function (a) {
    try {
      var st = prepareForAthlete(t.pbState, a.name, { location: 'facility' }).st, pct = 0, lbs = 0;
      st.weekData.forEach(function (w) { (w.days || []).forEach(function (d) { (d.blocks || []).forEach(function (b) { (b.exercises || []).forEach(function (e) {
        if (e && /%/.test(String(e.load || ''))) { pct++; if (e.calcWeight) lbs++; }
      }); }); }); });
      if (pct && lbs < pct / 2) out.push(a.name);
    } catch (e) {}
  });
  return (BA.rmCache[key] = out);
}

function baPlan() {
  var groups = [], missing = [], count = 0;
  BA_GROUPS.forEach(function (g) {
    var ath = BA.cands.filter(function (c) { return c.group === g[0] && BA.sel[c.name]; });
    if (!ath.length) return;
    count += ath.length;
    if (!BA.tpl[g[0]]) { missing.push(g[1].replace(/^\S+\s/, '')); return; }
    groups.push({ group: g[0], label: g[1], key: BA.tpl[g[0]], athletes: ath });
  });
  return { groups: groups, missing: missing, count: count };
}

async function baSend() {
  var plan = baPlan(); if (!plan.groups.length || plan.missing.length) return;
  var startDate = BA.start, loc = BA.loc || 'auto', note = (BA.note || '').trim();
  if (!startDate) { alert('Pick a Week 1 start date'); return; }
  var go = BA.modal.querySelector('#ba-go'); if (go) { go.disabled = true; go.textContent = 'Sending…'; }
  var db = getSupaClient();
  if (!db) { alert('Not connected to the cloud — sign in and try again.'); if (go) { go.disabled = false; go.textContent = '📤 Send'; } return; }
  var nextId = Date.now();
  SAVED_PROGRAMS.forEach(function (p) { var n = Number(p.id); if (n >= nextId) nextId = n + 1; });
  var items = mtItems(), results = [];

  for (var gi = 0; gi < plan.groups.length; gi++) {
    var g = plan.groups[gi];
    var t = items.find(function (x) { return x.key === g.key; });
    if (!t) { g.athletes.forEach(function (a) { results.push({ athlete: a.name, err: 'Template not found' }); }); continue; }
    var st = JSON.parse(JSON.stringify(t.pbState));
    st.athlete = '(Sandbox)'; st.weeks = st.weekData.length; st.activeWeek = 0; delete st._savedProgId;
    if (typeof mtEnsureExercises === 'function' && typeof mtNamesIn === 'function') mtEnsureExercises(mtNamesIn(st));
    if (typeof TC !== 'undefined' && TC.ensureUids) TC.ensureUids(st);
    // One saved program per group — the source every athlete's copy points back to
    var name = t.name.replace(/^\S+\s/, '') + ' — ' + g.label.replace(/^\S+\s/, '');
    var prog = { id: nextId++, name: name, notes: (st.phase || '') + ' · ' + st.weeks + ' weeks · bulk assigned', athlete: '(Sandbox)',
      meso: st.phase, macro: st.phase, scope: 'meso', scopeLabel: 'Mesocycle', mesoLabel: name, html: '', content: '',
      created: new Date().toISOString(), isTemplate: false, bulkFrom: t.key, pbState: st, pushes: [] };
    SAVED_PROGRAMS.unshift(prog);

    for (var ai = 0; ai < g.athletes.length; ai++) {
      var a = g.athletes[ai], player = a.name;
      var sd = a.after && a.after > startDate ? a.after : startDate;
      var id = String(nextId++), err = null, now = new Date().toISOString(), athState = null;
      try {
        athState = prepareForAthlete(st, player, { location: loc, startDate: sd }).st;
        ['profile', 'speedSummary', 'messages', 'lastChange', 'remaps', 'structVer'].forEach(function (k) { delete athState[k]; });
        athState.athlete = player; athState.startDate = sd; athState.pushNote = note; athState.sourceProgramId = String(prog.id);
        if (typeof TC !== 'undefined' && TC.ensureUids) TC.ensureUids(athState);
        var row = { id: id, athlete: player, name: name, type: st.phase || '', phase: st.phase || '', notes: note, content: '',
          pb_state: JSON.stringify(athState), updated_at: now, created_at: now };
        var r = await db.from('athlete_programs').upsert(row, { onConflict: 'id' });
        if (r.error) throw r.error;
        if (typeof phRecord === 'function') { try { await phRecord(db, id, athState, 'push', ['Sent "' + name + '" (bulk) · Week 1 starts ' + sd], note, player); } catch (e) { console.warn('[history]', e); } }
      } catch (e) { err = e.message || String(e); }
      results.push({ athlete: player, id: id, start: sd, program: name, err: err });
      if (!err) {
        prog.pushes.unshift({ athlete: player, id: id, startDate: sd, note: note, at: now });
        var copy = JSON.parse(JSON.stringify(prog)); delete copy.pushes;
        copy.id = Number(id); copy.athlete = player; copy.assignedTo = player; copy.assignedDate = sd;
        copy.note = note; copy.isAssigned = true; copy.pbState = athState; copy.sourceProgramId = String(prog.id);
        SAVED_PROGRAMS.push(copy);
      }
    }
  }
  persistPrograms();
  if (typeof syncToSupabase === 'function') setTimeout(syncToSupabase, 800);
  if (typeof renderBriefPrograms === 'function') renderBriefPrograms();
  if (typeof loadProgramRows === 'function') loadProgramRows();
  if (typeof llLoad === 'function') { try { llLoad(); } catch (e) {} }
  baResults(results);
}

function baMsg(r) {
  var first = r.athlete.split(' ')[0], url = typeof ofAthleteURL === 'function' ? ofAthleteURL(r.athlete) : PUSH_BASE_URL + encodeURIComponent(r.id);
  return 'Hey ' + first + ' — your new program is ready (Week 1 starts ' + ofFmt(r.start) + '). This is your training link for the whole off-season — every new block shows up here. Tap to open, then "Add to Home Screen":\n' + url;
}

function baResults(results) {
  var ok = results.filter(function (r) { return !r.err; }), bad = results.filter(function (r) { return r.err; });
  var box = BA.modal.querySelector('.ba-box');
  var b = 'padding:6px 10px;border-radius:6px;font-size:11px;font-weight:700;cursor:pointer;text-decoration:none;';
  box.innerHTML = '<div style="font-size:17px;font-weight:700;color:#fff;">' + (bad.length ? '⚠️ Sent ' + ok.length + ', ' + bad.length + ' failed' : '✅ Sent to ' + ok.length) + '</div>'
    + '<div style="font-size:12px;color:var(--text3);margin:4px 0 12px;">Text each athlete his link — 📲 for one, or copy all the messages at once.</div>'
    + (ok.length ? '<button id="ba-copyall" style="' + b + 'background:#6366f1;border:none;color:#fff;margin-bottom:10px;">📋 Copy all ' + ok.length + ' messages</button>' : '')
    + results.map(function (r) {
        return '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 10px;border-radius:8px;background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.07);margin-bottom:6px;">'
          + '<div style="min-width:0;"><div style="font-size:13px;color:#fff;font-weight:600;">' + baEsc(r.athlete) + '</div>'
          + '<div style="font-size:10px;color:' + (r.err ? '#f87171' : 'var(--text3)') + ';">' + (r.err ? baEsc(r.err) : baEsc(r.program) + ' · Week 1 ' + ofFmt(r.start)) + '</div></div>'
          + (r.err ? '' : '<div style="display:flex;gap:6px;flex-shrink:0;">'
            + (typeof llShare === 'function' ? '<button data-share="' + r.id + '" style="' + b + 'background:#22c55e;border:none;color:#000;">📲</button>' : '')
            + '<a href="sms:&body=' + encodeURIComponent(baMsg(r)) + '" style="' + b + 'background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);color:#cbd5e1;">Text</a></div>')
          + '</div>';
      }).join('')
    + '<div style="display:flex;justify-content:flex-end;margin-top:12px;"><button data-x style="padding:9px 18px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#cbd5e1;font-size:12px;cursor:pointer;">Done</button></div>';
  box.querySelectorAll('[data-share]').forEach(function (x) { x.onclick = function () { llShare(x.getAttribute('data-share')); }; });
  var ca = box.querySelector('#ba-copyall');
  if (ca) ca.onclick = function () {
    var txt = ok.map(function (r) { return r.athlete + '\n' + baMsg(r); }).join('\n\n');
    (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(function () { ca.textContent = '✓ Copied'; }).catch(function () { window.prompt('Copy these:', txt); });
  };
  box.querySelector('[data-x]').onclick = function () { BA.modal.remove(); if (typeof renderInbox === 'function') renderInbox(); };
  if (typeof showStatus === 'function') showStatus('📦 Sent ' + ok.length + ' program' + (ok.length === 1 ? '' : 's') + (bad.length ? ' · ' + bad.length + ' failed' : ''));
}
