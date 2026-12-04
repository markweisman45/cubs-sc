// js/app/04-periodization.js — part 4 of 21 of the dashboard core, split out of index.html
// Load order matters: index.html loads js/app/01 … 21 in order, where the inline script used to be.
// ══════════════════════════════════════════════════════════════════
// PERIODIZATION BUILDER
// ══════════════════════════════════════════════════════════════════

let perioPlan = { exercises: [] };

const PERIO_CURVES = {
  linear: { label:'Linear',           desc:'Steady week-over-week increase' },
  wave:   { label:'Wave',             desc:'Heavy → Light → Medium pattern' },
  step:   { label:'Step (3+1)',       desc:'3 weeks build → 1 week deload' },
};

const CURVE_COLORS = { linear:'#3B7AC4', wave:'#f59e0b', step:'#22c55e' };

// ── PHASE DEFAULTS based on Rep Scheme Continuum & Relative Intensity Table ──
// Z1=Strength Endurance(13-20 reps, 65-70%), Z2=Hypertrophy(9-12, 70-76%)
// Z3=Functional Hypertrophy(5-8, 78-83%), Z4=Relative Strength(1-5, 85-100%)
const PHASE_DEFAULTS = {
  // ── ACCUMULATION (high volume, moderate intensity) ────────────────────────
  accumulation: { sets:[3,5], repsLo:8,  repsHi:12, loadStart:70, loadEnd:78,  rpeStart:6.5, rpeEnd:7.5,
    label:'Accumulation', zone:'Z2', restSec:'90-120', tempo:'3-1-1-0',
    description:'High volume, metabolic hypertrophy. Volume drives adaptation.' },
  // ── TRANSMUTATION (moderate volume, high intensity) ───────────────────────
  transmutation: { sets:[4,5], repsLo:4,  repsHi:7,  loadStart:80, loadEnd:88,  rpeStart:7.5, rpeEnd:8.5,
    label:'Transmutation', zone:'Z3', restSec:'180-240', tempo:'4-1-1-0',
    description:'Functional hypertrophy to relative strength. Intensification phase.' },
  // ── REALIZATION (low volume, maximal intensity) ───────────────────────────
  realization: { sets:[3,4],  repsLo:1,  repsHi:4,  loadStart:88, loadEnd:97,  rpeStart:8.5, rpeEnd:9.5,
    label:'Realization', zone:'Z4', restSec:'300-480', tempo:'2-1-1-0',
    description:'Peak strength expression. Neural drive. Low volume, max intensity.' },
  // ── IN-SEASON MAINTENANCE ─────────────────────────────────────────────────
  inseason: { sets:[2,3],  repsLo:3,  repsHi:5,  loadStart:80, loadEnd:85,  rpeStart:7.0, rpeEnd:8.0,
    label:'In-Season', zone:'Z4', restSec:'180-300', tempo:'3-1-1-0',
    description:'Maintain strength & power. Minimize fatigue. Heavy but low volume.' },
  // ── OFF-SEASON GENERAL ───────────────────────────────────────────────────
  offseason: { sets:[3,4],  repsLo:6,  repsHi:10, loadStart:72, loadEnd:80,  rpeStart:7.0, rpeEnd:8.0,
    label:'Off-Season', zone:'Z2-Z3', restSec:'120-180', tempo:'3-1-1-0',
    description:'General strength development. Balanced volume and intensity.' },
  // ── SPRING TRAINING ──────────────────────────────────────────────────────
  spring: { sets:[3,4], repsLo:5, repsHi:8, loadStart:75, loadEnd:85, rpeStart:7.0, rpeEnd:8.0,
    label:'Spring Training', zone:'Z3-Z4', restSec:'150-240', tempo:'3-1-1-0',
    description:'Ramp into competition readiness. Rising intensity, controlled volume.' },
  // ── DELOAD / RESTORATION ─────────────────────────────────────────────────
  restore: { sets:[2,3], repsLo:6, repsHi:10, loadStart:55, loadEnd:65, rpeStart:5.0, rpeEnd:6.0,
    label:'Deload', zone:'Z1-Z2', restSec:'60-120', tempo:'3-1-1-0',
    description:'Planned fatigue dissipation. Low volume and intensity to restore readiness.' },
  // ── SPECIFIC ZONES ────────────────────────────────────────────────────────
  z1_endurance: { sets:[3,5],  repsLo:13, repsHi:20, loadStart:60, loadEnd:68,  rpeStart:6.0, rpeEnd:7.0,
    label:'Z1 Strength Endurance', zone:'Z1', restSec:'0-90', tempo:'2-1-1-0',
    description:'Metabolic demand. High reps, short rest. 60-68% 1RM.' },
  z2_hypertrophy: { sets:[4,5], repsLo:9, repsHi:12, loadStart:70, loadEnd:76,  rpeStart:7.0, rpeEnd:8.0,
    label:'Z2 Hypertrophy', zone:'Z2', restSec:'90-120', tempo:'3-1-1-0',
    description:'Metabolic hypertrophy. 70-76% 1RM. 40-70s TUT per set.' },
  z3_funct_hyp: { sets:[3,5],  repsLo:5,  repsHi:8,  loadStart:78, loadEnd:83,  rpeStart:7.5, rpeEnd:8.5,
    label:'Z3 Functional Hypertrophy', zone:'Z3', restSec:'120-180', tempo:'4-1-1-0',
    description:'Neuro-metabolic. 78-83% 1RM. 20-40s TUT per set.' },
  z4_relative: { sets:[3,5],   repsLo:1,  repsHi:5,  loadStart:85, loadEnd:97,  rpeStart:8.0, rpeEnd:9.5,
    label:'Z4 Relative Strength', zone:'Z4', restSec:'300-480', tempo:'2-1-1-0',
    description:'Neural drive. 85-100% 1RM. 0-20s TUT. Full neural recovery between sets.' },
  power_ssc: { sets:[3,5],     repsLo:2,  repsHi:5,  loadStart:75, loadEnd:85,  rpeStart:7.0, rpeEnd:8.5,
    label:'Power/SSC', zone:'Z4', restSec:'180-300', tempo:'X-0-1-0',
    description:'Explosive/SSC. Max intent. 75-85% 1RM. X = maximal speed.' },
  restore: { sets:[2,3],       repsLo:8,  repsHi:12, loadStart:50, loadEnd:60,  rpeStart:5.0, rpeEnd:6.5,
    label:'Restoration', zone:'Z1', restSec:'60-90', tempo:'2-1-1-0',
    description:'Recovery/unload week. 50-60% 1RM. Low demand, maintain movement quality.' },
  // Legacy aliases
  hyp1: { sets:[3,4], repsLo:8, repsHi:12, loadStart:70, loadEnd:76, rpeStart:7.0, rpeEnd:8.0,
    label:'Hypertrophy I', zone:'Z2', restSec:'90-120', tempo:'3-1-1-0', description:'Metabolic hypertrophy block.' },
  hyp2: { sets:[4,5], repsLo:6, repsHi:10, loadStart:76, loadEnd:82, rpeStart:7.5, rpeEnd:8.5,
    label:'Hypertrophy II', zone:'Z2-Z3', restSec:'120-180', tempo:'4-1-1-0', description:'Functional hypertrophy block.' },
  relstr: { sets:[3,5], repsLo:3, repsHi:6, loadStart:82, loadEnd:90, rpeStart:8.0, rpeEnd:9.0,
    label:'Relative Strength', zone:'Z4', restSec:'240-360', tempo:'3-1-1-0', description:'Relative strength block.' },
  maxstr: { sets:[3,5], repsLo:1, repsHi:4, loadStart:88, loadEnd:97, rpeStart:8.5, rpeEnd:9.5,
    label:'Max Strength', zone:'Z4', restSec:'300-480', tempo:'2-1-1-0', description:'Max strength block.' },
  power1: { sets:[3,5], repsLo:2, repsHi:5, loadStart:75, loadEnd:85, rpeStart:7.0, rpeEnd:8.5,
    label:'Power I', zone:'Z4', restSec:'180-300', tempo:'X-0-1-0', description:'Power/SSC block.' },
  power2: { sets:[4,6], repsLo:2, repsHi:4, loadStart:65, loadEnd:78, rpeStart:7.0, rpeEnd:8.0,
    label:'Power II', zone:'Z3-Z4', restSec:'180-300', tempo:'X-0-1-0', description:'Power endurance block.' },
  power3: { sets:[4,6], repsLo:2, repsHi:4, loadStart:55, loadEnd:68, rpeStart:6.5, rpeEnd:8.0,
    label:'Power III', zone:'Z2-Z3', restSec:'120-240', tempo:'X-0-1-0', description:'Speed-strength block.' },
};

