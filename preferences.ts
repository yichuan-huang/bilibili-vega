import type { Item } from './src/types';
import Store from '@amazon-devices/react-native-async-storage__async-storage';
const pending = new Map<string, Promise<void>>();
export async function readSetting<T>(key: string, fallback: T): Promise<T> {
  const raw = await Store.getItem('bilitv.' + key);
  if (raw === null) return fallback;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(fallback) && !Array.isArray(parsed)) return fallback;
    if (typeof fallback !== typeof parsed || parsed === null) return fallback;
    return parsed as T;
  } catch {
    return fallback;
  }
}
export function saveSetting(key: string, value: unknown) {
  return Store.setItem('bilitv.' + key, JSON.stringify(value));
}
export function updateList<T>(key: string, change: (rows: T[]) => T[]) {
  const next = (pending.get(key) || Promise.resolve())
    .catch(() => {})
    .then(async () => saveSetting(key, change(await readSetting<T[]>(key, []))));
  pending.set(key, next);
  const clear = () => {
    if (pending.get(key) === next) pending.delete(key);
  };
  next.then(clear, clear);
  return next;
}
export function videoKey(v: Item) {
  return [v.epid || v.id || v.aid, v.cid || 0].join(':');
}
export async function latestPosition(item: Item, scope: string) {
  const key = 'recent.' + scope;
  await pending.get(key)?.catch(() => {});
  const recent = await readSetting<Item[]>(key, []);
  return recent.find((r) => videoKey(r) === videoKey(item))?.startAt || 0;
}
export function saveProgress(
  item: Item,
  at: number,
  duration: number,
  finished = false,
  scope = 'guest',
) {
  if ((!item?.id && !item?.epid) || item.roomId || item.castKey || !Number.isFinite(at) || at < 2)
    return Promise.resolve();
  const { id, cid, aid, epid, title, image, mid, author } = item;
  const entry = {
    id,
    cid,
    aid,
    epid,
    title,
    image,
    mid,
    author,
    startAt: finished ? 0 : Math.floor(at),
    finished,
    updated: Date.now(),
  };
  return updateList<Item>('recent.' + scope, (rows) =>
    [entry, ...rows.filter((v) => videoKey(v) !== videoKey(item))].slice(0, 60),
  );
}
