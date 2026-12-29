// Check all declarations too. Only the exact diagnostics from pinned vendor
// files are expected. Any new diagnostic, including in a local .d.ts, fails.
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const check = spawnSync(
  process.execPath,
  [require.resolve('typescript/bin/tsc'), '--noEmit', '--pretty', 'false'],
  { encoding: 'utf8' },
);
if (check.error || check.signal) throw check.error || Error(check.signal);
const messages = check.stdout.split('\n').filter((s) => s.includes('error TS'));
const expected = new Set(
  fs
    .readFileSync(__dirname + '/vendor-types.txt', 'utf8')
    .trim()
    .split('\n'),
);
const issues = messages.filter((s) => !s.startsWith('node_modules/') || !expected.has(s));
if (issues.length || check.stderr || (!messages.length && check.status)) {
  console.error(issues.join('\n'), check.stderr);
  process.exit(1);
}
console.log('Strict application type check passed. Known vendor diagnostics: ' + messages.length);
