// js/app/03-grid-builder.js — part 3 of 21 of the dashboard core, split out of index.html
// Load order matters: index.html loads js/app/01 … 21 in order, where the inline script used to be.
// ══════════════════════════════════════════════════════════════════
// GRID BUILDER
// ══════════════════════════════════════════════════════════════════
const GRID_KEY = 'cubs_sc_grid_v1';

// Grid state
let gridState = {
  athlete: '',
  weeks: 4,         // total weeks in program
  weekOffset: 0,    // first week shown (0-indexed)
  viewWeeks: 2,     // how many weeks visible
  phases: [],       // [{name, color, startWeek, endWeek}] 1-indexed
  sessions: {},     // {'W1D1': {title, color, exercises:[{name,cat,video,sets,reps,load,tempo,rest,notes}]}}
  clipboard: null,  // copied session
};

function loadGridState() {
  try {
    const s = localStorage.getItem(GRID_KEY);
    if (s) Object.assign(gridState, JSON.parse(s));
  } catch(e) {}
}

function saveGridState() {
  try { localStorage.setItem(GRID_KEY, JSON.stringify(gridState)); } catch(e) {}
}

// Currently open session key
let gridActiveKey = null;

const PHASE_COLORS = [
  {bg:'rgba(34,197,94,0.25)',border:'rgba(34,197,94,0.6)',text:'#22c55e',label:'Foundation'},
  {bg:'rgba(239,68,68,0.25)',border:'rgba(239,68,68,0.6)',text:'#ef4444',label:'Build'},
  {bg:'rgba(245,158,11,0.25)',border:'rgba(245,158,11,0.6)',text:'#f59e0b',label:'Peak'},
  {bg:'rgba(168,85,247,0.25)',border:'rgba(168,85,247,0.6)',text:'#a855f7',label:'Taper'},
  {bg:'rgba(59,122,196,0.25)',border:'rgba(59,122,196,0.6)',text:'#3B7AC4',label:'Restoration'},
];
const DAY_LABELS = ['MON','TUE','WED','THU','FRI','SAT','SUN'];

function initGridBuilder() {
  loadGridState();

  // Populate athlete select
  const ath = document.getElementById('grid-athlete');
  if (ath && !ath.options.length) {
    Object.keys(PLAYERS).forEach(n=>{
      const o = document.createElement('option');
      o.value = n; o.textContent = n;
      ath.appendChild(o);
    });
    if (gridState.athlete) ath.value = gridState.athlete;
    else { gridState.athlete = ath.value; }
  }

  // Populate category filter
  const catSel = document.getElementById('grid-ex-cat');
  if (catSel && catSel.options.length === 1) {
    const cats = [...new Set(EXERCISE_DB.map(e=>e.cat))].sort();
    cats.forEach(c => {
      const o = document.createElement('option');
      o.value = c; o.textContent = c;
      catSel.appendChild(o);
    });
  }

  gridFilterExercises();
  renderGridView();
}

// ── EXERCISE SIDEBAR ──────────────────────────────────────────
function gridFilterExercises() {
  const q    = (document.getElementById('grid-ex-search')?.value||'').toLowerCase();
  const cat  = document.getElementById('grid-ex-cat')?.value || '';
  const list = document.getElementById('grid-ex-list');
  if (!list) return;

  const filtered = EXERCISE_DB.filter(e =>
    (!cat || e.cat === cat) &&
    (!q   || e.name.toLowerCase().includes(q) || e.cat.toLowerCase().includes(q))
  ).slice(0, 80);

  // Use data-idx to avoid any name escaping issues
  list.innerHTML = filtered.map((e,i) => {
    const idx = EXERCISE_DB.indexOf(e);
    return `<div
      draggable="true"
      data-ex-idx="${idx}"
      class="grid-lib-item"
      title="${e.cat}"
      style="padding:6px 8px;margin:2px 0;border-radius:5px;cursor:grab;border:1px solid transparent;font-family:'DM Sans',sans-serif;font-size:11px;color:var(--text);background:var(--bg3);user-select:none;transition:background .1s;"
      onmouseenter="this.style.background='var(--bg4)';this.style.borderColor='var(--border)'"
      onmouseleave="this.style.background='var(--bg3)';this.style.borderColor='transparent'">
      <div style="font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${e.name}</div>
      <div style="font-size:9px;color:var(--text3);margin-top:1px;">${e.cat}${e.video ? ' ▶' : ''}</div>
    </div>`;
  }).join('');

  // Event delegation — works for ANY exercise name including apostrophes/slashes
  list.onclick = (ev) => {
    const item = ev.target.closest('.grid-lib-item');
    if (!item) return;
    const ex = EXERCISE_DB[parseInt(item.dataset.exIdx)];
    if (ex) gsmAddExerciseByName(ex.name);
  };
  list.ondragstart = (ev) => {
    const item = ev.target.closest('.grid-lib-item');
    if (!item) return;
    const ex = EXERCISE_DB[parseInt(item.dataset.exIdx)];
    if (ex) { gridDragExName = ex.name; ev.dataTransfer.effectAllowed = 'copy'; }
  };
}
function gridDragStart(e, name) {
  gridDragExName = name;
  e.dataTransfer.effectAllowed = 'copy';
}

// ── GRID VIEW RENDER ─────────────────────────────────────────
function gridSetView(n) {
  gridState.viewWeeks = n;
  document.querySelectorAll('.grid-view-btn').forEach(b=>b.classList.remove('active'));
  document.getElementById('gv'+n)?.classList.add('active');
  renderGridView();
}

function gridChangeWeeks(dir) {
  gridState.weekOffset = Math.max(0, gridState.weekOffset + dir * gridState.viewWeeks);
  renderGridView();
}

