import { useEffect, useRef } from 'react';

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

interface Packet {
  from: number;
  to: number;
  progress: number;
  speed: number;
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
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const NODE_COUNT = 26;
    const nodes: Node3D[] = [];
    const radius = 290;

    for (let i = 0; i < NODE_COUNT; i++) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / NODE_COUNT);
      const theta = Math.PI * (1 + Math.sqrt(5)) * (i + 0.5);
      const r = radius * (0.68 + Math.random() * 0.32);

      nodes.push({
        x: r * Math.sin(phi) * Math.cos(theta),
        y: r * Math.sin(phi) * Math.sin(theta),
        z: r * Math.cos(phi),
        radius: 2 + Math.random() * 1.8,
        color: i % 3 === 0 ? '#00e5a0' : '#38bdf8',
        label: i < NODE_LABELS.length ? NODE_LABELS[i] : undefined,
      });
    }

    const packets: Packet[] = Array.from({ length: 5 }, () => {
      const from = Math.floor(Math.random() * NODE_COUNT);
      let to = Math.floor(Math.random() * NODE_COUNT);
      while (to === from) to = Math.floor(Math.random() * NODE_COUNT);
      return { from, to, progress: Math.random(), speed: 0.008 + Math.random() * 0.008 };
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
      if (isVisible && !animId && !prefersReducedMotion) {
        animId = requestAnimationFrame(render);
      }
    });
    observer.observe(canvas);

    function render() {
      if (!isVisible) {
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

      const maxDist = 160;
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

      // Traveling data packets along edges
      if (!prefersReducedMotion) {
        for (const p of packets) {
          p.progress += p.speed;
          if (p.progress >= 1) {
            p.progress = 0;
            p.from = p.to;
            let next = Math.floor(Math.random() * NODE_COUNT);
            while (next === p.from) next = Math.floor(Math.random() * NODE_COUNT);
            p.to = next;
          }
          const a = projected[p.from];
          const b = projected[p.to];
          const px = a.px + (b.px - a.px) * p.progress;
          const py = a.py + (b.py - a.py) * p.progress;
          ctx!.beginPath();
          ctx!.fillStyle = '#00e5a0';
          ctx!.shadowColor = '#00e5a0';
          ctx!.shadowBlur = 8;
          ctx!.arc(px, py, 2.1, 0, Math.PI * 2);
          ctx!.fill();
          ctx!.shadowBlur = 0;
        }
      }

      // Depth-sorted nodes + hover tooltip
      const sorted = [...projected].sort((a, b) => a.z - b.z);
      for (const p of sorted) {
        const dx = p.px - mousePx;
        const dy = p.py - mousePy;
        const isHovered = Math.hypot(dx, dy) < 28;

        ctx!.beginPath();
        ctx!.fillStyle = isHovered ? '#ffffff' : p.color;
        ctx!.shadowColor = p.color;
        ctx!.shadowBlur = isHovered ? 16 : p.scale * 8;
        ctx!.arc(p.px, p.py, Math.max(1, isHovered ? p.radius * 1.6 : p.radius), 0, Math.PI * 2);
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

    if (!prefersReducedMotion) {
      animId = requestAnimationFrame(render);
    } else {
      render();
    }

    return () => {
      cancelAnimationFrame(animId);
      observer.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMouseMove);
    };
  }, []);

  return (
    <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
      <canvas ref={canvasRef} className="h-full w-full opacity-65" />
    </div>
  );
}
