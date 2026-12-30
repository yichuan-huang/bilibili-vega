import { MediaSource, VideoPlayer } from '@amazon-devices/react-native-w3cmedia';
import type {
  MediaProvider,
  SourceBuffer,
  SourceBufferList,
} from '@amazon-devices/react-native-w3cmedia';
import type { Release } from './engine';

// The SDK resolves blob URLs through this setter but has no srcObject getter.
export class PlaybackVideo extends VideoPlayer {
  private source?: MediaSource;

  override set srcObject(provider: MediaProvider) {
    super.srcObject = provider;
    this.source = provider instanceof MediaSource ? provider : undefined;
  }

  abortUpdates() {
    if (!this.source) return true;
    try {
      // The SDK implements indexed access with a Proxy. The declaration only
      // exposes length and the two list events.
      const buffers = this.source.sourceBuffers as SourceBufferList & ArrayLike<SourceBuffer>;
      for (let i = 0; i < buffers.length; i++) {
        const buffer = buffers[i];
        if (!buffer?.updating) continue;
        buffer.abort();
        if (buffer.updating) return false;
      }
      return true;
    } catch {
      // Some range removals cannot be aborted. Keep their event route open.
      return false;
    }
  }
}

// Vega may suspend JavaScript as soon as the background event returns.
// Keep the native owner reachable even while React is replacing the player.
let owner: MediaLifetime | undefined;
let releasing = Promise.resolve();
let generation = 0;

export function pendingMediaRelease() {
  return releasing;
}

export function releaseForBackground() {
  generation++;
  owner?.suspend();
}

async function cleanup(
  stage: 'adapter' | 'native',
  run: () => Promise<unknown> | void,
  ms: number,
) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const expired = Symbol();
  try {
    await Promise.race([
      run(),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(expired), ms);
      }),
    ]);
  } catch (error) {
    console.warn('Media cleanup incomplete', stage, error === expired ? 'timeout' : 'error');
  } finally {
    clearTimeout(timer);
  }
}

export class MediaLifetime {
  adapter: Release | null = null;
  private started = false;
  private initialized = false;
  private closed = false;
  private suspending = false;
  private fallback?: Promise<void>;

  constructor(
    private readonly media: PlaybackVideo,
    private readonly onSuspend: () => void,
  ) {}

  async initialize() {
    const before = generation;
    await releasing;
    if (this.closed || generation !== before) return false;
    this.started = true;
    owner = this;
    await this.media.initialize();
    this.initialized = true;
    return !this.closed && owner === this;
  }

  suspend() {
    if (owner !== this || this.suspending) return;
    this.suspending = true;
    try {
      if (!this.closed) this.onSuspend();
    } catch {
      console.warn('Media surface detach incomplete');
    }
    // An in-flight append can block native teardown. Cancel writes while
    // the source is still attached so Home can release it in this callback.
    if (this.initialized && !this.media.abortUpdates()) {
      this.release();
      return;
    }
    owner = undefined;
    try {
      if (this.initialized) {
        if (!this.closed) this.media.pause();
        // load() with no URL detaches the SDK MediaSource and its source buffers.
        this.media.removeAttribute('src');
        this.media.load();
      }
    } catch {
      // The surface or an adapter may already have started its own teardown.
      console.warn('Media detach incomplete');
    }
    try {
      // The SDK also cancels initialization if the media element is still pending.
      const status = this.media.deinitializeSync(1000);
      if (status !== 'success') console.warn('Native background release incomplete', status);
    } catch {
      // Start the fallback within this callback if the synchronous entry point failed.
      console.warn('Native background release unavailable');
      this.fallback = cleanup('native', () => this.media.deinitialize(), 5000);
    }
  }

  release() {
    if (this.closed) return;
    this.closed = true;
    if (!this.started) return;
    if (this.initialized && owner === this) {
      try {
        this.media.pause();
      } catch {
        console.warn('Could not pause media before release');
      }
    }
    releasing = this.finish(this.adapter);
  }

  private async finish(adapter: Release | null) {
    try {
      if (adapter) {
        await cleanup(
          'adapter',
          () => adapter.destroy('deinitialize'),
          this.suspending ? 750 : 4000,
        );
      }
      // Home can take ownership while an adapter is closing. Never destroy twice.
      if (owner === this) {
        owner = undefined;
        await cleanup('native', () => this.media.deinitialize(), 5000);
      } else if (this.fallback) await this.fallback;
    } finally {
      if (global.gmedia === this.media) global.gmedia = null;
    }
  }
}
