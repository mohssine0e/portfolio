import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Icon } from './Icon';
import { useScrollLock } from '../hooks/useScrollLock';
import { useOpenCloseSound } from '../hooks/useOpenCloseSound';

export function CVModal({
  lang,
  cvEn,
  cvFr,
  onClose,
  onSwitchLang,
}: {
  lang: 'en' | 'fr' | null;
  cvEn?: string | null;
  cvFr?: string | null;
  onClose: () => void;
  onSwitchLang: (l: 'en' | 'fr') => void;
}) {
  const activeUrl = lang === 'fr' ? cvFr : cvEn;
  useScrollLock(Boolean(lang && activeUrl));
  useOpenCloseSound(Boolean(lang && activeUrl));

  useEffect(() => {
    if (!lang) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lang, onClose]);

  return (
    <AnimatePresence>
      {lang && activeUrl && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="CV Preview"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-bg/80 p-3 backdrop-blur-md sm:p-6"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ type: 'spring', stiffness: 340, damping: 28 }}
            className="flex h-[86vh] w-full max-w-[860px] flex-col overflow-hidden rounded-xl border border-line bg-bg-raised shadow-[0_24px_70px_rgba(0,0,0,0.75)]"
          >
            {/* Terminal Chrome Header */}
            <div className="flex items-center justify-between gap-3 border-b border-line bg-bg-tint px-4 py-2.5">
              <div className="flex items-center gap-2 font-mono text-xs text-ink-soft">
                <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
                <span className="ml-2 truncate">cv_mohssine_echlaihi_{lang}.pdf</span>
              </div>

              <div className="flex items-center gap-2">
                {cvEn && cvFr && (
                  <div className="flex overflow-hidden rounded border border-line bg-bg font-mono text-[0.7rem]">
                    <button
                      type="button"
                      onClick={() => onSwitchLang('en')}
                      className={`cursor-pointer px-2.5 py-1 transition-colors ${
                        lang === 'en' ? 'bg-accent text-bg font-semibold' : 'text-ink-soft hover:text-ink'
                      }`}
                    >
                      EN
                    </button>
                    <button
                      type="button"
                      onClick={() => onSwitchLang('fr')}
                      className={`cursor-pointer border-l border-line px-2.5 py-1 transition-colors ${
                        lang === 'fr' ? 'bg-accent text-bg font-semibold' : 'text-ink-soft hover:text-ink'
                      }`}
                    >
                      FR
                    </button>
                  </div>
                )}

                <a
                  href={activeUrl}
                  download
                  className="btn btn-primary px-3 py-1 text-xs"
                >
                  <Icon name="file" className="h-3.5 w-3.5" /> Download
                </a>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close CV preview"
                  className="cursor-pointer rounded border border-line bg-bg px-2 py-1 font-mono text-xs text-ink-mute transition-colors hover:border-accent hover:text-accent"
                >
                  ESC
                </button>
              </div>
            </div>

            {/* PDF Viewer */}
            <iframe
              src={activeUrl}
              title={`Mohssine Echlaihi CV (${lang.toUpperCase()})`}
              className="h-full w-full flex-1 border-0 bg-bg"
            />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
