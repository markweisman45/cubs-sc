// js/app/12-program-builder.js — part 12 of 21 of the dashboard core, split out of index.html
// Load order matters: index.html loads js/app/01 … 21 in order, where the inline script used to be.
// ══════════════════════════════════════════════════════════════════════════════
// PROGRAM BUILDER — Clean single-flow builder
// ══════════════════════════════════════════════════════════════════════════════

var PB_STATE = {
  athlete: '', phase: 'accumulation', weeks: 4,
  progression: 'linear', activeWeek: 0,
  weekData: []  // [{ week, isDeload, days:[{day,type,label,blocks:[]}] }]
};

// ══════════════════════════════════════════════════════════════════════════════
// PROGRAM BUILDER — SANDBOX & DRAFT SYSTEM
// ══════════════════════════════════════════════════════════════════════════════

var PB_DRAFTS_KEY = 'cubs_sc_pb_drafts_v1';
var pbDrafts = [];
var pbMode = 'sandbox'; // 'sandbox' or 'athlete'

function loadPBDrafts() {
  try { var s = localStorage.getItem(PB_DRAFTS_KEY); if (s) pbDrafts = JSON.parse(s); } catch(e) {}
}

function savePBDrafts() {
  lsSave(PB_DRAFTS_KEY, JSON.stringify(pbDrafts), 'drafts');
  if (typeof syncToSupabase === 'function') setTimeout(syncToSupabase, 1000);
}

function pbSetMode(mode) {
  pbMode = mode;
  var sandboxBtn = document.getElementById('pb-mode-sandbox');
  var athleteBtn = document.getElementById('pb-mode-athlete');
  var athleteRow = document.getElementById('pb-athlete-row');

  if (mode === 'sandbox') {
    if (sandboxBtn) { sandboxBtn.style.background='rgba(167,139,250,0.2)'; sandboxBtn.style.color='#a78bfa'; sandboxBtn.style.borderColor='rgba(167,139,250,0.5)'; sandboxBtn.style.fontWeight='700'; }
    if (athleteBtn) { athleteBtn.style.background='transparent'; athleteBtn.style.color='var(--text3)'; athleteBtn.style.borderColor='rgba(255,255,255,0.1)'; athleteBtn.style.fontWeight='400'; }
    if (athleteRow) athleteRow.style.display='none';
    PB_STATE.athlete = '(Sandbox)';
  } else {
    if (athleteBtn) { athleteBtn.style.background='rgba(99,102,241,0.2)'; athleteBtn.style.color='#818cf8'; athleteBtn.style.borderColor='rgba(99,102,241,0.5)'; athleteBtn.style.fontWeight='700'; }
    if (sandboxBtn) { sandboxBtn.style.background='transparent'; sandboxBtn.style.color='var(--text3)'; sandboxBtn.style.borderColor='rgba(255,255,255,0.1)'; sandboxBtn.style.fontWeight='400'; }
    if (athleteRow) athleteRow.style.display='block';
    PB_STATE.athlete = (document.getElementById('pb-athlete')||{}).value || currentPlayer;
  }
}

function pbSaveDraft() {
  if (!PB_STATE.weekData.length) { showStatus('⚠️ Build a program first'); return; }
  var name = (document.getElementById('pb-program-name')||{}).value.trim();
  if (!name) {
    name = (pbMode==='sandbox'?'Sandbox':'') + ' ' + PB_STATE.phase + ' ' + PB_STATE.weeks + 'wk draft';
  }

  // Check if updating existing draft
  var existingIdx = pbDrafts.findIndex(function(d){ return d.name === name; });
  var draft = {
    id: existingIdx >= 0 ? pbDrafts[existingIdx].id : Date.now(),
    name: name,
    athlete: pbMode==='sandbox' ? '(Sandbox)' : PB_STATE.athlete,
    phase: PB_STATE.phase,
    weeks: PB_STATE.weeks,
    progression: PB_STATE.progression,
    pbState: JSON.parse(JSON.stringify(PB_STATE)),
    updated: new Date().toISOString(),
    isDraft: true,
  };

  if (existingIdx >= 0) {
    pbDrafts[existingIdx] = draft;
    showStatus('✅ Draft updated: "'+name+'"');
  } else {
    pbDrafts.unshift(draft);
    showStatus('✅ Draft saved: "'+name+'"');
  }
  savePBDrafts();
  renderPBDrafts();
}

function pbLoadDraft(id) {
  // Coerce ID to match stored type (could be number or string)
  var draft = pbDrafts.find(function(d){ return d.id==id; }); // == not === to handle type mismatch
  if (!draft) { showStatus('⚠️ Draft not found (id=' + id + ', drafts=' + pbDrafts.length + ')'); return; }
  if (!draft.pbState) { showStatus('⚠️ Draft has no saved state — try resaving it'); return; }

  console.log('[pbLoadDraft] loading:', draft.name, 'weekData length:', draft.pbState.weekData && draft.pbState.weekData.length);

  // Deep restore PB_STATE
  PB_STATE = JSON.parse(JSON.stringify(draft.pbState));

  // Guard: reset activeWeek if out of range
  if (!PB_STATE.weekData || !PB_STATE.weekData.length) {
    showStatus('⚠️ Draft has no week data — try rebuilding it');
    return;
  }
  if (PB_STATE.activeWeek >= PB_STATE.weekData.length) {
    PB_STATE.activeWeek = 0;
  }

  // Restore UI inputs
  var phaseEl = document.getElementById('pb-phase');
  if (phaseEl) phaseEl.value = PB_STATE.phase || 'accumulation';

  var weeksEl = document.getElementById('pb-weeks');
  if (weeksEl) weeksEl.value = PB_STATE.weeks || 4;

  var progEl = document.getElementById('pb-progression');
  if (progEl) progEl.value = PB_STATE.progression || 'linear';

  var nameEl = document.getElementById('pb-program-name');
  if (nameEl) nameEl.value = draft.name;

  // Set mode and athlete
  if (draft.athlete === '(Sandbox)') {
    pbSetMode('sandbox');
  } else {
    pbSetMode('athlete');
    var athEl = document.getElementById('pb-athlete');
    if (athEl) athEl.value = draft.athlete;
  }

  // Switch to the builder tab so all DOM elements exist before rendering
  switchProgTab('builder', document.getElementById('ptab-builder'));

  // Re-render everything
  pbPhaseChange();
  pbRenderWeekTabs();
  pbRenderDayGrid();
  pbRenderWeekTargets();
  pbCloseEditor();
  pbCollapseSetup();

  showStatus('✅ Loaded draft: "' + draft.name + '" · ' + PB_STATE.weekData.length + ' weeks · ' + PB_STATE.weekData.reduce(function(n,w){ return n + w.days.reduce(function(m,d){ return m + d.blocks.reduce(function(k,b){ return k+(b.exercises||[]).length; },0); },0); },0) + ' exercises');
  renderPBDrafts();
}

function pbDeleteDraft(id) {
  if (!confirm('Delete this draft?')) return;
  pbDrafts = pbDrafts.filter(function(d){ return d.id!==id; });
  savePBDrafts();
  renderPBDrafts();
  showStatus('🗑 Draft deleted');
}

function pbDuplicateDraft(id) {
  var draft = pbDrafts.find(function(d){ return d.id===id; });
  if (!draft) return;
  var copy = JSON.parse(JSON.stringify(draft));
  copy.id = Date.now();
  copy.name = draft.name + ' (copy)';
  copy.updated = new Date().toISOString();
  pbDrafts.unshift(copy);
  savePBDrafts();
  renderPBDrafts();
  showStatus('✅ Duplicated: "'+copy.name+'"');
}

function pbPromoteToProgram(id) {
  var draft = pbDrafts.find(function(d){ return d.id===id; });
  if (!draft) return;
  // Load draft state then save to programs
  Object.assign(PB_STATE, draft.pbState);
  var nameEl = document.getElementById('pb-program-name');
  if (nameEl) nameEl.value = draft.name;
  pbSave();
}

// "Load phase templates" button: copies your built-in phases into Saved Drafts
function loadPhaseTemplates() {
  if (!confirm('Load Intensification, Realization, In-Season, and Deload templates into Saved Drafts? Existing drafts are not affected.')) return;
  var injected = 0;
  buildPhaseTemplates().forEach(function (t) {
    pbDrafts = pbDrafts.filter(function (d) { return d.name !== t.name; });   // replace an older copy
    pbDrafts.unshift({ id: Date.now() + injected, name: t.name, athlete: t.athlete, pbState: t.pbState, updated: Date.now() });
    injected++;
  });
  savePBDrafts();
  renderPBDrafts();
  showStatus('✅ Loaded ' + injected + ' phase templates — click Load & Edit on any to use');
}

