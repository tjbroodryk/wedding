"use client";

import Image from "next/image";
import { useRef } from "react";
import { preload } from "react-dom";
import flowers from "@/assets/flowers.webp";
import envelopePaper from "@/assets/envelope-paper.webp";
import lining from "@/assets/lining.webp";
import { gsap, MOTION_OK, ScrollTrigger, SplitText, useGSAP } from "./gsap";
import { useGlide } from "./motion-provider";
import { PhoneLock } from "./phone-lock";
import { TORN_EDGE } from "./torn-edge";
import { driftValley, Valley } from "./valley";
import { WaxSeal } from "./wax-seal";

type Props = {
  names: readonly string[];
  tagline: string;
  /** Null until a guest has entered their number, so none of this reaches a stranger. */
  letter: { guest: string; date: string; venue: string; replyNote: string | null } | null;
};

const ENVELOPE_SIZE = "aspect-3/2 w-[min(86vw,36rem,90svh)]";
/** Marks the point in the animation where the letter is ready to read. */
const FULLY_OPEN = "fully-open";
/** The same 12-unit curve as the flap, on the 300 by 200 drawing. */
const ROUNDED = "rounded-[4%/6%]";
const FLAP = "M12 0H288A12 12 0 0 1 296.100 3.200L158 116Q150 122 142 116L3.900 3.200A12 12 0 0 1 12 0Z";

/** A sealed envelope. Once unlocked it opens as you scroll, until the letter fills the screen. */
export function EnvelopeHero({ names, tagline, letter: contents }: Props) {
  preload(envelopePaper.src, { as: "image", fetchPriority: "high" });
  const locked = contents === null;
  const initials = names.map((name) => name[0]).join(" & ");
  /** True once this visit has shown the locked envelope, so unlocking it breaks the seal. */
  const wasLocked = useRef(false);
  // Without motion an unlocked envelope is hidden and only the letter shows. A locked one always shows.
  const part = locked ? "" : "envelope-part";
  const root = useRef<HTMLElement>(null);
  const envelope = useRef<HTMLDivElement>(null);
  const letter = useRef<HTMLDivElement>(null);
  const glide = useGlide();

  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => driftValley());
    },
    { scope: root },
  );

  useGSAP(
    () => {
      if (locked) {
        wasLocked.current = true;
        return;
      }
      gsap.matchMedia().add(MOTION_OK, () => {
        const crack = breakSeal();
        // Someone we already know broke it on an earlier visit, so it starts out cracked.
        if (!wasLocked.current) crack.progress(1);
        gsap.to(".scroll-hint", {
          y: 10,
          duration: 0.7,
          ease: "sine.inOut",
          repeat: -1,
          yoyo: true,
        });
        // Goes as soon as scrolling starts, and comes back at the very top.
        gsap.to(".scroll-hint", {
          autoAlpha: 0,
          duration: 0.4,
          ease: "power1.out",
          scrollTrigger: {
            trigger: root.current,
            start: "top -4px",
            end: "max",
            toggleActions: "play none none reverse",
          },
        });

        const split = SplitText.create(".letter-names", {
          type: "words,chars",
          charsClass: "letter-char",
        });
        const opening = openOnScroll(root.current!, envelope.current!, letter.current!);
        const layers = letter.current!.parentElement!;
        const finishOpening = ({ target }: MouseEvent) => {
          // The layers fill the screen, so a click on them and nothing else missed the envelope.
          if (target === layers || (target as Element).closest("a")) return;
          const top = opening.scrollTrigger!.labelToScroll(FULLY_OPEN);
          const left = (top - window.scrollY) / (top - opening.scrollTrigger!.start);
          // Nearly open doesn't take as long, but never snaps.
          if (left > 0) glide(top, 0.6 + 2.4 * left);
        };
        layers.addEventListener("click", finishOpening);
        // Tucks the letter in now. ScrollTrigger would otherwise wait, which shows after unlocking.
        ScrollTrigger.refresh();
        gsap.set(letter.current, { visibility: "visible" });
        return () => {
          layers.removeEventListener("click", finishOpening);
          split.revert();
        };
      });
    },
    { scope: root, dependencies: [locked], revertOnUpdate: true },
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
    <section ref={root} className={`relative overflow-clip ${locked ? "" : "envelope-scroll"}`}>
      <div className="sticky top-0 h-svh">
        <Valley />

        {/* Every layer shares one grid cell, so they stack on the same centre point. */}
        <div className="absolute inset-0 grid place-items-center *:[grid-area:1/1]">
          <div
            ref={envelope}
            aria-hidden
            className={`${part} z-10 ${ROUNDED} bg-cover shadow-[0_1rem_3rem_rgb(58_26_36/0.3)] ${ENVELOPE_SIZE}`}
            style={{ backgroundImage: `url(${lining.src})` }}
          />

          {contents && (
            <div
              ref={letter}
              onPointerOver={wobble}
              className="untucked-letter relative z-20 grid h-[min(78svh,40rem,110vw)] w-[min(90vw,46rem)] content-center justify-items-center gap-[2svh] px-8 text-center"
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
                src={flowers}
                alt=""
                className="pointer-events-none absolute right-1.5 top-1.5 w-[29%] sm:w-[40%]"
              />
              <Image
                src={flowers}
                alt=""
                className="pointer-events-none absolute bottom-1.5 left-1.5 w-[25%] rotate-180 sm:w-[40%]"
              />
              <h1 className="letter-names relative font-display text-[clamp(3rem,min(14vw,16svh),7.5rem)] font-medium leading-none text-burgundy">
                {names.join(" & ")}
              </h1>
              <p className="relative font-script text-2xl text-burgundy sm:text-4xl">{tagline}</p>
              <div className="letter-date relative font-display">
                <div aria-hidden className="mx-auto mb-[2svh] h-px w-16 bg-gold" />
                <p className="text-xl font-semibold uppercase tracking-[0.16em] sm:text-3xl">
                  {contents.date}
                </p>
                <p className="mt-2 text-sm font-semibold uppercase tracking-[0.16em] sm:text-base">
                  {contents.venue}
                </p>
                {contents.replyNote && (
                  <p className="mt-[2svh] font-script text-xl text-burgundy sm:text-3xl">
                    {contents.replyNote}
                  </p>
                )}
                <a
                  href="#rsvp"
                  className="mt-[2svh] inline-block bg-burgundy px-9 py-2.5 text-lg font-semibold uppercase tracking-[0.18em] text-paper outline outline-gold/70 -outline-offset-4 transition-colors hover:bg-ink sm:text-xl"
                >
                  {contents.replyNote ? "Your reply" : "RSVP"}
                </a>
              </div>
            </div>
          )}

          <svg
            aria-hidden
            viewBox="0 0 300 200"
            className={`${part} z-30 overflow-hidden ${ROUNDED} ${ENVELOPE_SIZE}`}
          >
            <PaperPattern id="pocket-paper" src={envelopePaper.src} color="#7e384c" />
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
            className={`${part} pocket-seal pointer-events-none relative z-30 ${ENVELOPE_SIZE}`}
          >
            <PocketSeal initials={initials} />
          </div>

          <div
            aria-hidden
            className={`${part} envelope-flap relative z-40 origin-top ${ENVELOPE_SIZE}`}
          >
            <svg viewBox="0 0 300 200" className="size-full overflow-visible">
              <PaperPattern id="flap-paper" src={envelopePaper.src} color="#7e384c" />
              <PaperPattern id="flap-lining" src={lining.src} color="#c7cfb0" />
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
            <FlapSeal initials={initials} />
          </div>
        </div>

        {contents ? (
          <p
            role="status"
            className="envelope-part scroll-hint absolute inset-x-0 bottom-[7svh] px-6 text-center font-display text-2xl font-semibold italic"
          >
            Hello {contents.guest}, scroll to open
          </p>
        ) : (
          <PhoneLock />
        )}
      </div>
    </section>
  );
}

