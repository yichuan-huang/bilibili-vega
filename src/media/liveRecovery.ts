import type { Live } from '../types';

// This short-lived hint only ranks candidates from a fresh API response.
export type LiveReturn = {
  savedAt: number;
  setting: number;
  preferred: number;
  actual: number;
  host: string;
  format: 'fmp4' | 'ts';
};

const RETURN_WINDOW_MS = 120000;
const RECENT_PROGRESS_MS = 3000;

// A retry budget belongs to a room and a user choice. Every attempt fetches
// fresh URLs. Only the selected quality is persisted by the player.
export class LiveRecovery {
  preferred = 0;
  target = 0;
  actual = 0;
  hosts: string[] = [];
  recentHost?: string;
  format: 'fmp4' | 'ts' = 'fmp4';
  private lineCount = 2;
  private ladder: number[] = [];
  private failures = 0;
  get recovering() {
    return this.failures > 0;
  }
  private stableAt = 0;
  private position = 0;
  private movedAt = 0;
  private recentWaits: boolean[] = [];
  private restoredAt = 0;
  private cooldown = 45000;
  private fallback?: { qn: number; format: 'fmp4' | 'ts'; host?: string };
  private decodeFailures = new Set<number>();
  private setting = 0;
  private rerouted = false;
  private progressedAt?: number;
  private route() {
    return { qn: this.actual, format: this.format, host: this.hosts.at(-1) };
  }
  reset(q: number, keepRoute = false) {
    this.fallback = keepRoute && this.actual ? this.route() : undefined;
    this.recentHost = undefined;
    this.setting = q;
    this.rerouted = false;
    this.progressedAt = undefined;
    this.restoredAt = 0;
    this.preferred = q;
    this.target = q;
    this.actual = 0;
    this.failures = 0;
    this.hosts = [];
    this.format = 'fmp4';
    this.lineCount = 2;
    this.ladder = [];
    this.cooldown = 45000;
    this.decodeFailures.clear();
  }
  start(q: number, hint: LiveReturn | undefined, now: number) {
    this.reset(q);
    if (!hint || hint.setting !== q || now < hint.savedAt || now - hint.savedAt > RETURN_WINDOW_MS)
      return;
    this.rerouted = true;
    this.format = hint.format;
    if (hint.actual < hint.preferred) {
      this.target = hint.actual;
      this.preferred = hint.preferred;
    }
    return hint.host;
  }
  checkpoint(now: number): LiveReturn | undefined {
    const host = this.hosts.at(-1);
    if (
      !this.rerouted ||
      !host ||
      !this.actual ||
      this.progressedAt === undefined ||
      now < this.progressedAt ||
      now - this.progressedAt > RECENT_PROGRESS_MS
    )
      return;
    return {
      savedAt: now,
      setting: this.setting,
      preferred: this.preferred,
      actual: this.actual,
      host,
      format: this.format,
    };
  }
  received(live: Live, now: number) {
    this.recentHost = undefined;
    const firstResponse = !this.actual && !this.rerouted && !this.recovering;
    this.rerouted ||= this.recovering || live.line > 1;
    this.progressedAt = undefined;
    this.actual = live.qn;
    this.lineCount = live.lines || 2;
    this.format = live.format === 'ts' ? 'ts' : 'fmp4';
    this.ladder = [...new Set(live.accept.map((x) => x.qn).filter((q) => q > 0))].sort(
      (a, b) => b - a,
    );
    this.stableAt = now;
    this.movedAt = now;
    this.recentWaits.length = 0;
    this.position = 0;
    // A saved tier from another room is not an upgrade target here. Keep
    // a real downgrade eligible for recovery, including across a warm return.
    if (!this.preferred) this.preferred = live.qn;
    if (firstResponse && this.ladder.length && !this.ladder.includes(this.preferred)) {
      this.preferred = live.qn;
      this.target = live.qn;
    }
    if (!this.target) this.target = live.qn;
    if (live.qn < this.preferred) this.target = live.qn;
    const host = new URL(live.url).host;
    this.hosts = [...this.hosts.filter((h) => h !== host), host].slice(-8);
  }
  // The preference changed, but this decoder has not moved to a new line.
  reselect(q: number, live: Live, now: number) {
    const { hosts, rerouted, position, movedAt, progressedAt } = this;
    this.reset(q);
    this.hosts = hosts;
    this.received(live, now);
    this.rerouted ||= rerouted;
    this.position = position;
    this.movedAt = movedAt;
    this.progressedAt = progressedAt;
    this.target = live.qn;
  }
  // Only a confirmed response may change the current target or discard line history.
  confirmUpgrade(offered: number | undefined) {
    if (!offered || offered < this.preferred || offered <= this.actual) {
      this.cooldown = Math.min(300000, this.cooldown * 2);
      return false;
    }
    this.fallback = this.route();
    this.target = this.preferred;
    this.hosts = [];
    return true;
  }
  retry(decode = false) {
    this.progressedAt = undefined;
    this.recentHost = undefined;
    if (++this.failures > 7) return null;
    // A media error can be transient even at the lowest available quality.
    // Allow one fresh decoder per tier until playback is stable again.
    if (decode) {
      if (this.decodeFailures.has(this.actual)) return null;
      this.decodeFailures.add(this.actual);
    }
    if (this.fallback) {
      // Refetch a signed URL for the last working route. A decoder error on
      // the new tier says nothing about the old tier's HLS container.
      this.target = this.fallback.qn;
      this.format = this.fallback.format;
      this.recentHost = this.fallback.host;
      this.fallback = undefined;
      this.cooldown = Math.min(300000, this.cooldown * 2);
      this.hosts = [];
    } else if (
      decode ||
      this.hosts.length >= Math.min(2, this.lineCount) ||
      this.failures % 3 === 0
    ) {
      // After exhausting the first lines, try the other HLS container on the
      // next fresh response. The API may offer only one of them.
      this.format = this.format === 'fmp4' ? 'ts' : 'fmp4';
      const lower = this.ladder.find(
        (q) => q < (this.actual || this.target) && !this.decodeFailures.has(q),
      );
      if (lower) {
        this.target = lower;
        this.hosts = [];
      } else if (decode) this.target = this.actual || this.target;
    }
    return Math.min(8000, 500 * 2 ** (this.failures - 1));
  }
  tick(now: number, time: number, paused: boolean, buffered: boolean, buffering = false) {
    if (paused || !Number.isFinite(time)) {
      this.progressedAt = undefined;
      this.stableAt = now;
      this.movedAt = now;
      this.recentWaits.length = 0;
      return 'idle';
    }
    const advance = time - this.position;
    if (Math.abs(advance) >= 0.05) {
      this.position = time;
      this.movedAt = now;
    }
    if (now - this.movedAt >= 10000) return 'stalled';
    // Shaka can report buffering throughout a playing live stream on Vega.
    // A clock jump alone can also occur between freezes. Require both native
    // data and forward progress before ignoring the buffering signal.
    const waiting =
      (buffering && (!buffered || advance < 0.05)) || (!buffered && now - this.movedAt >= 900);
    if (waiting) this.progressedAt = undefined;
    else if (buffered && advance >= 0.05) this.progressedAt = now;
    this.recentWaits.push(waiting);
    if (this.recentWaits.length > 16) this.recentWaits.shift();
    if (this.recentWaits.length === 16 && this.recentWaits.filter(Boolean).length >= 9)
      return 'stalled';
    if (!buffered || waiting || now - this.movedAt > 2000) this.stableAt = now;
    if (now - this.stableAt >= 30000) {
      this.failures = 0;
      this.decodeFailures.clear();
      this.fallback = undefined;
      if (this.actual >= this.preferred) this.cooldown = 45000;
    }
    if (
      this.actual > 0 &&
      this.actual < this.preferred &&
      now - this.stableAt >= this.cooldown &&
      now - this.restoredAt >= this.cooldown
    ) {
      this.restoredAt = now;
      return 'probe';
    }
    return 'idle';
  }
}
