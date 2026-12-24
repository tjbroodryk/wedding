"use client";

import { useRef } from "react";
import { gsap, MOTION_OK, useGSAP } from "./gsap";

type Point = readonly [x: number, y: number];

const SHELL =
  "M46 98C44 62 72 34 96 30Q108 24 122 25Q138 23 150 30C178 36 202 64 202 96Q208 104 196 107Q124 114 54 108Q40 106 46 98Z";

// The plates of the shell, from the side. Each one gets a pale star.
const TOP: readonly Point[] = [
  [44, 72],
  [82, 26],
  [124, 18],
  [166, 26],
  [206, 72],
];
const MIDDLE: readonly Point[] = [
  [52, 66],
  [92, 51],
  [124, 47],
  [156, 51],
  [196, 66],
];
const BOTTOM: readonly Point[] = [
  [42, 92],
  [84, 93],
  [124, 94],
  [164, 93],
  [208, 92],
];
const PLATES = [0, 1, 2, 3].flatMap((i) => [
  [TOP[i]!, TOP[i + 1]!, MIDDLE[i + 1]!, MIDDLE[i]!],
  [MIDDLE[i]!, MIDDLE[i + 1]!, BOTTOM[i + 1]!, BOTTOM[i]!],
]);
const RIM = Array.from({ length: 11 }, (_, i) => 44 + i * 15);

/**
 * A geometric tortoise, from the Western Cape. He's asleep in his shell until he scrolls into
 * view, then stands up, and goes back to sleep if you scroll up. Drawn standing, for reduced motion.
 */
export function Tortoise() {
  const root = useRef<SVGSVGElement>(null);

  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        const story = standUp();
        const svg = root.current!;
        const card = svg.closest<HTMLElement>("[data-target]")!.parentElement!.parentElement!;
        let isUp = false;
        let frame = 0;

        function follow() {
          // All of him has to be showing, or he'd get up behind the edge of the card.
          const inView = svg.getBoundingClientRect().bottom < card.getBoundingClientRect().bottom;
          if (inView === isUp) return;
          isUp = inView;
          gsap.to(story, {
            progress: isUp ? 1 : 0,
            duration: isUp ? 3 : 1.2,
            ease: "none",
            overwrite: true,
          });
        }
        function onScroll() {
          // Waits for the card to move its sections first.
          cancelAnimationFrame(frame);
          frame = requestAnimationFrame(follow);
        }

        onScroll();
        window.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("resize", onScroll);
        const blink = gsap.timeline({ repeat: -1, repeatDelay: 3.2 }).to(".tortoise-eye", {
          scaleY: 0.1,
          duration: 0.09,
          repeat: 1,
          yoyo: true,
          svgOrigin: "231 65",
        });
        return () => {
          cancelAnimationFrame(frame);
          window.removeEventListener("scroll", onScroll);
          window.removeEventListener("resize", onScroll);
          blink.kill();
        };
      });
    },
    { scope: root },
  );

  return (
    <svg
      ref={root}
      viewBox="0 0 270 150"
      role="img"
      aria-label="A little tortoise"
      className="w-40 overflow-visible md:w-44 lg:w-52"
    >
      <defs>
        <clipPath id="tortoise-shell">
          <path d={SHELL} />
        </clipPath>
        <radialGradient id="tortoise-light" cx="0.4" cy="0.12" r="0.95">
          <stop offset="0" stopColor="#fff3d0" stopOpacity="0.5" />
          <stop offset="0.45" stopColor="#fff3d0" stopOpacity="0" />
          <stop offset="1" stopColor="#2a160f" stopOpacity="0.55" />
        </radialGradient>
        <linearGradient id="tortoise-skin" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#b79a66" />
          <stop offset="1" stopColor="#86693f" />
        </linearGradient>
        {/* Uneven edges and pools of colour, like the painting. */}
        <filter id="tortoise-paint" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.06"
            numOctaves="3"
            seed="8"
            result="noise"
          />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="3.500" result="shape" />
          <feColorMatrix
            in="noise"
            values="0 0 0 0 1  0 0 0 0 0.95  0 0 0 0 0.85  1.1 0 0 0 -0.5"
          />
          <feComposite in2="shape" operator="in" result="wash" />
          <feMerge>
            <feMergeNode in="shape" />
            <feMergeNode in="wash" />
          </feMerge>
        </filter>
      </defs>

      <g fill="none" stroke="#7f8f56" strokeWidth="2" strokeLinecap="round">
        <path d="M16 139Q14 128 8 122M20 139Q20 126 24 118M24 139Q26 131 32 127" />
        <path d="M252 139Q250 130 245 126M256 139Q257 127 262 121" />
      </g>

      <g>
        <ellipse
          className="tortoise-shadow"
          cx="126"
          cy="138"
          rx="86"
          ry="5"
          fill="#40242d"
          opacity="0.18"
        />
        <g filter="url(#tortoise-paint)">
          <g fill="#6f5633">
            <path d="M92 92H114L112 128Q112 134 104 134H90Q86 134 88 128Z" />
          </g>
          <g fill="#6f5633">
            <path d="M156 92H178L180 128Q182 134 176 134H160Q156 134 157 128Z" />
          </g>
        </g>

        <g className="tortoise-body">
          <path d="M50 98Q34 102 28 113Q42 113 56 107Z" fill="#8f7347" />
          <g className="tortoise-head">
            <g filter="url(#tortoise-paint)">
              <path
                d="M176 104Q202 104 212 84Q216 76 214 66Q216 51 232 50Q248 51 252 64Q254 71 247 75Q238 80 232 82Q226 101 206 111Q190 117 176 112Z"
                fill="url(#tortoise-skin)"
              />
            </g>
            <g fill="none" stroke="#5d4527" strokeLinecap="round" strokeWidth="1.300">
              <path d="M252 68Q243 71 236 69" />
              <path
                d="M214 88Q220 92 226 91M207 95Q213 101 219 101M199 100Q203 107 209 108"
                opacity="0.6"
              />
              <path d="M222 56Q227 53 232 55" opacity="0.5" />
            </g>
            <circle cx="248" cy="60" r="0.900" fill="#3a2716" />
            <g className="tortoise-eye">
              <ellipse cx="235" cy="62" rx="3.400" ry="3.800" fill="#2a1a12" />
              <circle cx="236.200" cy="60.500" r="1.100" fill="#fff" />
            </g>
          </g>
        </g>

        <g filter="url(#tortoise-paint)">
          <Leg x={66} />
          <Leg x={180} />
        </g>

        <g className="tortoise-body">
          <g filter="url(#tortoise-paint)">
            <path d="M58 100H194Q190 116 176 117H78Q62 116 58 100Z" fill="#a98a50" />
            <path d={SHELL} fill="#4a2f1f" />
            <g clipPath="url(#tortoise-shell)">
              {PLATES.map((plate, index) => (
                <Star key={index} plate={plate} />
              ))}
              <path d="M40 91Q124 98 210 91" fill="none" stroke="#2f1c13" strokeWidth="2" />
              {RIM.map((x) => (
                <path key={x} d={`M${x} 112L${x + 5} 94 ${x + 10} 112Z`} fill="#dcb45f" />
              ))}
              <path d={SHELL} fill="url(#tortoise-light)" />
            </g>
          </g>
        </g>
      </g>
    </svg>
  );
}

