// ═══════════════════════════════════════════════════════════════════════════
// AMS polish (Dec 22) — the consultant review, part 1  (prefix ap…)
//  • One icon set: emoji used as icons in the coach dashboard become line icons
//    (same Lucide-style set as the sidebar). The athlete page keeps its emoji.
//  • Color roles: orange = brand / the key move, red-amber-green = status only,
//    buttons neutral (.ap-btn). Readable text: 11 px floor, higher-contrast gray.
//  • Ctrl+K / ⌘K quick find: athletes, pages, actions.
//  • One athlete context: the sidebar athlete card shows only on athlete pages.
//  • Shared styles: Team table, "is it real?" pills (sciVerdictHTML), ⓘ notes.
// ═══════════════════════════════════════════════════════════════════════════
var AP_ICONS = {
  dot: '<circle cx="12" cy="12" r="5" fill="currentColor" stroke="none"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  blocks: '<rect x="3" y="3" width="8" height="8" rx="1"/><rect x="13" y="13" width="8" height="8" rx="1"/><path d="M13 7h4a2 2 0 0 1 2 2v2M11 17H7a2 2 0 0 1-2-2v-2"/>',
  ruler: '<path d="M21.3 15.3 8.7 2.7a1 1 0 0 0-1.4 0L2.7 7.3a1 1 0 0 0 0 1.4l12.6 12.6a1 1 0 0 0 1.4 0l4.6-4.6a1 1 0 0 0 0-1.4z"/><path d="m7.5 10.5 2-2M10.5 13.5l2-2M13.5 16.5l2-2"/>',
  film: '<rect x="2" y="2" width="20" height="20" rx="2"/><path d="M7 2v20M17 2v20M2 12h20M2 7h5M2 17h5M17 17h5M17 7h5"/>',
  save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><path d="M17 21v-8H7v8M7 3v5h8"/>',
  alert: '<path d="m21.7 18-8-14a2 2 0 0 0-3.4 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3z"/><path d="M12 9v4M12 17h.01"/>',
  help: '<circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01"/>',
  moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z"/>',
  star: '<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>',
  mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
  trash: '<path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>',
  printer: '<path d="M6 9V2h12v7"/><rect x="6" y="14" width="12" height="8"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
  target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
  flask: '<path d="M9 2h6M10 2v7L4 20a1 1 0 0 0 .9 1.5h14.2A1 1 0 0 0 20 20l-6-11V2"/>',
  lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M10 2h4"/>',
  repeat: '<path d="m17 2 4 4-4 4"/><path d="M3 11V9a4 4 0 0 1 4-4h14M7 22l-4-4 4-4"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  message: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1 7 17M17 7l2.1-2.1"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  layers: '<path d="m12 2 10 5-10 5L2 7z"/><path d="m2 17 10 5 10-5M2 12l10 5 10-5"/>',
  checksq: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="m9 12 2 2 4-4"/>',
  chart: '<path d="M3 3v18h18"/><path d="M7 16v-4M12 16V8M17 16v-7"/>',
  run: '<circle cx="14" cy="4" r="2"/><path d="m5 21 4-5 3 2 1-5M8 11l3-3 4 1 2 4 3 1"/>',
  flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.4-.5-2-1-3-1.1-2.1-.2-4 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.2.4-2.3 1-3.3.3 1.4 1.5 2.8 2.5 2.8z"/>',
  ball: '<circle cx="12" cy="12" r="10"/><path d="M5 6c2 3 2 9 0 12M19 6c-2 3-2 9 0 12"/>',
  clip: '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>',
  bulb: '<path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7V16h8v-1.3A7 7 0 0 0 12 2z"/>',
  key: '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6M15.5 7.5l3 3L22 7l-3-3"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>',
  copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  globe: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 0 0 3.4 0"/>',
  heart: '<path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7z"/>'
};
// Emoji → icon (only symbols used as icons; dots, arrows, ▲▼ ≈ stay text)
var AP_EMOJI = {
  '📊': 'chart', '📈': 'trend', '📉': 'trend', '📲': 'phone', '📱': 'phone', '⏭': 'right', '▶️': 'right', '🚩': 'flag', '🩺': 'pulse', '👀': 'eye',
  '⚠': 'alert', '✅': 'check', '✔': 'check', '✓': 'check', '🧩': 'blocks', '📏': 'ruler', '🎬': 'film', '🚀': 'send', '📝': 'file', '📄': 'file', '📃': 'file',
  '💾': 'save', '✎': 'pencil', '✏': 'pencil', '🖊': 'pencil', '🔎': 'search', '🔍': 'search', '❓': 'help', '❔': 'help', '🌙': 'moon', '⚾': 'ball',
  '📅': 'cal', '🗓': 'cal', '📆': 'cal', '👥': 'users', '🧍': 'user', '👤': 'user', '⭐': 'star', '🌟': 'star', '🏃': 'run', '⚡': 'zap', '🌵': 'sun', '☀': 'sun',
  '✉': 'mail', '📧': 'mail', '📚': 'book', '📖': 'book', '🗑': 'trash', '📤': 'upload', '📥': 'download', '🧪': 'flask', '🎯': 'target', '🔥': 'flame',
  '💪': 'bar', '🏋': 'bar', '▤': 'layers', '☑': 'checksq', '⏱': 'timer', '⏲': 'timer', '🔒': 'lock', '🔐': 'lock', '📋': 'clip', '🖨': 'printer', '🔗': 'link',
  '➕': 'plus', '💬': 'message', '🗨': 'message', '⚙': 'gear', '🛠': 'gear', '🔧': 'gear', '🔁': 'repeat', '🔄': 'repeat', '🦘': 'jump', '📌': 'flag', '💡': 'bulb',
  '🔑': 'key', '↩': 'undo', '⎘': 'copy', '🌐': 'globe', '🔔': 'bell', '❤': 'heart', '📬': 'inbox', '📨': 'inbox', '📦': 'folder', '🗂': 'folder', '📁': 'folder', '📂': 'folder',
  '🧠': 'bulb', '✨': 'star', '⛔': 'x', '❌': 'x', '✖': 'x', '🏆': 'award', '🥇': 'award', '🎖': 'award', '⏸': 'timer', '🧾': 'clip', '📐': 'ruler', '🧭': 'target',
  '🔴': 'dot:#ef4444', '🟠': 'dot:#f59e0b', '🟡': 'dot:#eab308', '🟢': 'dot:#22c55e', '🔵': 'dot:#60a5fa', '⚪': 'dot:#94a3b8', '🩹': 'pulse', '🤕': 'pulse', '🧊': 'pulse', '🎥': 'film', '📹': 'film', '🗒': 'file', '🧮': 'chart', '⬇': 'download', '⬆': 'upload', '☁': 'upload'
};
var AP_RE = new RegExp('(' + Object.keys(AP_EMOJI).sort(function (a, b) { return b.length - a.length; }).map(function (k) { return k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|') + ')\\uFE0F?\\s?', 'g');
var AP_SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, INPUT: 1, SELECT: 1, svg: 1, SVG: 1, TITLE: 1, CODE: 1, PRE: 1 };

function apIconHTML(name, size) { return typeof mwIcon === 'function' ? mwIcon(name, size || 14) : ''; }
function apSwapText(node) {
  var t = node.nodeValue; if (!t || !AP_RE.test(t)) return; AP_RE.lastIndex = 0;
  var p = node.parentNode; if (!p || AP_SKIP[p.nodeName] || (p.closest && p.closest('[data-noicon],[contenteditable="true"],#calendarGrid'))) return;
  if (p.nodeName === 'OPTION' || p.nodeName === 'OPTGROUP') { node.nodeValue = t.replace(AP_RE, ''); return; }
  var frag = document.createDocumentFragment(), last = 0;
  t.replace(AP_RE, function (m, e, i) {
    if (i > last) frag.appendChild(document.createTextNode(t.slice(last, i)));
    var v = AP_EMOJI[e].split(':'), s = document.createElement('span'); s.className = 'ap-ico'; if (v[1]) s.style.color = v[1]; s.innerHTML = apIconHTML(v[0], 14); frag.appendChild(s);
    last = i + m.length; return m;
  });
  if (last < t.length) frag.appendChild(document.createTextNode(t.slice(last)));
  p.replaceChild(frag, node);
}
function apSwapIn(root) {
  if (!root || typeof mwIcon !== 'function') return;
  if (root.nodeType === 3) { apSwapText(root); return; }
  if (root.nodeType !== 1 || AP_SKIP[root.nodeName]) return;
  var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), list = [], n;
  while ((n = w.nextNode())) { AP_RE.lastIndex = 0; if (AP_RE.test(n.nodeValue)) list.push(n); }
  AP_RE.lastIndex = 0;
  list.forEach(apSwapText);
}
var AP_Q = [], AP_T = 0;
function apQueue(n) { AP_Q.push(n); if (!AP_T) AP_T = requestAnimationFrame(function () { var q = AP_Q; AP_Q = []; AP_T = 0; q.forEach(function (x) { if (x.isConnected) apSwapIn(x); }); }); }

