import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { PortfolioData } from '../types';
import { Icon, type IconName } from './Icon';
import { OPEN_TERMINAL_EVENT, SECTIONS } from '../sections';
import { useScrollLock } from '../hooks/useScrollLock';
import { useOpenCloseSound } from '../hooks/useOpenCloseSound';

interface PaletteItem {
  id: string;
  category: 'Navigation' | 'Actions' | 'Interactive';
  title: string;
  subtitle?: string;
  icon: IconName;
  shortcut?: string;
  action: () => void | Promise<void>;
}

export function CommandPalette({
  isOpen,
  onClose,
  data,
}: {
  isOpen: boolean;
  onClose: () => void;
  data: PortfolioData;
}) {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [copiedText, setCopiedText] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  useScrollLock(isOpen);
  useOpenCloseSound(isOpen);

  const items: PaletteItem[] = useMemo(() => {
    const navItems: PaletteItem[] = SECTIONS.map((s) => ({
      id: `nav-${s.id}`,
      category: 'Navigation',
      title: `Jump to ${s.label}`,
      subtitle: `Section ${s.num} — #${s.id}`,
      icon: 'folder-open',
      action: () => {
        document.getElementById(s.id)?.scrollIntoView({ behavior: 'smooth' });
        onClose();
      },
    }));

    const actionItems: PaletteItem[] = [
      ...(data.socials.cv_en
        ? [
            {
              id: 'cv-en',
              category: 'Actions' as const,
              title: 'View Resume (English)',
              subtitle: 'Open English CV in new tab',
              icon: 'file' as IconName,
              action: () => {
                window.open(data.socials.cv_en!, '_blank', 'noopener,noreferrer');
                onClose();
              },
            },
          ]
        : []),
      ...(data.socials.cv_fr
        ? [
            {
              id: 'cv-fr',
              category: 'Actions' as const,
              title: 'View Resume (Français)',
              subtitle: 'Open French CV in new tab',
              icon: 'file' as IconName,
              action: () => {
                window.open(data.socials.cv_fr!, '_blank', 'noopener,noreferrer');
                onClose();
              },
            },
          ]
        : []),
      {
        id: 'copy-email',
        category: 'Actions',
        title: 'Copy Email Address',
        subtitle: data.personal.email,
        icon: 'mail',
        action: async () => {
          await navigator.clipboard.writeText(data.personal.email);
          setCopiedText('Email copied!');
          setTimeout(() => {
            setCopiedText(null);
            onClose();
          }, 900);
        },
      },
      {
        id: 'github',
        category: 'Actions',
        title: 'Open GitHub Profile',
        subtitle: 'github.com/mohssine0e',
        icon: 'github',
        action: () => {
          window.open(data.socials.github, '_blank', 'noopener,noreferrer');
          onClose();
        },
      },
      {
        id: 'linkedin',
        category: 'Actions',
        title: 'Open LinkedIn Profile',
        subtitle: 'linkedin.com/in/mohssineechlaihi',
        icon: 'linkedin',
        action: () => {
          window.open(data.socials.linkedin, '_blank', 'noopener,noreferrer');
          onClose();
        },
      },
    ];

    const interactiveItems: PaletteItem[] = [
      {
        id: 'open-term',
        category: 'Interactive',
        title: 'Open Terminal CLI',
        subtitle: 'Interactive bash prompt',
        icon: 'code',
        shortcut: '>_',
        action: () => {
          onClose();
          window.dispatchEvent(new CustomEvent(OPEN_TERMINAL_EVENT, { detail: { mode: 'help' } }));
        },
      },
    ];

    return [...navItems, ...actionItems, ...interactiveItems];
  }, [data, onClose]);

  const filtered = useMemo(() => {
    if (!query.trim()) return items;
    const q = query.toLowerCase();
    return items.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.subtitle?.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q),
    );
  }, [items, query]);

  useEffect(() => setSelectedIndex(0), [query]);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev + 1) % Math.max(1, filtered.length));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev - 1 + filtered.length) % Math.max(1, filtered.length));
      } else if (e.key === 'Enter' && filtered[selectedIndex]) {
        e.preventDefault();
        filtered[selectedIndex].action();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, filtered, selectedIndex, onClose]);

  useEffect(() => {
    const el = listRef.current?.children[selectedIndex] as HTMLElement | undefined;
    el?.scrollIntoView({ block: 'nearest' });
  }, [selectedIndex]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Command Palette"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          className="fixed inset-0 z-50 flex items-start justify-center bg-bg/75 p-4 backdrop-blur-md sm:p-6 md:p-20"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -10 }}
            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
            className="relative w-full max-w-[560px] overflow-hidden rounded-xl border border-line bg-bg-raised shadow-[0_24px_60px_rgba(0,0,0,0.65)]"
          >
            <div className="flex items-center gap-3 border-b border-line bg-bg-tint px-4 py-3.5">
              <span className="font-mono text-sm text-accent">&gt;</span>
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Type a command or jump to section..."
                className="w-full border-0 bg-transparent font-mono text-sm text-ink placeholder:text-ink-mute outline-none"
              />
              {copiedText && <span className="shrink-0 font-mono text-xs text-accent">{copiedText}</span>}
              <span className="rounded border border-line bg-bg px-1.5 py-0.5 font-mono text-[0.65rem] text-ink-mute">
                ESC
              </span>
            </div>

            <div ref={listRef} className="max-h-[340px] overflow-y-auto p-2">
              {filtered.length === 0 ? (
                <p className="py-8 text-center font-mono text-xs text-ink-mute">No matching commands found.</p>
              ) : (
                filtered.map((item, idx) => {
                  const isSelected = idx === selectedIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => item.action()}
                      onMouseEnter={() => setSelectedIndex(idx)}
                      className={`flex w-full cursor-pointer items-center justify-between rounded-lg px-3 py-2.5 text-left transition-colors ${
                        isSelected
                          ? 'border border-accent/40 bg-bg-tint text-accent'
                          : 'border border-transparent text-ink hover:bg-bg-tint'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${
                            isSelected ? 'bg-accent text-bg' : 'bg-bg text-ink-soft'
                          }`}
                        >
                          <Icon name={item.icon} className="h-4 w-4" />
                        </span>
                        <div className="truncate">
                          <p className={`truncate font-mono text-xs font-medium ${isSelected ? 'text-accent' : 'text-ink'}`}>
                            {item.title}
                          </p>
                          {item.subtitle && (
                            <p className="truncate font-mono text-[0.68rem] text-ink-mute">{item.subtitle}</p>
                          )}
                        </div>
                      </div>

                      <span className="ml-2 shrink-0 rounded bg-bg px-1.5 py-0.5 font-mono text-[0.62rem] text-ink-mute">
                        {item.category}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
