// js/app/06-flags-load-core.js — part 6 of 21 of the dashboard core, split out of index.html
// Load order matters: index.html loads js/app/01 … 21 in order, where the inline script used to be.
// ══════════════════════════════════════════════════════════════════════════════
// PLAYER FLAGS SYSTEM
// ══════════════════════════════════════════════════════════════════════════════

var IN_SEASON_FLAGS = ['speed', 'speed_trend', 'no_runs', 'spike', 'exit_velo', 'bat_speed'];
function computePlayerFlags(playerName) {
  var p = PLAYERS[playerName];
  if (!p) return [];
  var flags = [];

  // ── Speed flags ─────────────────────────────────────────────────────────────
  var heRuns = heRunsData[playerName] || [];
  if (heRuns.length) {
    var allSpeeds = heRuns.map(function(r){return r.speed;}).filter(Boolean);
    var seasonMax = allSpeeds.length ? Math.max.apply(null, allSpeeds) : 0;
    var threshold90 = seasonMax * 0.9;

    // Flag 1: Hasn't hit 90% of max speed in last 7 days
    if (seasonMax > 0) {
      var sevenDaysAgo = new Date(); sevenDaysAgo.setDate(sevenDaysAgo.getDate()-7);
      var recentRuns = heRuns.filter(function(r){
        return r.speed > 0 && safeParseDate(r.date) >= sevenDaysAgo;
      });
      var recentMax = recentRuns.length ? Math.max.apply(null, recentRuns.map(function(r){return r.speed;})) : 0;
      if (recentMax < threshold90) {
        var pct = recentMax > 0 ? Math.round(recentMax/seasonMax*100) : 0;
        flags.push({
          type: 'speed',
          level: 'yellow',
          icon: '⚡',
          text: '90% max speed not reached in 7 days' + (recentMax>0 ? ' (recent best: '+recentMax.toFixed(1)+' ft/s = '+pct+'% of max)' : ' (no runs)'),
        });
      }
    }

    // Flag 2: Speed trending down (this week vs 2 weeks ago >5% drop)
    var now = new Date();
    var oneWeekAgo = new Date(); oneWeekAgo.setDate(now.getDate()-7);
    var twoWeeksAgo = new Date(); twoWeeksAgo.setDate(now.getDate()-14);
    var thisWeekSpeeds = heRuns.filter(function(r){return safeParseDate(r.date)>=oneWeekAgo&&r.speed>0;}).map(function(r){return r.speed;});
    var lastWeekSpeeds = heRuns.filter(function(r){var d=safeParseDate(r.date);return d>=twoWeeksAgo&&d<oneWeekAgo&&r.speed>0;}).map(function(r){return r.speed;});
    if (thisWeekSpeeds.length >= 3 && lastWeekSpeeds.length >= 3) {
      var thisP90 = p90(thisWeekSpeeds), lastP90 = p90(lastWeekSpeeds);
      var drop = (thisP90-lastP90)/lastP90*100;
      if (drop < -5) {
        flags.push({
          type: 'speed_trend',
          level: 'yellow',
          icon: '📉',
          text: 'Speed trending down: 90th pct this week '+thisP90.toFixed(1)+' vs '+lastP90.toFixed(1)+' last week ('+drop.toFixed(1)+'%)',
        });
      }
    }

    // Flag 3: No HE runs in 3+ days (if they have recent data)
    if (heRuns.length) {
      var lastRun = heRuns.slice().sort(function(a,b){return safeParseDate(b.date)-safeParseDate(a.date);})[0];
      var daysSince = Math.floor((now-safeParseDate(lastRun.date))/(1000*60*60*24));
      if (daysSince >= 3) {
        flags.push({
          type: 'no_runs',
          level: daysSince >= 5 ? 'red' : 'yellow',
          icon: '🔕',
          text: daysSince+' days since last HE run ('+fmtDate(lastRun.date)+')',
        });
      }
    }
  }

  // ── Load flags ──────────────────────────────────────────────────────────────
  var ms = computeMonotonyStrain(playerName);

  // Flag 4: Single day spike — latest game HE > 2x 7-day avg
  if (p.recentGames && p.recentGames.length >= 3) {
    var recentGames7 = p.recentGames.slice(-7);
    var avgHE = recentGames7.reduce(function(s,g){return s+(g.he||0);},0)/recentGames7.length;
    var latestHE = p.recentGames[p.recentGames.length-1].he || 0;
    if (avgHE > 0 && latestHE > avgHE * 2) {
      flags.push({
        type: 'spike',
        level: 'red',
        icon: '🔺',
        text: 'Load spike: '+latestHE.toLocaleString()+'ft HE last game = '+(latestHE/avgHE).toFixed(1)+'x 7-day avg ('+Math.round(avgHE)+'ft)',
      });
    }
  }

  // ── CMJ flags ──────────────────────────────────────────────────────────────
  var cmjTrends = (p.cmjTrends||[]).filter(function(c){return !c.type||c.type==='CMJ';});
  if (cmjTrends.length > 3) {
    var avg30 = function(field){ var last=cmjTrends.slice(-30);return last.reduce(function(s,c){return s+(c[field]||0);},0)/last.length; };
    var lastCMJ = cmjTrends[cmjTrends.length-1];

    // Flag 5: PP/BM drop > 5%
    var ppbmAvg = avg30('ppbm');
    if (ppbmAvg > 0 && lastCMJ.ppbm) {
      var ppbmDrop = (lastCMJ.ppbm - ppbmAvg) / ppbmAvg * 100;
      if (ppbmDrop < -5) {
        flags.push({
          type: 'cmj_ppbm',
          level: ppbmDrop < -10 ? 'red' : 'yellow',
          icon: '📉',
          text: 'CMJ PP/BM: '+lastCMJ.ppbm.toFixed(1)+' W/kg ('+(ppbmDrop.toFixed(1))+'% vs 30-day avg)',
        });
      }
    }

    // Flag 6: RSI-Mod drop > 10% (if data available)
    var rsiAvg = avg30('rsiMod');
    if (rsiAvg > 0 && lastCMJ.rsiMod) {
      var rsiDrop = (lastCMJ.rsiMod - rsiAvg) / rsiAvg * 100;
      if (rsiDrop < -10) {
        flags.push({
          type: 'cmj_rsi',
          level: 'yellow',
          icon: '⏱️',
          text: 'RSI-Mod: '+lastCMJ.rsiMod.toFixed(2)+' m/s ('+(rsiDrop.toFixed(1))+'% vs 30-day avg)',
        });
      }
    }
  }

  // ── Performance flags ───────────────────────────────────────────────────────
  if (p.recentGames && p.recentGames.length >= 5) {
    // Flag 7: Exit velo below season avg 3 games in a row
    var exitVals = (p.recentGames||[]).map(function(g){return g.exit||0;}).filter(Boolean);
    if (exitVals.length >= 5) {
      var exitAvg = exitVals.reduce(function(s,v){return s+v;},0)/exitVals.length;
      var last3Exit = exitVals.slice(-3);
      if (last3Exit.every(function(v){return v < exitAvg * 0.95;})) {
        flags.push({
          type: 'exit_velo',
          level: 'yellow',
          icon: '⚾',
          text: 'Exit velo below avg 3 games in a row (avg: '+exitAvg.toFixed(1)+' mph, recent: '+last3Exit.map(function(v){return v.toFixed(1);}).join(', ')+')',
        });
      }
    }

    // Flag 8: Bat speed drop > 5% vs 30-day avg
    var batVals = (p.recentGames||[]).map(function(g){return g.bat||0;}).filter(Boolean);
    if (batVals.length >= 5) {
      var batAvg = batVals.slice(-30).reduce(function(s,v){return s+v;},0)/Math.min(batVals.length,30);
      var latestBat = batVals[batVals.length-1];
      var batDrop = (latestBat-batAvg)/batAvg*100;
      if (batDrop < -5) {
        flags.push({
          type: 'bat_speed',
          level: 'yellow',
          icon: '🪄',
          text: 'Bat speed: '+latestBat.toFixed(1)+' mph ('+(batDrop.toFixed(1))+'% vs avg '+batAvg.toFixed(1)+')',
        });
      }
    }
  }

  // ── Exercise gap flags ──────────────────────────────────────────────────────
  // Check assigned programs for the last 7 days of training
  if (typeof SAVED_PROGRAMS !== 'undefined' && typeof EXERCISE_DB !== 'undefined') {
    var assignedProgs = SAVED_PROGRAMS.filter(function(p) { return p.assignedTo === playerName; });

    // Collect all exercise names from assigned programs
    var programExNames = [];
    assignedProgs.forEach(function(prog) {
      var exs = briefExtractExercises ? briefExtractExercises(prog) : [];
      exs.forEach(function(ex) { if (ex.name) programExNames.push(ex.name.toLowerCase()); });
    });

    if (programExNames.length > 0) {
      // Enrich: look up each name in EXERCISE_DB
      var programDbExercises = programExNames.map(function(name) {
        return EXERCISE_DB.find(function(e) { return e && e.name && e.name.toLowerCase() === name; });
      }).filter(Boolean);

      var hasMuscleHead = function(head) {
        return programDbExercises.some(function(e) {
          return (e.muscle_head || '').toLowerCase().includes(head.toLowerCase()) ||
                 (e.muscle_group || '').toLowerCase().includes(head.toLowerCase());
        });
      };
      var hasSportBucket = function(bucket) {
        return programDbExercises.some(function(e) { return e.sport_bucket === bucket; });
      };
      var hasBucket = function(bucket) {
        return programDbExercises.some(function(e) { return e.bucket === bucket; });
      };

      var pos = (PLAYERS[playerName] || {}).pos || '';
      var isPitcher = pos === 'SP' || pos === 'RP';

      // Flag: no posterior shoulder / rotator cuff work
      var hasPostShoulder = hasMuscleHead('posterior deltoid') || hasMuscleHead('rotator cuff') || hasSportBucket('throw_ball');
      if (!hasPostShoulder) {
        flags.push({
          type: 'ex_gap_shoulder',
          level: isPitcher ? 'red' : 'yellow',
          icon: '💪',
          text: 'No posterior shoulder / arm care work in current program' + (isPitcher ? ' — CRITICAL for pitchers' : ''),
        });
      }

      // Flag: no hamstring eccentric work
      var hasHamEccentric = hasSportBucket('deceleration') ||
        programDbExercises.some(function(e) {
          return e.name && (e.name.toLowerCase().includes('nordic') ||
            e.name.toLowerCase().includes('single-leg rdl') ||
            e.name.toLowerCase().includes('glute-ham'));
        });
      if (!hasHamEccentric) {
        flags.push({
          type: 'ex_gap_hamstring',
          level: 'yellow',
          icon: '🦵',
          text: 'No hamstring eccentric work (Nordic, RDL, GHR) — BF strain risk elevated',
        });
      }

      // Flag: no primary compound lift
      if (!hasBucket('primary_compound')) {
        flags.push({
          type: 'ex_gap_compound',
          level: 'yellow',
          icon: '🏋️',
          text: 'No primary compound exercise in program — foundational strength may be undertrained',
        });
      }

      // Flag: no deceleration / landing work
      if (!hasSportBucket('deceleration') && !hasSportBucket('agility')) {
        flags.push({
          type: 'ex_gap_decel',
          level: 'yellow',
          icon: '⬇️',
          text: 'No deceleration or agility work — sprint injury prevention undertrained',
        });
      }

      // Flag: pitcher missing scapular work
      if (isPitcher) {
        var hasScapular = programDbExercises.some(function(e) {
          return e.name && (
            e.name.toLowerCase().includes('serratus') ||
            e.name.toLowerCase().includes('y-t-w') ||
            e.name.toLowerCase().includes('pull-apart') ||
            e.name.toLowerCase().includes('face pull')
          );
        });
        if (!hasScapular) {
          flags.push({
            type: 'ex_gap_scapular',
            level: 'red',
            icon: '🩺',
            text: 'Pitcher: no scapular stability work (Y-T-W, face pull, serratus) — overhead health risk',
          });
        }
      }
    }
  }

  // Off-season: game-load, HE-run and hitting flags are in-season alarms — leave them out
  if (typeof isOffseason === 'function' && isOffseason()) flags = flags.filter(function (f) { return IN_SEASON_FLAGS.indexOf(f.type) < 0; });
  return flags;
}

