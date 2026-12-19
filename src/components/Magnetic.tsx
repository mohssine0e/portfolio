import { useEffect, useRef, type ReactNode } from 'react';

/**
 * Magnetic wrapper: the child is pulled toward the pointer with a soft spring
 * and springs back to center on leave. It also sets --mx/--my (relative to the
 * wrapper) so child elements can track the pointer, e.g. for button glow.
 * Off on touch devices and under prefers-reduced-motion.
 */
export function Magnetic({
  children,
  strength = 0.32,
  className = '',
}: {
  children: ReactNode;
  strength?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    // Same spring as a snappy UI spring: stiffness = 220 / 0.6, damping = 30
    const stiffness = 220 / 0.6;
    const damping = 30;
    let targetX = 0;
    let targetY = 0;
    let x = 0;
    let y = 0;
    let vx = 0;
    let vy = 0;
    let raf = 0;
    let last = 0;

    function frame(now: number) {
      const dt = Math.min(0.032, (now - (last || now)) / 1000) || 1 / 60;
      last = now;
      let remaining = dt;
      while (remaining > 0) {
        const step = Math.min(remaining, 1 / 120);
        vx += (stiffness * (targetX - x) - damping * vx) * step;
        vy += (stiffness * (targetY - y) - damping * vy) * step;
        x += vx * step;
        y += vy * step;
        remaining -= step;
      }
      el!.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;

      if (
        Math.abs(targetX - x) < 0.05 &&
        Math.abs(targetY - y) < 0.05 &&
        Math.abs(vx) < 0.05 &&
        Math.abs(vy) < 0.05
      ) {
        x = targetX;
        y = targetY;
        el!.style.transform = targetX || targetY ? `translate3d(${x}px, ${y}px, 0)` : '';
        raf = 0;
        last = 0;
        return;
      }
      raf = requestAnimationFrame(frame);
    }

    function start() {
      if (!raf) raf = requestAnimationFrame(frame);
    }

    function onMove(e: PointerEvent) {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      const rect = el!.getBoundingClientRect();
      // rect includes the current transform; subtract it to get the resting box
      const baseLeft = rect.left - x;
      const baseTop = rect.top - y;
      const cx = baseLeft + rect.width / 2;
      const cy = baseTop + rect.height / 2;
      targetX = (e.clientX - cx) * strength;
      targetY = (e.clientY - cy) * strength;
      el!.style.setProperty('--mx', `${e.clientX - baseLeft}px`);
      el!.style.setProperty('--my', `${e.clientY - baseTop}px`);
      start();
    }

    function onLeave() {
      targetX = 0;
      targetY = 0;
      el!.style.removeProperty('--mx');
      el!.style.removeProperty('--my');
      start();
    }

    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
    };
  }, [strength]);

  return (
    <div ref={ref} data-magnetic="" className={`inline-block will-change-transform ${className}`}>
      {children}
    </div>
  );
}
