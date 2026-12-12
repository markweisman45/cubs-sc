// js/app/00-hooks.js — extension points for the dashboard core. Loaded first.
//
// Features used to extend core functions by replacing them at load time
// (var _old = pbOpenDay; pbOpenDay = function () { … _old() … }). With several
// files doing that to the same function, what actually ran depended on the
// order the files happened to load, and a change in one file could silently
// undo another. Core functions now announce what happened, and features
// register for it here — explicitly, in a stated order.
//
//   Hooks.on(name, fn)          run fn after the core step (in registration order)
//   Hooks.emit(name, …args)     called by the core function that owns `name`
//   Hooks.gate(name, fn, order) a step that runs BEFORE the core action and decides
//                               whether it continues: fn(next, args) calls next()
//                               to continue (now or later), or returns without it
//   Hooks.pass(name, self, args, core)   runs the gates, then core
//   Hooks.transform(name, fn)   a step that can change a value the core returns:
//                               fn(value, …args) returns the new value (or nothing to keep it)
//   Hooks.run(name, value, …args)   called by the core: passes value through every transform
//   Hooks.list()                what's registered (for debugging in the console)
//
// Names in use (owner → listeners):
//   pb:beforeDayGrid / pb:dayGrid      pbRenderDayGrid        (12-program-builder)
//   pb:dayOpened (wi, di)              pbOpenDay              (13-pb-presets-editor)
//   pb:weekTabs                        pbRenderWeekTabs       (12-program-builder)
//   pb:loaded ('build' | 'template')   pbBuild / mtLoadIntoBuilder
//   pb:athlete (name)                  pbAthleteChanged       (12-program-builder)
//   pb:copiedToWeeks (dayIdxs)         pbApplyDayToAllWeeks / pbApplyToAllWeeks (13)
//   pb:methodMenu / pb:aiModal         mtMethodMenu / pbAIDesign
//   sync:pulled / sync:merged (key)    cloud sync (19-start-ai)
//   pb:beforeSave / pb:saved (prog)    pbSave                 (13-pb-presets-editor)
//   pb:send (gate)                     pbAssignAndPush        (08-team-brief-pdf)
//   pb:openSaved (gate)                loadProgToBuilder      (12-program-builder)
//   pb:pushModal (progId)              showPushProgramModal   (08-team-brief-pdf)
//   pb:xwRendered                      xwRender               (pb-weeks)
//   pb:beforeMethod / pb:method        mtApplyMethod          (method-library)
//   programs:saved                     persistPrograms        (17-print-pitchers-storage)
//   programs:deleted (id, prog)        deleteProgram          (17-print-pitchers-storage)
//   programs:library                   renderProgramLibrary   (17-print-pitchers-storage)
//   programs:athleteList               renderAthletePrograms  (02-program-history)
//   programs:rowsLoaded                loadProgramRows        (coach-loop)
//   annual:beforeStart / annual:start (blockId, ctx)   annualStartProgramForBlock (14-annual-plan)
//   annual:blockModal (modal, block) · annual:blockSave transform (block, modal)   annualShowBlockModal (annual-plan)
//   nav:tab (page)                     switchTab              (05-nav-init-dashboard)
var Hooks = (function () {
  var after = {}, gates = {}, transforms = {};
  function on(name, fn, label) {
    (after[name] = after[name] || []).push({ fn: fn, label: label || fn.name || '' });
  }
  function emit(name) {
    var args = Array.prototype.slice.call(arguments, 1);
    (after[name] || []).slice().forEach(function (h) {
      try { h.fn.apply(null, args); } catch (e) { hookErr(name, h, e); }
    });
  }
  function gate(name, fn, order, label) {
    var g = (gates[name] = gates[name] || []);
    g.push({ fn: fn, order: order || 0, label: label || fn.name || '' });
    g.sort(function (a, b) { return a.order - b.order; });
  }
  function pass(name, self, args, core) {
    var list = (gates[name] || []).slice(), i = 0;
    function next() {
      var g = list[i++];
      if (!g) return core.apply(self, args);
      return g.fn.call(self, next, args);
    }
    return next();
  }
  // A broken listener never stops the others; it is reported (console + js/error-log.js) instead of lost
  function hookErr(name, h, e) {
    var where = 'hook ' + name + (h.label ? ' · ' + h.label : '');
    console.error('[' + where + ']', e);
    try { if (typeof window !== 'undefined' && window.__errLog && window.__errLog.caught) window.__errLog.caught(e, where); } catch (x) {}
  }
  function transform(name, fn, label) {
    (transforms[name] = transforms[name] || []).push({ fn: fn, label: label || fn.name || '' });
  }
  function run(name, value) {
    var args = Array.prototype.slice.call(arguments, 2);
    (transforms[name] || []).forEach(function (h) {
      try { var v = h.fn.apply(null, [value].concat(args)); if (v !== undefined) value = v; }
      catch (e) { hookErr(name, h, e); }
    });
    return value;
  }
  function list() {
    var out = {};
    Object.keys(transforms).forEach(function (k) { out[k + ' (transforms)'] = transforms[k].map(function (h) { return h.label || '(anonymous)'; }); });
    Object.keys(after).forEach(function (k) { out[k] = after[k].map(function (h) { return h.label || '(anonymous)'; }); });
    Object.keys(gates).forEach(function (k) { out[k + ' (gates)'] = gates[k].map(function (g) { return g.order + ' ' + (g.label || '(anonymous)'); }); });
    return out;
  }
  return { on: on, emit: emit, gate: gate, pass: pass, transform: transform, run: run, list: list };
})();
