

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


// Weekly volume/intensity progression per week number
const WEEK_PROGRESSIONS = [
  { label:'Loading',       ballPct:80, primPct:80, accPct:75, volMult:1.0 },
  { label:'Accumulation',  ballPct:83, primPct:83, accPct:78, volMult:1.1 },
  { label:'Intensification',ballPct:87,primPct:87, accPct:82, volMult:1.05 },
  { label:'Deload',        ballPct:65, primPct:65, accPct:60, volMult:0.6 },
  { label:'Peak',          ballPct:90, primPct:90, accPct:85, volMult:1.0 },
  { label:'Deload',        ballPct:60, primPct:60, accPct:55, volMult:0.55 },
];

































// ── PHASE DESCRIPTION on dropdown change ────────────────────────────────────
