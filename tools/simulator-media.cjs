// Host-only fixture. It owns one private temporary directory and never reads app files.
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { pipeline } = require('node:stream');

function createPlan() {
  const starts = new Map();
  return (url, method, now) => {
    if (method !== 'GET' && method !== 'HEAD') return { status: 405 };
    if (url === '/timing.mp4') return { file: 'timing.mp4', delay: 0 };
    const paced = /^\/p([038])\d{1,2}\/large\.mp4$/.exec(url);
    if (paced) {
      const file = 'large.mp4';
      if (method === 'HEAD') return { file, delay: 0 };
      return {
        file,
        rangeDelay(start, end, size) {
          // Budget 25 megabits per second per sequential range. Apply the
          // interruption only on the first valid read starting at or past 48%.
          const transfer = Math.ceil(((end - start + 1) * 8) / 25000);
          if (start < size * 0.48 || starts.has(url)) return transfer;
          starts.set(url, now);
          return transfer + 1000 * Number(paced[1]);
        },
      };
    }
    const match =
      /^\/(?:(once|hold|slow|late)(\d{1,2})\/)?((?:init|flash|large|small)\.mp4|chunk(?:\d|1\d|2[0-7])\.m4s|tv\.m3u8)$/.exec(
        url,
      );
    if (!match) return { status: 404 };
    const [, kind, run, file] = match;
    const segment = kind === 'once' ? 'chunk4.m4s' : 'chunk5.m4s';
    if (method === 'HEAD' || !kind || file !== segment) return { file, delay: 0 };
    const key = kind + run;
    if (!starts.has(key)) {
      starts.set(key, now);
      if (kind === 'once') return { status: 503 };
    }
    if (kind === 'hold') return { file, delay: Math.max(0, 16000 - (now - starts.get(key))) };
    return { file, delay: kind === 'slow' ? 16000 : kind === 'late' ? 24000 : 0 };
  };
}

const profiles = [
  'normal',
  'wait',
  'once',
  'down',
  'unsuitable',
  'jitter',
  'slow',
  'onlylow',
  'tier',
  'chunks',
  'secondary',
  'reverseChunks',
  'allslow',
  'offline',
];

// Only the private two-origin fixture uses these paths. Each selection
// resets the first failure so a new attempt does not inherit prior traffic.
function roomPlan(profile) {
  if (!profiles.includes(profile)) throw Error('Unknown live profile');
  let failed = false;
  return (line, url, method) => {
    if (method !== 'GET' && method !== 'HEAD') return { status: 405 };
    const match = /^\/tier(10000|250)\/(init\.mp4|chunk(?:\d|1\d|2[0-7])\.m4s|tv\.m3u8)$/.exec(url);
    if (!match) return { status: 404 };
    const [, quality, file] = match;
    const ok = { file, delay: 0 };
    if (method === 'HEAD') return ok;
    const primary = line === 1;
    const high = quality === '10000';
    const slow = { file, delay: 17000 };
    if (file !== 'tv.m3u8') {
      const delayed = primary ? profile === 'chunks' : profile === 'reverseChunks';
      return delayed && file.endsWith('.m4s') ? slow : ok;
    }
    const down = { status: 503 };
    if (profile === 'offline' || (profile === 'onlylow' && high) || (profile === 'down' && primary))
      return down;
    const delayed = primary ? profile === 'slow' : profile === 'secondary';
    if (profile === 'allslow' || (profile === 'tier' && high) || delayed) return slow;
    if (profile === 'wait' && primary) return { file, delay: 2000 };
    if (profile === 'once' || profile === 'unsuitable' || profile === 'jitter') {
      if (!primary) return profile === 'once' ? ok : slow;
      if (!failed) {
        failed = true;
        return profile === 'jitter' ? slow : down;
      }
    }
    return ok;
  };
}

function byteRange(header, size) {
  if (header === undefined) return { status: 200, start: 0, end: size - 1 };
  const m = /^bytes=(\d+)-(\d*)$/.exec(header);
  if (!m) return { status: 416 };
  const start = Number(m[1]);
  const end = m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
  if (start > end) return { status: 416 };
  return { status: 206, start, end };
}

function serve(directory, plan = createPlan()) {
  return http.createServer((req, res) => {
    const step = plan(req.url, req.method, performance.now());
    res.setHeader('Cache-Control', 'no-store');
    if (step.status) return res.writeHead(step.status).end();
    const file = path.join(directory, step.file);
    const size = fs.statSync(file, { throwIfNoEntry: false })?.size;
    if (!size) return res.writeHead(404).end();
    const { status, start, end } = byteRange(req.headers.range, size);
    if (status === 416) return res.writeHead(status, { 'Content-Range': 'bytes */' + size }).end();
    const send = () => {
      if (res.destroyed) return;
      const playlist = step.file === 'tv.m3u8';
      if (status === 206) res.setHeader('Content-Range', `bytes ${start}-${end}/${size}`);
      res.writeHead(status, {
        'Accept-Ranges': 'bytes',
        'Content-Length': end - start + 1,
        'Content-Type': playlist ? 'application/vnd.apple.mpegurl' : 'video/mp4',
      });
      if (req.method === 'HEAD') return res.end();
      // Closing a request during a seek is expected. Drop the file stream with it.
      pipeline(fs.createReadStream(file, { start, end }), res, () => {});
    };
    const delay = step.rangeDelay ? step.rangeDelay(start, end, size) : step.delay;
    if (!delay) return send();
    const timer = setTimeout(send, delay);
    res.once('close', () => clearTimeout(timer));
  });
}

