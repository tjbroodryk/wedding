"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import type { Photo } from "@/photos";

type Props = { label: string; photos: readonly Photo[] };

/** Fills its parent with a photo, or with several to swipe through. */
export function PhotoCarousel({ label, photos }: Props) {
  const track = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);
  const [firstLoaded, setFirstLoaded] = useState(false);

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
        {photos.map((photo, index) => (
          <div key={index} className="relative h-full w-full shrink-0 snap-center snap-always">
            {/* Every section's first photo loads ahead of time, then the rest of its photos. */}
            <LoadingPhoto
              photo={photo}
              eager={index === 0 || firstLoaded}
              onLoad={index === 0 ? () => setFirstLoaded(true) : undefined}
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

type LoadingPhotoProps = { photo: Photo; eager: boolean; onLoad?: () => void };

/** A blurred copy that comes with the page, until the photo itself fades in over it. */
function LoadingPhoto({ photo: { image, alt, focus, blur }, eager, onLoad }: LoadingPhotoProps) {
  const [loaded, setLoaded] = useState(false);
  return (
    <div className="absolute inset-0 overflow-clip bg-sage">
      {blur && (
        // Already in the page and tiny, so there's nothing for next/image to do.
        <img
          src={blur}
          alt=""
          className="absolute inset-0 size-full scale-110 object-cover blur-lg"
          style={{ objectPosition: focus }}
        />
      )}
      <Image
        src={image}
        alt={alt}
        fill
        sizes="(min-width: 48rem) 44rem, 100vw"
        loading={eager ? "eager" : "lazy"}
        // Behind the envelope in the queue, since that's what guests see first.
        fetchPriority="low"
        onLoad={() => {
          setLoaded(true);
          onLoad?.();
        }}
        className={`object-cover transition-opacity duration-500 motion-reduce:transition-none ${loaded ? "" : "opacity-0"}`}
        style={{ objectPosition: focus }}
      />
    </div>
  );
}
