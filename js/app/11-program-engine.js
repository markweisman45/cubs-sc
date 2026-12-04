// js/app/11-program-engine.js — part 11 of 21 of the dashboard core, split out of index.html
// Load order matters: index.html loads js/app/01 … 21 in order, where the inline script used to be.
// ══════════════════════════════════════════════
// LOAD CALCULATION HELPER (used in generateProgram)
// ══════════════════════════════════════════════
function resolveLoad(exName, athlete, pct, fallback) {
  const ex = getExerciseByName(exName);
  if (ex && ex.liftKey) {
    const oneRM = isBWLift(ex.liftKey) ? ((currentBodyWeight(athlete) || {}).lbs || null) : get1RM(athlete, ex.liftKey);
    if (oneRM && pct) {
      const load = calcMROUND(pct, oneRM);
      return `${load} lbs <span style="color:var(--text3);font-size:10px;">(${pct}% × ${oneRM})</span>`;
    }
    if (pct) return `${pct}% of ${ex.liftKey} <span style="color:var(--yellow);font-size:9px;">⚠ no 1RM</span>`;
  }
  return fallback || '—';
}

function resolveVideo(exName) {
  const ex = getExerciseByName(exName);
  return (ex && ex.video) ? ex.video : null;
}

// ── Sync video links from the live Exercise Library out to every saved program ──
// Programs snapshot each exercise's video URL at the moment it's added to a day,
// so adding or updating a video in the Library later doesn't retroactively reach
// programs that were already built (or already pushed/shared with an athlete).
// This walks every saved program and overwrites each exercise's video with
// whatever the Library currently has for that exercise name — so brand-new
// videos AND corrected/replaced links both propagate everywhere in one click.
function syncVideosAcrossPrograms(showUI) {
  var programsTouched = 0;
  var exercisesUpdated = 0;

  (typeof SAVED_PROGRAMS !== 'undefined' ? SAVED_PROGRAMS : []).forEach(function(prog) {
    if (!prog || !prog.pbState || !prog.pbState.weekData) return;
    var progChanged = false;

    prog.pbState.weekData.forEach(function(wk) {
      (wk.days||[]).forEach(function(day) {
        (day.blocks||[]).forEach(function(block) {
          (block.exercises||[]).forEach(function(ex) {
            if (!ex || !ex.name) return;
            var dbEx = EXERCISE_DB.find(function(e){ return e && e.name && e.name.toLowerCase() === ex.name.toLowerCase(); });
            // Only touch it if the Library has a video for this exercise AND it's
            // actually different — leaves exercises with no Library entry (renamed/
            // deleted) alone rather than blanking out a link that still works.
            if (dbEx && dbEx.video && ex.video !== dbEx.video) {
              ex.video = dbEx.video;
              exercisesUpdated++;
              progChanged = true;
            }
          });
        });
      });
    });

    if (progChanged) programsTouched++;
  });

  if (programsTouched > 0) {
    if (typeof persistPrograms === 'function') persistPrograms();
    if (typeof syncProgramsToSupabase === 'function') syncProgramsToSupabase();
  }

  if (showUI) {
    var msg = exercisesUpdated > 0
      ? ('✅ Synced ' + exercisesUpdated + ' video link' + (exercisesUpdated===1?'':'s') + ' across ' + programsTouched + ' program' + (programsTouched===1?'':'s'))
      : '✓ All programs already have the latest video links';
    if (typeof showStatus === 'function') showStatus(msg);
    else alert(msg);
  }

  return { programsTouched: programsTouched, exercisesUpdated: exercisesUpdated };
}

// ══════════════════════════════════════════════
// MULTI-SCOPE PROGRAM BUILDER ENGINE
// ══════════════════════════════════════════════

let currentScope = 'day'; // 'day' | 'week' | 'meso'

// Day type labels and icons
const DAY_TYPES = {
  day1:    { label:'Day 1 — Lift (Squat)',   icon:'🏋️', color:'rgba(59,122,196,0.3)' },
  day2:    { label:'Day 2 — Bullpen/Speed',  icon:'⚡',  color:'rgba(34,197,94,0.2)' },
  day3:    { label:'Day 3 — Lift (Power)',   icon:'💥',  color:'rgba(204,52,51,0.2)' },
  day4:    { label:'Day 4 — Primer/Sled',    icon:'🚀',  color:'rgba(245,158,11,0.2)' },
  gameday: { label:'Game Day Primer',         icon:'⚾',  color:'rgba(14,51,134,0.4)' },
  travel:  { label:'Travel Day',              icon:'✈️',  color:'rgba(100,100,120,0.2)' },
  rest:    { label:'Rest / Off',              icon:'😴',  color:'rgba(255,255,255,0.03)' },
};

// AI-suggested day templates by context and days/week
const DAY_TEMPLATES = {
  'in-season': {
    2: ['day1','day3'],
    3: ['day1','day2','day3'],
    4: ['day1','day2','day3','day4'],
    5: ['day1','day2','day3','day4','gameday'],
    6: ['day1','day2','day3','day4','gameday','gameday'],
    7: ['day1','day2','day3','day4','gameday','gameday','travel'],
  },
  'spring': {
    2: ['day1','day3'],
    3: ['day1','day2','day3'],
    4: ['day1','day2','day3','day4'],
    5: ['day1','day2','day3','day1','day4'],
    6: ['day1','day2','day3','day1','day3','day4'],
    7: ['day1','day2','day3','day1','day2','day3','day4'],
  },
  'offseason': {
    2: ['day1','day3'],
    3: ['day1','day3','day2'],
    4: ['day1','day3','day2','day1'],
    5: ['day1','day3','day2','day1','day4'],
    6: ['day1','day3','day2','day1','day4','day3'],
    7: ['day1','day3','day2','day1','day4','day3','rest'],
  },
  'rehab': {
    2: ['day4','day2'],
    3: ['day4','day2','day4'],
    4: ['day4','day2','day4','day2'],
    5: ['day4','day2','day4','day2','day1'],
    6: ['day4','day2','day4','day2','day1','day2'],
    7: ['day4','day2','day4','day2','day1','day2','rest'],
  },
};

// Weekly volume/intensity progression per week number
const WEEK_PROGRESSIONS = [
  { label:'Loading',       ballPct:80, primPct:80, accPct:75, volMult:1.0 },
  { label:'Accumulation',  ballPct:83, primPct:83, accPct:78, volMult:1.1 },
  { label:'Intensification',ballPct:87,primPct:87, accPct:82, volMult:1.05 },
  { label:'Deload',        ballPct:65, primPct:65, accPct:60, volMult:0.6 },
  { label:'Peak',          ballPct:90, primPct:90, accPct:85, volMult:1.0 },
  { label:'Deload',        ballPct:60, primPct:60, accPct:55, volMult:0.55 },
];

