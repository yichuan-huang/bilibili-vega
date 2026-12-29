import type { VideoPlayer } from '@amazon-devices/react-native-w3cmedia';
import type { Release } from './engine';

// Vega may suspend JavaScript as soon as the background event returns.
// Keep the native owner reachable even while React is replacing the player.
let owner: MediaLifetime | undefined;
let releasing = Promise.resolve();
let generation = 0;

export function releaseForBackground() {
  generation++;
  owner?.suspend();
}

async function deadline(promise: Promise<unknown> | void, ms: number) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      promise,
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(Error('Release timeout')), ms);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

export class MediaLifetime {
  private started = false;
  private initialized = false;
  private closed = false;

  constructor(
    private readonly media: VideoPlayer,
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
    if (owner !== this) return;
    owner = undefined;
    try {
      if (!this.closed) this.onSuspend();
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
      this.media.deinitialize().catch(() => console.warn('Native background release failed'));
    }
  }

  release(adapter: Release | null) {
    if (this.closed) return;
    this.closed = true;
    if (!this.started) return;
    if (this.initialized && owner === this) this.media.pause();
    releasing = this.finish(adapter).catch(() => console.warn('Media cleanup incomplete'));
  }

  private async finish(adapter: Release | null) {
    try {
      if (adapter) await deadline(adapter.destroy(), 4000);
    } finally {
      try {
        // Home can take ownership while an adapter is closing. Never destroy twice.
        if (owner === this) {
          owner = undefined;
          await deadline(this.media.deinitialize(), 5000);
        }
      } finally {
        if (global.gmedia === this.media) global.gmedia = null;
      }
    }
  }
}
