#include <link.h>
#include <sys/mman.h>
#include <sys/stat.h>
#include <sys/statvfs.h>
#include <sys/sysmacros.h>
#include <unistd.h>

#include <chrono>
#include <cstdint>
#include <cstdio>
#include <cstring>
#include <iterator>
#include <limits>

#include "LiveMemory.h"

namespace bilivega {
namespace {
using Clock = std::chrono::steady_clock;
using Address = unsigned long;
using FileValue = unsigned long long;
static_assert(sizeof(Address) == sizeof(uintptr_t));
constexpr size_t kByteLimit = 64 * 1024 * 1024;
// A busy simulator can spend over 32 ms on half the mapping read at Home.
constexpr auto kTimeLimit = std::chrono::milliseconds(75);

// A name only nominates a library. The file, mapping and program header
// must independently agree before we ask the kernel to release any pages.
bool MediaLibrary(const char* path) {
  if (!path || *path != '/') return false;
  const char* name = strrchr(path, '/') + 1;
  const char* suffix = strstr(name, ".so");
  if (!suffix) return false;
  suffix += 3;
  while (*suffix == '.') {
    ++suffix;
    const auto digits = strspn(suffix, "0123456789");
    if (!digits) return false;
    suffix += digits;
  }
  if (*suffix && strcmp(suffix, "\n")) return false;
  for (auto part :
       {"cdm", "widevine", "playready", "fairplay", "drm", "crypt", "secure"}) {
    if (strcasestr(name, part)) return false;
  }
  for (auto part :
       {"libgst",   "gstreamer",   "avcodec",   "avformat",   "avutil",
        "avfilter", "codec",       "ffmpeg",    "swresample", "swscale",
        "libopus",  "libvpx",      "libvorbis", "libogg",     "libdav1",
        "libaom",   "libmpg",      "x264",      "x265",       "libwebrtc",
        "libflac",  "libopenh264", "video",     "audio",      "media"}) {
    if (strcasestr(name, part)) return true;
  }
  return false;
}

struct Mapping {
  Address start = 0, end = 0;
  FileValue offset = 0, inode = 0;
  unsigned deviceMajor = 0, deviceMinor = 0, flags = 0;

  bool Parse(const char* line, Address page) {
    if (!strstr(line, ".so")) return false;
    char mode[5]{};
    int path = 0;
    if (sscanf(line, "%lx-%lx %4s %llx %x:%x %llu %n", &start, &end, mode,
               &offset, &deviceMajor, &deviceMinor, &inode, &path) != 7 ||
        !path || !start || start >= end || !inode ||
        ((start | end | offset) & (page - 1)) != 0)
      return false;
    if (!strcmp(mode, "r--p"))
      flags = PF_R;
    else if (!strcmp(mode, "r-xp"))
      flags = PF_R | PF_X;
    else
      return false;
    return MediaLibrary(line + path);
  }
};

// MADV_DONTNEED would lose changes to a private copy. Reject the entire
// mapping on missing, duplicate, nonzero or unrecognized field values.
constexpr const char* kRequired[] = {
    "Anonymous:", "Private_Dirty:", "Shared_Dirty:", "Locked:", "Swap:"};
constexpr unsigned kAllFields = (1u << std::size(kRequired)) - 1;

bool ReadField(const char* line, unsigned& seen) {
  for (size_t i = 0; i < std::size(kRequired); ++i) {
    const size_t length = strlen(kRequired[i]);
    if (strncmp(line, kRequired[i], length)) continue;
    const char* value = line + length;
    value += strspn(value, " \t");
    const unsigned bit = 1u << i;
    if ((seen & bit) || strcmp(value, "0 kB\n")) return false;
    seen |= bit;
    break;
  }
  return true;
}

struct Batch {
  const Address page;
  const Clock::time_point deadline = Clock::now() + kTimeLimit;
  Mapping entries[128]{};
  size_t count = 0;
  size_t remaining = kByteLimit;
  bool accepted = false;