function renderFlagsEl(el, flags) {
  if (!el) return;
  if (!flags.length) {
    el.innerHTML = '<div style="font-size:10px;color:var(--green);padding:4px 0;">✓ No flags</div>';
    return;
  }
  var colors = {red:'rgba(239,68,68,0.15)',yellow:'rgba(245,158,11,0.12)',green:'rgba(34,197,94,0.1)'};
  var borders = {red:'rgba(239,68,68,0.4)',yellow:'rgba(245,158,11,0.35)',green:'rgba(34,197,94,0.3)'};
  var textColors = {red:'var(--red)',yellow:'var(--yellow)',green:'var(--green)'};
  el.innerHTML = flags.map(function(f) {
    return '<div style="display:flex;align-items:flex-start;gap:6px;padding:6px 8px;background:'+colors[f.level]+';border:1px solid '+borders[f.level]+';border-radius:6px;font-size:10px;">'
      +'<span style="flex-shrink:0;">'+f.icon+'</span>'
      +'<span style="color:'+textColors[f.level]+';line-height:1.4;">'+f.text+'</span>'
      +'</div>';
  }).join('');
}

function renderReadinessHero(p) {
  if (!document.getElementById('readinessHero')) return;
  // Set player photo
  var heroImg = document.getElementById('playerHeroImg');
  if (heroImg) {
    var photoUrl = PLAYER_PHOTOS[currentPlayer] || '';
    heroImg.src = photoUrl;
    // Fade in on load
    heroImg.style.opacity = '0';
    heroImg.onload = function() {
      heroImg.style.transition = 'opacity 0.3s';
      heroImg.style.opacity = '1';
    };
    heroImg.onerror = function() {
      heroImg.style.opacity = '0.3'; // show placeholder opacity if image fails
    };
  }
  // Strain — canonical calc (same one Team Summary and Daily Brief use)
  const ms = computeMonotonyStrain(currentPlayer);
  const strain = ms.strain;
  const weeklyHE = ms.weeklyHE;
  const monotony = ms.monotony;

  // Overall status — same readiness + ACWR + strain composite used everywhere else
  const as = getAthleteStatus(currentPlayer);
  const sc = athleteStatusClass(as.status);
  const statusText = as.status === 'RED' ? '● HIGH CONCERN' : as.status === 'YELLOW' ? '● MONITOR' : as.status === 'NODATA' ? '● NO DATA' : '● OPTIMAL';
  const asOf = as.refDate ? fmtDate(as.refDate) : null;
  const reasonText = as.reasons && as.reasons.length ? as.reasons.join(', ') : '';

  const hero = document.getElementById('readinessHero');
  hero.className = 'readiness-hero ' + sc + '-status';
  document.getElementById('readinessScore').className = 'readiness-score ' + sc;
  document.getElementById('readinessScore').textContent = strain > 0 ? strain.toLocaleString() : '—';
  document.getElementById('statusBadge').className = 'status-badge ' + sc;
  document.getElementById('statusBadge').textContent = statusText;
  document.getElementById('statusBadge').title = reasonText;
  document.getElementById('daysSinceCMJ').textContent = p.daysSinceCMJ;

  const acwrEl = document.getElementById('acwrHero');
  if (acwrEl) {
    acwrEl.textContent = as.hasData ? as.acwr.toFixed(3) : '—';
    acwrEl.style.color = as.hasData ? acwrColor(as.acwr) : 'var(--text3)';
    acwrEl.title = as.hasData ? ('HE ' + as.heAcwr.toFixed(3) + ' · TD ' + as.tdAcwr.toFixed(3) + ' — showing the one further from 1.0' + (asOf ? ' · as of ' + asOf : '')) : '';
  }
  const games = [...(p.recentGames||[])].sort((a,b)=>safeParseDate(a.date)-safeParseDate(b.date));
  if (games.length) document.getElementById('lastGame').textContent = fmtDate(games[games.length-1].date);

  // Strain label update
  const lbl = document.querySelector('.readiness-label');
  if (lbl) lbl.textContent = as.hasData
    ? 'Weekly HE: ' + weeklyHE.toLocaleString() + ' ft · Monotony: ' + monotony.toFixed(2) + (asOf ? ' · as of ' + asOf : '') + (as.strainThr && as.strainThr.individual ? ' · his range ≤' + as.strainThr.yellow.toLocaleString() : '')
    : 'No load data logged';

  // Trend: reflects the same composite status, not strain in isolation
  const trendEl = document.getElementById('readinessTrend');
  if (trendEl) {
    if (as.status === 'NODATA') {
      trendEl.innerHTML = '<span style="color:var(--text3);">No data' + (reasonText ? ' — ' + reasonText : '') + '</span>';
    } else if (as.status === 'RED') {
      trendEl.innerHTML = '<span style="color:var(--red);">↑ High concern' + (reasonText ? ' — ' + reasonText : ' — consider reducing load') + '</span>';
    } else if (as.status === 'YELLOW') {
      trendEl.innerHTML = '<span style="color:var(--yellow);">→ Monitor' + (reasonText ? ' — ' + reasonText : '') + '</span>';
    } else {
      trendEl.innerHTML = '<span style="color:var(--green);">✓ Within optimal range</span>';
    }
  }

  // Render flags on overview
  var flagsEl = document.getElementById('playerFlags');
  if (flagsEl) {
    var flags = computePlayerFlags(currentPlayer);
    renderFlagsEl(flagsEl, flags);
  }
}

