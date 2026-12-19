import { motion } from 'framer-motion';
import { useScrollSpy } from '../hooks/useScrollSpy';
import { useSoundEnabled } from '../hooks/useSoundEnabled';
import { toggleSound } from '../lib/sfx';
import { OPEN_TERMINAL_EVENT, SECTIONS, SECTION_IDS } from '../sections';

export function FloatingDock({ onOpenPalette }: { onOpenPalette: () => void }) {
  const activeId = useScrollSpy(SECTION_IDS);
  const soundOn = useSoundEnabled();

  function openTerminal() {
    window.dispatchEvent(new CustomEvent(OPEN_TERMINAL_EVENT, { detail: { mode: 'help' } }));
  }

  return (
    <motion.nav
      aria-label="Floating navigation dock"
      initial={{ y: 40, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 260, damping: 24, delay: 0.25 }}
      className="fixed bottom-4 left-1/2 z-40 -translate-x-1/2 max-w-[calc(100vw-1.5rem)]"
    >
      <div className="flex items-center gap-1 rounded-full border border-line/90 bg-bg-raised/85 px-2 py-1.5 shadow-[0_12px_36px_rgba(0,0,0,0.55)] backdrop-blur-xl">
        <a
          href="#top"
          aria-label="Back to top"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-mono text-xs font-bold text-accent no-underline transition-colors hover:bg-accent-soft"
        >
          &gt;_
        </a>

        <div className="hidden items-center gap-0.5 sm:flex">
          {SECTIONS.map((s) => {
            const isActive = activeId === s.id;
            return (
              <a
                key={s.id}
                href={`#${s.id}`}
                className={`relative rounded-full px-3 py-1.5 font-mono text-xs no-underline transition-colors ${
                  isActive ? 'text-bg font-semibold' : 'text-ink-soft hover:text-ink'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="dock-active"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    className="absolute inset-0 -z-10 rounded-full bg-accent"
                  />
                )}
                {s.label}
              </a>
            );
          })}
        </div>

        <div className="mx-1 h-4 w-px bg-line hidden sm:block" aria-hidden="true" />

        <button
          type="button"
          onClick={toggleSound}
          aria-label={soundOn ? 'Turn interface sound off' : 'Turn interface sound on'}
          aria-pressed={soundOn}
          title={soundOn ? 'Sound on' : 'Sound off'}
          className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full font-mono text-xs transition-colors hover:bg-accent-soft"
        >
          <span className={`sound-bars ${soundOn ? 'is-on' : ''}`} aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenPalette}
          aria-label="Open command palette"
          className="flex cursor-pointer items-center gap-1.5 rounded-full border border-line bg-bg px-3 py-1.5 font-mono text-xs text-ink-soft transition-colors hover:border-accent hover:text-accent"
        >
          <span className="text-accent">⌘K</span>
          <span className="hidden md:inline">Search</span>
        </button>

        <button
          type="button"
          onClick={openTerminal}
          aria-label="Open interactive terminal"
          className="flex cursor-pointer items-center rounded-full px-2.5 py-1.5 font-mono text-xs text-ink-mute transition-colors hover:text-accent sm:hidden"
        >
          Menu
        </button>
      </div>
    </motion.nav>
  );
}