function getWeekProg(weekIdx, totalWeeks, deload, periodization) {
  if (deload === 'last' && weekIdx === totalWeeks - 1) return WEEK_PROGRESSIONS[3];
  if (deload === 'mid'  && weekIdx === Math.floor(totalWeeks/2)) return WEEK_PROGRESSIONS[3];
  if (periodization === 'linear') return WEEK_PROGRESSIONS[Math.min(weekIdx, 2)];
  if (periodization === 'undulating') return WEEK_PROGRESSIONS[weekIdx % 3];
  return WEEK_PROGRESSIONS[Math.min(weekIdx, 2)]; // block default
}

// ── Scope selector
function setScope(scope, btn) {
  currentScope = scope;
  document.querySelectorAll('.scope-btn').forEach(b=>b.classList.remove('active'));
  btn.classList.add('active');
  document.getElementById('scope-opts-day').style.display  = scope==='day'  ? 'block' : 'none';
  document.getElementById('scope-opts-week').style.display = scope==='week' ? 'block' : 'none';
  document.getElementById('scope-opts-meso').style.display = scope==='meso' ? 'block' : 'none';
  document.getElementById('weekGridCard').style.display = scope==='day' ? 'block' : 'none';
  const btn2 = document.getElementById('generateBtn');
  if (btn2) btn2.textContent = '⚡ Smart Generate';
  if (scope==='week') updateDayStructure();
  if (scope==='meso') updateMesoDayStructure();
}

// ── Build day structure editor (weekly scope)
function updateDayStructure() {
  const macro = document.getElementById('prog-macro').value;
  const n = parseInt(document.getElementById('prog-days-per-week').value);
  const template = (DAY_TEMPLATES[macro] || DAY_TEMPLATES['offseason'])[n] || [];
  renderDayStructureEditor('day-structure-editor', template, n);
}

function updateMesoDayStructure() {
  const macro = document.getElementById('prog-macro').value;
  const n = parseInt(document.getElementById('prog-days-per-week-meso').value);
  const template = (DAY_TEMPLATES[macro] || DAY_TEMPLATES['offseason'])[n] || [];
  renderDayStructureEditor('meso-day-structure-editor', template, n);
}

function renderDayStructureEditor(containerId, template, n) {
  const dayNames = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  const el = document.getElementById(containerId);
  if (!el) return;
  el.style.gridTemplateColumns = `repeat(${Math.min(n,7)},1fr)`;

  // Full session type options — same as prog-day single session selector
  const allOpts = `
    <optgroup label="Rest">
      <option value="rest">😴 Rest / Off</option>
    </optgroup>
    <optgroup label="Strength">
      <option value="day1">Day 1 — Lift (Squat)</option>
      <option value="day2">Day 2 — Bullpen/Speed</option>
      <option value="day3">Day 3 — Lift (Power)</option>
      <option value="day4">Day 4 — Primer/Sled</option>
      <option value="lift1">Lift 1</option>
      <option value="lift2">Lift 2</option>
      <option value="lift3">Lift 3</option>
      <option value="lift4">Lift 4</option>
      <option value="tblift">TB Lift</option>
    </optgroup>
    <optgroup label="On-Field / Prep">
      <option value="primer">Primer</option>
      <option value="movement">Movement</option>
      <option value="dailyprep">Daily Prep</option>
      <option value="gameday">Game Day Primer</option>
      <option value="travel">Travel Day</option>
    </optgroup>
    <optgroup label="Speed / Conditioning">
      <option value="acceleration">Acceleration</option>
      <option value="topspeed">Top Speed</option>
      <option value="agility">Agility</option>
      <option value="baserunning">Base Running</option>
      <option value="esd">ESD</option>
    </optgroup>`;

  el.innerHTML = Array.from({length:n}).map((_, i) => {
    const suggested = template[i] || 'rest';
    // Set selected on the matching option
    const opts = allOpts.replace(
      `value="${suggested}"`,
      `value="${suggested}" selected`
    );
    return `<div class="day-slot" style="border-top:3px solid rgba(59,122,196,0.3);">
      <div style="font-size:9px;text-transform:uppercase;letter-spacing:0.5px;color:var(--text3);margin-bottom:6px;">${dayNames[i]}</div>
      <select data-day="${i}" onchange="refreshDaySlot(this,'${containerId}')"
        style="width:100%;font-size:10px;background:var(--bg3);border:1px solid var(--border);border-radius:4px;color:var(--text);padding:4px 4px;">${opts}</select>
    </div>`;
  }).join('');
}

function refreshDaySlot(sel, containerId) {
  const val = sel.value;
  const dt = DAY_TYPES[val];
  const slot = sel.closest('.day-slot');
  slot.style.borderTopColor = dt.color;
  slot.querySelector('div:nth-child(2)').textContent = dt.icon;
  slot.querySelector('div:nth-child(3)').textContent = dt.label.replace(/Day \d — /,'');
}

function getSelectedDays(containerId) {
  const el = document.getElementById(containerId);
  if (!el) return [];
  return Array.from(el.querySelectorAll('select')).map(s=>s.value);
}

// ── Master generate dispatcher
let _genMode = 'smart'; // 'smart' | 'template' | 'ai'

function setGenMode(mode, btn) {
  _genMode = mode;
  ['smart','template','ai'].forEach(m => {
    const b = document.getElementById('gen-mode-' + m);
    if (!b) return;
    if (m === mode) {
      b.style.background = 'rgba(14,51,134,0.7)';
      b.style.color = '#fff';
    } else {
      b.style.background = 'transparent';
      b.style.color = 'var(--text3)';
    }
  });
  // Update generate button label
  const btn2 = document.getElementById('generateBtn');
  if (btn2) {
    const labels = {
      smart:    '▶ Generate',
      template: '▶ Build Template',
      ai:       '▶ AI Generate',
    };
    btn2.textContent = labels[mode] || '▶ Generate';
  }
}

function runGenerate() {
  console.log('[runGenerate] _genMode:', _genMode, 'currentScope:', currentScope);
  if (_genMode === 'template') {
    console.log('[runGenerate] → generateTemplate()');
    generateTemplate();
  } else if (_genMode === 'ai') {
    console.log('[runGenerate] → buildAndShowPrompt()');
    buildAndShowPrompt(currentScope);
  } else {
    console.log('[runGenerate] → generateByScope_smart()');
    generateByScope_smart();
  }
}

function generateByScope_smart() {
  // Write immediately so we know function fired
  const _out = document.getElementById('programOutput');
  if (_out) _out.innerHTML = '<div style="padding:20px;color:var(--text3);font-family:DM Mono,monospace;font-size:12px;">⚡ Generating...</div>';

  try {
    if (currentScope === 'day')        generateProgram();
    else if (currentScope === 'week')  generateWeek();
    else if (currentScope === 'meso')  generateMesocycle();
    else generateProgram(); // fallback
  } catch(err) {
    const out = document.getElementById('programOutput');
    if (out) out.innerHTML = '<div style="padding:20px;color:var(--red);font-family:DM Mono,monospace;font-size:12px;">❌ Error: ' + err.message + '<br><pre>' + (err.stack||'').split('\n').slice(0,5).join('\n') + '</pre></div>';
    console.error('[generateByScope_smart] ERROR:', err);
  }
}

