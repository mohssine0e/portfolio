import { motion } from 'framer-motion';
import type { Personal } from '../types';
import { TerminalSection } from './TerminalSection';

const HIGHLIGHTS = [
  { label: 'Focus', value: 'Java 21 & Distributed Systems' },
  { label: 'Education', value: 'ENSAH · Software Eng. (2024–2027)' },
  { label: 'Experience', value: '2 Internships @ ShiftBricks' },
  { label: 'Availability', value: 'PFE Internship (5–6 Months)' },
];

export function About({ personal }: { personal: Personal }) {
  return (
    <TerminalSection id="about" label="01 — About" title="Profile" command="cat ~/profile.json" width="prose">
      <div className="grid gap-5 md:grid-cols-[1.25fr_0.9fr]">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.35 }}
          className="spotlight-parent relative overflow-hidden rounded-xl border border-line bg-bg-tint p-6"
        >
          <span className="spotlight" />
          <p className="mb-3 font-mono text-xs font-semibold tracking-widest text-accent uppercase">
            // summary
          </p>
          <p className="text-[0.98rem] leading-relaxed text-ink-soft">{personal.description}</p>
          <div className="mt-5 flex flex-wrap gap-2">
            <span className="chip">Arch Linux</span>
            <span className="chip">Open Source</span>
            <span className="chip">Chess Club President</span>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-1">
          {HIGHLIGHTS.map((item, i) => (
            <motion.div
              key={item.label}
              initial={{ opacity: 0, x: 12 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.3, delay: i * 0.06 }}
              className="rounded-xl border border-line bg-bg-raised/85 px-4 py-3 transition-colors hover:border-accent/40"
            >
              <p className="font-mono text-[0.68rem] tracking-wider text-ink-mute uppercase">{item.label}</p>
              <p className="mt-0.5 font-mono text-sm font-medium text-ink">{item.value}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </TerminalSection>
  );
}
