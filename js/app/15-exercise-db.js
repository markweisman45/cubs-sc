// js/app/15-exercise-db.js — part 15 of 21 of the dashboard core, split out of index.html
// Load order matters: index.html loads js/app/01 … 21 in order, where the inline script used to be.
// ── EXERCISE DATABASE (from ExerciseDB + Boyd IS program) ──
const SESSIONS = {

  // ─────────────────────────────────────────────────────
  // DAY 1 — LIFT (Squat / LB Plyo focus)
  // ─────────────────────────────────────────────────────
  day1: {
    label: 'Day 1 — Lift · Squat + LB Power',
    icon: '🏋️',
    accentColor: 'rgba(14,51,134,0.4)',
    pairings: {
      green: [
        { pair:'A', tag:'LB Primary', exercises:[
          { name:'Belt Squat Iso',        cat:'Squat Variations',    sets:4, reps:'1×6s ramp', tempo:'1600', rest:30,  load:'20–80% BW', notes:'Isometric ramp' },
          { name:'Box Squat',             cat:'Squat Variations',    sets:4, reps:2,           tempo:'2101', rest:30,  load:'82%', notes:'21″ box + chains' },
        ]},
        { pair:'B', tag:'LB Plyo + Ham', exercises:[
          { name:'Deep Squat Pulses',     cat:'LB Plyos',            sets:3, reps:6,           tempo:'1000', rest:180, load:'BW', notes:'Dynamic reversal' },
          { name:'Landmine RDL',          cat:'Hamstring',           sets:2, reps:5,           tempo:'1000', rest:60,  load:'65%', notes:'' },
        ]},
        { pair:'C', tag:'UB + Core', exercises:[
          { name:'DB SA Bench Press',     cat:'UB Horizontal Push',  sets:2, reps:5,           tempo:'2001', rest:60,  load:'70%', notes:'2×30s reps each' },
          { name:'Isokinetic SA Row',     cat:'UB Horizontal Pull',  sets:2, reps:5,           tempo:'2400', rest:60,  load:'50 lbs', notes:'' },
          { name:'Copenhagen Bench Plank',cat:'Hip ABD_ADD',         sets:2, reps:8,           tempo:'2110', rest:45,  load:'10 lbs', notes:'' },
          { name:'KB Arm Bar',            cat:'Shoulder Complex',    sets:2, reps:8,           tempo:'1000', rest:45,  load:'25 lbs', notes:'' },
          { name:'Hollow Hold',           cat:'Core Flexion anti',   sets:1, reps:3,           tempo:'1600', rest:30,  load:'BW', notes:'' },
          { name:'Superman Hold',         cat:'Core Flexion anti',   sets:1, reps:5,           tempo:'1400', rest:30,  load:'BW', notes:'' },
        ]},
        { pair:'ESD', tag:'Speed', exercises:[
          { name:'Tempo Runs',            cat:'ESD',                 sets:2, reps:'5×40yds',  tempo:'—',    rest:50,  load:'40 lbs sled', notes:'Linear tempo' },
        ]},
      ],
      yellow: [
        { pair:'A', tag:'LB Primary (−20%)', exercises:[
          { name:'Belt Squat Iso',        cat:'Squat Variations',    sets:3, reps:'1×6s ramp', tempo:'1600', rest:30,  load:'60% BW', notes:'Isometric ramp — reduced' },
          { name:'Box Squat',             cat:'Squat Variations',    sets:3, reps:2,           tempo:'2101', rest:30,  load:'65%', notes:'21″ box — no chains' },
        ]},
        { pair:'B', tag:'LB Plyo + Ham', exercises:[
          { name:'Deep Squat Pulses',     cat:'LB Plyos',            sets:2, reps:5,           tempo:'1000', rest:180, load:'BW', notes:'Submaximal effort' },
          { name:'Landmine RDL',          cat:'Hamstring',           sets:2, reps:5,           tempo:'1000', rest:60,  load:'55%', notes:'' },
        ]},
        { pair:'C', tag:'UB + Core', exercises:[
          { name:'DB SA Bench Press',     cat:'UB Horizontal Push',  sets:2, reps:5,           tempo:'2001', rest:60,  load:'60%', notes:'' },
          { name:'Isokinetic SA Row',     cat:'UB Horizontal Pull',  sets:2, reps:5,           tempo:'2400', rest:60,  load:'40 lbs', notes:'' },
          { name:'Copenhagen Bench Plank',cat:'Hip ABD_ADD',         sets:2, reps:6,           tempo:'2110', rest:45,  load:'BW', notes:'' },
          { name:'Hollow Hold',           cat:'Core Flexion anti',   sets:1, reps:3,           tempo:'1600', rest:30,  load:'BW', notes:'' },
        ]},
      ],
      red: [
        { pair:'A', tag:'Recovery Only', exercises:[
          { name:'Jefferson Curls',       cat:'Mobility',            sets:2, reps:3,           tempo:'6200', rest:60,  load:'BW', notes:'8s reps — load management' },
          { name:'T-Spine Wall Walks',    cat:'Mobility',            sets:2, reps:'5ea',       tempo:'2200', rest:60,  load:'BW', notes:'' },
          { name:'Hollow Hold',           cat:'Core Flexion anti',   sets:2, reps:3,           tempo:'1600', rest:30,  load:'BW', notes:'' },
          { name:'KB Arm Bar',            cat:'Shoulder Complex',    sets:2, reps:5,           tempo:'1000', rest:45,  load:'Light', notes:'Stability focus' },
        ]},
      ],
    },
    rationale: {
      green:  'Full Day 1 IS protocol. Belt Squat Iso pairs with Box Squat for CNS potentiation. LB Plyos superset with Hamstring accessory. Tempo Runs for ESD maintenance.',
      yellow: 'Modified Day 1 — volume reduced 25%, intensity reduced 20%. Maintain movement patterns without accumulating additional fatigue. No chains on Box Squat.',
      red:    'Day 1 replaced with mobility and low-load structural work. No bilateral loading. Monitor athlete response and retest CMJ before next session.',
    }
  },

  // ─────────────────────────────────────────────────────
  // DAY 2 — BULLPEN / Speed
  // ─────────────────────────────────────────────────────
  day2: {
    label: 'Day 2 — Bullpen · Speed + Ankle',
    icon: '⚡',
    accentColor: 'rgba(34,197,94,0.2)',
    pairings: {
      green: [
        { pair:'A', tag:'Ankle + Core', exercises:[
          { name:'Ankle Iso SL',              cat:'Calf Ankle',          sets:2, reps:'4×15s ea', tempo:'4210', rest:60,  load:'25 lbs', notes:'Alternate legs' },
          { name:'Cable Reverse Throw',       cat:'Core Extension anti', sets:2, reps:'8ea',      tempo:'1000', rest:60,  load:'—', notes:'Quantum cable' },
        ]},
        { pair:'B', tag:'Mobility + LB Plyo', exercises:[
          { name:'Jefferson Curls',           cat:'Mobility',            sets:1, reps:3,           tempo:'6200', rest:60,  load:'20 lbs', notes:'8s reps' },
          { name:'Zercher FFE Split Squat',   cat:'Squat Variations',    sets:1, reps:'8ea',       tempo:'3100', rest:60,  load:'50 lbs', notes:'Knee over toe' },
          { name:'T-Spine Wall Walks',        cat:'Mobility',            sets:1, reps:'5ea',       tempo:'2200', rest:60,  load:'BW', notes:'' },
          { name:'Jump Rope',                 cat:'LB Plyos',            sets:1, reps:'10×30s',   tempo:'3100', rest:60,  load:'BW', notes:'' },
          { name:'Overcoming Ankle Iso DL',   cat:'Calf Ankle',          sets:1, reps:20,          tempo:'3000', rest:60,  load:'BW', notes:'1 min total' },
          { name:'Non Dominant Scoop Toss',   cat:'UB Plyos',            sets:1, reps:20,          tempo:'1000', rest:60,  load:'10 lbs', notes:'2×20s' },
        ]},
        { pair:'C', tag:'ESD Conditioning', exercises:[
          { name:'Shuttles (30–60yds)',        cat:'ESD',                 sets:2, reps:6,           tempo:'—',    rest:60,  load:'—', notes:'2×15yd and back every 30s' },
        ]},
      ],
      yellow: [
        { pair:'A', tag:'Ankle + Core', exercises:[
          { name:'Ankle Iso SL',              cat:'Calf Ankle',          sets:2, reps:'3×15s ea', tempo:'4210', rest:60,  load:'15 lbs', notes:'Submaximal' },
          { name:'Cable Reverse Throw',       cat:'Core Extension anti', sets:2, reps:'6ea',      tempo:'1000', rest:60,  load:'Light', notes:'' },
        ]},
        { pair:'B', tag:'Mobility + Plyo', exercises:[
          { name:'Jefferson Curls',           cat:'Mobility',            sets:1, reps:3,           tempo:'6200', rest:60,  load:'BW', notes:'Unloaded' },
          { name:'T-Spine Wall Walks',        cat:'Mobility',            sets:2, reps:'5ea',       tempo:'2200', rest:60,  load:'BW', notes:'' },
          { name:'Jump Rope',                 cat:'LB Plyos',            sets:1, reps:'5×30s',    tempo:'3100', rest:60,  load:'BW', notes:'Reduced volume' },
          { name:'Non Dominant Scoop Toss',   cat:'UB Plyos',            sets:1, reps:10,          tempo:'1000', rest:60,  load:'Light', notes:'' },
        ]},
        { pair:'C', tag:'Light ESD', exercises:[
          { name:'Shuttles (30–60yds)',        cat:'ESD',                 sets:1, reps:4,           tempo:'—',    rest:90,  load:'—', notes:'Reduced intensity' },
        ]},
      ],
      red: [
        { pair:'A', tag:'Mobility Only', exercises:[
          { name:'Jefferson Curls',           cat:'Mobility',            sets:2, reps:3,           tempo:'6200', rest:60,  load:'BW', notes:'Passive stretch' },
          { name:'T-Spine Wall Walks',        cat:'Mobility',            sets:2, reps:'5ea',       tempo:'2200', rest:60,  load:'BW', notes:'' },
          { name:'Ankle CAR',                 cat:'Calf Ankle',          sets:2, reps:'5ea',       tempo:'—',    rest:30,  load:'BW', notes:'Controlled articular rotation' },
        ]},
      ],
    },
    rationale: {
      green:  'Day 2 Bullpen structure. Ankle isometrics pair with core. Mobility superset with LB plyos and UB reactive work. ESD shuttles for conditioning.',
      yellow: 'Volume cut 25–30%, sled distance reduced. Ankle loading decreased. ESD kept but reduced to 1 set. Mobility priority.',
      red:    'Mobility and joint health only. No plyometrics, no ESD. Ankle CARs for maintenance. Full recovery emphasis.',
    }
  },

  // ─────────────────────────────────────────────────────
  // DAY 3 — LIFT (Power / Olympic focus)
  // ─────────────────────────────────────────────────────
  day3: {
    label: 'Day 3 — Lift · Power + Olympic',
    icon: '💥',
    accentColor: 'rgba(204,52,51,0.25)',
    pairings: {
      green: [
        { pair:'A', tag:'LB Plyo + UB Plyo', exercises:[
          { name:'Trap Bar Jumps',            cat:'LB Plyos',            sets:3, reps:3,           tempo:'1000', rest:30,  load:'135 lbs', notes:'Max intent' },
          { name:'MB Overhead Slam',          cat:'UB Plyos',            sets:3, reps:4,           tempo:'1000', rest:180, load:'6 kg', notes:'' },
        ]},
        { pair:'B', tag:'Squat + UB Push', exercises:[
          { name:'Safety Bar Step Up',        cat:'Squat Variations',    sets:3, reps:'3ea',       tempo:'2111', rest:90,  load:'245 lbs', notes:'' },
          { name:'Isokinetic SA Press',       cat:'UB Horizontal Push',  sets:2, reps:4,           tempo:'4101', rest:75,  load:'100 lbs', notes:'' },
        ]},
        { pair:'C', tag:'UB + LB Accessory', exercises:[
          { name:'Landmine Split Jerk',       cat:'UB Vertical Push',    sets:2, reps:4,           tempo:'2011', rest:60,  load:'90 lbs', notes:'' },
          { name:'ST Leg Bridge Switches',    cat:'Hamstring',           sets:2, reps:5,           tempo:'1201', rest:60,  load:'BW', notes:'' },
          { name:'KB Drop Lunge',             cat:'Squat Variations',    sets:2, reps:8,           tempo:'1601', rest:45,  load:'50 lbs', notes:'' },
        ]},
        { pair:'D', tag:'Hip + Arms', exercises:[
          { name:'K-Pulley Split Stance Repeats', cat:'Hip ABD_ADD',     sets:2, reps:6,           tempo:'1100', rest:45,  load:'—', notes:'' },
          { name:'Isokinetic Lateral Squat',  cat:'Hip ABD_ADD',         sets:2, reps:5,           tempo:'1511', rest:45,  load:'—', notes:'' },
          { name:'Triceps Extension (variations)', cat:'Biceps Triceps', sets:2, reps:8,           tempo:'3100', rest:45,  load:'50 lbs', notes:'' },
          { name:'Seated Calf Raise',         cat:'Calf Ankle',          sets:2, reps:10,          tempo:'2100', rest:45,  load:'25 lbs', notes:'' },
        ]},
      ],
      yellow: [
        { pair:'A', tag:'LB Plyo + UB Plyo (mod)', exercises:[
          { name:'Trap Bar Jumps',            cat:'LB Plyos',            sets:2, reps:3,           tempo:'1000', rest:30,  load:'95 lbs', notes:'Submaximal — 70%' },
          { name:'MB Overhead Slam',          cat:'UB Plyos',            sets:2, reps:4,           tempo:'1000', rest:180, load:'4 kg', notes:'' },
        ]},
        { pair:'B', tag:'Squat + UB Push (mod)', exercises:[
          { name:'Safety Bar Step Up',        cat:'Squat Variations',    sets:3, reps:'3ea',       tempo:'2111', rest:90,  load:'185 lbs', notes:'−25% load' },
          { name:'Isokinetic SA Press',       cat:'UB Horizontal Push',  sets:2, reps:4,           tempo:'4101', rest:75,  load:'75 lbs', notes:'Modified load' },
        ]},
        { pair:'C', tag:'Accessory', exercises:[
          { name:'ST Leg Bridge Switches',    cat:'Hamstring',           sets:2, reps:5,           tempo:'1201', rest:60,  load:'BW', notes:'' },
          { name:'Triceps Extension (variations)', cat:'Biceps Triceps', sets:2, reps:8,           tempo:'3100', rest:45,  load:'35 lbs', notes:'' },
          { name:'Seated Calf Raise',         cat:'Calf Ankle',          sets:2, reps:10,          tempo:'2100', rest:45,  load:'15 lbs', notes:'' },
        ]},
      ],
      red: [
        { pair:'A', tag:'Low-Load Movement', exercises:[
          { name:'MB Overhead Slam',          cat:'UB Plyos',            sets:1, reps:3,           tempo:'1000', rest:60,  load:'2 kg', notes:'Light / movement quality' },
          { name:'ST Leg Bridge Switches',    cat:'Hamstring',           sets:2, reps:5,           tempo:'1201', rest:60,  load:'BW', notes:'' },
          { name:'KB Arm Bar',                cat:'Shoulder Complex',    sets:2, reps:'5ea',       tempo:'1000', rest:45,  load:'Light', notes:'' },
        ]},
      ],
    },
    rationale: {
      green:  'Day 3 power focus. Trap Bar Jumps superset with MB Overhead Slam for full-body CNS activation. Safety Bar Step Up and Isokinetic SA Press in B pairing. Hip ABD/ADD and arm work in D pairing.',
      yellow: 'Power work maintained but volume −25% and loads −20%. Trap Bar Jump weight reduced to prevent CNS overreach. Hip and arm accessories kept at lighter load.',
      red:    'Power session replaced with low-load movement quality work. Hamstring and shoulder stability only. No bilateral loading or high-velocity work.',
    }
  },

  // ─────────────────────────────────────────────────────
  // DAY 4 — PRIMER / Sled + 1080
  // ─────────────────────────────────────────────────────
  day4: {
    label: 'Day 4 — Primer · Sled + Speed',
    icon: '🚀',
    accentColor: 'rgba(245,158,11,0.2)',
    pairings: {
      green: [
        { pair:'A', tag:'Sled March', exercises:[
          { name:'Reverse Sled March',        cat:'Strongman Variations',sets:2, reps:'20 steps', tempo:'1100', rest:90,  load:'35 lbs', notes:'' },
          { name:'Sled March',                cat:'Strongman Variations',sets:2, reps:'15 steps', tempo:'1100', rest:90,  load:'225 lbs', notes:'' },
        ]},
        { pair:'B', tag:'UB + Acceleration', exercises:[
          { name:'DB Incline Bench Press',    cat:'UB Horizontal Push',  sets:3, reps:6,           tempo:'2201', rest:75,  load:'75%', notes:'' },
          { name:'Cable High to Low Row',     cat:'UB Vertical Pull',    sets:3, reps:'16ea',      tempo:'1301', rest:75,  load:'—', notes:'' },
        ]},
        { pair:'C', tag:'1080 Sprint', exercises:[
          { name:'1080 Sprint — Accel',       cat:'Acceleration',        sets:2, reps:10,          tempo:'3110', rest:15,  load:'15 lbs', notes:'Resisted acceleration' },
          { name:'1080 Sprint — MaxV',        cat:'Acceleration',        sets:2, reps:10,          tempo:'3310', rest:10,  load:'5 lbs', notes:'Max velocity' },
        ]},
      ],
      yellow: [
        { pair:'A', tag:'Light Sled', exercises:[
          { name:'Reverse Sled March',        cat:'Strongman Variations',sets:2, reps:'15 steps', tempo:'1100', rest:90,  load:'25 lbs', notes:'Reduced — activation only' },
          { name:'Sled March',                cat:'Strongman Variations',sets:1, reps:'15 steps', tempo:'1100', rest:90,  load:'135 lbs', notes:'−40% load' },
        ]},
        { pair:'B', tag:'UB Maintenance', exercises:[
          { name:'DB Incline Bench Press',    cat:'UB Horizontal Push',  sets:2, reps:6,           tempo:'2201', rest:75,  load:'60%', notes:'' },
          { name:'Cable High to Low Row',     cat:'UB Vertical Pull',    sets:2, reps:'12ea',      tempo:'1301', rest:75,  load:'Light', notes:'' },
        ]},
        { pair:'C', tag:'Submaximal Speed', exercises:[
          { name:'1080 Sprint — Accel',       cat:'Acceleration',        sets:1, reps:6,           tempo:'3110', rest:20,  load:'10 lbs', notes:'~85% effort' },
        ]},
      ],
      red: [
        { pair:'A', tag:'Active Recovery', exercises:[
          { name:'Reverse Sled March',        cat:'Strongman Variations',sets:1, reps:'10 steps', tempo:'1100', rest:90,  load:'BW (no sled)', notes:'Walk — no resistance' },
          { name:'Cable High to Low Row',     cat:'UB Vertical Pull',    sets:2, reps:'10ea',      tempo:'1301', rest:60,  load:'Very light', notes:'Blood flow only' },
        ]},
      ],
    },
    rationale: {
      green:  'Day 4 primer. Sled march for hip flexor activation and CNS priming. UB push/pull supersetted. 1080 sprints — resisted acceleration then max velocity run.',
      yellow: 'Sled load cut 40%, sprint reps halved. UB volume reduced. Keep movement quality — no maximal CNS efforts when yellow.',
      red:    'No sled loading. Light cable work for blood flow. Walk as active recovery. Deload before next game day.',
    }
  },

  // ─────────────────────────────────────────────────────
  // GAME DAY PRIMER
  // ─────────────────────────────────────────────────────
  gameday: {
    label: 'Game Day Primer',
    icon: '⚾',
    accentColor: 'rgba(14,51,134,0.5)',
    pairings: {
      green: [
        { pair:'A', tag:'CNS Activation', exercises:[
          { name:'Trap Bar Jumps',            cat:'LB Plyos',            sets:2, reps:3,           tempo:'1000', rest:30,  load:'95 lbs', notes:'Sub-max — prime only' },
          { name:'MB Overhead Slam',          cat:'UB Plyos',            sets:2, reps:3,           tempo:'1000', rest:60,  load:'4 kg', notes:'' },
          { name:'Non Dominant Scoop Toss',   cat:'UB Plyos',            sets:2, reps:'5ea',       tempo:'1000', rest:30,  load:'4 kg', notes:'' },
        ]},
        { pair:'B', tag:'Sprint Prep', exercises:[
          { name:'1080 Sprint — Accel',       cat:'Acceleration',        sets:2, reps:3,           tempo:'3110', rest:30,  load:'5 lbs', notes:'Game-speed priming' },
          { name:'Ankle Iso SL',              cat:'Calf Ankle',          sets:1, reps:'2×15s',     tempo:'4210', rest:30,  load:'BW', notes:'Pre-game ankle activation' },
        ]},
        { pair:'C', tag:'Movement Prep', exercises:[
          { name:'T-Spine Wall Walks',        cat:'Mobility',            sets:1, reps:'5ea',       tempo:'2200', rest:30,  load:'BW', notes:'' },
          { name:'Copenhagen Floor Plank',    cat:'Hip ABD_ADD',         sets:1, reps:'10s',       tempo:'—',    rest:30,  load:'BW', notes:'' },
          { name:'Band Pull Aparts',          cat:'Shoulder Complex',    sets:2, reps:15,          tempo:'1000', rest:30,  load:'Light band', notes:'' },
        ]},
      ],
      yellow: [
        { pair:'A', tag:'Light Activation', exercises:[
          { name:'MB Overhead Slam',          cat:'UB Plyos',            sets:2, reps:3,           tempo:'1000', rest:60,  load:'3 kg', notes:'Submaximal' },
          { name:'Non Dominant Scoop Toss',   cat:'UB Plyos',            sets:1, reps:'5ea',       tempo:'1000', rest:30,  load:'3 kg', notes:'' },
        ]},
        { pair:'B', tag:'Movement Prep', exercises:[
          { name:'Ankle Iso SL',              cat:'Calf Ankle',          sets:1, reps:'2×15s',     tempo:'4210', rest:30,  load:'BW', notes:'' },
          { name:'T-Spine Wall Walks',        cat:'Mobility',            sets:1, reps:'5ea',       tempo:'2200', rest:30,  load:'BW', notes:'' },
          { name:'Band Pull Aparts',          cat:'Shoulder Complex',    sets:2, reps:15,          tempo:'1000', rest:30,  load:'Light band', notes:'' },
        ]},
      ],
      red: [
        { pair:'A', tag:'Warm-Up Only', exercises:[
          { name:'T-Spine Wall Walks',        cat:'Mobility',            sets:1, reps:'5ea',       tempo:'2200', rest:30,  load:'BW', notes:'Passive mobility' },
          { name:'Band Pull Aparts',          cat:'Shoulder Complex',    sets:1, reps:10,          tempo:'1000', rest:30,  load:'Light band', notes:'' },
          { name:'Ankle CAR',                 cat:'Calf Ankle',          sets:1, reps:'5ea',       tempo:'—',    rest:30,  load:'BW', notes:'Joint prep only' },
        ]},
      ],
    },
    rationale: {
      green:  'Game day primer — high intent, low volume. Trap Bar Jumps and MB Slams prime CNS. Resisted 1080 sprints at game speed. Total time < 20 min. Preserve output for competition.',
      yellow: 'Game day on yellow: remove heavy plyos and sprints. MB work only for upper body priming. Movement prep and ankle activation. Protect athlete for game.',
      red:    'Red on game day: mobility and joint prep only. Inform medical staff. Athlete should be evaluated before competing.',
    }
  },

  // ─────────────────────────────────────────────────────
  // TRAVEL DAY
  // ─────────────────────────────────────────────────────
  travel: {
    label: 'Travel Day — Maintenance',
    icon: '✈️',
    accentColor: 'rgba(100,100,120,0.3)',
    pairings: {
      green: [
        { pair:'A', tag:'Hotel / Minimal Equipment', exercises:[
          { name:'Jefferson Curls',           cat:'Mobility',            sets:2, reps:3,           tempo:'6200', rest:60,  load:'BW', notes:'Spine decompression post-flight' },
          { name:'T-Spine Wall Walks',        cat:'Mobility',            sets:2, reps:'5ea',       tempo:'2200', rest:45,  load:'BW', notes:'' },
          { name:'Copenhagen Floor Plank',    cat:'Hip ABD_ADD',         sets:2, reps:'20s',       tempo:'—',    rest:30,  load:'BW', notes:'' },
          { name:'Hollow Hold',               cat:'Core Flexion anti',   sets:2, reps:3,           tempo:'1600', rest:30,  load:'BW', notes:'' },
          { name:'Superman Hold',             cat:'Core Flexion anti',   sets:2, reps:5,           tempo:'1400', rest:30,  load:'BW', notes:'' },
          { name:'Band Pull Aparts',          cat:'Shoulder Complex',    sets:2, reps:15,          tempo:'1000', rest:30,  load:'Band', notes:'' },
        ]},
      ],
      yellow: [
        { pair:'A', tag:'Recovery Focus', exercises:[
          { name:'Jefferson Curls',           cat:'Mobility',            sets:2, reps:3,           tempo:'6200', rest:60,  load:'BW', notes:'' },
          { name:'T-Spine Wall Walks',        cat:'Mobility',            sets:2, reps:'5ea',       tempo:'2200', rest:45,  load:'BW', notes:'' },
          { name:'Hollow Hold',               cat:'Core Flexion anti',   sets:1, reps:3,           tempo:'1600', rest:30,  load:'BW', notes:'' },
        ]},
      ],
      red: [
        { pair:'A', tag:'Rest Day', exercises:[
          { name:'Jefferson Curls',           cat:'Mobility',            sets:1, reps:3,           tempo:'6200', rest:60,  load:'BW', notes:'Passive only' },
          { name:'T-Spine Wall Walks',        cat:'Mobility',            sets:1, reps:'5ea',       tempo:'2200', rest:45,  load:'BW', notes:'' },
        ]},
      ],
    },
    rationale: {
      green:  'Travel day bodyweight maintenance. No gym access assumed. Focus on spine decompression (Jefferson Curls), T-spine mobility, and core. 20–25 min total.',
      yellow: 'Reduced travel day. Mobility and passive recovery only. Prioritize sleep and nutrition on travel days.',
      red:    'True rest day. Minimal movement. Encourage hydration, nutrition, and sleep quality monitoring.',
    }
  },
};

