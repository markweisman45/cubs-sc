// js/app/09-speed.js — part 9 of 21 of the dashboard core, split out of index.html
// Load order matters: index.html loads js/app/01 … 21 in order, where the inline script used to be.
// ══════════════════════════════════════════════════════════════════════════════
// HE RUNS MODULE
// ══════════════════════════════════════════════════════════════════════════════

var HE_RUNS_KEY = 'cubs_sc_he_runs_v1';
var heRunsData  = {}; // { playerName: [{date, context, position, inning, outs, baseState, speed, dist, burst, firstStep, link}] }
var heSortCol   = 'date';
var heSortDir   = -1; // -1 = desc
var heTopOnly   = false;

function loadHERuns() {
  var r = loadHERunsCore.apply(this, arguments);
  Hooks.emit('data:heRunsLoaded');
  return r;
}
function loadHERunsCore() {
  try {
    var stored = localStorage.getItem(HE_RUNS_KEY);
    if (stored) heRunsData = JSON.parse(stored);
  } catch(e) {}
}

function saveHERuns() {
  var r = saveHERunsCore.apply(this, arguments);
  Hooks.emit('data:heRunsSaved');
  return r;
}
function saveHERunsCore() {
  lsSave(HE_RUNS_KEY, JSON.stringify(heRunsData), 'HE runs');
  if (typeof syncToSupabase === 'function') setTimeout(syncToSupabase, 1000);
}

function handleHERunsUpload(input) {
  var file = input.files[0]; if (!file) return;
  var status = document.getElementById('he-upload-status');
  if (status) status.textContent = 'Parsing...';
  var reader = new FileReader();
  reader.onload = function(e) {
    try {
      var lines = e.target.result.split('\n');
      var headers = lines[0].split(',').map(function(h){ return h.trim(); });
      var parsed = 0;
      for (var i=1; i<lines.length; i++) {
        var line = lines[i].trim(); if (!line) continue;
        // Handle quoted fields
        var cols = []; var cur = ''; var inQ = false;
        for (var c=0; c<line.length; c++) {
          if (line[c]==='"') { inQ=!inQ; }
          else if (line[c]===','&&!inQ) { cols.push(cur.trim()); cur=''; }
          else { cur+=line[c]; }
        }
        cols.push(cur.trim());
        var row = {};
        headers.forEach(function(h,idx){ row[h] = (cols[idx]||'').trim(); });
        var name = resolveRosterName(row['Player']||'');
        if (!name) continue;
        var date = row['Game Date']||'';
        var run = {
          date:     date,
          link:     row['Play Link']||'',
          pos:      row['Position']||'',
          inning:   row['Inning']||'',
          outs:     row['Outs']||'',
          base:     row['Base State']||'',
          context:  row['Play Context']||'',
          dist:     parseFloat(row['Distance Covered (ft)'])||0,
          speed:    parseFloat(row['Top Speed (ft/s)'])||0,
          burst:    parseFloat(row['Burst (ft)'])||0,
          step:     row['1st Step (s)']||'',
        };
        if (!run.speed || !run.date) continue;
        if (!heRunsData[name]) heRunsData[name] = [];
        heRunsData[name].push(run);
        parsed++;
      }
      // Dedup by date+link
      Object.keys(heRunsData).forEach(function(name) {
        var seen = new Set();
        heRunsData[name] = heRunsData[name].filter(function(r) {
          var key = r.date+'|'+r.link+'|'+r.speed;
          if (seen.has(key)) return false;
          seen.add(key); return true;
        }).sort(function(a,b){ return safeParseDate(b.date)-safeParseDate(a.date); });
      });
      saveHERuns();
      if (status) status.textContent = '✅ Loaded '+parsed+' runs';
      renderHERuns();
    } catch(err) {
      if (status) status.textContent = '❌ Error: '+err.message;
      console.error(err);
    }
  };
  reader.readAsText(file);
}

// ══════════════════════════════════════════════════════════════════════════════
// SPRINT PROFILE
// ══════════════════════════════════════════════════════════════════════════════

var sprintFilter = 'all';

function classifyRun(run) {
  var pos = (run.pos||'').toLowerCase();
  var ctx = (run.context||'').toLowerCase();
  // Fielding: outfield/infield positions
  if (pos.includes('field')||pos.includes('base')||pos.includes('short')||pos.includes('catcher')||pos.includes('pitcher')) return 'fld';
  // Curved: baserunning
  if (pos.includes('runner')||ctx.includes('from first')||ctx.includes('from second')||ctx.includes('from third')||
      ctx.includes('first to')||ctx.includes('second to')||ctx.includes('third to')||ctx.includes('sb')||
      ctx.includes('tag')||ctx.includes('rounding')) return 'cur';
  // Straight: batter
  if (pos.includes('batter')) return 'str';
  return 'other';
}

function sprintToggle(type) {
  sprintFilter = type;
  document.querySelectorAll('.sp-btn').forEach(function(b){
    b.style.fontWeight = '400';
    b.style.opacity = '0.6';
  });
  var active = document.getElementById('sp-'+type);
  if (active) { active.style.fontWeight = '700'; active.style.opacity = '1'; }
  renderSprintProfile();
}

// ── BURST SCORE ANALYSIS ──────────────────────────────────────────────────────
// ══ SPEED TREND + 1RM + PDF ══
function renderSpeedTrend() {
  var runs = (heRunsData[currentPlayer]||[]).filter(function(r){ return r.speed>0 && r.date; });
  if (speedTrendType!=='all') runs = runs.filter(function(r){ return classifyRun(r)===speedTrendType; });
  // Respect the main Year filter too — previously this chart always pooled
  // every year's data regardless of what was selected up top, which is why
  // it never visibly changed even though the summary cards did.
  var yearFlt = (document.getElementById('he-year-filter')||{}).value || 'all';
  if (yearFlt !== 'all') runs = runs.filter(function(r){ var d=safeParseDate(r.date); return d && String(d.getFullYear())===yearFlt; });
  if (!runs.length) return;
  if (speedTrendYearCompare) { renderSpeedTrendYearCompare(runs); return; }
  var groups = {};
  runs.forEach(function(r) {
    var d = safeParseDate(r.date);
    var key;
    if (speedTrendGrouping==='week') {
      var jan1=new Date(d.getFullYear(),0,1);
      var week=Math.ceil((((d-jan1)/86400000)+jan1.getDay()+1)/7);
      key=d.getFullYear()+'-W'+String(week).padStart(2,'0');
    } else { key=d.toLocaleDateString('en-US',{month:'short',year:'numeric'}); }
    if (!groups[key]) groups[key]=[];
    groups[key].push(r.speed);
  });
  var labels=Object.keys(groups).sort();
  var p90Data=labels.map(function(k){return p90(groups[k]);});
  var maxData=labels.map(function(k){return Math.max.apply(null,groups[k]);});
  var avgData=labels.map(function(k){return avg(groups[k]);});
  var countData=labels.map(function(k){return groups[k].length;});
  var n=p90Data.length,sx=0,sy=0,sxy=0,sx2=0;
  p90Data.forEach(function(v,i){sx+=i;sy+=v;sxy+=i*v;sx2+=i*i;});
  var slope=(n*sxy-sx*sy)/(n*sx2-sx*sx);
  var intercept=(sy-slope*sx)/n;
  var trendData=p90Data.map(function(_,i){return parseFloat((slope*i+intercept).toFixed(3));});
  var ctx=document.getElementById('speedTrendChart'); if(!ctx) return;
  if(ctx._chart) ctx._chart.destroy();
  ctx._chart=new Chart(ctx,{type:'line',data:{labels:labels,datasets:[
    {label:'90th Pct',data:p90Data,borderColor:'#f59e0b',backgroundColor:'rgba(245,158,11,0.1)',pointRadius:5,borderWidth:2,tension:0.3,fill:true,order:2},
    {label:'Max',data:maxData,borderColor:'rgba(239,68,68,0.5)',backgroundColor:'transparent',pointRadius:2,borderWidth:1,borderDash:[4,4],order:3},
    {label:'Avg',data:avgData,borderColor:'rgba(34,197,94,0.5)',backgroundColor:'transparent',pointRadius:2,borderWidth:1,borderDash:[4,4],order:3},
    {label:'Trend',data:trendData,borderColor:'rgba(167,139,250,0.8)',backgroundColor:'transparent',pointRadius:0,borderWidth:2,borderDash:[6,3],order:1},
  ]},options:{responsive:true,maintainAspectRatio:false,
    plugins:{legend:{labels:{color:'#94a3b8',font:{size:10},boxWidth:10}},tooltip:{callbacks:{afterBody:function(items){return 'Runs: '+countData[items[0].dataIndex];}}}},
    scales:{x:{ticks:{color:'#94a3b8',font:{size:9},maxRotation:45},grid:{color:'rgba(255,255,255,0.05)'}},y:{title:{display:true,text:'Speed (ft/s)',color:'#94a3b8',font:{size:10}},ticks:{color:'#94a3b8',font:{size:10}},grid:{color:'rgba(255,255,255,0.05)'}}}
  }});
  var insEl=document.getElementById('speed-trend-insights');
  if(insEl&&p90Data.length>=2){
    var change=p90Data[p90Data.length-1]-p90Data[0];
    var trendDir=slope>0.02?'📈 Improving':slope<-0.02?'📉 Declining':'➡️ Stable';
    var trendColor=slope>0.02?'var(--green)':slope<-0.02?'var(--red)':'var(--text3)';
    var bestWeek=labels[p90Data.indexOf(Math.max.apply(null,p90Data))];
    insEl.innerHTML=[
      {label:'Season Trend',val:trendDir,color:trendColor},
      {label:'Season Change',val:(change>=0?'+':'')+change.toFixed(2)+' ft/s',color:change>=0?'var(--green)':'var(--red)'},
      {label:'Peak Period',val:bestWeek,color:'#f59e0b'},
      {label:'Total HE Runs',val:runs.length,color:'var(--text2)'},
    ].map(function(c){return '<div class="card" style="padding:10px;text-align:center;"><div style="font-size:16px;font-weight:700;color:'+c.color+';font-family:\'DM Mono\',monospace;">'+c.val+'</div><div style="font-size:9px;color:var(--text3);text-transform:uppercase;letter-spacing:.4px;margin-top:2px;">'+c.label+'</div></div>';}).join('');
  }
}

var speedTrendGrouping='week';
var speedTrendYearCompare=false;
var speedTrendType='all'; // 'all' | 'str' (linear) | 'cur' (curved) | 'fld' (fielding)
var SPEED_TREND_YEAR_COLORS=['#f59e0b','#3b82f6','#22c55e','#ec4899','#a78bfa','#06b6d4'];

function speedTrendSetType(t){
  speedTrendType=t;
  document.querySelectorAll('.stt-btn').forEach(function(b){
    var active = b.id === 'stt-'+t;
    b.style.background = active ? 'rgba(148,163,184,0.15)' : 'transparent';
    b.style.color = active ? '#94a3b8' : 'var(--text3)';
    b.style.fontWeight = active ? '700' : '400';
    b.style.borderColor = active ? 'rgba(148,163,184,0.4)' : 'var(--border2)';
  });
  renderSpeedTrend();
}

function speedTrendToggleYearCompare(){
  speedTrendYearCompare=!speedTrendYearCompare;
  var btn=document.getElementById('stg-yearcompare');
  if(btn){
    btn.style.background=speedTrendYearCompare?'rgba(96,165,250,0.2)':'transparent';
    btn.style.color=speedTrendYearCompare?'#60a5fa':'#60a5fa';
    btn.style.fontWeight=speedTrendYearCompare?'700':'600';
  }
  // Week/Month grouping only applies to the single-line view — hide while comparing years
  var weekBtn=document.getElementById('stg-week'), monthBtn=document.getElementById('stg-month');
  if(weekBtn) weekBtn.style.display=speedTrendYearCompare?'none':'inline-block';
  if(monthBtn) monthBtn.style.display=speedTrendYearCompare?'none':'inline-block';
  renderSpeedTrend();
}

// Year-over-year comparison: one line per year, aligned by month-of-year
// (Jan-Dec on the x-axis regardless of which calendar year each point is
// actually from), so e.g. May 2024 sits directly above May 2025.
function renderSpeedTrendYearCompare(runs){
  var MONTHS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  function p90(arr){ if(!arr.length) return null; var s=arr.slice().sort(function(a,b){return a-b;}); return s[Math.floor(s.length*0.9)]; }

  var byYear={};
  runs.forEach(function(r){
    var d=safeParseDate(r.date);
    if(!d||isNaN(d.getTime())) return;
    var yr=d.getFullYear(), mo=d.getMonth();
    if(!byYear[yr]) byYear[yr]=MONTHS.map(function(){return [];});
    byYear[yr][mo].push(r.speed);
  });
  var years=Object.keys(byYear).sort();

  var ctx=document.getElementById('speedTrendChart'); if(!ctx) return;
  if(ctx._chart) ctx._chart.destroy();

  var datasets=years.map(function(yr,i){
    var color=SPEED_TREND_YEAR_COLORS[i%SPEED_TREND_YEAR_COLORS.length];
    return {
      label:yr,
      data:byYear[yr].map(function(arr){return p90(arr);}),
      borderColor:color,
      backgroundColor:color+'1A',
      pointRadius:4, pointHoverRadius:7, borderWidth:2, tension:0.3, spanGaps:true, fill:false,
    };
  });

  ctx._chart=new Chart(ctx,{type:'line',data:{labels:MONTHS,datasets:datasets},options:{
    responsive:true,maintainAspectRatio:false,
    plugins:{legend:{labels:{color:'#94a3b8',font:{size:10},boxWidth:10}}},
    scales:{
      x:{ticks:{color:'#94a3b8',font:{size:9}},grid:{color:'rgba(255,255,255,0.05)'}},
      y:{title:{display:true,text:'90th Pct Speed (ft/s)',color:'#94a3b8',font:{size:10}},ticks:{color:'#94a3b8',font:{size:10}},grid:{color:'rgba(255,255,255,0.05)'}}
    }
  }});

  var insEl=document.getElementById('speed-trend-insights');
  if(insEl){
    insEl.innerHTML=years.map(function(yr){
      var allSpeeds=byYear[yr].flat();
      var p=p90(allSpeeds)||0;
      return '<div class="card" style="padding:10px;text-align:center;"><div style="font-size:16px;font-weight:700;color:'+SPEED_TREND_YEAR_COLORS[years.indexOf(yr)%SPEED_TREND_YEAR_COLORS.length]+';font-family:\'DM Mono\',monospace;">'+p.toFixed(2)+'</div><div style="font-size:9px;color:var(--text3);text-transform:uppercase;letter-spacing:.4px;margin-top:2px;">'+yr+' · 90th Pct (n='+allSpeeds.length+')</div></div>';
    }).join('');
  }
}

