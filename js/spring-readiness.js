// ═════════════════════════════════════════════════════════════════════════════
// Spring Readiness — one row per roster player: his off-season targets, where he
// is now, the gap, and days until he reports.
//   Targets  the published Year in Review targets for this off-season; when none
//            are published, the page's suggested goals (marked "suggested").
//   Now      off-season average of his CMJ tests since the season ended (the targets
//            are season averages, so like is compared with like), latest best below.
//            Body weight: latest VALD weight.
//   Status   Met · Close (within normal test-to-test change) · Behind · Needs test.
//            Goals checked in season (sprint speed, HE runs) are listed, not scored.
//   Report   pitchers & catchers / position players — editable, synced.
// ═════════════════════════════════════════════════════════════════════════════
var SR_KEY = 'cubs_sc_spring_v1';
var SR = { grp: 'all', open: {}, loading: false, fetched: false };
// 2027 dates aren't announced yet: estimates from 2026 (Feb 11 / Feb 16), edit when they are
var SR_DEFAULT = { pc: '2027-02-10', pp: '2027-02-15', est: true };
var SR_METRICS = [   // goal text → metric
  { re: /concentric/i, k: 'cppbm', unit: 'W/kg', dec: 1, step: 2 },
  { re: /peak power/i, k: 'ppbm', unit: 'W/kg', dec: 1, step: 2 },
  { re: /rsi/i, k: 'rsi', unit: 'm/s', dec: 2, step: 0.04 },
  { re: /jump height|cmj/i, k: 'jh', unit: 'cm', dec: 1, step: 1.5 },
  { re: /^body weight$/i, k: 'bw', unit: 'lb', dec: 0, step: 3 }
];
var SR_COL = { met: '#4ade80', close: '#fbbf24', behind: '#f87171', test: '#60a5fa', none: '#64748b', season: '#94a3b8' };
var SR_TXT = { met: 'Met', close: 'Close', behind: 'Behind', test: 'Needs test', season: 'In-season check' };

function srEsc(s) { return escHtml(s); }   // js/util.js
function srJsq(s) { return jsq(s); }   // js/util.js
function srISO(d) { d = d || new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function srFmt(iso) { if (!iso) return ''; var p = iso.split('-'); return ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][+p[1] - 1] + ' ' + (+p[2]); }
function srDays(a, b) { return Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5); }
function srDates() { try { return Object.assign({}, SR_DEFAULT, JSON.parse(localStorage.getItem(SR_KEY) || '{}')); } catch (e) { return Object.assign({}, SR_DEFAULT); } }
function srSetDate(k, v) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return;
  var d = srDates(); d[k] = v; d.est = false;
  if (typeof lsSave === 'function') lsSave(SR_KEY, JSON.stringify(d), 'Spring report dates'); else localStorage.setItem(SR_KEY, JSON.stringify(d));
  if (typeof syncToSupabase === 'function') setTimeout(syncToSupabase, 800);
  renderSpringReadiness();
}
// The off-season starts when the season ends — Oct 1 of the season in review
function srSeasonYear() { return typeof yrYears === 'function' ? yrYears()[2] : String(new Date().getFullYear() - (new Date().getMonth() < 3 ? 1 : 0)); }
function srOffStart() { return srSeasonYear() + '-10-01'; }

// "≥ 68.2 W/kg" · "≤ 4.30 s" · "≈ 202 (±2) lb"
function srParseTarget(s) {
  var m = String(s || '').match(/(≥|>=|≤|<=|≈|~|=)?\s*(-?\d+(?:\.\d+)?)(?:\s*\(\s*±\s*(\d+(?:\.\d+)?)\s*\))?/);
  if (!m) return null;
  var op = m[1] === '≤' || m[1] === '<=' ? 'le' : m[1] === '≈' || m[1] === '~' || m[1] === '=' || m[3] ? 'eq' : 'ge';
  return { op: op, v: parseFloat(m[2]), tol: m[3] ? parseFloat(m[3]) : null };
}
function srMetricFor(goal) { var g = String(goal || '').trim(); return SR_METRICS.find(function (x) { return x.re.test(g); }) || null; }
function srInSeason(by, goal) { return /in-season|next season|season\)/i.test(by || '') || /through the season|2nd half/i.test(goal || ''); }

