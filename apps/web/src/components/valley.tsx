import Image from "next/image";
import tulbagh from "@/assets/tulbagh.webp";
import { gsap } from "./gsap";

/** A watercolour of the valley in Tulbagh, with the dirt road the wagon drives along. */
export function Valley() {
  return (
    <div aria-hidden className="absolute inset-0 overflow-clip">
      {/* Anchored and scaled from the bottom, so the road stays put under the wagon. */}
      <Image
        src={tulbagh}
        alt=""
        fill
        preload
        sizes="max(100vw, 178vh)"
        placeholder="blur"
        className="valley-painting origin-bottom object-cover object-[8%_100%] sm:object-bottom"
      />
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
