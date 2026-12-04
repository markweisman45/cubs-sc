// js/app/07-charts-wellness.js — part 7 of 21 of the dashboard core, split out of index.html
// Load order matters: index.html loads js/app/01 … 21 in order, where the inline script used to be.
// ══════════════════════════════════════════════
// CHARTS
// ══════════════════════════════════════════════
const C = {
  blue: '#3B7AC4', red: '#CC3433', green: '#22c55e', yellow: '#f59e0b',
  purple: '#a855f7', cyan: '#06b6d4', text2: '#8b90a0', border: 'rgba(255,255,255,0.07)'
};

const defaultOpts = {
  responsive: true, maintainAspectRatio: false,
  plugins: { legend: { labels: { color: C.text2, font: { family: 'DM Mono', size: 10 }, boxWidth: 10, padding: 12 } } },
  scales: {
    x: { grid: { color: C.border }, ticks: { color: C.text2, font: { family: 'DM Mono', size: 10 } } },
    y: { grid: { color: C.border }, ticks: { color: C.text2, font: { family: 'DM Mono', size: 10 } } }
  }
};
const cloneOpts = () => JSON.parse(JSON.stringify(defaultOpts));


function mkChart(id, config) {
  if (charts[id]) { charts[id].destroy(); }
  const ctx = document.getElementById(id);
  if (!ctx) return;
  charts[id] = new Chart(ctx, config);
}

// ── Smooth line chart with average annotation — standard for all trend charts
function mkTrendChart(id, labels, datasets, extraOpts={}) {
  // Filter out zeros, nulls, undefined for average calculation
  const data = datasets[0]?.data?.filter(v => v !== null && v !== undefined && v !== 0) || [];
  const avg  = data.length ? data.reduce((s,v)=>s+v,0)/data.length : null;

  // Apply smoothing and consistent styling to all datasets
  const styledDatasets = datasets.map((ds, i) => ({
    tension: 0.4,
    pointRadius: 3,
    pointHoverRadius: 6,
    borderWidth: 2,
    spanGaps: true,
    ...ds,
  }));

  const base = cloneOpts();
  const opts = {
    ...base,
    plugins: {
      ...base.plugins,
      legend: { display: datasets.length > 1, labels: {color:C.text2,font:{family:'DM Mono',size:10},boxWidth:10,padding:10} },
      annotation: avg !== null ? { annotations: {
        avgLine: {
          type: 'line',
          yMin: avg, yMax: avg,
          borderColor: 'rgba(255,255,255,0.25)',
          borderDash: [6, 4],
          borderWidth: 1.5,
          label: {
            display: true,
            content: 'avg ' + avg.toFixed(1),
            position: 'start',
            color: 'rgba(255,255,255,0.5)',
            font: { family:'DM Mono', size:9 },
            backgroundColor: 'transparent',
            padding: 2,
          }
        }
      }} : {},
    },
    ...extraOpts,
  };

  mkChart(id, { type:'line', data:{labels, datasets:styledDatasets}, options:opts });
}

