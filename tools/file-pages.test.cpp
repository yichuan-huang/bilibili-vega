// Linker wrappers supply synthetic mapping records. No real pages are released.
#include <assert.h>
#include <link.h>
#include <sys/mman.h>
#include <sys/stat.h>
#include <sys/statvfs.h>
#include <sys/sysmacros.h>
#include <unistd.h>

#include <cstdint>
#include <cstdio>
#include <cstring>
#include <limits>
#include <string>

#include "../native/LiveMemory.h"

namespace {
constexpr uintptr_t kBase = 0x100000;
constexpr size_t kPage = 4096;
constexpr auto kLibrary = "/readonly/libgstvideo-1.0.so.0";
const char* name;
std::string input;
ElfW(Phdr) load;
unsigned visits;
unsigned requests;
bool maps, readonly, fail, available;
long page;
bool regular, mountKnown;
off_t fileSize;
useconds_t readDelay;

void Reset() {
  name = kLibrary;
  maps = readonly = available = true;
  regular = mountKnown = true;
  page = kPage;
  fileSize = 8 * kPage;
  readDelay = 0;
  fail = false;
  input =
      "102000-108000 r-xp 00001000 08:01 42        "
      "/readonly/libgstvideo-1.0.so.0\n"
      "Size:                 24 kB\n"
      "Shared_Dirty:           0 kB\n"
      "Private_Dirty:          0 kB\n"
      "Anonymous:              0 kB\n"
      "Swap:                   0 kB\n"
      "Locked:                 0 kB\n";
  load = {};
  load.p_type = PT_LOAD;
  load.p_vaddr = 2 * kPage + 128;
  load.p_offset = kPage + 128;
  load.p_filesz = load.p_memsz = 5 * kPage;
  load.p_flags = PF_R | PF_X;
  visits = requests = 0;
}
void Replace(const char* src, const char* dest) {
  auto i = input.find(src);
  assert(i != std::string::npos);
  input.replace(i, strlen(src), dest);
}
void Check(unsigned calls) {
  bool result = bilivega::ReleaseIdleMediaFiles();
  assert(requests == calls);
  assert(result == (calls && !fail));
  assert(visits <= 1);
}
template <typename Change>
void Reject(Change change) {
  Reset();
  change();
  Check(0);
}
}  // namespace

extern "C" {
FILE* __wrap_fopen(const char* path, const char* mode) {
  assert(!strcmp(path, "/proc/self/smaps") && !strcmp(mode, "r"));
  if (readDelay) usleep(readDelay);
  return maps ? fmemopen(input.data(), input.size(), "r") : nullptr;
}
int __wrap_dl_iterate_phdr(int (*callback)(dl_phdr_info*, size_t, void*),
                           void* ptr) {
  ++visits;
  dl_phdr_info info{};
  info.dlpi_name = name;
  info.dlpi_addr = kBase;
  info.dlpi_phdr = &load;
  info.dlpi_phnum = 1;
  return callback(&info, sizeof(info), ptr);
}
int __wrap_stat(const char* path, struct stat* stat) {
  assert(!strcmp(path, name));
  if (!available) return -1;
  *stat = {};
  stat->st_mode = (regular ? S_IFREG : S_IFDIR) | 0444;
  stat->st_size = fileSize;
  stat->st_ino = 42;
  stat->st_dev = makedev(8, 1);
  return 0;
}
int __wrap_statvfs(const char* path, struct statvfs* fs) {
  assert(!strcmp(path, name));
  if (!mountKnown) return -1;
  *fs = {};
  fs->f_flag = readonly ? ST_RDONLY : 0;
  return 0;
}
long __wrap_sysconf(int what) {
  assert(what == _SC_PAGESIZE);
  return page;
}
int __wrap_madvise(void* ptr, size_t size, int how) {
  ++requests;
  assert(how == MADV_DONTNEED);
  assert(ptr == reinterpret_cast<void*>(kBase + 3 * kPage));
  assert(size == 4 * kPage);
  return fail ? -1 : 0;
}
}

