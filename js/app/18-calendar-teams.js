// js/app/18-calendar-teams.js — part 18 of 21 of the dashboard core, split out of index.html
// Load order matters: index.html loads js/app/01 … 21 in order, where the inline script used to be.
// ══════════════════════════════════════════════
// CALENDAR ENGINE
// ══════════════════════════════════════════════

let calYear  = new Date().getFullYear();
let calMonth = new Date().getMonth(); // 0-indexed
let calView  = 'month'; // 'month' | 'week'
let calWeekOffset = 0;  // weeks from current week in week view

function setCalView(v, btn) {
  calView = v;
  document.querySelectorAll('#page-calendar .tab-btn').forEach(b=>b.classList.remove('active'));
  btn.classList.add('active');
  renderCalendar();
}

function calNav(dir) {
  if (calView === 'month') {
    calMonth += dir;
    if (calMonth > 11) { calMonth=0; calYear++; }
    if (calMonth < 0)  { calMonth=11; calYear--; }
  } else {
    calWeekOffset += dir;
  }
  renderCalendar();
}

function calGoToday() {
  const now = new Date();
  calYear=now.getFullYear(); calMonth=now.getMonth(); calWeekOffset=0;
  renderCalendar();
}

function dateKey(d) {
  // Returns YYYY-MM-DD string for a date
  return isoDate(d);
}

function parseGameDate(str) {
  // Try multiple formats
  str = str.trim();
  const fmts = [
    /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/,   // M/D/YYYY
    /^(\d{4})-(\d{2})-(\d{2})$/,           // YYYY-MM-DD
  ];
  for (const fmt of fmts) {
    const m = str.match(fmt);
    if (m) {
      const d = fmt === fmts[0]
        ? new Date(+m[3], +m[1]-1, +m[2])
        : new Date(+m[1], +m[2]-1, +m[3]);
      if (!isNaN(d)) return d;
    }
  }
  // Try natural parse
  const d = new Date(str);
  return isNaN(d) ? null : d;
}

// cal:events transforms add events from other sources (live programs) to a day
function getEventsForDate(dk) {
  return Hooks.run('cal:events', getEventsForDateCore.apply(this, arguments), dk);
}
function getEventsForDateCore(dk) {
  const athleteFilter = document.getElementById('cal-athlete-filter')?.value || '';
  const events = [];

  // Games — check both GAME_SCHEDULE (user-added) and built-in schedule
  const allGames = GAME_SCHEDULE.length > 0 ? GAME_SCHEDULE : CUBS_2026_SCHEDULE;
  allGames.forEach(g => {
    if (g.date === dk) events.push({ type:'game', label: g.opponent, data: g });
  });

  // Scheduled workouts
  WORKOUT_SCHEDULE.forEach(w => {
    if (w.date !== dk) return;
    if (athleteFilter && w.athlete && w.athlete !== athleteFilter) return;
    const dt = DAY_TYPES[w.sessionType] || {};
    const typeClass = w.sessionType==='day1'||w.sessionType==='day3'?'lift':
                      w.sessionType==='day2'?'speed':
                      w.sessionType==='day4'?'primer':
                      w.sessionType==='rest'?'rest':'workout';
    events.push({ type:'workout', label:`${dt.icon||'💪'} ${w.label||dt.label||w.sessionType}`, color:typeClass, data:w });
  });
  return events;
}

function renderGameChip(g, compact=false) {
  const isHome = g.homeaway === 'Home';
  const team = MLB_TEAMS[g.opponent] || { abbr: g.opponent.split(' ').pop(), color: '#666' };
  const logoUrl = teamLogoUrl(g.opponent);
  const ha = isHome ? '🏠' : '✈️';
  const bgColor = isHome ? `rgba(${hexToRgb(team.color)},0.18)` : `rgba(${hexToRgb(team.color)},0.10)`;
  const borderColor = `rgba(${hexToRgb(team.color)},0.5)`;

  if (compact) {
    // Small chip for month view
    return `<div class="cal-event game" style="background:${bgColor};border-left:3px solid ${borderColor};color:#fff;padding:2px 5px;display:flex;align-items:center;gap:3px;border-radius:3px;">
      ${logoUrl ? `<img src="${logoUrl}" style="width:12px;height:12px;object-fit:contain;flex-shrink:0;" onerror="this.style.display='none'">` : ''}
      <span style="font-size:9px;font-weight:600;color:${team.color === '#27251F' ? '#ccc' : '#fff'}">${ha} ${team.abbr}</span>
    </div>`;
  }
  // Full chip for week view / detail
  return `<div style="background:${bgColor};border:1px solid ${borderColor};border-radius:4px;padding:5px 8px;margin-bottom:4px;display:flex;align-items:center;gap:6px;">
    ${logoUrl ? `<img src="${logoUrl}" style="width:20px;height:20px;object-fit:contain;flex-shrink:0;" onerror="this.style.display='none'">` : ''}
    <div style="flex:1;min-width:0;">
      <div style="font-size:11px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${ha} ${isHome?'vs':'@'} ${g.opponent}</div>
      <div style="font-size:9px;color:var(--text3);">${g.time||''}</div>
    </div>
  </div>`;
}

function hexToRgb(hex) {
  // Convert #RRGGBB to "R,G,B" string, supports short form
  hex = hex.replace('#','');
  if (hex.length === 3) hex = hex.split('').map(c=>c+c).join('');
  const n = parseInt(hex,16);
  return `${(n>>16)&255},${(n>>8)&255},${n&255}`;
}

function renderCalendar() {
  var r = renderCalendarCore.apply(this, arguments);
  Hooks.emit('cal:rendered');
  return r;
}
function renderCalendarCore() {
  calView === 'month' ? renderMonthView() : renderWeekView();
  const months = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  if (calView === 'month') {
    document.getElementById('calMonthLabel').textContent = `${months[calMonth]} ${calYear}`;
  } else {
    // Get week start
    const now = new Date();
    const weekStart = new Date(now);
    weekStart.setDate(weekStart.getDate() - weekStart.getDay() + 1 + calWeekOffset*7); // Mon
    const weekEnd = new Date(weekStart); weekEnd.setDate(weekEnd.getDate()+6);
    document.getElementById('calMonthLabel').textContent =
      `${weekStart.toLocaleDateString('en-US',{month:'short',day:'numeric'})} – ${weekEnd.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})}`;
  }
}

// ── drag state
let dragGame = null; // { type:'game'|'workout', index, sourceDate }

