export const LENS_RADIUS = 150;

/** Live position and open state of the invert lens, shared with other overlays. */
export const lensState = { x: 0, y: 0, scale: 0, open: false };

type Listener = (open: boolean) => void;
const listeners = new Set<Listener>();

export function subscribeLensOpen(cb: Listener) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function setLensOpen(open: boolean) {
  lensState.open = open;
  listeners.forEach((cb) => cb(open));
}

type FrameListener = (now: number) => void;
const frameListeners = new Set<FrameListener>();

/** Called by the lens right after it paints, so overlays stay in the same frame. */
export function subscribeLensFrame(cb: FrameListener) {
  frameListeners.add(cb);
  return () => {
    frameListeners.delete(cb);
  };
}

export function notifyLensFrame(now: number) {
  frameListeners.forEach((cb) => cb(now));
}