// Category color map
const CAT_COLORS = {
  'Squat Variations':          'rgba(59,122,196,0.25)',
  'Deadlift Variations':       'rgba(59,122,196,0.2)',
  'Hamstring':                 'rgba(245,158,11,0.2)',
  'Calf Ankle':                'rgba(34,197,94,0.15)',
  'Hip ABD_ADD':               'rgba(168,85,247,0.2)',
  'UB Horizontal Push':        'rgba(204,52,51,0.2)',
  'UB Vertical Push':          'rgba(204,52,51,0.15)',
  'UB Horizontal Pull':        'rgba(6,182,212,0.2)',
  'UB Vertical Pull':          'rgba(6,182,212,0.15)',
  'Biceps Triceps':            'rgba(255,255,255,0.06)',
  'Shoulder Complex':          'rgba(255,200,100,0.15)',
  'Core Flexion anti':         'rgba(255,255,255,0.05)',
  'Core Extension anti':       'rgba(255,255,255,0.05)',
  'Core Rotation anti':        'rgba(255,255,255,0.05)',
  'LB Plyos':                  'rgba(34,197,94,0.2)',
  'UB Plyos':                  'rgba(34,197,94,0.15)',
  'Olympic Variations':        'rgba(245,158,11,0.25)',
  'Acceleration':              'rgba(245,158,11,0.2)',
  'ESD':                       'rgba(100,180,255,0.15)',
  'Strongman Variations':      'rgba(204,52,51,0.12)',
  'Mobility':                  'rgba(100,220,180,0.15)',
};