function renderAllCharts(p) {
  const games = p.recentGames;
  const labels = games.map(g => fmtDate(g.date));

  // Strain mini chart — rolling 7-day strain for each of the last 14 days.
  // Uses the SAME canonical calc as "Today's Strain" (computeMonotonyStrain,
  // which reads g.he directly from recentGames) instead of the old approach
  // here, which required an exact-date join against a separate statcast
  // array — any day that array didn't happen to cover silently came back as
  // 0, which is why the chart flatlined for anything beyond however far that
  // statcast dataset extended, even though real data existed on the game log.
  var strainAnchor = loadRefDate(currentPlayer);
  var _thr = strainThresholds(currentPlayer);
  strainAnchor.setHours(0,0,0,0);
  var strainLabels = [];
  var strainData = [];
  for (var _di = 13; _di >= 0; _di--) {
    var _d = new Date(strainAnchor); _d.setDate(_d.getDate() - _di);
    strainLabels.push(fmtDate(_d));
    var _ms = computeMonotonyStrain(currentPlayer, _d);
    strainData.push(_ms.strain || 0);
  }
  // Strain chart — render manually so y-axis starts at 0
  mkChart('readinessMiniChart', {
    type: 'line',
    data: { labels: strainLabels, datasets: [{
      label: 'Strain', data: strainData,
      borderColor: C.yellow, backgroundColor: 'rgba(245,158,11,0.08)',
      fill: true, tension: 0.4, pointRadius: 3, pointHoverRadius: 6,
      borderWidth: 2, spanGaps: false,
    }]},
    options: {
      ...cloneOpts(),
      scales: {
        x: { grid:{color:C.border}, ticks:{color:C.text2,font:{family:'DM Mono',size:10}} },
        y: { type:'linear',
          min: 0,
          suggestedMax: Math.ceil(Math.max(_thr.red, Math.max.apply(null, strainData.concat([0]))) / 500) * 500,
          grid:{color:C.border}, ticks:{color:C.text2,font:{family:'DM Mono',size:10},
            callback: function(v){ return v >= 1000 ? (v/1000).toFixed(1)+'k' : v; }
          }
        }
      },
      plugins: {
        ...cloneOpts().plugins,
        legend: { display: false },
        annotation: { annotations: {
          monitor: { type:'line', yMin:_thr.yellow, yMax:_thr.yellow, borderColor:C.yellow, borderDash:[4,4], borderWidth:1 },
          high:    { type:'line', yMin:_thr.red,    yMax:_thr.red,    borderColor:C.red,    borderDash:[4,4], borderWidth:1 },
        }}
      }
    }
  });

  // Individual hitting/arm charts with personal best reference line
  const pbBat = p.bests.bat, pbExit = p.bests.exit, pbThrow = p.bests.throwV;
  // Filter out zero/missing values before computing stats — a game with no
  // recorded bat speed shouldn't drag the season average down to look worse
  // than it really is.
  function veloStats(vals) {
    var v = vals.filter(function(x){ return x > 0; });
    if (!v.length) return { avg: 0, p90: 0, max: 0 };
    var sorted = v.slice().sort(function(a,b){return a-b;});
    return {
      avg: v.reduce(function(s,x){return s+x;},0) / v.length,
      p90: sorted[Math.floor(sorted.length*0.9)] || sorted[sorted.length-1],
      max: sorted[sorted.length-1],
    };
  }
  const batStats   = veloStats(games.map(g=>g.bat));
  const exitStats  = veloStats(games.map(g=>g.exit));
  const throwStats = veloStats(games.map(g=>g.throwV));
  const avgBat = batStats.avg.toFixed(1), avgExit = exitStats.avg.toFixed(1), avgThrow = throwStats.avg.toFixed(1);
  const el = id => document.getElementById(id);
  function statLine(s) { return s.avg>0 ? `avg ${s.avg.toFixed(1)} · 90th ${s.p90.toFixed(1)} · max ${s.max.toFixed(1)} mph` : 'no data'; }
  if(el('batSpeedAvg'))   el('batSpeedAvg').textContent   = statLine(batStats);
  if(el('exitVeloAvg'))   el('exitVeloAvg').textContent   = statLine(exitStats);
  if(el('throwVeloAvg'))  el('throwVeloAvg').textContent  = statLine(throwStats);

  const sparkOpts = (pbVal, color) => ({
    ...cloneOpts(),
    plugins: { legend: { display: false },
      tooltip: { callbacks: { label: ctx => `${ctx.parsed.y} mph` } }
    },
    scales: {
      x: { grid:{color:C.border}, ticks:{color:C.text2,font:{family:'DM Mono',size:9},maxRotation:45} },
      y: { grid:{color:C.border}, ticks:{color:C.text2,font:{family:'DM Mono',size:9}},
        suggestedMin: pbVal * 0.85, suggestedMax: pbVal * 1.05 }
    }
  });

  // Zero → null so missing games don't plot as zero on charts
  const nz = v => v || null;
  renderVeloSeasonTrends();

  // Combined statcast (overview)
  mkChart('statcastChart', {
    type:'line',
    data:{
      labels,
      datasets:[
        {label:'Bat Speed',data:games.map(g=>nz(g.bat)),borderColor:C.red,tension:0.4,pointRadius:3,yAxisID:'y'},
        {label:'Exit Velo',data:games.map(g=>nz(g.exit)),borderColor:C.blue,tension:0.4,pointRadius:3,yAxisID:'y'},
        {label:'Throw Velo',data:games.map(g=>g.throwV),borderColor:C.cyan,tension:0.4,pointRadius:3,yAxisID:'y'},
      ]
    },
    options:cloneOpts()
  });

  // Distance chart
  mkChart('distChart',{
    type:'bar',
    data:{
      labels,
      datasets:[
        {label:'Total Dist (ft)',data:games.map(g=>g.dist||0),backgroundColor:'rgba(59,122,196,0.4)',borderColor:'rgba(59,122,196,0.8)',yAxisID:'y'},
        {label:'HE Dist (ft)',data:games.map(g=>g.he),backgroundColor:'rgba(204,52,51,0.6)',yAxisID:'y'},
      ]
    },
    options:cloneOpts()
  });

  // Wellness chart

  // ── Body Weight trend chart (overview) — last 30 days, oldest left → newest right
  const bwEl = document.getElementById('bwTrendChart');
  if (bwEl) {
    // BW source: manual wellness entries fill gaps first, CMJ (VALD) always wins for a shared date
    const bwByDate = {};
    // Manual entries must have bw > 50 (valid lbs) and not be _cmjOnly stubs
    const manualBW = (wellnessLog[currentPlayer]||[])
      .filter(w => w.bw && w.bw > 50 && !w._cmjOnly);
    manualBW.forEach(w => { bwByDate[w.date] = w.bw; });
    // Sort CMJ oldest→newest, then write last — CMJ always overwrites a manual entry on the same date
    const cmjSorted = [...jumpRows(currentPlayer, 'CMJ')]
      .filter(c => c.bw > 0 && (!c.type || c.type === 'CMJ'))
      .sort((a,b) => safeParseDate(a.date) - safeParseDate(b.date));
    cmjSorted.forEach(c => { bwByDate[fmtDate(c.date)] = c.bw; });

    // Build a daily label grid for the last 30 days, sorted oldest→newest (left→right)
    const today30 = new Date();
    const day30Labels = [];
    for (let i = 29; i >= 0; i--) {
      const d = new Date(today30); d.setDate(d.getDate() - i);
      day30Labels.push(d.toLocaleDateString('en-US',{month:'short',day:'numeric'}));
    }

    // Find the last date with actual CMJ data — don't forward-fill beyond it
    const lastDataDate = Object.keys(bwByDate).sort((a,b) => {
      const ai = day30Labels.indexOf(a), bi = day30Labels.indexOf(b);
      return (ai<0?-1:ai) - (bi<0?-1:bi);
    }).pop();
    const lastDataIdx = lastDataDate ? day30Labels.indexOf(lastDataDate) : -1;

    // Forward-fill only up to the last actual data point — null beyond it
    let lastBW = null;
    // Seed with any known weight older than 30 days
    Object.entries(bwByDate).forEach(([lbl, val]) => {
      if (!day30Labels.includes(lbl)) lastBW = val;
    });
    const filledData = day30Labels.map((lbl, i) => {
      if (bwByDate[lbl]) lastBW = bwByDate[lbl];
      // Don't extend line beyond the last real data date
      return (lastBW !== null && (lastDataIdx < 0 || i <= lastDataIdx)) ? lastBW : null;
    });
    const hasData = filledData.some(v => v !== null);

    if (hasData) {
      const allLabels = day30Labels;
      const bwValid  = filledData.filter(v=>v!==null);
      const bwAvg    = bwValid.reduce((s,v)=>s+v,0)/bwValid.length;
      const bwMin    = Math.min(...bwValid);
      const bwMax    = Math.max(...bwValid);
      const bwLatest = bwValid[bwValid.length-1];

      // Stat pills
      const statsEl = document.getElementById('bwTrendStats');
      if (statsEl) statsEl.innerHTML =
        `<span style="color:var(--text2);">latest <strong style="color:var(--text);">${bwLatest.toFixed(1)} lbs</strong></span>` +
        `<span>avg <strong style="color:rgba(255,255,255,0.4);">${bwAvg.toFixed(1)}</strong></span>` +
        `<span>range <strong style="color:var(--text3);">${bwMin.toFixed(1)}–${bwMax.toFixed(1)}</strong></span>`;

      const bwOpts = {
        ...cloneOpts(),
        plugins: {
          ...cloneOpts().plugins,
          legend: { display: false },
          annotation: { annotations: {
            avgLine: {
              type:'line', yMin:bwAvg, yMax:bwAvg,
              borderColor:'rgba(255,255,255,0.2)', borderDash:[5,4], borderWidth:1.5,
              label:{ display:true, content:'avg '+bwAvg.toFixed(1),
                position:'start', color:'rgba(255,255,255,0.4)',
                font:{family:'DM Mono',size:9}, backgroundColor:'transparent', padding:2 }
            }
          }}
        },
        scales: {
          x: { grid:{color:'rgba(255,255,255,0.04)'}, ticks:{color:C.text2,font:{family:'DM Mono',size:9}} },
          y: { grid:{color:'rgba(255,255,255,0.05)'}, ticks:{color:C.text2,font:{family:'DM Mono',size:10}},
            min: Math.floor(bwMin - 5), max: Math.ceil(bwMax + 5) }
        }
      };

      mkChart('bwTrendChart', {
        type:'line',
        data:{ labels:allLabels, datasets:[{
          data: filledData,
          borderColor: C.yellow,
          backgroundColor: 'rgba(245,158,11,0.07)',
          fill: true,
          tension: 0.3,
          borderWidth: 2,
          pointRadius: filledData.map((v,i) => bwByDate[allLabels[i]] ? 4 : 0),
          pointBackgroundColor: C.yellow,
          spanGaps: false,
        }]},
        options: bwOpts,
      });
    }
  }

  // ── CMJ Trend Charts — enhanced with avg + PR annotation
  const cmjAll = p.cmjTrends || [];

  const groupMax = (rows) => {
    const byDate = {};
    rows.forEach(c => {
      const key = c.rawDate || c.date;
      if (!byDate[key] || c.jump > byDate[key].jump) byDate[key] = c;
    });
    return Object.values(byDate)
      .filter(c => {
        let yr = 2020;
        if (c.rawDate) { yr = new Date(c.rawDate).getFullYear(); }
        else { const m = (c.date||'').match(/\b(20\d{2})\b/); yr = m ? parseInt(m[1]) : new Date().getFullYear(); }
        if (yr < 2024) return false;
        return cmjInSelectedRange(c.rawDate || c.date);
      })
      .sort((a,b) => safeParseDate(a.rawDate||a.date) - safeParseDate(b.rawDate||b.date));
  };

  const cmjStd = groupMax(cmjAll.filter(c => !c.type || c.type === 'CMJ'));
  const cmjAB  = groupMax(cmjAll.filter(c => c.type === 'ABCMJ'));
  const clStd  = cmjStd.map(c => c.date);
  const clAB   = cmjAB.map(c => c.date);
  renderCMJOverlayChart(cmjStd, cmjAB);

  // Helper: build enhanced chart config with avg line + PR marker + gradient fill
  const mkCMJChart = (id, labels, data, opts={}) => {
    const valid  = data.filter(v => v !== null && v !== undefined && v !== 0);
    if (!valid.length) { if (charts[id]) { charts[id].destroy(); delete charts[id]; } return; }   // don't leave a stale chart up
    const avg    = valid.reduce((s,v)=>s+v,0) / valid.length;
    const pr     = Math.max(...valid);
    const prIdx  = data.indexOf(pr);

    // Point styling: bigger + gold star at PR, smaller elsewhere
    const pointRadius = data.map((v,i) => i === prIdx ? 7 : 3);
    const pointStyle  = data.map((v,i) => i === prIdx ? 'star' : 'circle');
    const pointBg     = data.map((v,i) => i === prIdx ? '#f59e0b' : opts.color || C.blue);
    const pointBorder = data.map((v,i) => i === prIdx ? '#fff' : 'transparent');

    const base = cloneOpts();
    const color = opts.color || C.blue;
    const colorRgb = opts.colorRgb || '59,122,196';

    const config = {
      ...base,
      plugins: {
        ...base.plugins,
        legend: { display: false },
        annotation: { annotations: {
          avgLine: {
            type: 'line', yMin: avg, yMax: avg,
            borderColor: 'rgba(255,255,255,0.2)',
            borderDash: [5, 4], borderWidth: 1.5,
            label: {
              display: true,
              content: 'avg ' + avg.toFixed(1),
              position: 'start',
              color: 'rgba(255,255,255,0.45)',
              font: { family: 'DM Mono', size: 9 },
              backgroundColor: 'transparent', padding: 2,
            }
          },
          prLine: {
            type: 'line', yMin: pr, yMax: pr,
            borderColor: 'rgba(245,158,11,0.35)',
            borderDash: [3, 3], borderWidth: 1,
            label: {
              display: true,
              content: '★ ' + pr.toFixed(1),
              position: 'end',
              color: 'rgba(245,158,11,0.8)',
              font: { family: 'DM Mono', size: 9, weight: '700' },
              backgroundColor: 'transparent', padding: 2,
            }
          },
          // MLB position-group norm band (VALD 2025 report) — js/mlb-norms.js
          ...(opts.norm && typeof mlbChartAnnotations === 'function' ? mlbChartAnnotations(opts.norm, currentPlayer) : {}),
        }}
      },
      scales: {
        ...base.scales,
        x: { ...base.scales?.x, grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: 'rgba(255,255,255,0.3)', font: { family: 'DM Mono', size: 9 }, maxTicksLimit: 12 }},
        y: { ...base.scales?.y, grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: 'rgba(255,255,255,0.35)', font: { family: 'DM Mono', size: 10 }}},
      }
    };

    mkChart(id, {
      type: 'line',
      data: {
        labels,
        datasets: [{
          data,
          borderColor: color,
          backgroundColor: `rgba(${colorRgb},0.06)`,
          fill: true,
          tension: 0.4,
          borderWidth: 2,
          pointRadius, pointStyle, pointBackgroundColor: pointBg,
          pointBorderColor: pointBorder, pointBorderWidth: 2,
          pointHoverRadius: 7,
          spanGaps: false,
        }]
      },
      options: config,
    });

    // Populate stat summary pills next to chart title
    const statsEl = document.getElementById(id.replace('Chart','Stats'));
    if (statsEl && valid.length) {
      const latest = data.filter(v=>v!==null&&v!==undefined&&v!==0).slice(-1)[0];
      const isPR   = latest >= pr;
      statsEl.innerHTML =
        `<span style="color:var(--text2);">latest <strong style="color:${isPR?'#f59e0b':color};">${latest?.toFixed(1)||'—'}</strong>${isPR?' ★':''}</span>` +
        `<span>avg <strong style="color:rgba(255,255,255,0.4);">${avg.toFixed(1)}</strong></span>` +
        `<span style="color:#f59e0b;">PR <strong>${pr.toFixed(1)}</strong></span>` +
        (opts.norm && typeof mlbPill === 'function' ? mlbPill(opts.norm, latest, mlbGroup(currentPlayer)) : '');
    }
  };

  // ── CMJ charts
  mkCMJChart('cmjJumpChart',  clStd, cmjStd.map(c=>c.jump),       {color:C.blue,   colorRgb:'59,122,196', norm:'jh'});
  mkCMJChart('cmjPPBMChart',  clStd, cmjStd.map(c=>c.ppbm),       {color:C.green,  colorRgb:'34,197,94', norm:'ppbm'});
  mkCMJChart('cmjVTOChart',   clStd, cmjStd.map(c=>c.vto||null),  {color:C.cyan,   colorRgb:'6,182,212'});
  mkCMJChart('cmjConcChart',  clStd, cmjStd.map(c=>c.conc),       {color:C.yellow, colorRgb:'245,158,11'});
  mkCMJChart('cmjStiffChart', clStd, cmjStd.map(c=>c.stiff),      {color:C.purple, colorRgb:'168,85,247'});

  // ── P1 / P2 Concentric Impulse (dual line on same chart)
  // Always show charts — use null for sessions without p1/p2 data
  const hasImpulse = true;
  if (hasImpulse) {
    const impulseCanvas = document.getElementById('cmjImpulseChart');
    if (impulseCanvas) {
      mkChart('cmjImpulseChart', {
        type:'line',
        data:{ labels: clStd, datasets:[
          { label:'P1 Impulse (N·s)', data: cmjStd.map(c=>c.p1||null),
            borderColor:'#22c55e', backgroundColor:'rgba(34,197,94,0.08)',
            pointRadius:3, borderWidth:2, tension:0.3, spanGaps:true },
          { label:'P2 Impulse (N·s)', data: cmjStd.map(c=>c.p2||null),
            borderColor:'#f59e0b', backgroundColor:'rgba(245,158,11,0.08)',
            pointRadius:3, borderWidth:2, tension:0.3, spanGaps:true },
        ]},
        options:{ ...cloneOpts(), scales:{
          x:{ grid:{color:C.border}, ticks:{color:C.text2,font:{family:"DM Mono",size:10}} },
          y:{ grid:{color:C.border}, ticks:{color:C.text2,font:{family:"DM Mono",size:10}} }
        }}
      });
      // Stats
      const p1vals = cmjStd.map(c=>c.p1).filter(Boolean);
      const p2vals = cmjStd.map(c=>c.p2).filter(Boolean);
      const statsEl = document.getElementById('cmjImpulseStats');
      if (statsEl && p1vals.length) {
        const latP1 = p1vals[p1vals.length-1], latP2 = p2vals[p2vals.length-1]||0;
        statsEl.innerHTML = `<span style="color:#22c55e;">P1 <strong>${latP1.toFixed(1)}</strong></span> <span style="color:#f59e0b;margin-left:8px;">P2 <strong>${latP2.toFixed(1)}</strong></span>`;
      }
    }
  }

  // ── RSI-Modified
  const hasRsi = true;
  if (hasRsi) {
    mkCMJChart('cmjRsiChart', clStd, cmjStd.map(c=>c.rsiMod||null), {color:'#06b6d4', colorRgb:'6,182,212', norm:'rsi'});
    const rsiVals = cmjStd.map(c=>c.rsiMod).filter(Boolean);
    const rsiStats = document.getElementById('cmjRsiStats');
    if (rsiStats && rsiVals.length) {
      const lat = rsiVals[rsiVals.length-1];
      const avg = rsiVals.reduce((a,b)=>a+b,0)/rsiVals.length;
      const pr  = Math.max(...rsiVals);
      rsiStats.innerHTML = `<span style="color:var(--text2);">latest <strong style="color:#06b6d4;">${lat.toFixed(2)}</strong></span> <span>avg <strong style="color:rgba(255,255,255,0.4);">${avg.toFixed(2)}</strong></span> <span style="color:#f59e0b;">PR <strong>${pr.toFixed(2)}</strong></span> ` + (typeof mlbPill === 'function' ? mlbPill('rsi', lat, mlbGroup(currentPlayer)) : '');
    }
  }

  // ── ABCMJ charts
  mkCMJChart('abcmjJumpChart', clAB, cmjAB.map(c=>c.jump),       {color:'rgba(239,68,68,0.9)',  colorRgb:'239,68,68'});
  mkCMJChart('abcmjPPBMChart', clAB, cmjAB.map(c=>c.ppbm),       {color:'rgba(245,158,11,0.9)',colorRgb:'245,158,11'});
  mkCMJChart('abcmjVTOChart',  clAB, cmjAB.map(c=>c.vto||null),  {color:'rgba(6,182,212,0.9)', colorRgb:'6,182,212'});
  // ACWR chart — sourced from p.recentGames (reliably current no matter
  // which daily import path was used), not the statcast-only store, which
  // was cutting this chart off wherever statcast-specific imports last ran
  // even while everything else on screen kept updating fine.
  const acwrRowsForChart = p.recentGames
    .filter(g => g.date)
    .map(g => ({ date: g.date, heDist: g.he||0, dist: g.dist||0 }))
    .sort((a,b) => safeParseDate(a.date) - safeParseDate(b.date));

  let ac;
  if (acwrRowsForChart.length >= 1) {
    const displayRows = acwrRowsForChart.slice(-20); // last 20 games
    ac = displayRows.map(r => {
      const res = calcACWR(acwrRowsForChart, safeParseDate(r.date));
      return { date:fmtDate(r.date), he:res.heAcwr, td:res.tdAcwr, comb:res.acwr };
    });
  } else {
    ac = p.acwrHistory || [];
  }

  const al = ac.map(a=>a.date);
  mkChart('acwrChart',{type:'line',data:{labels:al,datasets:[
    {label:'HE ACWR',data:ac.map(a=>a.he),borderColor:C.red,tension:0.4,pointRadius:3},
    {label:'TD ACWR',data:ac.map(a=>a.td),borderColor:C.blue,tension:0.4,pointRadius:3},
    {label:'Flag (worse of HE/TD)',data:ac.map(a=>a.comb),borderColor:C.green,tension:0.4,pointRadius:3,borderDash:[4,4]},
  ]},options:{...cloneOpts(),
    scales:{...cloneOpts().scales,y:{...cloneOpts().scales.y,min:0.5,max:1.7,grid:{color:C.border},ticks:{color:C.text2,font:{family:'DM Mono',size:10}}}},
    plugins:{...cloneOpts().plugins,annotation:{annotations:{
      greenHigh: {type:'line',yMin:1.15,yMax:1.15,borderColor:'rgba(34,197,94,0.5)',borderDash:[4,4],borderWidth:1,label:{display:true,content:'1.15',position:'end',color:'rgba(34,197,94,0.8)',font:{size:9}}},
      greenLow:  {type:'line',yMin:0.85,yMax:0.85,borderColor:'rgba(34,197,94,0.5)',borderDash:[4,4],borderWidth:1,label:{display:true,content:'0.85',position:'end',color:'rgba(34,197,94,0.8)',font:{size:9}}},
      redHigh:   {type:'line',yMin:1.25,yMax:1.25,borderColor:'rgba(239,68,68,0.5)', borderDash:[4,4],borderWidth:1,label:{display:true,content:'1.25',position:'end',color:'rgba(239,68,68,0.8)', font:{size:9}}},
      redLow:    {type:'line',yMin:0.75,yMax:0.75,borderColor:'rgba(239,68,68,0.5)', borderDash:[4,4],borderWidth:1,label:{display:true,content:'0.75',position:'end',color:'rgba(239,68,68,0.8)', font:{size:9}}},
      greenZone: {type:'box',yMin:0.85,yMax:1.15,backgroundColor:'rgba(34,197,94,0.06)',borderWidth:0},
      yellowZoneHigh:{type:'box',yMin:1.15,yMax:1.25,backgroundColor:'rgba(245,158,11,0.08)',borderWidth:0},
      yellowZoneLow: {type:'box',yMin:0.75,yMax:0.85,backgroundColor:'rgba(245,158,11,0.08)',borderWidth:0},
    }}}}});

  // Speed + HE
  mkTrendChart('speedChart', labels, [{label:'Top Speed (ft/s)', data:games.map(g=>nz(g.speed)), borderColor:C.yellow, backgroundColor:'rgba(245,158,11,0.08)', fill:true}]);
  mkChart('heChart',{type:'bar',data:{labels,datasets:[
    {label:'Total Dist (ft)', data:games.map(g=>g.dist||0), backgroundColor:'rgba(59,122,196,0.35)', borderColor:'rgba(59,122,196,0.8)', borderWidth:1},
    {label:'HE Dist (ft)',    data:games.map(g=>g.he||0),   backgroundColor:'rgba(204,52,51,0.55)',  borderColor:C.red,                   borderWidth:1},
  ]},options:{...cloneOpts(),plugins:{...cloneOpts().plugins,legend:{display:true,labels:{color:C.text2,font:{family:'DM Mono',size:10}}}}}});

  // ── Swing Workload 30-day chart
  renderSwingWorkloadChart();
}