function renderGridView() {
  const vw      = gridState.viewWeeks;
  const offset  = gridState.weekOffset;
  const endWk   = offset + vw;

  // Week label
  const lbl = document.getElementById('grid-week-label');
  if (lbl) lbl.textContent = vw===1 ? `Week ${offset+1}` : `Week ${offset+1}–${endWk}`;

  // Ensure enough weeks exist
  if (endWk > gridState.weeks) gridState.weeks = endWk;

  // Phase banners
  renderGridPhases(offset, vw);

  // Day headers — 1 label col + 7 day cols
  const headers = document.getElementById('grid-day-headers');
  if (headers) {
    headers.style.gridTemplateColumns = `48px repeat(7, 1fr)`;
    headers.innerHTML = `<div style="padding:6px 4px;font-size:9px;color:var(--text3);text-align:center;"></div>` +
      DAY_LABELS.map(d=>`<div style="padding:6px 4px;font-size:9px;font-weight:700;color:var(--text3);text-align:center;font-family:\'DM Mono\',monospace;letter-spacing:.5px;">${d}</div>`).join('');
  }

  // Body rows
  const body = document.getElementById('grid-body');
  if (!body) return;
  body.innerHTML = '';

  for (let wi = offset; wi < endWk; wi++) {
    const weekNum = wi + 1;
    const row = document.createElement('div');
    row.style.cssText = 'display:grid;grid-template-columns:48px repeat(7,1fr);border-bottom:1px solid rgba(255,255,255,0.05);min-height:120px;';

    // Week label
    const wlabel = document.createElement('div');
    wlabel.style.cssText = 'display:flex;align-items:center;justify-content:center;border-right:1px solid var(--border);background:var(--bg2);';
    wlabel.innerHTML = `<div style="transform:rotate(-90deg);font-family:\'DM Mono\',monospace;font-size:9px;color:var(--text3);white-space:nowrap;letter-spacing:.5px;">WK ${weekNum}</div>`;
    row.appendChild(wlabel);

    // 7 day cells
    for (let di = 1; di <= 7; di++) {
      const key     = `W${weekNum}D${di}`;
      const session = gridState.sessions[key];
      const cell    = document.createElement('div');
      cell.style.cssText = 'border-right:1px solid rgba(255,255,255,0.04);padding:6px;position:relative;min-height:120px;transition:background .15s;cursor:pointer;';
      cell.dataset.key  = key;

      cell.addEventListener('dragover', e => { e.preventDefault(); cell.style.background='rgba(59,122,196,0.12)'; });
      cell.addEventListener('dragleave', () => { cell.style.background=''; });
      cell.addEventListener('drop', e => {
        e.preventDefault();
        cell.style.background = '';
        if (gridDragExName) gridDropExerciseToCell(key, gridDragExName);
      });
      cell.addEventListener('click', () => gridOpenSession(key));
      cell.addEventListener('mouseenter', () => { if(!session) cell.style.background='rgba(255,255,255,0.02)'; });
      cell.addEventListener('mouseleave', () => { if(!session) cell.style.background=''; });

      if (session) {
        const color = session.color || 'var(--blue)';
        const allExercises = (session.blocks||[{exercises:session.exercises||[]}]).flatMap(b=>b.exercises||[]);
        cell.style.background = 'rgba(59,122,196,0.06)';
        cell.innerHTML = `
          <div style="font-family:'Bebas Neue',sans-serif;font-size:13px;letter-spacing:.5px;color:${color};margin-bottom:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
            ${session.title||'Session'}
          </div>
          ${(session.blocks||[]).map(b=>`
            <div style="font-size:8px;color:rgba(255,255,255,0.35);font-family:\'DM Mono\',monospace;text-transform:uppercase;letter-spacing:.3px;margin:2px 0 1px;">${b.label} ${b.tag}</div>
            ${(b.exercises||[]).slice(0,2).map(ex=>`
              <div style="font-size:9px;color:var(--text3);font-family:\'DM Mono\',monospace;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin:1px 0 1px 6px;">
                ${ex.name} <span style="color:var(--text2);">${ex.sets||''}${ex.reps?'×'+ex.reps:''}</span>
              </div>
            `).join('')}
          `).slice(0,3).join('')}
          ${allExercises.length > 6 ? `<div style="font-size:9px;color:var(--text3);margin-top:2px;">+${allExercises.length-6} more exercises</div>` : ''}
          <div style="position:absolute;top:4px;right:4px;display:flex;gap:4px;">
            <button onclick="event.stopPropagation();gridCopySession('${key}')" title="Copy"
              style="background:rgba(255,255,255,0.06);border:none;border-radius:3px;color:var(--text3);font-size:9px;padding:2px 5px;cursor:pointer;">⎘</button>
            <button onclick="event.stopPropagation();gridDeleteSessionKey('${key}')" title="Delete"
              style="background:rgba(204,52,51,0.15);border:none;border-radius:3px;color:var(--red);font-size:9px;padding:2px 5px;cursor:pointer;">✕</button>
          </div>
        `;
      } else {
        // Paste target if clipboard active
        if (gridState.clipboard) {
          cell.innerHTML = `<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;opacity:0;transition:opacity .15s;" class="paste-hint">
            <div style="background:rgba(59,122,196,0.3);border:1px dashed rgba(59,122,196,0.6);border-radius:6px;padding:6px 10px;font-size:10px;color:var(--blue);">📋 Paste</div>
          </div>`;
          cell.addEventListener('mouseenter', ()=>cell.querySelector('.paste-hint')?.style.setProperty('opacity','1'));
          cell.addEventListener('mouseleave', ()=>cell.querySelector('.paste-hint')?.style.setProperty('opacity','0'));
          cell.addEventListener('click', (e) => { e.stopPropagation(); gridPasteSession(key); });
          cell.removeEventListener('click', () => gridOpenSession(key));
          cell.onclick = () => gridPasteSession(key);
        } else {
          cell.innerHTML = `<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;opacity:0;transition:opacity .15s;" class="add-hint">
            <div style="font-size:18px;color:rgba(255,255,255,0.15);">＋</div>
          </div>`;
          cell.addEventListener('mouseenter', ()=>cell.querySelector('.add-hint')?.style.setProperty('opacity','1'));
          cell.addEventListener('mouseleave', ()=>cell.querySelector('.add-hint')?.style.setProperty('opacity','0'));
        }
      }

      row.appendChild(cell);
    }

    body.appendChild(row);
  }

  // Clipboard banner
  const existing = document.getElementById('grid-clipboard-banner');
  if (existing) existing.remove();
  if (gridState.clipboard) {
    const banner = document.createElement('div');
    banner.id = 'grid-clipboard-banner';
    banner.style.cssText = 'position:sticky;bottom:0;left:0;right:0;background:rgba(14,51,134,0.95);border-top:1px solid var(--blue);padding:8px 16px;display:flex;align-items:center;gap:10px;z-index:100;backdrop-filter:blur(8px);';
    banner.innerHTML = `
      <span style="font-family:\'DM Mono\',monospace;font-size:11px;color:var(--blue);">📋 "${gridState.clipboard.title||'Session'}" copied — click any empty day to paste</span>
      <button onclick="gridState.clipboard=null;renderGridView()" style="margin-left:auto;background:none;border:1px solid rgba(255,255,255,0.2);border-radius:4px;color:var(--text3);font-size:10px;padding:3px 8px;cursor:pointer;">✕ Cancel</button>
    `;
    body.appendChild(banner);
  }
}

function renderGridPhases(offset, vw) {
  const container = document.getElementById('grid-phases');
  if (!container) return;
  // Build grid columns: 48px week label + 7 day cols per week * vw weeks
  const totalDayCols = 7 * vw;
  container.style.cssText = `min-height:28px;border-bottom:1px solid var(--border);position:relative;background:var(--bg2);display:grid;grid-template-columns:48px repeat(${totalDayCols},1fr);`;
  container.innerHTML = '<div></div>'; // spacer for week label col

  // For each visible day slot, check if it falls in a phase
  for (let wi = 0; wi < vw; wi++) {
    const weekNum = offset + wi + 1;
    for (let di = 1; di <= 7; di++) {
      const phase = gridState.phases.find(p => weekNum >= p.startWeek && weekNum <= p.endWeek);
      const div = document.createElement('div');
      if (phase) {
        const isStart = (weekNum === phase.startWeek && di === 1);
        const isEnd   = (weekNum === phase.endWeek   && di === 7);
        div.style.cssText = `background:${phase.color.bg};border-top:2px solid ${phase.color.border};height:100%;`;
        if (isStart) div.innerHTML = `<span style="font-size:9px;font-weight:700;color:${phase.color.text};padding:4px 6px;display:block;font-family:\'DM Mono\',monospace;letter-spacing:.5px;">${phase.name}</span>`;
      }
      container.appendChild(div);
    }
  }
}

// ── PHASES ────────────────────────────────────────────────────
function gridAddPhase() {
  const name  = prompt('Phase name (e.g. Foundation):');
  if (!name) return;
  const start = parseInt(prompt('Start week:')) || 1;
  const end   = parseInt(prompt('End week:'))   || start + 1;
  const ci    = gridState.phases.length % PHASE_COLORS.length;
  gridState.phases.push({ name, startWeek:start, endWeek:end, color: PHASE_COLORS[ci] });
  saveGridState();
  renderGridView();
}

