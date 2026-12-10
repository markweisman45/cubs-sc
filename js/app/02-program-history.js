// js/app/02-program-history.js — part 2 of 21 of the dashboard core, split out of index.html
// Load order matters: index.html loads js/app/01 … 21 in order, where the inline script used to be.
// ══════════════════════════════════════════════
// ATHLETE PROGRAM HISTORY
// ══════════════════════════════════════════════
const ATHLETE_PROGRAMS_KEY = 'cubs_sc_athlete_programs_v1';
let athletePrograms = {}; // { playerName: [ {id, name, type, phase, notes, content, created} ] }

function loadAthletePrograms() {
  try {
    const s = localStorage.getItem(ATHLETE_PROGRAMS_KEY);
    if (s) Object.assign(athletePrograms, JSON.parse(s));
  } catch(e) {}
}

function persistAthletePrograms() {
  lsSave(ATHLETE_PROGRAMS_KEY, JSON.stringify(athletePrograms), 'program history');
  // Async sync to Supabase (non-blocking)
  syncProgramsToSupabase();
}

async function syncProgramsToSupabase() {
  try {
    if (!_supaClient) return;
    var rows = [];

    // Sync athletePrograms
    Object.entries(athletePrograms).forEach(function(entry) {
      var athlete = entry[0];
      var progs   = entry[1] || [];
      progs.forEach(function(prog) {
        if (!prog || !prog.id) return;
        rows.push({
          id:         String(prog.id),
          athlete:    athlete,
          name:       prog.name || '',
          type:       prog.type || '',
          phase:      prog.phase || '',
          notes:      prog.notes || '',
          content:    prog.content || '',
          pb_state:   prog.pbState ? JSON.stringify(prog.pbState) : null,
          created_at: prog.created || new Date().toISOString(),
          updated_at: new Date().toISOString(),
        });
      });
    });

    // Also sync SAVED_PROGRAMS (from program builder)
    if (typeof SAVED_PROGRAMS !== 'undefined') {
      SAVED_PROGRAMS.filter(function(p){ return p && p.id && !p.isTemplate; }).forEach(function(prog) {
        rows.push({
          id:         String(prog.id),
          athlete:    prog.athlete || '',
          name:       prog.name || '',
          type:       prog.meso || prog.type || '',
          phase:      prog.meso || '',
          notes:      prog.notes || '',
          content:    prog.content || '',
          pb_state:   prog.pbState ? JSON.stringify(prog.pbState) : null,
          created_at: prog.created || new Date().toISOString(),
          updated_at: new Date().toISOString(),
        });
      });
    }

    if (!rows.length) return;
    // Deduplicate by id
    var seen = {};
    rows = rows.filter(function(r){ if(seen[r.id]) return false; seen[r.id]=true; return true; });

    var { error } = await _supaClient
      .from('athlete_programs')
      .upsert(rows, { onConflict: 'id' });
    if (error) console.error('[syncProgramsToSupabase]', error);
    else console.log('[syncProgramsToSupabase] synced', rows.length, 'programs');
  } catch(err) {
    console.error('[syncProgramsToSupabase]', err);
  }
}

function openDropProgramModal() {
  const builderOut = document.getElementById('programOutput');
  const hasBuilder = builderOut && builderOut.innerHTML.trim().length > 100;
  document.getElementById('drop-prog-source-info').textContent =
    hasBuilder ? '✅ Builder program ready — click "Fill from Builder" to auto-fill' : '';
  document.getElementById('drop-prog-name').value = '';
  document.getElementById('drop-prog-content').value = '';
  document.getElementById('drop-prog-notes').value = '';
  openModal('dropProgramModal');
}

function fillFromBuilder() {
  const out = document.getElementById('programOutput');
  if (!out || !out.innerHTML.trim()) { alert('No program in builder.'); return; }
  // Convert HTML to readable text for storage
  const tmp = document.createElement('div');
  tmp.innerHTML = out.innerHTML;
  // Store the full HTML for rich rendering
  document.getElementById('drop-prog-content').value = out.innerHTML;
  document.getElementById('drop-prog-source-info').textContent = '✅ Program content loaded from builder';
  // Also capture the structured week/day/block data if the rich grid builder
  // has an active multi-week program — this is what lets "Load" later reopen
  // it with working week tabs instead of just a flat read-only HTML snapshot.
  if (typeof PB_STATE !== 'undefined' && PB_STATE.weekData && PB_STATE.weekData.length) {
    window._pbDropPbState = JSON.parse(JSON.stringify(PB_STATE));
  } else {
    window._pbDropPbState = null;
  }
  // Auto-fill name from builder controls
  const athlete = document.getElementById('prog-athlete')?.value || currentPlayer;
  const meso    = document.getElementById('prog-meso')?.value || '';
  const scope   = currentScope || 'day';
  const mesoLabel = (MESO[meso]||{}).label || meso;
  const scopeLabel = scope==='day'?'Session':scope==='week'?'Weekly Plan':'Mesocycle';
  const today = new Date().toLocaleDateString('en-US',{month:'short',day:'numeric'});
  if (!document.getElementById('drop-prog-name').value) {
    document.getElementById('drop-prog-name').value = `${mesoLabel} ${scopeLabel} — ${today}`;
  }
}

