#!/bin/sh
set -eu
target=${VEGA_TARGET:-armv7}
case "$target" in armv7|aarch64) ;; *) echo "Unsupported target" >&2; exit 2;; esac
export VEGA_PROFILE=${VEGA_PROFILE:-full}
case "$VEGA_PROFILE" in
  full)
    name=bilibili-vega
    number=${BUILD_NUMBER:-179}
    ;;
  viewer)
    name=bilibili-vega-viewer
    number=${BUILD_NUMBER:-178}
    ;;
  *) echo "Unsupported build profile" >&2; exit 2 ;;
esac
export KEPLER_SDK_PATH="$(vega -v --json | jq -er .sdkPath)"
test "${KEPLER_SDK_PATH##*/}" = 2.0.15159
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
tar --exclude=.git --exclude=node_modules --exclude=dist --exclude=build --exclude=buildinfo.json \
  --exclude=CMakeUserPresets.json --exclude=src/media/polyfills --exclude=src/media/shaka.js \
  --exclude=assets/raw/Dependency-notices.txt --exclude=.env\* --exclude=.measure-memory -cf - . | tar -xf - -C "$work"
cd "$work"
npm ci --ignore-scripts --no-audit --no-fund
if [ "$VEGA_PROFILE" = viewer ]; then
  node tools/stage-viewer.cjs
fi
# FastImage ships the view and its TurboModule in the same library. Install
# only the view alias for this target without enabling package scripts.
(
  cd "node_modules/@amazon-devices/react-native-fast-image/dist/kepler/$target-release/lib"
  test -f libkeplerscript-stable-fast-image-app-lib-8.so
  ln -s libkeplerscript-stable-fast-image-app-lib-8.so com.amazon.kepler.uitoolkit.react.fastimageapp.so
)
npm run typecheck
npm run prepare-player -- "$SHAKA_REL_DIR"
npm run prebuild
if [ "$VEGA_PROFILE" = viewer ]; then
  # Vega also scans installed packages for native libraries. Keep SVG through
  # type checking and license generation, then exclude it from that scan.
  rm -r -- "$work/node_modules/@amazon-devices/react-native-svg"
fi
version=$(node -p 'require("./package.json").version')
node_modules/.bin/react-native build-vega --build-type Release --target "$target" --build-number "$number" --build-version "$version"
set -- "build/$target-release/"*.vpkg
test "$#" = 1
test -s "$1"
sh docker/verify.sh "$1" "$target" "$version" "$number"
name="$name-$version-$number-$target.vpkg"
cp "$1" "/output/$name"
cd /output
sha256sum "$name" > "$name.sha256"
sha256sum -c "$name.sha256"
cat "$name.sha256"
