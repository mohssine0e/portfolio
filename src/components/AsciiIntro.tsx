import { useEffect, useRef, useState } from 'react';

const RAMP = ' .,:;-=+*#%@';
const CODE = '01<>[]{}/\\=+*;:._-~xzy';
const CLEAR = 'rgba(10, 14, 20, 0.55)';
const ACCENT = '#00e5a0';

// timeline (seconds)
const REVEAL_DUR = 0.45;
const HOLD_END = 2.6;
const FALL_DUR = 0.62;
const MAX_DELAY = 0.26;
const LINE_DELAY = 0.34;
const LINE_DUR = 0.28;
const AUTO_END_T = HOLD_END + MAX_DELAY + FALL_DUR + 0.12;
const EXPLODE_STAGGER = 0.16;
const EXPLODE_DUR = 0.68;
const EXPLODE_END = EXPLODE_STAGGER + EXPLODE_DUR + 0.05;
const FADE_MS = 220;

type Face = {
  ch: string;
  x: number;
  y: number;
  tx: number;
  ty: number;
  revAt: number;
  delay: number;
  wobble: number;
  bright: number;
  phase: number;
};

type Bg = {
  x: number;
  y: number;
  tx: number;
  ty: number;
  revAt: number;
  delay: number;
  wobble: number;
  alpha: number;
  phase: number;
  speed: number;
  hot: boolean;
};

type Explode = { x: number; y: number; t0: number; maxDist: number };

type Geom = {
  W: number;
  H: number;
  cellW: number;
  cellH: number;
  lineY: number;
  warpR: number;
};

/**
 * Opening intro: full-screen field of changing terminal code on a canvas, with
 * the portrait printed in brighter ASCII on top so the face stays readable.
 * The field stretches around the cursor. A click makes every character blast
 * outward from the click point to the screen edges, then the hero shows.
 * With no click it falls to the bottom center on its own. Any key or wheel skips.
 */