function speedTrendGroup(g){
  speedTrendGrouping=g;
  document.getElementById('stg-week').style.cssText+=(g==='week'?';background:rgba(245,158,11,0.2);color:#f59e0b;font-weight:700;':';background:transparent;color:var(--text3);font-weight:400;');
  document.getElementById('stg-month').style.cssText+=(g==='month'?';background:rgba(245,158,11,0.2);color:#f59e0b;font-weight:700;':';background:transparent;color:var(--text3);font-weight:400;');
  renderSpeedTrend();
}

// 1RM Tracker
var ORM_KEY='cubs_sc_orm_v1';
var ormData={};
function loadORM(){try{var s=localStorage.getItem(ORM_KEY);if(s)ormData=JSON.parse(s);}catch(e){}}
function saveORM(){lsSave(ORM_KEY, JSON.stringify(ormData), '1RM log'); if(typeof syncToSupabase==='function')setTimeout(syncToSupabase,1000);}
function epley(w,r){return r===1?w:Math.round(w*(1+r/30));}

function logORM(){
  var date=document.getElementById('orm-date').value;
  var exercise=document.getElementById('orm-exercise').value.trim();
  var weight=parseFloat(document.getElementById('orm-weight').value);
  var reps=parseInt(document.getElementById('orm-reps').value)||1;
  var notes=document.getElementById('orm-notes').value.trim();
  if(!date||!exercise||!weight){showStatus('⚠️ Fill in date, exercise and weight');return;}
  if(!ormData[currentPlayer])ormData[currentPlayer]=[];
  var est1rm=epley(weight,reps);
  ormData[currentPlayer].push({date,exercise,weight,reps,est1rm,notes});
  ormData[currentPlayer].sort(function(a,b){return new Date(a.date)-new Date(b.date);});
  saveORM();
  document.getElementById('orm-exercise').value='';
  document.getElementById('orm-weight').value='';
  document.getElementById('orm-reps').value='1';
  document.getElementById('orm-notes').value='';
  var st=document.getElementById('orm-status');
  if(st){st.textContent='✅ Logged: '+exercise+' — Est 1RM: '+est1rm+' lbs';setTimeout(function(){st.textContent='';},3000);}
  renderORMDashboard();
}

function deleteORM(idx){if(!ormData[currentPlayer])return;ormData[currentPlayer].splice(idx,1);saveORM();renderORMDashboard();}

function renderORMDashboard(){
  var entries=ormData[currentPlayer]||[];
  var athEl=document.getElementById('orm-athlete');if(athEl)athEl.textContent=currentPlayer||'';
  var dateEl=document.getElementById('orm-date');
  if(dateEl&&!dateEl.value)dateEl.value=localISODate();
  var exercises=[...new Set(entries.map(function(e){return e.exercise;}))].sort();
  var sel=document.getElementById('orm-view-exercise');
  if(sel){var cur=sel.value;sel.innerHTML='<option value="">Select exercise...</option>'+exercises.map(function(e){return '<option value="'+e+'"'+(e===cur?' selected':'')+'>'+e+'</option>';}).join('');}
  var prEl=document.getElementById('orm-pr-cards');
  if(prEl){
    var prs={};entries.forEach(function(e){if(!prs[e.exercise]||e.est1rm>prs[e.exercise].est1rm)prs[e.exercise]=e;});
    prEl.innerHTML=Object.entries(prs).sort(function(a,b){return b[1].est1rm-a[1].est1rm;}).slice(0,8).map(function(kv){
      return '<div class="card" style="padding:10px;text-align:center;"><div style="font-size:9px;color:var(--text3);text-transform:uppercase;letter-spacing:.4px;margin-bottom:4px;">'+kv[0]+'</div><div style="font-size:20px;font-weight:700;color:#22c55e;font-family:\'DM Mono\',monospace;">'+kv[1].est1rm+'</div><div style="font-size:9px;color:var(--text3);">lbs · '+fmtDate(kv[1].date)+'</div></div>';
    }).join('');
  }
  renderORMChart();renderORMTable(entries);
}

function renderORMChart(){
  var exercise=(document.getElementById('orm-view-exercise')||{}).value||'';
  var entries=(ormData[currentPlayer]||[]).filter(function(e){return e.exercise===exercise;});
  var ctx=document.getElementById('ormChart');if(!ctx)return;
  if(ctx._chart)ctx._chart.destroy();if(!entries.length)return;
  var labels=entries.map(function(e){return fmtDate(e.date);});
  var rm1Data=entries.map(function(e){return e.est1rm;});
  var wtData=entries.map(function(e){return e.weight;});
  var maxRM=Math.max.apply(null,rm1Data);
  ctx._chart=new Chart(ctx,{type:'line',data:{labels,datasets:[
    {label:'Est 1RM',data:rm1Data,borderColor:'#22c55e',backgroundColor:'rgba(34,197,94,0.1)',pointRadius:rm1Data.map(function(v){return v===maxRM?8:4;}),pointBackgroundColor:rm1Data.map(function(v){return v===maxRM?'#f59e0b':'#22c55e';}),borderWidth:2,tension:0.3,fill:true,order:1},
    {label:'Working Weight',data:wtData,borderColor:'rgba(99,102,241,0.6)',backgroundColor:'transparent',pointRadius:3,borderWidth:1,borderDash:[4,4],order:2},
  ]},options:{responsive:true,maintainAspectRatio:false,
    plugins:{legend:{labels:{color:'#94a3b8',font:{size:10},boxWidth:10}}},
    scales:{x:{ticks:{color:'#94a3b8',font:{size:10},maxRotation:45},grid:{color:'rgba(255,255,255,0.05)'}},y:{title:{display:true,text:'lbs',color:'#94a3b8',font:{size:10}},ticks:{color:'#94a3b8',font:{size:10}},grid:{color:'rgba(255,255,255,0.05)'}}}
  }});
}

function renderORMTable(entries){
  var tbody=document.getElementById('orm-tbody');if(!tbody)return;
  var byEx=(document.getElementById('orm-view-exercise')||{}).value;
  var filtered=byEx?entries.filter(function(e){return e.exercise===byEx;}):entries;
  var sorted=filtered.slice().sort(function(a,b){return new Date(b.date)-new Date(a.date);});
  var prs={};entries.forEach(function(e){if(!prs[e.exercise]||e.est1rm>prs[e.exercise])prs[e.exercise]=e.est1rm;});
  tbody.innerHTML=sorted.map(function(e){
    var isPR=e.est1rm===prs[e.exercise];
    return '<tr style="border-bottom:1px solid var(--border);"><td style="padding:6px 8px;color:var(--text2);">'+fmtDate(e.date)+'</td><td style="padding:6px 8px;color:#fff;font-weight:600;">'+e.exercise+'</td><td style="padding:6px 8px;text-align:right;">'+e.weight+'</td><td style="padding:6px 8px;text-align:right;">'+e.reps+'</td><td style="padding:6px 8px;text-align:right;font-weight:700;color:'+(isPR?'#f59e0b':'#22c55e')+';">'+e.est1rm+(isPR?' ★':'')+'</td><td style="padding:6px 8px;color:var(--text3);font-size:10px;">'+e.notes+'</td><td style="padding:6px 8px;"><button onclick="deleteORM('+entries.indexOf(e)+')" style="background:none;border:none;color:var(--text3);cursor:pointer;">✕</button></td></tr>';
  }).join('');
}

