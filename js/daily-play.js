// ═══════════════════════════════════════════════════════════════════════════
// 🎬 Daily Play — every time an athlete opens his program link: the goal of the day in
// 2–3 sentences, then one highlight of HIM (home run, extra-base hit, great catch; strikeout
// for pitchers). One play per day, no repeats until his pool runs out. (Mark, Dec 2026)
//
// Clips come straight from Baseball Savant (his player pages list every batted ball, catch
// opportunity and strikeout with a video id); the video plays from MLB's own clip server —
// nothing is copied. Cleared with the club's video staff (not for profit).
//
// Goal text is written automatically from that day's session; Mark approves or edits it on the
// 🎬 Daily Play page (sidebar). Only approved text reaches the athlete; the clip shows either way.
// Pushed into pb_state.daily of his live/upcoming programs:
//   { v:1, days: { 'YYYY-MM-DD': { text, clip: { id, mp4, title, k } } } }
// Storage (synced): cubs_sc_dp_clips_v1 (pool per athlete), cubs_sc_dp_plan_v1 (day → text/ok/clip),
// cubs_sc_dp_off_v1 (clips Mark removed).
// ═══════════════════════════════════════════════════════════════════════════
var DP_CLIPS = 'cubs_sc_dp_clips_v1', DP_PLAN = 'cubs_sc_dp_plan_v1', DP_OFF = 'cubs_sc_dp_off_v1';
var DP_SAVANT = 'https://baseballsavant.mlb.com';
var DP_DAYS = 14, DP_SHOW = 7, DP_STALE = 7 * 864e5;
var DP_KIND = { hr: { ico: '💣', name: 'Home runs' }, xbh: { ico: '⚡', name: 'Extra-base hits' }, catch: { ico: '🧤', name: 'Great catches' }, k: { ico: '🔥', name: 'Strikeouts' } };
var DP_UI = { day: null, busy: {} };

function dpGet(k) { try { return JSON.parse(localStorage.getItem(k) || '{}') || {}; } catch (e) { return {}; } }
function dpPut(k, v, label) { lsSave(k, JSON.stringify(v), label); }
function dpSyncSoon() { clearTimeout(dpSyncSoon.t); dpSyncSoon.t = setTimeout(function () { if (typeof syncToSupabase === 'function') syncToSupabase(); }, 1500); }
function dpISO(d) { return isoDate(d); }
function dpAdd(iso, n) { var d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return dpISO(d); }
function dpFmt(iso) { return new Date(iso + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }); }
function dpFlip(n) { var p = String(n || '').split(','); return p.length === 2 ? (p[1].trim() + ' ' + p[0].trim()) : String(n || ''); }
function dpPitcher(name) { return typeof apIsPitcher === 'function' ? !!apIsPitcher(name) : false; }
function dpClient(name) { return typeof tvGroupOf === 'function' && tvGroupOf(name) === 'client'; }

// ── Who: athletes on a live or upcoming program ─────────────────────────────
function dpRowsFor(name, iso) {
  return (typeof PROGRAM_ROWS !== 'undefined' ? PROGRAM_ROWS : []).filter(function (r) {
    if (r.athlete !== name || !r.pb) return false;
    var sp = typeof ofSpan === 'function' ? ofSpan(r) : null; return sp && sp.end >= (iso || dpISO(new Date()));
  });
}
function dpAthletes() {
  var t = dpISO(new Date()), seen = {};
  (typeof PROGRAM_ROWS !== 'undefined' ? PROGRAM_ROWS : []).forEach(function (r) { if (r.athlete && dpRowsFor(r.athlete, t).length) seen[r.athlete] = 1; });
  return Object.keys(seen).sort();
}

