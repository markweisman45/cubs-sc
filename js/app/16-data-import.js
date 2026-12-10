// js/app/16-data-import.js — part 16 of 21 of the dashboard core, split out of index.html
// Load order matters: index.html loads js/app/01 … 21 in order, where the inline script used to be.
// ══════════════════════════════════════════════
// DATA IMPORT SYSTEM
// ══════════════════════════════════════════════

// In-session imported data store
let importedData = {
  cmj: {},       // { playerName: [ {date, jump, ppbm, conc, stiff, vto, bw} ] }
  abcmj: {},     // { playerName: [ {date, jump, ppbm, conc, stiff, vto, bw} ] } — arm-swing CMJ
  statcast: {},  // { playerName: [ {date, dist, midEff, highEff, heDist, speed} ] }
  hitting: {},   // { playerName: [ {date, bat, exit, throwV} ] }
};

const IMPORTED_DATA_KEY = 'cubs_sc_imported_data_v1';
const PLAYERS_STATE_KEY  = 'cubs_sc_players_state_v1';

function persistImportedData() {
  // Defer to next frame so UI renders first (avoids "page not responding")
  requestAnimationFrame(() => {
    try {
      // Note: importedData is already persisted via split keys (STATCAST_KEY, HITTING_KEY etc)
      // Skip writing IMPORTED_DATA_KEY (redundant and slow for large datasets)
      const state = {};
      Object.entries(PLAYERS).forEach(([name, p]) => {
        state[name] = {
          readiness: p.readiness, status: p.status,
          acwr: p.acwr, heAcwr: p.heAcwr, tdAcwr: p.tdAcwr,
          latestJump: p.latestJump, latestPPBM: p.latestPPBM,
          latestSpeed: p.latestSpeed, latestHE: p.latestHE, latestDist: p.latestDist,
          latestBat: p.latestBat, latestExit: p.latestExit, latestThrow: p.latestThrow,
          daysSinceCMJ: p.daysSinceCMJ, lastDataDate: p.lastDataDate, dataAgeDays: p.dataAgeDays,
          bests:       p.bests,
          acwrHistory: p.acwrHistory || [],
          recentGames: p.recentGames || [],
          cmjTrends:   p.cmjTrends   || [],
        };
      });
      localStorage.setItem(PLAYERS_STATE_KEY, JSON.stringify(state));
    } catch(e) { console.warn('persistImportedData failed:', e); }
  });
}

// One-time (idempotent) conversion of yearless "Mon DD" game-log dates to
// YYYY-MM-DD. Year = most recent year that isn't more than a week in the
// future (all existing rows are 2026). Rows that land on the same day are
// merged. Returns true if anything changed.
function migrateGameLogDates() {
  var changed = false;
  Object.keys(PLAYERS).forEach(function(name) {
    var p = PLAYERS[name];
    if (!p.recentGames || !p.recentGames.length) return;
    if (p.recentGames.every(function(g){ return /^\d{4}-\d{2}-\d{2}$/.test(String(g.date)); })) return;
    var byKey = {}, order = [];
    p.recentGames.forEach(function(g) {
      var k = isoDate(g.date);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(k)) k = String(g.date);
      if (byKey[k]) {
        Object.keys(g).forEach(function(f) { if (f !== 'date' && g[f] && !byKey[k][f]) byKey[k][f] = g[f]; });
      } else {
        byKey[k] = Object.assign({}, g, { date: k }); order.push(k);
      }
    });
    p.recentGames = order.map(function(k){ return byKey[k]; }).sort(function(a,b){ return safeParseDate(a.date) - safeParseDate(b.date); });
    if (p.lastDataDate) p.lastDataDate = isoDate(p.lastDataDate);
    changed = true;
  });
  return changed;
}

function loadPersistedData() {
  loadAllData();
  try {
    const saved = localStorage.getItem(IMPORTED_DATA_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && typeof parsed === 'object') Object.assign(importedData, parsed);
    }
    const savedState = localStorage.getItem(PLAYERS_STATE_KEY);
    if (savedState) {
      const state = JSON.parse(savedState);
      Object.entries(state).forEach(([name, s]) => {
        if (!PLAYERS[name]) return;
        // Deep merge bests — take the MAX of saved vs hardcoded
        // Exception: speed best is authoritative from hardcoded (manually verified)
        const hardcodedSpeed = PLAYERS[name].bests?.speed;
        if (s.bests) {
          Object.keys(s.bests).forEach(k => {
            if (k === 'speed' && name === 'Pete Crow-Armstrong') return; // PCA speed locked
            if (k === 'jump' || k === 'ppbm' || k === 'abJump' || k === 'abPPBM') return; // rebuilt fresh
            if ((s.bests[k] || 0) > (PLAYERS[name].bests[k] || 0))
              PLAYERS[name].bests[k] = s.bests[k];
          });
          const { bests, ...rest } = s;
          Object.assign(PLAYERS[name], rest);
        } else {
          Object.assign(PLAYERS[name], s);
        }
      });
    }
    // Game logs used to be stored as "Sep 27" with no year — convert to
    // YYYY-MM-DD so seasons can't collide. Safe to run every load.
    if (migrateGameLogDates()) persistImportedData();
    // Rebuild cmjTrends from persisted importedData so it survives file updates
    rebuildCMJTrends();
    // Restore recentGames/latestStats from stored statcast
    if (Object.keys(importedData.statcast||{}).length) {
      parsedStatcastRows = [];
      Object.entries(importedData.statcast).forEach(([name,rows]) => {
        rows.forEach(r => parsedStatcastRows.push({name,rawName:name,date:r.date,
          dist:r.dist||0,midEff:r.midEff||0,highEff:r.highEff||0,heDist:r.heDist||0,speed:r.speed||0}));
      });
      try { applyStatcastData(); } catch(e) { console.warn('startup statcast failed:',e); }
    }
    // Override p.acwr with computeLiveACWR (uses last game date, not today)
    Object.entries(PLAYERS).forEach(([name, p]) => {
      const live = computeLiveACWR(name);
      if (live) { p.acwr = live.acwr; p.heAcwr = live.heAcwr; p.tdAcwr = live.tdAcwr; }
    });
    // On startup: only rebuild latest values from stored statcast — skip heavy ACWR recalc
    // (ACWR history was already saved to PLAYERS_STATE_KEY by persistImportedData)
    Object.entries(importedData.statcast || {}).forEach(([name, rows]) => {
      const p = PLAYERS[name]; if (!p || !rows.length) return;
      const sorted = rows.slice().sort((a,b) => safeParseDate(a.date) - safeParseDate(b.date));
      const last = sorted[sorted.length - 1];
      const lastWithSpeed = [...sorted].reverse().find(r => r.speed > 0);
      if (lastWithSpeed) p.latestSpeed = lastWithSpeed.speed;
      p.latestHE   = last.heDist;
      p.latestDist = last.dist;
      p.lastDataDate = last.date;
      p.dataAgeDays  = Math.round((new Date() - safeParseDate(last.date)) / 86400000);
      // Merge statcast into recentGames only for dates not already present
      if (!p.recentGames) p.recentGames = [];
      sorted.forEach(r => {
        const dateStr = isoDate(r.date);
        const hit = (importedData.hitting[name] || []).find(h => isoDate(h.date) === dateStr) || {};
        const existing = p.recentGames.find(g => g.date === dateStr);
        if (existing) {
          // Patch statcast fields only — preserve hitting/cmj fields already there
          existing.speed  = r.speed;
          existing.he     = r.heDist;
          existing.dist   = r.dist;
          existing.midEff = r.midEff;
          existing.highEff = r.highEff;
          if (hit.bat>0)    existing.bat    = hit.bat;
          if (hit.exit>0)   existing.exit   = hit.exit;
          if (hit.throwV>0) existing.throwV = hit.throwV;
        } else {
          p.recentGames.push({
            date: dateStr, speed: r.speed, he: r.heDist, dist: r.dist,
            midEff: r.midEff, highEff: r.highEff,
            bat: hit.bat||0, exit: hit.exit||0, throwV: hit.throwV||0,
            jump: p.latestJump||0, ppbm: p.latestPPBM||0,
            readiness: p.readiness||1.0, acwr: p.acwr||1.0, status: p.status||'YELLOW'
          });
        }
      });
      p.recentGames.sort((a,b) => safeParseDate(a.date) - safeParseDate(b.date));
    });
    if (saved || savedState) {
      console.log('Restored imported data from localStorage');
    }
  } catch(e) { console.warn('loadPersistedData failed:', e); }
}

