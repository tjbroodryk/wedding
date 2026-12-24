"use client";

import {
  motion,
  useAnimationFrame,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
} from "motion/react";

const PERCENT_PER_SECOND = 4;

/** A looping banner that speeds up and leans over the faster you scroll. */
export function Marquee({ words }: { words: readonly string[] }) {
  const reducedMotion = useReducedMotion();
  const { scrollY } = useScroll();
  const velocity = useSpring(useVelocity(scrollY), { stiffness: 300, damping: 50 });
  const skewX = useTransform(velocity, [-2500, 2500], [18, -18]);
  const offset = useMotionValue(0);
  const x = useTransform(offset, (value) => `${value}%`);

  useAnimationFrame((_time, delta) => {
    if (reducedMotion) return;
    const boost = 1 + Math.abs(velocity.get()) / 250;
    // The track is two identical halves, so wrapping at -50% is invisible.
    offset.set((offset.get() - (PERCENT_PER_SECOND * boost * delta) / 1000) % 50);
  });

  // Repeated so that one half is wider than the screen even with only a few words.
  const half = [...words, ...words, ...words];
  return (
    <section className="overflow-clip brick-wall py-6 text-paper">
      <p className="sr-only">{words.join(", ")}</p>
      <motion.div aria-hidden style={{ x, skewX }} className="flex w-max font-display text-5xl sm:text-7xl">
        {[...half, ...half].map((word, index) => (
          <span key={index} className="whitespace-nowrap pr-12">
            {word}
          </span>
        ))}
      </motion.div>
    </section>
  );
}
