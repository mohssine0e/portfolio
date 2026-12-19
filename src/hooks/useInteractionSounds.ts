import { useEffect } from 'react';
import { play } from '../lib/sfx';

const INTERACTIVE = 'a, button, [role="button"], summary';

/**
 * Global interaction sounds, delegated from the document:
 * - hover over a magnetic element -> soft "grab" (the sticky attach tone)
 * - hover over any other control -> light "tick"
 * - pointer down on a control -> "click"
 *
 * It also adds the `.link-corners` hover effect to controls that do not use
 * the magnetic wrapper, so every non-magnetic button and link gets the sweep
 * underline and glow wash on hover. Elements with `.btn` keep their own glow,
 * and large card links are left alone.
 */
export function useInteractionSounds() {
  useEffect(() => {
    let lastMag: Element | null = null;
    let lastEl: Element | null = null;

    function onOver(e: PointerEvent) {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      const target = e.target instanceof Element ? e.target : null;
      const mag = target?.closest('[data-magnetic]') ?? null;
      if (mag) {
        if (mag !== lastMag) play('grab');
        lastMag = mag;
        lastEl = null;
        return;
      }
      lastMag = null;
      const el = target?.closest(INTERACTIVE) ?? null;
      if (el !== lastEl) {
        if (el) play('tick');
        lastEl = el;
      }
    }

    function onDown(e: PointerEvent) {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      const target = e.target instanceof Element ? e.target : null;
      if (target?.closest(INTERACTIVE)) play('click');
    }

    window.addEventListener('pointerover', onOver, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    return () => {
      window.removeEventListener('pointerover', onOver);
      window.removeEventListener('pointerdown', onDown);
    };
  }, []);

  // Tag non-magnetic controls once so CSS can draw the hover corner brackets.
  useEffect(() => {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    function tag(el: Element) {
      if (!(el instanceof HTMLElement)) return;
      if (el.classList.contains('link-corners') || el.classList.contains('btn')) return;
      if (el.dataset.noCorners !== undefined) return;
      if (el.closest('[data-magnetic]')) return;
      const rect = el.getBoundingClientRect();
      // leave large card links alone, and skip anything that would clip the marks
      if (rect.width > 380 || rect.height > 140) return;
      if (getComputedStyle(el).overflow !== 'visible') return;
      el.classList.add('link-corners');
    }

    function tagAll(root: ParentNode) {
      if (root instanceof Element && root.matches(INTERACTIVE)) tag(root);
      root.querySelectorAll?.(INTERACTIVE).forEach(tag);
    }

    tagAll(document);
    let raf = 0;
    const mo = new MutationObserver((mutations) => {
      for (const m of mutations) {
        m.addedNodes.forEach((node) => {
          if (node instanceof Element) tagAll(node);
        });
      }
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        tagAll(document);
      });
    });
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      mo.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);
}
