// js/app/14-annual-plan.js — part 14 of 21 of the dashboard core, split out of index.html
// Load order matters: index.html loads js/app/01 … 21 in order, where the inline script used to be.
// ══════════════════════════════════════════════════════════════════════════════
// ANNUAL PLAN & MESOCYCLE BUILDER
// ══════════════════════════════════════════════════════════════════════════════

// ── PLAYER HEADSHOTS (MLB CDN) ───────────────────────────────────────────────
var PLAYER_PHOTOS = {
  'Nico Hoerner':        'https://img.mlbstatic.com/mlb-photos/image/upload/d_people:generic:headshot:67:current.png/w_213,q_auto:best/v1/people/663538/headshot/67/current',
  'Dansby Swanson':      'https://img.mlbstatic.com/mlb-photos/image/upload/d_people:generic:headshot:67:current.png/w_213,q_auto:best/v1/people/621020/headshot/67/current',
  'Ian Happ':            'https://img.mlbstatic.com/mlb-photos/image/upload/d_people:generic:headshot:67:current.png/w_213,q_auto:best/v1/people/664023/headshot/67/current',
  'Pete Crow-Armstrong': 'https://img.mlbstatic.com/mlb-photos/image/upload/d_people:generic:headshot:67:current.png/w_213,q_auto:best/v1/people/691718/headshot/67/current',
  'Matt Shaw':           'https://img.mlbstatic.com/mlb-photos/image/upload/d_people:generic:headshot:67:current.png/w_213,q_auto:best/v1/people/807713/headshot/67/current',
  'Carson Kelly':        'https://img.mlbstatic.com/mlb-photos/image/upload/d_people:generic:headshot:67:current.png/w_213,q_auto:best/v1/people/608348/headshot/67/current',
  'Miguel Amaya':        'https://img.mlbstatic.com/mlb-photos/image/upload/d_people:generic:headshot:67:current.png/w_213,q_auto:best/v1/people/665804/headshot/67/current',
  'Michael Busch':       'https://img.mlbstatic.com/mlb-photos/image/upload/d_people:generic:headshot:67:current.png/w_213,q_auto:best/v1/people/683737/headshot/67/current',
  'Alex Bregman':        'https://img.mlbstatic.com/mlb-photos/image/upload/d_people:generic:headshot:67:current.png/w_213,q_auto:best/v1/people/608324/headshot/67/current',
  'Tyrone Taylor':       'https://img.mlbstatic.com/mlb-photos/image/upload/d_people:generic:headshot:67:current.png/w_213,q_auto:best/v1/people/621438/headshot/67/current',
  'Seiya Suzuki':        'https://img.mlbstatic.com/mlb-photos/image/upload/d_people:generic:headshot:67:current.png/w_213,q_auto:best/v1/people/673548/headshot/67/current',
  'Michael Conforto':    'https://img.mlbstatic.com/mlb-photos/image/upload/d_people:generic:headshot:67:current.png/w_213,q_auto:best/v1/people/605275/headshot/67/current',
  'Pedro Ramirez':       'https://img.mlbstatic.com/mlb-photos/image/upload/d_people:generic:headshot:67:current.png/w_213,q_auto:best/v1/people/699393/headshot/67/current',
  'BJ Murray':           'https://img.mlbstatic.com/mlb-photos/image/upload/d_people:generic:headshot:67:current.png/w_213,q_auto:best/v1/people/681230/headshot/67/current',
  'James Triantos':      'https://img.mlbstatic.com/mlb-photos/image/upload/d_people:generic:headshot:67:current.png/w_213,q_auto:best/v1/people/701649/headshot/67/current',
  'Kevin Alcantara':     'https://img.mlbstatic.com/mlb-photos/image/upload/d_people:generic:headshot:67:current.png/w_213,q_auto:best/v1/people/682634/headshot/67/current',
  'Matthew Boyd':        'https://img.mlbstatic.com/mlb-photos/image/upload/d_people:generic:headshot:67:current.png/w_213,q_auto:best/v1/people/571510/headshot/67/current',
  'Colin Rea':           'https://img.mlbstatic.com/mlb-photos/image/upload/d_people:generic:headshot:67:current.png/w_213,q_auto:best/v1/people/607067/headshot/67/current',
  'Ben Brown':           'https://img.mlbstatic.com/mlb-photos/image/upload/d_people:generic:headshot:67:current.png/w_213,q_auto:best/v1/people/676962/headshot/67/current',
  'Justin Steele':       'https://img.mlbstatic.com/mlb-photos/image/upload/d_people:generic:headshot:67:current.png/w_213,q_auto:best/v1/people/657006/headshot/67/current',
  'Daniel Palencia':     'https://img.mlbstatic.com/mlb-photos/image/upload/d_people:generic:headshot:67:current.png/w_213,q_auto:best/v1/people/694037/headshot/67/current',
  'Ryan Rolison':        'https://img.mlbstatic.com/mlb-photos/image/upload/d_people:generic:headshot:67:current.png/w_213,q_auto:best/v1/people/669020/headshot/67/current',
};

var ANNUAL_PLANS = {};
var MESO_PLANS   = {};
var ANNUAL_KEY = 'cubs_sc_annual_v1';
var MESO_KEY   = 'cubs_sc_meso_v1';

function loadAnnualData() {
  try { ANNUAL_PLANS = JSON.parse(localStorage.getItem(ANNUAL_KEY)||'{}'); } catch(e) {}
  try { MESO_PLANS   = JSON.parse(localStorage.getItem(MESO_KEY)||'{}');   } catch(e) {}
}
function saveAnnualData() {
  lsSave(ANNUAL_KEY, JSON.stringify(ANNUAL_PLANS), 'annual plan');
  lsSave(MESO_KEY, JSON.stringify(MESO_PLANS), 'mesocycles');
}

var BLOCK_TYPES = {
  accumulation:  { label:'Accumulation',    color:'#6366f1', short:'Acc',  qualityBand:'hypertrophy', builtin:true },
  transmutation: { label:'Transmutation',   color:'#a78bfa', short:'Trn',  qualityBand:'fhyp',        builtin:true },
  realization:   { label:'Realization',     color:'#c084fc', short:'Rlz',  qualityBand:'relstr',      builtin:true },
  inseason:      { label:'In-Season',       color:'#22c55e', short:'In-S', qualityBand:'relstr',      builtin:true },
  spring:        { label:'Spring Training', color:'#f59e0b', short:'Spr',  qualityBand:'',            builtin:true },
  restore:       { label:'Deload',          color:'#94a3b8', short:'DL',   qualityBand:'',            builtin:true },
  reload:        { label:'Reload',          color:'#14b8a6', short:'RL',   qualityBand:'',            builtin:true },
  structural:    { label:'Structural Balance', color:'#ec4899', short:'SB', qualityBand:'', builtin:true },
  offseason:     { label:'Off-Season',      color:'#60a5fa', short:'Off',  qualityBand:'',            builtin:true },
};

// Quality bands used by the Strength Quality section of the calendar —
// any block type (built-in or custom) can be assigned to one of these,
// or left unassigned ('') to not appear in that section at all.
var QUALITY_BANDS = {
  hypertrophy: { label:'Hypertrophy',    color:'#60a5fa' },
  fhyp:        { label:'F. Hypertrophy', color:'#818cf8' },
  relstr:      { label:'Rel. Strength',  color:'#a78bfa' },
  power:       { label:'Power / SSC',    color:'#f59e0b' },
};

// ── Custom phase types (coach-defined, added on top of the built-ins above) ──
var ANNUAL_CUSTOM_TYPES_KEY = 'cubs_sc_annual_custom_types_v1';
(function loadCustomBlockTypes() {
  try {
    var saved = JSON.parse(localStorage.getItem(ANNUAL_CUSTOM_TYPES_KEY) || '{}');
    Object.keys(saved).forEach(function(key) {
      BLOCK_TYPES[key] = saved[key].meta;
      if (saved[key].phaseDefaults) PHASE_DEFAULTS[key] = saved[key].phaseDefaults;
    });
  } catch(e) {}
})();
function persistCustomBlockTypes() {
  var out = {};
  Object.keys(BLOCK_TYPES).forEach(function(key) {
    if (!BLOCK_TYPES[key].builtin) {
      out[key] = { meta: BLOCK_TYPES[key], phaseDefaults: PHASE_DEFAULTS[key] || null };
    }
  });
  lsSave(ANNUAL_CUSTOM_TYPES_KEY, JSON.stringify(out), 'annual plan block types');
}

// ── Annual Plan display settings (visible rows + density) ───────────────────
var ANNUAL_SETTINGS_KEY = 'cubs_sc_annual_settings_v1';
var ANNUAL_SETTINGS = Object.assign({
  visibleRows: { seasonPhase:true, linkedProgram:true, method:true, repsIntensity:true, strengthQuality:true, speedEmphasis:true, esdEmphasis:true },
  density: 'compact',
}, (function(){ try { return JSON.parse(localStorage.getItem(ANNUAL_SETTINGS_KEY)||'{}'); } catch(e){ return {}; } })());
function persistAnnualSettings() { lsSave(ANNUAL_SETTINGS_KEY, JSON.stringify(ANNUAL_SETTINGS), 'annual plan settings'); }

// Speed qualities for sliders
var SPEED_QUALS = ['Acceleration','Max Velocity','COD','Deceleration','Curvilinear'];
var SPEED_COLORS = ['#f59e0b','#ef4444','#8b5cf6','#22c55e','#06b6d4'];

// ESD qualities
var ESD_QUALS = ['Aerobic','Lactic','Alactic'];
var ESD_COLORS = ['#22c55e','#f59e0b','#ef4444'];

