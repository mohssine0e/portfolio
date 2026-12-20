import { useEffect, useRef, useState } from 'react';
import { play } from '../lib/sfx';
import { lensState, notifyLensFrame, setLensOpen } from '../lib/lensState';

const SKIP = 'input, textarea, select, [contenteditable="true"], [data-no-lens], [data-ascii-intro]';

// scope tick marks around the lens ring (every 6 degrees, longer every 30)
const TICKS = Array.from({ length: 60 }, (_, i) => {
  const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
  const r0 = 148;
  const r1 = i % 5 === 0 ? 137 : 143;
  return {
    x1: 150 + Math.cos(a) * r0,
    y1: 150 + Math.sin(a) * r0,
    x2: 150 + Math.cos(a) * r1,
    y2: 150 + Math.sin(a) * r1,
    major: i % 5 === 0,
  };
});
const HOLD_MS = 170; // same short hold as metic: a quick click never opens the lens
const MOVE_CANCEL = 12; // moving farther than this before the hold cancels the press
const FLASH_MS = 650; // double click shows the lens for this long, then it closes

// hidden spots on the hero portrait; the HUD target line changes when the
// lens center passes over one of them. fx/fy are fractions of the image box.
const BASE_TARGET = 'Target: Backend';
const SECRETS: Array<{ fx: number; fy: number; r: number; text: string }> = [
  { fx: 0.5, fy: 0.14, r: 62, text: 'Root Access' },
  { fx: 0.5, fy: 0.34, r: 56, text: 'Eyes: Tracking' },
  { fx: 0.5, fy: 0.55, r: 56, text: 'Coffee: 0' },
  { fx: 0.22, fy: 0.66, r: 62, text: 'Sleep.exe not found' },
  { fx: 0.78, fy: 0.66, r: 62, text: 'Coffee: Low' },
];

/**
 * Press-and-hold lens: hold the mouse still for a moment and a disc opens under
 * the pointer. The disc is a dark terminal-green scanner that shows light
 * ASCII on the portrait, with a crosshair, a center dot and live x/y numbers.
 * It follows the pointer and closes on release. Off on touch and with
 * prefers-reduced-motion. A quick double click flashes the lens briefly and
 * it closes again, as a hint; keep the second press held to keep it open.
 */
