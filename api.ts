import { list, record, num, str } from './src/types';
import type { Account, Item, Fields, Params, Source, Status } from './src/types';
import {
  biliMedia,
  matchingPage,
  normalizedTitle,
  qualityId,
  webQualities,
} from './src/media/quality';
import CookieManager from '@amazon-devices/react-native-cookies__cookies';
import Storage from '@amazon-devices/react-native-async-storage__async-storage';
import { extras } from './src/profile';
import { MediaSource, decodingInfo } from '@amazon-devices/react-native-w3cmedia';
import { sourceRate } from './src/media/statistics';
import { selectLivePlayback } from './upstream/liveStream';
import { getWbiKeys, signWbi } from './upstream/wbi';

// BiliTV v2.6.1 API and formatting adaptations. See upstream/LICENSE.
const API = 'https://api.bilibili.com';
const PASSPORT = 'https://passport.bilibili.com';
const SESSION = 'bili.session.v1';
export const mediaHeaders = {
  'User-Agent': 'BiliTV/2.6.1 (Fire TV; Vega)',
  Referer: 'https://www.bilibili.com/',
};
// The Vega HTTP client has a persistent, app-private cookie jar. HttpOnly
// credentials stay there. Only older builds stored an explicit Cookie header.
let legacyCookie = '';
let signedIn = false;
let profile: Account | null = null;
let generation = 0;
export function account() {
  return profile;
}
let restoring: Promise<boolean> | null = null;

export function hasSession() {
  return signedIn;
}

async function checkLogin(signal?: AbortSignal, explicitCookie = '') {
  const epoch = generation;
  const nav = await request(API, '/x/web-interface/nav', signal, explicitCookie);
  if (epoch !== generation || signal?.aborted) throw Error('Canceled session');
  if (nav.code === -101) {
    profile = null;
    return false;
  }
  const info = result(nav);
  profile = info?.isLogin
    ? { mid: num(info.mid), name: str(info.uname), vip: info.vipStatus === 1 }
    : null;
  return Boolean(profile?.mid);
}

export async function confirmSession(signal?: AbortSignal) {
  // Read back the login through the same authenticated API used by the app.
  const epoch = generation;
  const nativeLogin = await checkLogin(signal);
  if (nativeLogin && legacyCookie) {
    await Storage.removeItem(SESSION);
    legacyCookie = '';
  }
  const active = nativeLogin || (Boolean(legacyCookie) && (await checkLogin(signal, legacyCookie)));
  if (epoch !== generation || signal?.aborted) throw Error('已取消');
  signedIn = active;
  return active;
}

export function restoreSession() {
  if (!restoring) {
    const epoch = generation;
    restoring = (async () => {
      const saved = (await Storage.getItem(SESSION)) || '';
      if (epoch !== generation) return false;
      legacyCookie = saved;
      return confirmSession();
    })().finally(() => {
      if (epoch === generation) restoring = null;
    });
  }
  return restoring;
}

