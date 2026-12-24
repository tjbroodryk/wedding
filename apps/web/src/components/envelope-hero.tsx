"use client";

import { useRef } from "react";
import { gsap, MOTION_OK, SplitText, useGSAP } from "./gsap";

type Props = { names: readonly string[]; tagline: string; date: string; venue: string };

const ENVELOPE_SIZE = "aspect-3/2 w-[min(86vw,36rem,90svh)]";

/** A sealed envelope that opens as you scroll, until the letter inside fills the screen. */
export function EnvelopeHero({ names, tagline, date, venue }: Props) {
  const root = useRef<HTMLElement>(null);
  const envelope = useRef<HTMLDivElement>(null);
  const letter = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        gsap.to(".sunburst", { rotation: 360, duration: 90, ease: "none", repeat: -1 });

        gsap.set(".awaiting-entrance", { visibility: "visible" });
        gsap.from(".awaiting-entrance", {
          y: () => -window.innerHeight,
          rotation: -25,
          duration: 1.8,
          ease: "elastic.out(1, 0.6)",
        });
        gsap.to(".scroll-hint", { y: 10, duration: 0.7, ease: "sine.inOut", repeat: -1, yoyo: true });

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
    if (!(char instanceof HTMLElement) || !char.classList.contains("letter-char")) return;
    gsap.fromTo(
      char,
      { scaleY: 0.6, scaleX: 1.3 },
      { scaleY: 1, scaleX: 1, duration: 1, ease: "elastic.out(1.2, 0.3)", overwrite: "auto" },
    );
  }

  return (
    <section ref={root} className="envelope-scroll relative">
      <div className="sticky top-0 h-svh overflow-clip">
        <div
          aria-hidden
          className="sunburst absolute left-1/2 top-1/2 -ml-[100vmax] -mt-[100vmax] size-[200vmax]"
        />

        {/* Every layer shares one grid cell, so they stack on the same centre point. */}
        <div className="awaiting-entrance absolute inset-0 grid place-items-center *:[grid-area:1/1]">
          <div ref={envelope} aria-hidden className={`envelope-part z-10 bg-burgundy ${ENVELOPE_SIZE}`} />

          <div
            ref={letter}
            onPointerOver={wobble}
            className="z-20 grid h-[min(78svh,40rem,110vw)] w-[min(90vw,46rem)] content-center justify-items-center gap-[3svh] bg-paper px-5 text-center"
          >
            <h1 className="letter-names font-display text-[clamp(2.5rem,min(12vw,14svh),7rem)] leading-[0.95] text-burgundy">
              {names.join(" & ")}
            </h1>
            <p className="text-xl sm:text-2xl">{tagline}</p>
            <div className="letter-date -rotate-2 bg-sage px-6 py-3">
              <p className="font-display text-2xl sm:text-4xl">{date}</p>
              <p className="sm:text-lg">{venue}</p>
            </div>
          </div>

          <svg aria-hidden viewBox="0 0 300 200" className={`envelope-part z-30 ${ENVELOPE_SIZE}`}>
            <path d="M0 0 160 110 0 200Z M300 0 140 110 300 200Z" className="fill-barley" />
            <path d="M0 200 150 88 300 200Z" className="fill-kraft" />
          </svg>

          <div aria-hidden className={`envelope-part envelope-flap relative z-40 origin-top ${ENVELOPE_SIZE}`}>
            <svg viewBox="0 0 300 200" className="size-full">
              <path d="M0 0H300L150 122Z" className="flap-paper fill-barley stroke-barley-deep" />
            </svg>
            <span className="wax-seal absolute left-1/2 top-[58%] grid aspect-square w-[17%] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-burgundy font-display text-[clamp(0.9rem,min(4vw,4.2svh),1.7rem)] text-paper">
              {names.map((name) => name[0]).join("&")}
            </span>
          </div>
        </div>

        <p
          aria-hidden
          className="envelope-part scroll-hint absolute inset-x-0 bottom-[7svh] text-center text-lg font-medium"
        >
          Scroll to open
        </p>
      </div>
    </section>
  );
}

function openOnScroll(root: HTMLElement, envelope: HTMLElement, letter: HTMLElement) {
  // Measured on every refresh, so resizing or rotating the phone keeps everything lined up.
  const tuckedScale = () =>
    Math.min(
      (envelope.offsetWidth * 0.9) / letter.offsetWidth,
      (envelope.offsetHeight * 0.88) / letter.offsetHeight,
    );
  const lowered = () => window.innerHeight * 0.2;
  // Far enough for the letter to clear the pocket completely before it comes to the front.
  const pulledOut = () =>
    lowered() - (envelope.offsetHeight + letter.offsetHeight * tuckedScale()) / 2 - 8;

  const parts = gsap.utils.toArray<HTMLElement>(".envelope-part:not(.scroll-hint)", root);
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
    .set(".flap-paper", { fill: "var(--color-burgundy)", stroke: "none" }, 0.5)
    .set(".wax-seal", { autoAlpha: 0 }, 0.5)
    .to(letter, { y: pulledOut, duration: 1 }, 1)
    .set(letter, { zIndex: 50 }, 2)
    .to(letter, { y: 0, scale: 1, duration: 1, ease: "power1.inOut" }, 2)
    .to(parts, { y: () => window.innerHeight * 1.3, duration: 1, ease: "power1.in" }, 2)
    .from(".letter-date", { scale: 0, rotation: 20, duration: 0.5, ease: "back.out(2.5)" }, 2.7)
    // Hold on the open letter for a moment before the page moves on.
    .to({}, { duration: 0.6 });
}