// Off-season tests for one metric: average since the season ended + latest
function srNow(name, k) {
  var T = (typeof JP !== 'undefined' && JP.data && JP.data.players && JP.data.players[name]) || [], from = srOffStart();
  var pts = T.filter(function (t) { return t.d >= from && t.v && t.v[k] != null && (k === 'bw' || t.t === 'CMJ'); })
    .sort(function (a, b) { return a.d < b.d ? -1 : 1; }).map(function (t) { return { d: t.d, v: t.v[k] }; });
  if (!pts.length) return null;
  var last = pts[pts.length - 1];
  return { avg: pts.reduce(function (s, p) { return s + p.v; }, 0) / pts.length, n: pts.length, latest: last };
}
// band = his noise band for this metric (js/sci.js); falls back to the metric's usual test-to-test change
function srScore(t, m, v, band) {
  if (v == null) return 'test';
  var b = band != null ? band : m.step;
  if (t.op === 'eq') { var tol = t.tol != null ? t.tol : b, off = Math.abs(v - t.v); return off <= tol ? 'met' : off <= tol + m.step ? 'close' : 'behind'; }
  var gap = t.op === 'ge' ? t.v - v : v - t.v;
  return gap <= 0 ? 'met' : gap <= b ? 'close' : 'behind';
}

// One player's targets, scored
function srTargets(name) {
  var st = typeof yrStore === 'function' ? yrStore() : {}, rec = (st[name] && st[name][srSeasonYear()]) || {};
  var src = 'published', list = ((rec.pub && rec.pub.targets) || []).filter(function (t) { return t && t.goal; });
  if (!list.length) {
    src = 'suggested';
    try { list = (typeof yrSuggest === 'function' ? yrSuggest(name) : []).map(function (s) { return { goal: s.m.label, target: s.txt + (s.m.unit && s.m.unit !== '%' ? ' ' + s.m.unit : ''), by: s.m.by }; }); } catch (e) { list = []; }
  }
  var out = list.map(function (g) {
    var m = srMetricFor(g.goal), t = srParseTarget(g.target), season = srInSeason(g.by, g.goal);
    if (season || !m || !t) return { goal: g.goal, target: g.target, by: g.by, status: 'season', m: m };
    var now = srNow(name, m.k), v = now ? (m.k === 'bw' ? now.latest.v : now.avg) : null;
    var band = m.k !== 'bw' && typeof sciNoise === 'function' ? (sciNoise(name, m.k, 'CMJ') || {}).band : null;
    return { goal: g.goal, target: g.target, by: g.by, m: m, t: t, now: now, v: v, band: band, status: srScore(t, m, v, band),
      gap: v == null ? null : t.op === 'eq' ? v - t.v : t.op === 'ge' ? t.v - v : v - t.v };
  });
  return { src: src, list: out, pubAt: rec.pub && rec.pub.at };
}
function srPlayerStatus(T) {
  var s = T.list.filter(function (x) { return x.status !== 'season'; });
  if (!s.length) return { k: 'none', txt: T.list.length ? 'In-season goals only' : 'No targets' };
  if (s.some(function (x) { return x.status === 'test'; }) && !s.some(function (x) { return x.status === 'behind'; })) return { k: 'test', txt: 'Needs test' };
  if (s.some(function (x) { return x.status === 'behind'; })) return { k: 'behind', txt: 'Behind' };
  if (s.some(function (x) { return x.status === 'close'; })) return { k: 'close', txt: 'On track' };
  return { k: 'met', txt: 'Ready' };
}
function srRow(name) {
  var p = (typeof PLAYERS !== 'undefined' && PLAYERS[name]) || {};
  var grp = typeof tvGroupOf === 'function' ? tvGroupOf(name) : 'position';
  var T = srTargets(name), S = srPlayerStatus(T), st = null;
  try { st = typeof ofStats === 'function' ? ofStats(name) : null; } catch (e) {}
  var cmj = srNow(name, 'jh');
  var last = (typeof JP !== 'undefined' && JP.data && JP.data.players && JP.data.players[name] || []).filter(function (t) { return t.t === 'CMJ'; }).map(function (t) { return t.d; }).sort().pop() || null;
  var pain = typeof tvPain === 'function' ? tvPain(name) : null;
  return { name: name, p: p, grp: grp, T: T, S: S, st: st, lastTest: last, offTests: cmj ? cmj.n : 0, pain: pain };
}