// cal:month / cal:week: throwing chips and program chips are added to the drawn grid
function renderMonthView() {
  var r = renderMonthViewCore.apply(this, arguments);
  Hooks.emit('cal:month');
  return r;
}
function renderMonthViewCore() {
  const grid = document.getElementById('calendarGrid');
  const today = dateKey(new Date());
  const first = new Date(calYear, calMonth, 1);
  const last  = new Date(calYear, calMonth+1, 0);
  let startDay = first.getDay();
  startDay = startDay === 0 ? 6 : startDay - 1;

  const days = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  let html = `<div class="cal-grid-month">`;
  html += days.map(d=>`<div class="cal-day-header">${d}</div>`).join('');

  // Blanks before month start
  for (let i=0; i<startDay; i++) {
    const prev = new Date(calYear, calMonth, 1-startDay+i);
    html += `<div class="cal-cell other-month"><div class="cal-date">${prev.getDate()}</div></div>`;
  }

  for (let d=1; d<=last.getDate(); d++) {
    const dt = new Date(calYear, calMonth, d);
    const dk = dateKey(dt);
    const isToday = dk === today;
    const events  = getEventsForDate(dk);

    let evHTML = '';
    events.slice(0,3).forEach((e,ei) => {
      if (e.type === 'game') {
        const gi = GAME_SCHEDULE.findIndex(g => g.date===dk && g.opponent===e.data.opponent);
        evHTML += `<div class="cal-event game"
          draggable="true"
          data-type="game" data-index="${gi}" data-date="${dk}"
          ondragstart="onDragStart(event,'game',${gi},'${dk}')"
          onclick="event.stopPropagation();openEditGame(${gi})"
          title="${e.data.homeaway} vs ${e.data.opponent} · ${e.data.time||''}"
          style="display:flex;align-items:center;gap:3px;cursor:grab;"
          >${renderGameChip(e.data, true)}</div>`;
      } else if (e.type === 'program') {
        evHTML += `<div class="cal-event lift" onclick="event.stopPropagation();showDayDetail('${dk}')" title="${escHtml(e.data.athlete + ' · ' + e.data.name)}" style="cursor:pointer;">${escHtml(e.label)}</div>`;
      } else {
        const wi = WORKOUT_SCHEDULE.findIndex(w => w.id===e.data.id);
        evHTML += `<div class="cal-event ${e.color}"
          draggable="true"
          data-type="workout" data-index="${wi}" data-date="${dk}"
          ondragstart="onDragStart(event,'workout',${wi},'${dk}')"
          onclick="event.stopPropagation();showDayDetail('${dk}')"
          style="cursor:grab;">${e.label}</div>`;
      }
    });
    const more = events.length>3 ? `<div style="font-size:9px;color:var(--text3);">+${events.length-3} more</div>` : '';

    html += `<div class="cal-cell${isToday?' today':''}"
      data-date="${dk}"
      onclick="handleCellClick('${dk}')"
      ondragover="onDragOver(event,'${dk}')"
      ondragleave="onDragLeave(event)"
      ondrop="onDrop(event,'${dk}')"
      >
      <div class="cal-date">${d}</div>
      ${evHTML}${more}
      <button class="add-game-btn" onclick="event.stopPropagation();openAddGameForDate('${dk}')">+</button>
    </div>`;
  }

  // Fill remainder
  const total = startDay + last.getDate();
  const rem = total%7===0 ? 0 : 7-(total%7);
  for (let i=1; i<=rem; i++) {
    html += `<div class="cal-cell other-month"><div class="cal-date">${i}</div></div>`;
  }

  html += '</div>';
  grid.innerHTML = html;
}

function renderWeekView() {
  var r = renderWeekViewCore.apply(this, arguments);
  Hooks.emit('cal:week');
  return r;
}
function renderWeekViewCore() {
  const grid = document.getElementById('calendarGrid');
  const now = new Date();
  const today = dateKey(now);
  const weekStart = new Date(now);
  weekStart.setDate(weekStart.getDate() - weekStart.getDay() + 1 + calWeekOffset*7);

  const dayNames = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  let html = `<div class="cal-week-grid">
    <div class="cal-week-header" style="border-bottom:1px solid var(--border);padding:10px 4px;font-size:10px;color:var(--text3);"></div>`;

  // Day headers
  for (let i=0;i<7;i++) {
    const dt = new Date(weekStart); dt.setDate(dt.getDate()+i);
    const dk = dateKey(dt);
    const isToday = dk===today;
    html += `<div class="cal-week-header${isToday?' today':''}" style="border-bottom:1px solid var(--border);">
      <div style="font-size:10px;color:var(--text3);">${dayNames[i]}</div>
      <div style="font-size:18px;font-weight:600;${isToday?'color:var(--cubs-light-blue)':''}">${dt.getDate()}</div>
      <div style="font-size:10px;color:var(--text3);">${dt.toLocaleDateString('en-US',{month:'short'})}</div>
    </div>`;
  }

  // Event rows
  html += `<div style="font-size:9px;color:var(--text3);padding:8px 4px;text-align:center;border-right:1px solid var(--border);">Events</div>`;
  for (let i=0;i<7;i++) {
    const dt = new Date(weekStart); dt.setDate(dt.getDate()+i);
    const dk = dateKey(dt);
    const isToday = dk===today;
    const events = getEventsForDate(dk);
    const evHTML = events.map(e => {
      if (e.type === 'game') return `<div onclick="showDayDetail('${dk}')">${renderGameChip(e.data, false)}</div>`;
      return `<div class="cal-event ${e.color}" style="margin-bottom:4px;">${e.label}</div>`;
    }).join('');
    html += `<div class="cal-week-col${isToday?' today-col':''}" onclick="showDayDetail('${dk}')">
      ${evHTML}
      ${!events.length?`<div style="font-size:10px;color:var(--text3);margin-top:4px;">—</div>`:''}
    </div>`;
  }
  html += '</div>';
  grid.innerHTML = html;
}

function showDayDetail(dk) {
  var r = showDayDetailCore.apply(this, arguments);
  Hooks.emit('cal:dayDetail', dk);
  return r;
}
function showDayDetailCore(dk) {
  const panel = document.getElementById('dayDetailPanel');
  const content = document.getElementById('dayDetailContent');
  if (!panel||!content) return;

  const dt = new Date(dk+'T12:00:00');
  const dateStr = dt.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric'});
  const events = getEventsForDate(dk);

  let html = `<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;flex-wrap:wrap;gap:8px;">
    <div style="font-family:'Bebas Neue',sans-serif;font-size:20px;letter-spacing:1px;">${dateStr}</div>
    <div style="display:flex;gap:8px;">
      <button class="generate-btn" style="padding:6px 12px;font-size:11px;background:rgba(204,52,51,0.2);color:#ff8a8a;" onclick="openAddGameForDate('${dk}')">⚾ Add Game</button>
      <button class="generate-btn" style="padding:6px 12px;font-size:11px;" onclick="openScheduleWorkoutModalForDate('${dk}')">💪 Add Workout</button>
      <button onclick="document.getElementById('dayDetailPanel').style.display='none'" style="background:transparent;border:none;color:var(--text3);cursor:pointer;font-size:18px;">✕</button>
    </div>
  </div>`;

  if (!events.length) {
    html += `<div style="color:var(--text3);font-size:13px;padding:16px 0;">No events scheduled for this day.</div>`;
  } else {
    events.forEach(e => {
      if (e.type==='game') {
        const isHome = e.data.homeaway === 'Home';
        const team = MLB_TEAMS[e.data.opponent] || { abbr:'', color:'#666' };
        const logoUrl = teamLogoUrl(e.data.opponent);
        const bgColor = `rgba(${hexToRgb(team.color)},0.12)`;
        const borderColor = `rgba(${hexToRgb(team.color)},0.35)`;
        const gi = GAME_SCHEDULE.findIndex(g => g.date===dk && g.opponent===e.data.opponent);
        html += `<div style="background:${bgColor};border:1px solid ${borderColor};border-radius:var(--radius-sm);padding:14px;margin-bottom:8px;display:flex;align-items:center;gap:14px;">
          ${logoUrl ? `<img src="${logoUrl}" style="width:48px;height:48px;object-fit:contain;flex-shrink:0;" onerror="this.style.display='none'">` : '<div style="font-size:32px;">⚾</div>'}
          <div style="flex:1;">
            <div style="font-size:13px;color:var(--text3);margin-bottom:2px;">${isHome ? '🏠 Home' : '✈️ Away'}</div>
            <div style="font-weight:700;font-size:16px;margin-bottom:2px;">${isHome ? 'vs' : '@'} ${e.data.opponent}</div>
            <div style="font-size:12px;color:var(--text2);">⏰ ${e.data.time||'TBD'}</div>
          </div>
          <div style="display:flex;flex-direction:column;gap:6px;align-items:flex-end;">
            <button onclick="openEditGame(${gi})" style="background:rgba(59,122,196,0.15);border:1px solid var(--border2);border-radius:6px;padding:5px 10px;color:var(--cubs-light-blue);font-size:11px;cursor:pointer;">✏ Edit</button>
            <button onclick="removeGame('${dk}','${(e.data.opponent||'').replace(/'/g,"\\'")}');showDayDetail('${dk}')" style="background:none;border:none;color:var(--red);cursor:pointer;font-size:11px;padding:5px 10px;">✕ Remove</button>
          </div>
        </div>`;
      } else if (e.type==='program') {
        html += (typeof pcalCardHTML === 'function' ? pcalCardHTML(e.data) : '');
      } else if (e.type==='workout') {
        const dt2 = DAY_TYPES[e.data.sessionType]||{};
        const prog = e.data.programId ? SAVED_PROGRAMS.find(p=>p.id===e.data.programId) : null;
        html += `<div style="background:rgba(59,122,196,0.1);border:1px solid rgba(59,122,196,0.2);border-radius:var(--radius-sm);padding:12px;margin-bottom:8px;">
          <div style="display:flex;align-items:center;gap:10px;margin-bottom:6px;">
            <div style="font-size:20px;">${dt2.icon||'💪'}</div>
            <div>
              <div style="font-weight:600;">${e.data.label||dt2.label||e.data.sessionType}</div>
              <div style="font-size:11px;color:var(--text2);">${e.data.athlete||'All Athletes'} ${prog?'· '+prog.name:''}</div>
            </div>
            <div style="margin-left:auto;display:flex;gap:6px;">
              ${prog?`<button onclick="openProgram(${prog.id})" style="background:rgba(59,122,196,0.15);border:none;border-radius:6px;padding:4px 10px;color:var(--cubs-light-blue);font-size:11px;cursor:pointer;">View Program</button>`:''}
              <button onclick="removeWorkout(${e.data.id})" style="background:none;border:none;color:var(--red);cursor:pointer;font-size:12px;">✕</button>
            </div>
          </div>
        </div>`;
      }
    });
  }

  content.innerHTML = html;
  panel.style.display = 'block';
  panel.scrollIntoView({behavior:'smooth',block:'nearest'});
}

