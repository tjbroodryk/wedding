import Image from "next/image";
import tulbagh from "@/assets/tulbagh.webp";
import { gsap } from "./gsap";

/** A watercolour of the valley in Tulbagh, with the dirt road the wagon drives along. */
export function Valley() {
  // Anchored and scaled from the bottom, so the road stays put under the wagon.
  const painting = (
    <Image
      src={tulbagh}
      alt=""
      fill
      preload
      sizes="max(100vw, 178vh)"
      placeholder="blur"
      className="valley-painting origin-bottom object-cover object-[8%_100%] sm:object-bottom"
    />
  );
  return (
    <>
      <div aria-hidden className="absolute inset-0 overflow-clip">
        {painting}
      </div>
      <MoreRoad>{painting}</MoreRoad>
    </>
  );
}

/**
 * Fills the strip of screen that a phone's address bar leaves when it hides, just below a scene
 * that's 100svh tall. It takes the scene's painting and turns it upside down, so the edges meet.
 */
export function MoreRoad({ children }: { children: React.ReactNode }) {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-x-0 top-full -mt-px h-[calc(100lvh-100svh+1px)] overflow-clip"
    >
      {/* Stretched too, so that only the road shows and not the grass behind it. */}
      <div className="absolute inset-x-0 bottom-full h-svh origin-bottom -scale-y-200">
        {children}
      </div>
    </div>
  );
}

/** A slow drift, as if the view were breathing. The overscale hides the edges as it moves. */
export function driftValley() {
  gsap.fromTo(
    ".valley-painting",
    { scale: 1.06, xPercent: -2 },
    {
      scale: 1.12,
      xPercent: 2,
      duration: 16,
      ease: "sine.inOut",
      repeat: -1,
      yoyo: true,
    },
  );
}