int main() {
  Reset();
  Check(1);
  Reset();
  fail = true;
  Check(1);
  // A traced Home took 32 ms partway through the mapping read.
  Reset();
  readDelay = 33000;
  Check(1);
  Reject([] { readDelay = 100000; });
  Reject([] { maps = false; });
  Reject([] { page = -1; });
  Reject([] { page = 0; });
  Reject([] { page = 3072; });
  Reject([] { readonly = false; });
  Reject([] { regular = false; });
  Reject([] { mountKnown = false; });
  Reject([] { fileSize = 6 * kPage; });
  Reject([] { fileSize = -1; });
  Reject([] { available = false; });
  Reject([] { load.p_type = PT_NOTE; });
  Reject([] { load.p_flags |= PF_W; });
  Reject([] { load.p_memsz++; });
  Reject([] { load.p_filesz = load.p_memsz = 1; });
  Reject([] { load.p_vaddr = std::numeric_limits<ElfW(Addr)>::max(); });
  Reject([] {
    load.p_filesz = load.p_memsz = std::numeric_limits<ElfW(Addr)>::max();
  });
  Reject([] { load.p_offset = std::numeric_limits<ElfW(Off)>::max(); });
  Reject([] { load.p_offset++; });
  Reject([] { name = "/lib/libc.so.6"; });
  Reject([] { name = "libgstvideo-1.0.so.0"; });
  for (auto path : {"/lib/libgstdrm.so", "/lib/libGSTCDM.so",
                    "/lib/libMediaWidevine.so", "/lib/libMediaCrypto.so",
                    "/lib/libPlayReadyCodec.so", "/lib/libFairPlayVideo.so",
                    "/lib/libsecureVideo.so", "/lib/libgst.so.bak"}) {
    Reset();
    name = path;
    Check(0);
  }
  Reject([] { name = nullptr; });
  Reject([] { Replace("r-xp", "r--p"); });
  Reset();
  Replace("r-xp", "r--p");
  load.p_flags = PF_R;
  Check(1);
  for (auto v : {"rwxp", "rw-p", "r-xs", "---p", "--xp"}) {
    Reset();
    Replace("r-xp", v);
    Check(0);
  }
  for (auto v :
       {"Shared_Dirty:", "Private_Dirty:", "Anonymous:", "Swap:", "Locked:"}) {
    Reset();
    auto n = input.find("0 kB", input.find(v));
    assert(n != std::string::npos);
    input[n] = '4';
    Check(0);
    Reset();
    Replace(v, "Unavailable:");
    Check(0);
  }
  Reject([] { input += "Anonymous:   0 kB\n"; });
  Reject([] { input += std::string(2048, 'A') + "\n"; });
  Reject([] { input += "108000-10a000 r--p 00000000 00:00 0 [vdso]"; });
  Reject([] { Replace("0 kB", "0 bytes"); });
  Reject([] { Replace(".so.0\n", ".so.0 (deleted)\n"); });
  Reject([] { Replace("102000", "102001"); });
  Reject([] { Replace("08:01", "09:01"); });
  Reject([] { input.pop_back(); });
  Reject([] { Replace("08:01", "08:02"); });
  Reject([] { Replace(" 42 ", " 43 "); });
  Reject([] { Replace("00001000", "00000000"); });
  Reject([] { Replace("108000", "106000"); });
  Reject([] { Replace("/readonly/libgstvideo-1.0.so.0", "[heap]"); });
  Reset();
  input = "90000-92000 rw-p 00000000 00:00 0 [heap]\n" + input +
          "109000-10a000 rw-p 00000000 00:00 0 [heap]\n";
  Check(1);
  Reset();
  input =
      "90000-92000 r-xp 00000000 08:01 42 /readonly/libgstvideo-1.0.so.0\n"
      "Private_Dirty: 4 kB\n" +
      input;
  Check(1);
  Reset();
  input =
      "102000-108000 r-xp 00001000 08:01 42 /readonly/libgstvideo-1.0.so.0\n"
      "Shared_Dirty: 0 kB\nPrivate_Dirty: 0 kB\n"
      "109000-110000 r-xp 00001000 08:01 42 /readonly/libgstvideo-1.0.so.0\n"
      "Anonymous: 0 kB\nSwap: 0 kB\nLocked: 0 kB\n";
  Check(0);
  std::puts("Viewer idle media file checks passed.");
}
