#pragma once

#include <malloc.h>

#include "generated/BiliMemorySpec.h"

namespace bilivega {
class BiliMemory final : public BiliMemorySpec {
 public:
  // Only return unused whole pages. The allocator may have none available.
  bool releaseFreePages() override { return malloc_trim(0) != 0; }
};
}  // namespace bilivega
