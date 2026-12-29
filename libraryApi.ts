import type { Item, Fields, Cursor, ViewKey, Results } from './src/types';
import { list, num, str, record } from './src/types';
import { related, account, card, catalog, data, signed, LIVE } from './api';
import { recommendationFeedbackContext } from './upstream/recommendationFeedback';
import { readSetting } from './preferences';
export const channels: [string, string][] = [
  ['recommend', '推荐'],
  ['popular', '热门'],
  ['ranking', '排行榜'],
  ['recent', '继续观看'],
  ['following', '关注动态'],
  ['favorites', '收藏夹'],
  ['later', '稍后再看'],
  ['history', '观看历史'],
  ['live', '直播'],
  ['regions', '分区'],
];
const regions: [number, string][] = [
  [4, '游戏'],
  [1, '动画'],
  [3, '音乐'],
  [36, '知识'],
  [5, '娱乐'],
  [119, '鬼畜'],
];
function folder(title: string, target: ViewKey, image?: string) {
  return { title, target, image: image?.replace(/^http:/, 'https:') };
}
function archive(v: Fields) {
  return card({
    ...v,
    bvid: v.bvid || v.bv_id,
    pic: v.pic || v.cover || v.thumb || '',
    owner: v.owner || v.upper || { name: v.author || '' },
  });
}
function localPage(rows: Item[], page: number, count: number) {
  const start = (page - 1) * count;
  return { rows: rows.slice(start, start + count), more: rows.length > start + count };
}
function searchResults(result: Fields, category: string) {
  const rows = list(result.result);
  const groups = rows.filter((v) => v.result_type === category && Array.isArray(v.data));
  if (groups.length) return groups.flatMap((v) => list(v.data));
  return rows.length ? rows : list(record(result.result)[category]);
}
function seasonNumber(v: Fields) {
  const direct = num(v.season_id || v.seasonId);
  if (direct > 0) return direct;
  const match = str(v.goto_url || v.url).match(/\/bangumi\/play\/ss(\d+)(?:[/?#]|$)/i);
  return num(match?.[1]);
}
function pageOf(value: unknown, count: number, more?: boolean) {
  const rows = list(value);
  return { rows: rows.map(archive).filter((v) => v.id), more: more ?? rows.length === count };
}
export async function listVideos(
  view: ViewKey,
  page: number,
  count: number,
  cursor: Cursor,
  signal: AbortSignal,
  scope: string,
): Promise<Results> {
  const { kind, term, id } = view;
  const user = account();
  if (['history', 'following', 'later', 'favorites'].includes(kind) && !user)
    throw Error('登录后即可查看这个栏目');
  switch (kind) {
    case 'search': {
      const category =
        view.category === 'creator'
          ? 'bili_user'
          : view.category === 'series'
            ? 'media_bangumi'
            : 'video';
      const d = await signed(
        '/x/web-interface/wbi/search/type',
        { keyword: term, search_type: category, page, page_size: count },
        signal,
      );
      const more = page < num(d.numPages);
      const rows = searchResults(d, category);
      if (category === 'bili_user')
        return {
          rows: rows
            .map((v) =>
              folder(
                str(v.uname),
                { kind: 'up', title: str(v.uname), id: num(v.mid) },
                str(v.upic),
              ),
            )
            .filter((v) => v.target.id),
          more,
        };
      if (category === 'media_bangumi')
        return {
          rows: rows
            .map((v) => ({
              title: str(v.title).replace(/<\/?em[^>]*>/g, ''),
              seasonId: seasonNumber(v),
              image: str(v.cover)
                .replace(/^\/\//, 'https://')
                .replace(/^http:/, 'https:'),
            }))
            .filter((v) => v.seasonId),
          more,
        };
      return pageOf(rows, count, more);
    }
    case 'popular': {
      const d = await data('/x/web-interface/popular', { pn: page, ps: count }, signal);
      return pageOf(d.list, count, !d.no_more);
    }
    case 'recommend': {
      const d = await signed(
        '/x/web-interface/wbi/index/top/feed/rcmd',
        { fresh_idx: page, fresh_idx_1h: page, fresh_type: page === 1 ? 3 : 4, ps: count },
        signal,
      );
      return {
        rows: list(d.item)
          .filter((v) => v.bvid)
          .slice(0, count)
          .map((v) => ({ ...archive(v), feedback: recommendationFeedbackContext(v) })),
        more: Boolean(list(d.item).length),
      };
    }
    case 'ranking':
      return localPage(
        list(
          (await signed('/x/web-interface/ranking/v2', { rid: 0, type: 'all' }, signal)).list,
        ).map(archive),
        page,
        count,
      );
    case 'recent': {
      // The grid survives playback. Resolve its position from storage on each launch.
      const entries = await readSetting<Item[]>('recent.' + scope, []);
      const result = localPage(entries, page, count);
      return { ...result, rows: result.rows.map((item) => ({ ...item, startAt: undefined })) };
    }
    case 'regions':
      return {
        rows: regions.map(([id, title]) => folder(title, { kind: 'region', id, title })),
        more: false,
      };
    case 'region':
      if (view.order === 'popular') {
        const d = await signed('/x/web-interface/ranking/v2', { rid: id, type: 'all' }, signal);
        return localPage(list(d.list).map(archive), page, count);
      }
      return pageOf(
        (await data('/x/web-interface/newlist', { rid: id, pn: page, ps: count, type: 0 }, signal))
          .archives,
        count,
      );
    case 'up': {
      const d = await signed(
        '/x/space/wbi/arc/search',
        {
          mid: id,
          pn: page,
          ps: count,
          order: view.order === 'popular' ? 'click' : 'pubdate',
          platform: 'web',
        },
        signal,
      );
      return pageOf(record(d.list).vlist, count, page * count < num(record(d.page).count));
    }
    case 'following': {
      const d = await data(
        '/x/polymer/web-dynamic/v1/feed/all',
        { type: 'video', page, offset: str(cursor), timezone_offset: -480 },
        signal,
      );
      const rows = list(d.items)
        .map((i) => {
          const modules = record(i.modules);
          const a = record(record(record(modules.module_dynamic).major).archive);
          if (!a.bvid) return null;
          return archive({
            ...a,
            author: record(modules.module_author).name,
            duration: a.duration_text,
          });
        })
        .filter((v) => v !== null);
      return { rows, more: !!d.has_more, next: str(d.offset) };
    }
    case 'later':
      return localPage(
        list((await data('/x/v2/history/toview', {}, signal)).list).map(archive),
        page,
        count,
      );
    case 'history': {
      const d = await signed(
        '/x/web-interface/history/cursor',
        {
          ps: count,
          max: num(record(cursor).max) || 0,
          view_at: num(record(cursor).view_at) || 0,
          type: str(record(cursor).business) || '',
        },
        signal,
      );
      const next = record(d.cursor);
      const rows = list(d.list)
        .map((v) => {
          const h = record(v.history);
          return {
            ...archive({ ...v, bvid: h.bvid, author: v.author_name }),
            cid: num(h.cid),
            epid: num(h.epid) || undefined,
            startAt: Math.max(0, num(v.progress)),
          };
        })
        .filter((v) => v.id || v.epid);
      return {
        rows,
        next: { view_at: num(next.view_at), max: num(next.max), business: str(next.business) },
        more: !!rows.length && !!next.view_at,
      };
    }
    case 'favorites': {
      const mine = list(
        (await data('/x/v3/fav/folder/created/list-all', { up_mid: user?.mid }, signal))?.list,
      );
      return localPage(
        [
          folder('订阅的收藏夹与合集', { kind: 'subscribed', title: '订阅收藏' }),
          ...mine.map((f) =>
            folder(
              str(f.title),
              { kind: 'folder', id: num(f.id), title: str(f.title) },
              str(f.cover),
            ),
          ),
        ],
        page,
        count,
      );
    }
    case 'subscribed': {
      const d = await data(
        '/x/v3/fav/folder/collected/list',
        { up_mid: user?.mid, pn: page, ps: count, platform: 'web' },
        signal,
      );
      return {
        rows: list(d.list).map((f) =>
          folder(
            str(f.title),
            {
              kind: f.type === 21 ? 'season' : 'folder',
              id: num(f.id),
              mid: num(f.mid || record(f.upper).mid),
              title: str(f.title),
            },
            str(f.cover),
          ),
        ),
        more: !!d.has_more,
      };
    }
    case 'season':
      return pageOf(
        (
          await signed(
            '/x/polymer/web-space/seasons_archives_list',
            { season_id: id, mid: view.mid, page_num: page, page_size: count },
            signal,
          )
        ).archives,
        count,
      );
    case 'folder': {
      const d = await data(
        '/x/v3/fav/resource/list',
        { media_id: id, pn: page, ps: count, platform: 'web' },
        signal,
      );
      return pageOf(d.medias, count, Boolean(d.has_more));
    }
    case 'related': {
      const d = await related(id, signal);
      return localPage(d.map(archive), page, count);
    }
    case 'liveAreas': {
      const directory = await data('/room/v1/Area/getList', {}, signal, LIVE);
      const groups = list(directory.data);
      const parent = num(id);
      const entries = parent ? list(groups.find((g) => num(g.id) === parent)?.list) : groups;
      return localPage(
        entries
          .filter((e) => num(e.id) > 0 && str(e.name))
          .map((e) => {
            const title = str(e.name);
            const id = num(e.id);
            return folder(
              title,
              parent
                ? { kind: 'liveArea', id, mid: parent, title }
                : { kind: 'liveAreas', id, title },
            );
          }),
        page,
        count,
      );
    }
    case 'liveArea':
    case 'liveFollowing':
    case 'liveSearch': {
      if (kind === 'liveFollowing' && !user) throw Error('请先登录');
      const result =
        kind === 'liveSearch'
          ? await signed(
              '/x/web-interface/wbi/search/type',
              { search_type: 'live_room', keyword: term, page, page_size: count },
              signal,
            )
          : kind === 'liveArea'
            ? await data(
                '/room/v3/area/getRoomList',
                {
                  parent_area_id: view.mid,
                  area_id: id,
                  page,
                  page_size: count,
                  sort_type: 'online',
                },
                signal,
                LIVE,
              )
            : await data(
                '/xlive/web-ucenter/user/following',
                { page, page_size: count },
                signal,
                LIVE,
              );
      const rooms =
        kind === 'liveSearch'
          ? searchResults(result, 'live_room')
          : list(result.list || result.rooms || result.result);
      return {
        rows: rooms
          .map((v) => ({
            title: str(v.title).replace(/<\/?em[^>]*>/g, ''),
            roomId: num(v.roomid || v.room_id),
            author: str(v.uname),
            image: str(v.cover || v.user_cover || v.cover_from_user)
              .replace(/^\/\//, 'https://')
              .replace(/^http:/, 'https:'),
          }))
          .filter((v) => v.roomId),
        more: kind === 'liveSearch' ? page < num(result.numPages) : rooms.length >= count,
      };
    }
    case 'live': {
      const d = await data(
        '/xlive/web-interface/v1/webMain/getMoreRecList',
        { platform: 'web', page, page_size: count },
        signal,
        LIVE,
      );
      const rooms = list(d.list || d.recommend_room_list || d.room_list);
      return {
        rows: rooms
          .map((v) => ({
            roomId: num(v.roomid || v.room_id),
            title: str(v.title),
            image: str(v.cover || v.user_cover).replace(/^http:/, 'https:'),
            author: str(v.uname),
          }))
          .filter((v) => v.roomId),
        more: rooms.length >= count,
      };
    }
    default:
      throw Error('未知栏目');
  }
}
export async function searchWords(term: string, signal: AbortSignal) {
  if (!term) {
    const d = await data('/x/web-interface/search/square', { platform: 'web', limit: 6 }, signal);
    return list(record(d.trending).list).map((x) => str(x.keyword));
  }
  const d = await data(
    '/main/suggest',
    { func: 'suggest', suggest_type: 'accurate', sub_type: 'tag', main_ver: 'v1', term },
    signal,
    'https://s.search.bilibili.com',
  );
  return list(d.tag)
    .slice(0, 6)
    .map((x) => str(x.value));
}
