#pragma once

namespace bilivega {
// Best effort, only after the last viewer live player has been retired.
void ReleaseIdleLivePages();

// Request reloadable library pages only while the viewer is in background.
bool ReleaseIdleMediaFiles();
}  // namespace bilivega
