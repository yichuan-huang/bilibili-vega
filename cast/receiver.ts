import Native from '../src/NativeCast';
import Store from '@amazon-devices/react-native-async-storage__async-storage';
import { Buffer } from 'buffer';
import EventEmitter from 'events';
import { CastController } from './castController';
import { CastLanServer, parseHeaders } from './protocol';
import { createDeviceProfile, getSsdpNotifyPackets, getSsdpSearchResponses } from './deviceProfile';

export const cast = new CastController();
const recent: string[] = [];
cast.trace = (msg) => {
  if (recent[recent.length - 1] !== msg) {
    recent.push(msg);
    if (recent.length > 24) recent.shift();
    console.info('BiliCast flow ' + msg);
  }
};
export function castTrace() {
  return recent.slice(-5).join(' · ');
}
export const controls = new EventEmitter();
const peers = new Map<number, Peer>();
let pollTimer: ReturnType<typeof setInterval>,
  advertTimer: ReturnType<typeof setInterval>,
  profile: ReturnType<typeof createDeviceProfile> | null = null;

class Peer extends EventEmitter {
  timer?: ReturnType<typeof setTimeout>;
  pending: Buffer | null;
  constructor(
    public id: number,
    public server: CastLanServer,
    public address: string,
  ) {
    super();
    this.address = address;
    this.id = id;
    this.server = server;
    this.pending = Buffer.alloc(0);
    this.setTimeout(15000, () => this.destroy());
  }
  setTimeout(ms: number, fn?: () => void) {
    clearTimeout(this.timer);
    if (ms && fn) this.timer = setTimeout(fn, ms);
  }
  write(bytes: Buffer | string, finish = false) {
    if (!Native.sendTcp(this.id, Buffer.from(bytes).toString('hex'), finish)) this.destroy();
  }
  end(data: string) {
    this.write(data, true);
  }
  destroy() {
    if (!peers.delete(this.id)) return;
    clearTimeout(this.timer);
    Native.closePeer(this.id);
    this.emit('close');
  }
  read(chunk: Buffer) {
    if (this.pending === null) {
      this.emit('data', chunk);
      return;
    }
    const all = Buffer.concat([this.pending, chunk]);
    const split = all.indexOf('\r\n\r\n');
    if (all.length > 262144 || (split < 0 && all.length > 16384)) {
      this.destroy();
      return;
    }
    this.pending = all;
    if (split < 0) return;
    const req = parseHeaders(all.slice(0, split).toString());
    const size = Number(req.headers['content-length'] || 0);
    if (!Number.isSafeInteger(size) || size < 0 || size > 245760) {
      this.destroy();
      return;
    }
    const end = split + 4 + size;
    if (all.length < end) return;
    this.pending = null;
    this.server.routeRequest(this, req, all.slice(split + 4, end).toString());
    if (all.length > end && ['SETUP', 'RESTORE'].includes(req.method))
      this.emit('data', all.slice(end));
  }
}
export async function receiverId() {
  let id = await Store.getItem('cast.uuid');
  if (!id) {
    id = Array.from({ length: 32 }, () => Math.floor(Math.random() * 16).toString(16))
      .join('')
      .toUpperCase();
    await Store.setItem('cast.uuid', id);
  }
  return id;
}
export function stopReceiver() {
  clearInterval(pollTimer);
  clearInterval(advertTimer);
  if (profile) {
    for (const pkt of getSsdpNotifyPackets(profile))
      Native.sendUdp('239.255.255.250', 1900, pkt.replace('ssdp:alive', 'ssdp:byebye'));
    profile = null;
  }
  for (const p of Array.from(peers.values())) p.destroy();
  cast.reset();
  Native.stop();
}
export function startReceiver(uuid: string, onError: (error: Error) => void) {
  stopReceiver();
  const endpoint = Native.start();
  if (endpoint.startsWith('error:')) throw Error(endpoint.slice(6));
  const [ip, port] = endpoint.split(':');
  profile = createDeviceProfile({ uuid, ip, httpPort: Number(port) });
  const server = new CastLanServer(profile, cast, (session, frame) => {
    if (frame.type !== 'command') return;
    cast.trace('NVA ' + (/^[A-Za-z]{1,35}$/.test(frame.action) ? frame.action : 'other'));
    if (frame.action === 'GetVolume') {
      session.sendReply({ volume: Math.round((cast.volume ?? 1) * 100) });
      return;
    }
    const intent = cast.handleCommand(session.id, frame.action, frame.body);
    if (!intent && frame.action === 'PlayUrl') {
      session.sendReply({ accepted: false });
      return;
    }
    session.sendEmpty();
  });
  const advertise = () => {
    for (const pkt of getSsdpNotifyPackets(profile!)) Native.sendUdp('239.255.255.250', 1900, pkt);
  };
  advertise();
  advertTimer = setInterval(advertise, 10000);
  pollTimer = setInterval(() => {
    try {
      const raw = Native.poll();
      if (!raw) return;
      for (const line of raw.trim().split('\n')) {
        const [kind, who, part, body] = line.split(' '),
          id = Number(who);
        if (kind === 'U') {
          const msg = Buffer.from(body, 'hex').toString();
          const st = msg.match(/\r\nST:\s*([^\r\n]+)/i)?.[1]?.trim();
          if (st && /ssdp:discover/i.test(msg)) {
            for (const response of getSsdpSearchResponses(profile!, st))
              Native.sendUdp(who, Number(part), response);
          }
        } else if (kind === 'O') peers.set(id, new Peer(id, server, part));
        else if (kind === 'C') peers.get(id)?.destroy();
        else if (kind === 'D') {
          const p = peers.get(id);
          try {
            p?.read(Buffer.from(part, 'hex'));
          } catch {
            p?.destroy();
          }
        }
      }
    } catch (e) {
      stopReceiver();
      onError(e instanceof Error ? e : new Error('Cast receiver failed'));
    }
  }, 125);
  return '可投屏';
}