// Bad CMJ dates to exclude per athlete (manually flagged bad tests)
const CMJ_EXCLUSIONS = {
  'Nico Hoerner': ['2025-02-23', '2/23/2025', '02/23/2025'],
};

function isCMJExcluded(playerName, rawDate) {
  const excl = CMJ_EXCLUSIONS[playerName] || [];
  if (!excl.length) return false;
  // Normalize the date for comparison
  const dt = new Date(rawDate);
  if (isNaN(dt)) return false;
  const iso = isoDate(dt); // YYYY-MM-DD
  // Also check original string formats
  return excl.some(ex => {
    const exDt = new Date(ex);
    if (!isNaN(exDt)) return isoDate(exDt) === iso;
    return ex === rawDate;
  });
}

// ── CMJ date range filter ────────────────────────────────────────────────
var CMJ_RANGE = { mode: 'all', from: null, to: null };

function cmjInSelectedRange(rawDate) {
  if (CMJ_RANGE.mode === 'all') return true;
  var d = safeParseDate(rawDate);
  if (!d || isNaN(d.getTime())) return true;
  d.setHours(0,0,0,0);
  var today = new Date(); today.setHours(0,0,0,0);

  if (CMJ_RANGE.mode === '30' || CMJ_RANGE.mode === '90') {
    var days = CMJ_RANGE.mode === '30' ? 30 : 90;
    var cutoff = new Date(today); cutoff.setDate(cutoff.getDate() - days);
    return d >= cutoff && d <= today;
  }
  if (CMJ_RANGE.mode === 'season') {
    // "This season" = current calendar year, matching how the rest of the
    // app treats a season (no separate season-boundary concept exists yet).
    return d.getFullYear() === today.getFullYear();
  }
  if (CMJ_RANGE.mode === 'custom') {
    if (CMJ_RANGE.from && d < CMJ_RANGE.from) return false;
    if (CMJ_RANGE.to && d > CMJ_RANGE.to) return false;
    return true;
  }
  return true;
}

function cmjSetRange(mode) {
  CMJ_RANGE = { mode: mode, from: null, to: null };
  var fromEl = document.getElementById('cmj-range-from'), toEl = document.getElementById('cmj-range-to');
  if (fromEl) fromEl.value = ''; if (toEl) toEl.value = '';
  document.querySelectorAll('.cmj-range-btn').forEach(function(b) {
    var active = b.id === 'cmj-range-' + mode;
    b.style.background = active ? 'rgba(96,165,250,0.15)' : 'transparent';
    b.style.color = active ? '#60a5fa' : 'var(--text2)';
    b.style.fontWeight = active ? '700' : '400';
    b.style.borderColor = active ? 'rgba(96,165,250,0.4)' : 'var(--border2)';
  });
  if (PLAYERS[currentPlayer]) renderAllCharts(PLAYERS[currentPlayer]);
}

function cmjSetCustomRange() {
  var fromEl = document.getElementById('cmj-range-from'), toEl = document.getElementById('cmj-range-to');
  var from = fromEl && fromEl.value ? new Date(fromEl.value + 'T00:00:00') : null;
  var to   = toEl && toEl.value ? new Date(toEl.value + 'T00:00:00') : null;
  if (!from && !to) return;
  CMJ_RANGE = { mode: 'custom', from: from, to: to };
  document.querySelectorAll('.cmj-range-btn').forEach(function(b) {
    b.style.background = 'transparent'; b.style.color = 'var(--text2)'; b.style.fontWeight = '400'; b.style.borderColor = 'var(--border2)';
  });
  if (PLAYERS[currentPlayer]) renderAllCharts(PLAYERS[currentPlayer]);
}

// ── CMJ metric overlay (compare multiple metrics on one normalized chart) ──
var CMJ_OVERLAY_METRIC_DEFS = {
  jump:    { label: 'Jump Height',      unit: 'cm',   color: '#3b7ac4' },
  ppbm:    { label: 'Peak Power/BM',    unit: 'W/kg', color: '#22c55e' },
  vto:     { label: 'VTO',              unit: 'm/s',  color: '#06b6d4' },
  conc:    { label: 'Concentric Power', unit: 'W',    color: '#f59e0b' },
  stiff:   { label: 'Stiffness',        unit: 'N/m',  color: '#a78bfa' },
  rsiMod:  { label: 'RSI-mod',          unit: '',     color: '#ec4899' },
  pkPow:   { label: 'Peak Power',       unit: 'W',    color: '#ef4444' },
  cmDepth: { label: 'CM Depth',         unit: 'cm',   color: '#94a3b8' },
};
var CMJ_OVERLAY_TYPE = 'CMJ';
var CMJ_OVERLAY_METRICS = ['jump', 'ppbm']; // default selection

function cmjSetOverlayType(type) {
  CMJ_OVERLAY_TYPE = type;
  ['CMJ','ABCMJ'].forEach(function(t) {
    var b = document.getElementById('cmj-overlay-type-' + t);
    if (!b) return;
    var active = t === type;
    b.style.background = active ? 'rgba(59,122,196,0.15)' : 'transparent';
    b.style.color = active ? 'var(--cubs-light-blue)' : 'var(--text3)';
    b.style.fontWeight = active ? '700' : '400';
    b.style.borderColor = active ? 'rgba(59,122,196,0.4)' : 'var(--border2)';
  });
  if (PLAYERS[currentPlayer]) renderAllCharts(PLAYERS[currentPlayer]);
}

function cmjToggleOverlayMetric(key) {
  var i = CMJ_OVERLAY_METRICS.indexOf(key);
  if (i >= 0) CMJ_OVERLAY_METRICS.splice(i, 1);
  else CMJ_OVERLAY_METRICS.push(key);
  if (PLAYERS[currentPlayer]) renderAllCharts(PLAYERS[currentPlayer]);
}

function cmjRenderOverlayMetricPicker() {
  var el = document.getElementById('cmj-overlay-metric-picker');
  if (!el) return;
  el.innerHTML = Object.keys(CMJ_OVERLAY_METRIC_DEFS).map(function(key) {
    var def = CMJ_OVERLAY_METRIC_DEFS[key];
    var active = CMJ_OVERLAY_METRICS.indexOf(key) >= 0;
    return '<button onclick="cmjToggleOverlayMetric(\''+key+'\')" style="padding:5px 10px;border-radius:6px;font-size:10px;cursor:pointer;'
      + (active ? 'background:'+def.color+'26;border:1px solid '+def.color+';color:'+def.color+';font-weight:700;' : 'background:transparent;border:1px solid var(--border2);color:var(--text3);')
      + '">'+def.label+(def.unit?' ('+def.unit+')':'')+'</button>';
  }).join('');
}

