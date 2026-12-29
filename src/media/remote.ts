export class SpeedHold {
  private previous: number | undefined;
  private media: { playbackRate: number } | undefined;
  private suppress = false;
  start(media: { playbackRate: number }) {
    if (this.media) return;
    this.suppress = true;
    this.previous = media.playbackRate;
    this.media = media;
    media.playbackRate = 2;
  }
  stop() {
    if (this.media && this.previous !== undefined) this.media.playbackRate = this.previous;
    this.media = undefined;
    this.previous = undefined;
  }
  pressIn() {
    this.suppress = false;
  }
  tap() {
    const allow = !this.suppress;
    this.suppress = false;
    return allow;
  }
}
export function jump(time: number, delta: number, total: number) {
  return Math.max(0, Math.min(Math.max(0, total - 1), time + delta));
}
