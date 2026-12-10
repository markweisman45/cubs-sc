// js/app/19-start-ai.js — part 19 of 21 of the dashboard core, split out of index.html
// Load order matters: index.html loads js/app/01 … 21 in order, where the inline script used to be.
// ══════════════════════════════════════════════
// START
// ══════════════════════════════════════════════

function saveStatcast() {
  lsSave(STATCAST_KEY, JSON.stringify(importedData.statcast||{}), 'Statcast data');
}
function saveHitting() {
  lsSave(HITTING_KEY, JSON.stringify(importedData.hitting||{}), 'hitting data');
}
function saveCMJ() {
  lsSave(CMJ_KEY, JSON.stringify(importedData.cmj||{}), 'CMJ data');
  lsSave(ABCMJ_KEY, JSON.stringify(importedData.abcmj||{}), 'ABCMJ data');
}
function loadAllData() {
  var r = loadAllDataCore.apply(this, arguments);
  Hooks.emit('data:loaded');
  return r;
}
function loadAllDataCore() {
  var sc=localStorage.getItem(STATCAST_KEY), hit=localStorage.getItem(HITTING_KEY);
  var cmj=localStorage.getItem(CMJ_KEY), ab=localStorage.getItem(ABCMJ_KEY);
  var old=null; try{old=JSON.parse(localStorage.getItem(IMPORTED_DATA_KEY)||'{}');}catch(e){}
  if(sc){try{importedData.statcast=JSON.parse(sc);}catch(e){}}else if(old&&old.statcast)importedData.statcast=old.statcast;
  if(hit){try{importedData.hitting=JSON.parse(hit);}catch(e){}}else if(old&&old.hitting)importedData.hitting=old.hitting;
  if(cmj){try{importedData.cmj=JSON.parse(cmj);}catch(e){}}else if(old&&old.cmj)importedData.cmj=old.cmj;
  if(ab){try{importedData.abcmj=JSON.parse(ab);}catch(e){}}else if(old&&old.abcmj)importedData.abcmj=old.abcmj;
}
// Legacy "Last, F" → roster name map (kept for backward-compat with old CSV format)
var HITTING_NAME_MAP = {
  'Crow-Armstrong, P':'Pete Crow-Armstrong','Hoerner, N':'Nico Hoerner',
  'Swanson, D':'Dansby Swanson','Shaw, M':'Matt Shaw','Kelly, C':'Carson Kelly',
  'Amaya, M':'Miguel Amaya','Busch, M':'Michael Busch','Bregman, A':'Alex Bregman',
  'Taylor, T':'Tyrone Taylor','Happ, I':'Ian Happ','Suzuki, S':'Seiya Suzuki',
  'Conforto, M':'Michael Conforto','Ramirez, P':'Pedro Ramirez',
  'Murray, B':'BJ Murray','Triantos, J':'James Triantos','Alcantara, K':'Kevin Alcantara','Alcántara, K':'Kevin Alcantara'
};
// Resolve a raw name from any CSV format to a roster name.
// Supports: full names, "Last, F" legacy format, and fuzzy matching via findRosterMatch.
function resolveRosterName(raw) {
  if (!raw) return null;
  raw = raw.trim();
  // 1. Try legacy "Last, F" map first
  if (HITTING_NAME_MAP[raw]) return HITTING_NAME_MAP[raw];
  // 2. Try full-name fuzzy match against roster
  return findRosterMatch(raw) || null;
}
// Merge importedData.hitting into p.recentGames and update latest/bests —
// WITHOUT touching importedData.statcast or parsedStatcastRows.
// Called after hitting or throw-velo CSV imports.
function mergeHittingIntoRecentGames() {
  Object.entries(importedData.hitting).forEach(function(entry) {
    var name = entry[0], records = entry[1];
    var p = PLAYERS[name]; if (!p) return;
    if (!p.recentGames) p.recentGames = [];
    records.forEach(function(h) {
      var dateStr = isoDate(h.date);
      var existing = p.recentGames.find(function(g){return g.date===dateStr;});
      if (existing) {
        // Only overwrite if the new value is actually present (non-zero)
        if (h.bat)    { existing.bat    = h.bat;    if (h.bat    > (p.bests.bat||0))    p.bests.bat    = h.bat; }
        if (h.exit)   { existing.exit   = h.exit;   if (h.exit   > (p.bests.exit||0))   p.bests.exit   = h.exit; }
        if (h.throwV) { existing.throwV = h.throwV; if (h.throwV > (p.bests.throwV||0)) p.bests.throwV = h.throwV; }
      } else {
        // No statcast row for this date — add a hitting-only game row
        p.recentGames.push({
          date: dateStr,
          bat: h.bat||0, exit: h.exit||0, throwV: h.throwV||0,
          speed: 0, he: 0, dist: 0, midEff: 0, highEff: 0,
          jump: p.latestJump||0, ppbm: p.latestPPBM||0,
          readiness: p.readiness||1.0, acwr: p.acwr||1.0, status: p.status||'YELLOW'
        });
        p.recentGames.sort(function(a,b){return safeParseDate(a.date)-safeParseDate(b.date);});
        if (h.bat)    { if (h.bat    > (p.bests.bat||0))    p.bests.bat    = h.bat; }
        if (h.exit)   { if (h.exit   > (p.bests.exit||0))   p.bests.exit   = h.exit; }
        if (h.throwV) { if (h.throwV > (p.bests.throwV||0)) p.bests.throwV = h.throwV; }
      }
    });
    // Update latest values from most-recent record with data
    var latestWithBat    = records.slice().reverse().find(function(h){return h.bat;});
    var latestWithExit   = records.slice().reverse().find(function(h){return h.exit;});
    var latestWithThrow  = records.slice().reverse().find(function(h){return h.throwV;});
    if (latestWithBat)   p.latestBat   = latestWithBat.bat;
    if (latestWithExit)  p.latestExit  = latestWithExit.exit;
    if (latestWithThrow) p.latestThrow = latestWithThrow.throwV;
  });
}
function deleteGameDateData() {
  var d=(document.getElementById('csv-game-date')||{}).value;
  if(!d){alert('Pick a date first');return;}
  if(!confirm('Delete ALL game data for '+d+'?'))return;
  var dFmt=fmtDate(d), changed=0;
  var hitData=JSON.parse(localStorage.getItem(HITTING_KEY)||'{}');
  Object.keys(hitData).forEach(function(name){
    var before=hitData[name].length;
    hitData[name]=hitData[name].filter(function(h){return fmtDate(h.date)!==dFmt&&h.date!==d;});
    changed+=before-hitData[name].length;
  });
  localStorage.setItem(HITTING_KEY,JSON.stringify(hitData));
  importedData.hitting=hitData;
  var scData=JSON.parse(localStorage.getItem(STATCAST_KEY)||'{}');
  Object.keys(scData).forEach(function(name){
    var before=(scData[name]||[]).length;
    scData[name]=(scData[name]||[]).filter(function(g){return isoDate(g.date)!==isoDate(d);});
    changed+=before-scData[name].length;
  });
  localStorage.setItem(STATCAST_KEY,JSON.stringify(scData));
  importedData.statcast=scData;
  Object.keys(PLAYERS).forEach(function(name){
    var p=PLAYERS[name]; if(!p.recentGames)return;
    var before=p.recentGames.length;
    p.recentGames=p.recentGames.filter(function(g){return isoDate(g.date)!==isoDate(d);});
    changed+=before-p.recentGames.length;
  });
  persistImportedData();
  requestAnimationFrame(function(){rebuildCMJTrends();buildPlayerList();renderDashboard();});
  showStatus('🗑 Deleted '+changed+' entries for '+dFmt);
  alert('Deleted '+changed+' entries for '+dFmt);
}