// ── COPY / PASTE ─────────────────────────────────────────────
function gridCopySession(key) {
  const session = gridState.sessions[key];
  if (!session) return;
  gridState.clipboard = JSON.parse(JSON.stringify(session));
  renderGridView();
  showStatus(`📋 Copied "${session.title||'Session'}" — click any empty day to paste`);
}

function gridPasteSession(key) {
  if (!gridState.clipboard) return;
  gridState.sessions[key] = JSON.parse(JSON.stringify(gridState.clipboard));
  saveGridState();
  renderGridView();
  showStatus(`✅ Pasted to ${key}`);
}

function gridDeleteSessionKey(key) {
  if (!confirm(`Delete session ${key}?`)) return;
  delete gridState.sessions[key];
  saveGridState();
  renderGridView();
}

// ── DROP EXERCISE FROM SIDEBAR ────────────────────────────────
function gridDropExerciseToCell(key, exName) {
  if (!gridState.sessions[key]) {
    gridState.sessions[key] = { title:'', color:'var(--blue)', exercises:[] };
  }
  const ex = EXERCISE_DB.find(e => e.name === exName);
  gridState.sessions[key].exercises.push({
    name: exName, cat: ex?.cat||'', video: ex?.video||'',
    sets:'', reps:'', load:'', tempo:'', rest:'', notes:''
  });
  saveGridState();
  renderGridView();
  gridOpenSession(key);
}

// ── SESSION EDITOR MODAL ──────────────────────────────────────
function gridOpenSession(key) {
  console.log('[gridOpen] setting gridActiveKey to:', key);
  gridActiveKey = key;
  const session = gridState.sessions[key] || { title:'', color:'var(--blue)', exercises:[] };
  if (!gridState.sessions[key]) gridState.sessions[key] = session;

  const modal   = document.getElementById('grid-session-modal');
  const overlay = document.getElementById('grid-session-overlay');
  modal.style.cssText = modal.style.cssText; // force reflow
  modal.style.display   = 'flex';
  modal.style.flexDirection = 'column';

  // Parse week/day from key e.g. W2D5
  const m = key.match(/W(\d+)D(\d+)/);
  const weekNum = m?.[1]||'?', dayNum = m?.[2]||'?';
  const dayName = DAY_LABELS[(parseInt(dayNum)-1)%7]||'';

  document.getElementById('gsm-title').value = session.title || '';
  document.getElementById('gsm-meta').textContent = `Week ${weekNum} · ${dayName}`;
  // Reset dropdowns
  gsmPopulateCatDropdown();
  const catSel = document.getElementById('gsm-cat-sel');
  const exSel  = document.getElementById('gsm-ex-sel');
  if (catSel) catSel.value = '';
  if (exSel)  exSel.innerHTML = '<option value="">— Exercise —</option>';
  const searchInp = document.getElementById('gsm-ex-search');
  if (searchInp) searchInp.value = '';
  const results = document.getElementById('gsm-ex-results');
  if (results) results.style.display = 'none';

  // Color picker buttons
  const COLOR_OPTS = [
    {val:'var(--blue)',  hex:'#3B7AC4'},
    {val:'var(--green)', hex:'#22c55e'},
    {val:'var(--red)',   hex:'#CC3433'},
    {val:'var(--yellow)',hex:'#f59e0b'},
    {val:'var(--purple)',hex:'#a855f7'},
    {val:'var(--cyan)',  hex:'#06b6d4'},
  ];
  // render exercises
  gsmRenderExercises();
}

function gridCloseSession() {
  console.log('[gridClose] closing, gridActiveKey was:', gridActiveKey);
  // Auto-save on close — flush inputs first
  if (gridActiveKey) {
    gsmFlushInputs();
    const title = document.getElementById('gsm-title')?.value?.trim();
    if (gridState.sessions[gridActiveKey]) {
      gridState.sessions[gridActiveKey].title = title || 'Session';
    }
    saveGridState();
  }
  const gsmModal = document.getElementById('grid-session-modal');
  if (gsmModal) gsmModal.style.display = 'none';
  gridActiveKey = null;
  renderGridView();
}

function gridSaveSession() {
  if (!gridActiveKey) return;
  gsmFlushInputs(); // commit all input values before saving
  const title = document.getElementById('gsm-title')?.value?.trim();
  if (gridState.sessions[gridActiveKey]) {
    gridState.sessions[gridActiveKey].title = title || 'Session';
  }
  saveGridState();
  gridCloseSession();
}

function gridDeleteSession() {
  if (!gridActiveKey) return;
  if (!confirm('Delete this session?')) return;
  delete gridState.sessions[gridActiveKey];
  saveGridState();
  gridCloseSession();
}

// ── SESSION EXERCISE LIST ─────────────────────────────────────
function gsmMigrateToBlocks(session) {
  // Migrate old flat exercises array to blocks structure
  if (!session.blocks) {
    session.blocks = [{
      label: 'A',
      tag:   session.exercises?.length ? 'Main Work' : 'Block A',
      exercises: session.exercises || []
    }];
    delete session.exercises;
  }
}

function gsmUpdateBlockSelect() {
  const sel = document.getElementById('gsm-active-block');
  if (!sel || !gridActiveKey) return;
  const session = gridState.sessions[gridActiveKey];
  if (!session) return;
  gsmMigrateToBlocks(session);
  const blocks = session.blocks;
  sel.innerHTML = blocks.map((b,i) =>
    `<option value="${i}">${b.label} — ${b.tag}</option>`
  ).join('');
}

function gsmAddBlock() {
  if (!gridActiveKey) return;
  const session = gridState.sessions[gridActiveKey];
  if (!session) return;
  gsmMigrateToBlocks(session);
  const tag = prompt('Block name (e.g. Primary, Supplemental, Core):') || 'Block';
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const label   = letters[session.blocks.length] || (session.blocks.length+1).toString();
  session.blocks.push({ label, tag, exercises: [] });
  gsmUpdateBlockSelect();
  // Select the new block
  const sel = document.getElementById('gsm-active-block');
  if (sel) sel.value = session.blocks.length - 1;
  gsmRenderExercises();
}

