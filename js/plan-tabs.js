// ═════════════════════════════════════════════════════════════════════════════
// Plan — one sidebar button; Program Builder, My Programs, Calendar and Plan
// Timeline are sub tabs on top of the page. The button reopens the last one used.
// (switchTabCore points every Plan page at the #nav-plan button — see PLAN_SUBS.)
// ═════════════════════════════════════════════════════════════════════════════
var PLAN_TABS = [['program', 'Program Builder'], ['programs', 'My Programs'], ['week', 'Team Week'], ['calendar', 'Calendar'], ['timeline', 'Timeline']];
// Tools that live inside the Program Builder page (switchProgTab) — same menu, one row
var PLAN_TOOLS = [['annual', 'Annual Plan'], ['1rm', '1RM'], ['library', 'Exercises'], ['rtp', 'RTP'], ['workload', 'Workload']], PLAN_TOOL = 'builder';
function planTool(k) {
  if (currentPage !== 'program') planOpen('program');
  switchProgTab(k, document.getElementById('ptab-' + k));
}
var PLAN_LAST_KEY = 'plan_sub';   // this device only
function planLast() { var v = null; try { v = localStorage.getItem(PLAN_LAST_KEY); } catch (e) {} return PLAN_TABS.some(function (t) { return t[0] === v; }) ? v : 'program'; }
function planOpen(sub) {
  sub = sub || planLast();
  try { localStorage.setItem(PLAN_LAST_KEY, sub); } catch (e) {}
  var b = document.getElementById('nav-plan');
  if (sub === 'timeline') { if (typeof openPlanTimeline === 'function') openPlanTimeline(b); }
  else switchTab(sub, b);
}
function planRenderTabs(page) {
  var el = document.getElementById('plan-subtabs'); if (!el) return;
  var on = PLAN_TABS.some(function (t) { return t[0] === page; });
  el.style.display = on ? 'flex' : 'none';
  if (!on) return;
  var cur = page === 'program' && PLAN_TOOL !== 'builder' ? PLAN_TOOL : page;
  el.innerHTML = PLAN_TABS.concat(PLAN_TOOLS).map(function (t, i) {
    var fn = t[0] === 'program' ? 'planTool(\'builder\')' : i < PLAN_TABS.length ? 'planOpen(\'' + t[0] + '\')' : 'planTool(\'' + t[0] + '\')';
    return '<button type="button" class="' + (t[0] === cur ? 'on' : '') + '" onclick="' + fn + '">' + t[1] + '</button>';
  }).join('');
}
Hooks.on('nav:tab', planRenderTabs, 'plan · sub tabs');
Hooks.on('prog:tab', function (k) { PLAN_TOOL = k; if (currentPage === 'program') planRenderTabs('program'); }, 'plan · sub tabs');