// renderKPIs removed — KPI tiles deleted from overview

function renderPBGrid(p) {
  const b = p.bests;
  const metrics = [
    {key:'jump',   label:'CMJ — Jump Ht',  best:b.jump,   cur:p.latestJump,   unit:'cm',  color:'#3B7AC4'},
    {key:'ppbm',   label:'CMJ — PP/BM',    best:b.ppbm,   cur:p.latestPPBM,   unit:'W/kg',color:'#22c55e'},
    {key:'abjump', label:'ABCMJ — Jump Ht',best:b.abJump, cur:p.latestABJump, unit:'cm',  color:'#60a5fa'},
    {key:'abppbm', label:'ABCMJ — PP/BM',  best:b.abPPBM, cur:p.latestABPPBM, unit:'W/kg',color:'#34d399'},
    {key:'speed', label:'Top Speed',   best:b.speed,  cur:p.latestSpeed, unit:'ft/s',color:'#f59e0b'},
    {key:'bat',   label:'Bat Speed',   best:b.bat,    cur:p.latestBat,   unit:'mph', color:'#CC3433'},
    {key:'exit',  label:'Exit Velo',   best:b.exit,   cur:p.latestExit,  unit:'mph', color:'#a855f7'},
    {key:'throw', label:'Throw Velo',  best:b.throwV, cur:p.latestThrow, unit:'mph', color:'#06b6d4'},
  ];
  document.getElementById('pbGrid').innerHTML = metrics.map(m => {
    if (!m.best || !m.cur) return ''; // skip missing
    const isPR = m.cur >= m.best;
    const pct  = Math.min(100, Math.round((m.cur / m.best) * 100));
    const diff = (m.cur - m.best).toFixed(1);
    const prBadge = isPR
      ? '<span style="display:inline-block;padding:2px 6px;border-radius:8px;background:rgba(245,158,11,0.18);color:#f59e0b;font-size:9px;font-weight:700;letter-spacing:0.5px;margin-left:6px;">🏆 NEW PR</span>'
      : '';
    const diffTxt = !isPR && diff !== '0.0'
      ? '<span style="font-size:10px;color:var(--text3);margin-left:4px;">(' + (parseFloat(diff) > 0 ? '+' : '') + diff + ')</span>'
      : '';
    const barColor  = isPR ? '#f59e0b' : m.color;
    const barShadow = isPR ? 'box-shadow:0 0 8px rgba(245,158,11,0.45);' : '';
    const cardStyle = isPR ? 'border:1px solid rgba(245,158,11,0.35);background:rgba(245,158,11,0.05);' : '';
    const pctStyle  = 'color:' + barColor + ';font-weight:' + (isPR ? '700' : '400') + ';';
    return '<div class="pb-item" style="' + cardStyle + '">'
      + '<div class="pb-metric">' + m.label + '</div>'
      + '<div class="pb-best" style="display:flex;align-items:center;">' + m.best + ' ' + m.unit + prBadge + '</div>'
      + '<div class="pb-current" style="display:flex;align-items:center;">Latest: <strong style="margin-left:4px;color:' + barColor + ';">' + m.cur + ' ' + m.unit + '</strong>' + diffTxt + '</div>'
      + '<div class="pb-bar-wrap"><div class="pb-bar" style="width:' + pct + '%;background:' + barColor + ';' + barShadow + '"></div></div>'
      + '<div class="pb-pct" style="' + pctStyle + '">' + pct + '%' + (isPR ? ' ✨' : '') + '</div>'
      + '</div>';
  }).filter(Boolean).join('');
}

