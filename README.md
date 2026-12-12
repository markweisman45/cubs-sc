# Mark Weisman Strength & Conditioning — Athlete Dashboard

Athlete readiness, performance and programming dashboard for professional athletes and private clients.

## Access

**[Open Dashboard →](https://markweisman45.github.io/cubs-sc/)** · Coach sign-in required · Athlete program pages: `program.html?id=…`

## Features

- Roster manager (sidebar **✎ Manage**): add athletes, set group (position player, pitcher, private client), position and number, mark athletes inactive (`js/roster.js`; saved in key `cubs_sc_roster_v1`)
- Load monitoring: strain & monotony (Foster), EWMA ACWR for HE and total distance, safe-distance range
- CMJ / ABCMJ trends (VALD ForceDecks), HE runs & speed zones, 1RM tracker
- Program Builder (single session, weekly, mesocycle), exercise library with video links. **1️⃣ Start a program**: pick Sandbox or an athlete, then 📚 Template (one browser for your saved templates, your library — Reload, Spring, In-Season by role, built-in phases — and the Method Library), 🔨 Scratch, or 📂 Saved
- Annual plan, calendar, Return to Performance protocols, workload planner
- Method Library: pre-made phases built from the programming spec (Hypertrophy Clusters, Poliquin, KILO, Conjugate, Triphasic, Undulated, VJP, Francis High/Low, 95 MPH Body, Taper, In-Season RE/DE, Prep, Transition, Deload) in 4- and 3-day versions, pitcher versions where the source calls for one, and private-client versions. Annual Plan → 🧭 Plan Templates lays a full year onto an athlete or group; 🚀 Start Program on a block loads its phase sized to the block (`js/method-library.js`, `data/method-templates.js`)
- KILO advanced (Specialty Technique Seminar): test-driven GPP blocks (ESD under / over 125% → eccentric + isometric, or isometric + explosive) and SPP blocks (XSD under / over 80% → fast eccentric, explosive, starting strength, or iso-dynamic + reactive), 12-week short blocks, the MLB infielder case study, pre-competition, a 2-day in-season method rotation, the 12-week plyo plan, and the Athlete — KILO Test-Driven annual plan. In the day editor, 🧪 on any lift row applies a KILO method (concentric, extended sets, eccentric, yielding / overcoming isometric, speed-strength, contrast / complex) with sets, reps, load, tempo, rest and notes, and warns on supra-maximal eccentrics under 2 years of training age (set per athlete in the 🧪 menu) or isometric sets over 40 s
- Every spec tab in the Method Library: ALTIS speed (general prep, acceleration, max velocity, baseball gamespeed, in-season, criteria-gated return to performance, Athlete — ALTIS Speed Year), Simmons Special Strength, Triphasic HS 3-day undulated off-season (+ Minor-League annual plan), The System monthly rep budgets (novice 800 / advanced 1,000), Zatsiorsky UConn non-linear + RFD, 8 Vector COD plyo progression, Supertraining concentrated block → LDTE, VBT in-season, Westside assessment workout and a Jovanović agile DUP phase — pitcher versions where the tab calls for one
- Methods picker: 🧪 on lift rows covers 198 methods from 14 sources (KILO, Westside, Simmons, VBT, Triphasic, Triphasic HS, Poliquin, Jovanović, Hypertrophy Clusters, Bompa, Zatsiorsky, Supertraining, 8 Vector, The System); ⚡ on speed rows covers the ALTIS Gamespeed zones and special methods plus 8 Vector, Triphasic HS, Francis, Bompa and System speed doses. The ⚡ menu stores each athlete's fly-10 (or uses HE Runs top speed) and ALTIS mailboxes (push / pull, F-V, rise, single / double leg, horse type, stride) to show zone targets in m/s and mph, MSS rest, pusher / puller cues and F-V sled loads. The day editor shows the ALTIS volume budget (accel ≤ 300 m, MSS 120–400 m, HiS ≤ 6 reps) and flags MSS rest, slow eccentrics above 85%, quality reps per set, The System per-session caps, and drop-jump / supra-max training age
- Team view (home), Spring Readiness, Daily Brief (in-season), PDF reports, coach notes per athlete; Plan = Program Builder · My Programs · Calendar · Plan Timeline
- Speed readiness from HE runs: max-velocity exposure, effort-matched fatigue, sprint profile, RTP speed (`js/speed-intel.js`)
- Bulk assign (Inbox → **📦 Assign a block**): one template per group (position players, pitchers, private clients) sent to many athletes at once; athletes with no program are pre-checked, athletes whose block has ended or ends within 7 days are listed. Each still gets his own 1RM loads, equipment swaps, RTP limits and permanent link; flags anyone with no 1RM (`js/bulk-assign.js`)
- Program Builder **▦ Day across weeks** (button left of the week tabs): pick Day 1, Day 2 … and see that day in every week side by side — edit sets × reps, load and tempo (or distance and % effort on speed rows) in place, copy one week's prescription to the rest, add or remove an exercise per week, mark deload weeks, and re-apply Linear / Wave / DUP / Block progression to one day or the whole program at any time. Methods (🧪 / ⚡) apply to this week, this week and later, or every week; wave methods (50 / 55 / 60%) step their load each week and deload weeks get ~60% of the sets. Copying a day or week keeps a method's prescription and no longer caps loads over 100% (`js/pb-weeks.js`, loaded by `js/method-library.js`)
- Program Builder tools (`js/pb-tools.js`): **↶ / ↷ undo and redo** (Ctrl+Z / Ctrl+Shift+Z, last 40 changes); **week-to-week checks** in ✓ Program Check (exercise missing mid-block or dropping out early, a day empty in one week, % load up more than 10% week to week, a method that stops partway, no deload in a 4+ week block); **weekly totals** under ▦ Day across weeks (lift sets, sprint m, 95%+ m — for the day and the whole week); In-Season (2-day) from scratch builds 2 lift days; day cards and the day editor fit the screen; **👁 View as athlete** opens his page with the draft (`program.html?draft=1&preview=1`, read from this browser only) showing his lbs, swaps and RTP limits, and lists lifts with no 1RM
- Live program edits: change one athlete's sent program (move/swap days, push the week back, add blocks or weeks) and it updates on his phone with a "coach updated" banner (`js/program-edit.js`)
- Program history: every send, re-send, live edit and restore is saved as a version you can view or restore (`js/program-history.js`; stored in the cloud only, key `hist:<program id>`)
- One-page athlete profile across seasons — speed, jump, bat/arm, injuries & RTP, programs & consistency — printable to PDF (`js/athlete-profile.js`)
- Value Added: physical tools, defense, baserunning and WAR over the last 3 seasons — each vs the typical change for the player's age and vs league average. Baseball Savant is pulled live; FanGraphs is cached compactly in the cloud (key `cache:fangraphs`) (`js/savant.js`, `js/value-added.js`)

## Code layout & checks

Developer guide: **[CLAUDE.md](CLAUDE.md)** (layout, conventions, release steps).

- The dashboard core lives in `js/app/01-…21-*.js`; features are separate files in `js/` that plug in through `js/app/00-hooks.js`. Shared helpers: `js/util.js`.
- **Checks** (Node 22, `npm ci` first), all run by GitHub on every push (`.github/workflows/tests.yml`) — a red ✗ on a commit means something broke:
  - `npm run stamp:check` — every script reference carries a current content stamp (`npm run stamp` refreshes them; never edit `?v=` by hand)
  - `npm run check` — no new undefined names, broken `onclick` handlers, missing element ids or duplicate definitions
  - `npm test` — core calculations (ACWR, monotony/strain, loads, progressions, noise bands, page structure)
  - `npm run e2e` — 8 suites in a real headless browser against a mock cloud: every page and tab opens cleanly, two-device sync, equipment swaps, ramp logging, Team view and one-tap logging, Program Builder, Spring Readiness / Plan, sports-science layer
  - `npm run verify` runs all four.
- **Error logging:** `js/error-log.js` loads first on both pages and saves uncaught errors — and errors caught inside hooks — to the Supabase table `client_errors` (page path only, never the query string or athlete data; max 15 per page load). A red badge appears bottom-right when something broke this session; history in **🩺 Data Check → App errors**.

## Athlete groups

| Group | Sees | Team views |
|---|---|---|
| Position players | All tabs | Included |
| Pitchers | Jumps, Workload, 1RM, Programs, Calendar | Rankings by metric only |
| Private clients | Jumps, Workload, 1RM, Programs, Calendar | Never included |
| Inactive (any group) | All their data, kept | Not listed, not included |

## Files

| File | What it is |
|---|---|
| `index.html` | Coach dashboard (all app code) |
| `data/oc-programs.js` | Program template library (loaded by `index.html`) |
| `data/mw-templates.js` | Template library in Mark's style (Reload, Spring ramp, In-season by role) |
| `data/method-templates.js` | Method Library phase + annual plan templates — generated, don't edit by hand |
| `tools/build-method-templates.js` | Generator for `data/method-templates.js` (`node tools/build-method-templates.js`); fails if an exercise isn't in the library |
| `js/roster.js` | Roster manager (add athletes, groups, inactive) |
| `js/method-library.js` | Method Library browser, Annual Plan templates, block → template loading |
| `js/training-core.js` | Shared program/log logic for both pages, including log remapping for live edits |
| `js/coach-loop.js`, `js/speed-intel.js`, `js/program-edit.js` | Inbox, program checks, equipment/RTP prep, speed flags, live editing |
| `program.html`, `sw.js`, `manifest.json`, icons | Athlete-facing program page (installable PWA) |

## Data

- Each browser keeps a working copy in `localStorage`; **Supabase (`cubs_sc_data`) is the shared copy**, protected by row-level security (coach sign-in).
- Changes sync automatically after imports and edits. The sidebar shows the last sync time and any unsynced changes; **☁️ Sync to Cloud** pushes everything.
- Sync is newest-wins per data key (My Programs merges program by program, with deletions remembered): a device only overwrites the cloud with changes newer than the cloud copy, and pulls newer cloud copies on load.
- Game-log dates are stored as `YYYY-MM-DD`.
- **Download Backup** saves a full JSON copy of this browser's data.
- Every day and exercise in a sent program has a stable `uid`. When a program changes (live edit or re-send), logged sets are moved to follow their exercise; `pb_state.structVer` and `pb_state.remaps` let a phone that was offline upgrade its saved log. Logs for removed exercises are kept under `arch:` keys.

## Load-monitoring rules

- Numbers are calculated as of the later of the last logged day or yesterday.
- ACWR zones: green 0.85–1.15, yellow 0.75–0.85 / 1.15–1.25, red outside. Status checks HE and total-distance ACWR separately; the headline ACWR is whichever is further from 1.0.
- Strain thresholds are per athlete (their mean + 1 SD = yellow, + 2 SD = red), falling back to 2,000 / 3,500 until they have 28+ days of data.
- No load data for 14+ days → **No data** (grey) instead of a green light.

---
*Mark Weisman Strength & Conditioning — Private*