// PDF Export
function exportPlayerPDF(){
  var p=PLAYERS[currentPlayer];if(!p)return;

  // ── Data gathering ──────────────────────────────────────────────────────────
  var ms=computeMonotonyStrain(currentPlayer);
  var cmjTrends=(p.cmjTrends||[]).filter(function(c){return !c.type||c.type==='CMJ';});
  var abTrends=(p.cmjTrends||[]).filter(function(c){return c.type==='ABCMJ';});
  var lastCMJ=cmjTrends.length?cmjTrends[cmjTrends.length-1]:{};
  var cmj30=cmjTrends.slice(-30);
  function cmjAvg(field){return cmj30.length>3?cmj30.reduce(function(s,c){return s+(c[field]||0);},0)/cmj30.length:0;}
  function pctVsAvg(val,avg){return (avg>0&&val)?((val-avg)/avg*100):null;}
  function pctStr(pct){return pct===null?'':' ('+(pct>=0?'+':'')+pct.toFixed(1)+'%)';}
  function pctColor(pct,invert){if(pct===null)return '#111';var bad=invert?pct>3:pct<-5;var good=invert?pct<-3:pct>3;return bad?'#dc2626':good?'#16a34a':'#111';}
  var jumpAvg=cmjAvg('jump'),ppbmAvg=cmjAvg('ppbm'),vtoAvg=cmjAvg('vto'),concAvg=cmjAvg('conc'),stiffAvg=cmjAvg('stiff'),p1Avg=cmjAvg('p1'),p2Avg=cmjAvg('p2'),rsiAvg=cmjAvg('rsiMod');
  var jumpPct=pctVsAvg(lastCMJ.jump,jumpAvg),ppbmPct=pctVsAvg(lastCMJ.ppbm,ppbmAvg),vtoPct=pctVsAvg(lastCMJ.vto,vtoAvg),concPct=pctVsAvg(lastCMJ.conc,concAvg),stiffPct=pctVsAvg(lastCMJ.stiff,stiffAvg),p1Pct=pctVsAvg(lastCMJ.p1,p1Avg),p2Pct=pctVsAvg(lastCMJ.p2,p2Avg),rsiPct=pctVsAvg(lastCMJ.rsiMod,rsiAvg);
  var lastAB=abTrends.length?abTrends[abTrends.length-1]:{};
  var ab30=abTrends.slice(-30);
  function abAvg(field){return ab30.length>3?ab30.reduce(function(s,c){return s+(c[field]||0);},0)/ab30.length:0;}
  var abPpbmAvg=abAvg('ppbm'),abJumpAvg=abAvg('jump');
  var abPpbmPct=pctVsAvg(lastAB.ppbm,abPpbmAvg),abJumpPct=pctVsAvg(lastAB.jump,abJumpAvg);
  var heRuns=heRunsData[currentPlayer]||[];
  var allSpeeds=heRuns.map(function(r){return r.speed;}).filter(Boolean).sort(function(a,b){return a-b;});
  var p90spd=allSpeeds.length?allSpeeds[Math.floor(allSpeeds.length*0.9)]:0;
  var maxSpd=allSpeeds.length?Math.max.apply(null,allSpeeds):0;
  var avgSpd=allSpeeds.length?allSpeeds.reduce(function(s,v){return s+v;},0)/allSpeeds.length:0;
  var weekGroups={};
  heRuns.forEach(function(r){if(!r.speed||!r.date)return;var d=safeParseDate(r.date),jan1=new Date(d.getFullYear(),0,1);var wk=Math.ceil((((d-jan1)/86400000)+jan1.getDay()+1)/7);var key=d.getFullYear()+'-W'+String(wk).padStart(2,'0');if(!weekGroups[key])weekGroups[key]=[];weekGroups[key].push(r.speed);});
  var wkKeys=Object.keys(weekGroups).sort();
  var wkP90s=wkKeys.map(function(k){var s=weekGroups[k].sort(function(a,b){return a-b;});return s[Math.floor(s.length*0.9)];});
  var spdTrend=wkP90s.length>=2?(wkP90s[wkP90s.length-1]-wkP90s[0]):null;
  var exitVals=(p.recentGames||[]).map(function(g){return g.exit||0;}).filter(Boolean).sort(function(a,b){return a-b;});
  var batVals=(p.recentGames||[]).map(function(g){return g.bat||0;}).filter(Boolean).sort(function(a,b){return a-b;});
  var throwVals=(p.recentGames||[]).map(function(g){return g.throwV||0;}).filter(Boolean).sort(function(a,b){return a-b;});
  function p90arr(a){return a.length?a[Math.floor(a.length*0.9)]:0;}
  var exitP90=p90arr(exitVals),batP90=p90arr(batVals),throwP90=p90arr(throwVals);
  var lastGame=p.recentGames&&p.recentGames.length?p.recentGames[p.recentGames.length-1]:{};
  var exitLatestPct=(lastGame.exit>0)?pctVsAvg(lastGame.exit,exitP90):null,batLatestPct=(lastGame.bat>0)?pctVsAvg(lastGame.bat,batP90):null,throwLatestPct=(lastGame.throwV>0)?pctVsAvg(lastGame.throwV,throwP90):null;
  var orms=ormData[currentPlayer]||[];
  var prs={};orms.forEach(function(e){if(!prs[e.exercise]||e.est1rm>prs[e.exercise])prs[e.exercise]=e.est1rm;});
  var date=new Date().toLocaleDateString('en-US',{weekday:'long',year:'numeric',month:'long',day:'numeric'});
  var _sz=strainZone(currentPlayer, ms.strain);
  var strainStatus=_sz==='red'?'HIGH STRAIN':_sz==='yellow'?'MONITOR':'OPTIMAL';
  var strainColor=_sz==='red'?'#dc2626':_sz==='yellow'?'#d97706':'#16a34a';
  var acwrStatus=p.acwr>1.25||p.acwr<0.75?'HIGH RISK':p.acwr>1.15||p.acwr<0.85?'MONITOR':'OPTIMAL';
  var acwrColor=p.acwr>1.25||p.acwr<0.75?'#dc2626':p.acwr>1.15||p.acwr<0.85?'#d97706':'#16a34a';

  // ── SVG Chart builder ───────────────────────────────────────────────────────
  var _svgGradCounter = 0;
  function makeSVG(data, opts) {
    // data: array of numbers (nulls allowed), opts: {w,h,color,refLines,label,unit,yMin}
    var W=opts.w||600, H=opts.h||120, pad={l:54,r:20,t:24,b:32};
    var FONT='font-family="Helvetica Neue, Arial, sans-serif"'; // SVG text doesn't inherit page CSS — omitting this is why labels were rendering in the browser's plain default font
    var vals = data.filter(function(v){return v!==null&&v!==undefined&&!isNaN(v);});
    if (!vals.length) return '<div style="height:'+H+'px;display:flex;align-items:center;justify-content:center;color:#9ca3af;font-size:11px;font-style:italic;">No data</div>';

    // "Nice number" axis rounding — snaps the range and tick step to clean
    // values (1/2/5×10^n) instead of raw min/max fractions, which is what
    // was producing ugly ticks like 1008/2016/3024 instead of 1000/2000/3000.
    function niceNum(range, round) {
      var exp = Math.floor(Math.log10(range || 1));
      var frac = (range || 1) / Math.pow(10, exp);
      var niceFrac;
      if (round) { niceFrac = frac<1.5?1:frac<3?2:frac<7?5:10; }
      else { niceFrac = frac<=1?1:frac<=2?2:frac<=5?5:10; }
      return niceFrac * Math.pow(10, exp);
    }
    var rawMin = opts.yMin!==undefined ? opts.yMin : Math.min.apply(null,vals);
    var rawMax = Math.max.apply(null,vals);
    if (rawMax===rawMin) { rawMax+=1; }
    var niceRange = niceNum(rawMax - rawMin, false);
    var tickStep = niceNum(niceRange/3, true);
    var minV = opts.yMin!==undefined ? opts.yMin : Math.floor(rawMin/tickStep)*tickStep;
    var maxV = Math.ceil(rawMax/tickStep)*tickStep;
    if (maxV===minV) maxV = minV + tickStep*3;
    var cW=W-pad.l-pad.r, cH=H-pad.t-pad.b;
    function xp(i){return pad.l + (i/(data.length-1||1))*cW;}
    function yp(v){return pad.t + cH - ((v-minV)/(maxV-minV))*cH;}
    var color = opts.color||'#3b82f6';
    var gradId = 'grad'+(_svgGradCounter++);

    // Catmull-Rom → cubic bezier smoothing, applied per contiguous segment
    // (breaks at nulls so gaps in the data don't get bridged with a curve).
    function smoothPath(pts) {
      if (!pts.length) return '';
      if (pts.length===1) return 'M'+pts[0].x.toFixed(1)+','+pts[0].y.toFixed(1);
      var d='M'+pts[0].x.toFixed(1)+','+pts[0].y.toFixed(1);
      for (var i=0;i<pts.length-1;i++) {
        var p0=pts[i-1]||pts[i], p1=pts[i], p2=pts[i+1], p3=pts[i+2]||p2;
        var c1x=p1.x+(p2.x-p0.x)/6, c1y=p1.y+(p2.y-p0.y)/6;
        var c2x=p2.x-(p3.x-p1.x)/6, c2y=p2.y-(p3.y-p1.y)/6;
        d+=' C'+c1x.toFixed(1)+','+c1y.toFixed(1)+' '+c2x.toFixed(1)+','+c2y.toFixed(1)+' '+p2.x.toFixed(1)+','+p2.y.toFixed(1);
      }
      return d;
    }

    // Break data into contiguous (non-null) segments
    var segments=[], cur=[];
    data.forEach(function(v,i){
      if (v===null||v===undefined||isNaN(v)) { if (cur.length) segments.push(cur); cur=[]; return; }
      cur.push({x:xp(i), y:yp(v)});
    });
    if (cur.length) segments.push(cur);

    var pathD = segments.map(function(seg){ return smoothPath(seg); }).join(' ');
    var areaD = segments.map(function(seg){
      if (seg.length<2) return '';
      var d='M'+seg[0].x.toFixed(1)+','+(pad.t+cH).toFixed(1)+' L'+seg[0].x.toFixed(1)+','+seg[0].y.toFixed(1);
      d+=smoothPath(seg).replace(/^M[^C]+/,''); // reuse the curve commands, drop its own M
      var last=seg[seg.length-1];
      d+=' L'+last.x.toFixed(1)+','+(pad.t+cH).toFixed(1)+' Z';
      return d;
    }).join(' ');

    // Y axis ticks + subtle horizontal gridlines only — one per clean tickStep increment
    var ticks='', gridLines='';
    for (var tv=minV; tv<=maxV+0.001; tv+=tickStep) {
      var ty = yp(tv);
      var tvRound = Math.round(tv/tickStep)*tickStep; // clean up float drift
      ticks += '<text '+FONT+' x="'+(pad.l-10).toFixed(1)+'" y="'+(ty+3.5).toFixed(1)+'" font-size="10" font-weight="500" fill="#9ca3af" text-anchor="end">'+(tvRound===0?'0':tvRound>=1000?(tvRound/1000)+'k':tvRound.toFixed(tvRound>10?0:1))+'</text>';
      if (tv>minV) gridLines += '<line x1="'+pad.l+'" y1="'+ty.toFixed(1)+'" x2="'+(pad.l+cW)+'" y2="'+ty.toFixed(1)+'" stroke="#eef0f3" stroke-width="1"/>';
    }
    // Baseline slightly darker for grounding
    gridLines += '<line x1="'+pad.l+'" y1="'+(pad.t+cH).toFixed(1)+'" x2="'+(pad.l+cW)+'" y2="'+(pad.t+cH).toFixed(1)+'" stroke="#e2e5ea" stroke-width="1"/>';

    // X axis labels (show ~6 evenly spaced)
    var xLabels='';
    if (opts.xLabels && opts.xLabels.length) {
      var step = Math.max(1, Math.floor(opts.xLabels.length/6));
      opts.xLabels.forEach(function(lbl,i){
        if (i%step===0||i===opts.xLabels.length-1) {
          xLabels += '<text '+FONT+' x="'+xp(i).toFixed(1)+'" y="'+(H-8)+'" font-size="9.5" font-weight="500" fill="#9ca3af" text-anchor="middle">'+lbl+'</text>';
        }
      });
    }

    // Reference lines, with a small background chip behind the label so it
    // stays legible when it crosses the plotted line.
    var refs='';
    if (opts.refLines) opts.refLines.forEach(function(r){
      if (r.y < minV || r.y > maxV) return;
      var ry = yp(r.y);
      var labelW = 14 + r.label.length*5.2;
      refs += '<line x1="'+pad.l+'" y1="'+ry.toFixed(1)+'" x2="'+(pad.l+cW)+'" y2="'+ry.toFixed(1)+'" stroke="'+r.color+'" stroke-width="1.25" stroke-dasharray="5,4" opacity="0.75"/>';
      refs += '<rect x="'+(pad.l+cW-labelW).toFixed(1)+'" y="'+(ry-15).toFixed(1)+'" width="'+labelW.toFixed(1)+'" height="14" rx="3" fill="white" opacity="0.9"/>';
      refs += '<text '+FONT+' x="'+(pad.l+cW-6)+'" y="'+(ry-5).toFixed(1)+'" font-size="9.5" font-weight="700" fill="'+r.color+'" text-anchor="end">'+r.label+'</text>';
    });

    // Endpoint — larger dot with a soft halo ring, plus its value as a small badge
    var dots='';
    data.forEach(function(v,i){
      if (v===null||v===undefined||isNaN(v)) return;
      var isLast = (i===data.length-1 || data.slice(i+1).every(function(x){return x===null||isNaN(x);}));
      if (!isLast) return;
      var cx=xp(i).toFixed(1), cy=yp(v).toFixed(1);
      dots += '<circle cx="'+cx+'" cy="'+cy+'" r="9" fill="'+color+'" opacity="0.14"/>';
      dots += '<circle cx="'+cx+'" cy="'+cy+'" r="5" fill="'+color+'" stroke="white" stroke-width="2"/>';
      var valStr = v>=100 ? v.toFixed(0) : v.toFixed(1);
      var badgeW = 12 + valStr.length*7.5;
      var badgeX = Math.min(parseFloat(cx)+10, pad.l+cW-badgeW);
      dots += '<rect x="'+badgeX.toFixed(1)+'" y="'+(parseFloat(cy)-11).toFixed(1)+'" width="'+badgeW.toFixed(1)+'" height="18" rx="4" fill="'+color+'"/>';
      dots += '<text '+FONT+' x="'+(badgeX+badgeW/2).toFixed(1)+'" y="'+(parseFloat(cy)+1.5).toFixed(1)+'" font-size="10.5" font-weight="700" fill="white" text-anchor="middle">'+valStr+'</text>';
    });

    // Chart label
    var lbl = opts.label ? '<text '+FONT+' x="'+pad.l+'" y="15" font-size="11" fill="#374151" font-weight="700">'+opts.label+'</text>' : '';

    return '<svg width="'+W+'" height="'+H+'" style="display:block;width:100%;" viewBox="0 0 '+W+' '+H+'" xmlns="http://www.w3.org/2000/svg">'
      +'<defs><linearGradient id="'+gradId+'" x1="0" y1="0" x2="0" y2="1">'
      +'<stop offset="0%" stop-color="'+color+'" stop-opacity="0.28"/>'
      +'<stop offset="100%" stop-color="'+color+'" stop-opacity="0.02"/>'
      +'</linearGradient></defs>'
      +'<rect width="'+W+'" height="'+H+'" fill="white"/>'
      + lbl + gridLines
      + '<path d="'+areaD+'" fill="url(#'+gradId+')"/>'
      + '<path d="'+pathD+'" fill="none" stroke="'+color+'" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>'
      + refs + ticks + xLabels + dots
      +'</svg>';
  }

  // ── Build chart data ────────────────────────────────────────────────────────
  // Strain trend (last 30 game dates)
  var games30 = (p.recentGames||[]).slice(-30);
  var gameLabels = games30.map(function(g){return fmtDate(g.date);});

  // Per-game strain — uses computeMonotonyStrain (sources from p.recentGames,
  // which stays current regardless of which daily import path was used) —
  // not the statcast-only store directly, which is what was silently empty
  // here and made this chart show "No data".
  var strainVals = games30.map(function(g){
    var ms = computeMonotonyStrain(currentPlayer, safeParseDate(g.date));
    return ms.strain > 0 ? ms.strain : null;
  });

  // ACWR per game
  var _acwrRows = (p.recentGames||[]).map(function(g){ return { date: g.date, heDist: g.he||0, dist: g.dist||0 }; });
  var acwrVals = games30.map(function(g){ return calcACWR(_acwrRows, safeParseDate(g.date)).acwr; });

  // HE runs per game
  var heVals = games30.map(function(g){return g.he||null;});

  // CMJ PP/BM (last 30)
  var cmjLabels = cmjTrends.slice(-30).map(function(c){return c.date;});
  var ppbmVals = cmjTrends.slice(-30).map(function(c){return c.ppbm||null;});
  var jumpVals = cmjTrends.slice(-30).map(function(c){return c.jump||null;});

  // Bat speed per game
  var batGameVals = games30.map(function(g){return g.bat||null;});

  // ── CSS & HTML ──────────────────────────────────────────────────────────────
  var css='*{margin:0;padding:0;box-sizing:border-box;}'
    +'body{font-family:"Helvetica Neue",Arial,sans-serif;color:#111827;background:#f3f4f6;padding:0;font-size:13px;}'
    +'.page-wrap{max-width:980px;margin:0 auto;background:#fff;padding:0 0 40px;}'
    +'.cover{background:linear-gradient(135deg,#0E3386 0%,#1E4FCC 60%,#0A2255 100%);color:#fff;padding:42px 48px 34px;}'
    +'.cover-eyebrow{font-size:11px;font-weight:700;letter-spacing:2px;text-transform:uppercase;opacity:.75;margin-bottom:10px;}'
    +'h1{font-size:38px;font-weight:800;letter-spacing:-.5px;line-height:1.05;}'
    +'.sub{font-size:13px;color:rgba(255,255,255,0.8);margin-top:8px;}'
    +'.content{padding:32px 48px 8px;}'
    +'h2{font-size:13px;font-weight:800;color:#0E3386;border-bottom:2px solid #0E3386;padding-bottom:6px;margin:32px 0 14px;text-transform:uppercase;letter-spacing:1px;}'
    +'h2:first-child{margin-top:0;}'
    +'.grid4{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:8px;}'
    +'.grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:8px;}'
    +'.grid2{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:8px;}'
    +'.grid1{display:grid;grid-template-columns:1fr;gap:16px;margin-bottom:8px;}'
    +'.card{border:1px solid #e5e7eb;border-radius:10px;padding:14px 16px;background:#fafbfc;box-shadow:0 1px 2px rgba(0,0,0,0.03);}'
    +'.val{font-size:26px;font-weight:800;font-family:"SF Mono",Consolas,monospace;line-height:1.1;}'
    +'.pct{font-size:11px;font-weight:700;margin-top:3px;}'
    +'.lbl{font-size:9.5px;color:#6b7280;text-transform:uppercase;letter-spacing:.6px;margin-top:4px;font-weight:600;}'
    +'table{width:100%;border-collapse:collapse;font-size:11.5px;}'
    +'th{padding:8px 10px;text-align:left;border-bottom:2px solid #e5e7eb;color:#6b7280;font-size:10px;text-transform:uppercase;letter-spacing:.4px;}'
    +'td{padding:8px 10px;border-bottom:1px solid #f3f4f6;}'
    +'tr:hover td{background:#fafbfc;}'
    +'.chart-card{border:1px solid #e5e7eb;border-radius:10px;padding:18px 20px 14px;margin-bottom:14px;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,0.04);}'
    +'.chart-title{font-size:12px;font-weight:800;color:#1f2937;letter-spacing:.2px;margin-bottom:10px;}'
    +'.footer{margin-top:36px;padding:18px 48px;border-top:1px solid #e5e7eb;font-size:10px;color:#9ca3af;display:flex;justify-content:space-between;background:#fafbfc;}'
    +'@media print{.page-wrap{max-width:100%;}.cover{padding:28px 32px;}.content{padding:20px 32px;}}';

  var w=window.open('','_blank','width=960,height=1200');
  w.document.write('<!DOCTYPE html><html><head><title>'+currentPlayer+' — S&C Report</title><style>'+css+'</style></head><body>');
  w.document.write('<div class="page-wrap">');

  w.document.write('<div class="cover"><div class="cover-eyebrow">Mark Weisman &middot; Strength &amp; Conditioning</div>');
  w.document.write('<h1>'+currentPlayer+'</h1>');
  w.document.write('<div class="sub">'+posLabel(p).replace(' · ',' &middot; ')+'&nbsp;&nbsp;|&nbsp;&nbsp;Report generated '+date+'</div></div>');

  w.document.write('<div class="content">');

  // ── Load Status ─────────────────────────────────────────────────────────────
  w.document.write('<h2>Load Status</h2><div class="grid4">');
  w.document.write('<div class="card"><div class="val" style="color:'+strainColor+';">'+ms.strain.toLocaleString()+'</div><div class="lbl">Strain</div><div class="pct" style="color:'+strainColor+';">'+strainStatus+'</div></div>');
  w.document.write('<div class="card"><div class="val" style="color:'+acwrColor+';">'+(p.acwr?p.acwr.toFixed(3):'—')+'</div><div class="lbl">ACWR</div><div class="pct" style="color:'+acwrColor+';">'+acwrStatus+'</div></div>');
  w.document.write('<div class="card"><div class="val">'+(ms.weeklyHE>0?ms.weeklyHE.toLocaleString():'—')+'</div><div class="lbl">Weekly HE (ft)</div></div>');
  w.document.write('<div class="card"><div class="val">'+ms.monotony.toFixed(2)+'</div><div class="lbl">Monotony</div></div></div>');

  // ── Trend Charts row 1: Strain + ACWR ───────────────────────────────────────
  w.document.write('<h2>Workload Trends — Last 30 Games</h2><div class="grid1">');
  w.document.write('<div class="chart-card"><div class="chart-title">Strain (Weekly HE × Monotony)</div>');
  w.document.write(makeSVG(strainVals,{w:900,h:230,color:'#d97706',label:'',xLabels:gameLabels,yMin:0,refLines:[{y:1500,color:'#d97706',label:'1,500'},{y:3000,color:'#dc2626',label:'3,000'}]}));
  w.document.write('</div>');
  w.document.write('<div class="chart-card"><div class="chart-title">ACWR (Acute:Chronic Workload Ratio)</div>');
  w.document.write(makeSVG(acwrVals,{w:900,h:230,color:'#3b82f6',label:'',xLabels:gameLabels,refLines:[{y:0.85,color:'#d97706',label:'0.85'},{y:1.15,color:'#d97706',label:'1.15'},{y:1.25,color:'#dc2626',label:'1.25'}]}));
  w.document.write('</div></div>');

  // ── Trend Charts row 2: HE Runs + Bat Speed ─────────────────────────────────
  w.document.write('<div class="grid1">');
  w.document.write('<div class="chart-card"><div class="chart-title">HE Distance Per Game (ft)</div>');
  w.document.write(makeSVG(heVals,{w:900,h:230,color:'#22c55e',label:'',xLabels:gameLabels,yMin:0}));
  w.document.write('</div>');
  w.document.write('<div class="chart-card"><div class="chart-title">Bat Speed Per Game (mph)</div>');
  w.document.write(makeSVG(batGameVals,{w:900,h:230,color:'#ef4444',label:'',xLabels:gameLabels,refLines:batP90>0?[{y:batP90,color:'#9ca3af',label:'90th'}]:[]}));
  w.document.write('</div></div>');

  // ── CMJ Charts ──────────────────────────────────────────────────────────────
  w.document.write('<h2>CMJ Force Plate Trends — Last 30 Sessions</h2><div class="grid1">');
  w.document.write('<div class="chart-card"><div class="chart-title">PP/BM — Peak Power per Body Mass (W/kg)</div>');
  w.document.write(makeSVG(ppbmVals,{w:900,h:230,color:'#8b5cf6',label:'',xLabels:cmjLabels,refLines:ppbmAvg>0?[{y:ppbmAvg,color:'#9ca3af',label:'30d avg'}]:[]}));
  w.document.write('</div>');
  w.document.write('<div class="chart-card"><div class="chart-title">Jump Height (cm)</div>');
  w.document.write(makeSVG(jumpVals,{w:900,h:230,color:'#06b6d4',label:'',xLabels:cmjLabels,refLines:jumpAvg>0?[{y:jumpAvg,color:'#9ca3af',label:'30d avg'}]:[]}));
  w.document.write('</div></div>');

  // ── CMJ metrics ─────────────────────────────────────────────────────────────
  w.document.write('<h2>CMJ — No Arm Swing (latest vs 30-day avg)</h2><div class="grid4">');
  w.document.write('<div class="card"><div class="val">'+(lastCMJ.jump?lastCMJ.jump.toFixed(1):'—')+'<span style="font-size:11px;color:#6b7280;"> cm</span></div><div class="pct" style="color:'+pctColor(jumpPct,false)+';">'+pctStr(jumpPct)+'</div><div class="lbl">Jump Height</div></div>');
  w.document.write('<div class="card"><div class="val">'+(lastCMJ.ppbm?lastCMJ.ppbm.toFixed(1):'—')+'<span style="font-size:11px;color:#6b7280;"> W/kg</span></div><div class="pct" style="color:'+pctColor(ppbmPct,false)+';">'+pctStr(ppbmPct)+'</div><div class="lbl">PP/BM</div></div>');
  w.document.write('<div class="card"><div class="val">'+(lastCMJ.vto?lastCMJ.vto.toFixed(2):'—')+'<span style="font-size:11px;color:#6b7280;"> m/s</span></div><div class="pct" style="color:'+pctColor(vtoPct,false)+';">'+pctStr(vtoPct)+'</div><div class="lbl">VTO</div></div>');
  w.document.write('<div class="card"><div class="val">'+(lastCMJ.rsiMod?lastCMJ.rsiMod.toFixed(2):'—')+'</div><div class="pct" style="color:'+pctColor(rsiPct,false)+';">'+pctStr(rsiPct)+'</div><div class="lbl">RSI-Modified</div></div></div>');
  w.document.write('<div class="grid4">');
  w.document.write('<div class="card"><div class="val">'+(lastCMJ.conc?Math.round(lastCMJ.conc):'—')+'<span style="font-size:11px;color:#6b7280;"> W</span></div><div class="pct" style="color:'+pctColor(concPct,false)+';">'+pctStr(concPct)+'</div><div class="lbl">Conc Power</div></div>');
  w.document.write('<div class="card"><div class="val">'+(lastCMJ.stiff?Math.round(lastCMJ.stiff):'—')+'</div><div class="pct" style="color:'+pctColor(stiffPct,false)+';">'+pctStr(stiffPct)+'</div><div class="lbl">Stiffness</div></div>');
  w.document.write('<div class="card"><div class="val">'+(lastCMJ.p1?lastCMJ.p1.toFixed(1):'—')+'<span style="font-size:11px;color:#6b7280;"> N·s</span></div><div class="pct" style="color:'+pctColor(p1Pct,false)+';">'+pctStr(p1Pct)+'</div><div class="lbl">P1 Impulse</div></div>');
  w.document.write('<div class="card"><div class="val">'+(lastCMJ.p2?lastCMJ.p2.toFixed(1):'—')+'<span style="font-size:11px;color:#6b7280;"> N·s</span></div><div class="pct" style="color:'+pctColor(p2Pct,false)+';">'+pctStr(p2Pct)+'</div><div class="lbl">P2 Impulse</div></div></div>');

  // ── Running Velocity ────────────────────────────────────────────────────────
  w.document.write('<h2>Running Velocity</h2><div class="grid4">');
  w.document.write('<div class="card"><div class="val" style="color:#d97706;">'+(maxSpd?maxSpd.toFixed(2):'—')+'<span style="font-size:11px;color:#6b7280;"> ft/s</span></div><div class="lbl">Max Speed</div></div>');
  w.document.write('<div class="card"><div class="val">'+(p90spd?p90spd.toFixed(2):'—')+'<span style="font-size:11px;color:#6b7280;"> ft/s</span></div><div class="lbl">90th Pct</div></div>');
  w.document.write('<div class="card"><div class="val">'+(avgSpd?avgSpd.toFixed(2):'—')+'<span style="font-size:11px;color:#6b7280;"> ft/s</span></div><div class="lbl">Avg Speed</div></div>');
  w.document.write('<div class="card"><div class="val" style="color:'+(spdTrend!==null&&spdTrend>0?'#16a34a':spdTrend!==null&&spdTrend<0?'#dc2626':'#111')+'">'+(spdTrend!==null?(spdTrend>=0?'+':'')+spdTrend.toFixed(2):'—')+'<span style="font-size:11px;color:#6b7280;"> ft/s</span></div><div class="lbl">Season Trend</div></div></div>');

  // ── Performance ─────────────────────────────────────────────────────────────
  w.document.write('<h2>Performance (latest vs season 90th pct)</h2><div class="grid4">');
  w.document.write('<div class="card"><div class="val">'+(lastGame.exit?lastGame.exit.toFixed(1):'—')+'<span style="font-size:11px;color:#6b7280;"> mph</span></div><div class="pct" style="color:'+pctColor(exitLatestPct,false)+';">'+pctStr(exitLatestPct)+'<span style="color:#9ca3af;font-size:8px;"> vs '+exitP90.toFixed(1)+'</span></div><div class="lbl">Exit Velocity</div></div>');
  w.document.write('<div class="card"><div class="val">'+(lastGame.bat?lastGame.bat.toFixed(1):'—')+'<span style="font-size:11px;color:#6b7280;"> mph</span></div><div class="pct" style="color:'+pctColor(batLatestPct,false)+';">'+pctStr(batLatestPct)+'<span style="color:#9ca3af;font-size:8px;"> vs '+batP90.toFixed(1)+'</span></div><div class="lbl">Bat Speed</div></div>');
  w.document.write('<div class="card"><div class="val">'+(lastGame.throwV?lastGame.throwV.toFixed(1):'—')+'<span style="font-size:11px;color:#6b7280;"> mph</span></div><div class="pct" style="color:'+pctColor(throwLatestPct,false)+';">'+pctStr(throwLatestPct)+'<span style="color:#9ca3af;font-size:8px;"> vs '+throwP90.toFixed(1)+'</span></div><div class="lbl">Throw Velocity</div></div>');
  w.document.write('<div class="card"><div class="val">'+(p.daysSinceCMJ||0)+'</div><div class="lbl">Days Since CMJ</div></div></div>');

  // ── 1RM PRs ─────────────────────────────────────────────────────────────────
  if(Object.keys(prs).length){
    w.document.write('<h2>Strength — Estimated 1RM PRs</h2><div class="grid4">');
    Object.entries(prs).sort(function(a,b){return b[1]-a[1];}).forEach(function(kv){
      w.document.write('<div class="card"><div class="val" style="color:#16a34a;">'+kv[1]+'<span style="font-size:11px;color:#6b7280;"> lbs</span></div><div class="lbl">'+kv[0]+'</div></div>');
    });
    w.document.write('</div>');
  }

  // ── Return-to-Play status (if an active protocol exists) ────────────────────
  var activeProtocols = (RTP_DATA[currentPlayer]||[]).filter(function(pr){ return pr.status !== 'complete'; });
  if (activeProtocols.length) {
    w.document.write('<h2>Return-to-Play Status</h2>');
    activeProtocols.forEach(function(pr) {
      var phase = pr.phases[pr.currentPhase];
      var metCount = phase.criteria.filter(function(c){ return c.met; }).length;
      var daysIn = Math.floor((Date.now() - new Date(pr.created).getTime()) / 86400000);
      w.document.write('<div class="card" style="margin-bottom:10px;"><div style="font-weight:700;font-size:13px;margin-bottom:4px;">'+pr.injuryType+'</div>'
        + '<div style="font-size:12px;color:#374151;">Phase '+(pr.currentPhase+1)+' of '+pr.phases.length+' — <b>'+phase.name+'</b> · Day '+daysIn+' since injury</div>'
        + '<div style="font-size:11px;color:#6b7280;margin-top:4px;">'+metCount+' / '+phase.criteria.length+' phase criteria met</div>'
        + '</div>');
    });
  }

  // ── Recent Coach Notes ────────────────────────────────────────────────────────
  var recentNotesForPDF = Object.entries(coachNotesDB[currentPlayer] || {})
    .sort(function(a,b){ return new Date(b[0]) - new Date(a[0]); })
    .slice(0, 5);
  if (recentNotesForPDF.length) {
    w.document.write('<h2>Recent Coach Notes</h2>');
    recentNotesForPDF.forEach(function(kv) {
      if (!kv[1]) return;
      w.document.write('<div style="font-size:11px;color:#374151;padding:6px 0;border-bottom:1px solid #e5e7eb;"><b>'+new Date(kv[0]).toLocaleDateString('en-US',{month:'short',day:'numeric'})+':</b> '+kv[1]+'</div>');
    });
  }

  // ── Recent Games Table ───────────────────────────────────────────────────────
  w.document.write('<h2>Recent Games (Last 10)</h2>');
  w.document.write('<table><thead><tr><th>Date</th><th>HE Dist</th><th>Total Dist</th><th>Top Speed</th><th>Exit Velo</th><th>Bat Speed</th><th>Throw</th><th>ACWR</th></tr></thead><tbody>');
  var _rgRows = (p.recentGames||[]).map(function(g){ return { date: g.date, heDist: g.he||0, dist: g.dist||0 }; });
  (p.recentGames||[]).slice(-10).reverse().forEach(function(g){
    g = Object.assign({}, g, { acwr: calcACWR(_rgRows, safeParseDate(g.date)).acwr });
    var ga=g.acwr?g.acwr.toFixed(3):'—';
    var gc=g.acwr?(g.acwr>1.25||g.acwr<0.75?'#dc2626':g.acwr>1.15||g.acwr<0.85?'#d97706':'#111'):'#111';
    w.document.write('<tr><td>'+fmtDate(g.date)+'</td><td>'+(g.he||'—')+' ft</td><td>'+(g.dist?g.dist.toLocaleString():'—')+' ft</td><td>'+(g.speed?g.speed.toFixed(2)+' ft/s':'—')+'</td><td>'+(g.exit?g.exit.toFixed(1)+' mph':'—')+'</td><td>'+(g.bat?g.bat.toFixed(1)+' mph':'—')+'</td><td>'+(g.throwV?g.throwV.toFixed(1)+' mph':'—')+'</td><td style="color:'+gc+';">'+ga+'</td></tr>');
  });
  w.document.write('</tbody></table>');
  w.document.write('</div>'); // close .content
  w.document.write('<div class="footer"><span>Mark Weisman S&C Dashboard &mdash; Confidential</span><span>Generated '+date+'</span></div>');
  w.document.write('</div>'); // close .page-wrap
  w.document.write('</body></html>');
  w.document.close();
  setTimeout(function(){w.print();},700);
}

