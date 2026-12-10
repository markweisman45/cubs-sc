// js/app/05-nav-init-dashboard.js — part 5 of 21 of the dashboard core, split out of index.html
// Load order matters: index.html loads js/app/01 … 21 in order, where the inline script used to be.
// ══════════════════════════════════════════════
// NAVIGATION — kept at top so always loads
// ══════════════════════════════════════════════
var currentDashTab = "review";   // Year in Review is the player landing tab

var LANDING_CARDS = [
  { page:'dashboard', icon:'📊', title:'Dashboard', desc:'Athlete performance, strain, ACWR, and status at a glance', color:'#1E4FCC' },
  { page:'program',   icon:'💪', title:'Program Builder', desc:'Build, edit, and AI-generate training programs', color:'#7c3aed' },
  { page:'programs',  icon:'📁', title:'My Programs', desc:'Saved programs, drafts, and templates', color:'#22c55e' },
  { page:'calendar',  icon:'📆', title:'Calendar', desc:'Scheduled sessions across the roster', color:'#f59e0b' },
  { page:'jumps',     icon:'🦘', title:'Jumps', desc:'CMJ and ABCMJ from VALD — profile, session trends and MLB position norms in one place', color:'#f97316' },
  { page:'value',     icon:'📈', title:'Value Added', desc:'Tools, defense, baserunning and WAR from Savant & FanGraphs vs age curve and league average', color:'#0E3386' },
  { page:'inbox',     icon:'📥', title:'Inbox', desc:'Pain reports, missed sessions, strength changes and athlete notes', color:'#6366f1' },
  { page:'brief',     icon:'📋', title:'Daily Brief', desc:"Today's readiness and status across every athlete", color:'#06b6d4' },
  { page:'team',      icon:'👥', title:'Team Summary', desc:'Full-roster view of load and status', color:'#ec4899' },
  { page:'import',    icon:'📥', title:'Data Import', desc:'ForceDecks, Statcast, HE Runs, and manual entry', color:'#ef4444' },
];

function renderLandingGrid() {
  var el = document.getElementById('landing-grid');
  if (!el) return;
  el.innerHTML = LANDING_CARDS.map(function(c) {
    return '<div onclick="enterApp(\''+c.page+'\')" style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.08);border-radius:14px;padding:22px 20px;cursor:pointer;transition:all .15s;" '
      + 'onmouseover="this.style.background=\'rgba(255,255,255,0.06)\';this.style.borderColor=\''+c.color+'66\';this.style.transform=\'translateY(-2px)\';" '
      + 'onmouseout="this.style.background=\'rgba(255,255,255,0.03)\';this.style.borderColor=\'rgba(255,255,255,0.08)\';this.style.transform=\'none\';">'
      + '<div style="width:44px;height:44px;border-radius:10px;background:'+c.color+'22;display:flex;align-items:center;justify-content:center;font-size:22px;margin-bottom:14px;">'+c.icon+'</div>'
      + '<div style="font-size:15px;font-weight:700;color:#fff;margin-bottom:5px;">'+c.title+'</div>'
      + '<div style="font-size:11.5px;color:#8892AA;line-height:1.5;">'+c.desc+'</div>'
      + '</div>';
  }).join('');
}

function showLandingScreen() {
  document.getElementById('landing-screen').style.display = 'flex';
  document.getElementById('app-root').style.display = 'none';
}

function enterApp(page) {
  document.getElementById('landing-screen').style.display = 'none';
  document.getElementById('app-root').style.display = '';
  // Reuse switchTab entirely rather than duplicate its logic — it needs the
  // real button element (for active-state styling), so find the sidebar's
  // own button for this page instead of reimplementing the switch.
  var dashSub = (page === 'jumps' || page === 'value') ? page : null;   // these are Dashboard tabs now
  if (dashSub) page = 'dashboard';
  var realBtn = document.querySelector('.nav-btn[onclick*="\'' + page + '\'"]');
  if (realBtn) switchTab(page, realBtn);
  if (dashSub) { var tb = document.querySelector('#dashTabs .tab-btn[onclick*="\'' + dashSub + '\'"]'); if (tb) switchDashTab(dashSub, tb); }
}

renderLandingGrid();

function switchTab(page, btn) {
  var r = switchTabCore(page, btn);
  Hooks.emit('nav:tab', page);
  return r;
}
function switchTabCore(page, btn) {
  currentPage = page;
  document.querySelectorAll('.nav-btn').forEach(b=>b.classList.remove('active'));
  btn.classList.add('active');
  ['dashboard','program','programs','calendar','brief','team','import','inbox'].forEach(p => {
    const el = document.getElementById('page-'+p);
    if (!el) return;
    el.classList.toggle('page',   p !== page);
    el.classList.toggle('active', p === page);
  });
  document.getElementById('dashTabs').style.display = page === 'dashboard' ? 'flex' : 'none';
  // Only show the athlete's name/meta banner on the Dashboard — it was
  // showing on every tab (Team Summary, Calendar, Daily Brief, etc.) even
  // though those pages aren't about one specific athlete.
  var topbarPlayerEl = document.getElementById('topbarPlayer');
  var topbarMetaEl   = document.getElementById('topbarMeta');
  if (topbarPlayerEl) topbarPlayerEl.style.display = page === 'dashboard' ? '' : 'none';
  if (topbarMetaEl)   topbarMetaEl.style.display   = page === 'dashboard' ? '' : 'none';
  if (page === 'brief') { renderBrief(); }
  if (page === 'inbox' && typeof renderInbox === 'function') { renderInbox(); loadProgramRows().then(renderInbox); }
  if (page === 'program') { if (typeof pbInit==='function') pbInit(); if (typeof pbCheckAutoSaveRestore==='function') pbCheckAutoSaveRestore(); }
  if (page === 'programs') renderProgramLibrary();
  if (page === 'calendar') { renderCalendar(); populateScheduleWorkoutProgramPicker(); }
  if (page === 'dashboard') renderDashboard();
}

// Picking an athlete in the roster updates Jump Profile / Value Added when that tab is open
(function () {
  var hook = function () {
    if (typeof selectPlayer !== 'function' || selectPlayer.__jpva) return;
    var _sp = selectPlayer;
    selectPlayer = function (name) {
      var x = _sp.apply(this, arguments);
      try {
        if (currentDashTab === 'jumps' && typeof JP !== 'undefined') { JP.sel = name; renderJumpProfile(); }
        if (currentDashTab === 'value' && typeof VA !== 'undefined') { VA.sel = (typeof vaRoster !== 'function' || vaRoster().indexOf(name) >= 0) ? name : null; renderValueAdded(); }
      } catch (e) { console.error(e); }
      return x;
    };
    selectPlayer.__jpva = 1;
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hook); else setTimeout(hook, 0);
})();

