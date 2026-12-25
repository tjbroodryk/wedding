"use client";

import { useRef } from "react";
import { Countdown, type CountdownProps } from "./countdown";
import { gsap, MOTION_OK, ScrollTrigger, useGSAP } from "./gsap";

const SIGNS = [
  { href: "#rsvp", label: "RSVP", tilt: -3 },
  { href: "#venue", label: "The venue", tilt: 2 },
  { href: "#day", label: "The day", tilt: -1.5 },
  { href: "#stay", label: "Where to stay", tilt: 1.5 },
  { href: "#transport", label: "Getting there", tilt: -2 },
  { href: "#faqs", label: "FAQs", tilt: 2.5 },
  { href: "#gifts", label: "Gifts", tilt: -1 },
];

// Drawn 200 units wide, so one unit is half a cqw.
const FIRST_BOARD = 20;
const COUNTDOWN_HEIGHT = 64;
const SIGN_HEIGHT = 44;
const GAP = 6;
const LEG = 60;
const HEIGHT = FIRST_BOARD + COUNTDOWN_HEIGHT + GAP + SIGNS.length * (SIGN_HEIGHT + GAP) + LEG;
/** How far the ground is from the bottom of the drawing. */
const GROUND = 8;
/** The pointed end of the post, which is underground once it's planted. */
const POINT = 36;
const CLODS = [-34, -22, -12, 13, 24, 36];

/**
 * A wooden signpost pinned to the corner, with a countdown to the day and an arrow to each section
 * of the page. It shows all the time where there's room beside the info card, and is pulled up and planted again as the ground
 * scrolls away behind it. Elsewhere a single sign opens and closes it.
 */
