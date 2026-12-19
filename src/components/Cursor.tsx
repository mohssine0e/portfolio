import { useEffect, useRef, useState } from 'react';

const INTERACTIVE = 'a, button, [role="button"], input, textarea, select, label, summary';

/**
 * Custom cursor accent: a thin ring with a dot inside that trails behind the
 * pointer. The native cursor stays visible. The ring grows over links and
 * buttons and shrinks a little on press. Off on touch devices and under
 * prefers-reduced-motion.
 */
export function Cursor() {
  const ringRef = useRef<HTMLDivElement>(null);
  const [enabled, setEnabled] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [pressed, setPressed] = useState(false);

  useEffect(() => {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    setEnabled(true);

    let targetX = -100;
    let targetY = -100;
    let ringX = -100;
    let ringY = -100;
    let raf = 0;
    let seen = false;

    function tick() {
      ringX += (targetX - ringX) * 0.2;
      ringY += (targetY - ringY) * 0.2;

      if (ringRef.current) ringRef.current.style.transform = `translate3d(${ringX}px, ${ringY}px, 0)`;

      const moving = Math.abs(targetX - ringX) > 0.2 || Math.abs(targetY - ringY) > 0.2;
      raf = moving ? requestAnimationFrame(tick) : 0;
    }

    function start() {
      if (!raf) raf = requestAnimationFrame(tick);
    }

    function show() {
      if (ringRef.current) ringRef.current.style.opacity = '1';
    }

    function hide() {
      if (ringRef.current) ringRef.current.style.opacity = '0';
    }

    function onMove(e: PointerEvent) {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      targetX = e.clientX;
      targetY = e.clientY;
      if (!seen) {
        seen = true;
        ringX = targetX;
        ringY = targetY;
        show();
      }
      start();
    }

    function onOver(e: PointerEvent) {
      const target = e.target instanceof Element ? e.target : null;
      setHovering(!!target?.closest(INTERACTIVE));
    }

    function onDown() {
      setPressed(true);
    }

    function onUp() {
      setPressed(false);
    }

    function onLeaveDoc() {
      seen = false;
      hide();
    }

    function onEnterDoc() {
      if (seen) show();
    }

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerover', onOver, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    document.documentElement.addEventListener('mouseleave', onLeaveDoc);
    document.documentElement.addEventListener('mouseenter', onEnterDoc);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerover', onOver);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      document.documentElement.removeEventListener('mouseleave', onLeaveDoc);
      document.documentElement.removeEventListener('mouseenter', onEnterDoc);
    };
  }, []);

  if (!enabled) return null;

  const ringScale = pressed ? (hovering ? 'scale-[1.1]' : 'scale-90') : hovering ? 'scale-[1.55]' : 'scale-100';

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[300]">
      <div ref={ringRef} className="fixed top-0 left-0 opacity-0 will-change-transform">
        <div
          className={`relative grid h-9 w-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border transition-[scale,border-color,background-color] duration-200 ease-out ${ringScale} ${
            hovering ? 'border-accent bg-accent/10' : 'border-accent/60 bg-transparent'
          }`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-accent shadow-[0_0_6px_rgba(0,229,160,0.8)]" />
        </div>
      </div>
    </div>
  );
}
