import { useEffect, useRef, useState, type ComponentType, type CSSProperties } from 'react';
import type { Project } from '../types';
import { Icon } from './Icon';
import { TerminalSection } from './TerminalSection';
import { useScrollLock } from '../hooks/useScrollLock';
import { MicroservicesDiagram } from './diagrams/MicroservicesDiagram';
import { RolesDiagram } from './diagrams/RolesDiagram';
import { PaaSArchitectureDiagram } from './diagrams/PaaSArchitectureDiagram';
import { TaskPipelineDiagram } from './diagrams/TaskPipelineDiagram';
import { TutoringFlowDiagram } from './diagrams/TutoringFlowDiagram';

const DIAGRAMS: Record<string, ComponentType> = {
  deployment: PaaSArchitectureDiagram,
  microservices: MicroservicesDiagram,
  'Distributed Student Enrollment Platform': MicroservicesDiagram,
  'Student Enrollment System - Microservices Architecture': MicroservicesDiagram,
  'University Academic Management Platform': RolesDiagram,
  'FocusForge — Productivity & Task Platform': TaskPipelineDiagram,
  'FocusForge': TaskPipelineDiagram,
  'Soutien Scolaire — Tutoring Management API': TutoringFlowDiagram,
  'Soutien Scolaire API': TutoringFlowDiagram,
};

function WorkflowDiagram({ steps, detail }: { steps: string[]; detail: string }) {
  return (
    <div role="img" aria-label={steps.join(' to ') + ': ' + detail} className="flex min-h-32 flex-col justify-center gap-3 px-3 py-4">
      <div className="flex flex-wrap items-center justify-center gap-1.5 font-mono text-[0.68rem]">
        {steps.map((step, index) => (
          <div className="flex items-center gap-1.5" key={step}>
            {index > 0 && <span className="text-accent" aria-hidden="true">→</span>}
            <span className="rounded-md border border-accent/30 bg-accent-soft px-2 py-2 text-ink">{step}</span>
          </div>
        ))}
      </div>
      <p className="text-center font-mono text-[0.68rem] text-ink-mute">{detail}</p>
    </div>
  );
}

const FLOW: Record<string, { steps: string[]; detail: string }> = {
  analytics: { steps: ['SDK', 'REST API', 'PostgreSQL', 'Dashboard'], detail: 'Ingestion keys · event identity · retries · analytics' },
  learning: { steps: ['Concepts', 'Practice', 'Labs', 'Recall'], detail: 'Workflow editing · local validation · mastery tracking' },
  kubernetes: { steps: ['Learn', 'kubectl', 'Debug', 'Review'], detail: 'Real cluster practice · scenarios · progress' },
};

function ProjectPreview({ project }: { project: Project }) {
  const Diagram = DIAGRAMS[project.diagram ?? project.name];
  const flow = project.diagram ? FLOW[project.diagram] : undefined;
  if (project.image) {
    return <img src={project.image} alt={project.name + ' screenshot'} width={1280} height={720}
      loading="lazy" decoding="async" draggable={false} className="block aspect-video w-full object-cover object-top" />;
  }
  if (Diagram) return <div className="p-3.5"><Diagram /></div>;
  if (flow) return <WorkflowDiagram {...flow} />;
  return <WorkflowDiagram steps={project.technologies.slice(0, 3)} detail="Core technologies" />;
}

const LANG_COLORS: Record<string, string> = {
  Java: '#f89820',
  'Spring Boot': '#6db33f',
  React: '#61dafb',
  Laravel: '#ff2d20',
  PHP: '#777bb4',
  Python: '#3776ab',
};

function primaryLangColor(tech: string[]): string {
  for (const t of tech) {
    const match = Object.keys(LANG_COLORS).find((lang) => t === lang || t.startsWith(lang + ' '));
    if (match) return LANG_COLORS[match];
  }
  return '#00e5a0';
}

