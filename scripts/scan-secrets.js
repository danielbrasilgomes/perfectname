// Fails if anything that looks like a real secret is in the repository.
// Run before every commit / push:  npm run secrets:scan
const fs = require('fs');
const path = require('path');

const PATTERNS = [
  ['Anthropic key', /sk-ant-[A-Za-z0-9_-]{20,}/],
  ['Long value in an env template', /^[A-Z_]*(KEY|SECRET|TOKEN)=[^\s#.]{30,}/m],
  ['Stripe secret key', /sk_(live|test)_[A-Za-z0-9]{16,}/],
  ['Stripe restricted key', /rk_(live|test)_[A-Za-z0-9]{16,}/],
  ['Stripe webhook secret', /whsec_[A-Za-z0-9]{20,}/],
  ['Supabase secret key', /sb_secret_[A-Za-z0-9_-]{20,}/],
  ['JWT (Supabase anon/service key)', /eyJ[A-Za-z0-9_-]{15,}\.eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}/],
  ['Private key block', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ['Generic api key assignment', /(api[_-]?key|secret|password)\s*[:=]\s*['"][A-Za-z0-9_\-]{24,}['"]/i],
];
const SKIP_DIRS = new Set(['node_modules', '.git', '.netlify']);
// .env is git-ignored and holds the real keys locally. .env.example IS committed,
// so it is scanned like any other file.
const SKIP_FILES = new Set(['.env', 'scan-secrets.js', 'package-lock.json']);
const TEXT = /\.(js|json|html|css|md|toml|sql|txt|xml|yml|yaml|env|sh)$|^\.env/;

const hits = [];
function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { walk(p); continue; }
    if (SKIP_FILES.has(e.name) || !TEXT.test(e.name)) continue;
    const text = fs.readFileSync(p, 'utf8');
    for (const [label, re] of PATTERNS) {
      const m = re.exec(text);
      if (m) hits.push(p + ' → ' + label + ' (' + m[0].slice(0, 12) + '…)');
    }
  }
}
walk(process.argv[2] || '.');
if (hits.length) {
  console.error('✗ Possible secrets found:\n  ' + hits.join('\n  '));
  process.exit(1);
}
console.log('✓ No secrets found');
