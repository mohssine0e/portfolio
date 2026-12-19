import { useEffect, useRef } from 'react';
import { play } from '../lib/sfx';

/** Plays the open sound when `open` turns true and the close sound when it turns false. */
export function useOpenCloseSound(open: boolean) {
  const wasOpen = useRef(false);
  useEffect(() => {
    if (open) {
      play('open');
    } else if (wasOpen.current) {
      play('close');
    }
    wasOpen.current = open;
  }, [open]);
}
