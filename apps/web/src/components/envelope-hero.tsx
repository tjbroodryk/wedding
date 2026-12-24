"use client";

import Image from "next/image";
import { useRef } from "react";
import branch from "@/assets/branch.webp";
import envelopePaper from "@/assets/envelope-paper.webp";
import lining from "@/assets/lining.webp";
import { gsap, MOTION_OK, SplitText, useGSAP } from "./gsap";
import { Signpost } from "./signpost";
import { driftValley, Valley } from "./valley";

type Props = {
  names: readonly string[];
  tagline: string;
  date: string;
  venue: string;
};

const ENVELOPE_SIZE = "aspect-3/2 w-[min(86vw,36rem,90svh)]";
/** The same 12-unit curve as the flap, on the 300 by 200 drawing. */
const ROUNDED = "rounded-[4%/6%]";
const TORN_EDGE = tornEdge();
const FLAP = "M12 0H288A12 12 0 0 1 296.100 3.200L158 116Q150 122 142 116L3.900 3.200A12 12 0 0 1 12 0Z";

/** A sealed envelope that opens as you scroll, until the letter inside fills the screen. */
export function EnvelopeHero({ names, tagline, date, venue }: Props) {
  const root = useRef<HTMLElement>(null);
  const envelope = useRef<HTMLDivElement>(null);
  const letter = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        driftValley();

        gsap.set(".awaiting-entrance", { visibility: "visible" });
        gsap.from(".envelope-stack", {
          y: () => -window.innerHeight,
          rotation: -25,
          duration: 1.8,
          ease: "elastic.out(1, 0.6)",
        });
        gsap.to(".scroll-hint", {
          y: 10,
          duration: 0.7,
          ease: "sine.inOut",
          repeat: -1,
          yoyo: true,
        });

        const split = SplitText.create(".letter-names", {
          type: "words,chars",
          charsClass: "letter-char",
        });
        openOnScroll(root.current!, envelope.current!, letter.current!);
        return () => split.revert();
      });
    },
    { scope: root },
  );

  function wobble(event: React.PointerEvent) {
    const char = event.target;
    if (
      !(char instanceof HTMLElement) ||
      !char.classList.contains("letter-char")
    )
      return;
    gsap.fromTo(
      char,
      { scaleY: 0.6, scaleX: 1.3 },
      {
        scaleY: 1,
        scaleX: 1,
        duration: 1,
        ease: "elastic.out(1.2, 0.3)",
        overwrite: "auto",
      },
    );
  }

  return (
    <section ref={root} className="envelope-scroll relative">
      <div className="sticky top-0 h-svh overflow-clip">
        <Valley />

        {/* Every layer shares one grid cell, so they stack on the same centre point. */}
        <div className="envelope-stack awaiting-entrance absolute inset-0 grid place-items-center *:[grid-area:1/1]">
          <div
            ref={envelope}
            aria-hidden
            className={`envelope-part z-10 ${ROUNDED} bg-cover shadow-[0_1rem_3rem_rgb(58_26_36/0.3)] ${ENVELOPE_SIZE}`}
            style={{ backgroundImage: `url(${lining.src})` }}
          />

          <div
            ref={letter}
            onPointerOver={wobble}
            className="relative z-20 grid h-[min(78svh,40rem,110vw)] w-[min(90vw,46rem)] content-center justify-items-center gap-[2svh] px-8 text-center"
          >
            <div
              aria-hidden
              className="absolute inset-1.5 shadow-[0_0.5rem_2rem_rgb(64_36_45/0.35)]"
            />
            <div
              aria-hidden
              className="paper-wash absolute inset-0 bg-paper"
              style={{ clipPath: TORN_EDGE }}
            />
            <div aria-hidden className="absolute inset-[3.5%] border border-gold/60" />
            <Image
              src={branch}
              alt=""
              className="pointer-events-none absolute right-0 top-0 w-[44%]"
            />
            <Image
              src={branch}
              alt=""
              className="pointer-events-none absolute bottom-0 left-0 w-[44%] rotate-180"
            />
            <h1 className="letter-names relative font-display text-[clamp(3rem,min(14vw,16svh),7.5rem)] font-medium leading-none text-burgundy">
              {names.join(" & ")}
            </h1>
            <p className="relative font-script text-2xl text-burgundy sm:text-4xl">{tagline}</p>
            <div className="letter-date relative font-display">
              <div aria-hidden className="mx-auto mb-[2svh] h-px w-16 bg-gold" />
              <p className="text-xl font-semibold uppercase tracking-[0.16em] sm:text-3xl">
                {date}
              </p>
              <p className="mt-2 text-sm font-semibold uppercase tracking-[0.16em] sm:text-base">
                {venue}
              </p>
              <a
                href="#rsvp"
                className="mt-[3svh] inline-block bg-burgundy px-9 py-2.5 text-lg font-semibold uppercase tracking-[0.18em] text-paper outline outline-gold/70 -outline-offset-4 transition-colors hover:bg-ink sm:text-xl"
              >
                RSVP
              </a>
            </div>
          </div>

          <svg
            aria-hidden
            viewBox="0 0 300 200"
            className={`envelope-part z-30 overflow-hidden ${ROUNDED} ${ENVELOPE_SIZE}`}
          >
            <PaperPattern id="pocket-paper" src={envelopePaper.src} />
            <g
              fill="url(#pocket-paper)"
              stroke="#4f1f2e"
              strokeOpacity="0.45"
              strokeWidth="0.6"
            >
              <path d="M0 0 160 110 0 200ZM300 0 140 110 300 200Z" />
              <path d="M0 200 143 93Q150 88 157 93L300 200Z" />
            </g>
            {/* A second, thinner wash, so the bottom fold sits in shade. */}
            <path
              d="M0 200 143 93Q150 88 157 93L300 200Z"
              fill="#3a1220"
              opacity="0.16"
            />
          </svg>

          <div
            aria-hidden
            className={`envelope-part envelope-flap relative z-40 origin-top ${ENVELOPE_SIZE}`}
          >
            <svg viewBox="0 0 300 200" className="size-full overflow-visible">
              <PaperPattern id="flap-paper" src={envelopePaper.src} />
              <PaperPattern id="flap-lining" src={lining.src} />
              <g className="flap-outside">
                <path
                  d={FLAP}
                  fill="#3a1a24"
                  opacity="0.14"
                  transform="translate(0 2.500)"
                />
                <path
                  d={FLAP}
                  fill="url(#flap-paper)"
                  stroke="#4f1f2e"
                  strokeOpacity="0.5"
                  strokeWidth="0.6"
                />
              </g>
              <path
                d={FLAP}
                fill="url(#flap-lining)"
                className="flap-lining invisible"
              />
            </svg>
            <WaxSeal initials={names.map((name) => name[0]).join(" & ")} />
          </div>
        </div>

        <p
          aria-hidden
          className="envelope-part scroll-hint absolute inset-x-0 bottom-[7svh] text-center font-display text-2xl font-semibold italic"
        >
          Scroll to open
        </p>
        <Signpost />
      </div>
    </section>
  );
}

