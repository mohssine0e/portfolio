import { useEffect, useState } from 'react';
import Lenis from 'lenis';
import { usePortfolioData } from './hooks/usePortfolioData';
import { useSpotlightTracking } from './hooks/useSpotlightTracking';
import { CursorGlow } from './components/CursorGlow';
import { HelpTerminal } from './components/HelpTerminal';
import { GutterRail } from './components/GutterRail';
import { Hero } from './components/Hero';
import { About } from './components/About';
import { Skills } from './components/Skills';
import { ExperienceEducation } from './components/Experience';
import { Projects } from './components/Projects';
import { MoreBadges } from './components/MoreBadges';
import { Contact } from './components/Contact';
import { Footer } from './components/Footer';
import { Wrap } from './components/Wrap';
import { FloatingDock } from './components/FloatingDock';
import { CommandPalette } from './components/CommandPalette';
import { ScrollProgress } from './components/ScrollProgress';
import { CVModal } from './components/CVModal';
import { QuickPingModal } from './components/QuickPingModal';

const BOOT_LINES = ['[ ok ] fonts.woff2 self-hosted', '[ ok ] data.json parsed', '[ ok ] sections mounted'];

/** Fake boot log, played once per browser session on the first visit only. */
function shouldBoot() {
  try {
    return (
      !sessionStorage.getItem('booted') && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  } catch {
    return false;
  }
}

export default function App() {
  const state = usePortfolioData();
  const [booting, setBooting] = useState(shouldBoot);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [techFilter, setTechFilter] = useState<string | null>(null);
  const [cvLang, setCvLang] = useState<'en' | 'fr' | null>(null);
  const [pingOpen, setPingOpen] = useState(false);
  useSpotlightTracking();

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
    return () => {
      cancelAnimationFrame(rafId);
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

  useEffect(() => {
    if (!booting) return;
    const t = setTimeout(() => {
      try {
        sessionStorage.setItem('booted', '1');
      } catch {
        /* storage blocked */
      }
      setBooting(false);
    }, 450);
    return () => clearTimeout(t);
  }, [booting]);

  if (state.status === 'loading' || booting) {
    return (
      <Wrap className="pt-12 font-mono text-sm">
        <p className="text-ink-soft">
          <span className="text-accent">$</span> ./portfolio --load
        </p>
        {booting &&
          BOOT_LINES.map((line, i) => (
            <p
              key={line}
              className="boot-line text-ink-mute"
              style={{ animationDelay: `${0.08 + i * 0.1}s` }}
            >
              <span className="text-accent">{line.slice(0, 6)}</span>
              {line.slice(6)}
            </p>
          ))}
        <p className="boot-line" style={{ animationDelay: booting ? '0.35s' : '0s' }}>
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
      <About personal={data.personal} />
      <Skills skills={data.technical_skills} />
      <ExperienceEducation experience={data.experience} education={data.education} />
      <Projects
        projects={data.projects}
        techFilter={techFilter}
        onClearFilter={() => setTechFilter(null)}
      />
      <MoreBadges
        certifications={data.certifications}
        leadership={data.leadership}
        languages={data.languages}
        interests={data.interests}
      />
      <Contact data={data} />
      <Footer name={data.personal.name} socials={data.socials} />
      <FloatingDock onOpenPalette={() => setPaletteOpen(true)} />
      <CommandPalette isOpen={paletteOpen} onClose={() => setPaletteOpen(false)} data={data} />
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
    </>
  );
}
