import type Lenis from 'lenis';

/** Module-level handle so any overlay (modal, palette) can pause page scrolling. */
let instance: Lenis | null = null;

export function setLenis(lenis: Lenis | null) {
  instance = lenis;
}

export function stopScroll() {
  instance?.stop();
}

export function startScroll() {
  instance?.start();
}
