"use client";

import Image from "next/image";
import { useRef } from "react";
import tulbagh from "@/assets/tulbagh.webp";
import { gsap, MOTION_OK, ScrollTrigger, useGSAP } from "./gsap";
import { RsvpForm } from "./rsvp-form";
import { driveWagon, SpritzWagon, type Wagon } from "./spritz-wagon";

/** The reply form, with the spritz wagon on the road underneath. Stays put for a screen of scrolling, so it's hard to miss. */
export function RsvpSection({ names }: { names: readonly string[] }) {
  const root = useRef<HTMLElement>(null);
  /** Empty with reduced motion, when there is no wagon. */
  const wagon = useRef<Wagon>(null);

  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        const fred = driveWagon(root.current!);
        wagon.current = fred;
        ScrollTrigger.create({
          trigger: root.current,
          start: "top 50%",
          end: "bottom bottom",
          onUpdate: ({ progress }) => fred.followScroll(progress),
        });
        window.addEventListener("resize", fred.remeasure);
        return () => {
          window.removeEventListener("resize", fred.remeasure);
          fred.stop();
          wagon.current = null;
        };
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} id="rsvp" className="rsvp-scroll relative">
      <div className="sticky top-0 grid min-h-svh grid-cols-1 place-items-center overflow-clip px-5 pb-[31svh] pt-[4svh]">
        <div
          aria-hidden
          className="absolute inset-x-0 bottom-0 h-[46svh] mask-t-from-30% mask-t-to-100%"
        >
          <Image src={tulbagh} alt="" fill sizes="100vw" className="object-cover object-bottom" />
        </div>
        <RsvpForm names={names} wagon={wagon} />
        <SpritzWagon />
      </div>
    </section>
  );
}
