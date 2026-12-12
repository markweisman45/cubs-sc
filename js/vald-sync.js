// ═══════════════════════════════════════════════════════════════════════════
// VALD sync — runs on hub.valdperformance.com (as a bookmark) while you're
// logged in. Pulls every CMJ and ABCMJ test since 2023 for the dashboard roster,
// keeps the mean of the 2 best jumps per session (by jump height), and saves it to the dashboard's cloud
// (cubs_sc_data key "cache:vald-jumps"). Uses your existing VALD Hub session;
// nothing is stored except the jump results.
// The dashboard builds the bookmark with VALD_SYNC_CFG = { supaUrl, supaKey, roster }.
// ═══════════════════════════════════════════════════════════════════════════
async function cubsValdSync(CFG) {
  var box = document.createElement('div');
  box.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:999999;background:#0f172a;color:#fff;padding:14px 16px;border-radius:12px;font:13px/1.5 -apple-system,Segoe UI,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.4);border:2px solid #0E3386;max-width:340px;';
  document.body.appendChild(box);
  var say = function (t) { box.innerHTML = '<b style="color:#93c5fd;">VALD sync</b><br>' + t; };
  try {
    if (!/valdperformance\.com/.test(location.host)) throw new Error('Open VALD Hub (hub.valdperformance.com) first, then click the bookmark.');
    say('Reading your VALD session…');
    var sk = Object.keys(sessionStorage).find(function (k) { return /vald-api-internal/.test(k); });
    if (!sk) throw new Error('Not logged in to VALD Hub in this tab.');
    var tok = JSON.parse(sessionStorage.getItem(sk)).body.access_token;
    var res = performance.getEntriesByType('resource').map(function (e) { return e.name; });
    var tm = res.map(function (u) { return (u.match(/forcedecks-gateway\.prd\.vald\.com\/api\/v1\/teams\/([0-9a-f-]{36})/) || [])[1]; }).find(Boolean)
      || res.map(function (u) { return (u.match(/api-teams\.valdperformance\.com\/v2021q3\/team\/([0-9a-f-]{36})/) || [])[1]; }).find(Boolean);
    if (!tm) throw new Error('Open the ForceDecks page in VALD Hub once (VALD Systems → ForceDecks), then click the bookmark again.');
    var H = { Accept: 'application/json', 'X-TeamId': tm, Authorization: 'Bearer ' + tok, 'client-name': 'VALD Hub', 'client-version': '0.0' };
    say('Finding roster in VALD…');
    var aurl = res.find(function (u) { return /api-athletes\.valdperformance\.com\/v2021q3\/team\/[0-9a-f-]{36}\/athletes\/detailed/.test(u); }) || ('https://prd-use-api-athletes.valdperformance.com/v2021q3/team/' + tm + '/athletes/detailed');
    var A = await (await fetch(aurl, { headers: H })).json();
    var norm = function (s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\b(jr|sr|ii|iii)\b\.?/g, '').replace(/[^a-z]/g, ''); };
    var byName = {}; (Array.isArray(A) ? A : A.athletes || []).forEach(function (a) { var k = norm(a.fullName || (a.givenName + ' ' + a.familyName)); (byName[k] = byName[k] || []).push(a.id); });
    var KEYS = { bw: 655387, jh: 6553611, ppbm: 6553604, vto: 6553655, rsi: 6553733, ct: 6553643, ftct: 6553660, depth: 6553603, ebrfd: 6553679, edrfd: 6553683, epf: 6553688, bpd: 6553664, cimp: 6553712, cmf: 6553720, cpf: 6553686, p1: 6553676, p2: 6553677, edimp: 6553704, plf: 6553628, pp: 6553633 };
    var ASYM = ['cimp', 'edimp', 'plf', 'p1', 'p2'], CTX = ['depth', 'bw'], byId = {}; Object.keys(KEYS).forEach(function (k) { byId[KEYS[k]] = k; });
    var defs = await (await fetch('https://use-api-forcedecks-gateway.prd.vald.com/api/v1/resultdefinitions', { headers: H })).json();
    // Metrics we only know by name: look their result ids up in VALD's definitions
    var BYNAME = { cppbm: /^concentric peak power\s*\/\s*bm$/i, cmp: /^concentric mean power$/i, stiff: /^cmj stiffness$/i }, found = [];
    Object.keys(BYNAME).forEach(function (k) {
      var d = (defs || []).find(function (x) { return [x.resultName, x.name, x.resultDescription, x.description].some(function (s) { return s && BYNAME[k].test(String(s).trim()); }); });
      if (d && d.resultId != null) { KEYS[k] = d.resultId; byId[d.resultId] = k; found.push(k); }
    });
    var SCALE = {}; (defs || []).forEach(function (d) { if (byId[d.resultId] && d.resultUnitScaleFactor && d.resultUnitScaleFactor !== 1) SCALE[byId[d.resultId]] = d.resultUnitScaleFactor; });
    var out = { at: new Date().toISOString(), keys: KEYS, scaled: true, agg: 'best2', players: {} }, missing = [];
    for (var i = 0; i < CFG.roster.length; i++) {
      // Roster name → name in VALD when they differ
      var VALD_ALIAS = { 'Matthew Boyd': 'Matt Boyd' };
      var n = CFG.roster[i], ids = byName[norm(n)] || byName[norm(VALD_ALIAS[n] || '')] || [];
      if (!ids.length) { missing.push(n); continue; }
      say('Pulling jumps ' + (i + 1) + '/' + CFG.roster.length + ' — ' + n);
      var body = { include: 'TrialsWithResults', recordedAfter: '2023-01-01T06:00:00.000Z', recordedBefore: new Date(Date.now() + 864e5).toISOString(), resultIds: Object.values(KEYS).map(String), testTypes: ['CMJ', 'ABCMJ'], aggregateFunctions: ['Max'], testAttributeValueIds: [], athleteIds: ids, topNPerAthlete: 0 };
      var r = await fetch('https://use-api-forcedecks-gateway.prd.vald.com/api/v1/tests/query', { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, H), body: JSON.stringify(body) });
      if (!r.ok) throw new Error('VALD returned ' + r.status + ' for ' + n);
      var q = await r.json();
      // One value per session = the mean of his 2 best jumps (ranked by jump height), every metric
      // from those same 2 jumps. A one-trial session uses that jump. Asymmetry = mean of the same 2.
      // depth and body weight come from the best jump (context). tj = every trial's jump height
      // (for the "trials disagree" check), b = the single best jump, tm = when the test was recorded.
      out.players[n] = q.map(function (test) {
        var trials = (test.trials || []).map(function (tr) {
          var o = { v: {}, a: {}, c: {} };
          (tr.results || []).forEach(function (x) {
            var k = byId[x.resultId]; if (!k || x.value == null || isNaN(x.value)) return;
            if (!x.limb || x.limb === 'Trial') {
              var val = Math.round(x.value * (SCALE[k] || 1) * 1000) / 1000;
              if (CTX.indexOf(k) >= 0) o.c[k] = val; else o.v[k] = val;
            } else if (x.limb === 'Asym' && ASYM.indexOf(k) >= 0) o.a[k] = Math.round(x.value * 10) / 10;
          });
          return o;
        }).filter(function (o) { return o.v.jh != null; }).sort(function (x, y) { return y.v.jh - x.v.jh; });
        if (!trials.length) return null;
        var top = trials.slice(0, 2), v = {}, a = {}, b = {};
        var avg = function (arr) { return arr.length ? Math.round(arr.reduce(function (t, x) { return t + x; }, 0) / arr.length * 1000) / 1000 : null; };
        Object.keys(trials[0].v).forEach(function (k) { var vals = top.map(function (o) { return o.v[k]; }).filter(function (x) { return x != null; }); if (vals.length) v[k] = avg(vals); b[k] = trials[0].v[k]; });
        ASYM.forEach(function (k) { var vals = top.map(function (o) { return o.a[k]; }).filter(function (x) { return x != null; }); if (vals.length) a[k] = Math.round(vals.reduce(function (t, x) { return t + x; }, 0) / vals.length * 10) / 10; });
        CTX.forEach(function (k) { if (trials[0].c[k] != null) v[k] = trials[0].c[k]; });
        return { d: test.recorded.slice(0, 10), tm: test.recorded, t: test.testType, n: test.trials.length, v: v, a: a, b: b, tj: trials.map(function (o) { return o.v.jh; }) };
      }).filter(Boolean).sort(function (x, y) { return x.d < y.d ? -1 : 1; });
    }
    say('Saving to the dashboard…');
    var u = await fetch(CFG.supaUrl + '/rest/v1/cubs_sc_data?on_conflict=key', { method: 'POST', headers: { apikey: CFG.supaKey, Authorization: 'Bearer ' + CFG.supaKey, 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify({ key: 'cache:vald-jumps', value: JSON.stringify(out) }) });
    var tests = Object.keys(out.players).reduce(function (t, k) { return t + out.players[k].length; }, 0);
    if (!u.ok && (u.status === 401 || u.status === 403)) {
      // Cloud security is on: the bookmark can't write on its own. Hand the results to the
      // dashboard (signed in as coach) and let it save them.
      await new Promise(function (resolve, reject) {
        say('Pulled ' + tests + ' sessions. One more click to save them with your coach sign-in:<br>'
          + '<button id="cubs-vald-handoff" style="margin-top:8px;padding:7px 14px;border:none;border-radius:8px;background:#0E3386;color:#fff;font-weight:700;cursor:pointer;">Save to dashboard →</button>');
        document.getElementById('cubs-vald-handoff').onclick = function () {
          var dash = CFG.dashUrl || 'https://markweisman45.github.io/cubs-sc/';
          var origin = new URL(dash).origin;
          var w = window.open(dash, 'cubs-sc-dashboard');
          if (!w) return say('<span style="color:#fca5a5;">Pop-up blocked — allow pop-ups for VALD Hub, then click the bookmark again.</span>');
          say('Saving through the dashboard… (sign in there if it asks)');
          var t0 = Date.now(), iv;
          var onMsg = function (e) {
            if (e.origin !== origin || !e.data || e.data.type !== 'cubs-vald-ack') return;
            clearInterval(iv); window.removeEventListener('message', onMsg);
            if (e.data.ok) resolve(); else reject(new Error('Dashboard save failed: ' + (e.data.error || 'unknown')));
          };
          window.addEventListener('message', onMsg);
          iv = setInterval(function () {
            if (Date.now() - t0 > 180000) { clearInterval(iv); window.removeEventListener('message', onMsg); return reject(new Error('The dashboard never confirmed the save. Open it, sign in, then click the bookmark again.')); }
            try { w.postMessage({ type: 'cubs-vald-jumps', payload: out }, origin); } catch (e) {}
          }, 1500);
        };
      });
    } else if (!u.ok) throw new Error('Saving failed (' + u.status + ')');
    say('✅ Done — ' + tests + ' sessions for ' + Object.keys(out.players).length + ' athletes.' + (missing.length ? '<br><span style="color:#fbbf24;">Not found in VALD: ' + missing.join(', ') + '</span>' : '') + (['cppbm', 'cmp', 'stiff'].filter(function (k) { return found.indexOf(k) < 0; }).length ? '<br><span style="color:#fbbf24;">Not found in VALD definitions: ' + ['cppbm', 'cmp', 'stiff'].filter(function (k) { return found.indexOf(k) < 0; }).map(function (k) { return { cppbm: 'Concentric peak power / BM', cmp: 'Concentric mean power', stiff: 'CMJ stiffness' }[k]; }).join(', ') + '</span>' : '') + '<br>Reload the dashboard\'s Jump Profile.');
  } catch (e) { say('<span style="color:#fca5a5;">' + (e.message || e) + '</span>'); }
  setTimeout(function () { box.remove(); }, 15000);
}
if (typeof module !== 'undefined') module.exports = cubsValdSync;
