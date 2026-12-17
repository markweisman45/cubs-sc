// ═══════════════════════════════════════════════════════════════════════════
// 📚 References — sidebar → References: the docs behind the dashboard in one place
//   • Mark's docs (ramp sheet, programming spec, research) — open in Claude, signed in
//   • Pages inside the dashboard (My Rules, Methods & metrics, Spring Training Ramp)
//   • + Add any link; ✕ hides one. Saved in cubs_sc_docs_v1 (syncs).
// Prefix: ref…
// ═══════════════════════════════════════════════════════════════════════════
var REF_KEY = 'cubs_sc_docs_v1';
var REF_DOCS = [
  { g: 'Season plan', t: 'Position Player Ramp-Up 2027', u: 'https://claude.ai/artifact/5Gt2zrKhBqPuTDRPm6J72z', d: 'Throwing, hitting and running ramp to Feb 14 (3 innings by Feb 19) by position group, with the lockout track' },
  { g: 'Programming', t: 'ALTIS Speed Programming Spec — Dashboard', u: 'https://claude.ai/artifact/Ehz6mSnKvKxoUTmt3uasuw', d: 'The spec behind the Method Library phase templates and plan templates (ALTIS, KILO, Westside, Triphasic, Poliquin, Tuura)' },
  { g: 'Learning', t: 'Biomechanics cheat sheet', u: 'https://claude.ai/artifact/2m1begfGKWy6x3GU4u1ULe', d: 'Swinging, throwing, running, curved running, fielding / COD — what is efficient, what matters most, leaks, cues and a self-test' },
  { g: 'Research', t: 'Positional Demands of Sport', u: 'https://claude.ai/artifact/2YxEb2Es4RPSvc2nx3kokd', d: 'Demands by position across baseball, football, basketball, hockey and soccer' },
  { g: 'Research', t: 'Training research digest – Nov 2026', u: 'https://claude.ai/artifact/2wrU1KtFuRLzB8Xjun8D5T', d: 'Research summary' }
];
var REF_PAGES = [
  ['📏 My Rules', 'How you program — phases, day layout, French contrast, speed rules, exercise pool', "refGo(function(){mrOpenRules('rules');})"],
  ['🧩 Build from my rules', 'A whole phase built from your rules, starting from each athlete\'s own speed volume', 'refGo(function(){mrOpenBuilder();})'],
  ['🌵 Spring Training Ramp', 'Your 3-week ramp into camp (4-day) — loads for the athlete selected in Program Builder', "refGo(function(){planOpen('program');mtLoadKey('mw:spring-4');})"],
  ['📖 Methods & metrics', 'How every number is built and when a change is real', 'refGo(sciOpenMethods)'],
  ['📚 Phase templates', 'Method Library — course templates, loaded with your exercises', "refGo(function(){planOpen('program');mtOpenLibrary();})"]
];
function refPrefs() { var o; try { o = JSON.parse(localStorage.getItem(REF_KEY) || '{}') || {}; } catch (e) { o = {}; } o.add = o.add || []; o.hide = o.hide || {}; return o; }
function refSave(o) { lsSave(REF_KEY, JSON.stringify(o), 'references'); }
function refGo(fn) { var m = document.getElementById('ref-modal'); if (m) m.remove(); try { fn(); } catch (e) { __errLog.caught(e, 'references'); } }
function refList() { var p = refPrefs(); return REF_DOCS.concat(p.add.map(function (x) { x.mine = 1; return x; })).filter(function (x) { return !p.hide[x.u]; }); }
function refAdd() {
  var t = (document.getElementById('ref-t') || {}).value || '', u = (document.getElementById('ref-u') || {}).value || '';
  t = t.trim(); u = u.trim();
  if (!/^https:\/\/\S+$/.test(u)) { if (typeof showStatus === 'function') showStatus('⚠️ Paste a full link starting with https://', 'error'); return; }
  var p = refPrefs(); p.add.push({ g: 'Added', t: t || u, u: u, d: '' }); delete p.hide[u]; refSave(p); refRender();
}
function refHide(u) { var p = refPrefs(); var i = p.add.findIndex(function (x) { return x.u === u; }); if (i >= 0) p.add.splice(i, 1); else p.hide[u] = 1; refSave(p); refRender(); }
function refRestore() { var p = refPrefs(); p.hide = {}; refSave(p); refRender(); }
function refOpen() {
  var old = document.getElementById('ref-modal'); if (old) old.remove();
  var m = document.createElement('div'); m.id = 'ref-modal';
  m.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.65);z-index:9998;overflow:auto;padding:30px 16px;';
  m.onclick = function (e) { if (e.target === m) m.remove(); };
  document.body.appendChild(m);
  refRender();
}
function refRender() {
  var m = document.getElementById('ref-modal'); if (!m) return;
  var docs = refList(), groups = [];
  docs.forEach(function (x) { if (groups.indexOf(x.g) < 0) groups.push(x.g); });
  var hidden = Object.keys(refPrefs().hide).length;
  var card = 'display:flex;align-items:flex-start;gap:10px;padding:10px 12px;border:1px solid rgba(255,255,255,.08);border-radius:8px;margin-bottom:6px;background:rgba(255,255,255,.02);';
  var inp = 'background:var(--bg3);border:1px solid var(--border);border-radius:6px;padding:6px 8px;color:var(--text);font-size:12px;';
  m.innerHTML = '<div style="background:var(--bg2,#0f172a);border:1px solid var(--border2);border-radius:14px;max-width:820px;margin:0 auto;padding:20px 22px;">'
    + '<div style="display:flex;justify-content:space-between;align-items:baseline;"><div style="font-family:\'Bebas Neue\',sans-serif;font-size:28px;letter-spacing:1px;color:#fff;">📚 References</div>'
    + '<button onclick="document.getElementById(\'ref-modal\').remove()" style="background:none;border:none;color:#94a3b8;font-size:20px;cursor:pointer;">✕</button></div>'
    + '<div style="font-size:12px;color:var(--text3);margin:2px 0 14px;">Your docs open in Claude (signed in as you — the links don\'t work for anyone else).</div>'
    + '<div style="font-size:11px;font-weight:700;color:#a5b4fc;text-transform:uppercase;letter-spacing:.6px;margin:6px 0;">In the dashboard</div>'
    + REF_PAGES.map(function (p) { return '<div style="' + card + 'cursor:pointer;" onclick="' + escHtml(p[2]) + '"><div style="flex:1;"><div style="font-size:13px;font-weight:600;color:#fff;">' + escHtml(p[0]) + '</div><div style="font-size:11.5px;color:var(--text3);margin-top:2px;">' + escHtml(p[1]) + '</div></div><span style="color:#a5b4fc;font-size:12px;">Open →</span></div>'; }).join('')
    + groups.map(function (g) {
      return '<div style="font-size:11px;font-weight:700;color:#a5b4fc;text-transform:uppercase;letter-spacing:.6px;margin:14px 0 6px;">' + escHtml(g) + '</div>'
        + docs.filter(function (x) { return x.g === g; }).map(function (x) {
          return '<div style="' + card + '"><a href="' + escHtml(x.u) + '" target="_blank" rel="noopener" style="flex:1;text-decoration:none;"><div style="font-size:13px;font-weight:600;color:#fff;">' + escHtml(x.t) + ' <span style="color:#a5b4fc;font-size:11px;">↗</span></div>'
            + (x.d ? '<div style="font-size:11.5px;color:var(--text3);margin-top:2px;">' + escHtml(x.d) + '</div>' : '') + '</a>'
            + '<button title="Remove from this list" onclick="refHide(\'' + jsq(x.u) + '\')" style="background:none;border:none;color:#64748b;cursor:pointer;font-size:13px;">✕</button></div>';
        }).join('');
    }).join('')
    + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:14px;"><input id="ref-t" placeholder="Name" style="' + inp + 'width:200px;"><input id="ref-u" placeholder="https://…" style="' + inp + 'flex:1;min-width:220px;">'
    + '<button onclick="refAdd()" style="padding:6px 14px;background:#6366f1;border:none;border-radius:6px;color:#fff;font-size:12px;font-weight:700;cursor:pointer;">+ Add link</button></div>'
    + (hidden ? '<div style="font-size:11px;color:var(--text3);margin-top:8px;">' + hidden + ' hidden · <a href="#" onclick="refRestore();return false;" style="color:#93c5fd;">show them again</a></div>' : '')
    + '</div>';
}
