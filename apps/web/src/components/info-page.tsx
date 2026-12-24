import Image from "next/image";
import branch from "@/assets/branch.webp";
import type { Photo } from "@/photos";
import { PhotoCarousel } from "./photo-carousel";
import { SectionHeading } from "./section-heading";
import { TORN_EDGE } from "./torn-edge";

type Props = {
  id: string;
  title: string;
  photos: readonly Photo[];
  /** Fills most of the screen, leaving less of the painting showing. */
  tall?: boolean;
  children: React.ReactNode;
};

/** A screen of its own for one topic, on a wide sheet with a photo beside the words. */
export function InfoPage({ id, title, photos, tall = false, children }: Props) {
  return (
    <section
      id={id}
      className={`grid min-h-svh grid-cols-1 place-items-center px-5 pt-[4svh] ${tall ? "pb-[10svh]" : "pb-[31svh]"}`}
    >
      <div className="relative w-full max-w-6xl">
        <div
          aria-hidden
          className="absolute inset-1.5 shadow-[0_0.3rem_1.5rem_rgb(64_36_45/0.28)]"
        />
        <div
          className={`paper-wash relative grid grid-cols-1 bg-paper md:grid-cols-[3fr_2fr] ${tall ? "md:min-h-[min(56rem,84svh)]" : "md:min-h-[min(38rem,64svh)]"}`}
          style={{ clipPath: TORN_EDGE }}
        >
          <div className={`relative md:h-auto ${tall ? "h-[38svh]" : "h-[20svh]"}`}>
            <PhotoCarousel label={title} photos={photos} />
          </div>
          <div className="relative grid content-center px-9 py-8 text-center font-display text-xl font-medium md:py-10 lg:px-14 lg:text-2xl">
            <div aria-hidden className="absolute inset-3 border border-gold/60" />
            <Image
              src={branch}
              alt=""
              className="pointer-events-none absolute right-0 top-0 w-[18%] md:w-[21%]"
            />
            <Image
              src={branch}
              alt=""
              className="pointer-events-none absolute bottom-0 left-0 w-[18%] rotate-180 md:w-[21%]"
            />
            <div className="relative">
              <SectionHeading>{title}</SectionHeading>
              {children}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

const LINK = /(https?:\/\/[^\s]+[^\s.,;:!?)])/;

/** Text from the admin portal, keeping its line breaks and making web addresses clickable. */
export function WrittenText({ children }: { children: string }) {
  return (
    <p className="whitespace-pre-line wrap-anywhere">
      {/* Splitting on a captured pattern puts the matches at the odd positions. */}
      {children.split(LINK).map((part, index) =>
        index % 2 === 1 ? (
          <a
            key={index}
            href={part}
            target="_blank"
            rel="noreferrer"
            className="border-b-2 border-gold text-burgundy hover:border-burgundy"
          >
            {part.replace(/^https?:\/\/(www\.)?/, "")}
          </a>
        ) : (
          part
        ),
      )}
    </p>
  );
}