function switchDashTab(tab, btn) {
  currentDashTab = tab;
  document.querySelectorAll('#dashTabs .tab-btn').forEach(b=>b.classList.remove('active'));
  btn.classList.add('active');
  ['review','overview','performance','cmj','wellness','workload','heruns','maxstrength','programs','jumps','value'].forEach(t => {
    const el = document.getElementById('dash-'+t);
    if(el) { el.classList.remove('active'); el.classList.add('page'); el.style.display = 'none'; }
  });
  const active = document.getElementById('dash-'+tab);
  if(active) { active.classList.add('active'); active.classList.remove('page'); active.style.display = 'block'; }
  try {
    if (tab === 'heruns') {
      if (typeof renderHERuns === 'function') renderHERuns();
    } else if (tab === 'jumps') {
      // Open on the athlete selected in the roster; "← All athletes" goes to the team view
      if (typeof JP !== 'undefined') { JP.sel = currentPlayer || null; JP._chartsFor = null; if (typeof renderJumpProfile === 'function') renderJumpProfile(); }
    } else if (tab === 'value') {
      if (typeof VA !== 'undefined') { VA.sel = (currentPlayer && (typeof vaRoster !== 'function' || vaRoster().indexOf(currentPlayer) >= 0)) ? currentPlayer : null; if (typeof renderValueAdded === 'function') renderValueAdded(); }
    } else if (tab === 'maxstrength') {
      loadORM(); renderORMDashboard();
    } else if (tab === 'programs') {
      renderAthletePrograms();
    } else if (tab === 'review') {
      renderYearInReview();
    } else if (tab === 'overview' || tab === 'performance') {
      renderPerfTable(PLAYERS[currentPlayer]);
      renderVeloLeaderboard();
      setTimeout(() => renderAllCharts(PLAYERS[currentPlayer]), 50);
    } else if (tab === 'wellness') {
      renderCoachNotes(PLAYERS[currentPlayer]);
        setTimeout(() => renderAllCharts(PLAYERS[currentPlayer]), 50);
    } else {
      setTimeout(() => renderAllCharts(PLAYERS[currentPlayer]), 50);
    }
  } catch (err) {
    // A rendering error in this tab's content should never block switching
    // to a different tab afterward — log it and move on.
    console.error('switchDashTab render error for tab "'+tab+'":', err);
  }
}


