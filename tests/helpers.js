// Test helpers: load the dashboard's real code into a sandbox so tests check the
// exact functions the site runs — nothing is copied or re-implemented.
const fs = require('fs'), path = require('path'), vm = require('vm');
const acorn = require('acorn');
const ROOT = path.join(__dirname, '..');

function read(rel) { return fs.readFileSync(path.join(ROOT, rel), 'utf8'); }

// Minimal browser stand-ins for files that touch the page while loading
function stubDocument() {
  const el = () => ({ style: {}, appendChild() {}, insertAdjacentHTML() {}, querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, setAttribute() {}, remove() {} });
  return {
    createElement: el, head: el(), body: el(), documentElement: el(),
    getElementById: () => null, querySelector: () => null, querySelectorAll: () => [],
    addEventListener() {}, readyState: 'complete',
  };
}

function context(extra) {
  const store = {};
  const ctx = {
    console, Math, Date, JSON, Object, Array, String, Number, Boolean, RegExp, Error, Promise, Set, Map, isFinite, isNaN, parseInt, parseFloat,
    setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {},
    localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } },
    document: stubDocument(),
  };
  ctx.window = ctx; ctx.self = ctx;
  Object.assign(ctx, extra || {});
  return vm.createContext(ctx);
}

// Run whole files (they define globals on the context)
function loadFiles(ctx, files) { files.forEach(f => vm.runInContext(read(f), ctx, { filename: f })); return ctx; }

// Pull named top-level functions / vars out of files and run only those
function loadNames(ctx, files, names) {
  const want = new Set(names), found = new Set(), parts = [];
  files.forEach(f => {
    const src = read(f);
    acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'script' }).body.forEach(n => {
      const nms = n.type === 'FunctionDeclaration' ? [n.id.name]
        : n.type === 'VariableDeclaration' ? n.declarations.filter(d => d.id.type === 'Identifier').map(d => d.id.name) : [];
      const hit = nms.filter(x => want.has(x) && !found.has(x));
      if (hit.length) { nms.forEach(x => found.add(x)); parts.push(src.slice(n.start, n.end)); }
    });
  });
  const missing = names.filter(n => !found.has(n));
  if (missing.length) throw new Error('not found in ' + files.join(', ') + ': ' + missing.join(', '));
  vm.runInContext(parts.join('\n'), ctx);
  return ctx;
}

// Build daily rows ending on refDate: loads[0] is the oldest day
function rows(loads, refISO, field) {
  const ref = new Date(refISO + 'T00:00:00');
  return loads.map((v, i) => {
    const d = new Date(ref); d.setDate(d.getDate() - (loads.length - 1 - i));
    const iso = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    return field === 'td' ? { date: iso, heDist: 0, dist: v } : { date: iso, heDist: v, dist: v };
  });
}

module.exports = { ROOT, read, context, loadFiles, loadNames, rows };
