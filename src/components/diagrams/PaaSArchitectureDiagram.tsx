export function PaaSArchitectureDiagram() {
  const nodes = [
    { x: 8, y: 14, w: 116, title: 'Spring API', sub: 'deployment request' },
    { x: 182, y: 14, w: 116, title: 'PostgreSQL', sub: 'transaction + outbox' },
    { x: 356, y: 14, w: 116, title: 'RabbitMQ', sub: 'durable queue' },
    { x: 356, y: 105, w: 116, title: 'Worker', sub: 'atomic job claim' },
    { x: 182, y: 105, w: 116, title: 'Docker', sub: 'build + readiness' },
    { x: 8, y: 105, w: 116, title: 'SSE logs', sub: 'live deployment UI' },
  ];
  return (
    <svg viewBox="0 0 480 170" role="img" aria-label="microPass deployment flow: Spring REST API stores deployment and outbox in PostgreSQL; publisher sends to durable RabbitMQ queue; worker atomically claims, builds and checks Docker candidate, streams logs with SSE." className="block w-full max-w-[480px]">
      {['M124 40 H182','M298 40 H356','M414 66 V105','M356 131 H298','M182 131 H124'].map((d) => (
        <path key={d} d={d} className="stroke-ink-mute fill-none" strokeWidth={1.5} />
      ))}
      <g className="fill-accent font-mono" fontSize="11" textAnchor="middle">
        <text x="153" y="35">→</text><text x="327" y="35">→</text>
        <text x="414" y="88">↓</text><text x="327" y="126">←</text><text x="153" y="126">←</text>
      </g>
      {nodes.map((n, i) => (
        <g key={n.title}>
          <rect x={n.x} y={n.y} width={n.w} height={52} rx={6} className={i === 1 || i === 3 ? 'fill-accent-soft stroke-accent' : 'fill-bg-tint stroke-line'} />
          <text x={n.x+n.w/2} y={n.y+22} fontSize="11.5" textAnchor="middle" className="fill-ink font-mono">{n.title}</text>
          <text x={n.x+n.w/2} y={n.y+38} fontSize="8" textAnchor="middle" className="fill-ink-mute font-mono">{n.sub}</text>
        </g>
      ))}
    </svg>
  );
}
