import type { VideoPlayer } from '@amazon-devices/react-native-w3cmedia';
import type { Variant } from '../types';
type Retry = {
  maxAttempts: number;
  connectionTimeout: number;
  stallTimeout: number;
  timeout: number;
};
type Request = {
  uris: string[];
  headers: Record<string, string>;
  retryParameters: Retry & { baseDelay: number; fuzzFactor: number };
};
export type NetworkRetry = { error?: { code?: number; data?: unknown[] } };
export interface Engine {
  Player: new () => {
    attach(media: VideoPlayer): Promise<void>;
    configure(config: {
      abr: { enabled: boolean };
      streaming?: {
        bufferingGoal: number;
        bufferBehind: number;
        rebufferingGoal: number;
        segmentPrefetchLimit: number;
        safeSeekOffset?: number;
        lowLatencyMode?: boolean;
        retryParameters?: Retry;
      };
      manifest?: {
        retryParameters: {
          maxAttempts: number;
          connectionTimeout?: number;
          stallTimeout?: number;
          timeout?: number;
        };
        hls?: { liveSegmentsDelay: number };
      };
    }): void;
    getNetworkingEngine(): {
      destroy(): Promise<void>;
      registerRequestFilter(cb: (type: number, req: Request) => void): void;
      addEventListener(name: 'retry', cb: (event: NetworkRetry) => void): void;
      removeEventListener(name: 'retry', cb: (event: NetworkRetry) => void): void;
    };
    addEventListener(type: string, fn: (event: { detail?: { code?: number } }) => void): void;
    load(uri: string, start: number | null, type: string): Promise<void>;
    isBuffering(): boolean;
    getVariantTracks(): Variant[];
    selectVariantTrack(track: Variant, clearBuffer: boolean): void;
    destroy(): Promise<void>;
  };
  polyfill: { installAll(): void };
  net: { NetworkingEngine: { RequestType: { SEGMENT: number; MANIFEST: number } } };
}
// With no argument the caller can reuse the media element for a fallback.
export type Release = { destroy(mode?: 'deinitialize'): void | Promise<void> };
export type Variants = {
  frameRate?: number;
  bandwidth?: number;
  choices: { key: string; label: string }[];
  selected: string;
  size: string;
};
export function loadEngine(): Engine {
  const polyfills: { default: { install(): void } }[] = [
    require('./polyfills/DocumentPolyfill'),
    require('./polyfills/ElementPolyfill'),
    require('./polyfills/TextDecoderPolyfill'),
    require('./polyfills/W3CMediaPolyfill'),
    require('./polyfills/MiscPolyfill'),
  ];
  for (const polyfill of polyfills) polyfill.default.install();
  const module: Engine & { default?: Engine } = require('./shaka');
  const engine = module.default || module;
  if (typeof engine.Player !== 'function' || typeof engine.polyfill?.installAll !== 'function')
    throw Error('Invalid Vega Shaka build');
  engine.polyfill.installAll();
  return engine;
}
