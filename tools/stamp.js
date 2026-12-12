#!/usr/bin/env node
// ─────────────────────────────────────────────────────────────────────────────
// Cache-busting stamps: every reference to one of our own scripts gets
// ?v=<first 8 hex of the file's SHA-1>, in the HTML pages and in scripts that
// load other scripts (e.g. 'js/ramp.js?v=…' inside throwing.js).
// A browser only re-downloads a file when its stamp changes, so after any edit
// run:            npm run stamp
// CI runs:        npm run stamp:check   (fails if any stamp is stale)
// Stamps depend on content, so a file whose stamp changed changes too; the tool
// repeats until nothing moves.
// ─────────────────────────────────────────────────────────────────────────────
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const ROOT = path.resolve(__dirname, '..');
const CHECK = process.argv.includes('--check');
const PAGES = ['index.html', 'program.html'];
// Our scripts: js/**, data/** — referenced as src="js/x.js", src="js/x.js?v=3", 'js/x.js?v=3'
const REF = /(["'])((?:js|data)\/[\w\-\/.]+?\.js)(\?v=[\w.]+)?\1/g;

function walk(dir) {
  return fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap(d => {
    const rel = path.posix.join(dir, d.name);
    return d.isDirectory() ? walk(rel) : rel.endsWith('.js') ? [rel] : [];
  });
}
const files = PAGES.concat(walk('js'), walk('data'));
const text = {}; files.forEach(f => { text[f] = fs.readFileSync(path.join(ROOT, f), 'utf8'); });
const hash = f => crypto.createHash('sha1').update(text[f]).digest('hex').slice(0, 8);

// Only rewrite references that are actually loaded: <script src>, loadScript('…'), s.src = '…'
function stampIn(f) {
  let changed = false;
  const out = text[f].replace(REF, (m, q, ref, v, off, all) => {
    if (!text[ref]) return m;                       // not one of our files (or a path inside a comment)
    const before = all.slice(Math.max(0, off - 40), off);
    const isLoad = /src\s*=\s*$|src\s*=\s*$|\.src\s*=\s*$|load\w*\(\s*$|import\(\s*$|script\w*\(\s*$/i.test(before) || /\?v=/.test(v || '');
    if (!isLoad) return m;
    const want = q + ref + '?v=' + hash(ref) + q;
    if (want !== m) changed = true;
    return want;
  });
  if (changed) text[f] = out;
  return changed;
}
let pass = 0, any = true;
const stale = new Set();
while (any && pass < 8) {
  any = false; pass++;
  files.forEach(f => { if (stampIn(f)) { any = true; stale.add(f); } });
}
if (CHECK) {
  if (stale.size) {
    console.error('Stale ?v= stamps in: ' + [...stale].join(', ') + '\nRun: npm run stamp');
    process.exit(1);
  }
  console.log('stamps OK (' + files.length + ' files)');
} else {
  stale.forEach(f => fs.writeFileSync(path.join(ROOT, f), text[f]));
  console.log(stale.size ? 'stamped: ' + [...stale].join(', ') : 'stamps already current');
}