// ══════════════════════════════════════════════
const PLAYERS = {
  "Nico Hoerner": {
    pos: "2B", number: "2",
    readiness: 1.000082, status: "YELLOW",
    daysSinceCMJ: 4, acwr: 1.064455,
    heAcwr: 1.020055, tdAcwr: 1.131055,
    latestJump: 53.0, latestPPBM: 66.6, latestSpeed: 29.69,
    latestBat: 71.0, latestExit: 98.4, latestThrow: 72.0,
    latestHE: 466, latestDist: 1566,
    bests: {
      jump: 58.3, ppbm: 72.5, speed: 29.3, bat: 76.5, exit: 108.4, throwV: 83.6
    },
    recentGames: [],
        cmjTrends: [],
    acwrHistory: [],
        wellness: []
  },
  "Dansby Swanson": {
    pos: "SS", number: "7",
    readiness: 1.052, status: "GREEN",
    daysSinceCMJ: 2, acwr: 1.032,
    heAcwr: 1.01, tdAcwr: 1.05,
    latestJump: 56.2, latestPPBM: 71.1, latestSpeed: 30.1,
    latestBat: 73.4, latestExit: 102.1, latestThrow: 86.2,
    latestHE: 512, latestDist: 1820,
    bests: { jump: 60.1, ppbm: 75.0, speed: 31.5, bat: 79.0, exit: 112.0, throwV: 92.0 },
    recentGames: [],
        cmjTrends: [],
    acwrHistory: [],
        wellness: []
  },
  "Ian Happ": {
    pos: "LF", number: "8",
    readiness: 1.018, status: "YELLOW",
    daysSinceCMJ: 3, acwr: 0.98,
    heAcwr: 0.95, tdAcwr: 1.01,
    latestJump: 54.5, latestPPBM: 68.3, latestSpeed: 28.9,
    latestBat: 70.2, latestExit: 99.8, latestThrow: 79.1,
    latestHE: 380, latestDist: 1450,
    bests: { jump: 57.8, ppbm: 71.5, speed: 30.4, bat: 76.0, exit: 107.0, throwV: 85.5 },
    recentGames: [],
        cmjTrends: [],
    acwrHistory: [],
        wellness: []
  },

  // ── PETE CROW-ARMSTRONG ──
  "Pete Crow-Armstrong": {
    pos:"CF", number:"4",
    readiness:1.058, status:"GREEN",
    daysSinceCMJ:1, acwr:1.04, heAcwr:1.01, tdAcwr:1.07,
    latestJump:60.2, latestPPBM:76.1, latestSpeed:31.9,
    latestBat:73.5, latestExit:101.2, latestThrow:91.4,
    latestHE:580, latestDist:2050,
    bests:{jump:63.8,ppbm:79.4,speed:31.9,bat:78.0,exit:108.0,throwV:96.0},
    recentGames:[
      {date:"Apr 8", jump:60.2,ppbm:76.1,speed:31.9,he:580,bat:73.5,exit:101.2,throwV:91.4,readiness:1.058,acwr:1.04,status:"GREEN"},
      {date:"Apr 10",jump:60.5,ppbm:76.4,speed:31.8,he:510,bat:74.0,exit:103.5,throwV:90.1,readiness:1.062,acwr:1.03,status:"GREEN"},
      {date:"Apr 11",jump:60.1,ppbm:75.9,speed:32.3,he:620,bat:72.8,exit:99.7,throwV:92.0,readiness:1.055,acwr:1.05,status:"GREEN"},
      {date:"Apr 12",jump:60.2,ppbm:76.1,speed:31.9,he:580,bat:73.5,exit:101.2,throwV:91.4,readiness:1.058,acwr:1.04,status:"GREEN"},
    ],
    cmjTrends: [],
    acwrHistory: [],
    wellness: []
  },

  // ── MATT SHAW ──
  "Matt Shaw": {
    pos:"3B", number:"6",
    readiness:0.994, status:"YELLOW",
    daysSinceCMJ:3, acwr:1.09, heAcwr:1.12, tdAcwr:1.06,
    latestJump:55.8, latestPPBM:69.4, latestSpeed:28.1,
    latestBat:68.2, latestExit:97.8, latestThrow:79.5,
    latestHE:310, latestDist:1320,
    bests:{jump:58.9,ppbm:73.0,speed:30.2,bat:73.5,exit:104.5,throwV:84.0},
    recentGames:[
      {date:"Apr 8", jump:55.8,ppbm:69.4,speed:28.1,he:310,bat:68.2,exit:97.8,throwV:79.5,readiness:0.994,acwr:1.09,status:"YELLOW"},
      {date:"Apr 10",jump:55.5,ppbm:68.9,speed:27.8,he:280,bat:67.5,exit:96.1,throwV:78.0,readiness:0.991,acwr:1.10,status:"YELLOW"},
      {date:"Apr 11",jump:56.0,ppbm:69.8,speed:28.4,he:350,bat:69.0,exit:99.2,throwV:80.1,readiness:0.997,acwr:1.08,status:"YELLOW"},
      {date:"Apr 12",jump:55.8,ppbm:69.4,speed:28.1,he:310,bat:68.2,exit:97.8,throwV:79.5,readiness:0.994,acwr:1.09,status:"YELLOW"},
    ],
    cmjTrends: [],
    acwrHistory: [],
    wellness: []
  },

  // ── CARSON KELLY ──
  "Carson Kelly": {
    pos:"C", number:"15",
    readiness:1.022, status:"YELLOW",
    daysSinceCMJ:5, acwr:0.97, heAcwr:0.94, tdAcwr:1.00,
    latestJump:50.1, latestPPBM:63.8, latestSpeed:24.2,
    latestBat:65.5, latestExit:96.4, latestThrow:75.8,
    latestHE:180, latestDist:820,
    bests:{jump:53.5,ppbm:67.2,speed:26.5,bat:70.0,exit:103.0,throwV:82.0},
    recentGames:[
      {date:"Apr 8", jump:50.1,ppbm:63.8,speed:24.2,he:180,bat:65.5,exit:96.4,throwV:75.8,readiness:1.022,acwr:0.97,status:"YELLOW"},
      {date:"Apr 10",jump:49.8,ppbm:63.2,speed:23.9,he:150,bat:64.8,exit:94.5,throwV:74.5,readiness:1.018,acwr:0.96,status:"YELLOW"},
      {date:"Apr 11",jump:50.3,ppbm:64.1,speed:24.5,he:210,bat:66.0,exit:97.8,throwV:76.2,readiness:1.025,acwr:0.97,status:"YELLOW"},
      {date:"Apr 12",jump:50.1,ppbm:63.8,speed:24.2,he:180,bat:65.5,exit:96.4,throwV:75.8,readiness:1.022,acwr:0.97,status:"YELLOW"},
    ],
    cmjTrends: [],
    acwrHistory: [],
    wellness: []
  },

  // ── MIGUEL AMAYA ──
  "Miguel Amaya": {
    pos:"C", number:"9",
    readiness:0.968, status:"YELLOW",
    daysSinceCMJ:6, acwr:1.18, heAcwr:1.22, tdAcwr:1.14,
    latestJump:51.4, latestPPBM:65.2, latestSpeed:25.0,
    latestBat:66.0, latestExit:97.5, latestThrow:77.2,
    latestHE:220, latestDist:910,
    bests:{jump:55.0,ppbm:68.8,speed:27.0,bat:71.5,exit:104.5,throwV:83.5},
    recentGames:[
      {date:"Apr 8", jump:51.4,ppbm:65.2,speed:25.0,he:220,bat:66.0,exit:97.5,throwV:77.2,readiness:0.968,acwr:1.18,status:"YELLOW"},
      {date:"Apr 10",jump:51.0,ppbm:64.8,speed:24.7,he:190,bat:65.2,exit:95.8,throwV:76.0,readiness:0.964,acwr:1.19,status:"YELLOW"},
      {date:"Apr 11",jump:51.8,ppbm:65.6,speed:25.3,he:250,bat:66.8,exit:99.0,throwV:78.0,readiness:0.972,acwr:1.17,status:"YELLOW"},
      {date:"Apr 12",jump:51.4,ppbm:65.2,speed:25.0,he:220,bat:66.0,exit:97.5,throwV:77.2,readiness:0.968,acwr:1.18,status:"YELLOW"},
    ],
    cmjTrends: [],
    acwrHistory: [],
    wellness: []
  },

  // ── MICHAEL BUSCH ──
  "Michael Busch": {
    pos:"1B", number:"29",
    readiness:1.038, status:"GREEN",
    daysSinceCMJ:2, acwr:1.06, heAcwr:1.04, tdAcwr:1.08,
    latestJump:57.2, latestPPBM:71.8, latestSpeed:27.5,
    latestBat:75.2, latestExit:107.8, latestThrow:80.5,
    latestHE:410, latestDist:1480,
    bests:{jump:60.4,ppbm:75.5,speed:29.69,bat:80.0,exit:114.5,throwV:87.0},
    recentGames:[
      {date:"Apr 8", jump:57.2,ppbm:71.8,speed:27.5,he:410,bat:75.2,exit:107.8,throwV:80.5,readiness:1.038,acwr:1.06,status:"GREEN"},
      {date:"Apr 10",jump:57.5,ppbm:72.1,speed:27.8,he:440,bat:75.8,exit:109.2,throwV:81.0,readiness:1.042,acwr:1.05,status:"GREEN"},
      {date:"Apr 11",jump:57.0,ppbm:71.5,speed:27.2,he:380,bat:74.5,exit:106.5,throwV:79.8,readiness:1.035,acwr:1.07,status:"GREEN"},
      {date:"Apr 12",jump:57.2,ppbm:71.8,speed:27.5,he:410,bat:75.2,exit:107.8,throwV:80.5,readiness:1.038,acwr:1.06,status:"GREEN"},
    ],
    cmjTrends: [],
    acwrHistory: [],
    wellness: []
  },

  // ── ALEX BREGMAN ──
  "Alex Bregman": {
    pos:"3B", number:"3",
    readiness:1.045, status:"GREEN",
    daysSinceCMJ:2, acwr:1.02, heAcwr:0.99, tdAcwr:1.05,
    latestJump:55.0, latestPPBM:69.2, latestSpeed:27.8,
    latestBat:72.0, latestExit:105.5, latestThrow:82.0,
    latestHE:390, latestDist:1410,
    bests:{jump:58.5,ppbm:73.0,speed:30.0,bat:76.5,exit:111.0,throwV:88.0},
    recentGames:[
      {date:"Apr 8", jump:55.0,ppbm:69.2,speed:27.8,he:390,bat:72.0,exit:105.5,throwV:82.0,readiness:1.045,acwr:1.02,status:"GREEN"},
      {date:"Apr 10",jump:55.3,ppbm:69.5,speed:28.1,he:420,bat:72.5,exit:106.8,throwV:82.5,readiness:1.048,acwr:1.01,status:"GREEN"},
      {date:"Apr 11",jump:54.8,ppbm:68.9,speed:27.5,he:360,bat:71.5,exit:104.2,throwV:81.5,readiness:1.042,acwr:1.03,status:"GREEN"},
      {date:"Apr 12",jump:55.0,ppbm:69.2,speed:27.8,he:390,bat:72.0,exit:105.5,throwV:82.0,readiness:1.045,acwr:1.02,status:"GREEN"},
    ],
    cmjTrends: [],
    acwrHistory: [],
    wellness: []
  },

  // ── MOISES BALLESTEROS ──
  "Tyrone Taylor": {
    pos:"OF", number:"15",
    readiness:1.000, status:"GREEN",
    daysSinceCMJ:0, acwr:1.00, heAcwr:1.00, tdAcwr:1.00,
    latestJump:0, latestPPBM:0, latestSpeed:0,
    latestBat:0, latestExit:0, latestThrow:0,
    latestHE:0, latestDist:0,
    bests:{jump:0,ppbm:0,speed:0,bat:0,exit:0,throwV:0},
    recentGames:[],
    cmjTrends: [],
    acwrHistory: [],
    wellness: []
  },

  // ── COLIN REA (SP) ──
  // ── MATT BOYD (SP) ──
  // ── JAMESON TAILLON (SP) ──
  // ── SHOTA IMANAGA (SP) ──
  // ── JUSTIN STEELE (SP) ──
  // ── DANIEL PALENCIA (RP) ──
  // ── CALEB THIELBAR (RP) ──
  // ── EDWARD CABRERA (SP) ──
  "Seiya Suzuki": {
    pos: "RF", number: "27",
    readiness: 1.0, status: "YELLOW",
    daysSinceCMJ: 0, acwr: 1.0, heAcwr: 1.0, tdAcwr: 1.0,
    latestJump: 0, latestPPBM: 0, latestSpeed: 0,
    latestBat: 0, latestExit: 0, latestThrow: 0,
    latestHE: 0, latestDist: 0,
    bests: {jump:0,ppbm:0,abJump:0,abPPBM:0,speed:0,bat:0,exit:0,throwV:0},
    recentGames: [],
     cmjTrends: [], acwrHistory: [],
     wellness: []
  }
,

  // ── MICHAEL CONFORTO ──
  "Michael Conforto": {
    pos:"LF", number:"8",
    readiness: 1.0, status: "GREEN",
    daysSinceCMJ: 0, acwr: 1.0, heAcwr: 1.0, tdAcwr: 1.0,
    latestJump: 0, latestPPBM: 0, latestSpeed: 0,
    latestBat: 0, latestExit: 0, latestThrow: 0,
    latestHE: 0, latestDist: 0,
    bests: {jump:0, ppbm:0, abJump:0, abPPBM:0, speed:0, bat:0, exit:0, throwV:0},
    recentGames: [], cmjTrends: [], acwrHistory: [], wellness: []
  },

  // ── PEDRO RAMIREZ ──
  "Pedro Ramirez": {
    pos:"2B", number:"75",
    readiness: 1.0, status: "GREEN",
    daysSinceCMJ: 0, acwr: 1.0, heAcwr: 1.0, tdAcwr: 1.0,
    latestJump: 0, latestPPBM: 0, latestSpeed: 0,
    latestBat: 0, latestExit: 0, latestThrow: 0,
    latestHE: 0, latestDist: 0,
    bests: {jump:0, ppbm:0, abJump:0, abPPBM:0, speed:0, bat:0, exit:0, throwV:0},
    recentGames: [], cmjTrends: [], acwrHistory: [], wellness: []
  },

  // ── BJ MURRAY ──
  "BJ Murray": {
    pos:"3B", number:"83",
    readiness: 1.0, status: "GREEN",
    daysSinceCMJ: 0, acwr: 1.0, heAcwr: 1.0, tdAcwr: 1.0,
    latestJump: 0, latestPPBM: 0, latestSpeed: 0,
    latestBat: 0, latestExit: 0, latestThrow: 0,
    latestHE: 0, latestDist: 0,
    bests: {jump:0, ppbm:0, abJump:0, abPPBM:0, speed:0, bat:0, exit:0, throwV:0},
    recentGames: [], cmjTrends: [], acwrHistory: [], wellness: []
  },

  // ── JAMES TRIANTOS ──
  "James Triantos": {
    pos:"2B", number:"5",
    readiness: 1.0, status: "GREEN",
    daysSinceCMJ: 0, acwr: 1.0, heAcwr: 1.0, tdAcwr: 1.0,
    latestJump: 0, latestPPBM: 0, latestSpeed: 0,
    latestBat: 0, latestExit: 0, latestThrow: 0,
    latestHE: 0, latestDist: 0,
    bests: {jump:0, ppbm:0, abJump:0, abPPBM:0, speed:0, bat:0, exit:0, throwV:0},
    recentGames: [], cmjTrends: [], acwrHistory: [], wellness: []
  },

  // ── KEVIN ALCANTARA ──
  "Kevin Alcantara": {
    pos:"OF", number:"13",
    readiness: 1.0, status: "GREEN",
    daysSinceCMJ: 0, acwr: 1.0, heAcwr: 1.0, tdAcwr: 1.0,
    latestJump: 0, latestPPBM: 0, latestSpeed: 0,
    latestBat: 0, latestExit: 0, latestThrow: 0,
    latestHE: 0, latestDist: 0,
    bests: {jump:0, ppbm:0, abJump:0, abPPBM:0, speed:0, bat:0, exit:0, throwV:0},
    recentGames: [], cmjTrends: [], acwrHistory: [], wellness: []
  },

  // ── MATTHEW BOYD ──
  "Matthew Boyd": {
    pos:"SP", number:"16",
    readiness: 1.0, status: "GREEN",
    daysSinceCMJ: 0, acwr: 1.0, heAcwr: 1.0, tdAcwr: 1.0,
    latestJump: 0, latestPPBM: 0, latestSpeed: 0,
    latestBat: 0, latestExit: 0, latestThrow: 0,
    latestHE: 0, latestDist: 0,
    bests: {jump:0, ppbm:0, abJump:0, abPPBM:0, speed:0, bat:0, exit:0, throwV:0},
    recentGames: [], cmjTrends: [], acwrHistory: [], wellness: []
  },

  // ── COLIN REA ──
  "Colin Rea": {
    pos:"SP", number:"53",
    readiness: 1.0, status: "GREEN",
    daysSinceCMJ: 0, acwr: 1.0, heAcwr: 1.0, tdAcwr: 1.0,
    latestJump: 0, latestPPBM: 0, latestSpeed: 0,
    latestBat: 0, latestExit: 0, latestThrow: 0,
    latestHE: 0, latestDist: 0,
    bests: {jump:0, ppbm:0, abJump:0, abPPBM:0, speed:0, bat:0, exit:0, throwV:0},
    recentGames: [], cmjTrends: [], acwrHistory: [], wellness: []
  },

  // ── BEN BROWN ──
  "Ben Brown": {
    pos:"SP", number:"32",
    readiness: 1.0, status: "GREEN",
    daysSinceCMJ: 0, acwr: 1.0, heAcwr: 1.0, tdAcwr: 1.0,
    latestJump: 0, latestPPBM: 0, latestSpeed: 0,
    latestBat: 0, latestExit: 0, latestThrow: 0,
    latestHE: 0, latestDist: 0,
    bests: {jump:0, ppbm:0, abJump:0, abPPBM:0, speed:0, bat:0, exit:0, throwV:0},
    recentGames: [], cmjTrends: [], acwrHistory: [], wellness: []
  },

  // ── JUSTIN STEELE ──
  "Justin Steele": {
    pos:"SP", number:"35",
    readiness: 1.0, status: "GREEN",
    daysSinceCMJ: 0, acwr: 1.0, heAcwr: 1.0, tdAcwr: 1.0,
    latestJump: 0, latestPPBM: 0, latestSpeed: 0,
    latestBat: 0, latestExit: 0, latestThrow: 0,
    latestHE: 0, latestDist: 0,
    bests: {jump:0, ppbm:0, abJump:0, abPPBM:0, speed:0, bat:0, exit:0, throwV:0},
    recentGames: [], cmjTrends: [], acwrHistory: [], wellness: []
  },

  // ── DANIEL PALENCIA ──
  "Daniel Palencia": {
    pos:"RP", number:"48",
    readiness: 1.0, status: "GREEN",
    daysSinceCMJ: 0, acwr: 1.0, heAcwr: 1.0, tdAcwr: 1.0,
    latestJump: 0, latestPPBM: 0, latestSpeed: 0,
    latestBat: 0, latestExit: 0, latestThrow: 0,
    latestHE: 0, latestDist: 0,
    bests: {jump:0, ppbm:0, abJump:0, abPPBM:0, speed:0, bat:0, exit:0, throwV:0},
    recentGames: [], cmjTrends: [], acwrHistory: [], wellness: []
  },

  // ── RYAN ROLISON ──
  "Ryan Rolison": {
    pos:"RP", number:"33",
    readiness: 1.0, status: "GREEN",
    daysSinceCMJ: 0, acwr: 1.0, heAcwr: 1.0, tdAcwr: 1.0,
    latestJump: 0, latestPPBM: 0, latestSpeed: 0,
    latestBat: 0, latestExit: 0, latestThrow: 0,
    latestHE: 0, latestDist: 0,
    bests: {jump:0, ppbm:0, abJump:0, abPPBM:0, speed:0, bat:0, exit:0, throwV:0},
    recentGames: [], cmjTrends: [], acwrHistory: [], wellness: []
  },

  // ── PRIVATE CLIENTS (not pro athletes) — pos "CLIENT": training tabs only,
  // listed under their own sidebar section, kept out of team ranks/reports ──
  "Cole Okmin": {
    pos:"CLIENT", number:"",
    readiness: 1.0, status: "GREEN",
    daysSinceCMJ: 0, acwr: 1.0, heAcwr: 1.0, tdAcwr: 1.0,
    latestJump: 0, latestPPBM: 0, latestSpeed: 0,
    latestBat: 0, latestExit: 0, latestThrow: 0,
    latestHE: 0, latestDist: 0,
    bests: {jump:0, ppbm:0, abJump:0, abPPBM:0, speed:0, bat:0, exit:0, throwV:0},
    recentGames: [], cmjTrends: [], acwrHistory: [], wellness: []
  },
  "Steve Pollakov": {
    pos:"CLIENT", number:"",
    readiness: 1.0, status: "GREEN",
    daysSinceCMJ: 0, acwr: 1.0, heAcwr: 1.0, tdAcwr: 1.0,
    latestJump: 0, latestPPBM: 0, latestSpeed: 0,
    latestBat: 0, latestExit: 0, latestThrow: 0,
    latestHE: 0, latestDist: 0,
    bests: {jump:0, ppbm:0, abJump:0, abPPBM:0, speed:0, bat:0, exit:0, throwV:0},
    recentGames: [], cmjTrends: [], acwrHistory: [], wellness: []
  },
  "Andy Weisman": {
    pos:"CLIENT", number:"",
    readiness: 1.0, status: "GREEN",
    daysSinceCMJ: 0, acwr: 1.0, heAcwr: 1.0, tdAcwr: 1.0,
    latestJump: 0, latestPPBM: 0, latestSpeed: 0,
    latestBat: 0, latestExit: 0, latestThrow: 0,
    latestHE: 0, latestDist: 0,
    bests: {jump:0, ppbm:0, abJump:0, abPPBM:0, speed:0, bat:0, exit:0, throwV:0},
    recentGames: [], cmjTrends: [], acwrHistory: [], wellness: []
  },
  "Mark Weisman": {
    pos:"CLIENT", number:"",
    readiness: 1.0, status: "GREEN",
    daysSinceCMJ: 0, acwr: 1.0, heAcwr: 1.0, tdAcwr: 1.0,
    latestJump: 0, latestPPBM: 0, latestSpeed: 0,
    latestBat: 0, latestExit: 0, latestThrow: 0,
    latestHE: 0, latestDist: 0,
    bests: {jump:0, ppbm:0, abJump:0, abPPBM:0, speed:0, bat:0, exit:0, throwV:0},
    recentGames: [], cmjTrends: [], acwrHistory: [], wellness: []
  }};