function gsmRenderExercises() {
  const container = document.getElementById('gsm-exercises');
  if (!container || !gridActiveKey) return;
  const session = gridState.sessions[gridActiveKey];
  if (!session) return;
  gsmMigrateToBlocks(session);
  gsmUpdateBlockSelect();

  const blocks = session.blocks;
  if (!blocks.length || blocks.every(b => !(b.exercises||[]).length)) {
    container.innerHTML = `<div style="padding:30px;text-align:center;color:var(--text3);font-size:12px;font-family:\'DM Mono\',monospace;">
      <div style="font-size:24px;margin-bottom:8px;opacity:.3;">📋</div>
      Search for exercises above or drag from the library<br>
      <span style="font-size:10px;opacity:.6;">Click ＋ Block to add a new training block</span>
    </div>`;
    return;
  }

  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

  container.innerHTML = blocks.map((block, bi) => {
    const exHTML = block.exercises.map((ex, ei) => `
      <div style="background:var(--bg1);border:1px solid rgba(255,255,255,0.06);border-radius:6px;margin-bottom:6px;overflow:hidden;">
        <div style="display:flex;align-items:center;gap:8px;padding:7px 10px;border-bottom:1px solid rgba(255,255,255,0.05);">
          <div style="font-family:\'DM Mono\',monospace;font-size:10px;color:var(--text3);min-width:16px;">${bi+1}${ei+1}</div>
          <div style="flex:1;font-size:12px;font-weight:600;color:var(--text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${ex.name}</div>
          <div style="font-size:9px;color:var(--text3);flex-shrink:0;max-width:80px;overflow:hidden;text-overflow:ellipsis;">${ex.cat||''}</div>
          ${ex.video ? `<a href="${ex.video}" target="_blank" style="color:var(--red);font-size:11px;text-decoration:none;flex-shrink:0;" title="Watch video">▶</a>` : ''}
          <button onclick="gsmCopyEx(${bi},${ei})" style="background:none;border:none;color:var(--text3);cursor:pointer;font-size:11px;padding:0 2px;flex-shrink:0;" title="Copy exercise">⎘</button>
          <button onclick="gsmRemoveEx(${bi},${ei})" style="background:none;border:none;color:var(--text3);cursor:pointer;font-size:12px;padding:0 2px;flex-shrink:0;" title="Remove">✕</button>
        </div>
        <div style="display:grid;grid-template-columns:repeat(6,1fr);gap:4px;padding:6px 8px;">
          ${['sets','reps','load','tempo','rest','notes'].map((field,fi) => `
            <div>
              <div style="font-size:8px;color:var(--text3);margin-bottom:2px;text-transform:uppercase;letter-spacing:.3px;font-family:\'DM Mono\',monospace;">${['Sets','Reps','Load','Tempo','Rest','Notes'][fi]}</div>
              <input type="text" value="${ex[field]||''}"
                placeholder="${['4','6','70%','3-1-1-0','90s',''][fi]}"
                data-bi="${bi}" data-ei="${ei}" data-field="${field}"
                onfocus="field==='tempo'?showTempoTooltip(this):field==='rest'?showRestTooltip(this):null"
                onblur="hideTempoTooltip();hideRestTooltip()"
                oninput="field==='tempo'?showTempoTooltip(this):field==='rest'?showRestTooltip(this):null"
                oninput="gsmUpdateEx(${bi},${ei},'${field}',this.value)"
                style="width:100%;background:var(--bg2);border:1px solid var(--border);border-radius:3px;color:var(--text);font-family:\'DM Mono\',monospace;font-size:10px;padding:3px 5px;box-sizing:border-box;outline:none;"
                onfocus="this.style.borderColor='var(--blue)'" onblur="this.style.borderColor='var(--border)'">
            </div>
          `).join('')}
        </div>
      </div>
    `).join('');

    return `
      <div style="margin-bottom:12px;" id="gsm-block-${bi}">
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;padding:6px 8px;background:var(--bg3);border-radius:6px;border:1px solid var(--border);">
          <div style="background:var(--blue);color:#fff;font-family:'Bebas Neue',sans-serif;font-size:16px;width:24px;height:24px;border-radius:4px;display:flex;align-items:center;justify-content:center;flex-shrink:0;">${block.label}</div>
          <input value="${block.tag}"
            data-block-tag="${bi}"
            oninput="gsmUpdateBlockTag(${bi},this.value)"
            style="flex:1;background:transparent;border:none;color:var(--text);font-weight:600;font-size:13px;outline:none;"
            placeholder="Block name…">
          <button onclick="gsmAddExToBlock(${bi})" title="Add exercise to this block"
            style="background:rgba(34,197,94,0.15);border:1px solid rgba(34,197,94,0.3);border-radius:4px;color:var(--green);font-size:10px;padding:3px 8px;cursor:pointer;">+ Ex</button>
          <button onclick="gsmCopyBlock(${bi})" title="Copy block"
            style="background:rgba(59,122,196,0.12);border:none;border-radius:4px;color:var(--blue);font-size:10px;padding:3px 8px;cursor:pointer;">⎘</button>
          <button onclick="gsmMoveBlock(${bi},-1)" title="Move up"
            style="background:rgba(255,255,255,0.06);border:none;border-radius:4px;color:var(--text3);font-size:10px;padding:3px 6px;cursor:pointer;">↑</button>
          <button onclick="gsmMoveBlock(${bi},1)" title="Move down"
            style="background:rgba(255,255,255,0.06);border:none;border-radius:4px;color:var(--text3);font-size:10px;padding:3px 6px;cursor:pointer;">↓</button>
          <button onclick="gsmDeleteBlock(${bi})" title="Delete block"
            style="background:rgba(204,52,51,0.12);border:none;border-radius:4px;color:var(--red);font-size:10px;padding:3px 8px;cursor:pointer;">✕</button>
        </div>
        ${exHTML || `<div style="padding:10px;text-align:center;color:var(--text3);font-size:10px;border:1px dashed rgba(255,255,255,0.1);border-radius:5px;cursor:pointer;display:flex;gap:8px;justify-content:center;" onclick="gsmFocusSearchForBlock(${bi})">
      <span>+ Search or drag exercises above</span>
      ${window._gsmClipboard ? `<span onclick="event.stopPropagation();gsmPasteToBlock(${bi})" style="color:var(--blue);cursor:pointer;">📋 Paste</span>` : ''}
    </div>`}
    ${window._gsmClipboard && exHTML ? `<button onclick="gsmPasteToBlock(${bi})" style="width:100%;margin-top:4px;background:rgba(59,122,196,0.1);border:1px dashed rgba(59,122,196,0.3);border-radius:4px;color:var(--blue);font-size:10px;padding:4px;cursor:pointer;">📋 Paste Exercise</button>` : ''}
      </div>
    `;
  }).join('');
}

function gsmUpdateBlockTag(bi, val) {
  if (!gridActiveKey || !gridState.sessions[gridActiveKey]) return;
  const blocks = gridState.sessions[gridActiveKey].blocks;
  if (blocks[bi]) blocks[bi].tag = val;
}

function gsmDeleteBlock(bi) {
  if (!gridActiveKey || !gridState.sessions[gridActiveKey]) return;
  if (!confirm('Delete this block and all its exercises?')) return;
  gsmFlushInputs();
  gridState.sessions[gridActiveKey].blocks.splice(bi, 1);
  gsmRenderExercises();
}

function gsmAddExToBlock(bi) {
  // Set the active block dropdown and focus search
  const sel = document.getElementById('gsm-active-block');
  if (sel) sel.value = bi;
  document.getElementById('gsm-ex-search')?.focus();
}

function gsmFocusSearchForBlock(bi) {
  const sel = document.getElementById('gsm-active-block');
  if (sel) sel.value = bi;
  document.getElementById('gsm-ex-search')?.focus();
}

function gsmUpdateEx(bi, ei, field, val) {
  if (!gridActiveKey || !gridState.sessions[gridActiveKey]) return;
  const blocks = gridState.sessions[gridActiveKey].blocks;
  if (blocks[bi]?.exercises[ei]) blocks[bi].exercises[ei][field] = val;
}

// Flush all current DOM input values to gridState before any re-render
function gsmFlushInputs() {
  if (!gridActiveKey || !gridState.sessions[gridActiveKey]) return;
  const blocks = gridState.sessions[gridActiveKey].blocks;
  const container = document.getElementById('gsm-exercises');
  if (!container) return;
  const fields = ['sets','reps','load','tempo','rest','notes'];
  blocks.forEach((block, bi) => {
    (block.exercises || []).forEach((ex, ei) => {
      fields.forEach((field, fi) => {
        const inputs = container.querySelectorAll(`[data-bi="${bi}"][data-ei="${ei}"][data-field="${field}"]`);
        inputs.forEach(inp => { ex[field] = inp.value; });
      });
    });
  });
  // Also flush block tags
  blocks.forEach((block, bi) => {
    const tagInput = container.querySelector(`[data-block-tag="${bi}"]`);
    if (tagInput) block.tag = tagInput.value;
  });
}

function gsmRemoveEx(bi, ei) {
  if (!gridActiveKey || !gridState.sessions[gridActiveKey]) return;
  gsmFlushInputs();
  gridState.sessions[gridActiveKey].blocks[bi]?.exercises.splice(ei, 1);
  gsmRenderExercises();
}

