"use client";

import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { MotionConfig } from "motion/react";
import { gsap, MOTION_OK, ScrollTrigger, useGSAP } from "./gsap";

/** Smooth scrolling, kept in step with GSAP. Off for visitors who prefer reduced motion. */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  useGSAP(() => {
    gsap.matchMedia().add(MOTION_OK, () => {
      const lenis = new Lenis({ anchors: true });
      const onTick = (seconds: number) => lenis.raf(seconds * 1000);
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(onTick);
      gsap.ticker.lagSmoothing(0);
      return () => {
        gsap.ticker.remove(onTick);
        lenis.destroy();
      };
    });
  });
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
