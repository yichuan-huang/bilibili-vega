// Keep the playing stream independent of the user's preferred quality.
import type { Variant, Item, Format, Page, Fields, Track } from '../types';
import { list, str } from '../types';

export function qualityId(value: unknown) {
  if (typeof value === 'string' && /^\d+$/.test(value)) value = Number(value);
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0 ? value : 0;
}

// The web API can describe premium tiers even when it only sends SD tracks.
// Keep the original positions until the parallel description array is read.
export function webQualities(media: Fields) {
  const labels = new Map<number, string>();
  for (const f of list(media.support_formats)) {
    const q = qualityId(f.quality);
    if (!q || labels.get(q)) continue;
    labels.set(
      q,
      str(f.new_description).trim() || str(f.description).trim() || str(f.display_desc).trim(),
    );
  }
  const descriptions = Array.isArray(media.accept_description) ? media.accept_description : [];
  const declared = new Map<number, string>();
  if (Array.isArray(media.accept_quality)) {
    media.accept_quality.forEach((value, index) => {
      const q = qualityId(value);
      if (q && !declared.has(q)) declared.set(q, labels.get(q) || str(descriptions[index]).trim());
    });
  }
  const accept = Array.from(declared.keys());
  const support = Array.from(accept.length ? declared : labels, ([quality, new_description]) => ({
    quality,
    new_description,
  }));
  return { accept, support };
}

export function vodChoices(ids: number[], support: Format[] = [], tracks: Track[] = []) {
  return [...new Set(ids.map(qualityId).filter(Boolean))].map((q) => {
    const track = tracks.find((v) => v.id === q);
    return {
      q,
      label:
        namedQuality(q, support) || displaySize(pixels(track?.width, track?.height)) || String(q),
    };
  });
}
function pixels(width?: number, height?: number) {
  return width &&
    height &&
    Number.isInteger(width) &&
    width > 0 &&
    Number.isInteger(height) &&
    height > 0
    ? width + ' × ' + height
    : '';
}
function displaySize(size: string) {
  const standard: Record<string, string> = {
    '426 × 240': '240P',
    '640 × 360': '360P',
    '854 × 480': '480P',
    '1280 × 720': '720P',
    '1920 × 1080': '1080P',
    '2560 × 1440': '1440P',
    '3840 × 2160': '4K',
  };
  return standard[size] ? standard[size] + ' · ' + size : size;
}
function variantChoices<T extends Variant>(tracks: T[]) {
  const active = tracks.find((t) => t.active),
    choices = new Map<string, T>();
  for (const track of tracks) {
    const size = pixels(track.width, track.height);
    if (
      !size ||
      (active &&
        (track.language !== active.language ||
          track.audioRoles?.join() !== active.audioRoles?.join()))
    )
      continue;
    const rate = Number(track.frameRate) || 0;
    const key = size + (rate ? ' · ' + Math.round(rate * 100) / 100 + ' fps' : '');
    const prev = choices.get(key);
    if (!prev || track.active || (!prev.active && (track.bandwidth || 0) > (prev.bandwidth || 0)))
      choices.set(key, track);
  }
  return [...choices]
    .map(([label, track]) => ({ key: label, label, track }))
    .sort(
      (a, b) =>
        b.track.height - a.track.height ||
        b.track.width - a.track.width ||
        (b.track.frameRate || 0) - (a.track.frameRate || 0),
    );
}
function namedQuality(q: number | undefined, support: Format[] = []) {
  return support.find((f) => f.quality === q)?.new_description || '';
}
function biliMedia(url?: string) {
  const match =
    /^https?:\/\/(?:[a-z0-9-]+\.)*(?:bilivideo\.(?:com|cn)|szbdyd\.com|bilibili\.com)(?::\d+)?(\/[^?#]*)/i.exec(
      url || '',
    );
  if (!match) return null;
  return { cid: match[1].match(/\/upgcxcode\/\d+\/\d+\/(\d+)\//i)?.[1] || '' };
}
function canFindCastQuality(item: Item, variants: { choices: unknown[] } | null) {
  return Boolean(item.castKey && item.directUrl && !((variants?.choices.length || 0) > 1));
}
function normalizedTitle(value: unknown) {
  return String(value || '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/\s+/g, '');
}
function matchingPage(
  pages: Page[],
  videoTitle: string,
  itemTitle: string,
  seconds: number,
  cid?: string,
) {
  if (cid) return pages.find((p) => String(p.cid) === cid);
  const target = normalizedTitle(itemTitle);
  if (!target || itemTitle === '手机投屏' || !(seconds > 2)) return;
  const matches = pages.filter(
    (p) =>
      (normalizedTitle(videoTitle) === target || normalizedTitle(p.part) === target) &&
      Math.abs(p.duration - seconds) <= 2,
  );
  return matches.length === 1 ? matches[0] : undefined;
}
function durationSeconds(clock: unknown) {
  const fields = String(clock || '').split(':');
  return fields.every((f) => /^\d+$/.test(f)) ? fields.reduce((n, f) => n * 60 + Number(f), 0) : 0;
}
export {
  pixels,
  displaySize,
  variantChoices,
  namedQuality,
  biliMedia,
  durationSeconds,
  matchingPage,
  normalizedTitle,
  canFindCastQuality,
};
