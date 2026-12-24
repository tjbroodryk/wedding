import Image from "next/image";
import branch from "@/assets/branch.webp";
import type { Photo } from "@/photos";
import { PhotoCarousel } from "./photo-carousel";
import { SectionHeading } from "./section-heading";

type Props = {
  title: string;
  photos: readonly Photo[];
  /** Which side the photos go, on screens wide enough for two. */
  photoSide: "left" | "right";
  /**
   * Keeps the section the height of the card and its title at the top, for words that open, close
   * and scroll on their own.
   */
  fixedHeight?: boolean;
  /** Something small for the bottom left corner. The words keep clear of it. */
  corner?: React.ReactNode;
  children: React.ReactNode;
};

/** One topic in the info card, with photos beside the words, or above them on a phone. */
export function InfoPanel({
  title,
  photos,
  photoSide,
  fixedHeight = false,
  corner,
  children,
}: Props) {
  const onLeft = photoSide === "left";
  return (
    <section
      aria-label={title}
      className={`grid grid-cols-1 md:grid-rows-1 ${fixedHeight ? "h-(--card-height) min-h-0 grid-rows-[16svh_minmax(0,1fr)]" : "grid-rows-[38svh_1fr]"} ${onLeft ? "md:grid-cols-[3fr_2fr]" : "md:grid-cols-[2fr_3fr]"}`}
    >
      <div className={`relative ${onLeft ? "" : "md:order-last"}`}>
        {/* The info card slides this down beside words that are taller than the card. */}
        <div data-keep-in-view className="relative h-full md:h-(--card-height)">
          <PhotoCarousel label={title} photos={photos} />
        </div>
      </div>
      <div
        className={`relative flex min-h-0 flex-col px-9 py-10 text-center font-display text-xl font-medium lg:px-14 lg:text-2xl ${corner ? "pb-36 md:pb-40" : ""} ${fixedHeight ? "" : "justify-center"}`}
      >
        <Image
          src={branch}
          alt=""
          className={`pointer-events-none absolute right-0 top-0 w-[18%] md:w-[21%] ${onLeft ? "" : "md:left-0 md:right-auto md:-scale-x-100"}`}
        />
        <div className="relative flex min-h-0 flex-col">
          <SectionHeading>{title}</SectionHeading>
          {children}
        </div>
        {corner && <div className="absolute bottom-5 left-5 lg:bottom-6 lg:left-7">{corner}</div>}
      </div>
    </section>
  );
}
