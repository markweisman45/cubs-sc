// js/app/21-rtp-workload.js — part 21 of 21 of the dashboard core, split out of index.html
// Load order matters: index.html loads js/app/01 … 21 in order, where the inline script used to be.
// ══════════════════════════════════════════════════════════════
// RETURN TO PERFORMANCE (RTP) SYSTEM
// ══════════════════════════════════════════════════════════════

var RTP_KEY = 'cubs_sc_rtp_v1';
var RTP_DATA = {}; // { athleteName: [ protocol, ... ] }
var RTP_ACTIVE_PROTOCOL = null;
var RTP_ACTIVE_ATHLETE = null;

// ── Injury-specific protocol library ────────────────────────
var RTP_INJURY_PROTOCOLS = {

  'Hamstring Strain (Grade I)': {
    structure: 'Biceps femoris / semimembranosus — distal musculotendinous junction',
    mechanism: 'Sprinting', severity: 'Grade I — Mild',
    phases: [
      { name:'Phase 1 — Acute', days:3, color:'#f87171',
        workload:{ run:[0,0.2], throw:[0,1.0], swing:[0,1.0], lift:[0,0.5] },
        criteria:['Pain at rest ≤ 1/10','No pain on passive SL raise','No significant bruising or swelling'],
        exercises:['Hip 90/90 Series','Supine Hamstring P/R','Prone Y Raise','Dead Bug','Sled March (light)'] },
      { name:'Phase 2 — Restore ROM & Tissue Tolerance', days:7, color:'#fb923c',
        workload:{ run:[0,0.3], throw:[0,1.0], swing:[0,1.0], lift:[0.3,0.6] },
        criteria:['Full pain-free passive ROM','SL bridge pain-free','Isometric hamstring ≥ 70% contralateral'],
        exercises:['Nordic Curl (eccentric only 3s)','SL Bridge','Reverse Nordic','Hamstring Curl (prone machine)','Jefferson Curls'] },
      { name:'Phase 3 — Strength Re-establishment', days:10, color:'#fcd34d',
        workload:{ run:[0.3,0.6], throw:[0,1.0], swing:[0,1.0], lift:[0.6,0.9] },
        criteria:['Nordic Curl ≥ 80% contralateral','SL RDL pain-free to full ROM','Jogging pain-free at 60%'],
        exercises:['Nordic Curl','SL BB RDL','Hamstring Curl (prone machine)','GHR','Copenhagen Plank'] },
      { name:'Phase 4 — Speed Re-introduction', days:7, color:'#4ade80',
        workload:{ run:[0.5,0.8], throw:[0,1.0], swing:[0,1.0], lift:[0.8,1.0] },
        criteria:['A-Skip and B-Skip pain-free','Running at 75% pain-free','No apprehension at speed'],
        exercises:['Dribbles (Ankle)','A-Skip','B-Skip','Wickets (75%)','Nordic Curl','SL RDL'] },
      { name:'Phase 5 — Return to Full Speed', days:5, color:'#60a5fa',
        workload:{ run:[0.8,1.1], throw:[0,1.0], swing:[0,1.0], lift:[0.9,1.1] },
        criteria:['Sprint velocity ≥ 95% baseline','Fly runs pain-free','Cleared by physician'],
        exercises:['Full speed work protocol','Nordic Curl','Full lift program'] },
    ]
  },

  'Hamstring Strain (Grade II)': {
    structure: 'Biceps femoris — proximal musculotendinous junction',
    mechanism: 'Sprinting', severity: 'Grade II — Moderate',
    phases: [
      { name:'Phase 1 — Acute / Protection', days:5, color:'#f87171',
        workload:{ run:[0,0], throw:[0,1.0], swing:[0,0.8], lift:[0,0.4] },
        criteria:['Pain at rest ≤ 2/10','Walking pain-free','Physician cleared for loading'],
        exercises:['Isometric hamstring (submaximal)','Hip 90/90 Series','Dead Bug','Pallof Press','Upper body only lift'] },
      { name:'Phase 2 — Tissue Remodeling', days:10, color:'#fb923c',
        workload:{ run:[0,0.2], throw:[0,1.0], swing:[0,0.9], lift:[0.3,0.6] },
        criteria:['SL bridge pain-free','Prone hamstring curl pain-free','Isometric ≥ 60% contralateral'],
        exercises:['Nordic Curl (eccentric only)','SL Bridge','Prone Hamstring Curl','Jefferson Curls','Reverse Hyper'] },
      { name:'Phase 3 — Strength Re-establishment', days:14, color:'#fcd34d',
        workload:{ run:[0.2,0.5], throw:[0,1.0], swing:[0,1.0], lift:[0.6,0.9] },
        criteria:['Nordic Curl ≥ 75% contralateral','SL RDL full ROM pain-free','Jogging at 60% pain-free'],
        exercises:['Nordic Curl','GHR','SL BB RDL','Hamstring Curl (prone machine)','Copenhagen Plank'] },
      { name:'Phase 4 — Progressive Speed', days:10, color:'#4ade80',
        workload:{ run:[0.4,0.7], throw:[0,1.0], swing:[0,1.0], lift:[0.8,1.0] },
        criteria:['Running 75% pain-free 3 sessions','A/B-Skip pain-free','No apprehension'],
        exercises:['Dribbles (Ankle)','A-Skip','B-Skip','Power Skips- Height','Wickets (75%)'] },
      { name:'Phase 5 — Sport-Specific Speed', days:7, color:'#a78bfa',
        workload:{ run:[0.7,1.0], throw:[0,1.0], swing:[0,1.0], lift:[0.9,1.1] },
        criteria:['Sprint velocity ≥ 90% baseline','Base running cleared','Physician clearance'],
        exercises:['Full sprint protocol','Sprint-Cut-Decel','Nordic Curl','Full program'] },
      { name:'Phase 6 — Return to Competition', days:5, color:'#c4b5fd',
        workload:{ run:[0.9,1.2], throw:[0,1.0], swing:[0,1.0], lift:[0.9,1.2] },
        criteria:['Game speed achieved','No hesitation or guarding','Medical staff clearance'],
        exercises:['Full program + game prep'] },
    ]
  },

  'UCL Sprain (Non-surgical)': {
    structure: 'Ulnar collateral ligament — medial elbow',
    mechanism: 'Throwing', severity: 'Grade II — Moderate',
    phases: [
      { name:'Phase 1 — Acute / Rest', days:14, color:'#f87171',
        workload:{ run:[0,1.0], throw:[0,0], swing:[0,0.5], lift:[0,0.6] },
        criteria:['Pain at rest ≤ 1/10','No valgus stress pain','Physician cleared for light activity'],
        exercises:['Full lower body program','No throwing','Tee work if pain-free','Cable External Rotation (light)','Face Pull'] },
      { name:'Phase 2 — Restore Strength', days:21, color:'#fb923c',
        workload:{ run:[0,1.0], throw:[0,0], swing:[0,0.8], lift:[0.4,0.8] },
        criteria:['Full elbow ROM','Grip strength ≥ 85% contralateral','Wrist flexion/extension pain-free'],
        exercises:['Wrist flexion/extension','Pronation/supination','Grip work','Full lower body program','Light toss (flat ground) if physician clears'] },
      { name:'Phase 3 — Interval Throwing Phase 1', days:21, color:'#fcd34d',
        workload:{ run:[0,1.0], throw:[0.2,0.5], swing:[0,0.9], lift:[0.6,1.0] },
        criteria:['45-ft throws pain-free','60-ft throws pain-free','No medial elbow pain post-session'],
        exercises:['Interval throwing 45–90 ft','Band External Rotation','Powell Raise','Face Pull','Full program'] },
      { name:'Phase 4 — Interval Throwing Phase 2', days:21, color:'#4ade80',
        workload:{ run:[0,1.0], throw:[0.5,0.8], swing:[0,1.0], lift:[0.8,1.0] },
        criteria:['120-ft throws pain-free','Velocity ≥ 80% baseline','Post-throw soreness ≤ 2/10'],
        exercises:['Interval throwing 90–120 ft','Weighted ball program (physician guided)','Full lift'] },
      { name:'Phase 5 — Live BP / Bullpen', days:14, color:'#60a5fa',
        workload:{ run:[0,1.0], throw:[0.8,1.1], swing:[0,1.0], lift:[0.8,1.0] },
        criteria:['Full velocity pain-free','Live BP/bullpen cleared','No instability symptoms'],
        exercises:['Full throwing program','Full lift','Game prep'] },
      { name:'Phase 6 — Return to Competition', days:7, color:'#a78bfa',
        workload:{ run:[0,1.0], throw:[0.9,1.2], swing:[0,1.0], lift:[0.9,1.2] },
        criteria:['Physician clearance','Game velocity achieved','Player confidence ≥ 8/10'],
        exercises:['Full competition readiness'] },
    ]
  },

  'Oblique Strain': {
    structure: 'Internal / external oblique — throwing side',
    mechanism: 'Swinging', severity: 'Grade II — Moderate',
    phases: [
      { name:'Phase 1 — Acute / Protection', days:7, color:'#f87171',
        workload:{ run:[0,0.5], throw:[0,0], swing:[0,0], lift:[0,0.4] },
        criteria:['Pain with cough/sneeze ≤ 2/10','Side bend pain-free','Physician cleared'],
        exercises:['Walking','Upper body (bilateral only)','No rotation','Dead Bug (modified)'] },
      { name:'Phase 2 — Restore Rotation Tolerance', days:10, color:'#fb923c',
        workload:{ run:[0,0.7], throw:[0,0], swing:[0,0.3], lift:[0.3,0.6] },
        criteria:['Full pain-free rotation ROM','Pallof press pain-free','Jogging pain-free'],
        exercises:['Pallof Press','Dead Bug','Side Plank (modified)','Half Kneeling Cable Chop'] },
      { name:'Phase 3 — Progressive Rotation Load', days:10, color:'#fcd34d',
        workload:{ run:[0.5,0.8], throw:[0,0.3], swing:[0.3,0.6], lift:[0.6,0.9] },
        criteria:['Tee work pain-free','Landmine rotation pain-free','Running 75% pain-free'],
        exercises:['Landmine Rotations','MB Side Toss (light)','Tee work','Full lower body'] },
      { name:'Phase 4 — Sport-Specific Loading', days:10, color:'#4ade80',
        workload:{ run:[0.8,1.1], throw:[0,0.6], swing:[0.6,0.9], lift:[0.8,1.0] },
        criteria:['Front toss pain-free','MB side toss at full effort pain-free','Sprint pain-free'],
        exercises:['MB Side Toss (full)','Front toss','Full sprint protocol','Full lift'] },
      { name:'Phase 5 — Return to Competition', days:5, color:'#60a5fa',
        workload:{ run:[0.9,1.2], throw:[0,1.0], swing:[0.9,1.2], lift:[0.9,1.2] },
        criteria:['Live BP pain-free','Full swing effort pain-free','Physician clearance'],
        exercises:['Full competition readiness'] },
    ]
  },

  'Knee — Patellar Tendinopathy': {
    structure: 'Patellar tendon — mid-substance',
    mechanism: 'Overuse', severity: 'Grade II — Moderate',
    phases: [
      { name:'Phase 1 — Load Reduction', days:7, color:'#f87171',
        workload:{ run:[0,0.4], throw:[0,1.0], swing:[0,1.0], lift:[0.2,0.5] },
        criteria:['Pain after activity ≤ 3/10','Morning stiffness improving','Isometric holds pain ≤ 3/10'],
        exercises:['Isometric leg press hold (70°)','Spanish squat isometric','Bike (low resistance)','Upper body full'] },
      { name:'Phase 2 — Isotonic Loading', days:14, color:'#fb923c',
        workload:{ run:[0,0.5], throw:[0,1.0], swing:[0,1.0], lift:[0.4,0.7] },
        criteria:['VISA-P ≥ 60','Single leg press pain ≤ 2/10','Daily pain ≤ 2/10'],
        exercises:['Slow SL leg press (3s ecc)','Step down (slow)','Goblet Squat','Nordic Curl','Full UB'] },
      { name:'Phase 3 — Heavy Slow Resistance', days:14, color:'#fcd34d',
        workload:{ run:[0.3,0.6], throw:[0,1.0], swing:[0,1.0], lift:[0.6,0.9] },
        criteria:['SL squat pain-free','Running 50% pain-free','VISA-P ≥ 70'],
        exercises:['SL Leg Press','Petersen Step-Up','RFE Split Squat (slow)','Nordic Curl','Jogging protocol'] },
      { name:'Phase 4 — Plyometric Integration', days:14, color:'#4ade80',
        workload:{ run:[0.5,0.8], throw:[0,1.0], swing:[0,1.0], lift:[0.8,1.0] },
        criteria:['SL hop test ≥ 85% contralateral','Running 75% pain-free','CMJ LSI ≥ 85%'],
        exercises:['Pogo Jumps','Broad Jump','Box Jump (low)','Full sprint progression','Full program'] },
      { name:'Phase 5 — Return to Full Load', days:10, color:'#60a5fa',
        workload:{ run:[0.8,1.2], throw:[0,1.0], swing:[0,1.0], lift:[0.9,1.2] },
        criteria:['Full sprint pain-free','VISA-P ≥ 80','Physician clearance'],
        exercises:['Full program + game prep'] },
    ]
  },

  'Ankle Sprain (Lateral)': {
    structure: 'ATFL / CFL — lateral ankle complex',
    mechanism: 'Non-contact deceleration', severity: 'Grade II — Moderate',
    phases: [
      { name:'Phase 1 — Acute / PRICE', days:5, color:'#f87171',
        workload:{ run:[0,0], throw:[0,1.0], swing:[0,0.8], lift:[0,0.4] },
        criteria:['Swelling reducing','Weight bearing pain-free','ROM improving'],
        exercises:['Ankle pumps','Alphabet ankle circles','Seated calf raises','Upper body full','Pool walking if available'] },
      { name:'Phase 2 — Restore ROM & Strength', days:7, color:'#fb923c',
        workload:{ run:[0,0.2], throw:[0,1.0], swing:[0,0.9], lift:[0.3,0.6] },
        criteria:['Full ROM','SL balance 30s eyes closed','Calf raise pain-free'],
        exercises:['SL Calf Raise (slant board)','Ant Tib Wall Raises','Band Hip Abduction','Lower body lift (modified)'] },
      { name:'Phase 3 — Proprioception & Strength', days:7, color:'#fcd34d',
        workload:{ run:[0.3,0.6], throw:[0,1.0], swing:[0,1.0], lift:[0.6,0.9] },
        criteria:['SL hop test pain-free','Lateral shuffle pain-free','Jogging pain-free'],
        exercises:['SL Lateral Hop','SL Medial Hop','Lateral Shuffle','Carioca','Full lift program'] },
      { name:'Phase 4 — Speed & Agility', days:5, color:'#4ade80',
        workload:{ run:[0.7,1.0], throw:[0,1.0], swing:[0,1.0], lift:[0.8,1.0] },
        criteria:['Sprint pain-free','COD drills pain-free','Physician clearance'],
        exercises:['Full sprint protocol','8 Vector Cuts','Sprint-Cut-Decel','Full program'] },
      { name:'Phase 5 — Return to Competition', days:3, color:'#60a5fa',
        workload:{ run:[0.9,1.2], throw:[0,1.0], swing:[0,1.0], lift:[0.9,1.2] },
        criteria:['Full game speed','Braced or taped cleared','Medical clearance'],
        exercises:['Full competition readiness'] },
    ]
  },

  'Hip Flexor Strain': {
    structure: 'Iliopsoas / rectus femoris',
    mechanism: 'Sprinting', severity: 'Grade I — Mild',
    phases: [
      { name:'Phase 1 — Acute', days:4, color:'#f87171',
        workload:{ run:[0,0.2], throw:[0,1.0], swing:[0,0.9], lift:[0,0.4] },
        criteria:['Pain with resisted hip flexion ≤ 2/10','Walking pain-free'],
        exercises:['Isometric hip flexor','Dead Bug','SL Bridge','Upper body full'] },
      { name:'Phase 2 — Restore Strength', days:7, color:'#fb923c',
        workload:{ run:[0.2,0.5], throw:[0,1.0], swing:[0,1.0], lift:[0.4,0.7] },
        criteria:['Resisted hip flexion pain-free','HK hip flexor stretch pain-free','Jogging pain-free'],
        exercises:['Half Kneeling Hip Flexor','SL March','Hanging Crunch','Nordic Curl','Lower body program'] },
      { name:'Phase 3 — Progressive Speed', days:7, color:'#4ade80',
        workload:{ run:[0.5,0.9], throw:[0,1.0], swing:[0,1.0], lift:[0.7,1.0] },
        criteria:['Sprint at 85% pain-free','A-Skip pain-free','Full sprint pain-free'],
        exercises:['A-Skip','Power Skips','2pt Start','Sprint protocol','Full program'] },
    ]
  },

  'Low Back — Lumbar Strain': {
    structure: 'Lumbar paraspinals / QL',
    mechanism: 'Swinging', severity: 'Grade I — Mild',
    phases: [
      { name:'Phase 1 — Acute', days:5, color:'#f87171',
        workload:{ run:[0,0.4], throw:[0,0.8], swing:[0,0], lift:[0,0.3] },
        criteria:['Pain at rest ≤ 2/10','Walking pain-free','Flexion/extension improving'],
        exercises:['Dead Bug','Bird Dog','Hip 90/90 Series','Walking','No rotation'] },
      { name:'Phase 2 — Stability & Mobility', days:10, color:'#fb923c',
        workload:{ run:[0.3,0.6], throw:[0,0.9], swing:[0,0.4], lift:[0.3,0.6] },
        criteria:['Full ROM pain-free','Pallof press pain-free','No radicular symptoms'],
        exercises:['Dead Bug','Pallof Press','Jefferson Curls (light)','Goblet Squat','Nordic Curl'] },
      { name:'Phase 3 — Progressive Loading', days:10, color:'#fcd34d',
        workload:{ run:[0.6,0.9], throw:[0,1.0], swing:[0.4,0.7], lift:[0.6,0.9] },
        criteria:['Tee work pain-free','Deadlift pattern pain-free','Jogging pain-free'],
        exercises:['Bb RDL','Landmine Rotations','MB Side Toss (light)','Full lower body'] },
      { name:'Phase 4 — Return to Full Activity', days:7, color:'#4ade80',
        workload:{ run:[0.8,1.1], throw:[0,1.0], swing:[0.7,1.0], lift:[0.8,1.0] },
        criteria:['Full swing effort pain-free','Full speed pain-free','Physician clearance'],
        exercises:['Full program + game prep'] },
    ]
  },

};