// Season phases (Nov year → Oct year+1)
function getSeasonPhases(year) {
  var y = parseInt(year);
  return [
    { name:'Off-Season',      color:'#6366f133', border:'#6366f1', start:new Date(y,10,1),   end:new Date(y+1,1,14)  },
    { name:'Spring Training', color:'#f59e0b33', border:'#f59e0b', start:new Date(y+1,1,15), end:new Date(y+1,2,24)  },
    { name:'In-Season',       color:'#22c55e22', border:'#22c55e', start:new Date(y+1,2,25), end:new Date(y+1,9,1)   },
    { name:'Post-Season',     color:'#64748b22', border:'#64748b', start:new Date(y+1,9,2),  end:new Date(y+1,9,31)  },
  ];
}

function annualPlanKey() {
  var athlete = (document.getElementById('annual-athlete')||{}).value || 'Team';
  var year    = (document.getElementById('annual-year')||{}).value    || '2026';
  return athlete + '_' + year;
}

// ── Pull REAL per-week sets/reps/load/TUT from a block's linked saved program ──
// Replaces the old calcBlockMetrics(), which read whatever program happened to be
// open in PB_STATE — no date or athlete check, so it silently showed unrelated data.
// This looks up the specific program linked to THIS block, then reads the specific
// week within that program's own weekData that corresponds to the calendar week
// being rendered (wkInBlock = 1-indexed week number within the block).
function annualGetLinkedWeekMetrics(block, wkInBlock) {
  if (!block || !block.linkedProgramId) return null;
  var prog = (typeof SAVED_PROGRAMS !== 'undefined' ? SAVED_PROGRAMS : [])
    .find(function(p){ return String(p.id) === String(block.linkedProgramId); });
  if (!prog || !prog.pbState || !prog.pbState.weekData) return null;
  var wk = prog.pbState.weekData[wkInBlock - 1];
  if (!wk || !wk.days) return null;

  var setsSum=0, repsSum=0, exCount=0, loadSum=0, loadCount=0, tutSum=0, tutCount=0;
  wk.days.forEach(function(day) {
    if (day.type !== 'lift') return;
    (day.blocks||[]).forEach(function(blk) {
      (blk.exercises||[]).forEach(function(ex) {
        var sets = parseInt(ex.sets)||0;
        var reps = parseInt(ex.reps)||0;
        if (sets && reps) {
          setsSum += sets; repsSum += reps; exCount++;
          var tempoFirst = parseInt((ex.tempo||'3').split('-')[0])||3;
          tutSum += reps * tempoFirst; tutCount++;
        }
        var loadMatch = String(ex.load||'').match(/(\d+)\s*%/);
        if (loadMatch) { loadSum += parseInt(loadMatch[1]); loadCount++; }
      });
    });
  });

  if (!exCount) return null;
  return {
    sets: Math.round(setsSum/exCount),
    reps: Math.round(repsSum/exCount),
    load: loadCount ? Math.round(loadSum/loadCount) : null,
    tut:  tutCount  ? Math.round(tutSum/tutCount)   : null,
    programName: prog.name,
  };
}

// ── RENDER ANNUAL PLAN ────────────────────────────────────────────────────────
function initAnnualPlan() {
  var sel = document.getElementById('annual-athlete');
  if (!sel) return;
  // Populate from PLAYERS — always refresh
  sel.innerHTML = '';
  var roster = ['Nico Hoerner','Dansby Swanson','Ian Happ','Pete Crow-Armstrong',
                'Matt Shaw','Carson Kelly','Miguel Amaya','Michael Busch',
                'Alex Bregman','Tyrone Taylor','Seiya Suzuki','Michael Conforto','Pedro Ramirez'];
  // Use PLAYERS if available, fallback to hardcoded roster
  var names = (typeof PLAYERS !== 'undefined' && Object.keys(PLAYERS).length)
    ? Object.keys(PLAYERS)
    : roster;
  names.forEach(function(n) {
    var o = document.createElement('option');
    o.value = n; o.textContent = n;
    if (n === (typeof currentPlayer !== 'undefined' ? currentPlayer : 'Nico Hoerner')) o.selected = true;
    sel.appendChild(o);
  });
  if (typeof loadAnnualData === 'function') loadAnnualData();
  if (typeof loadHERuns === 'function') loadHERuns();
  if (typeof loadORM === 'function') loadORM();
  if (typeof loadPBDrafts === 'function') loadPBDrafts();
  var swingDateEl = document.getElementById('swingDateInput');
  if (swingDateEl) swingDateEl.value = localISODate();
  renderAnnualPlan();
}

