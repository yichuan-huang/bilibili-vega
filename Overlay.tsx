import type { LayoutChangeEvent } from 'react-native';
import type { LiveComment } from './src/types';
import type { Prefs } from './presentation';
import type { useExtras } from './playbackExtras';
export type CommentProps = {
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
import { extras } from './src/profile';

const Comments = extras?.comments.Comments;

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
}: CommentProps & {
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
      {Comments && !menu && prefs.danmaku && width > 0 && height > 0 && (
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