// ── Category / Exercise dropdown population ──
// ── Unified combobox state ──
let _gsmHighlightIdx = -1;
let _gsmFilteredResults = [];

function gsmPopulateCatDropdown() { /* no-op — replaced by combobox */ }
function gsmOnCatChange() { /* no-op */ }
function gsmOnExChange() { /* no-op */ }
function gsmAddFromDropdown() { gsmAddFromSearch(); }

function gsmSearchExercises() {
  const inp = document.getElementById('gsm-ex-search');
  const q = (inp?.value || '').trim().toLowerCase();
  const results = document.getElementById('gsm-ex-results');
  if (!results) return;

  // If empty, show all exercises grouped by category
  let matches;
  if (!q) {
    matches = [...EXERCISE_DB].sort((a,b) => (a.cat||'').localeCompare(b.cat||'') || a.name.localeCompare(b.name));
  } else {
    // Score: name starts-with > name contains > cat contains
    matches = EXERCISE_DB
      .map(e => {
        const n = e.name.toLowerCase(), c = (e.cat||'').toLowerCase();
        let score = 0;
        if (n.startsWith(q)) score = 3;
        else if (n.includes(q)) score = 2;
        else if (c.includes(q)) score = 1;
        return { e, score };
      })
      .filter(x => x.score > 0)
      .sort((a,b) => b.score - a.score || a.e.name.localeCompare(b.e.name))
      .map(x => x.e);
  }

  _gsmFilteredResults = matches.slice(0, 40);
  _gsmHighlightIdx = _gsmFilteredResults.length > 0 ? 0 : -1;

  if (!_gsmFilteredResults.length) { results.style.display = 'none'; return; }
  results.style.display = 'block';
  gsmRenderSearchResults();
}

function gsmRenderSearchResults() {
  const results = document.getElementById('gsm-ex-results');
  if (!results) return;
  let lastCat = null;
  const q = (document.getElementById('gsm-ex-search')?.value || '').trim().toLowerCase();

  results.innerHTML = _gsmFilteredResults.map((e, i) => {
    let catHeader = '';
    if (!q && e.cat !== lastCat) {
      lastCat = e.cat;
      catHeader = `<div style="padding:4px 10px 2px;font-size:9px;text-transform:uppercase;letter-spacing:1px;color:var(--text3);background:var(--bg1);position:sticky;top:0;">${e.cat || 'Other'}</div>`;
    }
    const highlighted = i === _gsmHighlightIdx;
    const qIdx = e.name.toLowerCase().indexOf(q.toLowerCase());
    const nameHtml = (q && qIdx >= 0)
      ? e.name.slice(0,qIdx) + '<b style="color:var(--blue)">' + e.name.slice(qIdx, qIdx+q.length) + '</b>' + e.name.slice(qIdx+q.length)
      : e.name;
    return catHeader + `<div
      data-ri="${i}"
      style="padding:6px 10px;cursor:pointer;border-bottom:1px solid rgba(255,255,255,0.04);font-size:11px;display:flex;align-items:center;gap:8px;background:${highlighted ? 'var(--bg4)' : ''}"
      onmouseenter="gsmSetHighlight(${i})" onmouseleave=""
      onmousedown="gsmPickResult(${i})">
      <div style="flex:1;">
        <span style="color:var(--text);font-weight:600;">${nameHtml}</span>
        ${q ? `<span style="color:var(--text3);font-size:9px;margin-left:6px;">${e.cat}</span>` : ''}
        ${e.video ? ' <span style="color:var(--red);font-size:9px;">▶</span>' : ''}
      </div>
    </div>`;
  }).join('');
}

function gsmSetHighlight(i) {
  _gsmHighlightIdx = i;
  gsmRenderSearchResults();
}

function gsmPickResult(i) {
  const ex = _gsmFilteredResults[i];
  if (!ex) return;
  gsmAddExerciseByName(ex.name);
  const inp = document.getElementById('gsm-ex-search');
  if (inp) inp.value = '';
  const results = document.getElementById('gsm-ex-results');
  if (results) results.style.display = 'none';
  _gsmFilteredResults = [];
  _gsmHighlightIdx = -1;
}

function gsmSearchKeydown(e) {
  const results = document.getElementById('gsm-ex-results');
  if (!results || results.style.display === 'none') {
    if (e.key === 'ArrowDown' || e.key === 'Enter') { gsmSearchExercises(); return; }
    return;
  }
  if (e.key === 'ArrowDown') {
    e.preventDefault();
    _gsmHighlightIdx = Math.min(_gsmHighlightIdx + 1, _gsmFilteredResults.length - 1);
    gsmRenderSearchResults();
    // Scroll highlighted item into view
    const el = results.querySelector(`[data-ri="${_gsmHighlightIdx}"]`);
    if (el) el.scrollIntoView({ block: 'nearest' });
  } else if (e.key === 'ArrowUp') {
    e.preventDefault();
    _gsmHighlightIdx = Math.max(_gsmHighlightIdx - 1, 0);
    gsmRenderSearchResults();
    const el = results.querySelector(`[data-ri="${_gsmHighlightIdx}"]`);
    if (el) el.scrollIntoView({ block: 'nearest' });
  } else if (e.key === 'Enter') {
    e.preventDefault();
    if (_gsmHighlightIdx >= 0) gsmPickResult(_gsmHighlightIdx);
  } else if (e.key === 'Escape') {
    results.style.display = 'none';
  }
}

function gsmAddFromSearch() {
  if (_gsmHighlightIdx >= 0 && _gsmFilteredResults[_gsmHighlightIdx]) {
    gsmPickResult(_gsmHighlightIdx);
  } else {
    const q = document.getElementById('gsm-ex-search')?.value.trim();
    if (!q) { showStatus('Type an exercise name to search'); return; }
    // Exact or first match
    const match = EXERCISE_DB.find(e => e.name.toLowerCase() === q.toLowerCase())
      || EXERCISE_DB.find(e => e.name.toLowerCase().includes(q.toLowerCase()));
    if (match) {
      gsmAddExerciseByName(match.name);
      document.getElementById('gsm-ex-search').value = '';
      document.getElementById('gsm-ex-results').style.display = 'none';
    } else {
      showStatus('No exercise found matching "' + q + '"');
    }
  }
}

// ── Paste from Excel / Google Sheets ──
function gsmHandlePaste(event) {
  event.preventDefault();
  const text = (event.clipboardData || window.clipboardData).getData('text');
  if (!text.trim()) return;

  const lines = text.trim().split('\n').map(function(l){return l.replace(/\r$/,'');});
  let added = 0, skipped = 0;

  lines.forEach(line => {
    if (!line.trim()) return;
    // Split on tab (Excel/Sheets default) or pipe
    const cols = line.split(/	|\|/).map(c => c.trim());
    const rawName = cols[0] || '';
    if (!rawName) return;

    // Fuzzy match against exercise DB
    const match = EXERCISE_DB.find(e => e.name.toLowerCase() === rawName.toLowerCase())
      || EXERCISE_DB.find(e => e.name.toLowerCase().includes(rawName.toLowerCase()))
      || EXERCISE_DB.find(e => rawName.toLowerCase().includes(e.name.toLowerCase()));

    const exName = match ? match.name : rawName; // use raw name if no match (still adds it)
    const sets  = cols[1] || '';
    const reps  = cols[2] || '';
    const load  = cols[3] || '';
    const notes = cols[4] || '';

    gsmAddExerciseByName(exName, { sets, reps, load, notes });
    added++;
  });

  // Clear paste zone
  const zone = document.getElementById('gsm-paste-zone');
  if (zone) zone.value = '';

  showStatus(`📋 Pasted ${added} exercise${added !== 1 ? 's' : ''} from clipboard${skipped ? ` (${skipped} skipped)` : ''}`);
}