function renderAnnualPlan() {
  var grid   = document.getElementById('annual-grid');
  if (!grid) return;

  var legendEl = document.getElementById('annual-legend');
  if (legendEl) {
    legendEl.innerHTML = Object.keys(BLOCK_TYPES).map(function(key) {
      var t = BLOCK_TYPES[key];
      return '<span><span style="display:inline-block;width:10px;height:10px;border-radius:2px;background:'+t.color+';margin-right:3px;vertical-align:middle;"></span>'+t.label+'</span>';
    }).join('');
  }
  var key    = annualPlanKey();
  var year   = parseInt((document.getElementById('annual-year')||{}).value||'2026');
  var plan   = ANNUAL_PLANS[key] || { blocks:[] };
  var phases = getSeasonPhases(year);

  // Build 52 weeks starting Nov 1
  var yearStart = new Date(year, 10, 1);
  var weeks = [];
  for (var i=0; i<52; i++) {
    var d = new Date(yearStart); d.setDate(d.getDate() + i*7);
    weeks.push(d);
  }

  // Find which block each week belongs to
  function getBlockForWeek(w) {
    return (plan.blocks||[]).find(function(b) {
      return w >= new Date(b.startDate) && w <= new Date(b.endDate);
    });
  }
  function getPhaseForWeek(w) {
    return phases.find(function(p) { return w >= p.start && w <= p.end; });
  }

  // Row builder helpers — sizing responds to the Density setting
  var isComfy = ANNUAL_SETTINGS.density === 'comfortable';
  var cellW = isComfy ? 40 : 28;
  var cellFont = isComfy ? 10 : 9;
  var CELL = 'style="border:1px solid rgba(255,255,255,0.06);padding:'+(isComfy?'5px 3px':'3px 2px')+';text-align:center;white-space:nowrap;font-size:'+cellFont+'px;min-width:'+cellW+'px;max-width:'+cellW+'px;"';
  var CELL_WIDE = 'style="border:1px solid rgba(255,255,255,0.08);padding:'+(isComfy?'6px 10px':'4px 8px')+';font-size:'+(isComfy?11:10)+'px;font-weight:600;color:var(--text3);text-align:right;white-space:nowrap;min-width:'+(isComfy?130:110)+'px;background:var(--bg3);"';

  function rowLabel(txt) { return '<td '+CELL_WIDE+'>'+txt+'</td>'; }

  // Build month groups for header
  var monthHdrs = '';
  var curMonth = -1; var span = 0;
  weeks.forEach(function(w, i) {
    if (w.getMonth() !== curMonth) {
      if (span > 0) monthHdrs += '<th colspan="'+span+'" style="border:1px solid rgba(255,255,255,0.08);padding:3px;text-align:center;font-size:9px;font-weight:700;color:var(--text3);background:var(--bg2);">'+new Date(weeks[i-span]).toLocaleDateString('en-US',{month:'short'})+'</th>';
      curMonth = w.getMonth(); span = 1;
    } else { span++; }
  });
  monthHdrs += '<th colspan="'+span+'" style="border:1px solid rgba(255,255,255,0.08);padding:3px;text-align:center;font-size:9px;font-weight:700;color:var(--text3);background:var(--bg2);">'+weeks[weeks.length-1].toLocaleDateString('en-US',{month:'short'})+'</th>';

  // Row 1: Week numbers
  var weekNums = weeks.map(function(w,i) {
    return '<td '+CELL+' style="border:1px solid rgba(255,255,255,0.06);padding:2px;text-align:center;font-size:8px;font-family:\'DM Mono\',monospace;color:var(--text3);min-width:'+cellW+'px;max-width:'+cellW+'px;">'+(i+1)+'</td>';
  }).join('');

  // Row 2: Season phase bar
  var phaseCells = weeks.map(function(w) {
    var ph = getPhaseForWeek(w);
    return '<td style="border:1px solid rgba(255,255,255,0.04);min-width:'+cellW+'px;max-width:'+cellW+'px;height:6px;background:'+(ph?ph.color:'transparent')+';padding:0;"></td>';
  }).join('');

  // Row 3: Block phase
  var blockCells = weeks.map(function(w, wi) {
    var b = getBlockForWeek(w);
    var cfg = b ? (BLOCK_TYPES[b.type]||{}) : null;
    var wkInBlock = b ? (Math.floor((w - new Date(b.startDate))/(7*86400000))+1) : 0;
    var totalWks  = b ? b.weeks : 0;
    var isDeload  = b && (b.type === 'restore' || (b.weeks===4&&wkInBlock===3) || (b.weeks===6&&wkInBlock===4));
    var bg = cfg ? cfg.color+(isDeload?'44':'22') : 'transparent';
    var border = cfg ? '1px solid '+cfg.color+(isDeload?'88':'44') : '1px solid rgba(255,255,255,0.04)';
    var txt = cfg ? (isDeload?'DL':cfg.short) : '+';
    var click = b ? 'annualEditBlock(\''+b.id+'\')' : 'annualAddBlockAt(\''+isoDate(w)+'\')';
    return '<td onclick="'+click+'" style="border:'+border+';min-width:'+cellW+'px;max-width:'+cellW+'px;padding:2px 1px;text-align:center;cursor:pointer;background:'+bg+';font-size:8px;font-weight:700;color:'+(cfg?cfg.color:'#444')+';font-family:\'DM Mono\',monospace;">'+txt+'</td>';
  }).join('');

  // Row 3b: Linked Program (real program tied to this block, if any)
  var linkCells = weeks.map(function(w) {
    var b = getBlockForWeek(w);
    if (!b) return '<td style="border:1px solid rgba(255,255,255,0.03);min-width:'+cellW+'px;max-width:'+cellW+'px;padding:2px;"></td>';
    var linked = !!b.linkedProgramId;
    var stale = linked && typeof alIsStale === 'function' && alIsStale(b, (document.getElementById('annual-athlete')||{}).value||'');
    return '<td onclick="annualLinkProgramModal(\''+b.id+'\')" style="border:1px solid rgba(255,255,255,0.06);min-width:'+cellW+'px;max-width:'+cellW+'px;padding:2px;text-align:center;cursor:pointer;font-size:9px;" title="'+(stale?('“'+(b.linkedProgramName||'Program')+'” was deleted — click to relink'):linked?('Linked: '+(b.linkedProgramName||'')+' — click to change'):'No program linked — click to link one')+'">'
      +(stale?'⚠️':linked?'🔗':'<span style="color:#333;">＋</span>')+'</td>';
  }).join('');

  // Row 4: Training Method
  var methodCells = weeks.map(function(w) {
    var b = getBlockForWeek(w);
    if (!b) return '<td '+CELL+' style="color:#333;min-width:'+cellW+'px;max-width:'+cellW+'px;border:1px solid rgba(255,255,255,0.03);">—</td>';
    var prog = b.progression||'linear';
    var abbr = {linear:'Lin',wave:'Wave',dup:'DUP',block:'Blk'}[prog]||prog;
    return '<td '+CELL+' style="color:var(--text3);min-width:'+cellW+'px;max-width:'+cellW+'px;">'+abbr+'</td>';
  }).join('');

  // Row 5: Rep Scheme
  var repCells = weeks.map(function(w, wi) {
    var b = getBlockForWeek(w);
    if (!b) return '<td '+CELL+' style="color:#333;min-width:'+cellW+'px;max-width:'+cellW+'px;border:1px solid rgba(255,255,255,0.03);">—</td>';
    var wkInBlock = Math.floor((w - new Date(b.startDate))/(7*86400000))+1;
    var real = annualGetLinkedWeekMetrics(b, wkInBlock, w);
    var sets, reps, isReal = false;
    if (real) {
      sets = real.sets; reps = real.reps; isReal = true;
    } else {
      var def = PHASE_DEFAULTS[b.type] || PHASE_DEFAULTS.inseason;
      var m = (typeof pbGetProgression==='function') ? pbGetProgression(b.progression||'linear', wkInBlock, b.weeks||4, false) : {sets:1,reps:1,load:1};
      sets = Math.round((def.sets?def.sets[0]:3) * m.sets);
      reps = Math.round((def.repsLo||8) * m.reps);
    }
    var style = isReal
      ? 'color:#fff;font-weight:700;min-width:'+cellW+'px;max-width:'+cellW+'px;background:rgba(34,197,94,0.14);'
      : 'color:var(--text2);font-size:8px;min-width:'+cellW+'px;max-width:'+cellW+'px;';
    var title = isReal ? ('From "'+real.programName+'" — '+sets+'×'+reps) : ('Projected (no program linked) — '+sets+'×'+reps);
    return '<td '+CELL+' style="'+style+'" title="'+title+'">'+sets+'×'+reps+'</td>';
  }).join('');

  // Row 6: Intensity %
  var intCells = weeks.map(function(w) {
    var b = getBlockForWeek(w);
    if (!b) return '<td '+CELL+' style="color:#333;min-width:'+cellW+'px;max-width:'+cellW+'px;border:1px solid rgba(255,255,255,0.03);">—</td>';
    var wkInBlock = Math.floor((w - new Date(b.startDate))/(7*86400000))+1;
    var real = annualGetLinkedWeekMetrics(b, wkInBlock, w);
    var load, isReal = false;
    if (real && real.load !== null) {
      load = real.load; isReal = true;
    } else {
      var def = PHASE_DEFAULTS[b.type] || PHASE_DEFAULTS.inseason;
      var m = (typeof pbGetProgression==='function') ? pbGetProgression(b.progression||'linear', wkInBlock, b.weeks||4, false) : {sets:1,reps:1,load:1};
      load = Math.round((def.loadStart||70) * m.load);
    }
    var col = load>=90?'#ef4444':load>=80?'#f59e0b':load>=70?'#22c55e':'#60a5fa';
    var title = isReal ? ('From "'+real.programName+'" — '+load+'%') : ('Projected (no program linked) — '+load+'%');
    return '<td '+CELL+' style="color:'+col+';font-weight:'+(isReal?'800':'600')+';min-width:'+cellW+'px;max-width:'+cellW+'px;'+(isReal?'text-decoration:underline;text-decoration-style:dotted;':'')+'" title="'+title+'">'+load+'%</td>';
  }).join('');

  // Rows 7-11: Strength quality bands — driven by each block type's qualityBand
  // assignment (set in Annual Plan Settings), so custom phase types automatically
  // show up here if the coach assigns them to a band, with no code changes needed.
  var strengthRows = Object.keys(QUALITY_BANDS).map(function(bandKey) {
    var band = QUALITY_BANDS[bandKey];
    var cells = weeks.map(function(w) {
      var b = getBlockForWeek(w);
      var active = b && BLOCK_TYPES[b.type] && BLOCK_TYPES[b.type].qualityBand === bandKey;
      return '<td style="min-width:'+cellW+'px;max-width:'+cellW+'px;padding:1px;border:1px solid rgba(255,255,255,0.03);">'
        +(active?'<div style="height:8px;border-radius:2px;background:'+band.color+';opacity:0.85;"></div>':'')+'</td>';
    }).join('');
    return '<tr><td '+CELL_WIDE+'>'+band.label+'</td>'+cells+'</tr>';
  }).join('');

  // Speed quality sliders (5 qualities, sum to 100%)
  var speedRows = SPEED_QUALS.map(function(qual, qi) {
    var cells = weeks.map(function(w) {
      var b = getBlockForWeek(w);
      if (!b || !b.speed) return '<td style="min-width:'+cellW+'px;max-width:'+cellW+'px;padding:1px;border:1px solid rgba(255,255,255,0.03);"></td>';
      var pct = b.speed[qi]||0;
      return '<td style="min-width:'+cellW+'px;max-width:'+cellW+'px;padding:1px;border:1px solid rgba(255,255,255,0.03);" title="'+pct+'%">'
        +(pct>0?'<div style="height:8px;border-radius:2px;background:'+SPEED_COLORS[qi]+';opacity:'+(0.3+pct/100*0.7).toFixed(2)+';width:'+pct+'%;margin:auto;"></div>':'')+'</td>';
    }).join('');
    return '<tr><td '+CELL_WIDE+'>'+qual+'</td>'+cells+'</tr>';
  }).join('');

  // ESD rows
  var esdRows = ESD_QUALS.map(function(qual, qi) {
    var cells = weeks.map(function(w) {
      var b = getBlockForWeek(w);
      if (!b || !b.esd) return '<td style="min-width:'+cellW+'px;max-width:'+cellW+'px;padding:1px;border:1px solid rgba(255,255,255,0.03);"></td>';
      var pct = b.esd[qi]||0;
      return '<td style="min-width:'+cellW+'px;max-width:'+cellW+'px;padding:1px;border:1px solid rgba(255,255,255,0.03);" title="'+pct+'%">'
        +(pct>0?'<div style="height:8px;border-radius:2px;background:'+ESD_COLORS[qi]+';opacity:'+(0.3+pct/100*0.7).toFixed(2)+';width:'+pct+'%;margin:auto;"></div>':'')+'</td>';
    }).join('');
    return '<tr><td '+CELL_WIDE+'>'+qual+'</td>'+cells+'</tr>';
  }).join('');

  // Section divider rows
  function sectionHeader(label) {
    return '<tr><td colspan="'+(weeks.length+1)+'" style="padding:3px 8px;background:rgba(255,255,255,0.04);font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:1px;color:var(--text3);">'+label+'</td></tr>';
  }

  var vr = ANNUAL_SETTINGS.visibleRows || {};
  grid.innerHTML = '<table style="border-collapse:collapse;font-family:\'DM Mono\',monospace;">'
    // Month header
    +'<thead><tr><td '+CELL_WIDE+'></td>'+monthHdrs+'</tr></thead>'
    +'<tbody>'
    // Weeks
    +'<tr><td '+CELL_WIDE+'>Week</td>'+weekNums+'</tr>'
    // Season phase
    +(vr.seasonPhase !== false ? '<tr><td '+CELL_WIDE+'>Season Phase</td>'+phaseCells+'</tr>' : '')
    // Block
    +'<tr><td '+CELL_WIDE+'>Block Phase</td>'+blockCells+'</tr>'
    // Linked Program
    +(vr.linkedProgram !== false ? '<tr><td '+CELL_WIDE+'>Linked Program</td>'+linkCells+'</tr>' : '')
    // Training method
    +(vr.method !== false ? '<tr><td '+CELL_WIDE+'>Method</td>'+methodCells+'</tr>' : '')
    // Rep scheme + Intensity
    +(vr.repsIntensity !== false ? '<tr><td '+CELL_WIDE+'>Sets × Reps</td>'+repCells+'</tr>' : '')
    +(vr.repsIntensity !== false ? '<tr><td '+CELL_WIDE+'>Intensity %</td>'+intCells+'</tr>' : '')
    // Strength qualities
    +(vr.strengthQuality !== false ? sectionHeader('Strength Quality')+strengthRows : '')
    // Speed emphasis
    +(vr.speedEmphasis !== false ? sectionHeader('Speed Emphasis')+speedRows : '')
    // ESD
    +(vr.esdEmphasis !== false ? sectionHeader('ESD Emphasis')+esdRows : '')
    +'</tbody></table>';
}

