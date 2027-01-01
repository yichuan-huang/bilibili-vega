// Linux host checks. Linker wrappers simulate failures without patching Vega.
#include <assert.h>
#include <errno.h>
#include <malloc.h>
#include <pthread.h>
#include <stdint.h>
#include <stdlib.h>
#include <unistd.h>

#include <atomic>
#include <cstdio>

#include "../native/LiveMemory.h"

namespace {
constexpr size_t kMiB = 1024 * 1024;
unsigned created;
unsigned joined;
unsigned attempts;
unsigned fail_after;
unsigned trims;
bool refuse_blocks;
bool slow_start;
std::atomic<unsigned> requests;
std::atomic<unsigned> allocated;
std::atomic<unsigned> freed;

void Reset() {
  created = joined = attempts = trims = 0;
  requests = allocated = freed = 0;
  fail_after = 100;
  refuse_blocks = slow_start = false;
}

void Check(unsigned maximum) {
  bilivega::ReleaseIdleLivePages();
  assert(created <= maximum && joined == created);
  assert(requests <= created * 4 && allocated == freed);
  assert(trims <= 2 && (!created || trims > 0));
}
}  // namespace

extern "C" {
int __real_pthread_create(pthread_t*, const pthread_attr_t*, void* (*)(void*),
                          void*);
int __real_pthread_join(pthread_t, void**);
void __real_free(void*);

int __wrap_pthread_create(pthread_t* thread, const pthread_attr_t* attr,
                          void* (*fn)(void*), void* arg) {
  size_t size = 0;
  assert(!pthread_attr_getstacksize(attr, &size) && size <= 256 * 1024);
  ++attempts;
  if (created == fail_after) return EAGAIN;
  const int error = __real_pthread_create(thread, attr, fn, arg);
  if (!error) ++created;
  return error;
}

int __wrap_pthread_join(pthread_t thread, void** result) {
  const int error = __real_pthread_join(thread, result);
  assert(!error);
  ++joined;
  return error;
}

int __wrap_posix_memalign(void** ptr, size_t alignment, size_t bytes) {
  assert(alignment == kMiB && bytes == 64);
  ++requests;
  if (refuse_blocks) return ENOMEM;
  if (slow_start) usleep(30000);
  // The test checks ownership and lifetime, not glibc's allocation layout.
  *ptr = malloc(bytes);
  if (!*ptr) return ENOMEM;
  ++allocated;
  return 0;
}

void __wrap_free(void* block) {
  if (block) ++freed;
  __real_free(block);
}

int __wrap_malloc_trim(size_t pad) {
  assert(pad == 0);
  ++trims;
  if (joined == created) assert(allocated == freed);
  return 1;
}
}

int main() {
  Reset();
  Check(16);
  assert(created && allocated && trims);

  Reset();
  fail_after = 0;
  Check(0);
  assert(attempts == 1 && !trims);

  Reset();
  fail_after = 3;
  Check(3);
  assert(created && attempts <= 4);

  Reset();
  refuse_blocks = true;
  Check(16);
  assert(created && !allocated);

  Reset();
  slow_start = true;
  Check(16);
  assert(created && joined == created);

  for (unsigned i = 0; i < 12; ++i) {
    Reset();
    Check(16);
  }
  std::puts("Viewer native cleanup limits and release checks passed.");
}
