// js/app/17-print-pitchers-storage.js — part 17 of 21 of the dashboard core, split out of index.html
// Load order matters: index.html loads js/app/01 … 21 in order, where the inline script used to be.
// ══════════════════════════════════════════════
// PRINT / PDF
// ══════════════════════════════════════════════
function printSession() {
  const output  = document.getElementById('programOutput');
  if (!output || !output.innerHTML.trim()) { alert('Generate a program first.'); return; }
  const athlete = document.getElementById('prog-athlete')?.value || currentPlayer || 'Athlete';
  const p       = PLAYERS[athlete] || {};
  const live    = computeLiveACWR(athlete);
  const acwr    = live ? live.acwr : (p.acwr || '—');
  const readiness = p.readiness ? p.readiness.toFixed(3) : '—';
  const status    = p.status || '—';
  const daysSince = p.daysSinceCMJ !== undefined ? p.daysSinceCMJ : '—';
  const date      = new Date().toLocaleDateString('en-US',{weekday:'long',year:'numeric',month:'long',day:'numeric'});
  const scope     = currentScope === 'day' ? 'Single Session' : currentScope === 'week' ? 'Weekly Plan' : 'Mesocycle';
  const mesoLabel = (MESO[document.getElementById('prog-meso')?.value]||{}).label || '';

  const win = window.open('','_blank','width=900,height=750');
  win.document.write(`<!DOCTYPE html><html><head>
  <title>${athlete} — ${scope}\x3C/title>
  <link href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=DM+Sans:wght@400;500;600&family=DM+Mono:wght@400;500&display=swap" rel="stylesheet">
  <style>
    *{box-sizing:border-box;margin:0;padding:0;}
    body{font-family:'DM Sans',sans-serif;background:#fff;color:#111;padding:28px 36px;font-size:13px;}

    /* ── HEADER ── */
    .print-header{display:flex;align-items:flex-start;justify-content:space-between;padding-bottom:14px;border-bottom:3px solid #0E3386;margin-bottom:20px;}
    .print-logo{display:flex;align-items:center;gap:10px;}
    .print-logo-icon{width:40px;height:40px;background:#0E3386;border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:22px;color:#fff;}
    .print-org{font-family:'Bebas Neue',sans-serif;font-size:22px;letter-spacing:1px;color:#0E3386;}
    .print-dept{font-size:10px;color:#666;letter-spacing:.5px;text-transform:uppercase;}
    .print-name{font-family:'Bebas Neue',sans-serif;font-size:36px;letter-spacing:2px;color:#111;text-align:right;}
    .print-meta{font-size:11px;color:#666;text-align:right;margin-top:2px;}

    /* ── ATHLETE STATS STRIP ── */
    .stats-strip{display:grid;grid-template-columns:repeat(5,1fr);gap:0;border:1px solid #e0e0e0;border-radius:8px;overflow:hidden;margin-bottom:20px;}
    .stat-cell{padding:10px 14px;border-right:1px solid #e0e0e0;}
    .stat-cell:last-child{border-right:none;}
    .stat-label{font-size:9px;text-transform:uppercase;letter-spacing:.8px;color:#888;margin-bottom:3px;}
    .stat-value{font-family:'DM Mono',monospace;font-size:18px;font-weight:500;color:#111;}
    .stat-value.green{color:#16a34a;}
    .stat-value.yellow{color:#b45309;}
    .stat-value.red{color:#dc2626;}

    /* ── PROGRAM BLOCKS ── */
    .program-block{border:1px solid #e0e0e0;border-radius:8px;margin-bottom:14px;overflow:hidden;break-inside:avoid;}
    .block-header{background:#0E3386;color:#fff;padding:10px 16px;display:flex;align-items:center;gap:12px;}
    .block-header *{color:#fff!important;}
    .pair-letter{font-family:'Bebas Neue',sans-serif;font-size:22px;color:rgba(255,255,255,0.5)!important;}
    .pair-tag{font-size:12px;font-weight:600;}
    .block-tag{margin-left:auto;font-size:10px;padding:2px 8px;border-radius:6px;background:rgba(255,255,255,0.15);}
    .block-body{padding:0;}

    /* ── EXERCISE ROWS ── */
    .col-head{display:grid;grid-template-columns:2.5fr .5fr .7fr .8fr 1.2fr .7fr 1.5fr;background:#f8f8f8;border-bottom:1px solid #e0e0e0;}
    .col-head>div{padding:5px 10px;font-size:9px;font-weight:700;color:#888;letter-spacing:.5px;text-transform:uppercase;}
    .exercise-row{display:grid;grid-template-columns:2.5fr .5fr .7fr .8fr 1.2fr .7fr 1.5fr;border-top:1px solid #f0f0f0;align-items:center;}
    .exercise-row>div{padding:8px 10px;font-size:12px;}
    .ex-name{font-weight:600;color:#111;}
    .ex-detail{font-family:'DM Mono',monospace;font-size:11px;color:#444;text-align:center;}
    .load-display{font-family:'DM Mono',monospace;font-size:11px;}

    /* ── RATIONALE ── */
    .rationale-box{margin:12px 16px;padding:10px 14px;background:#f0f4ff;border-left:3px solid #0E3386;border-radius:0 6px 6px 0;font-size:11px;color:#444;line-height:1.6;}
    .rationale-box strong{color:#0E3386;}

    /* ── WEEK HEADERS ── */
    .week-header{font-family:'Bebas Neue',sans-serif;font-size:18px;letter-spacing:1px;color:#0E3386;padding:12px 0 6px;border-bottom:2px solid #0E3386;margin:20px 0 12px;}

    /* ── FOOTER ── */
    .print-footer{margin-top:24px;padding-top:12px;border-top:1px solid #e0e0e0;display:flex;justify-content:space-between;font-size:10px;color:#aaa;}

    @media print{
      body{padding:16px 20px;}
      .no-print{display:none!important;}
      .program-block{break-inside:avoid;}
    }
  \x3C/style></head><body>

  <div class="no-print" style="background:#0E3386;color:#fff;padding:10px 20px;display:flex;gap:12px;align-items:center;margin:-28px -36px 20px;">
    <span style="font-family:'DM Mono',monospace;font-size:12px;flex:1;">Ready to print — click Print below or use Ctrl/Cmd+P</span>
    <button onclick="window.print()" style="background:#CC3433;border:none;color:#fff;padding:8px 20px;border-radius:6px;cursor:pointer;font-weight:600;font-size:13px;">🖨 Print / Save PDF</button>
  </div>

  <div class="print-header">
    <div class="print-logo">
      <div class="print-logo-icon" style="font-family:'Bebas Neue',sans-serif;letter-spacing:.04em;">MW</div>
      <div>
        <div class="print-org">Mark Weisman</div>
        <div class="print-dept">Strength &amp; Conditioning · Sports Science</div>
      </div>
    </div>
    <div>
      <div class="print-name">${athlete}</div>
      <div class="print-meta">${posLabel(p)} &nbsp;·&nbsp; ${date}</div>
      <div class="print-meta" style="margin-top:2px;color:#0E3386;font-weight:600;">${scope} &nbsp;·&nbsp; ${mesoLabel}</div>
    </div>
  </div>

  <div class="stats-strip">
    <div class="stat-cell">
      <div class="stat-label">Readiness</div>
      <div class="stat-value ${status==='GREEN'?'green':status==='RED'?'red':'yellow'}">${readiness}</div>
    </div>
    <div class="stat-cell">
      <div class="stat-label">ACWR</div>
      <div class="stat-value ${acwr>1.25||acwr<0.75?'red':acwr>1.15||acwr<0.85?'yellow':'green'}">${typeof acwr==='number'?acwr.toFixed(3):acwr}</div>
    </div>
    <div class="stat-cell">
      <div class="stat-label">Status</div>
      <div class="stat-value ${status==='GREEN'?'green':status==='RED'?'red':'yellow'}">${status}</div>
    </div>
    <div class="stat-cell">
      <div class="stat-label">Days Since CMJ</div>
      <div class="stat-value">${daysSince}</div>
    </div>
    <div class="stat-cell">
      <div class="stat-label">Jump Height (PR)</div>
      <div class="stat-value">${p.bests?.jump||'—'} cm</div>
    </div>
  </div>

  <div id="print-content">${output.innerHTML}</div>

  <div class="print-footer">
    <span>Mark Weisman S&amp;C — Confidential</span>
    <span>Generated ${date}</span>
  </div>

  \x3Cscript>
    // Clean up interactive elements for print
    document.querySelectorAll('button,.ex-row-actions,.add-ex-row-btn,#save-bar').forEach(el=>el.remove());
    document.querySelectorAll('input[type=text],input[type=number]').forEach(el=>{
      const span=document.createElement('span');
      span.textContent=el.value||'—';
      span.style.cssText=el.style.cssText||'font-family:DM Mono,monospace;font-size:12px;';
      el.parentNode.replaceChild(span,el);
    });
    document.querySelectorAll('select').forEach(el=>{
      const span=document.createElement('span');
      span.textContent=el.options[el.selectedIndex]?.text||'—';
      el.parentNode.replaceChild(span,el);
    });
    window.onload=()=>window.print();
  <\/script>
  </body></html>`);
  win.document.close();
}

