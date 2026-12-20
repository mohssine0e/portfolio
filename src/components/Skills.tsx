import type { TechnicalSkills } from '../types';
import { TerminalSection } from './TerminalSection';

function TreeBlock({ dir, items }: { dir: string; items: string[] }) {
  if (!items?.length) return null;
  return (
    <div className="mb-6 break-inside-avoid">
      <p className="font-mono text-[0.85rem] text-accent">├── {dir}/</p>
      <ul className="mt-1 space-y-1 pl-4">
        {items.map((item, i) => (
          <li key={item} className="flex gap-2 font-mono text-[0.82rem] leading-snug text-ink-soft">
            <span className="shrink-0 text-ink-mute">{i === items.length - 1 ? '└──' : '├──'}</span>
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Skills({ skills }: { skills: TechnicalSkills }) {
  const dirs: [string, string[]][] = [
    ['programming', skills.programming],
    ['backend', skills.backend],
    ['frontend', skills.frontend],
    ['databases', skills.databases],
    ['devops-tools', skills.devops_tools],
    ['concepts', skills.concepts],
    ...(skills.other?.length ? [['other', skills.other] as [string, string[]]] : []),
  ];

  return (
    <TerminalSection id="skills" label="02 — Skills" title="Toolbox" command="tree ~/skills" tint>
      <p className="font-mono text-[0.85rem] text-ink-mute">~/skills</p>
      <div className="mt-2 columns-1 gap-x-10 sm:columns-2 lg:columns-3">
        {dirs.map(([dir, items]) => (
          <TreeBlock key={dir} dir={dir} items={items} />
        ))}
      </div>
    </TerminalSection>
  );
}