function renderCMJOverlayChart(cmjStd, cmjAB) {
  cmjRenderOverlayMetricPicker();
  var ctx = document.getElementById('cmjOverlayChart');
  if (!ctx) return;
  if (ctx._chart) { ctx._chart.destroy(); ctx._chart = null; }

  var rows = CMJ_OVERLAY_TYPE === 'ABCMJ' ? cmjAB : cmjStd;
  if (!rows || !rows.length || !CMJ_OVERLAY_METRICS.length) return;

  var labels = rows.map(function(r){ return r.date; });
  var datasets = CMJ_OVERLAY_METRICS.map(function(key) {
    var def = CMJ_OVERLAY_METRIC_DEFS[key];
    var raw = rows.map(function(r){ return r[key] || 0; });
    var validVals = raw.filter(function(v){ return v > 0; });
    var max = validVals.length ? Math.max.apply(null, validVals) : 1;
    var normalized = raw.map(function(v){ return v > 0 ? parseFloat(((v/max)*100).toFixed(1)) : null; });
    return {
      label: def.label,
      data: normalized,
      _rawValues: raw, // stashed for tooltip access to real units
      _unit: def.unit,
      borderColor: def.color,
      backgroundColor: def.color + '15',
      borderWidth: 2,
      tension: 0.35,
      pointRadius: 3,
      pointHoverRadius: 6,
      spanGaps: true,
      fill: false,
    };
  });

  ctx._chart = new Chart(ctx, {
    type: 'line',
    data: { labels: labels, datasets: datasets },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: {
        legend: { labels: { color: '#94a3b8', font: { size: 10 }, boxWidth: 10 } },
        tooltip: {
          callbacks: {
            label: function(item) {
              var ds = item.dataset;
              var raw = ds._rawValues[item.dataIndex];
              return ds.label + ': ' + (raw != null ? raw.toFixed(1) : '—') + (ds._unit ? ' ' + ds._unit : '') + '  (' + item.formattedValue + '% of peak)';
            }
          }
        }
      },
      scales: {
        x: { ticks: { color: '#94a3b8', font: { size: 9 }, maxRotation: 45 }, grid: { color: 'rgba(255,255,255,0.05)' } },
        y: { min: 0, max: 105, ticks: { color: '#94a3b8', font: { size: 9 }, callback: function(v){ return v+'%'; } }, grid: { color: 'rgba(255,255,255,0.05)' }, title: { display: true, text: '% of peak in range', color: '#94a3b8', font: { size: 9 } } }
      }
    }
  });
}

// ── Jump data: VALD sync is the primary source; CSV imports only fill dates VALD doesn't have ──
function valdJumpRows(name, type) {
  var T = (typeof JP !== 'undefined' && JP.data && JP.data.players && JP.data.players[name]) || [];
  var rd = function (x, n) { return x == null || isNaN(x) ? 0 : +(+x).toFixed(n); };
  return T.filter(function (t) { return t.t === type && t.v && t.v.jh >= 1 && t.v.ppbm >= 1 && t.d; }).map(function (t) {
    var p = t.d.split('-'), v = t.v;
    return { date: (+p[1]) + '/' + (+p[2]) + '/' + p[0], jump: rd(v.jh, 1), ppbm: rd(v.ppbm, 1),
      conc: v.cmp != null ? Math.round(v.cmp) : null, stiff: v.stiff != null ? Math.round(v.stiff) : null,
      vto: rd(v.vto, 2), bw: rd(v.bw, 1), p1: rd(v.p1, 1), p2: rd(v.p2, 1), rsiMod: rd(v.rsi, 2),
      pkPow: Math.round(v.pp || 0), cmDepth: rd(v.depth, 1), src: 'vald' };
  });
}
function jumpRows(name, type) {
  type = type || 'CMJ';
  var store = (type === 'ABCMJ' ? importedData.abcmj : importedData.cmj) || {};
  var csv = store[name] || [], vald = valdJumpRows(name, type);
  if (!vald.length) return csv;
  var byDay = {}, seen = {};
  csv.forEach(function (r) { byDay[isoDate(r.date)] = r; });
  var out = vald.map(function (r) {
    var d = isoDate(r.date), c = byDay[d]; seen[d] = 1;
    if (c) {   // older syncs had no conc power / stiffness — borrow them from the CSV for that day
      if (r.conc == null && c.conc) r.conc = c.conc;
      if (r.stiff == null && c.stiff) r.stiff = c.stiff;
      if (!r.bw && c.bw) r.bw = c.bw;
    }
    return r;
  });
  csv.forEach(function (r) { if (!seen[isoDate(r.date)]) out.push(r); });
  return out.sort(function (a, b) { return safeParseDate(a.date) - safeParseDate(b.date); });
}
function rebuildCMJTrends() {
  var r = rebuildCMJTrendsCore.apply(this, arguments);
  Hooks.emit('data:cmjTrends');
  return r;
}
function rebuildCMJTrendsCore() {
  // Rebuild each player's cmjTrends from importedData.cmj + importedData.abcmj
  // so real data is always used, overriding any hardcoded placeholder values
  Object.keys(PLAYERS).forEach(name => {
    const p = PLAYERS[name];
    const trends = [];
    // Standard CMJ
    jumpRows(name, 'CMJ').forEach(r => {
      if (isCMJExcluded(name, r.date)) return; // skip bad test
      try {
        const dt = new Date(r.date);
        if (isNaN(dt)) return;
        const dateStr = dt.toLocaleDateString('en-US', {month:'short', day:'numeric'});
        // Remove existing entry for this date+type
        const existing = trends.findIndex(t => t.rawDate === r.date && t.type === 'CMJ');
        if (!r.jump || !r.ppbm || r.jump < 1 || r.ppbm < 1) return; // skip zero/invalid entries
        const entry = {date:dateStr, rawDate:r.date, jump:r.jump, ppbm:r.ppbm, conc:r.conc, stiff:r.stiff, vto:r.vto||0, p1:r.p1||0, p2:r.p2||0, rsiMod:r.rsiMod||0, pkPow:r.pkPow||0, cmDepth:r.cmDepth||0, type:'CMJ'};
        if (existing >= 0) trends[existing] = entry;
        else trends.push(entry);
      } catch(e) {}
    });
    // ABCMJ
    jumpRows(name, 'ABCMJ').forEach(r => {
      if (isCMJExcluded(name, r.date)) return; // skip bad test
      try {
        const dt = new Date(r.date);
        if (isNaN(dt)) return;
        const dateStr = dt.toLocaleDateString('en-US', {month:'short', day:'numeric'});
        const existing = trends.findIndex(t => t.rawDate === r.date && t.type === 'ABCMJ');
        if (!r.jump || !r.ppbm || r.jump < 1 || r.ppbm < 1) return; // skip zero/invalid entries
        const entry = {date:dateStr, rawDate:r.date, jump:r.jump, ppbm:r.ppbm, conc:r.conc, stiff:r.stiff, vto:r.vto||0, p1:r.p1||0, p2:r.p2||0, rsiMod:r.rsiMod||0, pkPow:r.pkPow||0, cmDepth:r.cmDepth||0, type:'ABCMJ'};
        if (existing >= 0) trends[existing] = entry;
        else trends.push(entry);
      } catch(e) {}
    });
    if (trends.length > 0) {
      trends.sort((a,b) => safeParseDate(a.rawDate) - safeParseDate(b.rawDate));
      p.cmjTrends = trends;
      // Recalculate daysSinceCMJ from the most recent CMJ (not ABCMJ) entry
      const latestCMJ = [...trends].reverse().find(t => t.type === 'CMJ' || !t.type);
      if (latestCMJ && latestCMJ.rawDate) {
        p.daysSinceCMJ = Math.round((new Date() - safeParseDate(latestCMJ.rawDate)) / 86400000);
        // Update latestJump/PPBM from most recent CMJ only
        p.latestJump = latestCMJ.jump;
        p.latestPPBM = latestCMJ.ppbm;
      }
      // Latest ABCMJ (separate from CMJ)
      const abTrends = (p.cmjTrends||[]).filter(t => t.type === 'ABCMJ');
      const latestAB = abTrends.length ? abTrends[abTrends.length - 1] : null;
      if (latestAB) {
        p.latestABJump = latestAB.jump;
        p.latestABPPBM = latestAB.ppbm;
      }
    }
    // Merge CMJ values into recentGames by date (so perf table shows real CMJ data)
    const cmjEntries = jumpRows(name, 'CMJ');
    if (cmjEntries.length && p.recentGames) {
      p.recentGames.forEach(g => {
        const match = cmjEntries.find(c => isoDate(c.date) === isoDate(g.date));
        if (match) { g.jump = match.jump; g.ppbm = match.ppbm; g.vto = match.vto || 0; }
      });
    }
    // Bests — keep CMJ and ABCMJ separate (reset first so old mixed data doesn't persist)
    p.bests.jump   = 0;
    p.bests.ppbm   = 0;
    p.bests.abJump = 0;
    p.bests.abPPBM = 0;
    const cmjOnly  = jumpRows(name, 'CMJ').filter(c => !isCMJExcluded(name, c.date));
    const abcmjOnly = jumpRows(name, 'ABCMJ').filter(c => !isCMJExcluded(name, c.date));
    cmjOnly.forEach(c => {
      if ((c.jump||0) > (p.bests.jump||0)) p.bests.jump = c.jump;
      if ((c.ppbm||0) > (p.bests.ppbm||0)) p.bests.ppbm = c.ppbm;
    });
    abcmjOnly.forEach(c => {
      if ((c.jump||0) > (p.bests.abJump||0)) p.bests.abJump = c.jump;
      if ((c.ppbm||0) > (p.bests.abPPBM||0)) p.bests.abPPBM = c.ppbm;
    });
  });
}

