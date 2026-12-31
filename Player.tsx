import { SpeedHold, jump } from './src/media/remote';
import { Comments } from './PlaybackPanel';
import { useKeplerAppStateManager } from 'react-native';
import { LiveRecovery } from './src/media/liveRecovery';
import { MediaLifetime } from './src/media/lifetime';
import { PlaybackVideo } from './src/media/playbackVideo';
import { FrameTally, sourceRate } from './src/media/statistics';
import { LiveEnded } from './api';
import type { Item, Live, Source, Part } from './src/types';
import { errorText } from './src/types';
import type { Variants } from './src/media/engine';
import type { Intent } from './cast/castController';
type Choice = { q: number; label: string };
function menuItems(items: [string, () => void][]) {
  return items;
}
function errorCode(error: unknown) {
  return error instanceof Error ? error.name : 'media';
}
import React, { useEffect, useRef, useState } from 'react';
import {
  Text,
  Display,
  useMessage,
  statusMessage,
  qualityLabel,
  restrictionCode,
} from './presentation';
import { useExtras } from './playbackExtras';
import Overlay from './Overlay';
import { extras } from './src/profile';
import {
  Pressable,
  View,
  useTVEventHandler,
  BackHandler,
  ScrollView,
  TextInput,
} from 'react-native';
import { type VideoPlayer, KeplerVideoSurfaceView } from '@amazon-devices/react-native-w3cmedia';
import {
  clock,
  videoDetails,
  playback,
  roomOffline,
  mediaHeaders,
  castQualitySource,
  reportHistory,
} from './api';
import { Button, C } from './controls';

import { saveProgress, readSetting, saveSetting, latestPosition } from './preferences';
import {
  pixels,
  displaySize,
  biliMedia,
  namedQuality,
  vodChoices,
  canFindCastQuality,
} from './src/media/quality';
import { representations, attachAdaptive } from './src/media/adaptive';
import type { ProgressiveSeek } from './src/media/progressiveSeek';

// These bindings never change for the lifetime of an installation.
const cast = extras?.transport.cast;
const useMask = extras?.masks.useMask ?? (() => null);
const useLiveChat = extras?.chat.useLiveChat ?? (() => ({ messages: [], state: '' }));