function generateByScope() {
  buildAndShowPrompt(currentScope);
}

// ── EMPTY TEMPLATE GENERATOR ──────────────────────────────
function generateTemplate() {
  const _out = document.getElementById('programOutput');
  if (_out) _out.innerHTML = '<div style="padding:20px;color:var(--text3);font-family:DM Mono,monospace;font-size:12px;">📋 Building template...</div>';
  try {
    if (currentScope === 'week') { generateTemplateWeek(); return; }
    if (currentScope === 'meso') { generateTemplateMeso(); return; }
    generateTemplateSingleDay();
  } catch(err) {
    const out = document.getElementById('programOutput');
    if (out) out.innerHTML = '<div style="padding:20px;color:var(--red);font-family:DM Mono,monospace;font-size:12px;">❌ Template error: ' + err.message + '</div>';
    console.error('[generateTemplate] ERROR:', err);
  }
}

// ── Shared helpers ────────────────────────────────────────────
function _tmplPhaseDefaults(mesoKey) {
  const PHASE_DEF = {
    inseason:  { sets:'2-3', reps:'3-5',  load:'75-80%', tempo:'3-1-1-0', rest:'2:00', rpe:'7' },
    hyp1:      { sets:'3-4', reps:'8-12', load:'65-75%', tempo:'4-1-1-0', rest:'1:30', rpe:'7' },
    hyp2:      { sets:'4-5', reps:'6-10', load:'70-80%', tempo:'3-1-1-0', rest:'1:30', rpe:'8' },
    relstr:    { sets:'3-5', reps:'3-6',  load:'80-88%', tempo:'3-1-1-0', rest:'2:30', rpe:'8' },
    maxstr:    { sets:'3-5', reps:'1-5',  load:'85-93%', tempo:'2-1-1-0', rest:'3:00', rpe:'9' },
    power1:    { sets:'3-5', reps:'2-5',  load:'75-85%', tempo:'1-0-X-0', rest:'2:30', rpe:'8' },
    power2:    { sets:'4-6', reps:'2-4',  load:'65-78%', tempo:'1-0-X-0', rest:'2:00', rpe:'8' },
    power3:    { sets:'4-6', reps:'2-4',  load:'55-68%', tempo:'1-0-X-0', rest:'2:00', rpe:'7' },
    restore:   { sets:'2-3', reps:'8-12', load:'50-60%', tempo:'3-1-2-0', rest:'1:00', rpe:'6' },
  };
  return PHASE_DEF[mesoKey] || PHASE_DEF.inseason;
}

function _tmplBlockDefs(dayKey) {
  const TEMPLATES = {
    _lift: [
      { letter:'A', tag:'Primary Movement', rows:3, type:'lift' },
      { letter:'B', tag:'Supplemental',     rows:3, type:'lift' },
      { letter:'C', tag:'Accessory',        rows:3, type:'lift' },
      { letter:'D', tag:'Core / Finisher',  rows:2, type:'lift' },
    ],
    _speed: [
      { letter:'A', tag:'Warm-Up / Activation', rows:3, type:'speed' },
      { letter:'B', tag:'Primary Work',          rows:4, type:'speed' },
      { letter:'C', tag:'Secondary Work',        rows:3, type:'speed' },
      { letter:'D', tag:'Cool Down',             rows:2, type:'speed' },
    ],
    _prep: [
      { letter:'A', tag:'Mobility / Activation', rows:4, type:'prep' },
      { letter:'B', tag:'Movement Prep',          rows:3, type:'prep' },
      { letter:'C', tag:'Explosive Work',         rows:3, type:'lift' },
    ],
    _esd: [
      { letter:'A', tag:'Warm-Up',                rows:2, type:'esd' },
      { letter:'B', tag:'Main Conditioning Block', rows:4, type:'esd' },
      { letter:'C', tag:'Cool Down',              rows:2, type:'esd' },
    ],
  };
  const TYPE_MAP = {
    day1:'_lift', day2:'_speed', day3:'_lift', day4:'_prep',
    lift1:'_lift', lift2:'_lift', lift3:'_lift', lift4:'_lift', tblift:'_lift',
    primer:'_prep', movement:'_prep', dailyprep:'_prep', gameday:'_prep', travel:'_prep',
    acceleration:'_speed', topspeed:'_speed', agility:'_speed', baserunning:'_speed', esd:'_esd',
  };
  return TEMPLATES[TYPE_MAP[dayKey] || '_lift'];
}

function _tmplBuildBlock(block, def, prefix) {
  const allCats = [...new Set(EXERCISE_DB.map(e=>e.cat).filter(Boolean))].sort();
  const catOpts = '<option value="">— Category —</option>' + allCats.map(c=>`<option value="${c}">${c}</option>`).join('');

  const mkExRow = (type, ri) => {
    const uid = prefix + '-' + block.letter + '-' + ri;
    const exCell = `<div style="display:flex;gap:4px;align-items:center;min-width:0;flex:2;">
      <select class="tmpl-cat-sel" onchange="tmplOnCatChange(this)"
        style="width:110px;flex-shrink:0;background:var(--bg3);border:1px solid var(--border);border-radius:4px;padding:4px 5px;color:var(--text3);font-family:\'DM Mono\',monospace;font-size:10px;">${catOpts}</select>
      <select class="tmpl-ex-sel" onchange="tmplOnExChange(this)"
        style="flex:1;min-width:140px;background:var(--bg3);border:1px solid var(--border);border-radius:4px;padding:4px 5px;color:var(--text);font-family:\'DM Mono\',monospace;font-size:10px;">
        <option value="">— Exercise —</option>
      </select>
    </div>`;
    const inp = (ph, val, w) => `<div style="min-width:${w||'52px'};"><input type="text" value="${val||''}" placeholder="${ph}"
      style="width:100%;background:var(--bg3);border:1px solid var(--border);border-radius:4px;color:var(--text);font-family:\'DM Mono\',monospace;font-size:10px;padding:3px 5px;box-sizing:border-box;"></div>`;
    if (type==='lift')  return `<div class="exercise-row" style="display:flex;gap:5px;align-items:center;padding:3px 6px;">${exCell}${inp(def.sets,'','48px')}${inp(def.reps,'','48px')}${inp(def.load,'','68px')}${inp(def.tempo,'','68px')}${inp(def.rest,'','48px')}${inp(def.rpe,'','36px')}${inp('Notes','','80px')}</div>`;
    if (type==='speed') return `<div class="exercise-row" style="display:flex;gap:5px;align-items:center;padding:3px 6px;">${exCell}${inp('Sets','','42px')}${inp('Dist','','58px')}${inp('Rest','','48px')}${inp('Int%','','48px')}${inp('Cues','','100px')}</div>`;
    if (type==='esd')   return `<div class="exercise-row" style="display:flex;gap:5px;align-items:center;padding:3px 6px;">${exCell}${inp('Sets','','42px')}${inp('Time','','58px')}${inp('Rest','','48px')}${inp('HR','','48px')}${inp('Notes','','100px')}</div>`;
    return `<div class="exercise-row" style="display:flex;gap:5px;align-items:center;padding:3px 6px;">${exCell}${inp('Sets','','42px')}${inp('Reps/Time','','68px')}${inp('Side','','48px')}${inp('Cues','','100px')}</div>`;
  };

  const colHead = (type) => {
    const c = type==='lift' ? ['Exercise / Category','','Sets','Reps','Load','Tempo','Rest','RPE','Notes']
              : type==='speed' ? ['Exercise / Category','','Sets','Dist','Rest','Int%','Cues']
              : type==='esd'   ? ['Exercise / Category','','Sets','Time','Rest','HR','Notes']
              : ['Exercise / Category','','Sets','Reps/Time','Side','Cues'];
    return `<div class="col-head" style="display:flex;gap:5px;padding:3px 6px;">${c.map((h,i)=>`<div style="${i<2?'flex:1;min-width:60px;':'min-width:42px;'}font-size:9px;">${h}</div>`).join('')}</div>`;
  };

  const rows = Array.from({length:block.rows}, (_,i) => mkExRow(block.type, i)).join('');
  return `<div class="program-block" style="margin-bottom:10px;">
    <div class="block-header" style="display:flex;align-items:center;gap:10px;">
      <span class="pair-letter">${block.letter}</span>
      <input class="pair-tag" value="${block.tag}" style="background:transparent;border:none;color:rgba(255,255,255,0.7);font-size:12px;font-weight:600;outline:none;flex:1;">
      <button onclick="addTemplateRow(this,'${block.type}','${block.letter}')"
        style="background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.15);border-radius:4px;color:rgba(255,255,255,0.6);font-size:10px;padding:3px 8px;cursor:pointer;">+ Row</button>
    </div>
    <div class="block-body">
      ${colHead(block.type)}
      <div class="tmpl-rows" data-type="${block.type}">${rows}</div>
    </div>
  </div>`;
}