function dropProgram() {
  const name    = document.getElementById('drop-prog-name').value.trim();
  const type    = document.getElementById('drop-prog-type').value;
  const phase   = document.getElementById('drop-prog-phase').value;
  const notes   = document.getElementById('drop-prog-notes').value.trim();
  const content = document.getElementById('drop-prog-content').value.trim();

  if (!name) { alert('Program needs a name.'); return; }
  if (!content) { alert('Program content is empty.'); return; }

  if (!athletePrograms[currentPlayer]) athletePrograms[currentPlayer] = [];

  const entry = {
    id:      Date.now().toString(),
    name,
    type,
    phase,
    notes,
    content,
    created: new Date().toISOString(),
    athlete: currentPlayer,
    // Structured week/day/block data, if this came from the rich builder via
    // "Fill from Builder" — lets this program be reopened with real week
    // tabs later instead of a flat read-only snapshot.
    pbState: window._pbDropPbState || null,
  };
  window._pbDropPbState = null;

  athletePrograms[currentPlayer].unshift(entry); // newest first
  persistAthletePrograms();
  closeModal('dropProgramModal');
  // Switch to programs tab
  document.querySelectorAll('.tab-btn').forEach(b => {
    if (b.textContent.includes('Programs')) switchDashTab('programs', b);
  });
  renderAthletePrograms();
  showStatus(`✅ Program dropped for ${currentPlayer.split(' ')[1]}`);
}


// ── EDIT ATHLETE PROGRAM ─────────────────────────────────────
let _editingProgId = null;

function editAthleteProgram(id) {
  const progs = athletePrograms[currentPlayer] || [];
  const prog  = progs.find(p => p.id === id);
  if (!prog) return;

  _editingProgId = id;

  document.getElementById('edit-prog-name').value  = prog.name  || '';
  document.getElementById('edit-prog-notes').value = prog.notes || '';

  const typeSel  = document.getElementById('edit-prog-type');
  const phaseSel = document.getElementById('edit-prog-phase');
  if (typeSel)  typeSel.value  = prog.type  || 'Session';
  if (phaseSel) phaseSel.value = prog.phase || 'In-Season';

  // Load content into both views
  const rendered = document.getElementById('edit-prog-rendered');
  const raw      = document.getElementById('edit-prog-raw');
  const isHTML   = (prog.content || '').trim().startsWith('<');

  if (rendered) {
    rendered.innerHTML = isHTML ? prog.content
      : '<pre style="font-family:DM Mono,monospace;font-size:11px;white-space:pre-wrap;">' + prog.content + '</pre>';
  }
  if (raw) raw.value = prog.content || '';

  // Default to rendered view
  editProgToggleView('rendered');
  openModal('editProgramModal');
}

function editProgToggleView(view) {
  const rendered    = document.getElementById('edit-prog-rendered');
  const raw         = document.getElementById('edit-prog-raw');
  const btnRendered = document.getElementById('edit-view-rendered');
  const btnRaw      = document.getElementById('edit-view-raw');
  if (!rendered || !raw) return;

  if (view === 'rendered') {
    // Sync raw → rendered if switching from raw
    if (raw.style.display !== 'none') {
      rendered.innerHTML = raw.value;
    }
    rendered.style.display = 'block';
    raw.style.display      = 'none';
    if (btnRendered) { btnRendered.style.background = 'rgba(59,122,196,0.3)'; btnRendered.style.borderColor = 'var(--blue)'; btnRendered.style.color = 'var(--blue)'; }
    if (btnRaw)      { btnRaw.style.background = 'rgba(255,255,255,0.06)';      btnRaw.style.borderColor = 'var(--border)'; btnRaw.style.color = 'var(--text3)'; }
  } else {
    // Sync rendered → raw if switching from rendered
    if (rendered.style.display !== 'none') {
      raw.value = rendered.innerHTML;
    }
    rendered.style.display = 'none';
    raw.style.display      = 'block';
    if (btnRaw)      { btnRaw.style.background = 'rgba(59,122,196,0.3)';      btnRaw.style.borderColor = 'var(--blue)'; btnRaw.style.color = 'var(--blue)'; }
    if (btnRendered) { btnRendered.style.background = 'rgba(255,255,255,0.06)'; btnRendered.style.borderColor = 'var(--border)'; btnRendered.style.color = 'var(--text3)'; }
  }
}