function repoLabel(project: Project): string {
  if (project.github) {
    try {
      return new URL(project.github).pathname.replace(/^\/|\/$/g, '');
    } catch {
      /* fall through */
    }
  }
  return project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

function ProjectCard({
  project,
  onSelect,
}: {
  project: Project;
  onSelect: () => void;
}) {
  const dotColor = primaryLangColor(project.technologies);
  const repo = repoLabel(project);

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={'Inspect ' + project.name}
      onClick={onSelect}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onSelect();
        }
      }}
      className="project-card spotlight-parent flex h-full w-full cursor-pointer flex-col"
    >
      <span className="spotlight" />
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: dotColor }} />
          <span className="truncate font-mono text-sm text-ink-soft">{repo}</span>
        </div>
      </div>
      <div className="mb-2 flex flex-wrap items-center gap-2 font-mono text-[0.68rem]">
        {project.kind && <span className="text-accent">{project.kind}</span>}
        {project.status && <span className="rounded-full border border-line px-2 py-0.5 text-ink-mute">{project.status}</span>}
      </div>
      <h3 className="text-[1.2rem] font-medium leading-snug">{project.name}</h3>
      <p className="mt-1 mb-4 text-sm leading-relaxed text-ink-soft">{project.description}</p>

      <div className="browser-window mb-5">
        <div className="browser-chrome relative">
          <span className="browser-dot bg-[#ff5f57]" />
          <span className="browser-dot bg-[#febc2e]" />
          <span className="browser-dot bg-[#28c840]" />
          <span className="browser-address">architecture / {repo.split('/').pop()}</span>
        </div>
        <ProjectPreview project={project} />
      </div>

      <div className="mt-auto flex flex-wrap gap-1.5">
        {project.technologies.slice(0, 5).map((t, i) => (
          <span key={t} className="chip" style={{ '--i': i } as CSSProperties}>
            {t}
          </span>
        ))}
        {project.technologies.length > 5 && (
          <span className="chip">+{project.technologies.length - 5}</span>
        )}
      </div>
    </div>
  );
}