function removeGame(dk, opponent) {
  GAME_SCHEDULE = GAME_SCHEDULE.filter(g=>!(g.date===dk && (g.opponent||'')===(opponent||'')));
  persistGames();
  renderCalendar();
  showDayDetail(dk);
}

function removeWorkout(id) {
  WORKOUT_SCHEDULE = WORKOUT_SCHEDULE.filter(w=>w.id!==id);
  persistSchedule();
  renderCalendar();
}

// ── Game import
function openGameImportModal() { openModal('gameImportModal'); }

function importGameSchedule() {
  const text = document.getElementById('gameScheduleInput').value.trim();
  if (!text) { alert('Please paste game dates first.'); return; }
  const lines = text.split(/\r?\n/).filter(l=>l.trim());
  let imported=0, skipped=0;

  lines.forEach(line => {
    const parts = line.split(',').map(s=>s.trim());
    const dateStr = parts[0];
    const dt = parseGameDate(dateStr);
    if (!dt) { skipped++; return; }
    const dk = dateKey(dt);
    const opponent = parts[1] || 'Game';
    const homeaway = parts[2] || '';
    const time     = parts[3] || '';
    const exists = GAME_SCHEDULE.find(g=>g.date===dk && g.opponent===opponent);
    if (!exists) { GAME_SCHEDULE.push({date:dk, opponent, homeaway, time}); imported++; }
    else skipped++;
  });

  persistGames();
  const prev = document.getElementById('gameImportPreview');
  prev.innerHTML = `<span style="color:var(--green);">✓ Imported ${imported} game${imported!==1?'s':''}${skipped?` · ${skipped} skipped/duplicate`:''}.</span>`;

  if (imported > 0) {
    setTimeout(() => {
      closeModal('gameImportModal');
      document.getElementById('gameScheduleInput').value = '';
      prev.innerHTML = '';
      renderCalendar();
    }, 1400);
  }
}

function resetToOfficialSchedule() {
  // Wipe version key so loadCubsSchedule rebuilds from canonical data
  localStorage.removeItem(SCHEDULE_VER_KEY);
  GAME_SCHEDULE = [];
  loadCubsSchedule();
  renderCalendar();
  closeModal('gameImportModal');
  const prev = document.getElementById('gameImportPreview');
  if (prev) { prev.innerHTML = '<span style="color:var(--green);">✓ Reset to official 2026 schedule (162 games).</span>'; }
}

function clearGames() {
  if (!confirm('Remove all game dates from the calendar?')) return;
  GAME_SCHEDULE = [];
  persistGames();
  localStorage.removeItem(SCHEDULE_VER_KEY);
  renderCalendar();
  closeModal('gameImportModal');
}

// ── Schedule workout modal
function openScheduleWorkoutModal() {
  document.getElementById('sw-date').value = dateKey(new Date());
  populateScheduleWorkoutProgramPicker();
  openModal('scheduleWorkoutModal');
}

function openScheduleWorkoutModalForDate(dk) {
  document.getElementById('sw-date').value = dk;
  populateScheduleWorkoutProgramPicker();
  openModal('scheduleWorkoutModal');
}

function populateScheduleWorkoutProgramPicker() {
  const sel     = document.getElementById('sw-program-select');
  if (!sel) return;
  const athlete = document.getElementById('sw-athlete')?.value || '';

  let opts = '<option value="">— Select a program —</option>';

  // Per-athlete programs (Programs tab, Grid Builder, Periodization)
  const athProgs = athlete
    ? (athletePrograms[athlete] || [])
    : Object.values(athletePrograms).flat();

  if (athProgs.length) {
    const grpLabel = athlete ? athlete.split(' ')[1] + ' — Saved Programs' : 'Athlete Programs';
    opts += '<optgroup label="' + grpLabel + '">';
    athProgs.forEach(p => {
      opts += '<option value="ath:' + p.id + '">' + p.name + ' · ' + (p.phase||'') + ' · ' + (p.type||'') + '</option>';
    });
    opts += '</optgroup>';
  }

  // Legacy session builder programs
  if (SAVED_PROGRAMS.length) {
    opts += '<optgroup label="Session Builder Programs">';
    opts += SAVED_PROGRAMS.map(p => '<option value="legacy:' + p.id + '">' + p.name + ' (' + (p.athlete||'') + ')</option>').join('');
    opts += '</optgroup>';
  }

  sel.innerHTML = opts;
}

let _workoutSource = 'saved';
function setWorkoutSource(src, btn) {
  _workoutSource = src;
  document.querySelectorAll('#scheduleWorkoutModal .tab-btn').forEach(b=>b.classList.remove('active'));
  btn.classList.add('active');
  document.getElementById('sw-saved-section').style.display = src==='saved'?'block':'none';
  document.getElementById('sw-quick-section').style.display = src==='quick'?'block':'none';
}