function renderBurstAnalysis() {
  var runs = heRunsData[currentPlayer] || [];
  var yearFlt = (document.getElementById('he-year-filter')||{}).value || 'all';
  if (yearFlt !== 'all') runs = runs.filter(function(r){ var d=safeParseDate(r.date); return d && String(d.getFullYear())===yearFlt; });
  var validBurst = runs.filter(function(r){ return r.burst>0 && r.speed>0; });
  var validStep  = runs.filter(function(r){ return r.step && r.step!=='--' && parseFloat(r.step)>0 && r.speed>0; });

  // ── Burst vs Speed scatter ─────────────────────────────────────────────────
  var bCtx = document.getElementById('burstScatter');
  if (bCtx && validBurst.length) {
    if (bCtx._chart) bCtx._chart.destroy();
    // Color by run type
    var bData = validBurst.map(function(r){
      var type = classifyRun(r);
      return {x: r.burst, y: r.speed, t: type, ctx: r.context||''};
    });
    var colors = {'str':'rgba(59,130,246,0.65)','cur':'rgba(34,197,94,0.65)','fld':'rgba(168,85,247,0.55)','other':'rgba(148,163,184,0.5)'};
    bCtx._chart = new Chart(bCtx, {
      type:'scatter',
      data:{ datasets:[{
        label:'Burst vs Speed',
        data: bData,
        backgroundColor: bData.map(function(d){ return colors[d.t]||colors.other; }),
        pointRadius: 5, pointHoverRadius: 8,
      }]},
      options:{ responsive:true, maintainAspectRatio:false,
        plugins:{ legend:{display:false},
          tooltip:{ callbacks:{ label:function(c){
            var type = c.raw.t==='str'?'⚡ Straight':c.raw.t==='cur'?'↺ Curved':'🧤 Field';
            return type+': '+c.raw.x+'ft burst @ '+c.raw.y.toFixed(2)+' ft/s';
          }}}
        },
        scales:{
          x:{ title:{display:true,text:'Burst Distance (ft)',color:'#94a3b8',font:{size:10}}, ticks:{color:'#94a3b8',font:{size:10}}, grid:{color:'rgba(255,255,255,0.05)'} },
          y:{ title:{display:true,text:'Top Speed (ft/s)',color:'#94a3b8',font:{size:10}}, ticks:{color:'#94a3b8',font:{size:10}}, grid:{color:'rgba(255,255,255,0.05)'} }
        }
      }
    });
  } else if (bCtx) {
    if (bCtx._chart) bCtx._chart.destroy();
    var c2=bCtx.getContext('2d'); c2.fillStyle='#94a3b8'; c2.font='12px DM Mono'; c2.textAlign='center';
    c2.fillText('No burst data available', bCtx.width/2, bCtx.height/2);
  }

  // ── 1st Step vs Speed scatter ──────────────────────────────────────────────
  var sCtx = document.getElementById('stepScatter');
  if (sCtx && validStep.length) {
    if (sCtx._chart) sCtx._chart.destroy();
    var sData = validStep.map(function(r){
      return {x: parseFloat(r.step), y: r.speed, ctx: r.context||''};
    });
    sCtx._chart = new Chart(sCtx, {
      type:'scatter',
      data:{ datasets:[{
        label:'1st Step vs Speed',
        data: sData,
        backgroundColor:'rgba(245,158,11,0.65)',
        pointRadius:6, pointHoverRadius:9,
      }]},
      options:{ responsive:true, maintainAspectRatio:false,
        plugins:{ legend:{display:false},
          tooltip:{ callbacks:{ label:function(c){ return c.raw.x+'s → '+c.raw.y.toFixed(2)+' ft/s'; }}}
        },
        scales:{
          x:{ title:{display:true,text:'1st Step Time (s) — lower = faster',color:'#94a3b8',font:{size:10}}, ticks:{color:'#94a3b8',font:{size:10}}, grid:{color:'rgba(255,255,255,0.05)'}, reverse:true },
          y:{ title:{display:true,text:'Top Speed (ft/s)',color:'#94a3b8',font:{size:10}}, ticks:{color:'#94a3b8',font:{size:10}}, grid:{color:'rgba(255,255,255,0.05)'} }
        }
      }
    });
  } else if (sCtx) {
    if (sCtx._chart) sCtx._chart.destroy();
    var c3=sCtx.getContext('2d'); c3.clearRect(0,0,sCtx.width,sCtx.height);
    c3.fillStyle='#94a3b8'; c3.font='12px DM Mono'; c3.textAlign='center';
    c3.fillText('Only '+validStep.length+' runs with 1st Step data', sCtx.width/2, sCtx.height/2-10);
    c3.fillText('(--  = not captured by VALD)', sCtx.width/2, sCtx.height/2+10);
  }

  // ── Burst metrics ──────────────────────────────────────────────────────────
  var bmEl = document.getElementById('burst-metrics');
  if (bmEl && validBurst.length) {
    var bursts = validBurst.map(function(r){return r.burst;});
    var corr = (function(){
      var n=validBurst.length, sb=avg(bursts)*n, ss=avg(validBurst.map(function(r){return r.speed;}))*n;
      var sbs=validBurst.reduce(function(s,r){return s+r.burst*r.speed;},0);
      var sb2=validBurst.reduce(function(s,r){return s+r.burst*r.burst;},0);
      var ss2=validBurst.reduce(function(s,r){return s+r.speed*r.speed;},0);
      var r=(n*sbs-sb*ss)/Math.sqrt((n*sb2-sb*sb)*(n*ss2-ss*ss));
      return isNaN(r)?0:r;
    })();
    var cards2 = [
      {label:'Avg Burst',    val: avg(bursts).toFixed(1)+' ft',    color:'var(--blue)'},
      {label:'Max Burst',    val: Math.max.apply(null,bursts)+' ft', color:'#f59e0b'},
      {label:'90th Pct Burst', val: p90(bursts)+' ft',             color:'var(--green)'},
      {label:'Burst→Speed r', val: corr.toFixed(2),                color: Math.abs(corr)>0.5?'var(--green)':'var(--text3)'},
    ];
    bmEl.innerHTML = cards2.map(function(c){
      return '<div class="card" style="padding:10px;text-align:center;">'
        +'<div style="font-size:18px;font-weight:700;color:'+c.color+';font-family:\'DM Mono\',monospace;">'+c.val+'</div>'
        +'<div style="font-size:9px;color:var(--text3);text-transform:uppercase;letter-spacing:.4px;margin-top:2px;">'+c.label+'</div>'
        +'</div>';
    }).join('');
  }
}

