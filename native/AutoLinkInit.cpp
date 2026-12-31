#include <Kepler/turbomodule/KeplerTurboModuleRegistration.h>
#include "BiliMemory.h"
#ifndef BILI_VIEWER
#include "Cast.h"
#endif
extern "C" __attribute__((visibility("default"))) void autoLinkKeplerTurboModulesV1() noexcept {
#ifndef BILI_VIEWER
  KEPLER_REGISTER_TURBO_MODULE(bilicast, Cast);
#endif
  KEPLER_REGISTER_TURBO_MODULE(bilivega, BiliMemory);
}