export function Signpost({ countdown }: { countdown: CountdownProps }) {
  const post = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      gsap.matchMedia().add(`${MOTION_OK} and (min-width: 87rem)`, () => {
        let current: gsap.core.Timeline | undefined;
        ScrollTrigger.create({
          // Between the letter's painting and the next one, there's no ground under the post.
          trigger: document.getElementById("countryside"),
          start: "top bottom-=4",
          end: "top 8%",
          onToggle: ({ isActive }) => {
            current?.kill();
            current = isActive ? pullUp() : plant();
          },
        });
        return () => current?.kill();
      });
    },
    { scope: post },
  );

  return (
    <>
      {/* Kept outside the signpost, because hidden filters stop working. */}
      <svg aria-hidden className="absolute size-0">
        <defs>
          {/* Noise stretched along one axis makes streaks, which read as wood grain. */}
          <WoodGrain id="grain-along" frequency="0.012 0.28" />
          <WoodGrain id="grain-up" frequency="0.28 0.012" />
        </defs>
      </svg>
      <button
        type="button"
        popoverTarget="signpost"
        className="@container fixed bottom-0 right-1 z-60 grid h-11 w-24 cursor-pointer items-center min-[87rem]:hidden"
      >
        <span className="relative grid h-9 place-items-center">
          <Plank />
          <span className="relative pr-1.5 font-display text-lg font-bold leading-none text-ink">
            Menu
          </span>
        </span>
      </button>
      <nav
        ref={post}
        id="signpost"
        popover="auto"
        aria-label="Sections"
        onClick={({ target }) => {
          const link = (target as Element).closest("a");
          if (link && post.current?.matches(":popover-open")) post.current.hidePopover();
        }}
        className="@container fixed inset-auto bottom-12 right-3 m-0 w-[min(11rem,32svh)] overflow-visible border-0 bg-transparent p-0 transition duration-300 backdrop:bg-ink/25 motion-reduce:transition-none starting:open:translate-y-6 starting:open:opacity-0 min-[87rem]:bottom-3 min-[87rem]:z-60 min-[87rem]:block min-[87rem]:w-[min(7.5rem,(100vw-72rem)/2-1.25rem)]"
        style={{ aspectRatio: `200 / ${HEIGHT}` }}
      >
        {/* Cut off at ground level, so the point disappears into the earth as it goes in. */}
        <div
          className="absolute inset-0"
          style={{ clipPath: `inset(-50% -50% ${(GROUND / HEIGHT) * 100}%)` }}
        >
          <div className="signpost-stake absolute inset-0">
            <svg
              aria-hidden
              viewBox={`0 ${-HEIGHT} 200 ${HEIGHT}`}
              className="absolute inset-0 size-full overflow-visible"
            >
              <path
                d={`M91 ${14 - HEIGHT} 100 ${4 - HEIGHT} 110 ${13 - HEIGHT} 112 ${-GROUND} 101 ${POINT - GROUND} 89 ${-GROUND}Z`}
                fill="#a27d57"
                filter="url(#grain-up)"
              />
            </svg>
            <div className="relative pb-[3cqw] pt-[10cqw]">
              <div style={{ rotate: "1.5deg" }}>
                <div className="signpost-board relative grid h-[32cqw] place-items-center font-display leading-none text-ink">
                  <Plank shape={BOARD} />
                  <div className="relative">
                    <Countdown {...countdown} />
                  </div>
                </div>
              </div>
            </div>
            <ul className="relative flex flex-col gap-[3cqw]">
              {SIGNS.map(({ href, label, tilt }, index) => {
                const pointsLeft = index % 2 === 1;
                return (
                  <li key={href} style={{ rotate: `${tilt}deg` }}>
                    {/* Its own layer, because GSAP would replace the tilt. */}
                    <div className="signpost-board">
                      <a
                        href={href}
                        className="relative grid h-[22cqw] place-items-center transition-transform duration-300 hover:scale-108"
                      >
                        <Plank pointsLeft={pointsLeft} />
                        <span
                          className={`relative whitespace-nowrap font-display text-[12.5cqw] font-bold leading-none text-ink ${pointsLeft ? "pl-[6cqw]" : "pr-[6cqw]"}`}
                        >
                          {label}
                        </span>
                      </a>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
        <svg
          aria-hidden
          viewBox={`0 ${-HEIGHT} 200 ${HEIGHT}`}
          className="pointer-events-none absolute inset-0 size-full overflow-visible"
        >
          <ellipse
            className="signpost-shadow"
            cx="104"
            cy="-7"
            rx="46"
            ry="6"
            fill="#40242d"
            opacity="0.2"
          />
          <g fill="#6b4a30">
            {CLODS.map((x) => (
              <ellipse
                key={x}
                className="signpost-clod"
                cx="101"
                cy="-9"
                rx="3.500"
                ry="2.600"
                opacity="0"
              />
            ))}
          </g>
          <path
            className="signpost-grass"
            d="M84 -5Q82 -18 74 -26M89 -5Q89 -20 85 -32M112 -5Q113 -20 119 -30M117 -5Q120 -16 129 -22M101 -4Q101 -14 97 -21"
            fill="none"
            stroke="#7f8f56"
            strokeWidth="2.500"
            strokeLinecap="round"
          />
        </svg>
      </nav>
    </>
  );
}

const GRASS_ROOTS = "101 -5";
const HELD = { transformOrigin: "50% 0%" };
/** High enough to show the whole point. */
const LIFTED = (-(POINT + 12) / HEIGHT) * 100;

/** Out of the ground, then hanging there with its point showing. */
function pullUp() {
  return gsap
    .timeline()
    .to(".signpost-board", { rotation: 0, duration: 0.2 }, 0)
    .to(".signpost-clod", { opacity: 0, duration: 0.1 }, 0)
    .to(
      ".signpost-grass",
      { scaleY: 0, svgOrigin: GRASS_ROOTS, duration: 0.2, ease: "power2.in" },
      0,
    )
    .to(".signpost-shadow", { opacity: 0, duration: 0.25 }, 0)
    .to(
      ".signpost-stake",
      { ...HELD, yPercent: LIFTED, rotation: 1.8, duration: 0.5, ease: "back.out(2)" },
      0,
    )
    .to(".signpost-stake", {
      rotation: -1.8,
      duration: 1.3,
      ease: "sine.inOut",
      repeat: -1,
      yoyo: true,
    });
}

/** Raised, then driven in: the earth flies, the boards rattle and the grass springs up. */
function plant() {
  const landed = 0.42;
  return gsap
    .timeline()
    .to(
      ".signpost-stake",
      { ...HELD, yPercent: LIFTED - 5, rotation: 0, duration: 0.26, ease: "power2.out" },
      0,
    )
    .to(".signpost-stake", { yPercent: 0, duration: landed - 0.26, ease: "power3.in" }, 0.26)
    .to(".signpost-shadow", { opacity: 0.2, duration: 0.15 }, landed - 0.1)
    .fromTo(
      ".signpost-board",
      { rotation: (index) => (index % 2 ? -7 : 7) },
      {
        rotation: 0,
        duration: 1.1,
        ease: "elastic.out(1, 0.25)",
        stagger: { each: 0.025, from: "end" },
        immediateRender: false,
      },
      landed,
    )
    .set(".signpost-clod", { x: 0, y: 0, opacity: 1 }, landed)
    .to(
      ".signpost-clod",
      { x: (index) => CLODS[index]!, duration: 0.5, ease: "power2.out" },
      landed,
    )
    .to(
      ".signpost-clod",
      { y: (index) => -22 - (index % 3) * 9, duration: 0.2, ease: "power2.out" },
      landed,
    )
    .to(".signpost-clod", { y: 4, duration: 0.3, ease: "power2.in" }, landed + 0.2)
    .to(".signpost-clod", { opacity: 0, duration: 0.4 }, landed + 0.6)
    .fromTo(
      ".signpost-grass",
      { scaleY: 0, svgOrigin: GRASS_ROOTS },
      { scaleY: 1, duration: 0.8, ease: "elastic.out(1, 0.4)", immediateRender: false },
      landed + 0.1,
    );
}

type Shape = { outline: string; nails: readonly (readonly [x: number, y: number])[] };

const ARROW: Shape = {
  outline: "M6 5 90 3 176 5 197 27 175 50 88 51 5 49 9 34 4 22Z",
  nails: [
    [97, 10],
    [103, 45],
  ],
};
/** Nailed at the sides, clear of the countdown. */
const BOARD: Shape = {
  outline: "M5 6 90 3 194 5 197 26 193 50 88 52 6 49 3 30Z",
  nails: [
    [15, 27],
    [186, 28],
  ],
};

/** One board, stretched to fill its parent. */
function Plank({ shape = ARROW, pointsLeft = false }: { shape?: Shape; pointsLeft?: boolean }) {
  const { outline, nails } = shape;
  return (
    <svg
      aria-hidden
      viewBox="0 0 200 54"
      preserveAspectRatio="none"
      className={`absolute inset-0 size-full overflow-visible drop-shadow-[0_2px_2px_rgb(64_36_45/0.35)] ${pointsLeft ? "-scale-x-100" : ""}`}
    >
      <path
        d={outline}
        fill="#c29a6c"
        stroke="#7a5638"
        strokeWidth="1.500"
        filter="url(#grain-along)"
      />
      <g fill="#5b4030">
        {nails.map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r="2" />
        ))}
      </g>
    </svg>
  );
}

function WoodGrain({ id, frequency }: { id: string; frequency: string }) {
  return (
    <filter id={id} x="-5%" y="-10%" width="110%" height="120%">
      <feTurbulence
        type="fractalNoise"
        baseFrequency="0.05"
        numOctaves="2"
        seed="3"
        result="wobble"
      />
      <feDisplacementMap in="SourceGraphic" in2="wobble" scale="4" result="wood" />
      <feTurbulence type="fractalNoise" baseFrequency={frequency} numOctaves="4" seed="7" />
      <feColorMatrix values="0 0 0 0 0.34  0 0 0 0 0.21  0 0 0 0 0.13  2.2 0 0 0 -0.85" />
      <feComposite in2="wood" operator="in" result="streaks" />
      <feMerge>
        <feMergeNode in="wood" />
        <feMergeNode in="streaks" />
      </feMerge>
    </filter>
  );
}