function handleHittingCSVUpload(input) {
  var file=input.files[0]; if(!file)return;
  var gameDate=(document.getElementById('csv-game-date')||{}).value||localISODate();
  input.value='';
  var reader=new FileReader();
  reader.onload=function(e){
    try{
      var rows=parseCSV(e.target.result), g={};
      rows.forEach(function(r){
        var b=(r['Batter']||'').trim();
        var d=(r['Date']||r['Game']||'').trim();
        var ev=parseFloat(r['EV (MPH)']||r['EV'])||0;
        var bs=parseFloat(r['BSp (MPH)']||r['BSp'])||0;
        if(!b||!d)return;
        var k=b+'|'+d;
        if(!g[k])g[k]={b:b,d:d,ev:0,bs:0};
        if(ev>g[k].ev)g[k].ev=ev; if(bs>g[k].bs)g[k].bs=bs;
      });
      var hitData=JSON.parse(localStorage.getItem(HITTING_KEY)||'{}'),n=0,sk=0;
      Object.values(g).forEach(function(x){
        var name=resolveRosterName(x.b); if(!name){sk++;return;}
        if(!hitData[name])hitData[name]=[];
        var i=hitData[name].findIndex(function(h){return fmtDate(h.date)===fmtDate(x.d);});
        var tv=i>=0?(hitData[name][i].throwV||0):0;
        if(i>=0)hitData[name][i]={date:x.d,bat:x.bs,exit:x.ev,throwV:tv};
        else hitData[name].push({date:x.d,bat:x.bs,exit:x.ev,throwV:0});
        n++;
      });
      localStorage.setItem(HITTING_KEY,JSON.stringify(hitData));
      importedData.hitting=hitData;
      mergeHittingIntoRecentGames();
      saveHitting(); persistImportedData(); if (typeof syncToSupabase === 'function') setTimeout(syncToSupabase, 1000);
      requestAnimationFrame(() => { rebuildCMJTrends(); buildPlayerList(); renderDashboard(); });
      showStatus('Hitting CSV: '+n+' roster rows imported'+(sk?' ('+sk+' non-roster skipped)':''));
      alert('Done! '+n+' roster rows imported.'+(sk?'\n'+sk+' non-roster players skipped.':''));
    }catch(err){alert('Error: '+err.message);}
  };
  reader.readAsText(file,'ISO-8859-1');
}
// ── Clean up future-dated data (caused by a date-parsing mismatch on import) ──
// A row with a date after today is never legitimate real game data — this
// finds every such row across every player, shows exactly what it found
// before touching anything, and removes only what's confirmed.
function cleanupFutureDatedData() {
  var today = new Date(); today.setHours(0,0,0,0);
  var curYear = today.getFullYear();

  // recentGames stores dates as short "Mon DD" with no year, which JS's
  // Date parser handles inconsistently on its own (a bare "Nov 21" can
  // silently fail to compare as being in the future at all, which is
  // exactly what let stranded rows survive the first version of this tool).
  // Appending the current year explicitly makes the parse well-defined.
  function isFutureShortDate(label) {
    var d = safeParseDate(label);
    return !isNaN(d.getTime()) && d > today;
  }

  var found = []; // {name, date, bat, exit, throwV, source}
  Object.keys(importedData.hitting || {}).forEach(function(name) {
    (importedData.hitting[name] || []).forEach(function(h) {
      var d = safeParseDate(h.date);
      if (d && d > today) found.push({ name: name, date: fmtDate(h.date), bat: h.bat, exit: h.exit, throwV: h.throwV, source: 'hitting' });
    });
  });
  Object.keys(PLAYERS).forEach(function(name) {
    var p = PLAYERS[name];
    (p.recentGames || []).forEach(function(g) {
      if (isFutureShortDate(g.date)) found.push({ name: name, date: fmtDate(g.date), bat: g.bat, exit: g.exit, throwV: g.throwV, source: 'recentGames' });
    });
  });

  if (!found.length) { alert('No future-dated entries found — nothing to clean up.'); return; }

  var uniquePreview = [];
  var seen = {};
  found.forEach(function(f) {
    var k = f.name + '|' + f.date;
    if (seen[k]) return;
    seen[k] = true;
    uniquePreview.push(f.name + ' — ' + f.date + ' (bat:' + (f.bat||0) + ' exit:' + (f.exit||0) + ' throw:' + (f.throwV||0) + ')');
  });
  var msg = 'Found ' + uniquePreview.length + ' future-dated entr' + (uniquePreview.length===1?'y':'ies') + ':\n\n' + uniquePreview.slice(0,15).join('\n')
    + (uniquePreview.length > 15 ? '\n…and ' + (uniquePreview.length-15) + ' more' : '')
    + '\n\nRemove these (from both the raw import store and each athlete\'s game log)? This cannot be undone.';
  if (!confirm(msg)) return;

  var removed = 0;
  Object.keys(importedData.hitting || {}).forEach(function(name) {
    var before = importedData.hitting[name].length;
    importedData.hitting[name] = importedData.hitting[name].filter(function(h) {
      var d = safeParseDate(h.date);
      return !(d && d > today);
    });
    removed += before - importedData.hitting[name].length;
  });
  Object.keys(PLAYERS).forEach(function(name) {
    var p = PLAYERS[name];
    if (!p.recentGames) return;
    var before = p.recentGames.length;
    p.recentGames = p.recentGames.filter(function(g) { return !isFutureShortDate(g.date); });
    removed += before - p.recentGames.length;
  });

  saveHitting();
  persistImportedData();
  if (typeof syncToSupabase === 'function') setTimeout(syncToSupabase, 1000);
  buildPlayerList();
  renderDashboard();
  if (typeof renderVeloLeaderboard === 'function') renderVeloLeaderboard();
  if (typeof renderAllCharts === 'function' && PLAYERS[currentPlayer]) renderAllCharts(PLAYERS[currentPlayer]);
  showStatus('✅ Removed ' + removed + ' future-dated entr' + (removed===1?'y':'ies'));
  alert('Removed ' + removed + ' future-dated entr' + (removed===1?'y':'ies') + '.');
}

function handleThrowCSVUpload(input) {
  var file=input.files[0]; if(!file)return;
  var gameDate=(document.getElementById('csv-game-date')||{}).value||localISODate();
  input.value='';
  var reader=new FileReader();
  reader.onload=function(e){
    try{
      var rows=parseCSV(e.target.result),g={};
      rows.forEach(function(r){
        var p=(r['Fielder']||r['Player']||'').trim();
        var d=(r['Date']||r['Game']||'').trim();
        var arm=parseFloat(r['ARM (MPH)']||r['ARM'])||0;
        if(!p||!d||!arm)return;
        var k=p+'|'+d;
        if(!g[k])g[k]={p:p,d:d,arm:0};
        if(arm>g[k].arm)g[k].arm=arm;
      });
      var hitData=JSON.parse(localStorage.getItem(HITTING_KEY)||'{}'),n=0,sk=0,badDate=0;
      var today = new Date(); today.setHours(0,0,0,0);
      Object.values(g).forEach(function(x){
        var name=resolveRosterName(x.p); if(!name){sk++;return;}
        if(!hitData[name])hitData[name]=[];
        var i=hitData[name].findIndex(function(h){return fmtDate(h.date)===fmtDate(x.d);});
        if(i>=0){ hitData[name][i].throwV=x.arm; n++; return; }
        // No existing row matched this date — before creating a brand new
        // one, sanity-check the parsed date. A mismatch here usually means
        // this file's date format wasn't recognized and got misparsed
        // (e.g. into a future date) rather than that this is genuinely a
        // new game day — silently creating a row in that case is exactly
        // what corrupted data before, so skip and report it instead.
        var parsed = safeParseDate(x.d);
        if (!parsed || isNaN(parsed.getTime()) || parsed > today) { badDate++; return; }
        hitData[name].push({date:x.d,bat:0,exit:0,throwV:x.arm});
        n++;
      });
      localStorage.setItem(HITTING_KEY,JSON.stringify(hitData));
      importedData.hitting=hitData;
      mergeHittingIntoRecentGames();
      saveHitting(); persistImportedData();
      requestAnimationFrame(() => { rebuildCMJTrends(); buildPlayerList(); renderDashboard(); });
      showStatus('Throw velo: '+n+' roster rows imported'+(sk?' ('+sk+' non-roster skipped)':'')+(badDate?' ('+badDate+' skipped — unrecognized/future date)':''));
      alert('Done! '+n+' roster rows imported.'+(sk?'\n'+sk+' non-roster players skipped.':'')+(badDate?'\n'+badDate+' row(s) skipped — date could not be matched to an existing entry and looked invalid or in the future. Check this file\'s date column format.':''));
    }catch(err){alert('Error: '+err.message);}
  };
  reader.readAsText(file,'ISO-8859-1');
}
function getCSSColors(){
  var s=getComputedStyle(document.documentElement);
  return{text1:s.getPropertyValue('--text1').trim()||'rgba(255,255,255,0.95)',text2:s.getPropertyValue('--text2').trim()||'rgba(255,255,255,0.6)',text3:s.getPropertyValue('--text3').trim()||'rgba(255,255,255,0.35)',bg1:s.getPropertyValue('--bg1').trim()||'#0a0d14',bg2:s.getPropertyValue('--bg2').trim()||'#111318',bg3:s.getPropertyValue('--bg3').trim()||'#1a1d24',blue:s.getPropertyValue('--blue').trim()||'#3B7AC4',green:s.getPropertyValue('--green').trim()||'#22c55e',yellow:s.getPropertyValue('--yellow').trim()||'#f59e0b',red:s.getPropertyValue('--red').trim()||'#ef4444',border:s.getPropertyValue('--border').trim()||'rgba(255,255,255,0.08)'};
}
function exportAllData(){
  var keys=Object.keys(localStorage).filter(function(k){return k.startsWith('cubs_sc');});
  if(!keys.length){alert('No data found.');return;}
  var b={exportedAt:new Date().toISOString(),version:'cubs_sc_backup_v1',keys:{}};
  keys.forEach(function(k){b.keys[k]=localStorage.getItem(k);});
  var blob=new Blob([JSON.stringify(b)],{type:'application/json'});
  var url=URL.createObjectURL(blob);
  var a=document.createElement('a');
  a.href=url;a.download='mw_sc_backup_'+localISODate()+'.json';
  document.body.appendChild(a);a.click();document.body.removeChild(a);
  URL.revokeObjectURL(url);
  if (typeof showStatus === 'function') showStatus('✅ Backup downloaded — ' + keys.length + ' data keys'); else alert('Backup saved');
}
// Handles both call patterns used in the UI: passed a file input that already
// has a file selected (restoreInput's onchange), or called with no arguments
// (the Import Data button, which needs to open its own file picker first).
function importAllData(input){
  var file = (input && input.files && input.files[0]) ? input.files[0] : null;
  if (!file) {
    var picker = document.createElement('input');
    picker.type = 'file';
    picker.accept = '.json';
    picker.onchange = function(e){ importAllData(e.target); };
    picker.click();
    return;
  }
  if (input.value !== undefined) input.value = '';
  var reader=new FileReader();
  reader.onload=function(e){
    try{
      var backup=JSON.parse(e.target.result);
      var data=(backup && backup.version==='cubs_sc_backup_v1')?backup.keys:backup;
      var count=0;
      Object.keys(data).forEach(function(k){if(k.startsWith('cubs_sc')){localStorage.setItem(k,data[k]);count++;}});
      if(!count){alert('No S&C data found in that file.');return;}
      alert('Restored '+count+' data keys — reloading…');location.reload();
    }catch(err){alert('Import failed: '+err.message);}
  };
  reader.readAsText(file);
}
function hardReset(){
  if(!confirm('HARD RESET: Delete ALL local data?'))return;
  Object.keys(localStorage).forEach(function(k){if(k.startsWith('cubs_sc'))localStorage.removeItem(k);});
  localStorage.removeItem(SYNC_META_KEY);
  location.reload();
}


