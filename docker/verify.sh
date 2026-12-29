#!/bin/sh
set -eu
pkg=$1
target=$2
version=$3
number=$4
vpt="$KEPLER_SDK_PATH/bin/tools/vpt"
"$vpt" validate --validate-third-party "$pkg"
"$vpt" info "$pkg"
out=$(mktemp -d)
trap 'rm -rf "$out"' EXIT
"$vpt" unpack "$pkg" -d "$out"
find "$out" -type f | sed "s|$out/||" | head -50
lib=$(find "$out" -name 'libbilicast.so')
test -f "$lib"
case "$target" in
  armv7) file "$lib" | grep 'ELF 32-bit.*ARM' ;;
  aarch64) file "$lib" | grep 'ELF 64-bit.*aarch64' ;;
  *) exit 2 ;;
esac
test -s "$(find "$out" -name index.bundle)"
test -s "$(find "$out" -name Dependency-notices.txt)"
