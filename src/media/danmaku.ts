// A lane stays reserved until its comment has crossed the viewport. Scheduling
// by source timestamp also gives a paused or sought video the same lane layout.
import type { Comment, LiveComment } from '../types';
export type Entry = {
  key: number | string;
  text: string;
  color: string;
  time: number;
  mode: number;
  lane: number;
  ems: number;
};
export function createCommentSchedule(
  lanes: number,
  duration: number,
  filter: string,
  merge = false,
) {
  const freeAt = Array(lanes).fill(-Infinity);
  const blocked = filter
    .split(/[,，]/)
    .map((word) => word.trim())
    .filter(Boolean);
  let entries: Entry[] = [];
  let lastLiveId = 0;

  const seen = new Set<number | string>();
  const recent = new Map<string, { entry: Entry; count: number }>();
  function append(message: Comment, time: number, mode: number) {
    if (![1, 2, 3, 4, 5, 6].includes(mode) || blocked.some((word) => message.text.includes(word)))
      return;
    if (message.id !== undefined) {
      if (seen.has(message.id)) return;
      seen.add(message.id);
      if (seen.size > 2048) {
        const first = seen.values().next().value;
        if (first !== undefined) seen.delete(first);
      }
    }
    const keyText = mode + ':' + message.text;
    const group = merge ? recent.get(keyText) : undefined;
    if (group && time - group.entry.time <= Math.min(duration, 3)) {
      group.count++;
      group.entry.text = message.text + ' ×' + group.count;
      group.entry.ems = Array.from(group.entry.text).length + 1;
      return;
    }
    let lane = mode === 4 ? lanes - 1 : 0;
    const step = mode === 4 ? -1 : 1;
    while (lane >= 0 && lane < lanes && freeAt[lane] > time) lane += step;
    if (lane < 0 || lane >= lanes) return;
    freeAt[lane] = time + duration;
    const key = message.id || [time, lane, message.text].join('|');
    entries.push({
      key,
      text: message.text,
      color: message.color || 'white',
      time,
      mode,
      lane,
      // Reserve a full em per code point so even CJK text clears the edge.
      ems: Array.from(message.text).length + 1,
    });
    if (merge) {
      recent.set(keyText, { entry: entries[entries.length - 1], count: 1 });
      if (recent.size > 256) {
        const first = recent.keys().next().value;
        if (first !== undefined) recent.delete(first);
      }
    }
  }

  return {
    addVideo(messages: Comment[]) {
      for (const message of messages) append(message, message.time, message.mode);
    },
    addLive(messages: LiveComment[], now: number) {
      entries = entries.filter((entry) => entry.time + duration > now);
      for (const message of messages) {
        if (message.id <= lastLiveId) continue;
        lastLiveId = message.id;
        const time = message.time / 1000;
        if (time + duration > now) append(message, time, 1);
      }
    },
    nextTime(now: number) {
      let left = 0,
        right = entries.length;
      while (left < right) {
        const middle = (left + right) >>> 1;
        if (entries[middle].time <= now) left = middle + 1;
        else right = middle;
      }
      return entries[left]?.time;
    },
    at(now: number) {
      let lo = 0,
        hi = entries.length;
      while (lo < hi) {
        const mid = (lo + hi) >>> 1;
        if (entries[mid].time + duration <= now) lo = mid + 1;
        else hi = mid;
      }
      const active = [];
      for (let i = lo; i < entries.length && entries[i].time <= now; i++) active.push(entries[i]);
      return active;
    },
  };
}

export function positionComment(
  entry: Entry,
  now: number,
  duration: number,
  width: number,
  height: number,
  size: number,
  area: number,
  lanes: number,
) {
  const inset = Math.min(size / 2, height * 0.03);
  const line = size * 1.3;
  const band = Math.max(0, height * area - line - 2 * inset);
  const spacing = lanes > 1 ? band / (lanes - 1) : 0;
  const top =
    entry.mode === 4
      ? height - inset - line - (lanes - 1 - entry.lane) * spacing
      : inset + entry.lane * spacing;
  const fixed = entry.mode === 4 || entry.mode === 5;
  const extent = entry.ems * size;
  const progress = Math.max(0, Math.min(1, (now - entry.time) / duration));
  let x = width * (1 - progress) - extent * progress;
  if (entry.mode === 6) x = width * progress - extent * (1 - progress);
  return { ...entry, x: fixed ? width / 2 : x, y: top, fixed, extent };
}
