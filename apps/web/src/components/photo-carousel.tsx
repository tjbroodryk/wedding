"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import type { Photo } from "@/photos";

type Props = { label: string; photos: readonly Photo[] };

/** Fills its parent with a photo, or with several to swipe through. */
export function PhotoCarousel({ label, photos }: Props) {
  const track = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);

  function show(index: number) {
    const element = track.current;
    if (!element) return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    element.scrollTo({
      left: index * element.clientWidth,
      behavior: calm ? "instant" : "smooth",
    });
  }

  return (
    <div role="group" aria-label={`${label} photos`} className="absolute inset-0">
      <div
        ref={track}
        onScroll={({ currentTarget: { scrollLeft, clientWidth } }) =>
          setCurrent(Math.round(scrollLeft / clientWidth))
        }
        className="flex h-full snap-x snap-mandatory overflow-x-auto overflow-y-hidden [scrollbar-width:none]"
      >
        {photos.map(({ image, alt, focus }, index) => (
          <div key={index} className="relative h-full w-full shrink-0 snap-center snap-always">
            <Image
              src={image}
              alt={alt}
              fill
              sizes="(min-width: 48rem) 44rem, 100vw"
              className="object-cover"
              style={{ objectPosition: focus }}
            />
          </div>
        ))}
      </div>
      {photos.length > 1 && (
        <div className="absolute bottom-2 left-1/2 flex -translate-x-1/2">
          {photos.map((_, index) => (
            <button
              key={index}
              type="button"
              aria-label={`Photo ${index + 1} of ${photos.length}`}
              aria-current={index === current}
              onClick={() => show(index)}
              className="group grid h-10 w-7 cursor-pointer place-items-center"
            >
              <span className="size-2.5 rounded-full bg-paper/60 shadow-[0_0_0.3rem_rgb(64_36_45/0.6)] transition group-hover:bg-paper group-aria-[current=true]:scale-125 group-aria-[current=true]:bg-paper" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