// ── RELATIVE INTENSITY TABLE (from Programming Resources) ───────────────────
// riTable[reps][sets] = % of 1RM
const RI_TABLE = {
  1:  {1:100.0, 2:95.0, 3:92.5, 4:90.0, 5:87.5, 6:85.0, 8:80.0, 10:72.5},
  2:  {1:97.5,  2:92.8, 3:90.3, 4:87.8, 5:85.5, 6:83.0, 8:78.0, 10:70.8},
  3:  {1:95.0,  2:90.3, 3:88.0, 4:85.5, 5:83.3, 6:80.8, 8:76.0, 10:69.0},
  4:  {1:92.5,  2:88.0, 3:85.8, 4:83.3, 5:81.0, 6:78.8, 8:74.0, 10:67.3},
  5:  {1:90.0,  2:85.5, 3:83.3, 4:81.0, 5:78.8, 6:76.5, 8:72.0, 10:65.3},
  6:  {1:83.0,  2:79.0, 3:77.0, 4:75.0, 5:73.0, 6:71.3, 8:67.0, 10:61.0},
  7:  {1:80.0,  2:76.0, 3:74.0, 4:72.0, 5:70.0, 6:68.3, 8:64.5, 10:58.8},
  8:  {1:78.0,  2:74.3, 3:72.3, 4:70.3, 5:68.5, 6:66.8, 8:63.0, 10:57.5},
  9:  {1:76.0,  2:72.5, 3:70.5, 4:68.8, 5:67.0, 6:65.3, 8:61.8, 10:56.3},
  10: {1:74.0,  2:70.5, 3:68.5, 4:66.8, 5:65.0, 6:63.5, 8:60.0, 10:54.8},
  11: {1:72.0,  2:68.8, 3:67.0, 4:65.5, 5:63.8, 6:62.3, 8:59.0, 10:53.8},
  12: {1:70.0,  2:66.8, 3:65.3, 4:63.8, 5:62.3, 6:61.0, 8:57.8, 10:52.8},
  15: {1:66.0,  2:63.0, 3:61.5, 4:60.0, 5:58.8, 6:57.5, 8:54.5, 10:49.8},
  20: {1:60.0,  2:57.3, 3:56.0, 4:54.8, 5:53.8, 6:52.5, 8:50.0, 10:45.8},
};

// Get relative intensity for given reps and sets
function getRelativeIntensity(reps, sets) {
  var repKey = [1,2,3,4,5,6,7,8,9,10,11,12,15,20].reduce(function(prev, curr) {
    return Math.abs(curr - reps) < Math.abs(prev - reps) ? curr : prev;
  });
  var setKey = [1,2,3,4,5,6,8,10].reduce(function(prev, curr) {
    return Math.abs(curr - sets) < Math.abs(prev - sets) ? curr : prev;
  });
  return (RI_TABLE[repKey] && RI_TABLE[repKey][setKey]) || 75;
}

// ── REST PERIOD GUIDE ────────────────────────────────────────────────────────
const REST_GUIDE = [
  { maxSec: 30,  recovery: '<50% Metabolic',           method: 'Strength Endurance / Hypertrophy',  color: '#22c55e' },
  { maxSec: 90,  recovery: '>90% Metabolic',           method: 'General Strength / F. Hypertrophy', color: '#84cc16' },
  { maxSec: 150, recovery: 'Near Complete Metabolic',  method: 'F. Hypertrophy / Relative Strength', color: '#eab308' },
  { maxSec: 240, recovery: 'Near Complete Neural',     method: 'Relative Strength',                  color: '#f97316' },
  { maxSec: 600, recovery: 'Complete Neural',          method: 'Power / SSC / Max Strength',         color: '#ef4444' },
];

function getRestGuide(restStr) {
  var match = String(restStr).match(/(\d+)/);
  if (!match) return null;
  var secs = parseInt(match[1]);
  // Convert min:sec format
  var minMatch = String(restStr).match(/(\d+):(\d+)/);
  if (minMatch) secs = parseInt(minMatch[1]) * 60 + parseInt(minMatch[2]);
  return REST_GUIDE.find(function(r) { return secs <= r.maxSec; }) || REST_GUIDE[REST_GUIDE.length-1];
}

// ── TEMPO GUIDE ──────────────────────────────────────────────────────────────
function getTempoGuide(tempo) {
  var parts = String(tempo||'').split('-');
  if (parts.length < 4) return null;
  var labels = ['Lowering', 'Pause at bottom', 'Return', 'Pause at top'];
  return parts.map(function(p, i) {
    var sec = p === 'X' ? 'Explosive' : (parseInt(p) + 's');
    return sec + ' ' + labels[i];
  }).join(' → ');
}

function initPeriodization() {
  // Athletes
  const athSel = document.getElementById('perio-athlete');
  if (athSel && !athSel.options.length) {
    Object.keys(PLAYERS).forEach(n => {
      const o = document.createElement('option');
      o.value = n; o.textContent = n; athSel.appendChild(o);
    });
  }
  // Categories
  const catSel = document.getElementById('perio-cat-sel');
  if (catSel && catSel.options.length <= 1) {
    const cats = [...new Set(EXERCISE_DB.map(e => e.cat).filter(Boolean))].sort();
    cats.forEach(c => {
      const o = document.createElement('option');
      o.value = c; o.textContent = c; catSel.appendChild(o);
    });
  }
  perioRenderExList();
}

function perioOnCatChange() {
  const cat   = (document.getElementById('perio-cat-sel') || {}).value;
  const exSel = document.getElementById('perio-ex-sel');
  if (!exSel) return;
  exSel.innerHTML = '<option value="">— Exercise —</option>';
  if (!cat) return;
  EXERCISE_DB.filter(e => e.cat === cat).sort((a,b) => a.name.localeCompare(b.name)).forEach(e => {
    const o = document.createElement('option');
    o.value = e.name;
    o.textContent = e.name + (e.video ? ' ▶' : '');
    exSel.appendChild(o);
  });
}