// ── TEAM SPEED LEADERBOARD ────────────────────────────────────────────────────
var lbSortCol = 'max';
var lbSortDir = -1;

function lbSort(col) {
  if (lbSortCol===col) lbSortDir*=-1; else { lbSortCol=col; lbSortDir=-1; }
  renderLeaderboard();
}

// ══════════════════════════════════════════════════════════════════════════════
// SPEED ZONES
// ══════════════════════════════════════════════════════════════════════════════

var szFilter = 'all';

// Zone definitions: [label, min, max, color, bg]
var SPEED_ZONES = [
  { label:'Elite',    min:31,   max:999, color:'#ef4444', bg:'rgba(239,68,68,0.15)',    desc:'> 31 ft/s' },
  { label:'High',     min:29,   max:31,  color:'#f97316', bg:'rgba(249,115,22,0.15)',   desc:'29–31 ft/s' },
  { label:'Moderate', min:27,   max:29,  color:'#f59e0b', bg:'rgba(245,158,11,0.15)',   desc:'27–29 ft/s' },
  { label:'Cruising', min:25,   max:27,  color:'#22c55e', bg:'rgba(34,197,94,0.15)',    desc:'25–27 ft/s' },
  { label:'Jog',      min:0,    max:25,  color:'#94a3b8', bg:'rgba(148,163,184,0.12)',  desc:'< 25 ft/s' },
];

function szToggle(type) {
  szFilter = type;
  document.querySelectorAll('.sz-btn').forEach(function(b){
    b.style.background = 'transparent';
    b.style.fontWeight = '400';
    b.style.opacity = '0.6';
  });
  var active = document.getElementById('sz-'+type);
  if (active) {
    active.style.background = 'rgba(255,255,255,0.1)';
    active.style.fontWeight = '700';
    active.style.opacity = '1';
  }
  renderSpeedZones();
}

function renderSpeedZones() {
  var runs = (heRunsData[currentPlayer]||[]).filter(function(r){ return r.speed > 0; });
  var yearFlt = (document.getElementById('he-year-filter')||{}).value || 'all';
  if (yearFlt !== 'all') runs = runs.filter(function(r){ var d=safeParseDate(r.date); return d && String(d.getFullYear())===yearFlt; });

  // Filter by run type
  var filtered;
  if (szFilter === 'str') filtered = runs.filter(function(r){ return classifyRun(r)==='str'; });
  else if (szFilter === 'cur') filtered = runs.filter(function(r){ return classifyRun(r)==='cur'; });
  else filtered = runs;

  var total = filtered.length;

  // Count runs per zone
  var zoneCounts = SPEED_ZONES.map(function(z) {
    var count = filtered.filter(function(r){ return r.speed >= z.min && r.speed < z.max; }).length;
    var speeds = filtered.filter(function(r){ return r.speed >= z.min && r.speed < z.max; }).map(function(r){return r.speed;});
    var maxSpd = speeds.length ? Math.max.apply(null,speeds) : 0;
    var avgSpd = speeds.length ? speeds.reduce(function(s,v){return s+v;},0)/speeds.length : 0;
    return { label:z.label, desc:z.desc, color:z.color, bg:z.bg, count:count, pct: total>0 ? count/total*100 : 0, max:maxSpd, avg:avgSpd };
  });

  // Update center text
  var centerEl = document.getElementById('sz-total');
  if (centerEl) centerEl.textContent = total;

  // ── Donut chart ────────────────────────────────────────────────────────────
  var canvas = document.getElementById('szDonut');
  if (canvas && total > 0) {
    if (canvas._chart) canvas._chart.destroy();
    canvas._chart = new Chart(canvas, {
      type: 'doughnut',
      data: {
        labels: zoneCounts.map(function(z){ return z.label+' ('+z.pct.toFixed(0)+'%)'; }),
        datasets: [{
          data: zoneCounts.map(function(z){ return z.count; }),
          backgroundColor: zoneCounts.map(function(z){ return z.color; }),
          borderColor: '#0d1117',
          borderWidth: 3,
          hoverOffset: 8,
        }]
      },
      options: {
        responsive: false,
        cutout: '65%',
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: function(c) {
                var z = zoneCounts[c.dataIndex];
                return z.label+': '+z.count+' runs ('+z.pct.toFixed(1)+'%) — '+z.desc;
              }
            }
          }
        }
      }
    });
  } else if (canvas && canvas._chart) {
    canvas._chart.destroy();
    canvas._chart = null;
  }

  // ── Horizontal bar breakdown ───────────────────────────────────────────────
  var barsEl = document.getElementById('sz-bars');
  if (barsEl) {
    barsEl.innerHTML = zoneCounts.map(function(z) {
      var barW = z.pct.toFixed(1);
      return '<div>'
        + '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:3px;">'
        +   '<div style="display:flex;align-items:center;gap:6px;">'
        +     '<div style="width:10px;height:10px;border-radius:50%;background:'+z.color+';flex-shrink:0;"></div>'
        +     '<span style="font-size:11px;font-weight:600;color:#fff;">'+z.label+'</span>'
        +     '<span style="font-size:10px;color:var(--text3);">'+z.desc+'</span>'
        +   '</div>'
        +   '<div style="font-size:11px;font-family:\'DM Mono\',monospace;color:'+z.color+';font-weight:700;">'+z.count+' <span style="color:var(--text3);font-weight:400;font-size:10px;">('+barW+'%)</span></div>'
        + '</div>'
        + '<div style="height:8px;background:rgba(255,255,255,0.05);border-radius:4px;overflow:hidden;">'
        +   '<div style="height:100%;width:'+barW+'%;background:'+z.color+';border-radius:4px;transition:width 0.4s ease;"></div>'
        + '</div>'
        + '</div>';
    }).join('');
  }

  // ── Zone stats row ─────────────────────────────────────────────────────────
  var statsEl = document.getElementById('sz-stats');
  if (statsEl) {
    statsEl.innerHTML = zoneCounts.map(function(z) {
      return '<div class="card" style="padding:10px;border-top:3px solid '+z.color+';text-align:center;">'
        + '<div style="font-size:9px;color:'+z.color+';font-weight:700;text-transform:uppercase;letter-spacing:.5px;margin-bottom:4px;">'+z.label+'</div>'
        + '<div style="font-size:20px;font-weight:800;color:#fff;font-family:\'DM Mono\',monospace;">'+z.pct.toFixed(0)+'<span style="font-size:12px;">%</span></div>'
        + '<div style="font-size:9px;color:var(--text3);margin-top:2px;">'+z.count+' runs</div>'
        + (z.avg>0 ? '<div style="font-size:9px;color:var(--text3);margin-top:1px;">avg '+z.avg.toFixed(1)+' ft/s</div>' : '')
        + '</div>';
    }).join('');
  }

  // Activate default button style
  document.querySelectorAll('.sz-btn').forEach(function(b){ b.style.opacity='1'; });
  var activeBtn = document.getElementById('sz-'+szFilter);
  document.querySelectorAll('.sz-btn').forEach(function(b){ b.style.fontWeight='400'; b.style.background='transparent'; });
  if (activeBtn) { activeBtn.style.fontWeight='700'; activeBtn.style.background='rgba(255,255,255,0.1)'; }
}

function renderLeaderboard() {
  var tbody = document.getElementById('leaderboard-tbody');
  if (!tbody) return;


  var players = Object.keys(PLAYERS).filter(inTeamViews);
  var yearFlt = (document.getElementById('he-year-filter')||{}).value || 'all';

  var data = players.map(function(name) {
    var runs = (heRunsData[name]||[]).filter(function(r){ return r.speed>0; });
    if (yearFlt !== 'all') runs = runs.filter(function(r){ var d=safeParseDate(r.date); return d && String(d.getFullYear())===yearFlt; });
    if (!runs.length) return null;
    var speeds = runs.map(function(r){return r.speed;});
    var bursts = runs.filter(function(r){return r.burst>0;}).map(function(r){return r.burst;});
    var steps  = runs.filter(function(r){return r.step&&r.step!=='--'&&parseFloat(r.step)>0;}).map(function(r){return parseFloat(r.step);});
    return {
      name: name,
      max:  Math.max.apply(null,speeds),
      p90:  p90(speeds),
      avg:  avg(speeds),
      burst:bursts.length?avg(bursts):null,
      step: steps.length?avg(steps):null,
      runs: runs.length,
    };
  }).filter(Boolean);

  // Sort
  data.sort(function(a,b){
    var av = a[lbSortCol], bv = b[lbSortCol];
    if (av===null) av = lbSortDir<0 ? -Infinity : Infinity;
    if (bv===null) bv = lbSortDir<0 ? -Infinity : Infinity;
    return (av-bv)*lbSortDir;
  });

  // Speed bar helper
  var maxSpd = Math.max.apply(null, data.map(function(d){return d.max;}));
  function speedBar(val) {
    var pct = val/maxSpd*100;
    return '<div style="display:inline-block;background:rgba(245,158,11,0.3);border-radius:2px;height:6px;width:'+pct.toFixed(0)+'px;max-width:80px;vertical-align:middle;margin-left:4px;"></div>';
  }

  var medals = ['🥇','🥈','🥉'];
  tbody.innerHTML = data.map(function(d, i) {
    var isCurrentPlayer = d.name === currentPlayer;
    var rowBg = isCurrentPlayer ? 'rgba(245,158,11,0.08)' : 'transparent';
    return '<tr style="border-bottom:1px solid var(--border);background:'+rowBg+';cursor:pointer;" onclick="selectPlayer(\''+d.name+'\')">'
      +'<td style="padding:7px 8px;text-align:center;font-size:14px;">'+(medals[i]||'#'+(i+1))+'</td>'
      +'<td style="padding:7px 8px;font-weight:600;color:'+(isCurrentPlayer?'#f59e0b':'#fff')+';white-space:nowrap;">'+d.name+'</td>'
      +'<td style="padding:7px 8px;text-align:right;font-weight:700;color:#f59e0b;">'+d.max.toFixed(2)+speedBar(d.max)+'</td>'
      +'<td style="padding:7px 8px;text-align:right;color:#f59e0b;">'+d.p90.toFixed(2)+'</td>'
      +'<td style="padding:7px 8px;text-align:right;color:var(--text2);">'+d.avg.toFixed(2)+'</td>'
      +'<td style="padding:7px 8px;text-align:right;color:var(--blue);">'+(d.burst!==null?d.burst.toFixed(1)+' ft':'—')+'</td>'
      +'<td style="padding:7px 8px;text-align:right;color:var(--green);">'+(d.step!==null?d.step.toFixed(2)+'s':'—')+'</td>'
      +'<td style="padding:7px 8px;text-align:right;color:var(--text3);">'+d.runs+'</td>'
      +'</tr>';
  }).join('');
}