// ── Roster overrides (Manage Roster) — added athletes, group/position/number
// changes and inactive flags, saved in cubs_sc_roster_v1 and cloud-synced.
// Applied here, before the first render. Editing UI: js/roster.js
var ROSTER_KEY = 'cubs_sc_roster_v1';
function rosterRead() { try { return JSON.parse(localStorage.getItem(ROSTER_KEY) || '{}') || {}; } catch (e) { return {}; } }
function rosterWrite(R) { lsSave(ROSTER_KEY, JSON.stringify(R), 'roster'); }
function blankAthlete(pos, number) {
  return { pos: pos, number: number || '', readiness: 1.0, status: 'GREEN',
    daysSinceCMJ: 0, acwr: 1.0, heAcwr: 1.0, tdAcwr: 1.0,
    latestJump: 0, latestPPBM: 0, latestSpeed: 0, latestBat: 0, latestExit: 0, latestThrow: 0,
    latestHE: 0, latestDist: 0,
    bests: { jump: 0, ppbm: 0, abJump: 0, abPPBM: 0, speed: 0, bat: 0, exit: 0, throwV: 0 },
    recentGames: [], cmjTrends: [], acwrHistory: [], wellness: [] };
}
function applyRosterOverrides() {
  var R = rosterRead();
  Object.keys(R).forEach(function (n) {
    var o = R[n] || {};
    if (!PLAYERS[n]) { if (!o.added) return; PLAYERS[n] = blankAthlete(o.pos || 'CLIENT', o.number); }
    if (o.pos) PLAYERS[n].pos = o.pos;
    if (o.number != null) PLAYERS[n].number = o.number;
    PLAYERS[n].inactive = o.active === false;
  });
}
applyRosterOverrides();

