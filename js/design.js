// ═══════════════════════════════════════════════════════════════════════════
// Design pass (Dec 22, 2026)  (prefix dz…) — coach dashboard only; the athlete page is untouched.
//  • One job per color: orange = the action, red / amber / green = status, everything else neutral.
//    Old inline colors are folded into that palette here, so older modules follow without edits.
//  • Readable type: 14 px body, 12 px floor, lighter grays, one text face (DM Sans; DM Mono for figures).
//  • Fewer boxes: no stripe on cards; a filled panel only for what needs him.
//  • 14-day strip (dzStrip), athlete photo or initials (dzAvatar), profile verdict (dzVerdict).
//  • Program Builder: tools on top, the week at full width, one solid button at a time.
//  • Every page opens at the top.
// ═══════════════════════════════════════════════════════════════════════════
var DZ = { text: '#e8eaf0', text2: '#b0b6c4', text3: '#949cae', brand: '#ff6a13', red: '#f87171', amber: '#fbbf24', green: '#4ade80' };
// Old hex → role. Fills, borders and charts are not touched, only text.
var DZ_COLORS = {
  text: ['#cbd5e1', '#cfd5e2', '#e2e8f0', '#93c5fd', '#60a5fa', '#6ba3f8', '#7dd3fc', '#bfdbfe', '#cfe0ff', '#a5b4fc', '#c7d2fe', '#c4b5fd', '#a78bfa', '#818cf8', '#6366f1', '#3b7ac4', '#06b6d4', '#5eead4', '#f9a8d4', '#fb923c'],
  text2: ['#94a3b8', '#9ca3af', '#8892aa', '#8b90a0', '#888', '#aaa'],
  text3: ['#64748b', '#6b7280', '#5d667c', '#475569', '#555c70', '#727a90'],
  amber: ['#f59e0b', '#eab308', '#facc15', '#fcd34d', '#fde68a', '#f2c14e', '#d6c26b'],
  red: ['#ef4444', '#fca5a5', '#e04f5f'],
  green: ['#22c55e', '#86efac', '#34d399', '#5dcaa5']
};
var DZ_SIZES = { 12: ['6px', '7px', '7.5px', '8px', '8.5px', '9px', '9.5px', '10px', '10.5px', '11px', '11.5px'], 13: ['12px', '12.5px'], 14: ['13px', '13.5px'] };
function dzRgb(h) { h = h.slice(1); if (h.length === 3) h = h.replace(/./g, '$&$&'); return 'rgb(' + [0, 2, 4].map(function (i) { return parseInt(h.substr(i, 2), 16); }).join(', ') + ')'; }

// Rules that fold inline styles into the palette and the type scale
function dzInlineCSS() {
  var out = '';
  Object.keys(DZ_COLORS).forEach(function (role) {
    var sel = [];
    DZ_COLORS[role].forEach(function (h) {
      [h, h.toUpperCase(), dzRgb(h)].forEach(function (v) { ['color:' + v, 'color: ' + v].forEach(function (d) { sel.push('[style^="' + d + '"]', '[style*=";' + d + '"]', '[style*="; ' + d + '"]'); }); });
    });
    out += 'body :is(' + sel.join(',') + '):not([data-keepcolor]){color:' + DZ[role] + '!important}\n';
  });
  Object.keys(DZ_SIZES).forEach(function (to) {
    var sel = []; DZ_SIZES[to].forEach(function (s) { sel.push('[style*="font-size:' + s + '"]', '[style*="font-size: ' + s + '"]'); });
    out += 'body :is(' + sel.join(',') + '):not(#calendarGrid *){font-size:' + to + 'px!important}\n';
  });
  return out;
}
// The same for class rules in the page's own <style> blocks
function dzLift(sheet) {
  var map = {}; Object.keys(DZ_COLORS).forEach(function (r) { DZ_COLORS[r].forEach(function (h) { map[dzRgb(h)] = DZ[r]; }); });
  var walk = function (rules) {
    Array.prototype.forEach.call(rules || [], function (r) {
      if (r.media && /print/.test(r.media.mediaText)) return;
      if (r.style) {
        var m = /^([\d.]+)px$/.exec(r.style.fontSize || ''), n = m ? +m[1] : 0, pri = function (p) { return r.style.getPropertyPriority(p); };
        if (n && n < 14) r.style.setProperty('font-size', (n < 12 ? 12 : n < 13 ? 13 : 14) + 'px', pri('font-size'));
        if (map[r.style.color]) r.style.setProperty('color', map[r.style.color], pri('color'));
      }
      if (r.cssRules && r.cssRules.length) walk(r.cssRules);
    });
  };
  try { walk(sheet.cssRules); } catch (e) {}   // fonts come from another origin — not readable, nothing to change
}

