export function TaskPipelineDiagram() {
  return (
    <svg
      viewBox="0 0 480 130"
      role="img"
      aria-label="FocusForge Kanban Pipeline: Backlog to In Progress to Review to Done"
      className="block w-full max-w-[480px]"
    >
      <rect x="10" y="45" width="95" height="34" rx="6" className="fill-bg-tint stroke-line" />
      <text x="57" y="66" fontSize="11.5" textAnchor="middle" className="fill-ink-soft font-mono">
        Backlog
      </text>

      <rect x="130" y="45" width="95" height="34" rx="6" className="fill-accent-soft stroke-accent" />
      <text x="177" y="66" fontSize="11.5" textAnchor="middle" className="fill-ink font-mono font-medium">
        In Progress
      </text>

      <rect x="250" y="45" width="95" height="34" rx="6" className="fill-bg-tint stroke-line" />
      <text x="297" y="66" fontSize="11.5" textAnchor="middle" className="fill-ink-soft font-mono">
        Review
      </text>

      <rect x="370" y="45" width="100" height="34" rx="6" className="fill-accent-soft stroke-accent" />
      <text x="420" y="66" fontSize="11.5" textAnchor="middle" className="fill-ink font-mono font-medium">
        Completed
      </text>

      <path d="M105 62 L130 62" className="fill-none stroke-ink-mute" strokeWidth={1.5} />
      <path d="M225 62 L250 62" className="fill-none stroke-ink-mute" strokeWidth={1.5} />
      <path d="M345 62 L370 62" className="fill-none stroke-ink-mute" strokeWidth={1.5} />

      <text x="240" y="24" fontSize="10.5" textAnchor="middle" className="fill-ink-mute font-mono">
        Validated State Machine &middot; JWT Access
      </text>
    </svg>
  );
}
