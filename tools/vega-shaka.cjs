// Build adaptation for the pinned Amazon distribution. The SDK and its player
// remain in the local image. Only the adaptations are part of the checkout.
const { createHash } = require('node:crypto');
const { readFileSync, writeFileSync } = require('node:fs');
const path = require('node:path');

const expected = '64f72f73227868804e5cbb4ca713a0b8e6b8bd4abeb78ad065095c0e4a1ac8b0';
const anchor = '    await Promise.all(cleanup);';

// Shaka has already rejected the queued work and is waiting on the first
// operation on each track. Vega drops its event route during native teardown.
// Run only during destruction. Live sources still complete through updateend.
function cancelOnClose(source, queues, events, failure) {
  if (!source) return;
  const cancel = () => {
    for (const queue of queues.values()) {
      const pending = queue.shift();
      if (pending) pending.p.reject(failure());
    }
  };
  if (source.readyState === 'closed') cancel();
  else events.listenOnce(source, 'sourceclose', cancel);
}

function adapt(input) {
  if (createHash('sha256').update(input).digest('hex') !== expected)
    throw Error('Unexpected Shaka media source engine. Review the Vega close handler.');
  const i = input.indexOf(anchor);
  if (i < 0 || input.lastIndexOf(anchor) !== i) throw Error('Ambiguous Shaka teardown location');
  // Compile the same function exercised by the host tests. Closure renames
  // internal fields together with the rest of the player.
  const change = [
    '    // Modified by BiliTV Vega to cancel pending updates on source close.',
    '    (' + cancelOnClose.toString() + ')(this.mediaSource_, this.queues_,',
    '        this.eventManager_, () => shaka.util.Destroyer.destroyedError());',
    '',
  ].join('\n');
  return input.slice(0, i) + change + input.slice(i);
}

// A normal load waits for the manifest or a terminal result while holding
// the player's load lock. Ignoring an abort leaves detach waiting forever.
function settleCancellation(preload, attached, result, error) {
  if (!preload && attached) result.reject(error);
}

function adaptPreload(input) {
  const digest = '6ddd659244e91ee4e0289f1b4748880b2a2b461741e92ab6b68ccabe20f787a9';
  if (createHash('sha256').update(input).digest('hex') !== digest)
    throw Error('Unexpected Shaka preload manager. Review the foreground cancellation path.');
  const end = '          this.successPromise_.reject(error);\n        }';
  const i = input.indexOf(end);
  if (i < 0 || input.lastIndexOf(end) !== i)
    throw Error('Ambiguous Shaka preload failure location');
  const change = [
    ' else {',
    '          // Modified by BiliTV Vega to release canceled foreground loads.',
    '          (' + settleCancellation.toString() + ')(this.isPreload_,',
    '              this.hasBeenAttached_, this.successPromise_, error);',
    '        }',
  ].join('\n');
  return input.slice(0, i + end.length) + change + input.slice(i + end.length);
}

// HLS refreshes replace segment objects in the sliding index. Preserve the
// original operation only for the identical complete fragment in this stream.
function matchPrefetch(pending, current) {
  if (pending.has(current) || !current.initSegmentReference) return;
  const complete = (ref) =>
    !ref.aesKey && !ref.isPreload() && !ref.isPartial() && !ref.hasPartialSegments();
  if (!complete(current)) return;
  for (const prior of pending.keys()) {
    if (
      prior.startTime !== current.startTime ||
      prior.endTime !== current.endTime ||
      prior.discontinuitySequence !== current.discontinuitySequence ||
      prior.initSegmentReference !== current.initSegmentReference ||
      prior.startByte !== current.startByte ||
      prior.endByte !== current.endByte ||
      prior.getStatus() !== current.getStatus() ||
      !complete(prior)
    )
      continue;
    const before = prior.getUris();
    const after = current.getUris();
    if (before.length !== 1 || after.length !== 1 || !after[0] || before[0] !== after[0]) continue;
    const operation = pending.get(prior);
    if (!operation) continue;
    pending.delete(prior);
    pending.set(current, operation);
    return;
  }
}

function adaptPrefetch(input) {
  const digest = '3aab5ec2590db8db2505f10ce75ec28ff34c5dfc3f6f17e456095cee47d9afab';
  if (createHash('sha256').update(input).digest('hex') !== digest)
    throw Error('Unexpected Shaka prefetch implementation. Review HLS refresh handling.');
  const anchor = '    if (prefetchMap.has(reference)) {';
  const i = input.indexOf(anchor);
  if (i < 0 || input.lastIndexOf(anchor) !== i)
    throw Error('Ambiguous Shaka segment lookup location');
  const change = [
    '    // Modified by BiliTV Vega to reuse requests across HLS refreshes.',
    '    if (reference instanceof shaka.media.SegmentReference) {',
    '      (' + matchPrefetch.toString() + ')(this.segmentPrefetchMap_, reference);',
    '    }',
    '',
  ].join('\n');
  return input.slice(0, i) + change + input.slice(i);
}

if (require.main === module) {
  const file = path.resolve('lib/media/media_source_engine.js');
  const preload = path.resolve('lib/media/preload_manager.js');
  const prefetch = path.resolve('lib/media/segment_prefetch.js');
  const segments = adaptPrefetch(readFileSync(prefetch, 'utf8'));
  const mediaSource = adapt(readFileSync(file, 'utf8'));
  const manager = adaptPreload(readFileSync(preload, 'utf8'));
  writeFileSync(file, mediaSource);
  writeFileSync(preload, manager);
  writeFileSync(prefetch, segments);
}

module.exports = {
  adapt,
  adaptPreload,
  adaptPrefetch,
  cancelOnClose,
  matchPrefetch,
  settleCancellation,
};