function saveEditedProgram() {
  if (!_editingProgId) return;
  const progs = athletePrograms[currentPlayer] || [];
  const prog  = progs.find(p => p.id === _editingProgId);
  if (!prog) return;

  // Pull values from form
  prog.name  = document.getElementById('edit-prog-name')?.value?.trim()  || prog.name;
  prog.notes = document.getElementById('edit-prog-notes')?.value?.trim() || '';
  prog.type  = document.getElementById('edit-prog-type')?.value  || prog.type;
  prog.phase = document.getElementById('edit-prog-phase')?.value || prog.phase;

  // Get content from whichever view is active
  const rendered = document.getElementById('edit-prog-rendered');
  const raw      = document.getElementById('edit-prog-raw');
  if (raw && raw.style.display !== 'none') {
    prog.content = raw.value;
  } else if (rendered) {
    prog.content = rendered.innerHTML;
  }

  prog.modified = new Date().toISOString();

  persistAthletePrograms();
  closeModal('editProgramModal');
  renderAthletePrograms();
  showStatus('✅ Program "' + prog.name + '" saved');
}


function renderAthletePrograms() {
  var r = renderAthleteProgramsCore();
  Hooks.emit('programs:athleteList');
  return r;
}
function renderAthleteProgramsCore() {
  const container = document.getElementById('athlete-programs-list');
  if (!container) return;
  const all    = (athletePrograms[currentPlayer] || []);
  const search = (document.getElementById('prog-search')?.value || '').toLowerCase();
  const progs  = search ? all.filter(p =>
    p.name.toLowerCase().includes(search) ||
    (p.notes||'').toLowerCase().includes(search) ||
    (p.phase||'').toLowerCase().includes(search)
  ) : all;

  // Programs built in Program Builder and assigned to this athlete live in My Programs (SAVED_PROGRAMS)
  const mine = (typeof SAVED_PROGRAMS !== 'undefined' ? SAVED_PROGRAMS : []).filter(p => p && !p.isTemplate && p.athlete === currentPlayer);
  // A draft that's been sent to him shows once — as the sent copy
  const sentSrc = mine.filter(p => p.isAssigned).map(p => String(p.sourceProgramId));
  const savedAll = mine.filter(p => p.isAssigned || sentSrc.indexOf(String(p.id)) < 0)
    .sort((a, b) => (b.isAssigned ? 1 : 0) - (a.isAssigned ? 1 : 0) || String(b.assignedDate || b.created || '').localeCompare(String(a.assignedDate || a.created || '')));
  const saved = search ? savedAll.filter(p => ((p.name||'') + ' ' + (p.notes||'') + ' ' + (p.mesoLabel||p.meso||'')).toLowerCase().includes(search)) : savedAll;
  const savedHTML = saved.map(p => {
    const dt = p.created ? new Date(p.created).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}) : '';
    const wk = p.pbState && p.pbState.weekData ? p.pbState.weekData.length + ' wk' : '';
    return `<div class="program-block" style="margin-bottom:12px;">
      <div class="block-header" style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
        <div style="flex:1;min-width:0;">
          <div style="font-family:'DM Mono',monospace;font-size:13px;font-weight:600;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escHtml(p.name||'Untitled')}</div>
          <div style="font-size:11px;margin-top:2px;display:flex;gap:8px;flex-wrap:wrap;">
            ${p.isAssigned ? `<span style="color:var(--green);font-weight:600;">● Sent${p.assignedDate ? ' · Week 1 ' + (typeof fmtDate === 'function' ? fmtDate(p.assignedDate) : p.assignedDate) : ''}</span>` : `<span style="color:#f59e0b;font-weight:600;">Draft</span>`}
            ${(typeof alBlocksForProgram === 'function' ? alBlocksForProgram(p) : []).map(x => `<span onclick="alOpenBlock('${jsq(x.key)}','${jsq(x.b.id)}')" title="Open in Annual Plan" style="color:#60a5fa;cursor:pointer;text-decoration:underline dotted;">📅 ${escHtml(alBlockLabel(x))}</span>`).join('')}
            <span style="color:var(--purple);">${escHtml(p.mesoLabel||p.meso||'')}</span>
            <span style="color:rgba(255,255,255,0.4);">${wk}${wk&&dt?' · ':''}${dt}</span>
          </div>
        </div>
        <div style="display:flex;gap:6px;align-items:center;">
          ${p.pbState && p.pbState.weekData && p.pbState.weekData.length ? `<button onclick="llPrint('${p.id}')" title="Print or save as PDF — up to 4 weeks per page" style="background:rgba(255,255,255,0.06);border:1px solid var(--border);border-radius:5px;padding:4px 10px;color:var(--text2);font-size:11px;cursor:pointer;">🖨 PDF</button>` : ''}
          ${p.isAssigned ? `<button onclick="llShare('${p.id}')" title="Text it, email it to yourself, or scan the QR" style="background:#22c55e;border:none;border-radius:5px;padding:4px 10px;color:#000;font-size:11px;font-weight:700;cursor:pointer;">📲 Send link</button>` : ''}
          ${p.isAssigned ? `<button onclick="llAthleteView('${p.id}')" title="See it exactly as he does" style="background:rgba(96,165,250,0.15);border:1px solid rgba(96,165,250,0.4);border-radius:5px;padding:4px 10px;color:#60a5fa;font-size:11px;cursor:pointer;">📱 Athlete view</button>` : ''}
          ${p.isAssigned && typeof peOpenLive === 'function' ? `<button onclick="peOpenLive('${p.id}')" title="Edit what he has on his phone" style="background:rgba(245,158,11,0.15);border:1px solid rgba(245,158,11,0.4);border-radius:5px;padding:4px 10px;color:#f59e0b;font-size:11px;cursor:pointer;">✏️ Live edit</button>` : ''}
          <button onclick="openProgram(${p.isAssigned && p.sourceProgramId && SAVED_PROGRAMS.some(x => String(x.id) === String(p.sourceProgramId)) ? p.sourceProgramId : p.id})" style="background:rgba(59,122,196,0.2);border:1px solid rgba(59,122,196,0.4);border-radius:5px;padding:4px 10px;color:var(--blue);font-size:11px;cursor:pointer;">Open</button>
          <button onclick="showPushProgramModal(${p.isAssigned && p.sourceProgramId && SAVED_PROGRAMS.some(x => String(x.id) === String(p.sourceProgramId)) ? p.sourceProgramId : p.id})" style="background:rgba(34,197,94,0.15);border:1px solid rgba(34,197,94,0.3);border-radius:5px;padding:4px 10px;color:var(--green);font-size:11px;cursor:pointer;">📤 Send</button>
          <button onclick="deleteProgram(${p.id});setTimeout(renderAthletePrograms,300)" title="Delete" style="background:rgba(204,52,51,0.15);border:1px solid rgba(204,52,51,0.3);border-radius:5px;padding:4px 8px;color:var(--red);font-size:11px;cursor:pointer;">✕</button>
        </div>
      </div>
    </div>`;
  }).join('');

  if (!progs.length && !saved.length) {
    container.innerHTML = `<div style="padding:40px;text-align:center;color:var(--text3);font-family:\'DM Mono\',monospace;font-size:13px;">
      No programs yet for ${currentPlayer.split(' ')[0]}.<br>
      <span style="font-size:11px;opacity:.6;">Generate a program in the builder and drop it here, or click ＋ Drop Program above.</span>
    </div>`;
    return;
  }

  const TYPE_COLOR = {Session:'var(--blue)',Week:'var(--green)',Meso:'var(--purple)'};
  const PHASE_COLOR = {'In-Season':'var(--red)','Pre-Season':'var(--yellow)','Off-Season':'var(--cyan)',
    Hypertrophy:'var(--blue)',Strength:'var(--green)',Power:'var(--yellow)',Restoration:'var(--text2)'};

  container.innerHTML = savedHTML + progs.map(p => {
    const dt = new Date(p.created).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});
    const tc = TYPE_COLOR[p.type] || 'var(--text2)';
    const pc = PHASE_COLOR[p.phase] || 'var(--text2)';
    // Check if content is HTML (from builder) or plain text
    const isHTML = p.content.trim().startsWith('<');

    return `<div class="program-block" style="margin-bottom:12px;" id="prog-card-${p.id}">
      <div class="block-header" style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;cursor:pointer;" onclick="toggleProgCard('${p.id}')">
        <div style="flex:1;min-width:0;">
          <div style="font-family:\'DM Mono\',monospace;font-size:13px;font-weight:600;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${p.name}</div>
          <div style="font-size:11px;margin-top:2px;display:flex;gap:8px;flex-wrap:wrap;">
            <span style="color:${tc};font-weight:600;">${p.type}</span>
            <span style="color:${pc};">${p.phase}</span>
            <span style="color:rgba(255,255,255,0.4);">${dt}</span>
          </div>
        </div>
        <div style="display:flex;gap:6px;align-items:center;">
          <button onclick="event.stopPropagation();scheduleProgram('${p.id}','${jsq(currentPlayer)}')" title="Add to Calendar"
            style="background:rgba(34,197,94,0.15);border:1px solid rgba(34,197,94,0.3);border-radius:5px;padding:4px 10px;color:var(--green);font-size:11px;cursor:pointer;">📅 Schedule</button>
          <button onclick="event.stopPropagation();loadProgToBuilder('${p.id}')" title="Load to Builder"
            style="background:rgba(59,122,196,0.2);border:1px solid rgba(59,122,196,0.4);border-radius:5px;padding:4px 10px;color:var(--blue);font-size:11px;cursor:pointer;">Load</button>
          ${(!p.pbState && isHTML) ? `<button onclick="event.stopPropagation();pbRecoverProgram('${p.id}')" title="Attempt to rebuild week-by-week structure from this program's content, so it can reopen with working week tabs"
            style="background:rgba(245,158,11,0.15);border:1px solid rgba(245,158,11,0.4);border-radius:5px;padding:4px 10px;color:#f59e0b;font-size:11px;cursor:pointer;">🔧 Recover Weeks</button>` : ''}
          <button onclick="event.stopPropagation();printAthleteProgram('${p.id}')" title="Print"
            style="background:rgba(255,255,255,0.06);border:1px solid var(--border);border-radius:5px;padding:4px 10px;color:var(--text2);font-size:11px;cursor:pointer;">🖨</button>
          <button onclick="event.stopPropagation();deleteAthleteProgram('${p.id}')" title="Delete"
            style="background:rgba(204,52,51,0.15);border:1px solid rgba(204,52,51,0.3);border-radius:5px;padding:4px 8px;color:var(--red);font-size:11px;cursor:pointer;">✕</button>
          <span style="color:rgba(255,255,255,0.3);font-size:14px;" id="prog-chevron-${p.id}">▼</span>
        </div>
      </div>
      ${p.notes ? `<div style="padding:8px 16px;background:var(--bg3);border-bottom:1px solid var(--border);font-size:11px;color:var(--text3);font-style:italic;">${p.notes}</div>` : ''}
      <div id="prog-body-${p.id}" style="display:none;padding:12px 16px;background:var(--bg2);">
        ${isHTML ? p.content : `<pre style="font-family:\'DM Mono\',monospace;font-size:11px;color:var(--text);white-space:pre-wrap;margin:0;">${p.content}</pre>`}
      </div>
    </div>`;
  }).join('');
}

