const test = require('node:test');
const assert = require('node:assert/strict');

test('Home before first playback needs no native video module', async () => {
  // This test runs without the TV mocks. Loading the SDK on Node would fail.
  const { pendingMediaRelease, releaseForBackground } = require('./lifetime');
  const idle = pendingMediaRelease();
  releaseForBackground();
  releaseForBackground();
  assert.equal(pendingMediaRelease(), idle);
  await idle;
});
