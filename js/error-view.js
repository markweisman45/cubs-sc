// ═══════════════════════════════════════════════════════════════════════════
// 🩺 Data Check → App errors — what js/error-log.js caught in the last 14 days,
// on the dashboard and on athletes' program pages, grouped by error.
// Read-only. Needs the coach sign-in (the table only lets coaches read).
// ═══════════════════════════════════════════════════════════════════════════
(function () {
  var EV = { rows: null, loading: false, err: null };
  function esc(x) { return typeof escHtml === 'function' ? escHtml(String(x == null ? '' : x)) : String(x == null ? '' : x).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  async function load() {
    var db = typeof getSupaClient === 'function' ? getSupaClient() : null;
    if (!db) { EV.err = 'Not connected'; return; }
    EV.loading = true;
    var since = new Date(Date.now() - 14 * 86400000).toISOString();
    var r = await db.from('client_errors').select('created_at,page,kind,message,source,ua,build').gte('created_at', since).order('created_at', { ascending: false }).limit(500);
    EV.loading = false;
    if (r.error) { EV.err = r.error.message; EV.rows = []; } else { EV.err = null; EV.rows = r.data || []; }
  }
  function where(page) { return /program\.html/.test(page) ? 'Athlete page' : 'Dashboard'; }
  function device(ua) { return /iPhone|iPad/.test(ua) ? 'iPhone/iPad' : /Android/.test(ua) ? 'Android' : /Mac/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : 'Other'; }
  function html() {
    var head = '<div style="margin-top:18px;padding-top:14px;border-top:1px solid var(--border);"><div style="font-size:13px;font-weight:800;color:#fff;margin-bottom:6px;">⚠️ App errors · last 14 days</div>';
    if (EV.loading || EV.rows === null) return head + '<div style="font-size:12px;color:var(--text3);">Loading…</div></div>';
    if (EV.err) return head + '<div style="font-size:12px;color:#fbbf24;">Couldn\'t load errors: ' + esc(EV.err) + '</div></div>';
    if (!EV.rows.length) return head + '<div style="font-size:12px;color:#86efac;">✓ No errors on the dashboard or athlete pages</div></div>';
    var g = {};
    EV.rows.forEach(function (r) {
      var k = r.message + '|' + r.source;
      if (!g[k]) g[k] = { msg: r.message, src: r.source, n: 0, last: r.created_at, pages: {}, devs: {} };
      g[k].n++; g[k].pages[where(r.page)] = 1; g[k].devs[device(r.ua)] = 1;
    });
    var list = Object.keys(g).map(function (k) { return g[k]; }).sort(function (a, b) { return b.n - a.n; });
    return head + '<div style="font-size:11px;color:var(--text3);margin-bottom:6px;">' + EV.rows.length + ' error' + (EV.rows.length === 1 ? '' : 's') + ' · ' + list.length + ' different</div>'
      + list.slice(0, 30).map(function (e) {
        return '<div style="padding:7px 9px;border-radius:7px;background:rgba(239,68,68,0.06);border:1px solid rgba(239,68,68,0.2);margin-bottom:5px;">'
          + '<div style="font-size:12px;color:#fca5a5;font-family:\'DM Mono\',monospace;word-break:break-word;">' + esc(e.msg) + '</div>'
          + '<div style="font-size:10px;color:var(--text3);margin-top:2px;">×' + e.n + ' · ' + Object.keys(e.pages).join(', ') + ' · ' + Object.keys(e.devs).join(', ') + ' · last ' + esc(new Date(e.last).toLocaleString()) + (e.src ? ' · ' + esc(e.src) : '') + '</div></div>';
      }).join('') + '</div>';
  }
  function paint() {
    var box = document.getElementById('dc-body'); if (!box) return;
    var old = document.getElementById('ev-errors'); if (old) old.remove();
    var d = document.createElement('div'); d.id = 'ev-errors'; d.innerHTML = html(); box.appendChild(d);
  }
  Hooks.on('dc:rendered', function () { paint(); if (EV.rows === null && !EV.loading) load().then(paint); }, 'errors view');
  Hooks.on('dc:beforeOpen', function (recheck) { if (recheck) EV.rows = null; }, 'errors view · recheck');
})();

// ── This session's errors: a small badge bottom-right when anything breaks ──
// (instead of a section silently not appearing). Click → the list, with a button
// to copy the details for a bug report.
(function () {
  if (typeof window === 'undefined' || !window.__errLog || !window.__errLog.recent) return;
  function esc(x) { return typeof escHtml === 'function' ? escHtml(x) : String(x == null ? '' : x); }
  function badge() {
    var R = window.__errLog.recent(), b = document.getElementById('ev-badge');
    if (!R.length) { if (b) b.remove(); return; }
    if (!b) {
      b = document.createElement('button'); b.id = 'ev-badge'; b.type = 'button';
      b.style.cssText = 'position:fixed;right:14px;bottom:14px;z-index:9990;padding:6px 12px;border-radius:18px;border:1px solid rgba(248,113,113,.5);background:rgba(60,12,12,.92);color:#fca5a5;font:600 12px/1.2 system-ui,sans-serif;cursor:pointer;box-shadow:0 6px 18px rgba(0,0,0,.4);';
      b.onclick = list; document.body.appendChild(b);
    }
    b.textContent = '⚠ ' + R.length + ' error' + (R.length === 1 ? '' : 's') + ' this session';
  }
  function list() {
    var R = window.__errLog.recent(), m = document.getElementById('ev-list'); if (m) m.remove();
    m = document.createElement('div'); m.id = 'ev-list';
    m.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:9995;display:flex;align-items:center;justify-content:center;padding:16px;';
    m.onclick = function (e) { if (e.target === m) m.remove(); };
    var txt = R.map(function (r) { return new Date(r.t).toLocaleTimeString() + ' · ' + r.kind + ' · ' + r.message + (r.where ? ' (' + r.where + ')' : ''); }).join('\n');
    m.innerHTML = '<div style="background:var(--bg2,#0f172a);border:1px solid var(--border2);border-radius:12px;max-width:760px;width:100%;max-height:80vh;overflow:auto;padding:16px 18px;">'
      + '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;"><b style="color:#fff;font-size:14px;">⚠ Errors this session</b><button onclick="document.getElementById(\'ev-list\').remove()" style="background:none;border:none;color:var(--text3);font-size:18px;cursor:pointer;">✕</button></div>'
      + '<div style="font-size:11.5px;color:var(--text3);margin-bottom:10px;">Something on the page hit a problem and part of it may not have drawn. These are also saved to Data Check → App errors.</div>'
      + R.map(function (r) { return '<div style="padding:7px 0;border-top:1px solid rgba(255,255,255,.06);font-size:12px;"><span style="color:var(--text3);">' + new Date(r.t).toLocaleTimeString() + ' · ' + esc(r.kind) + '</span><div style="color:#fca5a5;margin-top:2px;">' + esc(r.message) + '</div>' + (r.where ? '<div style="color:var(--text3);font-family:\'DM Mono\',monospace;font-size:10.5px;">' + esc(r.where) + '</div>' : '') + '</div>'; }).join('')
      + '<div style="display:flex;gap:8px;margin-top:12px;"><button id="ev-copy" style="padding:6px 12px;border-radius:7px;border:1px solid var(--border2);background:var(--bg3);color:var(--text);font-size:12px;cursor:pointer;">Copy details</button>'
      + (typeof dcOpen === 'function' ? '<button onclick="document.getElementById(\'ev-list\').remove();dcOpen(true)" style="padding:6px 12px;border-radius:7px;border:1px solid var(--border2);background:none;color:var(--text2);font-size:12px;cursor:pointer;">Open Data Check</button>' : '') + '</div></div>';
    document.body.appendChild(m);
    document.getElementById('ev-copy').onclick = function () { try { navigator.clipboard.writeText(txt); this.textContent = 'Copied ✓'; } catch (e) {} };
  }
  window.addEventListener('errlog:new', function () { setTimeout(badge, 0); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', badge); else badge();
})();
