import { extras } from './src/profile';
import type { Item, ViewState, ViewKey, Results } from './src/types';
import { errorText } from './src/types';
export type LibraryProps = {
  s: number;
  view: ViewState;
  setView: React.Dispatch<React.SetStateAction<ViewState>>;
  scope: string;
  play: (v: Item) => void;
  open: (route: string) => void;
  cache: React.RefObject<{ key: string; result: Results } | null>;
  cols: number;
  openMenu: (v: Item) => void;
};
import React, { useEffect, useRef, useState } from 'react';
import FastImage from '@amazon-devices/react-native-fast-image';
import { Text, useMessage, statusMessage, Display } from './presentation';
import {
  View,
  Pressable,
  ScrollView,
  BackHandler,
  TextInput,
  useWindowDimensions,
} from 'react-native';
import { account } from './api';
import { channels, listVideos, searchWords } from './libraryApi';
import { readSetting, saveSetting, updateList } from './preferences';
import { C, Button } from './controls';
export const homeView = () => ({
  kind: 'popular',
  title: '热门',
  page: 1,
  focus: 0,
  cursors: [null],
});
function Poster({
  item,
  scale: s,
  width,
  height,
  preferred,
  loadCover,
  open,
  focus,
  menu,
}: {
  item: Item;
  scale: number;
  width: number;
  height: number;
  preferred: boolean;
  loadCover: boolean;
  open: () => void;
  focus: () => void;
  menu: () => void;
}) {
  const press = useRef<'tap' | 'held' | 'handled'>('tap');
  function release() {
    if (press.current !== 'held') return;
    // Keep focus on the card while OK is held. Vega sends key-up to the current focus.
    press.current = 'handled';
    menu();
  }
  const [active, set] = useState(false),
    img = (item.image || '').replace(/^\/\//, 'https://');
  return (
    <Pressable
      focusable
      hasTVPreferredFocus={preferred}
      onFocus={() => {
        set(true);
        focus();
      }}
      onBlur={() => {
        press.current = 'handled';
        set(false);
      }}
      onPressIn={() => {
        press.current = 'tap';
      }}
      onPressOut={release}
      onPress={() => {
        if (press.current === 'tap') open();
        else release();
      }}
      onLongPress={() => {
        if (press.current === 'tap') press.current = 'held';
      }}
      style={{
        width,
        borderWidth: 3 * s,
        borderColor: active ? C.pink : 'transparent',
        borderRadius: 12 * s,
        overflow: 'hidden',
        backgroundColor: active ? '#402f3f' : C.panel,
      }}
    >
      <View
        style={{
          height,
          backgroundColor: '#2b3443',
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        {img ? (
          loadCover && (
            <FastImage
              source={{
                uri: img.includes('/bfs/') ? img + '@480w_267h_1c.jpg' : img,
                cache: 'web',
              }}
              style={{ width: '100%', height: '100%' }}
              resizeMode="cover"
            />
          )
        ) : (
          <Text style={{ fontSize: 32 * s, color: C.muted }}>{item.target ? '▤' : '▶'}</Text>
        )}
        {Boolean(item.duration || item.roomId) && (
          <Text
            style={{
              position: 'absolute',
              bottom: 6 * s,
              right: 9 * s,
              color: 'white',
              backgroundColor: '#23242c',
              fontSize: 18 * s,
              paddingHorizontal: 6 * s,
            }}
          >
            {item.roomId ? '直播' : item.duration}
          </Text>
        )}
      </View>
      <View style={{ paddingHorizontal: 12 * s, paddingVertical: 7 * s }}>
        <Text
          literal={item.target?.kind !== 'region' && item.target?.kind !== 'subscribed'}
          numberOfLines={1}
          style={{ color: C.text, fontSize: 24 * s, fontWeight: '600' }}
        >
          {item.title}
        </Text>
        <Text
          literal={Boolean(item.author) || ['folder', 'season'].includes(item.target?.kind || '')}
          numberOfLines={1}
          style={{ color: C.muted, fontSize: 18 * s, marginTop: 2 * s }}
        >
          {item.author || item.target?.title || ' '}
        </Text>
      </View>
    </Pressable>
  );
}
export function Search({
  s,
  close,
  open,
  scope,
  initialCategory = 'video',
}: {
  initialCategory?: string;
  s: number;
  close: () => void;
  open: (query: string, category?: string) => void;
  scope: string;
}) {
  const t = useMessage();
  const { prefs } = React.useContext(Display);
  const [category, setCategory] = useState(initialCategory);
  const [word, setWord] = useState(''),
    [suggest, setSuggest] = useState<string[]>([]),
    [history, setHistory] = useState<string[]>([]),
    [err, setErr] = useState('');
  useEffect(() => {
    readSetting<string[]>('search.' + scope, [])
      .then(setHistory)
      .catch((e) => setErr(e.message));
  }, [scope]);
  useEffect(() => {
    let alive = true;
    const c = new AbortController();
    const t = setTimeout(
      () =>
        searchWords(word.trim(), c.signal)
          .then((rows) => {
            if (alive) setSuggest(rows);
          })
          .catch(() => {
            if (alive) setSuggest([]);
          }),
      250,
    );
    return () => {
      alive = false;
      clearTimeout(t);
      c.abort();
    };
  }, [word]);
  async function search(value: string) {
    value = value.trim();
    if (!value) return;
    try {
      await updateList<string>('search.' + scope, (rows) =>
        [value, ...rows.filter((w) => w !== value)].slice(0, 12),
      );
      open(value, category);
    } catch (e) {
      setErr(errorText(e));
    }
  }
  return (
    <View style={{ flex: 1, backgroundColor: C.bg, padding: 70 * s, gap: 25 * s }}>
      <Text style={{ color: C.text, fontSize: 46 * s, fontWeight: '700' }}>搜索</Text>
      <TextInput
        autoFocus={false}
        hasTVPreferredFocus
        value={word}
        onChangeText={setWord}
        onSubmitEditing={() => search(word)}
        placeholder={t(category === 'live' ? 'liveInput' : '视频、BV 号或番剧链接')}
        placeholderTextColor={C.muted}
        style={{ color: C.text, fontSize: 30 * s, backgroundColor: C.panel, padding: 18 * s }}
      />
      <View style={{ flexDirection: 'row' }}>
        {['video', 'live', 'creator', 'series'].map((key) => (
          <Button key={key} scale={s} onPress={() => setCategory(key)}>
            {(category === key ? '✓ ' : '') + t(key)}
          </Button>
        ))}
        <Button scale={s} onPress={() => search(word)}>
          搜索
        </Button>
        <Button scale={s} onPress={close}>
          返回
        </Button>
      </View>
      {(
        [
          [word ? '搜索联想' : '热搜', suggest],
          ['搜索历史', history],
        ] satisfies [string, string[]][]
      ).map(
        ([name, words]) =>
          words.length > 0 && (
            <View key={name}>
              <Text style={{ fontSize: 22 * s, color: C.muted, marginBottom: 10 * s }}>{name}</Text>
              <View style={{ flexDirection: 'row', gap: 8 * s, flexWrap: 'wrap' }}>
                {words.slice(0, 8).map((w) => (
                  <Button literal key={w} scale={s} onPress={() => search(w)}>
                    {w}
                  </Button>
                ))}
              </View>
            </View>
          ),
      )}
      {!!err && <Text style={{ color: C.pink }}>{statusMessage(err, prefs.lang)}</Text>}
    </View>
  );
}
export default function Library({
  s,
  view,
  setView,
  scope,
  play,
  open,
  cache,
  cols,
  openMenu,
}: LibraryProps) {
  const t = useMessage();
  const { prefs } = React.useContext(Display);
  const { width, height } = useWindowDimensions();
  const displayed = useRef<string | null>(null);
  const gridWidth = width - 100 * s,
    gap = 16 * s,
    count = cols * 2;
  // Keep both rows clear of the bottom edge. On Vega, focusing a card
  // near that edge can delay each vertical move by a scroll animation.
  // Scale the text separately from the padding, borders and row gap.
  const header = (74 + 94 * prefs.ui) * s;
  const extraControls = ['live', 'region', 'up'].includes(view.kind) ? (20 + 32 * prefs.ui) * s : 0;
  const caption = (22 + 62 * prefs.ui) * s;
  const rowHeight = (height - header - extraControls - gap - 52 * s) / 2;
  const coverHeight = Math.min(rowHeight - caption, (gridWidth / cols) * 0.55);
  const key = JSON.stringify([
    view.kind,
    view.term,
    view.id,
    view.page,
    cols,
    scope,
    view.order,
    view.category,
    view.mid,
  ]);
  // Mount the preferred card with the header. Waiting for an effect gives
  // the TV a separate layout pass with only the header available for focus.
  const [side, setSide] = useState(false),
    [result, setResult] = useState<Results>(() => {
      const hit = cache.current;
      return hit?.key === key ? hit.result : { rows: [], more: false };
    }),
    [state, setState] = useState(() => (cache.current?.key === key ? 'ok' : 'loading')),
    [refresh, bump] = useState(0);
  const scroll = useRef<ScrollView>(null);
  const identity = (v: Item) =>
    [v.id, v.cid, v.roomId, v.epid, v.seasonId, v.target?.kind, v.target?.id, v.title].join(':');
  const found = view.focusKey ? result.rows.findIndex((v) => identity(v) === view.focusKey) : -1;
  const preferred = found >= 0 ? found : Math.min(view.focus || 0, result.rows.length - 1);
  // Some feeds return more rows than requested. Keep all focus targets mounted
  // but only fetch covers through the viewport and one row beyond focus.
  const rowStride = Math.max(1, coverHeight + caption + gap);
  const rowsAt = (y: number) => Math.ceil((Math.max(0, y) + 2 * (rowHeight + gap)) / rowStride);
  const [revealedRows, setRevealedRows] = useState(() => rowsAt(view.scrollY || 0));
  const throughFocus = (i: number) => Math.floor(i / cols) + 2;
  const coverRows = Math.max(revealedRows, rowsAt(0), throughFocus(preferred));
  function reveal(rows: number) {
    if (rows > coverRows && coverRows * cols < result.rows.length)
      setRevealedRows((previous) => Math.max(previous, rows));
  }
  useEffect(() => {
    const hit = cache.current;
    const listKey = JSON.stringify([view.kind, view.term, view.id, cols, scope]);
    if (hit?.key === key && !refresh) {
      displayed.current = listKey;
      setRevealedRows(rowsAt(view.scrollY || 0));
      setResult(hit.result);
      setState('ok');
      return;
    }
    let live = true;
    const c = new AbortController();
    setState(displayed.current === listKey ? 'paging' : 'loading');
    listVideos(view, view.page, count, view.cursors?.[view.page - 1], c.signal, scope)
      .then((r) => {
        if (!live) return;
        displayed.current = listKey;
        setRevealedRows(rowsAt(view.scrollY || 0));
        setResult(r);
        cache.current = { key, result: r };
        setState('ok');
      })
      .catch((e) => {
        if (live) setState(e.message);
      });
    return () => {
      live = false;
      c.abort();
    };
  }, [key, refresh]);
  useEffect(() => {
    const b = BackHandler.addEventListener('hardwareBackPress', () => {
      if (side) {
        setSide(false);
        return true;
      }
      if (view.parent) {
        setView(view.parent);
        return true;
      }
      if (view.page > 1) {
        move(-1);
        return true;
      }
      setSide(true);
      return true;
    });
    return () => b.remove();
  }, [view, side, result]);
  function select(next: ViewKey, parent: ViewState | null) {
    setSide(false);
    setView({ ...next, page: 1, cursors: [null], focus: 0, parent });
  }
  function move(delta: number) {
    const cursors = (view.cursors || [null]).slice();
    if (delta > 0) cursors[view.page] = result.next || null;
    setView({
      ...view,
      page: view.page + delta,
      cursors,
      focus: 0,
      focusKey: undefined,
      scrollY: 0,
    });
  }
  function choose(v: Item, i: number) {
    const current = { ...view, focus: i, focusKey: identity(v) };
    setView(current);
    if (v.target) select(v.target, current);
    else play(v);
  }
  const name = account()?.name;
  const nav = (label: string, fn: () => void, i?: number, literal = false) => (
    <Button literal={literal} key={label} preferred={i === 0} scale={s * 0.85} onPress={fn}>
      {label}
    </Button>
  );
  return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingHorizontal: 50 * s, paddingTop: 26 * s }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={{ color: C.pink, fontSize: 37 * s, fontWeight: '900' }}>BiliTV</Text>
        <View style={{ flexDirection: 'row' }}>
          {(
            [
              ['栏目', () => setSide(!side)],
              ['搜索', () => open('search')],
              ['live', () => select({ kind: 'live', title: 'live' }, view)],
              ...(extras ? ([['投屏', () => open('cast')]] as [string, () => void][]) : []),
              [name || '我的', () => open('login'), Boolean(name)],
              ['设置', () => open('settings')],
            ] satisfies [string, () => void, boolean?][]
          ).map(([t, f, literal]) => nav(t, f, undefined, literal))}
        </View>
      </View>
      {!side && view.kind === 'live' && (
        <View style={{ flexDirection: 'row' }}>
          {nav('liveAreas', () => select({ kind: 'liveAreas', title: 'liveAreas' }, view))}
          {nav('liveFollowing', () =>
            select({ kind: 'liveFollowing', title: 'liveFollowing' }, view),
          )}
          {nav('liveSearch', () => open('liveSearch'))}
        </View>
      )}
      {!side && ['region', 'up'].includes(view.kind) && (
        <View style={{ flexDirection: 'row' }}>
          {['newest', 'popular'].map((order) =>
            nav(order, () =>
              setView({
                ...view,
                order,
                focus: 0,
                focusKey: undefined,
                scrollY: 0,
                page: 1,
                cursors: [null],
              }),
            ),
          )}
        </View>
      )}
      {side ? (
        <ScrollView style={{ marginTop: 28 * s }}>
          <Text style={{ color: C.muted, fontSize: 24 * s }}>浏览栏目</Text>
          <View style={{ marginTop: 18 * s, flexDirection: 'row', flexWrap: 'wrap', gap: 15 * s }}>
            {channels.map(([kind, title], i) => nav(title, () => select({ kind, title }, null), i))}
            {nav('返回视频列表', () => setSide(false))}
            {nav('退出应用', () => BackHandler.exitApp())}
          </View>
        </ScrollView>
      ) : (
        <>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginVertical: 14 * s,
            }}
          >
            <Text
              literal={['search', 'folder', 'season', 'up'].includes(view.kind)}
              numberOfLines={1}
              style={{ flex: 1, color: C.text, fontSize: 42 * s, fontWeight: '700' }}
            >
              {view.title}
            </Text>
            <Text style={{ fontSize: 21 * s, color: C.muted, marginRight: 14 * s }}>
              {t('第 {n} 页').replace('{n}', String(view.page))}
            </Text>
            {view.page > 1 && nav('上一页', () => move(-1))}
            {result.more && state === 'ok' && nav('下一页', () => move(1))}
          </View>
          {!['ok', 'paging'].includes(state) || !result.rows.length ? (
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 18 * s }}>
              <Text style={{ fontSize: 29 * s, color: C.muted }}>
                {state === 'loading'
                  ? '正在载入…'
                  : state === 'ok'
                    ? ['search', 'liveSearch'].includes(view.kind)
                      ? t('noMatches')
                      : '这里还没有内容'
                    : statusMessage(state, prefs.lang)}
              </Text>
              {state !== 'loading' && nav('重新载入', () => bump((n) => n + 1), 0)}
              {state !== 'loading' &&
                view.kind === 'liveArea' &&
                nav('searchArea', () =>
                  select({ kind: 'liveSearch', term: view.title, title: view.title }, view),
                )}
              {state !== 'loading' &&
                ['liveArea', 'liveAreas', 'liveSearch'].includes(view.kind) &&
                nav('liveBrowse', () =>
                  select({ kind: 'live', title: 'live' }, view.parent || null),
                )}
              {state !== 'loading' &&
                ['search', 'liveSearch', 'liveArea'].includes(view.kind) &&
                nav('search', () => open(view.kind === 'search' ? 'search' : 'liveSearch'))}
              {state !== 'loading' && nav('换个栏目', () => setSide(true))}
            </View>
          ) : (
            <ScrollView
              ref={scroll}
              onContentSizeChange={() =>
                scroll.current?.scrollTo({ y: view.scrollY || 0, animated: false })
              }
              onScroll={(e) => {
                view.scrollY = e.nativeEvent.contentOffset.y;
                reveal(rowsAt(view.scrollY));
              }}
              scrollEventThrottle={100}
            >
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap }}>
                {result.rows.map((v, i) => (
                  <Poster
                    key={[v.id || v.aid || v.roomId || v.target?.id || v.title, i].join('-')}
                    item={v}
                    scale={s}
                    width={(gridWidth - gap * (cols - 1)) / cols}
                    height={coverHeight}
                    preferred={i === preferred}
                    loadCover={i < coverRows * cols}
                    focus={() => reveal(throughFocus(i))}
                    open={() => {
                      if (state !== 'paging') choose(v, i);
                    }}
                    menu={() => {
                      if (state === 'paging') return;
                      if (v.target) {
                        choose(v, i);
                        return;
                      }
                      setView({ ...view, focus: i, focusKey: identity(v) });
                      openMenu(v);
                    }}
                  />
                ))}
              </View>
            </ScrollView>
          )}
        </>
      )}
    </View>
  );
}