function renderPerfTable(p) {
  const tbody = document.getElementById('perfTableBody');
  const sc = s => s === 'GREEN' ? 'green' : s === 'RED' ? 'red' : 'yellow';

  // Rows for live ACWR calc — sourced from p.recentGames (reliably current
  // no matter which daily import path was used), not the statcast-only
  // store. That store silently goes stale the moment a different import
  // (e.g. HE Runs instead of Statcast file) is used, and every row whose
  // date it couldn't match was falling back to the SAME frozen last entry
  // — which is exactly why ACWR looked identical on every row here.
  const acwrRows = p.recentGames
    .filter(g => g.date)
    .map(g => ({ date: g.date, heDist: g.he||0, dist: g.dist||0 }))
    .sort((a,b) => safeParseDate(a.date) - safeParseDate(b.date));

  function calcRowACWR(dateStr) {
    if (!acwrRows.length) return 1.0;
    // dateStr always comes from p.recentGames itself (see the .map below),
    // and acwrRows is built from that same array, so this always matches —
    // no "nearest available" fallback needed, which is what caused the
    // frozen value before.
    const match = acwrRows.find(r => r.date === dateStr);
    if (!match) return 1.0;
    return calcACWR(acwrRows, safeParseDate(match.date)).acwr;
  }

  tbody.innerHTML = p.recentGames.slice(-14).map(g => {
    const liveAcwr = calcRowACWR(g.date);
    const liveStatus = acwrZone(liveAcwr)==='red' ? 'RED' : acwrZone(liveAcwr)==='yellow' ? 'YELLOW' : 'GREEN';
    return `<tr>
      <td class="date-col">${fmtDate(g.date)}</td>
      <td>${g.jump}</td><td>${g.ppbm}</td><td>${g.speed}</td>
      <td>${g.he ? g.he.toLocaleString() : '—'}</td>
      <td>${g.dist ? g.dist.toLocaleString() : '—'}</td>
      <td>${g.bat   ? g.bat.toFixed(1)   : '—'}</td>
      <td>${g.exit  ? g.exit.toFixed(1)  : '—'}</td>
      <td>${g.throwV ? g.throwV.toFixed(1): '—'}</td>
      <td>${(function(){
        var ms = computeMonotonyStrain(currentPlayer, safeParseDate(g.date));
        return ms.strain>0 ? ms.strain.toLocaleString() : '—';
      })()}</td>
      <td>${liveAcwr.toFixed(3)}</td>
      <td><span class="pill ${sc(liveStatus)}">${liveStatus}</span></td>
    </tr>`;
  }).join('');
}