// Your built-in phase templates (Intensification / Realization / In-Season / Deload),
// built fresh each call. Used by loadPhaseTemplates and the Phase Templates library.
function buildPhaseTemplates() {
  // ── Shared speed prep by day type ─────────────────────────────
  // Each returns an array of speed exercises for the prep portion
  function accelPrepExes(phase) {
    // phase: 'accum' | 'intens' | 'realiz'
    var vol = phase==='intens' ? {sets:'2',reps:'2'} : phase==='realiz' ? {sets:'3',reps:'2'} : {sets:'2',reps:'2'};
    return [
      {type:'speed',name:'Dribbles (Ankle)',cat:'Performance Prep',pair:'A',sets:vol.sets,reps:vol.reps,distance:'10yd',pct:'75%',rest:':30',notes:'Fast stiff ankle contacts — ground is hot; prepare neuromuscular system for sprint mechanics'},
      {type:'speed',name:'A-Skip',cat:'Performance Prep',pair:'A',sets:vol.sets,reps:vol.reps,distance:'10yd',pct:'75%',rest:':30',notes:'Tall posture, drive knee to hip height, pawing action — reinforce A-frame position'},
      {type:'speed',name:'Power Skips- Height',cat:'Performance Prep',pair:'B',sets:vol.sets,reps:vol.reps,distance:'20yd',pct:'85%',rest:':30',notes:'Max vertical displacement each skip — triple extension through ankle, knee, hip; arm drive synced'},
      {type:'speed',name:'Broad Jump W/Catch',cat:'LB Plyos',pair:'B',sets:vol.sets,reps:'3',distance:'10yd',pct:'100%',rest:'1:00',notes:'Aggressive hip hinge load, explode horizontally — stick landing silently; first-step burst transfer'},
    ];
  }

  function maxVPrepExes(phase) {
    var vol = phase==='intens' ? {sets:'2',reps:'1'} : phase==='realiz' ? {sets:'3',reps:'1'} : {sets:'2',reps:'1'};
    return [
      {type:'speed',name:'Dribbles (Ankle)',cat:'Performance Prep',pair:'A',sets:vol.sets,reps:vol.reps,distance:'10yd',pct:'70%',rest:':30',notes:'Rhythmic stiff ankle contact — no heel strike; tall posture'},
      {type:'speed',name:'Dribbles (Calf)',cat:'Performance Prep',pair:'A',sets:vol.sets,reps:vol.reps,distance:'10yd',pct:'70%',rest:':30',notes:'Ball of foot drive — activate elastic ankle stiffness'},
      {type:'speed',name:'Dribbles (Knee)',cat:'Performance Prep',pair:'A',sets:vol.sets,reps:vol.reps,distance:'20yd',pct:'80%',rest:':30',notes:'Cycle knees to hip height; quick ground contact; elastic stiffness'},
      {type:'speed',name:'Power Skips- Distance',cat:'Performance Prep',pair:'A',sets:vol.sets,reps:vol.reps,distance:'20yd',pct:'90%',rest:':30',notes:'Max horizontal per skip; trail knee aggressive; tall hips'},
    ];
  }

  function codPrepExes(phase) {
    var vol = phase==='intens' ? {sets:'2',reps:'1'} : phase==='realiz' ? {sets:'3',reps:'1'} : {sets:'2',reps:'1'};
    return [
      {type:'speed',name:'Lateral Shuffle',cat:'Performance Prep',pair:'A',sets:vol.sets,reps:vol.reps,distance:'10yd',pct:'70%',rest:':30',notes:'Low athletic base; drive off outside foot; feet never come together'},
      {type:'speed',name:'Carioca',cat:'Performance Prep',pair:'A',sets:'1',reps:'1',distance:'20yd',pct:'75%',rest:':30',notes:'Tall hips, fast hip rotation, arms quiet; hip crossover not foot crossover'},
      {type:'speed',name:'SL Lateral Hop',cat:'LB Plyos',pair:'B',sets:vol.sets,reps:'3',distance:'5yd',pct:'75%',rest:':30',notes:'Stick each landing 1s, absorb through hip; alternate lead leg'},
      {type:'speed',name:'Heiden W/ Catch',cat:'LB Plyos',pair:'B',sets:vol.sets,reps:'3',distance:'10yd',pct:'80%',rest:':45',notes:'Max lateral displacement, freeze 2s; hip hinge on catch not knee cave'},
    ];
  }

  function curvilinearPrepExes() {
    return [
      {type:'speed',name:'Dribbles (Ankle)',cat:'Performance Prep',pair:'A',sets:'3',reps:'2',distance:'10yd',pct:'70%',rest:':30',notes:'Activate elastic stiffness before arc running'},
      {type:'speed',name:'A-Skip',cat:'Performance Prep',pair:'A',sets:'3',reps:'2',distance:'10yd',pct:'75%',rest:':30',notes:'Reinforce front-side mechanics for arc mechanics'},
      {type:'speed',name:'Bounding',cat:'LB Plyos',pair:'B',sets:'2',reps:'1',distance:'20yd',pct:'85%',rest:'1:00',notes:'Aggressive alternate leg bounds — develop elastic ground contact for arc running'},
      {type:'speed',name:'Power Skips- Distance',cat:'Performance Prep',pair:'B',sets:'2',reps:'1',distance:'20yd',pct:'85%',rest:':45',notes:'Horizontal skip — train the push-off mechanics used in curved running'},
    ];
  }

  // ── Week scaling helpers ───────────────────────────────────────
  function wkLoad(base, wk, isDeload) {
    if (isDeload) return Math.round(base * 0.85) + '%';
    return Math.round(base + (wk-1)*2.5) + '%';
  }

  // ════════════════════════════════════════════════════════════════
  // INTENSIFICATION
  // ════════════════════════════════════════════════════════════════
  var intensification = {
    name: '💪 Intensification — Position Player',
    phase: 'transmutation', weeks: 4, progression: 'linear',
    athlete: '(Sandbox)',
    weekData: [1,2,3,4].map(function(wk) {
      var isDeload = wk === 4;
      return {
        week: wk, isDeload: isDeload,
        label: 'W'+wk+(isDeload?' Deload':''),
        progMod: {sets:isDeload?0.8:1, reps:isDeload?0.9:1, load:[1,1.025,1.05,0.9][wk-1], label:'W'+wk},
        days: [
          // MON — Acceleration / UB Lift
          { day:'Mon', type:'lift', label:'Acceleration / UB Lift', blocks: [
            { blockType:'speed', label:'Acceleration Block', exercises: accelPrepExes('intens').concat([
              {type:'speed',name:'2pt Start (LSV)',cat:'Performance Prep',pair:'C',sets:'5',reps:'1',distance:'10yd',pct:'88%',rest:'1:30',notes:'Load into lead leg, 45° forward lean — first 3 steps shin angle aggressive; base-stealing lean simulation'},
              {type:'speed',name:'Prowler Sprint',cat:'Acceleration',pair:'D',sets:'5',reps:'1',distance:'10yd',pct:'100%',rest:'2:00',notes:'BW×25-30%, low handles, drive posture — max effort each rep; horizontal force production from zero velocity'},
              {type:'speed',name:'1080 Sprint',cat:'Acceleration',pair:'E',sets:'6',reps:'1',distance:'10yd',pct:'95%',rest:'2:30',notes:'20-25% BW resistance — explode on cue; reactive acceleration mimics stolen base read'},
            ])},
            { blockType:'lift', label:'Rotational Power & Upper Body Strength', exercises: [
              {type:'lift',name:'Power Clean',cat:'Olympic Variations',pair:'A',sets:'4',reps:'4',load:wkLoad(72,wk,isDeload),tempo:'00X0',rest:'2:00',notes:'Full pull — triple extension, high elbows in catch; rotational power chain expression'},
              {type:'lift',name:'MB Side Toss',cat:'LB Plyos',pair:'A',sets:'4',reps:'5ea',load:'10 lb',tempo:'00X0',rest:'2:00',notes:'Paired A — alternate sides; lead with hip, lag the arm; rotational power expression'},
              {type:'lift',name:'Barbell Bench Press',cat:'UB Horizontal Push',pair:'B',sets:'4',reps:'5',load:wkLoad(75,wk,isDeload),tempo:'31X1',rest:'2:00',notes:'Retract scapulae, elbows at 45°; full ROM — horizontal push strength base'},
              {type:'lift',name:'Pull Up (Weighted)',cat:'UB Vertical Pull',pair:'B',sets:'4',reps:'5',load:'5%',tempo:'31X0',rest:'2:00',notes:'Paired B — dead hang start, elbows to hips; lat strength for deceleration of throwing arm'},
              {type:'lift',name:'TB Pendlay Row',cat:'UB Horizontal Pull',pair:'C',sets:'3',reps:'6',load:wkLoad(72,wk,isDeload),tempo:'21X1',rest:'1:30',notes:'Dead stop each rep, horizontal pull; scapular retraction at top; posterior chain pulling strength'},
              {type:'lift',name:'Half Kneeling Cable Press',cat:'UB Horizontal Push',pair:'C',sets:'3',reps:'6ea',load:'60%',tempo:'21X1',rest:'1:30',notes:'Paired C — anti-rotation demand; press across body, feel oblique integrate with shoulder'},
              {type:'lift',name:'Powell Raise',cat:'Shoulder Complex',pair:'D',sets:'3',reps:'12ea',load:'20%',tempo:'4110',rest:':30',notes:'Sidelying on bench, thumb up, slow arc; posterior cuff and lower trap for arm care'},
              {type:'lift',name:'Landmine Rotations',cat:'Core Anti-Rotation',pair:'D',sets:'3',reps:'10ea',load:'35%',tempo:'00X0',rest:':30',notes:'Paired D — arc bar hip-width, pivot rear foot; rotational core strength mirrors batting load pattern'},
            ]},
          ]},

          // TUE — Max V / Lower Lift
          { day:'Tue', type:'lift', label:'Max V Run / LB Lift', blocks: [
            { blockType:'speed', label:'Max Velocity Block', exercises: maxVPrepExes('intens').concat([
              {type:'speed',name:'Upright PVC Run',cat:'Max Velocity Running',pair:'B',sets:'3',reps:'1',distance:'20yd',pct:'82%',rest:'1:30',notes:'PVC across shoulders locks arm swing — pure leg cycling; reinforce shin angle and high knee drive'},
              {type:'speed',name:'Wickets',cat:'Max Velocity Running',pair:'C',sets:'3',reps:'1',distance:'30yd',pct:'88%',rest:'2:30',notes:'Athlete-specific stride length; front-side mechanics, aggressive hip flexion, minimize GCT'},
              {type:'speed',name:'Fly (variation)',cat:'Max Velocity Running',pair:'D',sets:'3',reps:'1',distance:'20yd',pct:'93%',rest:'3:30',notes:'Build into fly zone — top speed AT cone; full recovery mandatory; quality over quantity'},
            ])},
            { blockType:'lift', label:'Rotational Power & Lower Body Strength', exercises: [
              {type:'lift',name:'Trap Bar Counter Movement Jump',cat:'Olympic Variations',pair:'A',sets:'4',reps:'4',load:'50%',tempo:'00X0',rest:'1:30',notes:'Maximal velocity intent; contrast with Back Squat; peak power expression'},
              {type:'lift',name:'Mb Ovhd Toss',cat:'Olympic Variations',pair:'A',sets:'4',reps:'4',load:'6 lb MB',tempo:'00X0',rest:'1:30',notes:'Paired A — full hip extension at release, max height; triple extension sequencing'},
              {type:'lift',name:'Back Squat',cat:'Squat Variations',pair:'B',sets:'4',reps:'5',load:wkLoad(75,wk,isDeload),tempo:'41X0',rest:'2:30',notes:'High bar, depth to parallel, knees track 3rd toe; primary lower body strength — progression from front squat'},
              {type:'lift',name:'Squat P/R',cat:'Squat Variations',pair:'B',sets:'4',reps:'1',load:'BW',tempo:'05X0',rest:':30',notes:'Paired B — PAIL/RAIL end-range; expand hip joint capacity for rotational demand'},
              {type:'lift',name:'Zercher FFE Split Squat',cat:'Squat Variations',pair:'C',sets:'3',reps:'6ea',load:wkLoad(68,wk,isDeload),tempo:'32X0',rest:'1:30',notes:'Rear foot elevated — lead hip eccentric load; base-running and fielding lunge pattern'},
              {type:'lift',name:'Hamstring Curl (prone machine)',cat:'Hamstring',pair:'C',sets:'3',reps:'6',load:wkLoad(68,wk,isDeload),tempo:'41X0',rest:'1:30',notes:'Paired C — slow eccentric, mid-range control; hamstring protection for sprinting athletes'},
              {type:'lift',name:'Poliquin Dumbbell Step-up',cat:'Squat Variations',pair:'D',sets:'3',reps:'10ea',load:'12%',tempo:'2010',rest:'1:00',notes:'Heel-elevated VMO and distal quad; deceleration capacity and single-leg stability'},
              {type:'lift',name:'Copenhagen Plank',cat:'Hip ABD_ADD',pair:'D',sets:'3',reps:'8ea',load:'BW',tempo:'25X0',rest:'1:00',notes:'Paired D — adductor ISO under lateral demand; base-stealing hip mechanics transfer'},
              {type:'lift',name:'Side Plank',cat:'Core Anti-Lateral Flexion',pair:'E',sets:'3',reps:'8ea',load:'BW',tempo:'25X1',rest:':45',notes:'Anti-lateral flexion pillar; drive hip to ceiling; lateral stiffness for rotational power'},
              {type:'lift',name:'Superman Hold',cat:'Core Anti-Extension',pair:'E',sets:'3',reps:'4',load:'BW',tempo:'25X1',rest:':45',notes:'Paired E — posterior chain ISO; glute squeeze, t-spine extension; lumbar stability for sprint and swing finish'},
            ]},
          ]},

          // WED — Strongman / Mobility
          { day:'Wed', type:'esd', label:'Strongman / Mobility', blocks: [
            {blockType:'session-header', label:'A.M. Session'},
            { blockType:'lift', label:'Strongman Circuit', exercises: [
              {type:'lift',cat:'Strongman Variations',name:'Sled March',pair:'A',sets:'4',reps:'10',load:'80%',tempo:'00X0',rest:'10'},
              {type:'lift',cat:'Strongman Variations',name:'Sandbag Over Shoulder',pair:'A',sets:'4',reps:'5ea',load:'80%',tempo:'00X0',rest:'10'},
              {type:'lift',cat:'Strongman Variations',name:'Reverse Sled March',pair:'A',sets:'4',reps:'10',load:'80%',tempo:'00X0',rest:'10'},
              {type:'lift',cat:'Strongman Variations',name:'Trap Bar Carry',pair:'A',sets:'4',reps:'20',load:'80%',tempo:'00X0',rest:'90s'},
            ]},
            { blockType:'lift', label:'Mobility Circuit', exercises: [
              {type:'lift',cat:'Mobility',name:'Hip 90/90 Series',pair:'A',sets:'1',reps:'5ea',load:'BW',tempo:'',rest:':20'},
              {type:'lift',cat:'Squat Variations',name:'Squat P/R',pair:'A',sets:'1',reps:'4',load:'BW',tempo:'',rest:':20'},
              {type:'lift',cat:'Mobility',name:'Supine Hamstring P/R',pair:'A',sets:'1',reps:'2',load:'BW',tempo:'',rest:':20'},
              {type:'lift',cat:'Mobility',name:'Jefferson Curls',pair:'A',sets:'2',reps:'5',load:'50%',tempo:'4-2-2-0',rest:':30'},
              {type:'lift',cat:'Mobility',name:'T-Spine Wall Walks',pair:'A',sets:'2',reps:'8',load:'',tempo:'2-1-2-0',rest:':20'},
            ]},
          ]},

          // THU — COD / UB Lift
          { day:'Thu', type:'lift', label:'COD / UB Lift', blocks: [
            { blockType:'speed', label:'COD & Agility Block', exercises: codPrepExes('intens').concat([
              {type:'speed',name:'8 Vector Cuts',cat:'COD/Agility',pair:'C',sets:'2',reps:'2',distance:'10yd',pct:'88%',rest:'1:00',notes:'React to coach signal; plant hard outside foot; aggressive shin angle on push-off'},
              {type:'speed',name:'Pro Agility (5-10-5)',cat:'COD/Agility',pair:'D',sets:'4',reps:'1',distance:'20yd',pct:'95%',rest:'2:00',notes:'Sharp cuts, low COM; full acceleration between cones — timed; base-running breakout pattern'},
              {type:'speed',name:'Sprint-Cut-Decel',cat:'Deceleration',pair:'E',sets:'3',reps:'2',distance:'20yd',pct:'90%',rest:'1:30',notes:'Full acceleration then decel in 3 steps; eccentric quad/glute loading — stolen base abort pattern'},
            ])},
            { blockType:'lift', label:'Upper Body Lift — Push/Pull Compound', exercises: [
              {type:'lift',name:'High Pull',cat:'Olympic Variations',pair:'A',sets:'4',reps:'4',load:wkLoad(72,wk,isDeload),tempo:'00X0',rest:'2:00',notes:'Triple extension at top, elbows lead; rotational power chain initiation'},
              {type:'lift',name:'MB Side Toss',cat:'LB Plyos',pair:'A',sets:'4',reps:'5ea',load:'10 lb',tempo:'00X0',rest:'2:00',notes:'Paired A — throw-side and glove-side alternating; load hip, rotate pelvis first, release late'},
              {type:'lift',name:'TB Pendlay Row',cat:'UB Horizontal Pull',pair:'B',sets:'4',reps:'5',load:wkLoad(75,wk,isDeload),tempo:'21X1',rest:'2:00',notes:'Dead stop, horizontal pull; posterior chain strength — progression from barbell row'},
              {type:'lift',name:'Barbell Bench Press',cat:'UB Horizontal Push',pair:'B',sets:'4',reps:'5',load:wkLoad(75,wk,isDeload),tempo:'31X1',rest:'2:00',notes:'Paired B — scapulae packed, elbows 45°; upper body strength compound'},
              {type:'lift',name:'Cable High to Low Row (SS)',cat:'UB Vertical Pull',pair:'C',sets:'3',reps:'8ea',load:'62%',tempo:'31X0',rest:'1:30',notes:'Split stance mirrors baseball position; pull elbow to hip, feel lat engage'},
              {type:'lift',name:'Incline DB Press',cat:'UB Horizontal Push',pair:'C',sets:'3',reps:'8',load:'65%',tempo:'31X0',rest:'1:30',notes:'Paired C — 45° incline; upper chest without shoulder impingement risk'},
              {type:'lift',name:'Cable External Rotation',cat:'Shoulder Complex',pair:'D',sets:'3',reps:'15ea',load:'Light',tempo:'31X1',rest:':30',notes:'Elbow pinned 90° at side — slow full ROM; posterior cuff activation for arm health'},
              {type:'lift',name:'Hanging Crunch',cat:'Core Anti-Rotation',pair:'D',sets:'3',reps:'12',load:'BW',tempo:'3110',rest:':30',notes:'Paired D — dead hang, knees to chest; grip strength and anterior core endurance'},
            ]},
          ]},

          // FRI — Accel 2 / LB Lift
          { day:'Fri', type:'lift', label:'Accel 2 + Decel / LB Lift', blocks: [
            { blockType:'speed', label:'Acceleration 2 Block', exercises: accelPrepExes('intens').concat([
              {type:'speed',name:'Ground Start Chaser Variations',cat:'Acceleration',pair:'C',sets:'6',reps:'1',distance:'10yd',pct:'88%',rest:'2:00',notes:'Ground start variations — 45° body angle, triple extension, drive phase only; full recovery'},
              {type:'speed',name:'1080 Sprint',cat:'Acceleration',pair:'D',sets:'5',reps:'1',distance:'10yd',pct:'92%',rest:'2:30',notes:'Light resisted load — emphasize shin angle and horizontal force; stealing acceleration profile'},
              {type:'speed',name:'Sprint (__yd) Decel (__yd)',cat:'Deceleration',pair:'E',sets:'3',reps:'1',distance:'20yd',pct:'95%',rest:'1:30',notes:'Accel hard then decel under control; eccentric quad/glute loading; low COM on brake'},
            ])},
            { blockType:'lift', label:'Rotational Power & Lower Body Strength', exercises: [
              {type:'lift',name:'Box Jump',cat:'LB Plyos',pair:'A',sets:'4',reps:'4',load:'10%',tempo:'00X0',rest:'1:30',notes:'Paired A with MB Granny Toss — max intent, quiet box landing, step down; vertical power and hip extension'},
              {type:'lift',name:'Mb Ovhd Toss',cat:'Olympic Variations',pair:'A',sets:'4',reps:'5',load:'10-12lb MB',tempo:'00X0',rest:'1:30',notes:'Paired A — hinge load, explosive hip extension; posterior chain power to rotational swing'},
              {type:'lift',name:'Snatch Grip Deadlift',cat:'Deadlift Variations',pair:'B',sets:'4',reps:'5',load:wkLoad(70,wk,isDeload),tempo:'41X1',rest:'2:30',notes:'Wide grip increases ROM and thoracic demand; drives posterior chain through longer range — progression from BB RDL'},
              {type:'lift',name:'Deep Squat Pulses',cat:'LB Plyos',pair:'B',sets:'4',reps:'10',load:'BW',tempo:'00X0',rest:'2:30',notes:'Paired B — active mobility recovery between heavy pulls; maintain hip depth'},
              {type:'lift',name:'RFE Split Squat (BB)',cat:'Squat Variations',pair:'C',sets:'3',reps:'6ea',load:wkLoad(68,wk,isDeload),tempo:'41X0',rest:'1:30',notes:'BB on back for increased load tolerance vs DB; front foot hip-width, torso slight lean'},
              {type:'lift',name:'Nordic Curl',cat:'Hamstring',pair:'C',sets:'3',reps:'6',load:'BW',tempo:'4000',rest:'2:00',notes:'Paired C — 4s eccentric; hamstring injury prevention for sprinting athletes'},
              {type:'lift',name:'SL Calf Raise (slant board)',cat:'Calf Ankle',pair:'D',sets:'3',reps:'10ea',load:'BW + DB',tempo:'32X2',rest:'1:00',notes:'Slant board increases Achilles ROM; paired with GHD Side Bend'},
              {type:'lift',name:'GHD Side Bend (fast stick)',cat:'Core Anti-Lateral Flexion',pair:'D',sets:'3',reps:'6ea',load:'BW',tempo:'30X0',rest:'1:00',notes:'Paired D — lateral flexion with fast decel; lateral trunk stiffness for rotational hitting and throwing'},
              {type:'lift',name:'Band TKE (toe up)',cat:'Squat Variations',pair:'E',sets:'3',reps:'15ea',load:'',tempo:'00X0',rest:':30',notes:'VMO activation, terminal knee extension; knee stability for decel landings'},
              {type:'lift',name:'Ant Tib Wall Raises',cat:'Calf Ankle',pair:'E',sets:'3',reps:'20',load:'BW',tempo:'00X0',rest:':30',notes:'Paired E — anterior tibialis; dorsiflexion strength for shin angle in acceleration'},
            ]},
          ]},

          // SAT — ESD
          { day:'Sat', type:'esd', label:'ESD Day', blocks: [
            { blockType:'lift', label:'Mobility / Flexibility Block', exercises: [
              {type:'lift',name:'Hip 90/90 Series',cat:'Mobility',pair:'A',sets:'2',reps:'30s',load:'',tempo:'',rest:'15s',notes:'Hip capsule bilateral — critical for rotational hip dissociation at the plate'},
              {type:'lift',name:'World\'s Greatest Stretch',cat:'Mobility',pair:'B',sets:'2',reps:'5',load:'',tempo:'3-1-3-0',rest:'15s',notes:'Hip flexor + t-spine + thoracic rotation — swing mechanics foundation'},
              {type:'lift',name:'Half Kneeling Hip Flexor',cat:'Performance Prep',pair:'B',sets:'2',reps:'30s',load:'',tempo:'',rest:'15s',notes:'Posterior pelvic tilt, squeeze rear glute; hip must be free to stride and rotate'},
              {type:'lift',name:'Jefferson Curls',cat:'Mobility',pair:'C',sets:'2',reps:'6',load:'25%',tempo:'4-2-2-0',rest:'30s',notes:'Loaded lumbar flexion; vertebra-by-vertebra articulation; posterior chain tissue tolerance'},
              {type:'lift',name:'Supine Hamstring P/R',cat:'Mobility',pair:'D',sets:'2',reps:'30s',load:'',tempo:'',rest:'15s',notes:'PNF contract-relax; hamstring length limits hip extension power and sprint mechanics'},
              {type:'lift',name:'T-Spine Wall Walks',cat:'Mobility',pair:'D',sets:'2',reps:'8',load:'',tempo:'2-1-2-0',rest:'20s',notes:'Lumbar flat to wall, arms slide overhead; thoracic mobility = rotational velocity'},
            ]},
            { blockType:'speed', label:'ESD / Conditioning Block', exercises: [
              {type:'speed',name:'Tempo Runs',cat:'ESD',pair:'A',sets:'3',reps:'6',distance:'50yd',pct:'65%',rest:'1:00',notes:'Zone 2 — 65-70% max effort; upright posture, relaxed arm swing; aerobic foundation'},
              {type:'speed',name:'Assault Bike',cat:'ESD',pair:'B',sets:'2',reps:'8',distance:'10 min',pct:'',rest:'3:00',notes:'20:10 Tabata x2 sets; 3 min between sets; aerobic capacity'},
            ]},
          ]},

          { day:'Sun', type:'off', label:'OFF', blocks:[] },
        ]
      };
    }),
  };

  // ════════════════════════════════════════════════════════════════
  // REALIZATION
  // ════════════════════════════════════════════════════════════════
  // Weeks 1-2: 1¼ reps on compounds | Weeks 3-4: Overloaded eccentrics | W4 = Deload
  var realization = {
    name: '⚡ Realization — Position Player',
    phase: 'realization', weeks: 4, progression: 'linear',
    athlete: '(Sandbox)',
    weekData: [1,2,3,4].map(function(wk) {
      var isDeload = wk === 4;
      var method = wk <= 2 ? '1¼' : 'ECC';
      // 1¼ = quarter rep at bottom before full concentric
      // ECC = overloaded eccentric (5-6s down, reduce load 10-15%)
      function compoundTempo(baseLoad) {
        if (isDeload) return {load: Math.round(baseLoad*0.85)+'%', tempo:'31X0', note:''};
        if (method === '1¼') return {load: Math.round(baseLoad)+'%', tempo:'3-0-↑¼-0', note:'1¼ rep — lower to bottom, rise ¼, return to bottom, full concentric; time under tension at weakest range'};
        return {load: Math.round(baseLoad*0.88)+'%', tempo:'6-0-X-0', note:'Overloaded eccentric — 6s controlled descent, explode concentric; reduce load 10-12% vs intensification'};
      }

      return {
        week: wk, isDeload: isDeload,
        label: 'W'+wk+(isDeload?' Deload':' '+( method==='1¼'?'1¼ Reps':'Overloaded ECC')),
        progMod: {sets:isDeload?0.75:1, reps:isDeload?0.85:1, load:[1,1.03,0.88,0.8][wk-1], label:'W'+wk},
        days: [
          // MON — Acceleration / UB
          { day:'Mon', type:'lift', label:'Acceleration / UB Lift', blocks: [
            { blockType:'speed', label:'Acceleration Block', exercises: accelPrepExes('realiz').concat([
              {type:'speed',name:'2pt Start (LSV)',cat:'Performance Prep',pair:'C',sets:'6',reps:'1',distance:'10yd',pct:'92%',rest:'2:00',notes:'Peak expression — max intent; full recovery between reps; base-stealing simulation'},
              {type:'speed',name:'Prowler Sprint',cat:'Acceleration',pair:'D',sets:'5',reps:'1',distance:'10yd',pct:'100%',rest:'2:30',notes:'Lighter load than intensification; emphasize velocity expression not force production'},
              {type:'speed',name:'1080 Sprint',cat:'Acceleration',pair:'E',sets:'5',reps:'1',distance:'10yd',pct:'98%',rest:'3:00',notes:'Minimal resistance — near unresisted; express full acceleration capacity built over prior phases'},
            ])},
            { blockType:'lift', label:'Rotational Power & Upper Body', exercises: function() {
              var cm = compoundTempo(82);
              return [
                {type:'lift',name:'Power Clean',cat:'Olympic Variations',pair:'A',sets:'5',reps:'2',load:'85%',tempo:'00X0',rest:'3:00',notes:'Peak power expression — crisp triple extension; lower volume, maximum intent and quality'},
                {type:'lift',name:'MB Side Toss',cat:'LB Plyos',pair:'A',sets:'5',reps:'3ea',load:'10 lb',tempo:'00X0',rest:'3:00',notes:'Paired A — max velocity expression; rotational power peak'},
                {type:'lift',name:'Barbell Bench Press',cat:'UB Horizontal Push',pair:'B',sets:isDeload?'2':'4',reps:isDeload?'5':'3',load:cm.load,tempo:cm.tempo,rest:'3:00',notes:cm.note||'Strength expression — controlled eccentric, max intent concentric'},
                {type:'lift',name:'Pull Up (Weighted)',cat:'UB Vertical Pull',pair:'B',sets:isDeload?'2':'4',reps:isDeload?'5':'3',load:'10%',tempo:'31X0',rest:'3:00',notes:'Paired B — peak lat strength; dead hang, drive elbows to hips'},
                {type:'lift',name:'TB Pendlay Row',cat:'UB Horizontal Pull',pair:'C',sets:'3',reps:'4',load:(Math.round(78+(wk-1)*2))+'%',tempo:method==='ECC'?'5-0-X-0':'21X1',rest:'2:00',notes:method==='ECC'?'Overloaded eccentric pull — 5s lowering, explode concentric; posterior chain strength peak':'Dead stop each rep; horizontal pull strength expression'},
                {type:'lift',name:'Cable External Rotation',cat:'Shoulder Complex',pair:'D',sets:'3',reps:'15ea',load:'Light',tempo:'31X1',rest:':30',notes:'NON-NEGOTIABLE — posterior cuff every session in realization'},
                {type:'lift',name:'Dead Bug',cat:'Core Anti-Extension',pair:'D',sets:'3',reps:'6ea',load:'BW',tempo:'3-1-3-1',rest:':30',notes:'Paired D — anti-extension pillar; maintain rotational stiffness through peak phase'},
              ];
            }()},
          ]},

          // TUE — Max V / Lower
          { day:'Tue', type:'lift', label:'Max V Run / LB Lift', blocks: [
            { blockType:'speed', label:'Max Velocity Block', exercises: maxVPrepExes('realiz').concat([
              {type:'speed',name:'Wickets',cat:'Max Velocity Running',pair:'B',sets:'3',reps:'1',distance:'30yd',pct:'90%',rest:'3:00',notes:'Top speed expression — athlete-specific stride length; full recovery mandatory'},
              {type:'speed',name:'Fly (variation)',cat:'Max Velocity Running',pair:'C',sets:'4',reps:'1',distance:'20yd',pct:'98%',rest:'4:00',notes:'Peak velocity — hit top speed AT cone; best reps of the week; abort if mechanics break'},
            ])},
            { blockType:'lift', label:'Lower Body Power & Strength', exercises: function() {
              var sqm = compoundTempo(82);
              var rdlm = compoundTempo(78);
              return [
                {type:'lift',name:'Trap Bar Counter Movement Jump',cat:'Olympic Variations',pair:'A',sets:'5',reps:'3',load:'30%',tempo:'00X0',rest:'2:30',notes:'Paired A — max height, quiet landing; peak power output; contrast effect primes nervous system'},
                {type:'lift',name:'Mb Ovhd Toss',cat:'Olympic Variations',pair:'A',sets:'5',reps:'3',load:'6 lb MB',tempo:'00X0',rest:'2:30',notes:'Paired A — full hip extension at release; posterior chain triple extension sequencing'},
                {type:'lift',name:'Back Squat',cat:'Squat Variations',pair:'B',sets:isDeload?'2':'4',reps:isDeload?'5':'3',load:sqm.load,tempo:sqm.tempo,rest:'3:00',notes:sqm.note||'Peak squat strength — intent on every rep'},
                {type:'lift',name:'Snatch Grip Deadlift',cat:'Deadlift Variations',pair:'C',sets:isDeload?'2':'4',reps:isDeload?'4':'3',load:rdlm.load,tempo:rdlm.tempo,rest:'3:00',notes:rdlm.note||'Wide grip peak expression; posterior chain strength'},
                {type:'lift',name:'Nordic Curl',cat:'Hamstring',pair:'D',sets:'3',reps:isDeload?'3':'5',load:'BW',tempo:'5000',rest:'2:00',notes:'Hamstring protection — non-negotiable in sprint-heavy realization phase'},
                {type:'lift',name:'Copenhagen Plank',cat:'Hip ABD_ADD',pair:'D',sets:'3',reps:'6ea',load:'BW',tempo:'25X0',rest:':45',notes:'Paired D — adductor health through peak training'},
              ];
            }()},
          ]},

          // WED — Recovery
          { day:'Wed', type:'esd', label:'Recovery / Mobility', blocks: [
            { blockType:'lift', label:'Full Mobility Circuit', exercises: [
              {type:'lift',cat:'Mobility',name:'Hip 90/90 Series',pair:'A',sets:'2',reps:'5ea',load:'BW',tempo:'',rest:':20'},
              {type:'lift',cat:'Mobility',name:'World\'s Greatest Stretch',pair:'A',sets:'2',reps:'5ea',load:'BW',tempo:'3-1-3-0',rest:':20'},
              {type:'lift',cat:'Mobility',name:'Jefferson Curls',pair:'A',sets:'2',reps:'5',load:'30%',tempo:'4-2-2-0',rest:':30'},
              {type:'lift',cat:'Mobility',name:'T-Spine Wall Walks',pair:'A',sets:'2',reps:'8',load:'BW',tempo:'2-1-2-0',rest:':20'},
              {type:'lift',cat:'Mobility',name:'Supine Hamstring P/R',pair:'A',sets:'2',reps:'30s',load:'BW',tempo:'',rest:':20'},
            ]},
            { blockType:'speed', label:'Tempo Runs — Recovery', exercises: [
              {type:'speed',name:'Tempo Runs',cat:'ESD',pair:'A',sets:'2',reps:'6',distance:'50yd',pct:'60%',rest:'1:00',notes:'Zone 1-2 recovery — flush lactate, move blood; no sprint intent whatsoever'},
            ]},
          ]},

          // THU — COD / UB (weeks 1-2) → Curvilinear / UB (weeks 3-4)
          { day:'Thu', type:'lift', label: wk<=2 ? 'COD / UB Lift' : 'Curvilinear / UB Lift', blocks: [
            { blockType:'speed', label: wk<=2 ? 'COD & Agility Block' : 'Curvilinear Speed Block',
              exercises: (wk<=2 ? codPrepExes('realiz') : curvilinearPrepExes()).concat(
                wk<=2 ? [
                  {type:'speed',name:'Pro Agility (5-10-5)',cat:'COD/Agility',pair:'C',sets:'5',reps:'1',distance:'20yd',pct:'100%',rest:'3:00',notes:'Max intent — expression phase; timed; full recovery; sharp plant-and-drive'},
                  {type:'speed',name:'Sprint-Cut-Decel',cat:'Deceleration',pair:'D',sets:'3',reps:'2',distance:'20yd',pct:'95%',rest:'2:00',notes:'Hard cut then decel in 3 steps; reactive braking at peak velocity'},
                ] : [
                  {type:'speed',name:'Arc Run — 30yd',cat:'Max Velocity Running',pair:'C',sets:'4',reps:'1',distance:'30yd',pct:'90%',rest:'3:00',notes:'Lean into arc, outside foot drives; maintain top-end speed through curve; direct transfer to rounding bases'},
                  {type:'speed',name:'Fly (variation)',cat:'Max Velocity Running',pair:'D',sets:'3',reps:'1',distance:'20yd',pct:'95%',rest:'4:00',notes:'Build into arc fly — top speed through the curve; full recovery; mirrors base-running top gear'},
                ]
              )
            },
            { blockType:'lift', label:'Upper Body Express', exercises: function() {
              var pm = compoundTempo(85);
              return [
                {type:'lift',name:'Push Press',cat:'UB Vertical Push',pair:'A',sets:isDeload?'2':'4',reps:isDeload?'4':'3',load:pm.load,tempo:method==='ECC'?'5-0-X-0':'10X0',rest:'3:00',notes:method==='ECC'?'Overloaded eccentric — 5s controlled descent; hip drive concentric; peak upper body expression':'Hip drive initiates press — max intent concentric; peak expression'},
                {type:'lift',name:'TB Pendlay Row',cat:'UB Horizontal Pull',pair:'A',sets:isDeload?'2':'4',reps:isDeload?'4':'3',load:pm.load,tempo:method==='ECC'?'5-0-X-0':'21X0',rest:'3:00',notes:'Paired A — dead stop pull; peak horizontal pulling strength'},
                {type:'lift',name:'Landmine Rotations',cat:'Core Anti-Rotation',pair:'B',sets:'3',reps:'8ea',load:'40%',tempo:'00X0',rest:':45',notes:'Rotational power maintenance; pivot rear foot; mirrors batting pattern'},
                {type:'lift',name:'Cable External Rotation',cat:'Shoulder Complex',pair:'B',sets:'3',reps:'15ea',load:'Light',tempo:'31X1',rest:':45',notes:'Paired B — arm care every session; non-negotiable in realization'},
              ];
            }()},
          ]},

          // FRI — Accel 2 / LB
          { day:'Fri', type:'lift', label:'Accel 2 + Decel / LB Express', blocks: [
            { blockType:'speed', label:'Acceleration 2 Block', exercises: accelPrepExes('realiz').concat([
              {type:'speed',name:'Ground Start Chaser Variations',cat:'Acceleration',pair:'C',sets:'6',reps:'1',distance:'10yd',pct:'92%',rest:'2:30',notes:'Ground start — max intent; full acceleration drive phase only; full recovery'},
              {type:'speed',name:'1080 Sprint',cat:'Acceleration',pair:'D',sets:'4',reps:'1',distance:'15yd',pct:'100%',rest:'3:00',notes:'Minimal resistance — near unresisted; full speed expression; absolute best reps of the phase'},
              {type:'speed',name:'Assisted Sprint to Decel',cat:'Deceleration',pair:'E',sets:'3',reps:'1',distance:'15yd',pct:'95%',rest:'2:00',notes:'1080 assisted then reactive braking; overspeed then decel — neuromuscular stiffness at highest velocity'},
            ])},
            { blockType:'lift', label:'Lower Body Express', exercises: function() {
              var sqm = compoundTempo(85);
              var dlm = compoundTempo(80);
              return [
                {type:'lift',name:'Box Jump',cat:'LB Plyos',pair:'A',sets:'5',reps:'3',load:'BW',tempo:'00X0',rest:'2:30',notes:'Paired A — max height, quiet box landing; peak vertical power expression'},
                {type:'lift',name:'Mb Ovhd Toss',cat:'Olympic Variations',pair:'A',sets:'5',reps:'3',load:'12 lb MB',tempo:'00X0',rest:'2:30',notes:'Paired A — explosive hip extension to max toss; posterior chain peak power'},
                {type:'lift',name:'Front Squat',cat:'Squat Variations',pair:'B',sets:isDeload?'2':'4',reps:isDeload?'4':'3',load:sqm.load,tempo:sqm.tempo,rest:'3:00',notes:sqm.note||'Front squat for peak anterior demand; elbows high throughout'},
                {type:'lift',name:'Snatch Grip Deadlift',cat:'Deadlift Variations',pair:'C',sets:isDeload?'2':'3',reps:isDeload?'3':'3',load:dlm.load,tempo:dlm.tempo,rest:'3:00',notes:dlm.note||'Wide grip peak pull; posterior chain expression'},
                {type:'lift',name:'Nordic Curl',cat:'Hamstring',pair:'D',sets:'3',reps:isDeload?'3':'4',load:'BW',tempo:'5000',rest:'2:00',notes:'Hamstring protection — never skip in sprint-peak week'},
                {type:'lift',name:'GHD Side Bend (fast stick)',cat:'Core Anti-Lateral Flexion',pair:'D',sets:'3',reps:'6ea',load:'BW',tempo:'30X0',rest:':45',notes:'Paired D — lateral trunk stiffness; fast decel at end range; rotational mechanics support'},
              ];
            }()},
          ]},

          { day:'Sat', type:'off', label:'OFF / Active Recovery', blocks:[] },
          { day:'Sun', type:'off', label:'OFF', blocks:[] },
        ]
      };
    }),
  };

  // ════════════════════════════════════════════════════════════════
  // IN-SEASON (unchanged from previous)
  // ════════════════════════════════════════════════════════════════
  var inseason = {
    name: '🎮 In-Season Maintenance — Position Player',
    phase: 'inseason', weeks: 4, progression: 'linear',
    athlete: '(Sandbox)',
    weekData: [1,2,3,4].map(function(wk) {
      return {
        week: wk, isDeload: false, label: 'W'+wk+' In-Season',
        progMod: {sets:1, reps:1, load:1, label:'W'+wk},
        days: [
          { day:'Mon', type:'lift', label:'Strength Maintenance / Power', blocks: [
            { blockType:'lift', label:'Power & Strength Block', exercises: [
              {type:'lift',name:'Power Clean',cat:'Olympic Variations',pair:'A',sets:'3',reps:'3',load:'75%',tempo:'00X0',rest:'2:00',notes:'In-season: maintain neural drive — 3×3; quality over volume'},
              {type:'lift',name:'MB Side Toss',cat:'LB Plyos',pair:'A',sets:'3',reps:'4ea',load:'10 lb',tempo:'00X0',rest:'2:00',notes:'Paired A — maintain rotational power; high intent'},
              {type:'lift',name:'Back Squat',cat:'Squat Variations',pair:'B',sets:'3',reps:'4',load:'75%',tempo:'31X0',rest:'2:00',notes:'Maintain lower body strength — reduced volume, keep intensity'},
              {type:'lift',name:'Snatch Grip Deadlift',cat:'Deadlift Variations',pair:'B',sets:'3',reps:'4',load:'70%',tempo:'31X1',rest:'2:00',notes:'Paired B — posterior chain maintenance; hamstring health priority'},
              {type:'lift',name:'TB Pendlay Row',cat:'UB Horizontal Pull',pair:'C',sets:'3',reps:'5',load:'72%',tempo:'21X0',rest:'1:30',notes:'Lat and posterior chain maintenance'},
              {type:'lift',name:'Barbell Bench Press',cat:'UB Horizontal Push',pair:'C',sets:'3',reps:'5',load:'72%',tempo:'31X1',rest:'1:30',notes:'Paired C — maintain horizontal push strength'},
              {type:'lift',name:'Cable External Rotation',cat:'Shoulder Complex',pair:'D',sets:'3',reps:'15ea',load:'Light',tempo:'31X1',rest:':30',notes:'NON-NEGOTIABLE in-season — posterior cuff after every game and every lift'},
              {type:'lift',name:'Nordic Curl',cat:'Hamstring',pair:'D',sets:'3',reps:'4',load:'BW',tempo:'5000',rest:'2:00',notes:'Paired D — in-season hamstring protection; never skip'},
            ]},
          ]},
          { day:'Tue', type:'lift', label:'Pre-Game Activation', blocks: [
            { blockType:'speed', label:'Activation & Neural Prep', exercises: [
              {type:'speed',name:'Dribbles (Ankle)',cat:'Performance Prep',pair:'A',sets:'1',reps:'2',distance:'10yd',pct:'70%',rest:':30',notes:'Brief elastic activation — not fatiguing'},
              {type:'speed',name:'A-Skip',cat:'Performance Prep',pair:'A',sets:'1',reps:'2',distance:'10yd',pct:'75%',rest:':30',notes:'Reinforce sprint mechanics pre-game'},
              {type:'speed',name:'2pt Start (LSV)',cat:'Performance Prep',pair:'B',sets:'2',reps:'1',distance:'10yd',pct:'85%',rest:'1:30',notes:'Sharp base-stealing simulation — 2 quality reps only'},
              {type:'speed',name:'Shuffle To Sprint',cat:'Performance Prep',pair:'C',sets:'2',reps:'1',distance:'15yd',pct:'85%',rest:'1:30',notes:'Lateral first-step — fielding activation'},
            ]},
            { blockType:'lift', label:'Arm Care & Core', exercises: [
              {type:'lift',name:'Face Pull',cat:'Shoulder Complex',pair:'A',sets:'2',reps:'15',load:'Light',tempo:'31X1',rest:':30',notes:'Pre-game posterior cuff activation — always'},
              {type:'lift',name:'Powell Raise',cat:'Shoulder Complex',pair:'A',sets:'2',reps:'12ea',load:'15%',tempo:'3110',rest:':30',notes:'Paired A — lower trap and posterior cuff arm care protocol'},
              {type:'lift',name:'Dead Bug',cat:'Core Anti-Extension',pair:'B',sets:'2',reps:'6ea',load:'BW',tempo:'3-1-3-1',rest:':30',notes:'Anti-extension pillar activation'},
              {type:'lift',name:'Pallof Press',cat:'Core Anti-Rotation',pair:'B',sets:'2',reps:'6ea',load:'Light',tempo:'15X0',rest:':30',notes:'Paired B — anti-rotation activation; lateral force transfer'},
            ]},
          ]},
          { day:'Wed', type:'off', label:'OFF / Recovery', blocks:[] },
          { day:'Thu', type:'lift', label:'Lower Maintenance', blocks: [
            { blockType:'speed', label:'Speed Maintenance', exercises: [
              {type:'speed',name:'2pt Start (LSV)',cat:'Performance Prep',pair:'A',sets:'3',reps:'1',distance:'10yd',pct:'90%',rest:'2:00',notes:'Maintain acceleration mechanics mid-season'},
              {type:'speed',name:'Fly (variation)',cat:'Max Velocity Running',pair:'B',sets:'2',reps:'1',distance:'20yd',pct:'90%',rest:'3:00',notes:'Max V maintenance — 2 quality reps only; full recovery'},
            ]},
            { blockType:'lift', label:'Lower Body Maintenance', exercises: [
              {type:'lift',name:'Front Squat',cat:'Squat Variations',pair:'A',sets:'3',reps:'4',load:'72%',tempo:'31X0',rest:'2:00',notes:'Maintain quad strength — lower volume'},
              {type:'lift',name:'Broad Jump W/Catch',cat:'LB Plyos',pair:'A',sets:'3',reps:'3',load:'BW',tempo:'00X0',rest:'2:00',notes:'Paired A — maintain horizontal power expression'},
              {type:'lift',name:'Nordic Curl',cat:'Hamstring',pair:'B',sets:'3',reps:'4',load:'BW',tempo:'5000',rest:'2:00',notes:'IN-SEASON NON-NEGOTIABLE — hamstring protection through game schedule'},
              {type:'lift',name:'Copenhagen Plank',cat:'Hip ABD_ADD',pair:'B',sets:'3',reps:'6ea',load:'BW',tempo:'25X0',rest:':45',notes:'Paired B — groin health priority in-season'},
              {type:'lift',name:'Cable External Rotation',cat:'Shoulder Complex',pair:'C',sets:'3',reps:'15ea',load:'Light',tempo:'31X1',rest:':30',notes:'Arm care every session'},
              {type:'lift',name:'Landmine Rotations',cat:'Core Anti-Rotation',pair:'C',sets:'3',reps:'8ea',load:'30%',tempo:'00X0',rest:':30',notes:'Paired C — rotational core maintenance'},
            ]},
          ]},
          { day:'Fri', type:'off', label:'OFF / Pre-Series Prep', blocks:[] },
          { day:'Sat', type:'off', label:'GAME', blocks:[] },
          { day:'Sun', type:'off', label:'GAME', blocks:[] },
        ]
      };
    }),
  };

  // ════════════════════════════════════════════════════════════════
  // DELOAD (unchanged)
  // ════════════════════════════════════════════════════════════════
  var deload = {
    name: '🔃 Deload — Full Recovery Week',
    phase: 'restore', weeks: 1, progression: 'linear',
    athlete: '(Sandbox)',
    weekData: [{
      week: 1, isDeload: true, label: 'Deload Week',
      progMod: {sets:0.7, reps:0.85, load:0.7, label:'Deload'},
      days: [
        { day:'Mon', type:'lift', label:'Light Full Body', blocks: [
          { blockType:'lift', label:'Movement Quality Block', exercises: [
            {type:'lift',name:'Goblet Squat',cat:'Squat Variations',pair:'A',sets:'2',reps:'10',load:'40%',tempo:'31X1',rest:'1:00',notes:'Movement quality — feel the pattern; active recovery'},
            {type:'lift',name:'Bb RDL',cat:'Deadlift Variations',pair:'A',sets:'2',reps:'8',load:'50%',tempo:'31X1',rest:'1:00',notes:'Paired A — keep posterior chain moving; light enough to feel good'},
            {type:'lift',name:'Barbell Bench Press',cat:'UB Horizontal Push',pair:'B',sets:'2',reps:'10',load:'50%',tempo:'31X1',rest:'1:00',notes:'Movement, not stimulus; shoulder health priority'},
            {type:'lift',name:'DB Single Arm Row',cat:'UB Horizontal Pull',pair:'B',sets:'2',reps:'10ea',load:'50%',tempo:'31X0',rest:'1:00',notes:'Paired B — lat and posterior chain flush'},
            {type:'lift',name:'Cable External Rotation',cat:'Shoulder Complex',pair:'C',sets:'2',reps:'15ea',load:'Light',tempo:'31X1',rest:':30',notes:'Arm care — never skip even in deload'},
            {type:'lift',name:'Dead Bug',cat:'Core Anti-Extension',pair:'C',sets:'2',reps:'6ea',load:'BW',tempo:'3-1-3-1',rest:':30',notes:'Paired C — pillar maintenance'},
          ]},
        ]},
        { day:'Tue', type:'lift', label:'Light Speed / Mobility', blocks: [
          { blockType:'speed', label:'Light Speed Work', exercises: [
            {type:'speed',name:'A-Skip',cat:'Performance Prep',pair:'A',sets:'2',reps:'2',distance:'10yd',pct:'65%',rest:':45',notes:'Technique focus — no sprint fatigue'},
            {type:'speed',name:'Tempo Runs',cat:'ESD',pair:'B',sets:'1',reps:'6',distance:'50yd',pct:'60%',rest:'1:00',notes:'Zone 1 — flush lactate, move blood'},
          ]},
          { blockType:'lift', label:'Mobility', exercises: [
            {type:'lift',cat:'Mobility',name:'Hip 90/90 Series',pair:'A',sets:'2',reps:'5ea',load:'BW',tempo:'',rest:':20'},
            {type:'lift',cat:'Mobility',name:'World\'s Greatest Stretch',pair:'A',sets:'2',reps:'5ea',load:'BW',tempo:'3-1-3-0',rest:':20'},
            {type:'lift',cat:'Mobility',name:'Jefferson Curls',pair:'A',sets:'2',reps:'5',load:'20%',tempo:'4-2-2-0',rest:':30'},
          ]},
        ]},
        { day:'Wed', type:'off', label:'OFF / Walk / Swim', blocks:[] },
        { day:'Thu', type:'lift', label:'Light Full Body', blocks: [
          { blockType:'lift', label:'Movement Quality Block', exercises: [
            {type:'lift',name:'Front Squat',cat:'Squat Variations',pair:'A',sets:'2',reps:'8',load:'45%',tempo:'31X1',rest:'1:00',notes:'Feel the pattern; elbows high, upright'},
            {type:'lift',name:'Trap Bar Counter Movement Jump',cat:'Olympic Variations',pair:'A',sets:'2',reps:'3',load:'BW',tempo:'00X0',rest:'1:00',notes:'Paired A — light reactive; keep nervous system engaged'},
            {type:'lift',name:'TB Pendlay Row',cat:'UB Horizontal Pull',pair:'B',sets:'2',reps:'10',load:'50%',tempo:'21X0',rest:'1:00',notes:'Posterior chain flush; feel the lat'},
            {type:'lift',name:'Push Press',cat:'UB Vertical Push',pair:'B',sets:'2',reps:'6',load:'50%',tempo:'10X0',rest:'1:00',notes:'Paired B — maintain movement pattern'},
            {type:'lift',name:'Nordic Curl',cat:'Hamstring',pair:'C',sets:'2',reps:'3',load:'BW',tempo:'5000',rest:'2:00',notes:'Reduced reps — maintain tissue; no accumulation'},
            {type:'lift',name:'Copenhagen Plank',cat:'Hip ABD_ADD',pair:'C',sets:'2',reps:'5ea',load:'BW',tempo:'25X0',rest:':30',notes:'Paired C — adductor maintenance'},
          ]},
        ]},
        { day:'Fri', type:'lift', label:'Mobility / Light ESD', blocks: [
          { blockType:'lift', label:'Full Mobility Session', exercises: [
            {type:'lift',cat:'Mobility',name:'Hip 90/90 Series',pair:'A',sets:'3',reps:'5ea',load:'BW',tempo:'',rest:':20'},
            {type:'lift',cat:'Mobility',name:'World\'s Greatest Stretch',pair:'A',sets:'3',reps:'5ea',load:'BW',tempo:'3-1-3-0',rest:':20'},
            {type:'lift',cat:'Mobility',name:'Half Kneeling Hip Flexor',pair:'B',sets:'2',reps:'30s',load:'',tempo:'',rest:':15'},
            {type:'lift',cat:'Mobility',name:'T-Spine Wall Walks',pair:'B',sets:'2',reps:'8',load:'',tempo:'2-1-2-0',rest:':20'},
            {type:'lift',cat:'Mobility',name:'Supine Hamstring P/R',pair:'C',sets:'2',reps:'30s',load:'BW',tempo:'',rest:':15'},
            {type:'lift',cat:'Mobility',name:'Jefferson Curls',pair:'C',sets:'2',reps:'5',load:'20%',tempo:'4-2-2-0',rest:':30'},
          ]},
          { blockType:'speed', label:'Light ESD', exercises: [
            {type:'speed',name:'Tempo Runs',cat:'ESD',pair:'A',sets:'1',reps:'6',distance:'50yd',pct:'60%',rest:'1:00',notes:'Zone 1 only — feel good, move well'},
          ]},
        ]},
        { day:'Sat', type:'off', label:'OFF', blocks:[] },
        { day:'Sun', type:'off', label:'OFF', blocks:[] },
      ]
    }],
  };

  return [intensification, realization, inseason, deload].map(function (t) {
    return { name: t.name, athlete: t.athlete,
             pbState: { athlete: t.athlete, phase: t.phase, weeks: t.weeks, progression: t.progression, activeWeek: 0, weekData: t.weekData } };
  });
}


