// js/app/13-pb-presets-editor.js — part 13 of 21 of the dashboard core, split out of index.html
// Load order matters: index.html loads js/app/01 … 21 in order, where the inline script used to be.
// ══════════════════════════════════════════════════════════════════════════════
// PROGRAM BUILDER FIELD PRESETS
// ══════════════════════════════════════════════════════════════════════════════

var PB_PRESETS_KEY = 'cubs_sc_pb_presets_v1';
var PB_PRESETS = {
  sets:     ['1','2','3','4','5','6','8'],
  reps:     ['1','2','3','4','5','6','8','10','12','15','20','AMRAP','1ea','2ea','3ea','4ea','5ea','6ea','8ea','10ea','12ea','15ea','20ea'],
  load:     ['BW','50%','55%','60%','65%','70%','75%','80%','85%','90%','95%','100%','105%'],
  tempo:    ['00X0','00X1','00X2','01X0','01X1','01X2','02X0','02X1','02X2','03X0','03X1','03X2','04X0','04X1','04X2','05X0','05X1','05X2','10X0','10X1','10X2','11X0','11X1','11X2','12X0','12X1','12X2','13X0','13X1','13X2','14X0','14X1','14X2','15X0','15X1','15X2','20X0','20X1','20X2','21X0','21X1','21X2','22X0','22X1','22X2','23X0','23X1','23X2','24X0','24X1','24X2','25X0','25X1','25X2','30X0','30X1','30X2','31X0','31X1','31X2','32X0','32X1','32X2','33X0','33X1','33X2','34X0','34X1','34X2','35X0','35X1','35X2','40X0','40X1','40X2','41X0','41X1','41X2','42X0','42X1','42X2','43X0','43X1','43X2','44X0','44X1','44X2','45X0','45X1','45X2','50X0','50X1','50X2','51X0','51X1','51X2','52X0','52X1','52X2','53X0','53X1','53X2','54X0','54X1','54X2','55X0','55X1','55X2','60X0','60X1','60X2','61X0','61X1','61X2','62X0','62X1','62X2','63X0','63X1','63X2','64X0','64X1','64X2','65X0','65X1','65X2','70X0','70X1','70X2','71X0','71X1','71X2','72X0','72X1','72X2','73X0','73X1','73X2','74X0','74X1','74X2','75X0','75X1','75X2','80X0','80X1','80X2','81X0','81X1','81X2','82X0','82X1','82X2','83X0','83X1','83X2','84X0','84X1','84X2','85X0','85X1','85X2','0010','0011','0012','0020','0021','0022','0030','0031','0032','0110','0111','0112','0120','0121','0122','0130','0131','0132','0210','0211','0212','0220','0221','0222','0230','0231','0232','0310','0311','0312','0320','0321','0322','0330','0331','0332','0410','0411','0412','0420','0421','0422','0430','0431','0432','0510','0511','0512','0520','0521','0522','0530','0531','0532','1010','1011','1012','1020','1021','1022','1030','1031','1032','1110','1111','1112','1120','1121','1122','1130','1131','1132','1210','1211','1212','1220','1221','1222','1230','1231','1232','1310','1311','1312','1320','1321','1322','1330','1331','1332','1410','1411','1412','1420','1421','1422','1430','1431','1432','1510','1511','1512','1520','1521','1522','1530','1531','1532','2010','2011','2012','2020','2021','2022','2030','2031','2032','2110','2111','2112','2120','2121','2122','2130','2131','2132','2210','2211','2212','2220','2221','2222','2230','2231','2232','2310','2311','2312','2320','2321','2322','2330','2331','2332','2410','2411','2412','2420','2421','2422','2430','2431','2432','2510','2511','2512','2520','2521','2522','2530','2531','2532','3010','3011','3012','3020','3021','3022','3030','3031','3032','3110','3111','3112','3120','3121','3122','3130','3131','3132','3210','3211','3212','3220','3221','3222','3230','3231','3232','3310','3311','3312','3320','3321','3322','3330','3331','3332','3410','3411','3412','3420','3421','3422','3430','3431','3432','3510','3511','3512','3520','3521','3522','3530','3531','3532','4010','4011','4012','4020','4021','4022','4030','4031','4032','4110','4111','4112','4120','4121','4122','4130','4131','4132','4210','4211','4212','4220','4221','4222','4230','4231','4232','4310','4311','4312','4320','4321','4322','4330','4331','4332','4410','4411','4412','4420','4421','4422','4430','4431','4432','4510','4511','4512','4520','4521','4522','4530','4531','4532','5010','5011','5012','5020','5021','5022','5030','5031','5032','5110','5111','5112','5120','5121','5122','5130','5131','5132','5210','5211','5212','5220','5221','5222','5230','5231','5232','5310','5311','5312','5320','5321','5322','5330','5331','5332','5410','5411','5412','5420','5421','5422','5430','5431','5432','5510','5511','5512','5520','5521','5522','5530','5531','5532','6010','6011','6012','6020','6021','6022','6030','6031','6032','6110','6111','6112','6120','6121','6122','6130','6131','6132','6210','6211','6212','6220','6221','6222','6230','6231','6232','6310','6311','6312','6320','6321','6322','6330','6331','6332','6410','6411','6412','6420','6421','6422','6430','6431','6432','6510','6511','6512','6520','6521','6522','6530','6531','6532','7010','7011','7012','7020','7021','7022','7030','7031','7032','7110','7111','7112','7120','7121','7122','7130','7131','7132','7210','7211','7212','7220','7221','7222','7230','7231','7232','7310','7311','7312','7320','7321','7322','7330','7331','7332','7410','7411','7412','7420','7421','7422','7430','7431','7432','7510','7511','7512','7520','7521','7522','7530','7531','7532','8010','8011','8012','8020','8021','8022','8030','8031','8032','8110','8111','8112','8120','8121','8122','8130','8131','8132','8210','8211','8212','8220','8221','8222','8230','8231','8232','8310','8311','8312','8320','8321','8322','8330','8331','8332','8410','8411','8412','8420','8421','8422','8430','8431','8432','8510','8511','8512','8520','8521','8522','8530','8531','8532','0000','0100','0200','0300','0400','0500','1000','1100','1200','1300','1400','1500','2000','2100','2200','2300','2400','2500','3000','3100','3200','3300','3400','3500','4000','4100','4200','4300','4400','4500'],
  rest:     [':30',':45','1:00','1:30','2:00','2:30','3:00','4:00','5:00'],
  distance: ['10m','15m','20m','30m','40m','50m','60m','100m','10yd','20yd','30yd','40yd'],
  pct:      ['50%','60%','70%','75%','80%','85%','90%','95%','100%','Max'],
  notes:    [],
};

function loadPBPresets() {
  try {
    var s = localStorage.getItem(PB_PRESETS_KEY);
    if (s) {
      var saved = JSON.parse(s);
      Object.keys(saved).forEach(function(k) {
        if (PB_PRESETS[k]) {
          // Merge custom values not already in defaults
          saved[k].forEach(function(v) {
            if (!PB_PRESETS[k].includes(v)) PB_PRESETS[k].push(v);
          });
        }
      });
    }
  } catch(e) {}
}

function savePBPresets() {
  lsSave(PB_PRESETS_KEY, JSON.stringify(PB_PRESETS), 'builder presets');
}

function pbAddCustomPreset(field, value) {
  value = (value||'').trim();
  if (!value || !PB_PRESETS[field]) return;
  if (!PB_PRESETS[field].includes(value)) {
    PB_PRESETS[field].push(value);
    savePBPresets();
  }
}

// Build a smart dropdown for a field
// Live "= 85 lbs/DB" line under a % load, for the athlete being programmed
// Under each lift row: the 🧪 method strip (js/program-check.js), then the lbs / 1RM hint
function pbLoadHint(ex) {
  var strip = '';
  if (typeof pcMethodStrip === 'function') { try { strip = pcMethodStrip(ex); } catch (e) { console.error('[method strip]', e); } }
  return strip + (pbLoadHintCore(ex) || '');
}
function pbLoadHintCore(ex) {
  if (!ex || !ex.name || typeof resolve1RM !== 'function') return '';
  var m = String(ex.load || '').match(/(\d+(?:\.\d+)?)\s*%/);
  if (!m) return '';
  var pct = parseFloat(m[1]);
  var ath = PB_STATE && PB_STATE.athlete;
  var sty = 'font-size:9px;margin:-3px 0 7px 44px;font-family:\'DM Mono\',monospace;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;';
  var rule = loadRatioFor(ex.name);
  var suf = (typeof TC !== 'undefined' && TC.loadSuffix) ? TC.loadSuffix(ex) : '';
  var _dbx = typeof _lrDbEx === 'function' ? _lrDbEx(ex.name) : null;
  var bwKey = !!(_dbx && isBWLift(_dbx.liftKey));
  if (!ath || ath === '(Sandbox)') {
    if (bwKey) return '<div style="'+sty+'color:var(--text3);">⚖️ '+pct+'% of body weight — pick an athlete to see lbs</div>';
    return rule ? '<div style="'+sty+'color:var(--text3);">📐 '+pct+'% × '+Math.round(rule[1]*100)+'% of '+escHtml(rule[0])+(isBWLift(rule[0]) ? '' : ' 1RM')+' — pick an athlete to see lbs</div>' : '';
  }
  var r = resolve1RM(ath, ex.name);
  if (r) {
    var lbs = calcMROUND(pct, r.oneRM);
    return '<div style="'+sty+'color:#5DCAA5;">= '+lbs+' lbs'+suf+' · '+escHtml(r.source === 'tested' ? r.label : pct+'% × '+r.label)+'</div>';
  }
  var why = (bwKey || (rule && isBWLift(rule[0]))) ? 'no body weight on file for '+ath+' (VALD, home test, or manual entry)'
    : rule ? 'no '+rule[0]+' 1RM for '+ath : 'no parent lift set — add one in Exercise Library';
  return '<div style="'+sty+'color:var(--yellow);">⚠ '+escHtml(why)+'</div>';
}

function pbLoadTypeSelect(bi, ei, ex) {
  if (typeof TC === 'undefined' || !TC.LOAD_TYPES) return '';
  var auto = TC.autoLoadType(ex.name), cur = ex.loadType || '';
  var autoLbl = (TC.LOAD_TYPES.filter(function(t){ return t.v === auto; })[0] || {}).label || 'Total';
  var opts = '<option value=""' + (cur ? '' : ' selected') + '>Auto · ' + autoLbl + '</option>'
    + TC.LOAD_TYPES.map(function(t){ return '<option value="' + t.v + '"' + (cur === t.v ? ' selected' : '') + '>' + t.label + '</option>'; }).join('');
  var on = TC.loadType(ex) !== 'total';
  return '<select onchange="pbSetExField(' + bi + ',' + ei + ',\'loadType\',this.value)" title="How the athlete reads this weight: total, per dumbbell, per kettlebell, or per side" '
    + 'style="background:var(--bg3);border:1px solid var(--border);border-radius:4px;padding:1px 1px;color:' + (on ? '#60a5fa' : 'var(--text3)') + ';font-size:8px;text-align:center;font-family:\'DM Mono\',monospace;width:100%;cursor:pointer;">'
    + opts + '</select>';
}

function pbFieldSelect(bi, ei, field, currentVal, placeholder) {
  var opts = PB_PRESETS[field] || [];
  var selStyle = 'background:var(--bg3);border:1px solid var(--border);border-radius:4px;padding:3px 2px;color:var(--text);font-size:10px;text-align:center;font-family:\'DM Mono\',monospace;width:100%;cursor:pointer;';

  // Build options
  var optHtml = '<option value="">'+placeholder+'</option>';
  // A saved value that isn't one of the presets (e.g. tempo 4-0-X-0, load 55% + bands, reps 6–8)
  // still has to show — otherwise the box looks empty even though the value is there
  var cv = currentVal == null ? '' : String(currentVal);
  if (cv && opts.indexOf(cv) < 0) {
    var cvEsc = cv.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
    optHtml += '<option value="'+cvEsc+'" selected>'+cvEsc+'</option>';
  }
  opts.forEach(function(o) {
    optHtml += '<option value="'+o+'"'+(o===currentVal?' selected':'')+'>'+o+'</option>';
  });
  optHtml += '<option value="__custom__">+ Custom...</option>';

  return '<select onchange="pbHandleFieldSelect('+bi+','+ei+',\''+field+'\',this)" style="'+selStyle+'">'
    + optHtml
    + '</select>';
}

