"use server";

import { db, eq, guests, weddingDetails } from "@wedding/db";
import { normalizePhone } from "@wedding/sms";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { z } from "zod";
import { auth } from "@/server/auth";
import { createBroadcast, deliverBroadcast, requeueFailed } from "@/server/broadcasts";
import { discard, guestPhotoFiles, removeGuestPhoto, setGuestPhoto } from "@/server/guest-photos";
import { guestEditsInput, rowIdInput, saveGuestEdits } from "@/server/guest-table";
import { explainPhotoError, readPhoto, UNUSABLE_PHOTO } from "@/server/photo-upload";
import { requireAdmin } from "@/server/require-admin";

export type FormState = { error: string | null };

const guestInput = z.object({
  name: z.string().trim().min(1, "Enter a name").max(200),
  phone: z.string().transform((value, ctx) => {
    const phone = normalizePhone(value);
    if (!phone) {
      ctx.addIssue({ code: "custom", message: "That phone number doesn't look right" });
      return z.NEVER;
    }
    return phone;
  }),
});

export async function addGuest(_previous: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const input = guestInput.safeParse({ name: form.get("name"), phone: form.get("phone") });
  if (!input.success) return { error: firstIssue(input.error) };

  const added = await db
    .insert(guests)
    .values(input.data)
    .onConflictDoNothing({ target: guests.phone })
    .returning({ id: guests.id });
  if (added.length === 0) return { error: "Another guest already has that number" };

  revalidatePath("/admin", "layout");
  return { error: null };
}

export async function removeGuest(id: string): Promise<void> {
  await requireAdmin();
  const guestId = z.uuid().parse(id);
  const files = await guestPhotoFiles(guestId);
  await db.delete(guests).where(eq(guests.id, guestId));
  await discard(files);
  revalidatePath("/admin", "layout");
}

export async function uploadGuestPhoto(rowId: string, form: FormData): Promise<FormState> {
  await requireAdmin();
  const person = rowIdInput.parse(rowId);
  const photo = await readPhoto(form);
  if (!photo) return { error: UNUSABLE_PHOTO };
  return changeGuestPhoto(() => setGuestPhoto(person, photo));
}

export async function deleteGuestPhoto(rowId: string): Promise<FormState> {
  await requireAdmin();
  const person = rowIdInput.parse(rowId);
  return changeGuestPhoto(() => removeGuestPhoto(person));
}

async function changeGuestPhoto(work: () => Promise<void>): Promise<FormState> {
  try {
    await work();
  } catch (error) {
    return { error: explainPhotoError(error) };
  }
  revalidatePath("/admin/guests");
  return { error: null };
}

export async function saveGuests(edits: unknown): Promise<FormState> {
  await requireAdmin();
  const input = guestEditsInput.safeParse(edits);
  if (!input.success) return { error: firstIssue(input.error) };
  const error = await saveGuestEdits(input.data);
  if (!error) revalidatePath("/admin", "layout");
  return { error };
}

const optionalText = z
  .string()
  .trim()
  .max(10_000)
  .transform((value) => value || null);

const what3words = optionalText.transform((value, ctx) => {
  if (!value) return null;
  const words = value.replace(/^\/+/, "").toLowerCase();
  if (!/^\p{L}+\.\p{L}+\.\p{L}+$/u.test(words)) {
    ctx.addIssue({ code: "custom", message: "what3words should look like filled.count.soap" });
    return z.NEVER;
  }
  return words;
});

const detailsInput = z.object({
  weddingDate: z.union([z.iso.date(), z.literal("").transform(() => null)]),
  venueName: optionalText,
  venueAddress: optionalText,
  venueEmail: optionalText.pipe(z.email("That email doesn't look right").nullable()),
  venuePhone: optionalText,
  venueWhat3words: what3words,
  venueMapUrl: optionalText.pipe(
    z.url({ protocol: /^https$/, error: "The map link should start with https://" }).nullable(),
  ),
  arrivalTime: optionalText,
  timings: z
    .array(
      z.object({
        time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Every timing needs a time"),
        event: z.string().trim().min(1, "Every time needs something happening").max(200),
      }),
    )
    .max(100),
  travel: optionalText,
  stay: optionalText,
  gifts: optionalText,
  faqs: z
    .array(
      z.object({
        question: z.string().trim().min(1, "Every answer needs a question").max(300),
        answer: z.string().trim().max(10_000),
      }),
    )
    .max(100),
});

/** Saves only the fields it's given, so one section can't blank another. */
export async function saveSection(fields: unknown): Promise<FormState> {
  await requireAdmin();
  const input = detailsInput.partial().safeParse(fields);
  if (!input.success) return { error: firstIssue(input.error) };
  await db
    .insert(weddingDetails)
    .values({ id: 1, ...input.data })
    .onConflictDoUpdate({
      target: weddingDetails.id,
      set: { ...input.data, updatedAt: new Date() },
    });
  revalidatePath("/admin/sections");
  return { error: null };
}

const broadcastInput = z.object({
  id: z.uuid(),
  body: z.string().trim().min(1, "Write a message first").max(1000),
  guestIds: z.array(z.uuid()).min(1, "Pick at least one guest"),
});

export async function sendBroadcast(_previous: FormState, form: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const input = broadcastInput.safeParse({
    id: form.get("id"),
    body: form.get("body"),
    guestIds: form.getAll("guestIds"),
  });
  if (!input.success) return { error: firstIssue(input.error) };

  const recipientCount = await createBroadcast({ ...input.data, createdBy: admin.id });
  if (recipientCount === 0) return { error: "None of those guests can be texted" };

  after(() => deliverBroadcast(input.data.id));
  redirect(`/admin/messages/${input.data.id}`);
}

/** Picks up anything left in the queue. With `retryFailed`, tries rejected texts again too. */
export async function resumeBroadcast(id: string, retryFailed: boolean): Promise<void> {
  await requireAdmin();
  const broadcastId = z.uuid().parse(id);
  if (retryFailed) await requeueFailed(broadcastId);
  after(() => deliverBroadcast(broadcastId));
  revalidatePath(`/admin/messages/${broadcastId}`);
}

export async function signOut(): Promise<void> {
  await auth.api.signOut({ headers: await headers() });
  redirect("/admin/login");
}

function firstIssue(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Something in the form isn't right";
}