// ── SUPABASE SYNC ─────────────────────────────────────────────────────────────
const SUPA_URL = 'https://umcdnbnvzwedrlidzaqg.supabase.co';
const SUPA_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVtY2RuYm52endlZHJsaWR6YXFnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzcwNjMwNjUsImV4cCI6MjA5MjYzOTA2NX0.g4t2GaT33M03b6-stee9Aiy2We1KdJpw5KVEKwScwJM';
const SUPA_KEYS = ['cubs_sc_statcast_v1','cubs_sc_hitting_v1','cubs_sc_cmj_v1','cubs_sc_abcmj_v1','cubs_sc_players_state_v1','cubs_sc_wellness_v1','cubs_sc_coach_notes_v1','cubs_sc_he_runs_v1','cubs_sc_orm_v1','cubs_sc_pb_drafts_v1'];
let _supaClient = null;

function getSupaClient() {
  if (_supaClient) return _supaClient;
  if (typeof window.supabase === 'undefined') return null;
  _supaClient = window.supabase.createClient(SUPA_URL, SUPA_KEY);
  return _supaClient;
}

async function supaGet(key) {
  const db = getSupaClient();
  if (!db) return null;
  try {
    const { data } = await db.from('cubs_sc_data').select('value').eq('key', key).single();
    return data ? data.value : null;
  } catch(e) { return null; }
}

async function supaSet(key, value) {
  syncSizeCheck(key, typeof value === 'string' ? value : JSON.stringify(value));
  const db = getSupaClient();
  if (!db) throw new Error('Supabase not loaded');
  // supabase-js returns errors instead of throwing them — check explicitly,
  // otherwise a failed write gets counted as a success.
  const { error } = await db.from('cubs_sc_data').upsert({ key, value }, { onConflict: 'key' });
  if (error) throw error;
}

async function supaGetCloudMeta(db) {
  const { data, error } = await db.from('cubs_sc_data').select('value').eq('key', SYNC_CLOUD_META_ROW).maybeSingle();
  if (error) throw error;
  try { return data && data.value ? JSON.parse(data.value) : {}; } catch(e) { return {}; }
}

// Push local changes to the cloud. Only keys changed on this device since
// they were last pushed go up, and a key is never pushed over a NEWER copy
// another device already put in the cloud.
// manual=true (the Sync button) pushes every key and shows a confirmation.
var _syncRunning = false;
async function syncToSupabase(manual) {
  manual = manual === true;
  const db = getSupaClient();
  if (!db) { showStatus('⚠️ Supabase not loaded yet'); if (manual) alert('⚠️ Cloud sync is unavailable right now (Supabase not loaded). Your data is still saved in this browser.'); return; }
  if (_syncRunning) return;
  _syncRunning = true;
  showStatus('☁️ Syncing to cloud...');
  let count = 0;
  const skipped = [], conflicts = [], failed = [];
  try {
    const meta = syncMetaRead();
    let cloudMeta = {};
    try { cloudMeta = await supaGetCloudMeta(db); } catch(e) { console.warn('cloud meta read failed:', e); }
    // Merged keys (My Programs + its deletions) first, in order: if another browser
    // changed the cloud copy since we last synced, combine both copies; then push.
    for (const k of syncMergeKeys()) {
      const v = localStorage.getItem(k);
      const cloudTs = cloudMeta[k] || 0, pushedTs = meta.pushed[k] || 0, localTs = meta.modified[k] || 0;
      const cloudChanged = cloudTs > pushedTs, localChanged = v !== null && (manual || localTs > pushedTs);
      if (!cloudChanged && !localChanged) continue;
      try {
        let val = v, ts = Date.now();
        if (cloudChanged) {
          const cloudVal = await supaGet(k);
          if (cloudVal != null) {
            val = v === null ? cloudVal : SYNC_MERGE[k].merge(v, cloudVal);
            if (val !== v) { _syncMetaSuppress = true; try { localStorage.setItem(k, val); } finally { _syncMetaSuppress = false; } Hooks.emit('sync:merged', k); }
            if (val === cloudVal) { meta.pushed[k] = meta.modified[k] = cloudTs; continue; }   // nothing new to send
          }
        }
        if (val == null) continue;
        await supaSet(k, val);
        meta.pushed[k] = meta.modified[k] = cloudMeta[k] = ts;
        count++;
      } catch (e) { console.warn('Failed to sync', k, e); failed.push(k + ' (' + (e.message || 'error') + ')'); }
    }
    const allKeys = Object.keys(localStorage).filter(function (k) { return syncTrackedKey(k) && !SYNC_MERGE[k]; });
    for (const k of allKeys) {
      const v = localStorage.getItem(k);
      if (!v) continue;
      const localTs = meta.modified[k] || 0;
      const pushedTs = meta.pushed[k] || 0;
      const cloudTs = cloudMeta[k] || 0;
      if (!manual && localTs <= pushedTs) continue;          // nothing new here
      if (cloudTs > localTs && cloudTs > pushedTs) { conflicts.push(k); continue; }  // newer copy in cloud
      if (v.length >= 8000000) { skipped.push(k + ' (' + Math.round(v.length/1000) + 'KB, over the limit)'); continue; }
      try {
        await supaSet(k, v);
        const ts = localTs || Date.now();
        meta.pushed[k] = ts;
        cloudMeta[k] = ts;
        count++;
      } catch(e) { console.warn('Failed to sync', k, e); failed.push(k + ' (' + (e.message || 'error') + ')'); }
    }
    if (count) {
      try { await supaSet(SYNC_CLOUD_META_ROW, JSON.stringify(cloudMeta)); }
      catch(e) { console.warn('cloud meta write failed:', e); failed.push('sync timestamps (' + (e.message || 'error') + ')'); }
    }
    if (!failed.length && (count > 0 || manual)) meta.lastSyncAt = Date.now();
    syncMetaWrite(meta);
  } finally {
    _syncRunning = false;
    updateSyncIndicator();
  }

  const problems = skipped.length + failed.length + conflicts.length;
  showStatus((problems ? '⚠️ ' : '✅ ') + 'Synced ' + count + ' key' + (count===1?'':'s') + ' to cloud' + (problems ? (' — ' + problems + ' NOT synced') : ''), problems ? 'warn' : 'success');
  if (problems) {
    let msg = '⚠️ Synced ' + count + ' key(s), but some data was NOT backed up:\n';
    if (failed.length)    msg += '\nFailed to save:\n' + failed.join('\n') + '\n';
    if (skipped.length)   msg += '\nToo large:\n' + skipped.join('\n') + '\n';
    if (conflicts.length) msg += '\nA newer version is already in the cloud (from another device) — reload this page to pull it in before editing:\n' + conflicts.join('\n') + '\n';
    alert(msg);
  } else if (manual) {
    alert('✅ Synced ' + count + ' data key' + (count===1?'':'s') + ' to cloud!');
  }
}

