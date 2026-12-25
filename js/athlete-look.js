// ═══════════════════════════════════════════════════════════════════════════
// Athlete page look (Dec 24) — same line icons as the coach dashboard.  Prefix al…
// Colors and type live in program.html's :root: orange = the action, green / amber /
// red = status only. Emoji written in page text are swapped for icons as they render;
// ✓ ▶ and arrows stay text. Print pages and what the athlete types are left alone.
// ═══════════════════════════════════════════════════════════════════════════
var AL_ICONS = {
  clip: '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2M9 12h6M9 16h4"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  ball: '<circle cx="12" cy="12" r="10"/><path d="M5 5.2c2.6 4 2.6 9.6 0 13.6M19 5.2c-2.6 4-2.6 9.6 0 13.6"/>',
  bat: '<path d="M20.5 3.5a2 2 0 0 0-2.9 0L9.5 11.6c-1.3 1.3-2 2.6-3.2 4.1l2 2c1.5-1.2 2.8-1.9 4.1-3.2l8.1-8.1a2 2 0 0 0 0-2.9zM7.3 16.7 4 20M3 19l2 2"/>',
  glove: '<path d="M6 11V6a1.8 1.8 0 0 1 3.6 0V4.5a1.8 1.8 0 0 1 3.6 0V6a1.8 1.8 0 0 1 3.6 0v7M16.8 12.5l1-1.6a1.7 1.7 0 0 1 2.9 1.7L17.8 18a6 6 0 0 1-5.3 3H11a5 5 0 0 1-5-5v-5"/>',
  run: '<circle cx="14.5" cy="4" r="2"/><path d="m5 21 4-5 3 2 1-5M8 11l3-3 4 1 2 4 3 1"/>',
  chart: '<path d="M3 3v18h18"/><path d="M7 16v-4M12 16V8M17 16v-7"/>',
  printer: '<path d="M6 9V2h12v7"/><rect x="6" y="14" width="12" height="8"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/>',
  zap: '<path d="M13 2 3 14h8l-1 8 11-13h-8z"/>', eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  ruler: '<path d="M21.3 15.3 8.7 2.7a1 1 0 0 0-1.4 0L2.7 7.3a1 1 0 0 0 0 1.4l12.6 12.6a1 1 0 0 0 1.4 0l4.6-4.6a1 1 0 0 0 0-1.4z"/><path d="m7.5 10.5 2-2M10.5 13.5l2-2M13.5 16.5l2-2"/>',
  target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>', mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
  repeat: '<path d="m17 2 4 4-4 4"/><path d="M3 11V9a4 4 0 0 1 4-4h14M7 22l-4-4 4-4"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>', pulse: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
  cal: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>', bar: '<path d="M6.5 6.5v11M17.5 6.5v11M3 9v6M21 9v6M6.5 12h11"/>',
  message: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>', heart: '<path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7z"/>',
  flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.4-.5-2-1-3-1.1-2.1-.2-4 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.2.4-2.3 1-3.3.3 1.4 1.5 2.8 2.5 2.8z"/>', moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z"/>',
  film: '<rect x="2" y="2" width="20" height="20" rx="2"/><path d="M7 2v20M17 2v20M2 12h20M2 7h5M2 17h5M17 17h5M17 7h5"/>', sound: '<path d="M11 5 6 9H2v6h4l5 4zM15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/>', flag: '<path d="M4 22V4s1-1 4-1 5 2 8 2 4-1 4-1v12s-1 1-4 1-5-2-8-2-4 1-4 1"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/>', dot: '<circle cx="12" cy="12" r="6" fill="currentColor" stroke="none"/>', info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>'
};
var AL_EMOJI = { '📋': 'clip', '📊': 'chart', '⚾': 'ball', '🏏': 'bat', '🧤': 'glove', '🏃': 'run', '🖨': 'printer', '⚡': 'zap', '👁': 'eye', '📏': 'ruler', '🎯': 'target', '✉': 'mail', '🔄': 'repeat', '🔁': 'repeat', '🩹': 'pulse', '🩺': 'pulse',
  '📅': 'cal', '🏋': 'bar', '💪': 'bar', '💬': 'message', '❤': 'heart', '🔥': 'flame', '🛌': 'moon', '🎬': 'film', '🔊': 'sound', '🚩': 'flag', '📝': 'file', '📌': 'flag', '🧘': 'heart', '💣': 'flame', '🟢': 'dot:#4ADE80', '🟡': 'dot:#FCD34D', '🔴': 'dot:#F87171' };
var AL_RE = new RegExp('(' + Object.keys(AL_EMOJI).join('|') + ')\\uFE0F?[ \\u00A0]?', 'gu');
function alIcon(n, size, color) { return '<svg class="al-i" width="' + (size || 16) + '" height="' + (size || 16) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"' + (color ? ' style="color:' + color + '"' : '') + '>' + (AL_ICONS[n] || '') + '</svg>'; }
function alSwap(node) {
  var t = node.nodeValue, p = node.parentNode; AL_RE.lastIndex = 0;
  if (!t || !p || !AL_RE.test(t) || /^(SCRIPT|STYLE|TEXTAREA|OPTION|TITLE)$/.test(p.nodeName) || p.closest('#print-root,[data-noicon]')) return;
  var f = document.createDocumentFragment(), last = 0; AL_RE.lastIndex = 0;
  t.replace(AL_RE, function (m, e, i) {
    if (i > last) f.appendChild(document.createTextNode(t.slice(last, i)));
    var v = AL_EMOJI[e].split(':'), s = document.createElement('span'); s.className = 'al-w'; s.innerHTML = alIcon(v[0], p.closest('.rest-day') ? 34 : 15, v[1]); f.appendChild(s); last = i + m.length; return m;
  });
  if (last < t.length) f.appendChild(document.createTextNode(t.slice(last)));
  p.replaceChild(f, node);
}
function alScan(root) {
  if (root.nodeType === 3) return alSwap(root); if (root.nodeType !== 1) return;
  [].concat(root.matches('[data-ico]') ? [root] : [], Array.prototype.slice.call(root.querySelectorAll('[data-ico]'))).forEach(function (x) { x.innerHTML = alIcon(x.getAttribute('data-ico'), +x.getAttribute('data-size') || 20); x.removeAttribute('data-ico'); });
  var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), L = [], n; while ((n = w.nextNode())) L.push(n); L.forEach(alSwap);
}
(function () {
  var st = document.createElement('style');
  st.textContent = '.al-w{display:inline-flex;vertical-align:-2.5px;margin-right:6px;}.al-i{display:block;flex:none;}.print-btn .al-i{width:16px;height:16px;}[data-ico]{display:inline-flex;}';
  document.head.appendChild(st);
  alScan(document.body);
  new MutationObserver(function (M) { M.forEach(function (m) { if (m.type === 'characterData') alSwap(m.target); else m.addedNodes.forEach(function (n) { if (n.isConnected) alScan(n); }); }); }).observe(document.body, { childList: true, subtree: true, characterData: true });
})();
