"use client";

import Image from "next/image";
import { useRef } from "react";
import tulbagh from "@/assets/tulbagh.webp";
import type { GuestReply } from "@/server/replies";
import { gsap, MOTION_OK, ScrollTrigger, useGSAP } from "./gsap";
import { RsvpForm } from "./rsvp-form";
import { driveWagon, SpritzWagon, type Wagon } from "./spritz-wagon";
import { MoreRoad } from "./valley";

type Props = {
  names: readonly string[];
  reply: GuestReply;
  /** A link to their photo. */
  snap: string | null;
  /** The sections after the RSVP. */
  children: React.ReactNode;
};

/** The valley, which stays put while the RSVP and later sections scroll over it. */
export function Countryside({ names, reply, snap, children }: Props) {
  const scenery = useRef<HTMLDivElement>(null);
  const rsvp = useRef<HTMLElement>(null);
  /** Empty with reduced motion, when there is no wagon. */
  const wagon = useRef<Wagon>(null);

  useGSAP(() => {
    gsap.matchMedia().add(MOTION_OK, () => {
      const fred = driveWagon(scenery.current!);
      wagon.current = fred;
      ScrollTrigger.create({
        trigger: rsvp.current,
        start: "top 50%",
        end: "top -35%",
        onUpdate: ({ progress }) => fred.followScroll(progress),
      });
      ScrollTrigger.create({
        trigger: rsvp.current,
        start: "top -50%",
        end: "top -92%",
        onUpdate: ({ progress }) => fred.leaveWithScroll(progress),
      });
      window.addEventListener("resize", fred.remeasure);
      return () => {
        window.removeEventListener("resize", fred.remeasure);
        fred.stop();
        wagon.current = null;
      };
    });
  });

  return (
    <div id="countryside" className="relative overflow-y-clip">
      <div ref={scenery} className="sticky top-0 h-svh">
        <div
          aria-hidden
          className="absolute inset-x-0 bottom-0 h-[46svh] mask-t-from-30% mask-t-to-100%"
        >
          <Image src={tulbagh} alt="" fill sizes="100vw" className="object-cover object-bottom" />
        </div>
        <MoreRoad>
          <div className="absolute inset-x-0 bottom-0 h-[46svh]">
            <Image src={tulbagh} alt="" fill sizes="100vw" className="object-cover object-bottom" />
          </div>
        </MoreRoad>
        <SpritzWagon />
      </div>
      {/* Pulled up over the scenery. Clicks pass through the gaps between cards to the wagon. */}
      <div className="pointer-events-none relative -mt-[100svh] *:*:pointer-events-auto">
        {/* Stays put for a screen of scrolling, until the wagon has driven off. */}
        <section ref={rsvp} id="rsvp" className="rsvp-scroll relative">
          <div
            ref={pinFromCardBottom}
            className="pointer-events-none! sticky top-0 grid min-h-svh grid-cols-1 place-items-center overflow-clip px-5 pb-[31svh] pt-[4svh] *:pointer-events-auto"
          >
            <RsvpForm names={names} reply={reply} snap={snap} wagon={wagon} />
          </div>
        </section>
        {children}
      </div>
    </div>
  );
}

/** Lets a card that's taller than the screen scroll until its button shows, and only then pins it. */
function pinFromCardBottom(element: HTMLElement | null) {
  if (!element) return;
  const observer = new ResizeObserver(() => {
    // One screen, plus some of the 31svh of space below the card. The form needs most of it, but a
    // reply and its photo stop above the wagon.
    const room = element.querySelector("form") ? 127 : 104;
    element.style.top = `min(0px, calc(${room}svh - ${element.offsetHeight}px))`;
  });
  observer.observe(element);
  return () => observer.disconnect();
}
