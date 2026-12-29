import { lookupSegments, normalizeSegments } from './src/media/segments';
import type { Fields, Item, Comment } from './src/types';
import { list, num, record, str } from './src/types';
import type { Prefs } from './presentation';
type Cue = { from: number; to: number; content: string };
type Shot = { image: string[]; index: number[]; img_x_len: number; img_y_len: number };
import { useEffect, useRef, useState } from 'react';
import { data, signed, mediaHeaders } from './api';
import { createDanmakuSegments, parseDanmakuSegment } from './upstream/danmakuSegments';
import TextDecoderPolyfill from './src/media/polyfills/TextDecoderPolyfill';

const cdn = (u: unknown) =>
  String(u || '')
    .replace(/^\/\//, 'https://')
    .replace(/^http:/, 'https:');
const trusted = (u: string) =>
  /^https:\/\/(?:[\w-]+\.)*(?:hdslb\.com|bilibili\.com|bilivideo\.com)\//i.test(u);
export function useExtras(
  item: Item,
  time: number,
  total: number,
  prefs: Prefs,
  preview: number | null,
  controlsUsed: boolean,
) {
  const [segments, setSegments] = useState<unknown>([]);
  useEffect(() => {
    const c = new AbortController();
    setSegments([]);
    if (prefs.sponsor)
      lookupSegments(item, true, c.signal).then((data) => {
        if (!c.signal.aborted) setSegments(data);
      });
    return () => c.abort();
  }, [item.id, item.cid, item.castKey, item.roomId, prefs.sponsor]);
  const [meta, setMeta] = useState<Fields | null>(null),
    [shot, setShot] = useState<Shot | null>(null),
    [lines, setLines] = useState<Comment[]>([]),
    [cues, setCues] = useState<Cue[]>([]),
    [err, setErr] = useState('');
  const [track, setTrack] = useState(''),
    [translated, translate] = useState(''),
    [attempt, newAttempt] = useState(0);
  const manager = useRef<ReturnType<typeof createDanmakuSegments> | null>(null),
    clock = useRef(time);
  clock.current = time;
  // Leave optional track and chapter data out of short previews. Once opened,
  // the controls keep their selection for this player, including while hidden.
  const needMetadata = Boolean(
    controlsUsed || prefs.subLang || prefs.secondary || (prefs.mask && prefs.danmaku),
  );
  useEffect(() => setShot(null), [item.aid, item.cid]);
  useEffect(() => {
    let live = true;
    const c = new AbortController();
    setMeta(null);
    setTrack('');
    setErr('');
    if (needMetadata && item.aid && item.cid)
      signed('/x/player/wbi/v2', { aid: item.aid, cid: item.cid }, c.signal)
        .then((v) => {
          if (live) {
            setMeta({ dm_mask: v.dm_mask, subtitle: v.subtitle, view_points: v.view_points });
            setTrack(prefs.subLang || '');
          }
        })
        .catch((e) => {
          if (live) setErr(e.message);
        });
    return () => {
      live = false;
      c.abort();
    };
  }, [item.aid, item.cid, needMetadata]);
  const want = preview !== null;
  useEffect(() => {
    if (!want || shot || !item.id || !item.cid) return;
    const c = new AbortController();
    let live = true;
    data('/x/player/videoshot', { bvid: item.id, cid: item.cid, index: 1 }, c.signal)
      .then((v) => {
        if (live)
          setShot({
            image: Array.isArray(v.image) ? v.image.map(str) : [],
            index: Array.isArray(v.index) ? v.index.map(num) : [],
            img_x_len: num(v.img_x_len),
            img_y_len: num(v.img_y_len),
          });
      })
      .catch(() => {
        if (live) setErr('进度缩略图未能加载');
      });
    return () => {
      live = false;
      c.abort();
    };
  }, [want, item.cid, shot]);
  const tracks = list(record(meta?.subtitle).subtitles).map((v) => ({
      lan: str(v.lan),
      lan_doc: str(v.lan_doc),
      subtitle_url: str(v.subtitle_url),
    })),
    sub = tracks.find((v) => v.lan === track);
  const secondary = tracks.find((v) => v.lan === prefs.secondary && v.lan !== track);
  const [second, setSecond] = useState<Cue[]>([]);
  useEffect(() => {
    const c = new AbortController();
    setSecond([]);
    const url = cdn(secondary?.subtitle_url);
    if (trusted(url))
      fetch(url, { headers: mediaHeaders, signal: c.signal, credentials: 'omit' })
        .then(async (r) => {
          if (!r.ok) return;
          const j = record(await r.json());
          if (!c.signal.aborted)
            setSecond(
              list(j.body)
                .slice(0, 15000)
                .map((v) => ({ from: num(v.from), to: num(v.to), content: str(v.content) })),
            );
        })
        .catch(() => {});
    return () => c.abort();
  }, [secondary?.subtitle_url]);
  useEffect(() => {
    const c = new AbortController();
    let live = true;
    setCues([]);
    const url = cdn(sub?.subtitle_url);
    if (trusted(url))
      fetch(url, { headers: mediaHeaders, signal: c.signal, credentials: 'omit' })
        .then(async (r) => {
          if (!r.ok) throw Error('字幕载入失败');
          const j = record(await r.json());
          if (live)
            setCues(
              list(j.body)
                .slice(0, 15000)
                .map((v) => ({ from: num(v.from), to: num(v.to), content: str(v.content) })),
            );
        })
        .catch((e) => {
          if (live) setErr(e.message);
        });
    return () => {
      live = false;
      c.abort();
    };
  }, [sub?.subtitle_url]);
  useEffect(() => {
    setLines([]);
    if (!prefs.danmaku || !item.cid) return;
    const c = new AbortController();
    TextDecoderPolyfill.install();
    const dm = createDanmakuSegments({
      fetchSegment: async (n) => {
        const r = await fetch(
          'https://api.bilibili.com/x/v2/dm/web/seg.so?type=1&oid=' +
            Number(item.cid) +
            '&segment_index=' +
            n,
          { headers: mediaHeaders, signal: c.signal },
        );
        if (!r.ok) throw Error('弹幕 HTTP ' + r.status);
        return parseDanmakuSegment(new Uint8Array(await r.arrayBuffer()));
      },
      fetchFallback: async () => {
        if (!c.signal.aborted) setErr('本段弹幕暂不可用');
        return [];
      },
      onItems: setLines,
    });
    manager.current = dm;
    dm.update(clock.current, total, true);
    return () => {
      c.abort();
      dm.dispose();
      manager.current = null;
    };
  }, [item.cid, prefs.danmaku, attempt]);
  useEffect(() => {
    manager.current?.update(time, total, true);
  }, [time, total]);
  const subtitle =
    range(cues, time, 'from', 20).find((v) => v.from <= time && v.to > time)?.content || '';
  useEffect(() => {
    let live = true;
    const c = new AbortController();
    translate('');
    if (prefs.translation && prefs.lang !== 'zh' && subtitle) {
      const body = 'q=' + encodeURIComponent(subtitle.slice(0, 1000));
      fetch(
        'https://translate.googleapis.com/translate_a/t?client=gtx&format=text&sl=auto&tl=' +
          prefs.lang,
        {
          method: 'POST',
          body,
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          signal: c.signal,
          credentials: 'omit',
        },
      )
        .then(async (r) => {
          if (!r.ok) throw Error('字幕翻译不可用');
          const a = await r.json();
          const str = Array.isArray(a?.[0]) ? a[0][0] : a?.[0];
          if (live && typeof str === 'string') translate(str);
        })
        .catch(() => {
          if (live) setErr('字幕翻译暂不可用');
        });
    }
    return () => {
      live = false;
      c.abort();
    };
  }, [subtitle, prefs.translation, prefs.lang]);
  return {
    mask: record(meta?.dm_mask),
    loadingMetadata: Boolean(needMetadata && item.aid && item.cid && !meta && !err),
    tracks,
    track,
    setTrack,
    segments: normalizeSegments(segments, item.cid || 0, total),
    secondary:
      range(second, time, 'from', 20).find((v) => v.from <= time && v.to > time)?.content || '',
    subtitle: translated || subtitle,
    lines,
    shot,
    chapters: list(meta?.view_points).map((v) => ({
      from: num(v.from),
      title: str(v.title),
      content: str(v.content),
    })),
    error: err,
    reload: () => newAttempt((n) => n + 1),
  };
}
function range(rows: Cue[], t: number, field: 'from', window: number) {
  let l = 0,
    h = rows.length;
  while (l < h) {
    const m = (l + h) >>> 1;
    if (rows[m][field] < t - window) l = m + 1;
    else h = m;
  }
  const out: Cue[] = [];
  for (let i = l; i < rows.length && rows[i][field] <= t; i++) out.push(rows[i]);
  return out;
}
export function sprite(shot: Shot | null, time: number, total: number) {
  if (!shot?.image?.length) return null;
  const cols = shot.img_x_len || 10,
    rows = shot.img_y_len || 10,
    n = cols * rows;
  let frame = 0;
  if (shot.index?.length) {
    let l = 0,
      h = shot.index.length;
    while (l < h) {
      const m = (l + h) >>> 1;
      if (shot.index[m] <= time) l = m + 1;
      else h = m;
    }
    frame = Math.max(0, l - 1);
  } else frame = Math.floor((time / Math.max(1, total)) * shot.image.length * n);
  const uri = cdn(shot.image[Math.floor(frame / n)]);
  return trusted(uri)
    ? { uri, cols, rows, col: frame % cols, row: Math.floor((frame % n) / cols) }
    : null;
}
