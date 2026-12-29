import { EventEmitter } from 'events';
import { fromURI } from './metadata';
import { record, str } from '../src/types';
import type { Fields } from '../src/types';
import type { NvaSession } from './nvaSession';
export type Intent =
  | {
      type: 'play';
      bvid?: string;
      aid?: number;
      cid?: number;
      epid?: number;
      roomId?: number;
      title?: string;
      seekTs?: number;
      contentType?: string;
    }
  | { type: 'playDirectUrl'; url: string; peer?: string; format?: string; title: string }
  | { type: 'pause' | 'resume' | 'stop' }
  | { type: 'seek'; positionSec: number }
  | { type: 'switchDanmaku'; open: boolean };
export type Soap = {
  action: string;
  uri: string;
  title: string;
  format?: string;
  peer?: string;
  positionSec?: number;
};
type State = keyof typeof PLAY_STATE_MAP;
type Status = {
  sessionId: string | null;
  deviceIp: string | null;
  httpPort: number | null;
  activeContent: Intent | null;
  playState: State;
  progress: number;
  duration: number;
  lastCommandAt: number;
  lastError: string | null;
  lastAckAt?: number;
  lastAck?: unknown;
};
// Node 8 (webOS 5) has no URL global; require('url').URL exists since 6.13.

var PLAY_STATE_MAP = {
  idle: 0,
  loading: 3,
  playing: 4,
  paused: 5,
  end: 6,
  stop: 7,
  error: 8,
};

function safeJsonParse(raw: string) {
  if (!raw) return {};
  try {
    return record(JSON.parse(raw));
  } catch (e) {
    return {};
  }
}

function toNumber(value: unknown) {
  var n = Number(value);
  return isFinite(n) ? n : 0;
}

function normalizePlayPayload(payload: Fields): Intent | null {
  payload = payload || {};
  var seekTs = toNumber(
    payload.seekTs || payload.seek_ts || payload.position || payload.positionSec,
  );
  var roomId = toNumber(payload.roomId || payload.room_id);
  if (roomId > 0) {
    return {
      type: 'play',
      contentType: 'live',
      roomId: roomId,
      title: str(payload.title),
      seekTs: seekTs,
    };
  }

  var aid = toNumber(payload.aid);
  var cid = toNumber(payload.cid);
  var epid = toNumber(payload.epid || payload.epId);
  var bvid = str(payload.bvid);
  if (!aid && !cid && !epid && !bvid) return null;

  return {
    type: 'play',
    contentType: 'video',
    aid: aid || undefined,
    cid: cid || undefined,
    epid: epid || undefined,
    bvid: bvid || undefined,
    title: str(payload.title),
    seekTs: seekTs,
  };
}

function parsePlayUrlPayload(payload: Fields): Intent | null {
  return fromURI(payload?.url);
}

var DLNA_NS = 'urn:schemas-upnp-org:service:AVTransport:1';
function soapOk(action: string, inner = '') {
  return (
    '<?xml version="1.0"?><s:Envelope xmlns:s="http://schemas.xmlsoap.org/soap/envelope/" s:encodingStyle="http://schemas.xmlsoap.org/soap/encoding/"><s:Body><u:' +
    action +
    'Response xmlns:u="' +
    DLNA_NS +
    '">' +
    (inner || '') +
    '</u:' +
    action +
    'Response></s:Body></s:Envelope>'
  );
}
function hms(totalSec: number) {
  var s = Math.max(0, Math.floor(totalSec || 0));
  var h = Math.floor(s / 3600),
    m = Math.floor((s % 3600) / 60),
    sec = s % 60;
  function two(n: number) {
    return (n < 10 ? '0' : '') + n;
  }
  return h + ':' + two(m) + ':' + two(sec);
}
export class CastController {
  sessions = new Map<string, NvaSession>();
  emitter = new EventEmitter();
  activeKey?: number;
  private owner?: string;
  private progressTimer?: ReturnType<typeof setTimeout>;
  private nextProgress?: { position: number; duration: number };
  private clearProgress() {
    clearTimeout(this.progressTimer);
    this.progressTimer = undefined;
    this.nextProgress = undefined;
    this.status.progress = 0;
    this.status.duration = 0;
    this.status.lastError = null;
  }
  private clearDlna() {
    this.dlnaUri = '';
    this.dlnaPeer = undefined;
    this.dlnaTitle = '';
    this.dlnaFormat = undefined;
    this.lastDlnaUrl = '';
    this.lastDlnaEmitAt = 0;
  }
  private stopPlayback() {
    this.clearProgress();
    this.clearDlna();
    this.status.activeContent = null;
    this.status.playState = 'stop';
    this.activeKey = undefined;
    this.owner = undefined;
  }
  reset() {
    this.stopPlayback();
    this.status.sessionId = null;
    this.status.playState = 'idle';
  }
  volume?: number;
  trace: (msg: string) => void = () => {};
  dlnaUri = '';
  dlnaTitle = '';
  dlnaFormat?: string;
  dlnaPeer?: string;
  lastDlnaUrl = '';
  lastDlnaEmitAt = 0;
  status: Status = {
    sessionId: null,
    deviceIp: null,
    httpPort: null,
    activeContent: null,
    playState: 'idle',
    progress: 0,
    duration: 0,
    lastCommandAt: 0,
    lastError: null,
  };