// ══════════════════════════════════════════════
// WELLNESS
// ══════════════════════════════════════════════

function renderSwingWorkloadChart() {
  const canvas = document.getElementById('swingWorkloadChart');
  if (!canvas) return;

  const SWING_NUM = { low:1, normal:2, high:3, extreme:4 };
  const SWING_COLORS = { 1:'#3B7AC4', 2:'#22c55e', 3:'#f59e0b', 4:'#ef4444' };

  // Build 30-day window
  const today = new Date();
  const labels = [];
  const data   = [];
  const pointColors = [];
  const pointRadii  = [];

  for (let i = 29; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const dateStr = d.toLocaleDateString('en-US', {month:'short', day:'numeric'});
    labels.push(dateStr);

    const entry = (wellnessLog[currentPlayer] || []).find(w => w.date === dateStr);
    const swVal = entry && entry.swingWorkload ? SWING_NUM[entry.swingWorkload] : null;
    data.push(swVal);
    pointColors.push(swVal ? SWING_COLORS[swVal] : 'transparent');
    pointRadii.push(swVal ? 8 : 0);
  }

  const C = getCSSColors ? getCSSColors() : { text2:'rgba(255,255,255,0.5)', bg2:'#111318' };

  mkChart('swingWorkloadChart', {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'Swing Workload',
        data,
        backgroundColor: data.map(v => ({
          1:'rgba(59,122,196,0.7)',
          2:'rgba(34,197,94,0.7)',
          3:'rgba(245,158,11,0.7)',
          4:'rgba(239,68,68,0.7)',
        }[v] || 'transparent')),
        borderColor: data.map(v => ({
          1:'#3B7AC4', 2:'#22c55e', 3:'#f59e0b', 4:'#ef4444',
        }[v] || 'transparent')),
        borderWidth: 1,
        borderRadius: 4,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: function(ctx) {
              return { 1:'📉 Low', 2:'⚾ Normal', 3:'📈 High', 4:'🔥 Extreme' }[ctx.raw] || '';
            }
          }
        }
      },
      scales: {
        x: { ticks: { color:'rgba(255,255,255,0.4)', font:{ family:'DM Mono', size:9 }, maxRotation:45 }, grid: { display:false } },
        y: {
          min: 0.5, max: 4.5,
          ticks: {
            color: 'rgba(255,255,255,0.5)',
            font: { family:'DM Mono', size:10 },
            stepSize: 1,
            callback: function(v) {
              return { 1:'📉 Low', 2:'⚾ Normal', 3:'📈 High', 4:'🔥 Extreme' }[v] || '';
            }
          },
          grid: { color:'rgba(255,255,255,0.05)' }
        }
      }
    }
  });
}


