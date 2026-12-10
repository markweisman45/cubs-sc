// js/app/08-team-brief-pdf.js — part 8 of 21 of the dashboard core, split out of index.html
// Load order matters: index.html loads js/app/01 … 21 in order, where the inline script used to be.
// ══════════════════════════════════════════════
// TEAM SUMMARY
// ══════════════════════════════════════════════
// ── TEAM HEATMAP ──────────────────────────────────────────────────────────────
// ══════════════════════════════════════════════════════════════════════════════
// DAILY BRIEF
// ══════════════════════════════════════════════════════════════════════════════

// ── ASSIGN & PUSH ────────────────────────────────────────────────────────────
// One place to send a saved program to one or more athletes. Each athlete gets
// their own link (their own loads from their 1RMs, their own log). If a program
// was already sent to an athlete, pushing again updates THAT link in place —
// same URL, and everything they've logged is kept.
var PUSH_BASE_URL = 'https://markweisman45.github.io/cubs-sc/program.html?id=';

// Fill in video links + actual lbs (from %1RM) for one athlete
function pbComputeLoadsForAthlete(pbState, player) {
  var st = JSON.parse(JSON.stringify(pbState));
  (st.weekData || []).forEach(function(wk) {
    (wk.days || []).forEach(function(day) {
      (day.blocks || []).forEach(function(block) {
        (block.exercises || []).forEach(function(ex) {
          if (!ex || !ex.name) return;
          delete ex.calcWeight; delete ex.calcWeightSource;
          var dbEx = EXERCISE_DB.find(function(e){ return e && e.name && e.name.toLowerCase() === ex.name.toLowerCase(); });
          if (dbEx && dbEx.video) ex.video = dbEx.video;
          // Tested 1RM for this lift, or estimated from its parent lift (js/load-ratios.js)
          var r = applyRatioLoad(ex, player);
          if (r && r.source === 'tested' && dbEx && dbEx.liftKey) ex.liftKey = dbEx.liftKey;
        });
      });
    });
  });
  return st;
}