// ── ACWR zone classification
// Green:  0.85 – 1.15  (optimal)
// Yellow: 0.75 – 0.84  or  1.16 – 1.25  (monitor)
// Red:    < 0.75        or  > 1.25       (high risk / undertrained)
function acwrZone(acwr) {
  if (acwr > 1.25 || acwr < 0.75) return 'red';
  if (acwr > 1.15 || acwr < 0.85) return 'yellow';
  return 'green';
}
function acwrColor(acwr) {
  const z = acwrZone(acwr);
  return z === 'red' ? 'var(--red)' : z === 'yellow' ? 'var(--yellow)' : 'var(--green)';
}
function acwrLabel(acwr) {
  if (typeof isOffseason === 'function' && isOffseason()) return 'OFF-SEASON · NOT SCORED';
  if (acwr > 1.25) return 'HIGH RISK';
  if (acwr > 1.15) return 'MONITOR — HIGH';
  if (acwr < 0.75) return 'DELOAD / REST';
  if (acwr < 0.85) return 'MONITOR — LOW';
  return 'OPTIMAL RANGE';
}

// ══════════════════════════════════════════════════════════════════════════
// LOAD MONITORING CORE — strain, monotony, ACWR, safe range, status
// ══════════════════════════════════════════════════════════════════════════
// Every number on the dashboard (hero, Team Summary, Daily Brief, ribbon,
// perf table, charts) comes from these functions.
//
// Reference date: everything is calculated "as of" the later of
//   (a) the last day with logged data, or (b) yesterday.
// So off days / missed imports decay ACWR and strain the way they really
// happen, instead of freezing on the last game. Today isn't used as the
// anchor because today's data usually isn't imported until tomorrow.
//
// EWMA: λa = 2/(7+1), λc = 2/(28+1). Acute and chronic are seeded with the
// athlete's mean daily load over their first 7 days (rest days = 0) so the
// first ~4 weeks of anyone's history don't read artificially high.
var ACWR_LA = 2/(7+1), ACWR_LC = 2/(28+1);
var ACWR_GREEN_LO = 0.85, ACWR_GREEN_HI = 1.15;   // keep in sync with acwrZone()
var STALE_DATA_DAYS = 14;                          // no load data for this long → NO DATA status
var STRAIN_DEFAULT_YELLOW = 2000, STRAIN_DEFAULT_RED = 3500;