// ── CALENDAR ↔ PROGRAMS INTEGRATION ─────────────────────────
function scheduleProgram(progId, athlete) {
  // Open schedule modal pre-filled with this program
  openModal('scheduleWorkoutModal');
  setTimeout(function() {
    var athSel = document.getElementById('sw-athlete');
    if (athSel && athlete) athSel.value = athlete;
    setWorkoutSource('saved', document.getElementById('sw-src-saved'));
    populateScheduleWorkoutProgramPicker();
    var sel = document.getElementById('sw-program-select');
    if (sel) {
      var target = 'ath:' + progId;
      for (var i = 0; i < sel.options.length; i++) {
        if (sel.options[i].value === target) { sel.selectedIndex = i; break; }
      }
    }
  }, 80);
}

function swAthleteChanged() {
  populateScheduleWorkoutProgramPicker();
}

function viewAthleteProgramInline(progId, athlete) {
  var all  = Object.values(athletePrograms).flat();
  var prog = all.find(function(p) { return p.id === progId; });
  if (!prog) return;

  var existing = document.getElementById('cal-prog-view-modal');
  if (existing) existing.remove();

  var modal = document.createElement('div');
  modal.id = 'cal-prog-view-modal';
  modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.82);z-index:9999;display:flex;align-items:center;justify-content:center;padding:20px;';
  modal.onclick = function(e) { if (e.target===modal) modal.remove(); };

  var box = document.createElement('div');
  box.style.cssText = 'background:var(--bg2);border:1px solid var(--border);border-radius:12px;width:100%;max-width:720px;max-height:88vh;display:flex;flex-direction:column;overflow:hidden;';

  var hdr = document.createElement('div');
  hdr.style.cssText = 'padding:14px 18px;border-bottom:1px solid var(--border);display:flex;align-items:center;justify-content:space-between;flex-shrink:0;';
  hdr.innerHTML = '<div><div style="font-family:Bebas Neue,sans-serif;font-size:18px;letter-spacing:1px;">' + prog.name + '</div>' +
    '<div style="font-size:10px;color:var(--text3);font-family:DM Mono,monospace;margin-top:2px;">' + athlete + ' · ' + (prog.type||'') + ' · ' + (prog.phase||'') + '</div></div>' +
    '<button style="background:none;border:none;color:var(--text3);font-size:20px;cursor:pointer;" id="cal-prog-close-btn">✕</button>';
  box.appendChild(hdr);

  var body = document.createElement('div');
  body.style.cssText = 'flex:1;overflow-y:auto;padding:16px 18px;';
  var isHTML = (prog.content||'').trim().startsWith('<');
  body.innerHTML = isHTML ? prog.content : '<pre style="font-family:DM Mono,monospace;font-size:11px;white-space:pre-wrap;color:var(--text);">' + prog.content + '</pre>';
  box.appendChild(body);

  var ftr = document.createElement('div');
  ftr.style.cssText = 'padding:10px 18px;border-top:1px solid var(--border);display:flex;gap:8px;justify-content:flex-end;flex-shrink:0;';
  ftr.innerHTML = '<button onclick="printAthleteProgram(\'' + progId + '\')" style="background:rgba(255,255,255,0.08);border:1px solid var(--border);border-radius:6px;padding:7px 14px;color:var(--text2);font-size:12px;cursor:pointer;">🖨 Print</button>';
  var doneBtn = document.createElement('button');
  doneBtn.style.cssText = 'background:var(--blue);border:none;border-radius:6px;padding:7px 16px;color:#fff;font-size:12px;font-weight:600;cursor:pointer;';
  doneBtn.textContent = 'Done';
  doneBtn.onclick = function() { modal.remove(); };
  ftr.appendChild(doneBtn);
  box.appendChild(ftr);

  modal.appendChild(box);
  document.body.appendChild(modal);

  document.getElementById('cal-prog-close-btn').onclick = function() { modal.remove(); };
}


function scheduleWorkout() {
  const athlete = document.getElementById('sw-athlete').value;
  const date    = document.getElementById('sw-date').value;
  if (!date) { alert('Please select a date.'); return; }

  let entry;
  if (_workoutSource==='saved') {
    const rawVal = document.getElementById('sw-program-select').value;
    if (!rawVal) { alert('Please select a program.'); return; }
    let prog, programId, programType;
    if (rawVal.startsWith('ath:')) {
      const id = rawVal.slice(4);
      prog = Object.values(athletePrograms).flat().find(p => p.id === id);
      if (!prog) { alert('Program not found.'); return; }
      programId = rawVal; programType = 'athlete';
    } else {
      const id = parseInt(rawVal.replace('legacy:',''));
      prog = SAVED_PROGRAMS.find(p => p.id === id);
      if (!prog) { alert('Program not found.'); return; }
      programId = id; programType = 'legacy';
    }
    entry = {
      id: Date.now(), date, athlete: athlete || prog.athlete || '',
      sessionType: prog.scope==='day'?'day1':(prog.type==='Session'?'day1':'workout'),
      label: prog.name, programId, programType, phase: prog.phase||'',
    };
  } else {
    const sessionType = document.getElementById('sw-session-type').value;
    const label = document.getElementById('sw-label').value.trim();
    entry = { id: Date.now(), date, athlete, sessionType, label: label||DAY_TYPES[sessionType]?.label||sessionType };
  }

  WORKOUT_SCHEDULE.push(entry);
  persistSchedule();
  const msg = document.getElementById('sw-msg');
  msg.textContent = `✓ Scheduled for ${new Date(date+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric'})}`;
  setTimeout(()=>{ msg.textContent=''; closeModal('scheduleWorkoutModal'); renderCalendar(); }, 1000);
}

function scheduleFromLibrary(id) {
  populateScheduleWorkoutProgramPicker();
  document.getElementById('sw-date').value = dateKey(new Date());
  document.getElementById('sw-program-select').value = id;
  setWorkoutSource('saved', document.getElementById('sw-src-saved'));
  openModal('scheduleWorkoutModal');
}


// ══════════════════════════════════════════════
// CALENDAR DRAG & DROP
// ══════════════════════════════════════════════

function onDragStart(e, type, index, sourceDate) {
  dragGame = { type, index, sourceDate };
  e.dataTransfer.effectAllowed = 'move';
  e.dataTransfer.setData('text/plain', JSON.stringify(dragGame));
  setTimeout(() => { e.target.style.opacity = '0.4'; }, 0);
  e.stopPropagation();
}

function onDragOver(e, targetDate) {
  e.preventDefault();
  e.dataTransfer.dropEffect = 'move';
  const cell = e.currentTarget;
  // Remove drag-over from all cells first
  document.querySelectorAll('.cal-cell.drag-over, .cal-week-col.drag-over').forEach(c => {
    c.classList.remove('drag-over','drag-over-invalid');
  });
  cell.classList.add('drag-over');
}

function onDragLeave(e) {
  e.currentTarget.classList.remove('drag-over','drag-over-invalid');
}

function onDrop(e, targetDate) {
  e.preventDefault();
  e.currentTarget.classList.remove('drag-over','drag-over-invalid');

  if (!dragGame) return;
  const { type, index } = dragGame;

  if (type === 'game') {
    if (index < 0 || index >= GAME_SCHEDULE.length) return;
    const game = GAME_SCHEDULE[index];
    if (game.date === targetDate) return; // no-op, same cell

    // Check if target date already has a game with same opponent (prevent true dup)
    const alreadyThere = GAME_SCHEDULE.some((g,i) => i!==index && g.date===targetDate && g.opponent===game.opponent);
    if (alreadyThere) { dragGame=null; return; }

    // Move it
    GAME_SCHEDULE[index].date = targetDate;
    // Update time zone label based on new home/away + opponent
    const tz = getTimezoneForGame(GAME_SCHEDULE[index]);
    if (tz) {
      // Preserve the time digits, just update TZ label
      GAME_SCHEDULE[index].time = GAME_SCHEDULE[index].time.replace(/[A-Z]{2,3}$/, tz);
    }
    persistGames();

  } else if (type === 'workout') {
    if (index < 0 || index >= WORKOUT_SCHEDULE.length) return;
    WORKOUT_SCHEDULE[index].date = targetDate;
    persistSchedule();
  }

  dragGame = null;
  renderCalendar();
  // Re-show day detail for target
  const panel = document.getElementById('dayDetailPanel');
  if (panel && panel.style.display !== 'none') showDayDetail(targetDate);
}