// Close search results when clicking outside
document.addEventListener('click', (e) => {
  if (!e.target.closest('#gsm-ex-search') && !e.target.closest('#gsm-ex-results')) {
    const r = document.getElementById('gsm-ex-results');
    if (r) r.style.display = 'none';
  }
});
function gsmAddExerciseByName(name, prefill={}) {
  if (!gridActiveKey) {
    showStatus('Open a session first by clicking a day on the grid');
    return;
  }
  if (!gridState.sessions[gridActiveKey]) {
    gridState.sessions[gridActiveKey] = { title:'', color:'var(--blue)', blocks:[] };
  }
  const session = gridState.sessions[gridActiveKey];
  gsmMigrateToBlocks(session);

  const sel = document.getElementById('gsm-active-block');
  let bi = parseInt(sel?.value) || 0;
  if (!session.blocks[bi]) {
    session.blocks.push({ label:'A', tag:'Main Work', exercises:[] });
    bi = 0;
  }

  const ex = EXERCISE_DB.find(e => e.name === name);
  session.blocks[bi].exercises.push({
    name, cat: ex?.cat||'', video: ex?.video||'',
    sets:  prefill.sets  || '',
    reps:  prefill.reps  || '',
    load:  prefill.load  || '',
    tempo: prefill.tempo || '',
    rest:  prefill.rest  || '',
    notes: prefill.notes || ''
  });

  gsmFlushInputs();
  gsmRenderExercises();
}