// ── BLOCK MODAL ───────────────────────────────────────────────────────────────
function annualAddBlock() { annualShowBlockModal(null); }
function annualAddBlockAt(dateStr) { annualShowBlockModal(null, dateStr); }
function annualEditBlock(id) {
  var key = annualPlanKey();
  var plan = ANNUAL_PLANS[key]||{blocks:[]};
  var b = plan.blocks.find(function(b){return b.id===id;});
  if (b) annualShowBlockModal(b);
}

function annualShowBlockModal(existing, startDateStr) {
  existing = existing || {};
  var isEdit = !!existing.id;

  // Speed defaults
  var spd = existing.speed || [40,30,15,10,5];
  var esd = existing.esd   || [50,30,20];

  var typeOpts = Object.entries(BLOCK_TYPES).map(function(e) {
    return '<option value="'+e[0]+'"'+(existing.type===e[0]?' selected':'')+'>'+e[1].label+'</option>';
  }).join('');

  var progOpts = ['linear','wave','dup','block'].map(function(p) {
    return '<option value="'+p+'"'+(existing.progression===p?' selected':'')+'>'+p.charAt(0).toUpperCase()+p.slice(1)+'</option>';
  }).join('');

  var weekOpts = [1,2,3,4,5,6,8,12,16].map(function(w) {
    return '<option value="'+w+'"'+((existing.weeks||4)===w?' selected':'')+'>'+w+' wks</option>';
  }).join('');

  var startVal = existing.startDate || startDateStr || localISODate();

  // Speed sliders HTML
  var speedSliders = SPEED_QUALS.map(function(q,i) {
    return '<div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;">'
      +'<div style="width:100px;font-size:10px;color:'+SPEED_COLORS[i]+';font-weight:600;">'+q+'</div>'
      +'<input type="range" min="0" max="100" value="'+spd[i]+'" id="spd-'+i+'" oninput="annualNormalizeSliders(\'spd\',5,this,'+i+')" style="flex:1;">'
      +'<div id="spd-'+i+'-val" style="width:32px;text-align:right;font-size:10px;color:var(--text2);font-family:\'DM Mono\',monospace;">'+spd[i]+'%</div>'
      +'</div>';
  }).join('');

  // ESD sliders HTML
  var esdSliders = ESD_QUALS.map(function(q,i) {
    return '<div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;">'
      +'<div style="width:100px;font-size:10px;color:'+ESD_COLORS[i]+';font-weight:600;">'+q+'</div>'
      +'<input type="range" min="0" max="100" value="'+esd[i]+'" id="esd-'+i+'" oninput="annualNormalizeSliders(\'esd\',3,this,'+i+')" style="flex:1;">'
      +'<div id="esd-'+i+'-val" style="width:32px;text-align:right;font-size:10px;color:var(--text2);font-family:\'DM Mono\',monospace;">'+esd[i]+'%</div>'
      +'</div>';
  }).join('');

  var modal = document.createElement('div');
  modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.85);z-index:9999;display:flex;align-items:center;justify-content:center;padding:20px;';
  modal.innerHTML = '<div style="background:#1a1f2e;border:1px solid rgba(255,255,255,0.1);border-radius:12px;padding:22px;width:480px;max-width:95vw;max-height:90vh;overflow-y:auto;">'
    +'<div style="font-size:16px;font-weight:700;color:#fff;margin-bottom:14px;">'+(isEdit?'Edit Block':'Add Block')+'</div>'
    +'<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px;">'
    +'<div><label style="font-size:10px;color:#94a3b8;text-transform:uppercase;letter-spacing:.5px;display:block;margin-bottom:3px;">Block Type</label>'
    +'<select id="ab-type" style="width:100%;background:#0d1117;border:1px solid rgba(255,255,255,0.1);border-radius:6px;padding:6px 8px;color:#fff;font-size:12px;">'+typeOpts+'</select></div>'
    +'<div><label style="font-size:10px;color:#94a3b8;text-transform:uppercase;letter-spacing:.5px;display:block;margin-bottom:3px;">Progression</label>'
    +'<select id="ab-prog" style="width:100%;background:#0d1117;border:1px solid rgba(255,255,255,0.1);border-radius:6px;padding:6px 8px;color:#fff;font-size:12px;">'+progOpts+'</select></div>'
    +'<div><label style="font-size:10px;color:#94a3b8;text-transform:uppercase;letter-spacing:.5px;display:block;margin-bottom:3px;">Start Date</label>'
    +'<input type="date" id="ab-start" value="'+startVal+'" style="width:100%;background:#0d1117;border:1px solid rgba(255,255,255,0.1);border-radius:6px;padding:6px 8px;color:#fff;font-size:12px;box-sizing:border-box;"></div>'
    +'<div><label style="font-size:10px;color:#94a3b8;text-transform:uppercase;letter-spacing:.5px;display:block;margin-bottom:3px;">Duration</label>'
    +'<select id="ab-weeks" style="width:100%;background:#0d1117;border:1px solid rgba(255,255,255,0.1);border-radius:6px;padding:6px 8px;color:#fff;font-size:12px;">'+weekOpts+'</select></div>'
    +'</div>'
    +(isEdit ? (
      '<div style="margin-bottom:12px;padding:10px;border-radius:6px;background:'+(existing.linkedProgramId?'rgba(34,197,94,0.08)':'rgba(255,255,255,0.03)')+';border:1px solid '+(existing.linkedProgramId?'rgba(34,197,94,0.25)':'rgba(255,255,255,0.08)')+';display:flex;align-items:center;justify-content:space-between;gap:10px;">'
      +'<div style="font-size:11px;color:'+(existing.linkedProgramId?'#4ade80':'var(--text3)')+';">'+(existing.linkedProgramId?((typeof alIsStale==='function'&&alIsStale(existing,(document.getElementById('annual-athlete')||{}).value||''))?('⚠️ "'+existing.linkedProgramName+'" was deleted — relink'):('🔗 Linked: '+existing.linkedProgramName)):'No program linked — this block shows a generic projection')+'</div>'
      +'<button onclick="annualLinkProgramModal(\''+existing.id+'\')" style="padding:5px 10px;background:rgba(96,165,250,0.15);border:1px solid rgba(96,165,250,0.4);border-radius:5px;color:#60a5fa;font-size:11px;font-weight:600;cursor:pointer;white-space:nowrap;">'+(existing.linkedProgramId?'Change':'Link Program')+'</button>'
      +'</div>'
      +(existing.linkedProgramId ? '' :
        '<button onclick="annualStartProgramForBlock(\''+existing.id+'\')" style="width:100%;margin-bottom:12px;padding:9px;background:rgba(245,158,11,0.12);border:1px solid rgba(245,158,11,0.35);border-radius:6px;color:#f59e0b;font-size:12px;font-weight:700;cursor:pointer;">🚀 Start Program for This Block</button>'
      )
    ) : '')
    // Speed sliders
    +'<div style="margin-bottom:12px;">'
    +'<div style="font-size:10px;font-weight:700;color:#94a3b8;text-transform:uppercase;letter-spacing:.5px;margin-bottom:8px;">Speed Emphasis <span id="spd-total" style="color:#f59e0b;">'+spd.reduce(function(a,b){return a+b;},0)+'%</span></div>'
    +speedSliders+'</div>'
    // ESD sliders
    +'<div style="margin-bottom:14px;">'
    +'<div style="font-size:10px;font-weight:700;color:#94a3b8;text-transform:uppercase;letter-spacing:.5px;margin-bottom:8px;">ESD Emphasis <span id="esd-total" style="color:#22c55e;">'+esd.reduce(function(a,b){return a+b;},0)+'%</span></div>'
    +esdSliders+'</div>'
    // Notes
    +'<div style="margin-bottom:14px;"><label style="font-size:10px;color:#94a3b8;text-transform:uppercase;letter-spacing:.5px;display:block;margin-bottom:3px;">Notes</label>'
    +'<input type="text" id="ab-notes" value="'+(existing.notes||'')+'" placeholder="Optional..." style="width:100%;background:#0d1117;border:1px solid rgba(255,255,255,0.1);border-radius:6px;padding:6px 8px;color:#fff;font-size:12px;box-sizing:border-box;"></div>'
    // Buttons
    +'<div style="display:flex;gap:8px;justify-content:flex-end;">'
    +(isEdit?'<button id="ab-del" style="padding:7px 14px;background:rgba(239,68,68,0.15);border:1px solid rgba(239,68,68,0.4);border-radius:6px;color:#ef4444;font-size:12px;cursor:pointer;">Delete</button>':'')
    +'<button id="ab-cancel" style="padding:7px 14px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);border-radius:6px;color:#94a3b8;font-size:12px;cursor:pointer;">Cancel</button>'
    +'<button id="ab-save" style="padding:7px 18px;background:#6366f1;border:none;border-radius:6px;color:#fff;font-size:12px;font-weight:700;cursor:pointer;">Save Block</button>'
    +'</div></div>';

  document.body.appendChild(modal);

  modal.querySelector('#ab-save').onclick = function() {
    var type   = modal.querySelector('#ab-type').value;
    var prog   = modal.querySelector('#ab-prog').value;
    var start  = modal.querySelector('#ab-start').value;
    var weeks  = parseInt(modal.querySelector('#ab-weeks').value)||4;
    var notes  = modal.querySelector('#ab-notes').value;
    var startD = new Date(start+'T12:00:00');
    var endD   = new Date(startD); endD.setDate(endD.getDate()+weeks*7-1);
    // Read sliders
    var spdVals = SPEED_QUALS.map(function(_,i){ return parseInt(modal.querySelector('#spd-'+i).value)||0; });
    var esdVals = ESD_QUALS.map(function(_,i){ return parseInt(modal.querySelector('#esd-'+i).value)||0; });
    var planKey = annualPlanKey();
    ANNUAL_PLANS[planKey] = ANNUAL_PLANS[planKey]||{blocks:[]};
    var b = { id:existing.id||'blk_'+Date.now(), type:type, progression:prog,
              startDate:start, endDate:isoDate(endD),
              weeks:weeks, notes:notes, speed:spdVals, esd:esdVals,
              linkedProgramId: existing.linkedProgramId, linkedProgramName: existing.linkedProgramName };
    if (isEdit) {
      var idx = ANNUAL_PLANS[planKey].blocks.findIndex(function(x){return x.id===existing.id;});
      if (idx>=0) ANNUAL_PLANS[planKey].blocks[idx]=b;
    } else {
      ANNUAL_PLANS[planKey].blocks.push(b);
    }
    saveAnnualData();
    modal.remove();
    renderAnnualPlan();
  };
  if (isEdit && modal.querySelector('#ab-del')) {
    modal.querySelector('#ab-del').onclick = function() {
      if (!confirm('Delete this block?')) return;
      var planKey = annualPlanKey();
      ANNUAL_PLANS[planKey].blocks = ANNUAL_PLANS[planKey].blocks.filter(function(x){return x.id!==existing.id;});
      saveAnnualData(); modal.remove(); renderAnnualPlan();
    };
  }
  modal.querySelector('#ab-cancel').onclick = function(){modal.remove();};
  modal.addEventListener('click', function(e){if(e.target===modal)modal.remove();});
}

