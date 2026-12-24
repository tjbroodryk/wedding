import { asc, db, eq, photos, photoSection, sql } from "@wedding/db";
import tulbagh from "@/assets/tulbagh.webp";
import type { EditablePhoto, Photo, PhotoSection } from "@/photos";
import { openPhotoBucket, type PhotoBucket } from "./photo-bucket";

const DAY_IN_SECONDS = 60 * 60 * 24;
const PAINTING: Photo = { image: tulbagh, alt: "", focus: "50% 50%" };

/** Links by file. Reusing them lets browsers and the image resizer keep what they have. */
const signed = new Map<string, { url: string; expires: number }>();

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
    return found.map(({ url, alt, focusX, focusY }) => ({
      image: url,
      alt,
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
      .map(({ id, file, alt, focusX, focusY }) => ({
        id,
        alt,
        focusX,
        focusY,
        url: linkTo(bucket!, file),
      })),
  );
}

export async function addPhoto(section: PhotoSection, image: Blob): Promise<void> {
  const file = `${section}-${crypto.randomUUID()}.jpg`;
  const bucket = await requireBucket();
  await bucket.upload(file, image, "image/jpeg");
  const next = sql`(select coalesce(max(${photos.position}), 0) + 1 from ${photos})`;
  await db.insert(photos).values({ section, file, position: next });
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

async function requireBucket(): Promise<PhotoBucket> {
  const bucket = await openPhotoBucket();
  if (!bucket) throw new Error("GCS_BUCKET and GCS_KEY are not set");
  return bucket;
}

function bySection<T>(get: (section: PhotoSection) => T): Record<PhotoSection, T> {
  return Object.fromEntries(
    photoSection.enumValues.map((section) => [section, get(section)]),
  ) as Record<PhotoSection, T>;
}

function linkTo(bucket: PhotoBucket, file: string): string {
  const known = signed.get(file);
  if (known && known.expires > Date.now()) return known.url;
  const url = bucket.link(file, DAY_IN_SECONDS);
  // Replaced halfway through, so a page left open still has hours to load its photos.
  signed.set(file, { url, expires: Date.now() + (DAY_IN_SECONDS * 1000) / 2 });
  return url;
}