// ── TEAM VELO LEADERBOARD (bat speed / exit velo / throw velo) ─────────────
var veloLbMetric = 'bat';   // 'bat' | 'exit' | 'throwV'
var veloLbSortCol = 'max';
var veloLbSortDir = -1;
const VELO_METRIC_LABEL = { bat: 'Bat Speed', exit: 'Exit Velo', throwV: 'Throw Velo' };

function veloSwitchMetric(metric) {
  veloLbMetric = metric;
  ['bat','exit','throwV'].forEach(function(m) {
    var tab = document.getElementById('velo-lb-tab-'+m);
    if (!tab) return;
    var active = m === metric;
    tab.style.background = active ? 'rgba(245,158,11,0.15)' : 'var(--bg3)';
    tab.style.borderColor = active ? 'rgba(245,158,11,0.4)' : 'var(--border)';
    tab.style.color = active ? '#f59e0b' : 'var(--text)';
    tab.style.fontWeight = active ? '700' : '400';
  });
  renderVeloLeaderboard();
}

function veloLbSort(col) {
  if (veloLbSortCol === col) veloLbSortDir *= -1; else { veloLbSortCol = col; veloLbSortDir = -1; }
  renderVeloLeaderboard();
}

// ── SEASON TREND — bat speed / exit velo / throw velo ──────────────────────
// Same pattern as HE Runs' Speed Trend: group the full season into weekly or
// monthly buckets, plot 90th percentile + max + avg per bucket, and overlay
// a linear regression trend line so the season arc is actually readable
// instead of a dense, noisy per-game line.
var veloTrendGrouping = 'week';
function veloTrendGroup(g) {
  veloTrendGrouping = g;
  var btns = { day: document.getElementById('vtg-day'), week: document.getElementById('vtg-week'), month: document.getElementById('vtg-month') };
  Object.keys(btns).forEach(function(k) {
    var b = btns[k];
    if (!b) return;
    var active = (k === g);
    b.style.background   = active ? 'rgba(245,158,11,0.2)' : 'transparent';
    b.style.color         = active ? '#f59e0b' : 'var(--text3)';
    b.style.fontWeight    = active ? '700' : '400';
    b.style.borderColor   = active ? 'rgba(245,158,11,0.4)' : 'var(--border)';
  });
  renderVeloSeasonTrends();
}

function renderVeloSeasonTrends() {
  renderVeloTrendChart('bat',    'batSpeedChart',   '#cc3433', 'batSpeedAvgTrend');
  renderVeloTrendChart('exit',   'exitVeloChart',   '#3b7ac4', 'exitVeloAvgTrend');
  renderVeloTrendChart('throwV', 'throwVeloChart',  '#06b6d4', 'throwVeloAvgTrend');
}

function renderVeloTrendChart(metric, canvasId, color, trendBadgeId) {
  var ctx = document.getElementById(canvasId);
  if (!ctx) return;
  if (ctx._chart) { ctx._chart.destroy(); ctx._chart = null; }

  var hist = (importedData.hitting && importedData.hitting[currentPlayer]) || [];
  var pts = hist.filter(function(h){ return h[metric] > 0 && h.date; });
  var badgeEl = document.getElementById(trendBadgeId);

  if (!pts.length) { if (badgeEl) badgeEl.innerHTML = ''; return; }


  var groups = {};
  var labelFor = {};
  pts.forEach(function(h) {
    var d = safeParseDate(h.date);
    var key, label;
    if (veloTrendGrouping === 'day') {
      key = d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
      label = fmtDate(h.date);
    } else if (veloTrendGrouping === 'week') {
      var jan1 = new Date(d.getFullYear(),0,1);
      var week = Math.ceil((((d-jan1)/86400000)+jan1.getDay()+1)/7);
      key = d.getFullYear()+'-W'+String(week).padStart(2,'0');
      label = key;
    } else {
      key = d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');
      label = d.toLocaleDateString('en-US',{month:'short',year:'numeric'});
    }
    if (!groups[key]) groups[key] = [];
    groups[key].push(h[metric]);
    labelFor[key] = label;
  });

  var sortedKeys = Object.keys(groups).sort();
  var labels = sortedKeys.map(function(k){ return labelFor[k]; });
  var p90Data = sortedKeys.map(function(k){ return p90(groups[k]); });
  var maxData = sortedKeys.map(function(k){ return Math.max.apply(null, groups[k]); });
  var avgData = sortedKeys.map(function(k){ return avg(groups[k]); });
  var countData = sortedKeys.map(function(k){ return groups[k].length; });

  var n=p90Data.length, sx=0, sy=0, sxy=0, sx2=0;
  p90Data.forEach(function(v,i){ sx+=i; sy+=v; sxy+=i*v; sx2+=i*i; });
  var slope = n>1 ? (n*sxy-sx*sy)/(n*sx2-sx*sx) : 0;
  var intercept = n>1 ? (sy-slope*sx)/n : sy;
  var trendData = p90Data.map(function(_,i){ return parseFloat((slope*i+intercept).toFixed(2)); });

  ctx._chart = new Chart(ctx, {
    type: 'line',
    data: { labels: labels, datasets: [
      {label:'90th Pct', data:p90Data, borderColor:color, backgroundColor:color+'22', pointRadius:5, borderWidth:2, tension:0.3, fill:true, order:2},
      {label:'Max', data:maxData, borderColor:'rgba(239,68,68,0.5)', backgroundColor:'transparent', pointRadius:2, borderWidth:1, borderDash:[4,4], order:3},
      {label:'Avg', data:avgData, borderColor:'rgba(148,163,184,0.6)', backgroundColor:'transparent', pointRadius:2, borderWidth:1, borderDash:[4,4], order:3},
      {label:'Trend', data:trendData, borderColor:'rgba(167,139,250,0.85)', backgroundColor:'transparent', pointRadius:0, borderWidth:2, borderDash:[6,3], order:1},
    ]},
    options: {
      responsive:true, maintainAspectRatio:false,
      plugins:{
        legend:{labels:{color:'#94a3b8',font:{size:9},boxWidth:8}},
        tooltip:{callbacks:{afterBody:function(items){return 'Events: '+countData[items[0].dataIndex];}}}
      },
      scales:{
        x:{ticks:{color:'#94a3b8',font:{size:9},maxRotation:45},grid:{color:'rgba(255,255,255,0.05)'}},
        y:{ticks:{color:'#94a3b8',font:{size:9}},grid:{color:'rgba(255,255,255,0.05)'},title:{display:true,text:'mph',color:'#94a3b8',font:{size:9}}}
      }
    }
  });

  if (badgeEl) {
    if (p90Data.length >= 2) {
      var change = p90Data[p90Data.length-1] - p90Data[0];
      var dir = slope > 0.05 ? '📈' : slope < -0.05 ? '📉' : '➡️';
      var dirColor = slope > 0.05 ? 'var(--green)' : slope < -0.05 ? 'var(--red)' : 'var(--text3)';
      badgeEl.innerHTML = ' · <span style="color:'+dirColor+';">'+dir+' '+(change>=0?'+':'')+change.toFixed(1)+' mph season</span>';
    } else {
      badgeEl.innerHTML = '';
    }
  }
}

function renderVeloLeaderboard() {
  var tbody = document.getElementById('velo-leaderboard-tbody');
  if (!tbody) return;


  var players = Object.keys(PLAYERS).filter(inTeamViews);
  var metric = veloLbMetric;

  var data = players.map(function(name) {
    var hist = (importedData.hitting && importedData.hitting[name]) || [];
    var vals = hist.map(function(h){ return h[metric] || 0; }).filter(function(v){ return v > 0; });
    if (!vals.length) return null;
    return {
      name: name,
      max: Math.max.apply(null, vals),
      p90: p90(vals),
      avg: avg(vals),
      events: vals.length,
    };
  }).filter(Boolean);

  data.sort(function(a,b){ return (a[veloLbSortCol]-b[veloLbSortCol])*veloLbSortDir; });

  var maxVal = data.length ? Math.max.apply(null, data.map(function(d){return d.max;})) : 1;
  function veloBar(val) {
    var pct = val/maxVal*100;
    return '<div style="display:inline-block;background:rgba(245,158,11,0.3);border-radius:2px;height:6px;width:'+pct.toFixed(0)+'px;max-width:80px;vertical-align:middle;margin-left:4px;"></div>';
  }

  if (!data.length) {
    tbody.innerHTML = '<tr><td colspan="6" style="padding:20px;text-align:center;color:var(--text3);">No '+VELO_METRIC_LABEL[metric]+' data imported yet</td></tr>';
    return;
  }

  var medals = ['🥇','🥈','🥉'];
  tbody.innerHTML = data.map(function(d, i) {
    var isCurrentPlayer = d.name === currentPlayer;
    var rowBg = isCurrentPlayer ? 'rgba(245,158,11,0.08)' : 'transparent';
    return '<tr style="border-bottom:1px solid var(--border);background:'+rowBg+';cursor:pointer;" onclick="selectPlayer(\''+d.name+'\')">'
      +'<td style="padding:7px 8px;text-align:center;font-size:14px;">'+(medals[i]||'#'+(i+1))+'</td>'
      +'<td style="padding:7px 8px;font-weight:600;color:'+(isCurrentPlayer?'#f59e0b':'#fff')+';white-space:nowrap;">'+d.name+'</td>'
      +'<td style="padding:7px 8px;text-align:right;font-weight:700;color:#f59e0b;">'+d.max.toFixed(1)+veloBar(d.max)+'</td>'
      +'<td style="padding:7px 8px;text-align:right;color:#f59e0b;">'+d.p90.toFixed(1)+'</td>'
      +'<td style="padding:7px 8px;text-align:right;color:var(--text2);">'+d.avg.toFixed(1)+'</td>'
      +'<td style="padding:7px 8px;text-align:right;color:var(--text3);">'+d.events+'</td>'
      +'</tr>';
  }).join('');
}

