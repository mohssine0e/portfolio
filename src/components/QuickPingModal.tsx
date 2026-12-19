import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useScrollLock } from '../hooks/useScrollLock';
import { useOpenCloseSound } from '../hooks/useOpenCloseSound';

const FORMSPREE_ENDPOINT =
  import.meta.env.VITE_FORMSPREE_ENDPOINT ?? 'https://formspree.io/f/xbgdjejg';

type Step = 'email' | 'name' | 'message';

const PROMPTS: Record<Step, { label: string; placeholder: string }> = {
  email: { label: 'enter your email', placeholder: 'you@company.com' },
  name: { label: 'enter your name', placeholder: 'Your name' },
  message: { label: 'enter message', placeholder: 'PFE internship, backend role, or hello...' },
};

export function QuickPingModal({
  isOpen,
  onClose,
  fallbackEmail,
}: {
  isOpen: boolean;
  onClose: () => void;
  fallbackEmail: string;
}) {
  const [step, setStep] = useState<Step>('email');
  const [values, setValues] = useState({ email: '', name: '', message: '' });
  const [currentInput, setCurrentInput] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [status, setStatus] = useState<'idle' | 'sending' | 'success' | 'error'>('idle');
  const inputRef = useRef<HTMLInputElement>(null);
  useScrollLock(isOpen);
  useOpenCloseSound(isOpen);

  useEffect(() => {
    if (!isOpen) return;
    setStep('email');
    setValues({ email: '', name: '', message: '' });
    setCurrentInput('');
    setErrorMsg(null);
    setStatus('idle');
    setTimeout(() => inputRef.current?.focus(), 50);

    function onEsc(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [isOpen, onClose]);

  async function submitForm(finalValues: { email: string; name: string; message: string }) {
    setStatus('sending');
    const body = new FormData();
    body.append('email', finalValues.email);
    body.append('name', finalValues.name);
    body.append('message', finalValues.message);

    try {
      const res = await fetch(FORMSPREE_ENDPOINT, {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body,
      });
      if (res.ok) {
        setStatus('success');
        setTimeout(onClose, 1500);
      } else {
        setStatus('error');
      }
    } catch {
      setStatus('error');
    }
  }

  function jumpToStep(target: Step) {
    setValues((prev) => ({ ...prev, [step]: currentInput.trim() }));
    setStep(target);
    setCurrentInput(values[target]);
    setErrorMsg(null);
    setTimeout(() => inputRef.current?.focus(), 20);
  }

  function handleKeyDown(e: ReactKeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (step === 'name') jumpToStep('email');
      else if (step === 'message') jumpToStep('name');
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (step === 'email' && values.email) jumpToStep('name');
      else if (step === 'name' && values.name) jumpToStep('message');
      return;
    }

    if (e.key === 'Enter') {
      e.preventDefault();
      const trimmed = currentInput.trim();

      if (step === 'email') {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
          setErrorMsg('invalid email format — try again');
          return;
        }
        const next = { ...values, email: trimmed };
        setValues(next);
        setStep('name');
        setCurrentInput(next.name);
        setErrorMsg(null);
      } else if (step === 'name') {
        if (!trimmed) {
          setErrorMsg('name cannot be empty');
          return;
        }
        const next = { ...values, name: trimmed };
        setValues(next);
        setStep('message');
        setCurrentInput(next.message);
        setErrorMsg(null);
      } else if (step === 'message') {
        if (!trimmed) {
          setErrorMsg('message cannot be empty');
          return;
        }
        const finalValues = { ...values, message: trimmed };
        setValues(finalValues);
        setErrorMsg(null);
        submitForm(finalValues);
      }
    }
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Interactive terminal message"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-bg/80 p-4 backdrop-blur-md"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            onClick={() => inputRef.current?.focus()}
            className="w-full max-w-[500px] overflow-hidden rounded-xl border border-line bg-bg-raised shadow-[0_24px_60px_rgba(0,0,0,0.75)]"
          >
            {/* Clean Popout Header */}
            <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
              <span className="font-mono text-xs font-semibold tracking-wide text-ink">
                Send a message
              </span>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close message popout"
                className="cursor-pointer rounded border border-line bg-bg px-2 py-0.5 font-mono text-[0.68rem] text-ink-mute transition-colors hover:border-accent hover:text-accent"
              >
                ESC
              </button>
            </div>

            {/* Interactive CLI Body */}
            <div className="space-y-2.5 p-5 font-mono text-xs">
              <p className="text-ink-mute"># interactive message — press Enter to advance</p>

              {/* Previous entered lines (clickable to edit) */}
              {values.email && step !== 'email' && (
                <button
                  type="button"
                  onClick={() => jumpToStep('email')}
                  className="block w-full cursor-pointer border-0 bg-transparent p-0 text-left text-ink-soft hover:text-accent"
                >
                  <span className="text-accent">✓ email:</span> {values.email}
                </button>
              )}

              {values.name && step === 'message' && (
                <button
                  type="button"
                  onClick={() => jumpToStep('name')}
                  className="block w-full cursor-pointer border-0 bg-transparent p-0 text-left text-ink-soft hover:text-accent"
                >
                  <span className="text-accent">✓ name:</span> {values.name}
                </button>
              )}

              {/* Active Prompt */}
              {status !== 'success' && status !== 'sending' && (
                <div className="pt-1">
                  <p className="text-accent">&gt; {PROMPTS[step].label}:</p>
                  <div className="mt-1 flex items-center gap-2 rounded border border-line bg-bg px-3 py-2 focus-within:border-accent">
                    <span className="text-accent">$</span>
                    <input
                      ref={inputRef}
                      type={step === 'email' ? 'email' : 'text'}
                      value={currentInput}
                      onChange={(e) => {
                        setCurrentInput(e.target.value);
                        if (errorMsg) setErrorMsg(null);
                      }}
                      onKeyDown={handleKeyDown}
                      placeholder={PROMPTS[step].placeholder}
                      autoComplete="off"
                      className="w-full border-0 bg-transparent font-mono text-xs text-ink placeholder:text-ink-mute outline-none"
                    />
                  </div>
                </div>
              )}

              {errorMsg && <p className="text-amber-400">✗ {errorMsg}</p>}
              {status === 'sending' && <p className="text-accent">⟳ transmitting payload...</p>}
              {status === 'success' && <p className="text-accent">✓ 200 OK — Message delivered! Closing...</p>}
              {status === 'error' && (
                <p className="text-amber-400">
                  ✗ Delivery failed — email{' '}
                  <a href={`mailto:${fallbackEmail}`} className="text-accent underline">
                    {fallbackEmail}
                  </a>
                </p>
              )}
            </div>

            {/* Footer Hints */}
            <div className="flex items-center justify-between border-t border-line bg-bg px-4 py-2 font-mono text-[0.65rem] text-ink-mute">
              <span>↵ {step === 'message' ? 'Send' : 'Next'}</span>
              <span>↑↓ Edit previous</span>
              <span>ESC Close</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
