import type { VideoPlayer } from '@amazon-devices/react-native-w3cmedia';

// Some senders emit several absolute positions while the user drags a slider.
// Coalesce those positions before calling Vega. The demuxer's range cancellation
// happens later, after the native player has already started a seek.
const SENDER_DELAY_MS = 350;
const RETRY_MS = 100;
const MAX_RETRIES = 80;

export class ProgressiveSeek {
  private timer?: ReturnType<typeof setTimeout>;
  private closed = false;
  private waiting?: number;

  constructor(
    private readonly media: Pick<VideoPlayer, 'currentTime' | 'seeking'>,
    private readonly failed: () => void,
    private readonly replace?: (position: number) => boolean,
  ) {}

  get target() {
    return this.waiting;
  }

  request(position: number, sender: boolean) {
    if (this.closed || !Number.isFinite(position)) return;
    clearTimeout(this.timer);
    this.waiting = position;
    if (sender) this.timer = setTimeout(() => this.apply(MAX_RETRIES), SENDER_DELAY_MS);
    else this.apply(MAX_RETRIES);
  }

  private apply(remaining: number) {
    if (this.closed || this.waiting === undefined) return;
    try {
      if (!this.media.seeking) {
        const position = this.waiting;
        this.waiting = undefined;
        if (this.replace?.(position)) this.close();
        else this.media.currentTime = position;
        return;
      }
      if (remaining > 0) {
        this.timer = setTimeout(() => this.apply(remaining - 1), RETRY_MS);
        return;
      }
    } catch {
      // A source can disappear before the media service accepts the request.
    }
    this.close();
    this.failed();
  }

  close() {
    clearTimeout(this.timer);
    this.closed = true;
    this.waiting = undefined;
  }
}
