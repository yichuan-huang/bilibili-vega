import { Buffer } from 'buffer';
import { record, str } from '../src/types';
function ids(
  obj: unknown,
): {
  type: 'play';
  bvid?: string;
  aid?: number;
  cid?: number;
  epid?: number;
  roomId?: number;
  seekTs?: number;
} | null {
  const value = record(obj);
  const bvid = /^BV[a-zA-Z0-9]{10}$/.test(str(value.bvid)) ? str(value.bvid) : undefined;
  const number = (x: unknown) =>
    Number.isSafeInteger(Number(x)) && Number(x) > 0 ? Number(x) : undefined;
  const aid = number(value.aid || value.avid),
    cid = number(value.cid),
    epid = number(value.ep_id || value.epId || value.epid),
    roomId = number(value.room_id || value.roomId);
  if (!bvid && !aid && !epid && !roomId) return null;
  return {
    type: 'play',
    bvid,
    aid,
    cid,
    epid,
    roomId,
    seekTs: number(value.seekTs || value.seek_ts) || 0,
  };
}
function json(s: string) {
  try {
    return record(JSON.parse(s));
  } catch {
    return null;
  }
}
function unescape(s: string) {
  try {
    return decodeURIComponent(s.replace(/\+/g, ' '));
  } catch {
    return s;
  }
}
function fromURI(uri: unknown) {
  const input = String(uri || '')
    .replace(/^<!\[CDATA\[|\]\]>$/g, '')
    .trim();
  const fields: Record<string, string> = {};
  for (const pair of input.slice(input.indexOf('?') + 1).split(/[&#]/)) {
    const i = pair.indexOf('=');
    if (i > 0) fields[pair.slice(0, i).toLowerCase()] = unescape(pair.slice(i + 1));
  }
  for (const field of ['nva_ext', 'nva_ext_', '_nva_ext', '_nva_ext_']) {
    const ext = fields[field];
    if (!ext || ext.length > 32768) continue;
    const obj =
      json(ext) || json(unescape(ext)) || json(Buffer.from(ext, 'base64').toString('utf8'));
    const item =
      ids(typeof obj?.content === 'string' ? json(obj.content) : obj?.content) ||
      ids(obj?.video) ||
      ids(obj?.data) ||
      ids(obj);
    if (item) return item;
  }
  const known = ids(fields);
  if (known) return known;
  const bv = input.match(/\/(BV[a-zA-Z0-9]{10})(?:[/?#]|$)/);
  return bv ? ids({ bvid: bv[1] }) : null;
}
function mediaUrl(uri: string, peer?: string) {
  const m = /^https?:\/\/([a-z0-9.-]+)(?::(\d{1,5}))?(\/[^\s]*)$/i.exec(uri || '');
  if (!m) return false;
  const host = m[1].toLowerCase();
  if (
    host === 'localhost' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    !host.includes('.')
  )
    return false;
  if (/^[.\d]+$/.test(host)) {
    const ip = host.split('.').map(Number);
    if (
      peer === host &&
      ((ip[0] === 192 && ip[1] === 168) ||
        ip[0] === 10 ||
        (ip[0] === 172 && ip[1] >= 16 && ip[1] <= 31))
    )
      return true;
    if (
      ip.length !== 4 ||
      ip.some((n) => n > 255) ||
      !ip[0] ||
      [10, 127].includes(ip[0]) ||
      ip[0] >= 224 ||
      (ip[0] === 192 && ip[1] === 168) ||
      (ip[0] === 172 && ip[1] >= 16 && ip[1] <= 31) ||
      (ip[0] === 169 && ip[1] === 254) ||
      (ip[0] === 100 && ip[1] >= 64 && ip[1] <= 127)
    )
      return false;
  }
  return true;
}
function shape(uri: string, peer?: string) {
  const scheme = /^([a-z]{2,12}):/i.exec(uri || '')?.[1] || 'none';
  return [
    scheme,
    /nva_ext/i.test(uri) ? 'ext' : 'no-ext',
    fromURI(uri) ? 'id' : 'no-id',
    mediaUrl(uri, peer) ? 'media' : 'no-media',
    formatOf(uri) || 'unknown',
    /^https?:\/\/(?:[^/?#]+\.)?(?:bilivideo\.(?:com|cn)|bilibili\.com|szbdyd\.com|mcdn\.bilivideo\.(?:com|cn))(?::|\/)/i.test(
      uri,
    )
      ? 'bili-cdn'
      : peer && uri.includes('://' + peer + ':')
        ? 'sender'
        : 'other',
  ].join(' ');
}
function formatOf(uri: string, mime = '') {
  const path = String(uri || '').split(/[?#]/)[0];
  if (/\.m3u8$/i.test(path) || /mpegurl/i.test(mime)) return 'hls';
  if (/\.mpd$/i.test(path) || /dash\+xml/i.test(mime)) return 'dash';
  if (/\.m4s$/i.test(path)) return 'fragment';
  if (/\.flv$/i.test(path) || /flv/i.test(mime)) return 'flv';
  if (/\.mp4$/i.test(path) || /video\/mp4/i.test(mime)) return 'mp4';
  return '';
}
export { fromURI, mediaUrl, shape, formatOf };
