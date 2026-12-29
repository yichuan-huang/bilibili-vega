import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Text, useMessage } from './presentation';
import { Button } from './controls';
import { data } from './api';
import { list, record, str, num } from './src/types';
import type { Item } from './src/types';
export function Comments({ item, s, close }: { item: Item; s: number; close: () => void }) {
  const t = useMessage();
  const [page, setPage] = useState(1),
    [root, setRoot] = useState(''),
    [rows, setRows] = useState<ReturnType<typeof list>>([]),
    [status, setStatus] = useState('load');
  useEffect(() => {
    const c = new AbortController();
    setStatus('load');
    setRows([]);
    data(
      root ? '/x/v2/reply/reply' : '/x/v2/reply',
      { type: 1, oid: item.aid, pn: page, ps: 10, ...(root ? { root } : { sort: 1 }) },
      c.signal,
    )
      .then((result) => {
        if (!c.signal.aborted) {
          const rows = list(result.replies);
          setRows(rows);
          setStatus(rows.length ? '' : 'noResults');
        }
      })
      .catch(() => {
        if (!c.signal.aborted) setStatus('unavailable');
      });
    return () => c.abort();
  }, [item.aid, page, root]);
  return (
    <View style={{ gap: 10 * s }}>
      <View style={{ flexDirection: 'row' }}>
        <Button
          preferred
          scale={s}
          onPress={() => {
            if (root) {
              setRoot('');
              setPage(1);
            } else close();
          }}
        >
          back
        </Button>
        {page > 1 && (
          <Button scale={s} onPress={() => setPage(page - 1)}>
            previous
          </Button>
        )}
        {rows.length === 10 && (
          <Button scale={s} onPress={() => setPage(page + 1)}>
            next
          </Button>
        )}
      </View>
      {!!status && <Text style={{ color: 'white' }}>{status}</Text>}
      {rows.map((v, i) => (
        <View key={i}>
          <Text literal numberOfLines={3} style={{ color: 'white', fontSize: 24 * s }}>
            {str(record(v.member).uname)} · {str(record(v.content).message)}
          </Text>
          {!root && num(v.rcount) > 0 && (
            <Button
              scale={s}
              onPress={() => {
                setRoot(str(v.rpid_str) || String(num(v.rpid)));
                setPage(1);
              }}
            >
              {t('reply')} {num(v.rcount)}
            </Button>
          )}
        </View>
      ))}
    </View>
  );
}
