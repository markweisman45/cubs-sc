// js/app/20-links-editor-export.js — part 20 of 21 of the dashboard core, split out of index.html
// Load order matters: index.html loads js/app/01 … 21 in order, where the inline script used to be.
// ══════════════════════════════════════════════════════════════
// SHAREABLE PROGRAM LINKS
// ══════════════════════════════════════════════════════════════

async function shareProgram(progId) {
  if (!progId) { alert('No program ID'); return; }

  // Find program
  var prog = typeof SAVED_PROGRAMS !== 'undefined'
    ? SAVED_PROGRAMS.find(function(p){ return p && String(p.id) === String(progId); })
    : null;

  if (!prog) { alert('Program not found in My Programs'); return; }

  showStatus('⏳ Syncing…');

  // Inject video URLs and calculate actual weights from 1RM data
  if (prog.pbState && prog.pbState.weekData) {
    var syncAthlete = prog.assignedTo || prog.athlete || athlete;
    prog.pbState.weekData.forEach(function(wk) {
      (wk.days||[]).forEach(function(day) {
        (day.blocks||[]).forEach(function(block) {
          (block.exercises||[]).forEach(function(ex) {
            if (!ex.name) return;
            var dbEx = EXERCISE_DB.find(function(e){ return e && e.name && e.name.toLowerCase() === ex.name.toLowerCase(); });
            // Always prefer the current Library link over whatever was
            // snapshotted when this exercise was added to the program
            if (dbEx && dbEx.video) ex.video = dbEx.video;
            var r = applyRatioLoad(ex, syncAthlete);
            if (r && r.source === 'tested' && dbEx && dbEx.liftKey) ex.liftKey = dbEx.liftKey;
          });
        });
      });
    });
  }

  // Save the backfilled video/weight data locally too — otherwise My Programs
  // keeps showing the pre-sync values even though the shared copy has them.
  if (typeof persistPrograms === 'function') persistPrograms();

  // Build the row — keep it minimal to avoid column errors
  var row = {
    id:         String(prog.id),
    athlete:    prog.assignedTo || prog.athlete || '',
    name:       prog.name || '',
    notes:      prog.notes || '',
    updated_at: new Date().toISOString(),
  };

  // Try to add optional columns one by one
  if (prog.meso || prog.type) row.type  = prog.meso || prog.type || '';
  if (prog.meso)               row.phase = prog.meso || '';
  if (prog.created)            row.created_at = prog.created;

  var synced = false;
  var syncErr = '';

  if (!_supaClient) {
    alert('Supabase not connected — check your internet connection');
    return;
  }

  // Try with pb_state
  var rowFull = Object.assign({}, row);
  if (prog.pbState) rowFull.pb_state = JSON.stringify(prog.pbState);
  if (prog.content) rowFull.content = prog.content.slice(0, 50000); // cap at 50k

  var { error } = await _supaClient.from('athlete_programs').upsert(rowFull, { onConflict: 'id' });

  if (error) {
    // Try without pb_state and content
    var { error: e2 } = await _supaClient.from('athlete_programs').upsert(row, { onConflict: 'id' });
    if (e2) {
      syncErr = e2.message;
    } else {
      synced = true;
    }
  } else {
    synced = true;
  }

  if (!synced) {
    alert('❌ Supabase sync failed:\n' + syncErr + '\n\nMake sure you ran this SQL in Supabase:\nALTER TABLE athlete_programs DISABLE ROW LEVEL SECURITY;\nALTER TABLE athlete_programs ALTER COLUMN id TYPE TEXT;');
    showStatus('❌ Sync failed: ' + syncErr);
    return;
  }

  var url = 'https://markweisman45.github.io/cubs-sc/program.html?id=' + encodeURIComponent(String(prog.id));
  showStatus('✅ Synced!');

  // Copy + show in alert so it's impossible to miss
  try { await navigator.clipboard.writeText(url); } catch(e) {}
  alert('✅ Program synced to Supabase!\n\nAthlete link (also copied to clipboard):\n\n' + url + '\n\nSend this to ' + (prog.assignedTo || prog.athlete || 'the athlete'));
}


// ══════════════════════════════════════════════════════════════
// SESSION EDITOR — ROW & BLOCK ACTIONS
// ══════════════════════════════════════════════════════════════

// Duplicate a row within a block
function pbDupEx(bi, ei) {
  if (!PB_ACTIVE_DAY) return;
  var day = PB_STATE.weekData[PB_ACTIVE_DAY.weekIdx].days[PB_ACTIVE_DAY.dayIdx];
  var block = day.blocks[bi];
  if (!block) return;
  var copy = JSON.parse(JSON.stringify(block.exercises[ei]));
  block.exercises.splice(ei + 1, 0, copy);
  pbOpenDay(PB_ACTIVE_DAY.weekIdx, PB_ACTIVE_DAY.dayIdx);
}

// Move a row up or down within its block
function pbMoveEx(bi, ei, dir) {
  if (!PB_ACTIVE_DAY) return;
  var day = PB_STATE.weekData[PB_ACTIVE_DAY.weekIdx].days[PB_ACTIVE_DAY.dayIdx];
  var exs = day.blocks[bi].exercises;
  var newIdx = ei + dir;
  if (newIdx < 0 || newIdx >= exs.length) return;
  var tmp = exs[ei];
  exs[ei] = exs[newIdx];
  exs[newIdx] = tmp;
  pbOpenDay(PB_ACTIVE_DAY.weekIdx, PB_ACTIVE_DAY.dayIdx);
}

