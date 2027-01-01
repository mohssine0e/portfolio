import type { ReactNode } from 'react';
import type { Education, Experience, Personal } from '../types';
import { TerminalSection } from './TerminalSection';

function Row({ k, children, last = false }: { k: string; children: ReactNode; last?: boolean }) {
  return (
    <p className="break-words">
      <span className="text-accent">&quot;{k}&quot;</span>
      <span className="text-ink-mute">: </span>
      {children}
      {!last && <span className="text-ink-mute">,</span>}
    </p>
  );
}

function JsonArray({ items }: { items: string[] }) {
  if (items.length === 0) return <span className="text-ink-mute">[]</span>;
  return (
    <span className="block">
      <span className="text-ink-mute">[</span>
      <span className="block pl-4">
        {items.map((item, i) => (
          <span key={i} className="block break-words text-ink">
            &quot;{item}&quot;
            {i < items.length - 1 && <span className="text-ink-mute">,</span>}
          </span>
        ))}
      </span>
      <span className="text-ink-mute">]</span>
    </span>
  );
}

export function About({
  personal,
  experience,
  education,
  interests,
}: {
  personal: Personal;
  experience: Experience[];
  education: Education[];
  interests: string[];
}) {
  const experienceLines = experience.map(
    (e) => `${e.position} @ ${e.company}${e.duration ? ` · ${e.duration}` : ''}`,
  );
  const educationLines = education.map(
    (e) => `${e.degree} — ${e.institution} (${e.period})`,
  );

  return (
    <TerminalSection id="about" label="01 — About" title="Profile" command="cat ~/profile.json" width="prose">
      <div className="spotlight-parent relative overflow-hidden rounded-xl border border-line bg-bg-tint p-5 font-mono text-[0.82rem] leading-relaxed sm:p-6">
        <span className="spotlight" />
        <p className="text-ink-mute">{'{'}</p>
        <div className="space-y-1 pl-4">
          <Row k="name">
            <span className="text-ink">&quot;{personal.name}&quot;</span>
          </Row>
          <Row k="role">
            <span className="text-ink">&quot;{personal.title}&quot;</span>
          </Row>
          <Row k="location">
            <span className="text-ink">&quot;{personal.location}&quot;</span>
          </Row>
          <Row k="email">
            <span className="text-ink">&quot;{personal.email}&quot;</span>
          </Row>
          <Row k="availability">
            <span className="text-ink">&quot;{personal.availability}&quot;</span>
          </Row>
          <Row k="summary">
            <span className="text-ink-soft">&quot;{personal.description}&quot;</span>
          </Row>
          <Row k="education">
            <JsonArray items={educationLines} />
          </Row>
          <Row k="experience">
            <JsonArray items={experienceLines} />
          </Row>
          <Row k="interests" last>
            <JsonArray items={interests} />
          </Row>
        </div>
        <p className="text-ink-mute">{'}'}</p>
      </div>
    </TerminalSection>
  );
}
