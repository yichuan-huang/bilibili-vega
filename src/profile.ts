import { full } from './features';

// A packaging choice, fixed before React mounts or reads saved preferences.
export const extras: typeof full | null = full;
