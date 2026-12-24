"use server";

import { db, eq, guests, rsvps } from "@wedding/db";
import { normalizePhone } from "@wedding/sms";
import { z } from "zod";
import { DIETARY_NEEDS } from "@/dietary";
import { currentGuest, forgetGuest, rememberGuest } from "@/server/guest-session";
import { getGuestReply, type GuestReply, latestRsvp, listedPartner } from "@/server/replies";

export type EntryState = { error: string | null; phone: string };

/** Lets a guest in by their mobile number. Setting the cookie makes Next send the full page back. */
export async function enter(_previous: EntryState, form: FormData): Promise<EntryState> {
  const typed = String(form.get("phone") ?? "");
  const phone = normalizePhone(typed);
  if (!phone) return { error: "That mobile number doesn't look right", phone: typed };
  const [guest] = await db.select({ id: guests.id }).from(guests).where(eq(guests.phone, phone));
  if (!guest) {
    return {
      error:
        "We can't find that number on the guest list. Try the mobile number you gave us, or drop us a message.",
      phone: typed,
    };
  }
  await rememberGuest(guest.id);
  return { error: null, phone: "" };
}

export async function leave(): Promise<void> {
  await forgetGuest();
}

const optionalText = z
  .string()
  .trim()
  .max(500, "Please keep it under 500 characters")
  .transform((value) => value || null)
  .nullable();

const answer = (message: string) =>
  z.enum(["yes", "no"], message).transform((value) => value === "yes");

const needs = z.array(z.enum(DIETARY_NEEDS));

const rsvpInput = z.object({
  attending: answer("Please let us know if you can come"),
  dietaryNeeds: needs,
  dietary: optionalText,
  partnerName: optionalText,
  partnerDietaryNeeds: needs,
  partnerDietary: optionalText,
});

export type RsvpState = { error: string } | { error: null; reply: GuestReply | null };

export async function sendRsvp(_previous: RsvpState, form: FormData): Promise<RsvpState> {
  const guest = await currentGuest();
  if (!guest) return { error: "Please reload the page and enter your number again" };

  const input = rsvpInput.safeParse({
    attending: form.get("attending") ?? undefined,
    dietaryNeeds: form.getAll("dietaryNeeds"),
    dietary: form.get("dietary"),
    partnerName: form.get("partnerName"),
    partnerDietaryNeeds: form.getAll("partnerDietaryNeeds"),
    partnerDietary: form.get("partnerDietary"),
  });
  if (!input.success) return { error: firstIssue(input.error) };
  const { attending } = input.data;

  const partner = await listedPartner(guest);
  const before = await latestRsvp(guest.id);
  let partnerName: string | null = null;
  if (guest.isPrimary && !partner && attending) {
    const bringing = answer("Please let us know if you're bringing a +1").safeParse(
      form.get("partnerAttending") ?? undefined,
    );
    if (!bringing.success) return { error: firstIssue(bringing.error) };
    if (bringing.data && !input.data.partnerName) return { error: "Please tell us your +1's name" };
    partnerName = bringing.data ? input.data.partnerName : null;
  }

  // The form never shows earlier dietary needs, only "same as before" until they choose to change it.
  const own = form.has("dietaryKeep") ? before : input.data;
  const samePartner = before?.partnerName === partnerName;
  let partnerPhone: string | null = null;
  if (partnerName) {
    partnerPhone =
      form.has("partnerPhoneKeep") && samePartner
        ? (before?.partnerPhone ?? null)
        : normalizePhone(String(form.get("partnerPhone") ?? ""));
    if (!partnerPhone) return { error: `${partnerName}'s mobile number doesn't look right` };
    if (partnerPhone === guest.phone) {
      return { error: `That's your own number. We need ${partnerName}'s` };
    }
  }
  const keepsPartners = form.has("partnerDietaryKeep");
  const partners = keepsPartners ? (samePartner ? before : null) : input.data;
  const replies: (typeof rsvps.$inferInsert)[] = [
    {
      guestId: guest.id,
      sentBy: guest.id,
      attending,
      dietaryNeeds: attending ? own?.dietaryNeeds : [],
      dietary: attending ? own?.dietary : null,
      partnerName,
      partnerPhone,
      partnerDietaryNeeds: partnerName ? partners?.partnerDietaryNeeds : [],
      partnerDietary: partnerName && partners?.partnerDietary,
    },
  ];

  if (partner) {
    const partnerAnswer = answer(`Please let us know if ${partner.name} can come`).safeParse(
      form.get("partnerAttending") ?? undefined,
    );
    if (!partnerAnswer.success) return { error: firstIssue(partnerAnswer.error) };
    const theirs = keepsPartners
      ? await latestRsvp(partner.id)
      : { dietaryNeeds: input.data.partnerDietaryNeeds, dietary: input.data.partnerDietary };
    replies.push({
      guestId: partner.id,
      sentBy: guest.id,
      attending: partnerAnswer.data,
      dietaryNeeds: partnerAnswer.data ? theirs?.dietaryNeeds : [],
      dietary: partnerAnswer.data ? theirs?.dietary : null,
    });
  }

  await db.insert(rsvps).values(replies);
  return { error: null, reply: await getGuestReply(guest) };
}

function firstIssue(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Please check the form";
}
