// js/app/10-1rm-exercise-library.js — part 10 of 21 of the dashboard core, split out of index.html
// Load order matters: index.html loads js/app/01 … 21 in order, where the inline script used to be.
// ══════════════════════════════════════════════
// 1RM DATABASE
// ══════════════════════════════════════════════

// All trackable lifts (matches Boyd Athlete Profile sheet)
const RM_LIFTS = [
  'Back Squat','Front Squat','Safety Bar Squat','Box Squat','Trap Bar DL',
  'Conventional DL','RDL','BB Split Squat','Goblet Squat',
  'BB Bench Press','DB Bench Press','Incline DB Press','BB Floor Press',
  'BB OH Press','Push Press','Landmine Press',
  'BB Row','DB SA Row','Lat Pulldown','Pull Up (weighted)',
  'Power Clean','Hang Clean','Trap Bar Jump','Sled Push',
  'Nordic Curl','Glute-Ham Raise'
];

// Per-athlete 1RM store: { 'Nico Hoerner': { 'Back Squat': 315, ... } }
const ATHLETE_1RM = {};
const RM_KEY = 'cubs_sc_1rm_v1';

function persist1RM() {
  try { localStorage.setItem(RM_KEY, JSON.stringify(ATHLETE_1RM)); } catch(e) {}
  if (typeof syncToSupabase === 'function') setTimeout(syncToSupabase, 1000);   // back up to the cloud right away
}

function load1RM() {
  try {
    const saved = localStorage.getItem(RM_KEY);
    if (saved) Object.assign(ATHLETE_1RM, JSON.parse(saved));
  } catch(e) {}
}

function get1RM(athlete, lift) {
  return (ATHLETE_1RM[athlete] && ATHLETE_1RM[athlete][lift]) || null;
}

function calcMROUND(pct, oneRM, roundTo=5) {
  if (!oneRM) return null;
  const raw = (pct / 100) * oneRM;
  return Math.round(raw / roundTo) * roundTo;
}

function render1RMTable() {
  const athlete = document.getElementById('rm-athlete-select').value;
  const wrap = document.getElementById('rm-table-wrap');
  if (!wrap) return;
  if (!ATHLETE_1RM[athlete]) ATHLETE_1RM[athlete] = {};
  wrap.innerHTML = RM_LIFTS.map(lift => {
    const val = ATHLETE_1RM[athlete][lift] || '';
    return `<div style="background:var(--bg3);border-radius:var(--radius-sm);padding:12px;">
      <div style="font-size:10px;text-transform:uppercase;letter-spacing:0.5px;color:var(--text3);margin-bottom:6px;">${lift}</div>
      <div style="display:flex;align-items:center;gap:8px;">
        <input type="number" class="control-input" data-lift="${lift}"
          value="${val}" placeholder="lbs" min="0" max="2000" step="5"
          oninput="previewLoad(this,'${jsq(lift)}','${jsq(athlete)}')"
          style="font-size:14px;font-family:\'DM Mono\',monospace;padding:6px 10px;flex:1;">
        <span style="font-size:10px;color:var(--text3);">lbs</span>
      </div>
      <div class="rm-preview-${lift.replace(/[^a-z]/gi,'_')}" style="font-size:10px;color:var(--cubs-light-blue);margin-top:4px;min-height:14px;"></div>
    </div>`;
  }).join('');

  // Populate lift key dropdown in modal
  const mlk = document.getElementById('modal-liftkey');
  if (mlk) {
    mlk.innerHTML = '<option value="">— None (no load) —</option>' +
      '<option value="Body Weight">⚖️ Body Weight (% of current BW)</option>' +
      RM_LIFTS.map(l=>`<option value="${l}">${l}</option>`).join('');
  }
  const mrp = document.getElementById('modal-rmparent');
  if (mrp) {
    mrp.innerHTML = '<option value="">— Default —</option>' +
      '<option value="Body Weight">⚖️ Body Weight</option>' +
      RM_LIFTS.map(l=>`<option value="${l}">${l}</option>`).join('');
  }
  // Populate calc lift
  const cl = document.getElementById('calc-lift');
  if (cl) {
    cl.innerHTML = RM_LIFTS.map(l=>`<option value="${l}">${l}</option>`).join('');
  }
  update1RMStrip(athlete);
}

function previewLoad(input, lift, athlete) {
  const val = parseInt(input.value);
  if (!ATHLETE_1RM[athlete]) ATHLETE_1RM[athlete] = {};
  ATHLETE_1RM[athlete][lift] = val || null;
  const cls = 'rm-preview-'+lift.replace(/[^a-z]/gi,'_');
  const el = input.closest('div').parentElement.querySelector('.'+cls);
  if (el && val) {
    const p80 = calcMROUND(80, val);
    const p85 = calcMROUND(85, val);
    const p90 = calcMROUND(90, val);
    el.textContent = `80%→${p80}  85%→${p85}  90%→${p90}`;
  }
}

function save1RMs() {
  const athlete = document.getElementById('rm-athlete-select').value;
  const inputs = document.querySelectorAll('#rm-table-wrap input[data-lift]');
  if (!ATHLETE_1RM[athlete]) ATHLETE_1RM[athlete] = {};
  inputs.forEach(inp => {
    const lift = inp.dataset.lift;
    const val = parseInt(inp.value);
    ATHLETE_1RM[athlete][lift] = val || null;
  });
  persist1RM();
  const msg = document.getElementById('rm-save-msg');
  msg.textContent = `✓ Saved ${Object.values(ATHLETE_1RM[athlete]).filter(Boolean).length} lifts for ${athlete}`;
  setTimeout(() => { msg.textContent = ''; }, 3000);
  update1RMStrip(athlete);
  if (typeof rmOfferRefresh === 'function') rmOfferRefresh(athlete);   // new 1RM → offer to update his live programs
}

function update1RMStrip(athlete) {
  const el = document.getElementById('oneRMStripContent');
  if (!el) return;
  const rms = ATHLETE_1RM[athlete] || {};
  const filled = Object.entries(rms).filter(([,v])=>v);
  if (!filled.length) {
    el.innerHTML = `<span style="color:var(--yellow);">⚠ No 1RM data — loads will show percentages only</span>`;
  } else {
    el.innerHTML = filled.slice(0,5).map(([l,v])=>
      `<span style="font-family:\'DM Mono\',monospace;font-size:11px;background:rgba(59,122,196,0.12);padding:2px 8px;border-radius:4px;color:var(--cubs-light-blue);">${l}: ${v} lbs</span>`
    ).join(' ') + (filled.length > 5 ? ` <span style="color:var(--text3)">+${filled.length-5} more</span>` : '');
  }
}

function calcLoad() {
  const athlete = document.getElementById('calc-athlete').value;
  const lift    = document.getElementById('calc-lift').value;
  const pct     = parseFloat(document.getElementById('calc-pct').value);
  const oneRM   = get1RM(athlete, lift);
  const res     = document.getElementById('calc-result');
  const brk     = document.getElementById('calc-breakdown');
  if (!res) return;
  if (!oneRM) {
    res.textContent = '— lbs';
    brk.textContent = `No 1RM set for ${athlete} → ${lift}`;
    return;
  }
  const load = calcMROUND(pct, oneRM);
  res.textContent = load + ' lbs';
  brk.textContent = `${pct}% × ${oneRM} lbs = ${(pct/100*oneRM).toFixed(1)} → rounded to ${load}`;
}

function onAthleteChange() {
  const athlete = document.getElementById('prog-athlete').value;
  update1RMStrip(athlete);
  // Sync rm-athlete-select
  const rmSel = document.getElementById('rm-athlete-select');
  if (rmSel) rmSel.value = athlete;
}

// ══════════════════════════════════════════════
// EXERCISE LIBRARY
// ══════════════════════════════════════════════