function _timeAgo(ms) {
  const s = Math.round((Date.now() - ms) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return Math.round(s/60) + ' min ago';
  if (s < 86400) return Math.round(s/3600) + ' hr ago';
  return Math.round(s/86400) + ' day' + (Math.round(s/86400)===1?'':'s') + ' ago';
}
function syncUnsyncedKeys() {
  const m = syncMetaRead();
  return Object.keys(m.modified).filter(function(k){ return syncTrackedKey(k) && localStorage.getItem(k) !== null && (m.modified[k] || 0) > (m.pushed[k] || 0); });
}
function updateSyncIndicator() {
  const el = document.getElementById('syncIndicator');
  if (!el) return;
  const m = syncMetaRead();
  const unsynced = syncUnsyncedKeys();
  const last = m.lastSyncAt ? 'Last cloud sync ' + _timeAgo(m.lastSyncAt) : 'No cloud sync recorded yet on this device';
  if (unsynced.length) {
    el.style.color = 'var(--yellow)';
    el.textContent = '⚠ ' + unsynced.length + ' unsynced change' + (unsynced.length===1?'':'s') + ' · ' + last;
    el.title = 'Not yet in the cloud:\n' + unsynced.join('\n');
  } else {
    el.style.color = 'var(--text3)';
    el.textContent = '☁ ' + last;
    el.title = '';
  }
}
setInterval(function(){ try { updateSyncIndicator(); } catch(e) {} }, 60000);

// Flags nothing reads any more (old template seeding). Removed here and from the cloud, once.
var SYNC_DEAD_KEYS = ['cubs_sc_templates_v5', 'cubs_sc_templates_v6', 'cubs_sc_templates_seeded_v1',
                      'cubs_sc_my_programs_seeded_v1', 'cubs_sc_my_programs_seeded_v2', 'cubs_sc_my_programs_seeded_v3'];
async function syncRemoveDeadKeys(db) {
  SYNC_DEAD_KEYS.forEach(function (k) { localStorage.removeItem(k); });
  if (localStorage.getItem('cubssc_dead_keys_v1')) return;
  try {
    var r = await db.from('cubs_sc_data').delete().in('key', SYNC_DEAD_KEYS);
    if (!r.error) localStorage.setItem('cubssc_dead_keys_v1', '1');   // not cubs_sc_* — this device only
  } catch (e) { console.warn('[sync] dead keys', e); }
}

async function initWithSupabase() {
  try { await _initWithSupabase(); }
  finally { _syncBooting = false; updateSyncIndicator(); }
}
async function _initWithSupabase() {
  // Wait for Supabase JS to load
  let waited = 0;
  while (typeof window.supabase === 'undefined' && waited < 5000) {
    await new Promise(r => setTimeout(r, 200));
    waited += 200;
  }
  const db = getSupaClient();
  if (!db) { showStatus('⚠️ Supabase unavailable — using local data'); return; }

  showStatus('☁️ Loading from cloud...');
  try {
    let loaded = 0;
    // Bulk-fetch every row in one request instead of looping a hardcoded key
    // list — the old SUPA_KEYS list only covered 10 keys and had silently
    // fallen out of sync with newer features (Saved Programs, the Exercise
    // Library's videos, Annual Plan, RTP protocols, mesocycles, workload,
    // and Program Builder presets were never being pulled down on a new
    // device/browser even though they were being pushed up fine).
    const { data: rows, error: rowsErr } = await db.from('cubs_sc_data').select('key,value').not('key', 'like', 'hist:*').not('key', 'like', 'cache:*');
    if (rowsErr) throw rowsErr;
    let replaced = 0;
    if (rows && rows.length) {
      // Newest copy wins, per key. The cloud keeps a {key: lastModified}
      // table (written by syncToSupabase); this device keeps its own. A cloud
      // copy replaces the local one only when it's newer than the last local
      // change — so an older device can no longer roll back newer work, and a
      // fresh browser still gets everything.
      const meta = syncMetaRead();
      const metaRow = rows.find(function(r){ return r && r.key === SYNC_CLOUD_META_ROW; });
      let cloudMeta = {};
      try { cloudMeta = metaRow && metaRow.value ? JSON.parse(metaRow.value) : {}; } catch(e) {}
      _syncMetaSuppress = true;
      try {
        rows.forEach(function(row) {
          if (!row || !row.key || !row.value || row.key === SYNC_CLOUD_META_ROW || row.key.indexOf('hist:') === 0 || row.key.indexOf('cache:') === 0) return;
          if (SYNC_MERGE[row.key]) return;   // merged below, in order
          if (SYNC_DEAD_KEYS.indexOf(row.key) >= 0) return;   // old flags — removed below
          const local = localStorage.getItem(row.key);
          const cloudTs = cloudMeta[row.key] || 0;
          const localTs = meta.modified[row.key] || 0;
          if (local === null) {
            localStorage.setItem(row.key, row.value);
            meta.modified[row.key] = meta.pushed[row.key] = cloudTs;
            loaded++;
          } else if (cloudTs > localTs && cloudTs > (meta.pushed[row.key] || 0) && local !== row.value) {
            localStorage.setItem(row.key, row.value);
            meta.modified[row.key] = meta.pushed[row.key] = cloudTs;
            replaced++;
          }
        });
        // Merged keys (My Programs + its deletions): combine both copies. If ours has
        // something the cloud lacks, mark it changed so the next sync pushes it up.
        syncMergeKeys().forEach(function (k) {
          var row = rows.find(function (r) { return r && r.key === k; });
          var local = localStorage.getItem(k), cloudTs = cloudMeta[k] || 0;
          if (!row || !row.value) { if (local !== null && !meta.modified[k]) meta.modified[k] = Date.now(); return; }
          if (local === null) { localStorage.setItem(k, row.value); meta.modified[k] = meta.pushed[k] = cloudTs; loaded++; return; }
          if (local === row.value) return;
          var merged = SYNC_MERGE[k].merge(local, row.value);
          if (merged !== local) { localStorage.setItem(k, merged); replaced++; }
          if (merged !== row.value) meta.modified[k] = Date.now();
          else meta.modified[k] = meta.pushed[k] = cloudTs;
        });
      } finally { _syncMetaSuppress = false; }
      syncMetaWrite(meta);
      updateSyncIndicator();
    } else {
      // Fall back to the old per-key path in case the bulk select is ever blocked
      for (const k of SUPA_KEYS) {
        const v = await supaGet(k);
        if (v) { localStorage.setItem(k, v); loaded++; }
      }
    }
    if (loaded > 0 || replaced > 0) {
      // Something newer came down from the cloud — reload once so every
      // screen and in-memory store starts from the fresh data.
      if (!sessionStorage.getItem('cubssc_cloud_reload')) {
        sessionStorage.setItem('cubssc_cloud_reload', '1');
        showStatus('☁️ Pulled ' + (loaded + replaced) + ' newer key(s) from the cloud — reloading…');
        setTimeout(function(){ location.reload(); }, 400);
        return;
      }
      showStatus('✅ Pulled ' + (loaded + replaced) + ' newer key(s) from the cloud');
    }
    sessionStorage.removeItem('cubssc_cloud_reload');
    // A merged key (My Programs) that has something the cloud doesn't → push it now
    (function () { var m = syncMetaRead(); if (syncMergeKeys().some(function (k) { return (m.modified[k] || 0) > (m.pushed[k] || 0); })) setTimeout(function () { syncToSupabase(); }, 2000); })();

    // Everything below runs regardless of whether any NEW keys were filled in
    // above — this browser usually already has a value for every key (the
    // common case), but the exercise-enrichment merge in particular is safe,
    // additive-only, and needs to run every time to pull in anything the
    // Exercise Library's separate always-current cloud table has that this
    // browser is missing. Gating this behind "loaded > 0" was the bug that
    // made the last recovery attempt silently do nothing.
    loadAllData();
    if (typeof loadHERuns === 'function') loadHERuns();
    rebuildCMJTrends();
    // VALD sync is the primary jump source — load it now so every tab uses it, not just Testing
    if (typeof jpLoad === 'function' && typeof JP !== 'undefined' && !JP.data) {
      jpLoad().then(function () {
        if (JP.err) { JP.data = null; JP.err = null; return; }   // let the Jumps tab retry later
        if (typeof renderDashboard === 'function') renderDashboard();
      });
    }

    // Refresh every in-memory store that's backed by localStorage but was
    // already initialized (from possibly-empty local data) before this
    // cloud pull finished — otherwise the freshly-pulled data just sits in
    // localStorage unused until a manual page refresh.
    Hooks.emit('sync:pulled');   // My Programs reloads (17-print-pitchers-storage)
    syncRemoveDeadKeys(db);
    try { if (typeof loadExerciseDB === 'function') loadExerciseDB(); } catch(e) {}
    try { ANNUAL_PLANS = JSON.parse(localStorage.getItem(ANNUAL_KEY) || '{}'); } catch(e) {}
    try { MESO_PLANS   = JSON.parse(localStorage.getItem(MESO_KEY)   || '{}'); } catch(e) {}
    try { if (typeof rtpLoad === 'function') rtpLoad(); } catch(e) {}
    try { if (typeof wlLoad === 'function') wlLoad(); } catch(e) {}
    try { if (typeof loadPBPresets === 'function') loadPBPresets(); } catch(e) {}

    // Restore recentGames/latestStats from Supabase statcast data
    if (Object.keys(importedData.statcast||{}).length) {
      parsedStatcastRows = [];
      Object.entries(importedData.statcast).forEach(([name,rows]) => {
        rows.forEach(r => parsedStatcastRows.push({name,rawName:name,date:r.date,
          dist:r.dist||0,midEff:r.midEff||0,highEff:r.highEff||0,heDist:r.heDist||0,speed:r.speed||0}));
      });
      try { applyStatcastData(); } catch(e) { console.warn('ACWR recalc failed:',e); }
    }
    // Override p.acwr with computeLiveACWR (last game date reference)
    Object.entries(PLAYERS).forEach(([name, p]) => {
      const live = computeLiveACWR(name);
      if (live) { p.acwr = live.acwr; p.heAcwr = live.heAcwr; p.tdAcwr = live.tdAcwr; }
    });
    buildPlayerList();
    renderDashboard();
    buildTeamList(); // Rebuild team list after cloud data loads
    if (typeof renderLibrary === 'function') renderLibrary();
    if (document.getElementById('annual-grid')) renderAnnualPlan();
    // Load phase priorities for exercise library system
    if (typeof loadPhasePriorities === 'function') loadPhasePriorities();
    // Merge any enrichment/video from Supabase that isn't in localStorage —
    // this is the actual recovery path and must run unconditionally.
    if (typeof loadEnrichedFromSupabase === 'function') await loadEnrichedFromSupabase();
  } catch(e) {
    console.warn('initWithSupabase failed:', e);
    showStatus('⚠️ Cloud load failed — using local data');
  }
}

// ══════════════════════════════════════════════════════════════
// AI EXERCISE ENRICHMENT
// ══════════════════════════════════════════════════════════════

let enrichStopFlag = false;
let enrichCurrentMode = 'unenriched';

function openEnrichModal() {
  enrichStopFlag = false;
  const unenriched = EXERCISE_DB.filter(e => !e.mechanism_text).length;
  document.getElementById('enrich-count-badge').textContent = unenriched;
  document.getElementById('enrich-status').textContent = '';
  document.getElementById('enrich-log').innerHTML = '';
  document.getElementById('enrich-progress-bar').style.width = '0%';
  document.getElementById('enrich-start-btn').disabled = false;
  document.getElementById('enrich-stop-btn').disabled = true;
  document.getElementById('enrich-stop-btn').style.opacity = '0.4';
  setEnrichMode('unenriched');
  openModal('enrichModal');
}

function closeEnrichModal() { closeModal('enrichModal'); }

function setEnrichMode(mode) {
  enrichCurrentMode = mode;
  document.getElementById('enrich-manual-wrap').style.display = mode === 'manual' ? 'block' : 'none';
  ['unenriched','manual'].forEach(m => {
    const btn = document.getElementById('enrich-mode-' + m);
    if (!btn) return;
    const active = m === mode;
    btn.style.background   = active ? 'rgba(79,142,247,0.2)' : 'rgba(255,255,255,0.05)';
    btn.style.borderColor  = active ? 'rgba(79,142,247,0.4)' : 'rgba(255,255,255,0.1)';
    btn.style.color        = active ? '#6BA3F8' : 'var(--text2)';
    btn.style.fontWeight   = active ? '600' : '400';
  });
}

async function startEnrichment() {
  const sports = document.getElementById('enrich-sports').value;
  let targets = [];

  if (enrichCurrentMode === 'unenriched') {
    targets = EXERCISE_DB.filter(e => !e.mechanism_text).map(e => e.name);
  } else {
    targets = (document.getElementById('enrich-manual-names').value || '')
      .split('\n').map(l => l.trim()).filter(Boolean);
  }

  if (!targets.length) {
    document.getElementById('enrich-status').textContent = 'No exercises to enrich.';
    return;
  }

  enrichStopFlag = false;
  document.getElementById('enrich-start-btn').disabled = true;
  document.getElementById('enrich-stop-btn').disabled = false;
  document.getElementById('enrich-stop-btn').style.opacity = '1';
  document.getElementById('enrich-log').innerHTML = '';

  for (let i = 0; i < targets.length; i++) {
    if (enrichStopFlag) break;
    const name = targets[i];
    document.getElementById('enrich-status').textContent = `Processing ${i+1} of ${targets.length}: ${name}`;
    document.getElementById('enrich-progress-bar').style.width = Math.round((i / targets.length) * 100) + '%';

    // Add log row
    const logRow = document.createElement('div');
    logRow.id = 'elog-' + i;
    logRow.style.cssText = 'display:flex;justify-content:space-between;align-items:center;font-size:11px;padding:4px 0;border-bottom:1px solid rgba(255,255,255,0.05);';
    logRow.innerHTML = `<span style="color:var(--text)">${name}</span><span style="color:var(--text3)">processing…</span>`;
    document.getElementById('enrich-log').prepend(logRow);

    try {
      const parsed = await callEnrichAPI(name, sports);
      const ex = EXERCISE_DB.find(e => e.name.toLowerCase() === name.toLowerCase());
      if (ex) {
        if (parsed.muscle)      ex.muscle_group   = parsed.muscle;
        if (parsed.bucket)      ex.bucket         = parsed.bucket;
        if (parsed.mechanism)   ex.mechanism_text = parsed.mechanism;
        if (parsed.program_gap) ex.program_gap    = parsed.program_gap;
        if (parsed.transfer)    ex.sport_transfer = parsed.transfer;
      }
      persistExerciseDB();
      logRow.querySelector('span:last-child').textContent = '✓ enriched';
      logRow.querySelector('span:last-child').style.color = 'var(--green)';
    } catch(err) {
      logRow.querySelector('span:last-child').textContent = 'error — ' + err.message;
      logRow.querySelector('span:last-child').style.color = 'var(--red)';
      console.error('[enrich]', name, err);
    }

    if (i < targets.length - 1 && !enrichStopFlag) {
      await new Promise(r => setTimeout(r, 750));
    }
  }

  document.getElementById('enrich-progress-bar').style.width = '100%';
  const totalDone = EXERCISE_DB.filter(e => e.mechanism_text).length;
  document.getElementById('enrich-status').textContent = enrichStopFlag
    ? `Stopped. ${totalDone} exercises enriched total in library.`
    : `✓ Done — ${totalDone} exercises now enriched. Saved to localStorage + Supabase.`;
  document.getElementById('enrich-start-btn').disabled = false;
  document.getElementById('enrich-stop-btn').disabled = true;
  document.getElementById('enrich-stop-btn').style.opacity = '0.4';
  renderLibrary(); // refresh cards to show new badges
}

// Single-exercise quick enrich from card button
async function quickEnrichOne(idx, event) {
  event.stopPropagation();
  const ex = EXERCISE_DB[idx];
  if (!ex) return;
  showStatus(`✨ Enriching "${ex.name}"…`);
  try {
    const parsed = await callEnrichAPI(ex.name, 'Baseball,Basketball,Hockey,Football');
    if (parsed.muscle)      ex.muscle_group   = parsed.muscle;
    if (parsed.bucket)      ex.bucket         = parsed.bucket;
    if (parsed.mechanism)   ex.mechanism_text = parsed.mechanism;
    if (parsed.program_gap) ex.program_gap    = parsed.program_gap;
    if (parsed.transfer)    ex.sport_transfer = parsed.transfer;
    persistExerciseDB();
    renderLibrary();
    showStatus(`✅ "${ex.name}" enriched and saved.`);
  } catch(err) {
    showStatus(`❌ Enrich failed for "${ex.name}": ${err.message}`);
    console.error('[quickEnrichOne]', err);
  }
}

async function callEnrichAPI(name, sports) {
  // Routes through Supabase Edge Function to avoid CORS / API key exposure
  const res = await fetch(
    `${SUPA_URL}/functions/v1/enrich-exercise`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SUPA_KEY}`,
        'apikey': SUPA_KEY,
      },
      body: JSON.stringify({ name, sports }),
    }
  );

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Enrich function error ${res.status}: ${errText}`);
  }

  const data = await res.json();
  if (data.error) throw new Error(data.error);
  return data;
}


