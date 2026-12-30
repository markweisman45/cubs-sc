// ═════════════════════════════════════════════════════════════════════════════
// Sports-science core — what counts as a real change, which tests count, and
// how each number is built. Loaded after jump-profile.js; every page reads it.
//
//  Noise band   Each athlete's typical error (TE) per metric, from his own repeat
//               CMJ tests ≤ 10 days apart (≥ 2 trials each): TE = SD(differences)/√2.
//               Fewer than 8 pairs → the roster's median CV% × his mean.
//               Smallest worthwhile change (SWC) = 0.2 × between-athlete SD of
//               this season's means. Band = max(TE, SWC). A change is "real" only
//               when it's bigger than the band.
//  Trials       New VALD syncs store the mean of the 2 best jumps per session
//               (agg 'best2'); older syncs stored each metric's best across trials
//               ('max'). Sessions with a single trial are kept but marked and left
//               out of the noise estimate.
//  Exclusions   Tests the coach excludes (cubs_sc_jump_excl_v1) are removed from
//               JP.data for every page — averages, trends, norms, targets.
//  Context      Each test is tagged from the game log: game day, day after a game,
//               in season, or off-season.
// ═════════════════════════════════════════════════════════════════════════════
var SCI_EXCL_KEY = 'cubs_sc_jump_excl_v1';
var SCI = { cache: null, cacheFor: null, pool: {} };
var SCI_PAIR_DAYS = 10, SCI_MIN_PAIRS = 8, SCI_SWC_F = 0.2;

function sciEsc(s) { return escHtml(s); }   // js/util.js
function sciJsq(s) { return jsq(s); }   // js/util.js
function sciDays(a, b) { return Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5); }
function sciMean(a) { return a.length ? a.reduce(function (s, x) { return s + x; }, 0) / a.length : null; }
function sciSd(a) { if (a.length < 2) return null; var m = sciMean(a); return Math.sqrt(a.reduce(function (s, x) { return s + (x - m) * (x - m); }, 0) / (a.length - 1)); }
function sciMed(a) { if (!a.length) return null; var s = a.slice().sort(function (x, y) { return x - y; }), h = s.length >> 1; return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2; }

// ── How sessions are summarised ──────────────────────────────────────────────
function sciAgg() { return typeof JP !== 'undefined' && JP.data && JP.data.agg === 'best2' ? 'best2' : 'max'; }
function sciAggText(short) {
  return sciAgg() === 'best2' ? (short ? 'mean of best 2 jumps' : 'Each session = mean of his 2 best jumps (by jump height); one-trial sessions use that jump')
    : (short ? 'best value across trials' : 'Each session = best value of each metric across that day\'s trials (older VALD sync) — re-run the VALD bookmark to switch to mean of best 2');
}

// ── Exclusions ───────────────────────────────────────────────────────────────
function sciExclStore() { try { return JSON.parse(localStorage.getItem(SCI_EXCL_KEY) || '{}') || {}; } catch (e) { return {}; } }
function sciExclKey(t) { return t.d + '|' + t.t; }
function sciIsExcl(name, t) { var s = sciExclStore(); return !!(s[name] && s[name][sciExclKey(t)]); }
function sciApplyExcl(D) {
  if (!D || !D.players) return D;
  if (!D.rawPlayers) D.rawPlayers = D.players;
  var s = sciExclStore(), out = {};
  Object.keys(D.rawPlayers).forEach(function (n) {
    var ex = s[n] || {};
    out[n] = (D.rawPlayers[n] || []).filter(function (t) { return !ex[sciExclKey(t)]; });
  });
  D.players = out;
  return D;
}
function sciExclude(name, date, type, why, on) {
  var s = sciExclStore(); s[name] = s[name] || {};
  var k = date + '|' + (type || 'CMJ');
  if (on === false) delete s[name][k]; else s[name][k] = { why: why || 'excluded by coach', at: new Date().toISOString() };
  if (!Object.keys(s[name]).length) delete s[name];
  if (typeof lsSave === 'function') lsSave(SCI_EXCL_KEY, JSON.stringify(s), 'Excluded jump tests'); else localStorage.setItem(SCI_EXCL_KEY, JSON.stringify(s));
  if (typeof syncToSupabase === 'function') setTimeout(syncToSupabase, 800);
  sciRebuild();
  if (typeof showStatus === 'function') showStatus(on === false ? '↩️ Test restored — ' + name + ' ' + date : '🚫 Test excluded everywhere — ' + name + ' ' + date);
}
function sciRebuild() {
  if (typeof JP === 'undefined' || !JP.data) return;
  sciApplyExcl(JP.data);
  if (typeof dfFixVald === 'function') dfFixVald(JP.data);   // keep the hard-coded data fixes (js/data-fixes.js) applied
  if (typeof jpBuild === 'function') JP.rows = jpBuild(JP.data);
  SCI.cache = null; SCI.cacheFor = null; SCI.pool = {};
  Hooks.emit('sci:changed');
}
Hooks.transform('jumps:scale', function (D) { return sciApplyExcl(D); }, 'excluded tests');