// Full exercise database — loaded from ExerciseDB + user additions
let EXERCISE_DB = [
  {cat:'Performance Prep',name:'Half Kneeling Hip Flexor',liftKey:'',video:'',notes:''},
  {cat:'Performance Prep',name:'A-Skip',liftKey:'',video:'',notes:''},
  {cat:'Performance Prep',name:'B-Skip',liftKey:'',video:'',notes:''},
  {cat:'Performance Prep',name:'Lateral Shuffle',liftKey:'',video:'',notes:''},
  {cat:'Performance Prep',name:'Carioca',liftKey:'',video:'',notes:''},
  {cat:'Performance Prep',name:'Backpedal',liftKey:'',video:'',notes:''},
  {cat:'Squat Variations',name:'Back Squat',liftKey:'Back Squat',video:'',notes:''},
  {cat:'Squat Variations',name:'Front Squat',liftKey:'Front Squat',video:'',notes:''},
  {cat:'Squat Variations',name:'Safety Bar Squat',liftKey:'Safety Bar Squat',video:'',notes:''},
  {cat:'Squat Variations',name:'Box Squat',liftKey:'Box Squat',video:'',notes:''},
  {cat:'Squat Variations',name:'Goblet Squat',liftKey:'',video:'',notes:''},
  {cat:'Deadlift Variations',name:'Trap Bar Deadlift',liftKey:'Trap Bar DL',video:'',notes:''},
  {cat:'Hamstring',name:'Nordic Curl',liftKey:'Nordic Curl',video:'',notes:''},
  {cat:'Hamstring',name:'Glute-Ham Raise',liftKey:'Glute-Ham Raise',video:'',notes:''},
  {cat:'Calf Ankle',name:'Seated Calf Raise',liftKey:'',video:'',notes:''},
  {cat:'Hip ABD_ADD',name:'Copenhagen Plank',liftKey:'',video:'',notes:''},
  {cat:'UB Horizontal Push',name:'Incline DB Press',liftKey:'Incline DB Press',video:'',notes:''},
  {cat:'UB Horizontal Push',name:'Push-Up',liftKey:'',video:'',notes:''},
  {cat:'UB Horizontal Push',name:'DB Floor Press',liftKey:'DB Bench Press',video:'',notes:''},
  {cat:'UB Horizontal Push',name:'DB SA Bench Press',liftKey:'DB Bench Press',video:'',notes:'2×30s reps each'},
  {cat:'UB Vertical Push',name:'Push Press',liftKey:'Push Press',video:'',notes:''},
  {cat:'UB Vertical Push',name:'Arnold Press',liftKey:'',video:'',notes:''},
  {cat:'UB Horizontal Pull',name:'Barbell Row',liftKey:'BB Row',video:'',notes:''},
  {cat:'UB Vertical Pull',name:'Lat Pulldown',liftKey:'Lat Pulldown',video:'',notes:''},
  {cat:'Shoulder Complex',name:'Band External Rotation',liftKey:'',video:'',notes:''},
  {cat:'Hamstring',name:'Reverse Hyper',liftKey:'',video:'',notes:''},
  {cat:'Core Anti-Rotation',name:'Pallof Press',liftKey:'',video:'',notes:''},
  {cat:'Core Anti-Lateral Flexion',name:'Suitcase Carry',liftKey:'',video:'',notes:''},
  {cat:'Core Anti-Lateral Flexion',name:'Side Plank',liftKey:'',video:'',notes:''},
  {cat:'LB Plyos',name:'CMJ',liftKey:'',video:'',notes:''},
  {cat:'LB Plyos',name:'Broad Jump',liftKey:'',video:'',notes:''},
  {cat:'LB Plyos',name:'Hurdle Hop',liftKey:'',video:'',notes:''},
  {cat:'LB Plyos',name:'Depth Jump',liftKey:'',video:'https://www.youtube.com/watch?v=P1aMRQqEQck',notes:''},
  {cat:'LB Plyos',name:'Trap Bar Jumps',liftKey:'Trap Bar Jump',video:'',notes:''},
  {cat:'LB Plyos',name:'Deep Squat Pulses',liftKey:'',video:'',notes:'Dynamic reversal'},
  {cat:'UB Plyos',name:'Med Ball Chest Pass',liftKey:'',video:'',notes:''},
  {cat:'UB Plyos',name:'Med Ball Overhead Slam',liftKey:'',video:'',notes:''},
  {cat:'Olympic Variations',name:'Power Clean',liftKey:'Power Clean',video:'',notes:''},
  {cat:'Olympic Variations',name:'Hang Clean',liftKey:'Hang Clean',video:'',notes:''},
  {cat:'Olympic Variations',name:'High Pull',liftKey:'',video:'',notes:''},
  {cat:'Acceleration',name:'1080 Sprint',liftKey:'',video:'',notes:'Resisted acceleration'},
  {cat:'ESD',name:'Assault Bike',liftKey:'',video:'',notes:''},
  {cat:'ESD',name:'Tempo Runs',liftKey:'',video:'',notes:'Linear tempo 2×5×40yds'},
  {cat:'Strongman Variations',name:'Farmer Carry',liftKey:'',video:'',notes:''},
  {cat:'Strongman Variations',name:'Reverse Sled March',liftKey:'Sled Push',video:'',notes:''},
  {cat:'Strongman Variations',name:'Sled March',liftKey:'Sled Push',video:'',notes:''},
  {cat:'Mobility',name:'T-Spine Wall Walks',liftKey:'',video:'https://www.youtube.com/watch?v=0FCx8igAMRo',notes:'×5ea'},
  {cat:'Hamstring',name:'Reverse Nordic',liftKey:'',video:'https://www.youtube.com/watch?v=OHmMRfu70E4',notes:'Stay Tall. Move in one piece.'},
  {cat:'Hamstring',name:'Pit Shark RDL',liftKey:'',video:'https://www.youtube.com/watch?v=2pU3mcXwYFs',notes:'Grip the ground, push hips back. Notch 2 or 3.'},
  {cat:'Calf Ankle',name:'SL Elevated Calf Raise',liftKey:'',video:'https://www.youtube.com/watch?v=kUdK4U__Tkc',notes:'Full range, paudse at the top. Ipsilateral'},
  {cat:'Mobility',name:'Supine Hamstring P/R',liftKey:'',video:'https://www.youtube.com/watch?v=8goeRKx7lQI',notes:'6 second PAILs / 4 second RAILs. Find new range.'},
  {cat:'Mobility',name:'HK RFE P/R',liftKey:'',video:'https://www.youtube.com/watch?v=Sqv3eIFItcw',notes:'6 second PAILs / 4 second RAILs. WARNING: Hamstring cramp.'},
  {cat:'UB Vertical Pull',name:'Uneven Pull-Up',liftKey:'',video:'https://www.youtube.com/watch?v=1u7U4FGp4og',notes:'Offset hands. Opposite hand is a guide.'},
  {cat:'Squat Variations',name:'TRX Pistol Squat',liftKey:'',video:'https://www.youtube.com/watch?v=dDJpVZ3amDw',notes:'Body straight down, knee tracking over the toes. Minimal assistance.'},
  {cat:'Mobility',name:'Wall Walks (Handstand)',liftKey:'',video:'https://www.youtube.com/watch?v=sbmiYKQ16Fk',notes:'Walk feet and hands together. Try to touch nose to the wall. BREATHE!'},
  {cat:'Core Rotation',name:'HK T-Spine Wall Rotations',liftKey:'',video:'https://www.youtube.com/watch?v=sCVFtYB4vjE',notes:'Inside leg locked to the wall. Eyes follow your lead elbow.'},
  {cat:'Core Rotation',name:'SS T-Spine Wall Rotations',liftKey:'',video:'https://www.youtube.com/watch?v=Klm32NKadcc',notes:'Inside leg locked to the wall. Eyes follow your lead elbow.'},
  {cat:'Mobility',name:'Segmented Pencil Rolls',liftKey:'',video:'https://www.youtube.com/watch?v=GxpFv_mMwf4',notes:'Segment the body as you roll. Upper vs lower half.'},
  {cat:'Shoulder Complex',name:'Shoulder Taps',liftKey:'',video:'https://www.youtube.com/watch?v=6dnnkND4D4k',notes:'Body straight line. Tighter feet make it challenging.'},
  {cat:'Mobility',name:'Prayer Hand Walks',liftKey:'',video:'https://www.youtube.com/watch?v=5U4yEQgO9H4',notes:''},
  {cat:'Core Rotation',name:'Crossover T-Spine Rotation',liftKey:'',video:'https://www.youtube.com/watch?v=knZnlSwV7K8',notes:''},
  {cat:'Mobility',name:'Adductor Slide (stright leg)',liftKey:'',video:'https://www.youtube.com/watch?v=UEHIAo8DGgE',notes:'Short range of motion.'},
  {cat:'Mobility',name:'Adductor Slide (tall kneeling)',liftKey:'',video:'https://www.youtube.com/watch?v=QqcpC86TRhs',notes:'Stay tall. Straight line from shoulders to knees.'},
  {cat:'Mobility',name:'UB Vertical Roller Routine',liftKey:'',video:'https://www.youtube.com/watch?v=rcg3aGe7ymc',notes:''},
  {cat:'Mobility',name:'Seated Butt Walks',liftKey:'',video:'https://www.youtube.com/watch?v=_mpAVtJzd8c',notes:'Lift and tilt the pelvis.'},
  {cat:'Hip ABD_ADD',name:'Side Bridge Rotations',liftKey:'',video:'https://www.youtube.com/watch?v=WiRSvZnJgm8',notes:''},
  {cat:'Mobility',name:'Hip 90/90 Series',liftKey:'',video:'https://www.youtube.com/watch?v=tx4Yn7qCryM',notes:''},
  {cat:'Calf Ankle',name:'Ankle CARs',liftKey:'',video:'https://www.youtube.com/watch?v=AVT2z10k4pc',notes:'Slow and controlled. Hold onto foot cramps.'},
  {cat:'Mobility',name:'Hamstring Long Lever Iso',liftKey:'',video:'https://www.youtube.com/watch?v=JuMN7zzkXnQ',notes:'Drive through the heel. Feel tenion through the hamstring.'},
  {cat:'Core Anti-Lateral Flexion',name:'Quadruped IR Squeeze',liftKey:'',video:'https://www.youtube.com/watch?v=QUhDQkVblyA',notes:'Drive the knees seperate the feet.'},
  {cat:'Core Anti-Lateral Flexion',name:'Side Bridge w/ Adduction',liftKey:'',video:'https://www.youtube.com/watch?v=IrQtiY7UgA4',notes:''},
  {cat:'Mobility',name:'Torso CARs',liftKey:'',video:'https://www.youtube.com/watch?v=ZwTvjd9Setg',notes:'Wrap the torso around your hips.'},
  {cat:'Mobility',name:'Sidelying Hip CARs',liftKey:'',video:'https://www.youtube.com/watch?v=ZXdhCCLIr2A',notes:'Tension throughout the movement.'},
  {cat:'Mobility',name:'Quadruped Hip CARs',liftKey:'',video:'https://www.youtube.com/watch?v=uFpiJXObCsI',notes:'Tension throughout the movement.'},
  {cat:'Calf Ankle',name:'HK Dorsiflexion P/R',liftKey:'',video:'https://www.youtube.com/watch?v=IXsUV6mLtls',notes:''},
  {cat:'Squat Variations',name:'Split Squat Iso (heel wedge)',liftKey:'',video:'https://www.youtube.com/watch?v=McKvmb1jmIM',notes:''},
  {cat:'Squat Variations',name:'Squat P/R',liftKey:'',video:'https://www.youtube.com/watch?v=tnrFSqvykD4',notes:''},
  {cat:'Squat Variations',name:'Toes Elevated Squat',liftKey:'',video:'https://www.youtube.com/watch?v=MRh1d-LacEE',notes:'More elevation increases difficulty.'},
  {cat:'Mobility',name:'SL Airex Touches',liftKey:'',video:'https://www.youtube.com/watch?v=2MRvS9YTFDo',notes:''},
  {cat:'Squat Variations',name:'Floating Heel Squat',liftKey:'',video:'https://www.youtube.com/watch?v=14YMJNdJuCI',notes:''},
  {cat:'Hamstring',name:'SS BB Deadlift',liftKey:'',video:'https://www.youtube.com/watch?v=J2TD5TxAwi4',notes:'BB under center of mass.'},
  {cat:'Squat Variations',name:'Squat 3 Eccentic Pauses',liftKey:'',video:'https://www.youtube.com/watch?v=R3crQPFOLnA',notes:'Pause at 3 specific positions. 1/3, 1/2, Hip crease.'},
  {cat:'Squat Variations',name:'Squat 1 1/4',liftKey:'',video:'https://www.youtube.com/watch?v=R3crQPFOLnA',notes:'Full squat into a 1/4 pause.'},
  {cat:'Squat Variations',name:'Romanian Rhythmic Squats',liftKey:'',video:'https://www.youtube.com/watch?v=-WbR9WA-tGU',notes:'1/8 squat heels flat then explosive while heels elevate.'},
  {cat:'Squat Variations',name:'BB Hack Squat',liftKey:'',video:'https://www.youtube.com/watch?v=jvMcIvAPcP0',notes:'body. Grip just outside the hips. Knees track in front of the toes with an upright torso.'},
  {cat:'LB Plyos',name:'MB Frog Toss',liftKey:'',video:'https://www.youtube.com/watch?v=qQEzhl6xrMI',notes:''},
  {cat:'UB Horizontal Pull',name:'MB Soccer Throw',liftKey:'',video:'https://www.youtube.com/watch?v=nfldHpnQOXk',notes:''},
  {cat:'LB Plyos',name:'MB Shotput Side Toss',liftKey:'',video:'https://www.youtube.com/watch?v=sXrEyqy2RjE',notes:''},
  {cat:'LB Plyos',name:'MB Slam to Side Toss',liftKey:'',video:'https://www.youtube.com/watch?v=Ez2no2B2D8U',notes:''},
  {cat:'LB Plyos',name:'MB Step Back Side Toss',liftKey:'',video:'https://www.youtube.com/watch?v=NN87_HPpBbQ',notes:''},
  {cat:'LB Plyos',name:'MB Side Toss',liftKey:'',video:'https://www.youtube.com/watch?v=6ML-w1DH97Q',notes:''},
  {cat:'LB Plyos',name:'MB Side to Side Slams',liftKey:'',video:'https://www.youtube.com/watch?v=jbvuutCrVNU',notes:''},
  {cat:'LB Plyos',name:'SS MB Slam',liftKey:'',video:'https://www.youtube.com/watch?v=JB4LyTKb3k4',notes:''},
  {cat:'LB Plyos',name:'MB Slam',liftKey:'',video:'https://www.youtube.com/watch?v=hHCQbNGgZPE',notes:''},
  {cat:'Mobility',name:'Steal Start (3 steps)',liftKey:'',video:'https://www.youtube.com/watch?v=MIlDIub1SFc',notes:''},
  {cat:'Mobility',name:'2pt Start (LSV)',liftKey:'',video:'https://www.youtube.com/watch?v=IrR9yJ-65wE',notes:''},
  {cat:'UB Horizontal Push',name:'Push-Up Start',liftKey:'',video:'https://www.youtube.com/watch?v=phq-Ygwc6Ag',notes:''},
  {cat:'UB Horizontal Push',name:'Push-Up Cadence Start',liftKey:'',video:'https://www.youtube.com/watch?v=g-ZesAmusew',notes:'Push-Up Right (or left), Go!'},
  {cat:'Calf Ankle',name:'Dribbles (Ankle)',liftKey:'',video:'https://www.youtube.com/watch?v=BWIczx5i-1M',notes:'Step over the ankles. Strike under the hip.'},
  {cat:'Calf Ankle',name:'Dribbles (Calf)',liftKey:'',video:'https://www.youtube.com/watch?v=AlzSLBgkEs0',notes:'Step over the calf. Strike under the hip.'},
  {cat:'LB Plyos',name:'Dribbles (Knee)',liftKey:'',video:'https://www.youtube.com/watch?v=qzlMOItbDuM',notes:''},
  {cat:'LB Plyos',name:'Drop Jump',liftKey:'',video:'https://www.youtube.com/watch?v=-nsPWiodp9o',notes:''},
  {cat:'Hamstring',name:'Medial/Lateral Hurdle Hops',liftKey:'',video:'https://www.youtube.com/watch?v=kIaPfugJidI',notes:''},
  {cat:'Hamstring',name:'Multidirectional Hurdle Hops',liftKey:'',video:'https://www.youtube.com/watch?v=8YcBey-s7HM',notes:''},
  {cat:'Hamstring',name:'Multidirectional Hurdle Jumps',liftKey:'',video:'https://www.youtube.com/watch?v=XVJOKqhI5EQ',notes:''},
  {cat:'Hamstring',name:'180 Hurdle Jumps (catch)',liftKey:'',video:'https://www.youtube.com/watch?v=UDrFHJ9-UE4',notes:''},
  {cat:'Hamstring',name:'90 Hurdle Jumps (cont)',liftKey:'',video:'https://www.youtube.com/watch?v=xBBubamWLCs',notes:''},
  {cat:'Hamstring',name:'Pogo Hurdle Jumps',liftKey:'',video:'https://www.youtube.com/watch?v=kIr0nE08Ejg',notes:''},
  {cat:'LB Plyos',name:'SL 90 Hops (catch)',liftKey:'',video:'https://www.youtube.com/watch?v=8CKcLJGMAqI',notes:''},
  {cat:'LB Plyos',name:'Triple Jump',liftKey:'',video:'https://www.youtube.com/watch?v=unErSMPS0g0',notes:''},
  {cat:'LB Plyos',name:'Broad Jumps (cont)',liftKey:'',video:'https://www.youtube.com/watch?v=zQe5AyjfQlU',notes:''},
  {cat:'Mobility',name:'Broad to Vertical Jump',liftKey:'',video:'https://www.youtube.com/watch?v=uMbSgvcp0sc',notes:''},
  {cat:'LB Plyos',name:'Approach Jump',liftKey:'',video:'https://www.youtube.com/watch?v=l89TQXTk-sU',notes:''},
  {cat:'LB Plyos',name:'Double Skater Bound (medial)',liftKey:'',video:'https://www.youtube.com/watch?v=BsmYzWfVnmY',notes:''},
  {cat:'Core Anti-Lateral Flexion',name:'Double Skater Bound (lateral)',liftKey:'',video:'https://www.youtube.com/watch?v=FVbI48NNtoY',notes:''},
  {cat:'LB Plyos',name:'SL Vertical Hop',liftKey:'',video:'https://www.youtube.com/watch?v=8XTuek-DJ5Q',notes:''},
  {cat:'Hamstring',name:'SL Vertical to DL Land',liftKey:'',video:'https://www.youtube.com/watch?v=dKz44AZNisA',notes:''},
  {cat:'LB Plyos',name:'Ascending Pogos',liftKey:'',video:'https://www.youtube.com/watch?v=fd5Sbv6-2kI',notes:''},
  {cat:'Squat Variations',name:'Deep Squat Jumps',liftKey:'',video:'https://www.youtube.com/watch?v=3YtCE4MLffE',notes:''},
  {cat:'Hamstring',name:'Trap Bar Deadlift (no touch)',liftKey:'',video:'https://www.youtube.com/watch?v=GqirS9CrV5E',notes:''},
  {cat:'Squat Variations',name:'Petersen Step-Up',liftKey:'',video:'https://www.youtube.com/watch?v=zTVjjfXIkTE',notes:''},
  {cat:'Squat Variations',name:'Cable FFE Split Squat',liftKey:'',video:'https://www.youtube.com/watch?v=LVL0wkcN_ZM',notes:''},
  {cat:'Squat Variations',name:'BB Frankenstein Squat',liftKey:'',video:'https://www.youtube.com/watch?v=fgXiPF5uC5M',notes:''},
  {cat:'Mobility',name:'Supination/Pronation Club',liftKey:'',video:'https://www.youtube.com/watch?v=y62zUjCVLEo',notes:''},
  {cat:'Biceps Triceps',name:'DB Incline Zottman Curl',liftKey:'',video:'https://www.youtube.com/watch?v=xY67f0-QJ3s',notes:''},
  {cat:'Hamstring',name:'B-Stance DB RDL',liftKey:'',video:'https://www.youtube.com/watch?v=E8qErTwEyP8',notes:''},
  {cat:'UB Vertical Push',name:'HK SA Arnold Press',liftKey:'',video:'https://www.youtube.com/watch?v=_qscPqM8akM',notes:''},
  {cat:'Hamstring',name:'HK Broad Jump (DL land)',liftKey:'',video:'https://www.youtube.com/watch?v=sWakKCsI8c8',notes:''},
  {cat:'Core Rotation',name:'Landmine Rotational Jerk',liftKey:'',video:'https://www.youtube.com/watch?v=yCcLYK5RP9s',notes:''},
  {cat:'Mobility',name:'SL Wall Iso (drive leg)',liftKey:'',video:'https://www.youtube.com/watch?v=NKr-HskFJhQ',notes:''},
  {cat:'Hamstring',name:'GHR Overload Eccentric',liftKey:'',video:'https://www.youtube.com/watch?v=XtY9-hauPjE',notes:''},
  {cat:'LB Plyos',name:'Russian Alt Split Jumps',liftKey:'',video:'https://www.youtube.com/watch?v=JxDArhfTN6E',notes:''},
  {cat:'UB Horizontal Push',name:'Bench Elevated Plyo Push-Up',liftKey:'',video:'https://www.youtube.com/watch?v=ZwbX9H4-hiE',notes:''},
  {cat:'Mobility',name:'Offset BB Hold',liftKey:'',video:'https://www.youtube.com/watch?v=Q6XC2LcyLJ8',notes:''},
  {cat:'Mobility',name:'HK Overcoming Wall Iso (ER/IR)',liftKey:'',video:'https://www.youtube.com/watch?v=m6n4XmJsP_0',notes:''},
  {cat:'Squat Variations',name:'Lateral Lunge (deficit)',liftKey:'',video:'https://www.youtube.com/watch?v=8Pc23H5C2UU',notes:''},
  {cat:'Olympic Variations',name:'Trap Bar Counter Movement Jump',liftKey:'',video:'',notes:'22% of CLEAN'},
  {cat:'Olympic Variations',name:'Mb Ovhd Toss',liftKey:'',video:'',notes:'Fixed Foot'},
  {cat:'UB Horizontal Push',name:'Bb Push Up',liftKey:'',video:'',notes:'BW'},
  {cat:'UB Horizontal Push',name:'Bb Eccentric Bench Press',liftKey:'',video:'',notes:'USE 1 RM     (-2.5%/second)'},
  {cat:'UB Horizontal Push',name:'Bb Pause Bench Press',liftKey:'',video:'',notes:'90% BENCH'},
  {cat:'UB Horizontal Push',name:'Bb Bench Press',liftKey:'',video:'',notes:'USE 1 RM'},
  {cat:'UB Horizontal Push',name:'Db Bench Press',liftKey:'',video:'',notes:'80% BENCH/2'},
  {cat:'UB Horizontal Push',name:'Bb Close Grip Bench Press',liftKey:'',video:'',notes:'90% BENCH'},
  {cat:'UB Horizontal Push',name:'Swiss Bar Bench Press',liftKey:'',video:'',notes:'80% BENCH'},
  {cat:'UB Horizontal Pull',name:'Renegade Push Up Row',liftKey:'',video:'',notes:'30% BENCH/2'},
  {cat:'LB Plyos',name:'SL Snap Down',liftKey:'',video:'',notes:''},
  {cat:'LB Plyos',name:'Split Jump W/Catch',liftKey:'',video:'',notes:''},
  {cat:'LB Plyos',name:'Box Jump',liftKey:'',video:'',notes:''},
  {cat:'LB Plyos',name:'Lunge Jump W/Catch',liftKey:'',video:'',notes:''},
  {cat:'LB Plyos',name:'Tuck Jump',liftKey:'',video:'',notes:''},
  {cat:'LB Plyos',name:'Hurdle Jump W/Catch',liftKey:'',video:'',notes:''},
  {cat:'LB Plyos',name:'Trap Bar Vertical Jump',liftKey:'',video:'',notes:'22%CLEAN'},
  {cat:'LB Plyos',name:'SL Box Hop',liftKey:'',video:'',notes:''},
  {cat:'LB Plyos',name:'Hurdle Jump-Continuous',liftKey:'',video:'',notes:''},
  {cat:'LB Plyos',name:'SL Depth Hop',liftKey:'',video:'',notes:''},
  {cat:'LB Plyos',name:'Broad Jump W/Catch',liftKey:'',video:'',notes:''},
  {cat:'LB Plyos',name:'Broad Jump Continuous',liftKey:'',video:'',notes:''},
  {cat:'LB Plyos',name:'Linear Bound',liftKey:'',video:'',notes:''},
  {cat:'LB Plyos',name:'SL Horizontal Hop',liftKey:'',video:'',notes:''},
  {cat:'LB Plyos',name:'Depth Drop-->Broad Jump W/Catch',liftKey:'',video:'',notes:''},
  {cat:'LB Plyos',name:'Medial Bound',liftKey:'',video:'',notes:''},
  {cat:'LB Plyos',name:'Lateral Bound',liftKey:'',video:'',notes:''},
  {cat:'LB Plyos',name:'SL Medial Hop',liftKey:'',video:'',notes:''},
  {cat:'LB Plyos',name:'SL Lateral Hop',liftKey:'',video:'',notes:''},
  {cat:'LB Plyos',name:'Lateral Bound-->Sprint',liftKey:'',video:'',notes:''},
  {cat:'COD/Agility',name:'Shuffle To Sprint',liftKey:'',video:'',notes:''},
  {cat:'Squat Variations',name:'Pause Squat',liftKey:'',video:'',notes:'80% OF BACK SQUAT'},
  {cat:'Squat Variations',name:'Overhead Squat',liftKey:'',video:'',notes:'35% SQUAT'},
  {cat:'Squat Variations',name:'Db Split Squat',liftKey:'',video:'',notes:'30% SQUAT/2  - wt per db'},
  {cat:'Squat Variations',name:'Bb Split Squat',liftKey:'',video:'',notes:'48% SQUAT'},
  {cat:'Squat Variations',name:'Db Step-Up',liftKey:'',video:'',notes:'25% SQUAT/2 (wt per db)'},
  {cat:'Squat Variations',name:'Bb Step-Up',liftKey:'',video:'',notes:'47.5% SQUAT'},
  {cat:'Squat Variations',name:'Db Lunge',liftKey:'',video:'',notes:'35% SQUAT/2'},
  {cat:'Squat Variations',name:'Bb Lunge',liftKey:'',video:'',notes:'48% SQUAT'},
  {cat:'Squat Variations',name:'RFE Split Squat (Goblet)',liftKey:'',video:'',notes:'25% SQUAT'},
  {cat:'Squat Variations',name:'RFE Split Squat (DB)',liftKey:'',video:'',notes:'85% RFE /2  (wt per db)'},
  {cat:'Squat Variations',name:'RFE Split Squat (BB)',liftKey:'',video:'',notes:'100% RFE'},
  {cat:'Squat Variations',name:'Goblet Lateral Squat',liftKey:'',video:'',notes:'15% SQUAT'},
  {cat:'Squat Variations',name:'Goblet Lateral Lunge',liftKey:'',video:'',notes:'35% SQUAT/2'},
  {cat:'Squat Variations',name:'Bb Lateral Lunge',liftKey:'',video:'',notes:'38%SQUAT'},
  {cat:'Squat Variations',name:'Single Leg Squat',liftKey:'',video:'',notes:'% OF SQUAT - in body wt. equation'},
  {cat:'Squat Variations',name:'Prowler Push',liftKey:'',video:'',notes:''},
  {cat:'Squat Variations',name:'Lunge Stance Hold',liftKey:'',video:'',notes:''},
  {cat:'Squat Variations',name:'Stork Stance Hold',liftKey:'',video:'',notes:''},
  {cat:'Squat Variations',name:'Prowler Static Wall Hold',liftKey:'',video:'',notes:''},
  {cat:'Acceleration',name:'Prowler Sprint',liftKey:'',video:'',notes:''},
  {cat:'Acceleration',name:'Ground Start Chaser Variations',liftKey:'',video:'',notes:''},
  {cat:'Hamstring',name:'Back Extension',liftKey:'',video:'',notes:''},
  {cat:'Hamstring',name:'Db Swing',liftKey:'',video:'',notes:'40% CLEAN/2'},
  {cat:'Hamstring',name:'Kb Swing',liftKey:'',video:'',notes:''},
  {cat:'Hamstring',name:'Bb RDL',liftKey:'',video:'',notes:'125% CLEAN'},
  {cat:'Hamstring',name:'Bb Hip Bridge',liftKey:'',video:'',notes:'90% SQUAT'},
  {cat:'Hamstring',name:'Clean Grip Deadlift',liftKey:'',video:'',notes:'125% CLEAN'},
  {cat:'Hamstring',name:'Sumo Deadlift',liftKey:'',video:'',notes:'85% SQUAT'},
  {cat:'Hamstring',name:'Staggered Deadlift',liftKey:'',video:'',notes:'85% CLEAN'},
  {cat:'Hamstring',name:'Sb Leg Curl',liftKey:'',video:'',notes:''},
  {cat:'Hamstring',name:'Slideboard Leg Curl',liftKey:'',video:'',notes:''},
  {cat:'Hamstring',name:'Russian Curl',liftKey:'',video:'',notes:''},
  {cat:'Hamstring',name:'Razor Curl',liftKey:'',video:'',notes:''},
  {cat:'Hamstring',name:'Ghr',liftKey:'',video:'',notes:''},
  {cat:'Hamstring',name:'Ghr + Wt',liftKey:'',video:'',notes:''},
  {cat:'Hamstring',name:'SL Bridge',liftKey:'',video:'',notes:''},
  {cat:'Hamstring',name:'SL Bridge March',liftKey:'',video:'',notes:''},
  {cat:'Hamstring',name:'SL Back Extension',liftKey:'',video:'',notes:''},
  {cat:'Hamstring',name:'SL SB Leg Curl',liftKey:'',video:'',notes:''},
  {cat:'Hamstring',name:'SL Landmine RDL',liftKey:'',video:'',notes:'75% CLEAN/2'},
  {cat:'Hamstring',name:'Split Stance DB RDL',liftKey:'',video:'',notes:'100% CLEAN/2- total wt'},
  {cat:'Hamstring',name:'SL DB RDL',liftKey:'',video:'',notes:'50% CLEAN/2'},
  {cat:'Hamstring',name:'SL BB RDL',liftKey:'',video:'',notes:'50% CLEAN'},
  {cat:'Hamstring',name:'SL BB Hip Bridge',liftKey:'',video:'',notes:'70% SQUAT/2'},
  {cat:'Hamstring',name:'SL Slideboard Leg Curl',liftKey:'',video:'',notes:''},
  {cat:'UB Horizontal Push',name:'Sb Push Up',liftKey:'',video:'',notes:''},
  {cat:'UB Horizontal Push',name:'Push Up Taps',liftKey:'',video:'',notes:'*AIREX'},
  {cat:'UB Horizontal Push',name:'Push Up Flyes',liftKey:'',video:'',notes:'*BOSU'},
  {cat:'Core Rotation',name:'Landmine Rotations',liftKey:'',video:'',notes:'30% SQUAT'},
  {cat:'Core Anti-Rotation',name:'Hanging Crunch',liftKey:'',video:'',notes:''},
  {cat:'UB Horizontal Push',name:'Mb Push Up',liftKey:'',video:'',notes:''},
  {cat:'LB Plyos',name:'Snap Down',liftKey:'',video:'',notes:''},
  {cat:'LB Plyos',name:'Broad Jump W/ Stick',liftKey:'',video:'',notes:''},
  {cat:'LB Plyos',name:'Depth Broad Jump',liftKey:'',video:'',notes:''},
  {cat:'LB Plyos',name:'Squat Jump',liftKey:'',video:'',notes:''},
  {cat:'LB Plyos',name:'Pogo Jumps',liftKey:'',video:'',notes:''},
  {cat:'LB Plyos',name:'DB Squat Jump',liftKey:'',video:'',notes:''},
  {cat:'LB Plyos',name:'DB CMJ',liftKey:'',video:'',notes:''},
  {cat:'LB Plyos',name:'Skaters W/ Catch',liftKey:'',video:'',notes:''},
  {cat:'LB Plyos',name:'Heiden W/ Catch',liftKey:'',video:'',notes:''},
  {cat:'LB Plyos',name:'Skaters Cont.',liftKey:'',video:'',notes:''},
  {cat:'LB Plyos',name:'Power Skips- Height',liftKey:'',video:'',notes:''},
  {cat:'LB Plyos',name:'Power Skips- Distance',liftKey:'',video:'',notes:''},
  {cat:'LB Plyos',name:'SL Horizontal Hop W/ Catch',liftKey:'',video:'',notes:''},
  {cat:'LB Plyos',name:'Heiden To Sprint',liftKey:'',video:'',notes:''},
  {cat:'LB Plyos',name:'SL Heiden To Broad Jump',liftKey:'',video:'',notes:''},
  {cat:'LB Plyos',name:'Bound To Sprint',liftKey:'',video:'',notes:''},
  {cat:'UB Horizontal Push',name:'Decline Barbell Press',liftKey:'',video:'',notes:''},
  {cat:'UB Horizontal Push',name:'Flat Barbell Press',liftKey:'',video:'',notes:''},
  {cat:'UB Horizontal Push',name:'Incline Barbell Press',liftKey:'',video:'',notes:''},
  {cat:'Shoulder Complex',name:'Cable External Rotation',liftKey:'',video:'',notes:''},
  {cat:'Shoulder Complex',name:'Powell Raise',liftKey:'',video:'',notes:''},
  {cat:'Hamstring',name:'Lying Leg Curl',liftKey:'',video:'',notes:''},
  {cat:'Hamstring',name:'Standing Leg Curl',liftKey:'',video:'',notes:''},
  {cat:'Hamstring',name:'Seated Leg Curl',liftKey:'',video:'',notes:''},
  {cat:'Hamstring',name:'Nordic Eccentric',liftKey:'',video:'',notes:''},
  {cat:'Hamstring',name:'45° Back Extension',liftKey:'',video:'',notes:''},
  {cat:'Squat Variations',name:'Back Squat Heels Elevated',liftKey:'',video:'',notes:''},
  {cat:'Squat Variations',name:'Poliquin Dumbbell Step-up',liftKey:'',video:'',notes:''},
  {cat:'Squat Variations',name:'Barbell on Back Foot Flat Split Squat',liftKey:'',video:'',notes:''},
  {cat:'Squat Variations',name:'RFE Split Squat (BB Front)',liftKey:'',video:'',notes:''},
  {cat:'Squat Variations',name:'Barbell on Back Walking Lunge',liftKey:'',video:'',notes:''},
  {cat:'Performance Prep',name:'Dribbles (Ankle)',liftKey:'',video:'',notes:'Fast stiff ankle contacts'},
  {cat:'Performance Prep',name:'Dribbles (Calf)',liftKey:'',video:'',notes:''},
  {cat:'Performance Prep',name:'Dribbles (Knee)',liftKey:'',video:'',notes:'Cycle knees to hip height'},
  {cat:'Performance Prep',name:'Power Skips- Height',liftKey:'',video:'',notes:'Max vertical displacement'},
  {cat:'Performance Prep',name:'Power Skips- Distance',liftKey:'',video:'',notes:'Max horizontal displacement'},
  {cat:'Performance Prep',name:'Upright PVC Run',liftKey:'',video:'',notes:'Locks arm swing — pure leg cycling'},
  {cat:'Performance Prep',name:'Shuffle To Sprint',liftKey:'',video:'',notes:'Sharp weight transfer on shuffle-to-sprint'},
  {cat:'Performance Prep',name:'Squat P/R',liftKey:'',video:'',notes:'PAIL/RAIL at end-range squat'},
  {cat:'Performance Prep',name:'Jefferson Curls',liftKey:'',video:'',notes:'Loaded lumbar flexion, vertebra by vertebra'},
  {cat:'Performance Prep',name:'Seated Butt Walks',liftKey:'',video:'',notes:''},
  {cat:'Performance Prep',name:'HK RFE P/R',liftKey:'',video:'',notes:'Half kneeling RFE PAIL/RAIL'},
  {cat:'COD/Agility',name:'8 Vector Cuts',liftKey:'',video:'',notes:'React to coach signal; plant hard outside foot'},
  {cat:'COD/Agility',name:'Pro Agility (5-10-5)',liftKey:'',video:'',notes:'Sharp cuts, low COM; timed'},
  {cat:'COD/Agility',name:'Sprint-Cut-Decel',liftKey:'',video:'',notes:'Accelerate then decel in 3 steps'},
  {cat:'COD/Agility',name:'SL Lateral Hop',liftKey:'',video:'',notes:'Stick each landing 1s; absorb through hip'},
  {cat:'COD/Agility',name:'SL Medial Hop',liftKey:'',video:'',notes:'Drive off great toe, land soft with glute load'},
  {cat:'COD/Agility',name:'Heiden W/ Catch',liftKey:'',video:'',notes:'Max lateral displacement, stick and freeze 2s'},
  {cat:'COD/Agility',name:'Lateral Shuffle',liftKey:'',video:'',notes:'Stay low, drive off outside foot'},
  {cat:'COD/Agility',name:'Carioca',liftKey:'',video:'',notes:'Fast hip rotation, arms quiet'},
  {cat:'Core Anti-Extension',name:'Dead Bug',liftKey:'',video:'',notes:'Opposite arm/leg, press low back into floor'},
  {cat:'Core Anti-Extension',name:'Plank',liftKey:'',video:'',notes:''},
  {cat:'Core Anti-Extension',name:'Ab Wheel Rollout',liftKey:'',video:'',notes:''},
  {cat:'Core Anti-Extension',name:'Superman Hold',liftKey:'',video:'',notes:'Squeeze glutes, thoracic extension against gravity'},
  {cat:'Core Anti-Extension',name:'Bird Dog',liftKey:'',video:'',notes:'Opposite arm/leg, neutral spine throughout'},
  {cat:'Core Anti-Rotation',name:'Landmine Rotations',liftKey:'',video:'',notes:'Arc bar hip-width, pivot rear foot'},
  {cat:'Core Anti-Rotation',name:'Dead Bug',liftKey:'',video:'',notes:'Anti-extension also trains anti-rotation'},
  {cat:'Core Anti-Rotation',name:'Copenhagen Plank',liftKey:'',video:'',notes:'Adductor ISO under lateral demand'},
  {cat:'Core Anti-Rotation',name:'Renegade Row',liftKey:'',video:'',notes:'Anti-rotation demand throughout'},
  {cat:'UB Horizontal Pull',name:'DB Single Arm Row',liftKey:'',video:'',notes:'Knee on bench, elbow past hip'},
  {cat:'UB Horizontal Pull',name:'TB Pendlay Row',liftKey:'',video:'',notes:'Dead stop each rep; horizontal pull strength'},
  {cat:'UB Horizontal Pull',name:'Cable High to Low Row (SS)',liftKey:'',video:'',notes:'Split stance mirrors baseball athletic position'},
  {cat:'UB Horizontal Pull',name:'Incline Cable Flye',liftKey:'',video:'',notes:''},
  {cat:'UB Horizontal Pull',name:'Half Kneeling Cable Press',liftKey:'',video:'',notes:'Anti-rotation demand; press across body'},
  {cat:'UB Vertical Pull',name:'Pull Up',liftKey:'Pull Up (weighted)',video:'',notes:'Dead hang start, initiate with scapular depression'},
  {cat:'UB Vertical Pull',name:'Pull Up (Weighted)',liftKey:'Pull Up (weighted)',video:'',notes:''},
  {cat:'UB Vertical Pull',name:'Chin Up',liftKey:'',video:'',notes:''},
  {cat:'UB Vertical Pull',name:'Straight Arm Pulldown',liftKey:'',video:'',notes:''},
  {cat:'UB Vertical Push',name:'Push Press',liftKey:'Push Press',video:'',notes:'Hip drive initiates press'},
  {cat:'UB Vertical Push',name:'Landmine Push Press (video)',liftKey:'Landmine Press',video:'',notes:'Drive from hip extension into press'},
  {cat:'UB Vertical Push',name:'Dip (Weighted)',liftKey:'',video:'',notes:'Slight forward lean for chest emphasis'},
  {cat:'UB Vertical Push',name:'Half Kneeling Landmine Press',liftKey:'Landmine Press',video:'',notes:''},
  {cat:'UB Plyos',name:'MB Side Toss',liftKey:'',video:'',notes:'Load hip, rotate through pelvis first, release late'},
  {cat:'UB Plyos',name:'MB Step Back Side Toss',liftKey:'',video:'',notes:''},
  {cat:'UB Plyos',name:'Plyo Push Up',liftKey:'',video:'',notes:''},
  {cat:'Shoulder Complex',name:'Face Pull',liftKey:'',video:'',notes:'Cable at eye height, pull to ears, externally rotate'},
  {cat:'Shoulder Complex',name:'DB Lateral Raise',liftKey:'',video:'',notes:''},
  {cat:'Shoulder Complex',name:'Y-T-W',liftKey:'',video:'',notes:'Scapular stability series'},
  {cat:'Acceleration',name:'2pt Start (LSV)',liftKey:'',video:'',notes:'Load into lead leg, 45° forward lean'},
  {cat:'Acceleration',name:'Assisted Sprint to Decel',liftKey:'',video:'',notes:'Overspeed then reactive braking'},
  {cat:'Max Velocity Running',name:'Wickets',liftKey:'',video:'',notes:'Athlete-specific stride length; minimize GCT'},
  {cat:'Max Velocity Running',name:'Fly (variation)',liftKey:'',video:'',notes:'Hit top speed AT the cone; full recovery'},
  {cat:'Max Velocity Running',name:'Upright PVC Run',liftKey:'',video:'',notes:'Pure leg cycling mechanics'},
  {cat:'Max Velocity Running',name:'Bounding',liftKey:'',video:'',notes:'Alternate leg bounds — elastic ground contact'},
  {cat:'Deceleration',name:'Sprint (__yd) Decel (__yd)',liftKey:'',video:'',notes:'Accel then decel under control; eccentric loading'},
  {cat:'Deceleration',name:'Assisted Sprint to Decel',liftKey:'',video:'',notes:'Overspeed then reactive braking'},
  {cat:'Deceleration',name:'Sprint-Cut-Decel',liftKey:'',video:'',notes:'Accelerate then decel in 3 steps'},
  {cat:'Strongman Variations',name:'Sled March',liftKey:'Sled Push',video:'',notes:''},
  {cat:'Strongman Variations',name:'Reverse Sled March',liftKey:'',video:'',notes:''},
  {cat:'Strongman Variations',name:'Sandbag Over Shoulder',liftKey:'',video:'',notes:''},
  {cat:'Strongman Variations',name:'Trap Bar Carry',liftKey:'',video:'',notes:'Tall posture, tight lats, no lateral lean'},
  {cat:'ESD',name:'Tempo Runs',liftKey:'',video:'',notes:'Zone 2 — 65-70% max effort'},
  {cat:'ESD',name:'Assault Bike',liftKey:'',video:'',notes:'20:10 Tabata'},
  {cat:'ESD',name:'Jump Rope',liftKey:'',video:'',notes:''},
  {cat:'ESD',name:'Ski Erg',liftKey:'',video:'',notes:''},
  {cat:'Deadlift Variations',name:'Trap Bar Deadlift',liftKey:'Trap Bar DL',video:'',notes:'Neutral spine, drive floor away'},
  {cat:'Deadlift Variations',name:'Conventional DL',liftKey:'Conventional DL',video:'',notes:''},
  {cat:'Deadlift Variations',name:'Snatch Grip Deadlift',liftKey:'',video:'',notes:'Wide grip increases ROM and thoracic demand'},
  {cat:'Deadlift Variations',name:'Sumo Deadlift',liftKey:'',video:'',notes:'Wide stance, toes out'},
  {cat:'Hip ABD_ADD',name:'Copenhagen Plank',liftKey:'',video:'',notes:'Adductor ISO under lateral demand'},
  {cat:'Hip ABD_ADD',name:'SL Lateral Hop',liftKey:'',video:'',notes:''},
  {cat:'Hip ABD_ADD',name:'SL Medial Hop',liftKey:'',video:'',notes:''},
  {cat:'Hip ABD_ADD',name:'Clamshell',liftKey:'',video:'',notes:''},
  {cat:'Hip ABD_ADD',name:'Band Hip Abduction',liftKey:'',video:'',notes:''},
  {cat:'Core Flexion',name:'Hanging Leg Raise',liftKey:'',video:'',notes:''},
  {cat:'Core Flexion',name:'Hanging Crunch',liftKey:'',video:'',notes:'Dead hang, knees to chest'},
  {cat:'Core Flexion',name:'Cable Crunch',liftKey:'',video:'',notes:''},
  {cat:'Core Flexion',name:'Reverse Crunch',liftKey:'',video:'',notes:''},
  {cat:'Core Rotation',name:'Cable Wood Chop',liftKey:'',video:'',notes:''},
  {cat:'Core Rotation',name:'Pallof Press Rotation',liftKey:'',video:'',notes:''},
  {cat:'Core Anti-Flexion',name:'Bb Good Morning',liftKey:'',video:'',notes:''},
  {cat:'Core Anti-Flexion',name:'Back Extension',liftKey:'',video:'',notes:''},
  {cat:'Core Anti-Flexion',name:'45° Back Extension',liftKey:'',video:'',notes:''},
  {cat:'Grip',name:'Farmer Carry',liftKey:'',video:'',notes:'Tall posture, tight lats'},
  {cat:'Grip',name:'Plate Pinch',liftKey:'',video:'',notes:''},
  // Added with the Method Library (programming spec templates)
  {cat:'Squat Variations',name:'Leg Extension',liftKey:'',video:'',notes:'Quad isolation — full lockout, control the lowering'},
  {cat:'Squat Variations',name:'Leg Press',liftKey:'',video:'',notes:'Feet low for quad bias; full depth without the pelvis tucking'},
  {cat:'Squat Variations',name:'Cossack Squat',liftKey:'',video:'',notes:'Sit deep into one hip, opposite leg straight, toes up'},
  {cat:'Deadlift Variations',name:'Deficit Trap Bar Deadlift',liftKey:'',video:'',notes:'Stand on a 1–2 in plate — longer pull from the floor'},
  {cat:'Deadlift Variations',name:'Rack Pull',liftKey:'',video:'',notes:'Pins just below the knee — lockout strength'},
  {cat:'Hamstring',name:'Barbell Hip Thrust',liftKey:'',video:'',notes:'Upper back on bench, chin tucked, 1 s squeeze at the top'},
  {cat:'Calf Ankle',name:'Standing Calf Raise',liftKey:'',video:'',notes:'2 s pause in the stretch at the bottom'},
  {cat:'Hip ABD_ADD',name:'X-Band Walk',liftKey:'',video:'',notes:'Band crossed at the ankles — stay tall, small steps'},
  {cat:'Hip ABD_ADD',name:'Stability Ball Groin Squeeze',liftKey:'',video:'',notes:'Ball between the knees — 2 s squeeze'},
  {cat:'UB Horizontal Push',name:'Neutral Grip DB Bench Press',liftKey:'DB Bench Press',video:'',notes:'Palms facing — elbows tucked, shoulder-friendly'},
  {cat:'UB Horizontal Push',name:'Swiss Bar Floor Press',liftKey:'',video:'',notes:'Neutral grip, triceps touch the floor, press from a dead stop'},
  {cat:'UB Horizontal Pull',name:'Chest Supported DB Row',liftKey:'',video:'',notes:'Chest on an incline bench — no body English'},
  {cat:'UB Horizontal Pull',name:'Chest Supported T-Bar Row',liftKey:'',video:'',notes:'Chest on the pad, drive elbows back, full stretch'},
  {cat:'UB Horizontal Pull',name:'SA Cable Row',liftKey:'',video:'',notes:'Single-arm cable row — reach long, pull to the hip'},
  {cat:'UB Horizontal Pull',name:'Inverted Row',liftKey:'',video:'',notes:'Bar or rings — body in one line, chest to the bar'},
  {cat:'Biceps Triceps',name:'DB Hammer Curl',liftKey:'',video:'',notes:'Neutral grip, elbows pinned'},
  {cat:'Biceps Triceps',name:'Incline DB Curl',liftKey:'',video:'',notes:'Long-length bias — arms hang behind the body'},
  {cat:'Biceps Triceps',name:'Rope Pushdown',liftKey:'',video:'',notes:'Split the rope at lockout'},
  {cat:'Biceps Triceps',name:'Overhead Cable Triceps Extension',liftKey:'',video:'',notes:'Long-length bias — elbows by the ears'},
  {cat:'Biceps Triceps',name:'DB Triceps Extension',liftKey:'',video:'',notes:'Lying or seated — elbows stay still'},
  {cat:'Shoulder Complex',name:'Side-Lying DB External Rotation',liftKey:'',video:'',notes:'Towel under the elbow, slow lowering'},
  {cat:'Shoulder Complex',name:'Band ER at 90/90',liftKey:'',video:'',notes:'Elbow at shoulder height, rotate back without shrugging'},
  {cat:'Shoulder Complex',name:'Serratus Wall Slide',liftKey:'',video:'',notes:'Forearms on the wall, reach up and protract'},
  {cat:'Shoulder Complex',name:'Cuban Press',liftKey:'',video:'',notes:'Upright row → external rotation → press; light'},
  {cat:'Core Rotation',name:'Half Kneeling Cable Chop',liftKey:'',video:'',notes:'High to low across the body, hips square'},
  {cat:'UB Plyos',name:'Med Ball Rotational Scoop Toss',liftKey:'',video:'',notes:'Load the back hip, scoop and release — max intent'},
  {cat:'Strongman Variations',name:'Lateral Sled Drag',liftKey:'',video:'',notes:'Side-on, push off the trail leg — frontal-plane power'},
  // Added with the KILO advanced methods
  {cat:'LB Plyos',name:'Standing Jump and Reach',liftKey:'',video:'',notes:'Two-foot countermovement jump, reach high with one hand — stick the landing'},
  {cat:'LB Plyos',name:'Alternating Push-Off',liftKey:'',video:'',notes:'Foot on a low box, drive up and switch feet in the air'},
  {cat:'LB Plyos',name:'Penta Jump',liftKey:'',video:'',notes:'Five alternating bounds from a standing start — measure total distance'},
  {cat:'LB Plyos',name:'Deca Jump',liftKey:'',video:'',notes:'Ten alternating bounds — distance that grows jump to jump = good reactive ability'},
  {cat:'LB Plyos',name:'Cone One-Leg Alternating Jumps',liftKey:'',video:'',notes:'Hop over low cones on one leg, alternate legs each set'},
  {cat:'LB Plyos',name:'Drop Landing (Stick)',liftKey:'',video:'',notes:'Step off the box, land in an athletic stance and hold 3–5 s — absorb, do not bounce'},
  {cat:'UB Vertical Push',name:'Bb Overhead Press',liftKey:'',video:'',notes:'Strict standing press — glutes tight, head through at lockout'},
  {cat:'Grip',name:'Wrist Radial/Ulnar Deviation',liftKey:'',video:'',notes:'Hammer or club — tilt the wrist up and down, forearm still'},
  {cat:'Core Anti-Flexion',name:'Biering-Sorensen Hold',liftKey:'',video:'',notes:'Hips on the pad, torso horizontal, arms crossed — hold for time'},
  {cat:'Shoulder Complex',name:'Elbow-on-Knee DB External Rotation',liftKey:'',video:'',notes:'Seated, elbow on the knee at shoulder height — rotate back slowly'},
  {cat:'Shoulder Complex',name:'Incline Trap-3 Raise',liftKey:'',video:'',notes:'Chest on an incline bench, thumb up, raise in line with the lower traps'},
  // Added with ALTIS speed + the other spec tabs
  {cat:'Acceleration',name:'Sled Pull Sprint',liftKey:'',video:'',notes:'Pull, don\'t push (ALTIS). ~15 / 30 / 45% BW — hold the same shapes at every load'},
  {cat:'Acceleration',name:'Hill Sprint',liftKey:'',video:'',notes:'Short hill (5–10%) — projection and push-back without overstriding'},
  {cat:'Acceleration',name:'Wall Drill (March / Switch)',liftKey:'',video:'',notes:'Hands on the wall, body at the accel angle — neutral pelvis, flexed ankle, push back'},
  {cat:'Acceleration',name:'Stick Accel (Tape Ladder)',liftKey:'',video:'',notes:'Sticks or tape at growing step lengths — rhythm and projection, cadence rises like a crescendo'},
  {cat:'Acceleration',name:'Rolling Start Sprint',liftKey:'',video:'',notes:'Jog-in start (e.g. 10 m at ~7 m/s) then sprint — top speed comes ~16 m in vs ~27 m from standing'},
  {cat:'Acceleration',name:'Wearable Resistance Sprint',liftKey:'',video:'',notes:'Leg load < 5% BM (often 1%), arm < 2% — cut distance or alternate loaded / unloaded reps'},
  {cat:'Max Velocity Running',name:'Curved Sprint (1st to 3rd)',liftKey:'',video:'',notes:'Run the turn through the bag — lean from the ankles, inside arm short'},
  {cat:'Max Velocity Running',name:'Speed Bound (Accel to Bound)',liftKey:'',video:'',notes:'10–20 m accel straight into bounding — scissoring and specific strength'},
  {cat:'Max Velocity Running',name:'Scissor Bound (Bent / Straight Leg)',liftKey:'',video:'',notes:'Bounce off a stiff ankle, scissor the thighs — RTP return-to-sport staple'},
  {cat:'Max Velocity Running',name:'Dribble-Bleed',liftKey:'',video:'',notes:'Dribble at ankle / calf / knee height, then bleed into full stride'},
  {cat:'Max Velocity Running',name:'Vest Sprint',liftKey:'',video:'',notes:'Vest 5–20% BM — vertical force at top speed. If it looks worse, the load is wrong'},
  {cat:'Max Velocity Running',name:'Segment Run (Ins & Outs)',liftKey:'',video:'',notes:'Alternate fast / float segments (e.g. 20 m on, 20 m off) — relaxation at speed'},
  {cat:'Performance Prep',name:'Walking A Drill',liftKey:'',video:'',notes:'Walk with a tall pelvis, step over the knee, strike under the hip'},
  {cat:'Calf Ankle',name:'Rudiment Hop Series (RHS)',liftKey:'',video:'',notes:'Flat foot, stiff ankle, ~2.2–3.6 hops/s — prescribe contacts, not distance'},
  {cat:'ESD',name:'MAS Intervals (Zone 1)',liftKey:'',video:'',notes:'< 65% MSS · 15–30 s on, 1:1 · > 1800 m a session'},
  {cat:'ESD',name:'Extensive Tempo (LiS, Zone 2)',liftKey:'',video:'',notes:'65–78% MSS · 25–40 s reps, 1:2–5 · 1200–1800 m'},
  {cat:'ESD',name:'MiS Runs (Zone 3)',liftKey:'',video:'',notes:'78–88% MSS · 14–25 s reps, 1:5–15 · 800–1200 m'},
  {cat:'ESD',name:'HiS Runs (Zone 4)',liftKey:'',video:'',notes:'88–95% MSS · 8–14 s reps, 1:15–30 · 400–800 m, 6 reps max'},
  {cat:'ESD',name:'Repeated Sprint Ability (RSA)',liftKey:'',video:'',notes:'Sprints ≤ 10 s, ≤ 60 s recovery — log the decrement: 100 × (total ÷ (best × n)) − 1'},
  {cat:'LB Plyos',name:'Kneeling Jump to Feet',liftKey:'',video:'',notes:'From tall kneeling, swing and jump to the feet — progress to a light bar, kneeling power clean or snatch (Simmons)'},
  {cat:'LB Plyos',name:'Resisted Box Jump',liftKey:'',video:'',notes:'Vest, ankle weights, DBs or KBs to a set box — chase a record; step down, do not jump down'},
  {cat:'LB Plyos',name:'Pause Squat Jump',liftKey:'',video:'',notes:'Pause 2–3 s in the bottom, then jump — no countermovement'},
  {cat:'LB Plyos',name:'Band-Assisted Squat Jump',liftKey:'',video:'',notes:'Bands overhead pull you up — accelerated (overspeed) plyo for French contrast'},
  {cat:'Squat Variations',name:'Belt Squat',liftKey:'',video:'',notes:'Belt on the hips — load the legs without spinal load; belt-squat walks forward (glutes) or backward (quads)'},
  {cat:'Olympic Variations',name:'Hang Snatch',liftKey:'',video:'',notes:'From above the knee — finish tall and fast'},
  {cat:'Olympic Variations',name:'Clean Pull',liftKey:'',video:'',notes:'From the floor or blocks, full extension and shrug, no catch'},
  {cat:'Olympic Variations',name:'Javorek Complex One',liftKey:'',video:'',notes:'Upright row 6, high-pull snatch 6, back squat + push press 6+6, bent-over row 6, RDL 6 — bar never down'},
];