// ── Roster name normalizer (handles minor differences in spacing/punctuation)
function normalizeName(n) {
  return n.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z ]/g,'').replace(/\s+/g,' ');
}

const ROSTER_NAMES = () => Object.keys(PLAYERS);
const PITCHERS_LIST = () => [];
const POSITION_PLAYERS_LIST = () => Object.keys(PLAYERS);

function findRosterMatch(name) {
  if (!name) return null;
  const norm = normalizeName(name);
  // 1. Exact normalized match
  const exact = ROSTER_NAMES().find(r => normalizeName(r) === norm);
  if (exact) return exact;
  // 2. Last name match (e.g. "Hoerner" → "Nico Hoerner")
  const lastName = norm.split(' ').slice(-1)[0];
  if (lastName.length > 3) {
    const byLast = ROSTER_NAMES().find(r => normalizeName(r).split(' ').slice(-1)[0] === lastName);
    if (byLast) return byLast;
  }
  // 3. Partial contains match
  const partial = ROSTER_NAMES().find(r => normalizeName(r).includes(norm) || norm.includes(normalizeName(r)));
  return partial || null;
}

// ── CSV Parser (handles quoted fields, trimmed headers)
function parseCSV(text) {
  // Strip BOM if present
  text = text.replace(/^\uFEFF/, '');
  const lines = text.trim().split('\n').map(l => l.replace(/\r$/, ''));
  if (lines.length < 2) return [];
  const headers = lines[0].split(',').map(h => h.trim().replace(/^\uFEFF/, '').replace(/^"|"$/g,'').replace(/\u00A0/g,' '));
  return lines.slice(1).map(line => {
    if (!line.trim()) return null;
    const vals = [];
    let cur = '', inQ = false;
    for (const ch of line) {
      if (ch === '"') { inQ = !inQ; }
      else if (ch === ',' && !inQ) { vals.push(cur.trim()); cur = ''; }
      else { cur += ch; }
    }
    vals.push(cur.trim());
    const obj = {};
    headers.forEach((h, i) => { obj[h] = vals[i] !== undefined ? vals[i].replace(/^"|"$/g,'').trim() : ''; });
    return obj;
  }).filter(r => r && Object.values(r).some(v => v !== ''));
}

// Get field value — tries exact key then trimmed variants (handles trailing spaces in ForceDecks exports)
function getField(row, ...keys) {
  for (const key of keys) {
    if (row[key] !== undefined && row[key] !== '') return row[key];
    const trimmed = Object.keys(row).find(k => k.trim() === key.trim());
    if (trimmed && row[trimmed] !== undefined && row[trimmed] !== '') return row[trimmed];
  }
  return '';
}