// ── IMPORT EXERCISES FROM SAVED PROGRAM ──────────────────────
function perioImportProgram() {
  const athlete = (document.getElementById('perio-athlete') || {}).value || currentPlayer;
  const phase   = (document.getElementById('perio-phase') || {}).value || 'inseason';
  const athProgs = (athletePrograms[athlete] || []);
  // Also include My Programs templates
  const libProgs = (typeof SAVED_PROGRAMS !== 'undefined') ? SAVED_PROGRAMS : [];
  const seenIds = new Set(athProgs.map(p=>p.id));
  const allProgs = [...athProgs, ...libProgs.filter(p=>!seenIds.has(p.id))];

  if (!allProgs.length) {
    alert('No saved programs found. Templates are available in My Programs.');
    return;
  }

  // Build picker modal
  var existing = document.getElementById('perio-import-modal');
  if (existing) existing.remove();

  var modal = document.createElement('div');
  modal.id = 'perio-import-modal';
  modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.8);z-index:9999;display:flex;align-items:center;justify-content:center;padding:20px;';

  var box = document.createElement('div');
  box.style.cssText = 'background:var(--bg2);border:1px solid var(--border);border-radius:12px;width:100%;max-width:560px;max-height:85vh;display:flex;flex-direction:column;overflow:hidden;';

  // Header
  var hdr = document.createElement('div');
  hdr.style.cssText = 'padding:14px 18px;border-bottom:1px solid var(--border);display:flex;align-items:center;justify-content:space-between;flex-shrink:0;';
  hdr.innerHTML = '<div>' +
    '<div style="font-family:Bebas Neue,sans-serif;font-size:18px;letter-spacing:1px;">IMPORT PROGRAM INTO PERIODIZATION</div>' +
    '<div style="font-size:11px;color:var(--text3);margin-top:2px;">' + athlete + ' · ' + allProgs.length + ' program' + (allProgs.length!==1?'s':'') + ' available</div>' +
    '</div>' +
    '<button id="perio-import-close-btn" style="background:none;border:none;color:var(--text3);font-size:18px;cursor:pointer;">✕</button>';
  box.appendChild(hdr);
  // Wire close button
  var closeBtn2 = box.querySelector('#perio-import-close-btn');
  if (closeBtn2) closeBtn2.onclick = function() { var m = document.getElementById('perio-import-modal'); if(m) m.remove(); };

  // Search
  var srch = document.createElement('div');
  srch.style.cssText = 'padding:10px 14px;border-bottom:1px solid var(--border);flex-shrink:0;';
  srch.innerHTML = '<input id="perio-import-search" placeholder="Search programs…" oninput="perioFilterImportList(this.value)" ' +
    'style="width:100%;background:var(--bg3);border:1px solid var(--border);border-radius:6px;padding:7px 10px;color:var(--text);font-family:DM Mono,monospace;font-size:11px;box-sizing:border-box;">';
  box.appendChild(srch);

  // Program list
  var list = document.createElement('div');
  list.id = 'perio-import-list';
  list.style.cssText = 'flex:1;overflow-y:auto;padding:8px;';
  box.appendChild(list);

  modal.appendChild(box);
  document.body.appendChild(modal);

  window._perioImportProgs = allProgs;
  window._perioImportPhase = phase;
  perioFilterImportList('');
}

function perioFilterImportList(q) {
  var progs = window._perioImportProgs || [];
  var list  = document.getElementById('perio-import-list');
  if (!list) return;
  var filtered = q ? progs.filter(function(p) {
    return p.name.toLowerCase().includes(q.toLowerCase()) ||
           (p.phase||'').toLowerCase().includes(q.toLowerCase()) ||
           (p.type||'').toLowerCase().includes(q.toLowerCase());
  }) : progs;

  list.innerHTML = '';
  if (!filtered.length) {
    list.innerHTML = '<div style="padding:20px;text-align:center;color:var(--text3);font-size:12px;">No programs match</div>';
    return;
  }

  filtered.forEach(function(p) {
    var origIdx = progs.indexOf(p);
    var card = document.createElement('div');
    card.style.cssText = 'padding:12px 14px;border:1px solid var(--border);border-radius:8px;margin-bottom:8px;cursor:pointer;transition:background .15s;';
    card.onmouseenter = function() { card.style.background = 'var(--bg3)'; };
    card.onmouseleave = function() { card.style.background = ''; };

    var dt = new Date(p.created).toLocaleDateString('en-US', {month:'short', day:'numeric', year:'numeric'});
    card.innerHTML = '<div style="font-weight:600;font-size:13px;color:var(--text);">' + p.name + '</div>' +
      '<div style="font-size:10px;color:var(--text3);margin-top:3px;font-family:DM Mono,monospace;">' +
        (p.type||'') + ' · ' + (p.phase||'') + ' · ' + dt +
      '</div>' +
      (p.notes ? '<div style="font-size:10px;color:var(--text3);margin-top:2px;font-style:italic;">' + p.notes + '</div>' : '') +
      '<div style="margin-top:8px;padding:6px 10px;background:var(--bg3);border-radius:5px;font-size:10px;color:var(--text3);font-family:DM Mono,monospace;">Click to import exercises →</div>';

    card.onclick = function() { perioDoImport(origIdx); };
    list.appendChild(card);
  });
}

