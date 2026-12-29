"use client";

import Image from "next/image";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { Photo } from "@/photos";
import { MOTION_OK } from "./gsap";

type Props = { label: string; photos: readonly Photo[] };

/** How long each photo stays up before the next one, in milliseconds. */
const PHOTO_TIME = 10_000;

/** Fills its parent with a photo, or with several to swipe through. */
export function PhotoCarousel({ label, photos }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);
  const [firstLoaded, setFirstLoaded] = useState(false);
  /** The photo it's on, or on its way to, so quick clicks on an arrow all count. */
  const heading = useRef(0);
  const settling = useRef<ReturnType<typeof setTimeout>>(undefined);

  function show(index: number) {
    const element = track.current;
    if (!element || index < 0 || index >= photos.length) return;
    heading.current = index;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    element.scrollTo({
      left: index * element.clientWidth,
      behavior: calm ? "instant" : "smooth",
    });
  }

  const [inView, setInView] = useState(false);
  const touching = useRef(false);
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => setInView(Boolean(entry?.isIntersecting)),
      { threshold: 0.5 },
    );
    observer.observe(root.current!);
    return () => observer.disconnect();
  }, []);

  const showNext = useEffectEvent(() => {
    // Somebody is looking closely at this one, or about to change it themselves.
    const held =
      touching.current ||
      root.current?.matches(":has(:focus-visible)") ||
      (matchMedia("(hover: hover)").matches && root.current?.matches(":hover"));
    if (!held && matchMedia(MOTION_OK).matches) show((current + 1) % photos.length);
  });
  // Starts again whenever the photo changes, so one picked by hand gets its full time too.
  useEffect(() => {
    if (!inView || photos.length < 2) return;
    const timer = setInterval(showNext, PHOTO_TIME);
    return () => clearInterval(timer);
  }, [inView, current, photos.length]);

  return (
    <div
      ref={root}
      role="group"
      aria-label={`${label} photos`}
      onTouchStart={() => (touching.current = true)}
      onTouchEnd={() => (touching.current = false)}
      onTouchCancel={() => (touching.current = false)}
      className="absolute inset-0"
    >
      <div
        ref={track}
        onScroll={({ currentTarget: { scrollLeft, clientWidth } }) => {
          const nearest = Math.round(scrollLeft / clientWidth);
          setCurrent(nearest);
          // Once it comes to rest, maybe after a swipe. Safari has only just got a scrollend event.
          clearTimeout(settling.current);
          settling.current = setTimeout(() => {
            heading.current = nearest;
          }, 150);
        }}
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
        // Not at the sides of the photo, where the jasmine would cover them.
        <div className="absolute bottom-2 left-1/2 flex max-w-full -translate-x-1/2 rounded-full bg-ink/35">
          <Arrow
            label="Previous photo"
            atEnd={current === 0}
            onClick={() => show(heading.current - 1)}
          />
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
          <Arrow
            label="Next photo"
            className="-scale-x-100"
            atEnd={current === photos.length - 1}
            onClick={() => show(heading.current + 1)}
          />
        </div>
      )}
    </div>
  );
}

type ArrowProps = { label: string; className?: string; atEnd: boolean; onClick: () => void };

/** Points left. Fades at the end rather than being disabled, which would lose the keyboard's place. */
function Arrow({ label, className = "", atEnd, onClick }: ArrowProps) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-disabled={atEnd}
      onClick={onClick}
      className={`grid h-10 w-11 shrink-0 cursor-pointer place-items-center text-paper/90 transition hover:text-paper aria-disabled:cursor-default aria-disabled:opacity-30 ${className}`}
    >
      <svg
        aria-hidden
        viewBox="0 0 24 24"
        className="size-6"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M15 4.500Q11 9 8 12Q11 15 15 19.500" />
      </svg>
    </button>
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
