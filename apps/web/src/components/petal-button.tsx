"use client";

import confetti from "canvas-confetti";
import { motion } from "motion/react";

const PETAL_COLORS = ["#9a4a5d", "#c98795", "#e6bcc4", "#f7e6e8"];

const PETAL_PATHS = [
  // Rose petal: broad, with a notch at the tip.
  "M10 20C3 16 0 9 3 4C5 1 8 1 10 3C12 1 15 1 17 4C20 9 17 16 10 20Z",
  // Slim petal, curling to one side.
  "M4 20C0 13 2 4 12 0C15 8 12 16 4 20Z",
];

let petals: confetti.Shape[] | undefined;

export function PetalButton() {
  function throwPetals() {
    // Building shapes needs a canvas, so it waits for the first click instead of running on the server.
    petals ??= PETAL_PATHS.map((path) => confetti.shapeFromPath({ path }));
    const shared: confetti.Options = {
      shapes: petals,
      colors: PETAL_COLORS,
      particleCount: 60,
      spread: 80,
      startVelocity: 55,
      // Light and slow, so they flutter down and don't drop like paper.
      gravity: 0.45,
      decay: 0.92,
      ticks: 450,
      scalar: 1.8,
      disableForReducedMotion: true,
    };
    void confetti({ ...shared, angle: 60, drift: 0.6, origin: { x: 0, y: 0.9 } });
    void confetti({ ...shared, angle: 120, drift: -0.6, origin: { x: 1, y: 0.9 } });
  }

  return (
    <motion.button
      type="button"
      onClick={throwPetals}
      whileHover={{ scale: 1.08, rotate: -3 }}
      whileTap={{ scale: 0.85, rotate: 4 }}
      transition={{ type: "spring", stiffness: 400, damping: 10 }}
      className="bg-burgundy px-10 py-6 font-display text-3xl text-paper sm:text-5xl"
    >
      Throw petals
    </motion.button>
  );
}