/** Fills SVG shapes with a painted sheet of paper, sized to the envelope's 300 by 200 drawing. */
function PaperPattern({ id, src, color }: { id: string; src: string; color: string }) {
  return (
    <pattern id={id} width="300" height="200" patternUnits="userSpaceOnUse">
      {/* Shows until the painting loads, so the envelope is never see-through. */}
      <rect width="300" height="200" fill={color} />
      <image
        href={src}
        width="300"
        height="200"
        preserveAspectRatio="xMidYMid slice"
      />
    </pattern>
  );
}

/** The edge of the flap where it crosses the seal, in percentages of the seal. */
const FLAP_EDGE = "-30% -4%, 36% 50%, 43% 54%, 50% 55.500%, 57% 54%, 64% 50%, 130% -4%";
const SEAL_PLACE =
  "absolute left-1/2 top-[58%] aspect-square w-[19%] -translate-x-1/2 -translate-y-1/2";

/** The seal while it's whole, with the half that lifts with the flap hidden underneath. */
function FlapSeal({ initials }: { initials: string }) {
  return (
    <div className={`wax-seal ${SEAL_PLACE}`}>
      <div
        className="seal-half invisible absolute inset-0"
        style={{ clipPath: `polygon(-30% -30%, ${FLAP_EDGE}, 130% -30%)` }}
      >
        <InitialsSeal initials={initials} />
      </div>
      <div className="seal-whole absolute inset-0">
        <InitialsSeal initials={initials} />
      </div>
    </div>
  );
}

/** The half that stays on the envelope once the seal is broken. */
function PocketSeal({ initials }: { initials: string }) {
  return (
    // Placed by the outer element, because GSAP replaces the position of whatever it moves.
    <div className={SEAL_PLACE}>
      <div
        className="seal-half invisible absolute inset-0"
        style={{ clipPath: `polygon(-30% 130%, ${FLAP_EDGE}, 130% 130%)` }}
      >
        <InitialsSeal initials={initials} />
      </div>
    </div>
  );
}

function InitialsSeal({ initials }: { initials: string }) {
  return (
    <WaxSeal wax="gold" className="size-full">
      <text
        x="50"
        y="59"
        textAnchor="middle"
        fontSize="27"
        fontWeight="600"
        className="font-display"
      >
        {initials}
      </text>
    </WaxSeal>
  );
}

/** The seal parts cleanly along the edge of the flap. */
function breakSeal() {
  return gsap
    .timeline()
    .set(".seal-whole", { autoAlpha: 0 }, 0.3)
    .set(".seal-half", { autoAlpha: 1 }, 0.3)
    .to(".wax-seal .seal-half", { yPercent: -1.5, duration: 0.5, ease: "power2.out" }, 0.3)
    .to(".pocket-seal .seal-half", { yPercent: 1.5, duration: 0.5, ease: "power2.out" }, 0.3);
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
  // A click finishes opening it.
  gsap.set([...parts, letter], { cursor: "pointer" });
  return gsap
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
    .set(letter, { cursor: "auto" }, ">")
    .addLabel(FULLY_OPEN)
    // Hold on the open letter for a moment before the page moves on.
    .to({}, { duration: 1 });
}