function _dayKey(d) {
  var x = (d instanceof Date) ? new Date(d.getTime()) : safeParseDate(d);
  x.setHours(0,0,0,0);
  return x.getTime();
}
function _addDays(ms, n) { var d = new Date(ms); d.setDate(d.getDate()+n); d.setHours(0,0,0,0); return d.getTime(); }

// Worst-of: whichever stream (HE or total distance) is further from 1.0.
// Averaging the two used to hide a spike in one stream behind a normal other.
function acwrWorst(he, td) { return Math.abs(he-1) >= Math.abs(td-1) ? he : td; }

function _byDayFromRows(rows) {
  var byDay = {}, first = null, last = null;
  (rows || []).forEach(function(r) {
    if (!r || !r.date) return;
    var k = _dayKey(r.date); if (isNaN(k)) return;
    if (!byDay[k]) byDay[k] = { he: 0, td: 0 };
    byDay[k].he += (+r.heDist || 0);
    byDay[k].td += (+r.dist   || 0);
    if (first === null || k < first) first = k;
    if (last  === null || k > last)  last  = k;
  });
  return { byDay: byDay, first: first, last: last };
}

// Per-player daily load series from the game log, cached until the log changes.
var _loadCache = {};
// load:series transforms extend the series (js/coach-loop.js adds program-log days after his last game)
function playerLoadSeries(name) {
  return Hooks.run('load:series', playerLoadSeriesCore(name), name);
}
function playerLoadSeriesCore(playerName) {
  var p = PLAYERS[playerName];
  var games = (p && p.recentGames) || [];
  var sum = 0;
  for (var i = 0; i < games.length; i++) sum += (+games[i].he||0)*3 + (+games[i].dist||0);
  var sig = games.length + '|' + sum + '|' + (games.length ? games[0].date + '>' + games[games.length-1].date : '');
  var c = _loadCache[playerName];
  if (c && c.sig === sig) return c;
  var rows = games.map(function(g){ return { date: g.date, heDist: g.he||0, dist: g.dist||0 }; });
  if (!rows.length) {
    // Fall back to raw statcast store if the game log is empty
    try {
      var sc = (typeof importedData !== 'undefined' && importedData.statcast) ? importedData.statcast : {};
      var key = Object.keys(sc).find(function(k){ return k === playerName || k.toLowerCase() === String(playerName).toLowerCase(); });
      if (key) rows = sc[key] || [];
    } catch(e) {}
  }
  c = _byDayFromRows(rows);
  c.sig = sig;
  _loadCache[playerName] = c;
  return c;
}

function _yesterdayMs() { var y = new Date(); y.setHours(0,0,0,0); y.setDate(y.getDate()-1); return y.getTime(); }

// The date every "current" number is calculated as of (see header comment).
function loadRefDate(playerName) {
  var s = playerLoadSeries(playerName);
  var y = _yesterdayMs();
  return new Date(s.last === null ? y : Math.max(s.last, y));
}

// Days since the last day with any logged load (null if never)
function daysSinceLoadData(playerName) {
  var s = playerLoadSeries(playerName);
  if (s.last === null) return null;
  var t = new Date(); t.setHours(0,0,0,0);
  return Math.round((t.getTime() - s.last) / 86400000);
}

function _ewmaState(byDay, first, refMs) {
  var seedHe = 0, seedTd = 0, k = first;
  for (var i = 0; i < 7; i++) { var l = byDay[k]; if (l) { seedHe += l.he; seedTd += l.td; } k = _addDays(k, 1); }
  seedHe /= 7; seedTd /= 7;
  var s = { he_a: seedHe, he_c: seedHe, td_a: seedTd, td_c: seedTd };
  var la = ACWR_LA, lc = ACWR_LC;
  for (var d = first; d <= refMs; d = _addDays(d, 1)) {
    var load = byDay[d] || { he: 0, td: 0 };
    s.he_a = la*load.he + (1-la)*s.he_a;  s.he_c = lc*load.he + (1-lc)*s.he_c;
    s.td_a = la*load.td + (1-la)*s.td_a;  s.td_c = lc*load.td + (1-lc)*s.td_c;
  }
  return s;
}

function _acwrFromState(s) {
  var heAcwr = s.he_c > 0 ? parseFloat((s.he_a/s.he_c).toFixed(3)) : 1.0;
  var tdAcwr = s.td_c > 0 ? parseFloat((s.td_a/s.td_c).toFixed(3)) : 1.0;
  return { acwr: acwrWorst(heAcwr, tdAcwr), heAcwr: heAcwr, tdAcwr: tdAcwr };
}

