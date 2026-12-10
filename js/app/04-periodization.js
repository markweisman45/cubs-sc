// js/app/04-periodization.js — part 4 of 21 of the dashboard core, split out of index.html
// Load order matters: index.html loads js/app/01 … 21 in order, where the inline script used to be.
// ══════════════════════════════════════════════════════════════════
// PERIODIZATION BUILDER
// ══════════════════════════════════════════════════════════════════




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


























// ══════════════════════════════════════════════
// DATA