// ══════════════════════════════════════════════════════════════
// AI PROGRAM DESIGN — SESSION BUILDER
// ══════════════════════════════════════════════════════════════

var _pbAIInputMode = 'ai'; // 'ai' | 'manual'
var _pbAILastResult = null;
var _pbAIDesignMode = 'single'; // 'single' | 'day'

function pbAISetInputMode(mode) {
  _pbAIInputMode = mode;
  var btnAI  = document.getElementById('pbai-input-mode-ai');
  var btnMan = document.getElementById('pbai-input-mode-manual');
  var hint   = document.getElementById('pbai-manual-hint');
  var ta     = document.getElementById('pbai-context-input');

  if (mode === 'manual') {
    btnMan.style.background   = 'rgba(79,142,247,0.15)';
    btnMan.style.borderColor  = 'rgba(79,142,247,0.4)';
    btnMan.style.color        = '#6BA3F8';
    btnMan.style.fontWeight   = '600';
    btnAI.style.background    = 'rgba(255,255,255,0.04)';
    btnAI.style.borderColor   = 'rgba(255,255,255,0.1)';
    btnAI.style.color         = 'var(--text3)';
    btnAI.style.fontWeight    = '400';
    hint.style.display = '';
    ta.rows = 6;
    ta.placeholder = 'Block 1: Trap Bar Deadlift, RDL, Nordic Curl\nBlock 2: DB Split Squat, Copenhagen, Calf Raise\nAcceleration: A-Skip, Power Skips, 2pt Start, Prowler Push 4×10yds';
    // Hide AI-only options
    var genBtn = document.getElementById('pbai-gen-btn');
    if (genBtn) genBtn.textContent = '✨ Build from structure ↗';
  } else {
    btnAI.style.background    = 'rgba(79,142,247,0.15)';
    btnAI.style.borderColor   = 'rgba(79,142,247,0.4)';
    btnAI.style.color         = '#6BA3F8';
    btnAI.style.fontWeight    = '600';
    btnMan.style.background   = 'rgba(255,255,255,0.04)';
    btnMan.style.borderColor  = 'rgba(255,255,255,0.1)';
    btnMan.style.color        = 'var(--text3)';
    btnMan.style.fontWeight   = '400';
    hint.style.display = 'none';
    ta.rows = 3;
    ta.placeholder = 'e.g. 2 days post start, focus on posterior chain, avoid overhead pressing…';
    var genBtn = document.getElementById('pbai-gen-btn');
    if (genBtn) genBtn.textContent = '✨ Generate ↗';
  }
}