// In-session wellness log (persists while page is open)
const wellnessLog  = {};
const WELLNESS_KEY = 'cubs_sc_wellness_v1';

function getLatestBW(playerName) {
  // Source of truth: importedData.cmj sorted newest-first, then manual wellness entries
  const cmj = jumpRows(playerName, 'CMJ')
    .filter(c => c.bw > 0 && (!c.type || c.type === 'CMJ') && !isCMJExcluded(playerName, c.date))
    .sort((a,b) => safeParseDate(b.date) - safeParseDate(a.date));
  if (cmj.length) return cmj[0].bw; // newest CMJ entry

  // Manual wellness entries only (user-typed, not _cmjOnly stubs)
  const logs = (wellnessLog[playerName] || []).filter(w => w.bw > 0 && !w._cmjOnly);
  if (logs.length) return logs[logs.length - 1].bw;
  return null;
}

function logSwingWorkload(level) {
  var dateInput = document.getElementById('swingDateInput');
  var today = dateInput && dateInput.value
    ? new Date(dateInput.value + 'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric'})
    : new Date().toLocaleDateString('en-US',{month:'short',day:'numeric'});

  if (!wellnessLog[currentPlayer]) wellnessLog[currentPlayer] = [];
  var existing = wellnessLog[currentPlayer].find(function(w){ return w.date === today; });
  if (existing) {
    existing.swingWorkload = level;
  } else {
    wellnessLog[currentPlayer].push({ date: today, swingWorkload: level });
  }
  persistWellness();

  var msg = document.getElementById('swingLogMsg');
  var labels = { low:'📉 Low', normal:'⚾ Normal', high:'📈 High', extreme:'🔥 Extreme' };
  if (msg) {
    msg.textContent = '✓ Logged ' + (labels[level]||level) + ' for ' + today;
    setTimeout(function(){ msg.textContent = ''; }, 3000);
  }
  // Re-render swing workload chart
  renderAllCharts(PLAYERS[currentPlayer]);
}

function persistWellness() {
  lsSave(WELLNESS_KEY, JSON.stringify(wellnessLog), 'wellness logs');
}

function logManualBW() {
  var msg = document.getElementById('bwLogMsg');
  var weightInput = document.getElementById('bwWeightInput');
  var dateInput = document.getElementById('bwDateInput');
  var val = weightInput ? parseFloat(weightInput.value) : NaN;

  if (!val || isNaN(val) || val < 100 || val > 400) {
    if (msg) { msg.style.color = 'var(--red)'; msg.textContent = '⚠️ Enter a weight between 100–400 lbs'; setTimeout(function(){ msg.textContent=''; }, 3000); }
    return;
  }

  var dateStr = (dateInput && dateInput.value)
    ? new Date(dateInput.value + 'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric'})
    : new Date().toLocaleDateString('en-US',{month:'short',day:'numeric'});

  if (!wellnessLog[currentPlayer]) wellnessLog[currentPlayer] = [];
  var existing = wellnessLog[currentPlayer].find(function(w){ return w.date === dateStr; });
  if (existing) {
    existing.bw = val;
    delete existing._cmjOnly;
  } else {
    wellnessLog[currentPlayer].push({ date: dateStr, bw: val });
  }
  persistWellness();

  if (msg) {
    msg.style.color = 'var(--green)';
    msg.textContent = '✓ Logged ' + val.toFixed(1) + ' lbs for ' + dateStr + ' (used only if no CMJ test that day)';
    setTimeout(function(){ msg.textContent = ''; }, 4000);
  }
  if (weightInput) weightInput.value = '';

  // Re-render the body weight trend (and everything else) with the new entry
  renderAllCharts(PLAYERS[currentPlayer]);
}