function _tmplDayCard(dayKey, dayLabel, athlete, acwr, readiness, mesoLbl, bw, rm1, def, prefix, collapsible) {
  const blocks = _tmplBlockDefs(dayKey);
  const rmLine = Object.entries(rm1||{}).filter(([,v])=>v).map(([k,v])=>`${k}: ${v}lbs`).slice(0,4).join(' · ');
  const blocksHTML = blocks.map(b => _tmplBuildBlock(b, def, prefix + '-' + b.letter)).join('');
  const p = PLAYERS[athlete] || {};
  const hdrHTML = `<div style="margin-bottom:12px;padding-bottom:10px;border-bottom:1px solid var(--border);">
    <div style="font-family:'Bebas Neue',sans-serif;font-size:20px;letter-spacing:1px;">${athlete} — ${dayLabel}</div>
    <div style="font-size:11px;color:var(--text3);font-family:\'DM Mono\',monospace;margin-top:3px;display:flex;gap:14px;flex-wrap:wrap;">
      <span>${mesoLbl}</span><span>ACWR ${acwr}</span><span>Readiness ${p.readiness?.toFixed(3)||'—'}</span><span>BW ${bw?bw.toFixed(1)+' lbs':'—'}</span>
      ${rmLine ? `<span style="color:var(--text3);">1RM: ${rmLine}</span>` : ''}
    </div>
    <div style="margin-top:6px;"><span style="font-size:10px;background:rgba(59,122,196,0.15);border:1px solid rgba(59,122,196,0.3);border-radius:4px;padding:2px 8px;color:var(--blue);font-family:\'DM Mono\',monospace;">${def.sets} sets · ${def.reps} reps · ${def.load} · ${def.tempo} · ${def.rest} rest · RPE ${def.rpe}</span></div>
  </div>`;

  if (!collapsible) {
    return `<div class="card section-mb">${hdrHTML}${blocksHTML}</div>`;
  }
  // Collapsible version for week/meso views
  const uid = 'tmpl-day-' + prefix;
  return `<div class="card section-mb">
    <div style="display:flex;align-items:center;gap:12px;cursor:pointer;user-select:none;" onclick="tmplToggleDay('${uid}')">
      <div style="flex:1;">
        <div style="font-family:'Bebas Neue',sans-serif;font-size:18px;letter-spacing:1px;">${dayLabel}</div>
        <div style="font-size:10px;color:var(--text3);font-family:\'DM Mono\',monospace;">${blocks.length} blocks · click to expand</div>
      </div>
      <span id="${uid}-chev" style="color:var(--text3);font-size:16px;">▶</span>
    </div>
    <div id="${uid}" style="display:none;margin-top:12px;border-top:1px solid var(--border);padding-top:12px;">
      ${hdrHTML}${blocksHTML}
    </div>
  </div>`;
}

function tmplToggleDay(uid) {
  const el   = document.getElementById(uid);
  const chev = document.getElementById(uid + '-chev');
  if (!el) return;
  const open = el.style.display !== 'none';
  el.style.display = open ? 'none' : 'block';
  if (chev) chev.textContent = open ? '▶' : '▼';
}


// ── TEMPLATE: Expand all sessions in a given week ────────────
function tmplExpandWeek(weekNum) {
  const ctx = window._tmplMesoCtx;
  if (!ctx) return;
  ctx.days.forEach((dayKey, di) => {
    if (dayKey === 'rest') return;
    const uid = 'tmpl-day-wk' + weekNum + 'd' + di;
    const el   = document.getElementById(uid);
    const chev = document.getElementById(uid + '-chev');
    if (el) { el.style.display = 'block'; }
    if (chev) { chev.textContent = '▼'; }
  });
}

// ── TEMPLATE: Read exercises from a week's DOM ────────────────
function tmplReadWeekExercises(weekNum) {
  const ctx = window._tmplMesoCtx;
  if (!ctx) return [];
  const sessions = [];

  ctx.days.forEach((dayKey, di) => {
    if (dayKey === 'rest') { sessions.push(null); return; }
    const uid = 'tmpl-day-wk' + weekNum + 'd' + di;
    const container = document.getElementById(uid);
    if (!container) { sessions.push(null); return; }

    // Read all exercise rows within this day
    const blocks = [];
    container.querySelectorAll('.program-block').forEach(block => {
      const blockLabel = block.querySelector('.pair-letter')?.textContent?.trim() || '';
      const blockTag   = block.querySelector('.pair-tag')?.value || block.querySelector('.pair-tag')?.textContent || '';
      const exercises  = [];

      block.querySelectorAll('.exercise-row').forEach(row => {
        const catSel = row.querySelector('.tmpl-cat-sel');
        const exSel  = row.querySelector('.tmpl-ex-sel');
        const inputs = Array.from(row.querySelectorAll('input[type="text"]'));
        const cat    = catSel?.value || '';
        const name   = exSel?.value  || '';
        if (!name) return; // skip empty rows
        exercises.push({
          name,
          cat,
          sets:  inputs[0]?.value || '',
          reps:  inputs[1]?.value || '',
          load:  inputs[2]?.value || '',
          tempo: inputs[3]?.value || '',
          rest:  inputs[4]?.value || '',
          rpe:   inputs[5]?.value || '',
          notes: inputs[6]?.value || '',
        });
      });
      blocks.push({ label: blockLabel, tag: blockTag, exercises });
    });

    sessions.push({ dayKey, dayIdx: di, blocks });
  });

  return sessions;
}

