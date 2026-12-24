"use client";

import Image from "next/image";
import { useRef } from "react";
import tulbagh from "@/assets/tulbagh.webp";
import { gsap, MOTION_OK, ScrollTrigger, useGSAP } from "./gsap";
import { RsvpForm } from "./rsvp-form";
import { driveWagon, SpritzWagon } from "./spritz-wagon";

/** The reply form, with the spritz wagon on the road underneath. */
export function RsvpSection() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        const fred = driveWagon(root.current!);
        ScrollTrigger.create({
          trigger: root.current,
          start: "top 35%",
          end: "bottom top",
          onToggle: ({ isActive }) => (isActive ? fred.resume() : fred.pause()),
        });
        window.addEventListener("resize", fred.remeasure);
        return () => {
          window.removeEventListener("resize", fred.remeasure);
          fred.stop();
        };
      });
    },
    { scope: root },
  );

  return (
    <section
      ref={root}
      id="rsvp"
      className="relative grid min-h-svh place-items-center overflow-clip px-5 pb-[34svh] pt-[6svh]"
    >
      <div
        aria-hidden
        className="absolute inset-x-0 bottom-0 h-[46svh] mask-t-from-30% mask-t-to-100%"
      >
        <Image src={tulbagh} alt="" fill sizes="100vw" className="object-cover object-bottom" />
      </div>
      <RsvpForm />
      <SpritzWagon />
    </section>
  );
}