// ── Link a saved Program Builder program to an Annual Plan block ────────────
// This is what makes the calendar's Sets×Reps / Intensity rows real instead of
// a generic phase projection: once linked, each week of the block reads straight
// from that specific program's own weekData for the matching week number.
// ── Streamlined hop from an Annual Plan block straight into Program Builder ──
// Pre-fills athlete, phase, and weeks so the coach isn't re-entering the same
// three things they already set when laying out the block.
// Listeners share ctx: { blockId, athlete, block } captured before the core runs.
function annualStartProgramForBlock(blockId) {
  var plan = typeof ANNUAL_PLANS !== 'undefined' ? ANNUAL_PLANS[annualPlanKey()] : null;
  var ctx = { blockId: blockId, athlete: (document.getElementById('annual-athlete') || {}).value || '',
              block: plan && plan.blocks.find(function (x) { return x.id === blockId; }) || null };
  Hooks.emit('annual:beforeStart', ctx);
  var r = annualStartProgramForBlockCore(blockId);
  Hooks.emit('annual:start', ctx);
  return r;
}
function annualStartProgramForBlockCore(blockId) {
  var key  = annualPlanKey();
  var plan = ANNUAL_PLANS[key];
  var b    = plan && plan.blocks.find(function(x){ return x.id === blockId; });
  if (!b) return;

  var athlete = (document.getElementById('annual-athlete')||{}).value || '';

  // Program Builder's phase dropdown uses its own key set (accumulation,
  // transmutation, realization, z1-z4 zones, inseason, restore, custom) —
  // not always identical to Annual Plan's block types (which can include
  // custom coach-defined phases). Map the exact ones that line up and fall
  // back to "custom" for anything else, rather than guessing wrong.
  var phaseMap = {
    accumulation:'accumulation', transmutation:'transmutation', realization:'realization',
    inseason:'inseason', restore:'restore',
  };
  var pbPhase = phaseMap[b.type] || 'custom';

  // Closest available week option (3/4/5/6/8)
  var weekOpts = [3,4,5,6,8];
  var closestWeeks = weekOpts.reduce(function(a,c){ return Math.abs(c-(b.weeks||4)) < Math.abs(a-(b.weeks||4)) ? c : a; });

  // Close the block modal if open
  var blockModal = document.querySelector('.modal-overlay[style*="flex"]');
  document.querySelectorAll('div[style*="position:fixed"][style*="z-index:9999"]').forEach(function(m){ m.remove(); });

  var navBtn = Array.prototype.slice.call(document.querySelectorAll('.nav-btn')).filter(function(x){ return x.textContent.indexOf('Program Builder')>=0; })[0];
  switchTab('program', navBtn);
  switchProgTab('builder', document.querySelector('#page-program .tab-btn'));

  setTimeout(function() {
    var athSel = document.getElementById('pb-athlete');
    if (athSel) athSel.value = athlete;
    var phaseSel = document.getElementById('pb-phase');
    if (phaseSel) { phaseSel.value = pbPhase; if (typeof pbPhaseChange === 'function') pbPhaseChange(); }
    var weeksSel = document.getElementById('pb-weeks');
    if (weeksSel) weeksSel.value = String(closestWeeks);

    var typeLabel = (BLOCK_TYPES[b.type]||{}).label || b.type;
    var msg = '🚀 Set up for ' + typeLabel + ' · ' + athlete + ' · ' + closestWeeks + ' weeks';
    if (b.notes) msg += ' — remember: ' + b.notes;
    if (typeof showStatus === 'function') showStatus(msg);
  }, 100);
}

function annualLinkProgramModal(blockId) {
  var key  = annualPlanKey();
  var plan = ANNUAL_PLANS[key];
  var b    = plan && plan.blocks.find(function(x){ return x.id === blockId; });
  if (!b) return;

  var athlete = (document.getElementById('annual-athlete')||{}).value || '';
  var athletePrograms = (typeof SAVED_PROGRAMS !== 'undefined' ? SAVED_PROGRAMS : [])
    .filter(function(p){ return p && p.id && !p.isTemplate && p.athlete === athlete; });

  var modal = document.createElement('div');
  modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.85);z-index:9999;display:flex;align-items:center;justify-content:center;padding:20px;';

  if (!athletePrograms.length) {
    modal.innerHTML = '<div style="background:#1a1f2e;border:1px solid rgba(255,255,255,0.1);border-radius:12px;padding:22px;width:380px;max-width:95vw;">'
      + '<div style="font-size:15px;font-weight:700;color:#fff;margin-bottom:8px;">🔗 Link Program</div>'
      + '<div style="font-size:12px;color:var(--text3);margin-bottom:16px;">No saved programs for '+athlete+' yet. Build and save one in Program Builder first, then come back and link it here.</div>'
      + '<div style="display:flex;justify-content:flex-end;"><button onclick="this.closest(\'div[style*=fixed]\').remove()" style="padding:7px 14px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);border-radius:6px;color:#94a3b8;font-size:12px;cursor:pointer;">Close</button></div>'
      + '</div>';
    document.body.appendChild(modal);
    modal.addEventListener('click', function(e){ if(e.target===modal) modal.remove(); });
    return;
  }

  var options = '<option value="">— Unlink —</option>' + athletePrograms.map(function(p) {
    return '<option value="'+p.id+'"'+(String(b.linkedProgramId)===String(p.id)?' selected':'')+'>'+p.name+'</option>';
  }).join('');

  modal.innerHTML = '<div style="background:#1a1f2e;border:1px solid rgba(255,255,255,0.1);border-radius:12px;padding:22px;width:420px;max-width:95vw;">'
    + '<div style="font-size:15px;font-weight:700;color:#fff;margin-bottom:4px;">🔗 Link Program to Block</div>'
    + '<div style="font-size:11px;color:var(--text3);margin-bottom:16px;">'+((BLOCK_TYPES[b.type]||{}).label||b.type)+' · '+b.startDate+' → '+b.endDate+'</div>'
    + '<div style="margin-bottom:14px;">'
    + '<label style="font-size:10px;color:var(--text3);text-transform:uppercase;letter-spacing:.5px;display:block;margin-bottom:5px;">Program (for '+athlete+')</label>'
    + '<select id="ap-link-sel" style="width:100%;background:var(--bg3);border:1px solid var(--border2);border-radius:6px;padding:8px 10px;color:var(--text);font-size:13px;">'+options+'</select></div>'
    + '<div style="font-size:11px;color:var(--text2);background:rgba(34,197,94,0.08);border:1px solid rgba(34,197,94,0.2);border-radius:6px;padding:10px;margin-bottom:14px;">Once linked, this block\'s Sets×Reps and Intensity rows will pull the program\'s actual per-week prescription (matched by week number) instead of the generic phase projection.</div>'
    + '<div style="display:flex;gap:8px;justify-content:flex-end;">'
    + '<button onclick="this.closest(\'div[style*=fixed]\').remove()" style="padding:8px 14px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);border-radius:6px;color:#94a3b8;font-size:12px;cursor:pointer;">Cancel</button>'
    + '<button onclick="annualConfirmLinkProgram(\''+blockId+'\', this)" style="padding:8px 18px;background:#22c55e;border:none;border-radius:6px;color:#000;font-size:12px;font-weight:700;cursor:pointer;">Save</button>'
    + '</div></div>';

  document.body.appendChild(modal);
  modal.addEventListener('click', function(e){ if(e.target===modal) modal.remove(); });
}

function annualConfirmLinkProgram(blockId, btn) {
  var key  = annualPlanKey();
  var plan = ANNUAL_PLANS[key];
  var b    = plan && plan.blocks.find(function(x){ return x.id === blockId; });
  if (!b) return;

  var sel    = document.getElementById('ap-link-sel');
  var progId = sel ? sel.value : '';

  if (progId) {
    var prog = (typeof SAVED_PROGRAMS !== 'undefined' ? SAVED_PROGRAMS : [])
      .find(function(p){ return String(p.id) === String(progId); });
    b.linkedProgramId   = progId;
    b.linkedProgramName = prog ? prog.name : '';
  } else {
    delete b.linkedProgramId;
    delete b.linkedProgramName;
  }
  saveAnnualData();
  btn.closest('div[style*="fixed"]').remove();
  renderAnnualPlan();
  showStatus(progId ? ('✅ Linked "'+b.linkedProgramName+'" to block') : '🔓 Block unlinked');
}

