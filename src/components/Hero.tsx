import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { PortfolioData } from '../types';
import { useTypewriter } from '../hooks/useTypewriter';
import { Icon } from './Icon';
import { Wrap } from './Wrap';
import { Network3DMesh } from './Network3DMesh';
import { Magnetic } from './Magnetic';
import { play } from '../lib/sfx';
import { LENS_RADIUS, lensState, subscribeLensOpen } from '../lib/lensState';

const STACK_ITEMS = [
  {
    name: 'Java',
    icon: (
      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 text-amber-400" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M17 8h1a4 4 0 1 1 0 8h-1" />
        <path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z" />
        <line x1="6" y1="2" x2="6" y2="4" />
        <line x1="10" y1="2" x2="10" y2="4" />
        <line x1="14" y1="2" x2="14" y2="4" />
      </svg>
    ),
  },
  {
    name: 'Spring Boot',
    icon: (
      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 text-accent" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M12 2a10 10 0 1 0 10 10" />
        <path d="M12 12l7-7" />
        <path d="M16 5h3v3" />
      </svg>
    ),
  },
  {
    name: 'Docker',
    icon: (
      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 text-sky-400" fill="none" stroke="currentColor" strokeWidth="2">
        <rect x="3" y="10" width="4" height="4" />
        <rect x="8" y="10" width="4" height="4" />
        <rect x="13" y="10" width="4" height="4" />
        <rect x="8" y="5" width="4" height="4" />
        <path d="M2 15h18c0 3-2.5 5-7 5H8c-4 0-6-2-6-5Z" />
      </svg>
    ),
  },
  {
    name: 'Kubernetes',
    icon: (
      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 text-blue-400" fill="none" stroke="currentColor" strokeWidth="2">
        <polygon points="12 2 20 7 20 17 12 22 4 17 4 7 12 2" />
        <circle cx="12" cy="12" r="3" />
      </svg>
    ),
  },
  {
    name: 'Terraform',
    icon: (
      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 text-purple-400" fill="none" stroke="currentColor" strokeWidth="2">
        <polygon points="4 4 11 8 11 15 4 11" />
        <polygon points="13 8 20 4 20 11 13 15" />
        <polygon points="13 16 20 12 20 19 13 23" />
      </svg>
    ),
  },
  {
    name: 'Testcontainers',
    icon: (
      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 text-emerald-400" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
        <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
        <line x1="12" y1="22.08" x2="12" y2="12" />
      </svg>
    ),
  },
  {
    name: 'GitHub Actions',
    icon: (
      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 text-ink-soft" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="12" cy="12" r="9" />
        <polygon points="10 8 16 12 10 16 10 8" />
      </svg>
    ),
  },
];