// ── Date helpers ────────────────────────────────────────────────────────────
// All calendar dates are handled in LOCAL time. Game-log dates are stored as
// YYYY-MM-DD (with the year). Older "Mon DD" labels without a year get the
// most recent year that doesn't put them more than a week in the future.
var _MONTHS = {jan:0,feb:1,mar:2,apr:3,may:4,jun:5,jul:6,aug:7,sep:8,sept:8,oct:9,nov:10,dec:11};
function _inferYear(mo, dy) {
  var now = new Date(); now.setHours(0,0,0,0);
  var y = now.getFullYear();
  var cand = new Date(y, mo, dy);
  if (cand.getTime() - now.getTime() > 7 * 86400000) y -= 1;
  return y;
}
function safeParseDate(d) {
  if (d instanceof Date) return new Date(d.getTime());
  const s = String(d == null ? '' : d).trim();
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);                 // 2026-09-27, 2026-09-27T14:00…
  if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})\b/);                  // 9/27/2026
  if (m) return new Date(+m[3], +m[1] - 1, +m[2]);
  m = s.match(/^([A-Za-z]{3,9})\.?\s+(\d{1,2})$/);                  // Sep 27 (no year)
  if (m) {
    const key = m[1].toLowerCase();
    const mo = _MONTHS[key] !== undefined ? _MONTHS[key] : _MONTHS[key.slice(0, 3)];
    if (mo !== undefined) return new Date(_inferYear(mo, +m[2]), mo, +m[2]);
  }
  return new Date(s);
}
// Local calendar date as YYYY-MM-DD. Accepts a Date or any date string the
// dashboard uses. Replaces toISOString().slice(0,10), which is UTC and rolls
// over to tomorrow in the evening in US time zones.
// Escape text before putting it into innerHTML / attributes
function escHtml(v) {
  return String(v == null ? '' : v).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; });
}
// Escape a value for use inside a single-quoted JS string in an inline handler, e.g. onclick="f('${jsq(name)}')"
function jsq(v) {
  return escHtml(String(v == null ? '' : v).replace(/\\/g, '\\\\').replace(/'/g, "\\'"));
}
// Shared small stat helpers (were copy-pasted into several functions)
function p90(arr){ if(!arr || !arr.length) return 0; var s=arr.slice().sort(function(a,b){return a-b;}); return s[Math.floor(s.length*0.9)]; }
function avg(arr){ return arr && arr.length ? arr.reduce(function(s,v){return s+v;},0)/arr.length : 0; }
function isoDate(d) {
  const dt = (d === undefined) ? new Date() : safeParseDate(d);
  if (isNaN(dt.getTime())) return String(d);
  return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0') + '-' + String(dt.getDate()).padStart(2, '0');
}
function localISODate() { return isoDate(new Date()); }

function fmtDate(d) {
  // "Mon DD" label for display. Parses in local time (no UTC off-by-one).
  try {
    const dt = safeParseDate(d);
    if (isNaN(dt.getTime())) return d;
    return dt.toLocaleDateString('en-US', {month:'short', day:'numeric'});
  } catch(e) { return d; }
}

function logImport(msg, type='info') {
  const el = document.getElementById('importLog');
  if (!el) return;
  const colors = {info:'var(--text2)', success:'var(--green)', warn:'var(--yellow)', error:'var(--red)'};
  const time = new Date().toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit'});
  const prev = el.innerHTML === '<div style="color:var(--text3);">No imports yet this session.</div>' ? '' : el.innerHTML;
  el.innerHTML = prev + `<div style="color:${colors[type]};"><span style="color:var(--text3);">[${time}]</span> ${msg}</div>`;
  el.scrollTop = el.scrollHeight;
}

function showStatus(msg, type='success') {
  const el = document.getElementById('importStatusStrip');
  if (!el) return;
  const styles = {
    success: 'background:rgba(34,197,94,0.12);border:1px solid rgba(34,197,94,0.25);color:var(--green);',
    error: 'background:rgba(239,68,68,0.12);border:1px solid rgba(239,68,68,0.25);color:var(--red);',
    warn: 'background:rgba(245,158,11,0.12);border:1px solid rgba(245,158,11,0.25);color:var(--yellow);',
  };
  el.style.cssText = (styles[type] || styles.success) + 'display:block;padding:12px 16px;border-radius:8px;font-size:12px;font-weight:500;margin-bottom:16px;';
  el.textContent = msg;
  setTimeout(() => { el.style.display = 'none'; }, 5000);
}

// ════════════════════════════════
// CMJ UPLOAD
// ════════════════════════════════
let parsedCMJRows = [];

function handleCMJUpload(input) {
  const file = input.files[0];
  if (!file) return;
  document.getElementById('cmjFileName').textContent = file.name;

  const reader = new FileReader();
  reader.onload = e => {
    const rows = parseCSV(e.target.result);
    parsedCMJRows = [];
    const tbody = document.getElementById('cmjPreviewBody');
    tbody.innerHTML = '';

    rows.forEach(row => {
      const name     = getField(row, 'Name') || '';
      const date     = getField(row, 'Date') || '';
      const testType = (getField(row, 'Test Type') || 'CMJ').trim().toUpperCase();
      const jump     = parseFloat(getField(row, 'Jump Height (Imp-Mom) [cm]', 'Jump Height [cm]') || 0);
      const ppbm     = parseFloat(getField(row, 'Peak Power / BM [W/kg]', 'Peak Power/BM [W/kg]') || 0);
      const conc     = parseFloat(getField(row, 'Concentric Mean Power [W]', 'Concentric Mean Power') || 0);
      const stiff    = parseFloat(getField(row, 'CMJ Stiffness [N/m] ', 'CMJ Stiffness [N/m]', 'Stiffness [N/m]') || 0);
      const p1       = parseFloat(getField(row, 'P1 Concentric Impulse [N s] ', 'P1 Concentric Impulse [N s]') || 0);
      const p2       = parseFloat(getField(row, 'P2 Concentric Impulse [N s] ', 'P2 Concentric Impulse [N s]') || 0);
      const rsiMod   = parseFloat(getField(row, 'RSI-modified (Imp-Mom) [m/s] ', 'RSI-modified [m/s]') || 0);
      const pkPow    = parseFloat(getField(row, 'Peak Power [W] ', 'Peak Power [W]') || 0);
      const cmDepth  = parseFloat(getField(row, 'Countermovement Depth [cm] ', 'Countermovement Depth [cm]') || 0);
      const vto      = parseFloat(getField(row, 'Vertical Velocity at Takeoff [m/s] ', 'Vertical Velocity at Takeoff [m/s]', 'Vertical Velocity At Takeoff [m/s]') || 0);
      // Use native lbs column if present, otherwise convert from kg
      const bwLbsRaw = parseFloat(getField(row, 'Bodyweight in Pounds [lbs] ', 'Bodyweight in Pounds [lbs]', 'BW [LBS]', 'BW [lbs]') || 0);
      const bwKgRaw  = parseFloat(getField(row, 'BW [KG]', 'Body Weight [KG]', 'Bodyweight [kg]') || 0);
      let bw = bwLbsRaw > 0 ? bwLbsRaw : bwKgRaw * 2.20462;
      // Sanity guard: catch unit mix-ups (device exports lbs into the kg column, or vice versa)
      // and other junk exports. Pro/minor league playing weight realistically falls 140-320 lbs.
      const BW_MIN = 140, BW_MAX = 320;
      if (bw > 0 && (bw < BW_MIN || bw > BW_MAX)) {
        if (bwKgRaw >= BW_MIN && bwKgRaw <= BW_MAX) {
          bw = bwKgRaw; // the "kg" column was actually already lbs — mislabeled export
        } else if (bwLbsRaw >= BW_MIN && bwLbsRaw <= BW_MAX) {
          bw = bwLbsRaw;
        } else {
          bw = 0; // implausible either way — drop it rather than plot a bad point
        }
      }

      const match = resolveRosterName(name);
      const matchedName = match || name;

      // Tag each row with its test type — CMJ or ABCMJ treated separately
      const isABCMJ = testType.includes('ABCMJ') || testType.includes('AB CMJ');
      parsedCMJRows.push({ name: matchedName, rawName: name, date, jump, ppbm, conc, stiff, vto, bw, p1, p2, rsiMod, pkPow, cmDepth, testType: isABCMJ ? 'ABCMJ' : 'CMJ', matched: !!match });

      const tr = document.createElement('tr');
      const isAB = testType.includes('ABCMJ') || testType.includes('AB CMJ');
      tr.innerHTML = `
        <td>${name}</td>
        <td class="date-col">${date}</td>
        <td><span class="pill ${isAB?'blue':'green'}" style="font-size:9px;">${isAB?'ABCMJ':'CMJ'}</span></td>
        <td style="font-family:'DM Mono',monospace;">${jump.toFixed(1)}</td>
        <td style="font-family:'DM Mono',monospace;">${ppbm.toFixed(1)}</td>
        <td style="font-family:'DM Mono',monospace;">${vto.toFixed(2)}</td>
        <td style="font-family:'DM Mono',monospace;">${conc.toFixed(0)}</td>
        <td style="font-family:'DM Mono',monospace;">${stiff.toFixed(0)}</td>
        <td style="font-family:'DM Mono',monospace;">${bw.toFixed(1)}</td>
        <td style="font-family:'DM Mono',monospace;">${p1?p1.toFixed(1):'—'}</td>
        <td style="font-family:'DM Mono',monospace;">${p2?p2.toFixed(1):'—'}</td>
        <td style="font-family:'DM Mono',monospace;">${rsiMod?rsiMod.toFixed(2):'—'}</td>
        <td><span class="pill ${match?'green':'red'}">${match?'✓ '+match:'NO MATCH'}</span></td>`;
      tbody.appendChild(tr);
    });

    const matched = parsedCMJRows.filter(r=>r.matched).length;
    document.getElementById('cmjPreview').style.display = 'block';
    logImport(`CMJ file parsed: ${rows.length} records, ${matched} roster matches.`, matched>0?'success':'warn');
  };
  reader.readAsText(file);
}

function applyCMJData() {
  let applied = 0;
  parsedCMJRows.filter(r=>r.matched).forEach(r => {
    const isABCMJ = r.testType === 'ABCMJ';
    const store   = isABCMJ ? importedData.abcmj : importedData.cmj;

    if (!store[r.name]) store[r.name] = [];
    store[r.name] = store[r.name].filter(x => x.date !== r.date);
    store[r.name].push({ date:r.date, jump:r.jump, ppbm:r.ppbm, conc:r.conc, stiff:r.stiff, vto:r.vto||0, bw:r.bw, p1:r.p1||0, p2:r.p2||0, rsiMod:r.rsiMod||0, pkPow:r.pkPow||0, cmDepth:r.cmDepth||0 });

    // Update PLAYERS live data — use CMJ (not ABCMJ) for primary latestJump/PPBM
    const p = PLAYERS[r.name];
    if (p) {
      if (!isABCMJ) {
        // Only update latest values from the MOST RECENT CMJ row
        const testDate = safeParseDate(r.date);
        const existingDate = p._latestCMJDate ? safeParseDate(p._latestCMJDate) : new Date(0);
        if (testDate >= existingDate) {
          p._latestCMJDate = r.date;
          p.latestJump = r.jump;   // most recent, not last-processed
          p.latestPPBM = r.ppbm;
          p.daysSinceCMJ = Math.round((new Date() - testDate) / 86400000);
        }
        // Bests update on ALL rows (max across all time)
        if (r.jump > (p.bests.jump || 0)) p.bests.jump = r.jump;
        if (r.ppbm > (p.bests.ppbm || 0)) p.bests.ppbm = r.ppbm;
      }
      // Both CMJ and ABCMJ feed into cmjTrends — tagged with type
      const dateStr = fmtDate(r.date);
      p.cmjTrends = p.cmjTrends || [];
      // Remove existing entry for this date + type
      p.cmjTrends = p.cmjTrends.filter(x => !(x.date === dateStr && x.type === (isABCMJ ? 'ABCMJ' : 'CMJ')));
      p.cmjTrends.push({ date:dateStr, rawDate:r.date, jump:r.jump, ppbm:r.ppbm, conc:r.conc, stiff:r.stiff, vto:r.vto||0, p1:r.p1||0, p2:r.p2||0, rsiMod:r.rsiMod||0, pkPow:r.pkPow||0, cmDepth:r.cmDepth||0, type: isABCMJ ? 'ABCMJ' : 'CMJ' });
      p.cmjTrends.sort((a,b) => new Date(a.rawDate||a.date) - new Date(b.rawDate||b.date));
    }
    applied++;
  });

  // ── Merge CMJ data into recentGames by matching game dates
  Object.keys(PLAYERS).forEach(name => {
    const p   = PLAYERS[name];
    const cmj = importedData.cmj[name] || [];
    if (!cmj.length || !p.recentGames) return;
    // Update each game row with the matching CMJ session on that date
    p.recentGames.forEach(g => {
      const match = cmj.find(c => isoDate(c.date) === isoDate(g.date));
      if (match) { g.jump = match.jump; g.ppbm = match.ppbm; g.vto = match.vto || 0; }
    });
    // Update bests across all imported CMJ + ABCMJ
    const allCMJ = [...cmj, ...(importedData.abcmj[name] || [])];
    allCMJ.forEach(c => {
      if ((c.jump||0) > (p.bests.jump||0)) p.bests.jump = c.jump;
      if ((c.ppbm||0) > (p.bests.ppbm||0)) p.bests.ppbm = c.ppbm;
    });

    // BW is sourced directly from importedData.cmj — no need to write to wellnessLog
  });

  logImport(`CMJ data applied: ${applied} player records updated.`, 'success');
  showStatus(`✅ CMJ data applied for ${applied} player${applied!==1?'s':''}.`);
  rebuildCMJTrends();
  saveCMJ();
  persistImportedData();
  renderDashboard();
  clearCMJPreview();
}

function clearCMJPreview() {
  document.getElementById('cmjPreview').style.display = 'none';
  document.getElementById('cmjPreviewBody').innerHTML = '';
  document.getElementById('cmjFileName').textContent = 'No file selected';
  parsedCMJRows = [];
}

// ════════════════════════════════
// STATCAST UPLOAD
// ════════════════════════════════
let parsedStatcastRows = [];

// ── Batch statcast import — process many daily CSVs sequentially ───────────
// Each file merges into storage the same safe way a single upload does
// (by exact date, so re-importing a day you already have just updates it,
// never duplicates). Built for recovering a long run of daily files at once
// rather than clicking through them one by one.
async function handleStatcastUploadBatch(input) {
  const files = Array.from(input.files || []);
  if (!files.length) return;
  input.value = '';

  const progressEl = document.getElementById('statcastBatchProgress');
  progressEl.style.display = 'block';
  progressEl.style.cssText += 'background:var(--bg3);border-radius:8px;padding:12px 16px;margin-bottom:16px;font-family:\'DM Mono\',monospace;font-size:12px;color:var(--text);';

  function readFileText(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = e => resolve(e.target.result);
      reader.onerror = () => reject(new Error('Could not read ' + file.name));
      reader.readAsText(file);
    });
  }

  let totalRecords = 0;
  let failedFiles = [];
  const allPlayers = new Set();
  const skippedNames = new Set();

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    progressEl.textContent = '⏳ Processing ' + (i+1) + ' / ' + files.length + ': ' + file.name;
    try {
      const text = await readFileText(file);
      const rows = parseCSV(text);
      parsedStatcastRows = [];
      rows.forEach(row => {
        const name = (row['Player'] || '').trim();
        if (!name) return;
        const match = resolveRosterName(name);
        if (!match) { skippedNames.add(name); return; }
        const date = getField(row, 'Game Date').trim();
        if (!date) return;
        const dist    = parseFloat(getField(row, 'Total Distance Covered (ft)')) || 0;
        const midEff  = parseInt(getField(row, 'Mid-Effort Runs'))  || 0;
        const highEff = parseInt(getField(row, 'High-Effort Runs')) || 0;
        const heDist  = parseFloat(getField(row, 'High-Effort Distance Covered (ft)')) || 0;
        const speed   = parseFloat(getField(row, 'Top Speed (ft/s)')) || 0;
        parsedStatcastRows.push({ name: match, rawName: name, date, dist, midEff, highEff, heDist, speed });
        allPlayers.add(match);
      });
      if (parsedStatcastRows.length) {
        applyStatcastData();
        totalRecords += parsedStatcastRows.length;
      }
    } catch(err) {
      console.error('[Batch statcast]', file.name, err);
      failedFiles.push(file.name);
    }
  }

  progressEl.textContent = '✅ Done — ' + files.length + ' file(s) processed, ' + totalRecords + ' record(s) merged across ' + allPlayers.size + ' player(s)'
    + (failedFiles.length ? (' — ⚠️ ' + failedFiles.length + ' file(s) failed: ' + failedFiles.join(', ')) : '')
    + (skippedNames.size ? (' — ⚠️ unmatched names (not on roster or no alias): ' + Array.from(skippedNames).join(', ')) : '');

  // Refresh anything currently on screen that depends on this data
  buildPlayerList();
  renderDashboard();
  if (typeof buildTeamList === 'function') buildTeamList();
  if (typeof showStatus === 'function') showStatus('✅ Batch import complete — ' + totalRecords + ' records merged');
}

