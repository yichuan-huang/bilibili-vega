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
g++ -std=c++17 -pthread -Wall -Wextra -Werror -O2 \
  native/LiveFiles.cpp tools/file-pages.test.cpp \
  -Wl,--wrap=fopen,--wrap=dl_iterate_phdr,--wrap=madvise \
  -Wl,--wrap=stat,--wrap=statvfs,--wrap=sysconf \
  -o "$testdir/file-pages"
timeout 20 "$testdir/file-pages"