// Duplicate an entire block
function pbDupBlock(bi) {
  if (!PB_ACTIVE_DAY) return;
  var day = PB_STATE.weekData[PB_ACTIVE_DAY.weekIdx].days[PB_ACTIVE_DAY.dayIdx];
  var copy = JSON.parse(JSON.stringify(day.blocks[bi]));
  copy.label = (copy.label || '') + ' (copy)';
  day.blocks.splice(bi + 1, 0, copy);
  pbOpenDay(PB_ACTIVE_DAY.weekIdx, PB_ACTIVE_DAY.dayIdx);
}

// Move a block up or down within the day
function pbMoveBlock(bi, dir) {
  if (!PB_ACTIVE_DAY) return;
  var day = PB_STATE.weekData[PB_ACTIVE_DAY.weekIdx].days[PB_ACTIVE_DAY.dayIdx];
  var newIdx = bi + dir;
  if (newIdx < 0 || newIdx >= day.blocks.length) return;
  var tmp = day.blocks[bi];
  day.blocks[bi] = day.blocks[newIdx];
  day.blocks[newIdx] = tmp;
  pbOpenDay(PB_ACTIVE_DAY.weekIdx, PB_ACTIVE_DAY.dayIdx);
}

// Copy a block to another day — shows a quick picker
function pbCopyBlockToDay(bi) {
  if (!PB_ACTIVE_DAY) return;
  var srcDay = PB_STATE.weekData[PB_ACTIVE_DAY.weekIdx].days[PB_ACTIVE_DAY.dayIdx];
  var block  = JSON.parse(JSON.stringify(srcDay.blocks[bi]));

  // Build option list: all days across all weeks
  var options = [];
  PB_STATE.weekData.forEach(function(wk, wi) {
    wk.days.forEach(function(d, di) {
      if (wi === PB_ACTIVE_DAY.weekIdx && di === PB_ACTIVE_DAY.dayIdx) return; // skip current
      if (d.type === 'off') return;
      options.push({ label: 'Week ' + wk.week + ' · ' + d.day + ' · ' + d.label, wi: wi, di: di });
    });
  });

  if (!options.length) { showStatus('No other training days to copy to.'); return; }

  var choice = window.prompt(
    'Copy "' + (block.label||'block') + '" to which day?\n\n' +
    options.map(function(o, i){ return (i+1) + '. ' + o.label; }).join('\n') +
    '\n\nEnter number:'
  );

  var idx = parseInt(choice) - 1;
  if (isNaN(idx) || idx < 0 || idx >= options.length) return;

  var target = options[idx];
  PB_STATE.weekData[target.wi].days[target.di].blocks.push(block);
  showStatus('✅ Block copied to ' + target.label);
  pbRenderDayGrid();
}

// Copy the entire current day to another week
function pbCopyDayToWeek() {
  if (!PB_ACTIVE_DAY) return;
  var srcWkIdx  = PB_ACTIVE_DAY.weekIdx;
  var srcDayIdx = PB_ACTIVE_DAY.dayIdx;
  var srcDay    = PB_STATE.weekData[srcWkIdx].days[srcDayIdx];

  var options = PB_STATE.weekData
    .filter(function(wk, wi){ return wi !== srcWkIdx; })
    .map(function(wk){ return 'Week ' + wk.week; });

  if (!options.length) { showStatus('Only one week — nothing to copy to.'); return; }

  var choice = window.prompt(
    'Copy ' + srcDay.day + ' (' + srcDay.label + ') to which week?\n\n' +
    options.map(function(o, i){ return (i+1) + '. ' + o; }).join('\n') +
    '\n\nEnter number:'
  );

  var idx = parseInt(choice) - 1;
  var weeks = PB_STATE.weekData.filter(function(wk, wi){ return wi !== srcWkIdx; });
  if (isNaN(idx) || idx < 0 || idx >= weeks.length) return;

  var targetWk = weeks[idx];
  // Find same day index in target week
  var targetDay = targetWk.days[srcDayIdx];
  if (!targetDay) { showStatus('Day not found in target week.'); return; }

  targetDay.blocks = JSON.parse(JSON.stringify(srcDay.blocks));
  targetDay.label  = srcDay.label;
  showStatus('✅ ' + srcDay.day + ' copied to Week ' + targetWk.week);
  pbRenderDayGrid();
}

// Clear all blocks from the current day
function pbClearDay() {
  if (!PB_ACTIVE_DAY) return;
  var day = PB_STATE.weekData[PB_ACTIVE_DAY.weekIdx].days[PB_ACTIVE_DAY.dayIdx];
  if (!confirm('Clear all blocks from ' + day.day + ' · ' + day.label + '?')) return;
  day.blocks = [];
  pbOpenDay(PB_ACTIVE_DAY.weekIdx, PB_ACTIVE_DAY.dayIdx);
  pbRenderDayGrid();
  showStatus('🗑 Day cleared');
}


// ══════════════════════════════════════════════════════════════
// DATA EXPORT / IMPORT
// ══════════════════════════════════════════════════════════════
// exportAllData() / importAllData() are defined earlier (near hardReset) —
// that version dynamically covers every cubs_sc_* key instead of a hand-
// maintained list, so it can't silently go stale again.