// ── TEMPLATE: Write exercises into a week's DOM ───────────────
function tmplWriteWeekExercises(weekNum, sessions) {
  const ctx = window._tmplMesoCtx;
  if (!ctx) return;

  sessions.forEach((session, di) => {
    if (!session) return;
    const uid = 'tmpl-day-wk' + weekNum + 'd' + di;

    // Expand the day first
    const el   = document.getElementById(uid);
    const chev = document.getElementById(uid + '-chev');
    if (el)   { el.style.display = 'block'; }
    if (chev) { chev.textContent = '▼'; }

    if (!el) return;
    const programBlocks = el.querySelectorAll('.program-block');

    session.blocks.forEach((srcBlock, bi) => {
      const domBlock = programBlocks[bi];
      if (!domBlock) return;
      const rows = domBlock.querySelectorAll('.exercise-row');

      srcBlock.exercises.forEach((srcEx, ei) => {
        let domRow = rows[ei];
        // If not enough rows, add one
        if (!domRow) {
          const tmplRows = domBlock.querySelector('.tmpl-rows');
          const type     = tmplRows?.dataset?.type || 'lift';
          const blockLetter = srcBlock.label || String.fromCharCode(65 + bi);
          addTemplateRow(domBlock.querySelector('[onclick*="addTemplateRow"]'), type, blockLetter);
          domRow = domBlock.querySelectorAll('.exercise-row')[ei];
        }
        if (!domRow) return;

        const catSel = domRow.querySelector('.tmpl-cat-sel');
        const exSel  = domRow.querySelector('.tmpl-ex-sel');
        const inputs = Array.from(domRow.querySelectorAll('input[type="text"]'));

        // Set category → rebuild exercise dropdown → set exercise
        if (catSel && srcEx.cat) {
          catSel.value = srcEx.cat;
          tmplOnCatChange(catSel);
        }
        if (exSel && srcEx.name) {
          // Add option if not present
          let opt = Array.from(exSel.options).find(o => o.value === srcEx.name);
          if (!opt) {
            opt = document.createElement('option');
            opt.value = srcEx.name;
            opt.textContent = srcEx.name;
            exSel.appendChild(opt);
          }
          exSel.value = srcEx.name;
        }
        // Set input values
        const vals = [srcEx.sets, srcEx.reps, srcEx.load, srcEx.tempo, srcEx.rest, srcEx.rpe, srcEx.notes];
        vals.forEach((v, i) => { if (inputs[i] && v) inputs[i].value = v; });
      });
    });
  });
}

// ── TEMPLATE: Copy Week 1 → All Weeks ────────────────────────
function tmplCopyWeek1ToAll() {
  const ctx = window._tmplMesoCtx;
  if (!ctx) return;

  // First expand week 1 so DOM is populated
  tmplExpandWeek(1);

  // Read week 1
  const wk1Sessions = tmplReadWeekExercises(1);

  const hasExercises = wk1Sessions.some(s => s?.blocks?.some(b => (b.exercises||[]).length > 0));
  if (!hasExercises) {
    alert('Week 1 has no exercises yet. Fill in at least one session in Week 1 first, then copy.');
    return;
  }

  // Write to weeks 2 → N
  let copiedCount = 0;
  for (let wi = 2; wi <= ctx.totalWeeks; wi++) {
    tmplWriteWeekExercises(wi, wk1Sessions);
    copiedCount++;
  }

  showStatus('✅ Week 1 copied to ' + copiedCount + ' weeks — now click 📈 Send to Periodization to set progression');
}

// ── TEMPLATE: Send exercises to Periodization tool ───────────
function tmplSendToPeriodization() {
  console.log('[sendToPerio] called, ctx:', window._tmplMesoCtx ? 'exists' : 'NULL');
  const ctx = window._tmplMesoCtx;
  if (!ctx) { alert('No program context found. Generate a Mesocycle template first.'); return; }

  // Read all filled exercises from week 1 (source of truth for exercise list)
  tmplExpandWeek(1);
  const wk1Sessions = tmplReadWeekExercises(1);
  console.log('[sendToPerio] wk1Sessions:', wk1Sessions.length, 'sessions');
  wk1Sessions.forEach((s,i) => { if(s) console.log('  day'+i+':', s.blocks.reduce((t,b)=>t+(b.exercises||[]).length,0), 'exercises'); });
  const athlete     = ctx.athlete;
  const mesoKey     = ctx.mesoKey;
  const phase       = (document.getElementById('perio-phase') || { value: mesoKey }).value || mesoKey;
  const def         = PHASE_DEFAULTS[phase] || PHASE_DEFAULTS.inseason;

  // Collect unique exercises
  const seen = {};
  const newExercises = [];

  wk1Sessions.forEach(session => {
    if (!session) return;
    session.blocks.forEach(block => {
      block.exercises.forEach(ex => {
        if (!ex.name || seen[ex.name]) return;
        seen[ex.name] = true;
        const dbEx = EXERCISE_DB.find(e => e.name === ex.name);
        const rm   = ((ATHLETE_1RM[athlete] || {})[ex.name]) || 0;

        // Parse sets/reps from filled values for start values
        const parseSets = v => parseFloat(String(v).split('-')[0]) || def.sets[0];
        const parseReps = v => { const p=String(v).split('-'); return { lo:parseFloat(p[0])||def.repsLo, hi:parseFloat(p[p.length-1])||def.repsHi }; };
        const parseLoad = v => parseFloat(String(v).replace('%','').split('-')[0]) || def.loadStart;

        const reps = parseReps(ex.reps);
        newExercises.push({
          name:        ex.name,
          cat:         ex.cat || (dbEx ? dbEx.cat : ''),
          video:       dbEx ? dbEx.video : '',
          rm,
          curve:       'linear',
          startSets:   parseSets(ex.sets),
          endSets:     parseSets(ex.sets) + 1,
          startRepsLo: reps.lo,
          startRepsHi: reps.hi,
          endRepsLo:   Math.max(1, reps.lo - 2),
          endRepsHi:   Math.max(1, reps.hi - 2),
          startLoad:   parseLoad(ex.load) || def.loadStart,
          endLoad:     (parseLoad(ex.load) || def.loadStart) + 8,
          tempo:       ex.tempo || '3-1-1-0',
          startRPE:    parseFloat(ex.rpe) || def.rpeStart,
          endRPE:      (parseFloat(ex.rpe) || def.rpeStart) + 1,
        });
      });
    });
  });

  if (!newExercises.length) {
    alert('No exercises found in Week 1. Fill in exercises first, then send to Periodization.');
    return;
  }

  // Merge into perioPlan
  const added = [];
  newExercises.forEach(ex => {
    if (!perioPlan.exercises.find(e => e.name === ex.name)) {
      perioPlan.exercises.push(ex);
      added.push(ex.name);
    }
  });

  // Set periodization athlete + phase + weeks to match
  const totalWeeks = ctx.totalWeeks;

  // Switch to periodization tab and initialize
  const perBtn = document.getElementById('ptab-perio');
  if (perBtn) {
    switchProgTab('perio', perBtn);
    perBtn.classList.add('active');
  }

  // Give the tab time to render, then set values and re-render
  setTimeout(function() {
    // Ensure perio tab is initialized
    initPeriodization();

    // Set athlete
    const athSel = document.getElementById('perio-athlete');
    if (athSel && athlete) {
      // Clear and repopulate if needed
      if (!Array.from(athSel.options).find(o => o.value === athlete)) {
        Object.keys(PLAYERS).forEach(n => {
          const o = document.createElement('option');
          o.value = n; o.textContent = n; athSel.appendChild(o);
        });
      }
      athSel.value = athlete;
    }

    // Set weeks
    const wkInp = document.getElementById('perio-weeks');
    if (wkInp) wkInp.value = totalWeeks;

    // Set phase
    const phSel = document.getElementById('perio-phase');
    if (phSel) phSel.value = mesoKey;

    // Re-render the exercise list
    perioRenderExList();

    showStatus('📈 ' + added.length + ' exercises sent to Periodization — adjust start/end values then ⚡ Generate Preview');
  }, 200);
}


