import { asc, db, eq, photos, photoSection, sql } from "@wedding/db";
import sharp from "sharp";
import tulbagh from "@/assets/tulbagh.webp";
import type { EditablePhoto, Photo, PhotoSection } from "@/photos";
import { openPhotoBucket, type PhotoBucket } from "./photo-bucket";

const WEEK_IN_SECONDS = 60 * 60 * 24 * 7;
const PAINTING: Photo = {
  image: tulbagh,
  alt: "",
  focus: "50% 50%",
  blur: tulbagh.blurDataURL ?? null,
};

/** Every section's photos in order, with the painting for any section without one. */
export async function loadPhotos(): Promise<Record<PhotoSection, Photo[]>> {
  const editable = await loadEditablePhotos().catch((error) => {
    // The page matters more than its photos, so carry on without them.
    console.error("Couldn't load the photos:", error);
    return null;
  });
  return bySection((section) => {
    const found = editable?.[section] ?? [];
    if (found.length === 0) return [PAINTING];
    return found.map(({ url, alt, focusX, focusY, blur }) => ({
      image: url,
      alt,
      blur,
      focus: `${focusX}% ${focusY}%`,
    }));
  });
}

export async function loadEditablePhotos(): Promise<Record<PhotoSection, EditablePhoto[]>> {
  const bucket = await openPhotoBucket();
  const rows = bucket
    ? await db.select().from(photos).orderBy(asc(photos.position), asc(photos.createdAt))
    : [];
  return bySection((section) =>
    rows
      .filter((row) => row.section === section)
      .map(({ id, file, alt, focusX, focusY, blur }) => ({
        id,
        alt,
        blur,
        focusX,
        focusY,
        url: linkTo(bucket!, file),
      })),
  );
}

export async function addPhoto(section: PhotoSection, image: Blob): Promise<void> {
  const file = `${section}-${crypto.randomUUID()}.jpg`;
  const bucket = await requireBucket();
  const blur = await makeBlur(image);
  await bucket.upload(file, image, "image/jpeg");
  const next = sql`(select coalesce(max(${photos.position}), 0) + 1 from ${photos})`;
  await db.insert(photos).values({ section, file, blur, position: next });
}

export async function updatePhoto(
  id: string,
  changes: Partial<Pick<EditablePhoto, "alt" | "focusX" | "focusY">>,
): Promise<void> {
  await db.update(photos).set(changes).where(eq(photos.id, id));
}

/** Puts photos in the order given. */
export async function orderPhotos(ids: readonly string[]): Promise<void> {
  await db.transaction(async (tx) => {
    for (const [position, id] of ids.entries()) {
      await tx.update(photos).set({ position }).where(eq(photos.id, id));
    }
  });
}

export async function removePhoto(id: string): Promise<void> {
  const [photo] = await db.select().from(photos).where(eq(photos.id, id));
  if (!photo) return;
  // The file goes first, so a photo that can't be deleted stays in the list.
  await (await requireBucket()).remove(photo.file);
  await db.delete(photos).where(eq(photos.id, id));
}

export async function requireBucket(): Promise<PhotoBucket> {
  const bucket = await openPhotoBucket();
  if (!bucket) throw new Error("GCS_BUCKET and GCS_KEY are not set");
  return bucket;
}

function bySection<T>(get: (section: PhotoSection) => T): Record<PhotoSection, T> {
  return Object.fromEntries(
    photoSection.enumValues.map((section) => [section, get(section)]),
  ) as Record<PhotoSection, T>;
}

/**
 * The link stays the same for half a week, even across restarts, so browsers, the image resizer and
 * any CDN can keep what they have. It works for a week, which leaves days for a page left open.
 */
export function linkTo(bucket: PhotoBucket, file: string): string {
  const halfWeek = (WEEK_IN_SECONDS * 1000) / 2;
  const from = new Date(Math.floor(Date.now() / halfWeek) * halfWeek);
  return bucket.link(file, from, WEEK_IN_SECONDS);
}

async function makeBlur(image: Blob): Promise<string> {
  const tiny = await sharp(await image.arrayBuffer())
    .resize(20, 20, { fit: "inside" })
    .jpeg({ quality: 60 })
    .toBuffer();
  return `data:image/jpeg;base64,${tiny.toString("base64")}`;
}
