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
  if (typeof dcRender === 'function') {
    var _r = dcRender;
    dcRender = function () {
      var x = _r.apply(this, arguments);
      try { paint(); if (EV.rows === null && !EV.loading) load().then(paint); } catch (e) { console.warn('[errors view]', e); }
      return x;
    };
  }
  if (typeof dcOpen === 'function') {
    var _o = dcOpen;
    dcOpen = function (recheck) { if (recheck) EV.rows = null; return _o.apply(this, arguments); };
  }
})();
