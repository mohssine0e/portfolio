import { useEffect, useRef } from 'react';
import { lensState } from '../lib/lensState';

function hash(a: number, b: number) {
  const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
  return s - Math.floor(s);
}

interface Node3D {
  x: number;
  y: number;
  z: number;
  radius: number;
  color: string;
  label?: string;
}

const NODE_LABELS = [
  'api-gateway',
  'rabbitmq',
  'virtual-threads',
  'docker-engine',
  'postgres',
  'sse-stream',
  'spring-cloud',
  'auth-svc',
];

const PACKET_LABELS = ['JWT', 'SQL', 'SSE', 'AMQP', 'HTTP', 'gRPC'];
const GLYPHS = '0123456789ABCDEF';

interface Packet {
  from: number;
  to: number;
  progress: number;
  speed: number;
  label: string;
}

export function Network3DMesh() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let isVisible = true;
    let pageVisible = !document.hidden;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const NODE_COUNT = 26;
    const nodes: Node3D[] = [];
    const radius = 345;

    for (let i = 0; i < NODE_COUNT; i++) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / NODE_COUNT);
      const theta = Math.PI * (1 + Math.sqrt(5)) * (i + 0.5);
      const r = radius * (0.68 + Math.random() * 0.32);

      nodes.push({
        x: r * Math.sin(phi) * Math.cos(theta),
        y: r * Math.sin(phi) * Math.sin(theta),
        z: r * Math.cos(phi),
        radius: 2 + Math.random() * 1.8,
        color: i % 3 === 0 ? '#00e5a0' : '#2dd4bf',
        label: i < NODE_LABELS.length ? NODE_LABELS[i] : undefined,
      });
    }

    const packets: Packet[] = Array.from({ length: 5 }, (_, i) => {
      const from = Math.floor(Math.random() * NODE_COUNT);
      let to = Math.floor(Math.random() * NODE_COUNT);
      while (to === from) to = Math.floor(Math.random() * NODE_COUNT);
      return {
        from,
        to,
        progress: Math.random(),
        speed: 0.008 + Math.random() * 0.008,
        label: PACKET_LABELS[i % PACKET_LABELS.length],
      };
    });

    let rotX = 0;
    let rotY = 0;
    let targetRotX = 0;
    let targetRotY = 0;
    let mousePx = -999;
    let mousePy = -999;

    function resize() {
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    resize();
    window.addEventListener('resize', resize, { passive: true });

    function onMouseMove(e: MouseEvent) {
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      mousePx = e.clientX - rect.left;
      mousePy = e.clientY - rect.top;
      const mx = mousePx / rect.width - 0.5;
      const my = mousePy / rect.height - 0.5;
      targetRotY = mx * 0.6;
      targetRotX = -my * 0.4;
    }

    window.addEventListener('mousemove', onMouseMove, { passive: true });

    const observer = new IntersectionObserver(([entry]) => {
      isVisible = entry.isIntersecting;
      if (isVisible && pageVisible && !animId && !prefersReducedMotion) {
        animId = requestAnimationFrame(render);
      }
    });
    observer.observe(canvas);

    // pause the mesh while the browser tab is hidden
    function onVisibility() {
      pageVisible = !document.hidden;
      if (!pageVisible) {
        if (animId) cancelAnimationFrame(animId);
        animId = 0;
      } else if (isVisible && !animId && !prefersReducedMotion) {
        animId = requestAnimationFrame(render);
      }
    }
    document.addEventListener('visibilitychange', onVisibility);

    function render() {
      if (!isVisible || !pageVisible) {
        animId = 0;
        return;
      }

      const rect = canvas!.getBoundingClientRect();
      const width = rect.width;
      const height = rect.height;
      const cx = width * 0.5;
      const cy = height * 0.5;

      ctx!.clearRect(0, 0, width, height);

      if (!prefersReducedMotion) {
        rotX += (targetRotX - rotX) * 0.04 + 0.0012;
        rotY += (targetRotY - rotY) * 0.04 + 0.0025;
      }

      const cosX = Math.cos(rotX);
      const sinX = Math.sin(rotX);
      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      const fov = 380;

      const projected = nodes.map((node) => {
        const x1 = node.x * cosY + node.z * sinY;
        const z1 = -node.x * sinY + node.z * cosY;
        const y2 = node.y * cosX - z1 * sinX;
        const z2 = node.y * sinX + z1 * cosX;
        const scale = fov / (fov + z2 + 280);
        return {
          px: cx + x1 * scale,
          py: cy + y2 * scale,
          scale,
          z: z2,
          color: node.color,
          radius: node.radius * scale,
          label: node.label,
        };
      });

      const maxDist = 190;
      ctx!.lineWidth = 1;
      for (let i = 0; i < projected.length; i++) {
        for (let j = i + 1; j < projected.length; j++) {
          const dx = projected[i].px - projected[j].px;
          const dy = projected[i].py - projected[j].py;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < maxDist) {
            const alpha = (1 - dist / maxDist) * 0.2 * Math.min(projected[i].scale, projected[j].scale);
            ctx!.beginPath();
            ctx!.strokeStyle = `rgba(0, 229, 160, ${alpha})`;
            ctx!.moveTo(projected[i].px, projected[i].py);
            ctx!.lineTo(projected[j].px, projected[j].py);
            ctx!.stroke();
          }
        }
      }

      // Traveling data packets along edges: short glowing trail, dot and a
      // small protocol tag so the traffic reads as real service calls
      if (!prefersReducedMotion) {
        for (let i = 0; i < packets.length; i++) {
          const p = packets[i];
          p.progress += p.speed;
          if (p.progress >= 1) {
            p.progress = 0;
            p.from = p.to;
            let next = Math.floor(Math.random() * NODE_COUNT);
            while (next === p.from) next = Math.floor(Math.random() * NODE_COUNT);
            p.to = next;
            p.label = PACKET_LABELS[(PACKET_LABELS.indexOf(p.label) + 1) % PACKET_LABELS.length];
          }
          const a = projected[p.from];
          const b = projected[p.to];
          const px = a.px + (b.px - a.px) * p.progress;
          const py = a.py + (b.py - a.py) * p.progress;

          // trail behind the packet along its edge
          const back = Math.max(0, p.progress - 0.16);
          const tx = a.px + (b.px - a.px) * back;
          const ty = a.py + (b.py - a.py) * back;
          const grad = ctx!.createLinearGradient(tx, ty, px, py);
          grad.addColorStop(0, 'rgba(0, 229, 160, 0)');
          grad.addColorStop(1, 'rgba(0, 229, 160, 0.85)');
          ctx!.beginPath();
          ctx!.strokeStyle = grad;
          ctx!.lineWidth = 1.5;
          ctx!.moveTo(tx, ty);
          ctx!.lineTo(px, py);
          ctx!.stroke();

          ctx!.beginPath();
          ctx!.fillStyle = '#00e5a0';
          ctx!.shadowColor = '#00e5a0';
          ctx!.shadowBlur = 8;
          ctx!.arc(px, py, 2.1, 0, Math.PI * 2);
          ctx!.fill();
          ctx!.shadowBlur = 0;

          // protocol tag sits beside the packet, on the edge normal
          const ex = b.px - a.px;
          const ey = b.py - a.py;
          const el = Math.hypot(ex, ey) || 1;
          const ox = (-ey / el) * 9;
          const oy = (ex / el) * 9;
          ctx!.font = '8px "JetBrains Mono", monospace';
          ctx!.textAlign = 'center';
          ctx!.fillStyle = 'rgba(0, 229, 160, 0.85)';
          ctx!.fillText(p.label, px + ox, py + oy + 3);
          ctx!.textAlign = 'start';
        }
      }

      // Lens link: nodes inside the lens circle turn into hex glyphs, nodes
      // near its edge pulse, so the mesh reacts to the scanner
      const now = performance.now();
      const lensR = 150 * lensState.scale;
      const lensOn = (lensState.open || lensState.scale > 0.01) && lensR > 1;
      const lensX = lensState.x - rect.left;
      const lensY = lensState.y - rect.top;

      // Depth-sorted nodes + hover tooltip
      const sorted = [...projected].sort((a, b) => a.z - b.z);
      for (let i = 0; i < sorted.length; i++) {
        const p = sorted[i];
        const dx = p.px - mousePx;
        const dy = p.py - mousePy;
        const isHovered = Math.hypot(dx, dy) < 28;

        const dl = lensOn ? Math.hypot(p.px - lensX, p.py - lensY) : Infinity;
        const inLens = dl < lensR - 6;
        const nearLens = !inLens && dl < lensR + 34;

        if (inLens) {
          // scanned node: flickering hex pair instead of a dot
          const tick = Math.floor(now * 0.008 + i * 3.7);
          const ch = GLYPHS[Math.floor(hash(tick, i) * GLYPHS.length)] + GLYPHS[Math.floor(hash(tick + 11, i + 5) * GLYPHS.length)];
          const size = Math.max(8, Math.round(8 + p.scale * 4));
          ctx!.font = `600 ${size}px "JetBrains Mono", monospace`;
          ctx!.textAlign = 'center';
          ctx!.textBaseline = 'middle';
          ctx!.fillStyle = '#e6fff5';
          ctx!.shadowColor = '#00e5a0';
          ctx!.shadowBlur = 8;
          ctx!.fillText(ch, p.px, p.py);
          ctx!.shadowBlur = 0;
          ctx!.textAlign = 'start';
          ctx!.textBaseline = 'alphabetic';
          continue;
        }

        const pulse = nearLens ? 1 + 0.65 * (0.5 + 0.5 * Math.sin(now * 0.009 + i * 1.3)) : 1;
        const r = Math.max(1, (isHovered ? p.radius * 1.6 : p.radius) * pulse);

        ctx!.beginPath();
        ctx!.fillStyle = isHovered || nearLens ? '#ffffff' : p.color;
        ctx!.shadowColor = nearLens ? '#00e5a0' : p.color;
        ctx!.shadowBlur = isHovered ? 16 : nearLens ? 14 : p.scale * 8;
        ctx!.arc(p.px, p.py, r, 0, Math.PI * 2);
        ctx!.fill();
        ctx!.shadowBlur = 0;

        if (isHovered && p.label) {
          ctx!.font = '10px "JetBrains Mono", monospace';
          ctx!.fillStyle = '#00e5a0';
          ctx!.fillText(p.label, p.px + 10, p.py + 3);
        }
      }

      if (!prefersReducedMotion) {
        animId = requestAnimationFrame(render);
      }
    }

    if (!prefersReducedMotion && pageVisible) {
      animId = requestAnimationFrame(render);
    } else if (prefersReducedMotion) {
      render();
    }

    return () => {
      cancelAnimationFrame(animId);
      observer.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMouseMove);
    };
  }, []);

  return (
    <div
      className="pointer-events-none absolute top-[-12%] left-[-18%] z-0 h-[124%] w-[136%] overflow-hidden"
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="h-full w-full opacity-65" />
    </div>
  );
}