// ── Styles ────────────────────────────────────────────────────────────────
var AP_CSS = `
:root{ --text3:#727a90; --ap-brand:#FF6A13; }
.ap-ico{ display:inline-flex; vertical-align:-2px; margin-right:5px; }
.ap-ico:last-child{ margin-right:0; }
.ap-ico .mw-i{ vertical-align:0; }
/* readable text: nothing smaller than 11 px in the main area */
.content [style*="font-size:9px"], .content [style*="font-size:9.5px"], .content [style*="font-size:10px"], .content [style*="font-size: 10px"],
.sidebar [style*="font-size:9px"], .sidebar [style*="font-size:9.5px"] { font-size:11px !important; }
#calendarGrid [style*="font-size"] { font-size:inherit; }
/* buttons: neutral; the key move gets the brand outline */
.ap-btn{ display:inline-flex; align-items:center; gap:5px; padding:5px 10px; border-radius:7px; font:600 12px/1.2 'DM Sans',sans-serif; cursor:pointer; white-space:nowrap;
  background:rgba(255,255,255,.04); border:1px solid rgba(255,255,255,.14); color:#e2e8f0; transition:background .12s,border-color .12s; }
.ap-btn:hover{ background:rgba(255,255,255,.09); border-color:rgba(255,255,255,.28); }
.ap-btn .mw-i{ opacity:.85; }
.ap-btn-key{ border-color:var(--mw-accent-line,rgba(255,106,19,.45)); color:#FFB27F; background:var(--mw-accent-soft,rgba(255,106,19,.12)); }
.ap-btn-key:hover{ border-color:var(--ap-brand); background:rgba(255,106,19,.2); }
.ap-btn-icon{ padding:5px 6px; }
.ap-segs{ display:inline-flex; padding:3px; border-radius:9px; background:var(--bg3); border:1px solid var(--border); }
.ap-seg{ padding:5px 11px; border-radius:7px; font:600 12px 'DM Sans',sans-serif; color:var(--text2); background:transparent; border:0; cursor:pointer; }
.ap-seg.on{ background:rgba(255,255,255,.1); color:#fff; }
.ap-input{ padding:7px 10px; border-radius:8px; border:1px solid var(--border); background:var(--bg3); color:#fff; font-size:12.5px; width:160px; }
.ap-h1{ font-family:'Bebas Neue',sans-serif; font-size:30px; letter-spacing:.03em; color:#fff; line-height:1; }
.ap-meta{ font-size:12px; color:var(--text2); margin-top:4px; }
.ap-meta a, .ap-foot a{ color:#93c5fd; }
.ap-foot{ font-size:11.5px; color:var(--text3); margin-top:10px; line-height:1.6; }
.ap-info{ display:inline-flex; align-items:center; justify-content:center; width:13px; height:13px; border-radius:50%; border:1px solid currentColor; font:700 8.5px/1 'DM Sans',sans-serif;
  font-style:normal; text-transform:none; letter-spacing:0; opacity:.55; cursor:help; vertical-align:1px; margin-left:2px; }
.ap-info:hover{ opacity:1; }
/* "is it real?" */
.ap-v{ display:inline-flex; align-items:center; gap:3px; padding:1px 6px; border-radius:9px; font:700 11px/1.35 'DM Mono',monospace; white-space:nowrap; cursor:help; }
.ap-v i{ font:600 10.5px 'DM Sans',sans-serif; font-style:normal; opacity:.9; }
.ap-v-up{ color:#4ade80; background:rgba(34,197,94,.12); }
.ap-v-down{ color:#f87171; background:rgba(239,68,68,.12); }
.ap-v-flat{ color:var(--text2); background:rgba(255,255,255,.05); }
.ap-v-na{ color:var(--text2); }
/* Team */
.tv-head{ display:flex; justify-content:space-between; align-items:flex-end; flex-wrap:wrap; gap:12px; margin-bottom:12px; }
.tv-ctl{ display:flex; gap:8px; align-items:center; flex-wrap:wrap; }
.tv-tiles{ display:flex; gap:8px; flex-wrap:wrap; margin-bottom:12px; }
.tv-tile{ display:flex; align-items:center; gap:10px; padding:8px 14px 8px 12px; border-radius:10px; cursor:pointer; text-align:left; background:var(--bg3); border:1px solid var(--border); }
.tv-tile:hover{ border-color:rgba(255,255,255,.18); }
.tv-tile.on{ border-color:var(--c); background:color-mix(in srgb, var(--c) 12%, var(--bg3)); }
.tv-tile-n{ font-family:'Bebas Neue',sans-serif; font-size:26px; line-height:1; }
.tv-tile-l{ display:flex; flex-direction:column; font-size:12px; font-weight:600; color:#e2e8f0; line-height:1.25; }
.tv-tile-s{ font-size:11px; font-weight:500; color:var(--text3); }
.tv-card{ padding:0 !important; overflow-x:auto; }
.tv-table{ width:100%; border-collapse:separate; border-spacing:0; }
.tv-table th{ position:sticky; top:0; text-align:left; padding:9px 7px; font-size:11px; letter-spacing:.06em; text-transform:uppercase; color:var(--text3); font-weight:700; white-space:nowrap;
  border-bottom:1px solid var(--border2); background:var(--bg2); }
.tv-table th[onclick]{ cursor:pointer; } .tv-table th.on{ color:#fff; }
.tv-table td{ padding:8px 7px; border-bottom:1px solid var(--border); font-size:13px; vertical-align:middle; color:#e2e8f0; white-space:nowrap; }
.tv-table .tv-name{ position:sticky; left:0; z-index:1; background:var(--bg2); width:166px; min-width:150px; max-width:180px; white-space:nowrap; }
.tv-name .tv-sub{ overflow:hidden; text-overflow:ellipsis; max-width:160px; }
.tv-table th.tv-name{ z-index:2; }
.tv-row{ cursor:pointer; }
.tv-row:hover td{ background:#161a22; }
.tv-n1{ display:flex; align-items:center; gap:7px; overflow:hidden; }
.tv-n1 b{ overflow:hidden; text-overflow:ellipsis; }
.tv-n1 b{ color:#fff; font-weight:700; }
.tv-dot{ display:inline-block; flex-shrink:0; width:9px; height:9px; border-radius:50%; }
.tv-pos{ font-size:11px; color:var(--text3); }
.tv-sub{ font-size:11.5px; color:var(--text3); margin-top:2px; line-height:1.35; }
.tv-name .tv-sub{ margin-left:16px; }
.tv-clip{ max-width:138px; overflow:hidden; text-overflow:ellipsis; color:#fff; }
.tv-c{ text-align:center; }
.tv-u{ font-size:11px; color:var(--text3); }
.tv-dim{ color:var(--text3); } .tv-dim2{ color:var(--text2); font-size:12px; } .tv-dim2 a{ color:#93c5fd; }
.tv-tag{ font-size:10.5px; padding:0 5px; border-radius:4px; background:rgba(255,255,255,.07); color:var(--text2); }
.tv-chg{ font-size:11.5px; font-weight:700; }
.tv-act{ text-align:right; }
.tv-act .ap-btn{ margin-left:3px; }
.tv-table td.tv-act{ padding-right:10px; }
.tv-table td.tv-name, .tv-table th.tv-name{ padding-left:12px; }
.tv-act{ width:1%; }
.tv-off td{ padding-top:6px; padding-bottom:6px; }
.tv-off .tv-n1 b{ color:var(--text2); font-weight:600; }
.tv-grp td{ cursor:pointer; padding:10px; font-size:12px; font-weight:700; color:var(--text2); background:rgba(255,255,255,.02); }
.tv-grp td:hover{ color:#fff; }
.tv-empty{ padding:30px !important; text-align:center; color:var(--text3); }
/* builder: Check / Save / Send */
.ap-row{ display:flex; flex-wrap:wrap; gap:6px; }
.ap-row .ap-btn{ flex:1 1 auto; justify-content:center; }
.ap-grp-l{ font-size:11px; letter-spacing:.08em; text-transform:uppercase; color:var(--text3); font-weight:700; margin-top:4px; }
.ap-send{ width:100%; padding:11px; border:none; border-radius:8px; background:var(--ap-brand); color:#fff; font:700 13px 'DM Sans',sans-serif; cursor:pointer; display:flex; align-items:center; justify-content:center; gap:6px; }
.ap-send:hover{ filter:brightness(1.08); }
/* one athlete context: the athlete card only where a page is about one athlete */
body[data-page]:not([data-page="dashboard"]) #playerList{ display:none; }
/* quick find */
.ap-k-btn{ display:flex; align-items:center; gap:8px; width:calc(100% - 24px); margin:4px 12px 0; padding:7px 10px; border-radius:8px; background:var(--bg3); border:1px solid var(--border);
  color:var(--text3); font:500 12.5px 'DM Sans',sans-serif; cursor:pointer; }
.ap-k-btn:hover{ color:var(--text2); border-color:rgba(255,255,255,.16); }
.ap-k-btn span{ white-space:nowrap; overflow:hidden; text-overflow:ellipsis; min-width:0; }
.ap-k-btn kbd{ white-space:nowrap; flex-shrink:0; margin-left:auto; font:600 10.5px 'DM Mono',monospace; padding:1px 5px; border-radius:4px; border:1px solid var(--border); color:var(--text3); }
#ap-k{ position:fixed; inset:0; z-index:100000; background:rgba(3,5,9,.6); backdrop-filter:blur(3px); display:flex; align-items:flex-start; justify-content:center; padding-top:12vh; }
#ap-k .ap-k-box{ width:min(560px,92vw); background:#12151c; border:1px solid rgba(255,255,255,.12); border-radius:14px; box-shadow:0 24px 60px rgba(0,0,0,.6); overflow:hidden; }
#ap-k input{ width:100%; padding:16px 18px; background:transparent; border:0; border-bottom:1px solid var(--border); color:#fff; font:500 16px 'DM Sans',sans-serif; outline:none; }
#ap-k .ap-k-list{ max-height:52vh; overflow-y:auto; padding:6px; }
#ap-k .ap-k-it{ display:flex; align-items:center; gap:10px; padding:9px 12px; border-radius:8px; cursor:pointer; color:#e2e8f0; font-size:13.5px; }
#ap-k .ap-k-it small{ margin-left:auto; color:var(--text3); font-size:11.5px; }
#ap-k .ap-k-it.on{ background:rgba(255,106,19,.14); }
#ap-k .ap-k-it .mw-i{ color:var(--text2); }
#ap-k .ap-k-hd{ padding:8px 12px 4px; font-size:11px; letter-spacing:.08em; text-transform:uppercase; color:var(--text3); }
#ap-k .ap-k-empty{ padding:18px; color:var(--text3); font-size:13px; }
`;