/** A slightly uneven outline, like handmade paper. Fixed, so the server and browser agree. */
function tornEdge() {
  const steps = 48;
  const points: string[] = [];
  for (let side = 0; side < 4; side++) {
    for (let step = 0; step < steps; step++) {
      const along = (step / steps) * 100;
      const nibble = ((side * 31 + step * step * 7 + step * 13) % 11) / 18;
      const corners: [number, number][] = [
        [along, nibble],
        [100 - nibble, along],
        [100 - along, 100 - nibble],
        [nibble, 100 - along],
      ];
      const [x, y] = corners[side]!;
      points.push(`${x.toFixed(2)}% ${y.toFixed(2)}%`);
    }
  }
  return `polygon(${points.join(",")})`;
}

/** Fills SVG shapes with a painted sheet of paper, sized to the envelope's 300 by 200 drawing. */
function PaperPattern({ id, src }: { id: string; src: string }) {
  return (
    <pattern id={id} width="300" height="200" patternUnits="userSpaceOnUse">
      <image
        href={src}
        width="300"
        height="200"
        preserveAspectRatio="xMidYMid slice"
      />
    </pattern>
  );
}

function WaxSeal({ initials }: { initials: string }) {
  return (
    <svg
      viewBox="0 0 100 100"
      className="wax-seal absolute left-1/2 top-[58%] w-[19%] -translate-x-1/2 -translate-y-1/2 overflow-visible drop-shadow-[0_3px_4px_rgb(58_26_36/0.35)]"
    >
      <radialGradient id="wax" cx="38%" cy="32%" r="75%">
        <stop offset="0" stopColor="#dcc48c" />
        <stop offset="0.55" stopColor="#b99a5c" />
        <stop offset="1" stopColor="#8f7340" />
      </radialGradient>
      {/* An uneven rim, the way wax spreads under a stamp. */}
      <path
        d="M50 3C62 1 70 8 79 13S95 27 96 40 100 60 94 71 83 91 69 94 49 100 37 96 13 88 8 75 0 56 4 43 9 22 21 14 38 5 50 3Z"
        fill="url(#wax)"
      />
      <circle
        cx="50"
        cy="50"
        r="35"
        fill="#b3945a"
        stroke="#6f5729"
        strokeOpacity="0.55"
        strokeWidth="1.500"
      />
      <path
        d="M22 71A35 35 0 0 0 78 71"
        fill="none"
        stroke="#f1dfb0"
        strokeOpacity="0.6"
        strokeWidth="1.500"
      />
      <text
        x="50"
        y="59"
        textAnchor="middle"
        fontSize="27"
        fontWeight="600"
        fill="#5f4820"
        className="font-display"
      >
        {initials}
      </text>
    </svg>
  );
}