function bufferedSeconds(v: VideoPlayer, at: number) {
  try {
    const ranges = v.buffered;
    if (!ranges?.length) return;
    for (let i = 0; i < ranges.length; i++) {
      if (ranges.start(i) <= at && ranges.end(i) >= at) return Math.round(ranges.end(i) - at);
    }
  } catch {
    // The source can disappear on surface changes.
  }
}
export default function Player({
  item,
  close,
  s,
  play,
  scope = 'guest',
  snapshot,
  liveReturn,
  section,
}: {
  item: Item;
  close: () => void;
  s: number;
  play: (v: Item) => void;
  scope?: string;
  section?: (v: import('./src/types').ViewKey) => void;
  snapshot?: React.Ref<() => import('./src/media/resume').ResumePoint | null>;
  liveReturn?: import('./src/media/liveRecovery').LiveReturn;
}) {
  const t = useMessage();
  const hold = useRef(new SpeedHold()).current;
  const manager = useKeplerAppStateManager();
  useEffect(() => {
    const sub = manager.addEventListener('blur', () => hold.stop());
    return () => {
      hold.stop();
      sub.remove();
    };
  }, [manager, hold]);
  const [menu, setMenu] = useState(''),
    [controlsUsed, setControlsUsed] = useState(false),
    [quality, setQuality] = useState(0),
    [available, setAvailable] = useState<Choice[]>([]),
    [format, setFormat] = useState(''),
    [details, setDetails] = useState(item),
    [preview, setPreview] = useState<number | null>(null);
  const compatAudio = useRef(false),
    lastSource = useRef<Source | null>(null);
  const audioChoice = useRef<number | undefined>(undefined);
  const progressiveSeek = useRef<ProgressiveSeek | null>(null);
  // Keep the latest sender commands while the previous decoder is closing.
  const reloadDuration = useRef<number | null>(null);
  const [surfaceVersion, setSurfaceVersion] = useState(0);
  const context = useRef({ preview, menu, visible: true }),
    buffered = useRef<number | undefined>(undefined),
    resumeAt = useRef(item.startAt),
    detail = useRef(item),
    lastTime = useRef(0),
    completed = useRef(false),
    forceMP4 = useRef(false),
    attempts = useRef(0),
    liveRecovery = useRef(new LiveRecovery()),
    liveDeadline = useRef<number | null>(null),
    upgrade = useRef<Source | null>(null),
    checkRoom = useRef<(() => void) | null>(null),
    leaveLive = useRef<(() => void) | null>(null),
    livePicker = useRef<{ pick: (q: number) => void; cancel: () => void } | null>(null),
    speed = useRef(1);
  const [trackSize, setTrackSize] = useState(''),
    [nativeSize, setNativeSize] = useState(''),
    [grade, setGrade] = useState('');
  const [variants, setVariants] = useState<Variants | null>(null),
    [lookup, setLookup] = useState<{ info: Item; choices: Choice[] } | null>(null),
    [qualityNote, setQualityNote] = useState('');
  const selectVariant = useRef<((key: string) => void) | null>(null),
    lookupRequest = useRef<AbortController | null>(null),
    alternate = useRef<Item | null>(null),
    stayPaused = useRef(false);
  const currentQuality = displaySize(nativeSize || trackSize) || grade || '分辨率未知';
  const frames = useRef(new FrameTally()).current;
  const nominal = useRef<{ frameRate?: number; bandwidth?: number }>({});
  const rate = sourceRate(variants?.frameRate ?? nominal.current.frameRate);
  const bandwidth = variants?.bandwidth ?? nominal.current.bandwidth;
  function refreshAt(q: number, prepared?: Source) {
    resumeAt.current = item.roomId || completed.current ? 0 : lastTime.current;
    stayPaused.current = isPaused.current;
    setAtEnd(false);
    forceMP4.current = false;
    attempts.current = 0;
    if (item.roomId) {
      upgrade.current = prepared ?? null;
      const previous = lastSource.current?.live;
      liveRecovery.current.reset(
        q,
        !!previous && !!prepared?.live && previous.qn !== prepared.live.qn,
      );
      liveDeadline.current = null;
    }
    setQuality(q);
    setRetry((n) => n + 1);
    setMenu('');
  }
  const [manualBv, setManualBv] = useState(false),
    [bvText, setBvText] = useState('');
  async function findQualities(manual = false, search = true) {
    if (lookupRequest.current) {
      if (!manual) return;
      lookupRequest.current.abort();
    }
    const bvid = manual
      ? bvText
          .trim()
          .match(
            /^(?:https?:\/\/(?:www\.|m\.)?bilibili\.com\/video\/)?(BV[a-zA-Z0-9]{10})(?:[/?#].*)?$/,
          )?.[1]
      : '';
    if (manual && !bvid) {
      setQualityNote('请输入完整的 BV 号或含 BV 号的视频链接');
      return;
    }
    const abort = new AbortController();
    lookupRequest.current = abort;
    setQualityNote('正在查找这条视频的其他画质…');
    try {
      const recent: Item[] = manual ? [] : await readSetting<Item[]>('recent.' + scope, []);
      const info = await castQualitySource(item, total, abort.signal, recent, bvid, search);
      if (abort.signal.aborted) return;
      const source = info && (await playback(info, abort.signal));
      if (abort.signal.aborted) return;
      const videos = source?.dash ? representations(source.dash).video : [];
      const choices = vodChoices(
        videos.map((v) => v.id),
        source?.support,
        videos,
      );
      if (choices.length) setManualBv(false);
      setLookup(info && choices.length ? { info, choices } : null);
      setQualityNote(
        info && choices.length
          ? '已找到 · ' + info.title + (info.author ? ' · ' + info.author : '')
          : manual
            ? '无法确认这个 BV 号对应当前视频或分集。'
            : '可按标题查找，也可以输入这条视频的 BV 号。',
      );
    } catch (e) {
      if (!abort.signal.aborted)
        setQualityNote(
          '暂时无法自动匹配，可输入 BV 号。' +
            (search ? '（' + (errorText(e) || '请重试') + '）' : ''),
        );
    } finally {
      if (lookupRequest.current === abort) lookupRequest.current = null;
    }
  }
  function chooseBili(q: number, info?: Item | null) {
    if (info || item.directUrl) {
      alternate.current = info || null;
      compatAudio.current = false;
      refreshAt(q);
      return;
    }
    if (item.roomId) {
      livePicker.current?.pick(q);
      return;
    }
    saveSetting('quality', q)
      .then(() => refreshAt(q))
      .catch((e) => setQualityNote(errorText(e)));
  }
  useEffect(() => {
    if (menu !== 'quality') livePicker.current?.cancel();
  }, [menu]);
  useEffect(
    () => () => {
      lookupRequest.current?.abort();
      if (item.castKey && item.castKey === cast?.activeKey) cast.reportState({ playState: 'stop' });
    },
    [item.castKey],
  );

  const ref = useRef<VideoPlayer | null>(null),
    surface = useRef<string | null>(null),
    ready = useRef(false),
    parts = useRef<Part[]>([]),
    part = useRef(0),
    pending = useRef<number | null>(null);
  const [message, setMessage] = useState('正在载入视频…'),
    [broken, setBroken] = useState(false),
    [atEnd, setAtEnd] = useState(false),
    [time, setTime] = useState(0),
    [total, setTotal] = useState(0);
  const [visible, setVisible] = useState(true),
    [paused, setPaused] = useState(false),
    [retry, setRetry] = useState(0);
  const { prefs, change } = React.useContext(Display);
  const prefRef = useRef(prefs);
  prefRef.current = prefs;
  const extra = useExtras(details, time, total, prefs, preview, controlsUsed);
  const segment = extra.segments.find((x) => x.start <= time && x.end > time);
  const lastSkipped = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (segment && prefs.autoSkip && !paused && lastSkipped.current !== segment.start) {
      lastSkipped.current = segment.start;
      seek(segment.end, true);
    }
  }, [segment?.start, prefs.autoSkip, paused]);
  const mask = useMask(extra.mask, prefs.mask && prefs.danmaku, ref);
  const [chatOpen, setChatOpen] = useState(false);
  const onRoomEnd = React.useCallback(() => checkRoom.current?.(), []);
  const chat = useLiveChat(
    details.roomId,
    !broken && (prefs.danmaku || chatOpen || menu === 'chat'),
    onRoomEnd,
  );
  const commentTime = React.useCallback(() => {
    if (!ready.current) return 0;
    const time = ref.current?.currentTime;
    if (time === undefined || !Number.isFinite(time)) return lastTime.current;
    let offset = 0;
    for (let i = 0; i < part.current; i++) offset += parts.current[i].seconds;
    return offset + time;
  }, []);
  const hide = useRef<ReturnType<typeof setTimeout> | undefined>(undefined),
    isPaused = useRef(false),
    press = useRef({ seek, toggle, show, broken });
  React.useImperativeHandle(
    snapshot,
    () => () => {
      if ((broken && item.roomId) || completed.current) return null;
      return {
        item: {
          ...detail.current,
          startAt: item.roomId ? undefined : lastTime.current || resumeAt.current,
        },
        paused: isPaused.current,
        live:
          item.roomId && !isPaused.current
            ? liveRecovery.current.checkpoint(Date.now())
            : undefined,
      };
    },
    [broken, item.roomId],
  );
  function show() {
    setVisible(true);
    clearTimeout(hide.current);
    if (!isPaused.current) hide.current = setTimeout(() => setVisible(false), 4500);
  }
  function fail(m: string) {
    reloadDuration.current = null;
    clearTimeout(hide.current);
    setMenu('');
    setBroken(true);
    setVisible(true);
    setMessage(m);
  }
  function loadPart(n: number, offset = 0) {
    part.current = n;
    pending.current = offset;
    const url = parts.current[n].url;
    if (!url || !ref.current) return Promise.reject(Error('Missing media'));
    if (item.directUrl && /^http:\/\/(?:10\.|192\.168\.|172\.(?:1[6-9]|2[0-9]|3[01])\.)/.test(url))
      ref.current.src = url;
    else ref.current.setSrcWithCustomHeaders(url, mediaHeaders);
    console.info('BiliTV stage progressive');
    return ref.current.play();
  }
  function replay(position: number, pause: boolean, duration = total) {
    resumeAt.current = position;
    lastTime.current = position;
    stayPaused.current = pause;
    attempts.current = 0;
    if (item.castKey && item.castKey === cast?.activeKey) {
      // A sender can issue Play immediately after Seek, before the new player exists.
      cast.reportState({ playState: pause ? 'paused' : 'loading' });
      cast.reportProgress({ position, duration });
    }
    setAtEnd(false);
  }
  function seek(delta: number, absolute = false, sender = false) {
    if (reloadDuration.current !== null) {
      const position = jump(absolute ? 0 : resumeAt.current || 0, delta, reloadDuration.current);
      pending.current = position;
      replay(position, stayPaused.current, reloadDuration.current);
      return;
    }
    if (atEnd) {
      replay(jump(absolute ? 0 : total, delta, total), true);
      return;
    }
    const v = ref.current;
    if (!v || !ready.current || !parts.current.length || item.roomId) return;
    const elapsed =
      parts.current.slice(0, part.current).reduce((a, p) => a + p.seconds, 0) +
      (progressiveSeek.current?.target ?? (v.currentTime || 0));
    let n = 0,
      offset = Math.max(
        0,
        Math.min(absolute ? delta : elapsed + delta, Math.max(0, (total || v.duration || 0) - 1)),
      );
    while (n < parts.current.length - 1 && offset >= parts.current[n].seconds) {
      offset -= parts.current[n].seconds;
      n++;
    }
    if (progressiveSeek.current) progressiveSeek.current.request(offset, sender);
    else if (n === part.current) v.currentTime = offset;
    else loadPart(n, offset).catch(() => fail('跳转失败，请重试'));
    console.info('BiliTV2 seek ' + Math.round(offset));
    show();
  }
  function toggle() {
    if (reloadDuration.current !== null) {
      stayPaused.current = !stayPaused.current;
      return;
    }
    if (atEnd) {
      replay(0, false);
      return;
    }
    const v = ref.current;
    if (!v || !ready.current || !parts.current.length) return;
    if (isPaused.current || v.paused || v.ended) {
      v.play().catch(() => fail('无法继续播放'));
    } else {
      v.pause();
      isPaused.current = true;
      setPaused(true);
      console.info('BiliTV2 pause requested at ' + Math.floor(v.currentTime));
    }
    show();
  }
  function commitPreview() {
    if (preview !== null) {
      seek(preview, true);
      setPreview(null);
    } else toggle();
  }
  context.current = { preview, menu, visible };
  press.current = { seek, toggle, show, broken };
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (context.current.menu) {
        const current = context.current.menu;
        setMenu(
          ['main', 'bottom'].includes(current)
            ? ''
            : ['chapters', 'episodes', 'comments', 'creator'].includes(current)
              ? 'bottom'
              : 'main',
        );
        show();
        return true;
      }
      if (context.current.preview !== null) {
        setPreview(null);
        show();
        return true;
      }
      // Start draining the stream while the surface still exists. Let the
      // navigator handle Back immediately, even if native shutdown is slow.
      leaveLive.current?.();
      return false;
    });
    return () => sub.remove();
  }, []);
  useEffect(() => {
    if (!extras || !item.castKey) return;
    const { cast, controls } = extras.transport;
    const handler = (c: Intent) => {
      const v = ref.current;
      if (!item.castKey || cast.activeKey !== item.castKey) return;
      if (c.type === 'switchDanmaku')
        change('danmaku', Boolean(c.open)).catch((e) => fail(errorText(e)));
      if (c.type === 'seek') press.current.seek(c.positionSec, true, true);
      if (reloadDuration.current !== null) {
        if (c.type === 'pause' || c.type === 'resume') stayPaused.current = c.type === 'pause';
        return;
      }
      if (c.type === 'pause') v?.pause();
      if (c.type === 'resume') {
        if (stayPaused.current) stayPaused.current = false;
        else if (completed.current) press.current.toggle();
        else v?.play().catch(() => fail('无法恢复播放'));
      }
    };
    controls.on('command', handler);
    return () => {
      controls.removeListener('command', handler);
    };
  }, []);
  useTVEventHandler((e) => {
    if (!e) return;
    if (e.eventKeyAction === 1) {
      if (e.eventType === 'select' || e.eventType === 'enter') hold.stop();
      return;
    }
    if (press.current.broken || menu) return;
    if (
      [
        'left',
        'right',
        'rewind',
        'fastForward',
        'forward',
        'skip_backward',
        'skip_forward',
      ].includes(e.eventType) &&
      total > 0
    ) {
      const delta = ['left', 'rewind', 'skip_backward'].includes(e.eventType) ? -10 : 10;
      if (prefs.quickSeek) seek(delta);
      else setPreview((p) => jump(p ?? time, delta, total));
      show();
    }
    if (e.eventType === 'playPause' || e.eventType === 'playpause') press.current.toggle();
    if (['up', 'down'].includes(e.eventType)) {
      hold.stop();
      setControlsUsed(true);
      setMenu(e.eventType === 'down' ? 'bottom' : 'main');
      setVisible(true);
      clearTimeout(hide.current);
    }
  });
  useEffect(() => {
    if (broken || atEnd) return;
    const cancel = new AbortController();
    function reportCast(playState: 'error' | 'paused' | 'playing' | 'end') {
      if (item.castKey && cast?.activeKey === item.castKey) cast.reportState({ playState });
    }
    let lastSaved = -1,
      lastReport = 0,
      reporting = false;
    let alive = true,
      last = -1,
      serial = 0,
      building = true;
    let started = false;
    let mediaTime = 0;
    const recovery = liveRecovery.current;
    const candidate = upgrade.current;
    upgrade.current = null;
    let probing: AbortController | undefined;
    let picking = false;
    let checkingRoom = false;
    let lastCheck = Date.now();
    let reconnect: ReturnType<typeof setTimeout> | undefined;
    let monitor: ReturnType<typeof setInterval> | undefined;
    async function verifyRoom() {
      if (!alive || !item.roomId || checkingRoom || reconnect) return;
      checkingRoom = true;
      lastCheck = Date.now();
      try {
        const ended = await roomOffline(item.roomId, cancel.signal);
        if (alive && !reconnect && ended) fail('offline');
      } catch {
        // A missed status check is not evidence that a working stream has ended.
      } finally {
        checkingRoom = false;
      }
    }
    function liveNote() {
      return recovery.actual < recovery.preferred ? t('downgraded') : '';
    }
    function updateLiveLabels(live: Live) {
      setAvailable(live.accept.map((o) => ({ q: o.qn, label: o.label })));
      setGrade(live.accept.find((o) => o.qn === live.qn)?.label || '');
      setQualityNote(liveNote());
    }
    function cancelPick() {
      if (!picking) return;
      const previous = probing;
      probing = undefined;
      picking = false;
      previous?.abort();
      if (alive) setQualityNote(liveNote());
    }
    async function probe(info: Item, choice?: number) {
      const manual = choice !== undefined;
      if (!alive || reconnect || (!manual && probing)) return;
      probing?.abort();
      const request = new AbortController();
      probing = request;
      picking = manual;
      if (manual) setQualityNote(t('checkingTier'));
      const requested = choice ?? recovery.preferred;
      const current = () =>
        alive && !reconnect && probing === request && (manual || recovery.preferred === requested);
      const abort = () => request.abort();
      const timer = setTimeout(() => {
        abort();
        if (manual && current()) {
          probing = undefined;
          picking = false;
          setQualityNote(t('tierCheckFailed'));
        }
      }, 8000);
      cancel.signal.addEventListener('abort', abort);
      try {
        const next = await playback(info, request.signal, requested, false, [], recovery.format);
        if (!current()) return;
        if (choice !== undefined) {
          if (request.signal.aborted || !next.live) throw Error('Missing live tier');
          clearTimeout(timer);
          await saveSetting('quality.live', choice);
          if (!current()) return;
          const active = lastSource.current?.live;
          // A room can offer multiple choices but deliver the same tier for
          // this account. Keep the working URL, decoder and line in that case.
          if (
            active?.qn &&
            next.live.qn === active.qn &&
            !v.ended &&
            !v.seeking &&
            v.readyState >= 2
          ) {
            const live = { ...active, accept: next.live.accept };
            lastSource.current = { ...lastSource.current, live };
            recovery.reselect(choice, live, Date.now());
            setQuality(choice);
            updateLiveLabels(live);
            setMenu('');
            show();
          } else {
            refreshAt(choice, next);
          }
          return;
        }
        if (
          request.signal.aborted ||
          isPaused.current ||
          v.paused ||
          v.seeking ||
          v.readyState < 3
        ) {
          recovery.confirmUpgrade(undefined);
          return;
        }
        if (recovery.confirmUpgrade(next.live?.qn)) {
          upgrade.current = next;
          setMessage('autoRestore');
          setRetry((n) => n + 1);
        }
      } catch (e) {
        if (!current()) return;
        if (e instanceof LiveEnded) fail('offline');
        else if (manual) setQualityNote(t('tierCheckFailed'));
        else recovery.confirmUpgrade(undefined);
      } finally {
        if (probing === request) {
          probing = undefined;
          picking = false;
        }
        clearTimeout(timer);
        cancel.signal.removeEventListener('abort', abort);
      }
    }
    function retryLive(decode = false) {
      if (!alive || reconnect) return;
      clearInterval(monitor);
      clearTimeout(watchdog);
      const delay = recovery.retry(decode);
      // Do not replace a slow source with one that would have less than
      // three seconds to fetch its playlist and first media segment.
      if (
        delay === null ||
        (liveDeadline.current !== null && liveDeadline.current - Date.now() - delay < 3000)
      ) {
        fail(decode && delay === null ? 'mediaPlaybackError' : 'timeout');
        return;
      }
      setMessage('recovering');
      setVisible(true);
      reconnect = setTimeout(() => {
        if (alive) setRetry((n) => n + 1);
      }, delay);
    }
    // A fresh address or an alternate container must not restart the whole
    // startup budget. Begin a new window after playback or explicit user input.
    let budget: ReturnType<typeof setTimeout> | undefined;
    if (item.roomId) {
      liveDeadline.current ??= Date.now() + 35000;
      budget = setTimeout(
        () => {
          if (!alive || started) return;
          clearTimeout(reconnect);
          clearTimeout(watchdog);
          fail('timeout');
        },
        Math.max(0, liveDeadline.current - Date.now()),
      );
    }
    function markStarted() {
      started = true;
      clearTimeout(watchdog);
      clearTimeout(budget);
      liveDeadline.current = null;
    }
    const lineTimeout = item.roomId ? 12000 : 35000;
    const startupDeadline = Math.min(Date.now() + lineTimeout, liveDeadline.current ?? Infinity);
    const watchdog = setTimeout(() => {
      if (alive && !started) {
        if (item.roomId) {
          retryLive();
          return;
        }
        reportCast('error');
        fail('电视在 35 秒内没有开始播放。请重试或重新投屏。');
      }
    }, lineTimeout);
    const restorePhone = () => {
      if (!alternate.current || !alive) return false;
      alternate.current = null;
      resumeAt.current = lastTime.current;
      setQualityNote('此档未能播放，已切回手机片源');
      setRetry((n) => n + 1);
      return true;
    };
    const recover = (code?: number | string) => {
      if (!alive || building) return;
      if (item.roomId) {
        retryLive(code === 3);
        return;
      }
      if (lastSource.current?.dash && !compatAudio.current) {
        compatAudio.current = true;
        resumeAt.current = lastTime.current;
        setRetry((n) => n + 1);
        return;
      }
      if (attempts.current < 1 && !item.directUrl) {
        attempts.current++;
        resumeAt.current = lastTime.current;
        forceMP4.current = !item.roomId;
        setRetry((n) => n + 1);
        return;
      }
      if (restorePhone()) return;
      reportCast('error');
      fail(code === 3 ? 'mediaPlaybackError' : '播放器无法继续（' + (code || '媒体错误') + '）');
    };
    const v = new PlaybackVideo();
    const lifetime = new MediaLifetime(v, () => {
      alive = false;
      probing?.abort();
      progressiveSeek.current?.close();
      const handle = ready.current && surface.current;
      ready.current = false;
      ref.current = null;
      hold.stop();
      if (handle) v.clearSurfaceHandle(handle);
    });
    completed.current = false;
    frames.nextStream();
    buffered.current = undefined;
    if (item.roomId) lastTime.current = 0;
    nominal.current = {};
    ref.current = v;
    isPaused.current = false;
    parts.current = [];
    ready.current = false;
    selectVariant.current = null;
    lastSource.current = null;
    part.current = 0;
    pending.current = null;
    setAvailable([]);
    if (!item.directUrl) setQualityNote('');
    setVariants(null);
    setFormat('');
    setGrade('');
    setTrackSize('');
    setNativeSize('');
    let observed = '';
    function measure() {
      const size = pixels(v.videoWidth, v.videoHeight);
      if (size && size !== observed) {
        observed = size;
        setNativeSize(size);
      }
    }
    setMessage('正在载入视频…');
    setTime(Math.floor(resumeAt.current || 0));
    setTotal(0);
    setVisible(true);
    const events = {
      resize: measure,
      loadedmetadata: () => {
        reloadDuration.current = null;
        measure();
        // Vega resets playbackRate on load. Apply the menu choice once per source,
        // leaving a temporary OK hold alone when playback resumes after buffering.
        if (speed.current !== 1) v.playbackRate = speed.current;
        if (pending.current) {
          v.currentTime = pending.current;
        }
        pending.current = null;
        if (!item.roomId && parts.current.length === 1) {
          const duration = v.duration;
          if (Number.isFinite(duration) && duration > 0) {
            parts.current[0].seconds = duration;
            setTotal(duration);
          }
        }
      },
      playing: () => {
        v.alignLiveStart = false;
        completed.current = false;
        measure();
        if (stayPaused.current) {
          stayPaused.current = false;
          markStarted();
          setMessage('');
          v.pause();
          return;
        }
        isPaused.current = false;
        setPaused(false);
        setMessage('');
        show();
        console.info('BiliTV2 native playing');
      },
      pause: () => {
        buffered.current = bufferedSeconds(v, mediaTime);
        reportCast('paused');
        console.info('BiliTV2 native paused');
        isPaused.current = true;
        setPaused(true);
        setVisible(true);
        clearTimeout(hide.current);
      },
      timeupdate: () => {
        const t = v.currentTime;
        if (!Number.isFinite(t)) return;
        mediaTime = t;
        if (t > 0 && !started) {
          markStarted();
          setBroken(false);
          setMessage('');
          show();
        }
        const position =
          parts.current.slice(0, part.current).reduce((a, p) => a + p.seconds, 0) + t;
        if (
          item.castKey &&
          cast?.activeKey === item.castKey &&
          Math.floor(position) !== Math.floor(cast.status.progress)
        )
          cast.reportProgress({
            position: Math.floor(position),
            duration: Math.round(
              parts.current.reduce((a, p) => a + p.seconds, 0) || v.duration || 0,
            ),
          });
        if (
          item.castKey &&
          t > 0 &&
          surface.current &&
          !stayPaused.current &&
          !v.paused &&
          cast &&
          cast.status.playState !== 'playing'
        )
          reportCast('playing');
        const secondChanged = Math.floor(position) !== Math.floor(lastTime.current);
        lastTime.current = position;
        if (secondChanged) {
          // Reuse this event's native position. A menu render (including a chat
          // update) must not block on synchronous calls to the media service.
          const ui = context.current;
          buffered.current = ui.menu ? bufferedSeconds(v, t) : undefined;
          measure();
          try {
            frames.sample(v.getVideoPlaybackQuality?.());
          } catch {
            // Some backends omit counters during surface changes.
          }
          if (!item.roomId || ui.visible || ui.menu) setTime(Math.floor(position));
        }
        if (
          !item.roomId &&
          !item.castKey &&
          Math.floor(position) > 0 &&
          Math.floor(position / 15) !== Math.floor(lastSaved / 15) &&
          Math.floor(position) !== lastSaved
        ) {
          lastSaved = Math.floor(position);
          if (
            prefRef.current.history &&
            !reporting &&
            Date.now() - lastReport >= 30000 &&
            !v.paused
          ) {
            lastReport = Date.now();
            reporting = true;
            reportHistory(detail.current, position, scope, cancel.signal)
              .catch(() => console.info('Account progress unavailable'))
              .finally(() => {
                reporting = false;
              });
          }
          saveProgress(detail.current, position, v.duration, false, scope).catch(() =>
            console.info('BiliTV2 resume write failed'),
          );
        }
        if (t >= 2 && Math.floor(t / 5) !== last && serial < 8) {
          last = Math.floor(t / 5);
          serial++;
          console.info('BiliTV2 native clock ' + Math.floor(t));
        }
      },
      ended: () => {
        if (item.roomId) {
          retryLive();
          return;
        }
        if (part.current + 1 < parts.current.length)
          loadPart(part.current + 1).catch(() => fail('下一段播放失败'));
        else {
          completed.current = true;
          reportCast('end');
          saveProgress(detail.current, lastTime.current, v.duration, true, scope).catch(() =>
            console.info('BiliTV2 resume write failed'),
          );
          clearTimeout(hide.current);
          isPaused.current = true;
          setPaused(true);
          setVisible(true);
          setMessage('播放完毕');
          const policy = prefRef.current.ending;
          const queue = detail.current.episodes || item.queue || [];
          const idx = queue.findIndex(
            (ep) => ep.cid === detail.current.cid || (ep.epid && ep.epid === detail.current.epid),
          );
          if (!item.castKey && policy === 'repeat') {
            resumeAt.current = 0;
            lastTime.current = 0;
            setRetry((n) => n + 1);
          } else if (!item.castKey && policy === 'next' && idx >= 0 && queue[idx + 1]) {
            play({ ...queue[idx + 1], queue, startAt: 0 });
          } else {
            // Keep the end screen and replay controls without holding the decoder.
            setAtEnd(true);
          }
        }
      },
      error: () => {
        const code = v.error?.code ?? '';
        console.info('BiliTV2 media error ' + code);
        recover(code);
      },
    };
    const handlers = Object.entries(events).map(([name, fn]) => {
      const safe = () => {
        // A final timeupdate or pause can arrive before React runs effect cleanup.
        if (alive && !completed.current) fn();
      };
      v.addEventListener(name, safe);
      return [name, safe] as const;
    });
    (async () => {
      console.info('BiliTV stage initializing');
      if (!(await lifetime.initialize()) || !alive) return;
      ready.current = true;
      console.info('BiliTV2 native initialized');
      if (surface.current) {
        v.setSurfaceHandle(surface.current);
        console.info('BiliTV2 native surface attached');
      }
      if (item.castError) throw Error(item.castError);
      const info = alternate.current || (await videoDetails(item, cancel.signal));
      if (!alive) return;
      detail.current = info;
      setDetails(info);
      let start = resumeAt.current;
      if (start == null && !item.castKey && !info.roomId) {
        start = await latestPosition(info, scope);
        if (!alive) return;
        resumeAt.current = start;
      }
      let q =
        retry === 0 ? await readSetting(item.roomId ? 'quality.live' : 'quality', 0) : quality;
      if (!alive) return;
      setQuality(q);
      let recentHost: string | undefined;
      if (item.roomId) {
        recentHost = retry === 0 ? recovery.start(q, liveReturn, Date.now()) : recovery.recentHost;
        q = recovery.target;
      }
      let source: Source | undefined;
      try {
        source =
          candidate ??
          (await playback(
            info,
            cancel.signal,
            q,
            forceMP4.current,
            recovery.hosts,
            recovery.format,
            recentHost,
          ));
        if (!alive) return;
        if (source.live)
          source = {
            ...source,
            live: {
              ...source.live,
              recovering: recovery.recovering,
              resumingBackup: !!recentHost && source.live.line > 1,
              startupDeadline,
            },
          };
        lastSource.current = source;
        if (extras && info.directUrl && /^http:\/\//i.test(info.directUrl) && source.parts) {
          pending.current = resumeAt.current || 0;
          const result = await extras.progressive.attachProgressive(
            v,
            info.directUrl,
            (p) => {
              lifetime.adapter = p;
            },
            recover,
          );
          if (!alive) return;
          progressiveSeek.current = new extras.seeks.ProgressiveSeek(
            v,
            () => recover('MP4'),
            (position) => {
              if (!result.needsReload(position)) return false;
              reloadDuration.current = result.duration;
              // Reusing the same view across many decoders can retain native
              // picture buffers until the user exits the entire cast.
              // Either the new surface or the new decoder can arrive first.
              ready.current = false;
              surface.current = null;
              setSurfaceVersion((n) => n + 1);
              replay(position, isPaused.current, result.duration);
              setRetry((n) => n + 1);
              return true;
            },
          );
          parts.current = [{ seconds: result.duration }];
          setTotal(result.duration);
          setFormat('手机投屏 · MP4');
          setTrackSize(pixels(result.video.width, result.video.height));
          console.info('BiliTV cast resolution ' + result.video.width + 'x' + result.video.height);
          if (pending.current && v.readyState >= 1) {
            reloadDuration.current = null;
            v.currentTime = pending.current;
            pending.current = null;
          }
          building = false;
          await v.play();
          return;
        }
        if (source.dash || source.live || source.manifest) {
          if (source.live) {
            recovery.received(source.live, Date.now());
            updateLiveLabels(source.live);
            v.alignLiveStart =
              source.live.format === 'fmp4' &&
              !source.live.recovering &&
              (start == null || start === 0);
          }
          const result = await attachAdaptive(
            v,
            source,
            q,
            start,
            (p) => {
              lifetime.adapter = p;
            },
            recover,
            compatAudio.current || prefRef.current.aac,
            (state) => {
              if (alive) {
                setVariants(state);
                setTrackSize(state.size);
              }
            },
            audioChoice.current,
          );
          if (!alive) return;
          parts.current = [{ seconds: source.dash?.duration || 0 }];
          setTotal(source.dash?.duration || 0);
          const track = 'video' in result ? result.video : undefined;
          const stats = track ?? ('liveTrack' in result ? result.liveTrack : undefined);
          if (stats) nominal.current = { frameRate: stats.frameRate, bandwidth: stats.bandwidth };
          selectVariant.current = 'select' in result ? (result.select ?? null) : null;
          if (!source.live)
            setAvailable(vodChoices(result.options, source.support, source.dash?.video));
          if ('audio' in result) audioChoice.current = result.audio?.id;
          if (track) {
            setTrackSize(pixels(track.width, track.height));
            setGrade(
              namedQuality(track.id, source.support) ||
                displaySize(pixels(track.width, track.height)) ||
                String(track.id),
            );
          }
          if (source.live) {
            checkRoom.current = verifyRoom;
            livePicker.current = { pick: (q) => void probe(info, q), cancel: cancelPick };
            monitor = setInterval(() => {
              if (!alive || reconnect) return;
              const buffering = result.player?.isBuffering() ?? false;
              const status = recovery.tick(
                Date.now(),
                mediaTime,
                v.paused || (v.seeking && !buffering),
                v.readyState >= 3,
                buffering,
              );
              if (status === 'stalled') retryLive();
              if (status === 'probe') void probe(info);
              else if (Date.now() - lastCheck >= 30000) void verifyRoom();
            }, 1000);
          }
          setFormat(
            track ? 'DASH' : source.live ? '直播 HLS' : source.manifest?.format.toUpperCase() || '',
          );
          if (track) console.info('BiliTV HQ track ' + track.width + 'x' + track.height);
          building = false;
          await v.play();
          return;
        }
      } catch (e) {
        if (!alive) return;
        console.info(
          'BiliTV HQ fallback ' +
            String(errorCode(e) || 'media')
              .replace(/[^a-zA-Z0-9]/g, '')
              .slice(0, 30),
        );
        if (lifetime.adapter) {
          await lifetime.adapter.destroy();
          lifetime.adapter = null;
          if (!alive) return;
        }
        if (source?.dash && !compatAudio.current) {
          compatAudio.current = true;
          resumeAt.current = start;
          setRetry((n) => n + 1);
          return;
        }
        if (info.roomId) {
          if (e instanceof LiveEnded || restrictionCode(errorText(e))) {
            clearTimeout(watchdog);
            fail(e instanceof LiveEnded ? 'offline' : errorText(e));
          } else retryLive();
          return;
        }
        if (forceMP4.current || info.directUrl) throw e;
        source = await playback(info, cancel.signal, q, true);
      }
      if (!alive) return;
      lastSource.current = source;
      console.info('BiliTV stage parts');
      const list = source.parts;
      if (!list?.length) throw Error('Missing media parts');
      parts.current = list;
      setTotal(list.reduce((a, p) => a + p.seconds, 0));
      setFormat('MP4');
      setGrade(namedQuality(source.quality, source.support));
      if (source.quality) setAvailable(vodChoices([source.quality], source.support));
      building = false;
      let at = start || 0,
        n = 0;
      while (n < list.length - 1 && at >= list[n].seconds) {
        at -= list[n++].seconds;
      }
      await loadPart(n, at);
      if (
        alive &&
        extras &&
        info.directUrl &&
        !observed &&
        (info.format === 'mp4' || /\.mp4(?:[?#]|$)/i.test(info.directUrl))
      ) {
        try {
          const video = await extras.progressive.probeMp4Size(info.directUrl, cancel.signal);
          if (alive && video) setTrackSize(pixels(video.width, video.height));
        } catch {
          if (alive) console.info('BiliTV cast MP4 dimensions unavailable');
        }
      }
    })().catch((e) => {
      if (alive) {
        if (restorePhone()) return;
        console.info('BiliTV2 playback request failed');
        reportCast('error');
        fail(
          item.directUrl
            ? '投屏载入失败 · ' +
                (errorText(e) || '媒体错误').replace(/https?:\/\/\S+/g, '').slice(0, 120)
            : errorText(e) || '视频载入失败',
        );
      }
    });
    let retired = false;
    const retire = () => {
      if (retired) return;
      retired = true;
      leaveLive.current = null;
      alive = false;
      checkRoom.current = null;
      livePicker.current = null;
      progressiveSeek.current?.close();
      progressiveSeek.current = null;
      hold.stop();
      cancel.abort();
      clearTimeout(reconnect);
      clearInterval(monitor);
      clearTimeout(watchdog);
      clearTimeout(budget);
      clearTimeout(hide.current);
      ready.current = false;
      handlers.forEach(([k, h]) => v.removeEventListener(k, h));
      if (!item.roomId && !item.castKey && lastTime.current > 0)
        saveProgress(detail.current, lastTime.current, 0, completed.current, scope).catch(() =>
          console.info('BiliTV2 resume write failed'),
        );
      lifetime.release();
      ref.current = null;
      parts.current = [];
      lastSource.current = null;
      selectVariant.current = null;
    };
    if (item.roomId) leaveLive.current = retire;
    return retire;
  }, [item.id, item.roomId, retry, broken, atEnd]);
  const choices = alternate.current ? available : lookup?.choices || available;
  const showingTiers = menu === 'quality' && !item.directUrl && !!format;
  const preferredLabel =
    showingTiers && quality ? choices.find((choice) => choice.q === quality)?.label : '';
  const unavailable =
    showingTiers && !item.roomId
      ? lastSource.current?.support
          ?.filter((f) => f.new_description && !choices.some((choice) => choice.q === f.quality))
          .map((f) => qualityLabel(f.new_description, prefs.lang))
          .join(' · ')
      : '';
  const hasManifestChoices = (variants?.choices?.length || 0) > 1;
  const canLookup = extras && canFindCastQuality(item, variants);
  function openQuality() {
    setMenu('quality');
    if (canLookup && !lookup && !manualBv) {
      // For arbitrary relay hosts, check known records first. Title search
      // is explicitly available even if the transport has no Bilibili host.
      findQualities(false, Boolean(biliMedia(item.directUrl)));
    }
  }
  const txt = { color: 'white', fontSize: 27 * s };
  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      <KeplerVideoSurfaceView
        key={surfaceVersion}
        style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }}
        scalingmode="fit"
        onSurfaceViewCreated={(h) => {
          surface.current = h;
          if (ready.current) {
            ref.current?.setSurfaceHandle(h);
            console.info('BiliTV2 native surface attached');
          }
        }}
        onSurfaceViewDestroyed={(h) => {
          if (h !== surface.current) return;
          surface.current = null;
          if (ready.current) ref.current?.clearSurfaceHandle(h);
        }}
      />
      <Overlay
        mask={mask}
        s={s}
        prefs={prefs}
        extra={extra}
        live={details.roomId ? chat.messages : null}
        readTime={commentTime}
        position={time}
        paused={paused}
        total={total}
        preview={preview}
        menu={menu}
      />
      {chatOpen && !menu && !broken && (
        <View
          style={{
            position: 'absolute',
            right: 0,
            top: 0,
            width: '28%',
            backgroundColor: '#10131dcc',
            padding: 20 * s,
          }}
        >
          <Text style={txt}>{chat.state}</Text>
          {chat.messages.slice(-10).map((m) => (
            <Text literal numberOfLines={2} key={m.id} style={{ ...txt, fontSize: 21 * s }}>
              {m.user} · {m.text}
            </Text>
          ))}
        </View>
      )}
      {segment && !menu && !prefs.autoSkip && (
        <View style={{ position: 'absolute', right: 64 * s, bottom: 230 * s }}>
          <Button scale={s} onPress={() => seek(segment.end, true)}>
            skip
          </Button>
        </View>
      )}
      {!broken && !menu && (
        <Pressable
          focusable
          hasTVPreferredFocus
          onPressIn={() => hold.pressIn()}
          onLongPress={() => {
            if (preview === null && ref.current && ready.current && !item.roomId)
              hold.start(ref.current);
          }}
          onPressOut={() => hold.stop()}
          onBlur={() => hold.stop()}
          onPress={() => {
            if (hold.tap()) commitPreview();
          }}
          style={{ flex: 1 }}
          accessibilityLabel={t('播放或暂停')}
        />
      )}
      {(visible || broken || preview !== null) && !menu && (
        <View
          pointerEvents={broken ? 'auto' : 'none'}
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            backgroundColor: 'rgba(12,16,22,0.88)',
            paddingHorizontal: 76 * s,
            paddingVertical: 32 * s,
          }}
        >
          <Text
            literal
            numberOfLines={1}
            style={{ ...txt, fontWeight: 'bold' as const, fontSize: 36 * s }}
          >
            {details.title || item.id}
          </Text>
          {!broken && format ? (
            <Text style={{ ...txt, color: C.pink }}>
              {t('当前画质')}　{qualityLabel(currentQuality, prefs.lang)}
            </Text>
          ) : null}
          {Boolean(total) && (
            <View style={{ height: 5 * s, marginVertical: 14 * s, backgroundColor: '#637080' }}>
              <View
                style={{
                  height: '100%',
                  backgroundColor: C.pink,
                  width: `${Math.min(100, (100 * time) / total)}%` as const,
                }}
              />
              {extra.segments.map((x) => (
                <View
                  key={x.start}
                  style={{
                    position: 'absolute',
                    height: 5 * s,
                    backgroundColor: '#53cf99',
                    left: `${(x.start / total) * 100}%`,
                    width: `${((x.end - x.start) / total) * 100}%`,
                  }}
                />
              ))}
            </View>
          )}
          <Text style={txt}>
            {preview !== null
              ? t('跳转到') + ' ' + clock(preview) + '     ' + t('确定跳转 · 返回取消')
              : statusMessage(message, prefs.lang) ||
                t(paused ? '已暂停' : '播放中') +
                  '   ' +
                  clock(item.roomId ? lastTime.current : time) +
                  (item.roomId
                    ? '     ' + t('liveKeys')
                    : ' / ' + clock(total) + '     ' + t('◀ ▶ 预览进度　上下 打开控制栏'))}
          </Text>
          {broken && (
            <View style={{ flexDirection: 'row', marginTop: 16 * s }}>
              <Button
                scale={s}
                preferred
                onPress={() => {
                  liveRecovery.current.reset(quality);
                  liveDeadline.current = null;
                  upgrade.current = null;
                  setBroken(false);
                  setRetry((a) => a + 1);
                }}
              >
                重试
              </Button>
              <Button scale={s} onPress={close}>
                返回
              </Button>
            </View>
          )}
        </View>
      )}
      {!!menu && (
        <View
          style={{
            position: 'absolute',
            bottom: 0,
            left: ['bottom', 'comments', 'creator', 'episodes', 'chapters'].includes(menu)
              ? 0
              : undefined,
            right: 0,
            top: ['bottom', 'comments', 'creator', 'episodes', 'chapters'].includes(menu)
              ? undefined
              : 0,
            width: ['bottom', 'comments', 'creator', 'episodes', 'chapters'].includes(menu)
              ? '100%'
              : '42%',
            maxHeight: '88%',
            padding: 34 * s,
            backgroundColor: 'rgba(18,20,31,0.96)',
          }}
        >
          <Text literal numberOfLines={1} style={{ ...txt, fontSize: 35 * s, fontWeight: '700' }}>
            {details.title}
          </Text>
          <Text style={{ ...txt, color: C.muted, marginVertical: 9 * s }}>
            {t('当前画质')}　{qualityLabel(currentQuality, prefs.lang)}　·　
            {format || '正在识别片源'}　{clock(item.roomId ? lastTime.current : time)}
            {item.roomId ? '' : ' / ' + clock(total)}
            {'　'}
            {buffered.current === undefined
              ? ''
              : t('已缓冲 {n} 秒').replace('{n}', String(buffered.current))}
          </Text>
          {menu === 'quality' && (
            <Text style={{ ...txt, color: C.muted, marginBottom: 18 * s }}>
              {showingTiers && (
                <Text>
                  {t('requested')}{' '}
                  {quality
                    ? qualityLabel(preferredLabel || t('unavailable'), prefs.lang)
                    : t('automatic')}{' '}
                  · {t('actual')} {qualityLabel(grade || currentQuality, prefs.lang)}
                  {item.roomId
                    ? ` · ${t('route')} ${lastSource.current?.live?.line || '?'}/${lastSource.current?.live?.lines || '?'}`
                    : ''}
                  {'\n'}
                </Text>
              )}
              {unavailable ? (
                <Text>
                  {t('unavailableTiers')} {unavailable}
                  {'\n'}
                </Text>
              ) : null}
              {statusMessage(qualityNote, prefs.lang) ||
                (hasManifestChoices
                  ? '可选择自动调整，或固定一个档位。'
                  : choices.length
                    ? '可选择本次片源提供的画质。'
                    : format
                      ? item.directUrl
                        ? '手机只发来一档画质，也可在手机的投屏菜单尝试切换。'
                        : '当前片源只有一档画质。'
                      : '正在读取片源…')}
            </Text>
          )}
          <ScrollView>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 * s }}>
              {menu === 'bottom' ? (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                  {details.episodes?.length ? (
                    <Button preferred scale={s} onPress={() => setMenu('episodes')}>
                      episodes
                    </Button>
                  ) : null}
                  {extra.chapters.length ? (
                    <Button scale={s} onPress={() => setMenu('chapters')}>
                      chapters
                    </Button>
                  ) : null}
                  {details.mid ? (
                    <Button scale={s} onPress={() => setMenu('creator')}>
                      creator
                    </Button>
                  ) : null}
                  {details.aid ? (
                    <Button scale={s} onPress={() => setMenu('comments')}>
                      comments
                    </Button>
                  ) : null}
                  <Button
                    preferred={!details.episodes?.length}
                    scale={s}
                    onPress={() => setMenu('')}
                  >
                    backVideo
                  </Button>
                </View>
              ) : menu === 'comments' ? (
                <Comments item={details} s={s} close={() => setMenu('bottom')} />
              ) : menu === 'creator' ? (
                <View>
                  <Button
                    preferred
                    scale={s}
                    onPress={() =>
                      section?.({ kind: 'up', id: details.mid, title: details.author || 'UP' })
                    }
                  >
                    {details.author || 'UP'}
                  </Button>
                  <Button preferred scale={s} onPress={() => setMenu('bottom')}>
                    back
                  </Button>
                </View>
              ) : menu === 'statistics' ? (
                <View>
                  <Text style={txt}>
                    {t('nominalRate')} {rate ? rate + ' fps' : t('unknown')}
                    {'\n'}
                    {t('nominalBitrate')}{' '}
                    {bandwidth && Number.isFinite(bandwidth) && bandwidth >= 1000
                      ? Math.round(bandwidth / 1000) + ' kbps'
                      : t('unknown')}
                    {'\n'}
                    {t('observedDrops')} {frames.observed ?? t('unknown')}
                  </Text>
                  <Button preferred scale={s} onPress={() => setMenu('main')}>
                    back
                  </Button>
                </View>
              ) : menu === 'main' ? (
                menuItems([
                  [
                    paused ? '继续播放' : '暂停',
                    () => {
                      toggle();
                      setMenu('');
                    },
                  ],
                  ['画质', openQuality],
                  ['倍速', () => setMenu('speed')],
                  ['statistics', () => setMenu('statistics')],
                  ...(lastSource.current?.dash
                    ? ([['音轨', () => setMenu('audio')]] as [string, () => void][])
                    : []),
                  ...(details.roomId
                    ? ([
                        [
                          '切换线路',
                          () => {
                            setMenu('');
                            liveRecovery.current.target = liveRecovery.current.actual;
                            liveDeadline.current = null;
                            stayPaused.current = isPaused.current;
                            upgrade.current = null;
                            setRetry((n) => n + 1);
                          },
                        ],
                      ] as [string, () => void][])
                    : []),
                  ...(details.roomId && extras
                    ? ([
                        [
                          'chat',
                          () => {
                            setChatOpen(!chatOpen);
                            setMenu('');
                          },
                        ],
                      ] as [string, () => void][])
                    : []),
                  ...(details.cid
                    ? ([['字幕', () => setMenu('subtitles')]] as [string, () => void][])
                    : []),
                  ...(extras && (details.roomId || details.cid)
                    ? ([
                        [
                          prefs.danmaku ? '关闭弹幕' : '开启弹幕',
                          () => {
                            change('danmaku', !prefs.danmaku).catch((e) => fail(errorText(e)));
                            setMenu('');
                          },
                        ],
                      ] as [string, () => void][])
                    : []),
                  ...(extra.chapters.length
                    ? ([['章节', () => setMenu('chapters')]] as [string, () => void][])
                    : []),
                  ...(details.episodes?.length
                    ? ([['选集', () => setMenu('episodes')]] as [string, () => void][])
                    : []),
                  ['返回视频', () => setMenu('')],
                ]).map(([name, action], i) => (
                  <Button key={name} preferred={!i} scale={s} onPress={action}>
                    {name}
                  </Button>
                ))
              ) : menu === 'quality' ? (
                <>
                  {hasManifestChoices &&
                    [{ key: 'auto', label: '自动调整' }, ...variants!.choices].map(
                      ({ key, label }, i) => (
                        <Button
                          key={key}
                          preferred={!i}
                          scale={s}
                          onPress={() => {
                            try {
                              selectVariant.current?.(key);
                              setMenu('');
                              show();
                            } catch (e) {
                              setQualityNote(errorText(e));
                            }
                          }}
                        >
                          {variants!.selected === key ? '✓ ' : ''}
                          {qualityLabel(label, prefs.lang)}
                        </Button>
                      ),
                    )}
                  {choices.length > 0 && (
                    <>
                      {item.directUrl ? (
                        <Button
                          preferred
                          scale={s}
                          onPress={() => {
                            if (alternate.current) chooseBili(0, null);
                            else {
                              setMenu('');
                              show();
                            }
                          }}
                        >
                          {!alternate.current ? '✓ ' : ''}手机原始画质
                        </Button>
                      ) : (
                        <Button preferred scale={s} onPress={() => chooseBili(0, null)}>
                          {!quality ? '✓ ' : ''}自动最高可用
                        </Button>
                      )}
                      {choices.map(({ q, label }) => (
                        <Button
                          key={q}
                          scale={s}
                          onPress={() => chooseBili(q, item.directUrl ? lookup?.info : null)}
                        >
                          {quality === q && (!item.directUrl || alternate.current) ? '✓ ' : ''}
                          {qualityLabel(label, prefs.lang)}
                        </Button>
                      ))}
                    </>
                  )}
                  {canLookup &&
                    !lookup &&
                    (manualBv ? (
                      <>
                        <TextInput
                          hasTVPreferredFocus
                          autoCapitalize="none"
                          autoCorrect={false}
                          value={bvText}
                          onChangeText={setBvText}
                          onSubmitEditing={() => findQualities(true)}
                          maxLength={240}
                          placeholder={t('BV 号或视频链接')}
                          placeholderTextColor={C.muted}
                          style={{
                            width: 470 * s,
                            padding: 12 * s,
                            fontSize: 25 * s,
                            backgroundColor: C.panel,
                            color: C.text,
                          }}
                        />
                        <Button scale={s} onPress={() => findQualities(true)}>
                          确认片源
                        </Button>
                      </>
                    ) : (
                      <>
                        <Button preferred scale={s} onPress={() => findQualities()}>
                          查找这条视频的其他画质
                        </Button>
                        <Button
                          scale={s}
                          onPress={() => {
                            setManualBv(true);
                            setQualityNote(
                              '输入手机上这条视频的 BV 号，电视将核对是否为同一片源。',
                            );
                          }}
                        >
                          输入 BV 号
                        </Button>
                      </>
                    ))}
                  <Button
                    preferred={!hasManifestChoices && !choices.length && !canLookup}
                    scale={s}
                    onPress={() => {
                      setMenu('');
                      show();
                    }}
                  >
                    返回视频
                  </Button>
                </>
              ) : menu === 'audio' ? (
                <View>
                  {lastSource.current?.dash &&
                    representations(lastSource.current.dash).audio.map((a) => (
                      <Button
                        key={a.id}
                        scale={s}
                        onPress={() => {
                          audioChoice.current = a.id;
                          refreshAt(quality);
                        }}
                      >
                        {(audioChoice.current === a.id ? '✓ ' : '') +
                          (a.lang || a.codecs) +
                          ' · ' +
                          Math.round(a.bandwidth / 1000) +
                          ' kbps'}
                      </Button>
                    ))}
                  {(
                    [
                      ['自动最高可用', false],
                      ['AAC', true],
                    ] satisfies [string, boolean][]
                  ).map(([name, aac], i) => (
                    <Button
                      key={name}
                      preferred={!i}
                      scale={s}
                      onPress={() =>
                        change('aac', aac)
                          .then(() => {
                            audioChoice.current = undefined;
                            compatAudio.current = aac;
                            refreshAt(quality);
                          })
                          .catch((e) => fail(errorText(e)))
                      }
                    >
                      {name}
                    </Button>
                  ))}
                </View>
              ) : menu === 'chat' ? (
                <View>
                  <Text style={txt}>{chat.state}</Text>
                  {chat.messages.slice(-12).map((m) => (
                    <Text literal key={m.id} style={txt}>
                      {m.user}　{m.text}
                    </Text>
                  ))}
                  <Button preferred scale={s} onPress={() => setMenu('')}>
                    返回视频
                  </Button>
                </View>
              ) : menu === 'subtitles' ? (
                <>
                  <Button
                    preferred
                    scale={s}
                    onPress={() => {
                      extra.setTrack('');
                      change('subLang', '').catch((e) => fail(errorText(e)));
                      setMenu('');
                    }}
                  >
                    关闭字幕
                  </Button>
                  {extra.tracks.map((tr) => (
                    <Button
                      literal
                      key={tr.lan}
                      scale={s}
                      onPress={() => {
                        extra.setTrack(tr.lan);
                        change('subLang', tr.lan).catch((e) => fail(errorText(e)));
                        setMenu('');
                      }}
                    >
                      {tr.lan_doc || tr.lan}
                    </Button>
                  ))}
                  {!!extra.tracks.length && (
                    <View>
                      <Text style={txt}>secondary</Text>
                      <Button scale={s} onPress={() => change('secondary', '')}>
                        off
                      </Button>
                      {extra.tracks
                        .filter((tr) => tr.lan !== extra.track)
                        .map((tr) => (
                          <Button
                            literal
                            key={'second-' + tr.lan}
                            scale={s}
                            onPress={() => change('secondary', tr.lan)}
                          >
                            {(prefs.secondary === tr.lan ? '✓ ' : '') + (tr.lan_doc || tr.lan)}
                          </Button>
                        ))}
                    </View>
                  )}
                  {!extra.tracks.length && (
                    <Text style={txt}>
                      {extra.loadingMetadata ? '正在载入…' : extra.error || '片源未提供字幕'}
                    </Text>
                  )}
                </>
              ) : menu === 'chapters' ? (
                extra.chapters.map((ch, i) => (
                  <Button
                    literal
                    key={i}
                    scale={s}
                    preferred={!i}
                    onPress={() => {
                      seek(ch.from, true);
                      setMenu('');
                    }}
                  >
                    {clock(ch.from)} · {ch.content || ch.title}
                  </Button>
                ))
              ) : menu === 'speed' ? (
                [0.75, 1, 1.25, 1.5, 2].map((rate, i) => (
                  <Button
                    key={rate}
                    preferred={!i}
                    scale={s}
                    onPress={() => {
                      if (ref.current) ref.current.playbackRate = rate;
                      speed.current = rate;
                      setMenu('');
                    }}
                  >
                    {rate}×
                  </Button>
                ))
              ) : (
                details.episodes?.map((ep, i) => (
                  <Button
                    literal
                    key={ep.cid || ep.epid}
                    preferred={!i}
                    scale={s}
                    onPress={() => play({ ...ep, startAt: 0 })}
                  >
                    {i + 1} · {ep.title}
                  </Button>
                ))
              )}
            </View>
          </ScrollView>
        </View>
      )}
    </View>
  );
}
