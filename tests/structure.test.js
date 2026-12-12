// Guards for the split of index.html into js/app/*.js:
//  • index.html loads every js/app file, once, in order
//  • every script file parses
//  • nothing that runs while the page loads calls a function from a later file
//    (a function is only "hoisted" inside its own <script>, not across files)
const test = require('node:test'), assert = require('node:assert');
const fs = require('fs'), path = require('path');
const acorn = require('acorn'), walk = require('acorn-walk');
const { ROOT, read } = require('./helpers');

const appDir = path.join(ROOT, 'js', 'app');
const appFiles = fs.readdirSync(appDir).filter(f => f.endsWith('.js')).sort();

test('index.html loads every js/app file, once, in order', () => {
  const html = read('index.html');
  const loaded = [...html.matchAll(/<script src="js\/app\/([\w-]+\.js)(\?v=[\w.]+)?"><\/script>/g)].map(m => m[1]);
  assert.deepStrictEqual(loaded, appFiles);
  const inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1].length);
  assert.ok(inline.every(n => n < 200000), 'a large inline script crept back into index.html (' + Math.max(...inline) + ' chars)');
});

test('every script file parses', () => {
  const files = appFiles.map(f => 'js/app/' + f).concat(fs.readdirSync(path.join(ROOT, 'js')).filter(f => f.endsWith('.js')).map(f => 'js/' + f));
  files.forEach(f => assert.doesNotThrow(() => acorn.parse(read(f), { ecmaVersion: 'latest', sourceType: 'script' }), f));
});

test('no load-time call reaches a function defined in a later js/app file', () => {
  const asts = appFiles.map(f => acorn.parse(read('js/app/' + f), { ecmaVersion: 'latest', sourceType: 'script', locations: true }));
  const declIn = {}, fnRefs = {};
  asts.forEach((ast, ci) => ast.body.forEach(n => {
    const add = nm => { if (!(nm in declIn)) declIn[nm] = ci; };
    if (n.type === 'FunctionDeclaration') {
      add(n.id.name);
      if (!fnRefs[n.id.name]) { const s = new Set(); walk.full(n.body, x => { if (x.type === 'Identifier') s.add(x.name); }); fnRefs[n.id.name] = s; }
    }
    if (n.type === 'ClassDeclaration') add(n.id.name);
    if (n.type === 'VariableDeclaration') n.declarations.forEach(d => d.id.type === 'Identifier' && add(d.id.name));
  }));
  const problems = [];
  asts.forEach((ast, ci) => ast.body.forEach(stmt => {
    if (stmt.type === 'FunctionDeclaration') return;
    const now = new Set();
    walk.fullAncestor(stmt, (node, st, anc) => {
      if (node.type !== 'Identifier') return;
      const fns = anc.slice(0, -1).filter(a => /Function/.test(a.type));
      if (fns.every(f => { const p = anc[anc.indexOf(f) - 1]; return p && p.type === 'CallExpression' && p.callee === f; })) now.add(node.name);
    });
    const seen = new Set(), stack = [...now].map(n => [n, [n]]);
    while (stack.length) {
      const [nm, chain] = stack.pop();
      if (seen.has(nm)) continue; seen.add(nm);
      if (nm in declIn && declIn[nm] > ci) { problems.push(appFiles[ci] + ':' + stmt.loc.start.line + ' ' + chain.join(' → ') + ' (in ' + appFiles[declIn[nm]] + ')'); continue; }
      if (fnRefs[nm] && chain.length < 12) fnRefs[nm].forEach(r => stack.push([r, chain.concat(r)]));
    }
  }));
  assert.deepStrictEqual(problems, []);
});