function handleStatcastUpload(input) {
  const file = input.files[0];
  if (!file) return;
  document.getElementById('statcastFileName').textContent = '⏳ Reading ' + file.name + '...';
  input.value = '';

  const reader = new FileReader();
  reader.onerror = () => {
    document.getElementById('statcastFileName').textContent = '❌ File read error';
    alert('Error reading file. Please try again.');
  };
  reader.onload = e => {
    try {
      const rows = parseCSV(e.target.result);
      if (rows.length === 0) {
        document.getElementById('statcastFileName').textContent = '❌ Empty file';
        alert('File appears empty or could not be parsed.');
        return;
      }

      parsedStatcastRows = [];
      const skipped = [];

      rows.forEach(row => {
        const name = (row['Player'] || '').trim();
        if (!name) return;
        const match = resolveRosterName(name);
        if (!match) { skipped.push(name); return; }
        const date   = getField(row, 'Game Date').trim();
        if (!date) return;
        const dist    = parseFloat(getField(row, 'Total Distance Covered (ft)')) || 0;
        const midEff  = parseInt(getField(row, 'Mid-Effort Runs'))  || 0;
        const highEff = parseInt(getField(row, 'High-Effort Runs')) || 0;
        const heDist  = parseFloat(getField(row, 'High-Effort Distance Covered (ft)')) || 0;
        const speed   = parseFloat(getField(row, 'Top Speed (ft/s)')) || 0;
        parsedStatcastRows.push({ name: match, rawName: name, date, dist, midEff, highEff, heDist, speed });
      });

      if (parsedStatcastRows.length === 0) {
        document.getElementById('statcastFileName').textContent = '❌ No roster players found';
        alert('No roster players found. File had ' + rows.length + ' rows. Columns: ' + Object.keys(rows[0]).join(', '));
        return;
      }

      // Show preview
      const tbody = document.getElementById('statcastPreviewBody');
      tbody.innerHTML = '';
      const uniquePlayers = [...new Set(parsedStatcastRows.map(r => r.name))];
      document.getElementById('statcastSummary').textContent =
        `${parsedStatcastRows.length} records · ${uniquePlayers.length} players · ${skipped.length} non-roster skipped`;
      parsedStatcastRows.slice(0, 50).forEach(r => {
        const tr = document.createElement('tr');
        tr.innerHTML = `<td>${r.name}</td><td>${r.date}</td>
          <td style="font-family:'DM Mono',monospace;">${r.dist.toLocaleString()}</td>
          <td style="font-family:'DM Mono',monospace;">${r.midEff}</td>
          <td style="font-family:'DM Mono',monospace;">${r.highEff}</td>
          <td style="font-family:'DM Mono',monospace;">${r.heDist.toLocaleString()}</td>
          <td style="font-family:'DM Mono',monospace;">${r.speed.toFixed(2)}</td>`;
        tbody.appendChild(tr);
      });
      document.getElementById('statcastPreview').style.display = 'block';
      document.getElementById('statcastFileName').textContent = '⏳ Applying ' + parsedStatcastRows.length + ' records...';

      // Apply on next frame so preview renders first
      requestAnimationFrame(() => {
        try {
          applyStatcastData();
        } catch(applyErr) {
          document.getElementById('statcastFileName').textContent = '❌ Apply error';
          alert('Error applying data: ' + applyErr.message);
          console.error('[Statcast] applyStatcastData error:', applyErr);
        }
      });

    } catch(parseErr) {
      document.getElementById('statcastFileName').textContent = '❌ Parse error';
      alert('Error parsing file: ' + parseErr.message);
      console.error('[Statcast] parse error:', parseErr);
    }
  };
  reader.readAsText(file);
}