// ── Noise: typical error, SWC, band ──────────────────────────────────────────
function sciTests(name, type) {
  var T = (typeof JP !== 'undefined' && JP.data && JP.data.players && JP.data.players[name]) || [];
  return T.filter(function (t) { return t.t === (type || 'CMJ') && t.v; }).slice().sort(function (a, b) { return a.d < b.d ? -1 : 1; });
}
function sciPairs(T, k) {
  var d = [];
  for (var i = 1; i < T.length; i++) {
    var a = T[i - 1], b = T[i];
    if (a.v[k] == null || b.v[k] == null || (a.n != null && a.n < 2) || (b.n != null && b.n < 2)) continue;
    var g = sciDays(a.d, b.d); if (g < 1 || g > SCI_PAIR_DAYS) continue;
    d.push(b.v[k] - a.v[k]);
  }
  return d;
}
function sciOwnTE(name, k, type) {
  var T = sciTests(name, type), d = sciPairs(T, k);
  var vals = T.map(function (t) { return t.v[k]; }).filter(function (v) { return v != null; });
  var mean = sciMean(vals.slice(-60));
  if (d.length < SCI_MIN_PAIRS) return { te: null, pairs: d.length, mean: mean };
  return { te: sciSd(d) / Math.SQRT2, pairs: d.length, mean: mean };
}
function sciSeasonYear() { var d = new Date(), y = d.getFullYear(); return String(d.getMonth() < 2 ? y - 1 : y); }
// Roster pooled CV% and SWC for one metric (cached per data load)
function sciPool(k, type) {
  type = type || 'CMJ';
  var key = k + '|' + type; if (SCI.pool[key]) return SCI.pool[key];
  var names = typeof JP !== 'undefined' && JP.data && JP.data.players ? Object.keys(JP.data.players) : [];
  var cvs = [], tes = [], means = [], y = sciSeasonYear(), py = String(+y - 1);
  names.forEach(function (n) {
    var o = sciOwnTE(n, k, type);
    if (o.te != null && o.mean) { cvs.push(o.te / Math.abs(o.mean) * 100); tes.push(o.te); }
    var T = sciTests(n, type), sv = T.filter(function (t) { return t.d.slice(0, 4) === y && t.v[k] != null; }).map(function (t) { return t.v[k]; });
    if (sv.length < 3) sv = T.filter(function (t) { return t.d.slice(0, 4) === py && t.v[k] != null; }).map(function (t) { return t.v[k]; });
    if (sv.length >= 3) means.push(sciMean(sv));
  });
  var sdB = means.length >= 5 ? sciSd(means) : null;
  return (SCI.pool[key] = { cv: sciMed(cvs), te: sciMed(tes), swc: sdB != null ? SCI_SWC_F * sdB : null, athletes: cvs.length, between: means.length });
}
// { te, swc, band, cv, pairs, src: 'his' | 'roster', mean }
function sciNoise(name, k, type) {
  type = type || 'CMJ';
  if (!SCI.cache || SCI.cacheFor !== (typeof JP !== 'undefined' ? JP.data : null)) { SCI.cache = {}; SCI.pool = {}; SCI.cacheFor = typeof JP !== 'undefined' ? JP.data : null; }
  var ck = name + '|' + k + '|' + type; if (SCI.cache && SCI.cache[ck]) return SCI.cache[ck];
  var own = sciOwnTE(name, k, type), pool = sciPool(k, type), te = own.te, src = 'his';
  if (te == null && pool.cv != null && own.mean) { te = pool.cv / 100 * Math.abs(own.mean); src = 'roster'; }
  if (te == null) te = pool.te;
  var m = typeof jpM === 'function' ? jpM(k) : null;
  if (te == null && m) { te = m.step; src = 'default'; }
  var swc = pool.swc;
  var band = Math.max(te || 0, swc || 0) || (m ? m.step : null);
  var r = { te: te, swc: swc, band: band, cv: te && own.mean ? te / Math.abs(own.mean) * 100 : pool.cv, pairs: own.pairs, src: src, mean: own.mean };
  SCI.cache[ck] = r;
  return r;
}
// Band as % of his mean — for the % change pills
function sciBandPct(name, k, type) { var n = sciNoise(name, k, type); return n && n.band && n.mean ? n.band / Math.abs(n.mean) * 100 : null; }
// 'up' | 'down' | 'flat' for a change (absolute units, signed so + = better)
function sciVerdict(name, k, delta, type) {
  if (delta == null || isNaN(delta)) return 'na';
  var n = sciNoise(name, k, type); if (!n || !n.band) return 'na';
  return delta > n.band ? 'up' : delta < -n.band ? 'down' : 'flat';
}
// "Is it real?" — one label for every change on the dashboard.
// d = change (signed, raw units); band = noise band in the same units (null = no band yet)
// o: { lower: lower is better, unit, dec, short: compact pill, what: 'vs his norm' }
function sciVerdictHTML(d, band, o) {
  o = o || {}; if (d == null || isNaN(d)) return '';
  var dec = o.dec != null ? o.dec : 1, num = (d >= 0 ? '+' : '−') + Math.abs(d).toFixed(dec) + (o.unit || '');
  var good = o.lower ? d < 0 : d > 0, bt = band != null ? '±' + (+band).toFixed(dec) + (o.unit || '') : '';
  if (band == null || !(band > 0)) return '<span class="ap-v ap-v-na" title="' + escHtml((o.what ? o.what + ' · ' : '') + 'No noise band yet, so this change isn\'t judged') + '">' + num + '</span>';
  if (Math.abs(d) <= band) return '<span class="ap-v ap-v-flat" title="' + escHtml((o.what ? o.what + ' · ' : '') + 'Within noise: smaller than ' + bt + ' (the larger of typical error and the smallest worthwhile change), so not a real change') + '">≈ ' + num + (o.short ? '' : ' <i>within noise</i>') + '</span>';
  return '<span class="ap-v ' + (good ? 'ap-v-up' : 'ap-v-down') + '" title="' + escHtml((o.what ? o.what + ' · ' : '') + 'Real ' + (good ? 'gain' : 'drop') + ': bigger than the noise band ' + bt) + '">' + (d > 0 ? '▲ ' : '▼ ') + num + (o.short ? '' : ' <i>real ' + (good ? 'gain' : 'drop') + '</i>') + '</span>';
}
function sciBandText(name, k, type) {
  var n = sciNoise(name, k, type), m = jpM(k); if (!n || !n.band || !m) return '';
  return '±' + jpFmt(m, n.band) + ' ' + (m.unit || '') + ' (' + (n.src === 'his' ? 'his typical error, ' + n.pairs + ' repeat tests' : n.src === 'roster' ? 'roster typical error — he has too few repeat tests' : 'default') + (n.swc && n.swc >= (n.te || 0) ? '; smallest worthwhile change sets it' : '') + ')';
}