// ── Quick find (Ctrl+K / ⌘K) ───────────────────────────────────────────────
var AP_K = { list: [], hi: 0 };
function apNav(match) {
  var b = Array.prototype.find.call(document.querySelectorAll('.sidebar .nav-btn'), function (x) { return match(x); });
  if (b) b.click();
  return !!b;
}
function apNavText(txt) { return apNav(function (b) { return (b.textContent || '').trim().toLowerCase().indexOf(txt.toLowerCase()) === 0; }); }
function apKItems() {
  var out = [], pages = [];
  document.querySelectorAll('.sidebar .nav-btn').forEach(function (b) {
    var t = (b.textContent || '').replace(/\d+$/, '').trim(); if (!t || b.offsetParent === null && !b.closest('#nav-more')) return;
    pages.push({ kind: 'page', label: t, ico: b.getAttribute('data-ico') || 'right', run: function () { var m = document.getElementById('nav-more'); if (m && b.closest('#nav-more')) m.open = true; b.click(); } });
  });
  var names = typeof PLAYERS !== 'undefined' ? Object.keys(PLAYERS).filter(function (n) { return !PLAYERS[n].inactive; }).sort(function (a, b) { return a.split(' ').slice(-1)[0].localeCompare(b.split(' ').slice(-1)[0]); }) : [];
  names.forEach(function (n) {
    var p = PLAYERS[n] || {}, pos = typeof posLabel === 'function' ? posLabel(p) : (p.pos || '');
    out.push({ kind: 'athlete', label: n, sub: pos, ico: 'user', run: function () { if (typeof tvOpen === 'function') tvOpen(n); } });
    if (typeof ofNextBlock === 'function') out.push({ kind: 'action', label: 'Next block for ' + n, sub: 'Plan', ico: 'right', hidden: true, run: function () { ofNextBlock(n); } });
  });
  var acts = [
    { label: 'New block', sub: 'Plan', ico: 'plus', run: function () { if (typeof planOpen === 'function') planOpen('program'); } },
    { label: 'Program Check', sub: 'Plan', ico: 'check', run: function () { if (typeof planOpen === 'function') planOpen('program'); setTimeout(function () { if (typeof pcOpen === 'function') pcOpen(false); }, 300); } },
    { label: 'Approve Daily Play goals', sub: 'Today', ico: 'film', run: function () { if (typeof dpOpen === 'function') dpOpen(); } },
    { label: 'Sync to cloud now', sub: 'Backup', ico: 'upload', run: function () { if (typeof syncToSupabase === 'function') syncToSupabase(true); } }
  ].map(function (a) { a.kind = 'action'; return a; });
  return pages.concat(out, acts);
}
function apKOpen() {
  if (document.getElementById('ap-k')) return;
  var el = document.createElement('div'); el.id = 'ap-k';
  el.innerHTML = '<div class="ap-k-box"><input id="ap-k-q" placeholder="Find an athlete, a page or an action…" autocomplete="off"><div class="ap-k-list" id="ap-k-list"></div></div>';
  el.addEventListener('mousedown', function (e) { if (e.target === el) apKClose(); });
  document.body.appendChild(el);
  var q = document.getElementById('ap-k-q');
  AP_K.all = apKItems();
  q.addEventListener('input', function () { AP_K.hi = 0; apKDraw(); });
  q.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { e.preventDefault(); apKClose(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); AP_K.hi = Math.min(AP_K.list.length - 1, AP_K.hi + 1); apKDraw(true); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); AP_K.hi = Math.max(0, AP_K.hi - 1); apKDraw(true); }
    else if (e.key === 'Enter') { e.preventDefault(); apKRun(AP_K.hi); }
  });
  apKDraw(); q.focus();
}
function apKClose() { var el = document.getElementById('ap-k'); if (el) el.remove(); }
function apKRun(i) { var it = AP_K.list[i]; apKClose(); if (it) try { it.run(); } catch (e) { if (window.__errLog) __errLog.caught(e, 'quick find'); } }
function apKDraw(keep) {
  var q = (document.getElementById('ap-k-q') || {}).value || '', s = q.trim().toLowerCase(), box = document.getElementById('ap-k-list'); if (!box) return;
  var score = function (it) {
    var l = it.label.toLowerCase(); if (!s) return it.hidden ? -1 : 1;
    if (l.indexOf(s) === 0) return 3;
    if (l.split(/\s+/).some(function (w) { return w.indexOf(s) === 0; })) return 2;
    return l.indexOf(s) >= 0 ? 1 : -1;
  };
  var L = AP_K.all.map(function (it) { return { it: it, s: score(it) }; }).filter(function (x) { return x.s >= 0; });
  if (!s) L = L.filter(function (x) { return x.it.kind !== 'athlete'; }).concat(L.filter(function (x) { return x.it.kind === 'athlete'; }));
  else L.sort(function (a, b) { return b.s - a.s; });
  AP_K.list = L.slice(0, 40).map(function (x) { return x.it; });
  var hd = { page: 'Pages', athlete: 'Athletes', action: 'Actions' }, last = '';
  box.innerHTML = AP_K.list.length ? AP_K.list.map(function (it, i) {
    var h = !s && it.kind !== last ? '<div class="ap-k-hd">' + hd[it.kind] + '</div>' : ''; last = it.kind;
    return h + '<div class="ap-k-it' + (i === AP_K.hi ? ' on' : '') + '" data-i="' + i + '" onmousemove="if(AP_K.hi!==' + i + '){AP_K.hi=' + i + ';apKDraw(true);}" onclick="apKRun(' + i + ')">' + apIconHTML(it.ico, 15) + '<span>' + escHtml(it.label) + '</span>' + (it.sub ? '<small>' + escHtml(it.sub) + '</small>' : '') + '</div>';
  }).join('') : '<div class="ap-k-empty">Nothing matches “' + escHtml(q) + '”.</div>';
  if (keep) { var on = box.querySelector('.ap-k-it.on'); if (on) on.scrollIntoView({ block: 'nearest' }); }
}
document.addEventListener('keydown', function (e) {
  if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); if (document.getElementById('ap-k')) apKClose(); else apKOpen(); }
});

