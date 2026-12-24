"use server";

import { photoSection } from "@wedding/db";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { explainPhotoError, readPhoto, UNUSABLE_PHOTO } from "@/server/photo-upload";
import { addPhoto, orderPhotos, removePhoto, updatePhoto } from "@/server/photos";
import { requireAdmin } from "@/server/require-admin";
import type { FormState } from "../actions";

export async function uploadPhoto(form: FormData): Promise<FormState> {
  await requireAdmin();
  const section = z.enum(photoSection.enumValues).parse(form.get("section"));
  const photo = await readPhoto(form);
  if (!photo) return { error: UNUSABLE_PHOTO };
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
    return { error: explainPhotoError(error) };
  }
  revalidatePath("/admin/sections");
  return { error: null };
}