// ── Single Day ────────────────────────────────────────────────
function generateTemplateSingleDay() {
  const dayKey  = document.getElementById('prog-day').value;
  const athlete = document.getElementById('prog-athlete').value;
  const p       = PLAYERS[athlete] || PLAYERS[currentPlayer];
  const live    = computeLiveACWR(athlete);
  const acwr    = live ? live.acwr.toFixed(3) : '—';
  const mesoKey = document.getElementById('prog-meso').value;
  const mesoLbl = (MESO[mesoKey]||{}).label || mesoKey;
  const dayLbl  = document.getElementById('prog-day').selectedOptions[0]?.text || dayKey;
  const bw      = getLatestBW(athlete);
  const rm1     = ATHLETE_1RM[athlete] || {};
  const def     = _tmplPhaseDefaults(mesoKey);

  const out = document.getElementById('programOutput');
  out.innerHTML = _tmplDayCard(dayKey, athlete + ' — ' + dayLbl, athlete, acwr, 'green', mesoLbl, bw, rm1, def, 'single', false);
  afterGenerate();
  showStatus('📋 Template ready — select categories and exercises');
}

// ── Weekly Template ───────────────────────────────────────────
function generateTemplateWeek() {
  const athlete  = document.getElementById('prog-athlete').value;
  const mesoKey  = document.getElementById('prog-meso').value;
  const mesoLbl  = (MESO[mesoKey]||{}).label || mesoKey;
  const weekNum  = parseInt(document.getElementById('prog-week-num')?.value) || 1;
  const days     = getSelectedDays('day-structure-editor');
  const live     = computeLiveACWR(athlete);
  const acwr     = live ? live.acwr.toFixed(3) : '—';
  const bw       = getLatestBW(athlete);
  const rm1      = ATHLETE_1RM[athlete] || {};
  const def      = _tmplPhaseDefaults(mesoKey);
  const DAY_NAMES = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];

  let html = `<div id="printable-output">
    <div class="card section-mb" style="border-color:rgba(59,122,196,0.4);">
      <div style="font-family:'Bebas Neue',sans-serif;font-size:24px;letter-spacing:1px;">${athlete} — Week ${weekNum} · ${mesoLbl}</div>
      <div style="font-size:11px;color:var(--text3);margin-top:4px;font-family:\'DM Mono\',monospace;">${days.length} training days · ${def.sets} sets · ${def.reps} reps · ${def.load} · ${def.tempo}</div>
    </div>`;

  days.forEach((dayKey, i) => {
    if (dayKey === 'rest') {
      html += `<div class="card section-mb" style="border-color:rgba(255,255,255,0.04);">
        <div style="font-family:'Bebas Neue',sans-serif;font-size:18px;letter-spacing:1px;color:var(--text3);">😴 Day ${i+1} — Rest</div>
      </div>`;
      return;
    }
    const dtLabel = (DAY_TYPES[dayKey]||{}).label || dayKey;
    const label = `Day ${i+1} (${DAY_NAMES[i]||''}) — ${dtLabel}`;
    html += _tmplDayCard(dayKey, label, athlete, acwr, 'green', mesoLbl, bw, rm1, def, 'wk'+weekNum+'d'+i, true);
  });

  html += '</div>';
  const out = document.getElementById('programOutput');
  out.innerHTML = html;
  afterGenerate();
  showStatus('📋 Week template ready — expand each day to program');
}

