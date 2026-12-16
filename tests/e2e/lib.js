// End-to-end test harness: serves this checkout of the dashboard, swaps CDN scripts
// for local copies, and backs Supabase with an in-memory "cloud" shared by every page.
// Suites: tests/e2e/*-test.js · run all: npm run e2e · one: node tests/e2e/team-test.js
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

// CDN libraries are served from node_modules (devDependencies) so tests never touch the network
const NM = path.resolve(__dirname, '..', '..', 'node_modules');
const VENDOR = {
  'supabase-js': path.join(__dirname, 'mock-supabase.js'),
  'chart.umd.min.js': path.join(NM, 'chart.js/dist/chart.umd.js'),
  'chartjs-plugin-annotation.min.js': path.join(NM, 'chartjs-plugin-annotation/dist/chartjs-plugin-annotation.min.js'),
  'xlsx.full.min.js': path.join(NM, 'xlsx/dist/xlsx.full.min.js'),
};
const ROOT = path.resolve(__dirname, '..', '..');

function serve(root, port) {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml' };
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]);
    if (p.startsWith('/cubs-sc/')) p = p.slice('/cubs-sc'.length);
    if (p === '/' || p === '') p = '/index.html';
    const f = path.join(root, p);
    if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('nf'); }
    res.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    fs.createReadStream(f).pipe(res);
  });
  return new Promise(r => srv.listen(port, () => r(srv)));
}

// ── In-memory cloud ──────────────────────────────────────────────────────────
function makeDB(seed) {
  const T = JSON.parse(JSON.stringify(seed || {}));
  const log = [];
  function tbl(t) { return (T[t] = T[t] || []); }
  function likeRe(p) { return new RegExp('^' + String(p).replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/[%*]/g, '.*') + '$', 'i'); }
  function test(row, [op, c, v]) {
    const x = row[c];
    switch (op) {
      case 'eq': return String(x) === String(v);
      case 'neq': return String(x) !== String(v);
      case 'gte': return x >= v; case 'lte': return x <= v; case 'gt': return x > v; case 'lt': return x < v;
      case 'like': case 'ilike': return likeRe(v).test(String(x == null ? '' : x));
      case 'is': return v === null ? x == null : x === v;
      case 'in': return v.map(String).includes(String(x));
      case 'not': { const [o2, v2] = v; return !test(row, [o2, c, v2]); }
      case 'or': return String(v).split(',').some(part => { const m = part.match(/^(\w+)\.(eq|ilike|like)\.(.*)$/); return m ? test(row, [m[2], m[1], m[3]]) : false; });
      case 'contains': return JSON.stringify(x || '').includes(JSON.stringify(v).slice(1, -1));
      default: return true;
    }
  }
  function run(reqS) {
    const q = JSON.parse(reqS);
    if (q.rpc) return rpc(q.rpc, q.args || {});
    const rows = tbl(q.t); log.push(q.op + ' ' + q.t);
    const match = rows.filter(r => q.f.every(f => test(r, f)));
    const now = new Date().toISOString();
    let data = null;
    if (q.op === 'select') {
      data = match.slice();
      if (q.o) data.sort((a, b) => (a[q.o[0]] > b[q.o[0]] ? 1 : a[q.o[0]] < b[q.o[0]] ? -1 : 0) * (q.o[1] ? 1 : -1));
      if (q.rng) data = data.slice(q.rng[0], q.rng[1] + 1);
      if (q.lim != null) data = data.slice(0, q.lim);
      if (q.cols && q.cols !== '*') { const cs = q.cols.split(',').map(s => s.trim()); data = data.map(r => { const o = {}; cs.forEach(c => { o[c] = r[c] === undefined ? null : r[c]; }); return o; }); }
      if (q.opts && q.opts.head) return JSON.stringify({ data: null, count: match.length, error: null });
    } else if (q.op === 'insert' || q.op === 'upsert') {
      const list = Array.isArray(q.payload) ? q.payload : [q.payload];
      const keys = String(q.conf || 'id').split(',');
      data = list.map(p => {
        const ex = q.op === 'upsert' ? rows.find(r => keys.every(k => String(r[k]) === String(p[k]))) : null;
        if (ex) { Object.assign(ex, p, { updated_at: now }); return ex; }
        const n = Object.assign({ created_at: now, updated_at: now }, p); rows.push(n); return n;
      });
    } else if (q.op === 'update') {
      match.forEach(r => Object.assign(r, q.payload, { updated_at: now })); data = match;
    } else if (q.op === 'delete') {
      T[q.t] = rows.filter(r => !match.includes(r)); data = match;
    }
    if (q.one === 'single') { if (!data || data.length !== 1) return JSON.stringify({ data: null, error: { message: 'JSON object requested, multiple (or no) rows returned', code: 'PGRST116' } }); data = data[0]; }
    if (q.one === 'maybe') data = data && data.length ? data[0] : null;
    return JSON.stringify({ data, count: Array.isArray(data) ? data.length : null, error: null });
  }
  // Server functions the athlete link uses (same rules as the real ones)
  const api = { offline: false };
  function linkAthlete(tok) { if (!tok || String(tok).length < 8) return null; const r = tbl('cubs_sc_data').find(x => x.key === 'alink:' + tok); try { return r ? JSON.parse(r.value).athlete : null; } catch (e) { return null; } }
  function rpc(name, a) {
    log.push('rpc ' + name);
    const err = m => JSON.stringify({ data: null, error: { message: m } });
    if (name === 'athlete_get_ramp_logs') { const who = linkAthlete(a.tok); const o = {}; if (who) tbl('ramp_logs').filter(r => r.athlete === who).forEach(r => { o[r.day] = r.log; }); return JSON.stringify({ data: o, error: null }); }
    if (name === 'athlete_save_ramp_log') {
      if (api.offline) return err('Failed to fetch');
      const who = linkAthlete(a.tok); if (!who) return err('not allowed');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(a.day || '')) return err('bad day');
      if (!a.log || typeof a.log !== 'object' || JSON.stringify(a.log).length > 4000) return err('bad log');
      const rows = tbl('ramp_logs'); const ex = rows.find(r => r.athlete === who && r.day === a.day); const now = new Date().toISOString();
      if (ex) { ex.log = a.log; ex.updated_at = now; } else rows.push({ athlete: who, day: a.day, log: a.log, updated_at: now });
      return JSON.stringify({ data: { updated_at: now }, error: null });
    }
    if (name === 'coach_health') return JSON.stringify({ data: api.health || { autolog: { at: new Date(Date.now() - 9 * 36e5).toISOString(), status: 'succeeded' }, backup: { at: new Date(Date.now() - 3 * 864e5).toISOString(), n: 2 }, db_mb: 27 }, error: null });
    return JSON.stringify({ data: null, error: { code: 'PGRST202', message: 'function not found' } });
  }
  return { T, run, log, api };
}

