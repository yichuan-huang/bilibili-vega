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
set -- "$out"/*
test "$#" = 1
python3 docker/verify.py "$1" "$target" "$version" "$number"