function renderPBDrafts() {
  var el = document.getElementById('pb-drafts-list');
  if (!el) return;

  // Templates you can load (the 📦 archived 2024–25 programs are view-only, in My Programs)
  var templates = (typeof SAVED_PROGRAMS !== 'undefined' ? SAVED_PROGRAMS : []).filter(function(pr){ return pr && pr.isTemplate && pr.pbState && !pr.archived; });

  var draftsHtml = !pbDrafts.length
    ? '<div style="font-size:11px;color:var(--text3);padding:6px 0;">No drafts yet — build a program and click Save as Draft</div>'
    : pbDrafts.map(function(d) {
        var date = new Date(d.updated).toLocaleDateString('en-US',{month:'short',day:'numeric'});
        var athleteColor = d.athlete==='(Sandbox)' ? '#a78bfa' : 'var(--blue)';
        return '<div style="padding:8px;border-radius:6px;border:1px solid var(--border);margin-bottom:6px;background:rgba(255,255,255,0.02);">'
          + '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:6px;margin-bottom:6px;">'
          +   '<div style="min-width:0;">'
          +     '<div style="font-size:11px;font-weight:700;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">'+d.name+'</div>'
          +     '<div style="font-size:9px;color:'+athleteColor+';">'+d.athlete+' · '+d.phase+' · '+d.weeks+'wk · '+date+'</div>'
          +   '</div>'
          + '</div>'
          + '<div style="display:flex;gap:4px;flex-wrap:wrap;">'
          +   '<button onclick="pbLoadDraft('+d.id+')" style="padding:4px 8px;background:rgba(99,102,241,0.15);border:1px solid rgba(99,102,241,0.4);border-radius:4px;color:#818cf8;font-size:10px;font-weight:600;cursor:pointer;">✏ Load & Edit</button>'
          +   '<button onclick="pbDuplicateDraft('+d.id+')" style="padding:4px 8px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.1);border-radius:4px;color:var(--text3);font-size:10px;cursor:pointer;">⧉ Copy</button>'
          +   '<button onclick="pbPromoteToProgram('+d.id+')" style="padding:4px 8px;background:rgba(34,197,94,0.1);border:1px solid rgba(34,197,94,0.3);border-radius:4px;color:var(--green);font-size:10px;cursor:pointer;">💾 Save to Programs</button>'
          +   '<button onclick="pbDeleteDraft('+d.id+')" style="padding:4px 8px;background:none;border:none;color:var(--text3);font-size:10px;cursor:pointer;">✕</button>'
          + '</div>'
          + '</div>';
      }).join('');

  var byCategory = {};
  templates.forEach(function(t) {
    var cat = t.category || 'General / Uncategorized';
    if (!byCategory[cat]) byCategory[cat] = [];
    byCategory[cat].push(t);
  });

  var templatesHtml = !templates.length ? '' :
    '<div style="font-size:9px;color:var(--text3);text-transform:uppercase;letter-spacing:.5px;margin:10px 0 6px;">⭐ Templates</div>'
    + Object.keys(byCategory).sort().map(function(cat) {
        return '<div style="font-size:9px;font-weight:700;color:#60a5fa;margin:8px 0 4px;">'+cat+'</div>'
          + byCategory[cat].map(function(t) {
              return '<div style="padding:8px;border-radius:6px;border:1px solid rgba(96,165,250,0.25);margin-bottom:6px;background:rgba(96,165,250,0.04);">'
                + '<div style="font-size:11px;font-weight:700;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-bottom:2px;">'+t.name+'</div>'
                + '<div style="font-size:9px;color:#60a5fa;margin-bottom:6px;">'+(t.notes||'')+'</div>'
                + '<button onclick="loadProgToBuilderTemplate(\''+t.id+'\')" style="padding:4px 8px;background:rgba(96,165,250,0.15);border:1px solid rgba(96,165,250,0.4);border-radius:4px;color:#60a5fa;font-size:10px;font-weight:600;cursor:pointer;">✏ Use This Template</button>'
                + '</div>';
            }).join('');
      }).join('');

  // Drafts and programs saved to My Programs (📝 Save draft / 📤 Send) — newest first
  var saved = (typeof SAVED_PROGRAMS !== 'undefined' ? SAVED_PROGRAMS : []).filter(function (p) {
    return p && !p.isTemplate && !p.isAssigned && p.pbState && p.pbState.weekData && p.pbState.weekData.length;
  }).sort(function (a, b) { return String(b.modified || b.created || '').localeCompare(String(a.modified || a.created || '')); }).slice(0, 40);
  var savedHtml = !saved.length ? '' :
    '<div style="font-size:9px;color:var(--text3);text-transform:uppercase;letter-spacing:.5px;margin:2px 0 6px;">📝 My Programs</div>'
    + saved.map(function (p) {
        var when = new Date(p.modified || p.created).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        var sent = (p.pushes || []).length;
        return '<div style="padding:8px;border-radius:6px;border:1px solid var(--border);margin-bottom:6px;background:rgba(255,255,255,0.02);">'
          + '<div style="font-size:11px;font-weight:700;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + escHtml(p.name) + '</div>'
          + '<div style="font-size:9px;color:' + (p.athlete === '(Sandbox)' ? '#a78bfa' : 'var(--blue)') + ';margin-bottom:6px;">' + escHtml(p.athlete || '') + ' · ' + p.pbState.weekData.length + 'wk · ' + when + (sent ? ' · <span style="color:var(--green);">📤 sent</span>' : ' · draft') + '</div>'
          + '<button onclick="pbLoadFromProgram(' + JSON.stringify(String(p.id)).replace(/"/g, '&quot;') + ')" style="padding:4px 8px;background:rgba(99,102,241,0.15);border:1px solid rgba(99,102,241,0.4);border-radius:4px;color:#818cf8;font-size:10px;font-weight:600;cursor:pointer;">✏ Load & Edit</button>'
          + '</div>';
      }).join('');
  if (pbDrafts.length || !saved.length) savedHtml += '<div style="font-size:9px;color:var(--text3);text-transform:uppercase;letter-spacing:.5px;margin:10px 0 6px;">Older drafts</div>';
  el.innerHTML = savedHtml + (pbDrafts.length || !saved.length ? draftsHtml : '') + templatesHtml;
}

// Load a template (SAVED_PROGRAMS entry with isTemplate:true) into the
// builder for the CURRENTLY selected athlete/sandbox mode — unlike loading
// a draft or a regular saved program, this never carries over an athlete
// assignment, since the whole point of a template is reusing it for anyone.
function loadProgToBuilderTemplate(id) {
  var prog = (SAVED_PROGRAMS||[]).find(function(p){ return String(p.id) === String(id); });
  if (!prog || !prog.pbState || !prog.pbState.weekData || !prog.pbState.weekData.length) {
    showStatus('⚠️ This template has no usable data');
    return;
  }
  var keepAthlete = (pbMode==='sandbox') ? '(Sandbox)' : ((document.getElementById('pb-athlete')||{}).value || currentPlayer);
  PB_STATE = JSON.parse(JSON.stringify(prog.pbState));
  PB_STATE.athlete = keepAthlete; // template content, but for whoever is currently selected
  if (PB_STATE.activeWeek >= PB_STATE.weekData.length) PB_STATE.activeWeek = 0;
  PB_LOADED_PROGRAM_ID = null; // this is a fresh copy, not the template itself being edited
  delete PB_STATE._savedProgId;

  var phaseEl = document.getElementById('pb-phase'); if (phaseEl) phaseEl.value = PB_STATE.phase || 'accumulation';
  var weeksEl = document.getElementById('pb-weeks'); if (weeksEl) weeksEl.value = PB_STATE.weeks || 4;
  var progEl  = document.getElementById('pb-progression'); if (progEl) progEl.value = PB_STATE.progression || 'linear';
  var nameEl  = document.getElementById('pb-program-name'); if (nameEl) nameEl.value = prog.name + ' — ' + keepAthlete;

  pbRenderWeekTabs();
  pbRenderDayGrid();
  if (typeof pbRenderWeekTargets === 'function') pbRenderWeekTargets();
  pbCollapseSetup();
  showStatus('✅ "'+prog.name+'" loaded from template for ' + keepAthlete);
}

var _pbInited = false;
function pbInit() {
  if (typeof loadPBDrafts === 'function') loadPBDrafts();
  if (typeof loadPBPresets === 'function') loadPBPresets();
  renderPBDrafts();
  if (_pbInited) return; // only run setup once
  _pbInited = true;
  // Populate athlete dropdown
  var sel = document.getElementById('pb-athlete');
  if (sel && sel.options.length === 0) {
    Object.keys(PLAYERS)
      .forEach(function(n) {
        var o = document.createElement('option');
        o.value = n; o.textContent = n;
        if (n === currentPlayer) o.selected = true;
        sel.appendChild(o);
      });
  }
  // Picking a different athlete retargets the program in progress
  if (sel) sel.addEventListener('change', pbAthleteChanged);
  // Default to sandbox mode
  pbSetMode('sandbox');
  pbPhaseChange();
}

// Keep PB_STATE.athlete in step with the Athlete dropdown. Before this, the
// athlete was only read when the program was built, so switching the dropdown
// afterwards (e.g. Nico → Michael Busch) still saved it to the first athlete.
function pbAthleteChanged() {
  if (pbMode === 'sandbox') return;
  var sel = document.getElementById('pb-athlete'); if (!sel) return;
  if (typeof PE_LIVE !== 'undefined' && PE_LIVE) {
    if (sel.value !== PE_LIVE.athlete) { sel.value = PE_LIVE.athlete; showStatus('✏️ Live-editing ' + PE_LIVE.athlete + '\'s program — close it first to build for someone else'); }
    return;
  }
  var prev = PB_STATE.athlete, next = sel.value;
  if (!next || next === prev) return;
  PB_STATE.athlete = next;
  // If this program was already saved for another athlete, saving now makes a
  // new program for the new athlete instead of moving the old one.
  var forked = false;
  if (PB_STATE._savedProgId) {
    var sp = SAVED_PROGRAMS.find(function(p){ return String(p.id) === String(PB_STATE._savedProgId); });
    if (sp && sp.athlete && sp.athlete !== '(Sandbox)' && sp.athlete !== next) { delete PB_STATE._savedProgId; PB_LOADED_PROGRAM_ID = null; forked = true; }
  }
  var nameEl = document.getElementById('pb-program-name');
  if (nameEl && prev && nameEl.value.indexOf(prev) >= 0) nameEl.value = nameEl.value.split(prev).join(next);
  if (PB_STATE.weekData && PB_STATE.weekData.length) pbCollapseSetup();
  showStatus('👤 Program now for ' + next + (forked ? ' — saving creates a new program; ' + prev + '\'s stays as is' : ''));
  Hooks.emit('pb:athlete', next);
}

function pbPhaseChange() {
  var phase = (document.getElementById('pb-phase')||{}).value || 'accumulation';
  var desc  = document.getElementById('pb-phase-desc');
  if (desc) {
    var def = PHASE_DEFAULTS[phase];
    desc.textContent = (def && def.description) || '';
  }
  // Show/hide custom panel
  var customPanel = document.getElementById('pb-custom-panel');
  var weeksRow = document.querySelector('#pb-weeks')?.closest('div')?.parentElement;
  if (customPanel) {
    customPanel.style.display = phase === 'custom' ? 'block' : 'none';
    if (phase === 'custom') {
      pbCustomDayTemplate();
    }
  }
}

// Day structure per phase
// ══════════════════════════════════════════════════════════════════════════════
// CUSTOM PROGRAM SETUP
// ══════════════════════════════════════════════════════════════════════════════

var CUSTOM_DAY_TYPES = {
  lift:  { label:'Lift',   color:'#818cf8', bg:'rgba(99,102,241,0.15)'  },
  speed: { label:'Speed',  color:'#f59e0b', bg:'rgba(245,158,11,0.15)'  },
  esd:   { label:'ESD',    color:'#22c55e', bg:'rgba(34,197,94,0.15)'   },
  off:   { label:'OFF',    color:'#4b5563', bg:'rgba(75,85,99,0.12)'    },
  game:  { label:'Game',   color:'#06b6d4', bg:'rgba(6,182,212,0.12)'   },
  cond:  { label:'Conditioning', color:'#a78bfa', bg:'rgba(167,139,250,0.15)' },
};

var CUSTOM_DAY_TEMPLATES = {
  offseason:  [{day:'Mon',type:'lift'},{day:'Tue',type:'speed'},{day:'Wed',type:'esd'},  {day:'Thu',type:'lift'},{day:'Fri',type:'speed'},{day:'Sat',type:'esd'},{day:'Sun',type:'off'}],
  inseason2:  [{day:'Mon',type:'lift'},{day:'Tue',type:'off'}, {day:'Wed',type:'lift'},  {day:'Thu',type:'off'},{day:'Fri',type:'off'}, {day:'Sat',type:'off'},{day:'Sun',type:'off'}],
  inseason3:  [{day:'Mon',type:'lift'},{day:'Tue',type:'off'}, {day:'Wed',type:'lift'},  {day:'Thu',type:'off'},{day:'Fri',type:'lift'},{day:'Sat',type:'off'},{day:'Sun',type:'off'}],
  speedfocus: [{day:'Mon',type:'lift'},{day:'Tue',type:'speed'},{day:'Wed',type:'speed'},{day:'Thu',type:'lift'},{day:'Fri',type:'speed'},{day:'Sat',type:'speed'},{day:'Sun',type:'off'}],
  liftfocus:  [{day:'Mon',type:'lift'},{day:'Tue',type:'speed'},{day:'Wed',type:'lift'}, {day:'Thu',type:'lift'},{day:'Fri',type:'speed'},{day:'Sat',type:'lift'},{day:'Sun',type:'off'}],
  blank:      [{day:'Mon',type:'off'},{day:'Tue',type:'off'},{day:'Wed',type:'off'},{day:'Thu',type:'off'},{day:'Fri',type:'off'},{day:'Sat',type:'off'},{day:'Sun',type:'off'}],
};

// Current custom day state
var pbCustomDays = JSON.parse(JSON.stringify(CUSTOM_DAY_TEMPLATES.offseason));

function pbCustomDayTemplate() {
  var tmpl = (document.getElementById('pb-day-template')||{}).value || 'offseason';
  pbCustomDays = JSON.parse(JSON.stringify(CUSTOM_DAY_TEMPLATES[tmpl] || CUSTOM_DAY_TEMPLATES.offseason));
  renderPBCustomDays();
}

function renderPBCustomDays() {
  var el = document.getElementById('pb-custom-days');
  if (!el) return;
  el.innerHTML = pbCustomDays.map(function(d, i) {
    var dt = CUSTOM_DAY_TYPES[d.type] || CUSTOM_DAY_TYPES.off;
    // Build type selector buttons
    var btns = Object.entries(CUSTOM_DAY_TYPES).map(function(kv) {
      var k=kv[0], v=kv[1];
      var active = d.type===k;
      return '<button onclick="pbSetCustomDay('+i+',\''+k+'\')" style="padding:2px 6px;border-radius:4px;border:1px solid '+(active?v.color:'rgba(255,255,255,0.1)')+';background:'+(active?v.bg:'transparent')+';color:'+(active?v.color:'var(--text3)')+';font-size:9px;cursor:pointer;font-weight:'+(active?'700':'400')+';">'+v.label+'</button>';
    }).join('');
    return '<div style="display:flex;align-items:center;gap:6px;">'
      +'<div style="width:36px;font-size:10px;font-weight:600;color:var(--text3);flex-shrink:0;">'+d.day+'</div>'
      +'<div style="display:flex;gap:3px;flex-wrap:wrap;">'+btns+'</div>'
      +'</div>';
  }).join('');
}

function pbSetCustomDay(idx, type) {
  pbCustomDays[idx].type = type;
  renderPBCustomDays();
}

function pbGetCustomDays() {
  var defaultLabels = { lift:'Lift Day', speed:'Speed Day', esd:'ESD Day', off:'OFF', game:'Game', cond:'Conditioning' };
  return pbCustomDays.map(function(d) {
    return { day:d.day, type:d.type, label:defaultLabels[d.type]||d.type };
  });
}

function pbGetCustomDeload(weeks) {
  var val = (document.getElementById('pb-deload-week')||{}).value || 'last';
  if (val==='none') return -1;
  if (val==='last') return weeks;
  return parseInt(val) || weeks;
}

function pbGetCustomDeloadFactor() {
  var val = parseInt((document.getElementById('pb-deload-factor')||{}).value || 60);
  return val / 100;
}

function pbGetDays(phase) {
  var isInseason = phase === 'inseason' || phase === 'restore';
  if (isInseason) return [
    {day:'Mon',type:'lift', label:'Lift Day 1'},
    {day:'Tue',type:'off',  label:'OFF / Game'},
    {day:'Wed',type:'lift', label:'Lift Day 2'},
    {day:'Thu',type:'off',  label:'OFF / Game'},
    {day:'Fri',type:'lift', label:'Lift Day 3'},
    {day:'Sat',type:'off',  label:'OFF / Game'},
    {day:'Sun',type:'off',  label:'OFF'},
  ];
  return [
    {day:'Mon',type:'lift',  label:'UB Lift'},
    {day:'Tue',type:'speed', label:'Speed / Acc'},
    {day:'Wed',type:'esd',   label:'Movement / ESD'},
    {day:'Thu',type:'lift',  label:'LB Lift'},
    {day:'Fri',type:'speed', label:'Speed / Vel'},
    {day:'Sat',type:'esd',   label:'Movement / ESD'},
    {day:'Sun',type:'off',   label:'OFF'},
  ];
}

function pbGetProgression(model, weekNum, totalWeeks, isDeload) {
  if (isDeload) return { sets:0.6, reps:1.0, load:0.7, label:'Deload 🔄' };
  var p = (weekNum-1) / Math.max(totalWeeks-2, 1);
  if (model === 'linear') {
    return { sets:1.0 + p*0.25, reps:1.0 - p*0.1, load:1.0 + p*0.08, label:'W'+weekNum+' Linear' };
  } else if (model === 'wave') {
    var waves = [{sets:1.0,reps:1.0,load:1.0},{sets:0.85,reps:0.9,load:1.05},
                 {sets:1.1,reps:1.0,load:1.08},{sets:0.9,reps:0.95,load:1.1},
                 {sets:1.15,reps:1.0,load:1.12},{sets:0.95,reps:0.9,load:1.05}];
    var w = waves[(weekNum-1) % waves.length];
    return { sets:w.sets, reps:w.reps, load:w.load, label:'W'+weekNum+' Wave' };
  } else if (model === 'dup') {
    var foci = [{sets:0.8,reps:0.7,load:1.1,lbl:'Power'},
                {sets:0.9,reps:0.9,load:1.0,lbl:'Str'},
                {sets:1.1,reps:1.1,load:0.85,lbl:'Vol'},
                {sets:0.85,reps:0.8,load:1.05,lbl:'Power'},
                {sets:0.95,reps:0.9,load:1.05,lbl:'Str'},
                {sets:1.1,reps:1.1,load:0.88,lbl:'Vol'}];
    var f = foci[(weekNum-1) % foci.length];
    return { sets:f.sets, reps:f.reps, load:f.load, label:'W'+weekNum+' '+f.lbl };
  } else { // block
    return { sets:0.85 + p*0.2, reps:1.0 - p*0.05, load:0.9 + p*0.15, label:'W'+weekNum+' Block' };
  }
}

function pbBuild() {
  var phase   = (document.getElementById('pb-phase')||{}).value || 'accumulation';
  var weeks   = parseInt((document.getElementById('pb-weeks')||{}).value||4);
  var prog    = (document.getElementById('pb-progression')||{}).value || 'linear';
  var athlete = pbMode==='sandbox' ? '(Sandbox)' : ((document.getElementById('pb-athlete')||{}).value || currentPlayer);
  var deloadWk = phase === 'custom' ? pbGetCustomDeload(weeks) : (weeks === 4 ? 3 : 4);

  PB_STATE = { athlete, phase, weeks, progression:prog, activeWeek:0, weekData:[] };
  PB_LOADED_PROGRAM_ID = null; // starting fresh — no longer editing a previously-loaded program

  var days = phase === 'custom' ? pbGetCustomDays() : pbGetDays(phase);

  for (var w=1; w<=weeks; w++) {
    var isDeload = (w === deloadWk);
    var pmod = pbGetProgression(prog, w, weeks, isDeload);
    PB_STATE.weekData.push({
      week: w, isDeload: isDeload, label: pmod.label,
      progMod: pmod,
      days: days.map(function(d) {
        return { day:d.day, type:d.type, label:d.label, blocks:[] };
      })
    });
  }

  // In-Season (2-day) lifts Mon + Wed: the In-Season day plan has a Friday lift,
  // which becomes the off / game day here
  var phaseSel = document.getElementById('pb-phase'), phaseOpt = phaseSel && phaseSel.options[phaseSel.selectedIndex];
  var twoDay = !!(phaseOpt && phaseOpt.value === 'inseason' && /2-day/i.test(phaseOpt.text));
  if (twoDay) {
    PB_STATE.weekData.forEach(function (wk) {
      wk.days.forEach(function (d) { if (d.day === 'Fri' && d.type === 'lift' && !d.blocks.length) { d.type = 'off'; d.label = 'OFF / Game'; } });
    });
    PB_STATE.inseasonDays = 2;
  }

  pbRenderWeekTabs();
  pbRenderDayGrid();
  pbRenderWeekTargets();
  pbCollapseSetup();
  if (twoDay) showStatus('🔨 In-Season 2-day: Mon + Wed lift days');
  Hooks.emit('pb:loaded', 'build');
}

// ── Setup collapse/expand — Step 1 shrinks to a one-line summary once a
// program exists, so the week/day editor (the actual work) becomes the
// clear focus instead of competing with a full setup form for attention.
function pbCollapseSetup() {
  var full = document.getElementById('pb-setup-full');
  var summary = document.getElementById('pb-setup-summary');
  var summaryText = document.getElementById('pb-setup-summary-text');
  if (!full || !summary || !PB_STATE.weekData.length) return;
  var athleteLabel = PB_STATE.athlete === '(Sandbox)' ? '🧪 Sandbox' : '👤 ' + PB_STATE.athlete;
  if (summaryText) summaryText.innerHTML = '<b>' + athleteLabel + '</b> · ' + PB_STATE.phase + ' · ' + PB_STATE.weeks + ' weeks · ' + PB_STATE.progression;
  full.style.display = 'none';
  summary.style.display = 'block';
}

function pbExpandSetup() {
  var full = document.getElementById('pb-setup-full');
  var summary = document.getElementById('pb-setup-summary');
  if (!full || !summary) return;
  summary.style.display = 'none';
  full.style.display = 'block';
}

function pbToggleDraftsList() {
  var list = document.getElementById('pb-drafts-list');
  var btn = document.getElementById('pb-drafts-toggle');
  if (!list) return;
  var open = list.style.display !== 'none';
  list.style.display = open ? 'none' : 'block';
  if (btn) btn.textContent = open ? '📂 My Drafts / Templates ▾' : '📂 My Drafts / Templates ▴';
}

function pbRenderWeekTabs() {
  var r = pbRenderWeekTabsCore();
  Hooks.emit('pb:weekTabs');
  return r;
}
function pbRenderWeekTabsCore() {
  var tabs = document.getElementById('pb-week-tabs');
  if (!tabs) return;
  tabs.innerHTML = PB_STATE.weekData.map(function(wk,i) {
    var active = i === PB_STATE.activeWeek;
    var deload = wk.isDeload;
    return '<button onclick="pbSelectWeek('+i+')" style="padding:5px 12px;background:'+(active?(deload?'#94a3b8':'#a78bfa'):'transparent')+';'
      +'border:1px solid '+(deload?'#94a3b8':'rgba(167,139,250,0.4)')+';border-radius:6px;'
      +'color:'+(active?'#fff':(deload?'#94a3b8':'#a78bfa'))+';font-size:11px;font-weight:600;cursor:pointer;">'
      +'Week '+wk.week+(deload?' 🔄':'')+'</button>';
  }).join('');
}

function pbSelectWeek(idx) {
  PB_STATE.activeWeek = idx;
  pbRenderWeekTabs();
  pbRenderDayGrid();
  // If a specific day's detailed exercise editor is currently open, follow
  // it into the newly selected week (same day-of-week) — otherwise switching
  // weeks silently left the editor showing the OLD week's data, since this
  // function only ever refreshed the small overview cards, never the actual
  // exercise table someone's looking at.
  if (PB_ACTIVE_DAY) {
    var newDay = PB_STATE.weekData[idx] && PB_STATE.weekData[idx].days[PB_ACTIVE_DAY.dayIdx];
    if (newDay) pbOpenDay(idx, PB_ACTIVE_DAY.dayIdx);
  }
}

const PB_DAY_COLORS = {lift:'#6366f1',speed:'#f59e0b',esd:'#22c55e',off:'#334155'};

// ── Auto-save the in-progress program, separate from manual "Save Draft" ──
// Debounced so rapid edits (e.g. typing) don't hammer localStorage — writes
// ~1.2s after the last change. Hooked into pbRenderDayGrid() below since
// nearly every edit path already calls it to refresh the screen, so this
// covers field edits, exercise swaps, moves, duplicates, removals, and
// week/block changes without needing to touch each one individually.
var PB_LOADED_PROGRAM_ID = null; // set by loadProgToBuilder — which My Programs entry (if any) is currently open for editing, so auto-save can write changes back into it directly

var PB_AUTOSAVE_KEY = 'cubs_sc_pb_autosave_v1';
var _pbAutoSaveTimer = null;
function pbAutoSaveDebounced() {
  if (!PB_STATE.weekData || !PB_STATE.weekData.length) return;
  clearTimeout(_pbAutoSaveTimer);
  _pbAutoSaveTimer = setTimeout(function() {
    try {
      localStorage.setItem(PB_AUTOSAVE_KEY, JSON.stringify({ savedAt: new Date().toISOString(), state: PB_STATE }));
      // If this session started from an existing My Programs entry, save
      // the changes back into that specific program too — otherwise edits
      // (sync, field changes, anything) only ever lived in a generic
      // recovery slot with no connection to the program you actually opened,
      // so they'd quietly vanish from My Programs on the next reload.
      if (PB_LOADED_PROGRAM_ID && typeof athletePrograms !== 'undefined') {
        var owner = (PB_STATE.athlete && PB_STATE.athlete !== '(Sandbox)') ? PB_STATE.athlete : currentPlayer;
        var list = athletePrograms[owner] || [];
        var prog = list.find(function(p){ return p.id === PB_LOADED_PROGRAM_ID; });
        if (prog) {
          prog.pbState = JSON.parse(JSON.stringify(PB_STATE));
          if (typeof persistAthletePrograms === 'function') persistAthletePrograms();
        }
      }
      var ind = document.getElementById('pb-autosave-indicator');
      if (ind) {
        ind.textContent = '✓ Auto-saved ' + new Date().toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'}) + (PB_LOADED_PROGRAM_ID ? ' (to this program)' : '');
        ind.style.opacity = '1';
        clearTimeout(ind._fadeTimer);
        ind._fadeTimer = setTimeout(function(){ ind.style.opacity = '0.5'; }, 2500);
      }
    } catch(e) { console.warn('[pbAutoSaveDebounced] failed:', e); }
  }, 1200);
}

// Offer to restore an auto-saved session that's newer than what's currently
// loaded — call this when Program Builder first opens.
function pbCheckAutoSaveRestore() {
  try {
    var raw = localStorage.getItem(PB_AUTOSAVE_KEY);
    if (!raw) return;
    var saved = JSON.parse(raw);
    if (!saved || !saved.state || !saved.state.weekData || !saved.state.weekData.length) return;
    // Only prompt if there's no program currently loaded, so we never
    // silently clobber something the coach is already actively working on.
    if (PB_STATE.weekData && PB_STATE.weekData.length) return;
    var when = new Date(saved.savedAt).toLocaleString([], {month:'short', day:'numeric', hour:'2-digit', minute:'2-digit'});
    if (confirm('Found an auto-saved session from ' + when + ' (' + saved.state.athlete + ', ' + saved.state.phase + ') that was never saved as a draft. Restore it?')) {
      PB_STATE = saved.state;
      pbRenderDayGrid();
      if (typeof pbRenderWeekTargets === 'function') pbRenderWeekTargets();
      showStatus('✅ Restored auto-saved session from ' + when);
    }
  } catch(e) { console.warn('[pbCheckAutoSaveRestore] failed:', e); }
}

// Public entry: the core draws the day cards; features listen on pb:beforeDayGrid /
// pb:dayGrid (see js/app/00-hooks.js). They run on every call, even when there's
// nothing to draw, so they can reset their own state.
function pbRenderDayGrid(skipSave) {
  Hooks.emit('pb:beforeDayGrid');
  var r = pbRenderDayGridCore(skipSave);
  Hooks.emit('pb:dayGrid', skipSave);
  return r;
}
function pbRenderDayGridCore(skipSave) {
  var grid = document.getElementById('pb-day-grid');
  if (!grid || !PB_STATE.weekData.length) return;
  var wk = PB_STATE.weekData[PB_STATE.activeWeek];
  if (!wk) return;

  if (!skipSave) pbAutoSaveDebounced();
  if (typeof pbRenderChecks === 'function') pbRenderChecks();

  grid.innerHTML = wk.days.map(function(d,di) {
    var col = PB_DAY_COLORS[d.type] || '#334155';
    var isOff = d.type === 'off';
    var exCount = d.blocks.reduce(function(s,b){ return s+(b.exercises||[]).length; }, 0);
    var isOpen = PB_ACTIVE_DAY && PB_ACTIVE_DAY.weekIdx === PB_STATE.activeWeek && PB_ACTIVE_DAY.dayIdx === di;
    return '<div onclick="pbOpenDay('+PB_STATE.activeWeek+','+di+')" title="'+(isOff?'Off day — click to program it anyway':'Edit '+escHtml(d.label))+'" '
      +'style="border:'+(isOpen?'2px solid '+col:'1px solid '+col+(isOff?'33':'66'))+';border-radius:8px;padding:'+(isOpen?'7px 8px':'8px 9px')+';min-height:64px;'
      +'cursor:pointer;background:'+col+(isOpen?'2a':isOff?'08':'12')+';'+(isOff?'opacity:.6;':'')+'">'
      +'<div style="font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:1px;color:'+col+';margin-bottom:3px;">'+d.day+'</div>'
      +'<div style="font-size:11px;color:var(--text);font-weight:600;line-height:1.25;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;">'+escHtml(d.label)+'</div>'
      +(exCount ? '<div style="font-size:9px;color:'+col+';margin-top:4px;">'+exCount+' ex</div>' : (!isOff ? '<div style="font-size:9px;color:var(--text3);margin-top:4px;">+ add</div>' : ''))
      +'</div>';
  }).join('');
}

// ── REAL weekly Volume / Intensity / Density — from actual exercise content
// you've typed in, not the theoretical phase-template projection above.
//   Volume    = total sets across the whole week
//   Intensity = average %1RM across lift-type exercises that have a numeric load%
//   Density   = sets per minute of total session time (work rate)
function pbCalcWeeklyProgression() {
  if (!PB_STATE.weekData.length) return [];
  return PB_STATE.weekData.map(function(wk) {
    var totalSets = 0, totalTUT = 0, totalRestSec = 0, allLoadSamples = [];
    (wk.days||[]).forEach(function(day) {
      var d = pbCalcSessionTime(day);
      totalSets += d.totalSets;
      totalTUT += d.totalTUT;
      totalRestSec += d.totalRestSec;
      allLoadSamples = allLoadSamples.concat(d.loadSamples);
    });
    var totalMinutes = (totalTUT + totalRestSec) / 60;
    return {
      week: wk.week,
      isDeload: wk.isDeload,
      volume: totalSets,
      intensity: allLoadSamples.length ? parseFloat((allLoadSamples.reduce(function(s,v){return s+v;},0)/allLoadSamples.length).toFixed(1)) : null,
      density: totalMinutes > 0.1 ? parseFloat((totalSets/totalMinutes).toFixed(2)) : null,
    };
  });
}

function pbRenderWeeklyProgressionChart() {
  var ctx = document.getElementById('pbWeeklyProgressionChart');
  if (!ctx) return;
  if (ctx._chart) { ctx._chart.destroy(); ctx._chart = null; }

  var data = pbCalcWeeklyProgression();
  if (!data.length) return;

  var labels = data.map(function(w){ return 'W'+w.week + (w.isDeload?' 🔄':''); });

  function normalize(arr) {
    var valid = arr.filter(function(v){ return v != null && v > 0; });
    var max = valid.length ? Math.max.apply(null, valid) : 1;
    return arr.map(function(v){ return v != null ? parseFloat(((v/max)*100).toFixed(1)) : null; });
  }

  var volumeRaw = data.map(function(w){ return w.volume; });
  var intensityRaw = data.map(function(w){ return w.intensity; });
  var densityRaw = data.map(function(w){ return w.density; });

  var datasets = [
    { label:'Volume (sets)', data: normalize(volumeRaw), _raw: volumeRaw, _unit:'sets', borderColor:'#6366f1', backgroundColor:'#6366f11A', pointRadius:4, pointHoverRadius:7, borderWidth:2, tension:0.3, spanGaps:true },
    { label:'Intensity (avg %1RM)', data: normalize(intensityRaw), _raw: intensityRaw, _unit:'%1RM', borderColor:'#22c55e', backgroundColor:'#22c55e1A', pointRadius:4, pointHoverRadius:7, borderWidth:2, tension:0.3, spanGaps:true },
    { label:'Density (sets/min)', data: normalize(densityRaw), _raw: densityRaw, _unit:'sets/min', borderColor:'#f59e0b', backgroundColor:'#f59e0b1A', pointRadius:4, pointHoverRadius:7, borderWidth:2, tension:0.3, spanGaps:true },
  ];

  ctx._chart = new Chart(ctx, {
    type: 'line',
    data: { labels: labels, datasets: datasets },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: {
        legend: { labels: { color:'#94a3b8', font:{size:9}, boxWidth:8 } },
        tooltip: { callbacks: { label: function(item) {
          var ds = item.dataset;
          var raw = ds._raw[item.dataIndex];
          return ds.label + ': ' + (raw != null ? raw : '—') + ' ' + ds._unit + ' (' + item.formattedValue + '% of peak)';
        } } }
      },
      scales: {
        x: { ticks:{color:'#94a3b8',font:{size:9}}, grid:{color:'rgba(255,255,255,0.05)'} },
        y: { min:0, max:105, ticks:{color:'#94a3b8',font:{size:9},callback:function(v){return v+'%';}}, grid:{color:'rgba(255,255,255,0.05)'}, title:{display:true,text:'% of program peak',color:'#94a3b8',font:{size:9}} }
      }
    }
  });
}