function toggleProgCard(id) {
  const body    = document.getElementById('prog-body-'+id);
  const chevron = document.getElementById('prog-chevron-'+id);
  if (!body) return;
  const open = body.style.display !== 'none';
  body.style.display = open ? 'none' : 'block';
  if (chevron) chevron.textContent = open ? '▼' : '▲';
}

// Opening a saved program: pb:openSaved gates (e.g. "edit his live copy?") run first.
function loadProgToBuilder(id) {
  return Hooks.pass('pb:openSaved', this, arguments, loadProgToBuilderCore);
}
function loadProgToBuilderCore(id) {
  const progs = athletePrograms[currentPlayer] || [];
  const prog  = progs.find(p => p.id === id);
  if (!prog) return;

  // If this program has structured week/day/block data (built in the rich
  // grid builder), restore it there so week tabs and exercise editing work —
  // instead of just showing a flat, uneditable HTML snapshot.
  if (prog.pbState && prog.pbState.weekData && prog.pbState.weekData.length) {
    PB_STATE = JSON.parse(JSON.stringify(prog.pbState));
    if (PB_STATE.activeWeek >= PB_STATE.weekData.length) PB_STATE.activeWeek = 0;
    // Remember which program this is so edits (sync, field changes, etc.)
    // can be saved back into it directly, not just into a generic "recover
    // my session" slot that has no connection to this specific program.
    PB_LOADED_PROGRAM_ID = id;

    var navBtn = Array.prototype.slice.call(document.querySelectorAll('.nav-btn')).filter(function(b){ return b.textContent.indexOf('Program Builder')>=0; })[0];
    switchTab('program', navBtn);
    switchProgTab('builder', document.getElementById('ptab-builder'));

    var phaseEl = document.getElementById('pb-phase'); if (phaseEl) phaseEl.value = PB_STATE.phase || 'accumulation';
    var weeksEl = document.getElementById('pb-weeks'); if (weeksEl) weeksEl.value = PB_STATE.weeks || 4;
    var progEl  = document.getElementById('pb-progression'); if (progEl) progEl.value = PB_STATE.progression || 'linear';
    var nameEl  = document.getElementById('pb-program-name'); if (nameEl) nameEl.value = prog.name;
    if (PB_STATE.athlete === '(Sandbox)') { pbSetMode('sandbox'); }
    else { pbSetMode('athlete'); var athEl = document.getElementById('pb-athlete'); if (athEl) athEl.value = PB_STATE.athlete; }

    pbRenderWeekTabs();
    pbRenderDayGrid();
    if (typeof pbRenderWeekTargets === 'function') pbRenderWeekTargets();
    if (typeof pbCollapseSetup === 'function') pbCollapseSetup();
    showStatus(`✅ "${prog.name}" loaded into builder — use the week tabs to switch weeks`);
    return;
  }

  // No structured data (an older drop, or one built outside the grid
  // builder) — fall back to the flat read-only HTML view, same as before.
  document.querySelectorAll('.nav-btn, .sidebar-btn, [onclick*="switchTab"]').forEach(b => {
    if ((b.textContent||'').toLowerCase().includes('program builder') ||
        (b.getAttribute('onclick')||'').includes("'program'")) {
      b.click();
    }
  });
  setTimeout(() => {
    const out = document.getElementById('programOutput');
    if (out) {
      out.innerHTML = prog.content.trim().startsWith('<') ? prog.content
        : `<pre style="font-family:\'DM Mono\',monospace;font-size:12px;color:var(--text);white-space:pre-wrap;">${prog.content}</pre>`;
      afterGenerate();
      showStatus(`✅ "${prog.name}" loaded (read-only view — no week data was saved for this one)`);
    }
  }, 200);
}

