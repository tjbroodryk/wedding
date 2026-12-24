"use client";

import { motion } from "motion/react";

const STYLES = [
  { className: "bg-barley", tilt: -5 },
  { className: "bg-sage", tilt: 3 },
  { className: "bg-burgundy text-paper", tilt: -2 },
];

export function DetailCards({ details }: { details: readonly { title: string; body: string }[] }) {
  return (
    <section className="mx-auto grid max-w-6xl gap-10 px-6 py-32 md:grid-cols-3">
      {details.map((detail, index) => {
        const style = STYLES[index % STYLES.length]!;
        return (
          <motion.article
            key={detail.title}
            className={`px-7 py-12 ${style.className}`}
            initial={{ opacity: 0, y: 160, rotate: style.tilt * 6 }}
            whileInView={{ opacity: 1, y: 0, rotate: style.tilt }}
            whileHover={{ rotate: -style.tilt * 1.5, scale: 1.06 }}
            viewport={{ once: true, margin: "0px 0px -80px" }}
            transition={{ type: "spring", stiffness: 180, damping: 11 }}
          >
            <h2 className="mb-3 font-display text-5xl">{detail.title}</h2>
            <p className="text-lg">{detail.body}</p>
          </motion.article>
        );
      })}
    </section>
  );
}