function pbHandleFieldSelect(bi, ei, field, sel) {
  if (sel.value === '__custom__') {
    var custom = prompt('Enter custom ' + field + ' value:');
    if (custom && custom.trim()) {
      custom = custom.trim();
      pbAddCustomPreset(field, custom);
      pbSetExField(bi, ei, field, custom);
    } else {
      sel.value = ''; // reset if cancelled
    }
    // Re-render to show new value
    pbOpenDay(PB_ACTIVE_DAY.weekIdx, PB_ACTIVE_DAY.dayIdx);
  } else {
    pbSetExField(bi, ei, field, sel.value);
  }
}

function pbOpenDay(weekIdx, dayIdx) {
  var r = pbOpenDayCore(weekIdx, dayIdx);
  Hooks.emit('pb:dayOpened', weekIdx, dayIdx);
  return r;
}
function pbOpenDayCore(weekIdx, dayIdx) {
  PB_ACTIVE_DAY = {weekIdx: weekIdx, dayIdx: dayIdx};
  var wk  = PB_STATE.weekData[weekIdx];
  var day = wk.days[dayIdx];
  var editor = document.getElementById('pb-session-editor');
  if (!editor) return;
  editor.style.display = 'block';

  // Build bucket-grouped category options from EXERCISE_DB
  var cats = [...new Set(EXERCISE_DB.map(function(e){ return e&&e.cat; }).filter(Boolean))].sort();

  // Group exercises by bucket for smart picker
  var bucketGroups = {
    primary_compound:   { label:'🏆 Primary compound', exs:[] },
    strength_accessory: { label:'💪 Strength / accessory', exs:[] },
    athletic_power:     { label:'⚡ Athletic / power', exs:[] },
    isolation_rehab:    { label:'🩺 Isolation / rehab', exs:[] },
    untagged:           { label:'📋 Other', exs:[] },
  };
  EXERCISE_DB.forEach(function(e) {
    if (!e || !e.name) return;
    var b = e.bucket || 'untagged';
    if (!bucketGroups[b]) b = 'untagged';
    bucketGroups[b].exs.push(e);
  });

  // Build bucket-aware optgroup select for exercise name picker
  function buildBucketExSelect(bi, ei, selectedName, selectedCat) {
    var opts = '<option value="">— Exercise —</option>';
    // If a category is already selected, show filtered list first
    if (selectedCat) {
      opts += '<optgroup label="— ' + selectedCat + ' —">';
      EXERCISE_DB.filter(function(e){ return e && e.cat === selectedCat; })
        .sort(function(a,b){ return a.name.localeCompare(b.name); })
        .forEach(function(e){ opts += '<option value="'+e.name+'"'+(e.name===selectedName?' selected':'')+'>'+e.name+'</option>'; });
      opts += '</optgroup>';
    }
    // Then show by bucket
    ['primary_compound','strength_accessory','athletic_power','isolation_rehab','untagged'].forEach(function(bk) {
      var grp = bucketGroups[bk];
      var filtered = selectedCat ? grp.exs.filter(function(e){ return e.cat !== selectedCat; }) : grp.exs;
      if (!filtered.length) return;
      opts += '<optgroup label="'+grp.label+'">';
      filtered.sort(function(a,b){ return a.name.localeCompare(b.name); })
        .forEach(function(e){ opts += '<option value="'+e.name+'"'+(e.name===selectedName?' selected':'')+'>'+e.name+(e.muscle_head?' ('+e.muscle_head+')':'')+'</option>'; });
      opts += '</optgroup>';
    });
    return '<select onchange="pbSetExField('+bi+','+ei+',\'name\',this.value)" style="background:var(--bg3);border:1px solid var(--border);border-radius:4px;padding:4px 5px;color:var(--text);font-size:10px;font-family:\'DM Mono\',monospace;">'+opts+'</select>';
  }

  var catOpts = '<option value="">— Category —</option>' + cats.map(function(c){ return '<option value="'+c+'">'+c+'</option>'; }).join('');

  var _pairLbl = pbPairLabels(day);
  // Group blocks by session
  var sessions = day.sessions || [{ label:'Session 1', blockIndices: day.blocks.map(function(_,i){return i;}) }];
  // If no sessions structure yet, show all blocks flat
  var blocksHtml = day.blocks.map(function(block, bi) {
    // Session header divider — handle first, before touching exercises
    if (block.blockType === 'session-header') {
      return '<div style="display:flex;align-items:center;gap:8px;margin:16px 0 8px;">'
        +'<div style="flex:1;height:1px;background:rgba(255,255,255,0.1);"></div>'
        +'<div style="font-size:10px;font-weight:700;color:var(--green);text-transform:uppercase;letter-spacing:1px;">'+block.label+'</div>'
        +'<div style="flex:1;height:1px;background:rgba(255,255,255,0.1);"></div>'
        +'<button onclick="pbRemoveBlock('+bi+')" style="background:none;border:none;color:var(--text3);font-size:10px;cursor:pointer;">✕</button>'
        +'</div>';
    }

    var isSpeedBlock = block.blockType === 'speed';
    var exRows = (block.exercises || []).map(function(ex, ei) {
      if (isSpeedBlock) {
        var speedCats = ['Acceleration','Max Velocity Running','COD/Agility','Deceleration','Curvilinear','LB Plyos','UB Plyos','ESD','Performance Prep'];
        var sCatOpts = '<option value="">— Category —</option>'+speedCats.map(function(c){ return '<option value="'+c+'"'+(ex.cat===c?' selected':'')+'>'+c+'</option>'; }).join('');
        var sExOpts = '<option value="">— Exercise —</option>';
        if (ex.cat) {
          EXERCISE_DB.filter(function(e){ return e&&e.cat===ex.cat; })
            .sort(function(a,b){ return a.name.localeCompare(b.name); })
            .forEach(function(e){ sExOpts += '<option value="'+e.name+'"'+(e.name===ex.name?' selected':'')+'>'+e.name+'</option>'; });
        }
        // Pair selector for speed rows
        var sPairLetters = ['','A','B','C','D','E','F','G','H'];
        var sPairOpts = sPairLetters.map(function(l){ return '<option value="'+l+'"'+(ex.pair===l?' selected':'')+'>'+(l?(l===ex.pair?(_pairLbl[bi+'-'+ei]||l):l):'—')+'</option>'; }).join('');
        var sPairColors = {A:'#AFA9EC',B:'#5DCAA5',C:'#EF9F27',D:'#ED93B1',E:'#85B7EB',F:'#F0997B',G:'#f59e0b',H:'#a78bfa'};
        var sPairColor = ex.pair ? (sPairColors[ex.pair]||'#6BA3F8') : 'var(--text3)';
        var sPairBg    = ex.pair ? 'rgba(79,142,247,0.12)' : 'transparent';
        return '<div style="display:grid;grid-template-columns:40px minmax(170px,1.5fr) 45px 45px 65px 50px 50px 1fr auto;gap:4px;align-items:center;margin-bottom:5px;">'
          +'<select onchange="pbSetExField('+bi+','+ei+',\'pair\',this.value)" title="Pairing" style="background:'+sPairBg+';border:1px solid rgba(255,255,255,0.1);border-radius:4px;padding:2px 2px;color:'+sPairColor+';font-size:10px;font-weight:700;font-family:\'DM Mono\',monospace;text-align:center;">'+sPairOpts+'</select>'
          + pbExSearch(bi, ei, ex)
          + pbFieldSelect(bi,ei,'sets',ex.sets||'','Sets')
          + pbFieldSelect(bi,ei,'reps',ex.reps||'','Reps')
          + pbFieldSelect(bi,ei,'distance',ex.distance||'','Dist')
          + pbFieldSelect(bi,ei,'pct',ex.pct||'','%')
          + pbFieldSelect(bi,ei,'rest',ex.rest||'','Rest')
          +'<input value="'+(ex.notes||'')+'" placeholder="Notes / times" onchange="pbSetExField('+bi+','+ei+',\'notes\',this.value)" style="background:var(--bg3);border:1px solid var(--border);border-radius:4px;padding:4px 5px;color:var(--text);font-size:10px;font-family:\'DM Mono\',monospace;">'
          +'<div style="display:flex;gap:2px;flex-shrink:0;">'
          +'<button onclick="pbGenerateExerciseNote('+bi+','+ei+')" title="Generate a coaching note with AI" style="background:none;border:none;color:var(--yellow);cursor:pointer;font-size:12px;padding:1px 3px;">✨</button>'
          +'<button onclick="pbOpenSyncModal('+bi+','+ei+')" title="Sync this exercise to other weeks" style="background:none;border:none;color:#60a5fa;cursor:pointer;font-size:12px;padding:1px 3px;">🔁</button>'
          +(ei > 0 ? '<button onclick="pbMoveEx('+bi+','+ei+',-1)" title="Move up" style="background:none;border:none;color:var(--text3);cursor:pointer;font-size:11px;padding:1px 3px;">↑</button>' : '<span style="width:20px;"></span>')
          +(ei < (block.exercises||[]).length-1 ? '<button onclick="pbMoveEx('+bi+','+ei+',1)" title="Move down" style="background:none;border:none;color:var(--text3);cursor:pointer;font-size:11px;padding:1px 3px;">↓</button>' : '<span style="width:20px;"></span>')
          +'<button onclick="pbDupEx('+bi+','+ei+')" title="Duplicate row" style="background:none;border:none;color:var(--text3);cursor:pointer;font-size:11px;padding:1px 3px;">⧉</button>'
          +'<button onclick="pbRemoveEx('+bi+','+ei+')" style="background:none;border:none;color:var(--text3);cursor:pointer;font-size:13px;padding:1px 3px;">✕</button>'
          +'</div>'
          +'</div>'
          + (function(){ var pv = pbProgressionPreview(dayIdx, bi, ei); return pv ? '<div style="font-size:9px;color:var(--text3);margin:-3px 0 7px 44px;font-family:\'DM Mono\',monospace;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">'+escHtml(pv)+'</div>' : ''; })();
      }
      var exOpts = '<option value="">— Exercise —</option>';
      if (ex.cat) {
        EXERCISE_DB.filter(function(e){ return e&&e.cat===ex.cat; })
          .sort(function(a,b){ return a.name.localeCompare(b.name); })
          .forEach(function(e){ exOpts += '<option value="'+e.name+'"'+(e.name===ex.name?' selected':'')+'>'+e.name+'</option>'; });
      }
      var dbEx = ex.name ? EXERCISE_DB.find(function(e){ return e&&e.name===ex.name; }) : null;

      // Pairing letter selector
      var pairLetters = ['','A','B','C','D','E','F','G','H'];
      var pairOpts = pairLetters.map(function(l){
        return '<option value="'+l+'"'+(ex.pair===l?' selected':'')+'>'+( l ? (l===ex.pair ? (_pairLbl[bi+'-'+ei]||l) : l) : '—')+'</option>';
      }).join('');
      // Color per pair
      var pairColors = {A:'#AFA9EC',B:'#5DCAA5',C:'#EF9F27',D:'#ED93B1',E:'#85B7EB',F:'#F0997B',G:'#f59e0b',H:'#a78bfa'};
      var pairColor = ex.pair ? (pairColors[ex.pair]||'#6BA3F8') : 'var(--text3)';
      var pairBg    = ex.pair ? 'rgba(79,142,247,0.12)' : 'transparent';

      return '<div style="display:grid;grid-template-columns:40px minmax(170px,1.5fr) 50px 55px 65px 60px 50px 1fr auto;gap:4px;align-items:center;margin-bottom:5px;">'
        +'<select onchange="pbSetExField('+bi+','+ei+',\'pair\',this.value)" title="Pairing" style="background:'+pairBg+';border:1px solid rgba(255,255,255,0.1);border-radius:4px;padding:2px 2px;color:'+pairColor+';font-size:10px;font-weight:700;font-family:\'DM Mono\',monospace;text-align:center;">'+pairOpts+'</select>'
        + pbExSearch(bi, ei, ex)
        + pbFieldSelect(bi,ei,'sets',ex.sets||'','Sets')
        + pbFieldSelect(bi,ei,'reps',ex.reps||'','Reps')
        + '<div style="display:flex;flex-direction:column;gap:2px;min-width:0;">' + pbFieldSelect(bi,ei,'load',ex.load||'','Load') + pbLoadTypeSelect(bi,ei,ex) + '</div>'
        + pbFieldSelect(bi,ei,'tempo',ex.tempo||'','Tempo')
        + pbFieldSelect(bi,ei,'rest',ex.rest||'','Rest')
        +'<input value="'+(ex.notes||'')+'" placeholder="Notes" onchange="pbSetExField('+bi+','+ei+',\'notes\',this.value)" style="background:var(--bg3);border:1px solid var(--border);border-radius:4px;padding:4px 5px;color:var(--text);font-size:10px;font-family:\'DM Mono\',monospace;width:100%;">'
        +'<div style="display:flex;gap:2px;flex-shrink:0;">'
        +'<button onclick="pbGenerateExerciseNote('+bi+','+ei+')" title="Generate a coaching note with AI" style="background:none;border:none;color:var(--yellow);cursor:pointer;font-size:12px;padding:1px 3px;">✨</button>'
        +'<button onclick="pbOpenSyncModal('+bi+','+ei+')" title="Sync this exercise to other weeks" style="background:none;border:none;color:#60a5fa;cursor:pointer;font-size:12px;padding:1px 3px;">🔁</button>'
        +(ei > 0 ? '<button onclick="pbMoveEx('+bi+','+ei+',-1)" title="Move up" style="background:none;border:none;color:var(--text3);cursor:pointer;font-size:11px;padding:1px 3px;">↑</button>' : '<span style="width:20px;"></span>')
        +(ei < (block.exercises||[]).length-1 ? '<button onclick="pbMoveEx('+bi+','+ei+',1)" title="Move down" style="background:none;border:none;color:var(--text3);cursor:pointer;font-size:11px;padding:1px 3px;">↓</button>' : '<span style="width:20px;"></span>')
        +'<button onclick="pbDupEx('+bi+','+ei+')" title="Duplicate row" style="background:none;border:none;color:var(--text3);cursor:pointer;font-size:11px;padding:1px 3px;">⧉</button>'
        +'<button onclick="pbRemoveEx('+bi+','+ei+')" style="background:none;border:none;color:var(--text3);cursor:pointer;font-size:13px;padding:1px 3px;">✕</button>'
        +'</div>'
        +'</div>'
        + (function(){ var pv = pbProgressionPreview(dayIdx, bi, ei); return pv ? '<div style="font-size:9px;color:var(--text3);margin:-3px 0 7px 44px;font-family:\'DM Mono\',monospace;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">'+escHtml(pv)+'</div>' : ''; })()
        + pbLoadHint(ex);
    }).join('');

    // Session header divider — handled at top of map
    var isSpd = block.blockType === 'speed';
    var isMob = block.blockType === 'mobility';
    var isEsd = block.blockType === 'esd';
    var isPrep= block.blockType === 'prep';
    var bColor = isSpd ? '#f59e0b' : isMob ? '#5DCAA5' : isEsd ? '#85B7EB' : isPrep ? '#ED93B1' : '#818cf8';
    var bIcon  = isSpd ? '⚡' : isMob ? '🧘' : isEsd ? '❤️' : isPrep ? '🔥' : '🏋️';
    var blockDisplayLabel = block.label
      ? (bIcon + ' ' + block.label)
      : (bIcon + ' Block ' + String.fromCharCode(65+bi) + (isSpd ? ' · Speed' : ' · Lift'));
    var colHdr = isSpd
      ? '<div style="display:grid;grid-template-columns:40px minmax(170px,1.5fr) 45px 45px 65px 50px 50px 1fr 20px;gap:4px;margin-bottom:6px;">'
        +'<div style="font-size:8px;color:var(--text3);font-weight:600;text-align:center;">PAIR</div>'
        +'<div style="font-size:8px;color:var(--text3);font-weight:600;">EXERCISE</div>'
        +'<div style="font-size:8px;color:#f59e0b;font-weight:600;text-align:center;">SETS</div>'
        +'<div style="font-size:8px;color:#f59e0b;font-weight:600;text-align:center;">REPS</div>'
        +'<div style="font-size:8px;color:#f59e0b;font-weight:600;text-align:center;">DIST</div>'
        +'<div style="font-size:8px;color:#f59e0b;font-weight:600;text-align:center;">%</div>'
        +'<div style="font-size:8px;color:#f59e0b;font-weight:600;text-align:center;">REST</div>'
        +'<div style="font-size:8px;color:var(--text3);font-weight:600;">NOTES / TIMES</div>'
        +'<div></div></div>'
      : '<div style="display:grid;grid-template-columns:40px minmax(170px,1.5fr) 50px 55px 65px 60px 50px 1fr 20px;gap:4px;margin-bottom:6px;">'
        +'<div style="font-size:8px;color:var(--text3);font-weight:600;text-align:center;">PAIR</div>'
        +'<div style="font-size:8px;color:var(--text3);font-weight:600;">EXERCISE</div>'
        +'<div style="font-size:8px;color:'+bColor+';font-weight:600;text-align:center;">SETS</div>'
        +'<div style="font-size:8px;color:'+bColor+';font-weight:600;text-align:center;">REPS</div>'
        +'<div style="font-size:8px;color:'+bColor+';font-weight:600;text-align:center;">LOAD</div>'
        +'<div style="font-size:8px;color:'+bColor+';font-weight:600;text-align:center;">TEMPO</div>'
        +'<div style="font-size:8px;color:'+bColor+';font-weight:600;text-align:center;">REST</div>'
        +'<div style="font-size:8px;color:var(--text3);font-weight:600;">NOTES</div>'
        +'<div></div></div>';
    return '<div style="background:var(--bg3);border-radius:8px;padding:10px;margin-bottom:10px;border-left:3px solid '+bColor+';">'
      +'<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;flex-wrap:wrap;gap:4px;">'
      +'<div style="font-size:11px;font-weight:700;color:'+bColor+';">'+blockDisplayLabel+'</div>'
      +'<div style="display:flex;gap:4px;flex-wrap:wrap;">'
      +(bi > 0 ? '<button onclick="pbMoveBlock('+bi+',-1)" title="Move block up" style="font-size:10px;color:var(--text3);background:rgba(255,255,255,0.04);border:1px solid var(--border);border-radius:4px;padding:2px 6px;cursor:pointer;">↑</button>' : '')
      +(bi < day.blocks.length-1 ? '<button onclick="pbMoveBlock('+bi+',1)" title="Move block down" style="font-size:10px;color:var(--text3);background:rgba(255,255,255,0.04);border:1px solid var(--border);border-radius:4px;padding:2px 6px;cursor:pointer;">↓</button>' : '')
      +'<button onclick="pbAddEx('+bi+')" style="font-size:9px;color:'+bColor+';background:transparent;border:1px dashed '+bColor+'55;border-radius:4px;padding:2px 8px;cursor:pointer;">＋ Row</button>'
      +'<button onclick="pbAutoPair('+bi+')" title="Pair this block\'s exercises in twos (A1/A2, B1/B2…)" style="font-size:9px;color:#C4B5FD;background:rgba(196,181,253,0.08);border:1px solid rgba(196,181,253,0.3);border-radius:4px;padding:2px 8px;cursor:pointer;">A1/A2 Pair</button>'
      +'<button onclick="pbDupBlock('+bi+')" title="Duplicate block" style="font-size:9px;color:var(--text2);background:rgba(255,255,255,0.04);border:1px solid var(--border);border-radius:4px;padding:2px 8px;cursor:pointer;">⧉ Dup</button>'
      +'<button onclick="pbCopyBlockToDay('+bi+')" title="Copy block to another day" style="font-size:9px;color:var(--text2);background:rgba(255,255,255,0.04);border:1px solid var(--border);border-radius:4px;padding:2px 8px;cursor:pointer;">→ Copy to day</button>'
      +'<button onclick="pbRemoveBlock('+bi+')" style="background:none;border:none;color:var(--text3);font-size:10px;cursor:pointer;">Remove</button>'
      +'</div></div>'
      + colHdr
      + exRows
      +'<button onclick="pbAddEx('+bi+')" style="width:100%;padding:5px;background:rgba(59,130,246,0.08);border:1px dashed rgba(59,130,246,0.3);border-radius:4px;color:var(--blue);font-size:10px;cursor:pointer;margin-top:4px;">＋ Add Exercise</button>'
      +'</div>';+'</div>';
  }).join('');

  // ── Session coverage summary ──────────────────────────────────────────────
  var allSessionExNames = day.blocks.reduce(function(arr, b) {
    return arr.concat((b.exercises||[]).map(function(e){ return e.name; }).filter(Boolean));
  }, []);
  var coverageSummary = '';
  if (allSessionExNames.length > 0) {
    var musclesCovered = {}, bucketsCovered = {}, missingPrimary = true;
    allSessionExNames.forEach(function(name) {
      var dbEx = EXERCISE_DB.find(function(e){ return e && e.name === name; });
      if (!dbEx) return;
      if (dbEx.muscle_group) musclesCovered[dbEx.muscle_group] = true;
      if (dbEx.bucket) {
        bucketsCovered[dbEx.bucket] = (bucketsCovered[dbEx.bucket]||0) + 1;
        if (dbEx.bucket === 'primary_compound') missingPrimary = false;
      }
    });
    var muscleList = Object.keys(musclesCovered);
    var bColors = { primary_compound:'#AFA9EC', strength_accessory:'#5DCAA5', athletic_power:'#EF9F27', isolation_rehab:'#ED93B1' };
    var bucketBadges = Object.entries(bucketsCovered).map(function(entry) {
      return '<span style="font-size:9px;background:rgba(255,255,255,0.06);color:'+(bColors[entry[0]]||'var(--text3)')+';padding:1px 6px;border-radius:4px;">'+entry[0].replace(/_/g,' ')+' ×'+entry[1]+'</span>';
    }).join('');
    coverageSummary = '<div style="margin-top:10px;padding:8px 10px;background:rgba(255,255,255,0.02);border-radius:6px;border:1px solid rgba(255,255,255,0.06);">'
      + '<div style="font-size:9px;font-weight:700;color:var(--text3);text-transform:uppercase;letter-spacing:.5px;margin-bottom:5px;">Session coverage</div>'
      + (bucketBadges ? '<div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:4px;">'+bucketBadges+'</div>' : '')
      + (muscleList.length ? '<div style="font-size:10px;color:var(--text3);">Muscles: '+muscleList.join(' · ')+'</div>' : '')
      + (missingPrimary ? '<div style="font-size:10px;color:var(--yellow);margin-top:3px;">⚠ No primary compound lift</div>' : '')
      + '</div>';
  }

  // ── Time under tension + session duration estimate (coach-only) ──
  var timeSummary = pbRenderSessionTimeHTML(pbCalcSessionTime(day));

  editor.innerHTML = pbExDatalistHTML() + '<div style="padding:14px;">'
    +'<div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:12px;flex-wrap:wrap;gap:8px;">'
    +'<div style="flex:1;min-width:200px;">'
    +'<input id="pb-day-label-input" value="'+day.label+'" onchange="pbUpdateDayLabel(this.value)" placeholder="e.g. Acceleration + UB Lift" style="font-size:14px;font-weight:700;color:#fff;background:transparent;border:none;border-bottom:1px solid rgba(255,255,255,0.2);padding:2px 0;width:100%;outline:none;margin-bottom:4px;">'
    +'<div style="font-size:10px;color:var(--text3);">Week '+(weekIdx+1)+' · '+day.day+' · Sets ×'+wk.progMod.sets.toFixed(1)+' · Reps ×'+wk.progMod.reps.toFixed(1)+' · Load ×'+wk.progMod.load.toFixed(2)+'</div></div>'
    +'<div style="display:flex;gap:5px;flex-wrap:wrap;">'
    +'<button onclick="pbAddSession()" style="padding:5px 10px;background:rgba(34,197,94,0.15);border:1px solid rgba(34,197,94,0.4);border-radius:6px;color:var(--green);font-size:10px;font-weight:600;cursor:pointer;" title="Add a separate AM/PM session">＋ Session</button>'
    +'<button onclick="pbAddBlock(\'lift\')" style="padding:5px 10px;background:rgba(99,102,241,0.15);border:1px solid rgba(99,102,241,0.4);border-radius:6px;color:#818cf8;font-size:10px;font-weight:600;cursor:pointer;">🏋️ Lift Block</button>'
    +'<button onclick="pbAddBlock(\'speed\')" style="padding:5px 10px;background:rgba(245,158,11,0.15);border:1px solid rgba(245,158,11,0.4);border-radius:6px;color:#f59e0b;font-size:10px;font-weight:600;cursor:pointer;">⚡ Speed Block</button>'
    +'<button onclick="pbAIDesign()" style="padding:5px 10px;background:rgba(79,142,247,0.15);border:1px solid rgba(79,142,247,0.4);border-radius:6px;color:#6BA3F8;font-size:10px;font-weight:600;cursor:pointer;">✨ AI Design</button>'
    +'<button onclick="pbApplyDayToAllWeeks()" style="padding:5px 10px;background:rgba(167,139,250,0.15);border:1px solid rgba(167,139,250,0.4);border-radius:6px;color:#a78bfa;font-size:10px;font-weight:600;cursor:pointer;" title="Copy this day to the same day in every other week, with the progression applied">↕ This day → all weeks</button>'
    +'<button onclick="pbCopyDayToWeek()" style="padding:5px 10px;background:rgba(29,158,117,0.15);border:1px solid rgba(29,158,117,0.4);border-radius:6px;color:#5DCAA5;font-size:10px;font-weight:600;cursor:pointer;" title="Copy this day to another week">📋 Copy to week</button>'
    +'<button onclick="pbClearDay()" style="padding:5px 10px;background:rgba(239,68,68,0.1);border:1px solid rgba(239,68,68,0.25);border-radius:6px;color:var(--red);font-size:10px;cursor:pointer;" title="Clear all blocks from this day">🗑 Clear</button>'
    +'<button onclick="pbCloseEditor()" style="padding:5px 8px;background:rgba(255,255,255,0.06);border:1px solid var(--border);border-radius:6px;color:var(--text3);font-size:10px;cursor:pointer;">✕</button>'
    +'</div></div>'
    + (typeof pbDayChecksHTML === 'function' ? pbDayChecksHTML(weekIdx, dayIdx) : '')
    + timeSummary
    + (day.blocks.length ? '' : '<div style="padding:18px;border:1px dashed var(--border2);border-radius:8px;text-align:center;color:var(--text3);font-size:12px;margin-bottom:10px;">Empty day — add a <b style="color:#f59e0b;">⚡ Speed Block</b> (speed first) or a <b style="color:#818cf8;">🏋️ Lift Block</b>, then search exercises by name.</div>')
    + blocksHtml
    + coverageSummary
    +'</div>';
  var _openKey = weekIdx + '-' + dayIdx;
  if (PB_LAST_OPEN_KEY !== _openKey) {
    PB_LAST_OPEN_KEY = _openKey;
    var _r = editor.getBoundingClientRect();
    if (_r.top > window.innerHeight * 0.6 || _r.top < 0) editor.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  if (PB_FOCUS) {
    var _f = editor.querySelector('[data-pb-ex="' + PB_FOCUS + '"]');
    PB_FOCUS = null;
    if (_f) _f.focus();
  }
  pbRenderDayGrid(true);
}

// Calculate time-under-tension per set and total session duration — coach-only metric
// Never surfaced on the athlete-facing program.html page
// Returns raw numbers (used both for this day's display AND for weekly
// volume/intensity/density aggregation) — see pbRenderSessionTimeHTML for
// the display string built from this.
function pbCalcSessionTime(day) {
  var totalTUT = 0;        // seconds, sum of all working-set tension time
  var totalRestSec = 0;    // seconds, sum of all rest periods
  var totalSets = 0;
  var setsByType = {};     // blockType -> total sets, e.g. {lift: 24, speed: 20}
  var loadSamples = [];    // numeric load% values, lift-type exercises only — feeds intensity
  var blockBreakdown = [];

  function parseTempo(tempo) {
    if (!tempo) return null;
    var clean = String(tempo).replace(/-/g, '');
    if (clean.length < 3) return null;
    var phases = clean.split('').map(function(c) {
      if (c.toUpperCase() === 'X') return 0.3;
      var n = parseInt(c);
      return isNaN(n) ? 0 : n;
    });
    return phases.reduce(function(a,b){ return a+b; }, 0);
  }

  function parseRest(rest) {
    if (!rest) return 0;
    var s = String(rest).trim();
    if (s.includes(':')) {
      var parts = s.split(':');
      return (parseInt(parts[0])||0)*60 + (parseInt(parts[1])||0);
    }
    var n = parseInt(s);
    return isNaN(n) ? 0 : (s.toLowerCase().includes('s') || n < 20 ? n : n);
  }

  function parseReps(reps) {
    if (!reps) return 1;
    var m = String(reps).match(/(\d+)/);
    return m ? parseInt(m[1]) : 1;
  }

  function parseSets(sets) {
    var n = parseInt(sets);
    return isNaN(n) ? 1 : n;
  }

  (day.blocks||[]).forEach(function(block) {
    if (block.blockType === 'session-header') return;
    var blockTUT = 0, blockRest = 0, blockSets = 0;
    var type = block.blockType || 'lift'; // unlabeled blocks default to lift/strength

    (block.exercises||[]).filter(function(e){ return e.name; }).forEach(function(ex) {
      var sets = parseSets(ex.sets);
      var reps = parseReps(ex.reps);
      var tempoSec = parseTempo(ex.tempo);
      var restSec = parseRest(ex.rest);

      blockSets += sets;

      if (tempoSec) {
        blockTUT += tempoSec * reps * sets;
      } else if (block.blockType === 'speed' || block.blockType === 'esd') {
        var distMatch = (ex.distance||'').match(/(\d+)/);
        var distYds = distMatch ? parseInt(distMatch[1]) : 0;
        var estSec = distYds ? Math.max(1, distYds * 0.15) : 3;
        blockTUT += estSec * reps * sets;
      }

      blockRest += restSec * sets;

      // Intensity input — numeric %1RM from lift-type blocks only (a "10yd"
      // distance or "BW" bodyweight load isn't a %1RM figure to average in)
      if (type === 'lift' && ex.load) {
        var loadMatch = String(ex.load).match(/(\d+(?:\.\d+)?)\s*%/);
        if (loadMatch) loadSamples.push(parseFloat(loadMatch[1]));
      }
    });

    totalTUT += blockTUT;
    totalRestSec += blockRest;
    totalSets += blockSets;
    setsByType[type] = (setsByType[type]||0) + blockSets;

    if (blockSets > 0) {
      blockBreakdown.push({
        label: block.label || block.blockType,
        tut: blockTUT,
        rest: blockRest,
        sets: blockSets,
      });
    }
  });

  return {
    totalTUT: totalTUT,
    totalRestSec: totalRestSec,
    totalSets: totalSets,
    setsByType: setsByType,
    loadSamples: loadSamples,
    blockBreakdown: blockBreakdown,
  };
}

var PB_BLOCK_TYPE_LABELS = { lift:'🏋️ Strength', speed:'⚡ Speed', mobility:'🧘 Mobility', esd:'❤️ ESD', prep:'🔥 Prep' };

function pbRenderSessionTimeHTML(data) {
  if (!data.totalSets) return '';

  var totalSeconds = data.totalTUT + data.totalRestSec;
  var totalMin = Math.round(totalSeconds / 60);
  var tutMin = (data.totalTUT / 60).toFixed(1);

  function fmtTime(sec) {
    var m = Math.floor(sec/60), s = Math.round(sec%60);
    return m > 0 ? m+'m '+s+'s' : s+'s';
  }

  var breakdownHtml = data.blockBreakdown.map(function(b) {
    return '<span style="display:inline-block;margin-right:14px;">'
      + '<span style="color:var(--text3);">'+b.label+':</span> '
      + '<span style="color:#FCD34D;">'+fmtTime(b.tut)+' TUT</span>'
      + '</span>';
  }).join('');

  // Sets by type — the specific breakdown requested: strength vs speed sets
  // shown separately instead of only a combined daily total.
  var typeHtml = Object.keys(data.setsByType)
    .sort(function(a,b){ return data.setsByType[b]-data.setsByType[a]; })
    .map(function(t) {
      return '<span style="display:inline-block;margin-right:12px;"><b style="color:var(--blue-light);">'+data.setsByType[t]+'</b> <span style="color:var(--text3);">'+(PB_BLOCK_TYPE_LABELS[t]||t)+'</span></span>';
    }).join('');

  return '<div style="background:rgba(255,255,255,0.02);border:1px solid var(--border);border-radius:8px;padding:10px 14px;margin-bottom:12px;display:flex;align-items:center;gap:16px;flex-wrap:wrap;">'
    + '<div style="display:flex;align-items:center;gap:6px;">'
    + '<span style="font-size:9px;color:var(--text3);text-transform:uppercase;letter-spacing:.5px;">⏱ Coach view only</span>'
    + '</div>'
    + '<div style="font-size:12px;color:var(--text2);"><b style="color:#fff;">'+totalMin+' min</b> est. total</div>'
    + '<div style="font-size:12px;color:var(--text2);"><b style="color:#FCD34D;">'+tutMin+' min</b> time under tension</div>'
    + '<div style="font-size:12px;color:var(--text2);"><b style="color:var(--blue-light);">'+data.totalSets+'</b> total sets</div>'
    + '<div style="font-size:11px;width:100%;">'+typeHtml+'</div>'
    + (breakdownHtml ? '<div style="font-size:11px;width:100%;margin-top:2px;">'+breakdownHtml+'</div>' : '')
    + '</div>';
}

function pbSetExCat(bi, ei, cat) {
  if (!PB_ACTIVE_DAY) return;
  var day = PB_STATE.weekData[PB_ACTIVE_DAY.weekIdx].days[PB_ACTIVE_DAY.dayIdx];
  day.blocks[bi].exercises[ei].cat = cat;
  day.blocks[bi].exercises[ei].name = '';
  pbOpenDay(PB_ACTIVE_DAY.weekIdx, PB_ACTIVE_DAY.dayIdx);
}
function pbSetExField(bi, ei, field, val) {
  if (!PB_ACTIVE_DAY) return;
  var day = PB_STATE.weekData[PB_ACTIVE_DAY.weekIdx].days[PB_ACTIVE_DAY.dayIdx];
  // Only parse pure integers — preserve text like "8 each", "10 each leg", "30s"
  if ((field === 'sets' || field === 'reps') && /^\d+$/.test(String(val).trim())) {
    val = String(parseInt(val));
  }
  var ex = day.blocks[bi].exercises[ei];
  var nameChanged = field === 'name' && ex.name !== val && val;
  ex[field] = val;
  // Refresh both: the weekly overview cards (exercise counts) AND the actual
  // visible day editor — pbRenderDayGrid() alone only does the former, which
  // meant field edits weren't reliably reflected in what you're looking at
  // (native browser behavior on the edited input often masked this, but
  // anything computed/derived from the change stayed stale).
  pbRenderDayGrid();
  if (!nameChanged) pbOpenDay(PB_ACTIVE_DAY.weekIdx, PB_ACTIVE_DAY.dayIdx);
  // Swapping the exercise leaves the OLD exercise's notes sitting there —
  // they almost never apply to the new one, so clear them and generate a
  // fresh, relevant coaching cue automatically. pbGenerateExerciseNote does
  // its own pbOpenDay refresh, so skip the redundant one above for this case.
  if (nameChanged) {
    ex.notes = '';
    pbGenerateExerciseNote(bi, ei);
  }
}

// ── AI-generated coaching note for a single exercise ─────────────────────────
// Triggered automatically when an exercise is swapped (see pbSetExField above),
// and also available on-demand via the ✨ button next to every notes field.
// ── Sync one exercise's current values to the matching slot in other weeks ──
// Position-matched by day-of-week + block index + exercise index, same
// convention "Apply to All Weeks" uses. This is the surgical version for a
// single ad-hoc edit rather than a full week rebuild — overwrites whatever
// is currently in the target weeks for that slot.
var PB_SYNC_FIELD_LABELS = {
  name:'Exercise', sets:'Sets', reps:'Reps', distance:'Distance', pct:'%',
  load:'Load', tempo:'Tempo', rest:'Rest', notes:'Notes / Cue',
};

function pbOpenSyncModal(bi, ei) {
  if (!PB_ACTIVE_DAY) {
    console.warn('[pbOpenSyncModal] PB_ACTIVE_DAY not set — bi:', bi, 'ei:', ei);
    if (typeof showStatus === 'function') showStatus('⚠️ No active day selected — could not open sync');
    return;
  }
  var wk  = PB_STATE.weekData[PB_ACTIVE_DAY.weekIdx];
  var day = wk && wk.days[PB_ACTIVE_DAY.dayIdx];
  var ex  = day && day.blocks[bi] && day.blocks[bi].exercises[ei];
  if (!ex || !ex.name) {
    console.warn('[pbOpenSyncModal] exercise not found — PB_ACTIVE_DAY:', JSON.stringify(PB_ACTIVE_DAY), 'bi:', bi, 'ei:', ei, 'day:', day);
    if (typeof showStatus === 'function') showStatus('⚠️ Could not find that exercise (bi=' + bi + ', ei=' + ei + ') — try refreshing the grid');
    return;
  }

  var otherWeeks = PB_STATE.weekData.map(function(w,i){ return i; }).filter(function(i){ return i !== PB_ACTIVE_DAY.weekIdx; });
  if (!otherWeeks.length) { alert('This program only has one week.'); return; }

  // Only offer fields this exercise actually has, in a sensible order
  var fieldOrder = ['name','sets','reps','distance','pct','load','tempo','rest','notes'];
  var fields = fieldOrder.filter(function(f){ return ex[f] !== undefined; });
  // Fields that can progress by an amount per week instead of just being
  // copied flat. sets/reps/distance/pct/load all have simple leading-number
  // formats ("3", "8", "10yd", "75%") safe to parse and reconstruct. rest
  // gets its own handling since it's a time format (":30", "1:00"). tempo
  // ("3-1-1-0") is a multi-segment notation with no unambiguous single
  // "increase" — left flat-copy only.
  var progressable = ['sets','reps','pct','distance','load'];
  var progressableTime = ['rest'];

  var modal = document.createElement('div');
  modal.id = 'pb-sync-modal';
  modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.85);z-index:9999;display:flex;align-items:center;justify-content:center;padding:20px;';
  modal.innerHTML = '<div style="background:#1a1f2e;border:1px solid rgba(255,255,255,0.1);border-radius:12px;padding:22px;width:440px;max-width:95vw;max-height:85vh;overflow-y:auto;">'
    + '<div style="font-size:15px;font-weight:700;color:#fff;margin-bottom:4px;">🔁 Sync "'+ex.name+'" to other weeks</div>'
    + '<div style="font-size:11px;color:var(--text3);margin-bottom:16px;">Overwrites the matching exercise slot (same day, same position) in whichever weeks you pick.</div>'
    + '<div style="margin-bottom:14px;">'
    + '<label style="font-size:10px;color:var(--text3);text-transform:uppercase;letter-spacing:.5px;display:block;margin-bottom:6px;">Fields to copy</label>'
    + fields.map(function(f) {
        var isProg = progressable.indexOf(f) >= 0;
        var isTime = progressableTime.indexOf(f) >= 0;
        return '<div style="display:flex;align-items:center;justify-content:space-between;padding:5px 0;gap:10px;">'
          + '<label style="display:flex;align-items:center;gap:8px;font-size:12px;color:#fff;cursor:pointer;flex:1;">'
          + '<input type="checkbox" class="pb-sync-field" value="'+f+'" checked> '+(PB_SYNC_FIELD_LABELS[f]||f)+' <span style="color:var(--text3);font-size:10px;">('+ex[f]+')</span></label>'
          + (isProg ? '<span style="display:flex;align-items:center;gap:4px;font-size:10px;color:var(--text3);white-space:nowrap;">'
              + '<input type="number" class="pb-sync-delta" data-field="'+f+'" value="0" step="any" style="width:48px;background:var(--bg3);border:1px solid var(--border);border-radius:4px;padding:3px 5px;color:var(--text);font-size:11px;text-align:center;"> /wk</span>' : '')
          + (f === 'load' ? '<select class="pb-sync-loadmode" title="Weekly load increase (no 1RM needed)" style="background:var(--bg3);border:1px solid var(--border);border-radius:4px;padding:3px 4px;color:var(--text);font-size:10px;margin-left:4px;">'
              + '<option value="">Ramp…</option><option value="lb5">+5 lb/wk</option><option value="lb10">+10 lb/wk</option>'
              + '<option value="pct3">+3%/wk</option><option value="pct4">+4%/wk</option><option value="pct5">+5%/wk</option></select>' : '')
          + (isTime ? '<span style="display:flex;align-items:center;gap:4px;font-size:10px;color:var(--text3);white-space:nowrap;">'
              + '<input type="number" class="pb-sync-delta-time" data-field="'+f+'" value="0" step="1" style="width:48px;background:var(--bg3);border:1px solid var(--border);border-radius:4px;padding:3px 5px;color:var(--text);font-size:11px;text-align:center;"> sec/wk</span>' : '')
          + '</div>';
      }).join('')
    + '</div>'
    + ((progressable.some(function(f){return fields.indexOf(f)>=0;}) || progressableTime.some(function(f){return fields.indexOf(f)>=0;})) ? '<div style="font-size:9px;color:var(--text3);margin:-6px 0 14px 0;line-height:1.5;">A "/wk" value scales with distance from Week '+(PB_ACTIVE_DAY.weekIdx+1)+' — e.g. +1 on Sets going to Week '+(PB_ACTIVE_DAY.weekIdx+3)+' adds +2. Rest uses seconds. Use negative to decrease. Leave 0 to copy as-is. Load “Ramp” works off a weight in lbs (no 1RM needed): +5/+10 lb or +3–5% each week, rounded to the nearest 5; deload weeks keep the starting weight.</div>' : '')
    + '<div style="margin-bottom:16px;">'
    + '<label style="font-size:10px;color:var(--text3);text-transform:uppercase;letter-spacing:.5px;display:block;margin-bottom:6px;">Apply to weeks</label>'
    + '<div style="display:flex;gap:6px;margin-bottom:8px;">'
    + '<button onclick="document.querySelectorAll(\'.pb-sync-week\').forEach(function(c){c.checked=true;})" style="font-size:10px;padding:4px 8px;background:rgba(255,255,255,0.06);border:1px solid var(--border);border-radius:5px;color:var(--text3);cursor:pointer;">All</button>'
    + '<button onclick="document.querySelectorAll(\'.pb-sync-week\').forEach(function(c){c.checked=false;})" style="font-size:10px;padding:4px 8px;background:rgba(255,255,255,0.06);border:1px solid var(--border);border-radius:5px;color:var(--text3);cursor:pointer;">None</button>'
    + '</div>'
    + otherWeeks.map(function(wi) {
        return '<label style="display:flex;align-items:center;gap:8px;padding:5px 0;font-size:12px;color:#fff;cursor:pointer;">'
          + '<input type="checkbox" class="pb-sync-week" value="'+wi+'" checked> Week '+(wi+1)+'</label>';
      }).join('')
    + '</div>'
    + '<div style="display:flex;gap:8px;justify-content:flex-end;">'
    + '<button onclick="document.getElementById(\'pb-sync-modal\').remove()" style="padding:8px 14px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);border-radius:6px;color:#94a3b8;font-size:12px;cursor:pointer;">Cancel</button>'
    + '<button onclick="pbConfirmSync('+bi+','+ei+')" style="padding:8px 18px;background:#22c55e;border:none;border-radius:6px;color:#000;font-size:12px;font-weight:700;cursor:pointer;">Apply</button>'
    + '</div></div>';
  document.body.appendChild(modal);
  modal.addEventListener('click', function(e){ if (e.target===modal) modal.remove(); });
}