// ── Clip pool from Savant ───────────────────────────────────────────────────
function dpGrab(html, test) {
  var re = /"play_id"\s*:\s*"[0-9a-f-]{36}"/g, m, out = [], seen = {};
  while ((m = re.exec(html))) {
    var s = html.lastIndexOf('{', m.index), e = html.indexOf('}', m.index);
    try { var o = JSON.parse(html.slice(s, e + 1)); if (!seen[o.play_id] && test(o)) { seen[o.play_id] = 1; out.push(o); } } catch (x) {}
  }
  return out;
}
async function dpText(url) { var r = await fetch(url); if (!r.ok) throw new Error(r.status + ' ' + url); return r.text(); }
async function dpMlbId(name) {
  var pool = dpGet(DP_CLIPS); if (pool[name] && pool[name].id) return pool[name].id;
  var j = await (await fetch('https://statsapi.mlb.com/api/v1/people/search?names=' + encodeURIComponent(name))).json();
  var ppl = (j.people || []).filter(function (p) { return p.id; });
  var p = ppl.find(function (x) { return x.active; }) || ppl[0];
  return p ? p.id : null;
}
// Every HR / XBH / 3–5★ catch / strikeout of his on Savant, merged into his pool
async function dpCollect(name) {
  var id = await dpMlbId(name); if (!id) throw new Error('No MLB player found for ' + name);
  var pit = dpPitcher(name), clips = [];
  if (!pit) {
    var hit = await dpText(DP_SAVANT + '/savant-player/' + id + '?stats=statcast-r-hitting-mlb');
    dpGrab(hit, function (o) { return 'is_hr' in o && (+o.is_hr || +o.is_2b || +o.is_3b); }).forEach(function (o) {
      var hr = +o.is_hr, k = hr ? 'hr' : 'xbh';
      clips.push({ id: o.play_id, k: k, d: o.gd || '', s: (hr ? 100 : +o.is_3b ? 80 : 60) + (+o.dist || 0) / 20 + (+o.ev || 0) / 10,
        t: (hr ? (+o.dist ? o.dist + '-ft ' : '') + 'home run' : (+o.is_3b ? 'Triple' : 'Double')) + (+o.ev ? ' · ' + (+o.ev).toFixed(1) + ' mph' : '') + (o.name ? ' off ' + dpFlip(o.name) : '') });
    });
    var fld = await dpText(DP_SAVANT + '/savant-player/' + id + '?stats=statcast-r-fielding-mlb');
    dpGrab(fld, function (o) { return 'catch_rate' in o && +o.player_id === +id && +o.out === 1 && +o.stars >= 3; }).forEach(function (o) {
      clips.push({ id: o.play_id, k: 'catch', d: '', s: 70 + (+o.stars) * 10, t: o.stars + '★ catch · ' + Math.round(+o.catch_rate * 100) + '% catch probability' });
    });
  } else {
    var pch = await dpText(DP_SAVANT + '/savant-player/' + id + '?stats=statcast-r-pitching-mlb');
    dpGrab(pch, function (o) { return 'ab_num' in o && (+o.so === 1 || /strikeout/.test(o.event || '')); }).forEach(function (o) {
      clips.push({ id: o.play_id, k: 'k', d: o.gd || '', s: 60 + (+o.v || 0) / 5, t: 'Strikeout' + (o.name ? ' of ' + dpFlip(o.name) : '') + (o.pn ? ' · ' + o.pn : '') + (+o.v ? ' ' + (+o.v).toFixed(1) + ' mph' : '') });
    });
  }
  var pool = dpGet(DP_CLIPS), old = (pool[name] && pool[name].clips) || [], by = {};
  old.concat(clips).forEach(function (c) { by[c.id] = Object.assign(by[c.id] || {}, c); });   // keep older seasons
  pool[name] = { id: id, at: new Date().toISOString(), clips: Object.keys(by).map(function (k) { return by[k]; }) };
  dpPut(DP_CLIPS, pool, 'Daily Play · clips');
  return pool[name];
}
// The video file + Savant's own title for one play
async function dpResolve(c) {
  var html = await dpText(DP_SAVANT + '/sporty-videos?playId=' + c.id);
  var mp4 = (html.match(/https:\/\/[^"' ]+\.mp4/) || [])[0] || '';
  var t = ((html.match(/<title>([^<]*)/) || [])[1] || '').replace(/\s*\|.*$/, '').replace(/&#x27;|&#39;/g, '\'').replace(/&amp;/g, '&').trim();
  return { id: c.id, k: c.k, mp4: mp4, title: t || c.t, sub: c.t, at: new Date().toISOString() };
}

// Order: best first, alternating kinds so the days vary (HR, catch, XBH, K …)
function dpOrder(name) {
  var pool = dpGet(DP_CLIPS)[name], off = dpGet(DP_OFF)[name] || {};
  var list = ((pool && pool.clips) || []).filter(function (c) { return !off[c.id]; });
  var groups = {}; list.forEach(function (c) { (groups[c.k] = groups[c.k] || []).push(c); });
  Object.keys(groups).forEach(function (k) { groups[k].sort(function (a, b) { return b.s - a.s; }); });
  var kinds = ['hr', 'catch', 'xbh', 'k'].filter(function (k) { return groups[k]; }), out = [];
  for (var i = 0; kinds.some(function (k) { return groups[k].length > i; }); i++) kinds.forEach(function (k) { if (groups[k][i]) out.push(groups[k][i]); });
  return out;
}

// ── Goal of the day (auto draft) ────────────────────────────────────────────
function dpDayAt(name, iso) {
  var rows = dpRowsFor(name, iso);
  for (var i = 0; i < rows.length; i++) {
    var pb = rows[i].pb;
    for (var wi = 0; wi < (pb.weekData || []).length; wi++) for (var di = 0; di < (pb.weekData[wi].days || []).length; di++) {
      var dt = typeof TC !== 'undefined' && TC.dayDate ? TC.dayDate(pb, wi, di) : null;
      if (dt && dpISO(dt) === iso) return { pb: pb, wk: pb.weekData[wi], day: pb.weekData[wi].days[di], row: rows[i] };
    }
  }
  return null;
}
function dpMain(day, french) {
  var want = french ? 'A' : 'B', found = null;
  (day.blocks || []).forEach(function (b) { if (found || /^(speed|prep|mobility|esd|session-header)$/.test(b.blockType || '')) return; (b.exercises || []).forEach(function (e) { if (!found && e && e.name && e.type !== 'speed' && String(e.pair || '').charAt(0).toUpperCase() === want) found = e.name; }); });
  if (!found) (day.blocks || []).forEach(function (b) { if (found || /^(speed|prep|mobility|esd|session-header)$/.test(b.blockType || '')) return; (b.exercises || []).forEach(function (e) { if (!found && e && e.name && e.type === 'lift' && /squat|deadlift|bench|press|lunge|clean|rdl|pull/i.test(e.name)) found = e.name; }); });
  return found;
}
function dpDraft(name, iso) {
  var x = dpDayAt(name, iso), pit = dpPitcher(name);
  var work = x && typeof TC !== 'undefined' && TC.dayHasWork ? TC.dayHasWork(x.day) : !!(x && x.day && (x.day.blocks || []).length);
  if (!x || !work) return 'Recovery day. Sleep, hydrate and get your mobility in — the work you put in this week sticks when you recover well.';
  var lbl = [x.day.label, x.day.title, x.day.name].join(' ');
  var th = /accel/i.test(lbl) ? 'acc' : /max\s*-?v|top speed|max velocity/i.test(lbl) ? 'maxv' : /agil|change of direction|\bcod\b|decel/i.test(lbl) ? 'agility' : /curv|base ?run/i.test(lbl) ? 'curve' : /esd|condition|aerobic|tempo|bike/i.test(lbl) ? 'esd' : /mobility|recover/i.test(lbl) ? 'mob' : 'lift';
  var phase = (x.pb.mrRules && x.pb.mrRules.phase) || String(x.pb.phase || '').toLowerCase();
  if (/transmut/.test(phase)) phase = 'intensification';
  if (/french/i.test(x.pb.name || '') ) phase = 'french';
  var deload = !!x.wk.isDeload, main = dpMain(x.day, phase === 'french' || !!(x.pb.mrRules && x.pb.mrRules.days === 6));
  var S1 = {
    acc: 'Acceleration day — win your first three steps: push the ground back, stay low and drive out.',
    maxv: 'Max-velocity day — get to top speed and hold it: tall, fast feet, relaxed shoulders.',
    agility: 'Agility day — sharp cuts: plant, sink the hips and re-accelerate.',
    curve: 'Curved-running day — lean into the turn and carry your speed around the base.',
    esd: 'Conditioning day — build the engine that keeps you sharp late in games and late in the season.',
    mob: 'Mobility and recovery day — move well and leave feeling better than you came in.',
    lift: (/upper/i.test(lbl) ? 'Upper-body strength day.' : /lower/i.test(lbl) ? 'Lower-body strength day.' : 'Strength day.')
  }[th];
  var S2 = '';
  if (main && /dynamic effort/i.test(lbl)) S2 = 'The bar is light on purpose — move ' + main + ' as fast as you can on every rep.';
  else if (main && /higher-rep/i.test(lbl)) S2 = 'Lighter weights, higher reps in the lift — clean, controlled work.';
  else if (main && th !== 'esd' && th !== 'mob') S2 = deload ? 'Lighter week on ' + main + ' — move well and leave some in the tank.'
    : phase === 'accumulation' ? main + ' is the main lift — control the way down and own every rep.'
    : phase === 'intensification' ? main + ' goes heavier today — every rep crisp and fast.'
    : phase === 'realization' ? 'Heavy ' + main + ' — fewer reps, full intent on every one.'
    : phase === 'french' ? main + ', then straight into the jumps — move the weight with intent, then explode.'
    : main + ' — quality reps, full intent.';
  var S3 = (pit ? {
    acc: 'That burst is the same drive you put into the mound.', maxv: 'Top-end speed keeps your body robust for a full season.',
    agility: 'That\'s fielding your position off the mound.', curve: 'Athletic, fast and balanced — that carries to every pitch.',
    lift: 'Strength now is velocity and durability all season.'
  } : {
    acc: 'That first-step burst is your jump on a steal and your first step in the field.', maxv: 'That\'s the speed that turns a single into a double.',
    agility: 'Those cuts are your reads and breaks on defense.', curve: 'That\'s first to third and scoring from second.',
    lift: 'Strength you build now is bat speed and durability in-season.'
  })[th] || '';
  return [S1, S2, S3].filter(Boolean).join(' ');   // 2–3 sentences: focus · main lift · why it matters on the field
}

// ── Plan: a goal + a clip for each of the next 14 days ──────────────────────
function dpPlan() { return dpGet(DP_PLAN); }
// A clip only on a training day — recovery / off / mobility days get the goal alone (Mark: don't waste a video)
function dpClipDay(name, iso) {
  var x = dpDayAt(name, iso); if (!x) return false;
  var work = typeof TC !== 'undefined' && TC.dayHasWork ? TC.dayHasWork(x.day) : (x.day.blocks || []).length > 0;
  return !!work && !/recover|mobility|\boff\b|\brest\b/i.test([x.day.label, x.day.title, x.day.name, x.day.type].join(' '));
}
function dpEnsure(name) {
  var plan = dpPlan(), P = plan[name] = plan[name] || {}, t = dpISO(new Date()), changed = false;
  var order = dpOrder(name), used = {};
  Object.keys(P).forEach(function (d) { if (P[d] && P[d].clip && (d < t || dpClipDay(name, d))) used[P[d].clip.id] = d; });
  for (var i = 0; i < DP_DAYS; i++) {
    var d = dpAdd(t, i), e = P[d] = P[d] || {};
    if (!e.ok && !e.edited) { var tx = dpDraft(name, d); if (e.text !== tx) { e.text = tx; changed = true; } }
    if (!dpClipDay(name, d)) { if (e.clip) { delete e.clip; changed = true; } continue; }   // back in the pool
    if (!e.clip && order.length) {
      var next = order.find(function (c) { return !used[c.id]; });
      if (!next) next = order.slice().sort(function (a, b) { return (used[a.id] || '') < (used[b.id] || '') ? -1 : 1; })[0];   // all shown once → oldest first
      e.clip = { id: next.id, k: next.k, title: next.t, sub: next.t, mp4: '' }; used[next.id] = d; changed = true;
    }
  }
  Object.keys(P).forEach(function (d) { if (d < dpAdd(t, -90)) { delete P[d]; changed = true; } });   // keep 90 days of history
  if (changed) dpPut(DP_PLAN, plan, 'Daily Play · plan');
  if (typeof document !== 'undefined') dpBadge();
  return P;
}
// Savant's clip title names the player ("Pete Crow-Armstrong's sliding catch") — a clip that
// doesn't name him is never shown to him
function dpNorm(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
function dpIsHim(name, title) { var last = dpNorm(name).split(/\s+/).pop().replace(/[^a-z-]/g, ''); return !!last && dpNorm(title).indexOf(last) >= 0; }
// Is this clip right for him?  Strikeouts come from HIS pitching page, and Savant often titles them by the batter
// ("Taylor Ward strikes out swinging.") — a strikeout title is enough. A catch must name him AND be a catch
// (his fielding page also lists balls HE hit: "Nico Hoerner lines out to center…"). Hits must name him.
function dpClipOk(name, c) {
  var t = (c && c.title) || ''; if (!c || !c.mp4) return false;
  if (c.k === 'k') return /strikes? out|struck out|called out on strikes|\bK's\b|strikeout|punch(es)? out|fans /i.test(t) || dpIsHim(name, t);
  if (c.k === 'catch') return dpIsHim(name, t) && /catch|grab|robs?|robbed|diving|dives|leaping|leaps|snag|snow-?cone|takes away|track(s|ed)? down|run(s)? down/i.test(t) && !/lines out|flies out|pops out|grounds out|forceout|force out|double play/i.test(t);
  return dpIsHim(name, t) && !/lines out|flies out|pops out|grounds out|forceout|strikes out/i.test(t);
}
async function dpResolveDays(name, n) {
  var t = dpISO(new Date()), changed = false;
  for (var i = 0; i < (n || DP_SHOW); i++) {
    var d = dpAdd(t, i);
    for (var tries = 0; tries < 6; tries++) {
      var plan = dpPlan(), e = (plan[name] || {})[d];
      if (!e || !e.clip) break;
      var fresh = e.clip.mp4 && e.clip.at && Date.now() - new Date(e.clip.at).getTime() < 3 * 864e5;
      var r = e.clip;
      if (!fresh) { try { r = await dpResolve(e.clip); } catch (x) { __errLog.caught(x, 'daily play · clip ' + name); break; } }
      plan = dpPlan(); e = plan[name][d];
      // same video already on another day (Savant reuses one highlight for several pitches) = not OK either
      // (a different play id with the same video = an alias → dropped; the same play again = a pool too short to avoid repeats → fine)
      var dupe = Object.keys(plan[name]).some(function (d2) { var c2 = plan[name][d2] && plan[name][d2].clip; return d2 < d && d2 >= t && c2 && c2.mp4 && c2.id !== r.id && (c2.mp4 === r.mp4 || (c2.title && c2.title === r.title)); });
      if (dpClipOk(name, r) && !dupe) { if (!fresh) { e.clip = r; dpPut(DP_PLAN, plan, 'Daily Play · clips'); changed = true; } break; }
      // not him / no video → never again; this day and the later not-yet-loaded days move up one
      var off = dpGet(DP_OFF); off[name] = off[name] || {}; off[name][e.clip.id] = 1; dpPut(DP_OFF, off, 'Daily Play · clip not him');
      delete e.clip;   // this day gets the next one in line
      Object.keys(plan[name]).forEach(function (d2) { var e2 = plan[name][d2]; if (d2 > d && e2 && e2.clip && !e2.clip.mp4) delete e2.clip; });
      dpPut(DP_PLAN, plan, 'Daily Play · clips'); dpEnsure(name); changed = true;
    }
  }
  return changed;
}
// What his link gets: approved text only; the clip either way
function dpDaily(name) {
  var P = dpPlan()[name] || {}, t = dpISO(new Date()), days = {};
  for (var i = -1; i < DP_DAYS; i++) {
    var d = dpAdd(t, i), e = P[d]; if (!e) continue;
    var o = {}; if (e.ok && e.text) o.text = e.text;
    if (e.clip && e.clip.mp4) o.clip = { id: e.clip.id, mp4: e.clip.mp4, title: e.clip.title, sub: e.clip.sub || '', k: e.clip.k };
    if (o.text || o.clip) days[d] = o;
  }
  return { v: 1, days: days };
}
var _dpPushing = false;
async function dpPush(only) {
  if (_dpPushing) return 0; _dpPushing = true; var sent = 0;
  try {
    var db = typeof getSupaClient === 'function' ? getSupaClient() : null; if (!db) return 0;
    var names = only ? [only] : dpAthletes();
    for (var n = 0; n < names.length; n++) {
      var who = names[n], daily = dpDaily(who), want = JSON.stringify(daily), rows = dpRowsFor(who);
      for (var i = 0; i < rows.length; i++) {
        var row = rows[i]; if (JSON.stringify(row.pb.daily || null) === want) continue;
        var r = await db.from('athlete_programs').select('pb_state').eq('id', row.id).maybeSingle();
        if (r.error || !r.data) continue;
        var pb = typeof r.data.pb_state === 'string' ? JSON.parse(r.data.pb_state) : r.data.pb_state;
        pb.daily = daily;
        var u = await db.from('athlete_programs').update({ pb_state: JSON.stringify(pb) }).eq('id', row.id);
        if (!u.error) { row.pb.daily = daily; sent++; }
      }
    }
  } catch (e) { __errLog.caught(e, 'daily play · push'); }
  finally { _dpPushing = false; }
  return sent;
}
// Background: weekly clip refresh, drafts for 14 days, videos for 7, push
function dpUndropKs() {
  var off = dpGet(DP_OFF), pool = dpGet(DP_CLIPS), n = 0;
  Object.keys(off).forEach(function (a) { var ks = {}; (((pool[a] || {}).clips) || []).forEach(function (c) { if (c.k === 'k') ks[c.id] = 1; });
    Object.keys(off[a]).forEach(function (id) { if (off[a][id] === 1 && ks[id]) { delete off[a][id]; n++; } }); });
  if (n) dpPut(DP_OFF, off, 'Daily Play · restore strikeouts');
  return n;
}
async function dpAuto() {
  if (!dpGet(DP_OFF)._ksRestored) { dpUndropKs(); var o = dpGet(DP_OFF); o._ksRestored = 1; dpPut(DP_OFF, o, 'Daily Play'); }
  var names = dpAthletes(), pool = dpGet(DP_CLIPS);
  for (var i = 0; i < names.length; i++) {
    var n = names[i]; if (dpClient(n)) { dpEnsure(n); continue; }
    if (!pool[n] || !pool[n].at || Date.now() - new Date(pool[n].at).getTime() > DP_STALE) { try { await dpCollect(n); } catch (e) { __errLog.caught(e, 'daily play · collect ' + n); } }
    dpEnsure(n);
    await dpResolveDays(n, DP_SHOW);
  }
  dpSyncSoon();
  var s = await dpPush();
  dpBadge();
  return s;
}
function dpPending() {
  var plan = dpPlan(), t = dpISO(new Date()), n = 0;
  dpAthletes().forEach(function (a) { [t, dpAdd(t, 1)].forEach(function (d) { var e = (plan[a] || {})[d]; if (e && e.text && !e.ok) n++; }); });
  return n;
}
function dpBadge() {
  var b = document.getElementById('dp-badge'); if (!b) return;
  var n = dpPending(); b.textContent = n || ''; b.style.display = n ? '' : 'none';
}
(function () {
  if (typeof document === 'undefined') return;
  var t = null;
  Hooks.on('programs:rowsLoaded', function () { clearTimeout(t); t = setTimeout(function () { dpAuto().catch(function (e) { __errLog.caught(e, 'daily play · auto'); }); }, 15000); }, 'daily play · auto');
  // sidebar: 🎬 Daily Play under Today
  var add = function () {
    if (document.getElementById('nav-dp')) return;
    var inbox = document.querySelector('.sidebar-nav .nav-btn[onclick*="\'inbox\'"]'); if (!inbox) return;
    var b = document.createElement('button'); b.className = 'nav-btn'; b.id = 'nav-dp'; b.setAttribute('data-ico', 'play');
    b.title = 'Goal of the day + a highlight of him, on every athlete\'s link — approve the goals here';
    b.setAttribute('onclick', 'dpOpen()');
    b.innerHTML = 'Daily Play<span id="dp-badge" style="display:none;margin-left:auto;background:#f59e0b;color:#111;border-radius:9px;padding:0 6px;font-size:10px;font-weight:800;"></span>';
    inbox.parentNode.insertBefore(b, inbox.nextSibling);
    dpBadge();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', add); else add();
  Hooks.on('data:loaded', add, 'daily play · nav');
})();

// The day's session as he'll see it — right next to the goal so Mark can write it properly
function dpSessionHTML(x) {
  if (!x) return '<div style="margin-top:6px;padding:8px 10px;border-radius:8px;background:#0b0f1a;color:var(--text3);font-size:11.5px;">No program day — off day or outside his block.</div>';
  var work = typeof TC !== 'undefined' && TC.dayHasWork ? TC.dayHasWork(x.day) : (x.day.blocks || []).length;
  var ph = (x.pb.mrRules && x.pb.mrRules.phase) || x.pb.phase || '';
  ph = { transmutation: 'intensification', french: 'French contrast peak', inseason: 'in-season' }[String(ph).toLowerCase()] || ph;   // builder's names → his
  var wkN = (x.pb.weekData || []).indexOf(x.wk) + 1, wkT = (x.pb.weekData || []).length;
  var head = '<div style="font-size:10.5px;color:var(--text3);margin-bottom:4px;">' + escHtml(x.row.name || '') + ' · Week ' + wkN + ' of ' + wkT
    + (ph ? ' · ' + escHtml(String(ph).charAt(0).toUpperCase() + String(ph).slice(1)) : '') + (x.wk.isDeload ? ' · <b style="color:#93c5fd;">deload</b>' : '') + '</div>';
  if (!work) return '<div style="margin-top:6px;padding:8px 10px;border-radius:8px;background:#0b0f1a;font-size:11.5px;">' + head + '<span style="color:var(--text2);">Rest / off day</span></div>';
  var pc = { A: '#c4b5fd', B: '#5eead4', C: '#fde68a', D: '#f9a8d4', E: '#93c5fd', F: '#fca5a1' };
  var blocks = (x.day.blocks || []).filter(function (b) { return b.blockType !== 'session-header' && (b.exercises || []).some(function (e) { return e && e.name; }); }).map(function (b) {
    var rows = (b.exercises || []).filter(function (e) { return e && e.name && !e.rtpSkip; }).map(function (e) {
      var L = String(e.pair || '').charAt(0).toUpperCase();
      var dose = [e.sets && e.reps ? e.sets + '×' + e.reps : (e.sets ? e.sets + ' sets' : e.reps || ''), e.distance || '', e.pct ? String(e.pct).replace(/%+$/, '') + '%' : '', e.load || '', e.tempo ? 'tempo ' + e.tempo : ''].filter(Boolean).join(' · ');
      return '<div style="display:flex;gap:6px;align-items:baseline;line-height:1.45;">'
        + '<span style="min-width:22px;font-size:10px;font-weight:800;color:' + (pc[L] || 'var(--text3)') + ';">' + escHtml(e.pair || '') + '</span>'
        + '<span style="color:#e2e8f0;">' + escHtml(e.name) + '</span>'
        + (dose ? '<span style="color:var(--text3);margin-left:auto;white-space:nowrap;padding-left:8px;">' + escHtml(dose) + '</span>' : '') + '</div>';
    }).join('');
    return '<div style="margin-top:5px;"><div style="font-size:10px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#a5b4fc;">' + escHtml(b.label || b.blockType || '') + '</div>' + rows + '</div>';
  }).join('');
  return '<div style="margin-top:6px;padding:8px 10px;border-radius:8px;background:#0b0f1a;border:1px solid rgba(255,255,255,.06);font-size:11.5px;">' + head
    + '<div style="font-size:12px;font-weight:700;color:#fff;">' + escHtml(x.day.label || x.day.day || '') + '</div>' + blocks + '</div>';
}

// ── 🎬 Daily Play page ──────────────────────────────────────────────────────
function dpOpen(day) {
  var old = document.getElementById('dp-modal'); if (old) old.remove();
  DP_UI.day = day || DP_UI.day || dpISO(new Date());
  var m = document.createElement('div'); m.id = 'dp-modal';
  m.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.7);z-index:9998;overflow:auto;padding:26px 14px;';
  m.onclick = function (e) { if (e.target === m) m.remove(); };
  document.body.appendChild(m);
  dpAthletes().forEach(dpEnsure);
  dpRender();
  // make sure this day's videos are ready
  (async function () { var any = false; for (var a of dpAthletes()) if (await dpResolveDays(a, DP_SHOW)) any = true; if (any && document.getElementById('dp-modal')) dpRender(); })();
}
function dpRender() {
  var m = document.getElementById('dp-modal'); if (!m) return;
  var t = dpISO(new Date()), day = DP_UI.day, plan = dpPlan(), pool = dpGet(DP_CLIPS), names = dpAthletes();
  var chips = ''; for (var i = 0; i < DP_SHOW; i++) {
    var d = dpAdd(t, i), pend = names.filter(function (a) { var e = (plan[a] || {})[d]; return e && e.text && !e.ok; }).length;
    chips += '<button onclick="dpOpen(\'' + d + '\')" style="padding:6px 11px;border-radius:8px;cursor:pointer;font-size:12px;font-weight:700;border:1px solid ' + (d === day ? '#f59e0b;background:rgba(245,158,11,.15);color:#fbbf24' : 'rgba(255,255,255,.12);background:transparent;color:#cbd5e1') + ';">' + (i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : dpFmt(d).split(',')[0] + ' ' + dpFmt(d).split(' ').slice(-1)[0]) + (pend ? ' <span style="color:#f59e0b;">· ' + pend + '</span>' : ' <span style="color:#4ade80;">✓</span>') + '</button>';
  }
  var cards = names.map(function (a) {
    var e = (plan[a] || {})[day] || {}, P = pool[a], x = dpDayAt(a, day), c = e.clip;
    var cnt = P && P.clips ? (function () { var o = {}; P.clips.forEach(function (q) { o[q.k] = (o[q.k] || 0) + 1; }); return Object.keys(o).map(function (k) { return (DP_KIND[k] || {}).ico + ' ' + o[k]; }).join('  '); })() : (dpClient(a) ? 'private client — no game clips' : 'clips not loaded yet');
    var vid = c && c.mp4 ? '<video src="' + escHtml(c.mp4) + '" muted playsinline controls preload="metadata" style="width:100%;max-height:170px;border-radius:8px;background:#000;"></video>'
      : c ? '<div style="height:90px;border-radius:8px;background:#0b0f1a;display:flex;align-items:center;justify-content:center;color:var(--text3);font-size:11px;">loading video…</div>' : '<div style="padding:12px;border-radius:8px;background:#0b0f1a;color:var(--text3);font-size:11px;text-align:center;">' + (x && !dpClipDay(a, day) ? 'Recovery / off day — no clip, the goal shows on its own' : 'No clip — the goal shows on its own') + '</div>';
    return '<div style="display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:12px;padding:12px;border-radius:12px;background:#121826;border:1px solid ' + (e.ok ? 'rgba(74,222,128,.35)' : 'rgba(255,255,255,.08)') + ';margin-bottom:10px;">'
      + '<div><div style="display:flex;align-items:baseline;gap:8px;"><b style="color:#fff;font-size:14px;">' + escHtml(a) + '</b><span style="font-size:11px;color:var(--text3);">' + escHtml(x ? (x.day.label || x.day.day || '') : 'no session') + '</span>'
      + (e.ok ? '<span style="margin-left:auto;font-size:11px;font-weight:800;color:#4ade80;">✓ Approved</span>' : '<span style="margin-left:auto;font-size:11px;font-weight:800;color:#fbbf24;">Draft — not on his link yet</span>') + '</div>'
      + dpSessionHTML(x)
      + '<textarea id="dp-tx-' + escHtml(a.replace(/\W/g, '')) + '" rows="3" style="width:100%;margin-top:6px;box-sizing:border-box;background:#0b0f1a;border:1px solid rgba(255,255,255,.12);border-radius:8px;color:#e2e8f0;font-family:inherit;font-size:12.5px;line-height:1.5;padding:8px;resize:vertical;">' + escHtml(e.text || '') + '</textarea>'
      + '<div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap;">'
      + '<button onclick="dpApprove(\'' + jsq(a) + '\')" style="padding:5px 12px;border:none;border-radius:6px;background:#16a34a;color:#fff;font-weight:700;font-size:11.5px;cursor:pointer;">' + (e.ok ? 'Save' : '✓ Approve') + '</button>'
      + (e.ok ? '<button onclick="dpUnapprove(\'' + jsq(a) + '\')" style="padding:5px 10px;border:1px solid rgba(255,255,255,.15);border-radius:6px;background:transparent;color:#cbd5e1;font-size:11.5px;cursor:pointer;">Take off his link</button>' : '')
      + '<button onclick="dpRedraft(\'' + jsq(a) + '\')" title="Write it again from today\'s session" style="padding:5px 10px;border:1px solid rgba(255,255,255,.15);border-radius:6px;background:transparent;color:#cbd5e1;font-size:11.5px;cursor:pointer;">↺ Re-write</button></div></div>'
      + '<div>' + vid + '<div style="font-size:11.5px;color:#e2e8f0;margin-top:5px;">' + (c ? (DP_KIND[c.k] || {}).ico + ' ' + escHtml(c.title || '') : '') + '</div>'
      + (c && c.sub && c.sub !== c.title ? '<div style="font-size:10.5px;color:var(--text3);">' + escHtml(c.sub) + '</div>' : '')
      + '<div style="display:flex;gap:6px;margin-top:5px;flex-wrap:wrap;">'
      + (c ? '<button onclick="dpSwap(\'' + jsq(a) + '\',false)" style="padding:3px 9px;border:1px solid rgba(255,255,255,.15);border-radius:6px;background:transparent;color:#cbd5e1;font-size:11px;cursor:pointer;">⏭ Another clip</button>'
        + '<button onclick="dpSwap(\'' + jsq(a) + '\',true)" title="Never use this clip again" style="padding:3px 9px;border:1px solid rgba(248,113,113,.4);border-radius:6px;background:transparent;color:#f87171;font-size:11px;cursor:pointer;">✕ Remove clip</button>' : '')
      + '</div><div style="font-size:10.5px;color:var(--text3);margin-top:4px;">' + cnt + (P && P.at ? ' · updated ' + dpFmt(dpISO(new Date(P.at))) : '') + (P && P.id ? ' · <a href="https://baseballsavant.mlb.com/savant-player/' + P.id + '" target="_blank" style="color:var(--text3);">MLB #' + P.id + '</a> <a href="#" onclick="dpSetId(\'' + jsq(a) + '\');return false;" style="color:var(--text3);">wrong player?</a>' : '') + '</div></div></div>';
  }).join('');
  m.innerHTML = '<div style="max-width:980px;margin:0 auto;background:#0C1018;border:1px solid rgba(255,255,255,.1);border-radius:14px;padding:18px;">'
    + '<div style="display:flex;align-items:center;gap:10px;margin-bottom:6px;"><div style="font-family:\'Bebas Neue\',sans-serif;font-size:26px;letter-spacing:.04em;color:#fff;">🎬 Daily Play</div>'
    + '<button onclick="document.getElementById(\'dp-modal\').remove()" style="margin-left:auto;background:none;border:none;color:#94a3b8;font-size:22px;cursor:pointer;">×</button></div>'
    + '<div style="font-size:12px;color:var(--text2);line-height:1.55;margin-bottom:10px;">Every time an athlete opens his link he sees the goal of the day and one highlight of him — a new one each day. Goals are written from that day\'s session; <b>only approved goals reach his link</b> (the clip shows either way). Clips come from Baseball Savant and refresh every week.</div>'
    + '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:12px;">' + chips
    + '<button onclick="dpApproveAll()" style="margin-left:auto;padding:6px 12px;border:none;border-radius:8px;background:#16a34a;color:#fff;font-weight:800;font-size:12px;cursor:pointer;">✓ Approve all drafts for ' + (day === t ? 'today' : dpFmt(day)) + '</button>'
    + '<button onclick="dpRefresh()" title="Pull everyone\'s clips from Savant again" style="padding:6px 10px;border:1px solid rgba(255,255,255,.15);border-radius:8px;background:transparent;color:#cbd5e1;font-size:12px;cursor:pointer;">↻ Refresh clips</button></div>'
    + '<div id="dp-status" style="font-size:11.5px;color:#93c5fd;min-height:16px;margin-bottom:6px;"></div>'
    + (names.length ? cards : '<div style="color:var(--text3);font-size:12px;">No athletes on a live program.</div>') + '</div>';
}
function dpSay(t) { var s = document.getElementById('dp-status'); if (s) s.textContent = t; }
function dpSet(a, fn) { var plan = dpPlan(), P = plan[a] = plan[a] || {}, e = P[DP_UI.day] = P[DP_UI.day] || {}; fn(e); dpPut(DP_PLAN, plan, 'Daily Play · ' + a); dpSyncSoon(); }
function dpTx(a) { var el = document.getElementById('dp-tx-' + a.replace(/\W/g, '')); return el ? el.value.trim() : ''; }
async function dpAfter(a, msg) { dpRender(); dpBadge(); dpSay('Updating ' + a.split(' ')[0] + '\'s link…'); var n = await dpPush(a); dpSay(msg + (n ? ' · on his link ✓' : '')); }
function dpApprove(a) { var tx = dpTx(a); if (!tx) { alert('Write the goal first'); return; } dpSet(a, function (e) { if (e.text !== tx) e.edited = true; e.text = tx; e.ok = true; }); dpAfter(a, '✓ ' + a + ' approved'); }
function dpUnapprove(a) { dpSet(a, function (e) { e.ok = false; }); dpAfter(a, a + ' — goal taken off his link'); }
function dpRedraft(a) { dpSet(a, function (e) { e.text = dpDraft(a, DP_UI.day); e.ok = false; e.edited = false; }); dpRender(); }
function dpApproveAll() {
  var n = 0; dpAthletes().forEach(function (a) { var tx = dpTx(a); dpSet(a, function (e) { if (tx && !e.ok) { if (e.text !== tx) e.edited = true; e.text = tx; e.ok = true; n++; } }); });
  dpRender(); dpBadge(); dpSay('Updating links…'); dpPush().then(function () { dpSay('✓ ' + n + ' goals approved and on their links'); });
}
async function dpSwap(a, remove) {
  var plan = dpPlan(), e = (plan[a] || {})[DP_UI.day]; if (!e || !e.clip || !dpClipDay(a, DP_UI.day)) return;
  if (remove) { var off = dpGet(DP_OFF); off[a] = off[a] || {}; off[a][e.clip.id] = 2; dpPut(DP_OFF, off, 'Daily Play · removed clip'); }   // 2 = removed by Mark, 1 = dropped automatically
  var used = {}; Object.keys(plan[a]).forEach(function (d) { if (plan[a][d].clip) used[plan[a][d].clip.id] = d; });
  var cur = e.clip.id, cands = dpOrder(a).filter(function (c) { return c.id !== cur; });
  var next = cands.find(function (c) { return !used[c.id]; }) || cands.sort(function (x, y) { return (used[x.id] || '') < (used[y.id] || '') ? -1 : 1; })[0] || null;   // all used → the one shown longest ago
  e.clip = next ? { id: next.id, k: next.k, title: next.t, sub: next.t, mp4: '' } : null;
  dpPut(DP_PLAN, plan, 'Daily Play · clip'); dpRender();
  if (e.clip) { await dpResolveDays(a, DP_SHOW); }
  dpSyncSoon(); dpAfter(a, remove ? 'Clip removed for good' : 'New clip');
}
async function dpRefresh() {
  var names = dpAthletes().filter(function (a) { return !dpClient(a); });
  for (var i = 0; i < names.length; i++) {
    dpSay('Pulling clips from Savant… ' + names[i] + ' (' + (i + 1) + '/' + names.length + ')');
    try { await dpCollect(names[i]); dpEnsure(names[i]); await dpResolveDays(names[i], DP_SHOW); } catch (e) { __errLog.caught(e, 'daily play · refresh ' + names[i]); }
  }
  dpSyncSoon(); dpRender(); dpSay('Updating links…'); var n = await dpPush(); dpSay('✓ Clips refreshed' + (n ? ' · ' + n + ' links updated' : ''));
}

function dpSetId(a) {
  var id = prompt('MLB player ID for ' + a + ' (the number in his Baseball Savant page address):', ''); if (!id || !/^\d{5,7}$/.test(id.trim())) return;
  var pool = dpGet(DP_CLIPS); pool[a] = { id: +id.trim(), at: '', clips: [] }; dpPut(DP_CLIPS, pool, 'Daily Play · MLB id');
  var plan = dpPlan(); Object.keys(plan[a] || {}).forEach(function (d) { if (d >= dpISO(new Date()) && plan[a][d]) delete plan[a][d].clip; }); dpPut(DP_PLAN, plan, 'Daily Play · plan');
  dpRefresh();
}