function getReadiness(override) {
  if (override !== 'auto') return override;
  const p = PLAYERS[currentPlayer];
  if (!p) return 'yellow';
  return athleteStatusClass(getAthleteStatus(currentPlayer).status);
}

// Session generator (Program tab): afterGenerate (17-print-pitchers-storage) adds the Save / Print / Copy bar
function generateProgram() {
  var r = generateProgramCore();
  afterGenerate();
  return r;
}
function generateProgramCore() {
  console.log('[generateProgram] called');
  const athlete   = document.getElementById('prog-athlete').value;
  const dayKey    = document.getElementById('prog-day').value;
  console.log('[generateProgram] athlete:', athlete, 'dayKey:', dayKey);
  const macro     = document.getElementById('prog-macro').value;
  const meso      = document.getElementById('prog-meso').value;
  const week      = parseInt(document.getElementById('prog-week').value) || 1;
  const rdOverride= document.getElementById('prog-readiness').value;
  const acwr      = document.getElementById('prog-acwr').value;
  const cmjDays   = parseInt(document.getElementById('prog-cmj').value);

  const readiness = getReadiness(rdOverride);
  const session   = SESSIONS[dayKey];
  // New session types (lift1-4, primer, etc) have cats but no smart pairings
  // Build basic pairings from the cats array  
  if (!session || !session.pairings) {
    if (session && session.cats && session.cats.length) {
      // Build simple pairings from cats
      const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
      const fakePairings = session.cats.map((cat, i) => {
        const exList = EXERCISE_DB.filter(e => e.cat === cat).slice(0, 3);
        return {
          pair: letters[i] || String(i+1),
          tag:  cat,
          exercises: exList.length ? exList.map(e => ({
            name: e.name, cat: e.cat, video: e.video||'',
            sets: 3, reps: '5', tempo: '3-1-1-0', rest: 90,
            load: '', notes: '', liftKey: e.liftKey||''
          })) : [{ name:'— Select Exercise —', cat:cat, sets:3, reps:'5', tempo:'3-1-1-0', rest:90, load:'', notes:'', liftKey:'' }]
        };
      });
      // Inject fake pairings and continue
      const fakeSess = { ...session, pairings: { green: fakePairings, yellow: fakePairings, red: fakePairings } };
      SESSIONS[dayKey] = fakeSess;
    } else {
      generateTemplate();
      return;
    }
  }

  const mesoData  = MESO[meso];
  const phase     = PHASE_PARAMS[meso] || PHASE_PARAMS['power1'];
  const sc        = readiness === 'green' ? 'green' : readiness === 'red' ? 'red' : 'yellow';
  const lm        = loadMod(readiness);

  // Build smart pairings from the exercise library
  const pairings  = buildSmartPairings(dayKey, readiness, meso, week, macro);

  const acwrNote = acwr === 'high' ? '⚠️ ACWR elevated — volume cap enforced' : acwr === 'low' ? '📈 ACWR low — consider extra volume' : '';

  const cmjNote  = cmjDays >= 7 ? '⚠️ CMJ data stale (7+ days)' : cmjDays >= 4 ? '🕐 CMJ 4–6 days old' : '✅ Recent CMJ data';
  const date     = new Date().toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric',year:'numeric'});

  // Count how many exercises have 1RM data
  const rmFilled  = pairings.flatMap(p=>p.exercises).filter(e=>e.liftKey && (isBWLift(e.liftKey) ? currentBodyWeight(athlete) : get1RM(athlete,e.liftKey))).length;
  const rmTotal   = pairings.flatMap(p=>p.exercises).filter(e=>e.liftKey).length;

  let html = `<div class="card section-mb" style="border-color:${session.accentColor};margin-bottom:20px;">
    <div style="display:flex;align-items:flex-start;justify-content:space-between;margin-bottom:18px;flex-wrap:wrap;gap:12px;">
      <div>
        <div style="font-family:'Bebas Neue',sans-serif;font-size:26px;letter-spacing:1.5px;">${session.icon} ${athlete} — ${session.label}</div>
        <div style="font-size:11px;color:var(--text2);margin-top:4px;">${macro.replace('-',' ').toUpperCase()} · ${mesoData.label} · ${phase.desc} · Week ${week} · ${date}</div>
        <div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap;">
          <span class="pill ${sc}">${readiness.toUpperCase()} READINESS</span>
          ${acwrNote ? `<span style="font-size:10px;padding:3px 8px;border-radius:8px;background:rgba(245,158,11,0.15);color:var(--yellow);">${acwrNote}</span>` : ''}
          <span style="font-size:10px;padding:3px 8px;border-radius:8px;background:rgba(255,255,255,0.05);color:var(--text2);">${cmjNote}</span>

          <span style="font-size:10px;padding:3px 8px;border-radius:8px;background:${rmFilled===rmTotal&&rmTotal>0?'rgba(34,197,94,0.15)':'rgba(245,158,11,0.1)'};color:${rmFilled===rmTotal&&rmTotal>0?'var(--green)':'var(--yellow)'};">
            💪 1RM: ${rmFilled}/${rmTotal} loaded
          </span>
        </div>
      </div>
      <div style="display:flex;gap:12px;text-align:center;">
        <div style="background:var(--bg3);padding:10px 14px;border-radius:var(--radius-sm);">
          <div style="font-family:'DM Mono',monospace;font-size:18px;color:var(--cubs-light-blue);">${Math.round(mesoData.ballLoad*lm)}%</div>
          <div style="font-size:9px;color:var(--text3);text-transform:uppercase;letter-spacing:0.5px;">Ballistic</div>
        </div>
        <div style="background:var(--bg3);padding:10px 14px;border-radius:var(--radius-sm);">
          <div style="font-family:'DM Mono',monospace;font-size:18px;color:var(--cubs-light-blue);">${Math.round(mesoData.primLoad*lm)}%</div>
          <div style="font-size:9px;color:var(--text3);text-transform:uppercase;letter-spacing:0.5px;">Primary</div>
        </div>
        <div style="background:var(--bg3);padding:10px 14px;border-radius:var(--radius-sm);">
          <div style="font-family:'DM Mono',monospace;font-size:18px;color:var(--cubs-light-blue);">${phase.reps}</div>
          <div style="font-size:9px;color:var(--text3);text-transform:uppercase;letter-spacing:0.5px;">Rep Target</div>
        </div>
      </div>
    </div>`;

  // Store live session state for inline editing
  _currentSession = { athlete, mesoKey: meso, readiness, pairings: JSON.parse(JSON.stringify(pairings)) };

  // Render pairings into named container so edits can refresh in-place
  const pairingsHTML = pairings.map((pair, i) =>
    renderSmartPairing(pair, athlete, meso, readiness, i)
  ).join('');

  html += `<div id="pairings-container">${pairingsHTML}</div>`;
  html += `<button class="add-ex-row-btn" style="margin:4px 0 8px;" data-ex-btn="add-pair" data-pi="0">+ Add Pairing Block</button>`;

  // Phase rationale
  html += `<div class="rationale-box" style="margin-top:8px;font-size:11px;color:var(--text2);">
    💡 <strong>${phase.desc}</strong> · ${session.rationale?.[readiness] || session.rationale?.['yellow'] || ''}
    ${rmTotal > rmFilled ? `<br><span style="color:var(--yellow);">⚠ ${rmTotal-rmFilled} exercise${rmTotal-rmFilled>1?'s':''} missing 1RM — go to 🏋️ 1RM Database to add values for exact loads.</span>` : ''}
  </div></div>`;

  document.getElementById('programOutput').innerHTML = html;
  attachSessionListeners();
}


