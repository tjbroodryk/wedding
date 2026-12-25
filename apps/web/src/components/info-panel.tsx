import Image, { type StaticImageData } from "next/image";
import eucalyptus from "@/assets/eucalyptus.webp";
import eucalyptusGrowing from "@/assets/eucalyptus-growing.webp";
import flowers from "@/assets/flowers.webp";
import oakFrame from "@/assets/oak-frame.webp";
import type { Photo } from "@/photos";
import { Jasmine } from "./jasmine";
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
  /** Jasmine climbs the frame, instead of the plant in its corner. */
  jasmine?: boolean;
  /** A painting to stand at the bottom, under the words. */
  painting?: StaticImageData;
  children: React.ReactNode;
};

/** One topic in the info card, with photos beside the words, or above them on a phone. */
export function InfoPanel({
  title,
  photos,
  photoSide,
  fixedHeight = false,
  corner,
  jasmine = false,
  painting,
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
            className="relative size-full rounded-[0.12rem] border-[0.45rem] shadow-[0_0.3rem_1.4rem_rgb(64_36_45/0.22)] md:rounded-[0.25rem] md:border-[0.9rem]"
            style={{ borderImage: `url(${oakFrame.src}) 60 stretch` }}
          >
            <PhotoCarousel label={title} photos={photos} />
            {/* The frame's shadow on the photo. */}
            <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0.1rem_0.6rem_rgb(64_36_45/0.25)]" />
            {/* Moved by a share of their own size, so the stems lie along the frame. */}
            <Image
              src={eucalyptus}
              alt=""
              loading="eager"
              fetchPriority="low"
              className="pointer-events-none absolute -left-[0.225rem] -top-[0.225rem] w-[36%] -translate-x-[12.5%] -translate-y-[11%] md:-left-[0.45rem] md:-top-[0.45rem]"
            />
            {/* Rooted on the corner of the wood, growing out across the photo. The base fades away. */}
            {jasmine ? (
              <Jasmine />
            ) : (
              <Image
                src={eucalyptusGrowing}
                alt=""
                loading="eager"
                fetchPriority="low"
                className="pointer-events-none absolute -bottom-[3%] -right-[16.5%] w-[33%] origin-[52%_100%] -rotate-36 -scale-x-100 mask-b-from-90% mask-b-to-100%"
              />
            )}
          </div>
        </div>
      </div>
      <div
        className={`relative flex min-h-0 flex-col px-9 py-10 text-center font-display text-xl font-medium lg:px-14 lg:text-2xl ${corner ? "pb-36 md:pb-40" : painting ? "" : "pb-24 md:pb-10"} ${fixedHeight ? "" : "justify-center"}`}
      >
        {/* On a phone the frame is right above, so these grow up from the bottom instead. */}
        <Image
          src={flowers}
          alt=""
          className={`pointer-events-none absolute bottom-1.5 right-1.5 w-[20%] rotate-90 md:bottom-auto md:right-2 md:top-2 md:rotate-0 ${fixedHeight || painting ? "md:w-[19%]" : "md:w-[30%]"} ${onLeft ? "" : "md:left-2 md:right-auto md:-scale-x-100"}`}
        />
        <div className={`relative flex min-h-0 flex-col ${painting ? "my-auto" : ""}`}>
          <SectionHeading>{title}</SectionHeading>
          {children}
        </div>
        {painting && (
          <Image
            src={painting}
            alt=""
            className="pointer-events-none -mb-6 mt-8 w-[min(18rem,40svh)] shrink-0 self-center md:-mb-8 md:mt-5 md:w-[min(20rem,30svh)]"
          />
        )}
        {corner && <div className="absolute bottom-5 left-5 lg:bottom-6 lg:left-7">{corner}</div>}
      </div>
    </section>
  );
}
