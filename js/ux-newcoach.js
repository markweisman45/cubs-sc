// js/ux-newcoach.js — first-use clarity fixes (Dec 2026 new-coach walkthrough)
//   1. Athlete-page panes that sat outside #page-dashboard in the markup (Program History,
//      Calendar, HE Runs, 1RM) are moved inside it, so they only show on the Athlete page
//      instead of leaking onto Team, Inbox, Plan, etc.
//   2. Annual Plan row labels get plain-language tooltips for the short codes.
(function () {
  function ncFixDashPanes() {
    var pd = document.getElementById('page-dashboard');
    if (!pd) return;
    document.querySelectorAll('[id^="dash-"]').forEach(function (el) {
      if (el.id === 'dash-btn' || pd.contains(el) || el.contains(pd)) return;
      if (!/(^|\s)(page|card)(\s|$)/.test(el.className) && !el.querySelector('.card')) return;
      pd.appendChild(el);
    });
  }
  window.ncFixDashPanes = ncFixDashPanes;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ncFixDashPanes);
  else ncFixDashPanes();

  var NC_LABEL_TIPS = {
    'Season Phase': 'Colour band for the part of the year: off-season, spring training, in-season',
    'Block Phase': 'Training block each week. Acc = Accumulation · Trn = Transmutation · Rlz = Realization · Spr = Spring Training · In-S = In-Season · RL = Reload · SB = Structural Balance · DL = Deload · Off = Off-Season. Hover a cell for the full name.',
    '📡 Live Program': 'The program on the athlete’s phone this week (W1, W2…) and how many sessions he has logged',
    'Linked Program': '📡 live on his phone · 🔗 linked, not sent yet · ⚠️ linked program was deleted (click to relink) · ＋ nothing linked',
    'Method': 'How load progresses: Lin = linear · Wave = wave loading · DUP = daily undulating · Blk = block',
    'Sets × Reps': 'Main-lift sets × reps for the week (faded = projected, no program yet)',
    'Intensity %': 'Main-lift % of 1RM for the week (faded = projected)',
    'Ramp Phase': 'Baseball ramp stage: Entry = re-entry · Base = build · Ext = extend · Pos = position work · Game = game-like · Camp · ST = spring training. Lockout track: 3inn = 3-inning ready · Hold · Rbld = rebuild · GmRdy = game-ready · Full = fully ready',
    'Context (H/T/R)': 'Highest game-context level that week for Hitting / Throwing / Running (1 = low, 6 = game). Hover a cell for each one.',
    'Top Intent': 'Highest % of max effort that week across throwing, swinging and sprinting',
    'Done vs plan': 'Ramp days he logged vs what the sheet planned for that week'
  };
  window.NC_LABEL_TIPS = NC_LABEL_TIPS;

  if (typeof Hooks !== 'undefined') {
    Hooks.transform('annual:grid', function (h, M, opts) {
      if (opts && opts.print) return h;
      return String(h).replace(/<td class="lbl"([^>]*)>([^<]*)/g, function (m, attrs, label) {
        if (/title=/.test(attrs)) return m;
        var key = label.trim(), tip = NC_LABEL_TIPS[key] || (key.indexOf('Done vs plan') === 0 ? NC_LABEL_TIPS['Done vs plan'] : null);
        if (!tip) return m;
        return '<td class="lbl"' + attrs + ' title="' + escHtml(tip) + '" style="cursor:help;">' + label;
      });
    }, 'new-coach · plan row tooltips');
  }
})();
