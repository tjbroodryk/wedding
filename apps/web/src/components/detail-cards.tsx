"use client";

import { motion } from "motion/react";

const STYLES = [
  { className: "bg-paper", tilt: -1.5 },
  { className: "bg-sage", tilt: 1 },
  { className: "bg-burgundy text-paper", tilt: -1 },
];

export function DetailCards({
  details,
}: {
  details: readonly { title: string; body: string }[];
}) {
  return (
    <div className="grid w-full max-w-6xl gap-7 sm:grid-cols-2 lg:grid-cols-3">
      {details.map((detail, index) => {
        const style = STYLES[index % STYLES.length]!;
        return (
          <motion.article
            key={detail.title}
            className={`paper-wash px-7 py-9 text-center font-display shadow-[0_0.5rem_1.5rem_rgb(64_36_45/0.18)] outline outline-gold/50 -outline-offset-12 ${style.className}`}
            initial={{ opacity: 0, y: 160, rotate: style.tilt * 6 }}
            whileInView={{ opacity: 1, y: 0, rotate: style.tilt }}
            whileHover={{ rotate: -style.tilt * 1.5, scale: 1.06 }}
            viewport={{ once: true, margin: "0px 0px -80px" }}
            transition={{ type: "spring", stiffness: 180, damping: 11 }}
          >
            <h3 className="mb-3 text-2xl font-semibold uppercase tracking-[0.14em]">{detail.title}</h3>
            <p className="whitespace-pre-line text-lg font-medium">{detail.body}</p>
          </motion.article>
        );
      })}
    </div>
  );
}
