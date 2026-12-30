import { list, record, str, num } from '../src/types';
// Keep source and quality metadata from the same response. The API normally
// lists TS first; C4 measurements favored the fMP4 source at unchanged quality.
// Retain TS for devices/streams that cannot start the preferred source.
export function selectLivePlayback(
  response: unknown,
  preferredFormat = 'fmp4',
  avoidedHosts: string[] = [],
  supports: (codec: string) => boolean = () => false,
  recentHost?: string,
) {
  const payload = record(response);
  if (payload.code && payload.code !== 0) throw new Error('Live API: ' + payload.code);
  const playurl = record(record(record(payload.data).playurl_info).playurl);
  const names: Record<number, string> = {};
  for (const q of list(playurl.g_qn_desc)) names[num(q.qn)] = str(q.desc);
  const order = preferredFormat === 'ts' ? ['ts', 'fmp4'] : ['fmp4', 'ts'];
  for (const format of order) {
    for (const stream of list(playurl.stream)) {
      for (const entry of list(stream.format)) {
        if (entry.format_name !== format) continue;
        for (const codec of list(entry.codec)) {
          if (!codec.base_url || (codec.codec_name !== 'avc' && !supports(str(codec.codec_name))))
            continue;
          const infos = list(codec.url_info)
            .map((info) => {
              try {
                const parsed = new URL(str(info.host));
                return /^https?:$/.test(parsed.protocol) &&
                  !parsed.username &&
                  !parsed.password &&
                  parsed.pathname === '/' &&
                  !parsed.search &&
                  !parsed.hash
                  ? { info, host: parsed.host }
                  : null;
              } catch {
                return null;
              }
            })
            .filter((item) => item !== null);
          // Choose only URLs supplied together by the live API. Never rewrite
          // a signed live URL using VOD mirrors or another candidate's query.
          // Failure history is oldest first. If every host failed, rotate to
          // the least recently tried host instead of repeatedly pinning primary.
          const candidate =
            (recentHost && !avoidedHosts.includes(recentHost)
              ? infos.find((item) => item.host === recentHost)
              : undefined) ||
            infos.find((item) => !avoidedHosts.includes(item.host)) ||
            avoidedHosts.map((host) => infos.find((item) => item.host === host)).find(Boolean) ||
            infos[0];
          if (!candidate) continue;
          const { info } = candidate;
          return {
            url: str(info.host) + str(codec.base_url) + str(info.extra),
            format,
            line: infos.indexOf(candidate) + 1,
            lines: infos.length,
            hasUntriedLine: infos.some(
              ({ host }) => host !== candidate.host && !avoidedHosts.includes(host),
            ),
            qn: num(codec.current_qn),
            accept: (Array.isArray(codec.accept_qn) ? codec.accept_qn.map(num) : [])
              .sort((a, b) => b - a)
              .map((qn) => ({ qn, label: names[qn] || String(qn) })),
          };
        }
      }
    }
  }
  throw new Error('No playable live HLS stream');
}