function perioDoImport(idx) {
  var prog  = (window._perioImportProgs || [])[idx];
  if (!prog) return;
  var phase = window._perioImportPhase || 'inseason';
  var def   = PHASE_DEFAULTS[phase] || PHASE_DEFAULTS.inseason;
  var athlete = (document.getElementById('perio-athlete') || {}).value || currentPlayer;

  var imported = [];
  var seen = {};

  // Template path: read directly from OC_PROGRAMS raw data
  if (prog.isTemplate && typeof OC_PROGRAMS !== 'undefined' && OC_PROGRAMS[prog.name]) {
    var sessions = OC_PROGRAMS[prog.name];
    sessions.forEach(function(s) {
      s.exercises.forEach(function(ex) {
        if (!ex.name || seen[ex.name]) return;
        // Only import lift exercises into periodization tool
        if (s.type !== 'lift' && s.type !== 'general') return;
        seen[ex.name] = true;
        var dbEx = EXERCISE_DB.find(function(e) { return e && e.name === ex.name; });
        var rm = ((ATHLETE_1RM[athlete] || {})[ex.name]) || 0;
        var loadPct = def.loadStart;
        if (ex.load) { var lm = String(ex.load).match(/(\d+)\s*(lbs|kg)?/i); if (lm && rm > 0) loadPct = Math.round((parseInt(lm[1])/rm)*100); }
        var setsNum = parseFloat(ex.sets) || def.sets[0];
        var repsNum = parseFloat(ex.reps) || def.repsLo;
        imported.push({
          name: ex.name,
          cat: dbEx ? dbEx.cat : '',
          video: dbEx ? dbEx.video : '',
          rm: rm, curve: 'linear',
          startSets: Math.round(setsNum), endSets: Math.round(setsNum) + 1,
          startRepsLo: repsNum, startRepsHi: repsNum + 2,
          endRepsLo: Math.max(1, repsNum - 2), endRepsHi: repsNum,
          startLoad: loadPct, endLoad: Math.min(95, loadPct + 8),
          tempo: ex.tempo || '3-1-1-0',
          startRPE: def.rpeStart, endRPE: def.rpeEnd,
        });
      });
    });
    if (imported.length) {
      document.getElementById('perio-import-modal').remove();
      // Merge into plan
      imported.forEach(function(ex) {
        if (!perioPlan.exercises.find(function(e) { return e.name === ex.name; }))
          perioPlan.exercises.push(ex);
      });
      perioRenderExList();
      showStatus('✅ Imported ' + imported.length + ' exercises from "' + prog.name + '"');
      return;
    }
  }

  // Parse exercises from program HTML content
  var tmp = document.createElement('div');
  tmp.innerHTML = prog.content || '';

  // Strategy -1: embedded JSON metadata block (most reliable — set by quickSaveProgram)
  var metaEl = tmp.querySelector('#prog-exercise-meta');
  if (metaEl) {
    try {
      var metaRaw = decodeURIComponent(metaEl.getAttribute('data-exercises') || '') || metaEl.textContent || '[]';
      var metaExercises = JSON.parse(metaRaw);
      metaExercises.forEach(function(ex) {
        if (!ex.name || seen[ex.name]) return;
        seen[ex.name] = true;
        var dbEx = EXERCISE_DB.find(function(e) { return e && e.name === ex.name; });
        var rm   = ((ATHLETE_1RM[athlete] || {})[ex.name]) || 0;
        var loadPct = def.loadStart;
        if (ex.load) { var lm2 = String(ex.load).match(/(\d+)%/); if (lm2) loadPct = parseInt(lm2[1]); }
        imported.push({
          name: ex.name, cat: ex.cat || (dbEx ? dbEx.cat : ''), video: ex.video || (dbEx ? dbEx.video : ''),
          rm: rm, curve: 'linear',
          startSets:   Math.round(parseFloat(ex.sets) || def.sets[0]),
          endSets:     Math.round(parseFloat(ex.sets) || def.sets[0]) + 1,
          startRepsLo: def.repsLo, startRepsHi: def.repsHi,
          endRepsLo:   Math.max(1, def.repsLo - 2), endRepsHi: Math.max(1, def.repsHi - 2),
          startLoad:   loadPct, endLoad: loadPct + 8,
          tempo:       ex.tempo || '3-1-1-0', startRPE: def.rpeStart, endRPE: def.rpeEnd,
        });
      });
    } catch(e) { console.warn('Meta parse error:', e); }
  }

  // Strategy 0: ex-name-input selects (renderExRow / Smart Generate output)
  tmp.querySelectorAll('.ex-name-input, select[data-ex-action="ex-pick"]').forEach(function(sel) {
    var name = sel.value || (sel.options[sel.selectedIndex] && sel.options[sel.selectedIndex].text) || '';
    name = name.trim();
    if (!name || name.length < 2 || seen[name] || name === '— Exercise —') return;
    var row  = sel.closest('.exercise-row');
    var sets = row ? (row.querySelector('input[data-ex-action="sets"]') || {}).value : '';
    var reps = row ? (row.querySelector('input[data-ex-action="reps"]') || {}).value : '';
    var load = row ? (row.querySelector('input[data-ex-action="loadOverride"]') || {}).value : '';
    var tempo= row ? (row.querySelector('input[data-ex-action="tempo"]') || {}).value : '';
    var rpe  = row ? (row.querySelector('input[data-ex-action="notes"]') || {}).value : '';
    var dbEx = EXERCISE_DB.find(function(e) { return e && e.name === name; });
    seen[name] = true;
    var rm = ((ATHLETE_1RM[athlete] || {})[name]) || 0;
    var loadPct = def.loadStart;
    if (load) { var lm = String(load).match(/(\d+)%/); if (lm) loadPct = parseInt(lm[1]); }
    imported.push({
      name: name, cat: dbEx ? dbEx.cat : '', video: dbEx ? dbEx.video : '', rm: rm, curve: 'linear',
      startSets:   Math.round(parseFloat(sets) || def.sets[0]),
      endSets:     Math.round(parseFloat(sets) || def.sets[0]) + 1,
      startRepsLo: def.repsLo, startRepsHi: def.repsHi,
      endRepsLo:   Math.max(1, def.repsLo - 2), endRepsHi: Math.max(1, def.repsHi - 2),
      startLoad:   loadPct, endLoad: loadPct + 8,
      tempo:       tempo || '3-1-1-0', startRPE: def.rpeStart, endRPE: def.rpeEnd,
    });
  });

  // Strategy 1: plain .exercise-row divs (manual template / older format)
  if (!imported.length) tmp.querySelectorAll('.exercise-row').forEach(function(row) {
    // Skip rows that already have ex-name-input (handled above)
    if (row.querySelector('.ex-name-input')) return;
    var cells = row.querySelectorAll('div');
    if (cells.length < 1) return;
    var name = (cells[0].textContent || '').trim();
    if (!name || name.length < 2 || seen[name]) return;
    var dbEx = EXERCISE_DB.find(function(e) { return e && e.name.toLowerCase() === name.toLowerCase(); });
    seen[name] = true;
    var rm = ((ATHLETE_1RM[athlete] || {})[name]) || 0;
    imported.push({
      name: dbEx ? dbEx.name : name, cat: dbEx ? dbEx.cat : '', video: dbEx ? dbEx.video : '',
      rm: rm, curve: 'linear',
      startSets: def.sets[0], endSets: def.sets[1],
      startRepsLo: def.repsLo, startRepsHi: def.repsHi,
      endRepsLo: def.repsLo, endRepsHi: def.repsHi,
      startLoad: def.loadStart, endLoad: def.loadEnd,
      tempo: '3-1-1-0', startRPE: def.rpeStart, endRPE: def.rpeEnd,
    });
  });

  // Strategy 2: parse .ex-name spans if exercise-row approach got nothing
  if (!imported.length) {
    tmp.querySelectorAll('.ex-name, [class*="ex-name"]').forEach(function(el) {
      var name = (el.textContent || '').trim();
      if (!name || seen[name]) return;
      var dbEx = EXERCISE_DB.find(function(e) { return e.name.toLowerCase() === name.toLowerCase(); });
      seen[name] = true;
      var rm = ((ATHLETE_1RM[athlete] || {})[name]) || 0;
      imported.push({
        name: dbEx ? dbEx.name : name, cat: dbEx ? dbEx.cat : '', video: dbEx ? dbEx.video : '',
        rm: rm, curve: 'linear',
        startSets: def.sets[0], endSets: def.sets[1],
        startRepsLo: def.repsLo, startRepsHi: def.repsHi,
        endRepsLo: def.repsLo, endRepsHi: def.repsHi,
        startLoad: def.loadStart, endLoad: def.loadEnd,
        tempo: '3-1-1-0', startRPE: def.rpeStart, endRPE: def.rpeEnd,
      });
    });
  }

  // Strategy 3: parse grid-session blocks stored in content
  if (!imported.length && prog.content) {
    // Try JSON if content is a serialized grid
    try {
      var data = JSON.parse(prog.content);
      if (data.blocks) {
        data.blocks.forEach(function(block) {
          (block.exercises || []).forEach(function(ex) {
            if (!ex.name || seen[ex.name]) return;
            seen[ex.name] = true;
            var dbEx = EXERCISE_DB.find(function(e) { return e.name === ex.name; });
            var rm = ((ATHLETE_1RM[athlete] || {})[ex.name]) || 0;
            imported.push({
              name: ex.name, cat: ex.cat || (dbEx ? dbEx.cat : ''), video: ex.video || (dbEx ? dbEx.video : ''),
              rm: rm, curve: 'linear',
              startSets: def.sets[0], endSets: def.sets[1],
              startRepsLo: def.repsLo, startRepsHi: def.repsHi,
              endRepsLo: def.repsLo, endRepsHi: def.repsHi,
              startLoad: def.loadStart, endLoad: def.loadEnd,
              tempo: ex.tempo || '3-1-1-0', startRPE: def.rpeStart, endRPE: def.rpeEnd,
            });
          });
        });
      }
    } catch(e) {}
  }

  document.getElementById('perio-import-modal').remove();

  if (!imported.length) {
    alert('Could not parse exercises from "' + prog.name + '". Make sure the program was created in the Session Builder or Grid Builder.');
    return;
  }

  // Merge with existing — skip dupes
  var added = 0;
  imported.forEach(function(ex) {
    if (!perioPlan.exercises.find(function(e) { return e.name === ex.name; })) {
      perioPlan.exercises.push(ex);
      added++;
    }
  });

  perioRenderExList();
  showStatus('Imported ' + added + ' exercises from "' + prog.name + '"' + (imported.length - added > 0 ? ' (' + (imported.length - added) + ' skipped — already in plan)' : ''));
}

