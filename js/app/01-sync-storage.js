// js/app/01-sync-storage.js — part 1 of 21 of the dashboard core, split out of index.html
// Load order matters: index.html loads js/app/01 … 21 in order, where the inline script used to be.


// ── SYNC CHANGE TRACKING ───────────────────────────────────────────────────
// Records when each cubs_sc_* localStorage key was last changed on THIS
// device, so cloud sync can keep whichever copy is newer instead of letting
// an older device overwrite newer work. Only real changes are recorded — a
// write that stores the exact same value doesn't count.
var SYNC_META_KEY = 'cubssc_sync_meta_v1';          // deliberately not "cubs_sc…" so it's never synced itself
var SYNC_CLOUD_META_ROW = 'cubs_sc__sync_meta';       // row in cubs_sc_data holding {key: lastModifiedMs}
// My Programs (cubs_sc_programs_v1) used to be on this list — never synced, so
// anything saved there (templates included) lived in one browser only. It syncs now.
var SYNC_SKIP_KEYS = ['cubs_sc_sched_ver'];
// Keys whose cloud and local copies are MERGED instead of one replacing the other:
// { key: { order, merge(localStr, cloudStr) → mergedStr } }. Registered by the file that owns the key.
var SYNC_MERGE = {};
function syncMergeKeys() { return Object.keys(SYNC_MERGE).sort(function (a, b) { return (SYNC_MERGE[a].order || 0) - (SYNC_MERGE[b].order || 0); }); }
var _syncMetaSuppress = false;
// Changes made while the page is starting up (recalculated/derived data,
// migrations) are not user edits and must not beat a newer cloud copy, so
// tracking starts only once the initial cloud pull has finished.
var _syncBooting = true;
// ── STORAGE COMPRESSION ────────────────────────────────────────────────────
// The browser gives this site ~5MB of localStorage. The dashboard's data
// outgrew it, so new saves (e.g. templates) were silently failing and
// vanishing on reload. Large cubs_sc_* values are now stored LZ-compressed
// (typically 5–10x smaller) and decompressed transparently on read, so every
// existing getItem/setItem call keeps working unchanged.
(function(){
  if (typeof LZString === 'undefined') return;
  var MARK = '\u0001LZ1:', MIN = 8000;
  var rawSet = Storage.prototype.setItem, rawGet = Storage.prototype.getItem;
  var cache = {};
  function eligible(st, k) { return st === window.localStorage && typeof k === 'string' && k.indexOf('cubs_sc') === 0; }
  Storage.prototype.setItem = function(k, v) {
    v = String(v);
    if (eligible(this, k) && v.length > MIN) {
      var c = MARK + LZString.compressToUTF16(v);
      rawSet.call(this, k, c);
      cache[k] = { raw: c, val: v };
      return;
    }
    delete cache[k];
    rawSet.call(this, k, v);
  };
  Storage.prototype.getItem = function(k) {
    var raw = rawGet.call(this, k);
    if (raw == null || this !== window.localStorage || raw.indexOf(MARK) !== 0) return raw;
    var hit = cache[k];
    if (hit && hit.raw === raw) return hit.val;
    var val = LZString.decompressFromUTF16(raw.slice(MARK.length));
    cache[k] = { raw: raw, val: val };
    return val;
  };
  // One-time: compress the big values that were saved before this existed.
  try {
    Object.keys(localStorage).forEach(function(k) {
      if (!eligible(localStorage, k)) return;
      var raw = rawGet.call(localStorage, k);
      if (raw && raw.length > MIN && raw.indexOf(MARK) !== 0) localStorage.setItem(k, raw);
    });
  } catch(e) { console.warn('[storage] compression migration failed', e); }
})();

