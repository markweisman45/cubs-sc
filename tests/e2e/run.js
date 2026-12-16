#!/usr/bin/env node
// Runs every end-to-end suite (tests/e2e/*-test.js) one after another in a real
// headless browser. A suite passes when it exits 0, prints "ALL PASS…" and no FAIL line.
// npm run e2e            all suites
// npm run e2e -- team    only suites whose file name contains "team"
const { spawnSync } = require('child_process'), fs = require('fs'), path = require('path');
const only = process.argv[2];
const suites = fs.readdirSync(__dirname).filter(f => /-test\.js$/.test(f) && (!only || f.includes(only))).sort((a, b) => (a === 'smoke-test.js' ? -1 : b === 'smoke-test.js' ? 1 : a.localeCompare(b)));
let failed = 0; const t0 = Date.now();
suites.forEach(f => {
  const t = Date.now();
  const r = spawnSync(process.execPath, [path.join(__dirname, f)], { encoding: 'utf8', timeout: 240000, env: process.env });
  const out = (r.stdout || '') + (r.stderr || '');
  const pass = r.status === 0 && /ALL PASS/.test(out) && !/"FAIL|^FAIL|SOME FAILED|\d+ FAILED|^FAILED/m.test(out);
  console.log((pass ? '✓ ' : '✗ ') + f + '  (' + Math.round((Date.now() - t) / 1000) + 's)');
  if (!pass) { failed++; const lines = out.split('\n'); console.log(lines.filter(l => /FAIL|Error|error|false/.test(l)).slice(0, 25).concat(['    — last lines —'], lines.slice(-12)).map(l => '    ' + l).join('\n')); }
});
console.log('\n' + (suites.length - failed) + '/' + suites.length + ' suites passed in ' + Math.round((Date.now() - t0) / 1000) + 's');
process.exit(failed ? 1 : 0);
