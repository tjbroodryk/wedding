"use server";

import { photoSection } from "@wedding/db";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { BucketError } from "@/server/photo-bucket";
import { addPhoto, orderPhotos, removePhoto, updatePhoto } from "@/server/photos";
import { requireAdmin } from "@/server/require-admin";
import type { FormState } from "../actions";

const MAX_BYTES = 9_000_000;

export async function uploadPhoto(form: FormData): Promise<FormState> {
  await requireAdmin();
  const section = z.enum(photoSection.enumValues).parse(form.get("section"));
  const photo = z.instanceof(File).parse(form.get("photo"));
  if (photo.size > MAX_BYTES || !(await isJpeg(photo))) {
    return { error: "That photo couldn't be used. Try saving it as a JPEG first." };
  }
  return change(() => addPhoto(section, photo));
}

const percent = z.number().int().min(0).max(100);
const changesInput = z.object({
  alt: z.string().trim().max(300).optional(),
  focusX: percent.optional(),
  focusY: percent.optional(),
});

export async function editPhoto(
  id: string,
  changes: z.input<typeof changesInput>,
): Promise<FormState> {
  await requireAdmin();
  const input = changesInput.parse(changes);
  return change(() => updatePhoto(z.uuid().parse(id), input));
}

export async function reorderPhotos(ids: string[]): Promise<FormState> {
  await requireAdmin();
  return change(() => orderPhotos(z.array(z.uuid()).max(200).parse(ids)));
}

export async function deletePhoto(id: string): Promise<FormState> {
  await requireAdmin();
  return change(() => removePhoto(z.uuid().parse(id)));
}

async function change(work: () => Promise<void>): Promise<FormState> {
  try {
    await work();
  } catch (error) {
    console.error("Couldn't change a photo:", error);
    const denied = error instanceof BucketError && error.status === 403;
    return {
      error: denied
        ? "The site can only read the photo bucket. In Google Cloud, give its account the Storage Object User role on the bucket, then try again."
        : "That didn't save. Please try again.",
    };
  }
  revalidatePath("/admin/sections");
  return { error: null };
}

/** Checks the file itself, since its name and type can say anything. */
async function isJpeg(file: File): Promise<boolean> {
  const start = new Uint8Array(await file.slice(0, 3).arrayBuffer());
  return start[0] === 0xff && start[1] === 0xd8 && start[2] === 0xff;
}