var DZ_CSS = `
:root{ --text:#e8eaf0; --text2:#b0b6c4; --text3:#949cae; --border:rgba(255,255,255,.09); --border2:rgba(255,255,255,.16); --bg2:#111318; --bg3:#191c23; }
body{ font-size:14px; }
button, input, select, textarea{ font-family:'DM Sans',sans-serif; }
a{ color:var(--text); }
:focus-visible{ outline:2px solid var(--mw-accent); outline-offset:2px; }
/* fewer boxes */
.card::before{ display:none !important; }
.card{ border-color:var(--border) !important; }
.ap-ico{ margin-right:6px !important; }
/* buttons: neutral unless it is the action or a delete (red) */
:is(.content,.sidebar,#dp-modal,.mt-modal) button[style*="background:rgba("]:not([style*="background:rgba(255"],[style*="background:rgba(239"],[style*="background:rgba(248"]),
#prog-tab-library :is(button,label,a)[style*="background:rgba("]{ background:rgba(255,255,255,.06) !important; border-color:rgba(255,255,255,.18) !important; color:var(--text) !important; }
:is(.content,#dp-modal,.mt-modal) button:is([style*="color:var(--green)"],[style*="color:var(--blue)"],[style*="color:var(--accent)"],[style*="color:var(--cubs"]){ color:var(--text) !important; }
.generate-btn{ background:rgba(255,255,255,.08) !important; border:1px solid var(--border2) !important; color:var(--text) !important; }
:is(.content,#dp-modal,.mt-modal) button:is([style*="background:#0E3386"],[style*="background:#16a34a"],[style*="background:#6366f1"],[style*="background:#f59e0b"]){ background:var(--mw-accent) !important; color:#15100c !important; }
.season-toggle, body.offseason .season-toggle{ color:var(--text2) !important; border-color:var(--border2) !important; font-size:12px !important; }
.ap-btn{ font-size:13px; }
.ap-btn-key{ background:var(--mw-accent); border-color:var(--mw-accent); color:#15100c; }
.ap-btn-key:hover{ background:var(--mw-accent-2); border-color:var(--mw-accent-2); }
.ap-btn-quiet{ background:transparent; border-color:transparent; color:var(--text2); }
.ap-btn-quiet:hover{ color:#fff; }
.ap-send{ color:#15100c; font-size:14px; }
.nav-btn{ font-size:14px !important; }
.mw-nav-label{ text-transform:none; letter-spacing:0; font-weight:600; }
.sidebar-label{ text-transform:none; letter-spacing:0; }
.logo-text .dept{ text-transform:none; letter-spacing:0; white-space:nowrap; }
.season-toggle{ white-space:nowrap; display:inline-flex; align-items:center; }
.mw-athlete-section > .sidebar-label{ font-size:0; gap:6px; padding:0 2px !important; } .mw-athlete-section > .sidebar-label .season-toggle{ margin-left:0; }
.ap-k-btn{ font-size:13px; padding:7px 9px; gap:7px; } .ap-k-btn kbd{ padding:1px 4px; }
.mw-yr-row{ grid-template-columns:minmax(160px,1.2fr) minmax(150px,1.3fr) minmax(170px,1.1fr) 72px 92px; }
.apg{ --apw:38px !important; } .apg td.c{ font-family:'DM Sans',sans-serif !important; }
/* header strip only where there is a header */
body[data-page]:not([data-page="dashboard"]) .topbar{ display:none; }
body[data-page="dashboard"] .topbar-left{ flex:1 1 100%; }
.dz-headrow{ display:flex; align-items:center; gap:14px; }
/* photo / initials */
.dz-av{ display:inline-flex; align-items:center; justify-content:center; flex-shrink:0; overflow:hidden; border-radius:50%; background:#262a34; color:var(--text2); font-family:'Bebas Neue',sans-serif; letter-spacing:.03em; border:0; padding:0; }
.dz-av img{ width:100%; height:100%; object-fit:cover; display:block; }
button.dz-av{ cursor:pointer; } button.dz-av:hover{ box-shadow:0 0 0 2px var(--mw-accent); }
.player-avatar.dz-has img{ width:100%; height:100%; object-fit:cover; border-radius:50%; display:block; }
/* 14-day strip: green = logged, yellow = opened, red = not opened, hollow gray = before opens were tracked, dash = nothing planned */
.dz-strip{ display:inline-flex; align-items:center; gap:3px; height:16px; vertical-align:middle; }
.dz-strip i{ width:5px; height:14px; border-radius:2px; box-sizing:border-box; }
.dz-strip .d{ background:var(--mw-good); }
.dz-strip .v{ background:#fbbf24; }
.dz-strip .n{ background:#ef4444; }
.dz-strip .o{ height:3px; background:#4b5263; }
.dz-strip .u{ border:1px solid #6b7385; }
.dz-strip .now{ margin-left:3px; }
.dz-key{ display:inline-flex; gap:14px; align-items:center; font-size:12px; color:var(--text3); flex-wrap:wrap; }
.dz-key span{ display:inline-flex; gap:5px; align-items:center; }
body #mwTabs .mw-tab.mw-tab{ color:var(--text2) !important; } body #mwTabs .mw-tab.mw-tab.active{ color:#fff !important; }
/* Today */
#page-today .card{ background:transparent; border:0; border-top:1px solid var(--border) !important; border-radius:0; padding:16px 0 !important; margin-bottom:10px !important; }
#page-today .card.td-focus{ background:#191c24; border:0 !important; border-radius:14px; padding:18px 20px !important; margin-bottom:22px !important; }
#page-today .card.td-quiet{ padding:2px 0 14px !important; border:0 !important; }
.td-h{ display:flex; justify-content:space-between; align-items:baseline; gap:10px; margin-bottom:4px; }
.td-h > div:first-child{ font-size:15px; font-weight:700; color:#fff; }
.td-h > div + div{ font-size:12px; color:var(--text3); }
.td-line{ display:flex; gap:14px; align-items:center; justify-content:space-between; flex-wrap:wrap; padding:11px 0; border-top:1px solid var(--border); }
.td-h + .td-line{ border-top:0; }
.td-body{ flex:1; min-width:240px; display:flex; gap:12px; align-items:center; }
.td-who{ display:flex; align-items:center; gap:12px; flex-wrap:wrap; line-height:1; margin-bottom:4px; }
.td-who b{ font-family:'Bebas Neue',sans-serif; font-weight:400; font-size:23px; letter-spacing:.02em; color:#fff; }
.td-what{ font-size:14px; color:var(--text); line-height:1.4; }
.td-sub{ font-size:12px; color:var(--text3); line-height:1.45; margin-top:1px; }
.td-dot{ width:9px; height:9px; border-radius:50%; flex-shrink:0; }
.td-acts{ display:flex; gap:6px; flex-wrap:wrap; }
/* Team: amber only on the reason and the dot */
.tv-tile{ background:transparent; border-color:transparent; padding-left:2px; margin-right:12px; }
.tv-tile-n{ font-size:34px; }
.tv-table th{ text-transform:none; letter-spacing:0; }
.tv-table .tv-name{ width:212px; max-width:212px; } .tv-table td, .tv-table th{ padding-left:5px; padding-right:5px; }
.tv-name .tv-n1{ gap:9px; } .tv-name .tv-pos, .tv-name .tv-sub{ margin:0 0 0 37px; font-size:12px; max-width:170px; }
.tv-name .tv-n1{ margin-bottom:-4px; } .tv-name .tv-n1 b{ white-space:nowrap; line-height:1.2; } .tv-name .tv-sub{ white-space:nowrap; overflow:hidden; text-overflow:ellipsis; } .tv-name .tv-n1 b{ align-self:flex-start; }
.tv-clip{ max-width:118px; } .tv-table .dz-strip{ gap:2px; } .tv-table .dz-strip i{ width:4px; } .tv-act .ap-btn{ margin-left:2px; }
.tv-av{ position:relative; display:inline-flex; }
.tv-av .tv-dot{ position:absolute; right:-2px; bottom:-1px; box-sizing:content-box; border:2px solid var(--bg2); }
/* Profile verdict */
.dz-verdict{ background:#191c24; border-radius:14px; padding:20px 22px; margin-bottom:22px; }
.dz-v-top{ display:flex; justify-content:space-between; gap:14px; align-items:flex-start; }
.dz-v-say{ font-size:17px; line-height:1.45; color:#fff; font-weight:500; max-width:62ch; }
.dz-v-say small{ display:block; font-size:12px; color:var(--text3); font-weight:400; margin-top:3px; }
.dz-v-grid{ display:grid; grid-template-columns:repeat(auto-fit,minmax(165px,1fr)); gap:22px; margin-top:20px; }
.dz-v-l{ font-size:13px; color:var(--text2); }
.dz-v-n{ display:flex; align-items:baseline; gap:6px; font-family:'Bebas Neue',sans-serif; font-size:50px; line-height:1; color:#fff; margin:4px 0 2px; }
.dz-v-n small{ font-family:'DM Sans',sans-serif; font-size:13px; color:var(--text3); }
.dz-v-t{ font-size:12px; color:var(--text2); }
.dz-v-c{ display:flex; align-items:center; gap:8px; margin-top:8px; flex-wrap:wrap; font-size:12px; color:var(--text3); }
.dz-printname{ display:none; }
#dash-review .card{ background:transparent; border:0 !important; border-top:1px solid var(--border) !important; border-radius:0 !important; padding:18px 0 !important; }
.mw-sec-ico{ display:none !important; }
.cal-grid-month{ grid-template-columns:repeat(7,minmax(0,1fr)) !important; }   /* all seven days fit */
/* Plan: one menu */
#plan-subtabs{ flex-wrap:wrap; }
#plan-subtabs button{ padding:7px 11px; font-size:13px; }
#plan-subtabs button.on{ background:rgba(255,255,255,.1); box-shadow:none; }
#page-program > div:first-child{ display:none !important; }
/* Program Builder: tools on top, the week full width, live edit and charts underneath */
body #prog-tab-builder > div[style*="grid-template-columns"]{ grid-template-columns:minmax(0,1fr) !important; gap:12px !important; }
body #prog-tab-builder > div > div:first-child{ display:contents !important; }
body #prog-tab-builder > div > div:first-child > .card.card{ grid-column:1/-1 !important; grid-row:auto !important; }
#pb-setup-full, #pb-setup-summary{ order:1; } #pb-setup-full + .card{ order:2; } #pb-week-panel{ order:3; }
#pb-session-editor, #pb-xw{ order:4; } #pb-empty-hint{ order:5; } #pe-picker{ order:6; } #pb-analytics{ order:7; }
#pb-setup-full{ padding:0 !important; background:none; border:0; overflow:visible; }
#pb-setup-full > .card-title{ display:none; }
#pb-setup-full > div{ flex-direction:row !important; flex-wrap:wrap; align-items:center; gap:10px !important; }
#pb-setup-full > div > div:first-child{ margin:0 !important; order:2; }
#pb-setup-full > div > div:first-child button{ padding:8px 14px !important; flex:0 0 auto !important; }
#pb-athlete-row{ order:3; } #pb-athlete-row label{ display:none !important; } #pb-athlete{ padding:8px 10px !important; min-width:180px; }
#mr-new-block{ order:1; background:var(--mw-accent) !important; color:#15100c !important; width:auto !important; margin:0 !important; padding:9px 18px !important; font-size:14px !important; }
#pb-start-more{ order:4; margin:0 !important; } #pb-start-more[open]{ flex:1 1 100%; } #pb-start-more[open] > *{ max-width:520px; }
#pb-setup-full + .card{ padding:12px 14px 8px !important; display:flex; flex-direction:column-reverse; }
#pb-setup-full + .card > .card-title{ display:flex; justify-content:flex-end !important; margin:4px 0 0 !important; }
#pb-setup-full + .card > .card-title > span:first-child{ display:none; }
#pb-setup-full + .card > div:last-child{ flex-direction:row !important; flex-wrap:wrap; align-items:center; }
#pb-setup-full + .card .ap-grp-l{ display:none; }
#pb-setup-full + .card .ap-row{ flex-wrap:nowrap; }
#pb-setup-full + .card .ap-row .ap-btn{ flex:0 0 auto; }
#pb-program-name{ flex:1 1 200px; min-width:160px; }
#pb-equip-banner:empty{ display:none; } #pb-equip-banner, #pb-checks{ flex:1 1 100%; order:9; }
#pb-setup-full + .card .ap-send{ width:auto; padding:9px 18px; margin-left:auto; }
body[data-pb="empty"] #pb-setup-full + .card, body[data-pb="empty"] #pb-week-panel{ display:none; }
body[data-pb="open"] #mr-new-block{ background:rgba(255,255,255,.06) !important; color:var(--text) !important; border:1px solid var(--border2) !important; font-weight:600 !important; }
#pe-picker{ max-width:560px; }
@container (min-width:760px) and (max-width:1079px){ #pb-day-grid{ grid-template-columns:repeat(12,minmax(0,1fr)) !important; } #pb-day-grid > div{ grid-column:span 3; } #pb-day-grid > div:nth-child(n+5){ grid-column:span 4; } }
#pb-day-grid > div{ border-color:var(--border2) !important; background:var(--bg2) !important; }
.pbu-gx.dz-spd{ color:#fff !important; font-weight:600; }
@media print{ .dz-printname{ display:block; font-family:'Bebas Neue',sans-serif; font-size:34px; color:#fff; } }
@media (prefers-reduced-motion:reduce){ *{ transition:none !important; animation:none !important; } }
`;

