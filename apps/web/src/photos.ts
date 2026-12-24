import type { photos, photoSection } from "@wedding/db/schema";
import type { StaticImageData } from "next/image";

export type PhotoSection = (typeof photoSection.enumValues)[number];

/** A photo as guests see it. */
export type Photo = {
  image: StaticImageData | string;
  /** Describes the photo for anyone who can't see it. Blank for decoration. */
  alt: string;
  /** The part to keep in view when it's cropped, across then down. */
  focus: string;
  /** A tiny copy to show blurred while the photo loads. */
  blur: string | null;
};

/** A photo as the admin portal sees it. */
export type EditablePhoto = Pick<
  typeof photos.$inferSelect,
  "id" | "alt" | "focusX" | "focusY" | "blur"
> & {
  url: string;
};
