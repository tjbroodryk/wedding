import { db, desc, eq, guests, rsvps } from "@wedding/db";
import { replyNotes } from "@/content";
import type { Guest } from "./guest-session";

/**
 * Everything the RSVP section needs. It goes to the browser, so it leaves out dietary details and
 * phone numbers.
 */
export type GuestReply = {
  name: string;
  /** A partner on the guest list, who this guest can answer for. */
  partner: string | null;
  /** Can bring a partner who isn't on the guest list. */
  canNamePartner: boolean;
  /** Null until somebody has answered. */
  attending: boolean | null;
  partnerAttending: boolean | null;
  /** The unlisted partner they said they're bringing. */
  partnerName: string | null;
  hasPartnerPhone: boolean;
  hasDietary: boolean;
  partnerHasDietary: boolean;
  /** Set when somebody else sent this guest's latest answer. */
  answeredBy: string | null;
  /** Everyone this guest answers for has an answer. */
  complete: boolean;
};

export async function listedPartner(guest: Guest): Promise<Guest | null> {
  if (!guest.isPrimary) return null;
  const [partner] = await db.select().from(guests).where(eq(guests.partnerOf, guest.id));
  return partner ?? null;
}

export async function latestRsvp(guestId: string) {
  const [rsvp] = await db
    .select()
    .from(rsvps)
    .where(eq(rsvps.guestId, guestId))
    .orderBy(desc(rsvps.createdAt))
    .limit(1);
  return rsvp ?? null;
}

export async function getGuestReply(guest: Guest): Promise<GuestReply> {
  const partner = await listedPartner(guest);
  const [own, partners] = await Promise.all([
    latestRsvp(guest.id),
    partner ? latestRsvp(partner.id) : null,
  ]);
  const [sender] =
    own?.sentBy && own.sentBy !== guest.id
      ? await db.select({ name: guests.name }).from(guests).where(eq(guests.id, own.sentBy))
      : [];
  return {
    name: guest.name,
    partner: partner?.name ?? null,
    canNamePartner: guest.isPrimary && !partner,
    attending: own?.attending ?? null,
    partnerAttending: partners?.attending ?? null,
    partnerName: partner ? null : (own?.partnerName ?? null),
    hasPartnerPhone: Boolean(!partner && own?.partnerPhone),
    hasDietary: Boolean(own?.dietaryNeeds.length || own?.dietary),
    partnerHasDietary: Boolean(
      partner
        ? partners?.dietaryNeeds.length || partners?.dietary
        : own?.partnerDietaryNeeds.length || own?.partnerDietary,
    ),
    answeredBy: sender?.name ?? null,
    complete: own !== null && (!partner || partners !== null),
  };
}

let notesShown = 0;

/** A line for the letter about what they answered, or null if they haven't yet. */
export function replyNote(reply: GuestReply): string | null {
  const notes = notesFor(reply);
  // Takes turns rather than picking at random, which would often repeat the last one.
  return notes && notes[notesShown++ % notes.length]!;
}

function notesFor(reply: GuestReply): string[] | null {
  if (!reply.complete) return null;
  const partner = reply.partnerAttending ? reply.partner : reply.partnerName;
  if (reply.attending) return partner ? replyNotes.bothComing(partner) : replyNotes.coming;
  return partner ? replyNotes.onlyPartnerComing(partner) : replyNotes.notComing;
}
