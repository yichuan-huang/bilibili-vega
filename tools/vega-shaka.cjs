// Build adaptation for the pinned Amazon distribution. The SDK and its player
// remain in the local image. Only this change is part of the checkout.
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

if (require.main === module) {
  const file = path.resolve('lib/media/media_source_engine.js');
  writeFileSync(file, adapt(readFileSync(file, 'utf8')));
}

module.exports = { adapt, cancelOnClose };