function applyStatcastData() {
  try {
  // Group by player, sort by date, compute recent games
  const byPlayer = {};
  parsedStatcastRows.forEach(r => {
    if (!byPlayer[r.name]) byPlayer[r.name] = [];
    byPlayer[r.name].push(r);
  });

  let applied = 0;
  Object.entries(byPlayer).forEach(([name, rows]) => {
    const p = PLAYERS[name];
    if (!p) return;

    // Sort oldest → newest
    rows.sort((a,b) => safeParseDate(a.date) - safeParseDate(b.date));

    // ── MERGE into existing stored statcast data (don't replace — add/update by date)
    if (!importedData.statcast[name]) importedData.statcast[name] = [];
    rows.forEach(newRow => {
      const existing = importedData.statcast[name].findIndex(r => r.date === newRow.date);
      if (existing >= 0) {
        importedData.statcast[name][existing] = newRow; // update existing date
      } else {
        importedData.statcast[name].push(newRow);       // add new date
      }
    });
    // Re-sort merged data
    importedData.statcast[name].sort((a,b) => safeParseDate(a.date) - safeParseDate(b.date));
    const allRows = importedData.statcast[name];

    // ── MERGE into recentGames (don't replace — update existing dates, add new ones)
    if (!p.recentGames) p.recentGames = [];
    allRows.forEach(r => {
      const dateStr = isoDate(r.date);
      const hitting  = (importedData.hitting[name] || []).find(h => isoDate(h.date) === dateStr) || {};
      const existingGame = p.recentGames.find(g => g.date === dateStr);
      const gameData = {
        date:     dateStr,
        speed:    r.speed,
        he:       r.heDist,
        dist:     r.dist,
        midEff:   r.midEff,
        highEff:  r.highEff,
        bat:      hitting.bat    || existingGame?.bat    || 0,
        exit:     hitting.exit   || existingGame?.exit   || 0,
        throwV:   hitting.throwV || existingGame?.throwV || 0,
        jump:     (() => { const c = jumpRows(name,'CMJ').find(c=>isoDate(c.date)===dateStr); return c ? c.jump : (existingGame?.jump || p.latestJump || 0); })(),
        ppbm:     (() => { const c = jumpRows(name,'CMJ').find(c=>isoDate(c.date)===dateStr); return c ? c.ppbm : (existingGame?.ppbm || p.latestPPBM || 0); })(),
        readiness:existingGame?.readiness || p.readiness || 1.0,
        acwr:     existingGame?.acwr  || p.acwr           || 1.0,
        status:   existingGame?.status|| p.status         || 'YELLOW',
      };
      if (existingGame) {
        Object.assign(existingGame, gameData); // update in place
      } else {
        p.recentGames.push(gameData);          // add new date
      }
    });
    // Re-sort chronologically
    p.recentGames.sort((a,b) => safeParseDate(a.date) - safeParseDate(b.date));
    // Use p.recentGames (just updated above) rather than the statcast-only
    // store — recentGames reflects whichever daily import path was actually
    // used and stays current even when statcast-specific imports lag or
    // aren't used every day, whereas allRows only ever reflects this one
    // narrower source and can silently be stale.
    const rows_for_acwr = p.recentGames
      .filter(g => g.date)
      .map(g => ({ date: g.date, heDist: g.he||0, dist: g.dist||0, speed: g.speed||0 }))
      .sort((a,b) => safeParseDate(a.date) - safeParseDate(b.date));

    // Update latest values
    const last = rows_for_acwr[rows_for_acwr.length - 1];
    // Track when data was last received
    p.lastDataDate = last.date;
    p.dataAgeDays  = Math.round((new Date() - safeParseDate(last.date)) / 86400000);
    // Use most recent row that actually has a speed value
    const lastWithSpeed = [...rows_for_acwr].reverse().find(r => r.speed > 0);
    p.latestSpeed = lastWithSpeed ? lastWithSpeed.speed : (p.latestSpeed || 0);
    p.latestHE    = last.heDist;
    p.latestDist  = last.dist;
    // Update bests across ALL historical data
    rows_for_acwr.forEach(r => { if (r.speed > (p.bests.speed||0)) p.bests.speed = r.speed; });

    // Update hitting bests from all merged statcast+hitting data
    p.recentGames.forEach(g => {
      if (g.bat    && g.bat    > (p.bests.bat    || 0)) p.bests.bat    = g.bat;
      if (g.exit   && g.exit   > (p.bests.exit   || 0)) p.bests.exit   = g.exit;
      if (g.throwV && g.throwV > (p.bests.throwV || 0)) p.bests.throwV = g.throwV;
    });

    // Compute ACWR from imported data (7-day acute / 28-day chronic)
    if (rows_for_acwr.length >= 2) {
      // Always compute relative to TODAY — accounts for off days since last game
      const today = new Date(); today.setHours(0,0,0,0);
      // Use last game date as reference — matches performance table calculation
      const lastGameDate = safeParseDate(last.date);
      const refDay = new Date(lastGameDate); refDay.setHours(0,0,0,0);
      const cutoff7  = new Date(refDay); cutoff7.setDate(cutoff7.getDate()-7);
      const cutoff28 = new Date(refDay); cutoff28.setDate(cutoff28.getDate()-28);
      const inW7  = r => safeParseDate(r.date) > cutoff7  && safeParseDate(r.date) <= refDay;
      const inW28 = r => safeParseDate(r.date) > cutoff28 && safeParseDate(r.date) <= refDay;
      const firstDate  = safeParseDate(rows_for_acwr[0].date);
      const daysOfData = Math.max(1, Math.round((refDay-firstDate)/86400000)+1);
      const chrDays    = Math.min(28, daysOfData);
      const actDays    = Math.min(7,  daysOfData);
      const acute   = rows_for_acwr.filter(inW7).reduce((s,r)=>s+r.heDist,0);
      const chronic = rows_for_acwr.filter(inW28).reduce((s,r)=>s+r.heDist,0);
      const chronicAvg = chrDays>0 ? (chronic/chrDays)*actDays : 0;
      p.heAcwr = chronicAvg > 0 ? parseFloat((acute/chronicAvg).toFixed(3)) : 1.0;
      const acuteT    = rows_for_acwr.filter(inW7).reduce((s,r)=>s+r.dist,0);
      const chronicT  = rows_for_acwr.filter(inW28).reduce((s,r)=>s+r.dist,0);
      const chronicTAvg = chrDays>0 ? (chronicT/chrDays)*actDays : 0;
      p.tdAcwr = chronicTAvg > 0 ? parseFloat((acuteT/chronicTAvg).toFixed(3)) : 1.0;
      p.acwr   = acwrWorst(p.heAcwr, p.tdAcwr); // flag value = whichever stream is further from 1.0

      // Update ACWR history — O(n) single pass (pre-cache dates to avoid repeated safeParseDate)
      const historyRows = rows_for_acwr.slice(-30); // last 30 games for chart
      const _parsedDates = rows_for_acwr.map(r => safeParseDate(r.date).getTime());
      p.acwrHistory = historyRows.map((r, _hi) => {
        const rTime = safeParseDate(r.date).getTime();
        // Use calcACWR (EWMA) for each history point
        const _ewma = calcACWR(rows_for_acwr, new Date(rTime));
        const heAcwr = _ewma.heAcwr;
        const tdAcwr = _ewma.tdAcwr;
        return {
          date: fmtDate(r.date),
          he:   heAcwr,
          td:   tdAcwr,
          comb: _ewma.acwr
        };
      });

      // Keep p.status in sync with the canonical ACWR+strain status for any
      // legacy code that still reads it directly (e.g. PDF export).
      p.status = getAthleteStatus(name).status;
    }

    applied++;
  });

  const allDates = parsedStatcastRows.map(r=>r.date).sort((a,b)=>new Date(a)-new Date(b));
  const dateRange = allDates.length ? `${allDates[0]} → ${allDates[allDates.length-1]}` : '';
  logImport(`Statcast applied: ${applied} players, ${parsedStatcastRows.length} game records (${dateRange}). ACWR recalculated.`, 'success');
  showStatus(`✅ Statcast applied — ${applied} player${applied!==1?'s':''}, ${parsedStatcastRows.length} game record${parsedStatcastRows.length!==1?'s':''}.`);
  document.getElementById('statcastFileName').textContent = `✅ ${parsedStatcastRows.length} records applied (${dateRange})`;
  saveStatcast();
  persistImportedData();
  if (typeof syncToSupabase === 'function') setTimeout(syncToSupabase, 1000);
  requestAnimationFrame(() => {
    renderDashboard();
    buildPlayerList();
    clearStatcastPreview();
  });
  } catch(err) {
    document.getElementById('statcastFileName').textContent = '❌ Error: ' + err.message;
    alert('Statcast apply failed: ' + err.message + '\n\nCheck console for details.');
    console.error('[Statcast] applyStatcastData error:', err);
  }
}

