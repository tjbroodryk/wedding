"use client";

import { useRef } from "react";
import { LightsDivider } from "./fairy-lights";
import { useGSAP } from "./gsap";
import { TORN_EDGE } from "./torn-edge";

type Props = { panels: readonly { id: string; content: React.ReactNode }[] };

/** In svh. Every panel is at least as tall as the card. */
const CARD_HEIGHT = 90;
const GAP = 20;

/**
 * One card that stays put while its panels scroll through it. The page does the scrolling, not the
 * card, so nobody gets stuck in a scroll box and links to a section work as usual.
 */
export function InfoCard({ panels }: Props) {
  const page = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const [pageElement, cardElement, trackElement] = [page.current!, card.current!, track.current!];
    const hidden = () => trackElement.offsetHeight - cardElement.offsetHeight;

    function follow() {
      const scrolled = Math.min(hidden(), Math.max(0, -pageElement.getBoundingClientRect().top));
      trackElement.style.transform = `translateY(${-scrolled}px)`;
      for (const photo of trackElement.querySelectorAll<HTMLElement>("[data-keep-in-view]")) {
        const panel = photo.closest<HTMLElement>("[data-target]")!;
        const room = photo.parentElement!.offsetHeight - photo.offsetHeight;
        const slide = Math.max(0, Math.min(room, scrolled - panel.offsetTop));
        photo.style.transform = slide > 0 ? `translateY(${slide}px)` : "";
      }
    }
    function measure() {
      pageElement.style.height = `calc(100svh + ${hidden()}px)`;
      for (const panel of trackElement.children as Iterable<HTMLElement>) {
        const target = document.getElementById(panel.dataset.target!);
        if (target) target.style.top = `${panel.offsetTop}px`;
      }
      follow();
    }

    const observer = new ResizeObserver(measure);
    observer.observe(trackElement);
    observer.observe(cardElement);
    window.addEventListener("scroll", follow, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", follow);
    };
  });

  return (
    <div
      ref={page}
      className="relative"
      // Right unless a panel is taller than the card, which is measured once the page loads.
      style={{ height: `${100 + (panels.length - 1) * (CARD_HEIGHT + GAP)}svh` }}
    >
      {panels.map(({ id }, index) => (
        <div
          key={id}
          id={id}
          className="absolute"
          style={{ top: `${index * (CARD_HEIGHT + GAP)}svh` }}
        />
      ))}
      <div className="sticky top-0 h-svh px-5 pt-[4svh]">
        <div
          ref={card}
          // Sits a little left of centre where the whole signpost shows beside it.
          className="relative mx-auto w-full max-w-6xl min-[87rem]:right-[min(7rem,(100vw-72rem)/4)]"
          style={{ height: `${CARD_HEIGHT}svh` }}
        >
          <div
            aria-hidden
            className="absolute inset-1.5 shadow-[0_0.3rem_1.5rem_rgb(64_36_45/0.28)]"
          />
          <div
            className="paper-wash absolute inset-0 overflow-clip bg-paper"
            style={{ clipPath: TORN_EDGE }}
          >
            <div
              ref={track}
              className="relative grid will-change-transform"
              style={
                { gap: `${GAP}svh`, "--card-height": `${CARD_HEIGHT}svh` } as React.CSSProperties
              }
            >
              {panels.map(({ id, content }, index) => (
                <div
                  key={id}
                  data-target={id}
                  className="relative grid grid-cols-1"
                  style={{ minHeight: `${CARD_HEIGHT}svh` }}
                >
                  {index > 0 && (
                    <div className="absolute inset-x-0" style={{ top: `${-GAP / 2}svh` }}>
                      {index === 1 ? (
                        <LightsDivider className="-translate-y-1/2" />
                      ) : (
                        <div className="mx-auto h-px w-2/5 bg-gold" />
                      )}
                    </div>
                  )}
                  {content}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
