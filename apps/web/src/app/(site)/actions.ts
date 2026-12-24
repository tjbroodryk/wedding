"use server";

import { db, eq, guests, rsvps } from "@wedding/db";
import { normalizePhone } from "@wedding/sms";
import { z } from "zod";

/** Who a phone number can answer for. */
export type Invitation = {
  name: string;
  /** A partner who is on the guest list. */
  partner: string | null;
  /** Can bring a partner who isn't on the guest list. */
  canNamePartner: boolean;
};

export type LookupResult = { invitation: Invitation } | { error: string };

export type RsvpState =
  | { status: "editing"; error: string | null }
  | { status: "sent"; name: string; coming: string[]; missing: string[] };

const NOT_A_NUMBER = "That mobile number doesn't look right";
const NOT_INVITED =
  "We can't find that number on the guest list. Try the mobile number you gave us, or drop us a message.";

export async function findInvitation(phone: string): Promise<LookupResult> {
  const found = await lookUp(phone);
  if ("error" in found) return found;
  const { guest, partner } = found;
  return {
    invitation: {
      name: guest.name,
      partner: partner?.name ?? null,
      canNamePartner: guest.isPrimary && !partner,
    },
  };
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

export async function sendRsvp(_previous: RsvpState, form: FormData): Promise<RsvpState> {
  // Looked up again here, because the browser could send anything.
  const found = await lookUp(form.get("phone"));
  if ("error" in found) return { status: "editing", error: found.error };
  const { guest, partner } = found;

  const input = rsvpInput.safeParse({
    attending: form.get("attending") ?? undefined,
    dietary: form.get("dietary"),
    partnerName: form.get("partnerName"),
    partnerDietary: form.get("partnerDietary"),
  });
  if (!input.success) return editing(input.error);
  const { attending, dietary, partnerDietary } = input.data;
  const partnerName = guest.isPrimary && !partner && attending ? input.data.partnerName : null;

  const replies: (typeof rsvps.$inferInsert)[] = [
    {
      guestId: guest.id,
      sentBy: guest.id,
      attending,
      dietary: attending ? dietary : null,
      partnerName,
      partnerDietary: partnerName ? partnerDietary : null,
    },
  ];
  const coming = attending ? [guest.name] : [];
  const missing = attending ? [] : [guest.name];
  if (partnerName) coming.push(partnerName);

  if (partner) {
    const partnerAnswer = answer(`Please let us know if ${partner.name} can come`).safeParse(
      form.get("partnerAttending") ?? undefined,
    );
    if (!partnerAnswer.success) return editing(partnerAnswer.error);
    replies.push({
      guestId: partner.id,
      sentBy: guest.id,
      attending: partnerAnswer.data,
      dietary: partnerAnswer.data ? partnerDietary : null,
    });
    (partnerAnswer.data ? coming : missing).push(partner.name);
  }

  await db.insert(rsvps).values(replies);
  return { status: "sent", name: guest.name, coming, missing };
}

type Guest = typeof guests.$inferSelect;

/** Finds the guest with this number, and the listed partner they can answer for, if any. */
async function lookUp(
  input: unknown,
): Promise<{ error: string } | { guest: Guest; partner: Guest | undefined }> {
  const phone = typeof input === "string" ? normalizePhone(input) : null;
  if (!phone) return { error: NOT_A_NUMBER };
  const [guest] = await db.select().from(guests).where(eq(guests.phone, phone));
  if (!guest) return { error: NOT_INVITED };
  const [partner] = guest.isPrimary
    ? await db.select().from(guests).where(eq(guests.partnerOf, guest.id))
    : [];
  return { guest, partner };
}

function editing(error: z.ZodError): RsvpState {
  return { status: "editing", error: error.issues[0]?.message ?? "Please check the form" };
}