function srOpenYear(name) {
  if (typeof selectPlayer === 'function') selectPlayer(name);
  if (typeof enterApp === 'function') enterApp('dashboard');
  var b = document.querySelector('#dashTabs .tab-btn[onclick*="\'review\'"]'); if (b && typeof switchDashTab === 'function') switchDashTab('review', b);
}
function srToggle(name) { SR.open[name] = !SR.open[name]; renderSpringReadiness(); }
function srSetGrp(g) { SR.grp = g; renderSpringReadiness(); }

function renderSpringReadiness() {
  var el = document.getElementById('page-spring'); if (!el) return;
  if (!SR.fetched && !SR.loading) {
    SR.loading = true;
    Promise.all([
      typeof loadProgramRows === 'function' ? loadProgramRows().catch(function () {}) : null,
      typeof JP !== 'undefined' && !JP.data && typeof jpLoad === 'function' ? jpLoad().catch(function () {}) : null,
      typeof VA !== 'undefined' && !(VA.data && VA.data.D) && typeof vaLoad === 'function' ? vaLoad().catch(function () {}) : null
    ]).then(function () { SR.loading = false; SR.fetched = true; renderSpringReadiness(); });
  }
  var D = srDates(), today = srISO();
  var names = typeof PLAYERS !== 'undefined' ? Object.keys(PLAYERS).filter(function (n) { return typeof isTeamAthlete === 'function' ? isTeamAthlete(n) : !PLAYERS[n].inactive; }) : [];
  var rows = names.map(srRow).filter(function (r) { return SR.grp === 'all' || r.grp === SR.grp; });
  var order = { behind: 0, test: 1, close: 2, none: 3, met: 4 };
  rows.sort(function (a, b) { return order[a.S.k] - order[b.S.k] || a.name.localeCompare(b.name); });
  var cnt = function (k) { return rows.filter(function (r) { return r.S.k === k; }).length; };
  var dPC = srDays(today, D.pc), dPP = srDays(today, D.pp);
  var tile = function (n, lbl, col, sub) {
    return '<div style="background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.08);border-radius:10px;padding:10px 14px;min-width:120px;">'
      + '<div style="font-size:22px;font-weight:800;color:' + col + ';font-family:\'DM Mono\',monospace;line-height:1.1;">' + n + '</div>'
      + '<div style="font-size:11px;color:var(--text2);margin-top:2px;">' + lbl + '</div>' + (sub ? '<div style="font-size:10px;color:var(--text3);">' + sub + '</div>' : '') + '</div>';
  };
  var dateIn = function (k, lbl, days) {
    return '<label style="display:flex;flex-direction:column;gap:3px;font-size:10px;color:var(--text3);text-transform:uppercase;letter-spacing:.5px;">' + lbl
      + '<span style="display:flex;align-items:center;gap:8px;"><input type="date" value="' + D[k] + '" onchange="srSetDate(\'' + k + '\',this.value)" style="background:var(--bg3);border:1px solid var(--border2);border-radius:6px;color:var(--text);padding:4px 6px;font-size:12px;">'
      + '<b style="font-size:13px;color:#fff;text-transform:none;letter-spacing:0;">' + (days >= 0 ? days + ' days' : 'reported') + '</b></span></label>';
  };
  var chip = function (v, l) { return '<button onclick="srSetGrp(\'' + v + '\')" style="padding:5px 12px;border-radius:7px;border:1px solid ' + (SR.grp === v ? 'rgba(255,106,19,.5)' : 'var(--border)') + ';background:' + (SR.grp === v ? 'rgba(255,106,19,.12)' : 'transparent') + ';color:' + (SR.grp === v ? '#fff' : 'var(--text2)') + ';font-size:12px;cursor:pointer;">' + l + '</button>'; };
  var th = 'padding:8px 10px;font-size:10px;color:var(--text3);text-transform:uppercase;letter-spacing:.05em;text-align:left;white-space:nowrap;border-bottom:1px solid var(--border);';
  var td = 'padding:9px 10px;font-size:12px;border-bottom:1px solid rgba(255,255,255,.05);vertical-align:top;';
  var fmtV = function (m, v) { return v == null ? '—' : (+v).toFixed(m.dec); };
  var body = rows.map(function (r) {
    var scored = r.T.list.filter(function (x) { return x.status !== 'season'; }), seasonN = r.T.list.length - scored.length;
    var pills = scored.map(function (x) {
      return '<span title="' + srEsc(x.goal + ' ' + x.target + ' — ' + SR_TXT[x.status]) + '" style="display:inline-flex;align-items:center;gap:4px;margin:0 4px 4px 0;padding:2px 8px;border-radius:10px;font-size:10.5px;font-weight:700;background:' + SR_COL[x.status] + '1f;color:' + SR_COL[x.status] + ';border:1px solid ' + SR_COL[x.status] + '55;">'
        + srEsc(x.goal.replace(/^CMJ /, '')) + '</span>';
    }).join('') + (seasonN ? '<span style="font-size:10px;color:var(--text3);">+' + seasonN + ' in-season</span>' : '');
    var detail = SR.open[r.name] ? '<tr><td colspan="6" style="padding:0 10px 12px 36px;border-bottom:1px solid rgba(255,255,255,.05);">'
      + '<table style="width:100%;border-collapse:collapse;margin-top:2px;"><tr>' + ['Goal', 'Target', 'Off-season avg', 'Latest test', 'Gap', 'Status'].map(function (h) { return '<th style="' + th + 'font-size:9.5px;padding:5px 8px;">' + h + '</th>'; }).join('') + '</tr>'
      + r.T.list.map(function (x) {
        var c = SR_COL[x.status], m = x.m;
        var avg = x.now && m.k !== 'bw' ? fmtV(m, x.now.avg) + ' <span style="color:var(--text3);font-size:10px;">' + x.now.n + ' test' + (x.now.n === 1 ? '' : 's') + '</span>' : '—';
        var lb = x.now ? fmtV(m, x.now.latest.v) + ' <span style="color:var(--text3);font-size:10px;">· ' + srFmt(x.now.latest.d) + '</span>' : '—';
        var gap = x.gap == null ? '—' : x.status === 'met' ? '<span style="color:' + c + ';">✓</span>' : (x.t.op === 'eq' ? (x.gap > 0 ? '+' : '') + x.gap.toFixed(m.dec) + ' ' + m.unit : x.gap.toFixed(m.dec) + ' ' + m.unit + ' to go');
        var td2 = 'padding:6px 8px;font-size:11.5px;border-bottom:1px solid rgba(255,255,255,.04);font-family:\'DM Mono\',monospace;';
        return '<tr><td style="' + td2 + 'font-family:inherit;color:#fff;">' + srEsc(x.goal) + '</td><td style="' + td2 + '">' + srEsc(x.target) + '</td>'
          + (x.status === 'season' ? '<td colspan="3" style="' + td2 + 'font-family:inherit;color:var(--text3);">' + srEsc(x.by || 'checked in season') + '</td>'
            : '<td style="' + td2 + '">' + avg + '</td><td style="' + td2 + '">' + lb + '</td><td style="' + td2 + '">' + gap + '</td>')
          + '<td style="' + td2 + 'font-family:inherit;font-weight:700;color:' + c + ';">' + SR_TXT[x.status] + '</td></tr>';
      }).join('') + '</table>'
      + '<div style="font-size:10px;color:var(--text3);margin-top:6px;">CMJ targets are season averages, so they are compared with his off-season average (tests since ' + srFmt(srOffStart()) + '). Body weight uses his latest weigh-in. '
      + '<a href="#" onclick="srOpenYear(\'' + srJsq(r.name) + '\');return false;" style="color:#60a5fa;">' + (r.T.src === 'suggested' ? 'Publish targets in Year in Review →' : 'Edit targets in Year in Review →') + '</a></div></td></tr>' : '';
    var st = r.st, prog = st && st.span ? srEsc(st.row.name || '') + '<div style="font-size:10px;color:var(--text3);">' + (st.curWeek === 0 ? 'starts ' + srFmt(st.span.start) : 'Wk ' + Math.min(st.curWeek, st.span.weeks) + '/' + st.span.weeks + ' · ends ' + srFmt(st.span.end)) + (st.queued ? ' · next queued ✓' : '') + '</div>' : '<span style="color:var(--text3);">No program</span>';
    var test = r.lastTest ? srFmt(r.lastTest) + '<div style="font-size:10px;color:' + (srDays(r.lastTest, today) > 30 ? '#fbbf24' : 'var(--text3)') + ';">' + (r.offTests ? r.offTests + ' since season' : 'none since season') + '</div>' : '<span style="color:#fbbf24;">no test</span>';
    var rep = r.grp === 'pitcher' || /^C$/.test(r.p.pos || '') ? dPC : dPP;
    return '<tr style="cursor:pointer;" onclick="srToggle(\'' + srJsq(r.name) + '\')">'
      + '<td style="' + td + '"><div style="display:flex;gap:8px;align-items:flex-start;"><span style="color:var(--text3);font-size:10px;margin-top:2px;">' + (SR.open[r.name] ? '▾' : '▸') + '</span><div><b style="color:#fff;">' + srEsc(r.name) + '</b>'
      + '<div style="font-size:10px;color:var(--text3);">' + srEsc(typeof posLabel === 'function' ? posLabel(r.p) : (r.p.pos || '')) + ' · reports in ' + (rep >= 0 ? rep + 'd' : '—') + '</div></div></div></td>'
      + '<td style="' + td + 'white-space:nowrap;"><span style="font-weight:800;color:' + SR_COL[r.S.k] + ';">● ' + r.S.txt + '</span>'
      + (r.T.src === 'suggested' && r.T.list.length ? '<div style="font-size:10px;color:var(--text3);">suggested targets</div>' : '') + '</td>'
      + '<td style="' + td + '">' + (pills || '<span style="color:var(--text3);font-size:11px;">—</span>') + '</td>'
      + '<td style="' + td + '">' + test + '</td>'
      + '<td style="' + td + '">' + prog + '</td>'
      + '<td style="' + td + 'text-align:center;">' + (r.pain ? '<span style="color:#f87171;font-weight:700;" title="Pain reported in the last 14 days">● ' + srEsc(r.pain.txt || 'pain') + '</span>' + (typeof phResolveBtn === 'function' ? '<div style="margin-top:4px;">' + phResolveBtn(r.pain, r.name) + '</div>' : '') : '<span style="color:var(--text3);">—</span>') + '</td></tr>' + detail;
  }).join('');
  el.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:flex-end;gap:16px;flex-wrap:wrap;margin-bottom:14px;">'
    + '<div><div class="section-title" style="font-family:\'Bebas Neue\',sans-serif;font-size:32px;letter-spacing:1px;color:#fff;">Spring Readiness</div>'
    + '<div style="font-size:12px;color:var(--text3);">Off-season targets vs where each player is now' + (SR.loading ? ' · loading test data…' : '') + '</div></div>'
    + '<div style="display:flex;gap:14px;align-items:flex-end;flex-wrap:wrap;">' + dateIn('pc', 'Pitchers & catchers report', dPC) + dateIn('pp', 'Position players report', dPP)
    + (D.est ? '<span style="font-size:10px;color:#fbbf24;max-width:170px;">Estimated from 2026 — 2027 dates aren\'t announced yet. Set them when they are.</span>' : '') + '</div></div>'
    + '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:14px;">'
    + tile(cnt('met'), 'Ready', SR_COL.met, 'every spring target met') + tile(cnt('close'), 'On track', SR_COL.close, 'gap within his noise band')
    + tile(cnt('behind'), 'Behind', SR_COL.behind, 'a target still out of reach') + tile(cnt('test'), 'Needs test', SR_COL.test, 'no test since the season')
    + tile(cnt('none'), 'No spring targets', SR_COL.none, 'set them in Year in Review') + '</div>'
    + '<div style="display:flex;gap:6px;margin-bottom:10px;">' + chip('all', 'All') + chip('position', 'Position players') + chip('pitcher', 'Pitchers') + '</div>'
    + '<div class="card" style="padding:0;overflow-x:auto;"><table style="width:100%;border-collapse:collapse;"><tr>'
    + ['Player', 'Status', 'Spring targets', 'Last CMJ', 'Program', 'Pain 14d'].map(function (h) { return '<th style="' + th + '">' + h + '</th>'; }).join('') + '</tr>'
    + (body || '<tr><td colspan="6" style="padding:24px;text-align:center;color:var(--text3);">No roster players.</td></tr>') + '</table></div>'
    + '<div style="font-size:11px;color:var(--text3);margin-top:10px;line-height:1.6;">Click a player for each target. Targets come from his published Year in Review note; players without one show the page\'s suggested goals. '
    + 'Close = short of the target by less than his own noise band (typical error / smallest worthwhile change — Data → Methods); body weight uses ±3 lb. Sprint and HE-run goals are checked in season and aren\'t scored here.</div>';
}

Hooks.on('nav:tab', function (page) { if (page === 'spring') renderSpringReadiness(); }, 'spring readiness · draw');