// ── SINGLE SOURCE OF TRUTH: EWMA ACWR for a set of rows as of refDate ──
// rows: [{date, heDist, dist}]. acwr = worst of HE / total-distance ACWR.
function calcACWR(rows, refDate) {
  var b = _byDayFromRows(rows);
  if (b.first === null) return { acwr: 1.0, heAcwr: 1.0, tdAcwr: 1.0 };
  return _acwrFromState(_ewmaState(b.byDay, b.first, _dayKey(refDate)));
}

// Live ACWR for a player as of loadRefDate()
function computeLiveACWR(playerName) {
  var s = playerLoadSeries(playerName);
  if (s.first === null) return null;
  var ref = loadRefDate(playerName);
  var r = _acwrFromState(_ewmaState(s.byDay, s.first, ref.getTime()));
  r.refDate = ref;
  return r;
}

function _strainAt(byDay, refMs) {
  var daily = [];
  for (var i = 6; i >= 0; i--) { var l = byDay[_addDays(refMs, -i)]; daily.push(l ? l.he : 0); }
  var weeklyHE = daily.reduce(function(a,v){ return a+v; }, 0);
  var avg = weeklyHE / 7;
  var sd = Math.sqrt(daily.reduce(function(a,v){ return a + Math.pow(v-avg,2); }, 0) / 7);
  var monotony = sd > 0 ? parseFloat((avg/sd).toFixed(2)) : 0;
  var strain = parseFloat((weeklyHE * monotony).toFixed(0));
  return { monotony: monotony, strain: strain, weeklyHE: weeklyHE, daily: daily };
}

// ── Monotony & Strain (Foster) — 7 days of HE distance ending on refDate
// (defaults to loadRefDate()).
function computeMonotonyStrain(playerName, refDate) {
  var s = playerLoadSeries(playerName);
  if (s.first === null) return { monotony: 0, strain: 0, weeklyHE: 0, daily: [] };
  var ref = refDate ? new Date(refDate) : loadRefDate(playerName);
  var r = _strainAt(s.byDay, _dayKey(ref));
  r.refDate = ref;
  return r;
}

// ── Individual strain thresholds ──
// Yellow = athlete's own mean + 1 SD of daily rolling strain (last 180 days
// of their data), red = mean + 2 SD. Needs 28+ days with non-zero strain;
// otherwise falls back to the team-wide 2,000 / 3,500.
var _strainThrCache = {};
function strainThresholds(playerName) {
  var s = playerLoadSeries(playerName);
  var c = _strainThrCache[playerName];
  if (c && c.sig === s.sig) return c;
  var out = { yellow: STRAIN_DEFAULT_YELLOW, red: STRAIN_DEFAULT_RED, individual: false, n: 0 };
  if (s.last !== null) {
    var vals = [], start = Math.max(s.first, _addDays(s.last, -180));
    for (var d = start; d <= s.last; d = _addDays(d, 1)) {
      var st = _strainAt(s.byDay, d).strain;
      if (st > 0) vals.push(st);
    }
    if (vals.length >= 28) {
      var mean = vals.reduce(function(a,v){ return a+v; }, 0) / vals.length;
      var sd = Math.sqrt(vals.reduce(function(a,v){ return a + Math.pow(v-mean,2); }, 0) / vals.length);
      out = { yellow: Math.round(mean + sd), red: Math.round(mean + 2*sd), individual: true, mean: Math.round(mean), n: vals.length };
    }
  }
  out.sig = s.sig;
  _strainThrCache[playerName] = out;
  return out;
}
function strainZone(playerName, strain) {
  var t = strainThresholds(playerName);
  return strain > t.red ? 'red' : strain > t.yellow ? 'yellow' : 'green';
}
function strainColorVar(playerName, strain, neutral) {
  var z = strainZone(playerName, strain);
  return z === 'red' ? 'var(--red)' : z === 'yellow' ? 'var(--yellow)' : (neutral || 'var(--green)');
}

// ── Safe distance range for the next session ──
// Rolls the EWMA through the reference date, then solves
//   ACWR(L) = (λa·L + (1-λa)·a) / (λc·L + (1-λc)·c) = t
//   → L(t) = [t(1-λc)c − (1-λa)a] / (λa − t·λc)
// for t = the green-zone bounds (0.85 / 1.15), per stream.
function calcSafeDistToday(playerName) {
  var s = playerLoadSeries(playerName);
  if (s.first === null) return null;
  var todayMs = _dayKey(new Date());
  var todayLogged = { he: 0, td: 0, has: s.last === todayMs };
  if (todayLogged.has) { var tl = s.byDay[todayMs] || { he:0, td:0 }; todayLogged.he = tl.he; todayLogged.td = tl.td; }
  var ref = loadRefDate(playerName).getTime();
  var st = _ewmaState(s.byDay, s.first, ref);
  if (st.he_c <= 0 && st.td_c <= 0) return null;
  var la = ACWR_LA, lc = ACWR_LC;
  function solve(a, c, t) { var den = la - t*lc; if (den <= 0 || c <= 0) return null; return Math.max(0, (t*(1-lc)*c - (1-la)*a) / den); }
  function band(a, c) {
    if (c <= 0) return null;
    return { min: Math.round(solve(a,c,ACWR_GREEN_LO)||0), max: Math.round(solve(a,c,ACWR_GREEN_HI)||0), restAcwr: parseFloat((((1-la)*a)/((1-lc)*c)).toFixed(2)) };
  }
  return { he: band(st.he_a, st.he_c), td: band(st.td_a, st.td_c), todayLogged: todayLogged, refDate: new Date(ref) };
}

