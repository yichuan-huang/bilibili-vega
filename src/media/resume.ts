import Store from '@amazon-devices/react-native-async-storage__async-storage';
import { readSetting, saveSetting } from '../../preferences';
import { record, str } from '../types';
import type { Item } from '../types';
import type { LiveReturn } from './liveRecovery';

export type ResumePoint = { item: Item; paused: boolean; live?: LiveReturn };
const LIVE_LIFETIME = 30 * 60 * 1000;
const VIDEO_LIFETIME = 24 * 60 * 60 * 1000;

function numberId(value: unknown) {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0 ? value : undefined;
}

// Rebuild from a whitelist both ways. Never persist a cast URL, stream credentials or a queue.
function compact(value: unknown): Item | null {
  const v = record(value);
  if (v.castKey != null || v.directUrl != null || v.castError != null) return null;
  const title = str(v.title).slice(0, 160);
  const roomId = numberId(v.roomId);
  if (roomId) return { title, roomId };
  const id = /^BV[a-zA-Z0-9]{10}$/.test(str(v.id)) ? str(v.id) : undefined;
  const aid = numberId(v.aid);
  const epid = numberId(v.epid);
  const seasonId = numberId(v.seasonId);
  if (!id && !aid && !epid && !seasonId) return null;
  const at = v.startAt;
  const startAt =
    typeof at === 'number' && Number.isFinite(at) && at >= 0 ? Math.floor(at) : undefined;
  return { title, id, aid, epid, seasonId, cid: numberId(v.cid), page: numberId(v.page), startAt };
}

export function clearSuspended(scope: string) {
  return Store.removeItem('bilitv.suspended.' + scope);
}

export function saveSuspended(scope: string, point: ResumePoint, now = Date.now()) {
  const item = compact(point.item);
  return item
    ? saveSetting('suspended.' + scope, { item, paused: point.paused, savedAt: now })
    : clearSuspended(scope);
}

export async function takeSuspended(scope: string, now = Date.now()): Promise<ResumePoint | null> {
  const data = record(await readSetting('suspended.' + scope, {}));
  if (!Object.keys(data).length) return null;
  await clearSuspended(scope);
  const item = compact(data.item);
  if (!item || typeof data.savedAt !== 'number' || typeof data.paused !== 'boolean') return null;
  const age = now - data.savedAt;
  if (!Number.isFinite(age) || age < 0 || age > (item.roomId ? LIVE_LIFETIME : VIDEO_LIFETIME))
    return null;
  return { item, paused: data.paused };
}