  bool ReadMappings(FILE* file) {
    char line[1024];
    Mapping current;
    unsigned fields = 0;
    bool candidate = false;
    unsigned lines = 0;
    while (fgets(line, sizeof line, file)) {
      if (!strchr(line, '\n')) return false;
      if (++lines % 512 == 0 && Clock::now() >= deadline) return false;
      const auto digits = strspn(line, "0123456789abcdefABCDEF");
      if (digits && line[digits] == '-') {
        if (candidate && fields == kAllFields) entries[count++] = current;
        if (count == std::size(entries)) return true;
        fields = 0;
        candidate = current.Parse(line, page);
      } else if (candidate) {
        candidate = ReadField(line, fields);
      }
    }
    if (candidate && fields == kAllFields) entries[count++] = current;
    return !ferror(file) && feof(file) && count;
  }

  using Segment = ElfW(Phdr);
  void VisitLoad(Address base, const Segment& load, const struct stat& file) {
    constexpr Address top = std::numeric_limits<Address>::max();
    const FileValue size = file.st_size;
    if (load.p_type != PT_LOAD ||
        (load.p_flags != PF_R && load.p_flags != (PF_R | PF_X)) ||
        !load.p_filesz || load.p_filesz != load.p_memsz ||
        load.p_vaddr > top - base || load.p_offset > size ||
        load.p_filesz > size - load.p_offset)
      return;

    // Round inward to exclude both boundary pages shared with other loads.
    const Address begin = base + load.p_vaddr;
    if (!begin || load.p_filesz > top - begin || top - begin < page) return;
    const Address first = (begin + page - 1) & ~(page - 1);
    const Address end = (begin + load.p_filesz) & ~(page - 1);
    if (end <= first || end - first > remaining) return;
    const FileValue offset = FileValue(load.p_offset) + (first - begin);
    for (size_t i = 0; i < count; ++i) {
      const auto& map = entries[i];
      if (first < map.start || end > map.end || map.flags != load.p_flags ||
          map.inode != file.st_ino || map.deviceMajor != major(file.st_dev) ||
          map.deviceMinor != minor(file.st_dev) || map.offset > offset ||
          first - map.start != offset - map.offset)
        continue;
      remaining -= end - first;
      void* address = reinterpret_cast<void*>(first);
      if (madvise(address, end - first, MADV_DONTNEED) == 0) accepted = true;
      return;
    }
  }
};

int VisitLibrary(dl_phdr_info* info, size_t, void* context) {
  auto& batch = *static_cast<Batch*>(context);
  if (!batch.remaining || Clock::now() >= batch.deadline) return 1;
  if (!info->dlpi_phdr || !MediaLibrary(info->dlpi_name)) return 0;
  // Take the snapshot once inside the loader walk. Never cache addresses
  // across walks or apply advice to a stale list after returning from it.
  if (!batch.count) {
    FILE* file = fopen("/proc/self/smaps", "r");
    if (!file) return 1;
    const bool valid = batch.ReadMappings(file);
    if (fclose(file) || !valid) return 1;
  }
  struct stat file{};
  struct statvfs mount{};
  if (stat(info->dlpi_name, &file) || !S_ISREG(file.st_mode) ||
      file.st_size <= 0 || statvfs(info->dlpi_name, &mount) ||
      !(mount.f_flag & ST_RDONLY))
    return 0;
  for (size_t j = 0; j < info->dlpi_phnum; ++j) {
    if (Clock::now() >= batch.deadline) return 1;
    batch.VisitLoad(info->dlpi_addr, info->dlpi_phdr[j], file);
  }
  return 0;
}
}  // namespace

bool ReleaseIdleMediaFiles() {
  const long page = sysconf(_SC_PAGESIZE);
  if (page <= 0 || (page & (page - 1))) return false;
  Batch batch{static_cast<Address>(page)};
  dl_iterate_phdr(VisitLibrary, &batch);
  return batch.accepted;
}
}  // namespace bilivega