function renderSprintProfile() {
  var runs = heRunsData[currentPlayer]||[];
  var yearFlt = (document.getElementById('he-year-filter')||{}).value || 'all';
  if (yearFlt !== 'all') runs = runs.filter(function(r){ var d=safeParseDate(r.date); return d && String(d.getFullYear())===yearFlt; });
  if (!runs.length) return;

  // Classify all runs
  var classified = runs.map(function(r) {
    return Object.assign({}, r, {runType: classifyRun(r)});
  }).filter(function(r){ return r.speed>0 && r.dist>0; });

  var straight = classified.filter(function(r){ return r.runType==='str'; });
  var curved   = classified.filter(function(r){ return r.runType==='cur'; });
  var fielding = classified.filter(function(r){ return r.runType==='fld'; });

  // Filter for scatter
  var filtered = sprintFilter==='str' ? straight : sprintFilter==='cur' ? curved : sprintFilter==='fld' ? fielding : classified;

  // ── Key metrics ────────────────────────────────────────────────────────────
  function p90(arr){ var s=arr.filter(Boolean).sort(function(a,b){return a-b;}); return s.length?s[Math.floor(s.length*0.9)]:0; }
  var allSpeeds = classified.map(function(r){return r.speed;});
  var strSpeeds = straight.map(function(r){return r.speed;});
  var curSpeeds = curved.map(function(r){return r.speed;});
  var maxSpd = allSpeeds.length ? Math.max.apply(null,allSpeeds) : 0;

  var metricsEl = document.getElementById('sprint-metrics');
  if (metricsEl) {
    var cards = [
      {label:'Max Speed (all)',     val: maxSpd.toFixed(2)+' ft/s',        color:'#f59e0b'},
      {label:'Straight 90th%',      val: strSpeeds.length?p90(strSpeeds).toFixed(2)+' ft/s':'—', color:'var(--blue)'},
      {label:'Curved 90th%',        val: curSpeeds.length?p90(curSpeeds).toFixed(2)+' ft/s':'—', color:'var(--green)'},
      {label:'Curve Speed Loss',    val: (strSpeeds.length&&curSpeeds.length)?((p90(curSpeeds)-p90(strSpeeds)).toFixed(2)+' ft/s'):'—', color: p90(curSpeeds)<p90(strSpeeds)?'var(--red)':'var(--green)'},
    ];
    metricsEl.innerHTML = cards.map(function(c){
      return '<div class="card" style="padding:10px;text-align:center;">'
        +'<div style="font-size:18px;font-weight:700;color:'+c.color+';font-family:\'DM Mono\',monospace;">'+c.val+'</div>'
        +'<div style="font-size:9px;color:var(--text3);text-transform:uppercase;letter-spacing:.4px;margin-top:2px;">'+c.label+'</div>'
        +'</div>';
    }).join('');
  }

  // ── Scatter chart: Distance vs Speed ──────────────────────────────────────
  var scatterCtx = document.getElementById('sprintScatter');
  if (scatterCtx) {
    if (scatterCtx._chart) scatterCtx._chart.destroy();

    var datasets = [];
    if (sprintFilter==='all'||sprintFilter==='str') {
      datasets.push({ label:'⚡ Straight', data: straight.map(function(r){return {x:r.dist,y:r.speed,ctx:r.context};}),
        backgroundColor:'rgba(59,130,246,0.6)', pointRadius:5, pointHoverRadius:7 });
    }
    if (sprintFilter==='all'||sprintFilter==='cur') {
      datasets.push({ label:'↺ Curved', data: curved.map(function(r){return {x:r.dist,y:r.speed,ctx:r.context};}),
        backgroundColor:'rgba(34,197,94,0.6)', pointRadius:5, pointHoverRadius:7 });
    }
    if (sprintFilter==='all'||sprintFilter==='fld') {
      datasets.push({ label:'🧤 Fielding', data: fielding.map(function(r){return {x:r.dist,y:r.speed,ctx:r.context};}),
        backgroundColor:'rgba(168,85,247,0.5)', pointRadius:4, pointHoverRadius:6 });
    }

    scatterCtx._chart = new Chart(scatterCtx, {
      type:'scatter',
      data:{ datasets: datasets },
      options:{
        responsive:true, maintainAspectRatio:false,
        plugins:{
          legend:{ labels:{color:'#94a3b8',font:{size:10},boxWidth:10} },
          tooltip:{ callbacks:{ label:function(c){ return (c.raw.ctx||'Run')+': '+c.raw.x+'ft @ '+c.raw.y.toFixed(2)+' ft/s'; } } }
        },
        scales:{
          x:{ title:{display:true,text:'Distance (ft)',color:'#94a3b8',font:{size:10}}, ticks:{color:'#94a3b8',font:{size:10}}, grid:{color:'rgba(255,255,255,0.05)'} },
          y:{ title:{display:true,text:'Top Speed (ft/s)',color:'#94a3b8',font:{size:10}}, ticks:{color:'#94a3b8',font:{size:10}}, grid:{color:'rgba(255,255,255,0.05)'} }
        }
      }
    });
  }

  // ── Speed distribution histogram ───────────────────────────────────────────
  var distCtx = document.getElementById('sprintDist');
  if (distCtx) {
    if (distCtx._chart) distCtx._chart.destroy();

    // Build bins 20-34 ft/s in 0.5 increments
    var bins = []; var binLabels = [];
    for (var b=20; b<=34; b+=1) { bins.push(b); binLabels.push(b.toFixed(0)); }

    function binData(arr) {
      return bins.map(function(b){ return arr.filter(function(v){ return v>=b && v<b+1; }).length; });
    }

    var datasets2 = [];
    if (sprintFilter==='all'||sprintFilter==='str') {
      datasets2.push({ label:'⚡ Straight', data: binData(strSpeeds), backgroundColor:'rgba(59,130,246,0.6)', borderColor:'rgba(59,130,246,0.9)', borderWidth:1 });
    }
    if (sprintFilter==='all'||sprintFilter==='cur') {
      datasets2.push({ label:'↺ Curved', data: binData(curSpeeds), backgroundColor:'rgba(34,197,94,0.5)', borderColor:'rgba(34,197,94,0.8)', borderWidth:1 });
    }
    if (sprintFilter==='fld') {
      var fldSpeeds = fielding.map(function(r){return r.speed;});
      datasets2.push({ label:'🧤 Fielding', data: binData(fldSpeeds), backgroundColor:'rgba(168,85,247,0.5)', borderColor:'rgba(168,85,247,0.8)', borderWidth:1 });
    }

    distCtx._chart = new Chart(distCtx, {
      type:'bar',
      data:{ labels: binLabels, datasets: datasets2 },
      options:{
        responsive:true, maintainAspectRatio:false,
        plugins:{ legend:{ labels:{color:'#94a3b8',font:{size:10},boxWidth:10} } },
        scales:{
          x:{ title:{display:true,text:'Speed (ft/s)',color:'#94a3b8',font:{size:10}}, ticks:{color:'#94a3b8',font:{size:10}}, grid:{color:'rgba(255,255,255,0.05)'} },
          y:{ title:{display:true,text:'# Runs',color:'#94a3b8',font:{size:10}}, ticks:{color:'#94a3b8',font:{size:10}}, grid:{color:'rgba(255,255,255,0.05)'}  }
        }
      }
    });
  }

  // ── Straight vs Curved comparison per play type ────────────────────────────
  var compareEl = document.getElementById('sprint-compare');
  if (compareEl) {
    var metrics = [
      { label:'Max Speed',      str: strSpeeds.length?Math.max.apply(null,strSpeeds):0,      cur: curSpeeds.length?Math.max.apply(null,curSpeeds):0,      unit:' ft/s', fixed:2 },
      { label:'Avg Speed',      str: avg(strSpeeds),     cur: avg(curSpeeds),     unit:' ft/s', fixed:2 },
      { label:'90th Pct Speed', str: p90(strSpeeds),     cur: p90(curSpeeds),     unit:' ft/s', fixed:2 },
    ];
    compareEl.innerHTML = metrics.map(function(m){
      var diff = m.cur - m.str;
      var diffColor = diff >= 0 ? 'var(--green)' : 'var(--red)';
      return '<div class="card" style="padding:10px;">'
        +'<div style="font-size:9px;color:var(--text3);text-transform:uppercase;letter-spacing:.4px;margin-bottom:6px;">'+m.label+'</div>'
        +'<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">'
        +'<span style="font-size:10px;color:var(--blue);">⚡ Straight</span>'
        +'<span style="font-size:13px;font-weight:700;color:var(--blue);font-family:\'DM Mono\';">'+(m.str?m.str.toFixed(m.fixed):'—')+m.unit+'</span>'
        +'</div>'
        +'<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">'
        +'<span style="font-size:10px;color:var(--green);">↺ Curved</span>'
        +'<span style="font-size:13px;font-weight:700;color:var(--green);font-family:\'DM Mono\';">'+(m.cur?m.cur.toFixed(m.fixed):'—')+m.unit+'</span>'
        +'</div>'
        +(m.str&&m.cur?'<div style="font-size:9px;color:'+diffColor+';text-align:right;border-top:1px solid var(--border);padding-top:4px;">'+(diff>=0?'+':'')+diff.toFixed(m.fixed)+m.unit+' curved vs straight</div>':'')
        +'</div>';
    }).join('');
  }

  // Activate all buttons on first render
  document.querySelectorAll('.sp-btn').forEach(function(b){ b.style.opacity='1'; });
  var activeBtn = document.getElementById('sp-'+sprintFilter);
  document.querySelectorAll('.sp-btn').forEach(function(b){ b.style.fontWeight='400'; b.style.opacity='0.6'; });
  if (activeBtn) { activeBtn.style.fontWeight='700'; activeBtn.style.opacity='1'; }
}

// Populate the year filter with whatever years actually exist in this
// player's data, preserving the current selection if it's still valid.
function heRenderYearOptions(runs) {
  var sel = document.getElementById('he-year-filter');
  if (!sel) return;
  var years = Array.from(new Set(runs.map(function(r){
    var d = safeParseDate(r.date);
    return d && !isNaN(d.getTime()) ? d.getFullYear() : null;
  }).filter(Boolean))).sort(function(a,b){ return b-a; });

  var current = sel.value || 'all';
  sel.innerHTML = '<option value="all">All Years</option>' + years.map(function(y) {
    return '<option value="'+y+'">'+y+'</option>';
  }).join('');
  if (years.indexOf(parseInt(current)) >= 0 || current === 'all') sel.value = current;
}