// ══════════════════════════════════════════════════════════════════════════
// ANNUAL PLAN CUSTOMIZATION — phase types, visible rows, layout density
// ══════════════════════════════════════════════════════════════════════════

function annualOpenSettingsModal() {
  var modal = document.createElement('div');
  modal.id = 'annual-settings-modal';
  modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.85);z-index:9999;display:flex;align-items:center;justify-content:center;padding:20px;';
  modal.innerHTML = '<div style="background:#1a1f2e;border:1px solid rgba(255,255,255,0.1);border-radius:12px;padding:22px;width:640px;max-width:95vw;max-height:85vh;overflow-y:auto;">'
    + '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">'
    + '<div style="font-size:16px;font-weight:700;color:#fff;">⚙ Customize Annual Plan</div>'
    + '<button onclick="document.getElementById(\'annual-settings-modal\').remove()" style="background:none;border:none;color:#94a3b8;font-size:18px;cursor:pointer;">✕</button>'
    + '</div>'
    + '<div style="display:flex;gap:6px;margin-bottom:16px;border-bottom:1px solid rgba(255,255,255,0.1);">'
    + '<button class="as-tab as-tab-active" id="as-tab-types" onclick="annualSettingsSwitchTab(\'types\')" style="padding:8px 14px;background:none;border:none;border-bottom:2px solid #f59e0b;color:#fff;font-size:12px;font-weight:600;cursor:pointer;">Phase Types</button>'
    + '<button class="as-tab" id="as-tab-rows" onclick="annualSettingsSwitchTab(\'rows\')" style="padding:8px 14px;background:none;border:none;border-bottom:2px solid transparent;color:#94a3b8;font-size:12px;font-weight:600;cursor:pointer;">Visible Rows</button>'
    + '<button class="as-tab" id="as-tab-layout" onclick="annualSettingsSwitchTab(\'layout\')" style="padding:8px 14px;background:none;border:none;border-bottom:2px solid transparent;color:#94a3b8;font-size:12px;font-weight:600;cursor:pointer;">Layout</button>'
    + '</div>'
    + '<div id="as-panel-types"></div>'
    + '<div id="as-panel-rows" style="display:none;"></div>'
    + '<div id="as-panel-layout" style="display:none;"></div>'
    + '</div>';
  document.body.appendChild(modal);
  modal.addEventListener('click', function(e){ if(e.target===modal) modal.remove(); });
  annualRenderTypesPanel();
  annualRenderRowsPanel();
  annualRenderLayoutPanel();
}

function annualSettingsSwitchTab(tab) {
  ['types','rows','layout'].forEach(function(t) {
    var btn = document.getElementById('as-tab-'+t);
    var panel = document.getElementById('as-panel-'+t);
    if (btn) { btn.style.borderBottomColor = (t===tab) ? '#f59e0b' : 'transparent'; btn.style.color = (t===tab) ? '#fff' : '#94a3b8'; }
    if (panel) panel.style.display = (t===tab) ? 'block' : 'none';
  });
}

// ── Phase Types panel ────────────────────────────────────────────────────────
function annualRenderTypesPanel() {
  var panel = document.getElementById('as-panel-types');
  if (!panel) return;
  var rows = Object.keys(BLOCK_TYPES).map(function(key) {
    var t = BLOCK_TYPES[key];
    var band = QUALITY_BANDS[t.qualityBand];
    return '<div style="display:flex;align-items:center;gap:10px;padding:8px 10px;border:1px solid rgba(255,255,255,0.08);border-radius:6px;margin-bottom:6px;">'
      + '<span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:'+t.color+';flex-shrink:0;"></span>'
      + '<div style="flex:1;min-width:0;">'
      + '<div style="font-size:12px;font-weight:600;color:#fff;">'+t.label+' <span style="color:#64748b;font-weight:400;">('+t.short+')</span></div>'
      + '<div style="font-size:10px;color:#64748b;">'+(band?('Quality band: '+band.label):'No quality band')+(t.builtin?' · built-in':' · custom')+'</div>'
      + '</div>'
      + '<button onclick="annualOpenTypeEditor(\''+key+'\')" style="padding:4px 10px;background:rgba(96,165,250,0.15);border:1px solid rgba(96,165,250,0.4);border-radius:5px;color:#60a5fa;font-size:11px;font-weight:600;cursor:pointer;">Edit</button>'
      + (t.builtin ? '' : '<button onclick="annualDeleteType(\''+key+'\')" style="padding:4px 10px;background:rgba(239,68,68,0.15);border:1px solid rgba(239,68,68,0.4);border-radius:5px;color:#f87171;font-size:11px;font-weight:600;cursor:pointer;">Delete</button>')
      + '</div>';
  }).join('');

  panel.innerHTML = '<div style="max-height:340px;overflow-y:auto;margin-bottom:12px;">'+rows+'</div>'
    + '<button onclick="annualOpenTypeEditor(null)" style="width:100%;padding:9px;background:rgba(34,197,94,0.15);border:1px solid rgba(34,197,94,0.4);border-radius:6px;color:#4ade80;font-size:12px;font-weight:700;cursor:pointer;">＋ Add Custom Phase Type</button>'
    + '<div id="as-type-editor" style="margin-top:14px;"></div>';
}

function annualOpenTypeEditor(key) {
  var editing = key ? BLOCK_TYPES[key] : null;
  var defaults = key ? (PHASE_DEFAULTS[key]||{}) : {};
  var host = document.getElementById('as-type-editor');
  if (!host) return;

  var bandOptions = '<option value="">— None —</option>' + Object.keys(QUALITY_BANDS).map(function(bk) {
    return '<option value="'+bk+'"'+((editing&&editing.qualityBand===bk)?' selected':'')+'>'+QUALITY_BANDS[bk].label+'</option>';
  }).join('');

  host.innerHTML = '<div style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.1);border-radius:8px;padding:14px;">'
    + '<div style="font-size:13px;font-weight:700;color:#fff;margin-bottom:10px;">'+(editing?('Edit "'+editing.label+'"'):'New Phase Type')+'</div>'
    + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px;">'
    + '<div><label style="font-size:10px;color:#94a3b8;text-transform:uppercase;display:block;margin-bottom:3px;">Label</label>'
    + '<input id="at-label" value="'+(editing?editing.label:'')+'" placeholder="e.g. Pre-Hab Block" style="width:100%;background:#0d1117;border:1px solid rgba(255,255,255,0.1);border-radius:6px;padding:6px 8px;color:#fff;font-size:12px;"></div>'
    + '<div><label style="font-size:10px;color:#94a3b8;text-transform:uppercase;display:block;margin-bottom:3px;">Short label (calendar cell)</label>'
    + '<input id="at-short" maxlength="5" value="'+(editing?editing.short:'')+'" placeholder="e.g. PreH" style="width:100%;background:#0d1117;border:1px solid rgba(255,255,255,0.1);border-radius:6px;padding:6px 8px;color:#fff;font-size:12px;"></div>'
    + '<div><label style="font-size:10px;color:#94a3b8;text-transform:uppercase;display:block;margin-bottom:3px;">Color</label>'
    + '<input id="at-color" type="color" value="'+(editing?editing.color:'#f59e0b')+'" style="width:100%;height:32px;background:#0d1117;border:1px solid rgba(255,255,255,0.1);border-radius:6px;cursor:pointer;"></div>'
    + '<div><label style="font-size:10px;color:#94a3b8;text-transform:uppercase;display:block;margin-bottom:3px;">Quality band</label>'
    + '<select id="at-band" style="width:100%;background:#0d1117;border:1px solid rgba(255,255,255,0.1);border-radius:6px;padding:6px 8px;color:#fff;font-size:12px;">'+bandOptions+'</select></div>'
    + '</div>'
    + '<div style="font-size:10px;color:#94a3b8;text-transform:uppercase;margin-bottom:6px;">Default projection (used when no program is linked to a block)</div>'
    + '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:12px;">'
    + '<div><label style="font-size:9px;color:#64748b;display:block;margin-bottom:2px;">Sets (low)</label><input id="at-sets" type="number" value="'+(defaults.sets?defaults.sets[0]:3)+'" style="width:100%;background:#0d1117;border:1px solid rgba(255,255,255,0.1);border-radius:6px;padding:5px 7px;color:#fff;font-size:12px;"></div>'
    + '<div><label style="font-size:9px;color:#64748b;display:block;margin-bottom:2px;">Reps (low)</label><input id="at-repslo" type="number" value="'+(defaults.repsLo||8)+'" style="width:100%;background:#0d1117;border:1px solid rgba(255,255,255,0.1);border-radius:6px;padding:5px 7px;color:#fff;font-size:12px;"></div>'
    + '<div><label style="font-size:9px;color:#64748b;display:block;margin-bottom:2px;">Load start %</label><input id="at-loadstart" type="number" value="'+(defaults.loadStart||70)+'" style="width:100%;background:#0d1117;border:1px solid rgba(255,255,255,0.1);border-radius:6px;padding:5px 7px;color:#fff;font-size:12px;"></div>'
    + '<div><label style="font-size:9px;color:#64748b;display:block;margin-bottom:2px;">Load end %</label><input id="at-loadend" type="number" value="'+(defaults.loadEnd||80)+'" style="width:100%;background:#0d1117;border:1px solid rgba(255,255,255,0.1);border-radius:6px;padding:5px 7px;color:#fff;font-size:12px;"></div>'
    + '</div>'
    + '<div style="display:flex;gap:8px;justify-content:flex-end;">'
    + '<button onclick="document.getElementById(\'as-type-editor\').innerHTML=\'\'" style="padding:7px 14px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);border-radius:6px;color:#94a3b8;font-size:12px;cursor:pointer;">Cancel</button>'
    + '<button onclick="annualSaveTypeForm('+(key?("'"+key+"'"):'null')+')" style="padding:7px 16px;background:#22c55e;border:none;border-radius:6px;color:#000;font-size:12px;font-weight:700;cursor:pointer;">Save</button>'
    + '</div></div>';
}