// ── INSERT SAVED PROGRAM INTO SESSION ────────────────────────
function gsmInsertProgram() {
  if (!gridActiveKey) {
    showStatus('Open a session first by clicking a day on the grid');
    return;
  }

  // Collect all saved programs from athlete + global library
  const athlete  = document.getElementById('grid-athlete')?.value || currentPlayer;
  const athProgs = (athletePrograms[athlete]||[]);
  const libProgs = (typeof SAVED_PROGRAMS !== 'undefined') ? SAVED_PROGRAMS : [];
  const seenIds  = new Set(athProgs.map(p=>p.id));
  const allProgs = [...athProgs, ...libProgs.filter(p=>!seenIds.has(p.id))];

  if (!allProgs.length) {
    alert('No saved programs found. Templates are available in My Programs.');
    return;
  }

  // Show picker modal
  const existing = document.getElementById('gsm-insert-modal');
  if (existing) existing.remove();

  const modal = document.createElement('div');
  modal.id = 'gsm-insert-modal';
  modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.7);z-index:9999;display:flex;align-items:center;justify-content:center;';
  modal.innerHTML = `
    <div style="background:var(--bg2);border:1px solid var(--border);border-radius:12px;width:500px;max-height:80vh;display:flex;flex-direction:column;overflow:hidden;">
      <div style="padding:14px 18px;border-bottom:1px solid var(--border);display:flex;align-items:center;justify-content:space-between;flex-shrink:0;">
        <div style="font-family:'Bebas Neue',sans-serif;font-size:18px;letter-spacing:1px;">INSERT PROGRAM INTO SESSION</div>
        <button onclick="document.getElementById('gsm-insert-modal').remove()" style="background:none;border:none;color:var(--text3);font-size:18px;cursor:pointer;">✕</button>
      </div>
      <div style="padding:10px 14px;border-bottom:1px solid var(--border);flex-shrink:0;">
        <input placeholder="Search programs…" oninput="gsmFilterInsertList(this.value)"
          style="width:100%;background:var(--bg3);border:1px solid var(--border);border-radius:6px;padding:7px 10px;color:var(--text);font-family:\'DM Mono\',monospace;font-size:11px;box-sizing:border-box;">
      </div>
      <div id="gsm-insert-list" style="flex:1;overflow-y:auto;padding:8px;">
        ${allProgs.map((p,i) => `
          <div onclick="gsmDoInsertProgram(${i})"
            style="padding:10px 12px;border:1px solid var(--border);border-radius:8px;margin-bottom:6px;cursor:pointer;transition:background .15s;"
            onmouseenter="this.style.background='var(--bg3)'" onmouseleave="this.style.background=''">
            <div style="font-weight:600;font-size:13px;color:var(--text);">${p.name}</div>
            <div style="font-size:10px;color:var(--text3);margin-top:3px;font-family:\'DM Mono\',monospace;">
              ${p.type||''} · ${p.phase||''} · ${new Date(p.created).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})}
            </div>
            ${p.notes ? `<div style="font-size:10px;color:var(--text3);margin-top:2px;font-style:italic;">${p.notes}</div>` : ''}
          </div>
        `).join('') || '<div style="padding:20px;text-align:center;color:var(--text3);font-size:12px;">No saved programs found</div>'}
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  // Store programs for access in gsmDoInsertProgram
  window._gsmInsertProgs = allProgs;
}

function gsmFilterInsertList(q) {
  const progs = window._gsmInsertProgs || [];
  const list  = document.getElementById('gsm-insert-list');
  if (!list) return;
  const filtered = q ? progs.filter(p => p.name.toLowerCase().includes(q.toLowerCase()) || (p.phase||'').toLowerCase().includes(q.toLowerCase())) : progs;
  list.innerHTML = filtered.map((p,i) => `
    <div onclick="gsmDoInsertProgram(${progs.indexOf(p)})"
      style="padding:10px 12px;border:1px solid var(--border);border-radius:8px;margin-bottom:6px;cursor:pointer;transition:background .15s;"
      onmouseenter="this.style.background='var(--bg3)'" onmouseleave="this.style.background=''">
      <div style="font-weight:600;font-size:13px;color:var(--text);">${p.name}</div>
      <div style="font-size:10px;color:var(--text3);margin-top:3px;font-family:\'DM Mono\',monospace;">${p.type||''} · ${p.phase||''}</div>
    </div>
  `).join('') || '<div style="padding:20px;text-align:center;color:var(--text3);">No matches</div>';
}

function gsmDoInsertProgram(idx) {
  const prog = (window._gsmInsertProgs||[])[idx];
  if (!prog || !gridActiveKey) return;

  const session = gridState.sessions[gridActiveKey];
  if (!session) return;
  gsmMigrateToBlocks(session);

  // Parse the program's HTML content to extract exercises
  const tmp = document.createElement('div');
  tmp.innerHTML = prog.content || '';

  // Try to extract structured exercise rows from program-block divs
  const programBlocks = tmp.querySelectorAll('.program-block');
  if (programBlocks.length) {
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    let blockOffset = session.blocks.length;
    programBlocks.forEach((pb, bi) => {
      const tag     = pb.querySelector('.pair-tag, .block-tag, h3')?.textContent?.trim() || `Block ${bi+1}`;
      const label   = letters[(blockOffset + bi) % 26];
      const exercises = [];
      pb.querySelectorAll('.exercise-row').forEach(row => {
        const cells = row.querySelectorAll('div, td');
        if (cells.length >= 2) {
          const name = cells[0]?.textContent?.trim();
          if (name && name.length > 1) {
            exercises.push({
              name,
              cat:   '',
              video: '',
              sets:  cells[1]?.textContent?.trim() || '',
              reps:  cells[2]?.textContent?.trim() || '',
              load:  cells[4]?.textContent?.trim() || '',
              tempo: cells[3]?.textContent?.trim() || '',
              rest:  cells[5]?.textContent?.trim() || '',
              notes: cells[6]?.textContent?.trim() || '',
            });
          }
        }
      });
      if (exercises.length || tag) {
        session.blocks.push({ label, tag, exercises });
      }
    });
  } else {
    // Fallback: add as a single block with the program name
    session.blocks.push({
      label: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[session.blocks.length % 26],
      tag:   prog.name,
      exercises: [],
    });
    showStatus(`Program "${prog.name}" added as a block — exercises could not be parsed automatically`);
  }

  document.getElementById('gsm-insert-modal')?.remove();
  if (!session.title) session.title = prog.name.split('—')[0]?.trim() || prog.name;
  document.getElementById('gsm-title').value = session.title;
  gsmRenderExercises();
  showStatus(`✅ Inserted "${prog.name}" into session`);
}



// ── COPY / PASTE EXERCISES & BLOCKS ──────────────────────────
let _gsmClipboard = null; // { type:'exercise'|'block', data:{...} }

function gsmCopyEx(bi, ei) {
  gsmFlushInputs();
  const blocks = gridState.sessions[gridActiveKey]?.blocks;
  if (!blocks?.[bi]?.exercises?.[ei]) return;
  window._gsmClipboard = { type:'exercise', data: JSON.parse(JSON.stringify(blocks[bi].exercises[ei])) };
  showStatus(`📋 Copied "${blocks[bi].exercises[ei].name}" — click ⎘ on a block to paste`);
  gsmRenderExercises();
}

function gsmCopyBlock(bi) {
  gsmFlushInputs();
  const blocks = gridState.sessions[gridActiveKey]?.blocks;
  if (!blocks?.[bi]) return;
  window._gsmClipboard = { type:'block', data: JSON.parse(JSON.stringify(blocks[bi])) };
  showStatus(`📋 Block "${blocks[bi].tag}" copied — click ⎘ on target session to paste block`);
}

function gsmPasteToBlock(bi) {
  if (!window._gsmClipboard || !gridActiveKey) return;
  const session = gridState.sessions[gridActiveKey];
  if (!session) return;
  gsmMigrateToBlocks(session);

  if (window._gsmClipboard.type === 'exercise') {
    const ex = JSON.parse(JSON.stringify(window._gsmClipboard.data));
    session.blocks[bi].exercises.push(ex);
    showStatus(`✅ Pasted "${ex.name}"`);
  } else if (window._gsmClipboard.type === 'block') {
    const block = JSON.parse(JSON.stringify(window._gsmClipboard.data));
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    block.label = letters[bi+1] || String(bi+2);
    session.blocks.splice(bi+1, 0, block);
    showStatus(`✅ Pasted block "${block.tag}"`);
  }
  gsmRenderExercises();
}

function gsmMoveBlock(bi, dir) {
  gsmFlushInputs();
  const blocks = gridState.sessions[gridActiveKey]?.blocks;
  if (!blocks) return;
  const ni = bi + dir;
  if (ni < 0 || ni >= blocks.length) return;
  [blocks[bi], blocks[ni]] = [blocks[ni], blocks[bi]];
  // Re-letter
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  blocks.forEach((b, i) => b.label = letters[i] || String(i+1));
  gsmRenderExercises();
}

// ── PERIODIZATION BUILDER ─────────────────────────────────────
// Shows a chart of how Sets/Reps/Load change across sessions 
// for selected exercises across weeks

function gsmOpenPeriodization() {
  if (!gridActiveKey) return;

  // Collect all unique exercises across ALL sessions in the grid
  const allSessions = Object.entries(gridState.sessions);
  const exMap = {}; // name -> [{key, week, day, sets, reps, load}]
  allSessions.forEach(([key, session]) => {
    const m = key.match(/W(\d+)D(\d+)/);
    if (!m) return;
    const weekNum = parseInt(m[1]), dayNum = parseInt(m[2]);
    const blocks = session.blocks || [{exercises: session.exercises||[]}];
    blocks.forEach(block => {
      (block.exercises||[]).forEach(ex => {
        if (!exMap[ex.name]) exMap[ex.name] = [];
        exMap[ex.name].push({ key, week:weekNum, day:dayNum, blockTag:block.tag,
          sets:ex.sets, reps:ex.reps, load:ex.load });
      });
    });
  });

  const exercises = Object.keys(exMap).filter(n => exMap[n].length > 1).sort();
  if (!exercises.length) {
    alert('No exercises appear in more than one session. Add the same exercise to multiple sessions across weeks to see periodization.');
    return;
  }

  // Remove existing
  document.getElementById('perio-modal')?.remove();

  const modal = document.createElement('div');
  modal.id = 'perio-modal';
  modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.85);z-index:9999;display:flex;align-items:center;justify-content:center;padding:20px;';

  const weeks = Math.max(...allSessions.map(([k])=>{const m=k.match(/W(\d+)/);return m?parseInt(m[1]):0;}));
  const defaultEx = exercises[0];

  modal.innerHTML = `
    <div style="background:var(--bg2);border:1px solid var(--border);border-radius:12px;width:100%;max-width:800px;max-height:90vh;display:flex;flex-direction:column;overflow:hidden;">
      <div style="padding:14px 18px;border-bottom:1px solid var(--border);display:flex;align-items:center;gap:12px;flex-shrink:0;">
        <div style="font-family:'Bebas Neue',sans-serif;font-size:20px;letter-spacing:1px;">📈 PERIODIZATION VIEW</div>
        <select id="perio-ex-sel" onchange="renderPerioChart()" style="background:var(--bg3);border:1px solid var(--border);border-radius:6px;padding:6px 10px;color:var(--text);font-family:\'DM Mono\',monospace;font-size:11px;flex:1;max-width:300px;">
          ${exercises.map(e=>`<option value="${e.replace(/"/g,'&quot;')}">${e}</option>`).join('')}
        </select>
        <div style="display:flex;gap:4px;margin-left:auto;">
          ${['Sets','Reps','Load'].map(m=>`<button onclick="periToggleMetric('${m}')" id="perio-btn-${m}"
            style="background:${m==='Reps'?'rgba(59,122,196,0.3)':'rgba(255,255,255,0.06)'};border:1px solid ${m==='Reps'?'var(--blue)':'var(--border)'};border-radius:4px;color:${m==='Reps'?'var(--blue)':'var(--text3)'};font-family:\'DM Mono\',monospace;font-size:10px;padding:4px 10px;cursor:pointer;" class="perio-metric-btn ${m==='Reps'?'active':''}">${m}</button>`).join('')}
        </div>
        <button onclick="document.getElementById('perio-modal').remove()" style="background:none;border:none;color:var(--text3);font-size:18px;cursor:pointer;">✕</button>
      </div>

      \x3C!-- Chart -->
      <div style="padding:16px;flex:1;overflow-y:auto;">
        <div style="position:relative;height:280px;background:var(--bg3);border-radius:8px;padding:16px;margin-bottom:16px;">
          <canvas id="perio-chart" style="width:100%;height:100%;"></canvas>
        </div>

        \x3C!-- Data table -->
        <div style="background:var(--bg3);border-radius:8px;overflow:hidden;">
          <div style="padding:8px 12px;font-size:10px;font-weight:600;color:var(--text3);text-transform:uppercase;letter-spacing:.5px;border-bottom:1px solid var(--border);font-family:\'DM Mono\',monospace;">Session Data</div>
          <div id="perio-table" style="overflow-x:auto;"></div>
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(modal);
  window._periExMap = exMap;
  window._periMetric = 'Reps';
  renderPerioChart();
}

