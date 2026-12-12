// ═════════════════════════════════════════════════════════════════════════════
// Shared helpers — loaded right after js/app/00-hooks.js, before everything else.
// Use these instead of writing new copies (older files keep their own names,
// e.g. srEsc / tvJsq, but those now just call these).
//   escHtml(v)  text → safe inside innerHTML and inside "…" attributes
//   jsq(v)      text → safe inside a single-quoted JS string inside an onclick="…"
//               attribute: onclick="f('" + jsq(name) + "')"
// Dates: use isoDate(d) (js/app/16-data-import.js) — local calendar YYYY-MM-DD.
// ═════════════════════════════════════════════════════════════════════════════
function escHtml(v) {
  return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
}
function jsq(v) {
  return escHtml(String(v == null ? '' : v).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r?\n/g, '\\n'));
}