function generateWeek() { var r = generateWeeklyPlan(); afterGenerate(); return r; }
function generateWeeklyPlan() {
  const athlete    = document.getElementById('prog-athlete').value;
  const rdOverride = document.getElementById('prog-readiness').value;
  const readiness  = getReadiness(rdOverride);
  const meso       = document.getElementById('prog-meso').value;
  const week       = parseInt(document.getElementById('prog-week').value) || 1;
  const macro      = document.getElementById('prog-macro').value;
  const mesoData   = MESO[meso];
  const phase      = PHASE_PARAMS[meso] || PHASE_PARAMS['power1'];
  const sc         = readiness === 'green' ? 'green' : readiness === 'red' ? 'red' : 'yellow';

  const weekPlan = [
    { day:'Mon', label:'Day 1', key:'day1',    type:'lift',    game:false },
    { day:'Tue', label:'Game',  key:'gameday', type:'game',    game:true  },
    { day:'Wed', label:'Day 2', key:'day2',    type:'bullpen', game:false },
    { day:'Thu', label:'Game',  key:'gameday', type:'game',    game:true  },
    { day:'Fri', label:'Day 3', key:'day3',    type:'lift',    game:false },
    { day:'Sat', label:'Game',  key:'gameday', type:'game',    game:true  },
    { day:'Sun', label:'Day 4', key:'day4',    type:'primer',  game:false },
  ];
  const typeColor = { lift:'var(--cubs-light-blue)', bullpen:'var(--green)', primer:'var(--yellow)', game:'var(--cubs-red)' };

  let html = `<div class="card" style="margin-bottom:16px;">
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;flex-wrap:wrap;gap:8px;">
      <div>
        <div style="font-family:'Bebas Neue',sans-serif;font-size:22px;letter-spacing:1px;">📅 ${athlete} — Week ${week} · ${mesoData.label}</div>
        <div style="font-size:11px;color:var(--text2);">${phase.desc} · ${readiness.toUpperCase()} Readiness · Click any day to expand &amp; edit</div>
      </div>
      <span class="pill ${sc}">${readiness.toUpperCase()}</span>
    </div>
    <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:8px;">`;

  weekPlan.forEach((d, i) => {
    const s = SESSIONS[d.key];
    const smartPairings = d.game ? [] : buildSmartPairings(d.key, readiness, meso, week, macro);
    const exCount = smartPairings.reduce((t,p) => t + p.exercises.length, 0);
    const col = typeColor[d.type] || 'var(--text3)';
    const border = `1px solid rgba(255,255,255,0.08)`;

    html += `<div id="week-day-card-${i}" style="background:var(--bg3);border:${border};border-radius:var(--radius-sm);padding:10px;cursor:pointer;transition:border-color 0.15s;"
      onclick="expandWeekDay(${i}, '${d.key}', '${jsq(athlete)}', '${jsq(meso)}', '${readiness}', ${week}, '${macro}')"
      onmouseover="this.style.borderColor='${col}'" onmouseout="this.style.borderColor='rgba(255,255,255,0.08)'">
      <div style="font-size:9px;text-transform:uppercase;letter-spacing:0.5px;color:var(--text3);">${d.day}</div>
      <div style="font-size:13px;font-weight:600;margin:3px 0 6px;color:${col};">${s?.icon||''} ${d.label}</div>
      ${d.game
        ? `<div style="font-size:10px;color:var(--cubs-red);padding:3px 6px;background:rgba(204,52,51,0.12);border-radius:4px;">⚾ Game Day</div>`
        : `<div style="font-size:9px;color:var(--text3);">${smartPairings.length} pairings · ${exCount} ex</div>
           ${smartPairings.slice(0,3).map(p=>`<div style="font-size:9px;color:var(--text3);padding:1px 0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${p.pair}: ${p.tag}</div>`).join('')}`
      }
      <div style="font-size:9px;color:${col};margin-top:6px;opacity:0.7;">▼ click to edit</div>
    </div>`;
  });

  html += `</div></div>
  <div id="week-day-expanded" style="margin-top:4px;"></div>`;

  document.getElementById('programOutput').innerHTML = html;
  document.getElementById('weeklyPlanOutput').style.display = 'none';
}