// ══════════════════════════════════════════════════════════════════════════
// RECOVER STRUCTURED WEEK DATA FROM A FLAT PROGRAM SNAPSHOT
// ══════════════════════════════════════════════════════════════════════════
// Programs dropped before the pbState-capture fix only ever saved a flat,
// rendered HTML snapshot — no week/day/block/exercise objects underneath.
// This walks that snapshot's actual DOM (week headers, day headers, block
// labels, and the exercise tables) in document order and reconstructs a
// PB_STATE.weekData-shaped structure from it, so those older programs can
// be reopened with working week tabs instead of staying read-only forever.
// Best-effort: category tags and a couple of minor fields aren't present in
// the flat render and will come back blank — everything else (exercise
// names, sets, reps, load/distance, rest, notes, pairing) is recovered.
function pbParseFlatProgramHTML(html) {
  var container = document.createElement('div');
  container.innerHTML = html;

  var weekData = [];
  var curWeek = null, curDay = null, pendingSessionLabel = '';
  var DOW_RE = /^(Mon|Tue|Wed|Thu|Fri|Sat|Sun)\s*[·•]\s*(.+)$/;
  var WEEK_RE = /^Week\s+(\d+)\s*(?:[·•]\s*(Deload))?$/i;
  var SESSION_RE = /^—\s*(.+?)\s*—$/;

  var nodes = container.querySelectorAll('div, table');
  nodes.forEach(function(el) {
    if (el.tagName === 'TABLE') {
      if (!curDay) return; // stray table outside any recognized day — skip
      var rows = el.querySelectorAll('tbody tr');
      if (!rows.length) return;
      // Header row is the first <tr> (has <th> cells) — use its 5th column
      // label to tell a "Dist" (speed-type) block from a "Load" (lift-type) one.
      var headerCells = rows[0].querySelectorAll('th');
      var col5 = headerCells[4] ? headerCells[4].textContent.trim() : '';
      var isSpeed = /dist/i.test(col5);
      var exercises = [];
      for (var i = 1; i < rows.length; i++) {
        var cells = rows[i].querySelectorAll('td');
        if (cells.length < 7) continue;
        var ex = {
          pair: cells[0].textContent.trim(),
          name: cells[1].textContent.trim(),
          sets: cells[2].textContent.trim(),
          reps: cells[3].textContent.trim(),
          rest: cells[5].textContent.trim(),
          notes: cells[6].textContent.trim(),
        };
        if (isSpeed) ex.distance = cells[4].textContent.trim();
        else ex.load = cells[4].textContent.trim();
        if (ex.name) exercises.push(ex);
      }
      if (!exercises.length) return;
      var label = (pendingSessionLabel ? pendingSessionLabel + ' — ' : '') + (curDay._pendingBlockLabel || (isSpeed ? 'Speed Block' : 'Lift Block'));
      curDay.blocks.push({ blockType: isSpeed ? 'speed' : 'lift', label: label, exercises: exercises });
      curDay._pendingBlockLabel = '';
      return;
    }

    // DIV — only care about leaf divs (no element children), which are the
    // week/day/session/block-label markers. Container divs are skipped.
    if (el.children.length > 0) return;
    var txt = el.textContent.replace(/\s+/g, ' ').trim();
    if (!txt) return;

    var m;
    if ((m = txt.match(WEEK_RE))) {
      curWeek = { week: parseInt(m[1]), isDeload: !!m[2], days: [] };
      weekData.push(curWeek);
      curDay = null;
      pendingSessionLabel = '';
      return;
    }
    if (!curWeek) return; // ignore anything before the first week header

    if ((m = txt.match(DOW_RE))) {
      curDay = { day: m[1], label: m[2], blocks: [], _pendingBlockLabel: '' };
      curWeek.days.push(curDay);
      pendingSessionLabel = '';
      return;
    }
    if (!curDay) return; // ignore anything before the first day header in this week

    if ((m = txt.match(SESSION_RE))) {
      pendingSessionLabel = m[1];
      return;
    }

    // Anything else at this point is treated as the label for the block
    // whose table comes right after it.
    curDay._pendingBlockLabel = txt;
  });

  weekData = weekData.filter(function(w){ return w.days.length; });
  weekData.forEach(function(w) { w.days.forEach(function(d) { delete d._pendingBlockLabel; }); });
  return weekData;
}