function loadWellness() {
  try {
    const saved = localStorage.getItem(WELLNESS_KEY);
    if (saved) {
      Object.assign(wellnessLog, JSON.parse(saved));
      // Strip _cmjOnly stubs and any clearly bad BW values (< 50 = kg or junk)
      // Keep manually-entered BW values (user typed them explicitly)
      Object.keys(wellnessLog).forEach(name => {
        wellnessLog[name] = wellnessLog[name]
          .filter(w => !w._cmjOnly)
          .map(w => {
            // Only strip BW if it looks like a bad value (< 50 means kg not lbs)
            if (w.bw && w.bw < 50) { const {bw, ...rest} = w; return rest; }
            return w;
          });
      });
    }
  } catch(e) {}
}

let coachNotesDB = {}; // { 'Nico Hoerner': { '2026-04-15': 'note text' } }
const COACH_NOTES_KEY = 'cubs_sc_coach_notes_v1';

function loadCoachNotes() {
  try { coachNotesDB = JSON.parse(localStorage.getItem(COACH_NOTES_KEY) || '{}'); } catch(e) {}
}

function saveCoachNote(player, dateStr, note) {
  if (!coachNotesDB[player]) coachNotesDB[player] = {};
  coachNotesDB[player][dateStr] = note;
  lsSave(COACH_NOTES_KEY, JSON.stringify(coachNotesDB), 'coach notes');
  if (typeof syncToSupabase === 'function') setTimeout(syncToSupabase, 1000);
}

function getCoachNote(player, dateStr) {
  return (coachNotesDB[player] || {})[dateStr] || '';
}

let currentPlayer = "Nico Hoerner";let currentPage = "dashboard";
let charts = {};

// ══════════════════════════════════════════════
// INIT
// ══════════════════════════════════════════════
function init() {
  loadExerciseDB();       // Restore exercise library
  loadCoachNotes();       // Restore coach notes
  load1RM();              // Restore 1RM database
  loadWellness();         // Restore daily wellness logs
  loadAthletePrograms();  // Restore athlete program history
  seedMyPrograms();
  if (typeof loadAnnualData==='function') loadAnnualData();
  if (document.getElementById('pb-athlete') && typeof pbInit==='function') pbInit();
  if (document.getElementById('prog-template-context') && typeof initTemplateContextDropdown==='function') initTemplateContextDropdown();
  loadGridState();         // Restore grid builder state
  // Clean only truly null/undefined entries from EXERCISE_DB
  EXERCISE_DB = EXERCISE_DB.filter(e => e != null && e.name);
  loadPersistedData();    // Restore imported Statcast/CMJ/hitting data across sessions
  addMissingAthleteOptions();
  buildPlayerList();
  buildTeamList();
  buildWeekView();
  selectPlayer("Nico Hoerner");
  addHittingRow();
  render1RMTable();
  const cl = document.getElementById('calc-lift');
  if (cl) cl.innerHTML = RM_LIFTS.map(l=>`<option value="${l}">${l}</option>`).join('');
  update1RMStrip('Nico Hoerner');
  // Init day structure editors with defaults
  updateDayStructure();
  updateMesoDayStructure();
} // end init

function nameToId(name) { return name.replace(/[^a-zA-Z0-9]/g, '-'); }