function renderACWR(p) {
  // Always compute live so off days are accounted for
  const live = computeLiveACWR(p._name || currentPlayer);
  const acwr   = live ? live.acwr   : p.acwr;
  const heAcwr = live ? live.heAcwr : p.heAcwr;
  const tdAcwr = live ? live.tdAcwr : p.tdAcwr;

  // Also update p so readiness hero stays in sync
  if (live) { p.acwr = acwr; p.heAcwr = heAcwr; p.tdAcwr = tdAcwr; }
  document.getElementById('acwrNum').textContent = acwr.toFixed(3);
  document.getElementById('heAcwr').textContent = heAcwr.toFixed(3);
  document.getElementById('tdAcwr').textContent = tdAcwr.toFixed(3);
  const pct = Math.min(100, Math.max(0, ((acwr - 0.6) / 0.9) * 100));
  document.getElementById('acwrMarker').style.left = pct + '%';
  const zoneEl = document.getElementById('acwrZone');
  const numEl  = document.getElementById('acwrNum');
  const az = acwrZone(acwr);
  zoneEl.className = 'acwr-zone ' + (az === 'red' ? 'danger' : az === 'yellow' ? 'caution' : 'optimal');
  zoneEl.textContent = acwrLabel(acwr);
  numEl.className    = 'acwr-num '  + (az === 'red' ? 'danger' : az === 'yellow' ? 'caution' : 'optimal');

  // Today's recommended distance ranges to stay in the green zone (0.85–1.15)
  var recsEl = document.getElementById('acwrRecs');
  if (recsEl) {
    var safe = calcSafeDistToday(p._name || currentPlayer);
    if (!safe) {
      recsEl.innerHTML = '';
    } else {
      function fmtFt(n){ return n >= 5280 ? (n/5280).toFixed(2)+' mi' : n.toLocaleString()+' ft'; }
      function row(label, b, logged) {
        if (!b) return '';
        if (b.max <= 0) {
          return '<div style="font-size:11px;padding:6px 0;color:var(--text2);border-bottom:1px solid rgba(255,255,255,0.06);">'
            + '<b style="color:#fff;">'+label+':</b> <span style="color:#f87171;font-weight:700;">Rest / minimal</span>'
            + ' <span style="color:var(--text3);">— ACWR is above '+ACWR_GREEN_HI+' even with no load (a full rest day lands at <b>'+b.restAcwr.toFixed(2)+'</b>)</span></div>';
        }
        var status = '';
        if (logged > 0) {
          var col = logged > b.max ? '#f87171' : logged < b.min ? '#fcd34d' : '#4ade80';
          status = ' <span style="color:'+col+';">· logged so far: '+fmtFt(logged)+(logged > b.max ? ' ⚠ OVER' : logged < b.min ? ' (under)' : ' ✓')+'</span>';
        }
        // Always show both boundary consequences, not just a bare range —
        // this is the actual answer to "what would knock ACWR out of range
        // either way", not something the coach has to infer from two numbers.
        return '<div style="font-size:11px;padding:6px 0;color:var(--text2);border-bottom:1px solid rgba(255,255,255,0.06);">'
          + '<b style="color:#fff;">'+label+':</b> '
          + '<span style="color:#60a5fa;font-family:\'DM Mono\',monospace;font-weight:700;">'+fmtFt(b.min)+' – '+fmtFt(b.max)+'</span>'
          + ' <span style="color:var(--text3);">to stay in range</span>'
          + status
          + '<div style="font-size:10px;color:var(--text3);margin-top:3px;line-height:1.6;">'
          + '<span style="color:#fcd34d;">↓ Below '+fmtFt(b.min)+'</span> → ACWR falls under '+ACWR_GREEN_LO+' (a full rest day lands at <b>'+b.restAcwr.toFixed(2)+'</b>)<br>'
          + '<span style="color:#f87171;">↑ Above '+fmtFt(b.max)+'</span> → ACWR climbs past '+ACWR_GREEN_HI+' (out of the green zone)'
          + '</div>'
          + '</div>';
      }
      recsEl.innerHTML = '<div style="background:rgba(96,165,250,0.05);border:1px solid rgba(96,165,250,0.18);border-radius:8px;padding:9px 12px;">'
        + '<div style="font-size:9px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#60a5fa;margin-bottom:4px;">⚖️ Today\'s safe range (ACWR '+ACWR_GREEN_LO+'–'+ACWR_GREEN_HI+')'+(safe.refDate ? ' <span style="font-weight:400;text-transform:none;color:var(--text3);">· based on data through '+fmtDate(safe.refDate)+'</span>' : '')+'</div>'
        + row('Total Dist', safe.td, safe.todayLogged.td)
        + row('HE Dist', safe.he, safe.todayLogged.he)
        + '</div>';
    }
  }
}