// ── Exercise library persistence
const EXERCISE_DB_KEY = 'cubs_sc_exercise_db_v1';

function persistExerciseDB() {
  try {
    // 1. Always save to localStorage first (fast, works offline)
    const toSave = JSON.stringify(EXERCISE_DB);
    localStorage.setItem(EXERCISE_DB_KEY, toSave);
    console.log('[persistExerciseDB] saved', EXERCISE_DB.length, 'exercises (' + Math.round(toSave.length/1024) + 'KB) to localStorage');
  } catch(e) {
    console.error('[persistExerciseDB] localStorage error:', e);
    alert('Could not save exercise library: ' + e.message);
  }
  // 2. Async Supabase sync for enriched exercises (non-blocking)
  persistExerciseDBToSupabase();
  // 3. Back up the whole library (incl. load ratios / load types) with the regular cloud sync
  if (typeof syncToSupabase === 'function') setTimeout(syncToSupabase, 1000);
}

async function persistExerciseDBToSupabase() {
  try {
    if (!_supaClient) return;
    const enriched = EXERCISE_DB.filter(e => e && (e.mechanism_text || e.bucket || e.muscle_group));
    if (!enriched.length) return;
    const rows = enriched.map(e => ({
      name:           e.name,
      cat:            e.cat            || '',
      lift_key:       e.liftKey        || '',
      video:          e.video          || '',
      notes:          e.notes          || '',
      muscle_group:   e.muscle_group   || null,
      muscle_head:    e.muscle_head    || null,
      fiber_type:     e.fiber_type     || null,
      bucket:         e.bucket         || null,
      sport_bucket:   e.sport_bucket   || null,
      mechanism_text: e.mechanism_text || null,
      program_gap:    e.program_gap    || null,
      sport_transfer: e.sport_transfer || null,
      // (no updated_at — the exercises table has no such column; sending it made every cloud save fail)
    }));
    const { error } = await _supaClient
      .from('exercises')
      .upsert(rows, { onConflict: 'name' });
    if (error) {
      var errText = 'code=' + (error.code||'?') + ' message=' + (error.message||'?') + ' details=' + (error.details||'?') + ' hint=' + (error.hint||'?');
      console.error('[persistExerciseDB] Supabase sync error: ' + errText);
      if (typeof showStatus === 'function') showStatus('⚠️ Cloud backup of exercise library failed: ' + errText);
    }
    else console.log('[persistExerciseDB] synced', rows.length, 'enriched exercises to Supabase');
  } catch(err) {
    console.error('[persistExerciseDB] Supabase error:', err);
  }
}


