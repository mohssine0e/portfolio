import { useEffect } from 'react';
import { startScroll, stopScroll } from '../lib/lenis';

/** Locks page scroll (native + Lenis) while `active` is true. */
export function useScrollLock(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    stopScroll();
    return () => {
      document.body.style.overflow = prevOverflow;
      startScroll();
    };
  }, [active]);
}
