"use server";

import { db, guests, inArray, rsvps } from "@wedding/db";
import { normalizePhone, possiblePhones } from "@wedding/sms";
import { z } from "zod";
import { DIETARY_NEEDS } from "@/dietary";
import { currentGuest, displayName, forgetGuest, rememberGuest } from "@/server/guest-session";
import { getGuestReply, type GuestReply, latestRsvp, linkedGuests } from "@/server/replies";

export type EntryState = { error: string | null; phone: string };

/** Lets a guest in by their mobile number. Setting the cookie makes Next send the full page back. */
export async function enter(_previous: EntryState, form: FormData): Promise<EntryState> {
  const typed = String(form.get("phone") ?? "");
  const phones = possiblePhones(typed);
  if (phones.length === 0) {
    return { error: "That mobile number doesn't look right", phone: typed };
  }
  const matches = await db
    .select({ id: guests.id, phone: guests.phone })
    .from(guests)
    .where(inArray(guests.phone, phones));
  const likeliest = normalizePhone(typed);
  const guest =
    matches.find((match) => match.phone === likeliest) ??
    (matches.length === 1 ? matches[0] : undefined);
  if (!guest && matches.length > 1) {
    return { error: "Please add your country code, such as +61 for Australia", phone: typed };
  }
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

const dietaryInput = z.object({ dietaryNeeds: needs, dietary: optionalText });

const rsvpInput = dietaryInput.extend({
  attending: answer("Please let us know if you can come"),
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

  const before = await latestRsvp(guest.id);
  let partnerName: string | null = null;
  if (guest.canBringPlusOne && attending) {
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
        : // Their +1 is probably from the same country.
          normalizePhone(String(form.get("partnerPhone") ?? ""), guest.phone);
    if (!partnerPhone) {
      return {
        error: `${partnerName}'s mobile number doesn't look right. If it's from another country, start it with the country code, such as +61.`,
      };
    }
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

  for (const other of await linkedGuests(guest)) {
    const theirAnswer = answer(`Please let us know if ${displayName(other)} can come`).safeParse(
      form.get(`attending-${other.id}`) ?? undefined,
    );
    if (!theirAnswer.success) return { error: firstIssue(theirAnswer.error) };
    const field = `dietary-${other.id}`;
    const typed = dietaryInput.safeParse({
      dietaryNeeds: form.getAll(`${field}Needs`),
      dietary: form.get(field),
    });
    if (!typed.success) return { error: firstIssue(typed.error) };
    const latest = await latestRsvp(other.id);
    const theirs = form.has(`${field}Keep`) ? latest : typed.data;
    const reply = {
      attending: theirAnswer.data,
      dietaryNeeds: theirAnswer.data ? (theirs?.dietaryNeeds ?? []) : [],
      dietary: theirAnswer.data ? (theirs?.dietary ?? null) : null,
    };
    // They may have answered for themselves, so don't claim an answer that hasn't changed.
    if (latest && sameAnswer(latest, reply)) continue;
    replies.push({
      guestId: other.id,
      sentBy: guest.id,
      ...reply,
      // This form doesn't ask about a +1 they named themselves, so that stays as it was.
      ...(reply.attending &&
        latest && {
          partnerName: latest.partnerName,
          partnerPhone: latest.partnerPhone,
          partnerDietaryNeeds: latest.partnerDietaryNeeds,
          partnerDietary: latest.partnerDietary,
        }),
    });
  }

  await db.insert(rsvps).values(replies);
  return { error: null, reply: await getGuestReply(guest) };
}

type Answer = Pick<typeof rsvps.$inferSelect, "attending" | "dietaryNeeds" | "dietary">;

const sameAnswer = (a: Answer, b: Answer) =>
  a.attending === b.attending &&
  a.dietary === b.dietary &&
  a.dietaryNeeds.toSorted().join() === b.dietaryNeeds.toSorted().join();

function firstIssue(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Please check the form";
}