function pbRenderWeekTargets() {
  var el = document.getElementById('pb-week-targets');
  if (!el || !PB_STATE.weekData.length) return;
  var def = PHASE_DEFAULTS[PB_STATE.phase] || PHASE_DEFAULTS.inseason;
  el.innerHTML = '<div style="display:grid;grid-template-columns:auto 1fr 1fr 1fr;gap:4px 8px;align-items:center;">'
    +'<div style="font-size:9px;color:var(--text3);font-weight:600;">WEEK</div>'
    +'<div style="font-size:9px;color:#6366f1;font-weight:600;">SETS</div>'
    +'<div style="font-size:9px;color:#f59e0b;font-weight:600;">REPS</div>'
    +'<div style="font-size:9px;color:#22c55e;font-weight:600;">LOAD%</div>'
    + PB_STATE.weekData.map(function(wk) {
      var m = wk.progMod;
      var baseSets = def.sets ? def.sets[0] : 3;
      var baseReps = def.repsLo || 8;
      var baseLoad = def.loadStart || 70;
      var sets = Math.round(baseSets * m.sets);
      var reps = Math.round(baseReps * m.reps);
      var load = Math.round(baseLoad * m.load);
      var sc = wk.isDeload ? '#94a3b8' : '#fff';
      return '<div style="font-size:10px;color:'+sc+';">W'+wk.week+(wk.isDeload?' 🔄':'')+'</div>'
        +'<div style="font-size:10px;color:#6366f1;">'+sets+'</div>'
        +'<div style="font-size:10px;color:#f59e0b;">'+reps+'</div>'
        +'<div style="font-size:10px;color:#22c55e;">'+load+'%</div>';
    }).join('')
    +'</div>';

  if (typeof pbRenderWeeklyProgressionChart === 'function') pbRenderWeeklyProgressionChart();
}

// ── SESSION EDITOR ────────────────────────────────────────────────────────────
var PB_ACTIVE_DAY = null; // {weekIdx, dayIdx}

