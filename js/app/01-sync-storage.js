// js/app/01-sync-storage.js — part 1 of 21 of the dashboard core, split out of index.html
// Load order matters: index.html loads js/app/01 … 21 in order, where the inline script used to be.


// ── SYNC CHANGE TRACKING ───────────────────────────────────────────────────
// Records when each cubs_sc_* localStorage key was last changed on THIS
// device, so cloud sync can keep whichever copy is newer instead of letting
// an older device overwrite newer work. Only real changes are recorded — a
// write that stores the exact same value doesn't count.
var SYNC_META_KEY = 'cubssc_sync_meta_v1';          // deliberately not "cubs_sc…" so it's never synced itself
var SYNC_CLOUD_META_ROW = 'cubs_sc__sync_meta';       // row in cubs_sc_data holding {key: lastModifiedMs}
var SYNC_SKIP_KEYS = ['cubs_sc_programs_v1','cubs_sc_templates_seeded_v1','cubs_sc_my_programs_seeded_v1',
                      'cubs_sc_my_programs_seeded_v2','cubs_sc_my_programs_seeded_v3','cubs_sc_sched_ver'];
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

var _origLSSet = Storage.prototype.setItem;
function syncMetaRead() {
  try { var m = JSON.parse(localStorage.getItem(SYNC_META_KEY) || '{}'); m.modified = m.modified || {}; m.pushed = m.pushed || {}; return m; }
  catch(e) { return { modified: {}, pushed: {} }; }
}
function syncMetaWrite(m) { try { _origLSSet.call(localStorage, SYNC_META_KEY, JSON.stringify(m)); } catch(e) {} }
function syncTrackedKey(k) { return typeof k === 'string' && k.indexOf('cubs_sc') === 0 && SYNC_SKIP_KEYS.indexOf(k) === -1; }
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