// Parses a leading number off a field value (e.g. "75%"->75+"%", "10yd"->10+"yd",
// "3"->3+""), applies a delta scaled by how many weeks away the target is from
// the source week, and reconstructs the value with its original suffix intact.
// Returns the value unchanged if it doesn't start with a parseable number.
// Rest gets its own handling since it's a time format (":30", "1:00", "90")
// rather than a simple leading-number-plus-suffix value.
function pbParseRestSeconds(s) {
  s = String(s == null ? '' : s).trim();
  var m = s.match(/^(\d+):(\d{2})$/);   // "1:30" -> 90s
  if (m) return parseInt(m[1])*60 + parseInt(m[2]);
  m = s.match(/^:(\d+)$/);              // ":30" -> 30s
  if (m) return parseInt(m[1]);
  m = s.match(/^(\d+)$/);               // "30" bare -> 30s
  if (m) return parseInt(m[1]);
  return null;
}
function pbFormatRestSeconds(total) {
  total = Math.max(0, Math.round(total));
  if (total < 60) return ':' + (total < 10 ? '0'+total : total);
  var mins = Math.floor(total/60), secs = total%60;
  return mins + ':' + (secs < 10 ? '0'+secs : secs);
}
function pbAdjustRestValue(baseVal, deltaSecPerWeek, weekDistance) {
  if (!deltaSecPerWeek || !weekDistance) return baseVal;
  var totalSec = pbParseRestSeconds(baseVal);
  if (totalSec === null) return baseVal;
  return pbFormatRestSeconds(totalSec + deltaSecPerWeek*weekDistance);
}

