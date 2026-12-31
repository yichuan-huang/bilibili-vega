// The viewer entry has no runtime import of this file. Keep each dependency
// lazy so opening the library does not initialize every player extension.
export const full = {
  get receiver(): typeof import('../cast/useReceiver') {
    return require('../cast/useReceiver');
  },
  get transport(): typeof import('../cast/receiver') {
    return require('../cast/receiver');
  },
  get metadata(): typeof import('../cast/metadata') {
    return require('../cast/metadata');
  },
  get progressive(): typeof import('./media/progressive') {
    return require('./media/progressive');
  },
  get seeks(): typeof import('./media/progressiveSeek') {
    return require('./media/progressiveSeek');
  },
  get chat(): typeof import('../liveChat') {
    return require('../liveChat');
  },
  get comments(): typeof import('../TimedComments') {
    return require('../TimedComments');
  },
  get masks(): typeof import('../MaskedComments') {
    return require('../MaskedComments');
  },
};