function perioClearAll() {
  if (perioPlan.exercises.length && !confirm('Clear all exercises from the plan?')) return;
  perioPlan.exercises = [];
  perioRenderExList();
  var prev = document.getElementById('perio-preview');
  if (prev) prev.innerHTML = '';
}


function perioAddExercise() {
  const exSel = document.getElementById('perio-ex-sel');
  const name  = exSel ? exSel.value : '';
  if (!name) { showStatus('Select a category and exercise first'); return; }
  if (perioPlan.exercises.find(e => e.name === name)) {
    showStatus(name + ' is already in the plan'); return;
  }
  const ex      = EXERCISE_DB.find(e => e.name === name) || {};
  const athlete = (document.getElementById('perio-athlete') || {}).value || currentPlayer;
  const phase   = (document.getElementById('perio-phase') || {}).value || 'inseason';
  const def     = PHASE_DEFAULTS[phase] || PHASE_DEFAULTS.inseason;
  const rm      = ((ATHLETE_1RM[athlete] || {})[name]) || 0;

  perioPlan.exercises.push({
    name:       name,
    cat:        ex.cat  || '',
    video:      ex.video || '',
    rm:         rm,
    curve:      'linear',
    startSets:  def.sets[0],
    endSets:    def.sets[1],
    startRepsLo: def.repsLo,
    startRepsHi: def.repsHi,
    endRepsLo:   def.repsLo,
    endRepsHi:   def.repsHi,
    startLoad:  def.loadStart,
    endLoad:    def.loadEnd,
    tempo:      '3-1-1-0',
    startRPE:   def.rpeStart,
    endRPE:     def.rpeEnd,
  });

  if (exSel) exSel.value = '';
  perioRenderExList();
  showStatus('Added: ' + name);
}

function perioRenderExList() {
  const container = document.getElementById('perio-ex-list');
  if (!container) return;

  container.innerHTML = '';

  if (!perioPlan.exercises.length) {
    const msg = document.createElement('div');
    msg.style.cssText = 'padding:20px;text-align:center;color:rgba(255,255,255,0.3);font-size:11px;font-family:DM Mono,monospace;';
    msg.textContent = 'Add exercises above to build your phase plan';
    container.appendChild(msg);
    return;
  }

  perioPlan.exercises.forEach(function(ex, i) {
    const card = document.createElement('div');
    card.style.cssText = 'background:var(--bg3);border:1px solid var(--border);border-radius:8px;overflow:hidden;margin-bottom:6px;';

    // Header
    const hdr = document.createElement('div');
    hdr.style.cssText = 'display:flex;align-items:center;gap:8px;padding:8px 10px;border-bottom:1px solid rgba(255,255,255,0.06);';
    hdr.innerHTML = '<div style="flex:1;min-width:0;">' +
      '<div style="font-weight:600;font-size:12px;color:var(--text);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + ex.name + '</div>' +
      '<div style="font-size:9px;color:var(--text3);">' + ex.cat + (ex.rm ? ' · 1RM: ' + ex.rm + ' lbs' : '') + '</div>' +
      '</div>' +
      (ex.video ? '<a href="' + ex.video + '" target="_blank" style="color:var(--red);font-size:11px;text-decoration:none;">▶</a>' : '') +
      '<button data-idx="' + i + '" class="perio-del-btn" style="background:none;border:none;color:rgba(255,255,255,0.3);font-size:13px;cursor:pointer;">✕</button>';
    card.appendChild(hdr);

    // Curve selector
    const curves = document.createElement('div');
    curves.style.cssText = 'display:flex;gap:4px;padding:6px 10px;border-bottom:1px solid rgba(255,255,255,0.04);';
    Object.keys(PERIO_CURVES).forEach(function(key) {
      const btn = document.createElement('button');
      btn.textContent = PERIO_CURVES[key].label;
      btn.title = PERIO_CURVES[key].desc;
      btn.dataset.idx   = i;
      btn.dataset.curve = key;
      btn.className = 'perio-curve-btn';
      const active = ex.curve === key;
      btn.style.cssText = 'flex:1;padding:4px 6px;border-radius:4px;font-size:9px;font-family:DM Mono,monospace;cursor:pointer;transition:all .15s;' +
        'background:' + (active ? 'rgba(168,85,247,0.25)' : 'rgba(255,255,255,0.04)') + ';' +
        'border:1px solid ' + (active ? 'rgba(168,85,247,0.5)' : 'rgba(255,255,255,0.08)') + ';' +
        'color:' + (active ? 'var(--purple)' : 'var(--text3)') + ';';
      curves.appendChild(btn);
    });
    card.appendChild(curves);

    // Fields grid
    const grid = document.createElement('div');
    grid.style.cssText = 'padding:8px 10px;display:grid;grid-template-columns:1fr 1fr;gap:8px;';

    const fields = [
      { label:'Sets Start → End',    sf:'startSets',    ef:'endSets',    ph:'3',     ph2:'5'   },
      { label:'Reps Lo Start → End', sf:'startRepsLo',  ef:'endRepsLo',  ph:'6',     ph2:'3'   },
      { label:'Reps Hi Start → End', sf:'startRepsHi',  ef:'endRepsHi',  ph:'8',     ph2:'5'   },
      { label:'Load % Start → End',  sf:'startLoad',    ef:'endLoad',    ph:'70',    ph2:'85'  },
      { label:'RPE Start → End',     sf:'startRPE',     ef:'endRPE',     ph:'7',     ph2:'8.5' },
    ];

    fields.forEach(function(f) {
      const row = document.createElement('div');
      row.innerHTML = '<div style="font-size:8px;color:var(--text3);text-transform:uppercase;letter-spacing:.4px;margin-bottom:3px;font-family:DM Mono,monospace;">' + f.label + '</div>' +
        '<div style="display:flex;gap:4px;align-items:center;">' +
        '<input type="text" value="' + (ex[f.sf] !== undefined ? ex[f.sf] : '') + '" placeholder="' + f.ph + '" data-idx="' + i + '" data-field="' + f.sf + '" class="perio-field-input" style="flex:1;background:var(--bg2);border:1px solid var(--border);border-radius:3px;color:var(--text);font-family:DM Mono,monospace;font-size:10px;padding:3px 5px;min-width:0;">' +
        '<span style="color:var(--text3);font-size:9px;">→</span>' +
        '<input type="text" value="' + (ex[f.ef] !== undefined ? ex[f.ef] : '') + '" placeholder="' + f.ph2 + '" data-idx="' + i + '" data-field="' + f.ef + '" class="perio-field-input" style="flex:1;background:var(--bg2);border:1px solid var(--border);border-radius:3px;color:var(--text);font-family:DM Mono,monospace;font-size:10px;padding:3px 5px;min-width:0;">' +
        '</div>';
      grid.appendChild(row);
    });

    // Tempo row full width
    const tempoRow = document.createElement('div');
    tempoRow.style.gridColumn = '1 / -1';
    tempoRow.innerHTML = '<div style="font-size:8px;color:var(--text3);text-transform:uppercase;letter-spacing:.4px;margin-bottom:3px;font-family:DM Mono,monospace;">Tempo (Ecc-Pause-Con-Reset)</div>' +
      '<input type="text" value="' + (ex.tempo || '3-1-1-0') + '" placeholder="3-1-1-0" data-idx="' + i + '" data-field="tempo" class="perio-field-input" onfocus="showTempoTooltip(this)" onblur="hideTempoTooltip()" oninput="showTempoTooltip(this)" style="width:100%;background:var(--bg2);border:1px solid var(--border);border-radius:3px;color:var(--text);font-family:DM Mono,monospace;font-size:10px;padding:3px 5px;box-sizing:border-box;">';
    grid.appendChild(tempoRow);
    card.appendChild(grid);
    container.appendChild(card);
  });

  // Event delegation for all interactive elements
  container.onclick = function(e) {
    // Delete button
    const del = e.target.closest('.perio-del-btn');
    if (del) { perioPlan.exercises.splice(parseInt(del.dataset.idx), 1); perioRenderExList(); return; }
    // Curve button
    const curveBtn = e.target.closest('.perio-curve-btn');
    if (curveBtn) { perioPlan.exercises[parseInt(curveBtn.dataset.idx)].curve = curveBtn.dataset.curve; perioRenderExList(); return; }
  };
  container.oninput = function(e) {
    const inp = e.target.closest('.perio-field-input');
    if (inp) { perioPlan.exercises[parseInt(inp.dataset.idx)][inp.dataset.field] = inp.value; }
  };
}