// Season mode — 'off' hides roster status colors. Saved (and synced) once you pick;
// until then Oct 1 – Feb 14 counts as off-season.
var SEASON_KEY = 'cubs_sc_season_mode';
function isOffseason() {
  var v = null; try { v = localStorage.getItem(SEASON_KEY); } catch (e) {}
  if (v === 'off') return true; if (v === 'in') return false;
  var d = new Date(), m = d.getMonth() + 1, day = d.getDate();
  return m >= 10 || m === 1 || (m === 2 && day < 15);
}
function applySeasonMode() {
  var off = isOffseason();
  document.body.classList.toggle('offseason', off);
  var b = document.getElementById('seasonToggle'); if (b) b.textContent = off ? '🌙 Off-season' : '⚾ In-season';
}
function toggleSeasonMode() {
  lsSave(SEASON_KEY, isOffseason() ? 'in' : 'off');
  applySeasonMode();
  if (typeof syncToSupabase === 'function') setTimeout(syncToSupabase, 800);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', applySeasonMode); else setTimeout(applySeasonMode, 0);

function isPitcherPos(pos) { return ['SP','RP','P','RHP','LHP'].includes(pos); }
// Private clients (non-pro): training tabs only, never counted with the team
function isClientPos(pos) { return pos === 'CLIENT'; }
function isClient(name) { return !!(PLAYERS[name] && isClientPos(PLAYERS[name].pos)); }
function isTeamAthlete(name) { return !!PLAYERS[name] && !isClientPos(PLAYERS[name].pos) && !PLAYERS[name].inactive; }
// Team views that are position-player only (Team Summary, Daily Brief, leaderboards, heatmap)
function inTeamViews(name) { return isTeamAthlete(name) && !isPitcherPos(PLAYERS[name].pos); }
function posLabel(p) { return isClientPos(p.pos) ? 'Private client' : (p.pos || '') + ' · #' + (p.number || ''); }
var CLIENT_HIDDEN_TABS = ['review','overview','heruns','value'];
// Hard-coded athlete dropdowns: add any roster names they're missing (clients)
function addMissingAthleteOptions() {
  document.querySelectorAll('select').forEach(function(sel) {
    var have = Array.prototype.map.call(sel.options, function(o){ return o.value || o.textContent; });
    if (have.indexOf('Nico Hoerner') < 0) return;
    Object.keys(PLAYERS).forEach(function(n) {
      if (have.indexOf(n) >= 0) return;
      var o = document.createElement('option'); o.value = n; o.textContent = n; sel.appendChild(o);
    });
  });
}
// Pitchers: jumps + programming only — hide the baseball-metric tabs
var PITCHER_HIDDEN_TABS = ['review','overview','heruns','value'];
function applyPitcherTabs(name) {
  var pit = !!(PLAYERS[name] && isPitcherPos(PLAYERS[name].pos)), cli = isClient(name), jumpsBtn = null, progBtn = null;
  var hide = cli ? CLIENT_HIDDEN_TABS : pit ? PITCHER_HIDDEN_TABS : [];
  document.querySelectorAll('#dashTabs .tab-btn').forEach(function(b) {
    var m = (b.getAttribute('onclick') || '').match(/switchDashTab\('(\w+)'/); if (!m) return;
    if (m[1] === 'jumps') jumpsBtn = b;
    if (m[1] === 'programs') progBtn = b;
    b.style.display = hide.indexOf(m[1]) >= 0 ? 'none' : '';
  });
  if (hide.indexOf(currentDashTab) >= 0) { var to = cli ? progBtn : jumpsBtn; if (to) switchDashTab(cli ? 'programs' : 'jumps', to); }
}

function buildPlayerList() {
  const el = document.getElementById('playerList');
  if (!el) return;
  // Position players first, then pitchers under their own label
  // Position players, then pitchers, then private clients — each under its own label
  const act = Object.entries(PLAYERS).filter(([,p]) => !p.inactive);
  const posPlayers = act.filter(([,p]) => !isPitcherPos(p.pos) && !isClientPos(p.pos))
    .concat(act.filter(([,p]) => isPitcherPos(p.pos)))
    .concat(act.filter(([,p]) => isClientPos(p.pos)))
    .concat(Object.entries(PLAYERS).filter(([,p]) => p.inactive));
  let pitcherHdr = false, clientHdr = false, inactiveHdr = false;

  el.innerHTML = posPlayers.map(([name, p]) => {
    const hdr = (!inactiveHdr && p.inactive) ? (inactiveHdr = true, '<div class="sidebar-label" style="margin:10px 0 4px;">Inactive</div>')
      : p.inactive ? ''
      : (!pitcherHdr && isPitcherPos(p.pos)) ? (pitcherHdr = true, '<div class="sidebar-label" style="margin:10px 0 4px;">Pitchers</div>')
      : (!clientHdr && isClientPos(p.pos)) ? (clientHdr = true, '<div class="sidebar-label" style="margin:10px 0 4px;">Private Clients</div>') : '';
    const init = name.split(' ').map(n=>n[0]).join('');
    // Single source of truth for status — matches Team Summary, Dashboard, Daily Brief
    const as = getAthleteStatus(name);
    const sc = athleteStatusClass(as.status);
    const reasonTitle = as.reasons && as.reasons.length ? as.reasons.join(', ') : 'Within normal range';
    return hdr + `<button class="player-btn" ${p.inactive ? 'style="opacity:.5;" ' : ''}id="pbtn-${nameToId(name)}" onclick="selectPlayer('${jsq(name)}')">
      <div class="player-avatar">${init}</div>
      <div class="player-info">
        <div class="player-name">${name}</div>
        <div class="player-pos">${posLabel(p)}</div>
      </div>
      <div class="status-dot ${sc}" title="${reasonTitle}"></div>
    </button>`;
  }).join('');
}

// ── Program Compliance — planned vs. actual, pulled from the athlete's own
// completion log on program.html (pushed to Supabase as they log sets) ──
// Finished-session entries athletes leave on their program page
function programCheckins(row) {
  var out = [], log = row.completion_log || {};
  Object.keys(log).forEach(function(k) {
    if (k.indexOf('day:') !== 0 || !log[k] || !log[k].done) return;
    var d = log[k];
    var exNotes = [];
    var m = k.slice(4).split('-');
    Object.keys(log).forEach(function(nk) {
      if (nk.indexOf('n:' + m[0] + '-' + m[1] + '-') === 0 && log[nk] && log[nk].text) exNotes.push(log[nk].text);
    });
    out.push({ athlete: row.athlete, program: row.name, at: d.at || '', date: d.date || '', week: d.week, day: d.day, label: d.dayLabel, note: d.note, pain: d.pain, rpe: d.rpe || null, min: d.min || null, exNotes: exNotes });
  });
  return out;
}
function checkinHTML(c) {
  var when = c.date ? fmtDate(c.date) : '';
  var pain = c.pain ? '<div style="color:#f87171;font-weight:600;margin-top:2px;">🚩 Pain' + (c.pain.level ? ' ' + c.pain.level + '/10' : '') + ' — ' + escHtml((c.pain.areas || []).join(', ')) + (c.pain.note ? ': <span style="font-weight:400;color:#fca5a5;">' + escHtml(c.pain.note) + '</span>' : '') + '</div>' : '';
  var notes = [c.note].concat(c.exNotes || []).filter(Boolean);
  return '<div style="padding:7px 0;border-bottom:1px solid rgba(255,255,255,0.05);font-size:11px;">'
    + '<div style="display:flex;justify-content:space-between;gap:8px;"><span style="color:#fff;font-weight:600;">' + (c.athlete ? escHtml(c.athlete) + ' · ' : '') + escHtml(c.label || c.day || '') + ' <span style="color:var(--text3);font-weight:400;">Wk ' + escHtml(c.week || '') + '</span></span><span style="color:var(--text3);">' + escHtml(when) + '</span></div>'
    + (c.rpe && c.min ? '<div style="color:#93c5fd;margin-top:2px;">RPE ' + c.rpe + ' × ' + c.min + ' min = ' + (c.rpe * c.min) + ' AU</div>' : '')
    + pain
    + notes.map(function(n){ return '<div style="color:var(--text2);margin-top:2px;">💬 ' + escHtml(n) + '</div>'; }).join('')
    + (!pain && !notes.length ? '<div style="color:var(--green);margin-top:2px;">✓ Finished · no issues</div>' : '')
    + '</div>';
}
// Daily Brief: every athlete's check-ins from the last 7 days, pain first
async function renderBriefCheckins() {
  var el = document.getElementById('brief-checkins');
  if (!el) return;
  try {
    var db = getSupaClient(); if (!db) { el.innerHTML = '<div style="color:var(--text3);">Cloud not connected.</div>'; return; }
    var since = new Date(); since.setDate(since.getDate() - 7);
    var res = await db.from('athlete_programs').select('id,athlete,name,completion_log,completion_updated_at')
      .not('completion_log', 'is', null).gte('completion_updated_at', since.toISOString());
    if (res.error) throw res.error;
    var cutoff = isoDate(since), all = [];
    (res.data || []).forEach(function(row){ all = all.concat(programCheckins(row).filter(function(c){ return !c.date || c.date >= cutoff; })); });
    all.sort(function(a,b){ return (b.pain ? 1 : 0) - (a.pain ? 1 : 0) || String(b.at).localeCompare(String(a.at)); });
    el.innerHTML = all.length ? all.slice(0, 20).map(checkinHTML).join('') : '<div style="color:var(--text3);padding:6px 0;">No sessions finished in the last 7 days.</div>';
  } catch(e) { console.warn('[renderBriefCheckins]', e); el.innerHTML = '<div style="color:var(--text3);">Couldn\'t load check-ins.</div>'; }
}

async function renderProgramCompliance() {
  var card = document.getElementById('compliance-card');
  var body = document.getElementById('compliance-body');
  if (!card || !body) return;
  card.style.display = 'none';
  try {
    var db = getSupaClient();
    if (!db) return;
    var res = await db.from('athlete_programs')
      .select('id,name,pb_state,completion_log,completion_updated_at')
      .eq('athlete', currentPlayer)
      .not('completion_log', 'is', null)
      .order('completion_updated_at', { ascending: false })
      .limit(3);
    if (res.error || !res.data || !res.data.length) return;

    var cardsHtml = res.data.map(function(row) {
      if (!row.completion_log || !Object.keys(row.completion_log).length) return '';
      var pbState = null;
      try { pbState = typeof row.pb_state === 'string' ? JSON.parse(row.pb_state) : row.pb_state; } catch(e) {}
      if (!pbState || !pbState.weekData) return '';

      var totalSets = 0, doneSets = 0;
      pbState.weekData.forEach(function(wk, wi) {
        (wk.days||[]).forEach(function(day, di) {
          (day.blocks||[]).forEach(function(b, bi) {
            (b.exercises||[]).filter(function(e){ return e.name; }).forEach(function(ex, ei) {
              var sets = parseInt(ex.sets)||1;
              for (var s=0; s<sets; s++) {
                totalSets++;
                var key = wi+'-'+di+'-'+bi+'-'+ei+'-'+s;
                if (row.completion_log[key] && row.completion_log[key].done) doneSets++;
              }
            });
          });
        });
      });
      if (!totalSets) return '';

      var pct = Math.round((doneSets/totalSets)*100);
      var color = pct>=80 ? 'var(--green)' : pct>=50 ? '#fcd34d' : '#f87171';
      return '<div style="margin-bottom:10px;">'
        + '<div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:4px;"><span style="color:#fff;font-weight:600;">'+row.name+'</span><span style="color:'+color+';font-weight:700;">'+pct+'%</span></div>'
        + '<div style="height:6px;background:rgba(255,255,255,0.06);border-radius:3px;overflow:hidden;"><div style="height:100%;width:'+pct+'%;background:'+color+';"></div></div>'
        + '<div style="font-size:9px;color:var(--text3);margin-top:2px;">'+doneSets+' / '+totalSets+' sets logged'+(row.completion_updated_at ? ' · updated '+new Date(row.completion_updated_at).toLocaleDateString() : '')+'</div>'
        + '</div>';
    }).filter(Boolean).join('');

    var checkins = [];
    res.data.forEach(function(row){ checkins = checkins.concat(programCheckins(row)); });
    checkins.sort(function(a,b){ return String(b.at).localeCompare(String(a.at)); });
    var ciHtml = checkins.length ? '<div style="margin-top:12px;border-top:1px solid var(--border);padding-top:10px;">'
      + '<div style="font-size:10px;color:var(--text3);letter-spacing:.5px;margin-bottom:6px;">RECENT CHECK-INS</div>'
      + checkins.slice(0, 5).map(checkinHTML).join('') + '</div>' : '';
    var stHtml = typeof sprintTimesHTML === 'function' ? sprintTimesHTML(currentPlayer) : '';
    if (!cardsHtml && !ciHtml && !stHtml) return;
    body.innerHTML = cardsHtml + ciHtml + stHtml;
    card.style.display = 'block';
  } catch(e) { console.warn('[renderProgramCompliance]', e); }
}

function selectPlayer(name) {
  currentPlayer = name;
  if (PLAYERS[name]) PLAYERS[name]._name = name; // for chart lookups
  document.querySelectorAll('.player-btn').forEach(b => b.classList.remove('active'));
  const btn = document.getElementById('pbtn-' + nameToId(name));
  if (btn) btn.classList.add('active');
  const p = PLAYERS[name];
  document.getElementById('topbarPlayer').textContent = name;
  const _ls = playerLoadSeries(name);
  document.getElementById('topbarMeta').innerHTML = `${escHtml(posLabel(p))} · ` + (_ls.last !== null ? `Data through <span>${fmtDate(new Date(_ls.last))}</span>` : `<span>No load data</span>`);
  document.getElementById('prog-athlete').value = name;
  renderDashboard();
  applyPitcherTabs(name);
  if (typeof renderProgramCompliance === 'function') renderProgramCompliance();
  if (typeof renderHERuns === 'function' && document.getElementById('dash-heruns') && document.getElementById('dash-heruns').classList.contains('active')) renderHERuns();
  // 1RM tab: redraw for the newly picked athlete (it kept showing the previous athlete's maxes)
  if (typeof renderORMDashboard === 'function' && document.getElementById('dash-maxstrength') && document.getElementById('dash-maxstrength').classList.contains('active')) renderORMDashboard();
  if (typeof renderYearInReview === 'function' && document.getElementById('dash-review') && document.getElementById('dash-review').classList.contains('active')) renderYearInReview();
  if (document.getElementById('dash-overview') && document.getElementById('dash-overview').classList.contains('active')) {
    renderPerfTable(p);
    renderVeloLeaderboard();
  }

  // Sync program builder controls from dashboard data
  const playerData = PLAYERS[name];
  if (playerData) {
    const rdEl = document.getElementById('prog-readiness');
    if (rdEl) rdEl.value = 'auto';
    const acwrEl = document.getElementById('prog-acwr');
    if (acwrEl) acwrEl.value = playerData.acwr > 1.25 ? 'high' : playerData.acwr < 0.75 ? 'low' : 'optimal';
    const cmjEl = document.getElementById('prog-cmj');
    if (cmjEl) {
      const d = playerData.daysSinceCMJ;
      cmjEl.value = d <= 1 ? '0' : d <= 3 ? '2' : d <= 6 ? '4' : '7';
    }
  }
}

// ══════════════════════════════════════════════
// DASHBOARD RENDER
// ══════════════════════════════════════════════
function renderDashboard() {
  const p = PLAYERS[currentPlayer];
  renderACWR(p);          // compute live ACWR first — updates p.acwr for hero
  renderReadinessHero(p); // now reads updated p.acwr

  renderPBGrid(p);
  renderPerfTable(p);
  renderAllCharts(p);
  renderCoachNotes(p);
  if (typeof updateWellnessTable === 'function') updateWellnessTable(wellnessLog[currentPlayer] || []);
  if (typeof populateBWInput === 'function') populateBWInput();
  renderPitcherDashboard(p);
}

function renderCoachNotes(p) {
  const today = localISODate();
  const el = document.getElementById('coachNotesCard');
  if (!el) return;
  const note = getCoachNote(currentPlayer, today);
  const recentNotes = Object.entries((coachNotesDB[currentPlayer] || {}))
    .sort((a,b) => b[0].localeCompare(a[0])).slice(0,5);
  el.innerHTML = `
    <div class="card-title">COACH NOTES</div>
    <div style="font-size:11px;color:var(--text3);margin-bottom:8px;">Today — ${new Date().toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})}</div>
    <textarea id="coachNoteInput" placeholder="Enter notes for today…"
      style="width:100%;min-height:80px;background:rgba(255,255,255,0.04);border:1px solid var(--border);border-radius:8px;color:var(--text1);font-family:'DM Sans',sans-serif;font-size:13px;padding:10px;resize:vertical;box-sizing:border-box;"
    >${escHtml(note)}</textarea>
    <div style="display:flex;gap:8px;margin-top:8px;">
      <button onclick="(function(){const n=document.getElementById('coachNoteInput').value;saveCoachNote(currentPlayer,localISODate(),n);renderCoachNotes(PLAYERS[currentPlayer]);document.getElementById('coachNoteSaved').textContent='✓ Saved';setTimeout(()=>document.getElementById('coachNoteSaved').textContent='',2000);})()"
        style="background:var(--cubs-blue);border:none;border-radius:6px;color:#fff;font-size:12px;font-weight:600;padding:7px 16px;cursor:pointer;">Save Note</button>
      <span id="coachNoteSaved" style="font-size:11px;color:var(--green);line-height:30px;"></span>
    </div>
    ${recentNotes.length > 0 ? `<div style="margin-top:14px;border-top:1px solid var(--border);padding-top:10px;">
      <div style="font-size:10px;color:var(--text3);letter-spacing:.5px;margin-bottom:6px;">RECENT NOTES</div>
      ${recentNotes.map(([d,n]) => n ? `<div style="margin-bottom:8px;"><div style="font-size:10px;color:var(--text3);">${fmtDate(d)}</div><div style="font-size:12px;color:var(--text2);line-height:1.5;white-space:pre-wrap;">${escHtml(n)}</div></div>` : '').join('')}
    </div>` : ''}`;
}