function showPushProgramModal(progId) {
  var r = showPushProgramModalCore(progId);
  Hooks.emit('pb:pushModal', progId);
  return r;
}
function showPushProgramModalCore(progId) {
  var prog = SAVED_PROGRAMS.find(function(p){ return String(p.id) === String(progId); });
  if (!prog) { alert('Program not found in My Programs'); return; }
  if (!prog.pbState || !prog.pbState.weekData || !prog.pbState.weekData.length) {
    // Old-style / template programs without week data can't be logged — keep the old share path
    if (typeof forceSyncProgram === 'function') { forceSyncProgram(prog.id); return; }
    alert('This program has no week-by-week data to send.'); return;
  }
  var pushes = prog.pushes || [];
  var pushedTo = {}; pushes.forEach(function(x){ pushedTo[x.athlete] = x; });
  var pre = prog.athlete && prog.athlete !== '(Sandbox)' && PLAYERS[prog.athlete] ? prog.athlete : null;
  var st = prog.pbState;
  // Default start: next Monday (or today if today is Monday)
  var d = new Date(); var add = (8 - d.getDay()) % 7; d.setDate(d.getDate() + add);
  var defStart = (pushes.length && pushes[0].startDate) || isoDate(d);

  var rows = Object.keys(PLAYERS).map(function(n) {
    var was = pushedTo[n];
    var checked = (n === pre) || !!was;
    return '<label style="display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:8px;cursor:pointer;background:rgba(255,255,255,0.02);">'
      + '<input type="checkbox" class="push-ath" value="' + escHtml(n) + '"' + (checked ? ' checked' : '') + ' style="width:16px;height:16px;accent-color:#6366f1;">'
      + '<span style="flex:1;font-size:13px;color:#fff;">' + escHtml(n) + ' <span style="color:var(--text3);font-size:11px;">' + escHtml(PLAYERS[n].pos || '') + '</span></span>'
      + (was ? '<span style="font-size:10px;color:#4ADE80;">● live — will update</span>' : '')
      + '</label><div class="push-prev" data-ath="' + escHtml(n) + '" style="display:none;margin:-2px 0 4px 36px;font-size:10px;line-height:1.5;color:var(--text3);"></div>';
  }).join('');

  var modal = document.createElement('div');
  modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.85);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px;';
  modal.innerHTML = '<div class="push-box" style="background:#1a1f2e;border:1px solid rgba(255,255,255,0.1);border-radius:14px;padding:22px;width:520px;max-width:100%;max-height:90vh;overflow-y:auto;">'
    + '<div style="font-size:17px;font-weight:700;color:#fff;">📤 Send to athletes</div>'
    + '<div style="font-size:12px;color:var(--text3);margin:4px 0 16px;">' + escHtml(prog.name) + ' · ' + st.weekData.length + ' weeks</div>'
    + (function(){ var w = (typeof pbCheckRules === 'function' ? pbCheckRules(st) : []).filter(function(x){ return x.level === 'warn'; });
        return w.length ? '<div style="margin-bottom:12px;padding:8px 10px;border-radius:8px;background:rgba(245,158,11,0.07);border:1px solid rgba(245,158,11,0.3);font-size:11px;color:#fbbf24;line-height:1.5;">' + w.slice(0, 4).map(function(x){ return '⚠ ' + escHtml(x.msg); }).join('<br>') + (w.length > 4 ? '<br>+' + (w.length - 4) + ' more' : '') + '</div>' : ''; })()
    + '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;"><div style="font-size:10px;color:#94a3b8;text-transform:uppercase;letter-spacing:.5px;">Athletes</div>'
    + '<div style="display:flex;gap:8px;align-items:center;"><select id="push-loc" title="Where he trains — weeks/days you set in Location &amp; travel keep their own setting" style="background:#0d1117;border:1px solid rgba(255,255,255,0.1);border-radius:6px;padding:3px 6px;color:#cbd5e1;font-size:11px;">'
    + '<option value="auto">📍 Auto (home equipment if set)</option><option value="facility">🏟 Facility — no swaps</option><option value="home">🏠 Home gym</option><option value="hotel_gym">🏨 Hotel gym</option><option value="hotel_room">🧳 Hotel room</option></select>'
    + '<button id="push-equip" style="background:none;border:none;color:#6BA3F8;font-size:11px;cursor:pointer;">🏠 Home equipment…</button></div></div>'
    + '<div style="display:flex;flex-direction:column;gap:4px;max-height:230px;overflow-y:auto;margin-bottom:14px;">' + rows + '</div>'
    + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">'
    + '<div><label style="font-size:10px;color:#94a3b8;text-transform:uppercase;letter-spacing:.5px;display:block;margin-bottom:4px;">Week 1 starts</label>'
    + '<input type="date" id="push-start-date" value="' + defStart + '" style="width:100%;background:#0d1117;border:1px solid rgba(255,255,255,0.1);border-radius:6px;padding:8px 10px;color:#fff;font-size:13px;box-sizing:border-box;"></div>'
    + '<div><label style="font-size:10px;color:#94a3b8;text-transform:uppercase;letter-spacing:.5px;display:block;margin-bottom:4px;">Message on their page</label>'
    + '<input type="text" id="push-note" value="' + escHtml((pushes[0] && pushes[0].note) || '') + '" placeholder="e.g. Offseason block 1 — send me videos of your cleans" style="width:100%;background:#0d1117;border:1px solid rgba(255,255,255,0.1);border-radius:6px;padding:8px 10px;color:#fff;font-size:13px;box-sizing:border-box;"></div>'
    + '</div>'
    + '<div style="font-size:11px;color:var(--text3);margin-top:10px;line-height:1.5;">Each athlete gets his own copy: % loads in lbs from his 1RM (then auto-adjusted from what he logs), exercises swapped for where he\'s training (📍 above), and RTP limits if he\'s in a rehab phase. Athletes already on this program keep the same link, logs and your replies.</div>'
    + '<div style="display:flex;gap:8px;margin-top:18px;justify-content:flex-end;">'
    + '<button id="push-cancel" style="padding:9px 16px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#94a3b8;font-size:12px;cursor:pointer;">Cancel</button>'
    + '<button id="push-confirm" style="padding:9px 20px;background:#6366f1;border:none;border-radius:8px;color:#fff;font-size:13px;font-weight:700;cursor:pointer;">📤 Send</button>'
    + '</div></div>';
  document.body.appendChild(modal);
  modal.querySelector('#push-cancel').onclick = function(){ modal.remove(); };
  modal.addEventListener('click', function(e){ if (e.target === modal) modal.remove(); });
  modal.querySelector('#push-equip').onclick = function(){ if (typeof openEquipmentModal === 'function') openEquipmentModal(); };
  // Per-athlete preview: home swaps, RTP limits, projected ACWR
  function preview() {
    var sd = modal.querySelector('#push-start-date').value;
    modal.querySelectorAll('.push-ath').forEach(function(cb) {
      var el = modal.querySelector('.push-prev[data-ath="' + cb.value.replace(/"/g, '\\"') + '"]');
      if (!el) return;
      if (!cb.checked || typeof prepareForAthlete !== 'function') { el.style.display = 'none'; return; }
      var prep = prepareForAthlete(prog.pbState, cb.value, { location: (modal.querySelector('#push-loc') || {}).value, startDate: sd });
      prep.st.startDate = sd;
      var proj = typeof projectACWR === 'function' ? projectACWR(cb.value, prep.st) : null;
      var lines = prep.notes.slice();
      var pv = pushedTo[cb.value], liveRow = pv && typeof PROGRAM_ROWS !== 'undefined' ? PROGRAM_ROWS.find(function(r){ return r.id === String(pv.id); }) : null;
      if (liveRow && liveRow.pb && liveRow.pb.liveEdited) lines.unshift('✏️ He has individual edits from ' + fmtDate(String(liveRow.pb.liveEdited.at).slice(0, 10)) + ' — sending replaces them with this program (his logs stay with each exercise)');
      if (proj && proj.v) lines.push((proj.v > 1.25 || proj.low < 0.75 ? '🔴' : proj.v > 1.15 || proj.low < 0.85 ? '🟡' : '🟢') + ' Projected ACWR ' + proj.low.toFixed(2) + '–' + proj.v.toFixed(2) + ' (peak week ' + (proj.week || '?') + ')' + (proj.v > 1.15 ? ' — peak above the green zone' : proj.low < 0.85 ? ' — dips below the green zone (expected while rebuilding)' : ''));
      el.innerHTML = lines.map(escHtml).join('<br>');
      el.style.display = lines.length ? 'block' : 'none';
    });
  }
  modal.querySelectorAll('.push-ath').forEach(function(cb){ cb.addEventListener('change', preview); });
  modal.querySelector('#push-start-date').addEventListener('change', preview);
  if (modal.querySelector('#push-loc')) modal.querySelector('#push-loc').addEventListener('change', preview);
  setTimeout(preview, 0);

  modal.querySelector('#push-confirm').onclick = async function() {
    var athletes = Array.prototype.map.call(modal.querySelectorAll('.push-ath:checked'), function(i){ return i.value; });
    var startDate = modal.querySelector('#push-start-date').value;
    var note = modal.querySelector('#push-note').value.trim();
    if (!athletes.length) { alert('Pick at least one athlete'); return; }
    var btn = modal.querySelector('#push-confirm');
    btn.disabled = true; btn.textContent = 'Sending…';
    var db = getSupaClient();
    var results = [];
    if (typeof TC !== 'undefined' && TC.ensureUids) TC.ensureUids(prog.pbState);   // stable ids so re-sends keep logs on the right exercise
    // New link ids: unique and never equal to any saved program's id
    var nextId = Date.now();
    SAVED_PROGRAMS.forEach(function(p){ var n = Number(p.id); if (n >= nextId) nextId = n + 1; });
    for (var i = 0; i < athletes.length; i++) {
      var player = athletes[i];
      var prev = pushedTo[player];
      var id = prev ? String(prev.id) : String(nextId++);
      var athState = typeof prepareForAthlete === 'function' ? prepareForAthlete(prog.pbState, player, { location: (modal.querySelector('#push-loc') || {}).value, startDate: startDate }).st : pbComputeLoadsForAthlete(prog.pbState, player);
      // Never carry another athlete's page data (profile, speed card, replies) into this send
      ['profile', 'speedSummary', 'messages', 'lastChange', 'remaps', 'structVer'].forEach(function(k){ delete athState[k]; });
      athState.athlete = player; athState.startDate = startDate; athState.pushNote = note;
      athState.sourceProgramId = String(prog.id);
      var now = new Date().toISOString();
      var row = { id: id, athlete: player, name: prog.name || '', type: prog.meso || '', phase: prog.meso || '',
                  notes: note, content: '', pb_state: JSON.stringify(athState), updated_at: now };
      if (!prev) row.created_at = now;
      var err = null;
      try {
        if (!db) throw new Error('Supabase not loaded');
        if (prev && typeof peWriteProgram === 'function') {
          // Same link: keep his replies, move his logs to match any changes, tell him what changed
          var w = await peWriteProgram(db, id, athState, { name: row.name, fields: { notes: note, type: row.type, phase: row.phase }, by: 'resend', insert: { athlete: player, content: '', created_at: now } });
          athState = w.st;
        } else {
          if (typeof TC !== 'undefined' && TC.ensureUids) { TC.ensureUids(athState); row.pb_state = JSON.stringify(athState); }
          if (prev) {
            var old = await db.from('athlete_programs').select('pb_state').eq('id', id).maybeSingle();
            var oldPb = old && old.data && old.data.pb_state ? (typeof old.data.pb_state === 'string' ? JSON.parse(old.data.pb_state) : old.data.pb_state) : null;
            if (oldPb && oldPb.messages) { athState.messages = oldPb.messages; row.pb_state = JSON.stringify(athState); }
          }
          var r = await db.from('athlete_programs').upsert(row, { onConflict: 'id' });
          if (r.error) throw r.error;
          if (typeof phRecord === 'function') { try { await phRecord(db, id, athState, 'push', ['Sent "' + (prog.name || 'program') + '" · Week 1 starts ' + startDate], note, player); } catch (e) { console.warn('[history]', e); } }
        }
      } catch(e) { err = e.message || String(e); }
      results.push({ athlete: player, id: id, url: PUSH_BASE_URL + encodeURIComponent(id), err: err, updated: !!prev });
      if (!err) {
        var rec = { athlete: player, id: id, startDate: startDate, note: note, at: now };
        prog.pushes = (prog.pushes || []).filter(function(x){ return x.athlete !== player; });
        prog.pushes.unshift(rec);
        // Keep one assigned copy per athlete in My Programs (update it instead of piling up copies)
        var copy = SAVED_PROGRAMS.find(function(p){ return String(p.id) === id && p.isAssigned; });
        if (!copy) { copy = JSON.parse(JSON.stringify(prog)); delete copy.pushes; copy.id = Number(id); SAVED_PROGRAMS.push(copy); }
        copy.name = prog.name; copy.athlete = player; copy.assignedTo = player; copy.assignedDate = startDate;
        copy.note = note; copy.isAssigned = true; copy.pbState = athState; copy.sourceProgramId = String(prog.id);
        copy.created = copy.created || now;
      }
    }
    persistPrograms();
    if (typeof renderBriefPrograms === 'function') renderBriefPrograms();

    var box = modal.querySelector('.push-box');
    box.innerHTML = '<div style="font-size:17px;font-weight:700;color:#fff;margin-bottom:4px;">' + (results.every(function(r){ return !r.err; }) ? '✅ Sent' : '⚠️ Some sends failed') + '</div>'
      + '<div style="font-size:12px;color:var(--text3);margin-bottom:14px;">' + escHtml(prog.name) + ' · Week 1 starts ' + escHtml(fmtDate(startDate)) + '</div>'
      + results.map(function(r, i) {
          var first = r.athlete.split(' ')[0];
          if (!r.err && typeof ofAthleteURL === 'function') r.url = ofAthleteURL(r.athlete);   // his permanent link — same one every block
          var msg = 'Your new program is ready, ' + first + ': ' + r.url;
          return '<div style="padding:10px 12px;border-radius:10px;background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.07);margin-bottom:8px;">'
            + '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">'
            + '<div style="font-size:13px;color:#fff;font-weight:600;">' + escHtml(r.athlete) + (r.err ? '' : ' <span style="font-size:10px;color:' + (r.updated ? '#60a5fa' : '#4ADE80') + ';font-weight:500;">' + (r.updated ? 'updated — same link' : (typeof ofAthleteURL === 'function' ? 'added to his link' : 'new link')) + '</span>') + '</div>'
            + (r.err ? '<span style="font-size:11px;color:#f87171;">' + escHtml(r.err) + '</span>'
              : '<div style="display:flex;gap:6px;">'
                + (typeof llShare === 'function' ? '<button onclick="llShare(\'' + r.id + '\')" style="padding:6px 10px;background:#22c55e;border:none;border-radius:6px;color:#000;font-size:11px;font-weight:700;cursor:pointer;">📲 Send</button>' : '')
                + '<button data-copy="' + escHtml(r.url) + '" style="padding:6px 10px;background:#6366f1;border:none;border-radius:6px;color:#fff;font-size:11px;font-weight:700;cursor:pointer;">Copy link</button>'
                + '<a href="sms:&body=' + encodeURIComponent(msg) + '" style="padding:6px 10px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);border-radius:6px;color:#cbd5e1;font-size:11px;text-decoration:none;">Text</a>'
                + '<a href="' + escHtml(r.url) + '" target="_blank" style="padding:6px 10px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);border-radius:6px;color:#cbd5e1;font-size:11px;text-decoration:none;">Open</a>'
                + '</div>')
            + '</div>'
            + (r.err ? '' : '<div style="font-size:10px;color:#6BA3F8;font-family:monospace;margin-top:4px;word-break:break-all;">' + escHtml(r.url) + '</div>')
            + '</div>';
        }).join('')
      + '<div style="display:flex;justify-content:flex-end;margin-top:12px;"><button id="push-done-btn" style="padding:9px 18px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#cbd5e1;font-size:12px;cursor:pointer;">Done</button></div>';
    box.querySelectorAll('[data-copy]').forEach(function(b) {
      b.onclick = function() {
        var u = b.getAttribute('data-copy');
        (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(function(){ b.textContent = 'Copied!'; }).catch(function(){ window.prompt('Copy this link:', u); });
      };
    });
    box.querySelector('#push-done-btn').onclick = function(){ modal.remove(); };
  };
}

// Save from the builder, then open Send. Also used by "Update live links".
// Save & Send. Steps registered on the pb:send gate (Program Check, live-edit
// prompt) run first, in their stated order, and decide whether the send goes on.
function pbAssignAndPush() {
  return Hooks.pass('pb:send', this, arguments, pbAssignAndPushCore);
}
function pbAssignAndPushCore() {
  var prog = pbSave(true);
  if (prog) showPushProgramModal(prog.id);
}

function renderBrief() {
  if (typeof renderBriefCheckins === 'function') renderBriefCheckins();
  // Date header
  var dateEl = document.getElementById('brief-date');
  if (dateEl) {
    var now = new Date();
    dateEl.textContent = now.toLocaleDateString('en-US',{weekday:'long',year:'numeric',month:'long',day:'numeric'});
  }

  var players = Object.entries(PLAYERS).filter(function(e){ return inTeamViews(e[0]); });
  var concern = [], optimal = [], cmjAlerts = [];

  // ── Team status grid ──────────────────────────────────────────────────────
  var teamGrid = document.getElementById('brief-team-grid');
  if (teamGrid) {
    teamGrid.innerHTML = players.map(function(entry) {
      var name = entry[0], p = entry[1];
      var as = getAthleteStatus(name); // single source of truth — matches ribbon, Team Summary, Dashboard
      var ms = { strain: as.strain, weeklyHE: as.weeklyHE, monotony: as.monotony };
      var acwr = as.acwr;
      var strain = as.strain;
      var strainColor = strainColorVar(name, strain);
      var acwrColor2 = acwrColor(acwr);

      // CMJ check
      var cmjTrends = (p.cmjTrends||[]).filter(function(c){return !c.type||c.type==='CMJ';});
      var cmjAvg = cmjTrends.length>3 ? cmjTrends.reduce(function(s,c){return s+(c.ppbm||0);},0)/cmjTrends.length : 0;
      var cmjLast = p.latestPPBM||0;
      var cmjDrop = cmjAvg>0&&cmjLast>0 ? ((cmjLast-cmjAvg)/cmjAvg*100) : null;
      var hasCmjAlert = cmjDrop!==null && cmjDrop<-5;

      // Categorize by the same composite status shown everywhere else
      if (as.status === 'RED') concern.push({name,p,ms,acwr,cmjDrop,reasons:as.reasons});
      else if (as.status === 'GREEN') optimal.push({name,p,ms,acwr,cmjDrop});
      if (hasCmjAlert) cmjAlerts.push({name,p,cmjDrop,cmjLast,cmjAvg});

      var photo = typeof PLAYER_PHOTOS !== 'undefined' ? PLAYER_PHOTOS[name] : '';
      var initials = name.split(' ').map(function(w){return w[0];}).join('');

      return '<div style="background:var(--bg3);border-radius:8px;padding:10px;display:flex;gap:8px;align-items:center;">'
        +'<div style="width:36px;height:36px;border-radius:50%;overflow:hidden;flex-shrink:0;background:var(--bg4);display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;color:var(--text3);">'
        +(photo?'<img src="'+photo+'" style="width:100%;height:100%;object-fit:cover;object-position:top;">':initials)
        +'</div>'
        +'<div style="flex:1;min-width:0;">'
        +'<div style="font-size:11px;font-weight:700;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">'+name.split(' ').pop()+(hasCmjAlert?' <span style="color:var(--red);font-size:9px;">▼CMJ</span>':'')+'</div>'
        +'<div style="display:flex;gap:6px;margin-top:3px;">'
        +'<span style="font-size:9px;color:'+strainColor+';font-family:\'DM Mono\';">S:'+strain.toLocaleString()+'</span>'
        +'<span style="font-size:9px;color:'+acwrColor2+';font-family:\'DM Mono\';">ACWR:'+acwr.toFixed(2)+'</span>'
        +'</div></div></div>';
    }).join('');
  }

  // ── High concern list ─────────────────────────────────────────────────────
  var concernEl = document.getElementById('brief-concern');
  if (concernEl) {
    if (!concern.length) {
      concernEl.innerHTML = '<div style="color:var(--text3);padding:8px 0;">No players in high concern range ✓</div>';
    } else {
      concernEl.innerHTML = concern.map(function(c) {
        var reasons = [];
        (c.reasons || []).forEach(function(r){ reasons.push(r); });
        if (c.cmjDrop!==null&&c.cmjDrop<-5) reasons.push('CMJ ▼'+Math.abs(c.cmjDrop).toFixed(0)+'%');
        return '<div style="padding:8px 0;border-bottom:1px solid var(--border);">'
          +'<div style="font-weight:600;color:#fff;margin-bottom:2px;">'+c.name+'</div>'
          +'<div style="color:var(--red);font-size:10px;">'+reasons.join(' · ')+'</div>'
          +'</div>';
      }).join('');
    }
  }

  // ── Optimal list ──────────────────────────────────────────────────────────
  var optEl = document.getElementById('brief-optimal');
  if (optEl) {
    if (!optimal.length) {
      optEl.innerHTML = '<div style="color:var(--text3);padding:8px 0;">No players in optimal range today</div>';
    } else {
      optEl.innerHTML = optimal.map(function(c) {
        return '<div style="padding:8px 0;border-bottom:1px solid var(--border);">'
          +'<div style="font-weight:600;color:#fff;margin-bottom:2px;">'+c.name+'</div>'
          +'<div style="color:var(--green);font-size:10px;">Strain: '+c.ms.strain.toLocaleString()+' · ACWR: '+c.acwr.toFixed(2)+'</div>'
          +'</div>';
      }).join('');
    }
  }

  // ── CMJ alerts ────────────────────────────────────────────────────────────
  var cmjEl = document.getElementById('brief-cmj');
  if (cmjEl) {
    if (!cmjAlerts.length) {
      cmjEl.innerHTML = '<div style="color:var(--text3);padding:8px 0;">No significant CMJ drops detected ✓</div>';
    } else {
      cmjEl.innerHTML = cmjAlerts.map(function(c) {
        return '<div style="padding:8px 0;border-bottom:1px solid var(--border);display:flex;justify-content:space-between;align-items:center;">'
          +'<div>'
          +'<div style="font-weight:600;color:#fff;">'+c.name+'</div>'
          +'<div style="font-size:10px;color:var(--text3);">Latest: '+c.cmjLast.toFixed(1)+' W/kg · 30-day avg: '+c.cmjAvg.toFixed(1)+' W/kg</div>'
          +'</div>'
          +'<div style="font-size:16px;font-weight:700;color:var(--red);">▼'+Math.abs(c.cmjDrop).toFixed(1)+'%</div>'
          +'</div>';
      }).join('');
    }
  }

  // ── Load summary table ────────────────────────────────────────────────────
  var loadTable = document.getElementById('brief-load-table');
  if (loadTable) {
    var rows = players.map(function(entry) {
      var name = entry[0], p = entry[1];
      var as = getAthleteStatus(name); // single source of truth
      var ms = { strain: as.strain, weeklyHE: as.weeklyHE, monotony: as.monotony };
      var acwr = as.acwr;
      var strainColor = strainColorVar(name, ms.strain);
      var acwrColor2 = acwrColor(acwr);
      var statusDot = as.status==='RED' ? '🔴' : as.status==='YELLOW' ? '🟡' : as.status==='NODATA' ? '⚪' : '🟢';
      return {name, ms, acwr, strainColor, acwrColor2, statusDot, strain:ms.strain};
    }).sort(function(a,b){return b.strain-a.strain;});

    loadTable.innerHTML = rows.map(function(r) {
      return '<tr style="border-bottom:1px solid var(--border);">'
        +'<td style="padding:7px 8px;font-weight:600;color:#fff;">'+r.name+'</td>'
        +'<td style="padding:7px 8px;text-align:right;color:var(--text2);">'+r.ms.weeklyHE.toLocaleString()+' ft</td>'
        +'<td style="padding:7px 8px;text-align:right;color:var(--text3);">'+r.ms.monotony.toFixed(2)+'</td>'
        +'<td style="padding:7px 8px;text-align:right;font-weight:700;color:'+r.strainColor+';">'+r.strain.toLocaleString()+'</td>'
        +'<td style="padding:7px 8px;text-align:right;font-weight:600;color:'+r.acwrColor2+';">'+r.acwr.toFixed(3)+'</td>'
        +'<td style="padding:7px 8px;text-align:center;font-size:14px;">'+r.statusDot+'</td>'
        +'</tr>';
    }).join('');
  }

  // ── Player flags (including exercise gaps) ────────────────────────────────
  var briefFlagsEl = document.getElementById('brief-flags');
  if (briefFlagsEl) {
    var allFlags = [];
    players.forEach(function(entry) {
      var name = entry[0];
      var pFlags = computePlayerFlags(name);
      if (pFlags.length) {
        pFlags.forEach(function(f) {
          allFlags.push({ playerName: name, flag: f });
        });
      }
    });
    if (!allFlags.length) {
      briefFlagsEl.innerHTML = '<div style="font-size:11px;color:var(--green);padding:4px 0;">✓ No flags across all players</div>';
    } else {
      var colors  = { red:'rgba(239,68,68,0.15)', yellow:'rgba(245,158,11,0.12)', green:'rgba(34,197,94,0.1)' };
      var borders = { red:'rgba(239,68,68,0.4)',  yellow:'rgba(245,158,11,0.35)', green:'rgba(34,197,94,0.3)' };
      var textColors = { red:'var(--red)', yellow:'var(--yellow)', green:'var(--green)' };
      // Sort: red first, then yellow
      allFlags.sort(function(a,b) { return (a.flag.level==='red'?0:1) - (b.flag.level==='red'?0:1); });
      briefFlagsEl.innerHTML = allFlags.map(function(item) {
        return '<div style="display:flex;align-items:flex-start;gap:8px;padding:7px 10px;background:'+colors[item.flag.level]+';border:1px solid '+borders[item.flag.level]+';border-radius:6px;font-size:11px;margin-bottom:5px;">'
          + '<span style="flex-shrink:0;">'+item.flag.icon+'</span>'
          + '<div style="flex:1;">'
          + '<span style="font-weight:600;color:#fff;">'+item.playerName.split(' ').pop()+'</span>'
          + '<span style="color:var(--text3);margin:0 5px;">·</span>'
          + '<span style="color:'+textColors[item.flag.level]+';">'+item.flag.text+'</span>'
          + '</div>'
          + '</div>';
      }).join('');
    }
  }

  // ── Today's programs ──────────────────────────────────────────────────────
  renderBriefPrograms();

  // ── Data freshness (VALD sync age, athletes overdue to jump) ───────────────
  briefRenderFreshness();

  // ── Alert banner ──────────────────────────────────────────────────────────
  var alertEl = document.getElementById('brief-alerts');
  if (alertEl) {
    var alerts = [];
    if (concern.length) alerts.push('<span style="color:var(--red);">⚠️ '+concern.length+' player'+(concern.length>1?'s':'')+' in high concern range</span>');
    if (cmjAlerts.length) alerts.push('<span style="color:var(--yellow);">📉 '+cmjAlerts.length+' CMJ drop alert'+(cmjAlerts.length>1?'s':'')+'</span>');
    if (!alerts.length) alerts.push('<span style="color:var(--green);">✅ All players within normal ranges</span>');
    alertEl.innerHTML = '<div style="background:var(--bg3);border-radius:8px;padding:12px 16px;display:flex;gap:20px;align-items:center;flex-wrap:wrap;border-left:4px solid '+(concern.length?'var(--red)':cmjAlerts.length?'var(--yellow)':'var(--green)')+';">'+alerts.join('<span style="color:var(--border);">|</span>')+'</div>';
  }
}

// ── Data freshness nudges ──────────────────────────────────────────────────────
var BRIEF_JUMP_DAYS = 30, BRIEF_SYNC_DAYS = 7;
function briefRenderFreshness() {
  var host = document.getElementById('brief-fresh');
  if (!host) {
    var a = document.getElementById('brief-alerts'); if (!a) return;
    host = document.createElement('div'); host.id = 'brief-fresh'; host.style.marginBottom = '16px';
    a.parentNode.insertBefore(host, a.nextSibling);
  }
  if (typeof JP !== 'undefined' && !JP.data && !JP.err && typeof jpLoad === 'function' && !briefRenderFreshness._loading) {
    briefRenderFreshness._loading = 1;
    jpLoad().then(function () { briefRenderFreshness._loading = 0; if (JP.err) { JP.data = null; JP.err = null; } else briefRenderFreshness(); });
  }
  var today = new Date(); today.setHours(0, 0, 0, 0);
  var daysSince = function (raw) { var d = safeParseDate(raw); if (!d || isNaN(d)) return null; d.setHours(0, 0, 0, 0); return Math.round((today - d) / 864e5); };
  var items = [], warn = false;
  // VALD sync age
  if (typeof JP !== 'undefined' && JP.data && JP.data.at) {
    var at = new Date(JP.data.at); at.setHours(0, 0, 0, 0);   // stored in UTC — compare on the local calendar day
    var sd = isNaN(at) ? null : Math.max(0, Math.round((today - at) / 864e5));
    var stale = sd != null && sd > BRIEF_SYNC_DAYS; warn = warn || stale;
    items.push('<span style="color:' + (stale ? 'var(--yellow)' : 'var(--text2)') + ';">🔄 VALD last synced <b>' + (sd === 0 ? 'today' : sd === 1 ? 'yesterday' : sd + ' days ago') + '</b>' + (stale ? ' — run the VALD Hub bookmark' : '') + '</span>');
  } else if (typeof JP !== 'undefined' && !JP.data) {
    items.push('<span style="color:var(--text3);">🔄 Checking VALD sync…</span>');
  }
  // Athletes overdue to jump (team athletes, position players and pitchers)
  var noJ = (typeof DATA_FIX !== 'undefined' && DATA_FIX.noJumps) || [], overdue = [], never = [];
  Object.keys(PLAYERS).filter(function (n) { return isTeamAthlete(n) && noJ.indexOf(n) < 0; }).forEach(function (n) {
    var rows = typeof jumpRows === 'function' ? jumpRows(n, 'CMJ') : [];
    var last = rows.length ? rows[rows.length - 1].date : null;
    if (!last) { never.push(n); return; }
    var dd = daysSince(last); if (dd != null && dd >= BRIEF_JUMP_DAYS) overdue.push({ n: n, d: dd });
  });
  overdue.sort(function (a, b) { return b.d - a.d; });
  if (overdue.length) {
    warn = true;
    var nm = function (n) { return n.split(' ').slice(-1)[0]; };
    items.push('<span style="color:var(--yellow);" title="' + overdue.map(function (o) { return o.n + ' — ' + o.d + ' days'; }).join('\n').replace(/"/g, '&quot;') + '">📏 <b>' + overdue.length + '</b> athlete' + (overdue.length > 1 ? 's haven\'t' : ' hasn\'t') + ' jumped in ' + BRIEF_JUMP_DAYS + '+ days: '
      + overdue.slice(0, 8).map(function (o) { return nm(o.n) + ' <span style="color:var(--text3);">' + o.d + 'd</span>'; }).join(', ') + (overdue.length > 8 ? ' +' + (overdue.length - 8) + ' more' : '') + '</span>');
  }
  if (never.length) items.push('<span style="color:var(--text3);">No jumps on file: ' + never.map(function (n) { return n.split(' ').slice(-1)[0]; }).join(', ') + '</span>');
  if (!items.length) { host.innerHTML = ''; return; }
  host.innerHTML = '<div style="background:var(--bg3);border-radius:8px;padding:10px 16px;display:flex;gap:18px;align-items:center;flex-wrap:wrap;font-size:12.5px;border-left:4px solid ' + (warn ? 'var(--yellow)' : 'var(--green)') + ';">'
    + '<span style="font-size:10.5px;font-weight:700;letter-spacing:.08em;color:var(--text3);text-transform:uppercase;">Data freshness</span>' + items.join('') + '</div>';
}

// ── Extract exercises from a saved program's content ──────────────────────────
function briefExtractExercises(prog) {
  var exercises = [];
  if (!prog.content) return exercises;
  var tmp = document.createElement('div');
  tmp.innerHTML = prog.content;

  // Strategy 1: embedded JSON meta block (most reliable)
  var metaEl = tmp.querySelector('#prog-exercise-meta');
  if (metaEl) {
    try {
      var raw = decodeURIComponent(metaEl.getAttribute('data-exercises') || '') || metaEl.textContent || '[]';
      var parsed = JSON.parse(raw);
      parsed.forEach(function(ex) {
        if (ex && ex.name && ex.name !== 'Exercise TBD') exercises.push(ex);
      });
      if (exercises.length) return exercises;
    } catch(e) {}
  }

  // Strategy 2: scrape exercise name inputs / selects from HTML
  var seen = {};
  tmp.querySelectorAll('.ex-name-input, select[data-ex-action="ex-pick"], [data-exname]').forEach(function(el) {
    var name = el.getAttribute('data-exname') || el.value || (el.options && el.options[el.selectedIndex] ? el.options[el.selectedIndex].text : '') || '';
    name = name.trim();
    if (!name || name.length < 2 || seen[name] || name === '— Exercise —') return;
    seen[name] = true;
    exercises.push({ name: name });
  });

  // Strategy 3: text matching against EXERCISE_DB names in rendered HTML
  if (!exercises.length) {
    var bodyText = tmp.textContent || '';
    EXERCISE_DB.forEach(function(ex) {
      if (!ex || !ex.name || seen[ex.name]) return;
      if (bodyText.includes(ex.name)) {
        seen[ex.name] = true;
        exercises.push({ name: ex.name });
      }
    });
  }

  return exercises;
}

// ── Build enrichment card HTML for one exercise ───────────────────────────────
function briefEnrichCard(exName, exData) {
  // exData = from prog meta: {name, sets, reps, load, tempo, rest, notes}
  var dbEx = EXERCISE_DB.find(function(e) { return e && e.name && e.name.toLowerCase() === exName.toLowerCase(); });

  var sets    = exData.sets || '';
  var reps    = exData.reps || '';
  var load    = exData.load || '';
  var tempo   = exData.tempo || '';
  var rest    = exData.rest || '';
  var notes   = exData.notes || dbEx && dbEx.notes || '';

  // Prescription line
  var presc = [];
  if (sets) presc.push(sets + ' sets');
  if (reps) presc.push(reps + ' reps');
  if (load) presc.push(load);
  if (tempo) presc.push(tempo);
  if (rest)  presc.push(rest + ' rest');
  var prescLine = presc.join(' · ');

  // Enrichment data from EXERCISE_DB
  var mechanism   = dbEx && dbEx.mechanism_text  ? dbEx.mechanism_text  : '';
  var programGap  = dbEx && dbEx.program_gap     ? dbEx.program_gap     : '';
  var muscleGroup = dbEx && dbEx.muscle_group    ? dbEx.muscle_group    : '';
  var muscleHead  = dbEx && dbEx.muscle_head     ? dbEx.muscle_head     : '';
  var bucket      = dbEx && dbEx.bucket          ? dbEx.bucket          : '';
  var transfer    = dbEx && dbEx.sport_transfer  ? dbEx.sport_transfer  : [];

  // Baseball transfer — always most relevant
  var baseballTransfer = '';
  if (Array.isArray(transfer)) {
    var bt = transfer.find(function(t) { return t.sport === 'Baseball'; });
    if (bt) baseballTransfer = bt.text;
  }

  var bucketColors = {
    primary_compound:   { bg:'rgba(127,119,221,0.15)', color:'#AFA9EC' },
    strength_accessory: { bg:'rgba(29,158,117,0.15)',  color:'#5DCAA5' },
    athletic_power:     { bg:'rgba(186,117,23,0.15)',  color:'#EF9F27' },
    isolation_rehab:    { bg:'rgba(212,83,126,0.15)',  color:'#ED93B1' },
  };
  var bc = bucketColors[bucket] || null;

  var uid = 'bex-' + exName.replace(/[^a-z0-9]/gi, '_');

  var html = '<div style="padding:10px 0;border-bottom:1px solid var(--border);">';

  // Row 1: name + prescription + tags
  html += '<div style="display:flex;align-items:flex-start;gap:8px;flex-wrap:wrap;margin-bottom:4px;">';
  if (exData.pair) {
    var pairColors2 = {A:'#AFA9EC',B:'#5DCAA5',C:'#EF9F27',D:'#ED93B1',E:'#85B7EB',F:'#F0997B',G:'#f59e0b',H:'#a78bfa'};
    var pc = pairColors2[exData.pair] || '#6BA3F8';
    html += '<span style="font-size:10px;font-weight:800;color:'+pc+';background:rgba(255,255,255,0.06);border-radius:4px;padding:0 5px;flex-shrink:0;line-height:1.8;">'+exData.pair+'</span>';
  }
  html += '<span data-exname="' + exName.replace(/"/g,'&quot;') + '" style="font-size:13px;font-weight:600;color:#fff;flex:1;min-width:160px;cursor:default;">' + exName + '</span>';
  if (prescLine) html += '<span style="font-size:11px;color:var(--text2);font-family:\'DM Mono\',monospace;white-space:nowrap;">' + prescLine + '</span>';
  html += '</div>';

  // Row 2: tags
  html += '<div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:4px;">';
  if (muscleGroup) {
    var mLabel = muscleGroup + (muscleHead ? ' · ' + muscleHead : '');
    html += '<span style="font-size:9px;background:rgba(59,122,196,0.15);color:var(--cubs-light-blue);padding:1px 7px;border-radius:4px;">💪 ' + mLabel + '</span>';
  }
  if (bc) html += '<span style="font-size:9px;background:'+bc.bg+';color:'+bc.color+';padding:1px 7px;border-radius:4px;">' + bucket.replace(/_/g,' ') + '</span>';
  if (!mechanism) html += '<span style="font-size:9px;background:rgba(255,255,255,0.05);color:var(--text3);padding:1px 7px;border-radius:4px;">○ not enriched</span>';
  html += '</div>';

  // Notes line
  if (notes) html += '<div style="font-size:10px;color:var(--text3);font-style:italic;margin-bottom:4px;">' + notes + '</div>';

  // Expandable enrichment section
  if (mechanism || baseballTransfer || programGap) {
    html += '<details style="margin-top:4px;">';
    html += '<summary style="font-size:10px;color:var(--cubs-light-blue);cursor:pointer;list-style:none;display:flex;align-items:center;gap:4px;user-select:none;">';
    html += '<span style="font-size:9px;">▸</span> Why this exercise</summary>';
    html += '<div style="margin-top:6px;padding:8px 10px;background:rgba(255,255,255,0.03);border-left:2px solid rgba(59,122,196,0.4);border-radius:0 4px 4px 0;display:flex;flex-direction:column;gap:8px;">';

    if (mechanism) {
      html += '<div>'
        + '<div style="font-size:9px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--text3);margin-bottom:3px;">Mechanism</div>'
        + '<div style="font-size:11px;color:var(--text2);line-height:1.6;">' + mechanism + '</div>'
        + '</div>';
    }

    if (baseballTransfer) {
      html += '<div>'
        + '<div style="font-size:9px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--text3);margin-bottom:3px;">⚾ Baseball transfer</div>'
        + '<div style="font-size:11px;color:#F0997B;line-height:1.6;">' + baseballTransfer + '</div>'
        + '</div>';
    }

    if (programGap) {
      html += '<div>'
        + '<div style="font-size:9px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--text3);margin-bottom:3px;">⚠ What this doesn\'t train</div>'
        + '<div style="font-size:11px;color:var(--text3);line-height:1.6;">' + programGap + '</div>'
        + '</div>';
    }

    html += '</div></details>';
  }

  html += '</div>';
  return html;
}

// ── Main renderBriefPrograms ──────────────────────────────────────────────────
function renderBriefPrograms() {
  var el = document.getElementById('brief-programs');
  if (!el) return;

  var assigned = [];
  if (typeof SAVED_PROGRAMS !== 'undefined') {
    SAVED_PROGRAMS.filter(function(p) { return p.assignedTo; }).forEach(function(prog) {
      var exercises = briefExtractExercises(prog);
      var enrichedCount = exercises.filter(function(ex) {
        var dbEx = EXERCISE_DB.find(function(e) { return e && e.name && e.name.toLowerCase() === ex.name.toLowerCase(); });
        return dbEx && dbEx.mechanism_text;
      }).length;

      var html = '<div style="margin-bottom:20px;">';

      // Program header
      html += '<div style="display:flex;align-items:center;gap:8px;margin-bottom:10px;padding-bottom:8px;border-bottom:2px solid var(--border);">';
      html += '<div style="flex:1;">';
      html += '<div style="font-size:14px;font-weight:700;color:#fff;">' + prog.assignedTo + '</div>';
      html += '<div style="font-size:11px;color:var(--cubs-light-blue);margin-top:1px;">' + prog.name + '</div>';
      if (prog.note) html += '<div style="font-size:10px;color:var(--text3);margin-top:2px;font-style:italic;">' + prog.note + '</div>';
      html += '</div>';

      // Exercise count + enrichment badge + share button
      if (exercises.length) {
        html += '<div style="text-align:right;flex-shrink:0;display:flex;flex-direction:column;align-items:flex-end;gap:4px;">';
        html += '<div style="font-size:10px;color:var(--text3);">' + exercises.length + ' exercises</div>';
        if (enrichedCount > 0) {
          html += '<div style="font-size:9px;color:var(--green);">✓ ' + enrichedCount + '/' + exercises.length + ' enriched</div>';
        }
        html += '<button onclick="shareProgram(\'' + String(prog.id||'') + '\')" style="font-size:10px;background:rgba(79,142,247,0.15);border:1px solid rgba(79,142,247,0.4);border-radius:6px;padding:3px 10px;color:#6BA3F8;cursor:pointer;">🔗 Share</button>';
        html += '</div>';
      } else {
        html += '<button onclick="shareProgram(\'' + String(prog.id||'') + '\')" style="font-size:10px;background:rgba(79,142,247,0.15);border:1px solid rgba(79,142,247,0.4);border-radius:6px;padding:3px 10px;color:#6BA3F8;cursor:pointer;">🔗 Share</button>';
      }
      html += '</div>';

      // Exercise list
      if (exercises.length) {
        exercises.forEach(function(ex) {
          html += briefEnrichCard(ex.name, ex);
        });
      } else {
        html += '<div style="font-size:11px;color:var(--text3);padding:8px 0;">Program content not parsed — open and resave from Program Builder to enable exercise detail.</div>';
      }

      html += '</div>';
      assigned.push(html);
    });
  }

  el.innerHTML = assigned.length
    ? assigned.join('')
    : '<div style="color:var(--text3);">No programs assigned. Use the Programs tab to assign programs to players.</div>';
}

function refreshBrief() { renderBrief(); showStatus('✅ Daily Brief refreshed'); }

// ══════════════════════════════════════════════════════════════
// GLOBAL EXERCISE TOOLTIP
// ══════════════════════════════════════════════════════════════

(function() {
  var tooltip = null;
  var hideTimer = null;

  function showExTooltip(name, x, y) {
    if (!tooltip) tooltip = document.getElementById('ex-tooltip');
    if (!tooltip) return;

    var dbEx = EXERCISE_DB && EXERCISE_DB.find(function(e){ return e && e.name && e.name.toLowerCase() === name.toLowerCase(); });
    if (!dbEx || (!dbEx.mechanism_text && !dbEx.muscle_group)) return; // only show if enriched

    document.getElementById('ex-tooltip-name').textContent = dbEx.name;

    var muscleEl = document.getElementById('ex-tooltip-muscle');
    muscleEl.textContent = dbEx.muscle_group ? ('💪 ' + dbEx.muscle_group + (dbEx.muscle_head ? ' · ' + dbEx.muscle_head : '')) : '';
    muscleEl.style.display = dbEx.muscle_group ? '' : 'none';

    var mechEl = document.getElementById('ex-tooltip-mechanism');
    mechEl.textContent = dbEx.mechanism_text || '';
    mechEl.style.display = dbEx.mechanism_text ? '' : 'none';

    var btEl = document.getElementById('ex-tooltip-baseball');
    var bt = '';
    if (Array.isArray(dbEx.sport_transfer)) {
      var b = dbEx.sport_transfer.find(function(t){ return t.sport === 'Baseball'; });
      if (b) bt = '⚾ ' + b.text;
    }
    btEl.textContent = bt;
    btEl.style.display = bt ? '' : 'none';

    // Position near cursor, keep in viewport
    var tw = 320, th = 200;
    var px = Math.min(x + 14, window.innerWidth - tw - 16);
    var py = Math.min(y + 14, window.innerHeight - th - 16);
    tooltip.style.left = px + 'px';
    tooltip.style.top  = py + 'px';
    tooltip.style.display = 'block';
  }

  function hideExTooltip() {
    if (tooltip) tooltip.style.display = 'none';
  }

  document.addEventListener('mouseover', function(e) {
    var target = e.target;
    // Check if we're hovering an element that carries an exercise name
    var name = target.getAttribute('data-exname')
      || (target.tagName === 'OPTION' && target.closest('select[data-ex-type="name"]') ? target.textContent.split(' (')[0].trim() : null);

    // Also check parent elements for data-exname
    if (!name) {
      var p = target.closest('[data-exname]');
      if (p) name = p.getAttribute('data-exname');
    }

    if (name && name.length > 2 && name !== '— Exercise —') {
      clearTimeout(hideTimer);
      hideTimer = setTimeout(function(){ showExTooltip(name, e.clientX, e.clientY); }, 400);
    }
  });

  document.addEventListener('mousemove', function(e) {
    if (tooltip && tooltip.style.display === 'block') {
      var tw = 320;
      var px = Math.min(e.clientX + 14, window.innerWidth - tw - 16);
      var py = Math.min(e.clientY + 14, window.innerHeight - 220);
      tooltip.style.left = px + 'px';
      tooltip.style.top  = py + 'px';
    }
  });

  document.addEventListener('mouseout', function(e) {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(hideExTooltip, 200);
  });
})();

// ══════════════════════════════════════════════════════════════
// ENRICHED PRINT / PDF BRIEF
// ══════════════════════════════════════════════════════════════

function printBrief() {
  // Build enriched print view in a new window
  var today = new Date().toLocaleDateString('en-US', {weekday:'long', year:'numeric', month:'long', day:'numeric'});

  var css = `
    * { margin:0; padding:0; box-sizing:border-box; }
    body { font-family: "Helvetica Neue", Arial, sans-serif; color: #111; padding: 24px 28px; font-size: 12px; }
    h1 { font-size: 22px; font-weight: 800; letter-spacing: -0.5px; margin-bottom: 2px; color: #0E3386; }
    .date { font-size: 11px; color: #6b7280; margin-bottom: 20px; }
    h2 { font-size: 10px; font-weight: 700; color: #0E3386; border-bottom: 2px solid #0E3386; padding-bottom: 3px; margin: 18px 0 10px; text-transform: uppercase; letter-spacing: .6px; }
    .program-block { break-inside: avoid; margin-bottom: 20px; border: 1px solid #e5e7eb; border-radius: 8px; overflow: hidden; }
    .program-header { background: #0E3386; color: #fff; padding: 8px 12px; }
    .program-player { font-size: 14px; font-weight: 800; }
    .program-name { font-size: 10px; opacity: 0.8; margin-top: 1px; }
    .ex-row { padding: 8px 12px; border-bottom: 1px solid #f3f4f6; break-inside: avoid; display: flex; align-items: flex-start; gap: 10px; }
    .ex-row:last-child { border-bottom: none; }
    .ex-content { flex: 1; }
    .ex-qr { flex-shrink: 0; width: 56px; display: flex; flex-direction: column; align-items: center; }
    .ex-qr canvas { width: 52px !important; height: 52px !important; }
    .ex-qr-label { font-size: 7px; color: #9ca3af; margin-top: 2px; text-align: center; }
    .ex-name { font-size: 12px; font-weight: 700; color: #111; }
    .ex-presc { font-size: 10px; color: #6b7280; font-family: monospace; margin-top: 1px; }
    .ex-tags { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 4px; }
    .tag { font-size: 9px; padding: 1px 6px; border-radius: 4px; font-weight: 600; }
    .tag-muscle { background: #dbeafe; color: #1e40af; }
    .tag-bucket { background: #ede9fe; color: #5b21b6; }
    .ex-why { margin-top: 6px; padding: 6px 8px; background: #f9fafb; border-left: 3px solid #0E3386; border-radius: 0 4px 4px 0; }
    .why-label { font-size: 8px; font-weight: 700; text-transform: uppercase; letter-spacing: .5px; color: #6b7280; margin-bottom: 2px; }
    .why-text { font-size: 10px; color: #374151; line-height: 1.5; }
    .baseball-text { font-size: 10px; color: #b45309; line-height: 1.5; margin-top: 4px; }
    .no-programs { color: #6b7280; font-style: italic; font-size: 12px; }
    .footer { margin-top: 24px; padding-top: 8px; border-top: 1px solid #e5e7eb; font-size: 9px; color: #9ca3af; display: flex; justify-content: space-between; }
    @media print { body { padding: 14px 18px; } .program-block { break-inside: avoid; } }
  `;

  var body = '<h1>⚾ DAILY BRIEF</h1><div class="date">' + today + '</div>';
  body += '<h2>🏋️ Today\'s Programs</h2>';

  var programs = (typeof SAVED_PROGRAMS !== 'undefined')
    ? SAVED_PROGRAMS.filter(function(p){ return p.assignedTo; })
    : [];

  var qrIdx = 0;

  if (!programs.length) {
    body += '<div class="no-programs">No programs assigned.</div>';
  } else {
    programs.forEach(function(prog) {
      var exercises = briefExtractExercises(prog);
      body += '<div class="program-block">';
      body += '<div class="program-header"><div class="program-player">' + prog.assignedTo + '</div>';
      body += '<div class="program-name">' + prog.name + (prog.note ? ' · ' + prog.note : '') + '</div></div>';

      if (exercises.length) {
        exercises.forEach(function(ex) {
          var dbEx = EXERCISE_DB.find(function(e){ return e && e.name && e.name.toLowerCase() === ex.name.toLowerCase(); });
          var presc = [];
          if (ex.sets) presc.push(ex.sets + '×');
          if (ex.reps) presc.push(ex.reps);
          if (ex.load) presc.push(typeof TC !== 'undefined' ? TC.loadText(ex, ex.load) : ex.load);
          if (ex.tempo) presc.push(ex.tempo);
          if (ex.rest) presc.push(ex.rest + ' rest');

          body += '<div class="ex-row">';
          body += '<div class="ex-content">';
          body += '<div class="ex-name">' + ex.name + '</div>';
          if (presc.length) body += '<div class="ex-presc">' + presc.join(' · ') + '</div>';

          if (dbEx && (dbEx.muscle_group || dbEx.bucket)) {
            body += '<div class="ex-tags">';
            if (dbEx.muscle_group) body += '<span class="tag tag-muscle">💪 ' + dbEx.muscle_group + (dbEx.muscle_head ? ' · ' + dbEx.muscle_head : '') + '</span>';
            if (dbEx.bucket) body += '<span class="tag tag-bucket">' + dbEx.bucket.replace(/_/g,' ') + '</span>';
            body += '</div>';
          }

          if (dbEx && (dbEx.mechanism_text || dbEx.sport_transfer)) {
            body += '<div class="ex-why">';
            if (dbEx.mechanism_text) {
              body += '<div class="why-label">Why this exercise</div>';
              body += '<div class="why-text">' + dbEx.mechanism_text + '</div>';
            }
            if (Array.isArray(dbEx.sport_transfer)) {
              var bt = dbEx.sport_transfer.find(function(t){ return t.sport === 'Baseball'; });
              if (bt) body += '<div class="baseball-text">⚾ ' + bt.text + '</div>';
            }
            body += '</div>';
          }
          body += '</div>'; // end ex-content

          // QR code for YouTube link
          var videoUrl = (dbEx && dbEx.video) ? dbEx.video : (ex.video || '');
          if (videoUrl) {
            body += '<div class="ex-qr"><canvas id="qr-' + qrIdx + '" data-url="' + videoUrl.replace(/"/g,'&quot;') + '"></canvas><div class="ex-qr-label">Scan for video</div></div>';
            qrIdx++;
          }

          body += '</div>'; // end ex-row
        });
      } else {
        body += '<div class="ex-row" style="color:#6b7280;font-style:italic;">Program not parsed — open and resave from Program Builder.</div>';
      }

      body += '</div>';
    });
  }

  body += '<div class="footer"><span>Mark Weisman S&amp;C Dashboard</span><span>' + today + '</span></div>';

  var win = window.open('', '_blank', 'width=800,height=900');
  win.document.write('<!DOCTYPE html><html><head><title>Daily Brief — ' + today + '</title><style>' + css + '</style></head><body>' + body + '<script src="https://cdnjs.cloudflare.com/ajax/libs/qrious/4.0.2/qrious.min.js"><\/script><script>window.addEventListener("load",function(){document.querySelectorAll("canvas[data-url]").forEach(function(c){new QRious({element:c,value:c.getAttribute("data-url"),size:104,backgroundAlpha:0,foreground:"#111",level:"M"});});setTimeout(function(){window.print();},600);});<\/script></body></html>');
  win.document.close();
  win.focus();
}

function renderTeamHeatmap() {
  var el = document.getElementById('teamHeatmap');
  if (!el) return;
  var players = Object.entries(PLAYERS).filter(function(e){ return inTeamViews(e[0]); }).map(function(e){ return e[0]; });
  var dates = [];
  for (var i=13; i>=0; i--) { var d=new Date(); d.setDate(d.getDate()-i); d.setHours(0,0,0,0); dates.push(d); }
  var dateLabels = dates.map(function(d){ return d.toLocaleDateString('en-US',{month:'short',day:'numeric'}); });
  var lookup = {};
  players.forEach(function(name) {
    lookup[name] = {};
    var p = PLAYERS[name];
    if (p && p.recentGames) p.recentGames.forEach(function(g){ var k = isoDate(g.date); lookup[name][k] = (lookup[name][k]||0) + (g.he||0); });
  });
  function heColor(v) {
    if (!v) return 'rgba(255,255,255,0.04)';
    if (v>600) return 'rgba(239,68,68,0.8)';
    if (v>400) return 'rgba(245,158,11,0.75)';
    if (v>200) return 'rgba(34,197,94,0.65)';
    return 'rgba(96,165,250,0.5)';
  }
  var h = '<table style="border-collapse:collapse;font-family:\'DM Mono\',monospace;"><thead><tr>';
  h += '<th style="padding:4px 8px;font-size:10px;color:var(--text2);text-align:right;min-width:110px;border:1px solid rgba(255,255,255,0.04);">Player</th>';
  dateLabels.forEach(function(d){ h += '<th style="min-width:46px;font-size:8px;color:var(--text3);padding:3px 2px;text-align:center;border:1px solid rgba(255,255,255,0.04);">'+d+'</th>'; });
  h += '</tr></thead><tbody>';
  players.forEach(function(name) {
    h += '<tr><td style="padding:4px 8px;font-size:10px;color:var(--text2);text-align:right;border:1px solid rgba(255,255,255,0.04);">'+name.split(' ').pop()+'</td>';
    dates.forEach(function(d) {
      var lbl = d.toLocaleDateString('en-US',{month:'short',day:'numeric'});
      var val = lookup[name][isoDate(d)]||0;
      var txt = val>0?(val>=1000?(val/1000).toFixed(1)+'k':val):'';
      h += '<td style="min-width:46px;height:28px;background:'+heColor(val)+';border:1px solid rgba(255,255,255,0.04);text-align:center;vertical-align:middle;font-size:9px;" title="'+name+' '+lbl+': '+val+' ft HE">'+txt+'</td>';
    });
    h += '</tr>';
  });
  h += '</tbody></table>';
  h += '<div style="display:flex;gap:10px;margin-top:8px;font-size:9px;color:var(--text3);align-items:center;flex-wrap:wrap;">HE Distance: ';
  [['rgba(96,165,250,0.5)','1-200ft'],['rgba(34,197,94,0.65)','201-400ft'],['rgba(245,158,11,0.75)','401-600ft'],['rgba(239,68,68,0.8)','>600ft'],['rgba(255,255,255,0.04)','Off']].forEach(function(c){
    h += '<span style="display:flex;align-items:center;gap:3px;"><span style="width:10px;height:10px;border-radius:2px;background:'+c[0]+';display:inline-block;"></span>'+c[1]+'</span>';
  });
  h += '</div>';
  el.innerHTML = h;
}

// ── PERFORMANCE CORRELATIONS ──────────────────────────────────────────────────
function getMetricValue(name, p, key) {
  var lastGame = p.recentGames&&p.recentGames.length ? p.recentGames[p.recentGames.length-1] : null;
  var cmj  = (p.cmjTrends||[]).filter(function(c){ return !c.type||c.type==='CMJ'; });
  var abcmj= (p.cmjTrends||[]).filter(function(c){ return c.type==='ABCMJ'; });

  // Helper: 90th percentile of season values (non-zero)
  function pct90(arr) {
    var vals = arr.filter(function(v){return v>0;}).sort(function(a,b){return a-b;});
    if (!vals.length) return 0;
    var idx = Math.floor(vals.length * 0.9);
    return vals[Math.min(idx, vals.length-1)];
  }

  // CMJ metrics — use latest non-zero value
  if (key==='ppbm')  return cmj.length  ? (cmj[cmj.length-1].ppbm||0)   : (p.latestPPBM||0);
  if (key==='jump')  return cmj.length  ? (cmj[cmj.length-1].jump||0)   : (p.latestJump||0);
  if (key==='vto')   return cmj.length  ? (cmj[cmj.length-1].vto||0)    : 0;
  if (key==='conc')  return cmj.length  ? (cmj[cmj.length-1].conc||0)   : 0;
  if (key==='stiff') return cmj.length  ? (cmj[cmj.length-1].stiff||0)  : 0;
  if (key==='p1')    return cmj.length  ? (cmj[cmj.length-1].p1||0)     : 0;
  if (key==='p2')    return cmj.length  ? (cmj[cmj.length-1].p2||0)     : 0;
  if (key==='rsiMod')return cmj.length  ? (cmj[cmj.length-1].rsiMod||0) : 0;

  // ABCMJ metrics
  if (key==='abppbm')return abcmj.length ? (abcmj[abcmj.length-1].ppbm||0) : 0;
  if (key==='abjump')return abcmj.length ? (abcmj[abcmj.length-1].jump||0) : 0;
  if (key==='abvto') return abcmj.length ? (abcmj[abcmj.length-1].vto||0)  : 0;

  // Workload
  if (key==='acwr')  return p.acwr||0;
  if (key==='he')    return lastGame?(lastGame.he||0):(p.latestHE||0);
  if (key==='strain'){ var ms=computeMonotonyStrain(name); return ms?ms.strain:0; }

  // Performance — 90th percentile of season
  if (key==='exit') {
    var vals = (p.recentGames||[]).map(function(g){return g.exit||0;});
    return pct90(vals) || p.latestExit||0;
  }
  if (key==='bat') {
    var vals = (p.recentGames||[]).map(function(g){return g.bat||0;});
    return pct90(vals) || p.latestBat||0;
  }
  if (key==='speed') {
    var vals = (p.recentGames||[]).map(function(g){return g.speed||0;});
    return pct90(vals) || p.latestSpeed||0;
  }

  return 0;
}

function renderCorrelation() {
  var xKey = (document.getElementById('corr-x')||{}).value||'ppbm';
  var yKey = (document.getElementById('corr-y')||{}).value||'exit';
  var xLabels = {ppbm:'CMJ PP/BM (W/kg)',jump:'CMJ Jump Ht (cm)',vto:'CMJ VTO (m/s)',conc:'CMJ Conc Power (W)',stiff:'CMJ Stiffness (N/m)',p1:'P1 Impulse (N·s)',p2:'P2 Impulse (N·s)',rsiMod:'RSI-Modified (m/s)',abppbm:'ABCMJ PP/BM (W/kg)',abjump:'ABCMJ Jump Ht (cm)',abvto:'ABCMJ VTO (m/s)',acwr:'ACWR',strain:'Strain',he:'HE Dist (ft)'};
  var yLabels = {exit:'Exit Velo 90% (mph)',bat:'Bat Speed 90% (mph)',speed:'Max Velo 90% (ft/s)',ppbm:'CMJ PP/BM (W/kg)',jump:'CMJ Jump Ht (cm)',vto:'CMJ VTO (m/s)',conc:'CMJ Conc Power (W)',stiff:'CMJ Stiffness (N/m)',p1:'P1 Impulse (N·s)',p2:'P2 Impulse (N·s)',rsiMod:'RSI-Modified (m/s)',abppbm:'ABCMJ PP/BM (W/kg)',abjump:'ABCMJ Jump Ht (cm)',acwr:'ACWR',strain:'Strain',he:'HE Dist (ft)'};
  var points = [];
  Object.entries(PLAYERS).filter(function(e){ return inTeamViews(e[0]); }).forEach(function(e) {
    var x=getMetricValue(e[0],e[1],xKey), y=getMetricValue(e[0],e[1],yKey);
    if (x>0&&y>0) points.push({x:x,y:y,label:e[0].split(' ').pop()});
  });
  if (!points.length) return;
  var n=points.length,sx=points.reduce(function(s,p){return s+p.x;},0),sy=points.reduce(function(s,p){return s+p.y;},0);
  var sxy=points.reduce(function(s,p){return s+p.x*p.y;},0),sx2=points.reduce(function(s,p){return s+p.x*p.x;},0),sy2=points.reduce(function(s,p){return s+p.y*p.y;},0);
  var r=(n*sxy-sx*sy)/Math.sqrt((n*sx2-sx*sx)*(n*sy2-sy*sy)); r=isNaN(r)?0:r;
  var rEl=document.getElementById('corr-r');
  if (rEl) { var rc=Math.abs(r)>0.7?'var(--green)':Math.abs(r)>0.4?'var(--yellow)':'var(--text3)'; rEl.innerHTML='r = <strong style="color:'+rc+';">'+r.toFixed(2)+'</strong> &nbsp;'+(Math.abs(r)>0.7?'Strong':Math.abs(r)>0.4?'Moderate':'Weak')+' correlation'; }
  var ctx=document.getElementById('corrChart'); if (!ctx) return;
  if (ctx._chart) ctx._chart.destroy();
  ctx._chart = new Chart(ctx, {
    type:'scatter',
    data:{ datasets:[{ data:points, backgroundColor:'rgba(99,102,241,0.75)', pointRadius:8, pointHoverRadius:11 }] },
    options:{ responsive:true, maintainAspectRatio:false,
      plugins:{ legend:{display:false}, tooltip:{ callbacks:{ label:function(c){ return c.raw.label+': ('+c.raw.x.toFixed(1)+', '+c.raw.y.toFixed(1)+')'; } } } },
      scales:{
        x:{ title:{display:true,text:xLabels[xKey],color:'#94a3b8',font:{size:10}}, grid:{color:'rgba(255,255,255,0.05)'}, ticks:{color:'#94a3b8',font:{size:10}} },
        y:{ title:{display:true,text:yLabels[yKey],color:'#94a3b8',font:{size:10}}, grid:{color:'rgba(255,255,255,0.05)'}, ticks:{color:'#94a3b8',font:{size:10}} }
      }
    }
  });
  // Draw labels
  var orig = ctx._chart.draw.bind(ctx._chart);
  ctx._chart.draw = function(){
    orig();
    var c2=ctx._chart.ctx; c2.save(); c2.font='9px DM Mono'; c2.fillStyle='#94a3b8';
    ctx._chart.getDatasetMeta(0).data.forEach(function(el,i){ if(el&&points[i]) c2.fillText(points[i].label, el.x+7, el.y-3); });
    c2.restore();
  };
}

