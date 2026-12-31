const Module = require('node:module');
const React = require('react');
const { act, create } = require('react-test-renderer');
const { EventEmitter } = require('node:events');
global.IS_REACT_ACT_ENVIRONMENT = true;
const storage = new Map(),
  events = new EventEmitter(),
  players = [],
  sockets = [];
const store = {
  getItem: async (key) => storage.get(key) ?? null,
  setItem: async (key, value) => {
    storage.set(key, value);
  },
  removeItem: async (key) => {
    storage.delete(key);
  },
};
function listen(type, fn) {
  events.on(type, fn);
  return { remove: () => events.off(type, fn) };
}
const state = { currentState: 'active', addEventListener: listen };
const manager = { getCurrentState: () => state.currentState, addEventListener: listen };
const rn = {
  View: 'View',
  Text: 'Text',
  TextInput: 'TextInput',
  Image: 'Image',
  Pressable: 'Pressable',
  ScrollView: 'ScrollView',
  StyleSheet: { flatten: (x) => x },
  useWindowDimensions: () => ({ width: 1920, height: 1080 }),
  BackHandler: { addEventListener: listen },
  AppState: state,
  useKeplerAppStateManager: () => manager,
  KeplerAppState: state,
  useTVEventHandler: (fn) => React.useEffect(() => listen('remote', fn).remove, [fn]),
  Linking: { getInitialURL: async () => null, addEventListener: listen },
  I18nManager: {
    getSystemLocale: () => 'en-US',
    SettingEventName: { Locale: 'locale' },
    addEventListener: listen,
  },
  AppRegistry: {
    registerComponent: (_, fn) => {
      rn.App = fn();
    },
  },
};
class VideoPlayer extends EventTarget {
  constructor() {
    super();
    this.currentTime = 0;
    this.duration = 90;
    this.paused = true;
    players.push(this);
  }
  get currentTime() {
    return this.timeSeconds;
  }
  set currentTime(value) {
    this.timeSeconds = value;
  }
  async initialize() {
    this.active = true;
  }
  async deinitialize() {
    this.active = false;
  }
  deinitializeSync() {
    this.active = false;
    return 'success';
  }
  removeAttribute() {}
  load() {}
  setSurfaceHandle() {}
  clearSurfaceHandle() {}
  setSrcWithCustomHeaders(url) {
    this.url = url;
  }
  async play() {
    this.paused = false;
    this.dispatchEvent(new Event('playing'));
  }
  pause() {
    this.paused = true;
    this.dispatchEvent(new Event('pause'));
  }
}
global.WebSocket = class {
  constructor() {
    sockets.push(this);
    this.readyState = 1;
  }
  close() {
    this.readyState = 3;
  }
  send() {}
};
const native = {
  start: () => '192.168.0.2:8123',
  stop() {},
  sendUdp() {},
  sendTcp() {
    return true;
  },
  closePeer() {},
  poll: () => '',
};
const mocks = {
  './src/NativeBiliMemory': { releaseFreePages: () => true },
  'react-native': rn,
  '@amazon-devices/react-native-fast-image': Object.assign(
    (props) => React.createElement('Cover', props),
    { clearMemoryCache: async () => {} },
  ),
  '@amazon-devices/react-native-async-storage__async-storage': store,
  '@amazon-devices/react-native-cookies__cookies': {
    clearAll: async () => {},
    get: async () => ({}),
  },
  '@amazon-devices/react-native-w3cmedia': {
    VideoPlayer,
    KeplerVideoSurfaceView: 'Surface',
    MediaSource: { isTypeSupported: () => true },
    decodingInfo: async () => ({ supported: true, powerEfficient: true }),
  },
  '@amazon-devices/react-native-svg': {},
  '../src/NativeCast': native,
  './src/media/polyfills/TextDecoderPolyfill': { install() {} },
};
const load = Module._load;
Module._load = function (id, ...args) {
  return Object.hasOwn(mocks, id) ? mocks[id] : load.call(this, id, ...args);
};
global.fetch = async () => {
  throw Error('Unexpected network access');
};
async function mount(Component, props) {
  let tree;
  await act(async () => {
    tree = create(React.createElement(Component, props));
  });
  return tree;
}
async function unmount(tree) {
  await act(async () => tree.unmount());
}
module.exports = {
  act,
  mount,
  unmount,
  players,
  sockets,
  events,
  storage,
  native,
  state,
  rn,
  mocks,
};
