import type { KeplerTurboModule } from '@amazon-devices/keplerscript-turbomodule-api';
import { TurboModuleRegistry } from '@amazon-devices/keplerscript-turbomodule-api';

export interface Spec extends KeplerTurboModule {
  releaseFreePages(afterLive: boolean): boolean;
  releaseIdleMediaFiles(): boolean;
}

export default TurboModuleRegistry.getEnforcing<Spec>('BiliMemory');
