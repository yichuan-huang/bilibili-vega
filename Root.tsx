import type { Item, ViewKey, ViewState, Results } from './src/types';
import type { Prefs } from './presentation';
import { errorText } from './src/types';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { clearDecodedImages } from './src/imageCache';
import { Text, Display, defaults, useMessage } from './presentation';
import {
  AppRegistry,
  useKeplerAppStateManager,
  BackHandler,
  I18nManager,
  Linking,
  useTVEventHandler,
  View,
  useWindowDimensions,
} from 'react-native';
import { displayLanguage } from './src/i18n/language';
import { name } from './app.json';
import { account, dropEpisodeDirectory, restoreSession } from './api';
import { Button, C } from './controls';
import Library, { Search, homeView } from './Library';
import Player from './Player';
import Login from './Login';
import ItemMenu from './ItemMenu';
import Settings from './Settings';
import { extras } from './src/profile';
import { readSetting, saveSetting } from './preferences';
import { clearSuspended, saveSuspended, takeSuspended } from './src/media/resume';
import { pendingMediaRelease, releaseForBackground } from './src/media/lifetime';
import type { ResumePoint } from './src/media/resume';
import BiliMemory from './src/NativeBiliMemory';

const useReceiver = extras?.receiver.default ?? (() => null);

function releaseFreePages(afterLive = false) {
  try {
    BiliMemory.releaseFreePages(afterLive);
  } catch {
    console.warn('Memory trim unavailable');
  }
}

function collectReleasedMedia() {
  try {
    const runtime = globalThis as { gc?: () => void };
    if (typeof runtime.gc !== 'function') return false;
    runtime.gc();
    return true;
  } catch {
    console.warn('Media collection unavailable');
    return false;
  }
}

type RetiredMedia = 'live' | 'other';
type PendingCleanup = RetiredMedia | 'liveFiles';

function isViewerLive(media: RetiredMedia) {
  return media === 'live' && extras === null;
}

function finishCleanup(media: RetiredMedia) {
  const afterLive = isViewerLive(media);
  if (collectReleasedMedia() || afterLive) releaseFreePages(afterLive);
}

function finishBackgroundCleanup(pending: PendingCleanup) {
  // A quiet Back already collected the player. Only trim the newly detached grid.
  if (pending === 'liveFiles') releaseFreePages(true);
  else {
    finishCleanup(pending);
    if (!isViewerLive(pending)) return;
  }
  try {
    BiliMemory.releaseIdleMediaFiles();
  } catch {
    console.warn('Media file release unavailable');
  }
}

