#!/bin/sh
# Run in the Linux check container. Each simulation leaves the real allocator alone.
set -eu
testdir=$(mktemp -d)
trap 'rm -rf "$testdir"' EXIT
g++ -std=c++17 -pthread -Wall -Wextra -Werror -O2 \
  native/LiveMemory.cpp tools/live-memory.test.cpp \
  -Wl,--wrap=pthread_create,--wrap=pthread_join \
  -Wl,--wrap=posix_memalign,--wrap=free,--wrap=malloc_trim \
  -o "$testdir/live-memory"
timeout 20 "$testdir/live-memory"