function annualSaveTypeForm(existingKey) {
  var label = (document.getElementById('at-label').value||'').trim();
  var short = (document.getElementById('at-short').value||'').trim();
  var color = document.getElementById('at-color').value;
  var band  = document.getElementById('at-band').value;
  var sets  = parseInt(document.getElementById('at-sets').value)||3;
  var repsLo= parseInt(document.getElementById('at-repslo').value)||8;
  var loadStart = parseInt(document.getElementById('at-loadstart').value)||70;
  var loadEnd   = parseInt(document.getElementById('at-loadend').value)||80;

  if (!label || !short) { alert('Label and short label are required.'); return; }

  var key = existingKey || ('custom_' + label.toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/^_+|_+$/g,'') + '_' + Date.now().toString(36));
  var wasBuiltin = existingKey && BLOCK_TYPES[existingKey] && BLOCK_TYPES[existingKey].builtin;

  BLOCK_TYPES[key] = {
    label: label, short: short, color: color, qualityBand: band,
    builtin: wasBuiltin || false,
  };
  PHASE_DEFAULTS[key] = Object.assign({}, PHASE_DEFAULTS[key]||{}, {
    sets: [sets, sets+2], repsLo: repsLo, repsHi: repsLo+4,
    loadStart: loadStart, loadEnd: loadEnd,
    rpeStart: PHASE_DEFAULTS[key]?PHASE_DEFAULTS[key].rpeStart:7.0,
    rpeEnd: PHASE_DEFAULTS[key]?PHASE_DEFAULTS[key].rpeEnd:8.0,
    label: label,
  });

  if (!wasBuiltin) persistCustomBlockTypes();
  document.getElementById('as-type-editor').innerHTML = '';
  annualRenderTypesPanel();
  renderAnnualPlan();
  showStatus('✅ Saved phase type "'+label+'"');
}

function annualDeleteType(key) {
  var t = BLOCK_TYPES[key];
  if (!t || t.builtin) return;

  // Count how many blocks across all athletes/years currently use this type
  var usageCount = 0;
  Object.keys(ANNUAL_PLANS).forEach(function(pk) {
    (ANNUAL_PLANS[pk].blocks||[]).forEach(function(b) { if (b.type === key) usageCount++; });
  });

  var msg = usageCount > 0
    ? ('Delete "'+t.label+'"? '+usageCount+' existing block'+(usageCount===1?'':'s')+' currently use this type and will keep showing it (still saved on those blocks), but it will disappear from the dropdown and legend for new blocks.')
    : ('Delete "'+t.label+'"? This can\'t be undone.');
  if (!confirm(msg)) return;

  delete BLOCK_TYPES[key];
  delete PHASE_DEFAULTS[key];
  persistCustomBlockTypes();
  annualRenderTypesPanel();
  renderAnnualPlan();
  showStatus('🗑 Deleted phase type "'+t.label+'"');
}

// ── Visible Rows panel ───────────────────────────────────────────────────────
function annualRenderRowsPanel() {
  var panel = document.getElementById('as-panel-rows');
  if (!panel) return;
  var options = [
    {key:'seasonPhase',     label:'Season Phase bar'},
    {key:'linkedProgram',   label:'Linked Program row'},
    {key:'method',          label:'Training Method row'},
    {key:'repsIntensity',   label:'Sets × Reps / Intensity % rows'},
    {key:'strengthQuality', label:'Strength Quality section'},
    {key:'speedEmphasis',   label:'Speed Emphasis section'},
    {key:'esdEmphasis',     label:'ESD Emphasis section'},
  ];
  panel.innerHTML = '<div style="font-size:11px;color:#94a3b8;margin-bottom:10px;">Week and Block Phase rows are always shown. Toggle everything else on or off.</div>'
    + options.map(function(o) {
      var checked = ANNUAL_SETTINGS.visibleRows[o.key] !== false;
      return '<label style="display:flex;align-items:center;gap:8px;padding:7px 4px;border-bottom:1px solid rgba(255,255,255,0.05);cursor:pointer;font-size:12px;color:#fff;">'
        + '<input type="checkbox" '+(checked?'checked':'')+' onchange="annualToggleRowSetting(\''+o.key+'\', this.checked)">'
        + o.label + '</label>';
    }).join('');
}

function annualToggleRowSetting(key, checked) {
  ANNUAL_SETTINGS.visibleRows[key] = checked;
  persistAnnualSettings();
  renderAnnualPlan();
}

// ── Layout panel ─────────────────────────────────────────────────────────────
function annualRenderLayoutPanel() {
  var panel = document.getElementById('as-panel-layout');
  if (!panel) return;
  panel.innerHTML = '<div style="font-size:11px;color:#94a3b8;margin-bottom:10px;">Density controls cell width and text size across the whole calendar.</div>'
    + '<div style="display:flex;gap:8px;">'
    + '<button onclick="annualSetDensity(\'compact\')" style="flex:1;padding:12px;border-radius:8px;border:1px solid '+(ANNUAL_SETTINGS.density==='compact'?'#f59e0b':'rgba(255,255,255,0.1)')+';background:'+(ANNUAL_SETTINGS.density==='compact'?'rgba(245,158,11,0.12)':'rgba(255,255,255,0.03)')+';color:'+(ANNUAL_SETTINGS.density==='compact'?'#f59e0b':'#94a3b8')+';font-size:12px;font-weight:600;cursor:pointer;">Compact<div style="font-size:10px;font-weight:400;margin-top:3px;">More weeks visible at once</div></button>'
    + '<button onclick="annualSetDensity(\'comfortable\')" style="flex:1;padding:12px;border-radius:8px;border:1px solid '+(ANNUAL_SETTINGS.density==='comfortable'?'#f59e0b':'rgba(255,255,255,0.1)')+';background:'+(ANNUAL_SETTINGS.density==='comfortable'?'rgba(245,158,11,0.12)':'rgba(255,255,255,0.03)')+';color:'+(ANNUAL_SETTINGS.density==='comfortable'?'#f59e0b':'#94a3b8')+';font-size:12px;font-weight:600;cursor:pointer;">Comfortable<div style="font-size:10px;font-weight:400;margin-top:3px;">Larger cells, easier to read</div></button>'
    + '</div>';
}

function annualSetDensity(val) {
  ANNUAL_SETTINGS.density = val;
  persistAnnualSettings();
  annualRenderLayoutPanel();
  renderAnnualPlan();
}

// ══════════════════════════════════════════════════════════════════════════
// AI ANNUAL PLAN GENERATOR — describe the year in plain language, get back a
// proposed sequence of blocks (type, duration, method, speed/ESD emphasis).
// This generates STRUCTURE only — actual session programming for each block
// still happens in Program Builder (see annualStartProgramForBlock above).
// ══════════════════════════════════════════════════════════════════════════

var _annualAILastResult = null;

function annualOpenAIModal() {
  var athlete = (document.getElementById('annual-athlete')||{}).value || '';
  var year = (document.getElementById('annual-year')||{}).value || new Date().getFullYear();
  var ctxLine = document.getElementById('aai-context-line');
  if (ctxLine) ctxLine.textContent = (athlete || 'No athlete selected') + ' · ' + year;

  _annualAILastResult = null;
  document.getElementById('aai-results').style.display = 'none';
  document.getElementById('aai-preview').innerHTML = '';
  document.getElementById('aai-rationale').style.display = 'none';
  document.getElementById('aai-status').textContent = '';
  document.getElementById('aai-progress-wrap').style.display = 'none';
  document.getElementById('aai-progress').style.width = '0%';
  var genBtn = document.getElementById('aai-gen-btn');
  genBtn.disabled = false; genBtn.textContent = '✨ Generate ↗';

  // Default start date to today if empty
  var dateInput = document.getElementById('aai-start-date');
  if (dateInput && !dateInput.value) dateInput.value = localISODate();

  openModal('annualAIModal');
}