var RTP_PHASE_TEMPLATES = [
  { name:'Phase 1 — Acute / Protection',       days:5,  color:'#f87171',
    workload:{ run:[0,0.3], throw:[0,0], swing:[0,0.2], lift:[0,0.4] },
    criteria:['Pain at rest ≤ 2/10','Full ROM restored','No significant swelling'] },
  { name:'Phase 2 — Subacute / Restore',        days:7,  color:'#fb923c',
    workload:{ run:[0.3,0.6], throw:[0,0.3], swing:[0.2,0.5], lift:[0.4,0.7] },
    criteria:['Pain-free ROM','SL balance within 10% contralateral','Cleared by physician for loading'] },
  { name:'Phase 3 — Strength Re-establishment', days:14, color:'#fcd34d',
    workload:{ run:[0.5,0.8], throw:[0.2,0.5], swing:[0.4,0.7], lift:[0.7,1.0] },
    criteria:['SL RDL ≥ 80% contralateral','CMJ LSI ≥ 85%','No pain under load'] },
  { name:'Phase 4 — Sport-Specific Loading',    days:10, color:'#4ade80',
    workload:{ run:[0.7,1.0], throw:[0.5,0.8], swing:[0.7,1.0], lift:[0.9,1.1] },
    criteria:['Sprint velocity ≥ 90% baseline','Throwing velocity ≥ 85% baseline','CMJ LSI ≥ 90%'] },
  { name:'Phase 5 — Return to Practice',        days:7,  color:'#60a5fa',
    workload:{ run:[0.9,1.2], throw:[0.8,1.1], swing:[0.9,1.1], lift:[0.9,1.2] },
    criteria:['Full practice participation','No pain or compensation','Cleared by physician'] },
  { name:'Phase 6 — Return to Competition',     days:5,  color:'#a78bfa',
    workload:{ run:[0.9,1.3], throw:[0.9,1.2], swing:[0.9,1.2], lift:[0.9,1.2] },
    criteria:['Game speed/intensity achieved','Medical staff clearance','Player confidence ≥ 8/10'] },
];

var RTP_STREAMS = ['run','throw','swing','lift'];
var RTP_STREAM_LABELS = { run:'Running', throw:'Throwing', swing:'Swings', lift:'Lifting' };
var RTP_STREAM_UNITS  = { run:'yards',   throw:'throws',   swing:'swings', lift:'lbs' };
var RTP_STREAM_ICONS  = { run:'🏃',      throw:'⚾',        swing:'🏏',     lift:'🏋️' };

function rtpLoad() {
  try { var s = localStorage.getItem(RTP_KEY); if (s) RTP_DATA = JSON.parse(s); } catch(e) {}
}
function rtpSave() {
  try { localStorage.setItem(RTP_KEY, JSON.stringify(RTP_DATA)); } catch(e) {}
}

function rtpInit() {
  rtpLoad();
  // Populate athlete dropdown
  var sel = document.getElementById('rtp-athlete-sel');
  if (!sel) return;
  sel.innerHTML = '<option value="">— Select Athlete —</option>';
  Object.keys(PLAYERS).forEach(function(name) {
    var opt = document.createElement('option');
    opt.value = name; opt.textContent = name + ' (' + PLAYERS[name].pos + ')';
    sel.appendChild(opt);
  });
  rtpRenderLists();
}

function rtpSelectAthlete(name) {
  RTP_ACTIVE_ATHLETE = name;
  RTP_ACTIVE_PROTOCOL = null;
  rtpRenderLists();
  if (!name) return;
  var protocols = (RTP_DATA[name] || []).filter(function(p){ return p.status === 'active'; });
  if (protocols.length) {
    rtpOpenProtocol(name, protocols[0].id);
  } else {
    document.getElementById('rtp-detail').innerHTML =
      '<div style="text-align:center;padding:60px 20px;color:var(--text3);">'
      + '<div style="font-size:36px;margin-bottom:12px;">🩺</div>'
      + '<div style="font-size:14px;color:var(--text2);">No active protocols for '+name+'</div>'
      + '<div style="font-size:11px;margin-top:12px;">'
      + '<button onclick="rtpNewProtocol()" style="padding:8px 18px;background:rgba(239,68,68,0.15);border:1px solid rgba(239,68,68,0.4);border-radius:6px;color:#f87171;font-size:12px;font-weight:700;cursor:pointer;">＋ Create Protocol</button>'
      + '</div></div>';
  }
}

function rtpRenderLists() {
  var activeEl   = document.getElementById('rtp-protocol-list');
  var clearedEl  = document.getElementById('rtp-cleared-list');
  if (!activeEl) return;

  var allProtocols = [];
  Object.keys(RTP_DATA).forEach(function(athlete) {
    (RTP_DATA[athlete]||[]).forEach(function(p) {
      allProtocols.push({ athlete:athlete, protocol:p });
    });
  });

  // Filter if athlete selected
  if (RTP_ACTIVE_ATHLETE) {
    allProtocols = allProtocols.filter(function(x){ return x.athlete === RTP_ACTIVE_ATHLETE; });
  }

  function renderCard(x) {
    var p = x.protocol, athlete = x.athlete;
    var phase = p.phases[p.currentPhase] || p.phases[0];
    var daysIn = Math.floor((Date.now() - new Date(p.created).getTime()) / 86400000);
    var isActive = RTP_ACTIVE_PROTOCOL && RTP_ACTIVE_PROTOCOL.id === p.id;
    return '<div onclick="rtpOpenProtocol(\''+jsq(athlete)+'\',\''+p.id+'\')" style="'
      + 'background:' + (isActive ? 'rgba(248,113,113,0.1)' : 'var(--bg3)') + ';'
      + 'border:1px solid ' + (isActive ? 'rgba(248,113,113,0.4)' : 'var(--border)') + ';'
      + 'border-radius:8px;padding:10px 12px;cursor:pointer;transition:all .15s;">'
      + '<div style="font-size:12px;font-weight:700;color:#fff;margin-bottom:2px;">'+athlete+'</div>'
      + '<div style="font-size:11px;color:#f87171;margin-bottom:4px;">'+p.injury+'</div>'
      + '<div style="display:flex;justify-content:space-between;align-items:center;">'
      + '<div style="font-size:10px;color:var(--text3);">Phase '+(p.currentPhase+1)+'/'+p.phases.length+' · Day '+daysIn+'</div>'
      + '<div style="font-size:9px;padding:2px 6px;border-radius:4px;background:rgba(248,113,113,0.15);color:#f87171;">'+p.status.toUpperCase()+'</div>'
      + '</div>'
      + '<div style="margin-top:6px;height:3px;background:rgba(255,255,255,0.08);border-radius:2px;">'
      + '<div style="height:100%;border-radius:2px;background:#f87171;width:'+Math.round((p.currentPhase/p.phases.length)*100)+'%"></div>'
      + '</div>'
      + '</div>';
  }

  var active  = allProtocols.filter(function(x){ return x.protocol.status === 'active'; });
  var cleared = allProtocols.filter(function(x){ return x.protocol.status !== 'active'; });

  activeEl.innerHTML  = active.length  ? active.map(renderCard).join('')  : '<div style="font-size:11px;color:var(--text3);padding:8px;">No active protocols</div>';
  clearedEl.innerHTML = cleared.length ? cleared.map(renderCard).join('') : '<div style="font-size:11px;color:var(--text3);padding:8px;">None</div>';
}

function rtpNewProtocol() {
  if (!RTP_ACTIVE_ATHLETE) { showStatus('Select an athlete first'); return; }

  var injuryOptions = Object.keys(RTP_INJURY_PROTOCOLS).map(function(k) {
    return '<option value="'+k+'">'+k+'</option>';
  }).join('');

  var modal = document.createElement('div');
  modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.85);z-index:9999;display:flex;align-items:center;justify-content:center;overflow-y:auto;';
  modal.innerHTML = '<div style="background:#1a1f2e;border:1px solid rgba(255,255,255,0.1);border-radius:12px;padding:24px;width:480px;max-width:95vw;margin:20px auto;">'
    + '<div style="font-size:16px;font-weight:700;color:#fff;margin-bottom:4px;">🩺 New RTP Protocol — '+RTP_ACTIVE_ATHLETE+'</div>'
    + '<div style="font-size:11px;color:var(--text3);margin-bottom:16px;">Select an injury template or build custom</div>'

    + '<div style="margin-bottom:14px;">'
    + '<label style="font-size:10px;color:var(--text3);text-transform:uppercase;letter-spacing:.5px;display:block;margin-bottom:5px;">Injury Template</label>'
    + '<select id="rtp-template-sel" onchange="rtpFillTemplate(this.value)" style="width:100%;background:var(--bg3);border:1px solid var(--border2);border-radius:6px;padding:8px 10px;color:var(--text);font-size:13px;">'
    + '<option value="">— Custom (no template) —</option>'
    + injuryOptions
    + '</select></div>'

    + '<div style="background:rgba(255,255,255,0.03);border-radius:8px;padding:12px;margin-bottom:14px;" id="rtp-template-preview" style="display:none;"></div>'

    + '<div style="display:flex;flex-direction:column;gap:10px;">'
    + '<div><label style="font-size:10px;color:var(--text3);text-transform:uppercase;letter-spacing:.5px;display:block;margin-bottom:4px;">Injury / Diagnosis</label>'
    + '<input id="rtp-new-injury" placeholder="e.g. Left hamstring strain Grade II" style="width:100%;background:var(--bg3);border:1px solid var(--border2);border-radius:6px;padding:8px 10px;color:var(--text);font-size:13px;"></div>'
    + '<div><label style="font-size:10px;color:var(--text3);text-transform:uppercase;letter-spacing:.5px;display:block;margin-bottom:4px;">Structure Involved</label>'
    + '<input id="rtp-new-structure" placeholder="e.g. Biceps femoris, proximal MTJ" style="width:100%;background:var(--bg3);border:1px solid var(--border2);border-radius:6px;padding:8px 10px;color:var(--text);font-size:13px;"></div>'
    + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">'
    + '<div><label style="font-size:10px;color:var(--text3);text-transform:uppercase;letter-spacing:.5px;display:block;margin-bottom:4px;">Mechanism</label>'
    + '<select id="rtp-new-mechanism" style="width:100%;background:var(--bg3);border:1px solid var(--border2);border-radius:6px;padding:8px 10px;color:var(--text);font-size:12px;">'
    + '<option>Sprinting</option><option>Throwing</option><option>Swinging</option><option>Contact</option><option>Overuse</option><option>Non-contact deceleration</option><option>Other</option>'
    + '</select></div>'
    + '<div><label style="font-size:10px;color:var(--text3);text-transform:uppercase;letter-spacing:.5px;display:block;margin-bottom:4px;">Severity</label>'
    + '<select id="rtp-new-severity" style="width:100%;background:var(--bg3);border:1px solid var(--border2);border-radius:6px;padding:8px 10px;color:var(--text);font-size:12px;">'
    + '<option>Grade I — Mild</option><option>Grade II — Moderate</option><option>Grade III — Severe</option><option>Post-surgical</option>'
    + '</select></div></div>'
    + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">'
    + '<div><label style="font-size:10px;color:var(--text3);text-transform:uppercase;letter-spacing:.5px;display:block;margin-bottom:4px;">Date of Injury</label>'
    + '<input id="rtp-new-date" type="date" value="'+localISODate()+'" style="width:100%;background:var(--bg3);border:1px solid var(--border2);border-radius:6px;padding:8px 10px;color:var(--text);font-size:13px;"></div>'
    + '<div><label style="font-size:10px;color:var(--text3);text-transform:uppercase;letter-spacing:.5px;display:block;margin-bottom:4px;">Total Weeks (blank = template default)</label>'
    + '<input id="rtp-new-weeks" type="number" min="1" max="52" placeholder="auto" style="width:100%;background:var(--bg3);border:1px solid var(--border2);border-radius:6px;padding:8px 10px;color:var(--text);font-size:13px;"></div>'
    + '</div>'
    + '<div><label style="font-size:10px;color:var(--text3);text-transform:uppercase;letter-spacing:.5px;display:block;margin-bottom:4px;">Notes (physician, PT, restrictions)</label>'
    + '<textarea id="rtp-new-notes" rows="2" style="width:100%;background:var(--bg3);border:1px solid var(--border2);border-radius:6px;padding:8px 10px;color:var(--text);font-size:12px;resize:none;"></textarea></div>'
    + '</div>'
    + '<div style="display:flex;gap:8px;margin-top:16px;justify-content:flex-end;">'
    + '<button onclick="this.closest(\'div[style*=fixed]\').remove()" style="padding:8px 16px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);border-radius:6px;color:#94a3b8;font-size:12px;cursor:pointer;">Cancel</button>'
    + '<button onclick="rtpCreateProtocol(this)" style="padding:8px 20px;background:#f87171;border:none;border-radius:6px;color:#fff;font-size:12px;font-weight:700;cursor:pointer;">Create Protocol</button>'
    + '</div></div>';
  document.body.appendChild(modal);
  modal.addEventListener('click', function(e){ if(e.target===modal) modal.remove(); });
}

function rtpFillTemplate(key) {
  var preview = document.getElementById('rtp-template-preview');
  if (!key || !RTP_INJURY_PROTOCOLS[key]) {
    if (preview) preview.innerHTML = '';
    return;
  }
  var tmpl = RTP_INJURY_PROTOCOLS[key];
  // Fill fields
  document.getElementById('rtp-new-injury').value    = key;
  document.getElementById('rtp-new-structure').value = tmpl.structure || '';
  document.getElementById('rtp-new-mechanism').value = tmpl.mechanism || 'Sprinting';
  document.getElementById('rtp-new-severity').value  = tmpl.severity  || 'Grade II — Moderate';

  // Preview phases
  if (preview) {
    preview.innerHTML = '<div style="font-size:10px;font-weight:700;color:var(--text2);margin-bottom:8px;">'+tmpl.phases.length+'-phase protocol preview:</div>'
      + tmpl.phases.map(function(ph, i) {
          return '<div style="display:flex;align-items:center;gap:8px;padding:4px 0;border-bottom:1px solid rgba(255,255,255,0.04);">'
            + '<div style="width:8px;height:8px;border-radius:50%;background:'+ph.color+';flex-shrink:0;"></div>'
            + '<div style="font-size:11px;color:var(--text);flex:1;">'+ph.name+'</div>'
            + '<div style="font-size:10px;color:var(--text3);">~'+ph.days+' days</div>'
            + '</div>';
        }).join('');
    preview.style.display = '';
  }
}

