#pragma once

#include <malloc.h>

#ifdef BILI_VIEWER
#include "LiveMemory.h"
#endif
#include "generated/BiliMemorySpec.h"

namespace bilivega {
class BiliMemory final : public BiliMemorySpec {
 public:
  // Only return unused whole pages. The allocator may have none available.
  bool releaseFreePages([[maybe_unused]] bool afterLive) override {
    const bool trimmed = malloc_trim(0) != 0;
#ifdef BILI_VIEWER
    // Avoid starting workers if the ordinary trim found nothing to return.
    if (afterLive && trimmed) ReleaseIdleLivePages();
#endif
    return trimmed;
  }

  bool releaseIdleMediaFiles() override {
#ifdef BILI_VIEWER
    return ReleaseIdleMediaFiles();
#else
    return false;
#endif
  }
};
}  // namespace bilivega