async function annualAIGenerate() {
  var athlete = (document.getElementById('annual-athlete')||{}).value || '';
  if (!athlete) { document.getElementById('aai-status').textContent = '⚠️ Select an athlete on the Annual Plan tab first'; return; }

  var prompt = (document.getElementById('aai-prompt').value || '').trim();
  if (!prompt) { document.getElementById('aai-status').textContent = '⚠️ Describe how you want the year built first'; return; }

  var startDate = document.getElementById('aai-start-date').value;
  var totalWeeks = parseInt(document.getElementById('aai-total-weeks').value) || 52;

  var genBtn = document.getElementById('aai-gen-btn');
  genBtn.disabled = true; genBtn.textContent = '⏳ Generating…';
  document.getElementById('aai-status').textContent = '';
  document.getElementById('aai-progress-wrap').style.display = 'block';
  document.getElementById('aai-progress').style.width = '70%';

  var typeList = Object.keys(BLOCK_TYPES).map(function(k){
    return k + ' ("' + BLOCK_TYPES[k].label + '")';
  }).join(', ');

  var fullPrompt = 'You are an expert MLB strength & conditioning coach periodizing a full training year.\n\n'
    + 'Athlete: ' + athlete + '\n'
    + 'Season/plan start date: ' + startDate + '\n'
    + 'Total plan length: ' + totalWeeks + ' weeks\n\n'
    + 'Coach\'s description of how the year should be built:\n"' + prompt + '"\n\n'
    + 'Available block phase types (use ONLY these type keys — do not invent new ones): ' + typeList + '.\n\n'
    + 'Return ONLY a JSON array (no markdown fences, no commentary) of consecutive blocks covering the full ' + totalWeeks + ' weeks, in this exact shape:\n'
    + '[{"type":"<one of the keys above>","weeks":<integer>,"progression":"linear|wave|dup|block","speed":[Acceleration,MaxVelocity,COD,Deceleration,Curvilinear],"esd":[Aerobic,Lactic,Alactic],"notes":"<one short sentence — what this block emphasizes and why, reflecting the coach\'s description>"}]\n\n'
    + 'Rules:\n'
    + '- The "weeks" values must sum to exactly ' + totalWeeks + '.\n'
    + '- "speed" must be 5 integers summing to 100 (percent emphasis across those 5 qualities).\n'
    + '- "esd" must be 3 integers summing to 100.\n'
    + '- Reflect the coach\'s notes on running build-up: start conservative, progress it the way they described, and say so in each block\'s "notes".\n'
    + '- Order blocks logically (e.g. general accumulation before realization, in-season blocks aligned with the season, deloads placed sensibly).\n';

  try {
    var res = await fetch(SUPA_URL + '/functions/v1/enrich-exercise', {
      method: 'POST',
      headers: { 'Content-Type':'application/json', 'Authorization':'Bearer '+SUPA_KEY, 'apikey':SUPA_KEY },
      body: JSON.stringify({ mode:'program_design', prompt: fullPrompt }),
    });
    if (!res.ok) throw new Error('Function error ' + res.status);
    var data = await res.json();
    if (data.error) throw new Error(data.error);
    var text = (data.result || data.text || '').replace(/```[a-z]*|```/g,'').trim();
    var blocks = JSON.parse(text);
    if (!Array.isArray(blocks) || !blocks.length) throw new Error('No blocks returned');

    document.getElementById('aai-progress').style.width = '100%';
    _annualAILastResult = { blocks: blocks, startDate: startDate };
    annualAIRenderPreview(blocks);
    document.getElementById('aai-results').style.display = 'block';
    genBtn.textContent = '↻ Regenerate';
    genBtn.disabled = false;
  } catch(err) {
    console.error('[annualAIGenerate]', err);
    document.getElementById('aai-status').textContent = '❌ Could not generate — ' + err.message;
    genBtn.disabled = false; genBtn.textContent = '✨ Generate ↗';
  }
  setTimeout(function(){ document.getElementById('aai-progress-wrap').style.display = 'none'; }, 400);
}

function annualAIRenderPreview(blocks) {
  var el = document.getElementById('aai-preview');
  el.innerHTML = blocks.map(function(b, i) {
    var meta = BLOCK_TYPES[b.type] || { label: b.type, color:'#94a3b8' };
    return '<div style="display:flex;gap:10px;align-items:flex-start;padding:9px 10px;background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.08);border-radius:8px;">'
      + '<span style="display:inline-block;width:10px;height:10px;border-radius:2px;background:'+meta.color+';margin-top:3px;flex-shrink:0;"></span>'
      + '<div style="flex:1;min-width:0;">'
      + '<div style="font-size:12px;font-weight:700;color:#fff;">'+meta.label+' <span style="color:#64748b;font-weight:400;">— '+b.weeks+' wk'+(b.weeks===1?'':'s')+'</span></div>'
      + (b.notes ? '<div style="font-size:11px;color:var(--text3);margin-top:2px;">'+b.notes+'</div>' : '')
      + '</div></div>';
  }).join('');
}

function annualAIInsert() {
  if (!_annualAILastResult) return;
  var athlete = (document.getElementById('annual-athlete')||{}).value || '';
  var key = annualPlanKey();
  ANNUAL_PLANS[key] = ANNUAL_PLANS[key] || { blocks: [] };

  if (ANNUAL_PLANS[key].blocks.length) {
    if (!confirm('This athlete already has '+ANNUAL_PLANS[key].blocks.length+' block(s) on the calendar. Replace them all with the AI-generated plan?')) return;
  }

  var cursor = new Date(_annualAILastResult.startDate + 'T12:00:00');
  var newBlocks = _annualAILastResult.blocks.map(function(b) {
    var start = new Date(cursor);
    var weeks = parseInt(b.weeks) || 4;
    var end = new Date(start); end.setDate(end.getDate() + weeks*7 - 1);
    cursor.setDate(cursor.getDate() + weeks*7);
    // Normalize sliders defensively in case the model's numbers don't sum cleanly
    var speed = Array.isArray(b.speed) && b.speed.length===5 ? b.speed : [20,20,20,20,20];
    var esd   = Array.isArray(b.esd)   && b.esd.length===3   ? b.esd   : [34,33,33];
    return {
      id: 'blk_' + Date.now() + '_' + Math.random().toString(36).slice(2,7),
      type: BLOCK_TYPES[b.type] ? b.type : 'accumulation',
      progression: ['linear','wave','dup','block'].indexOf(b.progression)>=0 ? b.progression : 'linear',
      startDate: isoDate(start),
      endDate: isoDate(end),
      weeks: weeks,
      notes: b.notes || '',
      speed: speed,
      esd: esd,
    };
  });

  ANNUAL_PLANS[key].blocks = newBlocks;
  saveAnnualData();
  closeModal('annualAIModal');
  renderAnnualPlan();
  showStatus('✅ Generated ' + newBlocks.length + ' blocks for ' + athlete);
}

// Normalize sliders so they sum to 100%
function annualNormalizeSliders(prefix, count, changedSlider, changedIdx) {
  var vals = [];
  for (var i=0; i<count; i++) {
    var el = document.getElementById(prefix+'-'+i);
    vals.push(el ? parseInt(el.value)||0 : 0);
  }
  var changedVal = vals[changedIdx];
  var others = vals.filter(function(_,i){return i!==changedIdx;});
  var othersSum = others.reduce(function(a,b){return a+b;},0);
  var remaining = 100 - changedVal;
  // Distribute remaining proportionally
  if (othersSum > 0) {
    others = others.map(function(v){return Math.round(v/othersSum*remaining);});
  } else {
    var each = Math.floor(remaining/(count-1));
    others = others.map(function(){return each;});
  }
  // Fix rounding
  var sum = changedVal + others.reduce(function(a,b){return a+b;},0);
  if (sum !== 100 && others.length > 0) others[0] += (100-sum);
  var j = 0;
  for (var i=0; i<count; i++) {
    if (i === changedIdx) { vals[i] = changedVal; continue; }
    vals[i] = Math.max(0, others[j++]);
    var el = document.getElementById(prefix+'-'+i);
    if (el) el.value = vals[i];
  }
  // Update labels and total
  for (var i=0; i<count; i++) {
    var lbl = document.getElementById(prefix+'-'+i+'-val');
    if (lbl) lbl.textContent = vals[i]+'%';
  }
  var total = vals.reduce(function(a,b){return a+b;},0);
  var totEl = document.getElementById(prefix+'-total');
  if (totEl) { totEl.textContent = total+'%'; totEl.style.color = total===100?'#22c55e':'#ef4444'; }
}

function annualSave() {
  saveAnnualData();
  if (typeof syncToSupabase==='function') syncToSupabase();
  showStatus('✅ Annual plan saved');
}



// PROGRAM BUILDER — REAL BOYD IS SYSTEM
// ══════════════════════════════════════════════

// Tempo decoder: 4-digit number → readable string
function decodeTempo(t) {
  if (!t) return '—';
  const s = String(t).padStart(4,'0');
  return `${s[0]}-${s[1]}-${s[2]}-${s[3]}`;
}

// Extract numeric % from a load string like "82%" or "75% 1RM"
function extractPct(loadStr) {
  if (!loadStr) return null;
  if (typeof loadStr === 'number') return loadStr;
  const m = String(loadStr).match(/(\d+(?:\.\d+)?)\s*%/);
  return m ? parseFloat(m[1]) : null;
}

// Load modifier by readiness
function loadMod(readiness) {
  if (readiness === 'green') return 1.0;
  if (readiness === 'yellow') return 0.80;
  return 0.0; // red = bodyweight/recovery only
}

// Volume modifier by readiness
function volMod(readiness) {
  if (readiness === 'green') return 1.0;
  if (readiness === 'yellow') return 0.75;
  return 0.0;
}

// Meso phase volume/load targets
const MESO = {
  inseason:{ label:'In-Season',          ballVol:6,  ballLoad:75, primVol:6,  primLoad:75, accVol:8,  accLoad:70 },
  hyp1:    { label:'Hypertrophy 1',      ballVol:10, ballLoad:80, primVol:12, primLoad:80, accVol:15, accLoad:75 },
  hyp2:    { label:'Hypertrophy 2',      ballVol:10, ballLoad:85, primVol:10, primLoad:85, accVol:12, accLoad:80 },
  relstr:  { label:'Relative Strength',  ballVol:8,  ballLoad:88, primVol:8,  primLoad:88, accVol:10, accLoad:80 },
  maxstr:  { label:'Maximum Strength',   ballVol:6,  ballLoad:92, primVol:6,  primLoad:92, accVol:9,  accLoad:85 },
  power1:  { label:'Power 1 (Str-Speed)',ballVol:9,  ballLoad:78, primVol:9,  primLoad:78, accVol:15, accLoad:75 },
  power2:  { label:'Power 2 (Spd-Str)',  ballVol:8,  ballLoad:70, primVol:8,  primLoad:70, accVol:15, accLoad:70 },
  power3:  { label:'Power 3 (Accel)',    ballVol:8,  ballLoad:60, primVol:8,  primLoad:60, accVol:12, accLoad:60 },
  restore: { label:'Restoration',        ballVol:6,  ballLoad:50, primVol:6,  primLoad:50, accVol:9,  accLoad:50 },
};