function rtpCreateProtocol(btn) {
  var templateKey = document.getElementById('rtp-template-sel').value;
  var injury    = document.getElementById('rtp-new-injury').value.trim();
  var structure = document.getElementById('rtp-new-structure').value.trim();
  var mechanism = document.getElementById('rtp-new-mechanism').value;
  var severity  = document.getElementById('rtp-new-severity').value;
  var date      = document.getElementById('rtp-new-date').value;
  var notes     = document.getElementById('rtp-new-notes').value.trim();

  if (!injury) { showStatus('Enter injury/diagnosis'); return; }

  // Use injury-specific template phases if selected, else generic
  var phaseDefs = templateKey && RTP_INJURY_PROTOCOLS[templateKey]
    ? RTP_INJURY_PROTOCOLS[templateKey].phases
    : RTP_PHASE_TEMPLATES;

  // Scale phase durations to the requested total weeks
  var reqWeeks = parseInt((document.getElementById('rtp-new-weeks')||{}).value) || 0;
  if (reqWeeks > 0) {
    var tmplTotal = phaseDefs.reduce(function(s,t){ return s + (t.days||7); }, 0);
    var scale = (reqWeeks * 7) / tmplTotal;
    phaseDefs = phaseDefs.map(function(t) {
      var copy = JSON.parse(JSON.stringify(t));
      copy.days = Math.max(1, Math.round((t.days||7) * scale));
      return copy;
    });
  }

  var protocol = {
    id:           Date.now().toString(),
    athlete:      RTP_ACTIVE_ATHLETE,
    injury:       injury,
    structure:    structure,
    mechanism:    mechanism,
    severity:     severity,
    injuryDate:   date,
    notes:        notes,
    templateKey:  templateKey || null,
    created:      new Date().toISOString(),
    status:       'active',
    currentPhase: 0,
    phases: phaseDefs.map(function(t, i) {
      return {
        index:       i,
        name:        t.name,
        color:       t.color,
        days:        t.days,
        workload:    JSON.parse(JSON.stringify(t.workload)),
        criteria:    (t.criteria||[]).map(function(c){ return { text:c, met:false, metAt:null, notes:'' }; }),
        exercises:   t.exercises || [],
        status:      i === 0 ? 'active' : 'locked',
        startedAt:   i === 0 ? new Date().toISOString() : null,
        completedAt: null,
        workloadLog: [],
        linkedProgramId: null,
        plannedWorkload: [], // [{date, run, throw, swing, lift, notes}]
      };
    }),
  };

  if (!RTP_DATA[RTP_ACTIVE_ATHLETE]) RTP_DATA[RTP_ACTIVE_ATHLETE] = [];
  RTP_DATA[RTP_ACTIVE_ATHLETE].unshift(protocol);
  rtpSave();

  btn.closest('div[style*="fixed"]').remove();
  rtpRenderLists();
  rtpOpenProtocol(RTP_ACTIVE_ATHLETE, protocol.id);
  showStatus('✅ RTP protocol created for ' + RTP_ACTIVE_ATHLETE + (templateKey ? ' — ' + templateKey : ''));
}

// ── Workload Planning ────────────────────────────────────────

function rtpPlanWorkload() {
  var p = RTP_ACTIVE_PROTOCOL;
  if (!p) return;
  var phase = p.phases[p._viewPhase != null ? p._viewPhase : p.currentPhase] || p.phases[0];
  if (!phase) { showStatus('Phase data missing'); return; }

  var phaseTarget = phase.workload || {run:[0,1],throw:[0,1],swing:[0,1],lift:[0,1]};
  var savedTargets = phase.targetAcwr || {};

  // Get chronic baseline per stream
  function getBaseline(s) {
    var logs = [];
    p.phases.forEach(function(ph){ (ph.workloadLog||[]).forEach(function(l){ logs.push(l); }); });
    var cutoff = Date.now() - 28*86400000;
    var recent = logs.filter(function(l){ return new Date(l.date).getTime() >= cutoff; });
    if (!recent.length) return 0;
    return recent.reduce(function(sum,l){ return sum+(parseFloat(l[s])||0)*(parseFloat(l.rpe)||5); },0)/4;
  }

  var phaseDays = phase.days || 14;
  var days = [];
  for (var d=0; d<phaseDays; d++) {
    var dt = new Date(); dt.setDate(dt.getDate()+d);
    days.push(isoDate(dt));
  }
  var existing = {};
  (phase.plannedWorkload||[]).forEach(function(e){ existing[e.date]=e; });

  var box = document.createElement('div');
  box.id = 'rtp-plan-modal';
  box.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.88);z-index:9999;display:flex;align-items:flex-start;justify-content:center;overflow-y:auto;padding:20px;';

  // Build target rows
  var trows = '';
  RTP_STREAMS.forEach(function(s) {
    var lo = phaseTarget[s][0], hi = phaseTarget[s][1];
    var mid = savedTargets[s] || (((lo+hi)/2).toFixed(2));
    var base = getBaseline(s);
    var cur = rtpCalcACWR(p, s);
    var needed = base>0 ? Math.round(mid*base) : 0;
    trows += '<tr style="border-top:1px solid rgba(255,255,255,0.06);">'
      +'<td style="padding:9px 8px;font-size:12px;">'+RTP_STREAM_ICONS[s]+' '+RTP_STREAM_LABELS[s]+'</td>'
      +'<td style="padding:9px 8px;text-align:center;font-size:11px;color:var(--text3);">'+cur.toFixed(2)+'</td>'
      +'<td style="padding:9px 4px;text-align:center;">'
      +'<input id="tacwr-'+s+'" type="number" min="0" max="2" step="0.05" value="'+mid+'"'
      +' onchange="rtpRecalcNeeded(\''+s+'\')"'
      +' style="width:58px;background:rgba(252,211,77,0.08);border:1px solid rgba(252,211,77,0.4);border-radius:5px;padding:4px 6px;color:#fcd34d;font-size:12px;text-align:center;"></td>'
      +'<td style="padding:9px 8px;text-align:center;font-size:10px;color:var(--text3);">'+lo+' - '+hi+'</td>'
      +'<td id="needed-'+s+'" style="padding:9px 8px;text-align:center;font-size:11px;color:#60a5fa;">'+(base>0 ? needed+' load' : 'Log workload first')+'</td>'
      +'</tr>';
  });

  // Build day rows
  var drows = '';
  var dtypes = ['Training','Game','Travel/Rest','Active Recovery','Practice Only'];
  days.forEach(function(date, di) {
    var dn = new Date(date).toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'});
    var ex = existing[date]||{};
    var opts = dtypes.map(function(t){ return '<option'+(ex.dayType===t?' selected':'')+'>'+t+'</option>'; }).join('');
    drows += '<tr style="border-top:1px solid rgba(255,255,255,0.04);">'
      +'<td style="padding:5px 4px;font-size:10px;color:var(--text2);white-space:nowrap;">'+dn+'</td>'
      +'<td style="padding:3px;"><select id="ptype-'+di+'" style="width:105px;background:var(--bg3);border:1px solid var(--border);border-radius:4px;padding:4px;color:var(--text);font-size:10px;">'+opts+'</select></td>'
      +'<td style="padding:3px;"><input type="number" min="0" placeholder="0" id="prun-'+di+'" oninput="rtpLiveProj()" value="'+(ex.run||'')+'" style="width:56px;background:var(--bg3);border:1px solid var(--border);border-radius:4px;padding:4px;color:var(--text);font-size:11px;text-align:center;"></td>'
      +'<td style="padding:3px;"><input type="number" min="0" placeholder="0" id="pthrow-'+di+'" oninput="rtpLiveProj()" value="'+(ex.throw||'')+'" style="width:56px;background:var(--bg3);border:1px solid var(--border);border-radius:4px;padding:4px;color:var(--text);font-size:11px;text-align:center;"></td>'
      +'<td style="padding:3px;"><input type="number" min="0" placeholder="0" id="pswing-'+di+'" oninput="rtpLiveProj()" value="'+(ex.swing||'')+'" style="width:56px;background:var(--bg3);border:1px solid var(--border);border-radius:4px;padding:4px;color:var(--text);font-size:11px;text-align:center;"></td>'
      +'<td style="padding:3px;"><input type="number" min="0" placeholder="0" id="plift-'+di+'" oninput="rtpLiveProj()" value="'+(ex.lift||'')+'" style="width:62px;background:var(--bg3);border:1px solid var(--border);border-radius:4px;padding:4px;color:var(--text);font-size:11px;text-align:center;"></td>'
      +'<td style="padding:3px;"><input type="number" min="1" max="10" placeholder="6" id="prpe-'+di+'" oninput="rtpLiveProj()" value="'+(ex.rpe||'')+'" style="width:38px;background:var(--bg3);border:1px solid rgba(252,211,77,0.3);border-radius:4px;padding:4px;color:#fcd34d;font-size:11px;text-align:center;"></td>'
      +'<td style="padding:3px;"><input type="text" placeholder="Notes" id="pnotes-'+di+'" value="'+(ex.notes||'')+'" style="width:110px;background:var(--bg3);border:1px solid var(--border);border-radius:4px;padding:4px 5px;color:var(--text);font-size:10px;"></td>'
      +'</tr>';
  });

  var daysJson = JSON.stringify(days);
  box.innerHTML = '<div style="background:#1a1f2e;border:1px solid rgba(255,255,255,0.1);border-radius:12px;padding:24px;width:920px;max-width:98vw;">'
    +'<div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:16px;gap:12px;flex-wrap:wrap;">'
    +'<div><div style="font-size:16px;font-weight:700;color:#fff;">Workload Plan Builder</div>'
    +'<div style="font-size:11px;color:var(--text3);margin-top:2px;">'+p.athlete+' - '+phase.name+'</div></div>'
    +'<button onclick="rtpAutoFill('+days.length+','+daysJson+')" style="padding:8px 14px;background:rgba(252,211,77,0.15);border:1px solid rgba(252,211,77,0.3);border-radius:6px;color:#fcd34d;font-size:11px;font-weight:700;cursor:pointer;">Auto-distribute to targets</button>'
    +'</div>'

    +'<div style="background:rgba(255,255,255,0.02);border:1px solid var(--border);border-radius:8px;padding:12px;margin-bottom:16px;">'
    +'<div style="font-size:10px;font-weight:700;color:var(--text3);text-transform:uppercase;letter-spacing:.5px;margin-bottom:10px;">Step 1 - Set your ACWR target per stream</div>'
    +'<table style="width:100%;border-collapse:collapse;">'
    +'<thead><tr style="font-size:9px;color:var(--text3);text-transform:uppercase;">'
    +'<th style="text-align:left;padding:4px 8px;">Stream</th>'
    +'<th style="padding:4px;text-align:center;">Current ACWR</th>'
    +'<th style="padding:4px;text-align:center;">Target ACWR (edit)</th>'
    +'<th style="padding:4px;text-align:center;">Phase Range</th>'
    +'<th style="padding:4px;text-align:center;">7-day Load Needed</th>'
    +'</tr></thead><tbody>'+trows+'</tbody></table>'
    +'<div style="font-size:10px;color:var(--text3);margin-top:8px;padding:6px 8px;background:rgba(255,255,255,0.02);border-radius:4px;">'
    +'7-day load needed = Target ACWR x Chronic baseline (28-day avg). Session load = volume x RPE.'
    +'</div></div>'

    +'<div style="font-size:10px;font-weight:700;color:var(--text3);text-transform:uppercase;letter-spacing:.5px;margin-bottom:8px;">'
    +'Step 2 - Fill in daily plan ('+phaseDays+' days) - adjust freely</div>'
    +'<div style="overflow-x:auto;">'
    +'<table style="width:100%;border-collapse:collapse;min-width:700px;">'
    +'<thead><tr style="font-size:9px;color:var(--text3);text-transform:uppercase;">'
    +'<th style="text-align:left;padding:5px 4px;">Date</th>'
    +'<th style="padding:5px 4px;">Day Type</th>'
    +'<th style="padding:5px 4px;">Run (yd)</th>'
    +'<th style="padding:5px 4px;">Throws</th>'
    +'<th style="padding:5px 4px;">Swings</th>'
    +'<th style="padding:5px 4px;">Lift (lbs)</th>'
    +'<th style="padding:5px 4px;">RPE</th>'
    +'<th style="padding:5px 4px;">Notes</th>'
    +'</tr></thead>'
    +'<tbody>'+drows+'</tbody></table></div>'

    +'<div id="pproj" data-days=\''+daysJson+'\' style="background:rgba(255,255,255,0.02);border:1px solid var(--border);border-radius:8px;padding:10px 12px;margin-top:12px;"></div>'
    +'<div style="display:flex;gap:8px;margin-top:16px;justify-content:flex-end;">'
    +'<button onclick="document.getElementById(\'rtp-plan-modal\').remove()" style="padding:8px 14px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);border-radius:6px;color:#94a3b8;font-size:12px;cursor:pointer;">Cancel</button>'
    +'<button onclick="rtpSavePlan2('+days.length+','+daysJson+')" style="padding:8px 20px;background:#60a5fa;border:none;border-radius:6px;color:#000;font-size:12px;font-weight:700;cursor:pointer;">Save Plan</button>'
    +'</div></div>';

  document.body.appendChild(box);
  box.addEventListener('click', function(e){ if(e.target===box) box.remove(); });
  rtpLiveProj();
}

function rtpRecalcNeeded(s) {
  var p = RTP_ACTIVE_PROTOCOL; if (!p) return;
  var el = document.getElementById('tacwr-'+s); if (!el) return;
  var target = parseFloat(el.value)||1;
  var logs = [];
  p.phases.forEach(function(ph){ (ph.workloadLog||[]).forEach(function(l){ logs.push(l); }); });
  var cutoff = Date.now()-28*86400000;
  var recent = logs.filter(function(l){ return new Date(l.date).getTime()>=cutoff; });
  var base = recent.reduce(function(sum,l){ return sum+(parseFloat(l[s])||0)*(parseFloat(l.rpe)||5); },0)/4;
  var out = document.getElementById('needed-'+s);
  if (out) out.textContent = base>0 ? Math.round(target*base)+' load' : 'Log workload first';
}

function rtpAutoFill(count, dates) {
  var p = RTP_ACTIVE_PROTOCOL; if (!p) return;
  var logs = [];
  p.phases.forEach(function(ph){ (ph.workloadLog||[]).forEach(function(l){ logs.push(l); }); });
  var cutoff = Date.now()-28*86400000;
  var recent = logs.filter(function(l){ return new Date(l.date).getTime()>=cutoff; });
  // Progressive ramp: builds from 60% to peak at day 3-4 then tapers
  var ramp = [0.6,0.75,0.9,1.0,1.0,0.9,0.8,0.75,0.7,0.65,0.6,0.55,0.5,0.5];
  RTP_STREAMS.forEach(function(s) {
    var tel = document.getElementById('tacwr-'+s); if (!tel) return;
    var target = parseFloat(tel.value)||1;
    var base = recent.reduce(function(sum,l){ return sum+(parseFloat(l[s])||0)*(parseFloat(l.rpe)||5); },0)/4;
    if (!base) return;
    var acuteNeeded = base*target; // 7-day total session load
    // Find training days
    var tdays = [];
    for (var i=0; i<count; i++) {
      var t = (document.getElementById('ptype-'+i)||{}).value||'Training';
      if (t!=='Game'&&t!=='Travel/Rest') tdays.push(i);
    }
    if (!tdays.length) return;
    var totalW = tdays.reduce(function(sum,_,i){ return sum+(ramp[i]||0.5); },0);
    tdays.forEach(function(di,idx) {
      var w = ramp[idx]||0.5;
      var vol = Math.round((acuteNeeded*w/totalW)/6); // assume RPE 6 for planning
      var inp = document.getElementById('p'+s+'-'+di);
      if (inp&&vol>0) inp.value=vol;
    });
  });
  showStatus('Loads distributed across training days - adjust as needed');
}

function rtpSavePlan2(count, dates) {
  var p = RTP_ACTIVE_PROTOCOL; if (!p) return;
  var plan = [];
  for (var i=0; i<count; i++) {
    plan.push({
      date:    dates[i],
      dayType: (document.getElementById('ptype-'+i)||{}).value||'Training',
      run:     parseFloat((document.getElementById('prun-'+i)||{}).value)||0,
      throw:   parseFloat((document.getElementById('pthrow-'+i)||{}).value)||0,
      swing:   parseFloat((document.getElementById('pswing-'+i)||{}).value)||0,
      lift:    parseFloat((document.getElementById('plift-'+i)||{}).value)||0,
      rpe:     parseFloat((document.getElementById('prpe-'+i)||{}).value)||6,
      notes:   (document.getElementById('pnotes-'+i)||{}).value||'',
    });
  }
  var targetPhaseIdx = p._viewPhase != null ? p._viewPhase : p.currentPhase;
  p.phases[targetPhaseIdx].plannedWorkload = plan;
  p.phases[targetPhaseIdx].targetAcwr = {};
  RTP_STREAMS.forEach(function(s) {
    var el=document.getElementById('tacwr-'+s);
    if (el) p.phases[targetPhaseIdx].targetAcwr[s]=parseFloat(el.value)||1;
  });
  rtpSave();
  var m=document.getElementById('rtp-plan-modal'); if(m) m.remove();
  rtpRenderDetail();
  showStatus('Workload plan saved - '+count+' days');
}

// ── ACWR Build-Up Planner ─────────────────────────────────────
// Set the workload you want to FINISH at; generator works backwards
// producing a week-by-week ramp keeping ACWR between 0.8-1.3.