// ── Photos (his own uploads; initials until then) ───────────────────────────
var DZ_PHOTO_KEY = 'cubs_sc_photos_v1';   // synced: { name: small JPEG data URL }
function dzPhotos() { try { return JSON.parse(localStorage.getItem(DZ_PHOTO_KEY) || '{}') || {}; } catch (e) { return {}; } }
function dzInitials(n) { return String(n || '').split(/[\s-]+/).map(function (w) { return w[0] || ''; }).join('').slice(0, 2).toUpperCase(); }
function dzPhotoOK(src) { return /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(src || ''); }
function dzAvatar(name, size, edit) {
  var src = dzPhotos()[name], st = 'width:' + size + 'px;height:' + size + 'px;font-size:' + Math.max(12, Math.round(size * .44)) + 'px;';
  var inner = dzPhotoOK(src) ? '<img src="' + src + '" alt="">' : escHtml(dzInitials(name));
  return edit ? '<button type="button" class="dz-av" style="' + st + '" onclick="dzPhotoPick(\'' + jsq(name) + '\')" title="' + (src ? 'Change or remove his photo' : 'Add a photo of him') + '" aria-label="' + (src ? 'Change photo' : 'Add photo') + '">' + inner + '</button>'
    : '<span class="dz-av" style="' + st + '" aria-hidden="true">' + inner + '</span>';
}
function dzPhotoSave(name, src) {
  var m = dzPhotos(); if (src) m[name] = src; else delete m[name];
  lsSave(DZ_PHOTO_KEY, JSON.stringify(m), 'Athlete photo · ' + name);
  if (typeof syncToSupabase === 'function') setTimeout(syncToSupabase, 800);
  dzHeader();
  if (document.getElementById('dzPhotos')) dzPhotosDraw();
  if (typeof renderTeamView === 'function' && document.querySelector('#page-team .tv-table')) renderTeamView(true);
}
// Every athlete's photo in one window (Team → Photos): click a circle to add, change or remove his picture
function dzPhotosOpen() {
  var m = document.getElementById('dzPhotos'); if (!m) { m = document.createElement('div'); m.id = 'dzPhotos'; m.className = 'modal-overlay'; m.style.display = 'none'; document.body.appendChild(m); }
  dzPhotosDraw(); openModal('dzPhotos');
}
function dzPhotosDraw() {
  var m = document.getElementById('dzPhotos'), P = dzPhotos(), L = typeof tvRoster === 'function' ? tvRoster() : Object.keys(PLAYERS);
  m.innerHTML = '<div class="modal-box" style="width:720px;max-width:96vw;max-height:88vh;overflow:auto;"><div style="display:flex;justify-content:space-between;gap:12px;margin-bottom:16px;"><div><div class="ap-h1">Athlete photos</div><div class="ap-meta">Click a circle to add, change or remove a picture. ' + L.filter(function (n) { return dzPhotoOK(P[n]); }).length + ' of ' + L.length + ' added.</div></div><button class="ap-btn" style="align-self:flex-start;" onclick="closeModal(\'dzPhotos\')">Done</button></div>'
    + '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:18px 10px;">' + L.map(function (n) { return '<div style="text-align:center;font-size:13px;color:var(--text2);"><div style="display:flex;justify-content:center;margin-bottom:6px;">' + dzAvatar(n, 64, true) + '</div>' + escHtml(n) + '</div>'; }).join('') + '</div></div>';
}
function dzPhotoPick(name) {
  if (dzPhotos()[name] && confirm('Remove the current photo of ' + name + '? Choose Cancel to pick a new one instead.')) { dzPhotoSave(name, null); return; }
  var i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*';
  i.onchange = function () { if (i.files && i.files[0]) dzPhotoRead(name, i.files[0]); };
  i.click();
}
function dzPhotoRead(name, file) {
  var u = URL.createObjectURL(file), im = new Image();
  im.onload = function () {
    var S = 160, k = Math.min(im.width, im.height), c = document.createElement('canvas'); c.width = c.height = S;
    c.getContext('2d').drawImage(im, (im.width - k) / 2, Math.max(0, (im.height - k) * .2), k, k, 0, 0, S, S);   // keep the head: crop from the upper part
    URL.revokeObjectURL(u); dzPhotoSave(name, c.toDataURL('image/jpeg', .8));
  };
  im.onerror = function () { URL.revokeObjectURL(u); if (typeof showStatus === 'function') showStatus('That file could not be read as a picture. Try a JPG or PNG.'); };
  im.src = u;
}
// Photo beside the athlete's name in the page header, and in the sidebar card
function dzHeader() {
  var t = document.getElementById('topbarPlayer'), n = typeof currentPlayer !== 'undefined' ? currentPlayer : null; if (!t || !n) return;
  var L = t.closest('.topbar-left'), h = document.getElementById('dz-head'); if (!h) { h = document.createElement('div'); h.id = 'dz-head'; L.insertBefore(h, L.firstChild); }
  h.innerHTML = dzAvatar(n, 52, true);
  var a = document.querySelector('#mw-pick-btn .player-avatar'), src = dzPhotos()[n];
  if (a) { var on = dzPhotoOK(src); a.classList.toggle('dz-has', on); if (on) a.innerHTML = '<img src="' + src + '" alt="">'; else if (a.querySelector('img')) a.textContent = dzInitials(n); }
}