export function InvertLens() {
  const discRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const coordRef = useRef<HTMLSpanElement>(null);
  const hudRef = useRef<HTMLSpanElement>(null);
  const targetRef = useRef<HTMLDivElement>(null);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    setEnabled(true);

    let targetX = 0;
    let targetY = 0;
    let x = 0;
    let y = 0;
    let scale = 0;
    let targetScale = 0;
    let raf = 0;
    let timer = 0;
    let pressX = 0;
    let pressY = 0;
    let pending = false;
    let open = false;
    let flashing = false;
    let flashTimer = 0;
    let lastDownT = 0;
    let lastDownX = 0;
    let lastDownY = 0;

    const HALF = 150;

    function paint() {
      lensState.x = x;
      lensState.y = y;
      lensState.scale = scale;
      const t = `translate3d(${(x - HALF).toFixed(1)}px, ${(y - HALF).toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
      if (discRef.current) discRef.current.style.transform = t;
      if (overlayRef.current) overlayRef.current.style.transform = t;
      if (coordRef.current) {
        coordRef.current.textContent = `x ${Math.round(targetX)}   y ${Math.round(targetY + window.scrollY)}`;
      }
      if (hudRef.current) {
        hudRef.current.textContent = `GRID: ${Math.round(targetX)}, ${Math.round(targetY)}`;
      }
      if (targetRef.current) {
        let label = BASE_TARGET;
        const portrait = document.getElementById('hero-portrait');
        if (open && portrait) {
          const pr = portrait.getBoundingClientRect();
          for (const s of SECRETS) {
            const sx = pr.left + pr.width * s.fx;
            const sy = pr.top + pr.height * s.fy;
            if (Math.hypot(x - sx, y - sy) < s.r) {
              label = s.text;
              break;
            }
          }
        }
        if (targetRef.current.textContent !== label) {
          targetRef.current.textContent = label;
          targetRef.current.style.color = label === BASE_TARGET ? '' : '#e6fff5';
          targetRef.current.style.fontWeight = label === BASE_TARGET ? '' : '700';
        }
      }
      notifyLensFrame(performance.now());
    }

    function tick() {
      x += (targetX - x) * 0.35;
      y += (targetY - y) * 0.35;
      scale += (targetScale - scale) * 0.24;
      if (Math.abs(targetScale - scale) < 0.002) scale = targetScale;
      paint();

      const moving =
        Math.abs(targetX - x) > 0.2 || Math.abs(targetY - y) > 0.2 || Math.abs(targetScale - scale) > 0.001;
      raf = moving ? requestAnimationFrame(tick) : 0;
    }

    function start() {
      if (!raf) raf = requestAnimationFrame(tick);
    }

    function show() {
      x = targetX;
      y = targetY;
      open = true;
      targetScale = 1;
      setLensOpen(true);
      document.documentElement.classList.add('lens-open');
      play('lens');
      start();
    }

    function hide() {
      window.clearTimeout(timer);
      window.clearTimeout(flashTimer);
      pending = false;
      flashing = false;
      if (!open) return;
      open = false;
      targetScale = 0;
      setLensOpen(false);
      document.documentElement.classList.remove('lens-open');
      play('lensOff');
      start();
    }

    function onDown(e: PointerEvent) {
      if (e.button !== 0 || (e.pointerType && e.pointerType !== 'mouse')) return;
      const target = e.target instanceof Element ? e.target : null;
      if (target?.closest(SKIP)) return;
      pressX = e.clientX;
      pressY = e.clientY;
      targetX = pressX;
      targetY = pressY;

      // quick second press in the same spot = double click: flash the lens
      // open briefly, and let the hold below keep it open if the press stays
      const now = performance.now();
      const isDouble = now - lastDownT < 350 && Math.hypot(e.clientX - lastDownX, e.clientY - lastDownY) < 16;
      lastDownT = now;
      lastDownX = e.clientX;
      lastDownY = e.clientY;
      if (isDouble) {
        flashing = true;
        show();
        window.clearTimeout(flashTimer);
        flashTimer = window.setTimeout(() => {
          if (flashing) hide();
        }, FLASH_MS);
      }

      pending = true;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (!pending) return;
        pending = false;
        // hold after the flash: keep it open until release
        flashing = false;
        window.clearTimeout(flashTimer);
        show();
      }, HOLD_MS);
    }

    function onMove(e: PointerEvent) {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      if (pending && Math.hypot(e.clientX - pressX, e.clientY - pressY) > MOVE_CANCEL) {
        window.clearTimeout(timer);
        pending = false;
      }
      if (!open) return;
      targetX = e.clientX;
      targetY = e.clientY;
      start();
    }

    function onUp() {
      // a release always cancels the pending hold; a held press has already
      // cleared `flashing` and keeps the lens open until this release
      window.clearTimeout(timer);
      pending = false;
      // while flashing, the short flash timer closes the lens
      if (flashing) return;
      hide();
    }

    function onBlur() {
      hide();
    }

    function onVisibility() {
      if (document.hidden) hide();
    }

    function onSelectStart(e: Event) {
      if (open) e.preventDefault();
    }

    window.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    window.addEventListener('pointercancel', onUp, { passive: true });
    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onVisibility);
    document.documentElement.addEventListener('mouseleave', onBlur);
    document.addEventListener('selectstart', onSelectStart);

    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(flashTimer);
      cancelAnimationFrame(raf);
      setLensOpen(false);
      document.documentElement.classList.remove('lens-open');
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onVisibility);
      document.documentElement.removeEventListener('mouseleave', onBlur);
      document.removeEventListener('selectstart', onSelectStart);
    };
  }, []);

  if (!enabled) return null;

  return (
    <>
      {/* mint scanner disc: inverts the page under it into dark-on-mint so
          the content stays readable; it carries its own transform, no blended
          parent */}
      <div
        ref={discRef}
        data-invert-lens
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-0 z-[290] h-[300px] w-[300px] rounded-full border border-accent/70 bg-[radial-gradient(circle_at_50%_45%,rgba(200,255,235,0.34),rgba(0,229,160,0.26)_74%)] shadow-[inset_0_0_46px_rgba(0,229,160,0.34),0_0_30px_rgba(0,229,160,0.22)] will-change-transform"
        style={{
          transform: 'translate3d(-400px, -400px, 0) scale(0)',
          backdropFilter: 'invert(1) sepia(1) hue-rotate(95deg) saturate(2.2) brightness(1.06)',
          WebkitBackdropFilter: 'invert(1) sepia(1) hue-rotate(95deg) saturate(2.2) brightness(1.06)',
        }}
      />

      {/* scope HUD overlay: ticks, rings, brackets, crosshair, readouts
          (no blend) */}
      <div
        ref={overlayRef}
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-0 z-[293] h-[300px] w-[300px] will-change-transform"
        style={{ transform: 'translate3d(-400px, -400px, 0) scale(0)' }}
      >
        <svg viewBox="0 0 300 300" className="absolute inset-0 h-full w-full">
          {TICKS.map((t, i) => (
            <line
              key={i}
              x1={t.x1}
              y1={t.y1}
              x2={t.x2}
              y2={t.y2}
              stroke="#033b2b"
              strokeWidth={t.major ? 1.2 : 0.7}
              strokeOpacity={t.major ? 0.9 : 0.6}
            />
          ))}
        </svg>
        <div className="absolute inset-0 rounded-full border border-accent" />
        <div className="absolute inset-[11%] rounded-full border border-accent/45" />
        <div className="absolute inset-[32%] rounded-full border border-accent/30" />
        <div className="absolute top-1/2 right-0 left-0 h-px -translate-y-1/2 bg-[#033b2b]/55" />
        <div className="absolute top-0 bottom-0 left-1/2 w-px -translate-x-1/2 bg-[#033b2b]/55" />
        {/* corner brackets */}
        <span className="absolute top-[24%] left-[24%] h-2.5 w-2.5 border-t border-l border-accent/60" />
        <span className="absolute top-[24%] right-[24%] h-2.5 w-2.5 border-t border-r border-accent/60" />
        <span className="absolute bottom-[24%] left-[24%] h-2.5 w-2.5 border-b border-l border-accent/60" />
        <span className="absolute right-[24%] bottom-[24%] h-2.5 w-2.5 border-r border-b border-accent/60" />
        <div className="absolute top-1/2 left-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent shadow-[0_0_0_3px_rgba(10,14,20,0.45)]" />
        {/* scan status text */}
        <div className="absolute top-[56%] right-[13%] rounded bg-[#030807]/90 px-1 py-0.5 font-mono text-[0.42rem] leading-[1.4] tracking-tight text-[#e6fff5] uppercase">
          <div>Scanning...</div>
          <div>Sys.loc: Active</div>
          <div>
            <span ref={hudRef}>GRID: 0, 0</span>
          </div>
          <div ref={targetRef}>Target: Backend</div>
        </div>
        <span
          ref={coordRef}
          className="absolute bottom-[20%] left-1/2 -translate-x-1/2 rounded border border-accent/60 bg-bg/90 px-1.5 py-0.5 font-mono text-[0.6rem] whitespace-nowrap text-accent"
        >
          x 0   y 0
        </span>
      </div>
    </>
  );
}