function populateBWInput() {
  // Show last known BW as a label but leave input BLANK
  // so we don't accidentally save a pre-filled value as a manual entry
  const latestBW = getLatestBW(currentPlayer);
  const bwInput  = document.getElementById('bwInput');
  const bwLabel  = document.getElementById('bwLatestLabel');
  if (bwInput) bwInput.value = ''; // always blank — user types only if updating
  if (bwLabel) {
    bwLabel.textContent = latestBW
      ? 'Last CMJ: ' + latestBW.toFixed(1) + ' lbs'
      : 'No CMJ weight on record';
  }
}





// ── SINGLE SOURCE OF TRUTH for the green/yellow/red light everywhere it appears ──
// The ribbon, Team Summary, Dashboard hero, and Daily Brief used to each compute
// their own version of this (readiness+ACWR only / strain only / ACWR+strain
// only), with different thresholds AND different underlying data sources for
// strain — so the same player at the same moment could show a different color
// on each page. This is the one function all four now call.
function getAthleteStatus(playerName) {
  var p = PLAYERS[playerName];
  var none = { status: 'NODATA', acwr: 1.0, heAcwr: 1.0, tdAcwr: 1.0, strain: 0, monotony: 0, weeklyHE: 0, reasons: ['no load data'], refDate: null, hasData: false };
  if (!p) return none;

  var live = computeLiveACWR(playerName);
  if (!live) return none;
  var ms = computeMonotonyStrain(playerName);
  var strain = ms.strain || 0;
  var thr = strainThresholds(playerName);
  var base = { acwr: live.acwr, heAcwr: live.heAcwr, tdAcwr: live.tdAcwr, strain: strain, monotony: ms.monotony, weeklyHE: ms.weeklyHE, refDate: live.refDate, strainThr: thr, hasData: true };

  // Stale data is treated as no data for the status light — an athlete who
  // hasn't logged anything in 2+ weeks shouldn't show as green/optimal.
  var age = daysSinceLoadData(playerName);
  if (age !== null && age > STALE_DATA_DAYS) {
    var s = playerLoadSeries(playerName);
    return Object.assign(base, { status: 'NODATA', reasons: ['no load data since ' + fmtDate(new Date(s.last))] });
  }

  // Readiness (wellness check-in based) intentionally excluded — the
  // Wellness screen that fed it was removed. Status = ACWR (each stream
  // checked on its own) + strain vs. the athlete's own baseline.
  var redReasons = [], yellowReasons = [];
  [['HE', live.heAcwr], ['TD', live.tdAcwr]].forEach(function(x) {
    var lbl = x[0], v = x[1];
    if (v > 1.25) redReasons.push(lbl + ' ACWR high (' + v.toFixed(2) + ')');
    else if (v < 0.75) redReasons.push(lbl + ' ACWR low (' + v.toFixed(2) + ')');
    else if (v > ACWR_GREEN_HI) yellowReasons.push(lbl + ' ACWR elevated (' + v.toFixed(2) + ')');
    else if (v < ACWR_GREEN_LO) yellowReasons.push(lbl + ' ACWR low (' + v.toFixed(2) + ')');
  });
  if (strain > thr.red) redReasons.push('strain high (' + strain.toLocaleString() + (thr.individual ? ' vs his normal ~' + thr.mean.toLocaleString() : '') + ')');
  else if (strain > thr.yellow) yellowReasons.push('strain elevated (' + strain.toLocaleString() + (thr.individual ? ' vs his normal ~' + thr.mean.toLocaleString() : '') + ')');

  var status = redReasons.length ? 'RED' : yellowReasons.length ? 'YELLOW' : 'GREEN';
  var reasons = redReasons.length ? redReasons : yellowReasons;
  return Object.assign(base, { status: status, reasons: reasons });
}
function athleteStatusClass(status) { return status === 'GREEN' ? 'green' : status === 'RED' ? 'red' : status === 'NODATA' ? 'nodata' : 'yellow'; }
function athleteStatusColorVar(status) { return status === 'GREEN' ? 'var(--green)' : status === 'RED' ? 'var(--red)' : status === 'NODATA' ? 'var(--text3)' : 'var(--yellow)'; }

// ── SWING WORKLOAD TRACKING ───────────────────────────────────
const SWING_VALS = { 1:'low', 2:'normal', 3:'high', 4:'extreme' };
const SWING_DISPLAY = {
  low:     { label:'📉 Low',     color:'var(--blue)',   pct:'16%'  },
  normal:  { label:'⚾ Normal',  color:'var(--green)',  pct:'49%'  },
  high:    { label:'📈 High',    color:'var(--yellow)', pct:'83%'  },
  extreme: { label:'🔥 Extreme', color:'var(--red)',    pct:'100%' },
};

function updateSwingSlider(val) {
  var key = SWING_VALS[val] || 'normal';
  var sw  = SWING_DISPLAY[key];
  var valEl  = document.getElementById('swingVal');
  var fillEl = document.getElementById('swingFill');
  if (valEl)  { valEl.textContent = sw.label; valEl.style.color = sw.color; }
  if (fillEl) { fillEl.style.width = sw.pct; fillEl.style.background = sw.color; }
}

function getSwingWorkloadFromSlider() {
  var inp = document.getElementById('swingInput');
  return SWING_VALS[inp ? inp.value : 2] || 'normal';
}