function getTimezoneForGame(game) {
  if (game.homeaway === 'Home') return 'CT';
  const team = MLB_TEAMS[game.opponent];
  if (!team) return null;
  const ptTeams = ['LAD','LAA','SD','SF','SEA'];
  const mtTeams = ['COL','ARI'];
  const etTeams = ['WSH','NYM','NYY','BOS','BAL','PHI','PIT','ATL','MIA','CLE','TB','TOR'];
  if (ptTeams.includes(team.abbr)) return 'PT';
  if (mtTeams.includes(team.abbr)) return 'MT';
  if (etTeams.includes(team.abbr)) return 'ET';
  return 'CT';
}

// ── Cell click — open day detail or add game
function handleCellClick(dk) {
  showDayDetail(dk);
}

function openAddGameForDate(dk) {
  // Pre-fill edit modal as a new game
  _editGameIndex = -1; // -1 = new game
  document.getElementById('editGameTitle').textContent = 'Add Game';
  document.getElementById('edit-game-date').value = dk;
  document.getElementById('edit-game-opponent').value = 'Pittsburgh Pirates';
  setEditHA('Home');
  document.getElementById('edit-game-time').value = '1:20 PM CT';
  document.getElementById('editGameModal').querySelector('[onclick="deleteEditedGame()"]').style.display = 'none';
  openModal('editGameModal');
}

// ── Edit existing game
let _editGameIndex = -1;
let _editHA = 'Home';

function openEditGame(index) {
  if (index < 0 || index >= GAME_SCHEDULE.length) return;
  _editGameIndex = index;
  const g = GAME_SCHEDULE[index];
  document.getElementById('editGameTitle').textContent = 'Edit Game';
  document.getElementById('edit-game-date').value = g.date;
  document.getElementById('edit-game-opponent').value = g.opponent;
  setEditHA(g.homeaway || 'Home');
  document.getElementById('edit-game-time').value = g.time || '';
  document.getElementById('editGameModal').querySelector('[onclick="deleteEditedGame()"]').style.display = 'inline-flex';
  openModal('editGameModal');
}

function setEditHA(val) {
  _editHA = val;
  const homeBtn = document.getElementById('edit-ha-home');
  const awayBtn = document.getElementById('edit-ha-away');
  if (!homeBtn || !awayBtn) return;
  homeBtn.style.background = val==='Home' ? 'rgba(14,51,134,0.4)' : 'var(--bg3)';
  homeBtn.style.color       = val==='Home' ? '#fff' : 'var(--text2)';
  homeBtn.style.borderColor = val==='Home' ? 'var(--cubs-light-blue)' : 'var(--border)';
  awayBtn.style.background  = val==='Away' ? 'rgba(14,51,134,0.4)' : 'var(--bg3)';
  awayBtn.style.color        = val==='Away' ? '#fff' : 'var(--text2)';
  awayBtn.style.borderColor  = val==='Away' ? 'var(--cubs-light-blue)' : 'var(--border)';

  // Auto-suggest time zone in time field
  const timeEl = document.getElementById('edit-game-time');
  if (timeEl && timeEl.value) {
    const opp = document.getElementById('edit-game-opponent')?.value || '';
    const tz  = getTimezoneForGame({homeaway:val, opponent:opp});
    if (tz) timeEl.value = timeEl.value.replace(/[A-Z]{2,3}$/, tz);
  }
}

function saveEditedGame() {
  const date     = document.getElementById('edit-game-date').value;
  const opponent = document.getElementById('edit-game-opponent').value;
  const time     = document.getElementById('edit-game-time').value.trim();
  if (!date || !opponent) return;

  const entry = { date, opponent, homeaway: _editHA, time };

  if (_editGameIndex === -1) {
    // New game
    GAME_SCHEDULE.push(entry);
  } else {
    GAME_SCHEDULE[_editGameIndex] = entry;
  }

  persistGames();
  closeModal('editGameModal');
  renderCalendar();
}

function deleteEditedGame() {
  if (_editGameIndex < 0) return;
  if (!confirm('Remove this game from the calendar?')) return;
  GAME_SCHEDULE.splice(_editGameIndex, 1);
  persistGames();
  closeModal('editGameModal');
  renderCalendar();
}

// ── Generic modal open/close
function openModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.add('open');
}
function closeModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.remove('open');
}

// Click backdrop to close
document.addEventListener('click', e => {
  if (e.target.classList.contains('modal-overlay')) {
    e.target.classList.remove('open');
  }
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    ['gameImportModal','scheduleWorkoutModal','saveProgramModal','addExModal'].forEach(closeModal);
  }
});

// ══════════════════════════════════════════════
// MLB TEAM DATA — logos + abbreviations
// ══════════════════════════════════════════════
const MLB_TEAMS = {
  'Washington Nationals':    { abbr:'WSH', color:'#AB0003' },
  'Los Angeles Angels':      { abbr:'LAA', color:'#BA0021' },
  'Cleveland Guardians':     { abbr:'CLE', color:'#00385D' },
  'Tampa Bay Rays':          { abbr:'TB',  color:'#092C5C' },
  'Pittsburgh Pirates':      { abbr:'PIT', color:'#FDB827' },
  'Philadelphia Phillies':   { abbr:'PHI', color:'#E81828' },
  'New York Mets':           { abbr:'NYM', color:'#002D72' },
  'Los Angeles Dodgers':     { abbr:'LAD', color:'#005A9C' },
  'San Diego Padres':        { abbr:'SD',  color:'#2F241D' },
  'Arizona Diamondbacks':    { abbr:'ARI', color:'#A71930' },
  'Cincinnati Reds':         { abbr:'CIN', color:'#C6011F' },
  'Milwaukee Brewers':       { abbr:'MIL', color:'#12284B' },
  'St. Louis Cardinals':     { abbr:'STL', color:'#C41E3A' },
  'San Francisco Giants':    { abbr:'SF',  color:'#FD5A1E' },
  'Colorado Rockies':        { abbr:'COL', color:'#33006F' },
  'Seattle Mariners':        { abbr:'SEA', color:'#0C2C56' },
  'Atlanta Braves':          { abbr:'ATL', color:'#CE1141' },
  'Miami Marlins':           { abbr:'MIA', color:'#00A3E0' },
  'New York Yankees':        { abbr:'NYY', color:'#003087' },
  'Boston Red Sox':          { abbr:'BOS', color:'#BD3039' },
  'Baltimore Orioles':       { abbr:'BAL', color:'#DF4601' },
  'Toronto Blue Jays':       { abbr:'TOR', color:'#134A8E' },
  'Minnesota Twins':         { abbr:'MIN', color:'#002B5C' },
  'Kansas City Royals':      { abbr:'KC',  color:'#004687' },
  'Detroit Tigers':          { abbr:'DET', color:'#0C2340' },
  'Chicago White Sox':       { abbr:'CWS', color:'#27251F' },
  'Houston Astros':          { abbr:'HOU', color:'#002D62' },
  'Texas Rangers':           { abbr:'TEX', color:'#003278' },
  'Oakland Athletics':       { abbr:'OAK', color:'#003831' },
  'Athletics':               { abbr:'ATH', color:'#003831' },
};