// Parse manual structure text into blocks directly — no AI call needed
function pbAIParseManualStructure(text) {
  var lines = text.split('\n').map(function(l){ return l.trim(); }).filter(Boolean);
  var blocks = [];

  // Speed-related keywords for blockType detection
  var speedKeywords = ['acceleration','accel','speed','sprint','plyo','skip','bound','agility','cod','esd','conditioning','prowler','sled','1080'];

  lines.forEach(function(line) {
    // Each line: "Block name: Ex1, Ex2, Ex3" or "Block name: Ex1 paired with Ex2, Ex3 paired with Ex4"
    var colonIdx = line.indexOf(':');
    if (colonIdx === -1) return;

    var blockName = line.slice(0, colonIdx).trim();
    var exPart    = line.slice(colonIdx + 1).trim();

    // Detect blockType from name
    var nameLower = blockName.toLowerCase();
    var isSpeed = speedKeywords.some(function(kw){ return nameLower.includes(kw); });
    var blockType = isSpeed ? 'speed' : 'lift';

    // Parse exercises — split by comma, "X paired with Y" assigns same pair letter
    var rawExes = exPart.split(',').map(function(s){ return s.trim(); }).filter(Boolean);
    var exercises = [];
    var pairLetters = 'ABCDEFGH';
    var pairIdx = 0;

    function lookupEx(n) {
      var dbEx = EXERCISE_DB.find(function(e){ return e && e.name && e.name.toLowerCase() === n.toLowerCase(); });
      if (!dbEx) dbEx = EXERCISE_DB.find(function(e){ return e && e.name && (e.name.toLowerCase().includes(n.toLowerCase()) || n.toLowerCase().includes(e.name.toLowerCase())); });
      return dbEx;
    }

    rawExes.forEach(function(raw) {
      if (/\bpaired with\b/i.test(raw)) {
        var letter = pairLetters[pairIdx++] || '';
        raw.split(/\bpaired with\b/i).forEach(function(p) {
          var n = p.trim(); if (!n) return;
          var dbEx = lookupEx(n);
          if (blockType === 'speed') {
            exercises.push({ type:'speed', name:dbEx?dbEx.name:n, cat:dbEx?dbEx.cat:'Acceleration', pair:letter, sets:'',reps:'',distance:'',pct:'',rest:'',notes:'' });
          } else {
            exercises.push({ type:'lift', name:dbEx?dbEx.name:n, cat:dbEx?dbEx.cat:'', pair:letter, sets:'',reps:'',load:'',tempo:'',rest:'',notes:'' });
          }
        });
      } else {
        var n = raw;
        var dbEx = lookupEx(n);
        if (blockType === 'speed') {
          exercises.push({ type:'speed', name:dbEx?dbEx.name:n, cat:dbEx?dbEx.cat:'Acceleration', pair:'', sets:'',reps:'',distance:'',pct:'',rest:'',notes:'' });
        } else {
          exercises.push({ type:'lift', name:dbEx?dbEx.name:n, cat:dbEx?dbEx.cat:'', pair:'', sets:'',reps:'',load:'',tempo:'',rest:'',notes:'' });
        }
      }
    });

    if (exercises.length) {
      blocks.push({ blockType: blockType, label: blockName, exercises: exercises });
    }
  });

  return blocks;
}



var PB_MODALITIES = [
  { id:'perf_prep',   label:'Performance prep',      icon:'🔥', blockType:'lift',  desc:'Dynamic warmup, activation, mobility drills' },
  { id:'speed_acc',   label:'Speed — accel',          icon:'💨', blockType:'speed', desc:'Acceleration, sled, resisted sprints' },
  { id:'speed_mv',    label:'Speed — max vel',        icon:'🏃', blockType:'speed', desc:'Max velocity, fly runs, wickets' },
  { id:'power',       label:'Power / Olympic',        icon:'⚡', blockType:'lift',  desc:'Cleans, jumps, throws, explosive work' },
  { id:'lower_lift',  label:'Lower body lift',        icon:'🏋️', blockType:'lift',  desc:'Squat, hinge, hip — primary compound + accessories' },
  { id:'upper_lift',  label:'Upper body lift',        icon:'💪', blockType:'lift',  desc:'Push/pull compound + accessories' },
  { id:'arm_care',    label:'Arm care',               icon:'🩺', blockType:'lift',  desc:'Rotator cuff, scapular, posterior cuff' },
  { id:'core',        label:'Core',                   icon:'🔄', blockType:'lift',  desc:'Anti-rotation, anti-extension, rotation' },
  { id:'cod_agility', label:'COD / agility',          icon:'🔀', blockType:'speed', desc:'Change of direction, reactive drills' },
  { id:'mobility',    label:'Mobility / flexibility', icon:'🧘', blockType:'lift',  desc:'Static stretch, PNF, loaded mobility' },
  { id:'esd',         label:'ESD / conditioning',    icon:'❤️', blockType:'speed', desc:'Energy system development, aerobic/anaerobic' },
  { id:'decel',       label:'Decel / landing',        icon:'🛑', blockType:'lift',  desc:'Eccentric, landing mechanics, injury prevention' },
];

var _pbAISelectedModalities = new Set(['perf_prep','speed_acc','lower_lift','upper_lift','arm_care']);

function pbAISetMode(mode) {
  _pbAIDesignMode = mode;
  var single = document.getElementById('pbai-single-opts');
  var day    = document.getElementById('pbai-day-opts');
  var btnS   = document.getElementById('pbai-mode-single');
  var btnD   = document.getElementById('pbai-mode-day');
  if (mode === 'day') {
    single.style.display = 'none'; day.style.display = '';
    btnD.style.background = 'rgba(79,142,247,0.2)'; btnD.style.borderColor = 'rgba(79,142,247,0.4)'; btnD.style.color = '#6BA3F8'; btnD.style.fontWeight = '700';
    btnS.style.background = 'rgba(255,255,255,0.04)'; btnS.style.borderColor = 'rgba(255,255,255,0.1)'; btnS.style.color = 'var(--text3)'; btnS.style.fontWeight = '400';
    pbAIRenderModalityGrid();
  } else {
    single.style.display = ''; day.style.display = 'none';
    btnS.style.background = 'rgba(79,142,247,0.2)'; btnS.style.borderColor = 'rgba(79,142,247,0.4)'; btnS.style.color = '#6BA3F8'; btnS.style.fontWeight = '700';
    btnD.style.background = 'rgba(255,255,255,0.04)'; btnD.style.borderColor = 'rgba(255,255,255,0.1)'; btnD.style.color = 'var(--text3)'; btnD.style.fontWeight = '400';
  }
}

