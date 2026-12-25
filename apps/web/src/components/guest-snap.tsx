"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { gsap, MOTION_OK, ScrollTrigger, useGSAP } from "./gsap";
import { puffPetals } from "./petal-button";

type Props = { url: string; name: string };

const UNDEVELOPED = "brightness(0.3) sepia(1) blur(5px)";
const DEVELOPED = "brightness(1) sepia(0) blur(0px)";

/**
 * The guest's photo as an instant print, taped beside their reply, or below it on a phone. It drops
 * in and develops when they reach it, and a click gives it a shake.
 */
export function GuestSnap({ url, name }: Props) {
  const print = useRef<HTMLButtonElement>(null);
  /** Width over height, known once it has loaded. Nothing shows until then. */
  const [shape, setShape] = useState<number | null>(null);

  const { contextSafe } = useGSAP(
    () => {
      if (shape === null) return;
      gsap.matchMedia().add(MOTION_OK, () => {
        const arrive = gsap
          .timeline({ paused: true })
          .from(print.current, {
            y: -140,
            rotation: 32,
            opacity: 0,
            duration: 1.3,
            ease: "elastic.out(1, 0.5)",
          })
          .fromTo(
            ".snap-image",
            { filter: UNDEVELOPED },
            { filter: DEVELOPED, duration: 2.6, ease: "power1.inOut" },
            0.35,
          );
        ScrollTrigger.create({
          trigger: print.current!.parentElement,
          start: "top 80%",
          once: true,
          onEnter: () => arrive.play(),
        });
      });
    },
    { scope: print, dependencies: [shape] },
  );

  const shake = contextSafe(() => {
    if (!matchMedia(MOTION_OK).matches) return;
    const box = print.current!.getBoundingClientRect();
    puffPetals({ x: box.left + box.width / 2, y: box.top + box.height / 3 }, 14);
    gsap
      .timeline({ defaults: { overwrite: "auto" } })
      .to(print.current, { y: 0, opacity: 1, rotation: -11, x: -8, duration: 0.08 })
      .to(print.current, {
        rotation: 11,
        x: 8,
        duration: 0.1,
        repeat: 5,
        yoyo: true,
        ease: "sine.inOut",
      })
      .to(print.current, { rotation: 0, x: 0, duration: 1, ease: "elastic.out(1, 0.3)" })
      .fromTo(
        ".snap-image",
        { filter: "brightness(1.5) sepia(0.7) blur(1.5px)" },
        { filter: DEVELOPED, duration: 1.4, ease: "power1.out" },
        0.1,
      );
  });

  return (
    <div
      className={`relative z-10 mx-auto -mt-4 w-[min(9.5rem,17svh)] rotate-9 md:w-[min(12rem,25svh)] lg:absolute lg:-top-10 lg:left-[calc(100%-2.75rem)] lg:mx-0 lg:mt-0 lg:w-52 lg:rotate-12 ${shape === null ? "hidden" : ""}`}
    >
      <button
        ref={print}
        type="button"
        title="Give it a shake"
        onClick={shake}
        className="block w-full origin-top bg-[#fffdf8] p-1.5 pb-5 shadow-[0_0.4rem_1.2rem_rgb(64_36_45/0.3)] md:p-2 md:pb-7 lg:p-3 lg:pb-11"
      >
        <span
          aria-hidden
          className="absolute -top-2.5 left-1/2 h-5 w-12 -translate-x-1/2 -rotate-3 bg-[#ecd9a4]/80 shadow-[0_1px_2px_rgb(64_36_45/0.2)] md:-top-3 md:h-6 md:w-16 lg:w-20"
        />
        <span
          className="relative block overflow-clip bg-ink"
          style={{ aspectRatio: shape ?? undefined }}
        >
          <Image
            src={url}
            alt={`${name}, looking great`}
            fill
            sizes="13rem"
            loading="eager"
            fetchPriority="low"
            onLoad={({ currentTarget: { naturalWidth, naturalHeight } }) =>
              // Close to its own shape, so that nobody's head is cut off.
              setShape(Math.min(1.35, Math.max(0.75, naturalWidth / naturalHeight)))
            }
            className="snap-image object-cover"
          />
        </span>
      </button>
    </div>
  );
}
