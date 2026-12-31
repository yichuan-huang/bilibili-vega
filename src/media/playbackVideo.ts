import { MediaSource, VideoPlayer } from '@amazon-devices/react-native-w3cmedia';
import type {
  MediaProvider,
  SourceBuffer,
  SourceBufferList,
} from '@amazon-devices/react-native-w3cmedia';

// The SDK resolves blob URLs through this setter but has no srcObject getter.
export class PlaybackVideo extends VideoPlayer {
  private source?: MediaSource;
  alignLiveStart = false;

  override get currentTime() {
    return super.currentTime;
  }

  override set currentTime(value: number) {
    if (this.alignLiveStart) {
      this.alignLiveStart = false;
      value = this.firstLivePosition(value);
    }
    super.currentTime = value;
  }

  private firstLivePosition(value: number) {
    // The first audio/video overlap can begin just after the HLS timestamp.
    // Avoid a second seek into the same fragment while the first is pending.
    if (!Number.isFinite(value) || value <= 0) return value;
    try {
      if (this.readyState !== 1 || this.seeking || super.currentTime !== 0) return value;
      const ranges = this.buffered;
      if (ranges.length !== 1) return value;
      const first = ranges.start(0);
      const end = ranges.end(0);
      if (first > value && first - value <= 0.05 && Number.isFinite(end) && end - first >= 0.1) {
        return first;
      }
    } catch {
      // The native source can detach while we read its range.
    }
    return value;
  }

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