// Expand a specific day from the weekly view — shows full editable session below
function expandWeekDay(cardIdx, dayKey, athlete, meso, readiness, week, macro) {
  // Highlight selected card
  for (let i=0; i<7; i++) {
    const c = document.getElementById(`week-day-card-${i}`);
    if (c) c.style.borderColor = i===cardIdx ? 'var(--cubs-light-blue)' : 'rgba(255,255,255,0.08)';
  }

  const session = SESSIONS[dayKey];
  if (!session) return;
  const phase    = PHASE_PARAMS[meso] || PHASE_PARAMS['power1'];
  const pairings = buildSmartPairings(dayKey, readiness, meso, week, macro);
  const lm       = loadMod(readiness);
  const sc       = readiness === 'green' ? 'green' : readiness === 'red' ? 'red' : 'yellow';

  _currentSession = { athlete, mesoKey: meso, readiness, pairings: JSON.parse(JSON.stringify(pairings)) };

  const pairingsHTML = pairings.map((p,i) => renderSmartPairing(p, athlete, meso, readiness, i)).join('');
  const exp = document.getElementById('week-day-expanded');
  exp.innerHTML = `
    <div class="card" style="border-color:${session.accentColor};margin-bottom:12px;">
      <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px;flex-wrap:wrap;">
        <div style="font-family:'Bebas Neue',sans-serif;font-size:22px;letter-spacing:1px;">${session.icon} ${athlete} — ${session.label}</div>
        <span class="pill ${sc}">${readiness.toUpperCase()}</span>
        <span style="font-size:10px;color:var(--text2);padding:3px 8px;background:rgba(255,255,255,0.04);border-radius:8px;">${phase.desc} · Wk ${week}</span>
      </div>
      <div id="pairings-container">${pairingsHTML}</div>
      <button class="add-ex-row-btn" style="margin:4px 0 8px;" data-ex-btn="add-pair" data-pi="0">+ Add Pairing Block</button>
      <div class="rationale-box" style="margin-top:8px;">💡 ${session.rationale?.[readiness] || phase.desc}</div>
    </div>`;

  exp.scrollIntoView({ behavior: 'smooth', block: 'start' });
  attachSessionListeners();
}


