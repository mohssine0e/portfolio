import type { ReactNode } from 'react';
import type { Certification, Language, LeadershipRole } from '../types';
import { TerminalSection } from './TerminalSection';

function Key({ children }: { children: string }) {
  return <span className="text-accent">{children}</span>;
}

function Line({ indent = 0, children }: { indent?: number; children: ReactNode }) {
  return (
    <p className="break-words" style={{ paddingLeft: `${indent * 0.9}rem` }}>
      {children}
    </p>
  );
}

export function MoreBadges({
  certifications,
  leadership,
  languages,
  interests,
}: {
  certifications: Certification[];
  leadership: { roles: LeadershipRole[] };
  languages: Language[];
  interests: string[];
}) {
  return (
    <TerminalSection
      id="more"
      label="04.1 — Extras"
      title="Certifications, languages & leadership"
      command="cat extras.yml"
      tint
    >
      <div className="spotlight-parent relative overflow-hidden rounded-xl border border-line bg-bg-tint p-5 font-mono text-[0.82rem] leading-relaxed sm:p-6">
        <span className="spotlight" />

        <Line>
          <Key>certifications:</Key>
        </Line>
        {certifications.map((c) => (
          <div key={c.id} className="mt-1">
            <Line indent={1}>
              <span className="text-ink-mute">- </span>
              <Key>name:</Key> <span className="text-ink">{c.name}</span>
            </Line>
            <Line indent={2}>
              <Key>issuer:</Key> <span className="text-ink-soft">{c.issuer}</span>
            </Line>
            <Line indent={2}>
              <Key>earned:</Key>{' '}
              <span className="text-ink-soft">
                {c.status === 'in-progress' ? 'in progress' : c.year}
              </span>
            </Line>
          </div>
        ))}

        <Line>
          <span className="mt-4 block" />
          <Key>languages:</Key>
        </Line>
        {languages.map((l) => (
          <div key={l.language} className="mt-1">
            <Line indent={1}>
              <span className="text-ink-mute">- </span>
              <Key>language:</Key> <span className="text-ink">{l.language}</span>
            </Line>
            <Line indent={2}>
              <Key>proficiency:</Key> <span className="text-ink-soft">{l.proficiency}</span>
            </Line>
          </div>
        ))}

        <Line>
          <span className="mt-4 block" />
          <Key>leadership:</Key>
        </Line>
        {leadership.roles.map((r) => (
          <div key={r.title} className="mt-1">
            <Line indent={1}>
              <span className="text-ink-mute">- </span>
              <Key>title:</Key> <span className="text-ink">{r.title}</span>
            </Line>
            <Line indent={2}>
              <Key>organization:</Key> <span className="text-ink-soft">{r.organization}</span>
            </Line>
            <Line indent={2}>
              <Key>responsibilities:</Key>
            </Line>
            {r.responsibilities.map((resp, i) => (
              <Line key={i} indent={3}>
                <span className="text-ink-mute">- </span>
                <span className="text-ink-soft">{resp}</span>
              </Line>
            ))}
          </div>
        ))}

        <Line>
          <span className="mt-4 block" />
          <Key>interests:</Key>
        </Line>
        {interests.map((interest) => (
          <Line key={interest} indent={1}>
            <span className="text-ink-mute">- </span>
            <span className="text-ink-soft">{interest}</span>
          </Line>
        ))}
      </div>
    </TerminalSection>
  );
}