function generate(directory) {
  const ffmpeg = (...args) =>
    execFileSync('ffmpeg', ['-nostdin', '-loglevel', 'error', ...args], {
      cwd: directory,
      stdio: 'inherit',
    });
  const font =
    process.platform === 'darwin' ? 'fontfile=/System/Library/Fonts/Menlo.ttc' : 'font=monospace';
  const box = 'drawbox=x=iw*.35:y=ih*.22:w=iw*.3:h=ih*.30:t=fill';
  const filter = [
    box + ':color=black',
    box + ":color=white:enable='lt(mod(t,2),0.13)'",
    `drawtext=${font}:text='%{n}':fontsize=78:fontcolor=white:x=(w-text_w)/2:y=h*.55:box=1:boxcolor=black`,
  ].join(',');
  for (const [file, size, rate, kbps] of [
    ['small.mp4', '1280x720', 30, 1600],
    ['flash.mp4', '1920x1080', 60, 5300],
    ['large.mp4', '3840x2160', 30, 14000],
  ]) {
    const gop = String(rate * 2);
    ffmpeg(
      '-f',
      'lavfi',
      '-i',
      `testsrc2=size=${size}:rate=${rate}:duration=56`,
      '-f',
      'lavfi',
      '-i',
      "aevalsrc='0.03*sin(2*PI*880*t)*lt(mod(t,2),0.13)':s=48000:d=56",
      '-vf',
      filter,
      '-c:v',
      'libx264',
      '-preset',
      'veryfast',
      '-g',
      gop,
      '-keyint_min',
      gop,
      '-sc_threshold',
      '0',
      '-b:v',
      kbps + 'k',
      '-threads',
      '3',
      '-pix_fmt',
      'yuv420p',
      '-c:a',
      'aac',
      '-ac',
      '2',
      '-b:a',
      '128k',
      '-movflags',
      '+faststart',
      file,
    );
  }
  ffmpeg(
    '-i',
    'flash.mp4',
    '-map',
    '0:v',
    '-map',
    '0:a',
    '-c',
    'copy',
    '-hls_time',
    '2',
    '-hls_playlist_type',
    'vod',
    '-hls_segment_type',
    'fmp4',
    '-hls_segment_filename',
    'chunk%d.m4s',
    'tv.m3u8',
  );
  // Preserve the exact numbered pictures. A quiet tone between the louder
  // markers makes it possible to measure the sound tail on any Pause.
  ffmpeg(
    '-i',
    'flash.mp4',
    '-f',
    'lavfi',
    '-i',
    "aevalsrc='if(lt(mod(t,2),0.13),0.03*sin(2*PI*880*t),0.003*sin(2*PI*220*t))':s=48000:d=56",
    '-map',
    '0:v:0',
    '-map',
    '1:a:0',
    '-c:v',
    'copy',
    '-c:a',
    'aac',
    '-ac',
    '2',
    '-b:a',
    '128k',
    '-movflags',
    '+faststart',
    'timing.mp4',
  );
}

function serveRooms(directory) {
  let plan = roomPlan('normal');
  for (const line of [1, 2]) {
    const server = serve(directory, (url, method) => plan(line, url, method));
    server.listen(0, '127.0.0.1', () => {
      console.log('Live line ' + line + ' on loopback port ' + server.address().port);
    });
  }
  const input = require('node:readline').createInterface({ input: process.stdin });
  console.log('Select a profile before pressing OK. Options include ' + profiles.join(', '));
  input.on('line', (name) => {
    if (!profiles.includes(name)) return console.error('Unknown live profile');
    plan = roomPlan(name);
    console.log('Live profile ' + name);
  });
  input.on('close', () => process.exit(0));
}

if (require.main === module) {
  if (process.argv.length > 3 || (process.argv[2] && process.argv[2] !== '--rooms'))
    throw Error('Usage: node tools/simulator-media.cjs [--rooms]');
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'bili-simulator-'));
  process.once('exit', () => fs.rmSync(directory, { recursive: true, force: true }));
  for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => process.exit(0));
  generate(directory);
  if (process.argv[2] === '--rooms') serveRooms(directory);
  else {
    const server = serve(directory);
    server.listen(0, '127.0.0.1', () => {
      console.log('Synthetic media ready on loopback port ' + server.address().port);
    });
  }
}

module.exports = { byteRange, createPlan, generate, roomPlan };
