import { useSyncExternalStore } from 'react';
import { isSoundEnabled, subscribeSound } from '../lib/sfx';

/** Reactive view of the persisted sound on/off setting. */
export function useSoundEnabled(): boolean {
  return useSyncExternalStore(subscribeSound, isSoundEnabled, () => true);
}
