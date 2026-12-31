import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Text } from 'react-native';
import type { Comment } from './src/types';
import type { CommentProps } from './Overlay';
import { mediaHeaders } from './api';
import { createDanmakuSegments, parseDanmakuSegment } from './upstream/danmakuSegments';
import TextDecoderPolyfill from './src/media/polyfills/TextDecoderPolyfill';

import MaskedComments from './MaskedComments';
import { createCommentSchedule, positionComment } from './src/media/danmaku';

const shadow = {
  textShadowColor: '#000',
  textShadowOffset: { width: 2, height: 2 },
  textShadowRadius: 2,
};

export function Comments({
  mask,
  width,
  height,
  prefs,
  lines,
  position,
  paused,
  live,
  readTime,
}: CommentProps & { width: number; height: number; lines: Comment[] }) {
  const size = 32 * Math.min(width / 1920, height / 1080) * prefs.dm;
  const lanes = Math.max(
    1,
    Math.min(prefs.density, Math.floor((height * prefs.area) / (size * 1.3))),
  );
  const duration = 6 / prefs.speed;
  const isLive = live !== null;
  const videoLines = isLive ? null : lines;
  const schedule = useMemo(() => {
    const tracks = createCommentSchedule(lanes, duration, prefs.filter, prefs.merge);
    if (videoLines) tracks.addVideo(videoLines);
    return tracks;
  }, [videoLines, lanes, duration, prefs.filter, prefs.merge]);
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (!isLive) return;
    const time = Date.now() / 1000;
    schedule.addLive(live, time);
    setNow(time);
  }, [schedule, live, isLive]);
  const hasMessages = Boolean((live || lines).length);
  useEffect(() => {
    if (!hasMessages) return;
    let timer: ReturnType<typeof setTimeout>;
    function tick() {
      const time = isLive ? Date.now() / 1000 : readTime();
      setNow(time);
      if (paused && !isLive) return;
      if (schedule.at(time).length) timer = setTimeout(tick, 40);
      else if (!isLive) {
        const next = schedule.nextTime(time);
        if (next !== undefined)
          timer = setTimeout(tick, Math.max(40, Math.min(1000, Math.ceil((next - time) * 1000))));
      }
    }
    tick();
    return () => clearTimeout(timer);
  }, [readTime, schedule, isLive, hasMessages, live, paused, position]);
  const rows = schedule
    .at(now)
    .map((entry) => positionComment(entry, now, duration, width, height, size, prefs.area, lanes));
  // Very long comments use the viewport-sized SVG instead of a wide TV text surface.
  if (mask || rows.some((row) => !row.fixed && row.extent > 2 * width))
    return (
      <MaskedComments
        opacity={prefs.opacity}
        uri={mask}
        width={width}
        height={height}
        size={size}
        rows={rows}
      />
    );
  return rows.map((row) => (
    <Text
      key={row.key}
      numberOfLines={1}
      style={[
        shadow,
        {
          position: 'absolute',
          left: 0,
          top: row.y,
          color: row.color,
          fontSize: size,
          opacity: prefs.opacity,
          width: row.fixed ? width : Math.max(width, row.extent),
          textAlign: row.fixed ? 'center' : 'left',
          transform: [{ translateX: row.fixed ? 0 : row.x }],
        },
      ]}
    >
      {row.text}
    </Text>
  ));
}

export function useTimedComments(
  cid: number | undefined,
  time: number,
  total: number,
  enabled: boolean,
  setErr: (message: string) => void,
) {
  const [lines, setLines] = useState<Comment[]>([]);
  const [attempt, newAttempt] = useState(0);
  const manager = useRef<ReturnType<typeof createDanmakuSegments> | null>(null),
    clock = useRef(time);
  clock.current = time;
  useEffect(() => {
    setLines([]);
    if (!enabled || !cid) return;
    const c = new AbortController();
    TextDecoderPolyfill.install();
    const dm = createDanmakuSegments({
      fetchSegment: async (n) => {
        const r = await fetch(
          'https://api.bilibili.com/x/v2/dm/web/seg.so?type=1&oid=' +
            Number(cid) +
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
  }, [cid, enabled, attempt]);
  useEffect(() => {
    manager.current?.update(time, total, true);
  }, [time, total]);
  return { lines, reload: () => newAttempt((n) => n + 1) };
}
