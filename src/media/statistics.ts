export function sourceRate(value: unknown) {
  const match = /^(\d+(?:\.\d+)?)(?:\/(\d+))?$/.exec(String(value));
  if (!match) return undefined;
  const fps = Number(match[1]) / Number(match[2] ?? 1);
  return fps >= 1 && fps <= 240 ? Math.round(fps * 100) / 100 : undefined;
}

type Quality = { totalVideoFrames: number; droppedVideoFrames: number };

// Retain the largest observed counter per decoder. A transient all-zero reading
// is common while replacing the surface and does not establish a new decoder.
export class FrameTally {
  private previous = 0;
  private completed = 0;
  private peak = 0;
  observed?: number;
  nextStream() {
    this.completed += this.peak;
    this.peak = 0;
    this.previous = 0;
  }
  sample(quality?: Quality) {
    if (!quality) return this.observed;
    const { totalVideoFrames: total, droppedVideoFrames: drops } = quality;
    if (
      !Number.isSafeInteger(total) ||
      total <= 0 ||
      !Number.isSafeInteger(drops) ||
      drops < 0 ||
      drops > total
    )
      return this.observed;
    if (total < this.previous) this.nextStream();
    this.previous = total;
    this.peak = Math.max(this.peak, drops);
    this.observed = this.completed + this.peak;
    return this.observed;
  }
}