// ── IMPORT EXERCISE LIBRARY FROM XLSX / CSV ─────────────────
function importExerciseLibraryXLSX(input) {
  const file = input.files[0];
  if (!file) return;
  input.value = ''; // reset so same file can be re-imported

  const reader = new FileReader();
  reader.onload = function(e) {
    try {
      let rows = [];

      if (file.name.endsWith('.csv')) {
        // Parse CSV
        const text = e.target.result;
        const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
        const headers = lines[0].split(',').map(h => h.replace(/"/g,'').trim().toLowerCase()).replace(/\u00A0/g,' ');
        const nameCol = headers.findIndex(h => h.includes('name') || h.includes('exercise'));
        const catCol  = headers.findIndex(h => h.includes('cat') || h.includes('category'));
        const urlCol  = headers.findIndex(h => h.includes('url') || h.includes('video') || h.includes('youtube'));
        for (let i = 1; i < lines.length; i++) {
          const cols = lines[i].split(',').map(c => c.replace(/"/g,'').trim());
          if (!cols[nameCol]) continue;
          rows.push({ name: cols[nameCol], cat: catCol>=0?cols[catCol]:'', url: urlCol>=0?cols[urlCol]:'' });
        }
      } else {
        // Parse XLSX using SheetJS
        const data = new Uint8Array(e.target.result);
        const wb   = XLSX.read(data, { type: 'array' });
        const ws   = wb.Sheets[wb.SheetNames[0]];
        const raw  = XLSX.utils.sheet_to_json(ws, { header: 1 });
        if (raw.length < 2) { alert('No data found in file.'); return; }

        // Detect columns from header row
        const headers = raw[0].map(h => String(h||'').trim().toLowerCase());
        const nameCol = headers.findIndex(h => h.includes('name') || h.includes('exercise'));
        const catCol  = headers.findIndex(h => h.includes('cat') || h.includes('category'));
        const urlCol  = headers.findIndex(h => h.includes('url') || h.includes('video') || h.includes('youtube'));

        for (let i = 1; i < raw.length; i++) {
          const r = raw[i];
          const name = String(r[nameCol >= 0 ? nameCol : 0] || '').trim();
          if (!name) continue;
          const cat = String(r[catCol >= 0 ? catCol : 1] || '').trim();
          const url = String(r[urlCol >= 0 ? urlCol : 2] || '').trim();
          rows.push({ name, cat, url });
        }
      }

      if (!rows.length) { alert('No exercises found in file. Check column headers.'); return; }

      // Merge into EXERCISE_DB
      let added = 0, updated = 0;
      rows.forEach(function(r) {
        if (!r.name) return;
        const entry = {
          name:    r.name,
          cat:     r.cat,
          liftKey: r.name,
          video:   r.url,
          notes:   '',
        };
        const idx = EXERCISE_DB.findIndex(e => e && e.name.toLowerCase() === r.name.toLowerCase());
        if (idx >= 0) {
          // Update existing — preserve existing fields, update video/cat if provided
          if (r.cat)  EXERCISE_DB[idx].cat   = r.cat;
          if (r.url)  EXERCISE_DB[idx].video = r.url;
          updated++;
        } else {
          EXERCISE_DB.push(entry);
          added++;
        }
      });

      persistExerciseDB();
      renderLibrary();
      showStatus('✅ Exercise library updated: ' + added + ' added, ' + updated + ' updated from ' + file.name);
      alert('✅ ' + added + ' exercises added, ' + updated + ' updated.\n\nYour library now has ' + EXERCISE_DB.length + ' exercises.');
    } catch(err) {
      console.error('Import error:', err);
      alert('Import failed: ' + err.message + '\nMake sure the file has columns: Exercise Name, Category, YouTube URL');
    }
  };

  if (file.name.endsWith('.csv')) {
    reader.readAsText(file);
  } else {
    reader.readAsArrayBuffer(file);
  }
}


// ── LIBRARY BULK SELECT / DELETE ─────────────────────────────────────────────
var LIB_SELECTED = new Set();

function libToggleSelect() {
  var btn = document.getElementById('lib-select-btn');
  var delBtn = document.getElementById('lib-delete-btn');
  var isEntering = btn.textContent.includes('Select');
  btn.textContent = isEntering ? '✕ Done' : '☑ Select';
  LIB_SELECTED.clear();
  if (delBtn) delBtn.style.display = isEntering ? 'block' : 'none';
  renderLibrary();
}

function libToggleCard(idx) {
  if (LIB_SELECTED.has(idx)) {
    LIB_SELECTED.delete(idx);
  } else {
    LIB_SELECTED.add(idx);
  }
  var cnt = document.getElementById('lib-sel-count');
  if (cnt) cnt.textContent = LIB_SELECTED.size;
  // Re-render just this card without full re-render
  renderLibrary();
}

function libDeleteSelected() {
  if (!LIB_SELECTED.size) { alert('No exercises selected'); return; }
  if (!confirm('Delete ' + LIB_SELECTED.size + ' selected exercises? This cannot be undone.')) return;
  // Remove by index — sort descending so indices stay valid
  var idxs = Array.from(LIB_SELECTED).sort(function(a,b){return b-a;});
  idxs.forEach(function(i){ EXERCISE_DB.splice(i,1); });
  LIB_SELECTED.clear();
  persistExerciseDB();
  // Exit select mode
  var btn = document.getElementById('lib-select-btn');
  var delBtn = document.getElementById('lib-delete-btn');
  if (btn) btn.textContent = '☑ Select';
  if (delBtn) delBtn.style.display = 'none';
  renderLibrary();
  showStatus('✅ Deleted ' + idxs.length + ' exercises');
}

function exportExerciseLibrary() {
  // Export as CSV — opens cleanly in Excel
  var rows = [['Category','Exercise Name','Lift Key','Video URL','Notes']];
  EXERCISE_DB.filter(Boolean).forEach(function(e) {
    rows.push([
      (e.cat||'').replace(/,/g,';'),
      (e.name||'').replace(/,/g,';'),
      (e.liftKey||'').replace(/,/g,';'),
      (e.video||'').replace(/,/g,';'),
      (e.notes||'').replace(/,/g,';')
    ]);
  });
  var csv = rows.map(function(r){ return r.map(function(c){ return '"'+c+'"'; }).join(','); }).join('\r\n');
  var blob = new Blob([csv], {type:'text/csv'});
  var url  = URL.createObjectURL(blob);
  var a    = document.createElement('a');
  a.href = url;
  a.download = 'mw_exercise_library_' + localISODate() + '.csv';
  a.click();
  URL.revokeObjectURL(url);
  showStatus('✅ Exported ' + (rows.length-1) + ' exercises as CSV — open in Excel to edit');
}

function importExerciseLibrary(input) {
  const file = input.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    try {
      const imported = JSON.parse(e.target.result);
      if (!Array.isArray(imported)) { alert('Invalid library file.'); return; }
      let added = 0, updated = 0;
      imported.forEach(ex => {
        const idx = EXERCISE_DB.findIndex(e => e.name.toLowerCase() === ex.name.toLowerCase());
        if (idx >= 0) { Object.assign(EXERCISE_DB[idx], ex); updated++; }
        else           { EXERCISE_DB.push(ex); added++; }
      });
      persistExerciseDB();
      renderLibrary();
      alert('Library imported: ' + updated + ' updated, ' + added + ' new exercises added.');
    } catch(err) { alert('Could not parse library file: ' + err.message); }
  };
  reader.readAsText(file);
  input.value = '';
}


function normalizeExerciseCategories(db) {
  var catMap = {
    'Core Extension Anti':              'Core Anti-Extension',
    'Core Extension anti':              'Core Anti-Extension',
    'Core Flexion Anti':                'Core Anti-Flexion',
    'Core Flexion anti':                'Core Anti-Flexion',
    'Core Lateral Flexion Extension Anti': 'Core Anti-Lateral Flexion',
    'Core Lateral Flexion Extension anti': 'Core Anti-Lateral Flexion',
    'Core Rotation Anti':               'Core Anti-Rotation',
    'Core Rotation anti':               'Core Anti-Rotation',
    'Core Extension Anti ':             'Core Anti-Extension',
    'Core Flexion Anti ':               'Core Anti-Flexion',
  };
  return db.map(function(e) {
    if (e && catMap[e.cat]) e.cat = catMap[e.cat];
    return e;
  });
}

function loadExerciseDB() {
  try {
    const saved = localStorage.getItem(EXERCISE_DB_KEY);
    if (!saved) return;
    var savedDB = normalizeExerciseCategories(JSON.parse(saved));
    if (!Array.isArray(savedDB) || !savedDB.length) return;
    // REPLACE the full DB with the saved version — deletions are preserved
    EXERCISE_DB.length = 0;
    savedDB.forEach(function(ex) { EXERCISE_DB.push(ex); });
    console.log('[loadExerciseDB] loaded', EXERCISE_DB.length, 'exercises from localStorage');
  } catch(e) { console.error('[loadExerciseDB] error:', e); }
}

// Pull enrichment data from Supabase and merge into EXERCISE_DB
// Called after initWithSupabase so _supaClient is ready
// ── Restore ONLY the Exercise Library from an old backup JSON file ──────────
// Unlike a full "Import Data" restore, this touches nothing else in the app —
// no programs, no annual plans, no RTP protocols. It reads the backup file,
// pulls out just the exercise_db entry, and fills in any video/enrichment
// fields your CURRENT library is missing — it never overwrites a field that
// already has something in it, so it can't clobber newer work by mistake.
// ── Merge duplicate exercises (same name, different entries) ────────────────
// For each set of duplicates, keeps ONE entry and fills it in with whichever
// field values are present across all the copies — so if one copy has the
// video and another has the AI enrichment, the merged result keeps both
// instead of picking one copy and losing the other's data.
function libRemoveDuplicates() {
  var groups = {};
  var order = [];
  EXERCISE_DB.forEach(function(ex) {
    if (!ex || !ex.name) return;
    var key = ex.name.trim().toLowerCase();
    if (!groups[key]) { groups[key] = []; order.push(key); }
    groups[key].push(ex);
  });

  var dupGroups = order.filter(function(k){ return groups[k].length > 1; });
  if (!dupGroups.length) { alert('No duplicate exercises found — your library already has one entry per name.'); return; }

  var dupCount = dupGroups.reduce(function(s,k){ return s + groups[k].length - 1; }, 0);
  if (!confirm('Found ' + dupGroups.length + ' exercise name(s) with duplicates (' + dupCount + ' extra entries total). Merge them into one copy each, keeping whichever data each duplicate has? This can\'t be undone.')) return;

  var fieldsToMerge = ['video','notes','cat','liftKey','muscle_group','muscle_head','fiber_type','bucket','sport_bucket','mechanism_text','program_gap','sport_transfer'];
  var merged = order.map(function(key) {
    var copies = groups[key];
    var base = Object.assign({}, copies[0]);
    fieldsToMerge.forEach(function(f) {
      if (!base[f]) {
        var found = copies.find(function(c){ return c[f]; });
        if (found) base[f] = found[f];
      }
    });
    return base;
  });

  var before = EXERCISE_DB.length;
  EXERCISE_DB.length = 0;
  merged.forEach(function(ex){ EXERCISE_DB.push(ex); });
  persistExerciseDB();
  renderLibrary();
  showStatus('✅ Merged ' + dupCount + ' duplicate(s) — library went from ' + before + ' to ' + EXERCISE_DB.length + ' exercises');
}

function libRestoreFromBackupFile(input) {
  var file = input.files && input.files[0];
  if (!file) return;
  input.value = '';

  var reader = new FileReader();
  reader.onload = function(e) {
    try {
      var backup = JSON.parse(e.target.result);
      var keys = (backup && backup.version === 'cubs_sc_backup_v1') ? backup.keys : backup;
      if (!keys || !keys['cubs_sc_exercise_db_v1']) {
        alert('That file doesn\'t contain an exercise library — nothing to restore from it.');
        return;
      }

      var backupDB = JSON.parse(keys['cubs_sc_exercise_db_v1']);
      if (!Array.isArray(backupDB) || !backupDB.length) {
        alert('The exercise library in that backup file is empty — nothing to restore.');
        return;
      }

      var merged = 0, videoRestored = 0, enrichRestored = 0, notFoundLocally = 0;
      backupDB.forEach(function(bEx) {
        if (!bEx || !bEx.name) return;
        var ex = EXERCISE_DB.find(function(e){ return e && e.name && e.name.toLowerCase() === bEx.name.toLowerCase(); });
        if (!ex) { notFoundLocally++; return; }
        var changed = false;
        if (!ex.video && bEx.video) { ex.video = bEx.video; videoRestored++; changed = true; }
        if (!ex.mechanism_text && bEx.mechanism_text) {
          ex.muscle_group   = bEx.muscle_group   || ex.muscle_group;
          ex.muscle_head    = bEx.muscle_head    || ex.muscle_head;
          ex.fiber_type     = bEx.fiber_type     || ex.fiber_type;
          ex.bucket         = bEx.bucket         || ex.bucket;
          ex.sport_bucket   = bEx.sport_bucket   || ex.sport_bucket;
          ex.mechanism_text = bEx.mechanism_text;
          ex.program_gap    = bEx.program_gap    || ex.program_gap;
          ex.sport_transfer = bEx.sport_transfer || ex.sport_transfer;
          enrichRestored++; changed = true;
        }
        if (!ex.notes && bEx.notes) { ex.notes = bEx.notes; changed = true; }
        if (changed) merged++;
      });

      if (merged > 0) {
        persistExerciseDB();
        renderLibrary();
        showStatus('✅ Restored ' + merged + ' exercise(s) from backup — ' + videoRestored + ' video link(s), ' + enrichRestored + ' enrichment record(s)');
      } else if (notFoundLocally === backupDB.length) {
        alert('None of the ' + backupDB.length + ' exercises in that backup matched your current library by name.');
      } else {
        alert('Checked ' + backupDB.length + ' exercises from the backup — your current library already has everything it had. Nothing needed restoring.');
      }
    } catch(err) {
      alert('Could not read that backup file: ' + err.message);
    }
  };
  reader.readAsText(file);
}

// Supabase returns at most 1,000 rows per request — page through so big tables come back whole
async function supaSelectAll(build) {
  const out = [], step = 1000;
  for (let from = 0; ; from += step) {
    const { data, error } = await build().range(from, from + step - 1);
    if (error) return { data: out.length ? out : null, error };
    out.push(...(data || []));
    if (!data || data.length < step) return { data: out, error: null };
  }
}
async function loadEnrichedFromSupabase() {
  try {
    if (!_supaClient) { console.warn('[loadEnrichedFromSupabase] no Supabase client'); if (typeof showStatus === 'function') showStatus('⚠️ Recovery skipped — Supabase client not ready'); return; }
    // Fetch every exercise row Supabase has — not just ones with mechanism_text,
    // since an exercise can be enriched with just a video and nothing else.
    const { data, error } = await supaSelectAll(() => _supaClient
      .from('exercises')
      .select('*')
      .order('name'));

    if (error) {
      var errText = 'code=' + (error.code||'?') + ' message=' + (error.message||'?') + ' details=' + (error.details||'?') + ' hint=' + (error.hint||'?');
      console.error('[loadEnrichedFromSupabase] query error: ' + errText);
      if (typeof showStatus === 'function') showStatus('❌ Cloud lookup failed: ' + errText);
      return;
    }
    if (!data || !data.length) {
      console.warn('[loadEnrichedFromSupabase] exercises table returned 0 rows');
      if (typeof showStatus === 'function') showStatus('⚠️ No exercise data found in the cloud table — nothing to restore from');
      return;
    }

    let merged = 0;
    let matchedButNoNewData = 0;
    let unmatchedNames = [];
    data.forEach(function(row) {
      const ex = EXERCISE_DB.find(function(e){ return e && e.name && e.name.toLowerCase() === row.name.toLowerCase(); });
      if (!ex) { unmatchedNames.push(row.name); return; }
      var changed = false;
      // Video link — this was previously never restored from Supabase at all
      if (!ex.video && row.video) { ex.video = row.video; changed = true; }
      // Enrichment fields — only fill if local doesn't already have them (Supabase is fallback)
      if (!ex.mechanism_text && row.mechanism_text) {
        ex.muscle_group   = row.muscle_group   || ex.muscle_group;
        ex.muscle_head    = row.muscle_head    || ex.muscle_head;
        ex.fiber_type     = row.fiber_type     || ex.fiber_type;
        ex.bucket         = row.bucket         || ex.bucket;
        ex.sport_bucket   = row.sport_bucket   || ex.sport_bucket;
        ex.mechanism_text = row.mechanism_text;
        ex.program_gap    = row.program_gap    || ex.program_gap;
        ex.sport_transfer = row.sport_transfer || ex.sport_transfer;
        changed = true;
      }
      if (changed) merged++; else matchedButNoNewData++;
    });

    console.log('[loadEnrichedFromSupabase] cloud rows:', data.length, '| merged:', merged, '| matched-but-already-current:', matchedButNoNewData, '| unmatched names:', unmatchedNames);

    if (merged > 0) {
      persistExerciseDB();
      if (document.getElementById('page-library') && document.getElementById('page-library').classList.contains('active')) {
        renderLibrary();
      }
      if (typeof showStatus === 'function') showStatus('✅ Restored ' + merged + ' exercise' + (merged===1?'':'s') + ' from cloud backup');
    } else if (unmatchedNames.length === data.length) {
      // Every cloud row failed to match anything in the local library by name
      if (typeof showStatus === 'function') showStatus('⚠️ Found ' + data.length + ' exercises in the cloud, but none matched your local library by name — check console for details');
    } else {
      if (typeof showStatus === 'function') showStatus('ℹ️ Checked ' + data.length + ' cloud exercises — your local library already matches (nothing to restore)');
    }
  } catch(err) {
    console.error('[loadEnrichedFromSupabase]', err);
  }
}


let editingExIdx = null; // index into EXERCISE_DB when editing

function getExerciseByName(name) {
  return EXERCISE_DB.find(e => e.name === name) || null;
}

function getExerciseLoad(exName, athlete, pct) {
  const r = resolve1RM(athlete, exName);
  if (!r || !pct) return null;
  return calcMROUND(pct, r.oneRM);
}

function ytId(url) {
  if (!url) return null;
  // Handle YouTube Shorts: youtube.com/shorts/VIDEO_ID
  const shorts = url.match(/shorts\/([a-zA-Z0-9_-]{11})/);
  if (shorts) return shorts[1];
  // Handle standard: watch?v=, youtu.be/, embed/
  const m = url.match(/(?:v=|youtu\.be\/|embed\/)([a-zA-Z0-9_-]{11})/);
  return m ? m[1] : null;
}

// ── Library filter state ─────────────────────────────────────
var _libBucket      = '';
var _libSportBucket = '';

function libSetBucket(val) {
  _libBucket = val;
  document.querySelectorAll('.lib-bucket-btn').forEach(function(btn) {
    var active = btn.id === 'lib-bucket-' + val;
    btn.style.fontWeight = active ? '700' : '400';
    btn.style.opacity    = active ? '1'   : '0.6';
  });
  renderLibrary();
}

function libSetSportBucket(val) {
  _libSportBucket = val;
  document.querySelectorAll('.lib-sbucket-btn').forEach(function(btn) {
    var active = btn.id === 'lib-sbucket-' + val;
    btn.style.fontWeight = active ? '700' : '400';
    btn.style.opacity    = active ? '1'   : '0.6';
  });
  renderLibrary();
}

function libClearFilters() {
  _libBucket = '';
  _libSportBucket = '';
  document.getElementById('lib-search').value = '';
  document.getElementById('lib-cat-filter').value = '';
  document.getElementById('lib-muscle-filter').value = '';
  libSetBucket('');
  libSetSportBucket('');
}

function renderLibrary() {
  const search      = (document.getElementById('lib-search')?.value || '').toLowerCase();
  const catFilter   = document.getElementById('lib-cat-filter')?.value || '';
  const muscleFilter= document.getElementById('lib-muscle-filter')?.value || '';

  // Populate category dropdown (once)
  const cf = document.getElementById('lib-cat-filter');
  if (cf && cf.options.length <= 1) {
    const cats = [...new Set(EXERCISE_DB.map(e=>e&&e.cat).filter(Boolean))].sort();
    cats.forEach(c => { const o=document.createElement('option'); o.value=c; o.textContent=c; cf.appendChild(o); });
  }

  // Populate muscle group dropdown (once, from enriched data)
  const mf = document.getElementById('lib-muscle-filter');
  if (mf && mf.options.length <= 1) {
    const muscles = [...new Set(EXERCISE_DB.map(e=>e&&e.muscle_group).filter(Boolean))].sort();
    muscles.forEach(m => { const o=document.createElement('option'); o.value=m; o.textContent=m; mf.appendChild(o); });
  }

  const filtered = EXERCISE_DB.filter(function(e, i) {
    if (!e) return false;
    e._idx = i;
    const matchSearch  = !search || (e.name||'').toLowerCase().includes(search) || (e.cat||'').toLowerCase().includes(search) || (e.muscle_group||'').toLowerCase().includes(search);
    const matchCat     = !catFilter    || e.cat         === catFilter;
    const matchMuscle  = !muscleFilter || e.muscle_group === muscleFilter;
    const matchBucket  = !_libBucket      || e.bucket        === _libBucket;
    const matchSBucket = !_libSportBucket || e.sport_bucket   === _libSportBucket;
    return matchSearch && matchCat && matchMuscle && matchBucket && matchSBucket;
  });

  // Count badge on each bucket button
  ['primary_compound','strength_accessory','athletic_power','isolation_rehab'].forEach(function(bk) {
    var btn = document.getElementById('lib-bucket-' + bk);
    if (!btn) return;
    var n = EXERCISE_DB.filter(function(e){ return e && e.bucket === bk; }).length;
    var label = {primary_compound:'🏆 Primary compound',strength_accessory:'💪 Strength accessory',athletic_power:'⚡ Athletic power',isolation_rehab:'🩺 Isolation / rehab'}[bk];
    btn.textContent = label + ' ' + n;
  });

  // Count badge on each sport bucket button
  ['throw_ball','swing_bat','acceleration','deceleration','upright_running','agility'].forEach(function(sb) {
    var btn = document.getElementById('lib-sbucket-' + sb);
    if (!btn) return;
    var n = EXERCISE_DB.filter(function(e){ return e && e.sport_bucket === sb; }).length;
    var labels = {throw_ball:'⚾ Throw',swing_bat:'🏏 Swing',acceleration:'💨 Accel',deceleration:'🛑 Decel',upright_running:'🏃 Running',agility:'🔀 Agility'};
    btn.textContent = labels[sb] + ' ' + n;
  });

  // Show/hide clear button
  var hasFilters = search || catFilter || muscleFilter || _libBucket || _libSportBucket;
  var clearBtn = document.getElementById('lib-clear-btn');
  if (clearBtn) clearBtn.style.display = hasFilters ? '' : 'none';

  // Result count
  const countEl = document.getElementById('lib-count');
  if (countEl) {
    var enrichedCount = filtered.filter(function(e){ return e && e.mechanism_text; }).length;
    countEl.textContent = filtered.length + ' of ' + EXERCISE_DB.length + ' exercises'
      + (enrichedCount < filtered.length ? ' · ' + enrichedCount + ' enriched' : ' · all enriched ✓')
      + (hasFilters ? ' · filtered' : '');
  }

  const grid = document.getElementById('lib-grid');
  if (!grid) return;

  if (!filtered.length) {
    grid.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:32px;color:var(--text3);font-size:13px;">No exercises match these filters. <button onclick="libClearFilters()" style="background:none;border:none;color:var(--cubs-light-blue);cursor:pointer;text-decoration:underline;">Clear filters</button></div>';
    return;
  }

  const catColors = {
    'Squat Variations':'rgba(59,122,196,0.2)','Deadlift Variations':'rgba(59,122,196,0.15)',
    'Hamstring':'rgba(245,158,11,0.2)','Calf Ankle':'rgba(34,197,94,0.15)',
    'Hip ABD_ADD':'rgba(168,85,247,0.15)','UB Horizontal Push':'rgba(204,52,51,0.2)',
    'UB Vertical Push':'rgba(204,52,51,0.15)','UB Horizontal Pull':'rgba(6,182,212,0.15)',
    'UB Vertical Pull':'rgba(6,182,212,0.1)','LB Plyos':'rgba(34,197,94,0.2)',
    'UB Plyos':'rgba(34,197,94,0.15)','Olympic Variations':'rgba(245,158,11,0.2)',
    'Acceleration':'rgba(245,158,11,0.15)','ESD':'rgba(100,180,255,0.12)',
    'Strongman Variations':'rgba(204,52,51,0.1)','Mobility':'rgba(100,220,180,0.12)',
  };
  const bucketColors = { primary_compound:'rgba(127,119,221,0.25)', strength_accessory:'rgba(29,158,117,0.25)', athletic_power:'rgba(186,117,23,0.25)', isolation_rehab:'rgba(212,83,126,0.25)' };
  const bucketTextColors = { primary_compound:'#AFA9EC', strength_accessory:'#5DCAA5', athletic_power:'#EF9F27', isolation_rehab:'#ED93B1' };
  const sportBucketColors = { swing_bat:'rgba(216,90,48,0.2)', throw_ball:'rgba(24,95,165,0.2)', acceleration:'rgba(186,117,23,0.2)', deceleration:'rgba(29,158,117,0.2)', upright_running:'rgba(127,119,221,0.2)', agility:'rgba(212,83,126,0.2)' };

  grid.innerHTML = filtered.map(function(e) {
    const vid = ytId(e.video);
    const color = catColors[e.cat] || 'rgba(255,255,255,0.04)';
    const lkTag = e.liftKey ? `<span style="font-size:9px;background:rgba(59,122,196,0.15);color:var(--cubs-light-blue);padding:1px 6px;border-radius:4px;">${isBWLift(e.liftKey) ? '⚖️ % of BW' : '🔗 ' + e.liftKey}</span>` : '';
    const _rr = (!e.liftKey && typeof loadRatioFor === 'function') ? loadRatioFor(e.name) : null;
    const rrTag = _rr && _rr[0].toLowerCase() !== String(e.name).toLowerCase() ? `<span style="font-size:9px;background:rgba(93,202,165,0.12);color:#5DCAA5;padding:1px 6px;border-radius:4px;">📐 ${Math.round(_rr[1]*100)}% of ${_rr[0]}</span>` : '';
    const vidTag = vid ? `<a href="${e.video}" target="_blank" rel="noopener" style="font-size:9px;background:rgba(239,68,68,0.15);color:#ff6b6b;padding:1px 6px;border-radius:4px;text-decoration:none;">▶ YouTube</a>` : '';

    const bucketTag = e.bucket ? `<span style="font-size:9px;background:${bucketColors[e.bucket]||'rgba(255,255,255,0.08)'};color:${bucketTextColors[e.bucket]||'var(--text2)'};padding:1px 6px;border-radius:4px;">${e.bucket.replace(/_/g,' ')}</span>` : '';
    const sportBucketTag = e.sport_bucket ? `<span style="font-size:9px;background:${sportBucketColors[e.sport_bucket]||'rgba(255,255,255,0.08)'};color:var(--text2);padding:1px 6px;border-radius:4px;">⚡ ${e.sport_bucket.replace(/_/g,' ')}</span>` : '';
    const muscleTag = e.muscle_group ? `<span style="font-size:9px;background:rgba(59,122,196,0.15);color:var(--cubs-light-blue);padding:1px 6px;border-radius:4px;">💪 ${e.muscle_group}${e.muscle_head?' · '+e.muscle_head:''}</span>` : '';

    const isSelMode = (document.getElementById('lib-select-btn')||{}).textContent === '✕ Done';
    const isSelected = LIB_SELECTED.has(e._idx);
    const selBorder = isSelected ? '2px solid var(--red)' : '1px solid var(--border)';
    const selBg = isSelected ? 'rgba(239,68,68,0.12)' : 'var(--bg3)';

    return `<div data-libidx="${e._idx}"
      style="background:${selBg};border:${selBorder};border-radius:var(--radius-sm);overflow:hidden;cursor:${isSelMode?'pointer':'default'};position:relative;transition:all 0.15s;"
      onclick="${isSelMode ? 'libToggleCard('+e._idx+')' : ''}">
      ${isSelMode ? `<div style="position:absolute;top:8px;right:8px;z-index:2;width:20px;height:20px;border-radius:4px;border:2px solid ${isSelected?'var(--red)':'rgba(255,255,255,0.3)'};background:${isSelected?'var(--red)':'transparent'};display:flex;align-items:center;justify-content:center;font-size:12px;color:#fff;">${isSelected?'✓':''}</div>` : ''}
      ${vid && !isSelMode ? `<div style="position:relative;padding-top:45%;background:var(--bg4);cursor:pointer;" onclick="openYT('${e.video}')">
        <img src="https://img.youtube.com/vi/${vid}/mqdefault.jpg" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0.7;">
        <div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;">
          <div style="width:36px;height:36px;background:rgba(0,0,0,0.6);border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:16px;">▶</div>
        </div>
      </div>` : ''}
      <div style="padding:10px;border-top:2px solid ${color};">
        <div data-exname="${e.name.replace(/"/g,'&quot;')}" style="font-size:13px;font-weight:600;margin-bottom:4px;cursor:default;">${e.name}</div>
        <div style="font-size:10px;color:var(--text3);margin-bottom:5px;">${e.cat}</div>
        ${bucketTag||muscleTag||sportBucketTag ? `<div style="display:flex;gap:4px;flex-wrap:wrap;margin-bottom:5px;">${bucketTag}${sportBucketTag}${muscleTag}</div>` : ''}
        <div style="display:flex;gap:4px;flex-wrap:wrap;margin-bottom:4px;">${lkTag}${rrTag}${vidTag}</div>
        ${e.notes ? `<div style="font-size:10px;color:var(--text2);font-style:italic;margin-bottom:4px;">${e.notes}</div>` : ''}
        ${e.mechanism_text ? `<div style="font-size:10px;color:var(--text2);line-height:1.5;border-top:1px solid var(--border);padding-top:6px;margin-top:4px;">${e.mechanism_text}</div>` : ''}
        ${!isSelMode ? `<div style="display:flex;gap:4px;margin-top:8px;">
          <button onclick="openEditExercise(${e._idx})" style="flex:1;background:rgba(255,255,255,0.04);border:1px solid var(--border);border-radius:6px;padding:4px 10px;color:var(--text3);font-size:10px;cursor:pointer;">✏ Edit</button>
          <button onclick="quickEnrichOne(${e._idx},event)" style="background:rgba(79,142,247,0.1);border:1px solid rgba(79,142,247,0.25);border-radius:6px;padding:4px 8px;color:#6BA3F8;font-size:10px;cursor:pointer;" title="AI enrich">✨</button>
        </div>` : ''}
      </div>
    </div>`;
  }).join('');
}

function filterLibrary() { renderLibrary(); }

function openYT(url) { window.open(url, '_blank', 'noopener'); }

function openAddExerciseModal() {
  editingExIdx = null;
  document.getElementById('modal-name').value = '';
  document.getElementById('modal-cat').value = '';
  document.getElementById('modal-newcat-wrap').style.display = 'none';
  document.getElementById('modal-newcat').value = '';
  document.getElementById('modal-video').value = '';
  document.getElementById('modal-notes').value = '';
  const mlk = document.getElementById('modal-liftkey');
  if (mlk) mlk.value = '';
  fillRatioFields(null);
  document.getElementById('modal-delete-btn').style.display = 'none';
  openModal('addExModal');
}

function openEditExercise(idx) {
  editingExIdx = idx;
  const e = EXERCISE_DB[idx];
  if (!e) return;
  document.getElementById('modal-name').value = e.name;
  document.getElementById('modal-cat').value = e.cat;
  document.getElementById('modal-newcat-wrap').style.display = 'none';
  document.getElementById('modal-video').value = e.video || '';
  document.getElementById('modal-notes').value = e.notes || '';
  const mlk = document.getElementById('modal-liftkey');
  if (mlk) mlk.value = e.liftKey || '';
  fillRatioFields(e);
  document.getElementById('modal-delete-btn').style.display = 'inline-flex';
  openModal('addExModal');
}

function fillRatioFields(e) {
  var mrp = document.getElementById('modal-rmparent'), mrr = document.getElementById('modal-rmratio'), hint = document.getElementById('modal-rmhint');
  if (!mrp || !mrr) return;
  mrp.value = (e && e.rmParent) || '';
  mrr.value = (e && e.rmRatio) || '';
  var d = e && typeof DEFAULT_LOAD_RATIOS !== 'undefined' ? DEFAULT_LOAD_RATIOS[String(e.name||'').toLowerCase()] : null;
  mrr.placeholder = d ? String(Math.round(d[1]*100)) : '%';
  if (hint) hint.textContent = d ? 'Default: ' + Math.round(d[1]*100) + '% of ' + d[0] + ' 1RM. Leave blank to keep it.' : 'No default — set a lift and % to get lbs from % loads.';
}

function closeAddExerciseModal() { closeModal('addExModal'); }

// Escape handled by global listener

function saveExercise() {
  const name  = document.getElementById('modal-name').value.trim();
  const catSel= document.getElementById('modal-cat').value;
  const newCat= document.getElementById('modal-newcat').value.trim();
  const cat   = catSel === 'New Category…' ? newCat : catSel;
  const liftKey = document.getElementById('modal-liftkey')?.value || '';
  const video = document.getElementById('modal-video').value.trim();
  const notes = document.getElementById('modal-notes').value.trim();

  if (!name || !cat) { alert('Exercise name and category are required.'); return; }

  const rmParent = document.getElementById('modal-rmparent')?.value || '';
  const rmRatio  = parseFloat(document.getElementById('modal-rmratio')?.value || '') || '';
  const entry = {
    cat, name, liftKey, video, notes,
    rmParent: rmParent && rmRatio ? rmParent : '',
    rmRatio:  rmParent && rmRatio ? rmRatio : '',
    // preserve enrichment fields if editing an existing exercise
    muscle_group:   (editingExIdx !== null ? EXERCISE_DB[editingExIdx].muscle_group  : '') || '',
    muscle_head:    (editingExIdx !== null ? EXERCISE_DB[editingExIdx].muscle_head   : '') || '',
    fiber_type:     (editingExIdx !== null ? EXERCISE_DB[editingExIdx].fiber_type    : '') || '',
    bucket:         (editingExIdx !== null ? EXERCISE_DB[editingExIdx].bucket        : '') || '',
    sport_bucket:   (editingExIdx !== null ? EXERCISE_DB[editingExIdx].sport_bucket  : '') || '',
    mechanism_text: (editingExIdx !== null ? EXERCISE_DB[editingExIdx].mechanism_text: '') || '',
    program_gap:    (editingExIdx !== null ? EXERCISE_DB[editingExIdx].program_gap   : '') || '',
    sport_transfer: (editingExIdx !== null ? EXERCISE_DB[editingExIdx].sport_transfer: null) || null,
  };

  if (editingExIdx !== null) {
    EXERCISE_DB[editingExIdx] = entry;
  } else {
    // Check for duplicate
    if (EXERCISE_DB.find(e=>e.name.toLowerCase()===name.toLowerCase())) {
      alert(`"${name}" already exists in the library.`); return;
    }
    EXERCISE_DB.push(entry);
  }

  persistExerciseDB();
  closeAddExerciseModal();
  renderLibrary();

  // If this exercise has a video, push it out to any saved programs that
  // already contain this exercise — new or updated, either way it should
  // show up everywhere this exercise is programmed, not just in new programs.
  if (video) {
    var syncResult = syncVideosAcrossPrograms(false);
    if (syncResult.exercisesUpdated > 0 && typeof showStatus === 'function') {
      showStatus('✅ Exercise saved — video synced to ' + syncResult.exercisesUpdated + ' spot' + (syncResult.exercisesUpdated===1?'':'s') + ' across ' + syncResult.programsTouched + ' program' + (syncResult.programsTouched===1?'':'s'));
    }
  }

  // Also add new cat to modal options if needed
  if (cat && !document.querySelector(`#modal-cat option[value="${cat}"]`)) {
    const o = document.createElement('option');
    o.value = o.textContent = cat;
    document.getElementById('modal-cat').insertBefore(o, document.querySelector('#modal-cat option[value="New Category…"]'));
  }
}

function deleteExercise() {
  if (editingExIdx === null) return;
  const name = EXERCISE_DB[editingExIdx].name;
  if (!confirm(`Delete "${name}" from the library?`)) return;
  EXERCISE_DB.splice(editingExIdx, 1);
  persistExerciseDB();
  closeAddExerciseModal();
  renderLibrary();
}

// Show/hide new cat input
document.addEventListener('change', e => {
  if (e.target.id === 'modal-cat') {
    document.getElementById('modal-newcat-wrap').style.display =
      e.target.value === 'New Category…' ? 'flex' : 'none';
  }
});

// ── Sub-tab navigation
// switchProgTab() is defined further below, alongside the RTP/Workload tab
// init logic — having it declared twice in this file previously meant the
// second definition silently won and the first was dead code (which is how
// the Periodization tab's initPeriodization() call went missing for a while).