// ── Last 14 days, one mark a day (Mark's rule, Dec 22) ─────────────────────
// green = he logged anything at all (a set, a check-in, a finished session) · yellow = opened his link, logged nothing ·
// red = a session was planned and he never opened it · dash = nothing planned.
// Opens are only on record from the afternoon of Dec 16, 2026: earlier days with no log are 'u' (unknown), never red.
var DZ_OPEN_FROM = '2026-12-17';
function dzDays(name) {
  var st = typeof ofStats === 'function' ? ofStats(name) : null, t = tvISO(), plan = {}, logd = {}, opn = {}, rows = typeof ofRowsFor === 'function' ? ofRowsFor(name) : [];
  rows.forEach(function (r) {
    var pb = r.pb, log = r.log || {}; if (!pb || !pb.weekData) return;
    // Planned = his current program, and earlier ones up to the day it started (not a replaced duplicate)
    var cur = !!(st && st.row && (st.row === r || st.row.id === r.id)), from = st && st.span ? st.span.start : '', at = {};
    pb.weekData.forEach(function (wk, wi) {
      (wk.days || []).forEach(function (d, di) {
        var dt = TC.dayDate(pb, wi, di); if (!dt) return; var iso = tvISO(dt); at[wi + '-' + di] = iso;
        if (TC.dayHasWork(d) && (cur || iso < from)) plan[iso] = 1;
      });
    });
    Object.keys(log).forEach(function (k) {
      var v = log[k], m; if (!v) return;
      if (k.indexOf('open:') === 0) { opn[k.slice(5)] = 1; return; }
      if (k.indexOf('ready:') === 0) { if (!v.skipped) logd[v.date || k.slice(6, 16)] = 1; return; }
      if (!(m = /^day:(\d+-\d+)$/.exec(k) || /^(\d+-\d+)-\d+-\d+-\d+$/.exec(k)) || !v.done) return;
      if (at[m[1]] && (k.indexOf('day:') === 0 || !v.auto)) logd[at[m[1]]] = 1;          // the day it was planned for
      if (!v.auto && (v.date || v.t)) logd[v.date || tvISO(new Date(v.t))] = 1;            // and the day he logged it
    });
  });
  var out = [];
  for (var i = 14; i >= 0; i--) { var iso = tvAdd(t, -i); out.push({ iso: iso, s: logd[iso] ? 'd' : opn[iso] ? 'v' : !plan[iso] ? 'o' : iso < DZ_OPEN_FROM ? 'u' : 'n', now: i === 0 }); }
  return out;
}
function dzStrip(name) {
  if (typeof TC === 'undefined') return '';
  var D = dzDays(name), n = function (s) { return D.filter(function (x) { return x.s === s; }).length; }, lbl = { d: 'logged', v: 'opened, nothing logged', n: 'not opened', u: 'nothing logged (opens were not tracked yet)', o: 'nothing planned' };
  if (n('o') === D.length) return '';
  return '<span class="dz-strip" role="img" aria-label="Last 14 days and today: ' + n('d') + ' logged, ' + n('v') + ' opened only, ' + n('n') + ' not opened">'
    + D.map(function (x) { return '<i class="' + x.s + (x.now ? ' now' : '') + '" title="' + escHtml(tvFmt(x.iso)) + ' · ' + lbl[x.s] + (x.now && x.s === 'n' ? ' yet' : '') + '"></i>'; }).join('') + '</span>';
}
function dzKey() {
  var k = function (c, l) { return '<span class="dz-strip"><i class="' + c + '"></i> ' + l + '</span>'; };
  return '<div class="dz-key" aria-hidden="true">' + k('d', 'logged') + k('v', 'opened') + k('n', 'not opened') + (tvAdd(tvISO(), -14) < DZ_OPEN_FROM ? k('u', 'before opens were tracked') : '') + k('o', 'nothing planned') + '<span>last mark is today</span></div>';
}

