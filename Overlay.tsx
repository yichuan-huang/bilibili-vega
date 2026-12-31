import type { LayoutChangeEvent } from 'react-native';
import type { Comment, LiveComment } from './src/types';
import type { Prefs } from './presentation';
import type { useExtras } from './playbackExtras';
type Common = {
  mask: string | null;
  prefs: Prefs;
  live: LiveComment[] | null;
  readTime: () => number;
  position?: number;
  paused?: boolean;
};
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Text, View, StyleSheet } from 'react-native';
import FastImage from '@amazon-devices/react-native-fast-image';
import { clearDecodedImages } from './src/imageCache';
import { sprite } from './playbackExtras';
import MaskedComments from './MaskedComments';
import { createCommentSchedule, positionComment } from './src/media/danmaku';

const shadow = {
  textShadowColor: '#000',
  textShadowOffset: { width: 2, height: 2 },
  textShadowRadius: 2,
};

function Comments({
  mask,
  width,
  height,
  prefs,
  lines,
  position,
  paused,
  live,
  readTime,
}: Common & { width: number; height: number; lines: Comment[] }) {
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

type Tile = NonNullable<ReturnType<typeof sprite>>;

function SeekSheet({ tile, width }: { tile: Tile; width: number }) {
  const [failed, setFailed] = useState<string>();
  // One 10 by 10 JPEG can decode to 49 MiB even when just one tile is visible.
  // Only resize plain video preview images. Leave signed or modified URLs intact.
  const resize =
    tile.cols === 10 &&
    tile.rows === 10 &&
    failed !== tile.uri &&
    tile.uri.includes('videoshot') &&
    /^https:\/\/(?:[a-z0-9-]+\.)+hdslb\.com\/[\w./-]+\.jpg$/i.test(tile.uri);
  const uri = resize ? tile.uri + '@1280w.jpg' : tile.uri;
  const source = useMemo(() => ({ uri, cache: 'web' as const }), [uri]);
  // Moving the crop within the same sheet must not reload or clear it.
  useEffect(() => () => void clearDecodedImages(), [uri]);
  return (
    <FastImage
      resizeMode="stretch"
      source={source}
      onError={resize ? () => setFailed(tile.uri) : undefined}
      style={{
        position: 'absolute',
        left: -tile.col * width * 0.24,
        top: -tile.row * width * 0.135,
        width: tile.cols * width * 0.24,
        height: tile.rows * width * 0.135,
      }}
    />
  );
}

export default function Overlay({
  mask,
  s,
  extra,
  prefs,
  readTime,
  total,
  preview,
  position,
  paused,
  menu,
  live,
}: Common & {
  s: number;
  extra: ReturnType<typeof useExtras>;
  total: number;
  preview: number | null;
  menu: string;
}) {
  const [{ width, height }, setSize] = useState({ width: 0, height: 0 });
  const onLayout = useCallback(({ nativeEvent: { layout } }: LayoutChangeEvent) => {
    setSize((old) =>
      old.width === layout.width && old.height === layout.height
        ? old
        : { width: layout.width, height: layout.height },
    );
  }, []);
  const thumb = preview === null ? null : sprite(extra.shot, preview, total);
  return (
    <View
      pointerEvents="none"
      onLayout={onLayout}
      style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}
    >
      {!menu && prefs.danmaku && width > 0 && height > 0 && (
        <Comments
          mask={mask}
          width={width}
          height={height}
          prefs={prefs}
          lines={extra.lines}
          live={live}
          readTime={readTime}
          position={position}
          paused={paused}
        />
      )}
      {!menu && Boolean(extra.subtitle || extra.secondary) && (
        <View
          style={{
            position: 'absolute',
            bottom: '16%',
            alignSelf: 'center',
            maxWidth: '82%',
            padding: 6 * s,
            backgroundColor: 'rgba(0,0,0,.7)',
          }}
        >
          <Text style={{ color: 'white', textAlign: 'center', fontSize: 36 * s * prefs.sub }}>
            {[extra.subtitle, extra.secondary].filter(Boolean).join('\n')}
          </Text>
        </View>
      )}
      {thumb && width > 0 && (
        <View
          style={{
            position: 'absolute',
            bottom: '23%',
            left: width * 0.38,
            width: width * 0.24,
            height: width * 0.135,
            overflow: 'hidden',
            borderWidth: 2 * s,
            borderColor: 'white',
          }}
        >
          <SeekSheet tile={thumb} width={width} />
        </View>
      )}
    </View>
  );
}