// ── Boot ──────────────────────────────────────────────────────────────────
(function () {
  if (typeof mwIconAdd === 'function') mwIconAdd(AP_ICONS);
  var st = document.createElement('style'); st.id = 'ap-css'; st.textContent = AP_CSS; document.head.appendChild(st);
  Hooks.on('nav:tab', function (page) { document.body.setAttribute('data-page', page); }, 'polish · page context');
  function boot() {
    if (typeof mwIconAdd === 'function') mwIconAdd(AP_ICONS);
    if (typeof currentPage !== 'undefined') document.body.setAttribute('data-page', currentPage);
    // Quick-find button at the top of the sidebar nav
    var nav = document.querySelector('.sidebar-nav');
    if (nav && !document.getElementById('ap-k-btn')) {
      var b = document.createElement('button'); b.id = 'ap-k-btn'; b.className = 'ap-k-btn'; b.type = 'button';
      b.innerHTML = apIconHTML('search', 14) + '<span>Find athlete or page</span><kbd>' + (/Mac|iPhone|iPad/.test(navigator.platform) ? '⌘K' : 'Ctrl K') + '</kbd>';
      b.onclick = apKOpen; nav.parentNode.insertBefore(b, nav);
    }
    // Icons for emoji — now and whenever the page draws something new (coach dashboard only)
    var root = document.body;
    apSwapIn(root);
    if (window.MutationObserver) new MutationObserver(function (ms) {
      ms.forEach(function (m) {
        if (m.type === 'characterData') { apQueue(m.target); return; }
        m.addedNodes.forEach(function (n) { if (n.nodeType === 1 || n.nodeType === 3) apQueue(n); });
      });
    }).observe(root, { childList: true, subtree: true, characterData: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