function pbRecoverProgram(id) {
  const progs = athletePrograms[currentPlayer] || [];
  const prog  = progs.find(p => p.id === id);
  if (!prog) return;

  var weekData;
  try {
    weekData = pbParseFlatProgramHTML(prog.content);
  } catch(err) {
    console.error('[pbRecoverProgram]', err);
    alert('Could not parse this program\'s content: ' + err.message);
    return;
  }

  if (!weekData.length) {
    alert('Could not find any recognizable week/day/exercise structure in this program. It may use a different format than the recovery tool expects.');
    return;
  }

  var totalEx = weekData.reduce(function(s,w){ return s + w.days.reduce(function(s2,d){ return s2 + d.blocks.reduce(function(s3,b){ return s3+b.exercises.length; },0); },0); },0);
  if (!confirm('Recovered ' + weekData.length + ' week(s) with ' + totalEx + ' total exercises. This is a best-effort reconstruction — category tags and a few minor fields won\'t carry over, and it\'s worth reviewing once loaded. Save this structure to "' + prog.name + '" so it can reopen with working week tabs?')) return;

  prog.pbState = {
    athlete: currentPlayer,
    phase: 'custom',
    weeks: weekData.length,
    progression: 'linear',
    activeWeek: 0,
    weekData: weekData,
  };
  persistAthletePrograms();
  renderAthletePrograms();
  showStatus('✅ Recovered week structure for "' + prog.name + '" — click Load to open it in the builder');
}

