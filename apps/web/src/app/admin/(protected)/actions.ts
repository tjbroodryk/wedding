"use server";

import { and, db, eq, guests, isNull, ne, weddingDetails } from "@wedding/db";
import { normalizePhone } from "@wedding/sms";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { z } from "zod";
import { auth } from "@/server/auth";
import { createBroadcast, deliverBroadcast, requeueFailed } from "@/server/broadcasts";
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
  await db.delete(guests).where(eq(guests.id, z.uuid().parse(id)));
  revalidatePath("/admin", "layout");
}

const repliesForInput = z.union([z.literal("self"), z.literal("unlisted"), z.uuid()]);

/** Sets who a guest can RSVP for: only themselves, an unlisted partner, or another guest. */
export async function setRepliesFor(guestId: string, form: FormData): Promise<void> {
  await requireAdmin();
  const id = z.uuid().parse(guestId);
  const repliesFor = repliesForInput.parse(form.get("repliesFor"));
  await db.transaction(async (tx) => {
    await tx.update(guests).set({ partnerOf: null }).where(eq(guests.partnerOf, id));
    await tx
      .update(guests)
      .set({ isPrimary: repliesFor !== "self" })
      .where(and(eq(guests.id, id), isNull(guests.partnerOf)));
    if (repliesFor === "self" || repliesFor === "unlisted") return;
    // Skips anyone who is already a primary guest or somebody else's partner.
    await tx
      .update(guests)
      .set({ partnerOf: id })
      .where(
        and(
          eq(guests.id, repliesFor),
          ne(guests.id, id),
          eq(guests.isPrimary, false),
          isNull(guests.partnerOf),
        ),
      );
  });
  revalidatePath("/admin", "layout");
}

const optionalText = z
  .string()
  .trim()
  .max(2000)
  .transform((value) => value || null);

const detailsInput = z.object({
  weddingDate: z.union([z.iso.date(), z.literal("").transform(() => null)]),
  venueName: optionalText,
  venueAddress: optionalText,
  schedule: optionalText,
  travel: optionalText,
  stay: optionalText,
  dressCode: optionalText,
  gifts: optionalText,
  questions: optionalText,
});

export async function saveDetails(form: FormData): Promise<void> {
  await requireAdmin();
  const details = detailsInput.parse(Object.fromEntries(form));
  await db
    .insert(weddingDetails)
    .values({ id: 1, ...details })
    .onConflictDoUpdate({ target: weddingDetails.id, set: details });
  revalidatePath("/admin/details");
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
