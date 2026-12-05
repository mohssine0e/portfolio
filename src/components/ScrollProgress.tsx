import { motion, useScroll, useSpring } from 'framer-motion';

export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 200,
    damping: 30,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX, transformOrigin: '0%' }}
      className="fixed top-0 right-0 left-0 z-50 h-[2px] bg-gradient-to-r from-accent/60 via-accent to-sky-400 shadow-[0_0_10px_rgba(0,229,160,0.6)]"
    />
  );
}
