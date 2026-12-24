"use client";

import { useRef } from "react";
import { gsap, MOTION_OK, ScrollTrigger, useGSAP } from "./gsap";

const WIDTH = 1200;
const GRAINS = [0, 1, 2, 3, 4, 5];

/** Evenly spaced stalks with repeatable variation, so the server and browser draw the same field. */
function plantRow(count: number, baseY: number, size: number) {
  return Array.from({ length: count }, (_, index) => ({
    x: Math.round(((index + 0.5) * WIDTH) / count + ((index * 37) % 17) - 8),
    y: baseY + ((index * 23) % 19),
    scale: (size * (85 + ((index * 53) % 31))) / 100,
  }));
}

const BACK_ROW = plantRow(38, 505, 0.8);
const FRONT_ROW = plantRow(30, 530, 1.15);

/** The barn at harvest time, with barley that sways in the wind and gusts as you scroll. */
export function BarleyField({ children }: { children: React.ReactNode }) {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        const wind = gsap.timeline({ paused: true });
        for (const row of [".back-row .stalk", ".front-row .stalk"]) {
          wind.fromTo(
            row,
            { rotation: -3, svgOrigin: "0 0" },
            {
              rotation: 7,
              duration: 1.9,
              ease: "sine.inOut",
              // Staggered from left to right, so each gust travels across the field.
              stagger: { each: 0.07, repeat: -1, yoyo: true },
            },
            0,
          );
        }
        ScrollTrigger.create({
          trigger: root.current,
          onToggle: ({ isActive }) => wind.paused(!isActive),
          onUpdate: (self) => {
            const gust = 1 + Math.min(Math.abs(self.getVelocity()) / 800, 2.5);
            gsap
              .timeline({ defaults: { overwrite: true } })
              .to(wind, { timeScale: gust, duration: 0.2 })
              .to(wind, { timeScale: 1, duration: 1.5, overwrite: false });
          },
        });
      });
    },
    { scope: root },
  );

  return (
    <section
      ref={root}
      className="relative h-[max(100svh,40rem)] overflow-clip bg-linear-to-b from-paper to-barley-light"
    >
      <svg
        aria-hidden
        viewBox={`0 0 ${WIDTH} 520`}
        preserveAspectRatio="xMidYMax slice"
        className="absolute inset-x-0 bottom-0 h-[68%] w-full"
      >
        <defs>
          <pattern id="barn-bricks" width="20" height="12" patternUnits="userSpaceOnUse">
            <path d="M0 0H20V12H0Z" className="fill-brick" />
            <path
              d="M0 .5H20M0 6.500H20M.5 0V6M10.500 6V12"
              className="stroke-barley-light"
              strokeOpacity="0.35"
            />
          </pattern>
          <g id="barley">
            <path d="M0 0Q-3-80 0-150" fill="none" strokeWidth="3" className="stroke-barley-deep" />
            <path
              d="M0-200V-262M-5-190-24-250M5-190 24-250M-6-172-32-226M6-172 32-226"
              fill="none"
              strokeWidth="1.500"
              className="stroke-barley-deep"
            />
            {GRAINS.map((grain) => (
              <g key={grain} className={grain % 2 ? "fill-barley" : "fill-kraft"}>
                <ellipse cx="-6" cy={-148 - grain * 10} rx="5" ry="10" transform={`rotate(-24 -6 ${-148 - grain * 10})`} />
                <ellipse cx="6" cy={-148 - grain * 10} rx="5" ry="10" transform={`rotate(24 6 ${-148 - grain * 10})`} />
              </g>
            ))}
            <ellipse cy="-208" rx="5" ry="11" className="fill-barley" />
          </g>
        </defs>

        {/* The Derbyshire hills, then the barn, then the field. */}
        <path d="M0 210Q220 90 470 180T900 130T1200 190V520H0Z" className="fill-sage" />
        <path d="M0 290Q300 190 620 270T1200 230V520H0Z" className="fill-sage-deep" />

        <path d="M500 215 600 145 700 215V350H500Z" fill="url(#barn-bricks)" />
        <path d="M486 224 600 142 714 224" fill="none" strokeWidth="12" className="stroke-ink" />
        <path d="M560 350V268Q600 232 640 268V350Z" className="fill-burgundy" />
        <path d="M600 250V350M560 300H640" strokeWidth="3" className="stroke-ink" />
        <circle cx="600" cy="200" r="11" className="fill-barley-light" />

        <path d="M0 345Q300 310 600 335T1200 325V520H0Z" className="fill-barley" />
        <path d="M0 400Q350 365 700 395T1200 380V520H0Z" className="fill-kraft" />
        <Row className="back-row" stalks={BACK_ROW} />
        <Row className="front-row" stalks={FRONT_ROW} />
      </svg>
      <div className="relative grid h-[42%] place-items-center px-5">{children}</div>
    </section>
  );
}

function Row({ className, stalks }: { className: string; stalks: typeof BACK_ROW }) {
  return (
    <g className={className}>
      {stalks.map(({ x, y, scale }) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${scale})`}>
          <g className="stalk">
            <use href="#barley" />
          </g>
        </g>
      ))}
    </g>
  );
}