function pbAIRenderModalityGrid() {
  var grid = document.getElementById('pbai-modality-grid');
  if (!grid) return;
  grid.innerHTML = PB_MODALITIES.map(function(m) {
    var on = _pbAISelectedModalities.has(m.id);
    return '<div onclick="pbAIToggleModality(\'' + m.id + '\')" id="pbai-mod-' + m.id + '"'
      + ' style="padding:8px 10px;border-radius:6px;cursor:pointer;border:1px solid '
      + (on ? 'rgba(79,142,247,0.5)' : 'rgba(255,255,255,0.08)') + ';background:'
      + (on ? 'rgba(79,142,247,0.15)' : 'rgba(255,255,255,0.02)') + ';transition:all .12s;">'
      + '<div style="display:flex;align-items:center;gap:6px;">'
      + '<span style="font-size:14px;">' + m.icon + '</span>'
      + '<span style="font-size:11px;font-weight:' + (on?'700':'400') + ';color:' + (on?'#6BA3F8':'var(--text2)') + ';">' + m.label + '</span>'
      + '</div>'
      + '<div style="font-size:9px;color:var(--text3);margin-top:2px;">' + m.desc + '</div>'
      + '</div>';
  }).join('');
}

function pbAIToggleModality(id) {
  if (_pbAISelectedModalities.has(id)) { _pbAISelectedModalities.delete(id); }
  else { _pbAISelectedModalities.add(id); }
  pbAIRenderModalityGrid();
}

// ✨ AI Design for the open day. js/coach-style.js adds the location picker and library lock on pb:aiModal.
function pbAIDesign() {
  var r = pbAIDesignCore();
  Hooks.emit('pb:aiModal');
  return r;
}
function pbAIDesignCore() {
  if (!PB_ACTIVE_DAY) { showStatus('Open a day session first, then click ✨ AI Design'); return; }
  var wk  = PB_STATE.weekData[PB_ACTIVE_DAY.weekIdx];
  var day = wk.days[PB_ACTIVE_DAY.dayIdx];
  var phaseMap = { accumulation:'offseason',transmutation:'offseason',realization:'offseason',z1_endurance:'offseason',z2_hypertrophy:'offseason',z3_funct_hyp:'offseason',z4_relative:'offseason',power_ssc:'preseason',inseason:'inseason',restore:'inseason',custom:'inseason' };
  var phaseSel = document.getElementById('pbai-phase-sel');
  if (phaseSel) phaseSel.value = phaseMap[PB_STATE.phase] || 'inseason';
  var sessionTypeSel = document.getElementById('pbai-session-type');
  if (sessionTypeSel && day.type === 'speed') sessionTypeSel.value = 'speed_acc';
  var contextLine = document.getElementById('pbai-context-line');
  if (contextLine) { var athName = PB_STATE.athlete !== '(Sandbox)' ? PB_STATE.athlete : 'Sandbox'; contextLine.textContent = athName + ' · Week ' + wk.week + ' · ' + day.day + ' · ' + day.label; }
  var libCount = document.getElementById('pbai-lib-count');
  if (libCount) libCount.textContent = EXERCISE_DB.filter(function(e){ return e && e.name; }).length;
  _pbAILastResult = null;
  document.getElementById('pbai-results').style.display = 'none';
  document.getElementById('pbai-preview').innerHTML = '';
  document.getElementById('pbai-rationale').style.display = 'none';
  document.getElementById('pbai-status').textContent = '';
  document.getElementById('pbai-progress').style.width = '0%';
  document.getElementById('pbai-regen-btn').style.display = 'none';
  var genBtn = document.getElementById('pbai-gen-btn');
  genBtn.style.display = ''; genBtn.disabled = false; genBtn.textContent = '✨ Generate ↗';
  pbAISetMode(_pbAIDesignMode);
  openModal('pbAIModal');
  loadPhasePriorities().then(function(){ pbAIUpdatePhasePriority(); });
}

async function pbAIGenerate() {
  if (!PB_ACTIVE_DAY) return;
  var wk  = PB_STATE.weekData[PB_ACTIVE_DAY.weekIdx];
  var day = wk.days[PB_ACTIVE_DAY.dayIdx];

  var extraContext = (document.getElementById('pbai-context-input').value || '').trim();

  // ── MANUAL STRUCTURE MODE — no AI call, parse directly ──────────────────
  if (_pbAIInputMode === 'manual' && extraContext) {
    var blocks = pbAIParseManualStructure(extraContext);
    if (!blocks.length) {
      document.getElementById('pbai-status').textContent = '❌ Could not parse — check format (BlockName: Ex1, Ex2, Ex3)';
      return;
    }
    _pbAILastResult = { blocks: blocks, rationale: 'Manual structure — parsed from your input.' };
    document.getElementById('pbai-progress').style.width = '100%';
    pbAIRenderPreview(_pbAILastResult);
    document.getElementById('pbai-status').textContent = '';
    document.getElementById('pbai-regen-btn').style.display = 'none';
    return;
  }

  // ── AI MODE ──────────────────────────────────────────────────────────────
  var position     = document.getElementById('pbai-position').value;
  var phase        = document.getElementById('pbai-phase-sel').value;
  var useLibrary   = document.getElementById('pbai-use-library').checked;
  var libraryList  = '';
  if (useLibrary) {
    libraryList = EXERCISE_DB.filter(function(e){ return e && e.name && e.cat; })
      .map(function(e){ return e.name + ' (' + e.cat + (e.bucket ? ' · ' + e.bucket : '') + ')'; }).join(', ');
  }
  var athLabel = PB_STATE.athlete !== '(Sandbox)' ? PB_STATE.athlete : 'a baseball player';
  var genBtn = document.getElementById('pbai-gen-btn');
  var status = document.getElementById('pbai-status');
  var progress = document.getElementById('pbai-progress');
  genBtn.disabled = true; genBtn.textContent = '⏳ Generating…';
  status.textContent = _pbAIDesignMode === 'day' ? 'Designing full day…' : 'Calling AI…';
  progress.style.width = '30%';
  document.getElementById('pbai-results').style.display = 'none';
  try {
    var ctx = { designMode:_pbAIDesignMode, position, phase, extraContext, libraryList, athlete:athLabel, weekNum:wk.week, totalWeeks:PB_STATE.weeks, dayLabel:day.label, dayType:day.type, progMod:wk.progMod };
    if (_pbAIDesignMode === 'day') {
      ctx.modalities     = Array.from(_pbAISelectedModalities);
      ctx.totalExercises = parseInt(document.getElementById('pbai-day-total').value) || 15;
    } else {
      ctx.sessionType = document.getElementById('pbai-session-type').value;
      ctx.exCount     = parseInt(document.getElementById('pbai-ex-count').value) || 5;
    }
    var result = await callPBDesignAPI(ctx);
    progress.style.width = '100%';
    _pbAILastResult = result;
    pbAIRenderPreview(result);
    status.textContent = '';
    genBtn.textContent = '✨ Generate ↗'; genBtn.disabled = false;
    document.getElementById('pbai-regen-btn').style.display = '';
  } catch(err) {
    progress.style.width = '0%'; status.textContent = '❌ ' + err.message;
    genBtn.textContent = '✨ Generate ↗'; genBtn.disabled = false;
    console.error('[pbAIGenerate]', err);
  }
}

function pbAIRenderPreview(result) {
  var preview   = document.getElementById('pbai-preview');
  var results   = document.getElementById('pbai-results');
  var rationale = document.getElementById('pbai-rationale');
  if (!result || !result.blocks || !result.blocks.length) {
    preview.innerHTML = '<div style="color:var(--text3);font-size:12px;">No exercises returned — try again.</div>';
    results.style.display = 'block'; return;
  }
  var bucketColors   = { primary_compound:'#AFA9EC', strength_accessory:'#5DCAA5', athletic_power:'#EF9F27', isolation_rehab:'#ED93B1' };
  var blockColors    = { speed:'#f59e0b', lift:'#818cf8', mobility:'#5DCAA5', esd:'#85B7EB', prep:'#ED93B1' };
  var blockIcons     = { speed:'⚡', lift:'🏋️', mobility:'🧘', esd:'❤️', prep:'🔥' };
  preview.innerHTML  = result.blocks.map(function(block, bi) {
    var bt     = block.blockType || 'lift';
    var bColor = blockColors[bt] || '#818cf8';
    var bIcon  = blockIcons[bt]  || '🏋️';
    var exRows = (block.exercises || []).map(function(ex) {
      var dbEx  = EXERCISE_DB.find(function(e){ return e && e.name && e.name.toLowerCase() === (ex.name||'').toLowerCase(); });
      var inLib = !!dbEx;
      var presc = [];
      if (ex.sets)     presc.push(ex.sets + '×');
      if (ex.reps)     presc.push(ex.reps);
      if (ex.load)     presc.push(ex.load);
      if (ex.distance) presc.push(ex.distance);
      if (ex.tempo)    presc.push(ex.tempo);
      if (ex.rest)     presc.push(ex.rest + ' rest');
      var muscle = dbEx && dbEx.muscle_group ? dbEx.muscle_group : '';
      var bucket = dbEx && dbEx.bucket       ? dbEx.bucket       : '';
      return '<div style="padding:5px 0;border-bottom:1px solid rgba(255,255,255,0.04);">'
        + '<div style="display:flex;align-items:baseline;gap:8px;">'
        + '<span style="font-size:12px;font-weight:600;color:' + (inLib?'#fff':'#f59e0b') + ';flex:1;">' + (ex.name||'?') + (inLib?'':' ⚠') + '</span>'
        + '<span style="font-size:10px;color:var(--text3);font-family:\'DM Mono\',monospace;white-space:nowrap;">' + presc.join(' · ') + '</span>'
        + '</div>'
        + (muscle||bucket ? '<div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:2px;">'
            + (muscle ? '<span style="font-size:9px;background:rgba(59,122,196,0.15);color:var(--cubs-light-blue);padding:1px 5px;border-radius:3px;">💪 ' + muscle + '</span>' : '')
            + (bucket ? '<span style="font-size:9px;color:' + (bucketColors[bucket]||'var(--text3)') + ';padding:1px 5px;">' + bucket.replace(/_/g,' ') + '</span>' : '')
            + '</div>' : '')
        + (ex.notes ? '<div style="font-size:10px;color:var(--text3);font-style:italic;">' + ex.notes + '</div>' : '')
        + '</div>';
    }).join('');
    return '<div style="background:var(--bg3);border-radius:8px;padding:10px 12px;border-left:3px solid ' + bColor + ';">'
      + '<div style="font-size:10px;font-weight:700;color:' + bColor + ';margin-bottom:6px;">' + bIcon + ' ' + (block.label || ('Block ' + String.fromCharCode(65+bi))) + '</div>'
      + exRows + '</div>';
  }).join('');
  if (result.rationale) { rationale.textContent = '📋 ' + result.rationale; rationale.style.display = 'block'; }
  else { rationale.style.display = 'none'; }
  results.style.display = 'block';
}

