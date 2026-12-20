import { useEffect, useRef, useState } from 'react';
import { lensState, subscribeLensFrame, subscribeLensOpen } from '../lib/lensState';

const RAMP = ' .,:;-=+*#%@';
const CELL_W = 5;
const CELL_H = 8;
const FONT_PX = 8;
const BG = '#030807';
const GLYPH = '#e6fff5';

// small fixed sample pattern inside each cell, so thin lines and edges average out
const OFFSETS: Array<[number, number]> = [
  [0, 0],
  [-0.32, -0.32],
  [0.32, -0.32],
  [-0.32, 0.32],
  [0.32, 0.32],
];

function hash2(col: number, row: number) {
  const s = Math.sin(col * 12.9898 + row * 78.233) * 43758.5453;
  return s - Math.floor(s);
}

/**
 * In-place ASCII layer for the invert lens. Wherever the lens circle covers
 * the hero portrait, those photo pixels are redrawn as animated ASCII glyphs
 * on a fine grid, in the same place and scale as the photo. Only the real
 * photo pixels change: the rest of the circle keeps the normal lens look.
 */
export function LensAsciiLayer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    setEnabled(true);

    let raf = 0;
    let data: ImageData | null = null;
    let nw = 0;
    let nh = 0;

    const img = new Image();
    img.src = '/images/me_no_bg.webp';
    img
      .decode()
      .then(() => {
        const off = document.createElement('canvas');
        nw = img.naturalWidth;
        nh = img.naturalHeight;
        off.width = nw;
        off.height = nh;
        const octx = off.getContext('2d', { willReadFrequently: true });
        if (!octx) return;
        octx.drawImage(img, 0, 0);
        data = octx.getImageData(0, 0, nw, nh);
      })
      .catch(() => {
        /* image missing: layer stays empty */
      });

    // offscreen buffer for the circle region, so the result can be masked by
    // the portrait's own alpha before it is composited over the page
    const layer = document.createElement('canvas');
    const lctx = layer.getContext('2d');

    let W = 0;
    let H = 0;
    let dpr = 1;

    function resize() {
      const cv = canvasRef.current;
      if (!cv) return;
      // use the canvas's own CSS box: it excludes the scrollbar, so the drawing
      // lines up 1:1 with client coordinates and never gets squeezed
      W = cv.clientWidth || window.innerWidth;
      H = cv.clientHeight || window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
    }

    resize();
    window.addEventListener('resize', resize);

    function draw(now: number) {
      const cv = canvasRef.current;
      const mctx = cv?.getContext('2d');
      if (!cv || !mctx || !lctx) return;

      if (cv.clientWidth !== W || cv.clientHeight !== H || cv.width === 0 || cv.height === 0) {
        resize();
      }

      mctx.setTransform(1, 0, 0, 1, 0, 0);
      mctx.clearRect(0, 0, cv.width, cv.height);

      const disc = document.querySelector<HTMLElement>('[data-invert-lens]');
      const portrait = document.getElementById('hero-portrait');
      if (!data || !disc || !portrait) return;
      // read the real painted disc box so the ASCII always sits exactly in it
      const dr = disc.getBoundingClientRect();
      const r = dr.width / 2;
      const lx = dr.left + r;
      const ly = dr.top + r;
      if (r <= 0.5) return;

      const rect = portrait.getBoundingClientRect();
      if (
        rect.bottom < 0 ||
        rect.top > H ||
        lx + r < rect.left ||
        lx - r > rect.right ||
        ly + r < rect.top ||
        ly - r > rect.bottom
      ) {
        return;
      }

      // region of the circle in viewport CSS pixels
      const x0 = Math.max(0, Math.floor(lx - r - 1));
      const y0 = Math.max(0, Math.floor(ly - r - 1));
      const x1 = Math.min(W, Math.ceil(lx + r + 1));
      const y1 = Math.min(H, Math.ceil(ly + r + 1));
      const lw = x1 - x0;
      const lh = y1 - y0;
      if (lw <= 0 || lh <= 0) return;

      const lW = Math.round(lw * dpr);
      const lH = Math.round(lh * dpr);
      if (layer.width !== lW || layer.height !== lH) {
        layer.width = lW;
        layer.height = lH;
      }

      const bx0 = Math.max(rect.left, lx - r, 0);
      const bx1 = Math.min(rect.right, lx + r, W);
      const by0 = Math.max(rect.top, ly - r, 0);
      const by1 = Math.min(rect.bottom, ly + r, H);
      if (bx1 <= bx0 || by1 <= by0) return;

      lctx.setTransform(dpr, 0, 0, dpr, -x0 * dpr, -y0 * dpr);
      lctx.clearRect(x0, y0, lw, lh);

      const innerR = Math.max(0, r - 1);
      lctx.save();
      lctx.beginPath();
      lctx.arc(lx, ly, innerR, 0, Math.PI * 2);
      lctx.clip();
      // dark backing stays solid across the photo; the portrait's own radial
      // fade mask (applied below) fades it out together with the glyphs
      lctx.fillStyle = BG;
      lctx.fillRect(bx0, by0, bx1 - bx0, by1 - by0);

      // photo is object-cover object-top inside the portrait element
      const s = Math.max(rect.width / nw, rect.height / nh);
      const ox = rect.left + (rect.width - nw * s) / 2;
      const oy = rect.top;
      const px = data.data;

      lctx.font = `600 ${FONT_PX}px "JetBrains Mono", ui-monospace, monospace`;
      lctx.textAlign = 'center';
      lctx.textBaseline = 'middle';
      lctx.fillStyle = GLYPH;

      const startCol = Math.floor((bx0 - rect.left) / CELL_W);
      const endCol = Math.ceil((bx1 - rect.left) / CELL_W);
      const startRow = Math.floor((by0 - rect.top) / CELL_H);
      const endRow = Math.ceil((by1 - rect.top) / CELL_H);
      const r2 = innerR * innerR;

      // animation clock (seconds) and a diagonal light scan sweeping the circle
      const t = now * 0.001;
      const scanPos = ((t * 0.42) % 1.35) - 0.175;
      const last = RAMP.length - 1;

      for (let row = startRow; row < endRow; row++) {
        const cy = rect.top + row * CELL_H + CELL_H / 2;
        const dy = cy - ly;
        const vNorm = (row * CELL_H) / rect.height;
        for (let col = startCol; col < endCol; col++) {
          const cx = rect.left + col * CELL_W + CELL_W / 2;
          const dx = cx - lx;
          if (dx * dx + dy * dy > r2) continue;

          // average a small cluster of samples inside the cell for steady detail
          let cov = 0;
          let lumSum = 0;
          for (let k = 0; k < OFFSETS.length; k++) {
            const sx = cx + OFFSETS[k][0] * CELL_W;
            const sy = cy + OFFSETS[k][1] * CELL_H;
            const u = (sx - ox) / s;
            const v = (sy - oy) / s;
            if (u < 0 || u >= nw || v < 0 || v >= nh) continue;
            const i = (Math.floor(v) * nw + Math.floor(u)) * 4;
            const a = px[i + 3] / 255;
            if (a < 0.35) continue;
            cov++;
            lumSum += ((0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]) / 255) * a;
          }
          if (cov < 2) continue;
          const lum = Math.min(1, (lumSum / cov) * 1.12);

          const h = hash2(col, row);
          let idx = Math.max(2, Math.round(Math.pow(lum, 0.56) * last));
          let alpha = 0.5 + lum * 0.5;

          // living code: each glyph breathes and every so often morphs one step
          const breathe = 0.9 + 0.1 * Math.sin(t * 2.4 + h * 31.0);
          alpha *= breathe;
          if (Math.sin(t * 3.1 + h * 47.0) > 0.88) idx = Math.min(last, idx + 1);

          // diagonal scan band: brightens glyphs and lifts them one ramp step
          const diag = ((col * CELL_W) / rect.width + vNorm) * 0.5;
          const band = Math.exp(-((diag - scanPos) / 0.045) * ((diag - scanPos) / 0.045));
          if (band > 0.02) {
            idx = Math.min(last, idx + Math.round(band * 2.6));
            alpha += band * 0.4;
          }

          // bottom dissolve: starts soft around the middle of the photo and
          // grows smoothly toward the bottom. Glyphs stay light on the dark
          // backing (no boxes); they just get sparser, fade, scramble more and
          // drift upward faster the lower they sit, so the edge melts away
          let gx = cx;
          let gy = cy;
          // bottom dissolve starts near the mask fade so both end together
          const dis = Math.max(0, Math.min(1, ((cy - rect.top) / rect.height - 0.72) / 0.2));
          const ease = dis * dis * (3 - 2 * dis);
          if (ease > 0) {
            const tq = Math.floor(t * 7 + h * 20);
            if (hash2(row * 13 + col, tq) < ease * 0.88) continue;
            if (hash2(col * 7 + row, tq + 3) < ease * 0.85) {
              idx = 1 + Math.floor(hash2(col * 3 + row * 5, tq + 7) * last);
            }
            const rise = (t * (0.06 + ease * 0.6) + h) % 1;
            gy = cy - ease * rise * 26;
            gx = cx + (hash2(col * 11 + row, Math.floor(t * 2)) - 0.5) * 8 * ease;
            alpha *= 1 - ease * 0.7;
          }

          lctx.globalAlpha = Math.max(0.08, Math.min(1, alpha));
          lctx.fillText(RAMP[idx], gx, gy);
        }
      }
      lctx.globalAlpha = 1;
      lctx.restore();

      // keep the ASCII only where the photo itself has pixels; transparent
      // margins and gaps stay untouched so the lens shows the normal page there
      lctx.globalCompositeOperation = 'destination-in';
      lctx.setTransform(dpr, 0, 0, dpr, -x0 * dpr, -y0 * dpr);
      lctx.drawImage(img, ox, oy, nw * s, nh * s);

      // apply the same radial fade mask as the portrait itself, so the ASCII
      // and backing fade out in exactly the same place (below the shoulders)
      const mcx = rect.left + rect.width * 0.5;
      const mcy = rect.top + rect.height * 0.25;
      const mrx = rect.width * 1.05;
      const mry = rect.height * 0.85;
      lctx.save();
      lctx.translate(mcx, mcy);
      lctx.scale(mrx, mry);
      const fade = lctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      fade.addColorStop(0, 'rgba(0,0,0,1)');
      fade.addColorStop(0.6, 'rgba(0,0,0,1)');
      fade.addColorStop(0.78, 'rgba(0,0,0,0)');
      fade.addColorStop(1, 'rgba(0,0,0,0)');
      lctx.fillStyle = fade;
      lctx.fillRect(-2, -2, 4, 4);
      lctx.restore();
      lctx.globalCompositeOperation = 'source-over';

      // composite the masked circle region onto the screen-sized canvas
      mctx.setTransform(1, 0, 0, 1, 0, 0);
      mctx.drawImage(layer, 0, 0, lW, lH, Math.round(x0 * dpr), Math.round(y0 * dpr), lW, lH);
    }

    function loop(now: number) {
      raf = 0;
      if (document.hidden) return;
      draw(now);
      if (lensState.open || lensState.scale > 0.01) raf = requestAnimationFrame(loop);
    }

    const unsubOpen = subscribeLensOpen((open) => {
      if (open && !raf && !document.hidden) raf = requestAnimationFrame(loop);
    });
    // redraw right after the lens paints so the circle and its ASCII stay aligned
    const unsubFrame = subscribeLensFrame((now) => {
      if (!document.hidden && (lensState.open || lensState.scale > 0.01)) draw(now);
    });

    // stop the loop in a hidden tab; resume it when the tab comes back
    function onVisibility() {
      if (document.hidden) {
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
      } else if (!raf && (lensState.open || lensState.scale > 0.01)) {
        raf = requestAnimationFrame(loop);
      }
    }
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      unsubOpen();
      unsubFrame();
      document.removeEventListener('visibilitychange', onVisibility);
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);

  if (!enabled) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-lens-ascii
      className="pointer-events-none fixed inset-0 z-[292] h-full w-full"
    />
  );
}