function rtpGetWeeklyChronic(protocol, stream) {
  // Current weekly chronic load (28-day avg of weekly session loads)
  var allLogs = [];
  (protocol.phases||[]).forEach(function(ph){ (ph.workloadLog||[]).forEach(function(l){ allLogs.push(l); }); });
  var day28 = Date.now() - 28 * 86400000;
  var recent = allLogs.filter(function(l){ return new Date(l.date).getTime() >= day28; });
  if (!recent.length) return 0;
  return recent.reduce(function(s,l){ return s + (parseFloat(l[stream])||0); }, 0) / 4; // raw volume per week
}

function rtpSimulateRamp(startWeekly, targetWeekly, weeklyAcwr) {
  // Simulate week-by-week: chronic = avg of last 4 weeks, next week load = min(target, chronic × acwr)
  // Returns array of {week, load, acwr} until load reaches target (cap 52 weeks)
  var hist = [startWeekly, startWeekly, startWeekly, startWeekly];
  var out = [];
  var goingUp = targetWeekly >= startWeekly;
  for (var w = 1; w <= 52; w++) {
    var chronic = (hist[hist.length-1]+hist[hist.length-2]+hist[hist.length-3]+hist[hist.length-4]) / 4;
    var load;
    if (chronic <= 0) {
      // No baseline: seed with 25% of target on week 1 to establish chronic
      load = Math.max(1, targetWeekly * 0.25);
    } else if (goingUp) {
      load = Math.min(targetWeekly, chronic * weeklyAcwr);
    } else {
      load = Math.max(targetWeekly, chronic * 0.8); // ramp down floor at 0.8
    }
    var acwr = chronic > 0 ? load / chronic : 0;
    out.push({ week: w, load: Math.round(load), acwr: chronic > 0 ? parseFloat(acwr.toFixed(2)) : null });
    hist.push(load);
    if (goingUp ? load >= targetWeekly - 0.5 : load <= targetWeekly + 0.5) break;
  }
  return out;
}

function rtpMinWeeks(startWeekly, targetWeekly) {
  return rtpSimulateRamp(startWeekly, targetWeekly, 1.3).length;
}

function rtpSolveRampForWeeks(startWeekly, targetWeekly, weeks) {
  // Binary search the weekly ACWR in [1.01, 1.3] that hits target in exactly `weeks`
  // Returns { acwr, plan } or null if impossible within 1.3
  if (startWeekly <= 0) {
    // No baseline: linear seed ramp, ACWR undefined for wk1
    var plan = [];
    for (var w = 1; w <= weeks; w++) {
      plan.push({ week: w, load: Math.round(targetWeekly * w / weeks), acwr: null });
    }
    return { acwr: null, plan: plan };
  }
  if (Math.abs(targetWeekly - startWeekly) < 0.5) {
    var flat = [];
    for (var w2 = 1; w2 <= weeks; w2++) flat.push({ week: w2, load: Math.round(targetWeekly), acwr: 1.0 });
    return { acwr: 1.0, plan: flat };
  }
  if (targetWeekly < startWeekly) {
    // Deload ramp at 0.8 floor
    var down = rtpSimulateRamp(startWeekly, targetWeekly, 0.8);
    if (down.length > weeks) return null;
    while (down.length < weeks) down.push({ week: down.length+1, load: Math.round(targetWeekly), acwr: 1.0 });
    return { acwr: 0.8, plan: down };
  }
  var lo = 1.01, hi = 1.3, best = null;
  for (var iter = 0; iter < 24; iter++) {
    var mid = (lo + hi) / 2;
    var sim = rtpSimulateRamp(startWeekly, targetWeekly, mid);
    if (sim.length <= weeks) { best = { acwr: parseFloat(mid.toFixed(3)), plan: sim }; hi = mid; }
    else lo = mid;
  }
  if (!best) return null;
  // Pad with maintenance weeks at target if ramp finished early
  while (best.plan.length < weeks) best.plan.push({ week: best.plan.length+1, load: Math.round(targetWeekly), acwr: 1.0 });
  return best;
}

function rtpBuildUpPlan() {
  var p = RTP_ACTIVE_PROTOCOL;
  if (!p) return;

  var saved = p.buildPlan || {};
  var savedTargets = saved.targetWeekly || {};
  var defaultWeeks = saved.weeks || Math.max(2, Math.round((p.phases||[]).reduce(function(s,ph){ return s + (ph.days||7); }, 0) / 7));

  var rows = RTP_STREAMS.map(function(s) {
    var chronic = Math.round(rtpGetWeeklyChronic(p, s));
    return '<tr style="border-top:1px solid rgba(255,255,255,0.05);">'
      + '<td style="padding:9px 8px;font-size:13px;white-space:nowrap;">'+RTP_STREAM_ICONS[s]+' '+RTP_STREAM_LABELS[s]+'</td>'
      + '<td style="padding:6px;"><input id="bu-start-'+s+'" type="number" min="0" value="'+(chronic||'')+'" placeholder="0" style="width:90px;background:var(--bg3);border:1px solid var(--border);border-radius:5px;padding:5px 7px;color:var(--text);font-size:12px;text-align:center;"><div style="font-size:8px;color:var(--text3);margin-top:2px;text-align:center;">'+(chronic>0?'auto from logs':'enter current')+'</div></td>'
      + '<td style="padding:6px;"><input id="bu-target-'+s+'" type="number" min="0" value="'+(savedTargets[s]||'')+'" placeholder="finish at" style="width:90px;background:var(--bg3);border:1px solid rgba(252,211,77,0.45);border-radius:5px;padding:5px 7px;color:#fcd34d;font-size:12px;text-align:center;font-weight:700;"></td>'
      + '<td id="bu-min-'+s+'" style="padding:9px 8px;text-align:center;font-size:11px;color:var(--text3);">—</td>'
      + '</tr>';
  }).join('');

  var modal = document.createElement('div');
  modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.88);z-index:9999;display:flex;align-items:flex-start;justify-content:center;overflow-y:auto;padding:20px;';
  modal.innerHTML = '<div style="background:#1a1f2e;border:1px solid rgba(255,255,255,0.1);border-radius:12px;padding:24px;width:760px;max-width:98vw;">'
    + '<div style="font-size:16px;font-weight:700;color:#fff;">📈 ACWR Build-Up Planner — '+p.athlete+'</div>'
    + '<div style="font-size:11px;color:var(--text3);margin:4px 0 16px;">Set the weekly workload to finish at — the ramp is generated backwards keeping every week between 0.8–1.3 ACWR</div>'

    + '<div style="background:rgba(255,255,255,0.02);border:1px solid var(--border);border-radius:8px;padding:12px;margin-bottom:14px;">'
    + '<table style="width:100%;border-collapse:collapse;">'
    + '<thead><tr style="font-size:9px;color:var(--text3);text-transform:uppercase;letter-spacing:.4px;">'
    + '<th style="text-align:left;padding:4px 8px;">Stream</th>'
    + '<th style="text-align:center;padding:4px;">Current weekly</th>'
    + '<th style="text-align:center;padding:4px;">Finish at (weekly) ✏</th>'
    + '<th style="text-align:center;padding:4px;">Min weeks @1.3</th>'
    + '</tr></thead><tbody>'+rows+'</tbody></table></div>'

    + '<div style="display:flex;align-items:center;gap:12px;margin-bottom:14px;">'
    + '<label style="font-size:11px;color:var(--text2);">Build over</label>'
    + '<input id="bu-weeks" type="number" min="1" max="52" value="'+defaultWeeks+'" style="width:60px;background:var(--bg3);border:1px solid var(--border2);border-radius:5px;padding:6px 8px;color:var(--text);font-size:13px;text-align:center;font-weight:700;">'
    + '<label style="font-size:11px;color:var(--text2);">weeks</label>'
    + '<button onclick="rtpGenerateBuildPlan()" style="margin-left:auto;padding:8px 16px;background:rgba(252,211,77,0.18);border:1px solid rgba(252,211,77,0.4);border-radius:6px;color:#fcd34d;font-size:12px;font-weight:700;cursor:pointer;">⚡ Generate Ramp</button>'
    + '</div>'

    + '<div id="bu-result"></div>'

    + '<div style="display:flex;gap:8px;margin-top:16px;justify-content:flex-end;">'
    + '<button onclick="this.closest(\'div[style*=fixed]\').remove()" style="padding:8px 14px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);border-radius:6px;color:#94a3b8;font-size:12px;cursor:pointer;">Cancel</button>'
    + '<button id="bu-save-btn" onclick="rtpSaveBuildPlan(this)" disabled style="padding:8px 20px;background:rgba(96,165,250,0.4);border:none;border-radius:6px;color:#fff;font-size:12px;font-weight:700;cursor:not-allowed;">💾 Save Build Plan</button>'
    + '</div></div>';

  document.body.appendChild(modal);
  modal.addEventListener('click', function(e){ if(e.target===modal) modal.remove(); });

  // Prime min-weeks hints
  RTP_STREAMS.forEach(function(s){ rtpUpdateMinWeeks(s); });
  RTP_STREAMS.forEach(function(s){
    document.getElementById('bu-start-'+s).addEventListener('input', function(){ rtpUpdateMinWeeks(s); });
    document.getElementById('bu-target-'+s).addEventListener('input', function(){ rtpUpdateMinWeeks(s); });
  });
}

function rtpUpdateMinWeeks(s) {
  var start  = parseFloat((document.getElementById('bu-start-'+s)||{}).value)  || 0;
  var target = parseFloat((document.getElementById('bu-target-'+s)||{}).value) || 0;
  var el = document.getElementById('bu-min-'+s);
  if (!el) return;
  if (!target) { el.textContent = '—'; return; }
  if (start <= 0) { el.textContent = 'no baseline'; return; }
  el.textContent = rtpMinWeeks(start, target) + ' wk';
}

var RTP_PENDING_BUILD = null;

function rtpGenerateBuildPlan() {
  var p = RTP_ACTIVE_PROTOCOL;
  if (!p) return;
  var weeks = parseInt(document.getElementById('bu-weeks').value) || 4;
  var result = { weeks: weeks, streams: {}, warnings: [] };

  RTP_STREAMS.forEach(function(s) {
    var start  = parseFloat((document.getElementById('bu-start-'+s)||{}).value)  || 0;
    var target = parseFloat((document.getElementById('bu-target-'+s)||{}).value) || 0;
    if (!target) return; // stream not planned
    var solved = rtpSolveRampForWeeks(start, target, weeks);
    if (!solved) {
      var minW = rtpMinWeeks(start, target);
      result.warnings.push(RTP_STREAM_LABELS[s]+': impossible in '+weeks+' wk without ACWR > 1.3 — needs at least '+minW+' wk');
      solved = { acwr: 1.3, plan: rtpSimulateRamp(start, target, 1.3) };
    }
    result.streams[s] = { start: start, target: target, weeklyAcwr: solved.acwr, plan: solved.plan };
  });

  RTP_PENDING_BUILD = result;

  var el = document.getElementById('bu-result');
  var streamsPlanned = Object.keys(result.streams);
  if (!streamsPlanned.length) { el.innerHTML = '<div style="color:#f87171;font-size:12px;padding:10px;">Enter a finish target for at least one stream</div>'; return; }

  var html = '';
  if (result.warnings.length) {
    html += '<div style="background:rgba(239,68,68,0.08);border:1px solid rgba(239,68,68,0.25);border-radius:8px;padding:10px 12px;margin-bottom:12px;">'
      + result.warnings.map(function(w){ return '<div style="font-size:11px;color:#f87171;">⚠ '+w+'</div>'; }).join('')
      + '<div style="font-size:10px;color:var(--text3);margin-top:4px;">Showing the ramp at max 1.3 ACWR — extend the weeks to make it fit</div></div>';
  }

  var maxLen = Math.max.apply(null, streamsPlanned.map(function(s){ return result.streams[s].plan.length; }));
  var head = '<th style="text-align:left;padding:5px 8px;">Week</th>' + streamsPlanned.map(function(s){
    return '<th style="padding:5px;text-align:center;">'+RTP_STREAM_ICONS[s]+' '+RTP_STREAM_LABELS[s]+'<div style="font-size:8px;color:var(--text3);font-weight:400;">volume · ACWR</div></th>';
  }).join('');

  var body = '';
  for (var w = 0; w < maxLen; w++) {
    body += '<tr style="border-top:1px solid rgba(255,255,255,0.04);">'
      + '<td style="padding:6px 8px;font-size:11px;color:var(--text2);">Wk '+(w+1)+'</td>'
      + streamsPlanned.map(function(s) {
          var e = result.streams[s].plan[w];
          if (!e) return '<td style="padding:6px;text-align:center;color:var(--text3);font-size:11px;">hold '+result.streams[s].target+'</td>';
          var a = e.acwr;
          var col = a === null ? 'var(--text3)' : (a >= 0.8 && a <= 1.3) ? '#4ade80' : '#f87171';
          return '<td style="padding:6px;text-align:center;font-size:12px;"><b style="color:#fff;">'+e.load+'</b> <span style="color:'+col+';font-size:10px;">'+(a===null?'—':a.toFixed(2))+'</span></td>';
        }).join('')
      + '</tr>';
  }

  html += '<div style="background:rgba(255,255,255,0.02);border:1px solid var(--border);border-radius:8px;padding:12px;max-height:320px;overflow-y:auto;">'
    + '<table style="width:100%;border-collapse:collapse;"><thead><tr style="font-size:9px;color:var(--text3);text-transform:uppercase;letter-spacing:.4px;">'+head+'</tr></thead><tbody>'+body+'</tbody></table></div>'
    + '<div style="font-size:10px;color:var(--text3);margin-top:8px;">Per-day suggestion: divide each weekly volume across your training days (typically 4-5). Log actual workload daily — regenerate any time and the ramp re-anchors to reality.</div>';

  el.innerHTML = html;
  var btn = document.getElementById('bu-save-btn');
  btn.disabled = false;
  btn.style.cursor = 'pointer';
  btn.style.background = '#60a5fa';
  btn.style.color = '#000';
}

function rtpSaveBuildPlan(btn) {
  var p = RTP_ACTIVE_PROTOCOL;
  if (!p || !RTP_PENDING_BUILD) return;
  var targetWeekly = {};
  Object.keys(RTP_PENDING_BUILD.streams).forEach(function(s){ targetWeekly[s] = RTP_PENDING_BUILD.streams[s].target; });
  p.buildPlan = {
    weeks:        RTP_PENDING_BUILD.weeks,
    targetWeekly: targetWeekly,
    streams:      RTP_PENDING_BUILD.streams,
    warnings:     RTP_PENDING_BUILD.warnings,
    created:      new Date().toISOString(),
  };
  rtpSave();
  btn.closest('div[style*="fixed"]').remove();
  rtpRenderDetail();
  showStatus('✅ Build-up plan saved — '+RTP_PENDING_BUILD.weeks+' weeks');
}

function rtpRenderBuildPlanSection(p) {
  if (!p.buildPlan || !p.buildPlan.streams) return '';
  var bp = p.buildPlan;
  var weekNum = Math.min(bp.weeks, Math.floor((Date.now() - new Date(bp.created).getTime()) / (7*86400000)) + 1);
  var streams = Object.keys(bp.streams);
  if (!streams.length) return '';

  var head = '<th style="text-align:left;padding:4px 6px;">Wk</th>' + streams.map(function(s){
    return '<th style="padding:4px;text-align:center;">'+RTP_STREAM_ICONS[s]+'</th>';
  }).join('');

  var maxLen = Math.max.apply(null, streams.map(function(s){ return bp.streams[s].plan.length; }));
  var body = '';
  for (var w = 0; w < maxLen; w++) {
    var isCurrent = (w+1) === weekNum;
    body += '<tr style="border-top:1px solid rgba(255,255,255,0.04);'+(isCurrent?'background:rgba(96,165,250,0.08);':'')+'">'
      + '<td style="padding:4px 6px;font-size:10px;color:'+(isCurrent?'#60a5fa':'var(--text3)')+';font-weight:'+(isCurrent?'700':'400')+';">'+(w+1)+(isCurrent?' ◀':'')+'</td>'
      + streams.map(function(s) {
          var e = bp.streams[s].plan[w];
          if (!e) return '<td style="padding:4px;text-align:center;font-size:10px;color:var(--text3);">'+bp.streams[s].target+'</td>';
          var col = e.acwr === null ? 'var(--text3)' : (e.acwr >= 0.8 && e.acwr <= 1.3) ? '#4ade80' : '#f87171';
          return '<td style="padding:4px;text-align:center;font-size:11px;color:#fff;">'+e.load+' <span style="font-size:9px;color:'+col+';">'+(e.acwr===null?'':e.acwr.toFixed(2))+'</span></td>';
        }).join('')
      + '</tr>';
  }

  return '<div style="background:rgba(255,255,255,0.02);border:1px solid var(--border);border-radius:10px;padding:14px;margin-bottom:16px;">'
    + '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">'
    + '<div style="font-size:10px;text-transform:uppercase;letter-spacing:.5px;color:var(--text3);">📈 Build-Up Plan · Week '+weekNum+' of '+bp.weeks+'</div>'
    + '<button onclick="rtpBuildUpPlan()" style="font-size:10px;padding:3px 10px;background:rgba(252,211,77,0.1);border:1px solid rgba(252,211,77,0.3);border-radius:4px;color:#fcd34d;cursor:pointer;">✎ Edit</button>'
    + '</div>'
    + '<div style="max-height:180px;overflow-y:auto;"><table style="width:100%;border-collapse:collapse;"><thead><tr style="font-size:8px;color:var(--text3);text-transform:uppercase;">'+head+'</tr></thead><tbody>'+body+'</tbody></table></div>'
    + '</div>';
}