function App() {
  const t = useMessage();
  const manager = useKeplerAppStateManager();
  const [foreground, setForeground] = useState(() => manager.getCurrentState() !== 'background');
  const [confirmResume, setConfirmResume] = useState(false);
  const [liveReturn, setLiveReturn] = useState<ResumePoint['live']>();
  const snapshot = useRef<(() => ResumePoint | null) | null>(null);
  const hidden = useRef(!foreground);
  const pendingCleanup = useRef<PendingCleanup | null>(null);
  const postponeCleanup = useRef<(() => void) | null>(null);
  useTVEventHandler(useCallback(() => postponeCleanup.current?.(), []));
  useEffect(() => {
    const sub = manager.addEventListener('change', (state) => {
      if (state === 'background' && !hidden.current) {
        hidden.current = true;
        releaseForBackground();
        dropEpisodeDirectory();
        const current = navigation.current;
        if (current.route === 'player' && current.item) {
          const point = snapshot.current
            ? snapshot.current()
            : { item: current.item, paused: true };
          if (current.item.castKey || !point) current.close();
          else {
            // Start the write before unmount. Vega can reclaim the process during teardown.
            saveSuspended(current.scope, point).catch(() =>
              console.warn('Resume checkpoint unavailable'),
            );
            setItem(point.item);
            setLiveReturn(point.live);
            setConfirmResume(!point.item.roomId || point.paused);
          }
        }
        setForeground(false);
        // Return free allocator pages after native media has relinquished its buffers.
        releaseFreePages();
      } else if (state === 'active' && hidden.current) {
        hidden.current = false;
        if (navigation.current.route === 'player')
          clearSuspended(navigation.current.scope).catch(() =>
            console.warn('Resume cleanup unavailable'),
          );
        setForeground(true);
      }
    });
    const warning = manager.addEventListener('memoryWarning', () => {
      cache.current = null;
      dropEpisodeDirectory();
      void clearDecodedImages();
      releaseFreePages();
    });
    return () => {
      warning.remove();
      sub.remove();
    };
  }, [manager]);
  const { width, height } = useWindowDimensions(),
    s = Math.min(width / 1920, height / 1080);
  const [route, setRoute] = useState('library'),
    [view, setView] = useState<ViewState>(homeView),
    [item, setItem] = useState<Item | null>(null);
  const live = route === 'player' && !!item?.roomId;
  useEffect(() => {
    if (!foreground) {
      if (!hidden.current) return;
      const images = clearDecodedImages();
      const pending = pendingCleanup.current;
      if (!pending) return;
      pendingCleanup.current = null;
      // Home during playback or a quick Back must wait for adapter teardown.
      // After a quiet Back only the grid is left to detach.
      const released = pending === 'liveFiles' ? images : pendingMediaRelease();
      let canceled = false;
      void released.then(() => {
        if (!canceled && hidden.current) finishBackgroundCleanup(pending);
      });
      return () => {
        canceled = true;
      };
    }
    if (confirmResume) return;
    if (route === 'player') {
      pendingCleanup.current = live ? 'live' : 'other';
      // Let the grid detach and keep its covers warm for an immediate Back.
      const clear = setTimeout(() => {
        if (!hidden.current && navigation.current.route === 'player') void clearDecodedImages();
      }, 700);
      return () => clearTimeout(clear);
    }
    const media = pendingCleanup.current;
    if (!media || media === 'liveFiles' || route !== 'library') return;
    // Give the decoder time to close and wait for a quiet library. Input or
    // navigation can invalidate the wait even after the timer has fired.
    // Live viewers can switch rooms before a five-second wait elapses.
    const afterLive = isViewerLive(media);
    const quietMs = afterLive ? 2300 : 5000;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let generation = 0;
    const schedule = () => {
      clearTimeout(timer);
      const visit = ++generation;
      timer = setTimeout(() => {
        void pendingMediaRelease().then(() => {
          if (visit !== generation || hidden.current || navigation.current.route !== 'library')
            return;
          postponeCleanup.current = null;
          // Keep the player libraries warm until the app actually leaves the screen.
          pendingCleanup.current = afterLive ? 'liveFiles' : null;
          // Return already free pages first, then any pages freed by collection.
          releaseFreePages();
          finishCleanup(media);
        });
      }, quietMs);
    };
    postponeCleanup.current = schedule;
    schedule();
    return () => {
      generation++;
      clearTimeout(timer);
      postponeCleanup.current = null;
    };
  }, [foreground, confirmResume, route, live]);
  const [ready, setReady] = useState(false),
    [scope, setScope] = useState('guest'),
    [cols, setCols] = useState(3),
    [notice, setNotice] = useState('');
  const cache = useRef<{ key: string; result: Results } | null>(null),
    navigation = useRef({ close, play, route, item, scope });
  const refreshAuth = useCallback(() => {
    cache.current = null;
    dropEpisodeDirectory();
    setScope(String(account()?.mid || 'guest'));
  }, []);
  function close() {
    if (route === 'library') return false;
    setLiveReturn(undefined);
    setItem(null);
    setConfirmResume(false);
    setRoute('library');
    return true;
  }
  function play(v: Item) {
    setLiveReturn(undefined);
    setConfirmResume(false);
    setItem(v);
    setRoute('player');
  }
  function section(v: ViewKey) {
    setLiveReturn(undefined);
    cache.current = null;
    setItem(null);
    setView({ ...v, parent: view, focus: 0, page: 1, cursors: [null] });
    setRoute('library');
  }
  function search(q: string, category = 'video') {
    const live = q.match(/^https?:\/\/live\.bilibili\.com\/(?:blanc\/)?(\d+)(?:[/?#].*)?$/i);
    const roomId = Number(live?.[1] || (category === 'live' && /^\d+$/.test(q) ? q : ''));
    if (Number.isSafeInteger(roomId) && roomId > 0) {
      play({ roomId, title: t('live') });
      return;
    }
    if (category === 'live') {
      section({ kind: 'liveSearch', term: q, title: q });
      return;
    }
    const bv = q.match(
      /^(?:(?:https?:\/\/(?:www\.|m\.)?bilibili\.com\/video\/))?(BV[0-9a-zA-Z]{10})(?:[/?#].*)?$/,
    );
    if (bv) {
      play({ id: bv[1], page: Number(q.match(/[?&]p=(\d+)/)?.[1]) || 1, title: bv[1] });
      return;
    }
    const ep = q.match(
      /^(?:https?:\/\/(?:www\.|m\.)?bilibili\.com\/bangumi\/play\/)?(ep|ss)(\d+)(?:[/?#].*)?$/i,
    );
    if (ep) {
      play({ [ep[1].toLowerCase() === 'ss' ? 'seasonId' : 'epid']: Number(ep[2]), title: '番剧' });
      return;
    }
    section({ kind: 'search', term: q, title: q, category });
  }
  navigation.current = { close, play, route, item, scope };
  const receiver = useReceiver(play, () => {
    if (route === 'player' && item?.castKey) close();
  });
  useEffect(() => {
    const back = BackHandler.addEventListener('hardwareBackPress', () =>
      navigation.current.close(),
    );
    let active = true;
    Promise.all([
      readSetting('columns', 3).catch(() => 3),
      restoreSession().catch((error: unknown) => {
        if (active) setNotice(errorText(error));
        return null;
      }),
      Linking.getInitialURL().catch(() => null),
    ])
      .then(async ([n, signedIn, initial]) => {
        if (!active) return;
        setCols([2, 3, 4].includes(n) ? n : 3);
        refreshAuth();
        const owner = String(account()?.mid || 'guest');
        const point = signedIn === null ? null : await takeSuspended(owner).catch(() => null);
        if (
          !active ||
          navigation.current.route !== 'library' ||
          owner !== String(account()?.mid || 'guest')
        )
          return;
        if (deep(initial)) return;
        if (point) {
          setItem(point.item);
          setConfirmResume(!point.item.roomId || point.paused);
          setRoute('player');
        }
      })
      .catch((e) => {
        if (active) setNotice(errorText(e));
      })
      .finally(() => {
        if (active) setReady(true);
      });
    function deep(url: string | null) {
      const id =
        /^pkg:\/\/com\.yichuanhuang\.bilibilivega\.main\/?\?bvid=(BV[0-9a-zA-Z]{10})$/.exec(
          url || '',
        )?.[1];
      if (id) navigation.current.play({ id, title: id });
      return Boolean(id);
    }
    const sub = Linking.addEventListener('url', (e) => deep(e.url));
    return () => {
      active = false;
      back.remove();
      sub.remove();
    };
  }, [refreshAuth]);
  async function columns(n: number) {
    await saveSetting('columns', n);
    setCols(n);
    cache.current = null;
    setView((v) => ({ ...v, page: 1, focus: 0, cursors: [null] }));
  }
  if (!foreground) return null;
  if (route === 'player' && item && confirmResume)
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: C.bg,
          justifyContent: 'center',
          alignItems: 'center',
          gap: 24 * s,
        }}
      >
        <Text literal style={{ color: C.text, fontSize: 36 * s }}>
          {item.title}
        </Text>
        <View style={{ flexDirection: 'row' }}>
          <Button preferred scale={s} onPress={() => setConfirmResume(false)}>
            resume
          </Button>
          <Button scale={s} onPress={close}>
            back
          </Button>
        </View>
      </View>
    );
  if (route === 'player' && item)
    return (
      <Player
        key={[
          item.castKey,
          item.id,
          item.aid,
          item.cid,
          item.epid,
          item.seasonId,
          item.roomId,
        ].join('-')}
        item={item}
        snapshot={snapshot}
        liveReturn={liveReturn}
        scope={scope}
        section={section}
        close={close}
        play={play}
        s={s}
      />
    );
  if (route === 'login') return <Login s={s} close={close} onAuth={refreshAuth} />;
  if (route === 'search' || route === 'liveSearch')
    return (
      <Search
        initialCategory={route === 'liveSearch' ? 'live' : 'video'}
        s={s}
        close={close}
        open={search}
        scope={scope}
      />
    );
  if (route === 'menu' && item)
    return <ItemMenu item={item} s={s} close={close} play={play} section={section} />;
  if (route === 'settings')
    return (
      <Settings
        s={s}
        cols={cols}
        columns={columns}
        close={close}
        login={() => setRoute('login')}
        notice={notice}
      />
    );
  if (route === 'cast' && receiver)
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: C.bg,
          justifyContent: 'center',
          paddingHorizontal: 140 * s,
          gap: 24 * s,
        }}
      >
        <Text style={{ color: C.pink, fontSize: 28 * s }}>手机投屏</Text>
        <Text style={{ color: C.text, fontSize: 54 * s, fontWeight: 'bold' }}>
          BiliTV Vega · Fire TV
        </Text>
        <Text style={{ color: C.text, fontSize: 32 * s }}>{receiver.status}</Text>
        <Text style={{ color: C.muted, fontSize: 27 * s }}>
          保持 BiliTV 在前台。手机连同一 Wi-Fi，在哔哩哔哩投屏列表下方选择「BiliTV Vega · Fire
          TV」。
        </Text>
        <View style={{ flexDirection: 'row' }}>
          <Button preferred scale={s} onPress={close}>
            返回
          </Button>
          <Button scale={s} onPress={receiver.toggle}>
            {receiver.enabled ? '关闭投屏' : '开启投屏'}
          </Button>
          {receiver.enabled && receiver.hasLast && (
            <Button scale={s} onPress={receiver.replay}>
              重播上次投屏
            </Button>
          )}
        </View>
      </View>
    );
  if (!ready)
    return (
      <View
        style={{ flex: 1, backgroundColor: C.bg, justifyContent: 'center', alignItems: 'center' }}
      >
        <Text style={{ color: C.text, fontSize: 36 * s }}>正在打开 BiliTV…</Text>
      </View>
    );
  return (
    <Library
      s={s}
      view={view}
      setView={setView}
      scope={scope}
      play={play}
      open={setRoute}
      cache={cache}
      cols={cols}
      openMenu={(v) => {
        setItem(v);
        setRoute('menu');
      }}
    />
  );
}
function Root() {
  const manager = useKeplerAppStateManager();
  const [prefs, setPrefs] = useState<Prefs | null>(null);
  const [locale, setLocale] = useState(() => I18nManager.getSystemLocale());
  useEffect(() => {
    const refresh = () => setLocale(I18nManager.getSystemLocale());
    const setting = I18nManager.addEventListener(I18nManager.SettingEventName.Locale, refresh);
    const foreground = manager.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    refresh();
    return () => {
      setting?.remove();
      foreground.remove();
    };
  }, []);
  const ref = useRef(defaults);
  useEffect(() => {
    let active = true;
    readSetting<Partial<Prefs>>('display', {})
      .then((v) => {
        if (active) {
          ref.current = { ...defaults, ...v };
          setPrefs(ref.current);
        }
      })
      .catch((e) => {
        console.warn('BiliTV display settings unavailable');
        if (active) setPrefs(ref.current);
      });
    return () => {
      active = false;
    };
  }, []);
  const writes = useRef(Promise.resolve());
  function change<K extends keyof Prefs>(key: K, value: Prefs[K]) {
    const next = { ...ref.current, [key]: value };
    ref.current = next;
    setPrefs(next);
    writes.current = writes.current.catch(() => {}).then(() => saveSetting('display', next));
    return writes.current;
  }
  if (!prefs) return null;
  const effective = { ...prefs, lang: displayLanguage(prefs.lang, locale) };
  return (
    <Display.Provider value={{ prefs: effective, languagePreference: prefs.lang, change }}>
      <App />
    </Display.Provider>
  );
}
AppRegistry.registerComponent(name, () => Root);