// ── INTERPOLATION ENGINE ──────────────────────────────────────
function perioInterp(start, end, week, totalWeeks, curve, isDeload) {
  var s = parseFloat(start) || 0;
  var e = parseFloat(end)   || 0;
  if (isDeload) return Math.round((s * 0.6) * 2) / 2;
  var t = totalWeeks <= 1 ? 1 : (week - 1) / (totalWeeks - 1);
  if (curve === 'wave') {
    var factors = [0.85, 0.70, 0.78, 1.0];
    return Math.round((s + (e - s) * factors[(week-1) % 4]) * 2) / 2;
  }
  if (curve === 'step') {
    var pos = (week - 1) % 4;
    if (pos === 3) return Math.round(s * 0.6 * 2) / 2;
    return Math.round((s + (e - s) * Math.min(t * 1.33, 1)) * 2) / 2;
  }
  return Math.round((s + (e - s) * t) * 2) / 2;
}

function isDeloadWeek(week, deloadSetting) {
  if (deloadSetting === 'none') return false;
  if (deloadSetting === 'wk3')  return week % 4 === 0;
  if (deloadSetting === 'wk4')  return week % 5 === 0;
  return false;
}


// ── PERIODIZATION PLAN: SAVE & LOAD ──────────────────────────
const PERIO_PLANS_KEY = 'cubs_sc_perio_plans_v1';

function perioSavePlan() {
  if (!perioPlan.exercises.length) {
    showStatus('Add exercises to the plan before saving');
    return;
  }
  var athlete    = (document.getElementById('perio-athlete') || {}).value || currentPlayer;
  var phase      = (document.getElementById('perio-phase') || {}).value || 'inseason';
  var weeks      = (document.getElementById('perio-weeks') || {}).value || '4';
  var phaseLabel = ((MESO[phase] || {}).label) || phase;
  var suggested  = athlete.split(' ')[1] + ' — ' + phaseLabel + ' ' + weeks + 'wk Plan';
  var name = window.prompt('Save periodization plan as:', suggested);
  if (!name) return;

  // Read current field values from DOM inputs (user may have edited)
  var container = document.getElementById('perio-ex-list');
  if (container) {
    container.querySelectorAll('.perio-field-input').forEach(function(inp) {
      var idx   = parseInt(inp.dataset.idx);
      var field = inp.dataset.field;
      if (!isNaN(idx) && field && perioPlan.exercises[idx]) {
        // Round sets fields to whole numbers
        var val = inp.value;
        if (field === 'startSets' || field === 'endSets') {
          var n = parseInt(val);
          val = isNaN(n) ? val : String(n);
          inp.value = val;
        }
        perioPlan.exercises[idx][field] = val;
      }
    });
  }

  var plan = {
    id:        Date.now().toString(),
    name:      name,
    athlete:   athlete,
    phase:     phase,
    phaseLabel:phaseLabel,
    weeks:     parseInt(weeks),
    sessPerWk: parseInt((document.getElementById('perio-sessions-pw') || {}).value) || 3,
    deload:    (document.getElementById('perio-deload') || {}).value || 'wk3',
    exercises: JSON.parse(JSON.stringify(perioPlan.exercises)),
    created:   new Date().toISOString(),
  };

  // Save to localStorage
  var plans = [];
  try { plans = JSON.parse(localStorage.getItem(PERIO_PLANS_KEY) || '[]'); } catch(e) {}
  plans.unshift(plan);
  try { localStorage.setItem(PERIO_PLANS_KEY, JSON.stringify(plans)); } catch(e) {}

  // Also save to athlete programs for access from Programs tab
  if (!athletePrograms[athlete]) athletePrograms[athlete] = [];
  var progContent = '<div class="perio-plan-meta" data-plan="' + encodeURIComponent(JSON.stringify(plan)) + '">' +
    '<div style="font-family:DM Mono,monospace;font-size:11px;color:var(--text3);padding:8px 0;">' +
    '📈 Periodization Plan · ' + phaseLabel + ' · ' + weeks + ' weeks · ' + plan.exercises.length + ' exercises' +
    '</div>' +
    '<table style="width:100%;border-collapse:collapse;font-size:11px;">' +
    '<thead><tr>' +
    '<th style="text-align:left;padding:4px 8px;color:var(--text3);font-size:10px;">Exercise</th>' +
    '<th style="text-align:center;padding:4px 6px;color:var(--text3);font-size:10px;">Curve</th>' +
    '<th style="text-align:center;padding:4px 6px;color:var(--text3);font-size:10px;">Sets</th>' +
    '<th style="text-align:center;padding:4px 6px;color:var(--text3);font-size:10px;">Load %</th>' +
    '<th style="text-align:center;padding:4px 6px;color:var(--text3);font-size:10px;">RPE</th>' +
    '</tr></thead><tbody>' +
    plan.exercises.map(function(ex) {
      return '<tr style="border-top:1px solid rgba(255,255,255,0.05);">' +
        '<td style="padding:4px 8px;color:var(--text);">' + ex.name + '</td>' +
        '<td style="padding:4px 6px;text-align:center;color:var(--text3);">' + (ex.curve||'linear') + '</td>' +
        '<td style="padding:4px 6px;text-align:center;font-family:DM Mono,monospace;">' + ex.startSets + '→' + ex.endSets + '</td>' +
        '<td style="padding:4px 6px;text-align:center;font-family:DM Mono,monospace;">' + ex.startLoad + '→' + ex.endLoad + '%</td>' +
        '<td style="padding:4px 6px;text-align:center;font-family:DM Mono,monospace;">' + ex.startRPE + '→' + ex.endRPE + '</td>' +
        '</tr>';
    }).join('') +
    '</tbody></table></div>';

  athletePrograms[athlete].unshift({
    id:      plan.id,
    name:    name,
    type:    'Periodization Plan',
    phase:   phaseLabel,
    notes:   weeks + ' weeks · ' + plan.exercises.length + ' exercises',
    content: progContent,
    created: plan.created,
    athlete: athlete,
    perioPlanData: plan,  // store raw plan for re-loading
  });
  persistAthletePrograms();

  showStatus('✅ Plan "' + name + '" saved — accessible from Programs tab and 📂 Load Plan');
}