// ══════════════════════════════════════════════
// PITCHER DASHBOARD
// ══════════════════════════════════════════════
function renderPitcherDashboard(p) {
  const panel = document.getElementById('pitcherPanel');
  const hittingPanel = document.getElementById('hittingPanel');
  if (!panel) return;

  const isPitcher = ['SP','RP'].includes(p.pos);
  panel.style.display        = isPitcher ? 'block' : 'none';
  if (hittingPanel) hittingPanel.style.display = isPitcher ? 'none' : 'block';
  if (!isPitcher) return;

  const pitcherData = ((importedData.pitcher || {})[currentPlayer] || [])
    .slice().sort((a,b) => new Date(a.date) - new Date(b.date));

  if (!pitcherData.length) {
    panel.innerHTML = `<div class="card" style="padding:20px;text-align:center;color:var(--text3);font-size:13px;">
      No pitcher data imported yet.<br>Use <b>Data Import → Manual Entry → Pitchers</b> to log sessions.
    </div>`;
    return;
  }

  const labels   = pitcherData.map(r => { try { return new Date(r.date+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric'}); } catch { return r.date; }});
  const avgVelos = pitcherData.map(r => r.avgVelo || 0);
  const maxVelos = pitcherData.map(r => r.maxVelo || 0);
  const counts   = pitcherData.map(r => r.pitchCount || 0);
  const last     = pitcherData[pitcherData.length - 1];

  const totalPitches28 = pitcherData
    .filter(r => (new Date() - new Date(r.date)) / 86400000 <= 28)
    .reduce((s,r) => s + (r.pitchCount||0), 0);
  const totalPitches7  = pitcherData
    .filter(r => (new Date() - new Date(r.date)) / 86400000 <= 7)
    .reduce((s,r) => s + (r.pitchCount||0), 0);

  panel.innerHTML = `
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:16px;">
      <div class="card" style="padding:16px;">
        <div class="card-title">ARM VELOCITY</div>
        <div style="display:flex;gap:24px;margin:8px 0;">
          <div>
            <div style="font-family:'DM Mono',monospace;font-size:22px;color:var(--cubs-red);">${last.avgVelo?.toFixed(1)||'—'}</div>
            <div style="font-size:10px;color:var(--text3);">Avg Velo (mph)</div>
          </div>
          <div>
            <div style="font-family:'DM Mono',monospace;font-size:22px;color:var(--cubs-blue);">${last.maxVelo?.toFixed(1)||'—'}</div>
            <div style="font-size:10px;color:var(--text3);">Max Velo (mph)</div>
          </div>
        </div>
        <div class="chart-wrap" style="height:120px;"><canvas id="pitcherVeloChart"></canvas></div>
      </div>
      <div class="card" style="padding:16px;">
        <div class="card-title">PITCH COUNT WORKLOAD</div>
        <div style="display:flex;gap:24px;margin:8px 0;">
          <div>
            <div style="font-family:'DM Mono',monospace;font-size:22px;color:var(--cubs-red);">${totalPitches7}</div>
            <div style="font-size:10px;color:var(--text3);">7-Day Pitches</div>
          </div>
          <div>
            <div style="font-family:'DM Mono',monospace;font-size:22px;color:var(--cubs-blue);">${totalPitches28}</div>
            <div style="font-size:10px;color:var(--text3);">28-Day Pitches</div>
          </div>
        </div>
        <div class="chart-wrap" style="height:120px;"><canvas id="pitcherCountChart"></canvas></div>
      </div>
    </div>
    <div class="card" style="padding:16px;margin-bottom:16px;">
      <div class="card-title">SESSION HISTORY</div>
      <table style="width:100%;border-collapse:collapse;font-size:12px;margin-top:8px;">
        <thead><tr style="color:var(--text3);font-size:10px;letter-spacing:.5px;">
          <th style="text-align:left;padding:4px 8px;">DATE</th>
          <th style="text-align:center;padding:4px 8px;">TYPE</th>
          <th style="text-align:center;padding:4px 8px;">AVG VELO</th>
          <th style="text-align:center;padding:4px 8px;">MAX VELO</th>
          <th style="text-align:center;padding:4px 8px;">PITCHES</th>
        </tr></thead>
        <tbody>
          ${pitcherData.slice().reverse().slice(0,10).map(r => `<tr style="border-top:1px solid var(--border);">
            <td style="padding:6px 8px;font-family:'DM Mono',monospace;">${(()=>{try{return new Date(r.date+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric'});}catch{return r.date;}})()}</td>
            <td style="padding:6px 8px;text-align:center;"><span class="pill" style="font-size:9px;">${r.sessionType||'—'}</span></td>
            <td style="padding:6px 8px;text-align:center;font-family:'DM Mono',monospace;color:var(--cubs-red);">${r.avgVelo?.toFixed(1)||'—'}</td>
            <td style="padding:6px 8px;text-align:center;font-family:'DM Mono',monospace;color:var(--cubs-blue);">${r.maxVelo?.toFixed(1)||'—'}</td>
            <td style="padding:6px 8px;text-align:center;font-family:'DM Mono',monospace;">${r.pitchCount||'—'}</td>
          </tr>`).join('')}
        </tbody>
      </table>
    </div>`;

  // Render charts
  setTimeout(() => {
    const baseOpts = JSON.parse(JSON.stringify(defaultOpts));
    mkChart('pitcherVeloChart', {type:'line', data:{labels, datasets:[
      {label:'Avg Velo', data:avgVelos, borderColor:C.red, backgroundColor:'rgba(204,52,51,0.1)', fill:true, tension:0.4, pointRadius:3},
      {label:'Max Velo', data:maxVelos, borderColor:C.blue, borderDash:[4,4], tension:0.4, pointRadius:3},
    ]}, options:{...baseOpts, plugins:{...baseOpts.plugins, legend:{labels:{color:C.text2,font:{size:10}}}}}});

    mkChart('pitcherCountChart', {type:'bar', data:{labels, datasets:[
      {label:'Pitch Count', data:counts, backgroundColor:'rgba(59,122,196,0.5)', borderColor:C.blue, borderWidth:1}
    ]}, options:{...baseOpts, plugins:{legend:{display:false}}}});
  }, 50);
}

// ══════════════════════════════════════════════
// NAVIGATION
// ══════════════════════════════════════════════


// ══════════════════════════════════════════════
// PROGRAM STORAGE (session-persistent + localStorage)
// ══════════════════════════════════════════════


// ── PROGRAM TEMPLATES ──────────────────────────────────────────────────────
// OC_PROGRAMS (the program template library) lives in data/oc-programs.js

function renderTemplateHTML(name) {
  var prog = OC_PROGRAMS[name];
  if (!prog) return '<p style="color:#888;">Not found</p>';
  var TYPE_CONFIG = {
    lift:{icon:'🏋️ LIFT',cols:['Sets','Reps','Tempo','Load','Rest','Notes'],keys:['sets','reps','tempo','load','rest','notes']},
    speed:{icon:'⚡ SPEED',cols:['Sets','Reps','Distance','Intensity','Rest','Notes'],keys:['sets','reps','distance','intensity','rest','notes']},
    acceleration:{icon:'🚀 ACCEL',cols:['Sets','Reps','Distance','Intensity','Rest','Notes'],keys:['sets','reps','distance','intensity','rest','notes']},
    cod:{icon:'🔀 COD',cols:['Sets','Reps','Distance','Intensity','Rest','Notes'],keys:['sets','reps','distance','intensity','rest','notes']},
    esd:{icon:'🚴 ESD',cols:['Sets','Reps','Distance','Load','Rest','Notes'],keys:['sets','reps','distance','load','rest','notes']},
    recovery:{icon:'🧘 RECOVERY',cols:['Duration','Notes'],keys:['reps','notes']},
    general:{icon:'📋 SESSION',cols:['Sets','Reps','Distance','Load','Rest','Notes'],keys:['sets','reps','distance','load','rest','notes']},
  };
  return prog.map(function(s) {
    var cfg = TYPE_CONFIG[s.type] || TYPE_CONFIG.general;
    var sessionLabel = [s.session, s.day, s.week].filter(Boolean).join(' · ');
    var hdr = cfg.cols.map(function(c){
      return '<th style="padding:4px 8px;font-size:9px;text-transform:uppercase;letter-spacing:1px;color:#888;font-weight:600;text-align:left;white-space:nowrap;">'+c+'</th>';
    }).join('');
    var rows = s.exercises.map(function(e){
      var cells = cfg.keys.map(function(k){
        return '<td contenteditable="true" class="oc-cell" style="padding:5px 8px;font-size:11px;font-family:monospace;color:rgba(255,255,255,0.8);min-width:55px;outline:none;">'+(e[k]||'')+'</td>';
      }).join('');
      return '<tr style="border-bottom:1px solid rgba(255,255,255,0.04);"><td contenteditable="true" class="oc-cell" style="padding:5px 8px;font-size:11px;font-weight:500;min-width:170px;outline:none;">'+e.name+'</td>'+cells+'</tr>';
    }).join('');
    return '<div style="margin-bottom:18px;">'
      +'<div style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:1.5px;color:#4d9fff;margin-bottom:6px;padding-bottom:4px;border-bottom:1px solid rgba(77,159,255,0.2);">'
      +sessionLabel+' <span style="color:#888;font-weight:400;margin-left:8px;">'+cfg.icon+'</span></div>'
      +'<div style="overflow-x:auto;"><table style="width:100%;border-collapse:collapse;">'
      +'<thead><tr><th style="padding:4px 8px;font-size:9px;text-transform:uppercase;letter-spacing:1px;color:#888;font-weight:600;text-align:left;min-width:170px;">Exercise</th>'+hdr+'</tr></thead>'
      +'<tbody>'+rows+'</tbody></table></div></div>';
  }).join('');
}

function openProgram(id) {
  var prog = SAVED_PROGRAMS.find(function(p){ return p.id==id; });
  if (!prog) return;
  var existing = document.getElementById('oc-prog-modal');
  if (existing) existing.remove();
  var modal = document.createElement('div');
  modal.id = 'oc-prog-modal';
  modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.88);z-index:9999;display:flex;align-items:flex-start;justify-content:center;padding:20px;overflow-y:auto;';
  var box = document.createElement('div');
  box.style.cssText = 'background:#1a1f2e;border:1px solid rgba(255,255,255,0.1);border-radius:12px;width:100%;max-width:960px;padding:24px;';

  // Build content — prefer pbState (Program Builder programs), fall back to html/content
  var content = '';
  var templateKey = prog.isTemplate ? Object.keys(OC_PROGRAMS).find(function(k){return k===prog.name;}) : null;
  if (templateKey) {
    content = renderTemplateHTML(templateKey);
  } else if (prog.pbState && prog.pbState.weekData && prog.pbState.weekData.length) {
    content = renderPBStateAsHTML(prog.pbState, prog.name);
  } else {
    content = prog.html || prog.content || '<div style="color:#888;padding:20px;text-align:center;">No content — open in Program Builder and resave.</div>';
  }

  box.innerHTML = '<div style="display:flex;align-items:center;gap:12px;margin-bottom:16px;flex-wrap:wrap;">'
    +'<div style="flex:1;"><div style="font-size:17px;font-weight:700;color:#fff;">'+prog.name+'</div>'
    +'<div style="font-size:11px;color:#888;margin-top:2px;">'+(prog.notes||'')+'</div></div>'
    +(prog.pbState ? '<button onclick="pbLoadFromProgram('+id+')" style="padding:8px 14px;background:rgba(99,102,241,0.2);border:1px solid rgba(99,102,241,0.5);border-radius:6px;color:#818cf8;font-size:12px;font-weight:700;cursor:pointer;">✏ Edit in Builder</button>' : '')
    +'<button onclick="shareProgram(\''+id+'\')" style="padding:8px 14px;background:rgba(79,142,247,0.15);border:1px solid rgba(79,142,247,0.4);border-radius:6px;color:#6BA3F8;font-size:12px;cursor:pointer;">🔗 Share</button>'
    +'<button id="oc-close-btn" style="padding:8px 12px;background:rgba(255,255,255,0.08);border:none;border-radius:6px;color:#ccc;font-size:12px;cursor:pointer;">✕ Close</button>'
    +'</div>'
    +'<div id="oc-prog-content">'+content+'</div>';

  modal.appendChild(box);
  document.body.appendChild(modal);
  document.getElementById('oc-close-btn').onclick = function() { modal.remove(); };
  modal.addEventListener('click', function(e) { if(e.target===modal) modal.remove(); });
}

// Load a saved program back into Program Builder for editing
function pbLoadFromProgram(id) {
  var prog = SAVED_PROGRAMS.find(function(p){ return p.id==id; });
  if (!prog || !prog.pbState) { showStatus('No builder state saved — rebuild manually'); return; }
  var existing = document.getElementById('oc-prog-modal');
  if (existing) existing.remove();
  // Inject as a draft and load it
  pbDrafts.unshift({ id: prog.id, name: prog.name, athlete: prog.pbState.athlete || prog.athlete, pbState: prog.pbState, updated: Date.now() });
  pbLoadDraft(prog.id);
  PB_STATE._savedProgId = prog.isAssigned ? (prog.sourceProgramId || null) : prog.id;
  var _nm = document.getElementById('pb-program-name'); if (_nm) _nm.value = prog.name || '';
  switchProgTab('builder', document.getElementById('ptab-builder'));
}

// Render pbState as readable HTML for the view modal
function renderPBStateAsHTML(state, progName) {
  var bucketColors = { primary_compound:'#AFA9EC', strength_accessory:'#5DCAA5', athletic_power:'#EF9F27', isolation_rehab:'#ED93B1' };
  var pairColors = {A:'#AFA9EC',B:'#5DCAA5',C:'#EF9F27',D:'#ED93B1',E:'#85B7EB',F:'#F0997B',G:'#f59e0b',H:'#a78bfa'};

  var html = '';
  state.weekData.forEach(function(wk) {
    html += '<div style="margin-bottom:24px;">'
      +'<div style="font-size:13px;font-weight:700;color:#6BA3F8;margin-bottom:10px;padding-bottom:6px;border-bottom:1px solid rgba(255,255,255,0.1);">Week '+wk.week+(wk.isDeload?' · Deload':'')+'</div>';

    wk.days.forEach(function(day) {
      if (day.type === 'off' || !(day.blocks||[]).length) return;
      html += '<div style="margin-bottom:14px;">'
        +'<div style="font-size:11px;font-weight:700;color:#fff;margin-bottom:6px;">'+day.day+' · '+day.label+'</div>';

      day.blocks.forEach(function(block) {
        if (block.blockType === 'session-header') {
          html += '<div style="font-size:10px;color:var(--green,#22c55e);font-weight:700;text-transform:uppercase;margin:8px 0 4px;">— '+block.label+' —</div>';
          return;
        }
        if (!(block.exercises||[]).length) return;

        var isSpd = block.blockType === 'speed';
        var bColor = isSpd ? '#f59e0b' : '#818cf8';
        html += '<div style="margin-bottom:8px;border-left:2px solid '+bColor+';padding-left:8px;">'
          +'<div style="font-size:10px;font-weight:700;color:'+bColor+';margin-bottom:4px;">'+(block.label||block.blockType)+'</div>'
          +'<table style="width:100%;border-collapse:collapse;font-size:11px;">'
          +'<tr style="color:rgba(255,255,255,0.4);font-size:9px;font-weight:600;">'
          +(block.exercises.some(function(e){ return e.pair; }) ? '<th style="text-align:left;padding:2px 6px 2px 0;width:20px;">P</th>' : '')
          +'<th style="text-align:left;padding:2px 6px 2px 0;">Exercise</th>'
          +'<th style="text-align:center;padding:2px 4px;width:36px;">Sets</th>'
          +'<th style="text-align:center;padding:2px 4px;width:36px;">Reps</th>'
          +(isSpd ? '<th style="text-align:center;padding:2px 4px;width:56px;">Dist</th>' : '<th style="text-align:center;padding:2px 4px;width:48px;">Load</th>')
          +'<th style="text-align:center;padding:2px 4px;width:52px;">Rest</th>'
          +'<th style="text-align:left;padding:2px 4px;">Notes</th>'
          +'</tr>';

        var hasPair = block.exercises.some(function(e){ return e.pair; });
        block.exercises.filter(function(e){ return e.name; }).forEach(function(ex) {
          var dbEx = EXERCISE_DB.find(function(e){ return e && e.name === ex.name; });
          var pc = ex.pair ? (pairColors[ex.pair]||'#6BA3F8') : '';
          html += '<tr style="border-top:1px solid rgba(255,255,255,0.04);">'
            +(hasPair ? '<td style="padding:4px 6px 4px 0;text-align:center;font-weight:800;font-size:10px;color:'+pc+';">'+(ex.pair||'')+'</td>' : '')
            +'<td style="padding:4px 6px 4px 0;color:#fff;font-weight:600;">'+ex.name
            +(dbEx&&dbEx.muscle_head ? '<span style="font-size:9px;color:rgba(255,255,255,0.4);margin-left:4px;">'+dbEx.muscle_head+'</span>' : '')
            +'</td>'
            +'<td style="text-align:center;padding:4px;color:#94a3b8;">'+(ex.sets||'—')+'</td>'
            +'<td style="text-align:center;padding:4px;color:#94a3b8;">'+(ex.reps||'—')+'</td>'
            +(isSpd ? '<td style="text-align:center;padding:4px;color:#94a3b8;">'+(ex.distance||'—')+'</td>'
                    : '<td style="text-align:center;padding:4px;color:#94a3b8;">'+(ex.load||'—')+'</td>')
            +'<td style="text-align:center;padding:4px;color:#94a3b8;">'+(ex.rest||'—')+'</td>'
            +'<td style="padding:4px;color:rgba(255,255,255,0.5);font-style:italic;font-size:10px;">'+(ex.notes||ex.tempo||'')+'</td>'
            +'</tr>';
        });

        html += '</table></div>';
      });
      html += '</div>';
    });
    html += '</div>';
  });

  return html || '<div style="color:#888;padding:20px;text-align:center;">No sessions built yet.</div>';
}

// Your 2024–25 off-season programs (data/oc-programs.js) live in My Programs under
// 📦 Archive. They're the old format — view / print only; the builder can't load them.
// This only ever ADDS missing ones. (It used to delete every saved template first,
// whenever its "seeded" flag was missing — e.g. on a new browser — which is how
// saved templates disappeared.)
function seedMyPrograms() {
  var changed = false;
  SAVED_PROGRAMS.forEach(function (p) {
    if (OC_PROGRAMS[p.name] && !p.pbState && p.isTemplate && !p.archived) { p.archived = true; changed = true; }
  });
  var deleted = programsDeleted();
  Object.keys(OC_PROGRAMS).forEach(function(name, i) {
    var sessions = OC_PROGRAMS[name];
    var isNico = name.indexOf('Nico') === 0;
    var id = 1700000000 + i;
    if (deleted[String(id)] || SAVED_PROGRAMS.some(function (p) { return String(p.id) === String(id) || (p.archived && p.name === name); })) return;
    changed = true;
    SAVED_PROGRAMS.push({
      id: id,
      name: name,
      notes: (isNico ? 'Nico Hoerner Off-Season · ' : 'Off-Season 24-25 · ') + sessions.length + ' sessions',
      athlete: isNico ? 'Nico Hoerner' : 'Template Library',
      meso: 'off-season', macro: 'off-season',
      scope: sessions.length > 5 ? 'meso' : 'week',
      scopeLabel: 'Mesocycle',
      mesoLabel: name.slice(0,30),
      html: '',
      created: new Date(Date.now() - (Object.keys(OC_PROGRAMS).length - i) * 86400000).toISOString(),
      isTemplate: true,
      archived: true,
    });
  });
  if (changed) persistPrograms();
}

const STORAGE_KEY = 'cubs_sc_programs_v1';
const GAMES_KEY   = 'cubs_sc_games_v1';
const SCHEDULE_KEY= 'cubs_sc_schedule_v1';

// Always start with empty game schedule - loadCubsSchedule() rebuilds from canonical data
localStorage.removeItem(GAMES_KEY);

// Load from localStorage on startup
let SAVED_PROGRAMS = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
let GAME_SCHEDULE  = []; // always starts empty, populated by loadCubsSchedule()
let WORKOUT_SCHEDULE = JSON.parse(localStorage.getItem(SCHEDULE_KEY) || '[]');

// ── My Programs in the cloud ────────────────────────────────────────────────
// My Programs (drafts, sent copies, templates, archive) are saved in this browser
// and synced to the cloud (cubs_sc_data → cubs_sc_programs_v1) like every other
// cubs_sc_* key. Two browsers' copies MERGE program by program (newest change
// wins), so neither can wipe the other's. Deletions are remembered in
// cubs_sc_programs_deleted_v1 so a deleted program can't come back from the
// other copy. Each program gets _ts (when it last changed) as it's saved.
const PROGRAMS_DELETED_KEY = 'cubs_sc_programs_deleted_v1';
var _progSnap = {};   // id → JSON at the last save, to tell which programs changed
function _progJSON(p) { var c = Object.assign({}, p); delete c._ts; return JSON.stringify(c); }
SAVED_PROGRAMS.forEach(function (p) { _progSnap[String(p.id)] = _progJSON(p); });

function persistPrograms() {
  var now = Date.now(), snap = {};
  SAVED_PROGRAMS.forEach(function (p) {
    var id = String(p.id), j = _progJSON(p);
    if (_progSnap[id] !== j) p._ts = now;
    snap[id] = j;
  });
  _progSnap = snap;
  var ok = lsSave(STORAGE_KEY, JSON.stringify(SAVED_PROGRAMS), 'My Programs');
  Hooks.emit('programs:saved', ok);
  clearTimeout(persistPrograms._sync);
  persistPrograms._sync = setTimeout(function () { if (typeof syncToSupabase === 'function') syncToSupabase(); }, 1000);
  return ok;
}
function programsDeleted() { try { return JSON.parse(localStorage.getItem(PROGRAMS_DELETED_KEY) || '{}') || {}; } catch (e) { return {}; } }
// Remember deleted programs (ids) so the other browser's copy can't bring them back
function programsForget(ids) {
  if (!ids || !ids.length) return;
  var del = programsDeleted(), now = Date.now();
  ids.forEach(function (id) { del[String(id)] = now; });
  lsSave(PROGRAMS_DELETED_KEY, JSON.stringify(del), 'My Programs deletions');
}
function _progStamp(p) { return p._ts || Date.parse(p.modified || p.updated || p.created || '') || 0; }
// Merge two copies of My Programs (JSON strings) → JSON string. Same id: newest change wins.
function programsMergeJSON(localStr, cloudStr, deletedMap) {
  var a = [], b = [];
  try { a = JSON.parse(localStr || '[]') || []; } catch (e) {}
  try { b = JSON.parse(cloudStr || '[]') || []; } catch (e) {}
  var del = deletedMap || programsDeleted(), byId = {}, order = [];
  a.concat(b).forEach(function (p) {
    if (!p || p.id == null || del[String(p.id)]) return;
    var id = String(p.id), cur = byId[id];
    if (!cur) { byId[id] = p; order.push(id); }
    else if (_progStamp(p) > _progStamp(cur)) byId[id] = p;
  });
  // newest first, as My Programs lists them
  var list = order.map(function (id) { return byId[id]; });
  list.sort(function (x, y) { return String(y.created || '').localeCompare(String(x.created || '')); });
  return JSON.stringify(list);
}
function _deletedMergeJSON(localStr, cloudStr) {
  var a = {}, b = {};
  try { a = JSON.parse(localStr || '{}') || {}; } catch (e) {}
  try { b = JSON.parse(cloudStr || '{}') || {}; } catch (e) {}
  Object.keys(b).forEach(function (k) { if (!a[k] || b[k] > a[k]) a[k] = b[k]; });
  return JSON.stringify(a);
}
// Cloud sync (01-sync-storage / 19-start-ai) merges these keys instead of replacing them.
// Deletions first, so the program merge sees every deletion from both browsers.
SYNC_MERGE[PROGRAMS_DELETED_KEY] = { order: 1, merge: _deletedMergeJSON };
SYNC_MERGE[STORAGE_KEY] = { order: 2, merge: function (localStr, cloudStr) { return programsMergeJSON(localStr, cloudStr); } };
// After a merge or cloud pull, reload the list everything reads from
function programsReload() {
  try { SAVED_PROGRAMS = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); } catch (e) {}
  _progSnap = {}; SAVED_PROGRAMS.forEach(function (p) { _progSnap[String(p.id)] = _progJSON(p); });
  programsImportMyTemplates();
  if (typeof currentPage !== 'undefined' && currentPage === 'programs') renderProgramLibrary();
  if (typeof renderPBDrafts === 'function') renderPBDrafts();
}
Hooks.on('sync:merged', function (key) { if (key === STORAGE_KEY) programsReload(); }, 'My Programs · reload');
Hooks.on('sync:pulled', function () { programsReload(); }, 'My Programs · reload');
// One-time: the 8 phase templates rebuilt on Dec 9 were kept in a separate cloud row
// (cubs_sc_my_templates_v1). Bring them into My Programs as ⭐ templates; the row stays as a backup.
function programsImportMyTemplates() {
  if (localStorage.getItem('cubs_sc_my_templates_imported_v1')) return 0;
  var list = []; try { var v = localStorage.getItem('cubs_sc_my_templates_v1'); list = v ? JSON.parse(v) : []; if (typeof list === 'string') list = JSON.parse(list); } catch (e) { return 0; }
  if (!Array.isArray(list) || !list.length) return 0;
  var del = programsDeleted(), n = 0;
  list.forEach(function (t) {
    if (!t || !t.pbState || del[String(t.id)]) return;
    if (SAVED_PROGRAMS.some(function (p) { return String(p.id) === String(t.id) || (p.isTemplate && p.pbState && p.name === t.name); })) return;
    SAVED_PROGRAMS.unshift({ id: t.id, name: t.name, notes: t.notes || '', athlete: 'Template Library', category: t.category || 'General / Uncategorized',
      meso: t.pbState.phase, macro: t.pbState.phase, scope: 'meso', scopeLabel: 'Mesocycle', mesoLabel: t.name, html: '', content: '',
      created: t.created || new Date().toISOString(), isTemplate: true, pbState: t.pbState });
    n++;
  });
  if (n) persistPrograms();
  lsSave('cubs_sc_my_templates_imported_v1', '1');
  return n;
}
function persistGames()     { lsSave(GAMES_KEY, JSON.stringify(GAME_SCHEDULE)); }
function persistSchedule()  { lsSave(SCHEDULE_KEY, JSON.stringify(WORKOUT_SCHEDULE), 'workout schedule'); }

// Called from generate buttons — shows save modal
let _pendingSave = null;

function openSaveProgramModal() {
  const out = document.getElementById('programOutput');
  if (!out || !out.innerHTML.trim()) {
    // Try dropProgram modal as fallback
    openDropProgramModal();
    return;
  }
  const athlete = document.getElementById('prog-athlete').value;
  const meso    = document.getElementById('prog-meso').value;
  const macro   = document.getElementById('prog-macro').value;
  const mesoLabel = (MESO[meso]||{}).label || meso;
  const scope   = currentScope;
  const scopeLabel = scope==='day'?'Single Session':scope==='week'?'Weekly Plan':'Mesocycle';

  // Suggested name
  const today = new Date().toLocaleDateString('en-US',{month:'short',day:'numeric'});
  document.getElementById('save-prog-name').value = `${athlete.split(' ')[1]} — ${mesoLabel} ${scopeLabel}`;
  document.getElementById('save-prog-notes').value = '';
  document.getElementById('save-prog-meta').innerHTML =
    `<span style="color:var(--text3);">Athlete:</span> ${athlete} &nbsp;·&nbsp;
     <span style="color:var(--text3);">Phase:</span> ${mesoLabel} &nbsp;·&nbsp;
     <span style="color:var(--text3);">Type:</span> ${scopeLabel} &nbsp;·&nbsp;
     <span style="color:var(--text3);">Context:</span> ${macro} &nbsp;·&nbsp;
     <span style="color:var(--text3);">Created:</span> ${today}`;

  _pendingSave = {
    athlete, meso, macro, scope, scopeLabel, mesoLabel,
    html: out.innerHTML,
    created: new Date().toISOString(),
  };

  openModal('saveProgramModal');
}

function confirmSaveProgram() {
  const name  = document.getElementById('save-prog-name').value.trim();
  const notes = document.getElementById('save-prog-notes').value.trim();
  if (!name) { alert('Please enter a program name.'); return; }
  if (!_pendingSave) return;

  const prog = {
    id: Date.now(),
    name,
    notes,
    ..._pendingSave,
  };
  SAVED_PROGRAMS.unshift(prog);
  persistPrograms();
  closeModal('saveProgramModal');
  showExportMsg('✓ Program saved to library!');
  _pendingSave = null;
}

// Listeners on programs:deleted get the id and the program that was removed
// (Annual Plan links, live links). Nothing is announced if you cancel.
function deleteProgram(id) {
  var prog = SAVED_PROGRAMS.find(function(p){ return String(p.id) === String(id); }) || null;
  if (!confirm('Delete this program?')) return false;
  SAVED_PROGRAMS = SAVED_PROGRAMS.filter(function(p){ return p.id!=id; });
  programsForget([id]);
  persistPrograms();
  renderProgramLibrary();
  Hooks.emit('programs:deleted', id, prog);
  return true;
}

function duplicateProgram(id) {
  const prog = SAVED_PROGRAMS.find(function(p){ return p.id==id; });
  if (!prog) return;
  const copy = { ...prog, id: Date.now(), name: prog.name + ' (Copy)', created: new Date().toISOString() };
  SAVED_PROGRAMS.unshift(copy);
  persistPrograms();
  renderProgramLibrary();
}

// ── Program Library renderer
async function forceSyncProgram(id) {
  var prog = SAVED_PROGRAMS.find(function(p){ return p.id==id; });
  if (!prog) { showStatus('Program not found in local storage'); return; }

  var athlete = prog.assignedTo || prog.athlete || '';
  if (!athlete || athlete === '(Sandbox)') {
    // Allow syncing sandbox programs too — they just need an ID in Supabase
    athlete = prog.athlete || '(Sandbox)';
  }

  showStatus('⏳ Testing Supabase connection…');

  try {
    if (!_supaClient) throw new Error('Supabase client not initialized');

    // Step 1: verify connection with a simple select
    var { data: testData, error: testErr } = await _supaClient
      .from('athlete_programs')
      .select('id')
      .limit(1);

    if (testErr) throw new Error('Supabase read failed: ' + testErr.message);

    showStatus('⏳ Connection OK — writing program…');

    // Step 2: try minimal upsert first
    var minRow = {
      id:         String(prog.id),
      athlete:    athlete,
      name:       prog.name || '',
      updated_at: new Date().toISOString(),
    };

    var { error: minErr } = await _supaClient
      .from('athlete_programs')
      .upsert(minRow, { onConflict: 'id' });

    if (minErr) throw new Error('Minimal upsert failed: ' + minErr.message + ' (code: ' + minErr.code + ')');

    showStatus('⏳ Basic record created — adding program data…');

    // Step 3: full upsert with pb_state
    var fullRow = {
      id:         String(prog.id),
      athlete:    athlete,
      name:       prog.name || '',
      type:       prog.meso || prog.type || '',
      phase:      prog.meso || '',
      notes:      prog.notes || '',
      content:    '',  // skip content — can be huge and cause issues
      pb_state:   prog.pbState ? JSON.stringify(prog.pbState) : null,
      created_at: prog.created || new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    var { error: fullErr } = await _supaClient
      .from('athlete_programs')
      .upsert(fullRow, { onConflict: 'id' });

    if (fullErr) {
      // pb_state column might not exist — try without it
      console.warn('Full upsert failed:', fullErr.message, '— trying without pb_state');
      delete fullRow.pb_state;
      var { error: noStateErr } = await _supaClient
        .from('athlete_programs')
        .upsert(fullRow, { onConflict: 'id' });
      if (noStateErr) throw new Error('Upsert without pb_state also failed: ' + noStateErr.message);

      showStatus('⚠️ Synced without pb_state — run SQL: ALTER TABLE athlete_programs ADD COLUMN IF NOT EXISTS pb_state JSONB');
    }

    var url = 'https://markweisman45.github.io/cubs-sc/program.html?id=' + encodeURIComponent(String(prog.id));

    try {
      await navigator.clipboard.writeText(url);
      showStatus('✅ Synced & copied! Send to ' + athlete + ': ' + url);
    } catch(e) {
      window.prompt('✅ Synced! Copy this link for ' + athlete + ':', url);
      showStatus('✅ Synced to Supabase successfully');
    }

  } catch(err) {
    showStatus('❌ ' + err.message);
    console.error('[forceSyncProgram] FULL ERROR:', err);
    // Show in alert so it's visible without console
    alert('Sync failed:\n' + err.message + '\n\nCheck the browser console (F12) for details.');
  }
}

function renderProgramLibrary() {
  var r = renderProgramLibraryCore();
  Hooks.emit('programs:library');
  return r;
}
function renderProgramLibraryCore() {
  const athleteFilter = document.getElementById('prog-lib-athlete')?.value || '';
  const typeFilter    = document.getElementById('prog-lib-type')?.value    || '';
  const grid  = document.getElementById('prog-library-grid');
  const empty = document.getElementById('prog-library-empty');
  const count = document.getElementById('prog-lib-count');
  if (!grid) return;

  let progs = SAVED_PROGRAMS;
  if (athleteFilter) progs = progs.filter(p=>p.athlete===athleteFilter);
  if (typeFilter)    progs = progs.filter(p=>p.scope===typeFilter);
  // 📦 2024–25 archive goes in its own folded section at the end
  const archived = progs.filter(p=>p.archived);
  progs = progs.filter(p=>!p.archived);
  if (count) count.textContent = `${progs.length} program${progs.length!==1?'s':''}` + (archived.length ? ` · ${archived.length} archived` : '');
  const archiveHTML = !archived.length ? '' :
    `<details style="grid-column:1/-1;background:var(--bg2);border:1px solid var(--border);border-radius:var(--radius);padding:12px 16px;">
      <summary style="cursor:pointer;font-size:13px;font-weight:600;color:var(--text2);">📦 Archive — 2024–25 off-season programs (${archived.length}) · view / print only</summary>
      <div style="font-size:11px;color:var(--text3);margin:8px 0 10px;">From the old program format — they open to read or print, but the builder can't load them.</div>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:8px;">
      ${archived.map(p => `<div style="display:flex;align-items:center;gap:8px;padding:8px 10px;border:1px solid var(--border);border-radius:8px;">
        <div style="flex:1;min-width:0;"><div style="font-size:12px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${p.name}</div><div style="font-size:10px;color:var(--text3);">${p.athlete||''}</div></div>
        <button onclick="openProgram(${p.id})" style="padding:5px 9px;background:transparent;border:1px solid var(--border2);border-radius:6px;color:var(--cubs-light-blue);font-size:11px;cursor:pointer;">👁 View</button>
        <button onclick="deleteProgram(${p.id})" title="Delete" style="padding:5px 8px;background:transparent;border:none;color:var(--red);font-size:11px;cursor:pointer;">🗑</button></div>`).join('')}
      </div></details>`;

  if (!progs.length && !archived.length) {
    grid.innerHTML=''; empty.style.display='block'; return;
  }
  empty.style.display='none';

  const scopeColors = { day:'rgba(59,122,196,0.2)', week:'rgba(34,197,94,0.15)', meso:'rgba(245,158,11,0.2)' };
  const scopeIcons  = { day:'1️⃣', week:'📅', meso:'🗓' };
  const scopeLabels = { day:'Single Session', week:'Weekly Plan', meso:'Mesocycle' };

  grid.innerHTML = progs.map(p => {
    const created = new Date(p.created).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});
    const color = scopeColors[p.scope] || 'rgba(255,255,255,0.05)';
    return `<div style="background:var(--bg2);border:1px solid var(--border);border-top:3px solid ${color.replace('0.2','0.6')};border-radius:var(--radius);overflow:hidden;">
      <div style="padding:16px;">
        <div style="display:flex;align-items:flex-start;gap:10px;margin-bottom:10px;">
          <div style="font-size:24px;flex-shrink:0;">${scopeIcons[p.scope]||'📋'}</div>
          <div style="flex:1;min-width:0;">
            <div style="font-weight:600;font-size:14px;margin-bottom:2px;word-break:break-word;">${p.name}</div>
            <div style="font-size:11px;color:var(--text3);">${p.athlete} · ${p.mesoLabel}</div>
          </div>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;">
          <span style="font-size:10px;padding:2px 8px;border-radius:8px;background:${color};color:var(--text2);">${scopeLabels[p.scope]||p.scope}</span>
          <span style="font-size:10px;padding:2px 8px;border-radius:8px;background:rgba(255,255,255,0.05);color:var(--text3);">${p.macro||'in-season'}</span>
        </div>
        ${p.notes?`<div style="font-size:11px;color:var(--text2);font-style:italic;margin-bottom:8px;">${p.notes}</div>`:''}
        <div style="font-size:10px;color:var(--text3);">Saved ${created}</div>
      </div>
      <div style="display:flex;border-top:1px solid var(--border);">
        <button onclick="openProgram(${p.id})" style="flex:1;padding:10px;background:transparent;border:none;border-right:1px solid var(--border);color:var(--cubs-light-blue);font-size:12px;cursor:pointer;font-family:'DM Sans',sans-serif;">👁 View</button>
        <button onclick="showPushProgramModal(${p.id})" style="flex:1;padding:10px;background:transparent;border:none;border-right:1px solid var(--border);color:var(--green);font-size:12px;cursor:pointer;font-family:'DM Sans',sans-serif;">👤 Assign</button>
        <button onclick="forceSyncProgram(${p.id})" style="flex:1;padding:10px;background:transparent;border:none;border-right:1px solid var(--border);color:#6BA3F8;font-size:12px;cursor:pointer;font-family:'DM Sans',sans-serif;">🔗 Share</button>
        <button onclick="duplicateProgram(${p.id})" style="flex:1;padding:10px;background:transparent;border:none;border-right:1px solid var(--border);color:var(--text2);font-size:12px;cursor:pointer;font-family:'DM Sans',sans-serif;">⧉</button>
        <button onclick="deleteProgram(${p.id})" style="flex:1;padding:10px;background:transparent;border:none;color:var(--red);font-size:12px;cursor:pointer;font-family:'DM Sans',sans-serif;">🗑</button>
      </div>
    </div>`;
  }).join('') + archiveHTML;
}

// ── Wire Save button into generate flow
// Add save button after programOutput is populated

// ── QUICK SAVE: saves to both SAVED_PROGRAMS and athletePrograms ──
function quickSaveProgram() {
  const out = document.getElementById('programOutput');
  if (!out || !out.innerHTML.trim()) {
    showStatus('Nothing to save — generate a program first');
    return;
  }

  const athlete   = document.getElementById('prog-athlete')?.value || currentPlayer;
  const meso      = document.getElementById('prog-meso')?.value || 'inseason';
  const scope     = currentScope || 'day';
  const mesoLabel = (MESO[meso]||{}).label || meso;
  const scopeLabel = scope==='day'?'Session':scope==='week'?'Weekly Plan':'Mesocycle';
  const today     = new Date().toLocaleDateString('en-US',{month:'short',day:'numeric'});
  const suggestedName = (athlete.split(' ')[1]||athlete) + ' — ' + mesoLabel + ' ' + scopeLabel + ' ' + today;

  const name = window.prompt('Program name:', suggestedName);
  if (!name) return;

  // Extract exercise names from live session state for reliable import
  const exerciseMeta = [];
  if (_currentSession && _currentSession.pairings) {
    _currentSession.pairings.forEach(function(pair) {
      (pair.exercises || []).forEach(function(ex) {
        if (ex && ex.name && ex.name !== 'Exercise TBD') {
          exerciseMeta.push({
            name: ex.name, cat: ex.cat || '', video: ex.video || '',
            sets: ex.sets || 3, reps: ex.reps || '',
            load: ex.loadOverride || ex.load || '', tempo: ex.tempo || '',
            rest: ex.rest || '', notes: ex.notes || '', pair: ex.pair || '',
          });
        }
      });
    });
  }

  // Embed metadata as a hidden JSON block in the content
  const metaBlock = exerciseMeta.length
    ? '<div id="prog-exercise-meta" style="display:none;" data-exercises="' + encodeURIComponent(JSON.stringify(exerciseMeta)) + '"></div>'
    : '';
  const content = metaBlock + out.innerHTML;
  const created = new Date().toISOString();

  // Save to per-athlete programs (new system)
  if (!athletePrograms[athlete]) athletePrograms[athlete] = [];
  athletePrograms[athlete].unshift({
    id:      Date.now().toString(),
    name,
    type:    scopeLabel,
    phase:   mesoLabel,
    notes:   '',
    content,
    created,
    athlete,
  });
  persistAthletePrograms();

  // Also save to SAVED_PROGRAMS (legacy, for calendar integration)
  SAVED_PROGRAMS.unshift({
    id:         Date.now() + 1,
    name,
    notes:      '',
    athlete,
    meso,
    scope,
    scopeLabel,
    mesoLabel,
    html:       content,
    created,
  });
  persistPrograms();

  showStatus("✅ Program saved: " + name);
  document.getElementById('exportMsg').textContent = '✓ Saved!';
  setTimeout(() => { const m = document.getElementById('exportMsg'); if(m) m.textContent=''; }, 2000);
}




// ── SEND MESOCYCLE BUILDER → PERIODIZATION ───────────────────
function sendMesoToPeriodization() {
  // Get params from context or UI
  var ctx       = window._mesoBuilderCtx || {};
  var athlete   = ctx.athlete   || (document.getElementById('prog-athlete')||{}).value || currentPlayer;
  var macro     = ctx.macro     || (document.getElementById('prog-macro')||{}).value || 'in-season';
  var meso      = ctx.meso      || (document.getElementById('prog-meso')||{}).value || 'inseason';
  var readiness = ctx.readiness || 'green';
  var totalWeeks= ctx.totalWeeks|| parseInt((document.getElementById('prog-meso-weeks')||{}).value) || 4;
  var days      = (ctx.days && ctx.days.length) ? ctx.days : ['day1','day2','day3','day4'];

  var def = PHASE_DEFAULTS[meso] || PHASE_DEFAULTS.inseason;
  var seen = {};
  var newExercises = [];

  // Run buildSmartPairings for each day — simple, direct, no conditions
  days.forEach(function(dayKey) {
    if (!dayKey || dayKey === 'rest') return;
    // Ensure SESSIONS[dayKey] exists with pairings
    if (!SESSIONS[dayKey] || !SESSIONS[dayKey].pairings) return;
    try {
      buildSmartPairings(dayKey, readiness, meso, 1, macro).forEach(function(pair) {
        (pair.exercises||[]).forEach(function(ex) {
          if (!ex || !ex.name || ex.name === 'Exercise TBD' || seen[ex.name]) return;
          seen[ex.name] = true;
          var rm = ((ATHLETE_1RM[athlete]||{})[ex.name]) || 0;
          var loadPct = ex.loadPct ? Math.round(ex.loadPct*100) : def.loadStart;
          newExercises.push({
            name: ex.name, cat: ex.cat||'', video: ex.video||'', rm: rm,
            curve: 'linear',
            startSets: ex.sets || def.sets[0],
            endSets:   (ex.sets || def.sets[0]) + 1,
            startRepsLo: def.repsLo, startRepsHi: def.repsHi,
            endRepsLo: Math.max(1, def.repsLo - 2), endRepsHi: Math.max(1, def.repsHi - 2),
            startLoad: loadPct, endLoad: Math.min(loadPct + 8, 98),
            tempo: ex.tempo || '3-1-1-0',
            startRPE: def.rpeStart, endRPE: def.rpeEnd,
          });
        });
      });
    } catch(e) { console.warn('sendMeso error for', dayKey, e.message); }
  });

  // Show exactly what we found
  showStatus('📈 Found ' + newExercises.length + ' exercises from days: ' + days.join(', '));

  if (!newExercises.length) {
    // Hard fallback: pick 6 exercises from EXERCISE_DB matching phase cats
    var cats = ['Squat Variations','Hamstring','LB Plyos','UB Horizontal Push','Core Rotation anti'];
    cats.forEach(function(cat) {
      var exes = EXERCISE_DB.filter(function(e){ return e && e.cat === cat; }).slice(0,2);
      exes.forEach(function(dbEx) {
        if (seen[dbEx.name]) return;
        seen[dbEx.name] = true;
        newExercises.push({
          name: dbEx.name, cat: dbEx.cat, video: dbEx.video||'',
          rm: ((ATHLETE_1RM[athlete]||{})[dbEx.name])||0, curve: 'linear',
          startSets: def.sets[0], endSets: def.sets[1],
          startRepsLo: def.repsLo, startRepsHi: def.repsHi,
          endRepsLo: Math.max(1,def.repsLo-2), endRepsHi: Math.max(1,def.repsHi-2),
          startLoad: def.loadStart, endLoad: def.loadEnd,
          tempo: '3-1-1-0', startRPE: def.rpeStart, endRPE: def.rpeEnd,
        });
      });
    });
    showStatus('📈 Using ' + newExercises.length + ' exercises from phase categories (hard fallback)');
  }

  // Merge into perioPlan
  var added = 0;
  newExercises.forEach(function(ex) {
    if (!perioPlan.exercises.find(function(e){ return e.name === ex.name; })) {
      perioPlan.exercises.push(ex);
      added++;
    }
  });

  // Set perio fields BEFORE switching tab (prevents initPeriodization wipe)
  var athSelM = document.getElementById('perio-athlete');
  if (athSelM) {
    if (!athSelM.options.length) {
      Object.keys(PLAYERS).forEach(function(n) {
        var o = document.createElement('option'); o.value=n; o.textContent=n; athSelM.appendChild(o);
      });
    }
    athSelM.value = athlete;
  }
  var phSelM = document.getElementById('perio-phase');
  if (phSelM) phSelM.value = meso;
  var wkInp = document.getElementById('perio-weeks');
  if (wkInp) wkInp.value = totalWeeks;
  var catSelM = document.getElementById('perio-cat-sel');
  if (catSelM && catSelM.options.length <= 1) {
    var cats2 = [...new Set(EXERCISE_DB.map(function(e){ return e && e.cat; }).filter(Boolean))].sort();
    cats2.forEach(function(c){ var o=document.createElement('option'); o.value=c; o.textContent=c; catSelM.appendChild(o); });
  }

  // Switch tab then render exercises once visible
  document.querySelectorAll('.prog-tab').forEach(function(t){ t.style.display='none'; });
  document.querySelectorAll('#page-program .tab-btn').forEach(function(b){ b.classList.remove('active'); });
  var periTabEl = document.getElementById('prog-tab-perio');
  if (periTabEl) periTabEl.style.display = 'block';
  var perBtnM = document.getElementById('ptab-perio');
  if (perBtnM) perBtnM.classList.add('active');

  setTimeout(function() { perioRenderExList(); }, 50);

  showStatus('📈 ' + added + ' exercises sent to Periodization — adjust curves then ⚡ Generate Preview');
}

// ── SEND GENERATED SESSION TO PERIODIZATION ──────────────────
function sendSessionToPeriodization() {
  const cs = _currentSession;
  if (!cs || !cs.pairings || !cs.pairings.length) {
    // Fall back to tmpl-based send if we have meso context
    if (window._tmplMesoCtx) { tmplSendToPeriodization(); return; }
    alert('Generate a program first, then send to Periodization.');
    return;
  }

  const athlete  = cs.athlete || currentPlayer;
  const mesoKey  = cs.mesoKey || 'inseason';
  const phase    = mesoKey;
  const def      = PHASE_DEFAULTS[phase] || PHASE_DEFAULTS.inseason;

  // Collect unique exercises from all pairings
  const seen = {};
  const newExercises = [];

  cs.pairings.forEach(function(pair) {
    (pair.exercises || []).forEach(function(ex) {
      if (!ex || !ex.name || ex.name === 'Exercise TBD' || seen[ex.name]) return;
      seen[ex.name] = true;
      const dbEx = EXERCISE_DB.find(function(e) { return e && e.name === ex.name; });
      const rm   = ((ATHLETE_1RM[athlete] || {})[ex.name]) || 0;

      // Parse load% from the exercise entry
      var loadPct = def.loadStart;
      if (ex.load) {
        var loadMatch = String(ex.load).match(/(\d+)%/);
        if (loadMatch) loadPct = parseInt(loadMatch[1]);
      }

      newExercises.push({
        name:        ex.name,
        cat:         ex.cat  || (dbEx ? dbEx.cat : ''),
        video:       ex.video || (dbEx ? dbEx.video : ''),
        rm,
        curve:       'linear',
        startSets:   ex.sets   || def.sets[0],
        endSets:     (ex.sets  || def.sets[0]) + 1,
        startRepsLo: def.repsLo,
        startRepsHi: def.repsHi,
        endRepsLo:   Math.max(1, def.repsLo - 2),
        endRepsHi:   Math.max(1, def.repsHi - 2),
        startLoad:   loadPct,
        endLoad:     loadPct + 8,
        tempo:       ex.tempo  || '3-1-1-0',
        startRPE:    def.rpeStart,
        endRPE:      def.rpeEnd,
      });
    });
  });

  if (!newExercises.length) {
    alert('No exercises found in the current program.');
    return;
  }

  // Merge into perioPlan (skip dupes)
  var added = 0;
  newExercises.forEach(function(ex) {
    if (!perioPlan.exercises.find(function(e) { return e.name === ex.name; })) {
      perioPlan.exercises.push(ex);
      added++;
    }
  });

  // Set up perio tab BEFORE switching so values are ready
  var athSel = document.getElementById('perio-athlete');
  if (athSel) {
    if (!athSel.options.length) {
      Object.keys(PLAYERS).forEach(n => {
        var o = document.createElement('option'); o.value = n; o.textContent = n; athSel.appendChild(o);
      });
    }
    athSel.value = athlete;
  }
  var phSel = document.getElementById('perio-phase');
  if (phSel) phSel.value = mesoKey;

  // Render the exercise list NOW (before tab switch)
  perioRenderExList();

  // Switch to perio tab, then render exercises once visible
  var perBtn = document.getElementById('ptab-perio');
  if (perBtn) {
    document.querySelectorAll('.prog-tab').forEach(t => { t.style.display='none'; });
    document.querySelectorAll('#page-program .tab-btn').forEach(b => b.classList.remove('active'));
    var periTab = document.getElementById('prog-tab-perio');
    if (periTab) periTab.style.display = 'block';
    perBtn.classList.add('active');
  }

  // Render AFTER tab is visible so flex layout is computed
  setTimeout(function() { perioRenderExList(); }, 50);

  showStatus('📈 ' + added + ' exercises sent to Periodization — set progression curves then ⚡ Generate Preview');
}


function afterGenerate() {
  const out = document.getElementById('programOutput');
  if (!out || !out.innerHTML.trim()) return;
  // Always remove and recreate save bar so scope/function is always correct
  const existing = document.getElementById('save-bar');
  if (existing) existing.remove();
  const bar = document.createElement('div');
  bar.id = 'save-bar';
  bar.style.cssText = 'display:flex;align-items:center;gap:10px;margin-bottom:16px;padding:12px 16px;background:rgba(34,197,94,0.08);border:1px solid rgba(34,197,94,0.2);border-radius:var(--radius-sm);flex-wrap:wrap;';
  const _perioBtnFn = (currentScope === 'meso') ? 'sendMesoToPeriodization()' : 'sendSessionToPeriodization()';
  bar.innerHTML = `<span style="font-size:13px;color:var(--green);font-weight:500;">✓ Program generated</span>
    <button class="generate-btn" style="padding:7px 16px;" onclick="quickSaveProgram()">💾 Save Program</button>
    <button class="generate-btn" style="padding:7px 16px;background:rgba(168,85,247,0.15);color:var(--purple);border:1px solid rgba(168,85,247,0.3);" onclick="${_perioBtnFn}">📈 Send to Periodization</button>
    <button class="generate-btn" style="padding:7px 16px;background:rgba(34,197,94,0.15);color:var(--green);" onclick="exportPDF()">🖨 Print</button>
    <button class="generate-btn" style="padding:7px 16px;background:rgba(59,122,196,0.15);color:var(--cubs-light-blue);" onclick="copyToClipboard()">📋 Copy</button>
    <div id="exportMsg" style="font-size:11px;color:var(--green);"></div>`;
  out.parentNode.insertBefore(bar, out);
}

// generateProgram / generateWeek (15-exercise-db) call afterGenerate themselves.

