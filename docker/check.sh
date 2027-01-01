#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
git diff --check
git diff --cached --check
docker compose config --quiet
docker compose run --rm -T check sh -ec '
  work=$(mktemp -d)
  tar --exclude=.git --exclude=node_modules --exclude=dist --exclude=build --exclude=src/media/shaka.js --exclude=src/media/polyfills -cf - . | tar -xf - -C "$work"
  cd "$work"
  npm ci --ignore-scripts --no-audit --no-fund
  npm run typecheck --if-present
  npm run format:check --if-present
  npm test
  npm run test:client
  npm run test:soak
  sh tools/check-live-memory.sh
  export VEGA_PROFILE=viewer
  node tools/stage-viewer.cjs
  npm run typecheck
  npm run test:viewer
'
