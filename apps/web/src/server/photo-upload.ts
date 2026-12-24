import { z } from "zod";
import { BucketError } from "./photo-bucket";

const MAX_BYTES = 9_000_000;

export const UNUSABLE_PHOTO = "That photo couldn't be used. Try saving it as a JPEG first.";

/** The form's photo, or null if it's too big or isn't a JPEG. */
export async function readPhoto(form: FormData): Promise<File | null> {
  const photo = z.instanceof(File).parse(form.get("photo"));
  return photo.size <= MAX_BYTES && (await isJpeg(photo)) ? photo : null;
}

/** Logs what went wrong, and returns what to tell the admin. */
export function explainPhotoError(error: unknown): string {
  console.error("Couldn't change a photo:", error);
  const denied = error instanceof BucketError && error.status === 403;
  return denied
    ? "The site can only read the photo bucket. In Google Cloud, give its account the Storage Object User role on the bucket, then try again."
    : "That didn't save. Please try again.";
}

/** Checks the file itself, since its name and type can say anything. */
async function isJpeg(file: File): Promise<boolean> {
  const start = new Uint8Array(await file.slice(0, 3).arrayBuffer());
  return start[0] === 0xff && start[1] === 0xd8 && start[2] === 0xff;
}
