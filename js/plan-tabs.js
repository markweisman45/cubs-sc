// ═════════════════════════════════════════════════════════════════════════════
// Plan — one sidebar button; Program Builder, My Programs, Calendar and Plan
// Timeline are sub tabs on top of the page. The button reopens the last one used.
// (switchTabCore points every Plan page at the #nav-plan button — see PLAN_SUBS.)
// ═════════════════════════════════════════════════════════════════════════════
var PLAN_TABS = [['program', 'Program Builder'], ['programs', 'My Programs'], ['calendar', 'Calendar'], ['timeline', 'Plan Timeline']];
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
  el.innerHTML = PLAN_TABS.map(function (t) {
    return '<button type="button" class="' + (t[0] === page ? 'on' : '') + '" onclick="planOpen(\'' + t[0] + '\')">' + t[1] + '</button>';
  }).join('');
}
Hooks.on('nav:tab', planRenderTabs, 'plan · sub tabs');