function pbAdjustFieldValue(baseVal, deltaPerWeek, weekDistance) {
  if (!deltaPerWeek || !weekDistance) return baseVal;
  var s = String(baseVal == null ? '' : baseVal);
  var m = s.match(/^(-?\d+(?:\.\d+)?)(.*)$/);
  if (!m) return baseVal;
  var num = parseFloat(m[1]);
  var suffix = m[2] || '';
  var newNum = num + (deltaPerWeek * weekDistance);
  if (newNum < 0) newNum = 0;
  newNum = (Number.isInteger(num) && Number.isInteger(deltaPerWeek)) ? Math.round(newNum) : parseFloat(newNum.toFixed(1));
  return newNum + suffix;
}

// Weekly load ramp for a fixed weight (no 1RM): +5/+10 lb or +3/4/5% per week,
// percent compounds week to week and every result is MROUNDed to 5 lbs.
function pbRampLoad(baseVal, mode, steps) {
  var s = String(baseVal == null ? '' : baseVal).trim();
  if (!s || /%/.test(s) || /^bw/i.test(s)) return null;
  var m = s.match(/^(\d+(?:\.\d+)?)(.*)$/);
  if (!m) return null;
  var w = parseFloat(m[1]), suffix = m[2] || '';
  if (!steps) return s;
  var dir = steps > 0 ? 1 : -1;
  for (var i = 0; i < Math.abs(steps); i++) {
    if (mode === 'lb5')  w += 5 * dir;
    else if (mode === 'lb10') w += 10 * dir;
    else { var p = { pct3: 0.03, pct4: 0.04, pct5: 0.05 }[mode] || 0; w = dir > 0 ? w * (1 + p) : w / (1 + p); }
    w = Math.max(0, Math.round(w / 5) * 5);
  }
  return w + suffix;
}