// ── Phase Editor ──────────────────────────────────────────────
function rtpEditPhase() {
  var p = RTP_ACTIVE_PROTOCOL;
  if (!p) return;
  var editIdx = p._viewPhase != null ? p._viewPhase : p.currentPhase;
  var phase = p.phases[editIdx];
  if (!phase) return;

  var critRows = (phase.criteria||[]).map(function(c, i) {
    return '<div style="display:flex;gap:6px;margin-bottom:6px;" id="crit-row-'+i+'">'
      + '<input id="crit-text-'+i+'" value="'+String(c.text).replace(/"/g,'&quot;')+'" style="flex:1;background:var(--bg3);border:1px solid var(--border);border-radius:5px;padding:6px 8px;color:var(--text);font-size:12px;">'
      + '<button onclick="document.getElementById(\'crit-row-'+i+'\').remove()" style="padding:4px 10px;background:rgba(239,68,68,0.1);border:1px solid rgba(239,68,68,0.25);border-radius:5px;color:#f87171;font-size:11px;cursor:pointer;">✕</button>'
      + '</div>';
  }).join('');

  var wlRows = RTP_STREAMS.map(function(s) {
    var t = (phase.workload||{})[s] || [0,1];
    return '<div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;">'
      + '<div style="width:90px;font-size:11px;color:var(--text2);">'+RTP_STREAM_ICONS[s]+' '+RTP_STREAM_LABELS[s]+'</div>'
      + '<input id="wl-min-'+s+'" type="number" min="0" max="2" step="0.05" value="'+t[0]+'" style="width:60px;background:var(--bg3);border:1px solid var(--border);border-radius:5px;padding:5px;color:var(--text);font-size:12px;text-align:center;">'
      + '<span style="color:var(--text3);font-size:11px;">to</span>'
      + '<input id="wl-max-'+s+'" type="number" min="0" max="2" step="0.05" value="'+t[1]+'" style="width:60px;background:var(--bg3);border:1px solid var(--border);border-radius:5px;padding:5px;color:var(--text);font-size:12px;text-align:center;">'
      + '<span style="color:var(--text3);font-size:10px;">ACWR</span>'
      + '</div>';
  }).join('');

  var modal = document.createElement('div');
  modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.88);z-index:9999;display:flex;align-items:flex-start;justify-content:center;overflow-y:auto;padding:20px;';
  modal.innerHTML = '<div style="background:#1a1f2e;border:1px solid rgba(255,255,255,0.1);border-radius:12px;padding:24px;width:520px;max-width:95vw;">'
    + '<div style="font-size:15px;font-weight:700;color:#fff;margin-bottom:14px;">✎ Edit Phase '+(editIdx+1)+'</div>'
    + '<div style="display:grid;grid-template-columns:1fr 90px;gap:10px;margin-bottom:12px;">'
    + '<div><label style="font-size:10px;color:var(--text3);text-transform:uppercase;letter-spacing:.5px;display:block;margin-bottom:4px;">Phase Name</label>'
    + '<input id="ep-name" value="'+String(phase.name).replace(/"/g,'&quot;')+'" style="width:100%;background:var(--bg3);border:1px solid var(--border2);border-radius:6px;padding:7px 10px;color:var(--text);font-size:13px;"></div>'
    + '<div><label style="font-size:10px;color:var(--text3);text-transform:uppercase;letter-spacing:.5px;display:block;margin-bottom:4px;">Days</label>'
    + '<input id="ep-days" type="number" min="1" max="90" value="'+(phase.days||7)+'" style="width:100%;background:var(--bg3);border:1px solid var(--border2);border-radius:6px;padding:7px 10px;color:var(--text);font-size:13px;text-align:center;"></div>'
    + '</div>'
    + '<div style="margin-bottom:12px;">'
    + '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">'
    + '<label style="font-size:10px;color:var(--text3);text-transform:uppercase;letter-spacing:.5px;">Criteria</label>'
    + '<button onclick="rtpAddCriteriaRow()" style="font-size:10px;padding:3px 10px;background:rgba(74,222,128,0.1);border:1px solid rgba(74,222,128,0.3);border-radius:4px;color:#4ade80;cursor:pointer;">＋ Add</button>'
    + '</div>'
    + '<div id="ep-crit-list">'+critRows+'</div>'
    + '</div>'
    + '<div style="margin-bottom:12px;">'
    + '<label style="font-size:10px;color:var(--text3);text-transform:uppercase;letter-spacing:.5px;display:block;margin-bottom:6px;">ACWR Workload Targets</label>'
    + wlRows
    + '</div>'
    + '<div style="display:flex;gap:8px;justify-content:flex-end;">'
    + '<button onclick="this.closest(\'div[style*=fixed]\').remove()" style="padding:8px 14px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);border-radius:6px;color:#94a3b8;font-size:12px;cursor:pointer;">Cancel</button>'
    + '<button onclick="rtpSavePhaseEdit(this)" style="padding:8px 20px;background:#60a5fa;border:none;border-radius:6px;color:#000;font-size:12px;font-weight:700;cursor:pointer;">💾 Save Phase</button>'
    + '</div></div>';

  document.body.appendChild(modal);
  modal.addEventListener('click', function(e){ if(e.target===modal) modal.remove(); });
}

function rtpAddCriteriaRow() {
  var list = document.getElementById('ep-crit-list');
  if (!list) return;
  var i = 'new' + Date.now();
  var div = document.createElement('div');
  div.style.cssText = 'display:flex;gap:6px;margin-bottom:6px;';
  div.id = 'crit-row-'+i;
  div.innerHTML = '<input id="crit-text-'+i+'" placeholder="New criterion..." style="flex:1;background:var(--bg3);border:1px solid var(--border);border-radius:5px;padding:6px 8px;color:var(--text);font-size:12px;">'
    + '<button onclick="document.getElementById(\'crit-row-'+i+'\').remove()" style="padding:4px 10px;background:rgba(239,68,68,0.1);border:1px solid rgba(239,68,68,0.25);border-radius:5px;color:#f87171;font-size:11px;cursor:pointer;">✕</button>';
  list.appendChild(div);
}

function rtpSavePhaseEdit(btn) {
  var p = RTP_ACTIVE_PROTOCOL;
  if (!p) return;
  var phase = p.phases[p._viewPhase != null ? p._viewPhase : p.currentPhase];
  if (!phase) return;

  phase.name = document.getElementById('ep-name').value.trim() || phase.name;
  phase.days = parseInt(document.getElementById('ep-days').value) || phase.days;

  // Rebuild criteria, preserving met status by matching text
  var oldByText = {};
  (phase.criteria||[]).forEach(function(c){ oldByText[c.text] = c; });
  var newCriteria = [];
  document.querySelectorAll('#ep-crit-list input[id^="crit-text-"]').forEach(function(inp) {
    var txt = inp.value.trim();
    if (!txt) return;
    var prev = oldByText[txt];
    newCriteria.push(prev ? prev : { text: txt, met: false, metAt: null, notes: '' });
  });
  phase.criteria = newCriteria;

  // Workload targets
  if (!phase.workload) phase.workload = {};
  RTP_STREAMS.forEach(function(s) {
    var mn = parseFloat((document.getElementById('wl-min-'+s)||{}).value);
    var mx = parseFloat((document.getElementById('wl-max-'+s)||{}).value);
    if (!isNaN(mn) && !isNaN(mx)) phase.workload[s] = [mn, mx];
  });

  rtpSave();
  btn.closest('div[style*="fixed"]').remove();
  rtpRenderDetail();
  showStatus('✅ Phase updated');
}

// ══════════════════════════════════════════════════════════════
// WORKLOAD SYSTEM — healthy athletes + shared ACWR projection
// ══════════════════════════════════════════════════════════════

var WL_KEY = 'cubs_sc_workload_v1';
var WL_DATA = {}; // { athlete: { logs: [{date, run, throw, swing, lift, rpe, notes}] } }
var WL_ACTIVE = null;
var WL_BAND = [0.8, 1.3];

function wlLoad() { try { var s = localStorage.getItem(WL_KEY); if (s) WL_DATA = JSON.parse(s); } catch(e) {} }
function wlSaveData() { try { localStorage.setItem(WL_KEY, JSON.stringify(WL_DATA)); } catch(e) {} }

// ── Shared projection engine ─────────────────────────────────
// actualLogs: [{date:'YYYY-MM-DD', run, throw, swing, lift, rpe}]
// plannedDays: [{date, run, throw, swing, lift, rpe}] — future overrides
// Returns for each planned day: projected ACWR using actual history + plan up to that day
function wlSessionLoad(entry, stream) {
  return (parseFloat(entry[stream]) || 0) * (parseFloat(entry.rpe) || 6);
}

function wlProjectACWR(actualLogs, plannedDays, stream) {
  // Build a date→load map: actuals first, planned overrides for same/future dates
  var loadByDate = {};
  (actualLogs||[]).forEach(function(l) { loadByDate[l.date] = (loadByDate[l.date]||0) + wlSessionLoad(l, stream); });
  (plannedDays||[]).forEach(function(d) { loadByDate[d.date] = wlSessionLoad(d, stream); }); // planned replaces actual for that date

  function sumRange(endDate, daysBack) {
    var end = new Date(endDate + 'T12:00:00').getTime();
    var s = 0;
    for (var i = 0; i < daysBack; i++) {
      var d = new Date(end - i*86400000);
      var key = isoDate(d);
      s += loadByDate[key] || 0;
    }
    return s;
  }

  return (plannedDays||[]).map(function(d) {
    var acute = sumRange(d.date, 7);
    var chronic = sumRange(d.date, 28) / 4;
    return { date: d.date, acwr: chronic > 0 ? parseFloat((acute/chronic).toFixed(2)) : null };
  });
}

// Safe volume range for a given day: solve L such that band[0] ≤ ACWR ≤ band[1]
// acute6 = last 6 days session load (excluding target day), sum27 = last 27 days (excluding target day)
function wlSafeRange(actualLogs, plannedDays, stream, targetDate, rpe) {
  rpe = rpe || 6;
  var loadByDate = {};
  (actualLogs||[]).forEach(function(l) { loadByDate[l.date] = (loadByDate[l.date]||0) + wlSessionLoad(l, stream); });
  (plannedDays||[]).forEach(function(d) { if (d.date !== targetDate) loadByDate[d.date] = wlSessionLoad(d, stream); });

  var end = new Date(targetDate + 'T12:00:00').getTime();
  var acute6 = 0, sum27 = 0;
  for (var i = 1; i <= 27; i++) {
    var key = isoDate(new Date(end - i*86400000));
    var v = loadByDate[key] || 0;
    if (i <= 6) acute6 += v;
    sum27 += v;
  }
  if (sum27 === 0) return null; // no baseline
  // ACWR(L) = (acute6+L) / ((sum27+L)/4)  →  L_hi solves =band[1], L_lo solves =band[0]
  function solve(target) { return (target * sum27 - 4 * acute6) / (4 - target); }
  var loLoad = Math.max(0, solve(WL_BAND[0]));
  var hiLoad = Math.max(0, solve(WL_BAND[1]));
  return { minVol: Math.round(loLoad / rpe), maxVol: Math.round(hiLoad / rpe) };
}

// ── Workload tab UI ──────────────────────────────────────────
function wlInit() {
  wlLoad();
  var sel = document.getElementById('wl-athlete-sel');
  if (!sel) return;
  sel.innerHTML = '<option value="">— Select Athlete —</option>';
  Object.keys(PLAYERS).forEach(function(name) {
    var opt = document.createElement('option');
    opt.value = name; opt.textContent = name + ' (' + PLAYERS[name].pos + ')';
    sel.appendChild(opt);
  });
  if (WL_ACTIVE) { sel.value = WL_ACTIVE; wlRender(); }
}

function wlSelectAthlete(name) {
  WL_ACTIVE = name;
  wlRender();
}

function wlLogs() {
  if (!WL_ACTIVE) return [];
  if (!WL_DATA[WL_ACTIVE]) WL_DATA[WL_ACTIVE] = { logs: [] };
  return WL_DATA[WL_ACTIVE].logs;
}

// The Run stream is the only one with a clean CSV-derived equivalent (total
// distance, already tracked everywhere else in the app) — Throw only has
// velocity (not volume) and Lift has no data source at all in any import,
// so those stay manual-entry only via wlLogs(). This converts recentGames
// into the same {date, run} shape the manual log system expects, using
// total distance as the volume and letting RPE default to 6 (same default
// wlSessionLoad and wlSafeRange already use for unspecified RPE).
// Local calendar-day "today" as YYYY-MM-DD, without going through UTC.
// new Date().toISOString() converts to UTC first, which can silently shift
// the date by one depending on the user's timezone and time of day (e.g.
// late evening in a timezone behind UTC can roll over to "tomorrow" in UTC
// terms) — this reads the browser's own local date fields directly instead.
function wlTodayLocal() {
  var d = new Date();
  return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
}

function wlAutoRunLogs(name) {
  var p = PLAYERS[name];
  if (!p || !p.recentGames) return [];
  return p.recentGames.filter(function(g){ return g.date && g.dist; }).map(function(g) {
    return { date: isoDate(g.date), run: g.dist };
  });
}

function wlRender() {
  var el = document.getElementById('wl-body');
  if (!el) return;
  if (!WL_ACTIVE) {
    el.innerHTML = '<div style="text-align:center;padding:60px 20px;color:var(--text3);"><div style="font-size:36px;margin-bottom:10px;">⚖️</div>Select an athlete to view workload</div>';
    return;
  }
  var logs = wlLogs();
  var today = wlTodayLocal();

  // Current ACWR + today's safe range per stream
  var streamCards = RTP_STREAMS.map(function(s) {
    // Run pulls from CSV imports automatically; Throw/Swing/Lift need the
    // manual log below (Throw has no volume data in any import, Lift has
    // no data source at all, Swing is manual by choice).
    var streamLogs = (s === 'run') ? wlAutoRunLogs(WL_ACTIVE) : (s === 'lift' && typeof wlAutoLiftLogs === 'function') ? logs.concat(wlAutoLiftLogs(WL_ACTIVE).filter(function(a){ return !logs.some(function(l){ return l.date === a.date && l.lift; }); })) : logs;
    var proj = wlProjectACWR(streamLogs, [{date: today, run:0, throw:0, swing:0, lift:0, rpe:6}], s);
    // Current ACWR based only on actuals through yesterday + zero today
    var acwrToday = proj.length ? proj[0].acwr : null;
    var range = wlSafeRange(streamLogs, [], s, today, 6);
    var col = acwrToday === null ? 'var(--text3)' : (acwrToday >= WL_BAND[0] && acwrToday <= WL_BAND[1]) ? '#4ade80' : (acwrToday < WL_BAND[0] ? '#fcd34d' : '#f87171');
    return '<div style="background:rgba(255,255,255,0.02);border:1px solid var(--border);border-radius:10px;padding:14px;">'
      + '<div style="font-size:12px;color:var(--text2);margin-bottom:6px;display:flex;align-items:center;justify-content:space-between;">'
      +   '<span>'+RTP_STREAM_ICONS[s]+' '+RTP_STREAM_LABELS[s]+'</span>'
      +   '<span style="font-size:8px;color:var(--text3);text-transform:uppercase;letter-spacing:.4px;">'+(s==='run'?'auto · csv':'manual')+'</span>'
      + '</div>'
      + '<div style="font-size:22px;font-weight:800;color:'+col+';">'+(acwrToday===null?'—':acwrToday.toFixed(2))+'</div>'
      + '<div style="font-size:9px;color:var(--text3);margin-bottom:8px;">ACWR if today = rest</div>'
      + (range
          ? '<div style="font-size:10px;color:#60a5fa;background:rgba(96,165,250,0.06);border:1px solid rgba(96,165,250,0.15);border-radius:6px;padding:6px 8px;">Safe today: <b>'+range.minVol+'–'+range.maxVol+'</b> '+RTP_STREAM_UNITS[s]+' <span style="color:var(--text3);">(@RPE 6)</span></div>'
          : '<div style="font-size:10px;color:var(--text3);">No baseline'+(s==='run'?' — no CSV distance data yet':' — log workload')+'</div>')
      + '</div>';
  }).join('');

  // Recent log table
  var recent = logs.slice().sort(function(a,b){ return new Date(b.date)-new Date(a.date); }).slice(0,10);
  var logRows = recent.length ? recent.map(function(l) {
    return '<tr style="border-top:1px solid rgba(255,255,255,0.04);">'
      + '<td style="padding:5px 4px;color:var(--text2);font-size:11px;">'+new Date(l.date+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric'})+'</td>'
      + '<td style="text-align:center;font-size:11px;">'+(l.run||'—')+'</td>'
      + '<td style="text-align:center;font-size:11px;">'+(l.throw||'—')+'</td>'
      + '<td style="text-align:center;font-size:11px;">'+(l.swing||'—')+'</td>'
      + '<td style="text-align:center;font-size:11px;">'+(l.lift||'—')+'</td>'
      + '<td style="text-align:center;font-size:11px;color:#fcd34d;">'+(l.rpe||'—')+'</td>'
      + '</tr>';
  }).join('') : '<tr><td colspan="6" style="text-align:center;padding:14px;color:var(--text3);font-size:11px;">No workload logged yet</td></tr>';

  el.innerHTML =
    '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;flex-wrap:wrap;gap:8px;">'
    + '<div style="font-size:14px;font-weight:700;color:#fff;">'+WL_ACTIVE+'</div>'
    + '<div style="display:flex;gap:6px;">'
    + '<button onclick="wlLogModal()" style="padding:6px 12px;background:rgba(74,222,128,0.15);border:1px solid rgba(74,222,128,0.3);border-radius:6px;color:#4ade80;font-size:11px;font-weight:600;cursor:pointer;">📊 Log Workload</button>'
    + '<button onclick="wlWhatIf()" style="padding:6px 12px;background:rgba(96,165,250,0.15);border:1px solid rgba(96,165,250,0.3);border-radius:6px;color:#60a5fa;font-size:11px;font-weight:600;cursor:pointer;">🧮 What-If Week</button>'
    + '</div></div>'
    + '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px;margin-bottom:16px;">' + streamCards + '</div>'
    + '<div style="background:rgba(255,255,255,0.02);border:1px solid var(--border);border-radius:10px;padding:14px;">'
    + '<div style="font-size:10px;text-transform:uppercase;letter-spacing:.5px;color:var(--text3);margin-bottom:8px;">Recent Log</div>'
    + '<table style="width:100%;border-collapse:collapse;"><thead><tr style="font-size:9px;color:var(--text3);text-transform:uppercase;">'
    + '<th style="text-align:left;padding:4px;">Date</th><th style="padding:4px;">🏃</th><th style="padding:4px;">⚾</th><th style="padding:4px;">🏏</th><th style="padding:4px;">🏋️</th><th style="padding:4px;">RPE</th></tr></thead>'
    + '<tbody>'+logRows+'</tbody></table></div>';
}

function wlLogModal() {
  if (!WL_ACTIVE) return;
  var today = wlTodayLocal();
  var modal = document.createElement('div');
  modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.85);z-index:9999;display:flex;align-items:center;justify-content:center;';
  modal.innerHTML = '<div style="background:#1a1f2e;border:1px solid rgba(255,255,255,0.1);border-radius:12px;padding:24px;width:400px;max-width:95vw;">'
    + '<div style="font-size:15px;font-weight:700;color:#fff;margin-bottom:14px;">📊 Log Workload — '+WL_ACTIVE+'</div>'
    + '<div style="display:flex;flex-direction:column;gap:10px;">'
    + '<div><label style="font-size:10px;color:var(--text3);text-transform:uppercase;display:block;margin-bottom:4px;">Date</label>'
    + '<input id="wl-log-date" type="date" value="'+today+'" style="width:100%;background:var(--bg3);border:1px solid var(--border2);border-radius:6px;padding:7px 10px;color:var(--text);font-size:12px;"></div>'
    + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">'
    + '<div><label style="font-size:10px;color:var(--text3);display:block;margin-bottom:3px;">🏃 Run (yards)</label><input id="wl-log-run" type="number" min="0" placeholder="0" style="width:100%;background:var(--bg3);border:1px solid var(--border2);border-radius:6px;padding:7px;color:var(--text);font-size:13px;"></div>'
    + '<div><label style="font-size:10px;color:var(--text3);display:block;margin-bottom:3px;">⚾ Throws</label><input id="wl-log-throw" type="number" min="0" placeholder="0" style="width:100%;background:var(--bg3);border:1px solid var(--border2);border-radius:6px;padding:7px;color:var(--text);font-size:13px;"></div>'
    + '<div><label style="font-size:10px;color:var(--text3);display:block;margin-bottom:3px;">🏏 Swings</label><input id="wl-log-swing" type="number" min="0" placeholder="0" style="width:100%;background:var(--bg3);border:1px solid var(--border2);border-radius:6px;padding:7px;color:var(--text);font-size:13px;"></div>'
    + '<div><label style="font-size:10px;color:var(--text3);display:block;margin-bottom:3px;">🏋️ Lift (lbs)</label><input id="wl-log-lift" type="number" min="0" placeholder="0" style="width:100%;background:var(--bg3);border:1px solid var(--border2);border-radius:6px;padding:7px;color:var(--text);font-size:13px;"></div>'
    + '</div>'
    + '<div><label style="font-size:10px;color:var(--text3);display:block;margin-bottom:3px;">Session RPE (1-10)</label><input id="wl-log-rpe" type="number" min="1" max="10" placeholder="6" style="width:100%;background:var(--bg3);border:1px solid var(--border2);border-radius:6px;padding:7px;color:var(--text);font-size:13px;"></div>'
    + '</div>'
    + '<div style="display:flex;gap:8px;margin-top:14px;justify-content:flex-end;">'
    + '<button onclick="this.closest(\'div[style*=fixed]\').remove()" style="padding:8px 14px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);border-radius:6px;color:#94a3b8;font-size:12px;cursor:pointer;">Cancel</button>'
    + '<button onclick="wlSaveLog(this)" style="padding:8px 18px;background:#4ade80;border:none;border-radius:6px;color:#000;font-size:12px;font-weight:700;cursor:pointer;">Save</button>'
    + '</div></div>';
  document.body.appendChild(modal);
  modal.addEventListener('click', function(e){ if(e.target===modal) modal.remove(); });
}

function wlSaveLog(btn) {
  if (!WL_ACTIVE) return;
  var entry = {
    date:  document.getElementById('wl-log-date').value,
    run:   parseFloat(document.getElementById('wl-log-run').value)   || 0,
    throw: parseFloat(document.getElementById('wl-log-throw').value) || 0,
    swing: parseFloat(document.getElementById('wl-log-swing').value) || 0,
    lift:  parseFloat(document.getElementById('wl-log-lift').value)  || 0,
    rpe:   parseFloat(document.getElementById('wl-log-rpe').value)   || 6,
  };
  wlLogs().push(entry);
  wlSaveData();
  btn.closest('div[style*="fixed"]').remove();
  wlRender();
  showStatus('✅ Workload logged');
}

// ── What-If Week Planner (live ACWR) ─────────────────────────
function wlWhatIf() {
  if (!WL_ACTIVE) return;
  var days = [];
  for (var d = 0; d < 7; d++) {
    var dt = new Date(); dt.setDate(dt.getDate() + d);
    days.push(isoDate(dt));
  }

  var rows = days.map(function(date, di) {
    var dn = new Date(date+'T12:00:00').toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'});
    return '<tr style="border-top:1px solid rgba(255,255,255,0.04);">'
      + '<td style="padding:5px 4px;font-size:10px;color:var(--text2);white-space:nowrap;">'+dn+'</td>'
      + RTP_STREAMS.map(function(s) {
          return '<td style="padding:3px;"><input type="number" min="0" placeholder="0" id="wi-'+s+'-'+di+'" oninput="wlWhatIfCalc()" style="width:58px;background:var(--bg3);border:1px solid var(--border);border-radius:4px;padding:4px;color:var(--text);font-size:11px;text-align:center;"></td>';
        }).join('')
      + '<td style="padding:3px;"><input type="number" min="1" max="10" placeholder="6" id="wi-rpe-'+di+'" oninput="wlWhatIfCalc()" style="width:38px;background:var(--bg3);border:1px solid rgba(252,211,77,0.3);border-radius:4px;padding:4px;color:#fcd34d;font-size:11px;text-align:center;"></td>'
      + '<td id="wi-proj-'+di+'" style="padding:3px 6px;font-size:10px;white-space:nowrap;">—</td>'
      + '</tr>';
  }).join('');

  var modal = document.createElement('div');
  modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.88);z-index:9999;display:flex;align-items:flex-start;justify-content:center;overflow-y:auto;padding:20px;';
  modal.id = 'wl-whatif-modal';
  modal.setAttribute('data-days', JSON.stringify(days));
  modal.innerHTML = '<div style="background:#1a1f2e;border:1px solid rgba(255,255,255,0.1);border-radius:12px;padding:24px;width:860px;max-width:98vw;">'
    + '<div style="font-size:16px;font-weight:700;color:#fff;">🧮 What-If Week — '+WL_ACTIVE+'</div>'
    + '<div style="font-size:11px;color:var(--text3);margin:4px 0 14px;">Type planned volumes — projected ACWR updates live per day per stream. Green = 0.8–1.3.</div>'
    + '<div style="overflow-x:auto;"><table style="width:100%;border-collapse:collapse;min-width:720px;">'
    + '<thead><tr style="font-size:9px;color:var(--text3);text-transform:uppercase;">'
    + '<th style="text-align:left;padding:5px 4px;">Day</th>'
    + RTP_STREAMS.map(function(s){ return '<th style="padding:5px;">'+RTP_STREAM_ICONS[s]+' '+RTP_STREAM_LABELS[s]+'</th>'; }).join('')
    + '<th style="padding:5px;">RPE</th>'
    + '<th style="padding:5px;text-align:left;">Projected ACWR</th>'
    + '</tr></thead><tbody>'+rows+'</tbody></table></div>'
    + '<div id="wi-summary" style="margin-top:12px;"></div>'
    + '<div style="display:flex;gap:8px;margin-top:14px;justify-content:flex-end;">'
    + '<button onclick="this.closest(\'div[style*=fixed]\').remove()" style="padding:8px 14px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);border-radius:6px;color:#94a3b8;font-size:12px;cursor:pointer;">Close</button>'
    + '</div></div>';
  document.body.appendChild(modal);
  modal.addEventListener('click', function(e){ if(e.target===modal) modal.remove(); });
  wlWhatIfCalc();
}