function clearStatcastPreview() {
  document.getElementById('statcastPreview').style.display = 'none';
  document.getElementById('statcastPreviewBody').innerHTML = '';
  parsedStatcastRows = [];
  // Don't reset filename — leave it showing what was last uploaded as confirmation
}

// ════════════════════════════════
// MANUAL ENTRY — HITTING
// ════════════════════════════════
const posPlayers = () => POSITION_PLAYERS_LIST();

function addHittingRow(data={}) {
  const container = document.getElementById('manualHittingRows');
  const id = Date.now();
  const playerOpts = posPlayers().map(n=>`<option value="${n}" ${data.player===n?'selected':''}>${n}</option>`).join('');
  const div = document.createElement('div');
  div.id = 'hrow-'+id;
  div.style.cssText = 'display:grid;grid-template-columns:180px 130px 1fr 1fr 1fr 80px;gap:10px;align-items:center;margin-bottom:8px;';
  div.innerHTML = `
    <select class="control-select" style="font-size:12px;padding:7px 10px;">${playerOpts}</select>
    <input class="control-input" type="date" value="${data.date||localISODate()}" style="font-size:12px;padding:7px 10px;">
    <input class="control-input" type="number" placeholder="e.g. 72.5" step="0.1" value="${data.bat||''}" style="font-size:12px;padding:7px 10px;">
    <input class="control-input" type="number" placeholder="e.g. 103.4" step="0.1" value="${data.exit||''}" style="font-size:12px;padding:7px 10px;">
    <input class="control-input" type="number" placeholder="e.g. 82.1" step="0.1" value="${data.throwV||''}" style="font-size:12px;padding:7px 10px;">
    <button onclick="document.getElementById('hrow-${id}').remove()" style="background:rgba(239,68,68,0.1);border:none;border-radius:6px;padding:7px 10px;color:var(--red);cursor:pointer;font-size:12px;">✕</button>`;
  container.appendChild(div);
}

function applyHittingData() {
  const rows = document.querySelectorAll('#manualHittingRows > div');
  let applied = 0, errors = 0;
  rows.forEach(row => {
    const inputs = row.querySelectorAll('select, input');
    const player = inputs[0].value;
    const date   = inputs[1].value;
    const bat    = parseFloat(inputs[2].value);
    const exit   = parseFloat(inputs[3].value);
    const throwV = parseFloat(inputs[4].value);

    if (!player || !date) return;
    const p = PLAYERS[player];
    if (!p) { errors++; return; }

    const dateStr = isoDate(date);

    // Store in importedData
    if (!importedData.hitting[player]) importedData.hitting[player] = [];
    importedData.hitting[player] = importedData.hitting[player].filter(h=>isoDate(h.date)!==dateStr);
    importedData.hitting[player].push({ date, bat, exit, throwV });

    // Update latest values
    if (!isNaN(bat))    { p.latestBat   = bat;    if (bat    > (p.bests.bat||0))    p.bests.bat    = bat; }
    if (!isNaN(exit))   { p.latestExit  = exit;   if (exit   > (p.bests.exit||0))   p.bests.exit   = exit; }
    if (!isNaN(throwV)) { p.latestThrow = throwV; if (throwV > (p.bests.throwV||0)) p.bests.throwV = throwV; }

    // Merge into recentGames if the date exists
    const existing = p.recentGames.find(g => g.date === dateStr);
    if (existing) {
      if (!isNaN(bat))    existing.bat    = bat;
      if (!isNaN(exit))   existing.exit   = exit;
      if (!isNaN(throwV)) existing.throwV = throwV;
    } else {
      p.recentGames.push({ date:dateStr, bat:bat||0, exit:exit||0, throwV:throwV||0,
        speed:p.latestSpeed||0, he:0, dist:0, readiness:p.readiness, acwr:p.acwr, status:p.status, jump:p.latestJump||0, ppbm:p.latestPPBM||0 });
      p.recentGames.sort((a,b)=>safeParseDate(a.date)-safeParseDate(b.date));
    }
    applied++;
  });

  const msg = document.getElementById('hittingApplyMsg');
  msg.textContent = applied > 0 ? `✓ Applied ${applied} hitting record${applied!==1?'s':''}${errors?' ('+errors+' skipped)':''}` : '⚠ No valid rows to apply';
  setTimeout(()=>{ msg.textContent=''; }, 4000);
  logImport(`Hitting data applied: ${applied} records.`, applied>0?'success':'warn');
  showStatus(`✅ Hitting data applied for ${applied} record${applied!==1?'s':''}.`);
  persistImportedData();
  renderDashboard();
}

// ════════════════════════════════
// MANUAL ENTRY — PITCHERS
// ════════════════════════════════
function addPitcherRow(data={}) {
  const container = document.getElementById('manualPitcherRows');
  if (!container) return; // pitcher section removed
  const id = Date.now();
  const pitcherOpts = PITCHERS_LIST().map(n=>`<option value="${n}" ${data.pitcher===n?'selected':''}>${n}</option>`).join('');
  const div = document.createElement('div');
  div.id = 'prow-'+id;
  div.style.cssText = 'display:grid;grid-template-columns:160px 120px 100px 100px 100px 130px 80px;gap:10px;align-items:center;margin-bottom:8px;';
  div.innerHTML = `
    <select class="control-select" style="font-size:12px;padding:7px 10px;">${pitcherOpts}</select>
    <input class="control-input" type="date" value="${data.date||localISODate()}" style="font-size:12px;padding:7px 10px;">
    <input class="control-input" type="number" placeholder="Avg mph" step="0.1" value="${data.avgVelo||''}" style="font-size:12px;padding:7px 10px;">
    <input class="control-input" type="number" placeholder="Max mph" step="0.1" value="${data.maxVelo||''}" style="font-size:12px;padding:7px 10px;">
    <input class="control-input" type="number" placeholder="Count" step="1" value="${data.pitchCount||''}" style="font-size:12px;padding:7px 10px;">
    <select class="control-select" style="font-size:12px;padding:7px 10px;">
      <option value="start" ${data.type==='start'?'selected':''}>Start</option>
      <option value="bullpen" ${data.type==='bullpen'?'selected':''}>Bullpen</option>
      <option value="live_bp" ${data.type==='live_bp'?'selected':''}>Live BP</option>
      <option value="flat_ground" ${data.type==='flat_ground'?'selected':''}>Flat Ground</option>
      <option value="rehab" ${data.type==='rehab'?'selected':''}>Rehab</option>
    </select>
    <button onclick="document.getElementById('prow-${id}').remove()" style="background:rgba(239,68,68,0.1);border:none;border-radius:6px;padding:7px 10px;color:var(--red);cursor:pointer;font-size:12px;">✕</button>`;
  container.appendChild(div);
}

function applyPitcherData() { /* pitcher section removed */ }
function clearAllImportedData() {
  if (!confirm('Reset all imported data? This clears CMJ, statcast, hitting, and wellness data and reloads the page. 1RM, coach notes, and the exercise library are preserved.')) return;
  importedData = { cmj:{}, abcmj:{}, statcast:{}, hitting:{} };
  localStorage.removeItem(IMPORTED_DATA_KEY);
  localStorage.removeItem(PLAYERS_STATE_KEY);
  localStorage.removeItem(WELLNESS_KEY);
  location.reload();
}