async function launch() {
  // CI installs Playwright's Chromium; elsewhere set CHROME_PATH to use an installed Chrome
  return chromium.launch(Object.assign({ args: ['--no-sandbox'] }, process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}));
}

// A "device": its own browser context (own localStorage) sharing the cloud.
async function device(browser, db, base, opts) {
  opts = opts || {};
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.exposeFunction('__mockdb', s => db.run(s));
  await ctx.route('**/*', route => {
    const u = route.request().url();
    if (u.startsWith(base)) return route.continue();
    for (const k of Object.keys(VENDOR)) if (u.includes(k)) return route.fulfill({ path: VENDOR[k], contentType: 'text/javascript' });
    return route.fulfill({ status: 204, body: '' });   // fonts, analytics, anything external
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  page.on('dialog', d => { (page._dialogs = page._dialogs || []).push(d.type() + ': ' + d.message()); (page._onDialog ? page._onDialog(d) : d.accept()); });
  if (opts.localStorage) await ctx.addInitScript(ls => { if (!sessionStorage.getItem('__seeded')) { for (const k in ls) localStorage.setItem(k, ls[k]); sessionStorage.setItem('__seeded', '1'); } }, opts.localStorage);
  return { ctx, page, errors };
}

async function boot(page, base, ms) {
  await page.goto(base + '/cubs-sc/index.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof PB_STATE !== 'undefined' && typeof SAVED_PROGRAMS !== 'undefined', null, { timeout: 20000 });
  await page.waitForTimeout(ms || 2500);
}

// Screenshots only when E2E_SHOTS=<folder> is set (for looking at a change by eye)
function shotsDir(name) { const d = process.env.E2E_SHOTS; if (!d) return null; const p = path.join(d, name); fs.mkdirSync(p, { recursive: true }); return p; }
async function shot(page, name, file, opts) { const d = shotsDir(name); if (d) await page.screenshot(Object.assign({ path: path.join(d, file + '.png') }, opts || {})); }

module.exports = { ROOT, serve, makeDB, launch, device, boot, shot };