function wlWhatIfCalc() {
  var modal = document.getElementById('wl-whatif-modal');
  if (!modal) return;
  var days = JSON.parse(modal.getAttribute('data-days'));
  var logs = wlLogs();

  var planned = days.map(function(date, di) {
    var e = { date: date, rpe: parseFloat((document.getElementById('wi-rpe-'+di)||{}).value) || 6 };
    RTP_STREAMS.forEach(function(s) { e[s] = parseFloat((document.getElementById('wi-'+s+'-'+di)||{}).value) || 0; });
    return e;
  });

  // Per-day per-stream projection chips
  var projByStream = {};
  RTP_STREAMS.forEach(function(s) { projByStream[s] = wlProjectACWR(logs, planned, s); });

  days.forEach(function(date, di) {
    var cell = document.getElementById('wi-proj-'+di);
    if (!cell) return;
    cell.innerHTML = RTP_STREAMS.map(function(s) {
      var a = projByStream[s][di].acwr;
      if (a === null) return '';
      var col = (a >= WL_BAND[0] && a <= WL_BAND[1]) ? '#4ade80' : (a < WL_BAND[0] ? '#fcd34d' : '#f87171');
      return '<span style="color:'+col+';margin-right:7px;">'+RTP_STREAM_ICONS[s]+' '+a.toFixed(2)+'</span>';
    }).join('') || '<span style="color:var(--text3);">no baseline</span>';
  });

  // Summary + live recommendation for remaining zero-days
  var sumEl = document.getElementById('wi-summary');
  if (!sumEl) return;
  var recs = [];
  RTP_STREAMS.forEach(function(s) {
    var endAcwr = projByStream[s][days.length-1].acwr;
    if (endAcwr === null) return;
    var col = (endAcwr >= WL_BAND[0] && endAcwr <= WL_BAND[1]) ? '#4ade80' : (endAcwr < WL_BAND[0] ? '#fcd34d' : '#f87171');
    var status = endAcwr > WL_BAND[1] ? '⚠ over — reduce volume' : endAcwr < WL_BAND[0] ? '↓ undertraining' : '✓ in band';
    // Recommendation: safe range for the first day still at 0
    var zeroDay = null;
    for (var di = 0; di < days.length; di++) { if ((planned[di][s]||0) === 0) { zeroDay = di; break; } }
    var recTxt = '';
    if (zeroDay !== null) {
      var r = wlSafeRange(logs, planned, s, days[zeroDay], planned[zeroDay].rpe);
      if (r) recTxt = ' · next open day ('+new Date(days[zeroDay]+'T12:00:00').toLocaleDateString('en-US',{weekday:'short'})+'): safe '+r.minVol+'–'+r.maxVol+' '+RTP_STREAM_UNITS[s];
    }
    recs.push('<div style="font-size:11px;padding:4px 0;">'+RTP_STREAM_ICONS[s]+' <b style="color:'+col+';">'+endAcwr.toFixed(2)+'</b> end-of-week <span style="color:'+col+';">'+status+'</span><span style="color:var(--text3);">'+recTxt+'</span></div>');
  });
  sumEl.innerHTML = recs.length
    ? '<div style="background:rgba(255,255,255,0.02);border:1px solid var(--border);border-radius:8px;padding:10px 12px;">'+recs.join('')+'</div>'
    : '<div style="font-size:11px;color:var(--text3);">Log actual workload first to establish a chronic baseline for projections.</div>';
}

// ── RTP integration: live projection in Plan Week ────────────
function rtpLiveProj() {
  var box = document.getElementById('pproj');
  var p = RTP_ACTIVE_PROTOCOL;
  if (!box || !p) return;
  var daysAttr = box.getAttribute('data-days');
  if (!daysAttr) return;
  var days = JSON.parse(daysAttr);

  var actualLogs = [];
  (p.phases||[]).forEach(function(ph){ (ph.workloadLog||[]).forEach(function(l){ actualLogs.push(l); }); });

  var planned = days.map(function(date, di) {
    var e = { date: date, rpe: parseFloat((document.getElementById('prpe-'+di)||{}).value) || 6 };
    e.run   = parseFloat((document.getElementById('prun-'+di)||{}).value)   || 0;
    e.throw = parseFloat((document.getElementById('pthrow-'+di)||{}).value) || 0;
    e.swing = parseFloat((document.getElementById('pswing-'+di)||{}).value) || 0;
    e.lift  = parseFloat((document.getElementById('plift-'+di)||{}).value)  || 0;
    return e;
  });

  var html = RTP_STREAMS.map(function(s) {
    var proj = wlProjectACWR(actualLogs, planned, s);
    var chips = proj.map(function(pr, i) {
      if (pr.acwr === null) return '';
      var col = (pr.acwr >= WL_BAND[0] && pr.acwr <= WL_BAND[1]) ? '#4ade80' : (pr.acwr < WL_BAND[0] ? '#fcd34d' : '#f87171');
      var dn = new Date(pr.date+'T12:00:00').toLocaleDateString('en-US',{weekday:'short'});
      return '<span style="display:inline-block;margin-right:6px;font-size:10px;color:'+col+';">'+dn+' '+pr.acwr.toFixed(2)+'</span>';
    }).join('');
    return '<div style="padding:3px 0;font-size:11px;"><span style="display:inline-block;width:80px;color:var(--text2);">'+RTP_STREAM_ICONS[s]+' '+RTP_STREAM_LABELS[s]+'</span>'+(chips||'<span style="font-size:10px;color:var(--text3);">no baseline</span>')+'</div>';
  }).join('');

  box.innerHTML = '<div style="font-size:9px;font-weight:700;color:var(--text3);text-transform:uppercase;letter-spacing:.5px;margin-bottom:6px;">Live projected ACWR per day (green = 0.8–1.3)</div>' + html;
}

