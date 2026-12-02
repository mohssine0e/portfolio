import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { motion } from 'framer-motion';
import type { PortfolioData } from '../types';
import { useTypewriter } from '../hooks/useTypewriter';
import { Icon } from './Icon';
import { Wrap } from './Wrap';
import { Network3DMesh } from './Network3DMesh';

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

export function Hero({ data }: { data: PortfolioData }) {
  const avatarRef = useRef<HTMLImageElement>(null);
  const emailBtnRef = useRef<HTMLAnchorElement>(null);
  const [loaded, setLoaded] = useState(false);

  const { typed, done } = useTypewriter('whoami --verbose', 40);

  useEffect(() => setLoaded(true), []);

  // Subtle 3D tilt on the hero portrait
  useEffect(() => {
    const avatar = avatarRef.current;
    if (!avatar || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    function onMove(e: MouseEvent) {
      const rect = avatar!.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width - 0.5;
      const py = (e.clientY - rect.top) / rect.height - 0.5;
      avatar!.style.transform = `perspective(500px) rotateY(${px * 8}deg) rotateX(${-py * 8}deg)`;
    }
    function onLeave() {
      avatar!.style.transform = '';
    }
    avatar.addEventListener('mousemove', onMove);
    avatar.addEventListener('mouseleave', onLeave);
    return () => {
      avatar.removeEventListener('mousemove', onMove);
      avatar.removeEventListener('mouseleave', onLeave);
    };
  }, []);

  // Magnetic pull on primary CTA
  useEffect(() => {
    const btn = emailBtnRef.current;
    if (!btn || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    function onMove(e: MouseEvent) {
      const rect = btn!.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width - 0.5;
      const py = (e.clientY - rect.top) / rect.height - 0.5;
      btn!.style.transform = `translate(${px * 4}px, ${py * 4 - 1}px)`;
    }
    function onLeave() {
      btn!.style.transform = '';
    }
    btn.addEventListener('mousemove', onMove);
    btn.addEventListener('mouseleave', onLeave);
    return () => {
      btn.removeEventListener('mousemove', onMove);
      btn.removeEventListener('mouseleave', onLeave);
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
          {/* Status Pill with ambient emerald glow */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="mb-7 inline-flex items-center gap-2 rounded-full border border-accent/35 bg-accent-soft px-3.5 py-1.5 font-mono text-xs text-accent shadow-[0_0_24px_rgba(0,229,160,0.18)]"
          >
            <span className="pulse-dot h-2 w-2 rounded-full bg-accent" aria-hidden="true" />
            <span>Open to PFE Internships (5–6 mos) • {data.personal.location}</span>
          </motion.div>

          <p className="terminal-line">
            <span className="text-accent">guest@portfolio:~$</span>{' '}
            <span aria-hidden="true">
              {typed}
              {!done && <span className="cursor-blink text-accent">█</span>}
            </span>
          </p>

          <h1 className="hero-print mt-2 bg-gradient-to-r from-ink via-ink to-accent/90 bg-clip-text text-[clamp(2.6rem,5.8vw,4.35rem)] leading-[1.06] font-bold tracking-tight text-transparent">
            {data.personal.name}
          </h1>

          <p className="hero-fade hero-fade-1 mt-3 font-mono text-[1.05rem] font-medium text-accent">
            {data.personal.title}
            {done && <span className="cursor-blink text-accent">█</span>}
          </p>

          <p className="hero-fade hero-fade-2 mt-4 max-w-[46ch] text-[1.02rem] leading-relaxed text-ink-soft">
            {data.personal.headline}
          </p>

          {/* Stack Row with Icons & Vertical Dividers */}
          <div className="hero-fade hero-fade-3 mt-7 flex flex-wrap items-center gap-x-2.5 gap-y-2 font-mono text-xs text-ink-soft">
            <span className="text-ink-mute">stack:</span>
            {STACK_ITEMS.map((item, idx) => (
              <span key={item.name} className="inline-flex items-center gap-1.5">
                {item.icon}
                <span className="text-ink/90">{item.name}</span>
                {idx < STACK_ITEMS.length - 1 && (
                  <span className="ml-1 text-line" aria-hidden="true">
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

            {/* Faint floating architectural motifs */}
            <div
              className="pointer-events-none absolute top-14 left-4 hidden rounded-lg border border-accent/20 bg-bg-raised/40 px-2.5 py-1.5 font-mono text-[0.65rem] text-accent/70 backdrop-blur-sm sm:block"
              aria-hidden="true"
            >
              @SpringBootApplication
            </div>
            <div
              className="pointer-events-none absolute top-24 right-4 hidden rounded-lg border border-line bg-bg-raised/40 px-2.5 py-1.5 font-mono text-[0.65rem] text-ink-mute backdrop-blur-sm sm:block"
              aria-hidden="true"
            >
              Java 21 · VirtualThreads
            </div>

            {/* 3D Web Mesh behind the portrait */}
            <Network3DMesh />

            {/* Seamless Cut-out Portrait with bottom linear-gradient fade */}
            <div className="hero-avatar relative z-10 flex items-end justify-center">
              <img
                ref={avatarRef}
                src="/images/me_no_bg.png"
                alt={data.personal.name}
                width={500}
                height={560}
                fetchPriority="high"
                style={{
                  maskImage: 'linear-gradient(to bottom, black 72%, transparent 98%)',
                  WebkitMaskImage: 'linear-gradient(to bottom, black 72%, transparent 98%)',
                }}
                className="h-[280px] w-[230px] object-cover object-top will-change-transform sm:h-[350px] sm:w-[290px] lg:h-[395px] lg:w-[330px]"
              />
            </div>
          </div>

          {/* Action Buttons Row directly underneath the portrait */}
          <div className="relative z-20 mt-4 flex flex-wrap items-center justify-center gap-2.5">
            <a
              ref={emailBtnRef}
              href="#contact"
              className="btn hero-pop border-0 bg-[#2ee59d] px-4 py-2 text-xs font-semibold text-[#06120e] shadow-[0_0_24px_rgba(46,229,157,0.4)] hover:bg-[#3df0aa]"
              style={{ '--d': '0.1s' } as CSSProperties}
            >
              <Icon name="mail" className="h-3.5 w-3.5" /> Contact me
            </a>
            <a
              href={data.socials.github}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-ghost hero-pop bg-bg-raised/70 px-3.5 py-2 text-xs backdrop-blur-md"
              style={{ '--d': '0.18s' } as CSSProperties}
            >
              <Icon name="github" className="h-3.5 w-3.5" /> GitHub
            </a>
            <a
              href={data.socials.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-ghost hero-pop bg-bg-raised/70 px-3.5 py-2 text-xs backdrop-blur-md"
              style={{ '--d': '0.26s' } as CSSProperties}
            >
              <Icon name="linkedin" className="h-3.5 w-3.5" /> LinkedIn
            </a>
            {(data.socials.cv_en || data.socials.cv_fr) && (
              <div
                className="btn btn-ghost hero-pop bg-bg-raised/70 p-0 text-xs backdrop-blur-md"
                style={{ '--d': '0.34s' } as CSSProperties}
              >
                <span className="flex items-center gap-1.5 py-2 pl-3">
                  <Icon name="file" className="h-3.5 w-3.5" /> CV
                </span>
                {data.socials.cv_en && (
                  <a
                    href={data.socials.cv_en}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-2 font-semibold text-accent no-underline transition-colors hover:bg-accent-soft"
                  >
                    EN
                  </a>
                )}
                {data.socials.cv_fr && (
                  <a
                    href={data.socials.cv_fr}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="border-l border-line px-2.5 py-2 font-semibold text-accent no-underline transition-colors hover:bg-accent-soft"
                  >
                    FR
                  </a>
                )}
              </div>
            )}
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
