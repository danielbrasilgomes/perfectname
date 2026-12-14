// Syntax-checks every JavaScript file of the project (functions + front).
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const roots = ['functions', 'netlify', 'public', 'scripts', 'tests'];
const files = [];
function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === 'node_modules') continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (/\.m?js$/.test(p)) files.push(p);
  }
}
roots.filter(fs.existsSync).forEach(walk);

let failed = 0;
for (const f of files) {
  try { execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' }); }
  catch (e) { failed++; console.error('✗ ' + f + '\n' + e.stderr.toString()); }
}
console.log(failed ? failed + ' file(s) failed' : '✓ ' + files.length + ' files OK');
process.exit(failed ? 1 : 0);
