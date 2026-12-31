import { list, record, str } from '../src/types';
import type { Live } from '../src/types';
import { qualityId } from '../src/media/quality';
// Keep source and quality metadata from the same response. The API normally
// lists TS first; C4 measurements favored the fMP4 source at unchanged quality.
// Retain TS for devices/streams that cannot start the preferred source.
export function selectLivePlayback(
  response: unknown,
  preferredFormat = 'fmp4',
  avoidedHosts: string[] = [],
  supports: (codec: string) => boolean | 'fallback' = () => false,
  recentHost?: string,
  requested = 0,
) {
  const payload = record(response);
  if (payload.code && payload.code !== 0) throw new Error('Live API: ' + payload.code);
  const playurl = record(record(record(payload.data).playurl_info).playurl);
  // The global descriptions include tiers unrelated to this room. Only
  // working HLS candidates contribute choices to the menu.
  const names = new Map<number, string>();
  for (const q of list(playurl.g_qn_desc)) {
    const label = str(q.desc).trim();
    if (label) names.set(qualityId(q.qn), label);
  }
  const tiers = new Set<number>();
  let best: Live | undefined;
  let bestScore = -1;
  const order = preferredFormat === 'ts' ? ['ts', 'fmp4'] : ['fmp4', 'ts'];
  for (const format of order) {
    for (const stream of list(playurl.stream)) {
      for (const entry of list(stream.format)) {
        if (entry.format_name !== format) continue;
        for (const codec of list(entry.codec)) {
          const name = str(codec.codec_name);
          const support = name === 'avc' || supports(name);
          if (!str(codec.base_url) || !support) continue;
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
          const qn = qualityId(codec.current_qn);
          const offered = Array.isArray(codec.accept_qn)
            ? codec.accept_qn.map(qualityId).filter(Boolean)
            : [];
          for (const id of offered) tiers.add(id);
          if (qn) tiers.add(qn);
          // Keep fallback codecs usable in rooms with no alternative. Within
          // each group prefer actual delivery, then a matching offer.
          const match = !requested ? 0 : qn === requested ? 2 : offered.includes(requested) ? 1 : 0;
          const score = (support === 'fallback' ? 0 : 3) + match;
          if (score <= bestScore) continue;
          bestScore = score;
          const { info } = candidate;
          best = {
            codec: name,
            url: str(info.host) + str(codec.base_url) + str(info.extra),
            format,
            line: infos.indexOf(candidate) + 1,
            lines: infos.length,
            hasUntriedLine: infos.some(
              ({ host }) => host !== candidate.host && !avoidedHosts.includes(host),
            ),
            qn,
            accept: [],
          };
        }
      }
    }
  }
  if (!best) throw new Error('No playable live HLS stream');
  best.accept = Array.from(tiers)
    .sort((a, b) => b - a)
    .map((qn) => ({ qn, label: names.get(qn) || String(qn) }));
  return best;
}
