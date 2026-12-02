export function TutoringFlowDiagram() {
  return (
    <svg
      viewBox="0 0 480 130"
      role="img"
      aria-label="Soutien Scolaire Request Lifecycle: Student Request to RBAC Authorization to Teacher Assignment and Encrypted Messaging"
      className="block w-full max-w-[480px]"
    >
      <rect x="15" y="45" width="115" height="34" rx="6" className="fill-bg-tint stroke-line" />
      <text x="72" y="66" fontSize="11" textAnchor="middle" className="fill-ink-soft font-mono">
        Student (Request)
      </text>

      <rect x="165" y="45" width="145" height="34" rx="6" className="fill-accent-soft stroke-accent" />
      <text x="237" y="66" fontSize="11" textAnchor="middle" className="fill-ink font-mono font-medium">
        Spring Security (RBAC)
      </text>

      <rect x="345" y="45" width="120" height="34" rx="6" className="fill-bg-tint stroke-line" />
      <text x="405" y="66" fontSize="11" textAnchor="middle" className="fill-ink-soft font-mono">
        Teacher (Assigned)
      </text>

      <path d="M130 62 L165 62" className="fill-none stroke-ink-mute" strokeWidth={1.5} />
      <path d="M310 62 L345 62" className="fill-none stroke-ink-mute" strokeWidth={1.5} />

      <text x="237" y="24" fontSize="10.5" textAnchor="middle" className="fill-ink-mute font-mono">
        Lifecycle State Guard &middot; Scoped Messaging
      </text>
    </svg>
  );
}
