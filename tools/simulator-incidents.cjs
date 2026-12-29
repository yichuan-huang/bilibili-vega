#!/usr/bin/env node
// Process only the start of text incident reports from a dedicated simulator run.
// Never forward report contents, file names, process IDs or unrecognized reasons.
const fs = require('node:fs');
const path = require('node:path');

const known = ['ReclaimMediaResource', 'AppNotResponding', 'LowMemoryKiller', 'SIGSEGV', 'SIGABRT'];
function classify(header) {
  const processName = header.match(/^Process:[ \t]*([^\r\n]+)/m)?.[1].trim();
  if (!/^com\.yichuanhuang\.bilibilivega(?:\.main)?$/.test(processName || '')) return null;
  const reason = header.match(/^CrashReason:[ \t]*([^\r\n]+)/m)?.[1].trim();
  return known.includes(reason) ? reason : 'other';
}

function summarize(directory) {
  const counts = Object.fromEntries([...known, 'other'].map((reason) => [reason, 0]));
  let files = 0;
  const buffer = Buffer.alloc(8192);
  function scan(dir) {
    for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
      const file = path.join(dir, item.name);
      if (item.isDirectory()) scan(file);
      if (!item.isFile()) continue;
      const fd = fs.openSync(file, 'r');
      try {
        const length = fs.readSync(fd, buffer, 0, buffer.length, 0);
        const reason = classify(buffer.toString('utf8', 0, length));
        files++;
        if (reason) counts[reason]++;
      } finally {
        fs.closeSync(fd);
      }
    }
  }
  scan(directory);
  return { files, counts };
}

if (require.main === module) {
  try {
    if (process.argv.length !== 3 || !fs.lstatSync(process.argv[2]).isDirectory()) throw Error();
    console.log(JSON.stringify(summarize(process.argv[2])));
  } catch {
    console.error('Supply a readable local simulator report directory.');
    process.exitCode = 1;
  }
}
module.exports = { classify, summarize };
