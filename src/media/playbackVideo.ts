import { MediaSource, VideoPlayer } from '@amazon-devices/react-native-w3cmedia';
import type {
  MediaProvider,
  SourceBuffer,
  SourceBufferList,
} from '@amazon-devices/react-native-w3cmedia';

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