// ── SAVING: one helper that never fails silently ──────────────────────────
// lsSave(key, value, what) saves to this browser and returns true, or shows a
// red notice ("Couldn't save <what>") and returns false. `what` is a short name
// for the data ("1RMs", "annual plan"); leave it out for screen preferences
// (last tab, recent templates) where a failed save only goes to the console.
function lsSave(key, value, what) {
  try { localStorage.setItem(key, value); return true; }
  catch (e) { saveFailed(what, e, key); return false; }
}
function saveFailed(what, err, key) {
  console.error('[save failed] ' + (what || key || ''), err);
  if (!what || typeof document === 'undefined' || !document.body) return;
  var full = err && (err.name === 'QuotaExceededError' || /quota/i.test(err.message || ''));
  var msg = '⚠ Couldn\'t save ' + what + (full ? ' — this browser\'s storage is full.' : (err && err.message ? ' — ' + err.message : '.'))
    + ' Your change is still on screen; nothing was lost yet. Try again, or use ☁ Sync / Export Data.';
  storageNotice(msg, 'error');
}
// A notice in the bottom-right corner that stays until dismissed. tone: 'error' (red) or 'warn' (amber)
function storageNotice(msg, tone) {
  if (typeof document === 'undefined' || !document.body) return;
  var c = tone === 'warn' ? ['#3b2a0d', '#f59e0b', '#fde68a', '#fcd34d'] : ['#3b0d0d', '#ef4444', '#fecaca', '#fca5a5'];
  var box = document.getElementById('save-error-toast');
  if (!box) {
    box = document.createElement('div'); box.id = 'save-error-toast'; box.setAttribute('role', 'alert');
    document.body.appendChild(box);
  }
  box.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:100001;max-width:420px;padding:12px 36px 12px 14px;border-radius:10px;background:' + c[0] + ';border:1px solid ' + c[1] + ';color:' + c[2] + ';font-size:12.5px;line-height:1.45;box-shadow:0 10px 30px rgba(0,0,0,.5);';
  box.innerHTML = '<button onclick="this.parentNode.remove()" title="Dismiss" style="position:absolute;top:6px;right:8px;background:none;border:none;color:' + c[3] + ';font-size:16px;cursor:pointer;">×</button><div></div>';
  box.lastChild.textContent = msg;
}
// Cloud size check (Dec 2026: whole database 25 MB of the 500 MB free plan; My Programs ~0.3 MB).
// Any one synced item past 3 MB is the point to split it into smaller records — say so once.
var SYNC_SIZE_WARN = 3 * 1024 * 1024;
var _syncSizeWarned = {};
function syncSizeCheck(key, value) {
  if (!value || value.length < SYNC_SIZE_WARN || _syncSizeWarned[key]) return;
  _syncSizeWarned[key] = 1;
  var mb = (value.length / 1048576).toFixed(1);
  console.warn('[sync] ' + key + ' is ' + mb + ' MB');
  storageNotice('ℹ "' + key + '" is now ' + mb + ' MB in the cloud. Everything still saves — but it\'s time to split it into smaller records so pages keep loading fast. (Ask Claude: "split ' + key + '".)', 'warn');
}

var _origLSSet = Storage.prototype.setItem;
function syncMetaRead() {
  try { var m = JSON.parse(localStorage.getItem(SYNC_META_KEY) || '{}'); m.modified = m.modified || {}; m.pushed = m.pushed || {}; return m; }
  catch(e) { return { modified: {}, pushed: {} }; }
}
function syncMetaWrite(m) { try { _origLSSet.call(localStorage, SYNC_META_KEY, JSON.stringify(m)); } catch(e) {} }
function syncTrackedKey(k) { return typeof k === 'string' && k.indexOf('cubs_sc') === 0 && SYNC_SKIP_KEYS.indexOf(k) === -1; }
// Retired features' saved data (Grid Builder, old template flag): cleared from this browser so
// "Sync now" can't put it back in the cloud.
['cubs_sc_grid_v1', 'cubs_sc_templates_v4'].forEach(function (k) { try { localStorage.removeItem(k); } catch (e) {} });
Storage.prototype.setItem = function(k, v) {
  var track = (this === window.localStorage) && !_syncMetaSuppress && !_syncBooting && syncTrackedKey(k);
  var changed = track ? (this.getItem(k) !== String(v)) : false;
  _origLSSet.call(this, k, v);
  if (changed) {
    var m = syncMetaRead(); m.modified[k] = Date.now(); syncMetaWrite(m);
    if (typeof updateSyncIndicator === 'function') { clearTimeout(window._syncIndTimer); window._syncIndTimer = setTimeout(updateSyncIndicator, 300); }
  }
};


// ══════════════════════════════════════════════
// STORAGE KEYS — declared first to guarantee availability everywhere
// ══════════════════════════════════════════════
var STATCAST_KEY = 'cubs_sc_statcast_v1';
var HITTING_KEY  = 'cubs_sc_hitting_v1';
var CMJ_KEY      = 'cubs_sc_cmj_v1';
var ABCMJ_KEY    = 'cubs_sc_abcmj_v1';