// ── Mesocycle Template ────────────────────────────────────────
function generateTemplateMeso() {
  const athlete    = document.getElementById('prog-athlete').value;
  const mesoKey    = document.getElementById('prog-meso').value;
  const mesoLbl    = (MESO[mesoKey]||{}).label || mesoKey;
  const totalWeeks = parseInt(document.getElementById('prog-meso-weeks')?.value) || 4;
  const days       = getSelectedDays('meso-day-structure-editor');
  const live       = computeLiveACWR(athlete);
  const acwr       = live ? live.acwr.toFixed(3) : '—';
  const bw         = getLatestBW(athlete);
  const rm1        = ATHLETE_1RM[athlete] || {};
  const DAY_NAMES  = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];

  // Wave loading defaults per week
  const weekLoadShift = (wi, total) => {
    // Simple linear progression: each week load band shifts up ~2%
    const base = _tmplPhaseDefaults(mesoKey);
    // Compute start/end % numerically
    const loadParts = base.load.match(/(\d+)-(\d+)%/);
    if (!loadParts) return base;
    const lo = parseInt(loadParts[1]) + wi * 2;
    const hi = parseInt(loadParts[2]) + wi * 2;
    const repParts = base.reps.match(/(\d+)-(\d+)/);
    const repLo = repParts ? Math.max(1, parseInt(repParts[1]) - Math.floor(wi/2)) : base.reps;
    const repHi = repParts ? Math.max(1, parseInt(repParts[2]) - Math.floor(wi/2)) : base.reps;
    return { ...base, load: lo + '-' + hi + '%', reps: repLo + '-' + repHi };
  };

  // Store meso context for copy/send functions
  window._tmplMesoCtx = { athlete: athlete, mesoKey: mesoKey, totalWeeks: totalWeeks, days: days };

  let html = `<div id="printable-output">
    <div class="card section-mb" style="border-color:rgba(59,122,196,0.4);">
      <div style="display:flex;align-items:flex-start;justify-content:space-between;flex-wrap:wrap;gap:10px;">
        <div>
          <div style="font-family:'Bebas Neue',sans-serif;font-size:24px;letter-spacing:1px;">🗓 ${athlete} — ${totalWeeks}-Week ${mesoLbl} Template</div>
          <div style="font-size:11px;color:var(--text3);margin-top:4px;font-family:\'DM Mono\',monospace;">${days.length} days/week · ${totalWeeks} weeks · Fill Week 1, copy across, then send to Periodization</div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:4px;">
          <button onclick="tmplExpandWeek(1)" style="background:rgba(255,255,255,0.08);border:1px solid var(--border);border-radius:6px;padding:6px 12px;color:var(--text2);font-size:11px;cursor:pointer;">▼ Expand Week 1</button>
          <button onclick="tmplCopyWeek1ToAll()" style="background:rgba(34,197,94,0.15);border:1px solid rgba(34,197,94,0.3);border-radius:6px;padding:6px 14px;color:var(--green);font-size:12px;font-weight:600;cursor:pointer;">⎘ Copy Wk 1 → All Weeks</button>
          <button onclick="tmplSendToPeriodization()" style="background:rgba(168,85,247,0.2);border:1px solid rgba(168,85,247,0.4);border-radius:6px;padding:6px 14px;color:var(--purple);font-size:12px;font-weight:600;cursor:pointer;">📈 Send to Periodization</button>
        </div>
      </div>
    </div>`;

  for (let wi = 0; wi < totalWeeks; wi++) {
    const def = weekLoadShift(wi, totalWeeks);
    html += `<div style="margin-bottom:4px;padding:8px 14px;background:rgba(14,51,134,0.15);border-radius:8px;border-left:4px solid var(--blue);cursor:pointer;display:flex;align-items:center;gap:12px;"
      onclick="tmplExpandWeek(${wi+1})" title="Click to expand all sessions in this week">
      <div style="flex:1;">
        <div style="font-family:'Bebas Neue',sans-serif;font-size:18px;letter-spacing:1px;">Week ${wi+1} — Click to expand ▼</div>
        <div style="font-size:10px;color:var(--text3);font-family:\'DM Mono\',monospace;">${def.sets} sets · ${def.reps} reps · ${def.load} · RPE ${def.rpe}</div>
      </div>
    </div>`;

    days.forEach((dayKey, di) => {
      if (dayKey === 'rest') {
        html += `<div class="card section-mb" style="border-color:rgba(255,255,255,0.04);padding:10px 14px;">
          <div style="font-size:13px;color:var(--text3);">😴 W${wi+1} Day ${di+1} — Rest</div>
        </div>`;
        return;
      }
      const dtLabel = (DAY_TYPES[dayKey]||{}).label || dayKey;
      const label   = `W${wi+1} Day ${di+1} (${DAY_NAMES[di]||''}) — ${dtLabel}`;
      html += _tmplDayCard(dayKey, label, athlete, acwr, 'green', mesoLbl, bw, rm1, def, 'wk'+(wi+1)+'d'+di, true);
    });
  }

  html += '</div>';
  const out = document.getElementById('programOutput');
  out.innerHTML = html;
  afterGenerate();
  // Auto-expand week 1 so user sees content immediately
  setTimeout(() => tmplExpandWeek(1), 100);
  showStatus('📋 ' + totalWeeks + '-week template ready — click any week header to expand sessions');
}


function tmplOnCatChange(sel) {
  const cat   = sel.value;
  const block = sel.dataset.block;
  const row   = sel.dataset.row;
  // Find the paired exercise select in same row
  const exSel = sel.closest('.exercise-row')?.querySelector('.tmpl-ex-sel');
  if (!exSel) return;
  exSel.innerHTML = '<option value="">— Exercise —</option>';
  if (!cat) return;
  EXERCISE_DB.filter(e => e.cat === cat)
    .sort((a,b) => a.name.localeCompare(b.name))
    .forEach(e => {
      const o = document.createElement('option');
      o.value = e.name;
      o.textContent = e.name + (e.video ? ' ▶' : '');
      exSel.appendChild(o);
    });
}

function tmplOnExChange(sel) {
  // Could auto-fill load from 1RM here in future
  const name = sel.value;
  if (!name) return;
  const athlete = document.getElementById('prog-athlete')?.value || currentPlayer;
  const rm1     = ATHLETE_1RM[athlete] || {};
  const rm      = rm1[name];
  const mesoKey = document.getElementById('prog-meso')?.value || 'inseason';
  // Hint 1RM load in nearest load input
  if (rm) {
    const row      = sel.closest('.exercise-row');
    const loadInp  = row?.querySelectorAll('input[type="text"]')[2]; // 3rd input = load
    if (loadInp && !loadInp.value) {
      loadInp.placeholder = `1RM: ${rm}lbs`;
    }
  }
}

function addTemplateRow(btn, type, blockLetter) {
  const rows = btn.closest('.program-block')?.querySelector('.tmpl-rows');
  if (!rows) return;
  const rowCount = rows.children.length;

  const allCats = [...new Set(EXERCISE_DB.map(e=>e.cat).filter(Boolean))].sort();
  const catOpts = '<option value="">— Category —</option>' + allCats.map(c=>`<option value="${c}">${c}</option>`).join('');
  const exCell  = `<div style="display:flex;gap:4px;align-items:center;min-width:0;flex:2;">
    <select class="tmpl-cat-sel" data-block="${blockLetter}" data-row="${rowCount}" onchange="tmplOnCatChange(this)"
      style="flex:1;background:var(--bg3);border:1px solid var(--border);border-radius:4px;padding:3px 5px;color:var(--text3);font-family:'DM Mono',monospace;font-size:9px;min-width:60px;">${catOpts}</select>
    <select class="tmpl-ex-sel" data-block="${blockLetter}" data-row="${rowCount}" onchange="tmplOnExChange(this)"
      style="flex:1.5;background:var(--bg3);border:1px solid var(--border);border-radius:4px;padding:3px 5px;color:var(--text);font-family:'DM Mono',monospace;font-size:9px;min-width:80px;">
      <option value="">— Exercise —</option>
    </select>
  </div>`;

  const inp = (ph, w='60px') =>
    `<div style="min-width:${w};"><input type="text" placeholder="${ph}" style="width:100%;background:var(--bg3);border:1px solid var(--border);border-radius:4px;color:var(--text);font-family:'DM Mono',monospace;font-size:10px;padding:3px 6px;box-sizing:border-box;"></div>`;

  let inner = exCell;
  if (type==='lift')  inner += inp('Sets','52px')+inp('Reps','52px')+inp('Load','70px')+inp('Tempo','72px')+inp('Rest','52px')+inp('RPE','38px')+inp('Notes','80px');
  if (type==='speed') inner += inp('Sets','44px')+inp('Dist','60px')+inp('Rest','52px')+inp('Int%','52px')+inp('Cues','100px');
  if (type==='esd')   inner += inp('Sets','44px')+inp('Time','60px')+inp('Rest','52px')+inp('HR','52px')+inp('Notes','100px');
  if (type==='prep')  inner += inp('Sets','44px')+inp('Reps/Time','70px')+inp('Side','52px')+inp('Cues','100px');

  const div = document.createElement('div');
  div.className = 'exercise-row';
  div.style.cssText = 'display:flex;gap:6px;align-items:center;padding:4px 6px;';
  div.innerHTML = inner;
  rows.appendChild(div);
}


