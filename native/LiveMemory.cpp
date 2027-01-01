#include "LiveMemory.h"

#include <malloc.h>
#include <pthread.h>
#include <stdlib.h>

#include <chrono>
#include <condition_variable>
#include <mutex>

namespace bilivega {
namespace {
using Clock = std::chrono::steady_clock;

constexpr unsigned kMaxWorkers = 16;
constexpr unsigned kBlocks = 4;
constexpr size_t kAlignment = 1024 * 1024;
constexpr size_t kStackBytes = 256 * 1024;
constexpr auto kStartWindow = std::chrono::milliseconds(10);

// A small aligned allocation can move free space at the end of an arena
// into a bin visible to malloc_trim. Only the allocator may release pages.
// Each worker owns its blocks through the trim, then frees them before exit.
struct Batch {
  std::mutex mutex;
  std::condition_variable ready;
  std::condition_variable release;
  unsigned arrived = 0;
  bool done = false;
  const Clock::time_point deadline = Clock::now() + kStartWindow;
};

void* HoldBlocks(void* context) {
  auto& batch = *static_cast<Batch*>(context);
  void* blocks[kBlocks]{};
  for (auto& block : blocks) {
    if (Clock::now() >= batch.deadline ||
        posix_memalign(&block, kAlignment, 64)) {
      break;
    }
  }
  {
    std::unique_lock<std::mutex> lock(batch.mutex);
    ++batch.arrived;
    batch.ready.notify_one();
    batch.release.wait(lock, [&] { return batch.done; });
  }
  for (void* block : blocks) free(block);
  return nullptr;
}
}  // namespace

void ReleaseIdleLivePages() {
  pthread_attr_t attr;
  if (pthread_attr_init(&attr) != 0) return;
  pthread_t workers[kMaxWorkers];
  unsigned started = 0;
  Batch batch;
  if (pthread_attr_setstacksize(&attr, kStackBytes) == 0) {
    while (started < kMaxWorkers && Clock::now() < batch.deadline) {
      if (pthread_create(&workers[started], &attr, HoldBlocks, &batch)) break;
      ++started;
    }
  }
  pthread_attr_destroy(&attr);
  if (!started) return;

  // Always release and join the workers that started, including on timeout.
  {
    std::unique_lock<std::mutex> lock(batch.mutex);
    if (batch.ready.wait_until(lock, batch.deadline,
                               [&] { return batch.arrived == started; })) {
      malloc_trim(0);
    }
    batch.done = true;
  }
  batch.release.notify_all();
  for (unsigned i = 0; i < started; ++i) pthread_join(workers[i], nullptr);
  malloc_trim(0);
}
}  // namespace bilivega