function perioLoadPlan() {
  var plans = [];
  try { plans = JSON.parse(localStorage.getItem(PERIO_PLANS_KEY) || '[]'); } catch(e) {}

  // Also check athlete programs for perio plans
  var athlete = (document.getElementById('perio-athlete') || {}).value || currentPlayer;
  (athletePrograms[athlete] || []).forEach(function(prog) {
    if (prog.perioPlanData && !plans.find(function(p){ return p.id === prog.id; })) {
      plans.unshift(prog.perioPlanData);
    }
  });

  if (!plans.length) {
    showStatus('No saved plans found. Save a plan first with 💾 Save Plan');
    return;
  }

  // Build picker modal
  var existing = document.getElementById('perio-load-modal');
  if (existing) existing.remove();

  var modal = document.createElement('div');
  modal.id = 'perio-load-modal';
  modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.82);z-index:9999;display:flex;align-items:center;justify-content:center;padding:20px;';
  modal.onclick = function(e) { if (e.target===modal) modal.remove(); };

  var box = document.createElement('div');
  box.style.cssText = 'background:var(--bg2);border:1px solid var(--border);border-radius:12px;width:100%;max-width:560px;max-height:80vh;display:flex;flex-direction:column;overflow:hidden;';

  var hdr = document.createElement('div');
  hdr.style.cssText = 'padding:14px 18px;border-bottom:1px solid var(--border);display:flex;align-items:center;justify-content:space-between;flex-shrink:0;';
  hdr.innerHTML = '<div style="font-family:Bebas Neue,sans-serif;font-size:18px;letter-spacing:1px;">📂 LOAD PERIODIZATION PLAN</div>';
  var closeBtn = document.createElement('button');
  closeBtn.style.cssText = 'background:none;border:none;color:var(--text3);font-size:20px;cursor:pointer;';
  closeBtn.textContent = '✕';
  closeBtn.onclick = function() { modal.remove(); };
  hdr.appendChild(closeBtn);
  box.appendChild(hdr);

  var list = document.createElement('div');
  list.style.cssText = 'flex:1;overflow-y:auto;padding:8px;';

  plans.forEach(function(plan, idx) {
    var card = document.createElement('div');
    card.style.cssText = 'padding:12px 14px;border:1px solid var(--border);border-radius:8px;margin-bottom:8px;cursor:pointer;';
    card.onmouseenter = function() { card.style.background = 'var(--bg3)'; };
    card.onmouseleave = function() { card.style.background = ''; };

    var dt = new Date(plan.created).toLocaleDateString('en-US', {month:'short',day:'numeric',year:'numeric'});
    card.innerHTML = '<div style="font-weight:600;font-size:13px;color:var(--text);">' + plan.name + '</div>' +
      '<div style="font-size:10px;color:var(--text3);margin-top:3px;font-family:DM Mono,monospace;">' +
        plan.athlete + ' · ' + plan.phaseLabel + ' · ' + plan.weeks + ' weeks · ' + plan.exercises.length + ' exercises · ' + dt +
      '</div>' +
      '<div style="margin-top:8px;font-size:10px;color:var(--text3);">' +
        plan.exercises.slice(0,4).map(function(e){ return e.name; }).join(', ') + (plan.exercises.length > 4 ? '…' : '') +
      '</div>';

    card.onclick = function() {
      // Restore plan
      perioPlan.exercises = JSON.parse(JSON.stringify(plan.exercises));

      var athSel = document.getElementById('perio-athlete');
      if (athSel) athSel.value = plan.athlete;
      var phSel = document.getElementById('perio-phase');
      if (phSel) phSel.value = plan.phase;
      var wkInp = document.getElementById('perio-weeks');
      if (wkInp) wkInp.value = plan.weeks;
      var spw = document.getElementById('perio-sessions-pw');
      if (spw) spw.value = plan.sessPerWk || 3;
      var dlSel = document.getElementById('perio-deload');
      if (dlSel) dlSel.value = plan.deload || 'wk3';

      perioRenderExList();
      modal.remove();
      showStatus('✅ Loaded "' + plan.name + '" — ' + plan.exercises.length + ' exercises ready to edit');
    };
    list.appendChild(card);
  });

  box.appendChild(list);
  modal.appendChild(box);
  document.body.appendChild(modal);
}