function pbConfirmSync(bi, ei) {
  var wk  = PB_STATE.weekData[PB_ACTIVE_DAY.weekIdx];
  var day = wk && wk.days[PB_ACTIVE_DAY.dayIdx];
  var ex  = day && day.blocks[bi] && day.blocks[bi].exercises[ei];
  var modal = document.getElementById('pb-sync-modal');
  if (!ex) {
    console.warn('[pbConfirmSync] source exercise not found — PB_ACTIVE_DAY:', JSON.stringify(PB_ACTIVE_DAY), 'bi:', bi, 'ei:', ei);
    if (typeof showStatus === 'function') showStatus('⚠️ Sync failed — could not find the source exercise (bi=' + bi + ', ei=' + ei + ')');
    if (modal) modal.remove();
    return;
  }

  var fields = Array.prototype.slice.call(document.querySelectorAll('.pb-sync-field:checked')).map(function(c){ return c.value; });
  var weeks  = Array.prototype.slice.call(document.querySelectorAll('.pb-sync-week:checked')).map(function(c){ return parseInt(c.value); });
  console.log('[pbConfirmSync] fields checked:', fields, '| weeks checked:', weeks);

  if (!fields.length || !weeks.length) { alert('Pick at least one field and one week.'); return; }

  // Per-field progression amounts (0 = flat copy, unchanged from before)
  var deltas = {};
  Array.prototype.slice.call(document.querySelectorAll('.pb-sync-delta')).forEach(function(inp) {
    var v = parseFloat(inp.value);
    if (v) deltas[inp.getAttribute('data-field')] = v;
  });
  var timeDeltas = {};
  Array.prototype.slice.call(document.querySelectorAll('.pb-sync-delta-time')).forEach(function(inp) {
    var v = parseFloat(inp.value);
    if (v) timeDeltas[inp.getAttribute('data-field')] = v;
  });

  var loadModeEl = document.querySelector('.pb-sync-loadmode');
  var loadMode = loadModeEl ? loadModeEl.value : '';
  if (loadMode && fields.indexOf('load') >= 0 && pbRampLoad(ex.load, loadMode, 1) === null) {
    alert('Ramp needs a weight in lbs in the Load box (e.g. 135 or 135 lbs) — "' + (ex.load || 'blank') + '" can\'t be ramped. Set a starting weight first.');
    return;
  }

  var applied = 0, missing = 0;
  weeks.forEach(function(wi) {
    var targetWk  = PB_STATE.weekData[wi];
    var targetDay = targetWk && targetWk.days[PB_ACTIVE_DAY.dayIdx];
    var targetEx  = targetDay && targetDay.blocks[bi] && targetDay.blocks[bi].exercises[ei];
    console.log('[pbConfirmSync] week index', wi, '-> targetWk found:', !!targetWk, '| targetDay found:', !!targetDay, targetDay && targetDay.label, '| targetEx found:', !!targetEx, targetEx && targetEx.name);
    if (!targetEx) { missing++; return; }
    var weekDistance = wi - PB_ACTIVE_DAY.weekIdx;
    fields.forEach(function(f) {
      var before = targetEx[f];
      if (f === 'load' && loadMode) {
        // Count only non-deload weeks between source and target as steps; deloads hold the start weight
        var lo = Math.min(wi, PB_ACTIVE_DAY.weekIdx), hi = Math.max(wi, PB_ACTIVE_DAY.weekIdx), steps = 0;
        for (var k = lo + 1; k <= hi; k++) if (!(PB_STATE.weekData[k] || {}).isDeload) steps++;
        if (weekDistance < 0) steps = -steps;
        targetEx[f] = targetWk.isDeload ? ex[f] : pbRampLoad(ex[f], loadMode, steps);
      }
      else if (deltas[f]) targetEx[f] = pbAdjustFieldValue(ex[f], deltas[f], weekDistance);
      else if (timeDeltas[f]) targetEx[f] = pbAdjustRestValue(ex[f], timeDeltas[f], weekDistance);
      else targetEx[f] = ex[f];
      console.log('[pbConfirmSync]   field', f, ':', before, '->', targetEx[f]);
    });
    applied++;
  });

  if (modal) modal.remove();
  pbRenderDayGrid();
  pbOpenDay(PB_ACTIVE_DAY.weekIdx, PB_ACTIVE_DAY.dayIdx);
  var msg = '✅ Synced to ' + applied + ' week' + (applied===1?'':'s');
  if (missing) msg += ' — ' + missing + ' week' + (missing===1?'':'s') + " didn't have a matching exercise slot (different structure that day)";
  if (typeof showStatus === 'function') showStatus(msg);
}

