// ═══════════════════════════════════════════════════════════════════════════
// Error logging — load this FIRST on every page (dashboard and athlete page).
// Catches uncaught errors and failed promises and saves them to the Supabase
// table client_errors, so a break on an athlete's phone shows up on the
// dashboard (Data Check → Errors) instead of going unnoticed.
//   • Saves: page (path only — never the query string, which can hold an
//     athlete's link token), message, file:line, a trimmed stack, browser,
//     and the dashboard's build. No athlete data, no names, no logged sets.
//   • At most 15 errors per page load, each distinct error once.
//   • Errors before the page finishes loading wait, then send together.
// ═══════════════════════════════════════════════════════════════════════════
(function () {
  if (window.__errLog) return;
  var URL_ = 'https://umcdnbnvzwedrlidzaqg.supabase.co/rest/v1/client_errors';
  var BUILD = '2026-12-03';
  var seen = {}, queue = [], sent = 0, MAX = 15, ready = document.readyState === 'complete';
  function key() { try { return typeof SUPA_KEY !== 'undefined' ? SUPA_KEY : null; } catch (e) { return null; } }
  function cut(s, n) { s = String(s == null ? '' : s); return s.length > n ? s.slice(0, n) : s; }
  function file(src) { return cut(String(src || '').replace(/^https?:\/\/[^/]+/, '').replace(/\?.*$/, ''), 200); }
  function send(rows) {
    var k = key(); if (!k || !rows.length) return;
    try {
      fetch(URL_, { method: 'POST', keepalive: true,
        headers: { apikey: k, Authorization: 'Bearer ' + k, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
        body: JSON.stringify(rows) }).catch(function () {});
    } catch (e) {}
  }
  function flush() { if (!ready || !queue.length) return; var q = queue.splice(0); send(q); }
  function log(message, source, line, col, stack, kind) {
    var sig = message + '|' + source + '|' + line;
    if (seen[sig] || sent >= MAX) return;
    seen[sig] = 1; sent++;
    // keep the stack, but only our own files' paths
    var st = String(stack || '').split('\n').slice(0, 8).map(function (l) { return l.replace(/https?:\/\/[^/\s)]+/g, '').replace(/\?[^:\s)]*/g, ''); }).join('\n');
    queue.push({
      page: cut(location.pathname, 120), kind: kind, message: cut(message, 500),
      source: file(source) + (line ? ':' + line + (col ? ':' + col : '') : ''),
      stack: cut(st, 2000), ua: cut(navigator.userAgent, 200), build: BUILD,
    });
    flush();
  }
  window.addEventListener('error', function (e) {
    if (!e || (!e.message && e.target && e.target !== window)) return;   // a failed <img>/<script> fetch, not a code error
    log(e.message || 'Error', e.filename, e.lineno, e.colno, e.error && e.error.stack, 'error');
  });
  window.addEventListener('unhandledrejection', function (e) {
    var r = e && e.reason;
    log((r && (r.message || r.toString && r.toString())) || 'Unhandled promise rejection', '', 0, 0, r && r.stack, 'promise');
  });
  window.addEventListener('load', function () { ready = true; setTimeout(flush, 500); });
  window.__errLog = { log: function (msg, where) { log(String(msg), where || 'manual', 0, 0, new Error().stack, 'manual'); } };
})();