function ProjectModal({
  project,
  onClose,
}: {
  project: Project;
  onClose: () => void;
}) {
  const dotColor = primaryLangColor(project.technologies);
  const repo = repoLabel(project);
  const [copied, setCopied] = useState(false);
  const resetTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  useScrollLock(true);

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    return () => previouslyFocused?.focus();
  }, []);

  useEffect(() => () => clearTimeout(resetTimer.current), []);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
      if (e.key === 'Tab') {
        const controls = panelRef.current?.querySelectorAll<HTMLElement>('button:not([disabled]), a[href]');
        if (!controls?.length) return;
        const first = controls[0];
        const last = controls[controls.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  async function copyClone() {
    if (!project.github) return;
    try {
      await navigator.clipboard.writeText(`git clone ${project.github}.git`);
      setCopied(true);
      clearTimeout(resetTimer.current);
      resetTimer.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      window.open(project.github, '_blank', 'noopener,noreferrer');
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${project.name} details`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="modal-overlay fixed inset-0 z-50 flex items-center justify-center bg-bg/80 p-4 backdrop-blur-md sm:p-6"
    >
      <div
        ref={panelRef}
        className="modal-panel relative max-h-[88vh] w-full max-w-[680px] overflow-y-auto rounded-xl border border-line bg-bg-raised p-6 shadow-[0_24px_70px_rgba(0,0,0,0.75)]"
      >
        <div className="mb-4 flex items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-2">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: dotColor }} />
            <span className="truncate font-mono text-sm text-ink-soft">{repo}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            ref={closeRef}
            aria-label="Close project details"
            className="cursor-pointer rounded border border-line bg-bg px-2 py-1 font-mono text-xs text-ink-mute transition-colors hover:border-accent hover:text-accent"
          >
            ESC
          </button>
        </div>

        <h3 className="text-xl font-semibold text-ink">{project.name}</h3>
        <p className="mt-2 mb-5 text-sm leading-relaxed text-ink-soft">{project.description}</p>

        <div className="browser-window mb-5">
          <div className="browser-chrome relative">
            <span className="browser-dot bg-[#ff5f57]" />
            <span className="browser-dot bg-[#febc2e]" />
            <span className="browser-dot bg-[#28c840]" />
            <span className="browser-address">architecture / {repo.split('/').pop()}</span>
            {copied && (
              <span
                role="status"
                className="absolute inset-y-0 right-2 flex items-center gap-1 bg-bg-raised pl-2 font-mono text-[0.68rem] text-accent"
              >
                <Icon name="check" className="h-3 w-3" /> copied
              </span>
            )}
          </div>
          <ProjectPreview project={project} />
        </div>

        <div className="mb-5 flex flex-wrap gap-1.5">
          {project.technologies.map((t) => (
            <span key={t} className="chip">
              {t}
            </span>
          ))}
        </div>

        <ul className="mb-6 space-y-1.5 font-mono text-[0.84rem] text-ink-soft">
          {project.features.map((f, i) => (
            <li key={i} className="flex gap-2">
              <span className="shrink-0 text-accent">+</span>
              <span>{f}</span>
            </li>
          ))}
        </ul>

        <div className="flex flex-wrap gap-3 border-t border-line pt-4">
          {project.github && (
            <>
              <button type="button" onClick={copyClone} className="btn btn-ghost text-xs">
                <Icon name="copy" /> git clone
              </button>
              <a href={project.github} target="_blank" rel="noopener noreferrer" className="btn btn-primary text-xs">
                <Icon name="github" /> View on GitHub
              </a>
            </>
          )}
          {project.live_demo && (
            <a href={project.live_demo} target="_blank" rel="noopener noreferrer" className="btn btn-ghost text-xs">
              <Icon name="external-link" /> Live demo
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

export function Projects({
  projects,
  techFilter,
  onClearFilter,
}: {
  projects: Project[];
  techFilter?: string | null;
  onClearFilter?: () => void;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);

  const visibleProjects = techFilter
    ? projects.filter((p) =>
        p.technologies.some((t) => t.toLowerCase().includes(techFilter.toLowerCase())),
      )
    : projects;

  function checkScroll() {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 10);
    setCanScrollRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 10);
  }

  useEffect(() => {
    checkScroll();
    const el = scrollRef.current;
    if (!el) return;
    el.addEventListener('scroll', checkScroll, { passive: true });
    window.addEventListener('resize', checkScroll, { passive: true });
    return () => {
      el.removeEventListener('scroll', checkScroll);
      window.removeEventListener('resize', checkScroll);
    };
  }, [projects, techFilter]);

  function scroll(direction: 'prev' | 'next') {
    const el = scrollRef.current;
    if (!el) return;
    const cardWidth = el.querySelector<HTMLElement>('.project-card-slot')?.offsetWidth ?? 440;
    const scrollAmount = cardWidth + 24;
    el.scrollBy({
      left: direction === 'prev' ? -scrollAmount : scrollAmount,
      behavior: 'smooth',
    });
  }

  return (
    <TerminalSection
      id="projects"
      label="04 — Projects"
      title="Selected work"
      command="ls -1 ~/projects"
      exitLine={`${projects.length} repositories · select a project to inspect its architecture`}
    >
      <div className="relative">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <p className="font-mono text-xs text-ink-mute">
              <span className="text-accent">&gt;</span>{' '}
              {techFilter
                ? `filtered by ${techFilter} (${visibleProjects.length})`
                : `scroll or inspect a project (${visibleProjects.length} repositories)`}
            </p>
            {techFilter && onClearFilter && (
              <button
                type="button"
                onClick={onClearFilter}
                aria-label="Clear project filter"
                className="hv-first cursor-pointer rounded border border-accent/40 bg-accent-soft px-2 py-0.5 font-mono text-[0.68rem] text-accent hover:bg-accent hover:text-bg"
              >
                <span className="hv-char">c</span>lear &times;
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => scroll('prev')}
              disabled={!canScrollLeft}
              aria-label="Scroll to previous project"
              className="btn btn-ghost px-2.5 py-1 font-mono text-xs disabled:pointer-events-none disabled:opacity-30"
            >
              &larr; prev
            </button>
            <button
              type="button"
              onClick={() => scroll('next')}
              disabled={!canScrollRight}
              aria-label="Scroll to next project"
              className="btn btn-ghost px-2.5 py-1 font-mono text-xs disabled:pointer-events-none disabled:opacity-30"
            >
              next &rarr;
            </button>
          </div>
        </div>

        <div
          ref={scrollRef}
          className="flex snap-x snap-mandatory gap-6 overflow-x-auto pt-1 pb-6 scroll-smooth"
          style={{ scrollbarWidth: 'thin' }}
        >
          {visibleProjects.length === 0 && (
            <p className="py-6 text-sm text-ink-soft">No projects match this technology. Clear the filter to see all work.</p>
          )}
          {visibleProjects.map((p) => (
            <div
              key={p.id}
              className="project-card-slot flex w-[88vw] max-w-[460px] shrink-0 snap-start sm:max-w-[480px]"
            >
              <ProjectCard project={p} onSelect={() => setSelectedProject(p)} />
            </div>
          ))}
        </div>
      </div>

      {selectedProject && (
        <ProjectModal project={selectedProject} onClose={() => setSelectedProject(null)} />
      )}
    </TerminalSection>
  );
}