export function AsciiIntro({ onDone }: { onDone: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [leaving, setLeaving] = useState(false);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      onDoneRef.current();
      return;
    }
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) {
      onDoneRef.current();
      return;
    }

    let cancelled = false;
    let finished = false;
    let raf = 0;
    let skipTimer = 0;
    let leaveTimer = 0;
    let start = 0;
    let face: Face[] = [];
    let bg: Bg[] = [];
    let explode: Explode | null = null;
    let geom: Geom = { W: 0, H: 0, cellW: 10, cellH: 16, lineY: 0, warpR: 180 };

    // cursor state (smoothed)
    let pointerIn = false;
    let curX = -9999;
    let curY = -9999;
    let tgtX = -9999;
    let tgtY = -9999;
    let wx = 0;
    let wy = 0;

    function warp(x: number, y: number) {
      const dx = x - curX;
      const dy = y - curY;
      const d = Math.hypot(dx, dy);
      if (d >= geom.warpR) {
        wx = x;
        wy = y;
        return;
      }
      const f = 1 - d / geom.warpR;
      const k = 1 + f * f * 1.15;
      wx = curX + dx * k;
      wy = curY + dy * k;
    }

    function complete() {
      if (finished) return;
      finished = true;
      setLeaving(true);
      leaveTimer = window.setTimeout(() => onDoneRef.current(), FADE_MS);
    }

    function skip() {
      if (finished) return;
      finished = true;
      onDoneRef.current();
    }

    function onWheel(e: WheelEvent) {
      e.preventDefault();
      e.stopPropagation();
      skip();
    }

    function onMove(e: PointerEvent) {
      if (finished) return;
      tgtX = e.clientX;
      tgtY = e.clientY;
      if (!pointerIn) {
        pointerIn = true;
        curX = tgtX;
        curY = tgtY;
      }
    }

    function onLeave() {
      pointerIn = false;
    }

    function onDown(e: PointerEvent) {
      if (finished) return;
      const now = performance.now();
      const t = start ? (now - start) / 1000 : 0;
      if (explode) return;
      if (t < HOLD_END + 0.15) {
        // blast outward from the click point
        const W = geom.W;
        const H = geom.H;
        explode = {
          x: e.clientX,
          y: e.clientY,
          t0: now,
          maxDist: Math.hypot(Math.max(e.clientX, W - e.clientX), Math.max(e.clientY, H - e.clientY)) || 1,
        };
      } else {
        skip();
      }
    }

    window.addEventListener('keydown', skip);
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerleave', onLeave);
    window.addEventListener('blur', onLeave);
    window.addEventListener('wheel', onWheel, { capture: true, passive: false });

    function buildGrid(img: HTMLImageElement) {
      const W = window.innerWidth;
      const H = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas!.width = Math.round(W * dpr);
      canvas!.height = Math.round(H * dpr);
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);

      const small = W < 640;
      const cellW = small ? 7 : 10;
      const cellH = small ? 11 : 16;
      const cols = Math.ceil(W / cellW) + 1;
      const rows = Math.ceil(H / cellH) + 1;
      const lineY = H - Math.max(20, H * 0.035);
      const warpR = Math.max(110, Math.min(240, Math.min(W, H) * 0.24));
      geom = { W, H, cellW, cellH, lineY, warpR };

      const nw = img.naturalWidth || img.width;
      const nh = img.naturalHeight || img.height;
      const off = document.createElement('canvas');
      off.width = nw;
      off.height = nh;
      const octx = off.getContext('2d', { willReadFrequently: true });
      if (!octx) return;
      octx.drawImage(img, 0, 0, nw, nh);
      const data = octx.getImageData(0, 0, nw, nh).data;

      // where the portrait sits on screen
      const ratio = nw / nh || 0.75;
      const availW = W * 0.9;
      const availH = H * 0.78;
      let iw = availW;
      let ih = iw / ratio;
      if (ih > availH) {
        ih = availH;
        iw = ih * ratio;
      }
      const ix = (W - iw) / 2;
      const iy = Math.max(0, (H - ih) / 2 - H * 0.045);

      const revScale = 0.36;
      const cx = W / 2;
      const spreadX = Math.min(70, W * 0.09);
      const faceArr: Face[] = [];
      const bgArr: Bg[] = [];

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = (c + 0.5) * cellW;
          const y = (r + 0.5) * cellH;
          let isFace = false;
          if (x >= ix && x <= ix + iw && y >= iy && y <= iy + ih) {
            const u = ((x - ix) / iw) * nw;
            const v = ((y - iy) / ih) * nh;
            const sx = Math.min(nw - 1, Math.max(0, Math.floor(u)));
            const sy = Math.min(nh - 1, Math.max(0, Math.floor(v)));
            const i = (sy * nw + sx) * 4;
            const a = data[i + 3] / 255;
            if (a >= 0.35) {
              const lum = ((0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255) * a;
              const idx = Math.min(
                RAMP.length - 1,
                Math.max(1, Math.round(Math.pow(lum, 0.75) * (RAMP.length - 1))),
              );
              isFace = true;
              faceArr.push({
                ch: RAMP[idx],
                x,
                y,
                tx: cx + (Math.random() - 0.5) * spreadX,
                ty: lineY - Math.random() * 10,
                revAt: (v / nh) * revScale + Math.random() * 0.07,
                delay: (v / nh) * MAX_DELAY + Math.random() * 0.07,
                wobble: (Math.random() - 0.5) * 26,
                bright: Math.max(0.25, Math.min(1, lum * 1.1 + 0.15)),
                phase: Math.random() * Math.PI * 2,
              });
            }
          }
          if (!isFace && Math.random() < 0.55) {
            const hot = Math.random() < 0.06;
            bgArr.push({
              x,
              y,
              tx: cx + (Math.random() - 0.5) * spreadX * 2.2,
              ty: lineY - Math.random() * 10,
              revAt: (y / H) * revScale + Math.random() * 0.12,
              delay: (y / H) * MAX_DELAY + Math.random() * 0.1,
              wobble: (Math.random() - 0.5) * 40,
              alpha: hot ? 0.2 + Math.random() * 0.2 : 0.05 + Math.random() * 0.13,
              phase: Math.random() * 10,
              speed: 2.2 + Math.random() * 5.5,
              hot,
            });
          }
        }
      }
      face = faceArr;
      bg = bgArr;
    }

    function frame(now: number) {
      if (cancelled) return;
      const g = ctx!;
      const t = (now - start) / 1000;
      const { W, H, cellH, lineY } = geom;
      const ex = explode;
      const ts = ex ? (now - ex.t0) / 1000 : 0;
      const warpOn = pointerIn && !!ex === false;
      if (pointerIn) {
        curX += (tgtX - curX) * 0.22;
        curY += (tgtY - curY) * 0.22;
      }

      // translucent clear leaves short trails behind moving characters
      g.globalAlpha = 1;
      g.fillStyle = CLEAR;
      g.fillRect(0, 0, W, H);
      g.font = `${cellH}px "JetBrains Mono", ui-monospace, monospace`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';

      // scanning bar while the field prints in
      if (!ex && t < REVEAL_DUR + 0.1) {
        const sy = Math.min(1, t / REVEAL_DUR) * H;
        const fade = Math.max(0, 1 - Math.max(0, t - REVEAL_DUR) / 0.1);
        g.globalAlpha = 0.35 * fade;
        g.fillStyle = ACCENT;
        g.fillRect(0, sy, W, 1.5);
      }

      // background field: dim code characters that keep changing
      const fallT = !ex && t > HOLD_END ? t - HOLD_END : -1;
      g.fillStyle = ACCENT;
      for (const b of bg) {
        if (t < b.revAt) continue;
        let px = b.x;
        let py = b.y;
        let a = Math.min(1, (t - b.revAt) / 0.15) * b.alpha;
        if (ex) {
          const dx = b.x - ex.x;
          const dy = b.y - ex.y;
          const d = Math.hypot(dx, dy);
          const u = (ts - (d / ex.maxDist) * EXPLODE_STAGGER) / EXPLODE_DUR;
          if (u >= 1) continue;
          if (u > 0) {
            const p = u * u;
            px = b.x + dx * 4.6 * p;
            py = b.y + dy * 4.6 * p;
            a *= Math.pow(1 - u, 1.25);
          } else if (warpOn) {
            warp(b.x, b.y);
            px = wx;
            py = wy;
          }
        } else if (fallT > 0) {
          const u = (fallT - b.delay) / FALL_DUR;
          if (u >= 1) continue;
          if (u > 0) {
            const eX = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
            px = b.x + (b.tx - b.x) * eX + Math.sin(u * Math.PI) * b.wobble;
            py = b.y + (b.ty - b.y) * u * u;
            if (u > 0.45) a *= 1 - (u - 0.45) / 0.55;
          } else if (warpOn) {
            warp(b.x, b.y);
            px = wx;
            py = wy;
          }
        } else if (warpOn) {
          warp(b.x, b.y);
          px = wx;
          py = wy;
        }
        if (a <= 0.008) continue;
        if (b.hot) a *= 0.65 + 0.35 * Math.abs(Math.sin(t * 8 + b.phase * 5));
        const ci = Math.floor(t * b.speed + b.phase * 37) % CODE.length;
        g.globalAlpha = Math.min(1, a);
        g.fillText(CODE[ci < 0 ? ci + CODE.length : ci], px, py);
      }

      // portrait: stable characters so the face stays readable
      for (const f of face) {
        if (t < f.revAt) continue;
        let px = f.x;
        let py = f.y;
        let a = Math.min(1, (t - f.revAt) / 0.12) * (0.4 + 0.6 * f.bright);
        if (ex) {
          const dx = f.x - ex.x;
          const dy = f.y - ex.y;
          const d = Math.hypot(dx, dy);
          const u = (ts - (d / ex.maxDist) * EXPLODE_STAGGER) / EXPLODE_DUR;
          if (u >= 1) continue;
          if (u > 0) {
            const p = u * u;
            px = f.x + dx * 4.6 * p;
            py = f.y + dy * 4.6 * p;
            a *= Math.pow(1 - u, 1.25);
          } else if (warpOn) {
            warp(f.x, f.y);
            px = wx;
            py = wy;
          }
        } else if (fallT > 0) {
          const u = (fallT - f.delay) / FALL_DUR;
          if (u >= 1) continue;
          if (u > 0) {
            const eX = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
            const eY = u * u;
            px = f.x + (f.tx - f.x) * eX + Math.sin(u * Math.PI) * f.wobble;
            py = f.y + (f.ty - f.y) * eY;
            if (u > 0.62) a *= 1 - (u - 0.62) / 0.38;
          } else if (warpOn) {
            warp(f.x, f.y);
            px = wx;
            py = wy;
          }
        } else if (warpOn) {
          warp(f.x, f.y);
          px = wx;
          py = wy;
        }
        if (a <= 0.01) continue;
        a *= 0.88 + 0.12 * Math.sin(t * 6 + f.phase * 9);
        g.globalAlpha = Math.min(1, a);
        g.fillText(f.ch, px, py);
      }

      // glow ring at the click point during the blast
      if (ex && ts < 0.4) {
        const rp = ts / 0.4;
        g.globalAlpha = (1 - rp) * 0.5;
        g.strokeStyle = ACCENT;
        g.lineWidth = 2;
        g.beginPath();
        g.arc(ex.x, ex.y, 12 + rp * 70, 0, Math.PI * 2);
        g.stroke();
      }

      // auto fall: glowing line at the bottom center where the image converged
      if (!ex && fallT > LINE_DELAY) {
        const lp = Math.min(1, (fallT - LINE_DELAY) / LINE_DUR);
        const lw = W * 0.3 * (1 - Math.pow(1 - lp, 3));
        g.globalAlpha = lp;
        g.fillStyle = ACCENT;
        g.shadowColor = ACCENT;
        g.shadowBlur = 12;
        g.fillRect(W / 2 - lw / 2, lineY, lw, 2);
        g.shadowBlur = 0;
      }

      if (ex ? ts >= EXPLODE_END : t >= AUTO_END_T) {
        complete();
        return;
      }
      raf = requestAnimationFrame(frame);
    }

    async function setup() {
      try {
        await Promise.race([
          document.fonts.ready,
          new Promise((resolve) => setTimeout(resolve, 500)),
        ]);
      } catch {
        /* ignore */
      }
      if (cancelled) return;
      const img = new Image();
      img.src = '/images/me_no_bg.webp';
      try {
        await img.decode();
      } catch {
        if (!cancelled) skipTimer = window.setTimeout(skip, 350);
        return;
      }
      if (cancelled) return;
      buildGrid(img);
      start = performance.now();
      raf = requestAnimationFrame(frame);
    }

    void setup();

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      clearTimeout(skipTimer);
      clearTimeout(leaveTimer);
      window.removeEventListener('keydown', skip);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('blur', onLeave);
      window.removeEventListener('wheel', onWheel, { capture: true });
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      data-ascii-intro
      className={`fixed inset-0 z-[200] bg-bg transition-opacity duration-200 ${
        leaving ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
}