// ── Profile verdict: speed, jump, power, availability ───────────────────────
function dzVerdict(name, mlb, ys, B) {
  var rows = []; B.sections.forEach(function (s) { rows = rows.concat(s.rows.map(function (r) { return { r: r, s: s.title }; })); });
  var find = function (re, sec) { var x = rows.find(function (q) { return re.test(q.r.label) && q.r.cells && (!sec || q.s.indexOf(sec) === 0); }); return x && x.r; };
  var pick = [
    ['Speed', find(/^sprint speed/i, 'Speed') || find(/^Linear sprint — top/, 'Speed')],
    ['Jump', find(/^Jump height/i, 'Jump')],
    ['Power', find(/^Peak power/i, 'Jump')]
  ].filter(function (x) { return x[1]; });
  var verdict = {}, last = ys[ys.length - 1];
  var tiles = pick.map(function (x) {
    var r = x[1], have = ys.filter(function (y) { return r.cells[y]; }), y = have[have.length - 1], c = r.cells[y], a = r.cells[have[0]];
    if (have.length > 1 && r.swc) { var d = (c.v - a.v) * (r.lower ? -1 : 1); verdict[x[0]] = d > r.swc ? 'up' : d < -r.swc ? 'down' : 'hold'; }
    return '<div><div class="dz-v-l">' + x[0] + '</div><div class="dz-v-n">' + yrFmt(r, c.v) + '<small>' + escHtml(r.unit || '') + '</small></div>'
      + '<div class="dz-v-t">' + escHtml((c.tag || '').replace(/^ · /, '')) + (y !== last ? ' · ' + y : '') + '</div>'
      + '<div class="dz-v-c">' + yrSpark(r, ys) + (have.length > 1 ? sciVerdictHTML(c.v - a.v, r.swc, { lower: r.lower, dec: r.dec, short: true, what: 'since ' + have[0] }) + ' since ' + have[0] : '') + '</div></div>';
  });
  var S = mlb && mlb.seasons && mlb.seasons[last], il = (mlb && mlb.il || []).filter(function (s) { return s.year === last; });
  if (S) {
    var days = il.reduce(function (t, s) { return t + (s.days || 0); }, 0);
    tiles.push('<div><div class="dz-v-l">Availability</div><div class="dz-v-n">' + S.g + '<small>of 162 games</small></div><div class="dz-v-t">' + (il.length ? il.length + ' IL stint' + (il.length > 1 ? 's' : '') + (days ? ', ' + days + ' days' : '') : 'No injured-list time') + '</div>'
      + '<div class="dz-v-c">' + ys.filter(function (y) { return mlb.seasons[y] && y !== last; }).map(function (y) { return y + ': ' + mlb.seasons[y].g; }).join(', ') + '</div></div>');
  }
  if (!tiles.length) return '';
  // Only says what the numbers support: "up" and "down" are changes beyond the smallest worthwhile change
  var of = function (k) { return Object.keys(verdict).filter(function (x) { return verdict[x] === k; }); };
  var list = function (a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; };
  var cap = function (s) { return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase(); }, be = function (a) { return a.length > 1 ? ' are ' : ' is '; };
  var say = [['up', 'up'], ['down', 'down'], ['hold', 'holding steady']].map(function (k) { var a = of(k[0]); return a.length ? cap(list(a)) + be(a) + k[1] + '.' : ''; }).filter(Boolean).join(' ');
  if (!say) say = tiles.length ? 'Not enough seasons on file yet to call a trend.' : '';
  return '<section class="dz-verdict"><div class="dz-printname">' + escHtml(name) + '</div><div class="dz-v-top"><div class="dz-v-say">' + say + '<small>' + ys[0] + ' to ' + last + '. A change counts only when it is bigger than the smallest worthwhile change.</small></div>'
    + '<button class="ap-btn yr-noprint" onclick="yrPrint()">🖨 Print / PDF</button></div><div class="dz-v-grid">' + tiles.join('') + '</div></section>';
}