function printAthleteProgram(id) {
  const progs = athletePrograms[currentPlayer] || [];
  const prog  = progs.find(p => p.id === id);
  if (!prog) return;
  const p    = PLAYERS[currentPlayer] || {};
  const live = computeLiveACWR(currentPlayer);
  const acwr = live ? live.acwr : (p.acwr || '—');
  const date = new Date(prog.created).toLocaleDateString('en-US',{weekday:'long',year:'numeric',month:'long',day:'numeric'});

  const win = window.open('','_blank','width=900,height=750');
  win.document.write(`<!DOCTYPE html><html><head>
  <title>${currentPlayer} — ${prog.name}\x3C/title>
  <link href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=DM+Sans:wght@400;500;600&family=DM+Mono&display=swap" rel="stylesheet">
  <style>
    *{box-sizing:border-box;margin:0;padding:0;}
    body{font-family:'DM Sans',sans-serif;background:#fff;color:#111;padding:28px 36px;font-size:13px;}
    .hdr{display:flex;align-items:flex-start;justify-content:space-between;padding-bottom:14px;border-bottom:3px solid #0E3386;margin-bottom:20px;}
    .logo-icon{width:40px;height:40px;background:#0E3386;border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:22px;color:#fff;}
    .org{font-family:'Bebas Neue',sans-serif;font-size:22px;letter-spacing:1px;color:#0E3386;}
    .dept{font-size:10px;color:#666;letter-spacing:.5px;text-transform:uppercase;}
    .aname{font-family:'Bebas Neue',sans-serif;font-size:36px;letter-spacing:2px;text-align:right;}
    .meta{font-size:11px;color:#666;text-align:right;margin-top:2px;}
    .stats{display:grid;grid-template-columns:repeat(4,1fr);border:1px solid #e0e0e0;border-radius:8px;overflow:hidden;margin-bottom:20px;}
    .stat{padding:10px 14px;border-right:1px solid #e0e0e0;}
    .stat:last-child{border-right:none;}
    .slabel{font-size:9px;text-transform:uppercase;letter-spacing:.8px;color:#888;margin-bottom:3px;}
    .sval{font-family:\'DM Mono\',monospace;font-size:18px;font-weight:500;}
    .prog-name{font-family:'Bebas Neue',sans-serif;font-size:22px;color:#0E3386;margin-bottom:4px;letter-spacing:1px;}
    .prog-meta{font-size:11px;color:#666;margin-bottom:16px;}
    .program-block{border:1px solid #e0e0e0;border-radius:8px;margin-bottom:14px;overflow:hidden;break-inside:avoid;}
    .block-header{background:#0E3386;color:#fff;padding:10px 16px;}
    .block-header *{color:#fff!important;}
    .block-body{padding:0;}
    .col-head{display:grid;grid-template-columns:2.5fr .5fr .7fr .8fr 1.2fr .7fr 1.5fr;background:#f8f8f8;border-bottom:1px solid #e0e0e0;}
    .col-head>div{padding:5px 10px;font-size:9px;font-weight:700;color:#888;letter-spacing:.5px;text-transform:uppercase;}
    .exercise-row{display:grid;grid-template-columns:2.5fr .5fr .7fr .8fr 1.2fr .7fr 1.5fr;border-top:1px solid #f0f0f0;}
    .exercise-row>div{padding:8px 10px;font-size:12px;}
    .rationale-box{margin:12px 16px;padding:10px 14px;background:#f0f4ff;border-left:3px solid #0E3386;border-radius:0 6px 6px 0;font-size:11px;color:#444;line-height:1.6;}
    .footer{margin-top:24px;padding-top:12px;border-top:1px solid #e0e0e0;display:flex;justify-content:space-between;font-size:10px;color:#aaa;}
    @media print{body{padding:16px 20px;}.no-print{display:none!important;}.program-block{break-inside:avoid;}}
  \x3C/style></head><body>
  <div class="no-print" style="background:#0E3386;color:#fff;padding:10px 20px;display:flex;gap:12px;align-items:center;margin:-28px -36px 20px;">
    <span style="font-family:\'DM Mono\',monospace;font-size:12px;flex:1;">${prog.name}</span>
    <button onclick="window.print()" style="background:#CC3433;border:none;color:#fff;padding:8px 20px;border-radius:6px;cursor:pointer;font-weight:600;">🖨 Print / Save PDF</button>
  </div>
  <div class="hdr">
    <div style="display:flex;align-items:center;gap:10px;">
      <div class="logo-icon" style="font-family:'Bebas Neue',sans-serif;letter-spacing:.04em;">MW</div>
      <div><div class="org">Mark Weisman</div><div class="dept">Strength &amp; Conditioning</div></div>
    </div>
    <div>
      <div class="aname">${currentPlayer}</div>
      <div class="meta">${posLabel(p)} &nbsp;·&nbsp; ${date}</div>
    </div>
  </div>
  <div class="stats">
    <div class="stat"><div class="slabel">ACWR</div><div class="sval">${typeof acwr==='number'?acwr.toFixed(3):acwr}</div></div>
    <div class="stat"><div class="slabel">Type</div><div class="sval" style="font-size:14px;">${prog.type}</div></div>
    <div class="stat"><div class="slabel">Phase</div><div class="sval" style="font-size:14px;">${prog.phase}</div></div>
  </div>
  <div class="prog-name">${prog.name}</div>
  ${prog.notes?`<div class="prog-meta" style="color:#0E3386;font-style:italic;">${prog.notes}</div>`:''}
  <div id="prog-content">
    ${prog.content.trim().startsWith('<') ? prog.content
      : `<pre style="font-family:\'DM Mono\',monospace;font-size:12px;white-space:pre-wrap;">${prog.content}</pre>`}
  </div>
  <div class="footer">
    <span>Mark Weisman S&amp;C — Confidential</span>
    <span>Created ${date}</span>
  </div>
  \x3Cscript>
    document.querySelectorAll('button,.no-print').forEach(el=>el.classList.add('no-print'));
    document.querySelectorAll('input,select').forEach(el=>{
      const s=document.createElement('span');s.textContent=el.value||'—';
      el.parentNode.replaceChild(s,el);
    });
    window.onload=()=>window.print();
  <\/script>
  </body></html>`);
  win.document.close();
}

function deleteAthleteProgram(id) {
  if (!confirm('Delete this program?')) return;
  athletePrograms[currentPlayer] = (athletePrograms[currentPlayer]||[]).filter(p=>p.id!==id);
  persistAthletePrograms();
  renderAthletePrograms();
}


