// ═══════════════════════════════════════════════════════════════════════════
// 🩺 Pain handoff — from the Inbox, "Sent to AT" copies a ready-to-paste pain report for the athletic
// trainer, records who / when, and marks the item handled. Team view then shows the pain as handled
// (seen ✓ / 🩺 AT notified) instead of keeping him red for 7 days. (Mark, Dec 16 review)
// Store (synced): cubs_sc_pain_handoff_v1 = { inboxItemId: { at, text } }
// ═══════════════════════════════════════════════════════════════════════════
var PH_KEY = 'cubs_sc_pain_handoff_v1';
function phStore() { try { return JSON.parse(localStorage.getItem(PH_KEY) || '{}') || {}; } catch (e) { return {}; } }
function phFmt(t) { return new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); }
// Handled = marked done in the Inbox, or sent to the AT
function phState(id) {
  if (!id) return null;
  var h = phStore()[id]; if (h) return { at: h.at, how: h.resolved ? 'resolved' : 'at' };
  var d = typeof INBOX_DONE !== 'undefined' && INBOX_DONE[id]; return d ? { at: d, how: 'seen' } : null;
}
// ✓ Resolved = he's over it: that report stops showing on Team, Spring Readiness and Today. A new report shows again.
function phResolve(id, name) {
  if (!id) return;
  var s = phStore(); s[id] = Object.assign({}, s[id], { at: (s[id] || {}).at || Date.now(), resolved: Date.now() });
  lsSave(PH_KEY, JSON.stringify(s), 'Pain resolved · ' + (name || ''));
  if (typeof INBOX_DONE !== 'undefined' && !INBOX_DONE[id]) { INBOX_DONE[id] = Date.now(); if (typeof saveInboxDone === 'function') saveInboxDone(); }
  if (typeof syncToSupabase === 'function') setTimeout(syncToSupabase, 800);
  if (typeof showStatus === 'function') showStatus('✓ Marked resolved' + (name ? ' · ' + name : ''));
  var pg = typeof currentPage !== 'undefined' ? currentPage : '';
  if (pg === 'team') renderTeamView(); else if (pg === 'today') renderToday(); else if (pg === 'spring') renderSpringReadiness(); else if (pg === 'inbox') renderInbox();
}
function phResolveBtn(pain, name, icon) {
  if (!pain || !pain.id) return '';
  return '<button class="ap-btn' + (icon ? ' ap-btn-icon' : '') + '" onclick="event.stopPropagation();phResolve(\'' + jsq(pain.id) + '\',\'' + jsq(name) + '\')" title="' + escHtml(pain.txt) + ' (' + escHtml(tvFmt(pain.date)) + ') is resolved. Stops showing it; a new report shows again." aria-label="Pain resolved">' + (icon ? '✓' : 'Resolved') + '</button>';
}
function phText(i) {
  return 'Pain report — ' + i.athlete + ' (' + (i.date ? phFmt(i.date + 'T12:00:00') : 'today') + '): ' + String(i.title || '').replace(/^🚩\s*Pain\s*/, '').replace(/^—\s*/, '')
    + (i.detail ? ' · ' + i.detail : '') + '. Can you check in with him?';
}
function phButton(i) {
  var h = phStore()[i.id];
  if (h && h.resolved) return '<span style="font-size:12px;color:#4ade80;">✓ Resolved ' + phFmt(h.resolved) + '</span>';
  if (h) return '<span title="' + escHtml(h.text || '') + '" style="padding:6px 10px;border-radius:6px;font-size:11px;color:#4ade80;border:1px solid rgba(74,222,128,.35);">🩺 AT notified ' + phFmt(h.at) + '</span>';
  return '<button onclick="phSend(\'' + jsq(i.id) + '\')" title="Copies a pain report for the athletic trainer and marks this handled" style="padding:6px 10px;background:rgba(239,68,68,.12);border:1px solid rgba(239,68,68,.45);border-radius:6px;color:#f87171;font-size:11px;font-weight:700;cursor:pointer;">🩺 Sent to AT</button>';
}
async function phSend(id) {
  var i = (typeof inboxItems === 'function' ? inboxItems() : []).find(function (x) { return x.id === id; }); if (!i) return;
  var txt = phText(i), copied = false;
  try { await navigator.clipboard.writeText(txt); copied = true; } catch (e) { copied = false; }
  var s = phStore(); s[id] = { at: Date.now(), text: txt };
  lsSave(PH_KEY, JSON.stringify(s), 'Pain handoff · ' + i.athlete);
  if (typeof INBOX_DONE !== 'undefined') { INBOX_DONE[id] = Date.now(); if (typeof saveInboxDone === 'function') saveInboxDone(); }
  if (typeof syncToSupabase === 'function') setTimeout(syncToSupabase, 800);
  if (typeof renderInbox === 'function') renderInbox();
  if (typeof showStatus === 'function') showStatus(copied ? '🩺 Pain report copied — paste it into your text to the AT' : '🩺 Marked as sent to the AT');
  if (!copied) { try { window.prompt('Copy this for the AT:', txt); } catch (e) {} }
}