// pbAIApplyBlocksToDay, pbAIOpenWeekModal, pbAIGenerateWeek, pbAIGenerateFullTemplate and
// callPBDesignAPI live in js/coach-style.js (the style-learning, library-locked versions).
// Older copies here were always overridden by those and have been removed.

function pbAIInsert() {
  if (!_pbAILastResult || !PB_ACTIVE_DAY) return;
  var day  = PB_STATE.weekData[PB_ACTIVE_DAY.weekIdx].days[PB_ACTIVE_DAY.dayIdx];
  var mode = document.getElementById('pbai-mode-sel').value;

  var totalEx = pbAIApplyBlocksToDay(day, _pbAILastResult.blocks || [], mode === 'insert');

  closeModal('pbAIModal');
  pbOpenDay(PB_ACTIVE_DAY.weekIdx, PB_ACTIVE_DAY.dayIdx);
  pbRenderDayGrid();
  var blockCount = (_pbAILastResult.blocks||[]).length;
  showStatus('✅ Inserted ' + blockCount + ' blocks · ' + totalEx + ' exercises');
}

// Split a single oversized block into logical sub-blocks by bucket
function pbAIAutoSplit(block) {
  var exs = block.exercises || [];
  var bt  = block.blockType || 'lift';
  var bucketOrder  = ['primary_compound', 'athletic_power', 'strength_accessory', 'isolation_rehab', ''];
  var bucketLabels = {
    primary_compound:   'Primary Compound',
    athletic_power:     'Power',
    strength_accessory: 'Strength Accessories',
    isolation_rehab:    'Accessories / Rehab',
    '':                 'Supplemental',
  };
  var groups = {};
  bucketOrder.forEach(function(b){ groups[b] = []; });
  exs.forEach(function(ex) {
    var dbEx = EXERCISE_DB.find(function(e){ return e && e.name && e.name.toLowerCase() === (ex.name||'').toLowerCase(); });
    var bucket = (dbEx && dbEx.bucket) || '';
    if (!groups[bucket]) groups[bucket] = [];
    groups[bucket].push(ex);
  });
  var result = [];
  var letters = ['A','B','C','D','E'];
  var li = 0;
  bucketOrder.forEach(function(bucket) {
    var grp = groups[bucket];
    if (!grp || !grp.length) return;
    result.push({ blockType:bt, label:letters[li++] + ' · ' + bucketLabels[bucket], exercises:grp });
  });
  return result.length > 1 ? result : [block];
}





// ══════════════════════════════════════════════════════════════
// PHASE-AWARE EXERCISE PRIORITY
// ══════════════════════════════════════════════════════════════

var _phasePriorities = {}; // { exerciseName: { offseason, preseason, inseason } }
var _phasePrioritiesLoaded = false;

async function loadPhasePriorities() {
  if (_phasePrioritiesLoaded || !_supaClient) return;
  try {
    var { data, error } = await _supaClient
      .from('exercise_phase_priority')
      .select('exercise_id, phase, priority, default_sets, default_reps, default_intensity, session_type, notes');
    if (error || !data) return;

    // Also fetch exercise names to join
    var { data: exData } = await supaSelectAll(function(){ return _supaClient
      .from('exercises')
      .select('id, name')
      .order('id'); });
    var exMap = {};
    (exData || []).forEach(function(e){ exMap[e.id] = e.name; });

    data.forEach(function(row) {
      var name = exMap[row.exercise_id];
      if (!name) return;
      if (!_phasePriorities[name]) _phasePriorities[name] = {};
      _phasePriorities[name][row.phase] = {
        priority: row.priority,
        sets: row.default_sets,
        reps: row.default_reps,
        intensity: row.default_intensity,
        sessionType: row.session_type,
        notes: row.notes,
      };
    });
    _phasePrioritiesLoaded = true;
    console.log('[loadPhasePriorities] loaded', Object.keys(_phasePriorities).length, 'exercise phase priorities');
  } catch(err) {
    console.error('[loadPhasePriorities]', err);
  }
}

// Save a phase priority for an exercise back to Supabase
async function saveExercisePhasePriority(exerciseName, phase, priority, sets, reps, intensity) {
  if (!_supaClient) return;
  try {
    // Look up exercise ID
    var { data: exData } = await _supaClient
      .from('exercises')
      .select('id')
      .eq('name', exerciseName)
      .single();
    if (!exData) return;

    await _supaClient.from('exercise_phase_priority').upsert({
      exercise_id: exData.id,
      phase: phase,
      priority: priority,
      default_sets: sets || null,
      default_reps: reps || null,
      default_intensity: intensity || null,
    }, { onConflict: 'exercise_id,phase' });

    if (!_phasePriorities[exerciseName]) _phasePriorities[exerciseName] = {};
    _phasePriorities[exerciseName][phase] = { priority, sets, reps, intensity };
  } catch(err) {
    console.error('[saveExercisePhasePriority]', err);
  }
}

// Get exercises recommended for a given phase, optionally filtered by session type
function getPhaseRecommendedExercises(phase, sessionType) {
  var recommended = { primary:[], secondary:[], optional:[] };

  // If we have Supabase phase priorities, use them
  if (_phasePrioritiesLoaded && Object.keys(_phasePriorities).length > 0) {
    Object.entries(_phasePriorities).forEach(function(entry) {
      var name = entry[0];
      var phases = entry[1];
      var pr = phases[phase];
      if (!pr) return;
      var dbEx = EXERCISE_DB.find(function(e){ return e && e.name === name; });
      if (sessionType && dbEx) {
        // Filter by session type compatibility
        var stMap = {
          lower_hinge: ['lower','power'],
          lower_knee:  ['lower','power'],
          upper_push:  ['upper','power'],
          upper_pull:  ['upper','power'],
          full_body:   ['lower','upper','power','core'],
          power:       ['power','lower'],
          arm_care:    ['upper','rehab'],
          decel_rehab: ['lower','rehab'],
        };
        var allowed = stMap[sessionType] || [];
        var grp = (dbEx.muscle_group||'').toLowerCase();
        var matches = !sessionType || allowed.some(function(a) { return grp.includes(a) || (dbEx.bucket||'').includes(a); });
        if (!matches) return;
      }
      if (pr.priority === 'primary')   recommended.primary.push({ name, dbEx, priority: pr });
      if (pr.priority === 'secondary') recommended.secondary.push({ name, dbEx, priority: pr });
      if (pr.priority === 'optional')  recommended.optional.push({ name, dbEx, priority: pr });
    });
  }

  return recommended;
}

// Called when phase selector changes in AI Design modal — update priority hint
function pbAIUpdatePhasePriority() {
  var phase = (document.getElementById('pbai-phase-sel')||{}).value || 'inseason';
  var sessionType = (document.getElementById('pbai-session-type')||{}).value || '';
  var rec = getPhaseRecommendedExercises(phase, sessionType);
  var total = rec.primary.length + rec.secondary.length;
  var statusEl = document.getElementById('pbai-phase-hint');
  if (statusEl) {
    if (total > 0) {
      statusEl.textContent = total + ' exercises tagged as ' + phase + ' priority in your library';
      statusEl.style.color = 'var(--green)';
    } else {
      statusEl.textContent = 'No phase priorities set yet — AI will use general knowledge';
      statusEl.style.color = 'var(--text3)';
    }
  }
}