// ── Link Program Builder program to RTP phase ────────────────
function rtpLinkProgram() {
  var p = RTP_ACTIVE_PROTOCOL;
  if (!p) return;
  var linkIdx = p._viewPhase != null ? p._viewPhase : p.currentPhase;

  // Get saved programs for this athlete
  var athleteProgs = (typeof SAVED_PROGRAMS !== 'undefined' ? SAVED_PROGRAMS : [])
    .filter(function(pr){ return !pr.isTemplate; });

  if (!athleteProgs.length) {
    showStatus('No saved programs. Build one in Program Builder first.');
    return;
  }

  var options = athleteProgs.map(function(pr, i) {
    return '<option value="'+pr.id+'">'+pr.name+' ('+( pr.athlete||'Sandbox')+')</option>';
  }).join('');

  var modal = document.createElement('div');
  modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.85);z-index:9999;display:flex;align-items:center;justify-content:center;';
  modal.innerHTML = '<div style="background:#1a1f2e;border:1px solid rgba(255,255,255,0.1);border-radius:12px;padding:24px;width:420px;max-width:95vw;">'
    + '<div style="font-size:15px;font-weight:700;color:#fff;margin-bottom:4px;">🔗 Link Program to Phase</div>'
    + '<div style="font-size:11px;color:var(--text3);margin-bottom:16px;">'+p.phases[linkIdx].name+'</div>'
    + '<div style="margin-bottom:14px;">'
    + '<label style="font-size:10px;color:var(--text3);text-transform:uppercase;letter-spacing:.5px;display:block;margin-bottom:5px;">Select Program</label>'
    + '<select id="rtp-link-prog-sel" style="width:100%;background:var(--bg3);border:1px solid var(--border2);border-radius:6px;padding:8px 10px;color:var(--text);font-size:13px;">'
    + options + '</select></div>'
    + '<div style="font-size:11px;color:var(--text2);background:rgba(96,165,250,0.08);border:1px solid rgba(96,165,250,0.2);border-radius:6px;padding:10px;margin-bottom:14px;">'
    + 'Linking a program to this phase will let you assign it directly to the athlete from here, with phase-appropriate load restrictions applied automatically.</div>'
    + '<div style="display:flex;gap:8px;justify-content:flex-end;">'
    + '<button onclick="this.closest(\'div[style*=fixed]\').remove()" style="padding:8px 14px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);border-radius:6px;color:#94a3b8;font-size:12px;cursor:pointer;">Cancel</button>'
    + '<button onclick="rtpConfirmLinkProgram(this)" style="padding:8px 18px;background:#60a5fa;border:none;border-radius:6px;color:#000;font-size:12px;font-weight:700;cursor:pointer;">Link Program</button>'
    + '</div></div>';

  document.body.appendChild(modal);
  modal.addEventListener('click', function(e){ if(e.target===modal) modal.remove(); });
}

function rtpConfirmLinkProgram(btn) {
  var p     = RTP_ACTIVE_PROTOCOL;
  var progId = document.getElementById('rtp-link-prog-sel').value;
  var prog  = (SAVED_PROGRAMS||[]).find(function(pr){ return String(pr.id) === String(progId); });
  if (!prog || !p) return;
  var linkIdx = p._viewPhase != null ? p._viewPhase : p.currentPhase;

  p.phases[linkIdx].linkedProgramId   = String(progId);
  p.phases[linkIdx].linkedProgramName = prog.name;
  rtpSave();

  btn.closest('div[style*="fixed"]').remove();
  rtpRenderDetail();
  showStatus('✅ "'+prog.name+'" linked to '+p.phases[linkIdx].name);
}

function rtpAssignLinkedProgram() {
  var p = RTP_ACTIVE_PROTOCOL;
  if (!p) return;
  var phase = p.phases[p._viewPhase != null ? p._viewPhase : p.currentPhase];
  if (!phase.linkedProgramId) { showStatus('Link a program to this phase first'); return; }

  // Set athlete and trigger the push modal
  RTP_ACTIVE_ATHLETE = p.athlete;
  showPushProgramModal(phase.linkedProgramId);
}

function rtpOpenProtocol(athlete, id) {
  RTP_ACTIVE_ATHLETE = athlete;
  var protocols = RTP_DATA[athlete] || [];
  var protocol = protocols.find(function(p){ return String(p.id) === String(id); });
  if (!protocol) { console.warn('[rtpOpenProtocol] not found:', athlete, id); return; }
  RTP_ACTIVE_PROTOCOL = protocol;
  rtpRenderLists();
  rtpRenderDetail();
}

// Toggle the "⋯ More" overflow menu in the RTP protocol header (Build-Up,
// Link Program, Clear, Delete) — closes on an outside click.
function rtpToggleMoreMenu() {
  var menu = document.getElementById('rtp-more-menu');
  if (!menu) return;
  var show = menu.style.display === 'none';
  menu.style.display = show ? 'block' : 'none';
  if (show) {
    setTimeout(function() {
      document.addEventListener('click', function closeMenu(e) {
        var btn = document.getElementById('rtp-more-btn');
        if (menu && !menu.contains(e.target) && e.target !== btn) {
          menu.style.display = 'none';
          document.removeEventListener('click', closeMenu);
        }
      });
    }, 0);
  }
}

function rtpRenderDetail() {
  var p = RTP_ACTIVE_PROTOCOL;
  if (!p) return;
  var el = document.getElementById('rtp-detail');
  if (!el) return;

  // Guard: reset currentPhase if out of bounds
  if (!p.phases || !p.phases.length) {
    el.innerHTML = '<div style="color:#f87171;padding:20px;">No phases found. Please recreate the protocol.</div>';
    return;
  }
  if (p.currentPhase >= p.phases.length || p.currentPhase < 0) p.currentPhase = 0;
  // Which phase is being VIEWED/EDITED in this detail pane — separate from
  // p.currentPhase (the athlete's real, active phase). Lets a coach open and
  // plan a locked future phase (criteria, workload targets, linked program)
  // without that phase becoming active or gating being bypassed. Defaults to
  // the real current phase whenever nothing else has been explicitly selected.
  if (p._viewPhase === undefined || p._viewPhase === null || p._viewPhase >= p.phases.length || p._viewPhase < 0) {
    p._viewPhase = p.currentPhase;
  }

  // Migrate old phase data — ensure all required fields exist
  p.phases.forEach(function(ph) {
    if (!ph.criteria)        ph.criteria        = [];
    if (!ph.exercises)       ph.exercises       = [];
    if (!ph.workloadLog)     ph.workloadLog     = [];
    if (!ph.plannedWorkload) ph.plannedWorkload = [];
    if (ph.linkedProgramId  === undefined) ph.linkedProgramId   = null;
    if (ph.linkedProgramName=== undefined) ph.linkedProgramName = null;
    if (!ph.workload) ph.workload = { run:[0,1], throw:[0,1], swing:[0,1], lift:[0,1] };
    if (!ph.color)   ph.color    = '#6BA3F8';
    if (!ph.name)    ph.name     = 'Phase ' + (ph.index + 1);
    if (!ph.status)  ph.status   = 'active';
  });
  rtpSave();

  // Declare phase BEFORE building any HTML that references it
  var phase = p.phases[p._viewPhase] || p.phases[p.currentPhase] || p.phases[0];

  var daysIn = Math.floor((Date.now() - new Date(p.created).getTime()) / 86400000);
  var injDate = p.injuryDate ? new Date(p.injuryDate).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}) : '—';

  var viewingOtherPhase = p._viewPhase !== p.currentPhase;
  var planningBanner = viewingOtherPhase
    ? '<div style="background:rgba(96,165,250,0.1);border:1px solid rgba(96,165,250,0.3);border-radius:8px;padding:9px 12px;margin-bottom:12px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;">'
      + '<span style="font-size:11px;color:#60a5fa;">📋 Planning <b>'+phase.name+'</b>'+(phase.status==='locked'?' (locked — not yet active)':'')+' — the athlete\'s real active phase is still <b>'+p.phases[p.currentPhase].name+'</b></span>'
      + '<button onclick="p=RTP_ACTIVE_PROTOCOL;p._viewPhase=p.currentPhase;rtpRenderDetail();" style="font-size:10px;padding:4px 10px;background:rgba(96,165,250,0.15);border:1px solid rgba(96,165,250,0.3);border-radius:5px;color:#60a5fa;cursor:pointer;white-space:nowrap;">← Back to current phase</button>'
      + '</div>'
    : '';

  // Header
  var html = '<div style="margin-bottom:20px;">'
    + '<div style="display:flex;align-items:flex-start;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:10px;">'
    + '<div>'
    + '<div style="font-size:18px;font-weight:800;color:#fff;margin-bottom:2px;">'+p.athlete+'</div>'
    + '<div style="font-size:14px;color:#f87171;font-weight:600;margin-bottom:4px;">'+p.injury+'</div>'
    + '<div style="font-size:11px;color:var(--text3);">'+p.mechanism+' · '+p.severity+' · Injured: '+injDate+' · Day '+daysIn+' of RTP</div>'
    + '</div>'
    + '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;position:relative;">'
    + '<button onclick="rtpLogWorkload()" style="padding:6px 12px;background:rgba(74,222,128,0.15);border:1px solid rgba(74,222,128,0.3);border-radius:6px;color:#4ade80;font-size:11px;font-weight:600;cursor:pointer;">📊 Log Workload</button>'
    + '<button onclick="rtpPlanWorkload()" style="padding:6px 12px;background:rgba(96,165,250,0.15);border:1px solid rgba(96,165,250,0.3);border-radius:6px;color:#60a5fa;font-size:11px;font-weight:600;cursor:pointer;">📅 Plan Week</button>'
    + (phase.linkedProgramId ? '<button onclick="rtpAssignLinkedProgram()" style="padding:6px 12px;background:rgba(252,211,77,0.15);border:1px solid rgba(252,211,77,0.3);border-radius:6px;color:#fcd34d;font-size:11px;font-weight:600;cursor:pointer;">👤 Assign: '+phase.linkedProgramName+'</button>' : '')
    + '<button onclick="rtpToggleMoreMenu()" id="rtp-more-btn" title="More actions" style="padding:6px 11px;background:rgba(255,255,255,0.05);border:1px solid var(--border);border-radius:6px;color:var(--text3);font-size:14px;font-weight:700;cursor:pointer;line-height:1;">⋯</button>'
    + '<div id="rtp-more-menu" style="display:none;position:absolute;top:100%;right:0;margin-top:6px;background:#1a1f2e;border:1px solid rgba(255,255,255,0.12);border-radius:8px;padding:6px;min-width:180px;z-index:50;box-shadow:0 8px 24px rgba(0,0,0,0.45);">'
    +   '<button onclick="rtpToggleMoreMenu();rtpBuildUpPlan()" style="display:block;width:100%;text-align:left;padding:8px 10px;background:none;border:none;border-radius:5px;color:#fcd34d;font-size:12px;cursor:pointer;">📈 Build-Up Plan</button>'
    +   '<button onclick="rtpToggleMoreMenu();rtpLinkProgram()" style="display:block;width:100%;text-align:left;padding:8px 10px;background:none;border:none;border-radius:5px;color:#a78bfa;font-size:12px;cursor:pointer;">🔗 Link Program</button>'
    +   '<div style="height:1px;background:rgba(255,255,255,0.08);margin:5px 2px;"></div>'
    +   '<button onclick="rtpToggleMoreMenu();rtpClearProtocol()" style="display:block;width:100%;text-align:left;padding:8px 10px;background:none;border:none;border-radius:5px;color:#a78bfa;font-size:12px;cursor:pointer;">✓ Mark Cleared</button>'
    +   '<button onclick="rtpToggleMoreMenu();rtpDeleteProtocol()" style="display:block;width:100%;text-align:left;padding:8px 10px;background:none;border:none;border-radius:5px;color:#f87171;font-size:12px;cursor:pointer;">🗑 Delete Protocol</button>'
    + '</div>'
    + '</div>'
    + '</div>';

  html += planningBanner;

  // Phase progress bar — every phase is clickable now, including locked
  // ones, so a coach can open and plan ahead. Locked phases just can't be
  // reached by rtpAdvancePhase until their criteria are actually met; that
  // gating is unaffected by what's merely being viewed here.
  html += '<div style="display:flex;gap:4px;margin-bottom:16px;">';
  p.phases.forEach(function(ph, i) {
    var active   = i === p.currentPhase;
    var viewing  = i === p._viewPhase;
    var done     = ph.status === 'complete';
    var locked   = ph.status === 'locked';
    var label    = done ? '✓' : locked ? '🔒' : ('P'+(i+1));
    var hint     = (ph.name || 'Phase '+(i+1)) + (done ? ' — complete' : locked ? ' — locked (click to plan ahead — won\'t activate it)' : active ? ' — current phase' : '');
    html += '<div onclick="rtpSelectPhase('+i+')" title="'+hint+'" style="flex:1;cursor:pointer;">'
      + '<div style="height:6px;border-radius:3px;background:'+(done?ph.color:active?ph.color:'rgba(255,255,255,0.08)')+';opacity:'+(locked?0.45:1)+';'+(viewing&&!active?'outline:2px solid rgba(96,165,250,0.6);outline-offset:1px;':'')+'"></div>'
      + '<div style="font-size:9px;color:'+(active?ph.color:done?'#4ade80':viewing?'#60a5fa':'var(--text3)')+';margin-top:3px;text-align:center;font-weight:'+(active||viewing?700:400)+';">'+label+'</div>'
      + '</div>';
  });
  html += '</div></div>';

  // Build-up plan (if one exists)
  html += rtpRenderBuildPlanSection(p);

  // Active phase detail
  html += '<div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:16px;">';

  // Criteria checklist
  html += '<div style="background:rgba(255,255,255,0.02);border:1px solid var(--border);border-radius:10px;padding:14px;">'
    + '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">'
    + '<div style="font-size:11px;font-weight:700;color:#fff;">'+phase.name+'</div>'
    + '<button onclick="rtpEditPhase()" style="font-size:10px;padding:3px 10px;background:rgba(96,165,250,0.1);border:1px solid rgba(96,165,250,0.3);border-radius:4px;color:#60a5fa;cursor:pointer;">✎ Edit Phase</button>'
    + '</div>'
    + '<div style="font-size:10px;text-transform:uppercase;letter-spacing:.5px;color:var(--text3);margin-bottom:8px;">✅ Phase Criteria</div>';

  phase.criteria.forEach(function(c, ci) {
    html += '<div style="display:flex;align-items:flex-start;gap:8px;padding:7px 0;border-bottom:1px solid rgba(255,255,255,0.04);">'
      + '<div onclick="rtpToggleCriteria('+(p._viewPhase!=null?p._viewPhase:p.currentPhase)+','+ci+')" style="width:18px;height:18px;border-radius:4px;flex-shrink:0;cursor:pointer;display:flex;align-items:center;justify-content:center;font-size:11px;'
      + (c.met ? 'background:rgba(74,222,128,0.2);border:1px solid rgba(74,222,128,0.4);color:#4ade80;' : 'background:rgba(255,255,255,0.05);border:1px solid var(--border2);color:transparent;')+'">✓</div>'
      + '<div style="flex:1;">'
      + '<div style="font-size:11px;color:'+(c.met?'#4ade80':'var(--text)')+';text-decoration:'+(c.met?'line-through':'none')+';">'+c.text+'</div>'
      + (c.metAt ? '<div style="font-size:9px;color:var(--text3);margin-top:1px;">Met '+new Date(c.metAt).toLocaleDateString()+'</div>' : '')
      + '</div></div>';
  });

  var metCount = phase.criteria.filter(function(c){ return c.met; }).length;
  var allMet   = metCount === phase.criteria.length;

  // Recommended exercises for this phase
  if (phase.exercises && phase.exercises.length) {
    html += '<div style="margin-top:10px;padding-top:10px;border-top:1px solid rgba(255,255,255,0.06);">'
      + '<div style="font-size:9px;color:var(--text3);text-transform:uppercase;letter-spacing:.5px;margin-bottom:5px;">Recommended Exercises</div>'
      + phase.exercises.map(function(ex){ return '<div style="font-size:10px;color:var(--text2);padding:2px 0;">· '+ex+'</div>'; }).join('')
      + '</div>';
  }

  // Advance Phase only makes sense for the REAL current phase — advancing
  // while looking at a different (planned-ahead) phase would move progress
  // for a phase that isn't even on screen.
  html += '<div style="margin-top:10px;display:flex;justify-content:space-between;align-items:center;">'
    + '<div style="font-size:10px;color:var(--text3);">'+metCount+' / '+phase.criteria.length+' criteria met</div>'
    + (viewingOtherPhase
      ? '<div style="font-size:9px;color:var(--text3);font-style:italic;">Switch to the current phase to advance</div>'
      : (p.currentPhase < p.phases.length - 1
        ? '<button onclick="rtpAdvancePhase()" '+(allMet?'':'disabled title="Meet all criteria first"')+' style="padding:5px 12px;background:'+(allMet?'rgba(74,222,128,0.2)':'rgba(255,255,255,0.05)')+';border:1px solid '+(allMet?'rgba(74,222,128,0.4)':'var(--border)')+';border-radius:6px;color:'+(allMet?'#4ade80':'var(--text3)')+';font-size:10px;font-weight:600;cursor:'+(allMet?'pointer':'not-allowed')+';">Advance Phase →</button>'
        : (allMet ? '<button onclick="rtpClearProtocol()" style="padding:5px 12px;background:rgba(167,139,250,0.2);border:1px solid rgba(167,139,250,0.4);border-radius:6px;color:#a78bfa;font-size:10px;font-weight:700;cursor:pointer;">✓ Mark Cleared</button>' : '')))
    + '</div>'
    + '</div>';

  // Workload targets + ACWR
  html += '<div style="background:rgba(255,255,255,0.02);border:1px solid var(--border);border-radius:10px;padding:14px;">'
    + '<div style="font-size:10px;text-transform:uppercase;letter-spacing:.5px;color:var(--text3);margin-bottom:10px;">📈 Workload Targets & ACWR</div>';

  RTP_STREAMS.forEach(function(stream) {
    var target  = phase.workload[stream];
    var acwr    = rtpCalcACWR(p, stream);
    var inRange = acwr >= target[0] && acwr <= target[1];
    var pct     = target[1] > 0 ? Math.min(100, (acwr / target[1]) * 100) : 0;
    var color   = acwr === 0 && target[0] === 0 ? '#4ade80' :
                  acwr < target[0] ? '#fcd34d' :
                  inRange ? '#4ade80' : '#f87171';

    html += '<div style="margin-bottom:10px;">'
      + '<div style="display:flex;justify-content:space-between;margin-bottom:4px;">'
      + '<div style="font-size:11px;color:var(--text2);">'+RTP_STREAM_ICONS[stream]+' '+RTP_STREAM_LABELS[stream]+'</div>'
      + '<div style="font-size:11px;font-weight:700;color:'+color+';">ACWR '+acwr.toFixed(2)+'</div>'
      + '</div>'
      + '<div style="height:5px;background:rgba(255,255,255,0.06);border-radius:3px;position:relative;">'
      + '<div style="position:absolute;top:0;bottom:0;left:'+Math.round(target[0]*100)+'%;right:'+(100-Math.round(target[1]*100))+'%;background:rgba(74,222,128,0.2);border-radius:3px;"></div>'
      + '<div style="height:100%;border-radius:3px;background:'+color+';width:'+pct.toFixed(0)+'%;transition:width .3s;"></div>'
      + '</div>'
      + '<div style="font-size:9px;color:var(--text3);margin-top:2px;">Target: '+target[0]+' – '+target[1]+'</div>'
      + '</div>';
  });
  html += '</div>';

  html += '</div>'; // close grid

  // Recent workload log
  var allLogs = [];
  p.phases.forEach(function(ph, phIdx){ (ph.workloadLog||[]).forEach(function(l, logIdx){ allLogs.push({ log: l, phIdx: phIdx, logIdx: logIdx }); }); });
  allLogs.sort(function(a,b){ return safeParseDate(b.log.date)-safeParseDate(a.log.date); });
  var recentLogs = allLogs.slice(0,7);

  html += '<div style="background:rgba(255,255,255,0.02);border:1px solid var(--border);border-radius:10px;padding:14px;">'
    + '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">'
    + '<div style="font-size:10px;text-transform:uppercase;letter-spacing:.5px;color:var(--text3);">Recent Workload Log</div>'
    + '<button onclick="rtpLogWorkload()" style="font-size:10px;padding:3px 10px;background:rgba(74,222,128,0.1);border:1px solid rgba(74,222,128,0.3);border-radius:4px;color:#4ade80;cursor:pointer;">＋ Log today</button>'
    + '</div>';

  if (!recentLogs.length) {
    html += '<div style="font-size:11px;color:var(--text3);text-align:center;padding:12px;">No workload logged yet</div>';
  } else {
    html += '<table style="width:100%;border-collapse:collapse;font-size:11px;">'
      + '<tr style="color:var(--text3);font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:.4px;">'
      + '<th style="text-align:left;padding:4px 0;">Date</th>'
      + '<th style="text-align:center;padding:4px;">🏃 Run</th>'
      + '<th style="text-align:center;padding:4px;">⚾ Throw</th>'
      + '<th style="text-align:center;padding:4px;">🏏 Swing</th>'
      + '<th style="text-align:center;padding:4px;">🏋️ Lift</th>'
      + '<th style="text-align:center;padding:4px;">RPE</th>'
      + '<th style="width:24px;"></th>'
      + '</tr>';
    recentLogs.forEach(function(item) {
      var log = item.log;
      html += '<tr style="border-top:1px solid rgba(255,255,255,0.04);cursor:pointer;" onclick="rtpLogWorkload('+item.phIdx+','+item.logIdx+')" title="Click to edit or delete">'
        + '<td style="padding:5px 0;color:var(--text2);">'+fmtDate(log.date)+'</td>'
        + '<td style="text-align:center;color:var(--text);">'+(log.run||'—')+'</td>'
        + '<td style="text-align:center;color:var(--text);">'+(log.throw||'—')+'</td>'
        + '<td style="text-align:center;color:var(--text);">'+(log.swing||'—')+'</td>'
        + '<td style="text-align:center;color:var(--text);">'+(log.lift||'—')+'</td>'
        + '<td style="text-align:center;color:#fcd34d;">'+(log.rpe||'—')+'</td>'
        + '<td style="text-align:center;color:var(--text3);font-size:10px;">✎</td>'
        + '</tr>';
    });
    html += '</table>';
  }
  html += '</div>';

  el.innerHTML = html;
}