// ── BUILD PREVIEW ─────────────────────────────────────────────
function perioBuildPreview() {
  var weeks      = parseInt((document.getElementById('perio-weeks') || {}).value) || 4;
  var sessPerWk  = parseInt((document.getElementById('perio-sessions-pw') || {}).value) || 3;
  var deload     = (document.getElementById('perio-deload') || {}).value || 'wk3';
  var athlete    = (document.getElementById('perio-athlete') || {}).value || currentPlayer;
  var phase      = (document.getElementById('perio-phase') || {}).value || 'inseason';
  var container  = document.getElementById('perio-preview');
  var exercises  = perioPlan.exercises;

  if (!container) return;
  if (!exercises.length) {
    container.innerHTML = '<div style="padding:30px;text-align:center;color:rgba(255,255,255,0.3);font-size:12px;">Add exercises on the left first</div>';
    return;
  }

  var phaseLabel = ((MESO[phase] || {}).label) || phase;

  // Build plan data
  var plan = [];
  for (var wi = 1; wi <= weeks; wi++) {
    var deloadWk = isDeloadWeek(wi, deload);
    var weekData = exercises.map(function(ex) {
      var sets  = Math.round(perioInterp(ex.startSets, ex.endSets, wi, weeks, ex.curve, deloadWk));
      var rLo   = perioInterp(ex.startRepsLo, ex.endRepsLo, wi, weeks, ex.curve, deloadWk);
      var rHi   = perioInterp(ex.startRepsHi, ex.endRepsHi, wi, weeks, ex.curve, deloadWk);
      var load  = perioInterp(ex.startLoad,   ex.endLoad,   wi, weeks, ex.curve, deloadWk);
      var rpe   = perioInterp(ex.startRPE,    ex.endRPE,    wi, weeks, ex.curve, deloadWk);
      var lbs   = ex.rm ? Math.round((load / 100) * ex.rm / 5) * 5 : null;
      var reps  = (rLo === rHi) ? String(rLo) : (rLo + '-' + rHi);
      return { sets:sets, reps:reps, load:load, lbs:lbs, rpe:rpe, tempo:ex.tempo };
    });
    plan.push({ week:wi, deload:deloadWk, data:weekData });
  }

  // Store for apply
  window._perioPlanData = { plan:plan, exercises:exercises, weeks:weeks, sessPerWk:sessPerWk, athlete:athlete, phase:phase, phaseLabel:phaseLabel };

  // Build table via DOM
  container.innerHTML = '';

  // Summary bar
  var bar = document.createElement('div');
  bar.style.cssText = 'margin-bottom:12px;padding:10px 14px;background:rgba(168,85,247,0.08);border:1px solid rgba(168,85,247,0.25);border-radius:8px;display:flex;gap:16px;flex-wrap:wrap;align-items:center;';
  bar.innerHTML = '<div style="font-family:Bebas Neue,sans-serif;font-size:18px;letter-spacing:1px;color:var(--purple);">' + athlete.split(' ').pop() + ' — ' + phaseLabel + '</div>' +
    '<div style="font-size:11px;color:var(--text3);font-family:DM Mono,monospace;">' + weeks + ' weeks · ' + sessPerWk + ' sessions/wk · ' + (deload !== 'none' ? 'Deload included' : 'No deload') + '</div>';
  container.appendChild(bar);

  // Scroll wrapper
  var wrap = document.createElement('div');
  wrap.style.cssText = 'overflow-x:auto;';

  var table = document.createElement('table');
  table.style.cssText = 'width:100%;border-collapse:collapse;font-family:DM Mono,monospace;font-size:11px;min-width:' + (200 + weeks * 95) + 'px;';

  // THEAD
  var thead = document.createElement('thead');
  var hrow  = document.createElement('tr');
  hrow.style.borderBottom = '2px solid var(--border)';

  var th0 = document.createElement('th');
  th0.style.cssText = 'padding:8px 10px;text-align:left;color:var(--text3);font-size:10px;text-transform:uppercase;letter-spacing:.5px;position:sticky;left:0;background:var(--bg2);z-index:2;';
  th0.textContent = 'Exercise';
  hrow.appendChild(th0);

  var th1 = document.createElement('th');
  th1.style.cssText = 'padding:8px 8px;text-align:center;color:var(--text3);font-size:10px;white-space:nowrap;';
  th1.textContent = 'Curve';
  hrow.appendChild(th1);

  plan.forEach(function(w) {
    var th = document.createElement('th');
    th.style.cssText = 'padding:8px 6px;text-align:center;min-width:90px;font-size:10px;' +
      (w.deload ? 'color:var(--yellow);background:rgba(245,158,11,0.06);' : 'color:var(--text3);');
    th.textContent = 'WK ' + w.week + (w.deload ? ' 🔄' : '');
    hrow.appendChild(th);
  });
  thead.appendChild(hrow);
  table.appendChild(thead);

  // TBODY
  var tbody = document.createElement('tbody');
  exercises.forEach(function(ex, ei) {
    var tr = document.createElement('tr');
    tr.style.borderBottom = '1px solid rgba(255,255,255,0.05)';

    // Exercise name cell
    var td0 = document.createElement('td');
    td0.style.cssText = 'padding:8px 10px;position:sticky;left:0;background:var(--bg1);z-index:1;';
    td0.innerHTML = '<div style="font-weight:600;color:var(--text);white-space:nowrap;max-width:150px;overflow:hidden;text-overflow:ellipsis;">' + ex.name + '</div>' +
      '<div style="font-size:9px;color:var(--text3);">' + ex.cat + (ex.rm ? ' · 1RM: ' + ex.rm + 'lbs' : '') + '</div>';
    tr.appendChild(td0);

    // Curve cell
    var td1 = document.createElement('td');
    td1.style.cssText = 'padding:8px 6px;text-align:center;';
    var curveColor = CURVE_COLORS[ex.curve] || '#3B7AC4';
    td1.innerHTML = '<span style="font-size:9px;color:' + curveColor + ';background:' + curveColor + '22;padding:2px 6px;border-radius:3px;">' + (PERIO_CURVES[ex.curve] ? PERIO_CURVES[ex.curve].label : ex.curve) + '</span>';
    tr.appendChild(td1);

    // Week data cells
    plan.forEach(function(w) {
      var d  = w.data[ei];
      var td = document.createElement('td');
      td.style.cssText = 'padding:6px;text-align:center;vertical-align:top;' + (w.deload ? 'background:rgba(245,158,11,0.05);' : '');
      td.innerHTML = '<div style="font-weight:600;color:var(--text);font-size:11px;">' + d.sets + '×' + d.reps + '</div>' +
        '<div style="color:#3B7AC4;font-size:10px;">@' + d.load + '%</div>' +
        (d.lbs ? '<div style="font-size:8px;color:var(--text3);">' + d.lbs + ' lbs</div>' : '') +
        '<div style="font-size:8px;color:var(--text3);">RPE ' + d.rpe + '</div>' +
        '<div style="font-size:8px;color:rgba(255,255,255,0.2);">' + (ex.tempo || '') + '</div>';
      tr.appendChild(td);
    });

    tbody.appendChild(tr);
  });

  table.appendChild(tbody);
  wrap.appendChild(table);
  container.appendChild(wrap);

  // Footer note
  var note = document.createElement('div');
  note.style.cssText = 'margin-top:10px;padding:8px 12px;background:var(--bg3);border-radius:6px;font-size:10px;color:var(--text3);font-family:DM Mono,monospace;';
  note.textContent = '🔄 = Deload week (reduced to 60% of progression) · Click → Apply to Grid to populate the grid builder';
  container.appendChild(note);
}

// ── APPLY TO GRID ─────────────────────────────────────────────
function perioApplyToGrid() {
  var pd = window._perioPlanData;
  if (!pd) { alert('Generate a preview first.'); return; }
  var plan = pd.plan, exercises = pd.exercises, weeks = pd.weeks;
  var sessPerWk = pd.sessPerWk, athlete = pd.athlete, phase = pd.phase, phaseLabel = pd.phaseLabel;

  var confirmMsg = 'Apply ' + weeks + '-week ' + phaseLabel + ' plan for ' + athlete + '. Existing sessions will not be overwritten.';
  if (!confirm(confirmMsg)) return;


  var DAY_MAP = { 2:[1,4], 3:[1,3,5], 4:[1,2,4,5], 5:[1,2,3,4,5] };
  var days = DAY_MAP[sessPerWk] || DAY_MAP[3];

  if (gridState.weeks < weeks) gridState.weeks = weeks;
  gridState.athlete = athlete;

  // Add phase banner
  if (!gridState.phases.find(function(p) { return p.name === phaseLabel; })) {
    var ci = gridState.phases.length % PHASE_COLORS.length;
    gridState.phases.push({ name:phaseLabel, startWeek:1, endWeek:weeks, color:PHASE_COLORS[ci] });
  }

  var applied = 0;
  var exPerSession = Math.ceil(exercises.length / days.length);

  plan.forEach(function(w) {
    days.forEach(function(dayNum, si) {
      var key = 'W' + w.week + 'D' + dayNum;
      if (gridState.sessions[key]) return;
      var sessionExercises = exercises.slice(si * exPerSession, (si+1) * exPerSession);
      if (!sessionExercises.length) return;
      var sessionLabel = w.deload ? phaseLabel + ' — Deload' : phaseLabel + ' — S' + (si+1);
      gridState.sessions[key] = {
        title: sessionLabel,
        color: 'var(--blue)',
        blocks: [{
          label: 'A',
          tag:   w.deload ? 'Deload — Reduced Volume' : 'Main Work',
          exercises: sessionExercises.map(function(ex) {
            var ei = exercises.indexOf(ex);
            var d  = w.data[ei];
            return {
              name:  ex.name, cat: ex.cat, video: ex.video,
              sets:  String(Math.round(d.sets)), reps: String(d.reps),
              load:  d.lbs ? d.load + '% = ' + d.lbs + ' lbs' : d.load + '%',
              tempo: ex.tempo || '', rest: '',
              notes: 'RPE ' + d.rpe,
            };
          }),
        }],
      };
      applied++;
    });
  });

  saveGridState();
  showStatus('Applied ' + applied + ' sessions to Grid Builder');
  var gridBtn = document.getElementById('ptab-grid');
  if (gridBtn) switchProgTab('grid', gridBtn);
}


// ══════════════════════════════════════════════
// DATA