/** A plate of the shell: pale rays from the middle, on a dark ground. */
function Star({ plate }: { plate: readonly Point[] }) {
  const middle: Point = [average(plate.map(([x]) => x)), average(plate.map(([, y]) => y))];
  const edge = plate.flatMap((corner, index) => {
    const next = plate[(index + 1) % plate.length]!;
    return [corner, between(corner, next, 0.33), between(corner, next, 0.67)];
  });
  const rays = edge.map((end) => {
    const tip = between(middle, end, 0.93);
    const length = Math.hypot(end[0] - middle[0], end[1] - middle[1]) || 1;
    const [acrossX, acrossY] = [
      (-(end[1] - middle[1]) / length) * 1.9,
      ((end[0] - middle[0]) / length) * 1.9,
    ];
    return `M${round(middle)}L${round([tip[0] + acrossX, tip[1] + acrossY])} ${round([tip[0] - acrossX, tip[1] - acrossY])}Z`;
  });
  return (
    <>
      <path d={`M${plate.map(round).join("L")}Z`} fill="#4a2f1f" stroke="#2f1c13" strokeWidth="2" />
      <path d={rays.join("")} fill="#e3bd69" />
      <ellipse cx={middle[0]} cy={middle[1]} rx="5.500" ry="4" fill="#d3a552" />
    </>
  );
}

function Leg({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <path d="M-12 92H14L13 126Q17 136 9 137H-10Q-15 136 -12 128Z" fill="url(#tortoise-skin)" />
      <g fill="#6d5230" opacity="0.55">
        <ellipse cx="-3" cy="118" rx="3" ry="2.200" />
        <ellipse cx="5" cy="122" rx="3" ry="2.200" />
        <ellipse cx="-5" cy="126" rx="2.600" ry="2" />
      </g>
      <g fill="#ecdcb6">
        <ellipse cx="0" cy="135" rx="2.200" ry="1.800" />
        <ellipse cx="6" cy="135" rx="2.200" ry="1.800" />
        <ellipse cx="11.500" cy="134" rx="2" ry="1.800" />
      </g>
    </g>
  );
}

/**
 * One long push, with every part overlapping the next so that nothing stops along the way. The
 * shell hides the legs while he's down.
 */
function standUp() {
  const body = { svgOrigin: "124 108" };
  return (
    gsap
      .timeline({ paused: true, defaults: { ease: "sine.inOut" } })
      .fromTo(".tortoise-head", { x: -60 }, { x: 0, duration: 3 }, 0)
      .fromTo(".tortoise-head", { y: -6 }, { y: 0, duration: 2 }, 1)
      .fromTo(".tortoise-body", { ...body, y: 24 }, { y: 0, duration: 2.4 }, 0.9)
      // Back legs a little ahead of the front ones, so he tips forward and levels out again.
      .fromTo(
        ".tortoise-body",
        { rotation: 0 },
        { rotation: 5, duration: 2.4, ease: (time) => (1 - Math.cos(2 * Math.PI * time)) / 2 },
        0.9,
      )
      .fromTo(
        ".tortoise-shadow",
        { scaleX: 1.08, svgOrigin: "126 138" },
        { scaleX: 1, duration: 2.4 },
        0.9,
      )
  );
}

function between(from: Point, to: Point, amount: number): Point {
  return [from[0] + (to[0] - from[0]) * amount, from[1] + (to[1] - from[1]) * amount];
}

function average(values: readonly number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

/** Rounded, so the server and browser write the same path. */
function round([x, y]: Point): string {
  return `${x.toFixed(1)} ${y.toFixed(1)}`;
}
