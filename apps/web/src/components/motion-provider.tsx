"use client";

import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { MotionConfig } from "motion/react";
import { createContext, useCallback, useContext, useRef } from "react";
import { gsap, MOTION_OK, ScrollTrigger, useGSAP } from "./gsap";

const GlideContext = createContext<(top: number, seconds: number) => void>(() => {});

/** Scrolls the page smoothly to a place, in pixels from the top. Scrolling by hand takes over. */
export const useGlide = () => useContext(GlideContext);

/** Smooth scrolling, kept in step with GSAP. Off for visitors who prefer reduced motion. */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  const smoothScroll = useRef<Lenis>(null);
  const glide = useCallback((top: number, seconds: number) => {
    smoothScroll.current?.scrollTo(top, {
      duration: seconds,
      easing: gsap.parseEase("sine.inOut"),
    });
  }, []);

  useGSAP(() => {
    gsap.matchMedia().add(MOTION_OK, () => {
      const lenis = new Lenis({ anchors: true });
      smoothScroll.current = lenis;
      const onTick = (seconds: number) => lenis.raf(seconds * 1000);
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(onTick);
      gsap.ticker.lagSmoothing(0);
      return () => {
        gsap.ticker.remove(onTick);
        lenis.destroy();
        smoothScroll.current = null;
      };
    });
  });
  return (
    <GlideContext value={glide}>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </GlideContext>
  );
}
