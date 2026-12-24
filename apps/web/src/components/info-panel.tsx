import Image from "next/image";
import branch from "@/assets/branch.webp";
import oakFrame from "@/assets/oak-frame.webp";
import type { Photo } from "@/photos";
import { PhotoCarousel } from "./photo-carousel";
import { SectionHeading } from "./section-heading";

type Props = {
  title: string;
  photos: readonly Photo[];
  /** Which side the photos go, on screens wide enough for two. */
  photoSide: "left" | "right";
  /**
   * For words that open and close. Keeps the title at the top and, beside the photos, the section
   * the height of the card, so the words scroll on their own. On a phone the section grows.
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
      className={`grid grid-cols-1 grid-rows-[38svh_1fr] md:grid-rows-1 ${fixedHeight ? "md:h-(--card-height)" : ""} ${onLeft ? "md:grid-cols-[3fr_2fr]" : "md:grid-cols-[2fr_3fr]"}`}
    >
      <div className={`relative ${onLeft ? "" : "md:order-last"}`}>
        {/* The info card slides this down beside words that are taller than the card. */}
        <div data-keep-in-view className="h-full p-3 pb-0 md:h-(--card-height) md:p-7">
          {/* The corners stay as they are, and the sides stretch to fit. */}
          <div
            className="relative size-full border-[0.6rem] bg-paper shadow-[0_0.4rem_1.2rem_rgb(64_36_45/0.35)] md:border-[1.35rem]"
            style={{ borderImage: `url(${oakFrame.src}) 60 stretch` }}
          >
            <div className="absolute inset-1 md:inset-3">
              <PhotoCarousel label={title} photos={photos} />
            </div>
            {/* The frame's shadow on the mount and photo. */}
            <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0.2rem_0.6rem_rgb(64_36_45/0.4)]" />
          </div>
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
