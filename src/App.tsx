import { useEffect, useState } from 'react';
import Lenis from 'lenis';
import { setLenis } from './lib/lenis';
import { usePortfolioData } from './hooks/usePortfolioData';
import { useSpotlightTracking } from './hooks/useSpotlightTracking';
import { useInteractionSounds } from './hooks/useInteractionSounds';
import { CursorGlow } from './components/CursorGlow';
import { Cursor } from './components/Cursor';
import { InvertLens } from './components/InvertLens';
import { HelpTerminal } from './components/HelpTerminal';
import { GutterRail } from './components/GutterRail';
import { Hero } from './components/Hero';
import { About } from './components/About';
import { Skills } from './components/Skills';
import { ExperienceEducation } from './components/Experience';
import { Projects } from './components/Projects';
import { GitHubActivity } from './components/GitHubActivity';
import { MoreBadges } from './components/MoreBadges';
import { Contact } from './components/Contact';
import { Footer } from './components/Footer';
import { Wrap } from './components/Wrap';
import { FloatingDock } from './components/FloatingDock';
import { CommandPalette } from './components/CommandPalette';
import { ScrollProgress } from './components/ScrollProgress';
import { CVModal } from './components/CVModal';
import { QuickPingModal } from './components/QuickPingModal';
import { AsciiIntro } from './components/AsciiIntro';
import { LensAsciiLayer } from './components/LensAsciiLayer';

export default function App() {
  const state = usePortfolioData();
  const [intro, setIntro] = useState(true);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [techFilter, setTechFilter] = useState<string | null>(null);
  const [cvLang, setCvLang] = useState<'en' | 'fr' | null>(null);
  const [pingOpen, setPingOpen] = useState(false);
  useSpotlightTracking();
  useInteractionSounds();

  // Smooth inertia scrolling via Lenis
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const lenis = new Lenis({
      duration: 1.1,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    });
    let rafId = 0;
    function raf(time: number) {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    }
    rafId = requestAnimationFrame(raf);
    setLenis(lenis);
    return () => {
      cancelAnimationFrame(rafId);
      setLenis(null);
      lenis.destroy();
    };
  }, []);

  // Global hotkeys: Cmd+K / Ctrl+K and '/' for Command Palette
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement;
      const isInput = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA';
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      } else if (e.key === '/' && !isInput && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        setPaletteOpen(true);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  if (state.status === 'loading') {
    return (
      <Wrap className="pt-12 font-mono text-sm">
        <p className="text-ink-soft">
          <span className="text-accent">$</span> ./portfolio --load
        </p>
        <p>
          <span className="cursor-blink text-accent">█</span>
        </p>
      </Wrap>
    );
  }

  if (state.status === 'error') {
    return (
      <Wrap className="pt-12">
        <p className="font-mono text-sm text-amber-400">
          ✗ failed to load portfolio data — exit code 1. Refresh to retry.
        </p>
      </Wrap>
    );
  }

  const { data } = state;

  return (
    <>
      <a href="#about" className="skip-link">
        Skip to content
      </a>
      <ScrollProgress />
      <GutterRail />
      <Hero
        data={data}
        onSelectTech={(tech) => {
          setTechFilter(tech);
          document.getElementById('projects')?.scrollIntoView({ behavior: 'smooth' });
        }}
        onOpenCV={(lang) => setCvLang(lang)}
        onOpenPing={() => setPingOpen(true)}
      />
      <About
        personal={data.personal}
        experience={data.experience}
        education={data.education}
        interests={data.interests}
      />
      <Skills skills={data.technical_skills} />
      <ExperienceEducation
        experience={data.experience}
        education={data.education}
        author={data.personal.name}
      />
      <Projects
        projects={data.projects}
        techFilter={techFilter}
        onClearFilter={() => setTechFilter(null)}
      />
      <GitHubActivity githubUrl={data.socials.github} />
      <MoreBadges
        certifications={data.certifications}
        leadership={data.leadership}
        languages={data.languages}
        interests={data.interests}
      />
      <Contact data={data} onOpenCV={(lang) => setCvLang(lang)} />
      <Footer name={data.personal.name} socials={data.socials} />
      <FloatingDock onOpenPalette={() => setPaletteOpen(true)} />
      <CommandPalette
        isOpen={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        data={data}
        onOpenCV={(lang) => setCvLang(lang)}
      />
      <CVModal
        lang={cvLang}
        cvEn={data.socials.cv_en}
        cvFr={data.socials.cv_fr}
        onClose={() => setCvLang(null)}
        onSwitchLang={(l) => setCvLang(l)}
      />
      <QuickPingModal
        isOpen={pingOpen}
        onClose={() => setPingOpen(false)}
        fallbackEmail={data.personal.email}
      />
      <HelpTerminal socials={data.socials} />
      <CursorGlow />
      <Cursor />
      <InvertLens />
      <LensAsciiLayer />
      {intro && <AsciiIntro onDone={() => setIntro(false)} />}
    </>
  );
}
