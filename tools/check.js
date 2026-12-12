#!/usr/bin/env node
// ─────────────────────────────────────────────────────────────────────────────
// Static check of the whole site — run: npm run check  (CI runs it on every push)
// Per page (index.html, program.html — every script it loads, dynamic ones too):
// 1) names used but never defined (per page: index.html world, program.html world)
// 2) top-level names defined more than once (later one silently wins)
// 3) inline handlers (onclick=... in HTML and in JS-built HTML strings) calling undefined functions
// 4) getElementById('x') for ids that exist nowhere (markup or JS-built strings)
const fs = require('fs'), path = require('path');
const { Linter } = require('eslint');
const globals = require('globals');
const acorn = require('acorn'), walk = require('acorn-walk');
const root = path.resolve(__dirname, '..');
const UPDATE = process.argv.includes('--update-baseline');
const rd = f => fs.readFileSync(path.join(root, f), 'utf8');

function scriptsOf(htmlFile) {
  const html = rd(htmlFile); const out = []; let i = 0;
  const re = /<script\b([^>]*)>([\s\S]*?)<\/script>/g; let m;
  while ((m = re.exec(html))) {
    const src = (m[1].match(/src="([^"?]+)/) || [])[1];
    if (src) { if (!/^https?:/.test(src) && fs.existsSync(path.join(root, src))) out.push({ name: src, code: rd(src) }); }
    else if (!/type="(application\/ld\+json|text\/template)"/.test(m[1])) out.push({ name: htmlFile + '#inline' + (i++), code: m[2] });
  }
  return { html, scripts: out };
}
// dynamically loaded scripts (loadScript('js/..'))
function dynamicScripts(scripts) {
  const set = new Set();
  scripts.forEach(s => (s.code.match(/['"](js\/[\w\-\/]+\.js)(\?v=[\w.]+)?['"]/g) || []).forEach(x => set.add(x.replace(/['"]|\?v=[\w.]+/g, ''))));
  return [...set].filter(f => fs.existsSync(path.join(root, f)) && !scripts.some(s => s.name === f)).map(f => ({ name: f, code: rd(f), dynamic: true }));
}
function topDecls(code) {
  const ast = acorn.parse(code, { ecmaVersion: 'latest', sourceType: 'script', allowReturnOutsideFunction: true, locations: true });
  const out = [];
  for (const n of ast.body) {
    if (n.type === 'FunctionDeclaration' || n.type === 'ClassDeclaration') out.push({ name: n.id.name, line: n.loc.start.line, kind: n.type[0] === 'F' ? 'function' : 'class' });
    if (n.type === 'VariableDeclaration') n.declarations.forEach(d => { if (d.id.type === 'Identifier') out.push({ name: d.id.name, line: n.loc.start.line, kind: n.kind }); });
  }
  // window.X = ... anywhere
  walk.simple(ast, { AssignmentExpression(a) { const l = a.left; if (l.type === 'MemberExpression' && !l.computed && l.object.type === 'Identifier' && (l.object.name === 'window' || l.object.name === 'self' || l.object.name === 'globalThis')) out.push({ name: l.property.name, line: a.loc.start.line, kind: 'window' }); } });
  return out;
}
function world(htmlFile) {
  const { html, scripts: s0 } = scriptsOf(htmlFile);
  const scripts = s0.concat(dynamicScripts(s0));
  const defs = {};
  scripts.forEach(s => { try { topDecls(s.code).forEach(d => (defs[d.name] = defs[d.name] || []).push({ file: s.name, line: d.line, kind: d.kind })); } catch (e) { console.log('PARSE', s.name, e.message); } });
  // element ids create window globals too
  const ids = new Set((html.match(/\bid="([\w\-]+)"/g) || []).map(x => x.slice(4, -1)));
  const g = Object.assign({}, globals.browser, globals.es2021);
  Object.keys(defs).forEach(k => g[k] = 'writable');
  ['supabase', 'Chart', 'XLSX', 'jspdf', 'html2canvas', 'Papa', 'JSZip', 'pdfjsLib', 'Sortable', 'dayjs', 'marked', 'DOMPurify'].forEach(k => g[k] = 'readonly');
  const linter = new Linter();
  const undef = {};
  scripts.forEach(s => {
    const msgs = linter.verify(s.code, { env: { browser: true, es2022: true }, parserOptions: { ecmaVersion: 'latest', sourceType: 'script' }, globals: g, rules: { 'no-undef': ['error', { typeof: false }] } });
    msgs.forEach(m => { if (m.ruleId === 'no-undef') { const n = (m.message.match(/'([^']+)'/) || [])[1]; (undef[n] = undef[n] || []).push(s.name + ':' + m.line); } else if (m.fatal) console.log('FATAL', s.name, m.message); });
  });
  // inline handlers: on*="..." in html AND in any JS string
  const allText = html + '\n' + scripts.map(s => s.code).join('\n');
  const handlerCalls = {};
  const reH = /\bon(?:click|change|input|submit|keydown|keyup|keypress|blur|focus|mouseover|mouseout|mouseenter|mouseleave|dragstart|dragover|drop|dragend|dragleave|load|error|paste)\s*=\s*(\\?["'])([\s\S]*?)\1/g;
  let m; while ((m = reH.exec(allText))) {
    const body = m[2];
    (body.match(/(?:^|[^.\w$])([A-Za-z_$][\w$]*)\s*\(/g) || []).forEach(x => { const n = x.replace(/^[^A-Za-z_$]/, '').replace(/\s*\($/, ''); if (!['if', 'for', 'while', 'function', 'return', 'typeof', 'switch', 'catch'].includes(n)) (handlerCalls[n] = handlerCalls[n] || 0, handlerCalls[n]++); });
  }
  const builtins = new Set(Object.keys(g).concat(Object.getOwnPropertyNames(globalThis)).concat(['event', 'this']));
  const badHandlers = Object.keys(handlerCalls).filter(n => !defs[n] && !builtins.has(n) && !ids.has(n));
  // getElementById targets
  const idRefs = {};
  scripts.forEach(s => (s.code.match(/getElementById\(\s*['"]([\w\-]+)['"]\s*\)/g) || []).forEach(x => { const id = x.match(/['"]([\w\-]+)['"]/)[1]; (idRefs[id] = idRefs[id] || new Set()).add(s.name); }));
  const missingIds = Object.keys(idRefs).filter(id => !ids.has(id) && !new RegExp('id\\s*=\\s*\\\\?["\']' + id.replace(/-/g, '\\-') + '\\\\?["\']|id\\s*=\\s*\\\\?["\']' + id.replace(/-/g, '\\-') + "|\\.id\\s*=\\s*['\"]" + id).test(allText) && !allText.includes("'" + id + "'" + ' + ') );
  const dups = Object.entries(defs).filter(([k, v]) => v.filter(d => d.kind !== 'window').length > 1);
  return { scripts: scripts.length, undef, badHandlers: badHandlers.map(n => n + ' x' + handlerCalls[n]), missingIds: missingIds.map(id => id + ' <- ' + [...idRefs[id]].join(',')), dups };
}

// Known, reviewed exceptions live in tools/check-baseline.json (names guarded by
// typeof checks, ids created at runtime, vendor UMD wrappers). Anything NEW fails.
const BASE_F = path.join(__dirname, 'check-baseline.json');
const base = fs.existsSync(BASE_F) ? JSON.parse(fs.readFileSync(BASE_F, 'utf8')) : {};
const found = {}, problems = [];
for (const page of ['index.html', 'program.html']) {
  const r = world(page);
  const cur = {
    undefined: Object.keys(r.undef).sort(),
    handlers: r.badHandlers.map(x => x.split(' x')[0]).sort(),
    missingIds: r.missingIds.map(x => x.split(' <-')[0]).sort(),
    definedTwice: r.dups.map(([k]) => k).sort()
  };
  found[page] = cur;
  const b = base[page] || {};
  Object.keys(cur).forEach(kind => cur[kind].forEach(n => {
    if ((b[kind] || []).indexOf(n) >= 0) return;
    const where = kind === 'undefined' ? r.undef[n].slice(0, 3).join(' ') : kind === 'missingIds' ? (r.missingIds.find(x => x.split(' <-')[0] === n) || '') : kind === 'definedTwice' ? JSON.stringify((r.dups.find(([k]) => k === n) || [])[1]) : '';
    problems.push(page + ' · ' + kind + ' · ' + n + (where ? '  (' + where + ')' : ''));
  }));
}
if (UPDATE) { fs.writeFileSync(BASE_F, JSON.stringify(found, null, 2) + '\n'); console.log('baseline updated'); process.exit(0); }
if (problems.length) {
  console.error('New problems (' + problems.length + '):\n  ' + problems.join('\n  '));
  console.error('\nFix them, or — only if it is a reviewed false positive — run: node tools/check.js --update-baseline');
  process.exit(1);
}
console.log('check OK — no new undefined names, broken handlers, missing ids or duplicate definitions');