  attachSession(session: NvaSession) {
    this.sessions.set(session.id, session);
    this.status.sessionId = session.id;
  }

  detachSession(sessionId: string) {
    this.sessions.delete(sessionId);
    if (this.owner === sessionId) {
      this.emitIntent({ type: 'stop' });
      this.reset();
    }
    if (this.status.sessionId === sessionId) this.status.sessionId = null;
  }

  onIntent(listener: (intent: Intent) => void) {
    this.emitter.on('intent', listener);
    return this;
  }

  emitIntent(intent: Intent) {
    this.emitter.emit('intent', intent);
  }

  handleCommand(sessionId: string, action: string, rawBody: string) {
    if (!this.sessions.has(sessionId)) return null;
    if (action !== 'Play' && action !== 'PlayUrl' && this.owner !== sessionId) return null;
    var payload = safeJsonParse(rawBody);
    let intent: Intent | null = null;

    this.status.sessionId = sessionId;
    this.status.lastCommandAt = Date.now();

    if (action === 'Play') {
      intent = normalizePlayPayload(payload);
      if (intent) this.status.activeContent = intent;
    } else if (action === 'PlayUrl') {
      intent = parsePlayUrlPayload(payload);
      if (intent) this.status.activeContent = intent;
    } else if (action === 'Pause') {
      intent = { type: 'pause' };
    } else if (action === 'Resume') {
      intent = { type: 'resume' };
    } else if (action === 'Stop') {
      intent = { type: 'stop' };
      this.stopPlayback();
    } else if (action === 'Seek') {
      intent = {
        type: 'seek',
        positionSec: toNumber(payload.seekTs || payload.position || payload.positionSec),
      };
    } else if (action === 'SwitchDanmaku') {
      intent = { type: 'switchDanmaku', open: !!payload.open };
    }

    if (intent?.type === 'play' || intent?.type === 'playDirectUrl') {
      this.clearDlna();
      this.clearProgress();
      this.owner = sessionId;
      this.status.playState = 'loading';
    }
    if (intent) this.emitIntent(intent);
    return intent;
  }

  // ---- DLNA (generic senders: Huya, bstar, players) ----
  // Returns the SOAP response body ('' = unsupported → caller sends a fault).