// ── PROGRAM TEMPLATE CONTEXT FOR AI ─────────────────────────────────────────
function sendToPeriodization() {
  var output = document.getElementById('programOutput');
  if (!output || !output.innerHTML.trim()) {
    alert('Load a program first using the Base Program selector above.');
    return;
  }
  
  var val = (document.getElementById('prog-template-context')||{}).value;
  var athlete = (document.getElementById('prog-athlete')||{}).value || currentPlayer;
  var def = PHASE_DEFAULTS['offseason'] || PHASE_DEFAULTS['inseason'];
  
  var exercises = [];
  var seen = {};
  
  // Extract from OC_PROGRAMS if template selected
  if (val && !val.startsWith('__saved__') && typeof OC_PROGRAMS !== 'undefined' && OC_PROGRAMS[val]) {
    OC_PROGRAMS[val].forEach(function(s) {
      if (s.type !== 'lift' && s.type !== 'general') return;
      s.exercises.forEach(function(e) {
        if (!e.name || seen[e.name]) return;
        seen[e.name] = true;
        var dbEx = EXERCISE_DB.find(function(x){ return x && x.name === e.name; });
        var rm = ((ATHLETE_1RM[athlete]||{})[e.name]) || 0;
        var setsNum = Math.round(parseFloat(e.sets) || def.sets[0]);
        var repsNum = Math.round(parseFloat(e.reps) || def.repsLo);
        var loadPct = def.loadStart;
        if (e.load) { var lm = String(e.load).match(/(\d+)/); if (lm && rm > 0) loadPct = Math.round((parseInt(lm[1])/rm)*100); }
        exercises.push({
          name: e.name, cat: dbEx?dbEx.cat:'', video: dbEx?dbEx.video:'',
          rm: rm, curve: 'linear',
          startSets: setsNum, endSets: setsNum+1,
          startRepsLo: repsNum, startRepsHi: repsNum+2,
          endRepsLo: Math.max(1,repsNum-2), endRepsHi: repsNum,
          startLoad: loadPct, endLoad: Math.min(95,loadPct+8),
          tempo: e.tempo || '3-1-1-0',
          startRPE: def.rpeStart, endRPE: def.rpeEnd,
        });
      });
    });
  } else {
    // Parse from rendered HTML table cells
    output.querySelectorAll('tr').forEach(function(row) {
      var cells = row.querySelectorAll('td');
      if (cells.length < 2) return;
      var name = cells[0].textContent.trim();
      if (!name || name === 'Exercise') return;
      if (seen[name]) return;
      seen[name] = true;
      var dbEx = EXERCISE_DB.find(function(x){ return x && x.name === name; });
      var rm = ((ATHLETE_1RM[athlete]||{})[name]) || 0;
      var setsNum = Math.round(parseFloat(cells[1]?cells[1].textContent:'') || def.sets[0]);
      var repsNum = Math.round(parseFloat(cells[2]?cells[2].textContent:'') || def.repsLo);
      exercises.push({
        name: name, cat: dbEx?dbEx.cat:'', video: dbEx?dbEx.video:'',
        rm: rm, curve: 'linear',
        startSets: setsNum, endSets: setsNum+1,
        startRepsLo: repsNum, startRepsHi: repsNum+2,
        endRepsLo: Math.max(1,repsNum-2), endRepsHi: repsNum,
        startLoad: def.loadStart, endLoad: Math.min(95,def.loadStart+8),
        tempo: '3-1-1-0', startRPE: def.rpeStart, endRPE: def.rpeEnd,
      });
    });
  }
  
  if (!exercises.length) {
    alert('No lift exercises found to send. Only lift sessions are sent to the periodization tool.');
    return;
  }
  
  // Merge into perioPlan (don't clear existing)
  var added = 0;
  exercises.forEach(function(ex) {
    if (!perioPlan.exercises.find(function(e){ return e.name===ex.name; })) {
      perioPlan.exercises.push(ex);
      added++;
    }
  });
  
  // Switch to periodization tab
  var periBtn = document.getElementById('ptab-perio');
  if (periBtn) switchProgTab('perio', periBtn);
  perioRenderExList();
  showStatus('✅ Sent ' + added + ' exercises to Periodization (' + (exercises.length-added) + ' already there)');
}

function saveLoadedProgram() {
  var output = document.getElementById('programOutput');
  if (!output || !output.innerHTML.trim()) { alert('No program loaded to save.'); return; }
  var val = (document.getElementById('prog-template-context')||{}).value;
  var name = val ? val.replace('__saved__','') : 'My Program';
  name = prompt('Save program as:', name + ' (edited)');
  if (!name) return;
  var athlete = (document.getElementById('prog-athlete')||{}).value || currentPlayer;
  var prog = {
    id: Date.now(),
    name: name,
    notes: 'Edited from template',
    athlete: athlete,
    meso: (document.getElementById('prog-meso')||{}).value || 'offseason',
    macro: (document.getElementById('prog-macro')||{}).value || 'offseason',
    scope: 'meso', scopeLabel: 'Mesocycle', mesoLabel: name,
    html: output.innerHTML,
    content: output.innerHTML,
    created: new Date().toISOString(),
    isTemplate: false,
  };
  SAVED_PROGRAMS.unshift(prog);
  persistPrograms();
  showStatus('✅ Saved "' + name + '" to My Programs');
  alert('Saved! Find it in My Programs under ' + athlete);
}

function loadProgramToSession() {
  var val = (document.getElementById('prog-template-context')||{}).value;
  if (!val) { alert('Select a Base Program first'); return; }
  
  var output = document.getElementById('programOutput');
  if (!output) return;

  if (val.startsWith('__saved__')) {
    var id = parseInt(val.replace('__saved__',''));
    var prog = SAVED_PROGRAMS.find(function(p){ return p.id===id; });
    if (prog) {
      // Use existing rendered HTML if available, otherwise render from template
      var templateKey = Object.keys(OC_PROGRAMS||{}).find(function(k){ return k===prog.name; });
      output.innerHTML = templateKey ? renderTemplateHTML(templateKey) : (prog.html||prog.content||'');
      switchProgTab('session', document.getElementById('ptab-session'));
      showStatus('✅ Loaded "' + prog.name + '" — edit cells then save');
      return;
    }
  }
  
  // OC_PROGRAMS template — render using same format as My Programs viewer
  if (typeof OC_PROGRAMS !== 'undefined' && OC_PROGRAMS[val]) {
    output.innerHTML = renderTemplateHTML(val);
    switchProgTab('session', document.getElementById('ptab-session'));
    showStatus('✅ Loaded "' + val + '" — click any cell to edit, then save');
    return;
  }
  
  alert('Program not found');
}

// ── PHASE DESCRIPTION on dropdown change ────────────────────────────────────
