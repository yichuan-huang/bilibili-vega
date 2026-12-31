export type Fields = Record<string, unknown>;
export function record(value: unknown): Fields {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? Object.fromEntries(Object.entries(value))
    : {};
}
export function list(value: unknown): Fields[] {
  return Array.isArray(value) ? value.map(record) : [];
}
export function str(value: unknown): string {
  return typeof value === 'string' ? value : '';
}
export function num(value: unknown): number {
  if (typeof value !== 'number' && typeof value !== 'string') return 0;
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}
export function errorText(error: unknown): string {
  return error instanceof Error ? error.message : 'Operation failed';
}
export type ViewKey = {
  kind: string;
  title: string;
  id?: number | string;
  term?: string;
  mid?: number;
  order?: string;
  category?: string;
};
export type Item = {
  title: string;
  id?: string;
  aid?: number;
  cid?: number;
  mid?: number;
  page?: number;
  epid?: number;
  seasonId?: number;
  roomId?: number;
  image?: string;
  author?: string;
  views?: string;
  duration?: string;
  desc?: string;
  startAt?: number;
  finished?: boolean;
  updated?: number;
  target?: ViewKey;
  episodes?: Item[];
  queue?: Item[];
  castKey?: number;
  directUrl?: string;
  format?: string;
  castError?: string;
  feedback?: { id: number; mid: number; track_id: string; goto: string } | null;
};
export interface Comment {
  id?: number | string;
  time: number;
  mode: number;
  text: string;
  color?: string;
  size?: number;
}
export type LiveComment = Comment & { id: number; user: string };
export interface Variant {
  width: number;
  height: number;
  language?: string;
  audioRoles?: string[];
  frameRate?: number;
  bandwidth?: number;
  active?: boolean;
}
export type Format = { quality: number; new_description: string };
export type Page = { cid: number; part: string; duration: number };
export type Account = { mid: number; name: string; vip: boolean };
export interface Track {
  id: number;
  codecs: string;
  frameRate?: number;
  bandwidth: number;
  width: number;
  height: number;
  mimeType: string;
  baseUrl: string;
  backupUrl: string[];
  init: string;
  index: string;
  lang?: string;
}
export type Dash = {
  accept?: number[];
  duration: number;
  video: Track[];
  audio: Track[];
  dolby?: Track[];
  flac?: Track[];
};
export type Live = {
  codec?: string;
  recovering?: boolean;
  resumingBackup?: boolean;
  startupDeadline?: number;
  hasUntriedLine?: boolean;
  line: number;
  lines: number;
  url: string;
  format: string;
  qn: number;
  accept: { qn: number; label: string }[];
};
export type Part = { url?: string; seconds: number; backup?: string[] };
export type Source = {
  dash?: Dash;
  live?: Live;
  manifest?: { url: string; format: string };
  parts?: Part[];
  quality?: number;
  support?: Format[];
};
export type Status = { code: number; data: unknown; result?: unknown; message: string };
export type Params = Record<string, string | number | boolean | undefined>;
export type Cursor = { max?: number; view_at?: number; business?: string } | string | null;
export type ViewState = ViewKey & {
  focusKey?: string;
  scrollY?: number;
  page: number;
  focus: number;
  cursors: Cursor[];
  parent?: ViewState | null;
};
export type Results = { rows: Item[]; more: boolean; next?: Cursor };