async function pbGenerateExerciseNote(bi, ei) {
  if (!PB_ACTIVE_DAY) {
    console.warn('[pbGenerateExerciseNote] PB_ACTIVE_DAY not set — bi:', bi, 'ei:', ei);
    if (typeof showStatus === 'function') showStatus('⚠️ No active day selected — could not generate note');
    return;
  }
  var wk  = PB_STATE.weekData[PB_ACTIVE_DAY.weekIdx];
  var day = wk && wk.days[PB_ACTIVE_DAY.dayIdx];
  var ex  = day && day.blocks[bi] && day.blocks[bi].exercises[ei];
  if (!ex || !ex.name) {
    console.warn('[pbGenerateExerciseNote] exercise not found — PB_ACTIVE_DAY:', JSON.stringify(PB_ACTIVE_DAY), 'bi:', bi, 'ei:', ei, 'day:', day);
    if (typeof showStatus === 'function') showStatus('⚠️ Could not find that exercise (bi=' + bi + ', ei=' + ei + ') — try refreshing the grid');
    return;
  }

  var prevNotes = ex.notes;
  ex.notes = '⏳ …';
  pbOpenDay(PB_ACTIVE_DAY.weekIdx, PB_ACTIVE_DAY.dayIdx);

  try {
    var athLabel = (typeof PB_STATE !== 'undefined' && PB_STATE.athlete !== '(Sandbox)') ? PB_STATE.athlete : 'a baseball player';
    var dbEx = (typeof getExerciseByName === 'function') ? getExerciseByName(ex.name) : null;
    var presc = [];
    if (ex.sets) presc.push(ex.sets + ' sets');
    if (ex.reps) presc.push(ex.reps + ' reps');
    if (ex.load) presc.push('@ ' + ex.load);
    if (ex.distance) presc.push(ex.distance);
    if (ex.tempo) presc.push('tempo ' + ex.tempo);

    var prompt = 'You are an expert strength and conditioning coach (MLB level).\n'
      + 'Give ONE short coaching cue for this exercise as programmed — 4 to 10 words, plain text.\n'
      + 'Exercise: ' + ex.name + (dbEx && dbEx.cat ? ' (' + dbEx.cat + ')' : '') + '\n'
      + (presc.length ? 'Prescription: ' + presc.join(', ') + '\n' : '')
      + 'Context: ' + (day.label || day.type || 'training day') + ', ' + (PB_STATE.phase || '') + ' phase, for ' + athLabel + '\n'
      + 'Return ONLY the cue text — no quotes, no labels, no extra commentary, no period at the end.';

    var res = await fetch(SUPA_URL + '/functions/v1/enrich-exercise', {
      method: 'POST',
      headers: { 'Content-Type':'application/json', 'Authorization':'Bearer '+SUPA_KEY, 'apikey':SUPA_KEY },
      body: JSON.stringify({ mode:'program_design', prompt:prompt }),
    });
    if (!res.ok) throw new Error('Function error ' + res.status);
    var data = await res.json();
    if (data.error) throw new Error(data.error);
    var text = (data.result || data.text || '').replace(/```[a-z]*|```/g,'').trim();
    text = text.replace(/^["']+|["']+$/g, '').trim();
    ex.notes = text || '';
  } catch(err) {
    console.error('[pbGenerateExerciseNote]', err);
    ex.notes = prevNotes === '⏳ …' ? '' : prevNotes;
    if (typeof showStatus === 'function') showStatus('⚠️ Could not generate a note — ' + err.message);
  }
  pbOpenDay(PB_ACTIVE_DAY.weekIdx, PB_ACTIVE_DAY.dayIdx);
}
function pbUpdateDayLabel(val) {
  if (!PB_ACTIVE_DAY) return;
  var day = PB_STATE.weekData[PB_ACTIVE_DAY.weekIdx].days[PB_ACTIVE_DAY.dayIdx];
  day.label = val;
  pbRenderDayGrid(); // update the day card
}

function pbAddSession() {
  if (!PB_ACTIVE_DAY) return;
  var day = PB_STATE.weekData[PB_ACTIVE_DAY.weekIdx].days[PB_ACTIVE_DAY.dayIdx];
  // Add a session divider block (special type)
  var sessionNum = day.blocks.filter(function(b){ return b.blockType === 'session-header'; }).length + 2;
  var labels = ['A.M. Session','P.M. Session','Session 3','Session 4'];
  day.blocks.push({ blockType:'session-header', label: labels[sessionNum-2] || 'Session '+sessionNum });
  pbOpenDay(PB_ACTIVE_DAY.weekIdx, PB_ACTIVE_DAY.dayIdx);
}

function pbAddBlock(type) {
  if (!PB_ACTIVE_DAY) { console.error('pbAddBlock: PB_ACTIVE_DAY is null'); return; }
  if (!PB_STATE.weekData || !PB_STATE.weekData[PB_ACTIVE_DAY.weekIdx]) { console.error('pbAddBlock: no weekData'); return; }
  var day = PB_STATE.weekData[PB_ACTIVE_DAY.weekIdx].days[PB_ACTIVE_DAY.dayIdx];
  if (day.type === 'off') { day.type = type === 'speed' ? 'speed' : 'lift'; if (/^off/i.test(day.label || '')) day.label = type === 'speed' ? 'Speed' : 'Lift'; }
  type = type || 'lift';
  var emptyEx = type === 'speed'
    ? {type:'speed',name:'',pair:'A',sets:'',reps:'',distance:'',pct:'',rest:'',notes:''}
    : {type:'lift', cat:'',name:'',pair:'A',sets:'',reps:'',load:'',tempo:'',rest:''};
  day.blocks.push({ blockType:type, label:(type === 'speed' ? 'Speed' : 'Lift'), exercises:[emptyEx] });
  PB_FOCUS = (day.blocks.length - 1) + '-0';
  pbOpenDay(PB_ACTIVE_DAY.weekIdx, PB_ACTIVE_DAY.dayIdx);
}
function pbAddEx(bi) {
  if (!PB_ACTIVE_DAY) return;
  var day = PB_STATE.weekData[PB_ACTIVE_DAY.weekIdx].days[PB_ACTIVE_DAY.dayIdx];
  var isSpd = day.blocks[bi] && day.blocks[bi].blockType === 'speed';
  var emptyEx = isSpd
    ? {type:'speed',name:'',pair:pbNextPair(day, bi),sets:'',reps:'',distance:'',pct:'',rest:'',notes:''}
    : {type:'lift', cat:'',name:'',pair:pbNextPair(day, bi),sets:'',reps:'',load:'',tempo:'',rest:''};
  day.blocks[bi].exercises.push(emptyEx);
  PB_FOCUS = bi + '-' + (day.blocks[bi].exercises.length - 1);
  pbOpenDay(PB_ACTIVE_DAY.weekIdx, PB_ACTIVE_DAY.dayIdx);
}
// ── Faster exercise entry, pairing and progression ─────────────────────────
var PB_FOCUS = null;          // 'bi-ei' of a row whose search box should get focus after re-render
var PB_LAST_OPEN_KEY = null;  // scroll the editor into view only when a different day opens
var PB_PAIR_LETTERS = ['A','B','C','D','E','F','G','H'];

function pbDayRef() { return PB_ACTIVE_DAY ? PB_STATE.weekData[PB_ACTIVE_DAY.weekIdx].days[PB_ACTIVE_DAY.dayIdx] : null; }

// One searchable box instead of Category → Exercise dropdowns. Type any part
// of a name; picking a library exercise also sets its category.
function pbExDatalistHTML() {
  var seen = {};
  return '<datalist id="pb-ex-datalist">' + EXERCISE_DB.filter(function(e){
    if (!e || !e.name || seen[e.name.toLowerCase()]) return false; seen[e.name.toLowerCase()] = 1; return true;
  }).sort(function(a,b){ return a.name.localeCompare(b.name); }).map(function(e){
    return '<option value="' + escHtml(e.name) + '">' + escHtml([e.cat, e.muscle_head].filter(Boolean).join(' · ')) + '</option>';
  }).join('') + '</datalist>';
}
function pbExSearch(bi, ei, ex) {
  var known = ex.name && EXERCISE_DB.some(function(e){ return e && e.name === ex.name; });
  return '<input list="pb-ex-datalist" data-pb-ex="' + bi + '-' + ei + '" value="' + escHtml(ex.name || '') + '" placeholder="Search exercise…" '
    + 'onchange="pbPickExercise(' + bi + ',' + ei + ',this.value)" onkeydown="if(event.key===\'Enter\'){this.blur();}" '
    + 'title="' + escHtml(ex.cat || '') + '" '
    + 'style="background:var(--bg3);border:1px solid ' + (ex.name && !known ? 'rgba(245,158,11,0.5)' : 'var(--border)') + ';border-radius:4px;padding:5px 7px;color:var(--text);font-size:11px;font-family:\'DM Sans\',sans-serif;font-weight:600;width:100%;min-width:0;">';
}
// Default prescription for a newly picked lift, from the block phase
function pbDefaultRx(dbEx) {
  var d = (typeof PHASE_DEFAULTS !== 'undefined') ? PHASE_DEFAULTS[PB_STATE.phase] : null;
  if (!d) return {};
  var rx = {};
  if (d.sets) rx.sets = String(Array.isArray(d.sets) ? d.sets[0] : d.sets);
  if (d.repsLo) rx.reps = String(d.repsLo === d.repsHi || !d.repsHi ? d.repsLo : Math.round((d.repsLo + d.repsHi) / 2));
  if (dbEx && dbEx.liftKey && d.loadStart) rx.load = d.loadStart + '%';
  if (d.restSec) {
    var sec = parseInt(String(d.restSec).split('-')[0]);
    if (sec) rx.rest = Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
  }
  return rx;
}
function pbPickExercise(bi, ei, val) {
  var day = pbDayRef(); if (!day) return;
  val = String(val || '').trim();
  var ex = day.blocks[bi].exercises[ei];
  if (!val) { ex.name = ''; pbRenderDayGrid(); pbOpenDay(PB_ACTIVE_DAY.weekIdx, PB_ACTIVE_DAY.dayIdx); return; }
  var dbEx = EXERCISE_DB.find(function(e){ return e && e.name && e.name.toLowerCase() === val.toLowerCase(); });
  if (dbEx) { val = dbEx.name; if (dbEx.cat) ex.cat = dbEx.cat; }
  // Fill an empty lift row with the phase's default sets / reps / load / rest
  var isSpd = day.blocks[bi].blockType === 'speed';
  if (!isSpd && !ex.sets && !ex.reps && !ex.load) {
    var rx = pbDefaultRx(dbEx);
    Object.keys(rx).forEach(function(k){ if (!ex[k]) ex[k] = rx[k]; });
  }
  pbSetExField(bi, ei, 'name', val);
}

// Pair labels (A1, A2, B1…) in order through the whole day
function pbPairLabels(day) {
  var counts = {}, out = {};
  (day.blocks || []).forEach(function(b, bi){
    counts = {};   // numbering restarts per block
    (b.exercises || []).forEach(function(ex, ei){
      if (!ex.pair) return;
      counts[ex.pair] = (counts[ex.pair] || 0) + 1;
      out[bi + '-' + ei] = ex.pair + counts[ex.pair];
    });
  });
  return out;
}
// Letter for a new row: finish the current pair, then start the next letter (within the block)
function pbNextPair(day, bi) {
  var blk = (day.blocks || [])[bi === undefined ? (day.blocks || []).length - 1 : bi];
  var seq = [];
  ((blk && blk.exercises) || []).forEach(function(ex){ if (ex.pair) seq.push(ex.pair); });
  if (!seq.length) return 'A';
  var last = seq[seq.length - 1];
  var n = seq.filter(function(p){ return p === last; }).length;
  if (n < 2) return last;
  var used = {}; seq.forEach(function(p){ used[p] = 1; });
  var next = PB_PAIR_LETTERS.find(function(l){ return !used[l]; });
  return next || last;
}
// Re-letter one block in twos (A1/A2, B1/B2…)
function pbAutoPair(bi) {
  var day = pbDayRef(); if (!day) return;
  var letters = PB_PAIR_LETTERS;   // each block starts at A
  var exs = day.blocks[bi].exercises || [];
  var named = exs.filter(function(e){ return e.name; });
  var perPair = named.length === 3 ? 3 : 2;           // an odd 3 becomes a tri-set
  var k = 0;
  exs.forEach(function(ex){ if (!ex.name) return; ex.pair = letters[Math.floor(k / perPair)] || ''; k++; });
  pbRenderDayGrid();
  pbOpenDay(PB_ACTIVE_DAY.weekIdx, PB_ACTIVE_DAY.dayIdx);
}

// ── Progression: copy a day (or week) to other weeks, scaled ──
// Scaling is relative to the SOURCE week's multipliers, so copying from any
// week (not just Week 1) lands the right numbers in every target week.
// Copying a day / week with the progression applied.
//  • A row with a method keeps the method's own scheme — only a deload trims its sets (~40%)
//  • % loads scale with the progression; loads already over 100% (supra-max) aren't capped at 100
function _pbScaleEx(ex, mSrc, mDst) {
  if (ex && ex.method) {
    if ((mDst.label || '').indexOf('Deload') >= 0 && /^\d+$/.test(String(ex.sets || ''))) ex.sets = String(Math.max(1, Math.round(parseInt(ex.sets) * 0.6)));
    return ex;
  }
  var r = function(k){ return (mDst[k] || 1) / (mSrc[k] || 1); };
  if (ex.sets && /^\d+$/.test(String(ex.sets).trim())) ex.sets = String(Math.max(1, Math.round(parseInt(ex.sets) * r('sets'))));
  if (ex.reps && /^\d+$/.test(String(ex.reps).trim())) ex.reps = String(Math.max(1, Math.round(parseInt(ex.reps) * r('reps'))));
  if (ex.load && /%/.test(String(ex.load))) {
    var m = String(ex.load).match(/(\d+(?:\.\d+)?)/);
    if (m) { var v = parseFloat(m[1]), nv = Math.round(v * r('load')); if (v <= 100) nv = Math.min(100, nv); ex.load = String(ex.load).replace(m[1], String(nv)); }
  }
  return ex;
}
function _pbCopyDay(srcDay, dstDay, mSrc, mDst) {
  dstDay.label = srcDay.label;
  dstDay.blocks = JSON.parse(JSON.stringify(srcDay.blocks || [])).map(function(block){
    if (block.blockType === 'session-header' || !(block.exercises || []).length) return block;
    block.exercises = block.exercises.map(function(ex){ return _pbScaleEx(ex, mSrc, mDst); });
    return block;
  });
}
function pbApplyDayToAllWeeks() {
  if (!PB_ACTIVE_DAY) return;
  var wi = PB_ACTIVE_DAY.weekIdx, di = PB_ACTIVE_DAY.dayIdx;
  var src = PB_STATE.weekData[wi], srcDay = src.days[di];
  if (!(srcDay.blocks || []).length) { alert('This day is empty — add exercises first.'); return; }
  var targets = PB_STATE.weekData.map(function(wk, i){ return i; }).filter(function(i){ return i !== wi; });
  var filled = targets.filter(function(i){ return (PB_STATE.weekData[i].days[di].blocks || []).length; });
  if (filled.length && !confirm('Copy ' + (srcDay.label || srcDay.day) + ' to every other week with the progression applied?\n\nThis replaces what\'s already on ' + srcDay.day + ' in week' + (filled.length > 1 ? 's ' : ' ') + filled.map(function(i){ return i + 1; }).join(', ') + '.')) return;
  targets.forEach(function(i){
    var wk = PB_STATE.weekData[i];
    if (!wk.days[di]) return;
    _pbCopyDay(srcDay, wk.days[di], src.progMod || {}, wk.progMod || {});
    if (wk.days[di].type === 'off' && srcDay.type !== 'off') wk.days[di].type = srcDay.type;
  });
  Hooks.emit('pb:copiedToWeeks', [di]);   // wave methods step again (the copy flattens them)
  pbRenderDayGrid();
  pbOpenDay(wi, di);
  showStatus('✅ ' + srcDay.day + ' copied to ' + targets.length + ' other week' + (targets.length === 1 ? '' : 's') + ' with progression');
}
function pbApplyToAllWeeks() {
  if (!PB_STATE.weekData.length) { alert('Build a program first'); return; }
  var srcIdx = PB_ACTIVE_DAY ? PB_ACTIVE_DAY.weekIdx : PB_STATE.activeWeek;
  var src = PB_STATE.weekData[srcIdx];
  var others = PB_STATE.weekData.length - 1;
  if (!confirm('Copy all of Week ' + (srcIdx + 1) + ' to the other ' + others + ' week' + (others === 1 ? '' : 's') + ' with the progression applied?\n\nDays that are empty in Week ' + (srcIdx + 1) + ' are left alone; everything else is replaced.')) return;
  PB_STATE.weekData.forEach(function(wk, wi){
    if (wi === srcIdx) return;
    wk.days.forEach(function(day, di){
      var srcDay = src.days[di];
      if (!srcDay || day.type === 'off' || !(srcDay.blocks || []).length) return;
      _pbCopyDay(srcDay, day, src.progMod || {}, wk.progMod || {});
    });
  });
  Hooks.emit('pb:copiedToWeeks', src.days.map(function (d, i) { return i; }));
  pbRenderDayGrid();
  if (PB_ACTIVE_DAY) pbOpenDay(PB_ACTIVE_DAY.weekIdx, PB_ACTIVE_DAY.dayIdx);
  showStatus('✅ Week ' + (srcIdx + 1) + ' copied to all other weeks with progression');
}
// Compact "W1 3×8 70% → W2 …" preview for one exercise slot across weeks
function pbProgressionPreview(di, bi, ei) {
  var parts = PB_STATE.weekData.map(function(wk){
    var b = (wk.days[di] && wk.days[di].blocks || [])[bi];
    var ex = b && (b.exercises || [])[ei];
    if (!ex || !ex.name) return null;
    var rx = [ex.sets && ex.reps ? ex.sets + '×' + ex.reps : (ex.sets || ex.reps || ''), ex.load || ex.distance || ''].filter(Boolean).join(' ');
    return rx ? 'W' + wk.week + (wk.isDeload ? 'ᴰ' : '') + ' ' + rx : null;
  });
  if (parts.filter(Boolean).length < 2) return '';
  return parts.map(function(p){ return p || '—'; }).join('  ·  ');
}

function pbRemoveEx(bi, ei) {
  if (!PB_ACTIVE_DAY) return;
  var day = PB_STATE.weekData[PB_ACTIVE_DAY.weekIdx].days[PB_ACTIVE_DAY.dayIdx];
  day.blocks[bi].exercises.splice(ei,1);
  if (!day.blocks[bi].exercises.length) day.blocks.splice(bi,1);
  pbOpenDay(PB_ACTIVE_DAY.weekIdx, PB_ACTIVE_DAY.dayIdx);
}
function pbRemoveBlock(bi) {
  if (!PB_ACTIVE_DAY) return;
  var day = PB_STATE.weekData[PB_ACTIVE_DAY.weekIdx].days[PB_ACTIVE_DAY.dayIdx];
  day.blocks.splice(bi,1);
  pbOpenDay(PB_ACTIVE_DAY.weekIdx, PB_ACTIVE_DAY.dayIdx);
}
function pbCloseEditor() {
  var e = document.getElementById('pb-session-editor');
  if (e) e.style.display = 'none';
  PB_ACTIVE_DAY = null;
  PB_LAST_OPEN_KEY = null;
  pbRenderDayGrid(true);
}

// ── Swap one exercise for another everywhere it appears in the program ──
function pbOpenSubstituteModal() {
  if (!PB_STATE.weekData.length) { alert('Build a program first'); return; }

  var namesSeen = {};
  PB_STATE.weekData.forEach(function(wk) {
    wk.days.forEach(function(day) {
      (day.blocks||[]).forEach(function(b) {
        (b.exercises||[]).forEach(function(ex) {
          if (ex.name) namesSeen[ex.name] = (namesSeen[ex.name]||0) + 1;
        });
      });
    });
  });
  var existingNames = Object.keys(namesSeen).sort();
  if (!existingNames.length) { alert('No exercises in this program yet'); return; }

  var allExOptions = (typeof EXERCISE_DB !== 'undefined' ? EXERCISE_DB : []).map(function(e){ return e.name; }).sort();

  var modal = document.createElement('div');
  modal.id = 'pb-sub-modal';
  modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.85);z-index:9999;display:flex;align-items:center;justify-content:center;padding:20px;';
  modal.innerHTML = '<div style="background:#1a1f2e;border:1px solid rgba(255,255,255,0.1);border-radius:12px;padding:22px;width:420px;max-width:95vw;max-height:85vh;overflow-y:auto;">'
    + '<div style="font-size:15px;font-weight:700;color:#fff;margin-bottom:4px;">🔁 Swap Exercise Everywhere</div>'
    + '<div style="font-size:11px;color:var(--text3);margin-bottom:16px;">Replaces every occurrence across whichever weeks you pick — useful when gear or a facility changes mid-program.</div>'
    + '<label style="font-size:10px;color:var(--text3);text-transform:uppercase;letter-spacing:.5px;display:block;margin-bottom:5px;">Replace this exercise</label>'
    + '<select id="pb-sub-from" style="width:100%;background:var(--bg3);border:1px solid var(--border2);border-radius:6px;padding:7px 10px;color:var(--text);font-size:12px;margin-bottom:14px;">'
    + existingNames.map(function(n){ return '<option value="'+n.replace(/"/g,'&quot;')+'">'+n+' ('+namesSeen[n]+'x)</option>'; }).join('')
    + '</select>'
    + '<label style="font-size:10px;color:var(--text3);text-transform:uppercase;letter-spacing:.5px;display:block;margin-bottom:5px;">With this exercise</label>'
    + '<input list="pb-sub-to-options" id="pb-sub-to" placeholder="Type to search..." style="width:100%;background:var(--bg3);border:1px solid var(--border2);border-radius:6px;padding:7px 10px;color:var(--text);font-size:12px;margin-bottom:14px;">'
    + '<datalist id="pb-sub-to-options">' + allExOptions.map(function(n){ return '<option value="'+n.replace(/"/g,'&quot;')+'">'; }).join('') + '</datalist>'
    + '<label style="font-size:10px;color:var(--text3);text-transform:uppercase;letter-spacing:.5px;display:block;margin-bottom:6px;">Apply to weeks</label>'
    + '<div style="display:flex;gap:6px;margin-bottom:8px;">'
    + '<button onclick="document.querySelectorAll(\'.pb-sub-week\').forEach(function(c){c.checked=true;})" style="font-size:10px;padding:4px 8px;background:rgba(255,255,255,0.06);border:1px solid var(--border);border-radius:5px;color:var(--text3);cursor:pointer;">All</button>'
    + '<button onclick="document.querySelectorAll(\'.pb-sub-week\').forEach(function(c){c.checked=false;})" style="font-size:10px;padding:4px 8px;background:rgba(255,255,255,0.06);border:1px solid var(--border);border-radius:5px;color:var(--text3);cursor:pointer;">None</button>'
    + '</div>'
    + PB_STATE.weekData.map(function(wk,wi){ return '<label style="display:flex;align-items:center;gap:8px;padding:4px 0;font-size:12px;color:#fff;cursor:pointer;"><input type="checkbox" class="pb-sub-week" value="'+wi+'" checked> Week '+wk.week+(wk.isDeload?' (deload)':'')+'</label>'; }).join('')
    + '<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:16px;">'
    + '<button onclick="document.getElementById(\'pb-sub-modal\').remove()" style="padding:8px 14px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);border-radius:6px;color:#94a3b8;font-size:12px;cursor:pointer;">Cancel</button>'
    + '<button onclick="pbConfirmSubstitute()" style="padding:8px 18px;background:#60a5fa;border:none;border-radius:6px;color:#000;font-size:12px;font-weight:700;cursor:pointer;">Swap</button>'
    + '</div></div>';
  document.body.appendChild(modal);
  modal.addEventListener('click', function(e){ if(e.target===modal) modal.remove(); });
}

function pbConfirmSubstitute() {
  var fromName = document.getElementById('pb-sub-from').value;
  var toName = document.getElementById('pb-sub-to').value.trim();
  var weeks = Array.prototype.slice.call(document.querySelectorAll('.pb-sub-week:checked')).map(function(c){ return parseInt(c.value); });

  if (!toName) { alert('Enter or pick a replacement exercise'); return; }
  if (!weeks.length) { alert('Pick at least one week'); return; }

  var replaced = 0;
  weeks.forEach(function(wi) {
    var wk = PB_STATE.weekData[wi];
    if (!wk) return;
    wk.days.forEach(function(day) {
      (day.blocks||[]).forEach(function(b) {
        (b.exercises||[]).forEach(function(ex) {
          if (ex.name === fromName) {
            ex.name = toName;
            ex.notes = ''; // old cue almost never applies to the new movement
            replaced++;
          }
        });
      });
    });
  });

  var modal = document.getElementById('pb-sub-modal');
  if (modal) modal.remove();
  pbRenderDayGrid();
  if (PB_ACTIVE_DAY) pbOpenDay(PB_ACTIVE_DAY.weekIdx, PB_ACTIVE_DAY.dayIdx);
  showStatus('✅ Replaced "'+fromName+'" with "'+toName+'" in '+replaced+' spot(s) across '+weeks.length+' week(s) — notes cleared, use ✨ to regenerate cues');
}

function pbClearWeek() {
  if (!PB_STATE.weekData.length) return;
  if (!confirm('Clear all sessions for Week '+(PB_STATE.activeWeek+1)+'?')) return;
  var wk = PB_STATE.weekData[PB_STATE.activeWeek];
  wk.days.forEach(function(d){ d.blocks = []; });
  pbCloseEditor();
  pbRenderDayGrid();
}

var PB_TEMPLATE_CATEGORIES = ['Off-Season Lower Body','Off-Season Upper Body','In-Season Maintenance','Return-to-Play / Rehab','Speed & Acceleration','Throwing Progression','General / Uncategorized'];

function pbSaveAsTemplate() {
  if (!PB_STATE.weekData.length) { alert('Build a program first'); return; }
  var name = (document.getElementById('pb-program-name')||{}).value ||
    (PB_STATE.phase+' '+PB_STATE.weeks+'wk Template');
  if (!name.trim()) { alert('Enter a name for this template'); return; }

  var modal = document.createElement('div');
  modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.85);z-index:9999;display:flex;align-items:center;justify-content:center;';
  modal.innerHTML = '<div style="background:#1a1f2e;border:1px solid rgba(255,255,255,0.1);border-radius:12px;padding:22px;width:360px;max-width:95vw;">'
    + '<div style="font-size:14px;font-weight:700;color:#fff;margin-bottom:12px;">⭐ Save as Template</div>'
    + '<label style="font-size:10px;color:var(--text3);text-transform:uppercase;letter-spacing:.5px;display:block;margin-bottom:5px;">Category</label>'
    + '<select id="pb-template-category" style="width:100%;background:var(--bg3);border:1px solid var(--border2);border-radius:6px;padding:7px 10px;color:var(--text);font-size:12px;margin-bottom:16px;">'
    + PB_TEMPLATE_CATEGORIES.map(function(c){ return '<option value="'+c+'">'+c+'</option>'; }).join('')
    + '</select>'
    + '<div style="display:flex;gap:8px;justify-content:flex-end;">'
    + '<button onclick="this.closest(\'div[style*=fixed]\').remove()" style="padding:7px 14px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);border-radius:6px;color:#94a3b8;font-size:12px;cursor:pointer;">Cancel</button>'
    + '<button onclick="pbConfirmSaveAsTemplate(this,'+JSON.stringify(name).replace(/"/g,'&quot;')+')" style="padding:7px 16px;background:#60a5fa;border:none;border-radius:6px;color:#000;font-size:12px;font-weight:700;cursor:pointer;">Save</button>'
    + '</div></div>';
  document.body.appendChild(modal);
  modal.addEventListener('click', function(e){ if(e.target===modal) modal.remove(); });
}

// A template is a clean copy of the program: no athlete, dates, live-link data,
// logs or equipment swaps (a swapped lift goes back to the one you wrote)
function pbTemplateState(st) {
  var s = JSON.parse(JSON.stringify(st || {}));
  s.athlete = '(Sandbox)';
  ['startDate', 'pushNote', 'sourceProgramId', 'profile', 'speedSummary', 'liveEdited', 'remaps', 'messages', 'lastChange', 'activeWeek', '_savedProgId', 'structVer'].forEach(function (k) { delete s[k]; });
  (s.weekData || []).forEach(function (w) {
    delete w.location;
    (w.days || []).forEach(function (d) {
      delete d.location;
      (d.blocks || []).forEach(function (b) {
        (b.exercises || []).forEach(function (x) {
          if (!x) return;
          if (x.swappedFrom) { x.name = x.swappedFrom; delete x.swappedFrom; delete x.swapLoc; }
          delete x.calcWeight; delete x.calcWeightSource; delete x.uid;
        });
      });
    });
  });
  return s;
}
// ⭐ Save template → My Programs (synced to the cloud). Same name + category replaces the older copy.
function pbConfirmSaveAsTemplate(btn, name) {
  var category = document.getElementById('pb-template-category').value;
  var state = pbTemplateState(PB_STATE);
  var old = SAVED_PROGRAMS.find(function (p) { return p.isTemplate && p.pbState && p.name === name && (p.category || '') === category; });
  var prog = {
    id: old ? old.id : Date.now(), name: name,
    notes: state.phase+' · '+(state.weekData || []).length+' weeks · '+state.progression,
    athlete: 'Template Library',
    category: category,
    meso: state.phase, macro: state.phase,
    scope:'meso', scopeLabel:'Mesocycle', mesoLabel:name,
    html:'', content:'',
    created: old ? old.created : new Date().toISOString(),
    modified: new Date().toISOString(),
    isTemplate: true,
    pbState: state
  };
  if (old) SAVED_PROGRAMS[SAVED_PROGRAMS.indexOf(old)] = prog; else SAVED_PROGRAMS.unshift(prog);
  if (!persistPrograms()) return;   // persistPrograms already showed what went wrong; keep the dialog open
  btn.closest('div[style*="fixed"]').remove();
  showStatus('⭐ Saved template "'+name+'" — Phase Templates → ⭐ My templates (synced to the cloud)');
  if (typeof renderPBDrafts === 'function') renderPBDrafts();
}

// 📝 Save draft: into My Programs (and so the cloud), never sent. Same program each time you save.
function pbSaveDraftOnly() {
  var p = pbSave(true);
  if (p) showStatus('📝 Draft saved — "' + p.name + '" is in My Programs and the builder\'s 📂 Saved tab. Nothing was sent.');
  if (typeof renderPBDrafts === 'function') renderPBDrafts();
  return p;
}

// Listeners on pb:beforeSave / pb:saved share `ctx` (e.g. the Annual Plan block
// being linked). pb:saved gets the saved program, or null if nothing was saved.
function pbSave(silent) {
  var ctx = {}, r = null;
  Hooks.emit('pb:beforeSave', ctx);
  try { r = pbSaveCore(silent); }
  finally { Hooks.emit('pb:saved', r, ctx); }
  return r;
}
function pbSaveCore(silent) {
  if (!PB_STATE.weekData.length) { alert('Build a program first'); return null; }
  pbAthleteChanged();   // save to whoever is selected in the Athlete dropdown
  var nameEl = document.getElementById('pb-program-name');
  var name = ((nameEl && nameEl.value) || '').trim() || (PB_STATE.athlete + ' ' + PB_STATE.phase + ' ' + PB_STATE.weeks + 'wk');
  var existing = PB_STATE._savedProgId ? SAVED_PROGRAMS.find(function(p){ return String(p.id) === String(PB_STATE._savedProgId) && !p.isAssigned; }) : null;
  var prog;
  if (existing) {
    prog = existing;
    prog.name = name;
    prog.athlete = PB_STATE.athlete;
    prog.meso = prog.macro = PB_STATE.phase;
    prog.mesoLabel = name;
    prog.notes = PB_STATE.phase + ' · ' + PB_STATE.weeks + ' weeks · ' + PB_STATE.progression;
    prog.modified = new Date().toISOString();
    prog.pbState = JSON.parse(JSON.stringify(PB_STATE));
  } else {
    prog = {
      id: Date.now(), name: name,
      notes: PB_STATE.phase + ' · ' + PB_STATE.weeks + ' weeks · ' + PB_STATE.progression,
      athlete: PB_STATE.athlete,
      meso: PB_STATE.phase, macro: PB_STATE.phase,
      scope: 'meso', scopeLabel: 'Mesocycle', mesoLabel: name,
      html: '', content: '',
      created: new Date().toISOString(),
      isTemplate: false
    };
    PB_STATE._savedProgId = prog.id;
    prog.pbState = JSON.parse(JSON.stringify(PB_STATE));
    SAVED_PROGRAMS.unshift(prog);
  }
  if (nameEl && !nameEl.value) nameEl.value = name;
  persistPrograms();
  showStatus('✅ Saved "' + name + '" to My Programs');
  if (!silent) {
    var live = (prog.pushes || []).length;
    if (live) {
      if (confirm('Saved. Update the live program for ' + live + ' athlete' + (live === 1 ? '' : 's') + '? (Same links — their logs are kept.)')) showPushProgramModal(prog.id);
    } else if (PB_STATE.athlete && PB_STATE.athlete !== '(Sandbox)') {
      if (confirm('Send this program to ' + PB_STATE.athlete + ' now?')) showPushProgramModal(prog.id);
    }
  }
  return prog;
}

