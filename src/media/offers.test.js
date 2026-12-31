const test = require('node:test');
const assert = require('node:assert/strict');
const { webQualities, qualityId, vodChoices } = require('./quality');
const { selectLivePlayback } = require('../../upstream/liveStream');

test('web quality IDs accept positive decimal integers only', () => {
  for (const bad of [
    null,
    {},
    false,
    0,
    -1,
    '0',
    '0x40',
    '16.5',
    '2e2',
    NaN,
    Infinity,
    Number.MAX_SAFE_INTEGER + 1,
  ]) {
    assert.equal(qualityId(bad), 0);
  }
  assert.equal(qualityId('80'), 80);
  assert.equal(qualityId(116), 116);
});

test('DASH uses web tier IDs, keeps descriptions aligned and never invents a playable track', () => {
  const { accept, support } = webQualities({
    accept_quality: [112, '80', null, 32, 32, 16],
    accept_description: ['Premium', 'Old label', 'Bad', 'SD', 'Duplicate', 'Low'],
    support_formats: [
      { quality: 80, new_description: '  Full HD  ' },
      { quality: 80, new_description: 'Second label' },
      { quality: 120, new_description: 'Not in this video' },
    ],
  });
  assert.deepEqual(accept, [112, 80, 32, 16]);
  assert.deepEqual(
    support.map((v) => v.new_description),
    ['Premium', 'Full HD', 'SD', 'Low'],
  );
  assert.deepEqual(vodChoices([32, 32, 16], support), [
    { q: 32, label: 'SD' },
    { q: 16, label: 'Low' },
  ]);
  assert.deepEqual(vodChoices([], support), []);
});

test('a partial web response can describe an unfamiliar quality without a local tier table', () => {
  const { accept, support } = webQualities({
    support_formats: [
      { quality: '137', description: 'Studio 50' },
      { quality: 0 },
      { quality: '50', display_desc: 'Half' },
    ],
  });
  assert.deepEqual(accept, []);
  assert.deepEqual(
    vodChoices([137, 50, -2], support).map((v) => v.label),
    ['Studio 50', 'Half'],
  );
  assert.deepEqual(vodChoices([77], [], [{ id: 77, width: 1400, height: 600 }]), [
    { q: 77, label: '1400 × 600' },
  ]);
  assert.deepEqual(webQualities({ accept_quality: null, support_formats: {} }), {
    accept: [],
    support: [],
  });
});

function line(codec_name, current_qn, accept_qn, host = 'one.invalid') {
  return {
    codec_name,
    current_qn,
    accept_qn,
    base_url: '/index.m3u8',
    url_info: [{ host: 'https://' + host, extra: '?example=1' }],
  };
}
function room(...format) {
  return {
    data: {
      playurl_info: {
        playurl: {
          g_qn_desc: [
            { qn: 30000, desc: 'Dolby' },
            { qn: 10000, desc: 'Original' },
            { qn: 400, desc: 'Blu-ray' },
            { qn: 250, desc: 'HD' },
          ],
          stream: [{ format }],
        },
      },
    },
  };
}

test('live menu uses valid HLS offers across supported codecs and selects the requested response', () => {
  const input = room(
    { format_name: 'flv', codec: [line('avc', 30000, [30000])] },
    {
      format_name: 'fmp4',
      codec: [
        line('avc', 250, [250, '250', 0, -1]),
        line('hevc', 400, [400, 250], 'two.invalid'),
        line('av1', 30000, [30000]),
      ],
    },
    {
      format_name: 'ts',
      codec: [
        line('avc', 10000, [10000, 250], 'three.invalid'),
        line('avc', 15000, [15000], 'bad host'),
      ],
    },
  );
  const hevc = (codec) => codec === 'hevc';
  const live = selectLivePlayback(input, 'fmp4', [], hevc, undefined, 400);
  assert.equal(live.url, 'https://two.invalid/index.m3u8?example=1');
  assert.equal(live.qn, 400);
  assert.deepEqual(live.accept, [
    { qn: 10000, label: 'Original' },
    { qn: 400, label: 'Blu-ray' },
    { qn: 250, label: 'HD' },
  ]);
  const original = selectLivePlayback(input, 'fmp4', [], hevc, undefined, 10000);
  assert.equal(original.format, 'ts');
  assert.equal(original.qn, 10000);
  assert.deepEqual(
    selectLivePlayback(input).accept.map((x) => x.qn),
    [10000, 250],
  );
});

test('a room with just a current tier offers that tier and no global shortcuts', () => {
  const input = room({ format_name: 'fmp4', codec: [line('avc', 250, undefined)] });
  assert.deepEqual(selectLivePlayback(input).accept, [{ qn: 250, label: 'HD' }]);
  assert.throws(
    () => selectLivePlayback(room({ format_name: 'flv', codec: [line('avc', 250, [250])] })),
    /No playable/,
  );
});
