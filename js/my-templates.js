// ── My Templates — stored in Supabase, not browser storage ─────────────────
// ⭐ Template used to save into SAVED_PROGRAMS (localStorage only). A template
// carries the full program (~130 KB), so once browser storage filled up the
// save failed silently while still showing "Saved". Templates now live in
// Supabase under one key and show in the library under ⭐ My templates.
var MY_TPL_KEY = 'cubs_sc_my_templates_v1';
var MY_TEMPLATES = [];

function myTplParse(v) {
  if (!v) return [];
  if (typeof v === 'string') { try { v = JSON.parse(v); } catch (e) { return []; } }
  return Array.isArray(v) ? v : [];
}

async function myTplLoad() {
  for (var i = 0; i < 40 && !(typeof getSupaClient === 'function' && getSupaClient()); i++) {
    await new Promise(function (r) { setTimeout(r, 250); });
  }
  try { MY_TEMPLATES = myTplParse(await supaGet(MY_TPL_KEY)); } catch (e) { MY_TEMPLATES = []; }
  return MY_TEMPLATES;
}

// A clean copy of a program for reuse: no athlete, dates, live links or swaps
function myTplCleanState(st) {
  var s = JSON.parse(JSON.stringify(st || {}));
  s.athlete = '(Sandbox)';
  ['startDate', 'pushNote', 'sourceProgramId', 'profile', 'speedSummary', 'liveEdited',
   'remaps', 'messages', 'lastChange', 'activeWeek'].forEach(function (k) { delete s[k]; });
  (s.weekData || []).forEach(function (w) {
    (w.days || []).forEach(function (d) {
      delete d.location;
      (d.blocks || []).forEach(function (b) {
        (b.exercises || []).forEach(function (x) {
          if (!x) return;
          if (x.swappedFrom) { x.name = x.swappedFrom; delete x.swappedFrom; delete x.swapLoc; }
          delete x.calcWeight; delete x.calcWeightSource; delete x.log; delete x.logs; delete x.done;
        });
      });
    });
    delete w.location;
  });
  return s;
}

// Save (or replace by name) one template in the cloud. Throws on failure.
async function myTplSave(name, category, state) {
  var cloud = myTplParse(await supaGet(MY_TPL_KEY));   // latest copy, so another device's saves aren't lost
  var tpl = {
    id: Date.now(), name: name, category: category || 'General / Uncategorized',
    notes: (state.phase || '') + ' · ' + ((state.weekData || []).length) + ' weeks · ' + (state.progression || ''),
    created: new Date().toISOString(), isTemplate: true,
    pbState: myTplCleanState(state)
  };
  cloud = cloud.filter(function (t) { return (t.name || '').toLowerCase() !== name.toLowerCase(); });
  cloud.unshift(tpl);
  await supaSet(MY_TPL_KEY, JSON.stringify(cloud));
  MY_TEMPLATES = cloud;
  return tpl;
}

async function myTplDelete(id) {
  var cloud = myTplParse(await supaGet(MY_TPL_KEY)).filter(function (t) { return String(t.id) !== String(id); });
  await supaSet(MY_TPL_KEY, JSON.stringify(cloud));
  MY_TEMPLATES = cloud;
}

// ⭐ Template → Save: now goes to Supabase and only says "Saved" when it was
pbConfirmSaveAsTemplate = async function (btn, name) {
  var category = (document.getElementById('pb-template-category') || {}).value;
  var label = btn.textContent; btn.disabled = true; btn.textContent = 'Saving…';
  try {
    await myTplSave(name, category, PB_STATE);
    btn.closest('div[style*="fixed"]').remove();
    showStatus('⭐ Saved "' + name + '" to My templates (cloud)');
    if (typeof renderPBDrafts === 'function') renderPBDrafts();
  } catch (e) {
    btn.disabled = false; btn.textContent = label;
    showStatus('⚠ Template NOT saved — ' + (e && e.message ? e.message : 'cloud save failed'), 'error');
  }
};

// Feed cloud templates into the Phase Templates library (⭐ My templates)
(function () {
  if (typeof mtItems !== 'function') return;
  var base = mtItems;
  mtItems = function () {
    var out = base.apply(this, arguments);
    var mine = MY_TEMPLATES.filter(function (t) { return t && t.pbState && (t.pbState.weekData || []).length; }).map(function (t) {
      return { key: 'mine:' + t.id, kind: 'mine', name: t.name, category: '⭐ My Templates', notes: t.notes || '',
        source: t.category || 'Saved template', pbState: t.pbState,
        group: /client/i.test(t.name + ' ' + (t.category || '')) ? 'client' : 'athlete',
        variant: /pitcher/i.test(t.name) ? 'pitcher' : 'all',
        days: mtTrainDays(t.pbState), weeks: t.pbState.weekData.length };
    });
    return mine.concat(out);
  };
})();

myTplLoad();