function rtpCalcACWR(protocol, stream) {
  // Collect all workload log entries across all phases
  var allLogs = [];
  (protocol.phases||[]).forEach(function(ph){
    (ph.workloadLog||[]).forEach(function(l){ allLogs.push(l); });
  });
  if (!allLogs.length) return 0;

  var now = Date.now();
  var day7  = now - 7  * 86400000;
  var day28 = now - 28 * 86400000;

  // Session load = volume × RPE (Foster method)
  function sessionLoad(log) {
    var vol = parseFloat(log[stream]) || 0;
    var rpe = parseFloat(log.rpe) || 5;
    return vol * rpe;
  }

  var acute   = allLogs.filter(function(l){ return new Date(l.date).getTime() >= day7; })
                       .reduce(function(s,l){ return s + sessionLoad(l); }, 0);
  var chronic = allLogs.filter(function(l){ return new Date(l.date).getTime() >= day28; })
                       .reduce(function(s,l){ return s + sessionLoad(l); }, 0) / 4;

  if (!chronic) return 0;
  return parseFloat((acute / chronic).toFixed(2));
}

function rtpToggleCriteria(phaseIdx, criteriaIdx) {
  var p = RTP_ACTIVE_PROTOCOL;
  if (!p) return;
  var c = p.phases[phaseIdx].criteria[criteriaIdx];
  c.met   = !c.met;
  c.metAt = c.met ? new Date().toISOString() : null;
  rtpSave();
  rtpRenderDetail();
}

function rtpAdvancePhase() {
  var p = RTP_ACTIVE_PROTOCOL;
  if (!p || p.currentPhase >= p.phases.length - 1) return;
  var allMet = p.phases[p.currentPhase].criteria.every(function(c){ return c.met; });
  if (!allMet) { showStatus('All criteria must be met before advancing'); return; }

  p.phases[p.currentPhase].status      = 'complete';
  p.phases[p.currentPhase].completedAt = new Date().toISOString();
  p.currentPhase++;
  p.phases[p.currentPhase].status    = 'active';
  p.phases[p.currentPhase].startedAt = new Date().toISOString();
  p._viewPhase = p.currentPhase; // follow the view to the newly-active phase

  rtpSave();
  rtpRenderLists();
  rtpRenderDetail();
  showStatus('✅ Advanced to ' + p.phases[p.currentPhase].name);
}

function rtpSelectPhase(idx) {
  var p = RTP_ACTIVE_PROTOCOL;
  if (!p || !p.phases[idx]) return;
  // Selecting a phase here only changes what's being VIEWED/planned — it
  // never touches p.currentPhase (the athlete's real active phase), so
  // opening a locked future phase to plan it can't accidentally activate it
  // or bypass the real progression gating in rtpAdvancePhase.
  p._viewPhase = idx;
  rtpRenderDetail();
}

function rtpDeleteProtocol() {
  var p = RTP_ACTIVE_PROTOCOL;
  if (!p) return;
  if (!confirm('Delete this protocol for ' + p.athlete + '? This cannot be undone.')) return;
  RTP_DATA[p.athlete] = (RTP_DATA[p.athlete] || []).filter(function(pr){ return pr.id !== p.id; });
  RTP_ACTIVE_PROTOCOL = null;
  rtpSave();
  rtpRenderLists();
  document.getElementById('rtp-detail').innerHTML = '<div style="text-align:center;padding:60px 20px;color:var(--text3);"><div style="font-size:40px;margin-bottom:12px;">🩺</div><div>Protocol deleted</div></div>';
  showStatus('Protocol deleted');
}

function rtpClearProtocol() {
  var p = RTP_ACTIVE_PROTOCOL;
  if (!p) return;
  if (!confirm('Mark ' + p.athlete + ' as cleared and archive this protocol?')) return;
  p.status    = 'cleared';
  p.clearedAt = new Date().toISOString();
  rtpSave();
  rtpRenderLists();
  rtpRenderDetail();
  showStatus('✅ ' + p.athlete + ' marked as cleared');
}

function rtpLogWorkload(editPhaseIdx, editLogIdx) {
  var p = RTP_ACTIVE_PROTOCOL;
  if (!p) return;

  var isEdit = editPhaseIdx != null && editLogIdx != null;
  var existing = isEdit ? (p.phases[editPhaseIdx].workloadLog || [])[editLogIdx] : null;
  if (isEdit && !existing) { showStatus('⚠️ Could not find that log entry'); return; }

  var modal = document.createElement('div');
  modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.85);z-index:9999;display:flex;align-items:center;justify-content:center;';

  var today = wlTodayLocal();
  var v = existing || {};

  modal.innerHTML = '<div style="background:#1a1f2e;border:1px solid rgba(255,255,255,0.1);border-radius:12px;padding:24px;width:420px;max-width:95vw;">'
    + '<div style="font-size:15px;font-weight:700;color:#fff;margin-bottom:4px;">'+(isEdit?'✎ Edit':'📊 Log')+' Workload — '+p.athlete+'</div>'
    + '<div style="font-size:11px;color:var(--text3);margin-bottom:16px;">Phase '+((isEdit?editPhaseIdx:p.currentPhase)+1)+' · '+p.phases[isEdit?editPhaseIdx:p.currentPhase].name+'</div>'
    + '<div style="display:flex;flex-direction:column;gap:10px;">'
    + '<div><label style="font-size:10px;color:var(--text3);text-transform:uppercase;letter-spacing:.5px;display:block;margin-bottom:4px;">Date</label>'
    + '<input id="rtp-log-date" type="date" value="'+(v.date||today)+'" style="width:100%;background:var(--bg3);border:1px solid var(--border2);border-radius:6px;padding:7px 10px;color:var(--text);font-size:12px;"></div>'
    + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">'
    + rtpLogField('run',   '🏃 Running (yards)',  'Sprint + tempo yards', v.run)
    + rtpLogField('throw', '⚾ Throwing (throws)', 'Total throws all sources', v.throw)
    + rtpLogField('swing', '🏏 Swings',            'Tee + front toss + BP + game', v.swing)
    + rtpLogField('lift',  '🏋️ Lifting (lbs)',     'Total tonnage (sets×reps×load)', v.lift)
    + '</div>'
    + '<div><label style="font-size:10px;color:var(--text3);text-transform:uppercase;letter-spacing:.5px;display:block;margin-bottom:4px;">Session RPE (1-10)</label>'
    + '<input id="rtp-log-rpe" type="number" min="1" max="10" placeholder="6" value="'+(v.rpe||'')+'" style="width:100%;background:var(--bg3);border:1px solid var(--border2);border-radius:6px;padding:7px 10px;color:var(--text);font-size:13px;"></div>'
    + '<div><label style="font-size:10px;color:var(--text3);text-transform:uppercase;letter-spacing:.5px;display:block;margin-bottom:4px;">Notes</label>'
    + '<input id="rtp-log-notes" placeholder="Any soreness, movement observations..." value="'+(v.notes||'').replace(/"/g,'&quot;')+'" style="width:100%;background:var(--bg3);border:1px solid var(--border2);border-radius:6px;padding:7px 10px;color:var(--text);font-size:12px;"></div>'
    + '</div>'
    + '<div style="display:flex;gap:8px;margin-top:16px;justify-content:'+(isEdit?'space-between':'flex-end')+';">'
    + (isEdit ? '<button onclick="rtpDeleteWorkloadLog('+editPhaseIdx+','+editLogIdx+',this)" style="padding:8px 14px;background:rgba(239,68,68,0.1);border:1px solid rgba(239,68,68,0.3);border-radius:6px;color:#f87171;font-size:12px;cursor:pointer;">🗑 Delete</button>' : '')
    + '<div style="display:flex;gap:8px;">'
    + '<button onclick="this.closest(\'div[style*=fixed]\').remove()" style="padding:8px 14px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);border-radius:6px;color:#94a3b8;font-size:12px;cursor:pointer;">Cancel</button>'
    + '<button onclick="rtpSaveWorkloadLog(this,'+(isEdit?editPhaseIdx:'null')+','+(isEdit?editLogIdx:'null')+')" style="padding:8px 18px;background:#4ade80;border:none;border-radius:6px;color:#000;font-size:12px;font-weight:700;cursor:pointer;">'+(isEdit?'Save Changes':'Save Log')+'</button>'
    + '</div></div></div>';

  document.body.appendChild(modal);
  modal.addEventListener('click', function(e){ if(e.target===modal) modal.remove(); });
}

function rtpLogField(id, label, hint, value) {
  return '<div><label style="font-size:10px;color:var(--text3);text-transform:uppercase;letter-spacing:.4px;display:block;margin-bottom:3px;">'+label+'</label>'
    + '<input id="rtp-log-'+id+'" type="number" min="0" placeholder="0" value="'+(value||'')+'" style="width:100%;background:var(--bg3);border:1px solid var(--border2);border-radius:6px;padding:7px 10px;color:var(--text);font-size:13px;">'
    + '<div style="font-size:9px;color:var(--text3);margin-top:2px;">'+hint+'</div></div>';
}

function rtpSaveWorkloadLog(btn, editPhaseIdx, editLogIdx) {
  var p = RTP_ACTIVE_PROTOCOL;
  if (!p) return;
  var entry = {
    date:  document.getElementById('rtp-log-date').value,
    run:   parseFloat(document.getElementById('rtp-log-run').value)   || 0,
    throw: parseFloat(document.getElementById('rtp-log-throw').value) || 0,
    swing: parseFloat(document.getElementById('rtp-log-swing').value) || 0,
    lift:  parseFloat(document.getElementById('rtp-log-lift').value)  || 0,
    rpe:   parseFloat(document.getElementById('rtp-log-rpe').value)   || 5,
    notes: document.getElementById('rtp-log-notes').value,
  };
  var isEdit = editPhaseIdx != null && editLogIdx != null;
  if (isEdit) {
    p.phases[editPhaseIdx].workloadLog[editLogIdx] = entry;
  } else {
    if (!p.phases[p.currentPhase].workloadLog) p.phases[p.currentPhase].workloadLog = [];
    p.phases[p.currentPhase].workloadLog.push(entry);
  }
  rtpSave();
  btn.closest('div[style*="fixed"]').remove();
  rtpRenderDetail();
  showStatus((isEdit?'✅ Updated workload log for ':'✅ Workload logged for ') + new Date(entry.date).toLocaleDateString());
}

function rtpDeleteWorkloadLog(phaseIdx, logIdx, btn) {
  var p = RTP_ACTIVE_PROTOCOL;
  if (!p) return;
  if (!confirm('Delete this workload log entry? This cannot be undone.')) return;
  p.phases[phaseIdx].workloadLog.splice(logIdx, 1);
  rtpSave();
  if (btn) { var m = btn.closest('div[style*="fixed"]'); if (m) m.remove(); }
  rtpRenderDetail();
  showStatus('🗑 Workload log entry deleted');
}

// Initialize RTP when tab is opened
var _rtpInited = false;
function switchProgTab(tab, btn) {
  document.querySelectorAll('.prog-tab').forEach(t => { t.style.display='none'; t.classList.remove('active'); });
  document.querySelectorAll('#page-program .tab-btn').forEach(b => b.classList.remove('active'));
  const el = document.getElementById('prog-tab-'+tab);
  if (el) { el.style.display = (tab==='grid') ? 'flex' : 'block'; el.classList.add('active'); }
  if (btn && btn.classList) btn.classList.add('active');
  if (tab === 'library') renderLibrary();
  if (tab === '1rm') render1RMTable();
  if (tab === 'session') { calcLoad(); initTemplateContextDropdown(); }
  if (tab === 'grid' || tab === 'perio') initTemplateContextDropdown();
  if (tab === 'grid') initGridBuilder();
  if (tab === 'perio') initPeriodization();
  if (tab === 'rtp') { if (!_rtpInited) { rtpInit(); _rtpInited = true; } else { rtpRenderLists(); } }
  if (tab === 'workload') { wlInit(); }
  if (tab === 'annual') { initAnnualPlan(); }
}

try {
  init();
  loadCubsSchedule();
  initWithSupabase();
} catch(e) {
  document.body.innerHTML = '<div style="color:red;padding:20px;font-size:14px;"><b>STARTUP ERROR:</b><pre>' + (e.stack||e.message) + '</pre></div>';
}