// ── Test context from the game log ───────────────────────────────────────────
function sciGameDays(name) {
  var o = {};
  var p = typeof PLAYERS !== 'undefined' && PLAYERS[name];
  ((p && p.recentGames) || []).forEach(function (g) { var d = sciISO(g.date); if (d) o[d] = 1; });
  ((typeof heRunsData !== 'undefined' && heRunsData[name]) || []).forEach(function (r) { var d = sciISO(r.date); if (d) o[d] = 1; });
  return o;
}
function sciISO(s) {
  if (!s) return '';
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return String(s).slice(0, 10);
  var d = typeof safeParseDate === 'function' ? safeParseDate(s) : new Date(s); if (!d || isNaN(d)) return '';
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
function sciAdd(iso, n) { var p = iso.split('-'), d = new Date(+p[0], +p[1] - 1, +p[2]); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
var _sciGD = {};
function sciContext(name, t) {
  var G = _sciGD[name] || (_sciGD[name] = sciGameDays(name)), d = t.d;
  var tag = G[d] ? 'game day' : G[sciAdd(d, -1)] ? 'day after game' : null;
  if (!tag) { var near = false; for (var i = -10; i <= 10 && !near; i++) if (G[sciAdd(d, i)]) near = true; tag = near ? 'in season' : 'off-season'; }
  var tm = t.tm ? new Date(t.tm) : null;
  return { tag: tag, time: tm && !isNaN(tm) ? tm.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : '' };
}
Hooks.on('data:loaded', function () { _sciGD = {}; }, 'sci · game days');

// ── Speed: comparable max-effort runs (same contexts as effort-matched speed) ─
var SCI_SPEED_TYPES = [
  function (r) { return /^batter/i.test(r.pos || '') && /^(gb|bunt)\b/i.test(r.context || ''); },
  function (r) { return /^batter/i.test(r.pos || '') && /\b(2b|3b)\b/i.test(r.context || '') && !/fielder/i.test(r.context || ''); },
  function (r) { return /^(sb|cs)\b/i.test(r.context || ''); },
  function (r) { return /^runner/i.test(r.pos || '') && /(first to third|second to home|first to home|running from (first|second))/i.test(r.context || ''); }
];
function sciComparableRun(r) { return SCI_SPEED_TYPES.some(function (f) { return f(r); }); }

// ── Load summary (leads the In-Season tab; ACWR is context below it) ─────────
function sciLoadSummary(name) {
  if (typeof playerLoadSeries !== 'function') return null;
  var s = playerLoadSeries(name); if (!s || s.first === null) return null;
  var off = typeof isOffseason === 'function' && isOffseason();
  var ref = off ? s.last : _dayKey(loadRefDate(name));
  var sum = function (from, to, f) { var t = 0; for (var i = from; i <= to; i++) { var l = s.byDay[_addDays(ref, -i)]; if (l) t += l[f]; } return t; };
  var he7 = sum(0, 6, 'he'), he7p = sum(7, 13, 'he'), td7 = sum(0, 6, 'td'), td7p = sum(7, 13, 'td');
  var heC = sum(0, 27, 'he') / 4, tdC = sum(0, 27, 'td') / 4;
  var si = null;
  try { if (typeof SI !== 'undefined' && typeof heRunsData !== 'undefined' && heRunsData[name]) si = SI.analyze(heRunsData[name], off ? { today: sciISO(new Date(ref)) } : {}); } catch (e) {}
  return { ref: new Date(ref), off: off, he7: he7, he7p: he7p, td7: td7, td7p: td7p, heC: heC, tdC: tdC, exp7: si ? si.exp7 : null, exp14: si ? si.exp14 : null, daysSinceHi: si ? si.daysSinceHi : null };
}
function sciLoadCardHTML(name) {
  var L = sciLoadSummary(name);
  if (!L) return '<div class="card section-mb" style="padding:12px 14px;font-size:12px;color:var(--text3);">No game load data for this athlete.</div>';
  var f = function (v) { return Math.round(v).toLocaleString(); };
  var chg = function (a, b) { if (!b) return '<span style="color:var(--text3);">—</span>'; var p = (a - b) / b * 100, c = Math.abs(p) > 25 ? '#fbbf24' : 'var(--text2)'; return '<span style="color:' + c + ';font-weight:700;">' + (p >= 0 ? '+' : '') + Math.round(p) + '%</span>'; };
  var of = function (a, c) { return c ? Math.round(a / c * 100) + '% of his usual week' : '—'; };
  var tile = function (lbl, big, sub, sub2) {
    return '<div style="flex:1;min-width:170px;padding:10px 14px;border-radius:10px;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.07);">'
      + '<div style="font-size:9.5px;color:var(--text3);text-transform:uppercase;letter-spacing:.6px;">' + lbl + '</div>'
      + '<div style="font-size:22px;font-weight:800;color:#fff;font-family:\'DM Mono\',monospace;margin-top:2px;">' + big + '</div>'
      + '<div style="font-size:11px;color:var(--text2);">' + sub + '</div>' + (sub2 ? '<div style="font-size:10.5px;color:var(--text3);">' + sub2 + '</div>' : '') + '</div>';
  };
  var end = L.ref.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  return '<div class="card section-mb" id="sci-load" style="padding:14px 16px;">'
    + '<div style="display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;margin-bottom:10px;"><span class="card-title" style="margin:0;">📦 LOAD — WEEK ENDING ' + end.toUpperCase() + '</span>'
    + '<span style="font-size:10.5px;color:var(--text3);">' + (L.off ? 'his last tracked week · ' : '') + 'absolute week-to-week change, his usual (28-day) week and max-velocity exposures lead; ACWR below is context only</span></div>'
    + '<div style="display:flex;gap:10px;flex-wrap:wrap;">'
    + tile('High-effort distance · 7 d', f(L.he7) + ' ft', chg(L.he7, L.he7p) + ' vs previous week (' + f(L.he7p) + ')', of(L.he7, L.heC))
    + tile('Total distance · 7 d', f(L.td7) + ' ft', chg(L.td7, L.td7p) + ' vs previous week (' + f(L.td7p) + ')', of(L.td7, L.tdC))
    + tile('Usual week (28-day avg)', f(L.heC) + ' ft', 'high-effort · ' + f(L.tdC) + ' ft total', 'chronic load')
    + tile('Max-velocity exposures', L.exp7 != null ? L.exp7 + ' <span style="font-size:13px;color:var(--text3);">/ 7 d</span>' : '—', L.exp14 != null ? L.exp14 + ' in 14 days (runs ≥ 90% of his max)' : 'no HE runs', L.daysSinceHi != null ? L.daysSinceHi + ' days since the last one' : '')
    + '</div></div>';
}
Hooks.on('dash:tab', function (tab) {
  if (tab !== 'overview') return;
  var host = document.getElementById('sci-load-host'); if (!host || typeof currentPlayer === 'undefined') return;
  try { host.innerHTML = sciLoadCardHTML(currentPlayer); } catch (e) { host.innerHTML = ''; console.warn('[sci load]', e); }
}, 'load summary');
Hooks.on('player:selected', function () { if (typeof currentDashTab !== 'undefined' && currentDashTab === 'overview') { var host = document.getElementById('sci-load-host'); if (host) try { host.innerHTML = sciLoadCardHTML(currentPlayer); } catch (e) {} } }, 'load summary · follow pick');

// ── Jump Profile: sessions (context, trials, exclude) + training blocks ──────
var SCI_SESS = { all: false };
function sciSessionsCard(name, type) {
  type = type || 'CMJ';
  var raw = ((typeof JP !== 'undefined' && JP.data && JP.data.rawPlayers && JP.data.rawPlayers[name]) || []).filter(function (t) { return t.t === type && t.v && !(typeof dfDropped === 'function' && dfDropped(name, t.d, t.t)) && !(typeof DATA_FIX !== 'undefined' && DATA_FIX.noJumps.indexOf(name) >= 0); }).slice().sort(function (a, b) { return a.d < b.d ? 1 : -1; });
  if (!raw.length) return '';
  var excl = sciExclStore()[name] || {}, list = SCI_SESS.all ? raw : raw.slice(0, 12);
  var keep = raw.filter(function (t) { return !excl[sciExclKey(t)]; });
  var base = function (t) { var prior = keep.filter(function (x) { return x.d < t.d && x.d >= sciAdd(t.d, -90) && x.v.jh != null; }).map(function (x) { return x.v.jh; }); return prior.length >= 3 ? sciMean(prior) : null; };
  var G = '92px 108px 62px 66px 70px 60px 96px 1fr';
  var rows = list.map(function (t) {
    var ex = excl[sciExclKey(t)], ctx = sciContext(name, t), b = base(t), d = b != null && t.v.jh != null ? t.v.jh - b : null, vd = d != null ? sciVerdict(name, 'jh', d, type) : 'na';
    var cv = Array.isArray(t.tj) && t.tj.length >= 2 ? sciSd(t.tj.slice().sort(function (x, y) { return y - x; }).slice(0, 2)) / sciMean(t.tj.slice().sort(function (x, y) { return y - x; }).slice(0, 2)) * 100 : null;
    var trial = t.n == null ? '—' : t.n === 1 ? '<span title="One trial — kept, but left out of his noise estimate" style="color:#fbbf24;">1 ⚠</span>' : t.n + (cv != null && cv > 5 ? ' <span title="His 2 best jumps differ by ' + cv.toFixed(1) + '% — check the session" style="color:#fbbf24;">≠</span>' : '');
    var col = vd === 'up' ? '#4ade80' : vd === 'down' ? '#f87171' : 'var(--text3)';
    return '<div style="display:grid;grid-template-columns:' + G + ';gap:8px;align-items:center;padding:6px 0;border-top:1px solid rgba(255,255,255,.05);font-size:11.5px;' + (ex ? 'opacity:.45;' : '') + '">'
      + '<div style="color:#e2e8f0;font-weight:600;">' + jpFd(t.d).replace(/, \d{4}$/, '') + ' <span style="color:var(--text3);font-weight:400;font-size:10px;">\'' + t.d.slice(2, 4) + '</span></div>'
      + '<div style="color:var(--text2);font-size:10.5px;">' + ctx.tag + (ctx.time ? ' · ' + ctx.time : '') + '</div>'
      + '<div style="text-align:center;">' + trial + '</div>'
      + '<div style="text-align:right;font-family:\'DM Mono\',monospace;color:#fff;' + (ex ? 'text-decoration:line-through;' : '') + '">' + jpFmt(jpM('jh'), t.v.jh) + '</div>'
      + '<div style="text-align:right;font-family:\'DM Mono\',monospace;color:var(--text2);">' + jpFmt(jpM('ppbm'), t.v.ppbm) + '</div>'
      + '<div style="text-align:right;font-family:\'DM Mono\',monospace;color:var(--text2);">' + jpFmt(jpM('rsi'), t.v.rsi) + '</div>'
      + '<div style="text-align:right;font-size:10.5px;font-weight:700;color:' + col + ';">' + (d == null || ex ? '—' : (d >= 0 ? '+' : '−') + Math.abs(d).toFixed(1) + ' cm' + (vd === 'flat' ? ' · noise' : vd === 'up' ? ' · real ▲' : ' · real ▼')) + '</div>'
      + '<div style="text-align:right;"><button onclick="sciExclude(\'' + sciJsq(name) + '\',\'' + t.d + '\',\'' + type + '\',\'excluded by coach\',' + (ex ? 'false' : 'true') + ');renderJumpProfile()" style="padding:2px 9px;border-radius:5px;font-size:10.5px;cursor:pointer;border:1px solid ' + (ex ? 'rgba(96,165,250,.45)' : 'rgba(248,113,113,.4)') + ';background:transparent;color:' + (ex ? '#93c5fd' : '#fca5a5') + ';">' + (ex ? 'Restore' : 'Exclude') + '</button></div></div>';
  }).join('');
  var nEx = raw.length - keep.length;
  return '<div class="card" style="padding:14px 16px;border-radius:12px;grid-column:1/-1;overflow-x:auto;">'
    + '<div style="display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;margin-bottom:4px;"><span style="font-size:15px;">🗂</span><span style="font-size:13px;font-weight:800;color:#fff;">Sessions</span>'
    + '<span style="font-size:10.5px;color:var(--text3);">' + sciAggText(true) + ' · jump-height change vs his 90-day mean, judged against his noise band ' + sciBandText(name, 'jh', type) + (nEx ? ' · ' + nEx + ' excluded' : '') + '</span></div>'
    + '<div style="min-width:720px;"><div style="display:grid;grid-template-columns:' + G + ';gap:8px;font-size:9px;color:var(--text3);text-transform:uppercase;letter-spacing:.5px;padding:2px 0 4px;"><div>Date</div><div>Context</div><div style="text-align:center;">Trials</div><div style="text-align:right;">Jump cm</div><div style="text-align:right;">Pwr W/kg</div><div style="text-align:right;">RSI</div><div style="text-align:right;">vs 90-d</div><div></div></div>'
    + rows + '</div>'
    + (raw.length > 12 ? '<button onclick="SCI_SESS.all=!SCI_SESS.all;renderJumpProfile()" style="margin-top:8px;background:none;border:none;color:#93c5fd;font-size:11px;cursor:pointer;">' + (SCI_SESS.all ? 'Show recent only' : 'Show all ' + raw.length + ' sessions') + '</button>' : '')
    + '<div style="font-size:10px;color:var(--text3);margin-top:6px;line-height:1.5;">Excluding a test removes it from every page: averages, trends, percentiles, spring targets and the noise estimate. ⚠ = one trial · ≠ = his two best jumps differ by more than 5%.</div></div>';
}
// Did the block move it? Tests in the 21 days before a block vs its last 14 days (+7 after)
function sciBlocks(name) {
  var rows = (typeof PROGRAM_ROWS !== 'undefined' ? PROGRAM_ROWS : []).filter(function (r) { return r.athlete === name; });
  var T = sciTests(name, 'CMJ'), out = [];
  rows.forEach(function (r) {
    var sp = typeof ofSpan === 'function' ? ofSpan(r) : null; if (!sp || !sp.start || !sp.end) return;
    var pre = T.filter(function (t) { return t.d < sp.start && t.d >= sciAdd(sp.start, -21); });
    var post = T.filter(function (t) { return t.d >= sciAdd(sp.end, -13) && t.d <= sciAdd(sp.end, 7); });
    var ks = ['jh', 'ppbm', 'rsi'].map(function (k) {
      var a = sciMean(pre.map(function (t) { return t.v[k]; }).filter(function (v) { return v != null; })), b = sciMean(post.map(function (t) { return t.v[k]; }).filter(function (v) { return v != null; }));
      return { k: k, a: a, b: b, d: a != null && b != null ? b - a : null, vd: a != null && b != null ? sciVerdict(name, k, b - a) : 'na' };
    });
    out.push({ name: r.name || 'Block', start: sp.start, end: sp.end, pre: pre.length, post: post.length, ks: ks });
  });
  return out.sort(function (a, b) { return a.start < b.start ? 1 : -1; });
}
function sciBlocksCard(name) {
  var B = sciBlocks(name); if (!B.length) return '';
  var G = '1fr 140px repeat(3,110px)';
  var cell = function (x) {
    var m = jpM(x.k); if (x.d == null) return '<div style="text-align:right;color:var(--text3);font-size:10.5px;">no tests</div>';
    var c = x.vd === 'up' ? '#4ade80' : x.vd === 'down' ? '#f87171' : 'var(--text3)';
    return '<div style="text-align:right;font-family:\'DM Mono\',monospace;font-size:11.5px;"><span style="color:var(--text3);">' + jpFmt(m, x.a) + '→</span><span style="color:#fff;">' + jpFmt(m, x.b) + '</span> <span style="color:' + c + ';font-weight:700;">' + (x.vd === 'up' ? '▲' : x.vd === 'down' ? '▼' : '·') + '</span></div>';
  };
  return '<div class="card" style="padding:14px 16px;border-radius:12px;grid-column:1/-1;overflow-x:auto;">'
    + '<div style="display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;margin-bottom:4px;"><span style="font-size:15px;">🧪</span><span style="font-size:13px;font-weight:800;color:#fff;">Did the block move it?</span>'
    + '<span style="font-size:10.5px;color:var(--text3);">mean of tests in the 3 weeks before each block → its last 2 weeks (+1 week after) · ▲▼ = bigger than his noise band, · = within noise</span></div>'
    + '<div style="min-width:640px;"><div style="display:grid;grid-template-columns:' + G + ';gap:10px;font-size:9px;color:var(--text3);text-transform:uppercase;letter-spacing:.5px;padding:2px 0 4px;"><div>Block</div><div>Dates · tests</div><div style="text-align:right;">Jump height</div><div style="text-align:right;">Peak power/BM</div><div style="text-align:right;">RSI-mod</div></div>'
    + B.map(function (b) {
      return '<div style="display:grid;grid-template-columns:' + G + ';gap:10px;align-items:center;padding:7px 0;border-top:1px solid rgba(255,255,255,.05);">'
        + '<div style="font-size:12px;color:#e2e8f0;font-weight:600;">' + sciEsc(b.name) + '</div>'
        + '<div style="font-size:10.5px;color:var(--text3);">' + jpFd(b.start).replace(/, \d{4}$/, '') + ' – ' + jpFd(b.end).replace(/, \d{4}$/, '') + ' · ' + b.pre + ' / ' + b.post + '</div>'
        + b.ks.map(cell).join('') + '</div>';
    }).join('') + '</div></div>';
}
Hooks.transform('jumps:athleteHTML', function (h, name) {
  var add = sciSessionsCard(name, JP.type) + (JP.type === 'CMJ' ? sciBlocksCard(name) : '');
  if (!add) return h;
  var i = h.lastIndexOf('</div>'); return i > 0 ? h.slice(0, i) + add + h.slice(i) : h + add;
}, 'sessions + training blocks');

// ── Methods & data dictionary ────────────────────────────────────────────────
var SCI_DICT = [
  { g: 'Force plate (VALD ForceDecks)', items: [
    ['CMJ', 'Countermovement jump, hands on hips. Kept separate from ABCMJ (arm swing).'],
    ['Session value', null],
    ['Jump height', 'Impulse-momentum method (VALD "Jump Height (Imp-Mom)"), cm. Same method as the MLB norms.'],
    ['Peak power / BM', 'Peak concentric power ÷ body mass, W/kg.'],
    ['RSI-modified', 'Jump height ÷ contraction time, m/s — explosiveness.'],
    ['Flight : contraction time', 'Strategy: how quickly he produces the jump.'],
    ['Eccentric decel RFD / BM', 'How fast force rises while braking the countermovement, N/s/kg.'],
    ['Asymmetry', 'Left vs right % for concentric impulse, eccentric decel impulse, landing force (median of last 5 tests).'],
    ['MLB %ile', 'Against the VALD 2025 MLB Report for his position group (5th–95th percentiles, linear between). VALD\'s report doesn\'t state its trial rule; comparing a mean-of-best-2 session is the conservative choice.'],
    ['Body weight', 'From the force plate at each test.']
  ] },
  { g: 'Running (Hawk-Eye HE runs)', items: [
    ['Top speed', 'Peak speed on a high-effort run, ft/s.'],
    ['Comparable max efforts', 'Ground balls / bunts to 1st, extra-base hits, steals, 1st→3rd / scoring. Used for effort-matched speed and the top-speed trend so a jog on a line drive doesn\'t look like a slowdown.'],
    ['His max', 'Mean of his top 3 runs in the previous 12 months.'],
    ['Max-velocity exposure', 'A run at ≥ 90% of his max. Days since the last one and count per 7 / 14 days.']
  ] },
  { g: 'Load', items: [
    ['High-effort / total distance', 'Game tracking, ft per day. Week = 7 days ending on the last tracked day.'],
    ['Usual week (chronic)', '28-day total ÷ 4.'],
    ['Week-to-week change', 'This 7 days vs the previous 7, absolute and %. This is the primary load signal.'],
    ['ACWR (EWMA 7:28)', 'Context only. Ratios inflate when chronic load is low, share data between the two windows and have weak injury-prediction evidence. Not scored in the off-season.'],
    ['Monotony / strain', 'Foster: weekly mean ÷ SD of daily load; strain = weekly load × monotony. Descriptive, not readiness.'],
    ['Session RPE load', 'Athlete-reported RPE × minutes from his program page.']
  ] },
  { g: 'Strength (1RM)', items: [
    ['Loads', '% loads use his tested 1RM. They never change on their own from what he logs.'],
    ['Estimated 1RM', 'Epley (weight × (1 + reps/30)), best set of the session, real strength lifts only (no throws, jumps, isometrics, band / rehab work).'],
    ['When the Inbox suggests a new 1RM', 'Only from a session outside a deload week where he lifted 10%+ off the prescribed weight, and the estimate is 5%+ from his 1RM. At the prescribed weight he did what was written, so the 1RM stands. One suggestion per lift; it changes nothing until you tap Save as 1RM. Saving also updates that lift on the days he has left in his program.'],
    ['Sets filled by the end-of-day auto-log', 'Ignored — they are the prescription, not what he did.']
  ] },
  { g: 'Deciding what\'s real', items: [
    ['Typical error (TE)', 'His own test-to-test noise: SD of differences between his repeat CMJs ≤ ' + SCI_PAIR_DAYS + ' days apart (both with 2+ trials) ÷ √2. Needs ' + SCI_MIN_PAIRS + '+ pairs; otherwise the roster median CV% × his mean.'],
    ['Smallest worthwhile change (SWC)', SCI_SWC_F + ' × between-athlete SD of this season\'s means.'],
    ['Noise band', 'max(TE, SWC). Changes inside it are shown as noise (grey); outside it as real (green / red).'],
    ['Season comparisons', 'Season mean vs season mean (not best vs best).'],
    ['Spring targets', 'Off-season mean vs target. "Close" = within his noise band.']
  ] }
];
function sciMethodsHTML() {
  var keys = ['jh', 'ppbm', 'rsi', 'ftct', 'edrfd', 'cppbm', 'cpf', 'vto'];
  var rel = keys.map(function (k) {
    var m = jpM(k), P = sciPool(k, 'CMJ'); if (!m) return '';
    var ratio = P.te && P.swc ? P.te / P.swc : null;
    var verdict = ratio == null ? '—' : ratio <= 1 ? '<span style="color:#4ade80;font-weight:700;">Good</span> — can see a worthwhile change in one test' : ratio <= 2 ? '<span style="color:#fbbf24;font-weight:700;">OK</span> — average 2–3 tests before calling it' : '<span style="color:#f87171;font-weight:700;">Noisy</span> — trend only';
    return '<tr><td style="padding:6px 8px;color:#fff;">' + sciEsc(m.label) + '</td><td style="padding:6px 8px;text-align:right;font-family:\'DM Mono\',monospace;">' + (P.cv != null ? P.cv.toFixed(1) + '%' : '—') + '</td>'
      + '<td style="padding:6px 8px;text-align:right;font-family:\'DM Mono\',monospace;">' + (P.te != null ? jpFmt(m, P.te) + ' ' + m.unit : '—') + '</td><td style="padding:6px 8px;text-align:right;font-family:\'DM Mono\',monospace;">' + (P.swc != null ? jpFmt(m, P.swc) + ' ' + m.unit : '—') + '</td>'
      + '<td style="padding:6px 8px;text-align:right;color:var(--text3);">' + P.athletes + '</td><td style="padding:6px 8px;font-size:11px;">' + verdict + '</td></tr>';
  }).join('');
  var all = [], one = 0, two = 0, three = 0;
  if (typeof JP !== 'undefined' && JP.data && JP.data.players) Object.keys(JP.data.players).forEach(function (n) { JP.data.players[n].forEach(function (t) { if (t.t !== 'CMJ') return; all.push(t); if (t.n === 1) one++; else if (t.n === 2) two++; else if (t.n >= 3) three++; }); });
  var pct = function (x) { return all.length ? Math.round(x / all.length * 100) + '%' : '—'; };
  var ex = sciExclStore(), exList = [];
  Object.keys(ex).forEach(function (n) { Object.keys(ex[n]).forEach(function (k) { var p = k.split('|'); exList.push({ n: n, d: p[0], t: p[1], why: ex[n][k].why }); }); });
  var th = 'padding:6px 8px;font-size:9.5px;color:var(--text3);text-transform:uppercase;letter-spacing:.5px;text-align:left;border-bottom:1px solid var(--border);';
  return '<div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px;margin-bottom:6px;"><div style="font-family:\'Bebas Neue\',sans-serif;font-size:28px;letter-spacing:1px;color:#fff;">📖 Methods &amp; metrics</div>'
    + '<button onclick="document.getElementById(\'sci-methods\').remove()" style="background:none;border:none;color:var(--text3);font-size:20px;cursor:pointer;">✕</button></div>'
    + '<div style="font-size:12px;color:var(--text2);margin-bottom:14px;">How every number on the dashboard is built and when a change counts as real.</div>'
    + '<div class="card" style="padding:12px 14px;margin-bottom:12px;' + (sciAgg() === 'best2' ? '' : 'border-color:rgba(251,191,36,.45);') + '"><b style="color:#fff;">Session rule:</b> <span style="color:var(--text2);">' + sciEsc(sciAggText()) + '.</span>'
    + '<div style="font-size:11.5px;color:var(--text3);margin-top:4px;">CMJ sessions on file: ' + all.length + ' · 1 trial ' + pct(one) + ' · 2 trials ' + pct(two) + ' · 3+ trials ' + pct(three) + '. Protocol: 3 trials per session; report the mean of the 2 best.</div>'
    + (sciAgg() === 'best2' ? '' : '<div style="font-size:11.5px;color:#fbbf24;margin-top:6px;">To switch: Testing → Jumps → "How to read this · how to update" → drag the new VALD bookmark to your bar (replace the old one), then run it once on VALD Hub.</div>') + '</div>'
    + '<div class="card" style="padding:12px 14px;margin-bottom:12px;overflow-x:auto;"><div style="font-size:13px;font-weight:800;color:#fff;margin-bottom:2px;">Reliability — CMJ, roster</div><div style="font-size:11px;color:var(--text3);margin-bottom:6px;">Median across athletes with ' + SCI_MIN_PAIRS + '+ repeat tests. TE ≤ SWC means one test can show a worthwhile change.</div>'
    + '<table style="width:100%;border-collapse:collapse;font-size:12px;color:var(--text2);"><tr><th style="' + th + '">Metric</th><th style="' + th + 'text-align:right;">CV</th><th style="' + th + 'text-align:right;">Typical error</th><th style="' + th + 'text-align:right;">SWC</th><th style="' + th + 'text-align:right;">Athletes</th><th style="' + th + '">Read</th></tr>' + rel + '</table></div>'
    + SCI_DICT.map(function (g) {
      return '<div class="card" style="padding:12px 14px;margin-bottom:12px;"><div style="font-size:13px;font-weight:800;color:#fff;margin-bottom:6px;">' + g.g + '</div>'
        + g.items.map(function (it) { return '<div style="display:grid;grid-template-columns:200px 1fr;gap:12px;padding:5px 0;border-top:1px solid rgba(255,255,255,.05);font-size:12px;"><div style="color:#e2e8f0;font-weight:600;">' + sciEsc(it[0]) + '</div><div style="color:var(--text2);">' + sciEsc(it[1] == null ? sciAggText() + '.' : it[1]) + '</div></div>'; }).join('') + '</div>';
    }).join('')
    + '<div class="card" style="padding:12px 14px;"><div style="font-size:13px;font-weight:800;color:#fff;margin-bottom:6px;">Excluded tests (' + exList.length + ')</div>'
    + (exList.length ? exList.map(function (x) { return '<div style="display:flex;justify-content:space-between;gap:10px;padding:5px 0;border-top:1px solid rgba(255,255,255,.05);font-size:12px;"><span><b style="color:#fff;">' + sciEsc(x.n) + '</b> · ' + x.d + ' ' + x.t + ' <span style="color:var(--text3);">— ' + sciEsc(x.why) + '</span></span><button onclick="sciExclude(\'' + sciJsq(x.n) + '\',\'' + x.d + '\',\'' + x.t + '\',\'\',false);sciOpenMethods()" style="padding:2px 9px;border-radius:5px;font-size:10.5px;cursor:pointer;border:1px solid rgba(96,165,250,.45);background:transparent;color:#93c5fd;">Restore</button></div>'; }).join('')
      : '<div style="font-size:12px;color:var(--text3);">None. Exclude a test from Testing → Jumps → Sessions, or from Data Check.</div>') + '</div>';
}
function sciOpenMethods() {
  var go = function () {
    var m = document.getElementById('sci-methods');
    if (!m) { m = document.createElement('div'); m.id = 'sci-methods'; m.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.65);z-index:9998;overflow:auto;padding:30px 16px;'; m.onclick = function (e) { if (e.target === m) m.remove(); }; document.body.appendChild(m); }
    m.innerHTML = '<div style="background:var(--bg2,#0f172a);border:1px solid var(--border2);border-radius:14px;max-width:980px;margin:0 auto;padding:20px 22px;">' + sciMethodsHTML() + '</div>';
  };
  if (typeof JP !== 'undefined' && !JP.data && typeof jpLoad === 'function') jpLoad().then(go).catch(go); else go();
}
