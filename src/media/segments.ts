import { list, num, str } from '../types';
import type { Item } from '../types';
export type Segment = { start: number; end: number };
export function normalizeSegments(raw: unknown, cid: number, total: number) {
  const ranges: Segment[] = [];
  if (!Number.isFinite(total) || total <= 0) return ranges;
  for (const row of list(raw).slice(0, 300)) {
    if (num(row.cid) !== cid || row.actionType !== 'skip' || !Array.isArray(row.segment)) continue;
    const [start, end] = row.segment;
    if (
      typeof start !== 'number' ||
      typeof end !== 'number' ||
      !Number.isFinite(start) ||
      !Number.isFinite(end) ||
      start < 0 ||
      end <= start ||
      end > total
    )
      continue;
    ranges.push({ start, end });
  }
  ranges.sort((a, b) => a.start - b.start);
  const merged: Segment[] = [];
  for (const range of ranges) {
    const prior = merged.at(-1);
    if (prior && prior.end >= range.start) prior.end = Math.max(prior.end, range.end);
    else merged.push(range);
  }
  return merged;
}
export async function lookupSegments(
  item: Item,
  enabled: boolean,
  signal: AbortSignal,
): Promise<unknown> {
  if (
    !enabled ||
    !item.cid ||
    !/^BV[a-zA-Z0-9]{10}$/.test(str(item.id)) ||
    item.castKey ||
    item.roomId ||
    signal.aborted
  )
    return [];
  const c = new AbortController(),
    abort = () => c.abort();
  signal.addEventListener('abort', abort);
  const timer = setTimeout(abort, 4500);
  try {
    const response = await fetch(
      'https://bsb.prts.cc/api/skipSegments?videoID=' +
        item.id +
        '&cid=' +
        item.cid +
        '&actionType=skip',
      { signal: c.signal, credentials: 'omit', redirect: 'error' },
    );
    if (!response.ok || c.signal.aborted) return [];
    const json: unknown = await response.json();
    return c.signal.aborted ? [] : json;
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', abort);
  }
}