  handleDlnaAction(action: string, args: Soap) {
    this.status.lastCommandAt = Date.now();
    if (
      action !== 'SetAVTransportURI' &&
      ['Play', 'Pause', 'Seek', 'Stop'].includes(action) &&
      this.owner !== 'dlna:' + args.peer
    )
      return '';
    if (action === 'SetAVTransportURI') {
      if (this.owner !== 'dlna:' + args.peer) this.clearDlna();
      this.owner = 'dlna:' + args.peer;
      this.dlnaUri = args.uri || '';
      this.dlnaFormat = args.format;
      this.dlnaPeer = args.peer;
      this.dlnaTitle = args.title || '';

      // Most senders follow with Play, but some expect SetURI alone to start.
      // Emit here; the Play that follows is deduped by URL+time below.
      this.maybeEmitDlnaPlay();
      return soapOk(action);
    }
    if (action === 'Play') {
      if (this.status.playState === 'paused') this.emitIntent({ type: 'resume' });
      else if (!['playing', 'loading'].includes(this.status.playState)) this.maybeEmitDlnaPlay();
      return soapOk(action);
    }
    if (action === 'Seek' && args.positionSec !== undefined && Number.isFinite(args.positionSec)) {
      this.emitIntent({ type: 'seek', positionSec: args.positionSec });
      return soapOk(action);
    }
    if (action === 'Pause') {
      this.emitIntent({ type: 'pause' });
      return soapOk(action);
    }
    if (action === 'Stop') {
      this.stopPlayback();
      this.emitIntent({ type: 'stop' });
      return soapOk(action);
    }
    if (action === 'GetTransportInfo') {
      var st =
        this.status.playState === 'playing'
          ? 'PLAYING'
          : this.status.playState === 'paused'
            ? 'PAUSED_PLAYBACK'
            : this.status.playState === 'loading'
              ? 'TRANSITIONING'
              : this.dlnaUri
                ? 'STOPPED'
                : 'NO_MEDIA_PRESENT';
      return soapOk(
        action,
        '<CurrentTransportState>' +
          st +
          '</CurrentTransportState>' +
          '<CurrentTransportStatus>' +
          (this.status.playState === 'error' ? 'ERROR_OCCURRED' : 'OK') +
          '</CurrentTransportStatus>' +
          '<CurrentSpeed>1</CurrentSpeed>',
      );
    }
    if (action === 'GetPositionInfo') {
      var dur = hms(this.status.duration),
        pos = hms(this.status.progress);
      return soapOk(
        action,
        '<Track>1</Track><TrackDuration>' +
          dur +
          '</TrackDuration>' +
          '<TrackMetaData></TrackMetaData><TrackURI></TrackURI>' +
          '<RelTime>' +
          pos +
          '</RelTime><AbsTime>' +
          pos +
          '</AbsTime>' +
          '<RelCount>2147483647</RelCount><AbsCount>2147483647</AbsCount>',
      );
    }
    if (action === 'GetMediaInfo') {
      return soapOk(
        action,
        '<NrTracks>1</NrTracks><MediaDuration>' +
          hms(this.status.duration) +
          '</MediaDuration>' +
          '<CurrentURI></CurrentURI><CurrentURIMetaData></CurrentURIMetaData>' +
          '<NextURI></NextURI><NextURIMetaData></NextURIMetaData>' +
          '<PlayMedium>NONE</PlayMedium><RecordMedium>NOT_IMPLEMENTED</RecordMedium><WriteStatus>NOT_IMPLEMENTED</WriteStatus>',
      );
    }
    return ''; // unknown action → SOAP fault upstream
  }

  maybeEmitDlnaPlay() {
    if (!this.dlnaUri) return;
    var now = Date.now();
    // Dedup the SetURI+Play pair (both trigger) without eating real replays.
    if (
      this.lastDlnaUrl === this.dlnaUri &&
      now - this.lastDlnaEmitAt < 5000 &&
      ['playing', 'loading', 'paused'].includes(this.status.playState)
    )
      return;
    this.lastDlnaUrl = this.dlnaUri;
    this.lastDlnaEmitAt = now;
    const intent: Intent = parsePlayUrlPayload({ url: this.dlnaUri }) || {
      type: 'playDirectUrl',
      url: this.dlnaUri,
      peer: this.dlnaPeer,
      format: this.dlnaFormat,
      title: this.dlnaTitle || '',
    };
    this.clearProgress();
    this.status.activeContent = intent;
    this.status.playState = 'loading';
    this.emitIntent(intent);
  }

  reportState(payload: { playState: State; error?: string }) {
    if (payload.playState === 'stop') this.stopPlayback();
    this.status.playState = payload.playState || this.status.playState;
    this.status.lastError = payload.error || null;

    var numericState = PLAY_STATE_MAP[this.status.playState];
    if (typeof numericState === 'number') {
      this.sessions.forEach(function (session) {
        session.sendCommand('OnPlayState', { playState: numericState });
      });
    }
  }

  reportProgress(payload: { duration: number; position: number }) {
    payload = payload || {};
    this.status.duration = toNumber(payload.duration);
    this.status.progress = toNumber(payload.position);

    this.nextProgress = payload;
    if (this.progressTimer) return;
    const owner = this.owner;
    this.progressTimer = setTimeout(() => {
      this.progressTimer = undefined;
      const progress = this.nextProgress;
      this.nextProgress = undefined;
      if (!owner || owner !== this.owner || !progress) return;
      this.sessions.get(owner)?.sendCommand('OnProgress', progress);
    }, 250);
  }

  ack(payload: unknown) {
    payload = payload || {};
    this.status.lastAckAt = Date.now();
    this.status.lastAck = payload;
  }

  setNetworkInfo(ip: string, httpPort: number) {
    this.status.deviceIp = ip;
    this.status.httpPort = httpPort;
  }

  getStatus() {
    return JSON.parse(JSON.stringify(this.status));
  }
}
export { PLAY_STATE_MAP };