export function Hero({
  data,
  onSelectTech,
  onOpenCV,
  onOpenPing,
}: {
  data: PortfolioData;
  onSelectTech: (tech: string) => void;
  onOpenCV: (lang: 'en' | 'fr') => void;
  onOpenPing: () => void;
}) {
  const avatarRef = useRef<HTMLImageElement>(null);
  const avatarBoxRef = useRef<HTMLDivElement>(null);
  const hudRef = useRef<HTMLDivElement>(null);
  const [loaded, setLoaded] = useState(false);
  const [hudActive, setHudActive] = useState(false);
  const [telemetry, setTelemetry] = useState({ threads: 24, mem: 142, lat: 3.8, hex: '0x7F4A' });
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [roleIndex, setRoleIndex] = useState(0);
  const nameRef = useRef<HTMLHeadingElement>(null);
  const promptRef = useRef<HTMLParagraphElement>(null);
  const [promptLit, setPromptLit] = useState(
    () =>
      !(
        window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
        !window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ),
  );

  const ROLES = [
    data.personal.title,
    'Distributed Systems & Microservices',
    'Java 21 · Spring Boot 3 · Cloud-Native',
  ];

  const { typed, done } = useTypewriter('whoami --verbose', 40);

  useEffect(() => setLoaded(true), []);

  // On pointer devices the invert lens exists: keep the whoami line hidden
  // until the lens circle hovers over it. On touch / reduced motion it stays
  // visible and nothing is hidden.
  useEffect(() => {
    const capable =
      window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!capable) return;
    let raf = 0;
    function check() {
      raf = 0;
      const el = promptRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const cx = Math.max(r.left, Math.min(lensState.x, r.right));
      const cy = Math.max(r.top, Math.min(lensState.y, r.bottom));
      const R = LENS_RADIUS * lensState.scale;
      const hit =
        lensState.open && lensState.scale > 0.15 && Math.hypot(lensState.x - cx, lensState.y - cy) <= R;
      setPromptLit(hit);
      if (lensState.open) raf = requestAnimationFrame(check);
    }
    const unsub = subscribeLensOpen((open) => {
      if (open) {
        if (!raf) raf = requestAnimationFrame(check);
      } else {
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
        setPromptLit(false);
      }
    });
    return () => {
      unsub();
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  // Rotating terminal subtitle
  useEffect(() => {
    const id = setInterval(() => {
      setRoleIndex((prev) => (prev + 1) % ROLES.length);
    }, 4000);
    return () => clearInterval(id);
  }, [ROLES.length]);

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(data.personal.email);
      play('confirm');
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 1800);
    } catch {
      /* ignore */
    }
  }

  // Fluctuating minimal terminal numbers while hovering portrait
  useEffect(() => {
    if (!hudActive) return;
    const id = setInterval(() => {
      setTelemetry({
        threads: 20 + Math.floor(Math.random() * 12),
        mem: 136 + Math.floor(Math.random() * 18),
        lat: Number((3.1 + Math.random() * 1.4).toFixed(1)),
        hex: `0x${Math.floor(0x1000 + Math.random() * 0xefff)
          .toString(16)
          .toUpperCase()}`,
      });
    }, 180);
    return () => clearInterval(id);
  }, [hudActive]);

  // Subtle 3D tilt + mouse-following compact telemetry HUD on portrait hover
  useEffect(() => {
    const box = avatarBoxRef.current;
    const avatar = avatarRef.current;
    if (!box || !avatar || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    function onMove(e: MouseEvent) {
      const rect = box!.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const px = mx / rect.width - 0.5;
      const py = my / rect.height - 0.5;
      avatar!.style.transform = `perspective(500px) rotateY(${px * 8}deg) rotateX(${-py * 8}deg)`;
      if (hudRef.current) {
        hudRef.current.style.transform = `translate3d(${mx + 14}px, ${my - 28}px, 0)`;
      }
    }
    function onEnter() {
      setHudActive(true);
    }
    function onLeave() {
      setHudActive(false);
      avatar!.style.transform = '';
    }
    box.addEventListener('mousemove', onMove);
    box.addEventListener('mouseenter', onEnter);
    box.addEventListener('mouseleave', onLeave);
    return () => {
      box.removeEventListener('mousemove', onMove);
      box.removeEventListener('mouseenter', onEnter);
      box.removeEventListener('mouseleave', onLeave);
    };
  }, []);

  return (
    <header
      id="top"
      className={`hero relative flex min-h-[100svh] items-center overflow-hidden pt-10 pb-24 lg:py-14 ${loaded ? 'is-loaded' : ''} ${done ? 'is-typed' : ''}`}
    >
      {/* Subtle radial spotlight behind hero */}
      <div
        className="pointer-events-none absolute top-1/4 left-1/2 -z-10 h-[540px] w-[860px] -translate-x-1/2 rounded-full bg-accent/5 blur-[130px]"
        aria-hidden="true"
      />

      <Wrap className="relative z-[1] grid w-full grid-cols-1 items-center gap-12 lg:grid-cols-[1.08fr_0.92fr]">
        {/* Left Column: Status, Identity, Bio & Stack */}
        <div className="min-w-0">
          {/* Status Pill + One-Click Copy Email */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="mb-7 flex flex-wrap items-center gap-2.5"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-accent/35 bg-accent-soft px-3.5 py-1.5 font-mono text-xs text-accent shadow-[0_0_24px_rgba(0,229,160,0.18)]">
              <span className="pulse-dot h-2 w-2 rounded-full bg-accent" aria-hidden="true" />
              <span>Open to PFE Internships (5–6 mos) • {data.personal.location}</span>
            </div>
            <button
              type="button"
              onClick={copyEmail}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-line bg-bg-raised/75 px-3 py-1.5 font-mono text-[0.72rem] text-ink-soft transition-colors hover:border-accent/50 hover:text-accent"
            >
              <Icon name={copiedEmail ? 'check' : 'copy'} className="h-3 w-3 text-accent" />
              <span>{copiedEmail ? 'copied!' : data.personal.email}</span>
            </button>
          </motion.div>

          <p
            ref={promptRef}
            className={`terminal-line transition-[opacity,filter,transform] duration-300 ease-out ${
              promptLit
                ? 'translate-y-0 opacity-100 blur-none'
                : 'pointer-events-none translate-y-1 opacity-0 blur-[3px]'
            }`}
          >
            <span className="text-accent">guest@portfolio:~$</span>{' '}
            <span aria-hidden="true">
              {typed}
              {!done && <span className="cursor-blink text-accent">█</span>}
            </span>
          </p>

          <h1
            ref={nameRef}
            onMouseMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              e.currentTarget.style.setProperty('--hx', `${e.clientX - rect.left}px`);
              e.currentTarget.style.setProperty('--hy', `${e.clientY - rect.top}px`);
            }}
            style={{
              backgroundImage:
                'radial-gradient(220px circle at var(--hx, 50%) var(--hy, 50%), #00e5a0, #e6edf3 55%, #9aa5b1 100%)',
            }}
            className="hero-print mt-2 bg-clip-text text-[clamp(2.6rem,5.8vw,4.35rem)] leading-[1.06] font-bold tracking-tight text-transparent"
          >
            {data.personal.name}
          </h1>

          <div className="hero-fade hero-fade-1 mt-3 min-h-[1.6rem] font-mono text-[1.05rem] font-medium text-accent">
            <AnimatePresence mode="wait">
              <motion.span
                key={roleIndex}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.25 }}
                className="inline-block"
              >
                {ROLES[roleIndex]}
                {done && <span className="cursor-blink text-accent">█</span>}
              </motion.span>
            </AnimatePresence>
          </div>

          {/* Stack Row with Discord-style spring hover & Vertical Dividers */}
          <div className="hero-fade hero-fade-3 mt-7 flex flex-wrap items-center gap-x-2 gap-y-2 font-mono text-xs text-ink-soft">
            <span className="text-ink-mute">stack:</span>
            {STACK_ITEMS.map((item, idx) => (
              <span key={item.name} className="inline-flex items-center gap-1.5">
                <motion.button
                  type="button"
                  onClick={() => onSelectTech(item.name)}
                  whileHover={{ scale: 1.18, y: -3 }}
                  transition={{ type: 'spring', stiffness: 450, damping: 18 }}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border-0 bg-transparent px-1.5 py-0.5 font-mono text-xs transition-colors hover:bg-accent-soft hover:text-accent"
                >
                  {item.icon}
                  <span className="text-ink/90">{item.name}</span>
                </motion.button>
                {idx < STACK_ITEMS.length - 1 && (
                  <span className="text-line" aria-hidden="true">
                    |
                  </span>
                )}
              </span>
            ))}
          </div>
        </div>

        {/* Right Column: Atmospheric Backdrop, Seamless Portrait & Action Row */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, delay: 0.15 }}
          className="relative flex flex-col items-center justify-center"
        >
          <div className="relative flex h-[300px] w-full max-w-[450px] items-end justify-center sm:h-[370px] lg:h-[420px]">
            {/* Faint architectural grid & emerald radial glow */}
            <div
              className="pointer-events-none absolute inset-0 rounded-full opacity-35"
              style={{
                backgroundImage:
                  'linear-gradient(to right, rgba(0,229,160,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(0,229,160,0.08) 1px, transparent 1px)',
                backgroundSize: '28px 28px',
                maskImage: 'radial-gradient(circle at 50% 50%, black 35%, transparent 75%)',
                WebkitMaskImage: 'radial-gradient(circle at 50% 50%, black 35%, transparent 75%)',
              }}
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute inset-6 rounded-full bg-accent/15 blur-[65px]"
              aria-hidden="true"
            />

            {/* 3D Web Mesh behind the portrait */}
            <Network3DMesh />

            {/* Seamless Cut-out Portrait with bottom linear-gradient fade */}
            <div ref={avatarBoxRef} className="hero-avatar relative z-10 flex items-end justify-center">
              {/* Compact mouse-following terminal telemetry HUD */}
              <div
                ref={hudRef}
                aria-hidden="true"
                className={`pointer-events-none absolute top-0 left-0 z-30 hidden rounded border border-accent/40 bg-bg/85 px-2 py-1 font-mono text-[0.62rem] leading-tight text-accent shadow-[0_0_16px_rgba(0,229,160,0.2)] backdrop-blur-md transition-opacity duration-150 sm:block ${
                  hudActive ? 'opacity-100' : 'opacity-0'
                }`}
              >
                <div className="flex items-center gap-2 whitespace-nowrap">
                  <span>THR:{telemetry.threads}</span>
                  <span className="text-ink-mute">|</span>
                  <span>{telemetry.mem}MB</span>
                </div>
                <div className="flex items-center gap-2 whitespace-nowrap text-ink-soft">
                  <span>{telemetry.lat}ms</span>
                  <span className="text-ink-mute">|</span>
                  <span className="text-accent/80">{telemetry.hex}</span>
                </div>
              </div>

              <img
                ref={avatarRef}
                id="hero-portrait"
                src="/images/me_no_bg.webp"
                alt={data.personal.name}
                width={1101}
                height={1100}
                decoding="async"
                draggable={false}
                fetchPriority="high"
                style={{
                  maskImage: 'linear-gradient(to bottom, black 72%, transparent 98%)',
                  WebkitMaskImage: 'linear-gradient(to bottom, black 72%, transparent 98%)',
                }}
                className="h-[280px] w-[230px] object-cover object-top will-change-transform sm:h-[350px] sm:w-[290px] lg:h-[395px] lg:w-[330px]"
              />
            </div>
          </div>

          {/* Action Buttons: Primary row (Send me a message + CV), Secondary row (GitHub + LinkedIn) */}
          <div className="relative z-20 mt-4 flex flex-col items-center gap-2.5">
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <Magnetic>
                <button
                  type="button"
                  onClick={onOpenPing}
                  className="btn hero-pop cursor-pointer border-0 bg-[#2ee59d] px-4 py-2 text-xs font-semibold text-[#06120e] shadow-[0_0_24px_rgba(46,229,157,0.4)] hover:bg-[#3df0aa]"
                  style={{ '--d': '0.1s' } as CSSProperties}
                >
                  <Icon name="mail" className="h-3.5 w-3.5" /> Send me a message
                </button>
              </Magnetic>
              {(data.socials.cv_en || data.socials.cv_fr) && (
                <Magnetic strength={0.18}>
                  <div
                    className="hero-pop inline-flex items-center gap-1 rounded-full border border-accent/30 bg-bg-raised/80 p-1 font-mono text-xs backdrop-blur-md"
                    style={{ '--d': '0.2s' } as CSSProperties}
                  >
                  <span className="flex items-center gap-1.5 pl-2.5 pr-1 text-[0.7rem] text-ink-soft">
                    <Icon name="file" className="h-3.5 w-3.5 text-accent" />
                    <span>Resume</span>
                  </span>
                  {data.socials.cv_en && (
                    <button
                      type="button"
                      onClick={() => onOpenCV('en')}
                      className="cursor-pointer rounded-full border-0 bg-accent-soft px-2.5 py-1 font-mono text-[0.7rem] font-semibold text-accent transition-colors hover:bg-accent hover:text-bg"
                    >
                      EN
                    </button>
                  )}
                  {data.socials.cv_fr && (
                    <button
                      type="button"
                      onClick={() => onOpenCV('fr')}
                      className="cursor-pointer rounded-full border-0 bg-transparent px-2.5 py-1 font-mono text-[0.7rem] font-semibold text-ink-soft transition-colors hover:bg-accent hover:text-bg"
                    >
                      FR
                    </button>
                  )}
                  </div>
                </Magnetic>
              )}
            </div>

            <div className="flex items-center justify-center gap-4">
              <Magnetic strength={0.25}>
                <a
                  href={data.socials.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hero-pop inline-flex items-center gap-1.5 font-mono text-xs text-ink-soft no-underline transition-colors hover:text-accent"
                  style={{ '--d': '0.28s' } as CSSProperties}
                >
                  <Icon name="github" className="h-3.5 w-3.5" /> GitHub
                </a>
              </Magnetic>
              <span className="text-line" aria-hidden="true">
                ·
              </span>
              <Magnetic strength={0.25}>
                <a
                  href={data.socials.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hero-pop inline-flex items-center gap-1.5 font-mono text-xs text-ink-soft no-underline transition-colors hover:text-accent"
                  style={{ '--d': '0.34s' } as CSSProperties}
                >
                  <Icon name="linkedin" className="h-3.5 w-3.5" /> LinkedIn
                </a>
              </Magnetic>
            </div>
          </div>
        </motion.div>
      </Wrap>

      <a
        href="#about"
        className="hero-fade hero-fade-3 absolute bottom-20 left-1/2 hidden -translate-x-1/2 font-mono text-xs text-ink-mute no-underline transition-colors hover:text-accent lg:inline-block"
      >
        $ scroll down <span className="inline-block animate-[bounce-slow_2s_ease-in-out_infinite]">↓</span>
      </a>
    </header>
  );
}
