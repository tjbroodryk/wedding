"use server";

import { db, eq, guests, rsvps } from "@wedding/db";
import { normalizePhone } from "@wedding/sms";
import { z } from "zod";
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

const rsvpInput = z.object({
  attending: answer("Please let us know if you can come"),
  dietary: optionalText,
  partnerName: optionalText,
  partnerDietary: optionalText,
});

export type RsvpState = { error: string } | { error: null; reply: GuestReply | null };

export async function sendRsvp(_previous: RsvpState, form: FormData): Promise<RsvpState> {
  const guest = await currentGuest();
  if (!guest) return { error: "Please reload the page and enter your number again" };

  const input = rsvpInput.safeParse({
    attending: form.get("attending") ?? undefined,
    dietary: form.get("dietary"),
    partnerName: form.get("partnerName"),
    partnerDietary: form.get("partnerDietary"),
  });
  if (!input.success) return { error: firstIssue(input.error) };
  const { attending, dietary, partnerDietary } = input.data;

  const partner = await listedPartner(guest);
  const before = await latestRsvp(guest.id);
  const partnerName = guest.isPrimary && !partner && attending ? input.data.partnerName : null;

  // The form never shows earlier dietary notes, so a blank box means "same as before".
  const replies: (typeof rsvps.$inferInsert)[] = [
    {
      guestId: guest.id,
      sentBy: guest.id,
      attending,
      dietary: attending ? (dietary ?? before?.dietary) : null,
      partnerName,
      partnerDietary:
        partnerName &&
        (partnerDietary ?? (before?.partnerName === partnerName ? before.partnerDietary : null)),
    },
  ];

  if (partner) {
    const partnerAnswer = answer(`Please let us know if ${partner.name} can come`).safeParse(
      form.get("partnerAttending") ?? undefined,
    );
    if (!partnerAnswer.success) return { error: firstIssue(partnerAnswer.error) };
    const partnerBefore = await latestRsvp(partner.id);
    replies.push({
      guestId: partner.id,
      sentBy: guest.id,
      attending: partnerAnswer.data,
      dietary: partnerAnswer.data ? (partnerDietary ?? partnerBefore?.dietary) : null,
    });
  }

  await db.insert(rsvps).values(replies);
  return { error: null, reply: await getGuestReply(guest) };
}

function firstIssue(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Please check the form";
}
