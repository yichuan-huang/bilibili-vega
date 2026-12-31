import { Buffer } from 'buffer';
import { MediaSource } from '@amazon-devices/react-native-w3cmedia';
import { mediaHeaders } from '../../api';

import { variantChoices, pixels } from './quality';
import { loadEngine } from './engine';
import type { Engine, NetworkRetry, Release, Variants } from './engine';
import type { VideoPlayer } from '@amazon-devices/react-native-w3cmedia';
import type { Track, Dash, Source } from '../types';
declare global {
  var gmedia: VideoPlayer | null;
}
let shaka: Engine | undefined;
function engine() {
  return (shaka ??= loadEngine());
}
const xml = (v: unknown) =>
  String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
function validRange(value: string) {
  const range = /^(\d+)-(\d+)$/.exec(value);
  return !!range && Number.isSafeInteger(Number(range[2])) && Number(range[1]) <= Number(range[2]);
}
export function representations(dash: Dash) {
  const supported = (r: Track) => {
    if (
      !r?.codecs ||
      !r.baseUrl ||
      !validRange(r.init) ||
      !validRange(r.index) ||
      /^(dvh|dva)/i.test(r.codecs) ||
      Number(r.width) > 4096 ||
      Number(r.height) > 2160
    )
      return false;
    const mime = r.mimeType;
    try {
      return !!MediaSource.isTypeSupported(mime + '; codecs="' + r.codecs + '"');
    } catch {
      return false;
    }
  };
  return {
    video: dash.video
      .filter(
        (v) => v.id > 0 && (!dash.accept?.length || dash.accept.includes(v.id)) && supported(v),
      )
      .sort((a, b) => b.id - a.id || b.bandwidth - a.bandwidth),
    audio: [
      ...[dash.dolby || []].flat(),
      ...[dash.flac || []].flat(),
      ...(dash.audio || []).slice().sort((a, b) => b.bandwidth - a.bandwidth),
    ].filter(supported),
  };
}
function adaptation(kind: string, rep: Track) {
  const { init, index: idx } = rep;
  if (!validRange(init) || !validRange(idx)) throw Error('音视频分段索引无效');
  const urls = [rep.baseUrl, ...(rep.backupUrl || [])].filter(Boolean);
  const size =
    kind === 'video'
      ? ' width="' + Number(rep.width) + '" height="' + Number(rep.height) + '"'
      : '';
  return (
    '<AdaptationSet contentType="' +
    kind +
    '" mimeType="' +
    kind +
    '/mp4"><Representation id="' +
    kind +
    rep.id +
    '" codecs="' +
    xml(rep.codecs) +
    '" bandwidth="' +
    Number(rep.bandwidth) +
    '"' +
    size +
    '>' +
    urls.map((u) => '<BaseURL>' + xml(u.replace(/^http:/, 'https:')) + '</BaseURL>').join('') +
    '<SegmentBase indexRange="' +
    idx +
    '"><Initialization range="' +
    init +
    '"/></SegmentBase></Representation></AdaptationSet>'
  );
}
export function manifest(dash: Dash, video: Track, audio?: Track) {
  const duration = Number(dash.duration);
  if (!Number.isFinite(duration) || duration <= 0) throw Error('视频时长无效');
  return (
    '<?xml version="1.0"?><MPD xmlns="urn:mpeg:dash:schema:mpd:2011" type="static" profiles="urn:mpeg:dash:profile:isoff-on-demand:2011" mediaPresentationDuration="PT' +
    duration +
    'S" minBufferTime="PT2S"><Period>' +
    adaptation('video', video) +
    (audio ? adaptation('audio', audio) : '') +
    '</Period></MPD>'
  );
}
export async function attachAdaptive(
  media: VideoPlayer,
  source: Source,
  qn: number,
  start: number | undefined,
  register: (player: Release) => void,
  onFailure: (code?: number | string) => void,
  preferAAC = false,
  onVariants?: (state: Variants) => void,
  audioId?: number,
) {
  const api = engine(),
    player = new api.Player();
  global.gmedia = media;
  let disposal: Promise<void> | undefined;
  let cancelLoad: (() => Promise<void>) | undefined;
  register({
    destroy() {
      // Shaka waits for its load lock before detaching. Abort this player's
      // startup requests independently so a late playlist cannot retry
      // behind that lock. The networking engine tolerates repeated destroy.
      disposal ??= Promise.allSettled([
        Promise.resolve().then(cancelLoad),
        Promise.resolve().then(() => player.destroy()),
      ]).then((results) => {
        if (global.gmedia === media) global.gmedia = null;
        for (const result of results) if (result.status === 'rejected') throw result.reason;
      });
      return disposal;
    },
  });
  await player.attach(media);
  if (disposal) throw Error('Playback canceled');
  const originalLive = source.live?.format === 'fmp4' && source.live.qn === 10000;
  player.configure({
    abr: { enabled: !!source.manifest },
    streaming: {
      // Leave room for a full segment beyond the goal, especially on higher bitrate streams.
      bufferingGoal: source.live ? 8 : source.manifest ? 12 : 9,
      bufferBehind: 4,
      rebufferingGoal: 2,
      // Short fragments can take longer to fetch than to play. Shaka
      // counts the current fragment, so two slots allow one lookahead.
      segmentPrefetchLimit: originalLive ? 2 : 0,
      // On recovery, leave more room before the live edge. A five-second
      // seek offset can skip nearly an entire six-second HLS playlist.
      ...(source.live?.recovering ? { lowLatencyMode: false, safeSeekOffset: 1 } : {}),
      // Let a slow sender finish its segment. Room playback uses its own shorter recovery budget.
      ...(source.manifest
        ? {
            retryParameters: {
              maxAttempts: 2,
              connectionTimeout: 20000,
              stallTimeout: 20000,
              timeout: 30000,
            },
          }
        : {}),
    },
    manifest: {
      // A pending live playlist can otherwise outlast the twelve-second line
      // watchdog and keep the adapter busy throughout its release deadline.
      retryParameters: source.live
        ? { maxAttempts: 2, connectionTimeout: 4000, stallTimeout: 4500, timeout: 5000 }
        : { maxAttempts: 2 },
      ...(source.live?.recovering ? { hls: { liveSegmentsDelay: 5 } } : {}),
    },
  });
  let loaded = false;
  const network = player.getNetworkingEngine();
  let shortenRetry: (() => void) | undefined;
  network.registerRequestFilter((type, req) => {
    const deadline = source.live?.startupDeadline;
    if (
      !loaded &&
      type === api.net.NetworkingEngine.RequestType.MANIFEST &&
      deadline !== undefined
    ) {
      // Shaka clones retry parameters for each request. Reserve time to close
      // this line and include the longest possible wait before a second try.
      const retry = req.retryParameters;
      const remaining = Math.max(1, deadline - Date.now() - 250);
      const wait = Math.ceil(retry.baseDelay * (1 + retry.fuzzFactor));
      if (remaining < wait + 2 * retry.connectionTimeout) retry.maxAttempts = 1;
      const limit = retry.maxAttempts === 1 ? remaining : Math.floor((remaining - wait) / 2);
      retry.timeout = Math.min(retry.timeout, limit);
      retry.connectionTimeout = Math.min(retry.connectionTimeout, retry.timeout);
      retry.stallTimeout = Math.min(retry.stallTimeout, retry.timeout);
      if (
        source.live?.hasUntriedLine &&
        retry.maxAttempts > 1 &&
        req.uris.includes(source.live.url)
      ) {
        // Shaka reuses this request on retry. Give the primary one more
        // connection after a timeout before moving to a fresh signed line.
        shortenRetry = () => {
          retry.connectionTimeout = Math.min(1500, retry.connectionTimeout);
        };
      }
    }
    if (
      [
        api.net.NetworkingEngine.RequestType.SEGMENT,
        api.net.NetworkingEngine.RequestType.MANIFEST,
      ].includes(type)
    ) {
      // The old backup may have gone offline during Home. Allow a responding
      // server to finish its download, but avoid a second connection to it.
      if (!loaded && source.live?.resumingBackup && source.live.hasUntriedLine) {
        const retry = req.retryParameters;
        retry.maxAttempts = 1;
        retry.connectionTimeout = Math.min(2500, retry.connectionTimeout || 2500);
      }
      Object.assign(req.headers, mediaHeaders);
    }
  });
  player.addEventListener('error', (e) => {
    if (loaded && !disposal) onFailure(e.detail?.code);
  });
  let uri = source.live?.url || source.manifest?.url,
    type = source.manifest?.format === 'dash' ? 'application/dash+xml' : 'application/x-mpegurl',
    video: Track | undefined,
    audio: Track | undefined,
    options: number[] = [];
  if (source.dash) {
    const reps = representations(source.dash);
    options = Array.from(new Set(reps.video.map((v) => v.id)));
    video = reps.video.find((v) => qn && v.id <= qn) || reps.video[0];
    audio =
      reps.audio.find((a) => audioId !== undefined && a.id === audioId) ??
      (preferAAC
        ? reps.audio.find((a) => /^mp4a/i.test(a.codecs)) || reps.audio[0]
        : reps.audio[0]);
    if (!video || (!audio && source.dash.audio?.length)) throw Error('本机无兼容的音视频格式');
    uri =
      'data:application/dash+xml;base64,' +
      Buffer.from(manifest(source.dash, video, audio)).toString('base64');
    type = 'application/dash+xml';
  }
  if (!uri) throw Error('Missing stream');
  const onRetry = ({ error }: NetworkRetry) => {
    // TIMEOUT carries the failed URI and request type. Leave HTTP errors,
    // child playlists and media segments on their original retry policy.
    if (
      !disposal &&
      error?.code === 1003 &&
      error.data?.[0] === uri &&
      error.data?.[1] === api.net.NetworkingEngine.RequestType.MANIFEST
    )
      shortenRetry?.();
  };
  const alternate = source.live?.hasUntriedLine;
  if (alternate) network.addEventListener('retry', onRetry);
  cancelLoad = () => network.destroy();
  try {
    await player.load(uri, start || null, type);
  } finally {
    cancelLoad = undefined;
    if (alternate) network.removeEventListener('retry', onRetry);
    shortenRetry = undefined;
  }
  if (disposal) throw Error('Playback canceled');
  loaded = true;
  const selectedTrack = () => player.getVariantTracks().find((track) => track.active);
  if (source.manifest) {
    let selected = 'auto';
    const report = () => {
      if (disposal) return;
      const tracks = player.getVariantTracks();
      const active = tracks.find((t) => t.active);
      const choices = variantChoices(tracks);
      onVariants?.({
        choices: choices.map(({ key, label }) => ({ key, label })),
        selected,
        frameRate: active?.frameRate,
        bandwidth: active?.bandwidth,
        size: pixels(active?.width, active?.height),
      });
    };
    for (const event of ['adaptation', 'variantchanged', 'trackschanged'])
      player.addEventListener(event, report);
    report();
    function select(key: string) {
      const choice =
        key === 'auto'
          ? null
          : variantChoices(player.getVariantTracks()).find((c) => c.key === key);
      if (key !== 'auto' && !choice) throw Error('可选画质已更新，请重新选择');
      player.configure({ abr: { enabled: !choice } });
      if (choice) player.selectVariantTrack(choice.track, true);
      selected = key;
      report();
    }
    return { player, options, select };
  }
  return { video, audio, options, player, liveTrack: source.live ? selectedTrack() : undefined };
}