// MLB logo URL helper (official ESPN CDN)
function teamLogoUrl(teamName) {
  const t = MLB_TEAMS[teamName];
  if (!t) return null;
  const espnIds = {
    'WSH':19,'LAA':3,'CLE':5,'TB':30,'PIT':23,'PHI':22,'NYM':21,
    'LAD':15,'SD':25,'ARI':29,'CIN':6,'MIL':18,'STL':24,'SF':26,
    'COL':27,'SEA':12,'ATL':15,'MIA':28,'NYY':10,'BOS':2,'BAL':1,
    'TOR':14,'MIN':16,'KC':7,'DET':8,'CWS':4,'HOU':18,'TEX':13,
    'OAK':11,'ATH':11,
  };
  const id = espnIds[t.abbr];
  return id ? `https://a.espncdn.com/i/teamlogos/mlb/500/${t.abbr.toLowerCase()}.png` : null;
}

// ══════════════════════════════════════════════
// 2026 SCHEDULE — Source: public team schedule (SI.com + ESPN)
// All times Central (home team local). home park = CT.
// Note: home park typical starts: 1:20 PM (day), 6:40/7:05 PM (night)
// ══════════════════════════════════════════════
const CUBS_2026_SCHEDULE = [
  // MARCH — Home vs Nationals, then Angels
  {date:'2026-03-26',opponent:'Washington Nationals',homeaway:'Home',time:'1:20 PM CT'},
  {date:'2026-03-28',opponent:'Washington Nationals',homeaway:'Home',time:'1:20 PM CT'},
  {date:'2026-03-29',opponent:'Washington Nationals',homeaway:'Home',time:'1:20 PM CT'},
  {date:'2026-03-30',opponent:'Los Angeles Angels', homeaway:'Home',time:'6:40 PM CT'},
  {date:'2026-03-31',opponent:'Los Angeles Angels', homeaway:'Home',time:'6:40 PM CT'},
  {date:'2026-04-01',opponent:'Los Angeles Angels', homeaway:'Home',time:'1:20 PM CT'},
  // APRIL
  {date:'2026-04-03',opponent:'Cleveland Guardians',homeaway:'Away',time:'3:10 PM ET'},
  {date:'2026-04-04',opponent:'Cleveland Guardians',homeaway:'Away',time:'6:15 PM ET'},
  {date:'2026-04-05',opponent:'Cleveland Guardians',homeaway:'Away',time:'12:40 PM ET'},
  {date:'2026-04-06',opponent:'Tampa Bay Rays',     homeaway:'Away',time:'3:10 PM ET'},
  {date:'2026-04-07',opponent:'Tampa Bay Rays',     homeaway:'Away',time:'5:40 PM ET'},
  {date:'2026-04-08',opponent:'Tampa Bay Rays',     homeaway:'Away',time:'5:40 PM ET'},
  {date:'2026-04-10',opponent:'Pittsburgh Pirates', homeaway:'Home',time:'1:20 PM CT'},
  {date:'2026-04-11',opponent:'Pittsburgh Pirates', homeaway:'Home',time:'1:20 PM CT'},
  {date:'2026-04-12',opponent:'Pittsburgh Pirates', homeaway:'Home',time:'1:20 PM CT'},
  {date:'2026-04-13',opponent:'Philadelphia Phillies',homeaway:'Away',time:'5:40 PM ET'},
  {date:'2026-04-14',opponent:'Philadelphia Phillies',homeaway:'Away',time:'5:40 PM ET'},
  {date:'2026-04-15',opponent:'Philadelphia Phillies',homeaway:'Away',time:'5:40 PM ET'},
  {date:'2026-04-17',opponent:'New York Mets',      homeaway:'Home',time:'1:20 PM CT'},
  {date:'2026-04-18',opponent:'New York Mets',      homeaway:'Home',time:'1:20 PM CT'},
  {date:'2026-04-19',opponent:'New York Mets',      homeaway:'Home',time:'1:20 PM CT'},
  {date:'2026-04-20',opponent:'Philadelphia Phillies',homeaway:'Home',time:'6:40 PM CT'},
  {date:'2026-04-21',opponent:'Philadelphia Phillies',homeaway:'Home',time:'6:40 PM CT'},
  {date:'2026-04-22',opponent:'Philadelphia Phillies',homeaway:'Home',time:'6:40 PM CT'},
  {date:'2026-04-23',opponent:'Philadelphia Phillies',homeaway:'Home',time:'1:20 PM CT'},
  {date:'2026-04-24',opponent:'Los Angeles Dodgers',homeaway:'Away',time:'8:10 PM PT'},
  {date:'2026-04-25',opponent:'Los Angeles Dodgers',homeaway:'Away',time:'5:15 PM PT'},
  {date:'2026-04-26',opponent:'Los Angeles Dodgers',homeaway:'Away',time:'2:10 PM PT'},
  {date:'2026-04-27',opponent:'San Diego Padres',   homeaway:'Away',time:'7:40 PM PT'},
  {date:'2026-04-28',opponent:'San Diego Padres',   homeaway:'Away',time:'7:40 PM PT'},
  {date:'2026-04-29',opponent:'San Diego Padres',   homeaway:'Away',time:'2:10 PM PT'},
  // MAY
  {date:'2026-05-01',opponent:'Arizona Diamondbacks',homeaway:'Home',time:'1:20 PM CT'},
  {date:'2026-05-02',opponent:'Arizona Diamondbacks',homeaway:'Home',time:'1:20 PM CT'},
  {date:'2026-05-03',opponent:'Arizona Diamondbacks',homeaway:'Home',time:'1:20 PM CT'},
  {date:'2026-05-04',opponent:'Cincinnati Reds',    homeaway:'Home',time:'6:40 PM CT'},
  {date:'2026-05-05',opponent:'Cincinnati Reds',    homeaway:'Home',time:'6:40 PM CT'},
  {date:'2026-05-06',opponent:'Cincinnati Reds',    homeaway:'Home',time:'1:20 PM CT'},
  {date:'2026-05-08',opponent:'Chicago White Sox',  homeaway:'Away',time:'7:10 PM CT'},
  {date:'2026-05-09',opponent:'Chicago White Sox',  homeaway:'Away',time:'3:10 PM CT'},
  {date:'2026-05-11',opponent:'St. Louis Cardinals',homeaway:'Away',time:'6:45 PM CT'},
  {date:'2026-05-12',opponent:'St. Louis Cardinals',homeaway:'Away',time:'6:45 PM CT'},
  {date:'2026-05-13',opponent:'St. Louis Cardinals',homeaway:'Away',time:'6:45 PM CT'},
  {date:'2026-05-14',opponent:'St. Louis Cardinals',homeaway:'Away',time:'1:15 PM CT'},
  {date:'2026-05-15',opponent:'Milwaukee Brewers',  homeaway:'Away',time:'7:10 PM CT'},
  {date:'2026-05-16',opponent:'Milwaukee Brewers',  homeaway:'Away',time:'6:10 PM CT'},
  {date:'2026-05-17',opponent:'Milwaukee Brewers',  homeaway:'Away',time:'1:10 PM CT'},
  {date:'2026-05-19',opponent:'Atlanta Braves',     homeaway:'Home',time:'6:40 PM CT'},
  {date:'2026-05-20',opponent:'Atlanta Braves',     homeaway:'Home',time:'6:40 PM CT'},
  {date:'2026-05-21',opponent:'Atlanta Braves',     homeaway:'Home',time:'1:20 PM CT'},
  {date:'2026-05-22',opponent:'San Francisco Giants',homeaway:'Home',time:'1:20 PM CT'},
  {date:'2026-05-23',opponent:'San Francisco Giants',homeaway:'Home',time:'1:20 PM CT'},
  {date:'2026-05-24',opponent:'San Francisco Giants',homeaway:'Home',time:'1:20 PM CT'},
  {date:'2026-05-26',opponent:'Colorado Rockies',   homeaway:'Home',time:'6:40 PM CT'},
  {date:'2026-05-27',opponent:'Colorado Rockies',   homeaway:'Home',time:'6:40 PM CT'},
  {date:'2026-05-28',opponent:'Colorado Rockies',   homeaway:'Home',time:'1:20 PM CT'},
  {date:'2026-05-29',opponent:'St. Louis Cardinals',homeaway:'Away',time:'6:45 PM CT'},
  {date:'2026-05-30',opponent:'St. Louis Cardinals',homeaway:'Away',time:'6:15 PM CT'},
  {date:'2026-05-31',opponent:'St. Louis Cardinals',homeaway:'Away',time:'1:15 PM CT'},
  // JUNE
  {date:'2026-06-01',opponent:'Pittsburgh Pirates', homeaway:'Away',time:'5:40 PM ET'},
  {date:'2026-06-02',opponent:'Pittsburgh Pirates', homeaway:'Away',time:'5:40 PM ET'},
  {date:'2026-06-03',opponent:'Pittsburgh Pirates', homeaway:'Away',time:'12:35 PM ET'},
  {date:'2026-06-05',opponent:'Minnesota Twins',    homeaway:'Away',time:'7:10 PM CT'},
  {date:'2026-06-06',opponent:'Minnesota Twins',    homeaway:'Away',time:'6:10 PM CT'},
  {date:'2026-06-07',opponent:'Minnesota Twins',    homeaway:'Away',time:'1:10 PM CT'},
  {date:'2026-06-08',opponent:'Athletics',          homeaway:'Home',time:'6:40 PM CT'},
  {date:'2026-06-09',opponent:'Athletics',          homeaway:'Home',time:'6:40 PM CT'},
  {date:'2026-06-10',opponent:'Athletics',          homeaway:'Home',time:'1:20 PM CT'},
  {date:'2026-06-12',opponent:'Kansas City Royals', homeaway:'Home',time:'1:20 PM CT'},
  {date:'2026-06-13',opponent:'Kansas City Royals', homeaway:'Home',time:'1:20 PM CT'},
  {date:'2026-06-14',opponent:'Kansas City Royals', homeaway:'Home',time:'1:20 PM CT'},
  {date:'2026-06-15',opponent:'Seattle Mariners',   homeaway:'Home',time:'6:40 PM CT'},
  {date:'2026-06-16',opponent:'Seattle Mariners',   homeaway:'Home',time:'6:40 PM CT'},
  {date:'2026-06-17',opponent:'Seattle Mariners',   homeaway:'Home',time:'1:20 PM CT'},
  {date:'2026-06-19',opponent:'Toronto Blue Jays',  homeaway:'Home',time:'6:40 PM CT'},
  {date:'2026-06-20',opponent:'Toronto Blue Jays',  homeaway:'Home',time:'6:40 PM CT'},
  {date:'2026-06-21',opponent:'Toronto Blue Jays',  homeaway:'Home',time:'1:20 PM CT'},
  {date:'2026-06-22',opponent:'Milwaukee Brewers',  homeaway:'Home',time:'6:40 PM CT'},
  {date:'2026-06-23',opponent:'Milwaukee Brewers',  homeaway:'Home',time:'6:40 PM CT'},
  {date:'2026-06-24',opponent:'Milwaukee Brewers',  homeaway:'Home',time:'6:40 PM CT'},
  {date:'2026-06-25',opponent:'Milwaukee Brewers',  homeaway:'Home',time:'1:20 PM CT'},
  {date:'2026-06-26',opponent:'Cincinnati Reds',    homeaway:'Away',time:'6:10 PM ET'},
  {date:'2026-06-27',opponent:'Cincinnati Reds',    homeaway:'Away',time:'6:10 PM ET'},
  {date:'2026-06-28',opponent:'Cincinnati Reds',    homeaway:'Away',time:'12:40 PM ET'},
  {date:'2026-06-29',opponent:'Miami Marlins',      homeaway:'Away',time:'6:10 PM ET'},
  {date:'2026-06-30',opponent:'Miami Marlins',      homeaway:'Away',time:'6:10 PM ET'},
  // JULY
  {date:'2026-07-01',opponent:'San Diego Padres',   homeaway:'Home',time:'7:05 PM CT'},
  {date:'2026-07-02',opponent:'San Diego Padres',   homeaway:'Home',time:'7:05 PM CT'},
  {date:'2026-07-03',opponent:'St. Louis Cardinals',homeaway:'Home',time:'1:20 PM CT'},
  {date:'2026-07-04',opponent:'St. Louis Cardinals',homeaway:'Home',time:'7:08 PM CT'},
  {date:'2026-07-05',opponent:'St. Louis Cardinals',homeaway:'Home',time:'1:30 PM CT'},
  {date:'2026-07-07',opponent:'Baltimore Orioles',  homeaway:'Away',time:'5:35 PM ET'},
  {date:'2026-07-08',opponent:'Baltimore Orioles',  homeaway:'Away',time:'5:35 PM ET'},
  {date:'2026-07-09',opponent:'Baltimore Orioles',  homeaway:'Away',time:'5:35 PM ET'},
  {date:'2026-07-10',opponent:'Cincinnati Reds',    homeaway:'Away',time:'6:10 PM ET'},
  {date:'2026-07-11',opponent:'Cincinnati Reds',    homeaway:'Away',time:'6:10 PM ET'},
  {date:'2026-07-12',opponent:'Cincinnati Reds',    homeaway:'Away',time:'12:40 PM ET'},
  {date:'2026-07-17',opponent:'Minnesota Twins',    homeaway:'Home',time:'7:05 PM CT'},
  {date:'2026-07-18',opponent:'Minnesota Twins',    homeaway:'Home',time:'1:20 PM CT'},
  {date:'2026-07-19',opponent:'Minnesota Twins',    homeaway:'Home',time:'1:20 PM CT'},
  {date:'2026-07-20',opponent:'Detroit Tigers',     homeaway:'Home',time:'7:05 PM CT'},
  {date:'2026-07-21',opponent:'Detroit Tigers',     homeaway:'Home',time:'7:05 PM CT'},
  {date:'2026-07-22',opponent:'Detroit Tigers',     homeaway:'Home',time:'7:05 PM CT'},
  {date:'2026-07-24',opponent:'Pittsburgh Pirates', homeaway:'Away',time:'5:40 PM ET'},
  {date:'2026-07-25',opponent:'Pittsburgh Pirates', homeaway:'Away',time:'5:40 PM ET'},
  {date:'2026-07-26',opponent:'Pittsburgh Pirates', homeaway:'Away',time:'12:35 PM ET'},
  {date:'2026-07-27',opponent:'St. Louis Cardinals',homeaway:'Away',time:'6:45 PM CT'},
  {date:'2026-07-28',opponent:'St. Louis Cardinals',homeaway:'Away',time:'6:45 PM CT'},
  {date:'2026-07-29',opponent:'St. Louis Cardinals',homeaway:'Away',time:'6:45 PM CT'},
  {date:'2026-07-30',opponent:'St. Louis Cardinals',homeaway:'Away',time:'1:15 PM CT'},
  {date:'2026-07-31',opponent:'New York Yankees',   homeaway:'Home',time:'1:20 PM CT'},
  // AUGUST
  {date:'2026-08-01',opponent:'New York Yankees',   homeaway:'Home',time:'6:15 PM CT'},
  {date:'2026-08-02',opponent:'New York Yankees',   homeaway:'Home',time:'1:20 PM CT'},
  {date:'2026-08-03',opponent:'Los Angeles Dodgers',homeaway:'Home',time:'7:05 PM CT'},
  {date:'2026-08-04',opponent:'Los Angeles Dodgers',homeaway:'Home',time:'7:05 PM CT'},
  {date:'2026-08-05',opponent:'Los Angeles Dodgers',homeaway:'Home',time:'1:20 PM CT'},
  {date:'2026-08-07',opponent:'Kansas City Royals', homeaway:'Away',time:'7:10 PM CT'},
  {date:'2026-08-08',opponent:'Kansas City Royals', homeaway:'Away',time:'6:10 PM CT'},
  {date:'2026-08-09',opponent:'Kansas City Royals', homeaway:'Away',time:'1:10 PM CT'},
  {date:'2026-08-11',opponent:'Washington Nationals',homeaway:'Away',time:'5:45 PM ET'},
  {date:'2026-08-12',opponent:'Washington Nationals',homeaway:'Away',time:'5:45 PM ET'},
  {date:'2026-08-13',opponent:'Washington Nationals',homeaway:'Away',time:'3:05 PM ET'},
  {date:'2026-08-14',opponent:'St. Louis Cardinals',homeaway:'Home',time:'1:20 PM CT'},
  {date:'2026-08-15',opponent:'St. Louis Cardinals',homeaway:'Home',time:'1:20 PM CT'},
  {date:'2026-08-16',opponent:'St. Louis Cardinals',homeaway:'Home',time:'2:10 PM CT'},
  {date:'2026-08-17',opponent:'Chicago White Sox',  homeaway:'Home',time:'7:05 PM CT'},
  {date:'2026-08-18',opponent:'Chicago White Sox',  homeaway:'Home',time:'7:05 PM CT'},
  {date:'2026-08-19',opponent:'Chicago White Sox',  homeaway:'Home',time:'1:20 PM CT'},
  {date:'2026-08-21',opponent:'Seattle Mariners',   homeaway:'Away',time:'9:10 PM PT'},
  {date:'2026-08-22',opponent:'Seattle Mariners',   homeaway:'Away',time:'8:40 PM PT'},
  {date:'2026-08-23',opponent:'Seattle Mariners',   homeaway:'Away',time:'3:10 PM PT'},
  {date:'2026-08-24',opponent:'Arizona Diamondbacks',homeaway:'Away',time:'8:40 PM MT'},
  {date:'2026-08-25',opponent:'Arizona Diamondbacks',homeaway:'Away',time:'8:40 PM MT'},
  {date:'2026-08-26',opponent:'Arizona Diamondbacks',homeaway:'Away',time:'2:40 PM MT'},
  {date:'2026-08-28',opponent:'Cincinnati Reds',    homeaway:'Home',time:'1:20 PM CT'},
  {date:'2026-08-29',opponent:'Cincinnati Reds',    homeaway:'Home',time:'1:20 PM CT'},
  {date:'2026-08-30',opponent:'Cincinnati Reds',    homeaway:'Home',time:'2:10 PM CT'},
  {date:'2026-08-31',opponent:'Milwaukee Brewers',  homeaway:'Home',time:'6:40 PM CT'},
  // SEPTEMBER
  {date:'2026-09-01',opponent:'Milwaukee Brewers',  homeaway:'Home',time:'6:40 PM CT'},
  {date:'2026-09-02',opponent:'Milwaukee Brewers',  homeaway:'Home',time:'6:40 PM CT'},
  {date:'2026-09-03',opponent:'Milwaukee Brewers',  homeaway:'Home',time:'6:40 PM CT'},
  {date:'2026-09-04',opponent:'Miami Marlins',      homeaway:'Away',time:'6:10 PM ET'},
  {date:'2026-09-05',opponent:'Miami Marlins',      homeaway:'Away',time:'3:10 PM ET'},
  {date:'2026-09-06',opponent:'Miami Marlins',      homeaway:'Away',time:'12:40 PM ET'},
  {date:'2026-09-08',opponent:'Pittsburgh Pirates', homeaway:'Away',time:'5:40 PM ET'},
  {date:'2026-09-09',opponent:'Pittsburgh Pirates', homeaway:'Away',time:'5:40 PM ET'},
  {date:'2026-09-10',opponent:'Pittsburgh Pirates', homeaway:'Away',time:'5:40 PM ET'},
  {date:'2026-09-11',opponent:'Cincinnati Reds',    homeaway:'Home',time:'1:20 PM CT'},
  {date:'2026-09-12',opponent:'Cincinnati Reds',    homeaway:'Home',time:'1:20 PM CT'},
  {date:'2026-09-13',opponent:'Cincinnati Reds',    homeaway:'Home',time:'1:20 PM CT'},
  {date:'2026-09-14',opponent:'St. Louis Cardinals',homeaway:'Home',time:'6:40 PM CT'},
  {date:'2026-09-15',opponent:'St. Louis Cardinals',homeaway:'Home',time:'6:40 PM CT'},
  {date:'2026-09-16',opponent:'St. Louis Cardinals',homeaway:'Home',time:'6:40 PM CT'},
  {date:'2026-09-17',opponent:'St. Louis Cardinals',homeaway:'Home',time:'1:20 PM CT'},
  {date:'2026-09-18',opponent:'Milwaukee Brewers',  homeaway:'Away',time:'7:10 PM CT'},
  {date:'2026-09-19',opponent:'Milwaukee Brewers',  homeaway:'Away',time:'6:10 PM CT'},
  {date:'2026-09-20',opponent:'Milwaukee Brewers',  homeaway:'Away',time:'1:10 PM CT'},
  {date:'2026-09-21',opponent:'Houston Astros',     homeaway:'Home',time:'6:40 PM CT'},
  {date:'2026-09-22',opponent:'Houston Astros',     homeaway:'Home',time:'6:40 PM CT'},
  {date:'2026-09-23',opponent:'Houston Astros',     homeaway:'Home',time:'1:20 PM CT'},
  {date:'2026-09-25',opponent:'Boston Red Sox',     homeaway:'Away',time:'6:10 PM ET'},
  {date:'2026-09-26',opponent:'Boston Red Sox',     homeaway:'Away',time:'3:10 PM ET'},
  {date:'2026-09-27',opponent:'Boston Red Sox',     homeaway:'Away',time:'11:10 AM ET'},
];

const SCHEDULE_VERSION = 'v7';
const SCHEDULE_VER_KEY = 'cubs_sc_sched_ver';

function loadCubsSchedule() {
  // Always wipe and rebuild from canonical data to prevent any accumulation
  // Preserve only manually-added workouts (WORKOUT_SCHEDULE), not games
  GAME_SCHEDULE = CUBS_2026_SCHEDULE.map(g => ({...g}));
  persistGames();
  localStorage.setItem(SCHEDULE_VER_KEY, SCHEDULE_VERSION);
}