let _periChart = null;
function periToggleMetric(m) {
  window._periMetric = m;
  document.querySelectorAll('.perio-metric-btn').forEach(b => {
    const active = b.id === 'perio-btn-'+m;
    b.style.background = active ? 'rgba(59,122,196,0.3)' : 'rgba(255,255,255,0.06)';
    b.style.borderColor = active ? 'var(--blue)' : 'var(--border)';
    b.style.color       = active ? 'var(--blue)' : 'var(--text3)';
  });
  renderPerioChart();
}

function renderPerioChart() {
  const sel    = document.getElementById('perio-ex-sel');
  const exName = sel?.value;
  if (!exName || !window._periExMap) return;

  const data   = (window._periExMap[exName]||[]).sort((a,b)=>a.week-b.week||a.day-b.day);
  const metric = window._periMetric || 'Reps';
  const field  = metric.toLowerCase();

  const labels = data.map(d=>`W${d.week}D${d.day}`);
  const values = data.map(d=>{
    const v = d[field];
    // Try to parse numeric — handle ranges like "6-8", percentages "70%", "6"
    if (!v) return null;
    const num = parseFloat(v.toString().replace('%','').split('-')[0].split('×')[0]);
    return isNaN(num) ? null : num;
  });

  const canvas = document.getElementById('perio-chart');
  if (!canvas) return;

  // Destroy old chart
  if (_periChart) { try { _periChart.destroy(); } catch(e){} }

  const ctx = canvas.getContext('2d');
  _periChart = new Chart(ctx, {
    type:'line',
    data:{
      labels,
      datasets:[{
        label: `${exName} — ${metric}`,
        data: values,
        borderColor: 'rgba(59,122,196,0.9)',
        backgroundColor: 'rgba(59,122,196,0.08)',
        tension: 0.3,
        fill: true,
        pointRadius: 6,
        pointBackgroundColor: values.map(v=>v!==null?'rgba(59,122,196,1)':'transparent'),
        pointBorderColor: '#fff',
        pointBorderWidth: 2,
        spanGaps: true,
      }]
    },
    options:{
      responsive:true, maintainAspectRatio:false,
      plugins:{
        legend:{display:false},
        tooltip:{callbacks:{label:ctx=>`${metric}: ${ctx.raw??'—'}`}}
      },
      scales:{
        x:{grid:{color:'rgba(255,255,255,0.05)'},ticks:{color:'rgba(255,255,255,0.4)',font:{family:'DM Mono',size:9}}},
        y:{grid:{color:'rgba(255,255,255,0.05)'},ticks:{color:'rgba(255,255,255,0.4)',font:{family:'DM Mono',size:10}},beginAtZero:false}
      }
    }
  });

  // Table
  const table = document.getElementById('perio-table');
  if (table) {
    table.innerHTML = `<table style="width:100%;border-collapse:collapse;font-family:\'DM Mono\',monospace;font-size:11px;">
      <thead><tr style="border-bottom:1px solid var(--border);">
        <th style="padding:6px 10px;text-align:left;color:var(--text3);">Session</th>
        <th style="padding:6px 10px;text-align:left;color:var(--text3);">Block</th>
        <th style="padding:6px 10px;text-align:center;color:var(--text3);">Sets</th>
        <th style="padding:6px 10px;text-align:center;color:var(--text3);">Reps</th>
        <th style="padding:6px 10px;text-align:center;color:var(--text3);">Load</th>
      </tr></thead>
      <tbody>
        ${data.map(d=>`<tr style="border-bottom:1px solid rgba(255,255,255,0.04);">
          <td style="padding:6px 10px;color:var(--text);">${d.key}</td>
          <td style="padding:6px 10px;color:var(--text3);">${d.blockTag||'—'}</td>
          <td style="padding:6px 10px;text-align:center;color:var(--text);">${d.sets||'—'}</td>
          <td style="padding:6px 10px;text-align:center;color:var(--text);">${d.reps||'—'}</td>
          <td style="padding:6px 10px;text-align:center;color:var(--text);">${d.load||'—'}</td>
        </tr>`).join('')}
      </tbody>
    </table>`;
  }
}


// ── SAVE PROGRAM TO ATHLETE ───────────────────────────────────
function gridSaveToAthlete() {
  const athlete = document.getElementById('grid-athlete')?.value;
  if (!athlete) { alert('Select an athlete first.'); return; }

  gridState.athlete = athlete;
  saveGridState();

  // Build HTML representation of the full grid
  const weeks  = Object.keys(gridState.sessions).length;
  const html   = buildGridHTML(athlete);

  if (!athletePrograms[athlete]) athletePrograms[athlete] = [];
  const entry = {
    id:      Date.now().toString(),
    name:    `${athlete.split(' ')[1]} — Grid Program ${new Date().toLocaleDateString('en-US',{month:'short',day:'numeric'})}`,
    type:    'Meso',
    phase:   'In-Season',
    notes:   `${Object.keys(gridState.sessions).length} sessions across ${gridState.weeks} weeks`,
    content: html,
    created: new Date().toISOString(),
    athlete,
  };
  athletePrograms[athlete].unshift(entry);
  persistAthletePrograms();
  showStatus(`✅ Grid program saved to ${athlete.split(' ')[1]}'s Programs tab`);
}

function buildGridHTML(athlete) {
  const sessions = gridState.sessions;
  const weeks = gridState.weeks;
  let html = `<div style="font-family:'DM Sans',sans-serif;"><div style="font-family:'Bebas Neue',sans-serif;font-size:22px;letter-spacing:1px;margin-bottom:16px;">${athlete} — Training Grid</div>`;

  for (let wi = 1; wi <= weeks; wi++) {
    const hasSession = Object.keys(sessions).some(k => k.startsWith(`W${wi}D`));
    if (!hasSession) continue;
    html += `<div style="margin-bottom:20px;"><div style="font-family:'Bebas Neue',sans-serif;font-size:16px;letter-spacing:1px;color:var(--blue);margin-bottom:8px;border-bottom:1px solid var(--border);padding-bottom:4px;">WEEK ${wi}</div>`;
    for (let di = 1; di <= 7; di++) {
      const key     = `W${wi}D${di}`;
      const session = sessions[key];
      if (!session) continue;
      html += `<div class="program-block" style="margin-bottom:10px;">
        <div class="block-header"><span class="pair-tag">${DAY_LABELS[di-1]} — ${session.title||'Session'}</span></div>
        <div class="block-body">
          <div class="col-head"><div>Exercise</div><div>Sets</div><div>Reps</div><div>Tempo</div><div>Load</div><div>Rest</div><div>Notes</div></div>
          ${(session.blocks||[{label:'A',tag:'',exercises:session.exercises||[]}]).map(block=>`
            <div style="margin-bottom:8px;">
              <div style="font-size:10px;font-weight:700;color:var(--blue);letter-spacing:.5px;margin-bottom:4px;font-family:\'DM Mono\',monospace;">${block.label} — ${block.tag}</div>
              ${(block.exercises||[]).map(ex=>`
                <div class="exercise-row">
                  <div class="ex-name">${ex.name}</div>
                  <div class="ex-detail">${ex.sets||'—'}</div>
                  <div class="ex-detail">${ex.reps||'—'}</div>
                  <div class="ex-detail">${ex.tempo||'—'}</div>
                  <div class="load-display">${ex.load ? (typeof TC !== 'undefined' ? TC.loadText(ex, ex.load) : ex.load) : '—'}</div>
                  <div class="ex-detail">${ex.rest||'—'}</div>
                  <div class="ex-detail">${ex.notes||''}</div>
                </div>
              `).join('')}
            </div>
          `).join('')}
        </div>
      </div>`;
    }
    html += '</div>';
  }
  html += '</div>';
  return html;
}