function openOnScroll(
  root: HTMLElement,
  envelope: HTMLElement,
  letter: HTMLElement,
) {
  // Measured on every refresh, so resizing or rotating the phone keeps everything lined up.
  const tuckedScale = () =>
    Math.min(
      (envelope.offsetWidth * 0.9) / letter.offsetWidth,
      (envelope.offsetHeight * 0.88) / letter.offsetHeight,
    );
  const lowered = () => window.innerHeight * 0.2;
  // Far enough for the letter to clear the pocket completely before it comes to the front.
  const pulledOut = () =>
    lowered() -
    (envelope.offsetHeight + letter.offsetHeight * tuckedScale()) / 2 -
    8;

  const parts = gsap.utils.toArray<HTMLElement>(
    ".envelope-part:not(.scroll-hint)",
    root,
  );
  gsap
    .timeline({
      defaults: { ease: "none" },
      scrollTrigger: {
        trigger: root,
        start: "top top",
        end: "bottom bottom",
        scrub: 0.6,
        invalidateOnRefresh: true,
      },
    })
    // A set() at time 0 isn't applied until you scroll, which would leave the letter poking out.
    .fromTo(
      letter,
      { scale: tuckedScale },
      { scale: tuckedScale, duration: 2, immediateRender: true },
      0,
    )
    .to(".scroll-hint", { autoAlpha: 0, duration: 0.2 }, 0)
    .to([...parts, letter], { y: lowered, duration: 1 }, 0)
    .fromTo(
      ".envelope-flap",
      { rotationX: 0, transformPerspective: 1200 },
      { rotationX: 180, duration: 1 },
      0,
    )
    // Edge-on halfway through: from here we see the lining, and the flap sits behind the letter.
    .set(".envelope-flap", { zIndex: 10 }, 0.5)
    .set(".flap-outside", { autoAlpha: 0 }, 0.5)
    .set(".flap-lining", { autoAlpha: 1 }, 0.5)
    .set(".wax-seal", { autoAlpha: 0 }, 0.5)
    .to(letter, { y: pulledOut, duration: 1 }, 1)
    .set(letter, { zIndex: 50 }, 2)
    .to(letter, { y: 0, scale: 1, duration: 1, ease: "power1.inOut" }, 2)
    .to(
      parts,
      { y: () => window.innerHeight * 1.3, duration: 1, ease: "power1.in" },
      2,
    )
    .from(
      ".letter-date",
      { scale: 0, rotation: 20, duration: 0.5, ease: "back.out(2.5)" },
      2.7,
    )
    // Hold on the open letter for a moment before the page moves on.
    .to({}, { duration: 1 });
}
