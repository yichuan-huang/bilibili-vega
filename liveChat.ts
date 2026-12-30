import { list, record, str, errorText } from './src/types';
import type { Fields, LiveComment } from './src/types';
import { useEffect, useState } from 'react';
import { Buffer } from 'buffer';
import { Inflate } from 'pako';
import { account, data, signed, LIVE } from './api';

class IncompleteChatPacket extends Error {
  constructor() {
    super('直播聊天数据不完整');
  }
}

function packet(op: number, body = '') {
  const payload = Buffer.from(body),
    b = Buffer.alloc(16 + payload.length);
  b.writeUInt32BE(b.length, 0);
  b.writeUInt16BE(16, 4);
  b.writeUInt16BE(1, 6);
  b.writeUInt32BE(op, 8);
  b.writeUInt32BE(1, 12);
  payload.copy(b, 16);
  return b;
}
function packets(b: Buffer, accept: (op: number, msg: Fields) => void, depth = 0) {
  if (b.length > 1024 * 1024 || depth > 1) throw Error('直播聊天数据过大');
  for (let i = 0; i < b.length; ) {
    if (i + 16 > b.length) throw new IncompleteChatPacket();
    const size = b.readUInt32BE(i),
      h = b.readUInt16BE(i + 4),
      v = b.readUInt16BE(i + 6),
      op = b.readUInt32BE(i + 8);
    if (h < 16 || size < h || i + size > b.length) throw new IncompleteChatPacket();
    const body = b.slice(i + h, i + size);
    i += size;
    if (op === 5 && v === 2) {
      const inflater = new Inflate({ chunkSize: 16384 }),
        chunks: Uint8Array[] = [];
      let bytes = 0;
      inflater.onData = (chunk) => {
        if (!(chunk instanceof Uint8Array)) throw Error('Invalid chat data');
        bytes += chunk.length;
        if (bytes > 1024 * 1024) throw Error('直播聊天数据过大');
        // Pako hands off each output chunk. Keep its exact range until parsing finishes.
        chunks.push(chunk);
      };
      inflater.push(body, true);
      if (inflater.err) throw Error('聊天数据解压失败');
      const first = chunks[0];
      const inflated =
        chunks.length === 1
          ? Buffer.from(first.buffer, first.byteOffset, first.byteLength)
          : Buffer.concat(chunks, bytes);
      packets(inflated, accept, depth + 1);
    } else if ((op === 5 && v === 0) || op === 8)
      accept(op, record(JSON.parse(body.toString('utf8'))));
  }
}
export function useLiveChat(room: number | undefined, enabled: boolean, onEnd?: () => void) {
  const [messages, setMessages] = useState<LiveComment[]>([]),
    [state, setState] = useState('');
  useEffect(() => {
    setMessages([]);
    setState('');
    if (!room || !enabled) return;
    let active = true,
      ws: WebSocket | null,
      heartbeat: ReturnType<typeof setInterval>,
      retry: ReturnType<typeof setTimeout>,
      timer: ReturnType<typeof setTimeout>,
      flush: ReturnType<typeof setTimeout> | null = null,
      failures = 0,
      id = 0,
      batch: LiveComment[] = [];
    const c = new AbortController();
    function disconnect() {
      clearInterval(heartbeat);
      clearTimeout(timer);
      if (ws) {
        ws.onopen = ws.onmessage = ws.onerror = ws.onclose = null;
        ws.close();
        ws = null;
      }
    }
    function lost(reason: string) {
      if (!active) return;
      disconnect();
      setState(reason);
      if (failures < 3) retry = setTimeout(connect, 2000 * ++failures);
    }
    async function connect() {
      try {
        setState('正在连接直播聊天…');
        const info = await data('/room/v1/Room/room_init', { id: room }, c.signal, LIVE);
        if (!active) return;
        const real = Number(info.room_id);
        const config = await signed(
          '/xlive/web-room/v1/index/getDanmuInfo',
          { id: real, type: 0, web_location: 444.8 },
          c.signal,
          LIVE,
        );
        if (!active) return;
        const hosts = list(config.host_list).filter(
          (h) => /^[a-z0-9.-]+\.bilibili\.com$/i.test(str(h.host)) && Number(h.wss_port) > 0,
        );
        if (!hosts.length || !config.token) throw Error('没有可用的聊天线路');
        const host = hosts[failures % hosts.length];
        ws = new WebSocket('wss://' + host.host + ':' + host.wss_port + '/sub');
        ws.binaryType = 'arraybuffer';
        const connection = ws;
        let authorizedAt: number | undefined;
        let incomplete = 0;
        const send = (op: number, body?: string) => {
          const b = packet(op, body);
          ws?.send(Uint8Array.from(b).buffer);
        };
        timer = setTimeout(() => lost('聊天连接超时'), 10000);
        ws.onopen = () =>
          send(
            7,
            JSON.stringify({
              uid: Number(account()?.mid || 0),
              roomid: real,
              protover: 2,
              platform: 'web',
              type: 2,
              key: config.token,
            }),
          );
        ws.onmessage = (e) => {
          if (!active || ws !== connection) return;
          try {
            let receivedEvent = false;
            packets(Buffer.from(e.data), (op, msg) => {
              if (op === 8) {
                if (msg.code !== 0) throw Error('聊天室未授权');
                authorizedAt = Date.now();
                clearTimeout(timer);
                setState('聊天已连接');
                clearInterval(heartbeat);
                heartbeat = setInterval(() => {
                  if (ws?.readyState === 1) send(2, '');
                }, 30000);
                return;
              }
              if (typeof msg.cmd === 'string' && msg.cmd) receivedEvent = true;
              if (msg.cmd === 'PREPARING') {
                onEnd?.();
                return;
              }
              if (
                str(msg.cmd).split(':')[0] === 'DANMU_MSG' &&
                Array.isArray(msg.info) &&
                typeof msg.info[1] === 'string'
              ) {
                batch.push({
                  mode: 1,
                  id: ++id,
                  text: msg.info[1].slice(0, 220),
                  user: String(msg.info[2]?.[1] || '').slice(0, 50),
                  time: Date.now(),
                });
                if (batch.length > 15) batch.shift();
                if (!flush)
                  flush = setTimeout(() => {
                    flush = null;
                    if (active) {
                      const fresh = batch;
                      batch = [];
                      setMessages((old) => [...old, ...fresh].slice(-30));
                    }
                  }, 400);
              }
            });
            if (receivedEvent && authorizedAt !== undefined) {
              incomplete = 0;
              // A successful handshake alone must not restart a failing retry loop.
              if (failures && Date.now() - authorizedAt >= 60000) failures = 0;
            }
          } catch (e) {
            // Each WebSocket message has its own boundary. Drop the bad remainder
            // without keeping bytes or disconnecting a healthy room for one error.
            if (authorizedAt !== undefined && e instanceof IncompleteChatPacket) {
              incomplete++;
              if (incomplete < 3) return;
            }
            lost(errorText(e));
          }
        };
        ws.onerror = () => ws === connection && lost('直播聊天连接失败');
        ws.onclose = () => ws === connection && lost('直播聊天已断开');
      } catch (e) {
        if (active) lost(errorText(e));
      }
    }
    connect();
    return () => {
      active = false;
      c.abort();
      disconnect();
      clearTimeout(retry);
      if (flush) clearTimeout(flush);
    };
  }, [room, enabled, onEnd]);
  return { messages, state };
}