function renderHERuns() {
  Hooks.emit('data:beforeHERuns');
  var r = renderHERunsCore.apply(this, arguments);
  Hooks.emit('data:heRuns');
  return r;
}
function renderHERunsCore() {
  var runs = heRunsData[currentPlayer] || [];
  if (!runs.length) {
    var tbody = document.getElementById('he-tbody');
    if (tbody) tbody.innerHTML = '<tr><td colspan="9" style="padding:20px;text-align:center;color:var(--text3);">No HE run data — upload a CSV above</td></tr>';
    return;
  }

  heRenderYearOptions(runs);

  // Apply filters
  var search  = (document.getElementById('he-search')||{}).value||'';
  var dateFlt = (document.getElementById('he-date-filter')||{}).value||'all';
  var yearFlt = (document.getElementById('he-year-filter')||{}).value||'all';
  var posFlt  = (document.getElementById('he-pos-filter')||{}).value||'all';
  var cutoff  = dateFlt!=='all' ? new Date(Date.now()-parseInt(dateFlt)*86400000) : null;

  // First pass: everything except the "Top Speed Only" toggle — this gives
  // us the actual currently-in-scope set (respecting year/date/position/
  // search), which is what both the 90th-percentile threshold AND the
  // summary cards should be based on, not the full all-time dataset.
  var scoped = runs.filter(function(r) {
    if (cutoff && safeParseDate(r.date) < cutoff) return false;
    if (yearFlt!=='all' && String(safeParseDate(r.date).getFullYear())!==yearFlt) return false;
    if (posFlt!=='all' && !(r.pos||'').toLowerCase().includes(posFlt.toLowerCase())) return false;
    if (search && !(r.context||'').toLowerCase().includes(search.toLowerCase()) &&
        !(r.base||'').toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });
  var p90speed = percentile90(scoped.map(function(r){return r.speed;}));
  var filtered = heTopOnly ? scoped.filter(function(r){ return r.speed >= p90speed; }) : scoped;

  // Sort
  filtered.sort(function(a,b) {
    var av,bv;
    if (heSortCol==='date')    { av=safeParseDate(a.date); bv=safeParseDate(b.date); }
    else if (heSortCol==='speed') { av=a.speed; bv=b.speed; }
    else if (heSortCol==='dist')  { av=a.dist;  bv=b.dist; }
    else if (heSortCol==='context'){ av=a.context; bv=b.context; }
    else { av=0; bv=0; }
    return typeof av==='string' ? av.localeCompare(bv)*heSortDir : (av-bv)*heSortDir;
  });

  // Summary cards — reflect whatever filters (year, date, position, search)
  // are currently set, not the full all-time dataset.
  var allSpeeds = scoped.map(function(r){return r.speed;}).filter(Boolean);
  var summary = document.getElementById('he-summary');
  if (summary) {
    var maxSpeed = allSpeeds.length ? Math.max.apply(null,allSpeeds) : 0;
    var avgSpeed = allSpeeds.length ? (allSpeeds.reduce(function(s,v){return s+v;},0)/allSpeeds.length) : 0;
    var p90 = percentile90(allSpeeds);
    var cards = [
      {label:'Total HE Runs',   val: scoped.length,         color:'var(--blue)',   unit:''},
      {label:'Max Speed',        val: maxSpeed.toFixed(2),   color:'#f59e0b',      unit:' ft/s'},
      {label:'Avg Speed',        val: avgSpeed.toFixed(2),   color:'var(--green)', unit:' ft/s'},
      {label:'90th Pct Speed',   val: p90.toFixed(2),        color:'#a78bfa',      unit:' ft/s'},
    ];
    summary.innerHTML = cards.map(function(c) {
      return '<div class="card" style="padding:10px;text-align:center;">'
        +'<div style="font-size:20px;font-weight:700;color:'+c.color+';font-family:\'DM Mono\',monospace;">'+c.val+c.unit+'</div>'
        +'<div style="font-size:9px;color:var(--text3);text-transform:uppercase;letter-spacing:.5px;margin-top:2px;">'+c.label+'</div>'
        +'</div>';
    }).join('');
  }

  // Speed chart — max speed per game. Uses the year-filtered `scoped` set
  // (not the full all-years `runs`) so it actually respects the year filter,
  // and keys by a year-safe ISO date (not the year-less "Mon DD" label) so
  // the same calendar day in different years can't collide/overwrite once
  // multi-year data exists.
  var byDate = {};
  var labelFor = {};
  scoped.forEach(function(r) {
    var d = safeParseDate(r.date);
    if (!d || isNaN(d.getTime())) return;
    var key = d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
    if (!(key in byDate) || r.speed > byDate[key]) byDate[key] = r.speed;
    labelFor[key] = fmtDate(r.date);
  });
  var sortedKeys = Object.keys(byDate).sort();
  var chartDates = sortedKeys.map(function(k){ return labelFor[k]; });
  var chartSpeeds = sortedKeys.map(function(k){ return byDate[k]; });
  var ctx = document.getElementById('heSpeedChart');
  if (ctx) {
    if (ctx._chart) ctx._chart.destroy();
    ctx._chart = new Chart(ctx, {
      type:'line',
      data:{ labels:chartDates, datasets:[{
        label:'Top Speed (ft/s)', data:chartSpeeds,
        borderColor:'#f59e0b', backgroundColor:'rgba(245,158,11,0.1)',
        pointRadius:4, borderWidth:2, tension:0.3, fill:true,
        pointBackgroundColor: chartSpeeds.map(function(s){ return s>=p90speed?'#ef4444':'#f59e0b'; }),
        pointRadius: chartSpeeds.map(function(s){ return s>=p90speed?6:3; }),
      }]},
      options:{ responsive:true, maintainAspectRatio:false,
        plugins:{ legend:{display:false},
          annotation:{ annotations:{
            p90line:{ type:'line', yMin:p90speed, yMax:p90speed, borderColor:'rgba(167,139,250,0.6)', borderDash:[4,4], borderWidth:1, label:{content:'90th pct',display:true,color:'#a78bfa',font:{size:9}} }
          }}
        },
        scales:{
          x:{ticks:{color:'#94a3b8',font:{size:9},maxRotation:45},grid:{color:'rgba(255,255,255,0.05)'}},
          y:{ticks:{color:'#94a3b8',font:{size:10}},grid:{color:'rgba(255,255,255,0.05)'},title:{display:true,text:'ft/s',color:'#94a3b8',font:{size:10}}}
        }
      }
    });
  }

  // Table
  var tbody = document.getElementById('he-tbody');
  var cnt   = document.getElementById('he-count');
  if (cnt) cnt.textContent = filtered.length+' runs';
  if (!tbody) return;

  renderSprintProfile();
  renderBurstAnalysis();
  renderSpeedZones();
  renderSpeedTrend();
  renderLeaderboard();
  tbody.innerHTML = filtered.map(function(r) {
    var isTop = r.speed >= p90speed;
    var speedColor = r.speed >= p90speed ? '#ef4444' : r.speed >= p90speed*0.95 ? '#f59e0b' : 'var(--text)';
    var rowBg = isTop ? 'rgba(245,158,11,0.05)' : 'transparent';
    var posIcon = (r.pos||'').includes('Batter')?'🏏':(r.pos||'').includes('Runner')?'🏃':(r.pos||'').includes('Field')?'🧤':'⚡';
    return '<tr style="border-bottom:1px solid var(--border);background:'+rowBg+';transition:background 0.1s;" '
      +'onmouseover="this.style.background=\'rgba(255,255,255,0.03)\'" onmouseout="this.style.background=\''+rowBg+'\'">'
      +'<td style="padding:7px 8px;white-space:nowrap;">'+fmtDate(r.date)+'</td>'
      +'<td style="padding:7px 8px;color:var(--text2);max-width:160px;">'+r.context+'</td>'
      +'<td style="padding:7px 8px;color:var(--text3);">'+posIcon+' '+r.pos+'</td>'
      +'<td style="padding:7px 8px;color:var(--text3);text-align:center;">'+r.inning+'</td>'
      +'<td style="padding:7px 8px;color:var(--text3);max-width:120px;font-size:10px;">'+r.base+'</td>'
      +'<td style="padding:7px 8px;text-align:right;font-weight:700;color:'+speedColor+';">'+r.speed.toFixed(2)+(isTop?' ★':'')+'</td>'
      +'<td style="padding:7px 8px;text-align:right;color:var(--text3);">'+r.dist+'</td>'
      +'<td style="padding:7px 8px;text-align:right;color:var(--text3);">'+(r.burst||'—')+'</td>'
      +'<td style="padding:7px 8px;text-align:center;">'
      +(r.link ? '<a href="'+r.link+'" target="_blank" style="color:#f59e0b;text-decoration:none;font-size:13px;" title="Watch play">▶</a>' : '—')
      +'</td>'
      +'</tr>';
  }).join('');
}

function percentile90(arr) {
  var vals = arr.filter(function(v){return v>0;}).sort(function(a,b){return a-b;});
  if (!vals.length) return 0;
  return vals[Math.floor(vals.length*0.9)] || vals[vals.length-1];
}

function heSort(col) {
  if (heSortCol===col) heSortDir*=-1; else { heSortCol=col; heSortDir=-1; }
  renderHERuns();
}

function filterHERuns() {
  renderHERuns();
  if (typeof renderSpeedTrend === 'function') renderSpeedTrend();
  if (typeof renderSprintProfile === 'function') renderSprintProfile();
  if (typeof renderBurstAnalysis === 'function') renderBurstAnalysis();
  if (typeof renderSpeedZones === 'function') renderSpeedZones();
  if (typeof renderLeaderboard === 'function') renderLeaderboard();
}

function heShowTopSpeed() {
  heTopOnly = !heTopOnly;
  var btn = document.getElementById('he-top-btn');
  if (btn) {
    btn.style.background = heTopOnly ? 'rgba(245,158,11,0.4)' : 'rgba(245,158,11,0.15)';
    btn.textContent = heTopOnly ? '✓ Top Speed Only' : '🏆 Top Speed Only';
  }
  renderHERuns();
}

function buildTeamList() {
  const el = document.getElementById('teamList');
  if (!el) return;
  // Position players only — exclude pitchers
  const posPairs = Object.entries(PLAYERS).filter(([n]) => inTeamViews(n));

  // Compute live status for each, then sort RED→YELLOW→GREEN, then by ACWR desc
  const withLive = posPairs.map(([name, p]) => {
    const live   = computeLiveACWR(name);
    const heAcwr = live ? live.heAcwr : p.heAcwr;
    const tdAcwr = live ? live.tdAcwr : p.tdAcwr;
    const as     = getAthleteStatus(name); // single source of truth — matches ribbon, Dashboard, Daily Brief
    const acwr   = as.acwr;
    const status = as.status;
    return { name, p, acwr, heAcwr, tdAcwr, status, strain: as.strain, monotony: as.monotony, reasons: as.reasons };
  });

  const ORDER = {RED:0, YELLOW:1, GREEN:2, NODATA:3};
  const sorted = withLive.sort((a,b) => {
    if (ORDER[a.status] !== ORDER[b.status]) return ORDER[a.status] - ORDER[b.status];
    return b.acwr - a.acwr;
  });

  // ── Team averages for delta display (position players only, non-zero values)
  const avgOf = (fn) => {
    const vals = withLive.map(fn).filter(v => v > 0);
    return vals.length ? vals.reduce((s,v)=>s+v,0)/vals.length : 0;
  };
  const teamAvgHE   = avgOf(({name,p}) => { const g=p.recentGames?.slice(-1)[0]; return g?.he||p.latestHE||0; });
  const teamAvgBat  = avgOf(({name,p}) => { const g=p.recentGames?.slice(-1)[0]; return g?.bat||p.latestBat||0; });
  const teamAvgExit = avgOf(({name,p}) => { const g=p.recentGames?.slice(-1)[0]; return g?.exit||p.latestExit||0; });
  const teamAvgJump = avgOf(({name,p}) => p.latestJump||0);

  const delta = (val, avg, higherIsBetter=true) => {
    if (!val || !avg) return '';
    const diff = val - avg;
    const pct  = ((diff / avg) * 100).toFixed(1);
    const pos  = diff >= 0;
    const good = higherIsBetter ? pos : !pos;
    const color = good ? 'var(--green)' : 'var(--red)';
    const sign  = pos ? '+' : '';
    return `<div style="font-size:9px;color:${color};font-family:\'DM Mono\',monospace;line-height:1.2;">${sign}${pct}%</div>`;
  };

  el.innerHTML = sorted.map(({name, p, acwr, status, strain: liveStrain, monotony: liveMonotony, reasons}) => {
    const sc         = athleteStatusClass(status);
    const init       = name.split(' ').map(n=>n[0]).join('');
    const lastGame   = p.recentGames?.length ? p.recentGames[p.recentGames.length-1] : null;

    // CMJ Drop Alert — flag if latest PPBM < 95% of 30-day average
    const cmjTrends = p.cmjTrends || [];
    const cmjStd30  = cmjTrends.filter(c => !c.type || c.type === 'CMJ').slice(-30);
    const cmjAvg30  = cmjStd30.length > 3 ? cmjStd30.reduce((s,c)=>s+(c.ppbm||0),0)/cmjStd30.length : 0;
    const cmjLatest = p.latestPPBM || 0;
    const cmjDrop   = cmjAvg30 > 0 && cmjLatest > 0 ? ((cmjLatest - cmjAvg30) / cmjAvg30 * 100) : null;
    const cmjAlert  = cmjDrop !== null && cmjDrop < -5;
    const topSpeed   = lastGame?.speed  || p.latestSpeed || 0;
    const heDist     = lastGame?.he     || p.latestHE    || 0;
    const totalDist  = lastGame?.dist   || p.latestDist  || 0;
    const batSpeed   = lastGame?.bat    || p.latestBat   || 0;
    const exitVelo   = lastGame?.exit   || p.latestExit  || 0;
    const jumpHt     = p.latestJump || 0;
    // Strain — use the same canonical values computeMonotonyStrain already
    // produced via getAthleteStatus above, instead of a second, independent
    // recalculation here (which used to drift from the "official" number).
    var ms = { strain: liveStrain || 0, monotony: liveMonotony || 0 };
    const coachNote  = getCoachNote(name, localISODate());
    const acwrZoneColor = acwrColor(acwr);
    const acwrLbl    = acwrLabel(acwr);
    const cmjAlertBadge = cmjAlert ? `<span style="background:rgba(239,68,68,0.2);border:1px solid rgba(239,68,68,0.5);border-radius:4px;padding:1px 5px;font-size:9px;color:var(--red);margin-left:4px;" title="CMJ PP/BM dropped ${Math.abs(cmjDrop).toFixed(1)}% from 30-day avg">▼CMJ ${Math.abs(cmjDrop).toFixed(0)}%</span>` : '';

    return `<div class="team-row" onclick="selectPlayer('${name.replace(/'/g,"\\'")}');switchTab('dashboard',document.querySelector('.nav-btn'))" style="cursor:pointer;">
      <div class="player-avatar" style="width:38px;height:38px;font-size:13px;flex-shrink:0;">${init}</div>
      <div style="min-width:120px;flex:0 0 auto;">
        <div class="team-name" style="display:flex;align-items:center;gap:4px;flex-wrap:wrap;">${name.split(' ').pop()}${cmjAlertBadge}${(function(){
          var tf=computePlayerFlags(name);
          return tf.length?'<span style="font-size:9px;font-weight:600;padding:1px 5px;background:rgba(239,68,68,0.15);border:1px solid rgba(239,68,68,0.4);border-radius:4px;color:var(--red);">'+tf.length+' flag'+(tf.length>1?'s':'')+'</span>':'';
        })()}</div>
        <div class="team-pos">${p.pos} · #${p.number}${coachNote ? ' · 📝' : ''}</div>
      </div>

      \x3C!-- ACWR -->
      <div style="text-align:right;min-width:64px;">
        <div style="font-family:\'DM Mono\',monospace;font-size:13px;color:${acwrZoneColor};">${acwr.toFixed(3)}</div>
        <div style="font-size:9px;color:var(--text3);text-transform:uppercase;letter-spacing:.4px;">ACWR</div>
      </div>

      \x3C!-- HE Distance -->
      <div style="text-align:right;min-width:56px;">
        <div style="font-family:\'DM Mono\',monospace;font-size:13px;color:${heDist&&teamAvgHE?(heDist>=teamAvgHE?'var(--green)':'var(--red)'):'var(--text)'};">${heDist ? heDist.toLocaleString() : '—'}</div>
        ${delta(heDist, teamAvgHE)}
        <div style="font-size:9px;color:var(--text3);text-transform:uppercase;letter-spacing:.4px;">HE ft</div>
      </div>

      \x3C!-- Total Distance -->
      <div style="text-align:right;min-width:64px;">
        <div style="font-family:\'DM Mono\',monospace;font-size:13px;">${totalDist ? totalDist.toLocaleString() : '—'}</div>
        <div style="font-size:9px;color:var(--text3);text-transform:uppercase;letter-spacing:.4px;">Tot ft</div>
      </div>

      \x3C!-- Top Speed -->
      <div style="text-align:right;min-width:52px;">
        <div style="font-family:\'DM Mono\',monospace;font-size:13px;">${topSpeed ? topSpeed.toFixed(1) : '—'}</div>
        <div style="font-size:9px;color:var(--text3);text-transform:uppercase;letter-spacing:.4px;">ft/s</div>
      </div>

      \x3C!-- Bat Speed -->
      <div style="text-align:right;min-width:52px;">
        <div style="font-family:\'DM Mono\',monospace;font-size:13px;color:${batSpeed&&teamAvgBat?(batSpeed>=teamAvgBat?'var(--green)':'var(--red)'):'var(--text)'};">${batSpeed ? batSpeed.toFixed(0) : '—'}</div>
        ${delta(batSpeed, teamAvgBat)}
        <div style="font-size:9px;color:var(--text3);text-transform:uppercase;letter-spacing:.4px;">Bat mph</div>
      </div>

      \x3C!-- Exit Velo -->
      <div style="text-align:right;min-width:52px;">
        <div style="font-family:\'DM Mono\',monospace;font-size:13px;color:${exitVelo&&teamAvgExit?(exitVelo>=teamAvgExit?'var(--green)':'var(--red)'):'var(--text)'};">${exitVelo ? exitVelo.toFixed(0) : '—'}</div>
        ${delta(exitVelo, teamAvgExit)}
        <div style="font-size:9px;color:var(--text3);text-transform:uppercase;letter-spacing:.4px;">EV mph</div>
      </div>

      \x3C!-- Jump Height -->
      <div style="text-align:right;min-width:52px;">
        <div style="font-family:\'DM Mono\',monospace;font-size:13px;color:${jumpHt&&teamAvgJump?(jumpHt>=teamAvgJump?'var(--green)':'var(--red)'):'var(--text)'};">${jumpHt ? jumpHt.toFixed(1) : '—'}</div>
        ${delta(jumpHt, teamAvgJump)}
        <div style="font-size:9px;color:var(--text3);text-transform:uppercase;letter-spacing:.4px;">Jump cm</div>
      </div>

      \x3C!-- Monotony -->
      <div style="text-align:right;min-width:52px;">
        <div style="font-family:\'DM Mono\',monospace;font-size:13px;color:${ms.monotony>1.5?'var(--red)':ms.monotony>1.0?'var(--yellow)':'var(--text)'};">${ms.monotony > 0 ? ms.monotony.toFixed(2) : '—'}</div>
        <div style="font-size:9px;color:var(--text3);text-transform:uppercase;letter-spacing:.4px;">Monotony</div>
      </div>

      \x3C!-- Strain -->
      <div style="text-align:right;min-width:56px;">
        <div style="font-family:\'DM Mono\',monospace;font-size:13px;color:${strainColorVar(name, ms.strain, 'var(--text)')};">${ms.strain > 0 ? ms.strain.toLocaleString() : '—'}</div>
        <div style="font-size:9px;color:var(--text3);text-transform:uppercase;letter-spacing:.4px;">Strain</div>
      </div>

      \x3C!-- Days since CMJ -->
      <div style="text-align:right;min-width:40px;">
        <div style="font-family:\'DM Mono\',monospace;font-size:13px;">${p.daysSinceCMJ ?? '—'}d</div>
        <div style="font-size:9px;color:var(--text3);text-transform:uppercase;letter-spacing:.4px;">CMJ</div>
      </div>

      <span class="pill ${sc}" title="${reasons && reasons.length ? reasons.join(', ') : 'Within normal range'}" style="min-width:72px;text-align:center;">${status === 'NODATA' ? 'NO DATA' : acwrLbl === 'OPTIMAL RANGE' ? status : acwrLbl}</span>
    </div>`;
  }).join('');

  // ── Team charts — position players only, live ACWR
  setTimeout(() => {
    const posNames  = withLive.map(x => x.name.split(' ').pop());
    const posAcwrs  = withLive.map(x => x.acwr);
    const posStatus = withLive.map(x => x.status);

    const green  = posStatus.filter(s=>s==='GREEN').length;
    const yellow = posStatus.filter(s=>s==='YELLOW').length;
    const red    = posStatus.filter(s=>s==='RED').length;

    mkChart('teamStatusChart',{
      type:'doughnut',
      data:{
        labels:['Optimal','Monitor','High Risk / Deload'],
        datasets:[{
          data:[green,yellow,red],
          backgroundColor:['rgba(34,197,94,0.75)','rgba(245,158,11,0.75)','rgba(239,68,68,0.75)'],
          borderColor:'transparent'
        }]
      },
      options:{
        responsive:true, maintainAspectRatio:false,
        plugins:{legend:{labels:{color:C.text2,font:{family:'DM Mono',size:11}}}}
      }
    });

    mkChart('teamAcwrChart',{
      type:'bar',
      data:{
        labels: posNames,
        datasets:[{
          label:'ACWR',
          data: posAcwrs,
          backgroundColor: posAcwrs.map(a =>
            a > 1.25 ? 'rgba(239,68,68,0.75)' :
            a < 0.75 ? 'rgba(245,158,11,0.65)' :
            a > 1.15 ? 'rgba(245,158,11,0.75)' :
            a < 0.85 ? 'rgba(245,158,11,0.65)' :
            'rgba(34,197,94,0.7)'
          ),
          borderWidth:0
        }]
      },
      options:{
        ...JSON.parse(JSON.stringify(defaultOpts)),
        plugins:{
          legend:{display:false},
          annotation:{annotations:{
            greenHigh:{type:'line',yMin:1.15,yMax:1.15,borderColor:'rgba(34,197,94,0.4)',borderDash:[4,3],borderWidth:1},
            greenLow: {type:'line',yMin:0.85,yMax:0.85,borderColor:'rgba(34,197,94,0.4)',borderDash:[4,3],borderWidth:1},
            redHigh:  {type:'line',yMin:1.25,yMax:1.25,borderColor:'rgba(239,68,68,0.5)',borderDash:[4,3],borderWidth:1},
          }}
        },
        scales:{
          x:{grid:{color:'rgba(255,255,255,0.04)'},ticks:{color:C.text2,font:{family:'DM Mono',size:10}}},
          y:{grid:{color:'rgba(255,255,255,0.05)'},ticks:{color:C.text2,font:{family:'DM Mono',size:10}},
             min:0, suggestedMax:1.5}
        }
      }
    });
  }, 100);
  renderTeamHeatmap();
  renderCorrelation();
}