export async function logout() {
  const scope = profile?.mid;
  dropEpisodeDirectory();
  generation++;
  signedIn = false;
  profile = null;
  restoring = null;
  if (scope)
    await Promise.all(
      ['recent.', 'search.', 'suspended.'].map((key) =>
        Storage.removeItem('bilitv.' + key + scope),
      ),
    );
  await CookieManager.clearAll();
  await Storage.removeItem(SESSION);
  legacyCookie = '';
  if (await confirmSession()) throw Error('电视上仍有登录状态，请重试退出');
}
function query(params: Params) {
  return Object.entries(params)
    .map(([k, v]) => encodeURIComponent(k) + '=' + encodeURIComponent(String(v)))
    .join('&');
}
async function request(
  host: string,
  path: string,
  signal?: AbortSignal,
  explicitCookie = legacyCookie,
  body?: string,
): Promise<Status> {
  const headers: Record<string, string> = { ...mediaHeaders };
  if (explicitCookie && host === API) headers.Cookie = explicitCookie;
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (signal?.aborted) abort();
  signal?.addEventListener('abort', abort);
  const timer = setTimeout(abort, 18000);
  try {
    if (body) headers['Content-Type'] = 'application/x-www-form-urlencoded';
    const response = await fetch(host + path, {
      method: body ? 'POST' : 'GET',
      body,
      headers,
      signal: controller.signal,
      credentials: 'include',
    });
    if (!response.ok) throw Error('哔哩哔哩返回 HTTP ' + response.status);
    try {
      const raw = record(await response.json());
      if (typeof raw.code !== 'number') throw Error('Invalid response');
      return { code: raw.code, data: raw.data, result: raw.result, message: str(raw.message) };
    } catch {
      throw Error('哔哩哔哩没有返回有效数据');
    }
  } catch (e) {
    if (controller.signal.aborted) throw Error('连接超时，请检查电视网络后重试');
    throw e;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', abort);
  }
}
function result(j: Status) {
  if (j.code !== 0)
    throw Error(
      '哔哩哔哩返回 ' +
        j.code +
        (j.message && String(j.code) !== j.message ? ' · ' + j.message : ''),
    );
  return Array.isArray(j.data) ? { data: j.data } : record(j.data ?? j.result);
}
export async function signed(path: string, params: Params, signal?: AbortSignal, host = API) {
  const keys = await getWbiKeys((keyPath) => request(API, keyPath, signal));
  return result(
    await request(host, path + '?' + signWbi(params, keys.imgKey, keys.subKey), signal),
  );
}
export function clock(s: unknown) {
  if (typeof s !== 'number' || !Number.isFinite(s)) return '';
  const secCount = Math.max(0, Math.floor(num(s)));
  const h = Math.floor(secCount / 3600),
    m = Math.floor((secCount % 3600) / 60),
    sec = String(secCount % 60).padStart(2, '0');
  return h ? h + ':' + String(m).padStart(2, '0') + ':' + sec : m + ':' + sec;
}
export function card(v: Fields): Item {
  const title = String(v.title || '')
    .replace(/<\/?em\b[^>]*>/gi, '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
  const pic = str(v.pic)
    .replace(/^\/\//, 'https://')
    .replace(/^http:/, 'https:');
  const count = record(v.stat).view ?? v.play;
  return {
    id: str(v.bvid),
    aid: num(v.aid || v.id) || undefined,
    mid: num(record(v.owner).mid || v.mid) || undefined,
    cid: num(v.cid) || undefined,
    title: title.normalize('NFKC'),
    image: pic,
    author: str(record(v.owner).name || v.author),
    duration: typeof v.duration === 'string' ? v.duration : clock(v.duration),
    views: num(count) >= 10000 ? (num(count) / 10000).toFixed(1) + '万' : String(count ?? ''),
  };
}
export const pageSize = 6;
export async function catalog(term: string, page: number, signal?: AbortSignal) {
  const path = term ? '/x/web-interface/wbi/search/type' : '/x/web-interface/popular';
  const args = term
    ? {
        search_type: 'video',
        keyword: term,
        page,
        page_size: pageSize,
        order: '',
        duration: 0,
        tids: 0,
      }
    : { pn: page, ps: pageSize };
  const data = await signed(path, args, signal);
  const rows = list(term ? data.result : data.list);
  return {
    items: rows.filter((v) => v.bvid).map(card),
    more: term ? page < num(data.numPages) : !data.no_more && rows.length === pageSize,
  };
}
export async function lookup(id: string, signal?: AbortSignal) {
  return card(
    result(await request(API, '/x/web-interface/view?bvid=' + encodeURIComponent(id), signal)),
  );
}
export async function related(id: string | number | undefined, signal: AbortSignal) {
  const response = await request(
    API,
    '/x/web-interface/archive/related?' + query({ bvid: id }),
    signal,
  );
  if (response.code !== 0) result(response);
  return list(response.data ?? response.result);
}
export async function data(path: string, params: Params = {}, signal?: AbortSignal, host = API) {
  return result(await request(host, path + '?' + query(params), signal));
}
export async function writeAction(
  path: string,
  params: Params,
  signal?: AbortSignal,
  sign = false,
) {
  if (!signedIn) throw Error('请先登录');
  const epoch = generation;
  const jar = await CookieManager.get(API);
  if (epoch !== generation || signal?.aborted) throw Error('Canceled session');
  const csrf = jar.bili_jct?.value || legacyCookie.match(/(?:^|;\s*)bili_jct=([^;]+)/)?.[1];
  if (!csrf) throw Error('当前登录缺少操作凭据，请在账号页重新核验');
  if (sign) {
    const keys = await getWbiKeys((keyPath) => request(API, keyPath, signal));
    path += '?' + signWbi({}, keys.imgKey, keys.subKey);
  }
  if (epoch !== generation || signal?.aborted) throw Error('Canceled session');
  return result(await request(API, path, signal, legacyCookie, query({ ...params, csrf })));
}
export async function reportHistory(
  item: Item,
  position: number,
  scope: string,
  signal: AbortSignal,
) {
  if (
    signal.aborted ||
    !signedIn ||
    String(profile?.mid) !== scope ||
    !item.cid ||
    !item.id ||
    item.roomId ||
    item.castKey ||
    item.epid
  )
    return;
  await writeAction(
    '/x/click-interface/web/heartbeat',
    {
      bvid: item.id,
      cid: item.cid,
      played_time: Math.floor(position),
      type: 3,
      dt: 2,
      play_type: 0,
      start_ts: Math.floor(Date.now() / 1000),
    },
    signal,
  );
}
// Keep only the public fields of one small season while navigating episodes.
// Always resolve playback, access rights and viewing progress separately.
let directory: { mid?: number; created: number; episodes: Item[] } | undefined;
let directoryRequest = 0;
export function dropEpisodeDirectory() {
  directoryRequest++;
  directory = undefined;
}
export async function videoDetails(item: Item, signal: AbortSignal): Promise<Item> {
  if (item.roomId || item.directUrl) return item;
  if (item.epid || item.seasonId) {
    const mid = profile?.mid;
    const now = Date.now();
    if (signal.aborted) throw Error('已取消');
    if (
      directory &&
      (directory.mid !== mid || now < directory.created || now - directory.created >= 120000)
    )
      dropEpisodeDirectory();
    if (item.epid && directory) {
      const ep = directory.episodes.find((row) => row.epid === item.epid);
      if (ep) return { ...item, ...ep, episodes: directory.episodes };
    }
    const requestId = ++directoryRequest;
    const season = await data(
      '/pgc/view/web/season',
      item.epid ? { ep_id: item.epid } : { season_id: item.seasonId },
      signal,
    );
    const eps: Item[] = list(season.episodes).map((e) => ({
      epid: num(e.id),
      id: str(e.bvid),
      aid: num(e.aid),
      cid: num(e.cid),
      title: [e.show_title || e.title, e.long_title].filter(Boolean).join(' · '),
      image: str(e.cover),
    }));
    const ep = eps.find((e) => e.epid === item.epid) || eps[0];
    if (!ep) throw Error('暂无可播放的剧集');
    if (signal.aborted) throw Error('已取消');
    if (
      requestId === directoryRequest &&
      mid === profile?.mid &&
      eps.length <= 128 &&
      eps.every(
        (entry) =>
          entry.epid &&
          entry.title.length <= 256 &&
          (entry.image?.length || 0) <= 512 &&
          (entry.id?.length || 0) <= 16,
      )
    )
      directory = { mid, created: now, episodes: eps };
    return { ...item, ...ep, episodes: eps };
  }
  const v = await data(
    '/x/web-interface/view',
    item.id ? { bvid: item.id } : { aid: item.aid },
    signal,
  );
  const pages = list(v.pages).map((p) => ({
    ...card(v),
    cid: num(p.cid),
    title: str(p.part),
    page: num(p.page),
  }));
  const episodes =
    list(record(v.ugc_season).sections).flatMap((sec) =>
      list(sec.episodes).map((e) => ({
        id: str(e.bvid),
        aid: num(e.aid),
        cid: num(e.cid || record(e.page).cid),
        title: str(e.title),
        image: str(record(e.arc).pic),
      })),
    ) || [];
  return {
    ...item,
    ...card(v),
    cid: item.cid || pages.find((p) => p.page === item.page)?.cid || num(v.cid),
    desc: str(v.desc),
    episodes: pages.length > 1 ? pages : episodes,
  };
}
// A phone may send only one CDN file. Offer other qualities only for a
// verifiable part of the same Bilibili video, using the TV account's streams.
export async function castQualitySource(
  item: Item,
  seconds: number,
  signal: AbortSignal,
  known: Item[] = [],
  bvid = '',
  search = true,
) {
  // A LAN relay may have no catalog identifiers. Send only the title in a
  // catalog search. The signed media URL stays with the original player.
  const cid = biliMedia(item.directUrl)?.cid;
  const title = item.title === '手机投屏' ? '' : normalizedTitle(item.title);
  async function verify(id: string) {
    const v = await data('/x/web-interface/view', { bvid: id }, signal);
    const video = card(v),
      page = matchingPage(
        list(v.pages).map((p) => ({
          cid: num(p.cid),
          part: str(p.part),
          duration: num(p.duration),
        })),
        video.title,
        item.title,
        seconds,
        cid,
      );
    return page ? { ...video, cid: page.cid } : null;
  }
  if (bvid) return verify(bvid);
  const checked = new Set();
  async function match(rows: Item[]) {
    let found: Item | null = null;
    for (const row of rows) {
      if (!row.id || checked.has(row.id)) continue;
      if (!(cid && String(row.cid) === cid) && !(title && normalizedTitle(row.title) === title))
        continue;
      checked.add(row.id);
      const candidate = await verify(row.id);
      if (!candidate) continue;
      if (cid) return candidate;
      if (found) return null;
      found = candidate;
    }
    return found;
  }
  const local = await match(known);
  if (local) return local;
  if (signedIn && (cid || title)) {
    try {
      const history = await signed(
        '/x/web-interface/history/cursor',
        { ps: 30, max: 0, view_at: 0, type: 'archive' },
        signal,
      );
      const rows = list(history.list).map((v) => ({
        id: str(record(v.history).bvid),
        cid: num(record(v.history).cid),
        title: str(v.title),
      }));
      const recent = await match(rows);
      if (recent) return recent;
    } catch (e) {
      if (signal.aborted || !search) throw e;
      console.info('BiliTV cast history lookup unavailable');
    }
  }
  if (!search || !title) return null;
  const results = await catalog(item.title.slice(0, 80), 1, signal);
  return match(results.items);
}
export class LiveEnded extends Error {
  constructor() {
    super('offline');
  }
}
export const LIVE = 'https://api.live.bilibili.com';
const LIVE_AV1 = 'video/mp4; codecs="av01.0.08M.08"';

// The simulator accepts the AV1 MIME type but can fail to decode a live
// segment. Probe a baseline configuration only when AV1 would win selection.
// The sample dimensions never supply a quality label or limit a stream.
async function acceleratedLiveAv1() {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const info = await Promise.race([
      decodingInfo({
        type: 'media-source',
        video: {
          contentType: LIVE_AV1,
          width: 1280,
          height: 720,
          bitrate: 2500000,
          framerate: 30,
          hasAlphaChannel: false,
        },
      } as Parameters<typeof decodingInfo>[0]),
      new Promise<undefined>((resolve) => {
        timer = setTimeout(() => resolve(undefined), 500);
      }),
    ]);
    return !!info?.supported && info.powerEfficient;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

export async function roomOffline(room: number, signal: AbortSignal) {
  const result = await data('/room/v1/Room/room_init', { id: room }, signal, LIVE);
  return result.live_status === 0 || result.live_status === 2;
}
export async function playback(
  item: Item,
  signal: AbortSignal,
  qn = 0,
  compat = false,
  avoided: string[] = [],
  liveFormat: 'fmp4' | 'ts' = 'fmp4',
  recentHost?: string,
): Promise<Source> {
  if (item.directUrl) {
    if (!extras) throw Error('Casting is not included in this build');
    const { formatOf } = extras.metadata;
    let format = item.format || formatOf(item.directUrl);
    if (!format) {
      const probe = new AbortController();
      const abort = () => probe.abort();
      signal?.addEventListener('abort', abort);
      const timer = setTimeout(abort, 3500);
      try {
        const response = await fetch(item.directUrl, {
          method: 'HEAD',
          credentials: 'omit',
          headers: mediaHeaders,
          signal: probe.signal,
        });
        format = formatOf(response.url, response.headers.get('content-type') || '');
        console.info('BiliCast flow probe ' + response.status + ' ' + (format || 'unknown'));
      } catch {
        console.info('BiliCast flow probe unavailable');
      } finally {
        clearTimeout(timer);
        signal?.removeEventListener('abort', abort);
      }
    }
    if (signal?.aborted) throw Error('已退出投屏');
    if (format === 'hls' || format === 'dash') return { manifest: { url: item.directUrl, format } };
    if (format === 'fragment')
      throw Error('手机只发送了一条音轨或视频分片。请在 BiliTV 搜索该视频播放。');
    return { parts: [{ url: item.directUrl, seconds: 0 }] };
  }
  if (item.roomId) {
    const res = await data(
      '/xlive/web-room/v2/index/getRoomPlayInfo',
      {
        room_id: item.roomId,
        protocol: '0,1',
        format: '0,1,2',
        codec: '0,1,2',
        platform: 'web',
        ptype: 8,
        qn: qn || 10000,
      },
      signal,
      LIVE,
    );
    if (res.live_status !== undefined && num(res.live_status) !== 1) throw new LiveEnded();
    const select = (preferOtherCodecs: boolean) =>
      selectLivePlayback(
        { data: res },
        liveFormat,
        avoided,
        (codec) => {
          const mime =
            codec === 'hevc'
              ? 'video/mp4; codecs="hvc1.1.6.L120.B0"'
              : codec === 'av1'
                ? LIVE_AV1
                : '';
          if (!mime) return false;
          try {
            if (!MediaSource.isTypeSupported(mime)) return false;
            return codec === 'av1' && preferOtherCodecs ? 'fallback' : true;
          } catch {
            return false;
          }
        },
        recentHost,
        qn,
      );
    const live = select(false);
    if (live.codec === 'av1' && !(await acceleratedLiveAv1())) return { live: select(true) };
    return { live };
  }
  let media: Fields;
  if (item.epid) {
    const res = await signed(
      '/pgc/player/web/v2/playurl',
      {
        ep_id: item.epid,
        cid: item.cid,
        fnval: compat ? 0 : 4048,
        fnver: 0,
        fourk: 1,
        qn: qn || 127,
      },
      signal,
    );
    media = record(res.video_info || res);
  } else if (compat) {
    media = await data(
      '/x/player/playurl',
      { cid: item.cid, bvid: item.id, platform: 'html5', high_quality: 1, qn: qn || 80 },
      signal,
    );
  } else {
    media = await signed(
      '/x/player/wbi/playurl',
      { cid: item.cid, bvid: item.id, fnval: 4048, fnver: 0, fourk: 1, qn: qn || 127 },
      signal,
    );
  }
  const { accept, support } = webQualities(media);
  const raw = record(media.dash);
  if (Array.isArray(raw.video) && raw.video.length && !compat) {
    const tracks = (value: unknown) =>
      list(value).map((r) => {
        const base = record(r.SegmentBase || r.segment_base);
        const backup = r.backupUrl || r.backup_url;
        return {
          id: qualityId(r.id),
          width: num(r.width),
          height: num(r.height),
          bandwidth: num(r.bandwidth),
          frameRate: sourceRate(r.frameRate ?? r.frame_rate),
          codecs: str(r.codecs),
          baseUrl: str(r.baseUrl || r.base_url),
          mimeType: str(r.mimeType || r.mime_type),
          backupUrl: Array.isArray(backup) ? backup.map(str).filter(Boolean) : [],
          init: str(base.Initialization || base.initialization),
          index: str(base.indexRange || base.index_range),
          lang: str(r.lang),
        };
      });
    const optional = (value: unknown) => tracks(Array.isArray(value) ? value : [value]);
    return {
      dash: {
        accept,
        duration: num(raw.duration),
        video: tracks(raw.video),
        audio: tracks(raw.audio),
        dolby: optional(record(raw.dolby).audio),
        flac: optional(record(raw.flac).audio),
      },
      support,
    };
  }
  const parts = list(media.durl)
    .filter((p) => str(p.url))
    .map((p) => ({
      url: str(p.url).replace(/^http:/, 'https:'),
      seconds: num(p.length) / 1000,
      backup: Array.isArray(p.backup_url)
        ? p.backup_url.map(str).map((u) => u.replace(/^http:/, 'https:'))
        : [],
    }));
  if (!parts.length) throw Error('此内容未返回当前账号可播放的音视频流');
  return { quality: qualityId(media.quality), support, parts };
}
export async function streams(item: Item, signal: AbortSignal) {
  const detail = await videoDetails(item, signal);
  const source = await playback(detail, signal, 0, true);
  if (!source.parts) throw Error('当前播放器需要兼容视频流');
  return source.parts;
}
export async function issueQr(signal: AbortSignal) {
  const data = result(await request(PASSPORT, '/x/passport-login/web/qrcode/generate', signal));
  if (!data.url || !data.qrcode_key) throw Error('未收到登录二维码');
  return { url: str(data.url), qrcode_key: str(data.qrcode_key) };
}
export async function pollQr(key: string, signal: AbortSignal) {
  const d = result(
    await request(
      PASSPORT,
      '/x/passport-login/web/qrcode/poll?qrcode_key=' + encodeURIComponent(key),
      signal,
    ),
  );
  // The approved poll sets domain cookies on the HTTP response. The URL
  // in the JSON is optional and is not needed to establish a session.
  return num(d.code);
}