// ══════════════════════════════════════════════
// WEEKLY CALENDAR VIEW (static reference)
// ══════════════════════════════════════════════
function buildWeekView() {
  const days = [
    {day:'Mon',label:'Day 1 — Lift',   type:'lift',   key:'day1',    game:false},
    {day:'Tue',label:'Game',           type:'game',   key:'gameday', game:true},
    {day:'Wed',label:'Day 2 — Bullpen',type:'bullpen',key:'day2',    game:false},
    {day:'Thu',label:'Game',           type:'game',   key:'gameday', game:true},
    {day:'Fri',label:'Day 3 — Lift',   type:'lift',   key:'day3',    game:false},
    {day:'Sat',label:'Game',           type:'game',   key:'gameday', game:true},
    {day:'Sun',label:'Day 4 — Primer', type:'primer', key:'day4',    game:false},
  ];
  const dates = [13,14,15,16,17,18,19];
  const colors = {lift:'var(--cubs-light-blue)',bullpen:'var(--green)',primer:'var(--yellow)',game:'var(--cubs-red)'};
  document.getElementById('weekGrid').innerHTML = days.map((d,i)=>{
    const s = SESSIONS[d.key];
    const pairings = s?.pairings['green'] || [];
    const isToday = i === 0;
    const c = colors[d.type] || 'var(--text3)';
    return `<div class="day-cell ${isToday?'today':''} ${d.game?'game-day':''}">
      <div class="day-label">${d.day}</div>
      <div class="day-date">Apr ${dates[i]}</div>
      ${d.game?`<div class="day-workout game">⚾ Game</div>`:''}
      <div class="day-workout" style="background:rgba(255,255,255,0.04);color:${c};">${s?.icon||''} ${d.label}</div>
      ${pairings.slice(0,3).map(p=>`<div style="font-size:9px;color:var(--text3);padding:2px 0;">${p.pair}: ${p.tag}</div>`).join('')}
    </div>`;
  }).join('');
}