// ── Boot ────────────────────────────────────────────────────────────────────
function dzBuilderState() { document.body.setAttribute('data-pb', typeof PB_STATE !== 'undefined' && PB_STATE && PB_STATE.weekData && PB_STATE.weekData.length ? 'open' : 'empty'); }
(function () {
  var st = document.createElement('style'); st.id = 'dz-css'; st.textContent = dzInlineCSS() + DZ_CSS;
  Array.prototype.forEach.call(document.styleSheets, dzLift);
  document.head.appendChild(st);
  // Modules that add their styles later get the same treatment
  if (window.MutationObserver) new MutationObserver(function (ms) {
    ms.forEach(function (m) { m.addedNodes.forEach(function (n) { if (n.nodeName === 'STYLE' && n.id !== 'dz-css' && n.sheet) dzLift(n.sheet); }); });
  }).observe(document.head, { childList: true });
  Hooks.on('nav:tab', function () { window.scrollTo(0, 0); var c = document.querySelector('.content'); if (c) c.scrollTop = 0; dzBuilderState(); setTimeout(dzHeader, 0); }, 'design · open at the top');
  Hooks.on('player:selected', function () { setTimeout(dzHeader, 0); }, 'design · photo');
  Hooks.on('data:loaded', function () { setTimeout(dzHeader, 0); }, 'design · photo');
  Hooks.on('pb:dayGrid', dzBuilderState, 'design · one solid button');
  Hooks.on('pb:loaded', dzBuilderState, 'design · one solid button');
  dzBuilderState(); setTimeout(dzHeader, 0);
})();
