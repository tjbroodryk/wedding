import { and, db, eq, placeSettings } from "@wedding/db";
import { openPhotoBucket } from "./photo-bucket";
import { linkTo, requireBucket } from "./photos";

/** A guest, or the unlisted partner they're bringing. */
type Person = { guestId: string; partnerName: string };

const rowFor = ({ guestId, partnerName }: Person) =>
  and(eq(placeSettings.guestId, guestId), eq(placeSettings.partnerName, partnerName));

/** Turns file names into links. They're all null if the bucket isn't set up, so the table still loads. */
export async function guestPhotoLinker(): Promise<(file: string | null) => string | null> {
  const bucket = await openPhotoBucket().catch((error) => {
    console.error("Couldn't open the photo bucket:", error);
    return null;
  });
  return (file) => (bucket && file ? linkTo(bucket, file) : null);
}

/** A link to a guest's own photo for their reply, or null if they haven't got one. */
export async function loadGuestSnap(guestId: string): Promise<string | null> {
  const [row] = await db
    .select({ photo: placeSettings.photo })
    .from(placeSettings)
    .where(rowFor({ guestId, partnerName: "" }));
  return row?.photo ? (await guestPhotoLinker())(row.photo) : null;
}

export async function setGuestPhoto(person: Person, image: Blob): Promise<void> {
  const bucket = await requireBucket();
  const photo = `guest-${crypto.randomUUID()}.jpg`;
  await bucket.upload(photo, image, "image/jpeg");
  const [before] = await db.select().from(placeSettings).where(rowFor(person));
  await db
    .insert(placeSettings)
    .values({ ...person, photo })
    .onConflictDoUpdate({
      target: [placeSettings.guestId, placeSettings.partnerName],
      set: { photo, updatedAt: new Date() },
    });
  if (before?.photo) await discard([before.photo]);
}

export async function removeGuestPhoto(person: Person): Promise<void> {
  const [row] = await db.select().from(placeSettings).where(rowFor(person));
  if (!row?.photo) return;
  // The file goes first, so a photo that can't be deleted stays in the table.
  await (await requireBucket()).remove(row.photo);
  await db.update(placeSettings).set({ photo: null }).where(rowFor(person));
}

/** Every photo of a guest and anyone they've brought. */
export async function guestPhotoFiles(guestId: string): Promise<string[]> {
  const rows = await db
    .select({ photo: placeSettings.photo })
    .from(placeSettings)
    .where(eq(placeSettings.guestId, guestId));
  return rows.flatMap(({ photo }) => photo ?? []);
}

/** Deletes files nothing uses any more. Leftovers do no harm, so a failure is only logged. */
export async function discard(files: readonly string[]): Promise<void> {
  if (files.length === 0) return;
  try {
    const bucket = await requireBucket();
    await Promise.all(files.map((file) => bucket.remove(file)));
  } catch (error) {
    console.error("Couldn't delete old guest photos:", files, error);
  }
}
