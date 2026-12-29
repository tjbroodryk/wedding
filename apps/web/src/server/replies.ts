import { and, db, desc, eq, guestLinks, guests, ne, or, rsvps } from "@wedding/db";
import { replyNotes } from "@/content";
import { displayName, type Guest } from "./guest-session";

/**
 * Everything the RSVP section needs. It goes to the browser, so it leaves out dietary details and
 * phone numbers.
 */
export type GuestReply = {
  name: string;
  /** People on the guest list who this guest can answer for. */
  others: { id: string; name: string; attending: boolean | null; hasDietary: boolean }[];
  /** Can bring a partner who isn't on the guest list. */
  canNamePartner: boolean;
  /** Null until somebody has answered. */
  attending: boolean | null;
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

/** Everyone on the guest list who this guest can answer for. Links work both ways. */
export async function linkedGuests(guest: Guest): Promise<Guest[]> {
  const rows = await db
    // Two people can have a row each way.
    .selectDistinct({ linked: guests })
    .from(guestLinks)
    .innerJoin(guests, or(eq(guests.id, guestLinks.linkedId), eq(guests.id, guestLinks.guestId)))
    .where(
      and(
        or(eq(guestLinks.guestId, guest.id), eq(guestLinks.linkedId, guest.id)),
        ne(guests.id, guest.id),
      ),
    )
    .orderBy(guests.name);
  return rows.map(({ linked }) => linked);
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
  const [own, others] = await Promise.all([
    latestRsvp(guest.id),
    linkedGuests(guest).then((linked) =>
      Promise.all(
        linked.map(async (other) => {
          const latest = await latestRsvp(other.id);
          return {
            id: other.id,
            name: displayName(other),
            attending: latest?.attending ?? null,
            hasDietary: Boolean(latest?.dietaryNeeds.length || latest?.dietary),
          };
        }),
      ),
    ),
  ]);
  const [sender] =
    own?.sentBy && own.sentBy !== guest.id
      ? await db
          .select({ name: guests.name, nickname: guests.nickname })
          .from(guests)
          .where(eq(guests.id, own.sentBy))
      : [];
  return {
    name: displayName(guest),
    others,
    canNamePartner: guest.canBringPlusOne,
    attending: own?.attending ?? null,
    partnerName: own?.partnerName ?? null,
    hasPartnerPhone: Boolean(own?.partnerPhone),
    hasDietary: Boolean(own?.dietaryNeeds.length || own?.dietary),
    partnerHasDietary: Boolean(own?.partnerDietaryNeeds.length || own?.partnerDietary),
    answeredBy: sender ? displayName(sender) : null,
    complete: own !== null && others.every((other) => other.attending !== null),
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
  const others = othersComing(reply);
  if (reply.attending) {
    return others.length > 0 ? replyNotes.togetherComing(others) : replyNotes.coming;
  }
  return others.length > 0 ? replyNotes.onlyOthersComing(others) : replyNotes.notComing;
}

function othersComing({ others, partnerName }: GuestReply): string[] {
  const names = others.filter((other) => other.attending).map((other) => other.name);
  return partnerName ? [...names, partnerName] : names;
}
