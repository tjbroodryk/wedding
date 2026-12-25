"use client";

import Image from "next/image";
import { useRef } from "react";
import flowers from "@/assets/jasmine-flowers.webp";
import vine from "@/assets/jasmine-vine.webp";
import { gsap, MOTION_OK, useGSAP } from "./gsap";

/** Where each flower opens, from the bottom up. All in percentages of the vine. */
const BLOOMS = [
  { x: 20, y: 79, width: 34, cell: 3 },
  { x: 77, y: 76, width: 33, cell: 5 },
  { x: 43, y: 86, width: 19, cell: 2 },
  { x: 53, y: 66, width: 18, cell: 0 },
  { x: 20, y: 46, width: 33, cell: 3 },
  { x: 60, y: 54, width: 17, cell: 1 },
  { x: 71, y: 34, width: 29, cell: 5 },
  { x: 41, y: 40, width: 15, cell: 0 },
  { x: 24, y: 24, width: 25, cell: 3 },
  { x: 48, y: 17, width: 13, cell: 1 },
];

/**
 * Jasmine twined around the right side of a picture frame. Its flowers open when it scrolls into
 * view. Drawn already in flower, for reduced motion.
 */
export function Jasmine() {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        const flowering = flower();
        const observer = new IntersectionObserver(
          ([entry]) => {
            if (entry!.intersectionRatio >= 0.4) flowering.play();
            // Ready to flower again, once nobody can see it.
            else if (!entry!.isIntersecting) flowering.pause(0);
          },
          { threshold: [0, 0.4] },
        );
        observer.observe(root.current!);
        return () => observer.disconnect();
      });
    },
    { scope: root },
  );

  return (
    <div
      ref={root}
      aria-hidden
      // Placed by the stem rather than the leaves, so it winds around the wood.
      className="pointer-events-none absolute -bottom-[3%] -right-[0.225rem] h-[94%] translate-x-[36%] md:-right-[0.45rem] md:max-h-[30rem] md:translate-x-[53%] lg:max-h-[42rem]"
      style={{ aspectRatio: `${vine.width} / ${vine.height}` }}
    >
      {/* Loaded ahead of time, so the flowers never open on an empty frame. */}
      <Image src={vine} alt="" loading="eager" fetchPriority="low" className="size-full" />
      {BLOOMS.map(({ x, y, width, cell }, index) => (
        <div
          key={index}
          className="absolute aspect-square -translate-1/2"
          style={{ left: `${x}%`, top: `${y}%`, width: `${width}%` }}
        >
          {/* Its own layer, because GSAP would replace the position. */}
          <div
            className="jasmine-bloom size-full"
            style={{
              backgroundImage: `url(${flowers.src})`,
              backgroundSize: "300% 200%",
              backgroundPosition: `${(cell % 3) * 50}% ${Math.floor(cell / 3) * 100}%`,
            }}
          />
        </div>
      ))}
    </div>
  );
}

function flower() {
  return gsap
    .timeline({ paused: true })
    .fromTo(
      ".jasmine-bloom",
      { scale: 0, rotation: -50 },
      { scale: 1, rotation: 0, duration: 1.3, ease: "back.out(1.4)", stagger: 0.2 },
      0.2,
    );
}
