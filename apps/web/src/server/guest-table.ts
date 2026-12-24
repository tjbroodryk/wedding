import {
  and,
  type DietaryNeed,
  db,
  desc,
  eq,
  guests,
  isNull,
  ne,
  placeSettings,
  rsvps,
} from "@wedding/db";
import { z } from "zod";
import { DIETARY_NEEDS } from "@/dietary";
import { guestPhotoLinker } from "./guest-photos";

export const REPLIES = ["Coming", "Can't come"] as const;

/** One person: a guest, or a partner they're bringing who isn't on the guest list. */
export type GuestRow = {
  id: string;
  name: string;
  /** A link to their photo. */
  photo: string | null;
  responded: boolean;
  reply: (typeof REPLIES)[number] | null;
  /** Allergies, and anything else that has no column of its own. */
  dietary: string | null;
  starter: string | null;
  main: string | null;
  dessert: string | null;
  notes: string | null;
  /**
   * Their +1, who they can RSVP for: another guest's id, "unlisted" for someone who isn't on the
   * guest list, or "none". Null for people who are a +1 themselves.
   */
  plusOne: string | null;
  /** The name they gave for an unlisted +1. */
  unlistedName: string | null;
  /** Whose +1 they are. */
  plusOneOf: { rowId: string; name: string } | null;
  /** Set when somebody else sent this person's latest answer. */
  answeredBy: string | null;
  repliedAt: string | null;
  /** The last time they switched between coming and not coming. */
  change: string | null;
  phone: string | null;
  optedOut: boolean;
} & Record<DietaryNeed, boolean>;

const DATE_FORMAT = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  timeZone: "Europe/London",
});

const rowIdOf = (guestId: string, partnerName = "") =>
  `${guestId}:${partnerName}`;
const replyOf = (attending: boolean) => (attending ? "Coming" : "Can't come");

const needColumns = (needs: DietaryNeed[]) =>
  Object.fromEntries(
    DIETARY_NEEDS.map((need) => [need, needs.includes(need)]),
  ) as Record<DietaryNeed, boolean>;

export async function loadGuestRows(): Promise<GuestRow[]> {
  const [replies, guestList, settings, linkPhoto] = await Promise.all([
    db.select().from(rsvps).orderBy(desc(rsvps.createdAt)),
    db.select().from(guests).orderBy(guests.name),
    db.select().from(placeSettings),
    guestPhotoLinker(),
  ]);
  const historyOf = Map.groupBy(replies, (rsvp) => rsvp.guestId);
  const nameOf = new Map(guestList.map((guest) => [guest.id, guest.name]));
  const listedPartnerOf = new Map(
    guestList.map((guest) => [guest.partnerOf, guest]),
  );
  const settingFor = new Map(
    settings.map((setting) => [
      rowIdOf(setting.guestId, setting.partnerName),
      setting,
    ]),
  );
  const settingsFor = (rowId: string) => {
    const setting = settingFor.get(rowId);
    return {
      photo: linkPhoto(setting?.photo ?? null),
      starter: setting?.starter ?? null,
      main: setting?.main ?? null,
      dessert: setting?.dessert ?? null,
      notes: setting?.notes ?? null,
    };
  };

  return guestList.flatMap((guest) => {
    // People can reply more than once. Only the newest answer for each guest counts.
    const history = historyOf.get(guest.id) ?? [];
    const latest = history[0];
    const change = history.find(
      (entry, i) => history[i + 1]?.attending === !entry.attending,
    );
    const sender =
      latest?.sentBy === guest.id ? null : nameOf.get(latest?.sentBy ?? "");
    const listedPartner = listedPartnerOf.get(guest.id);
    const partnerName = listedPartner ? null : latest?.partnerName;
    const id = rowIdOf(guest.id);
    const row: GuestRow = {
      id,
      name: guest.name,
      responded: latest !== undefined,
      reply: latest ? replyOf(latest.attending) : null,
      ...needColumns(latest?.dietaryNeeds ?? []),
      dietary: latest?.dietary ?? null,
      ...settingsFor(id),
      plusOne: guest.partnerOf
        ? null
        : (listedPartner?.id ?? (guest.isPrimary ? "unlisted" : "none")),
      unlistedName: partnerName ?? null,
      plusOneOf: guest.partnerOf
        ? {
            rowId: rowIdOf(guest.partnerOf),
            name: nameOf.get(guest.partnerOf) ?? "",
          }
        : null,
      answeredBy: sender ?? null,
      repliedAt: latest?.createdAt.toISOString() ?? null,
      change:
        latest && change
          ? `Was ${latest.attending ? "not coming" : "coming"} until ${DATE_FORMAT.format(change.createdAt)}`
          : null,
      phone: guest.phone,
      optedOut: guest.smsOptedOutAt !== null,
    };
    if (!latest || !partnerName) return [row];
    const partnerId = rowIdOf(guest.id, partnerName);
    const partnerRow: GuestRow = {
      ...row,
      id: partnerId,
      name: partnerName,
      reply: "Coming",
      ...needColumns(latest.partnerDietaryNeeds),
      dietary: latest.partnerDietary,
      ...settingsFor(partnerId),
      plusOne: null,
      unlistedName: null,
      plusOneOf: { rowId: id, name: guest.name },
      answeredBy: sender ?? guest.name,
      change: null,
      phone: latest.partnerPhone,
      optedOut: false,
    };
    return [row, partnerRow];
  });
}

const optionalText = z
  .string()
  .trim()
  .max(500, "Please keep it under 500 characters")
  .transform((value) => value || null)
  .nullable();

const REPLY_NEEDED = "A reply can't be blank. Pick Coming or Can't come.";

export const rowIdInput = z.string().transform((id, ctx) => {
  const guestId = z.uuid().safeParse(id.slice(0, id.indexOf(":")));
  if (guestId.success) {
    return {
      guestId: guestId.data,
      partnerName: id.slice(id.indexOf(":") + 1),
    };
  }
  ctx.addIssue({
    code: "custom",
    message: "That row isn't on the guest list",
  });
  return z.NEVER;
});

export const guestEditsInput = z
  .array(
    z.intersection(
      z.object({
        rowId: rowIdInput,
      }),
      z.discriminatedUnion("columnId", [
        z.object({
          columnId: z.literal("reply"),
          value: z.enum(REPLIES, REPLY_NEEDED),
        }),
        z.object({
          columnId: z.literal("plusOne"),
          value: z.union([z.literal(["none", "unlisted"]), z.uuid()]),
        }),
        z.object({
          columnId: z.enum(DIETARY_NEEDS),
          value: z
            .enum(["true", "false"])
            .transform((value) => value === "true"),
        }),
        z.object({
          columnId: z.enum(["dietary", "starter", "main", "dessert", "notes"]),
          value: optionalText,
        }),
      ]),
    ),
  )
  .min(1)
  .max(5000);

type GuestEdits = z.output<typeof guestEditsInput>;
const MEAL_COLUMNS = ["starter", "main", "dessert", "notes"] as const;
type Changes = Partial<
  Pick<
    GuestRow,
    | "reply"
    | "dietary"
    | "plusOne"
    | DietaryNeed
    | (typeof MEAL_COLUMNS)[number]
  >
>;

/** Thrown to undo the whole save. The message is shown to the admin. */
class RejectedEdit extends Error {}

/** Saves every edit, or none of them. Returns what went wrong, if anything did. */
export async function saveGuestEdits(
  edits: GuestEdits,
): Promise<string | null> {
  try {
    await db.transaction(async (tx) => {
      for (const [guestId, guestEdits] of Map.groupBy(
        edits,
        (edit) => edit.rowId.guestId,
      )) {
        await saveGuest(tx, guestId, guestEdits);
      }
    });
    return null;
  } catch (error) {
    if (error instanceof RejectedEdit) return error.message;
    throw error;
  }
}

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

async function saveGuest(tx: Transaction, guestId: string, edits: GuestEdits) {
  const [guest] = await tx
    .select()
    .from(guests)
    .where(eq(guests.id, guestId))
    .for("update");
  if (!guest)
    throw new RejectedEdit(
      "One of those guests has been removed. Reload the page.",
    );
  const [before] = await tx
    .select()
    .from(rsvps)
    .where(eq(rsvps.guestId, guestId))
    .orderBy(desc(rsvps.createdAt))
    .limit(1);

  const own: Changes = {};
  const partners: Changes = {};
  for (const { rowId, columnId, value } of edits) {
    if (rowId.partnerName && rowId.partnerName !== before?.partnerName) {
      throw new RejectedEdit(
        `${guest.name} has changed who they're bringing. Reload the page.`,
      );
    }
    Object.assign(rowId.partnerName ? partners : own, { [columnId]: value });
  }

  // Somebody who no longer has an unlisted +1 isn't bringing the one they named.
  const dropsPartner =
    own.plusOne && own.plusOne !== "unlisted" && before?.partnerName;
  const changesReply = [own, partners].some((edit) =>
    ["reply", "dietary", ...DIETARY_NEEDS].some((column) => column in edit),
  );
  if (changesReply || dropsPartner) {
    const reply = own.reply ?? (before && replyOf(before.attending));
    if (!reply)
      throw new RejectedEdit(
        `Set ${guest.name}'s reply before their dietary needs.`,
      );
    const attending = reply === "Coming";
    const partnerComing =
      attending && !dropsPartner && partners.reply !== "Can't come";
    const partnerName = partnerComing ? (before?.partnerName ?? null) : null;
    // A new row, like a guest changing their reply, so the history is kept.
    await tx.insert(rsvps).values({
      guestId,
      attending,
      dietaryNeeds: mergeNeeds(own, before?.dietaryNeeds),
      dietary: "dietary" in own ? own.dietary : before?.dietary,
      partnerName,
      partnerPhone: partnerName ? before?.partnerPhone : null,
      partnerDietaryNeeds: partnerName
        ? mergeNeeds(partners, before?.partnerDietaryNeeds)
        : [],
      partnerDietary:
        partnerName &&
        ("dietary" in partners ? partners.dietary : before?.partnerDietary),
    });
  }

  if (own.plusOne) await savePlusOne(tx, guest, own.plusOne);
  await saveMeal(tx, guestId, "", own);
  await saveMeal(tx, guestId, before?.partnerName ?? "", partners);
}

const mergeNeeds = (changes: Changes, before: DietaryNeed[] = []) =>
  DIETARY_NEEDS.filter((need) => changes[need] ?? before.includes(need));

async function savePlusOne(
  tx: Transaction,
  guest: typeof guests.$inferSelect,
  plusOne: string,
) {
  if (guest.partnerOf) {
    throw new RejectedEdit(
      `${guest.name} is already somebody's +1. Reload the page.`,
    );
  }
  await tx
    .update(guests)
    .set({ partnerOf: null })
    .where(eq(guests.partnerOf, guest.id));
  await tx
    .update(guests)
    .set({ isPrimary: plusOne !== "none" })
    .where(eq(guests.id, guest.id));
  if (plusOne === "none" || plusOne === "unlisted") return;
  const linked = await tx
    .update(guests)
    .set({ partnerOf: guest.id })
    .where(
      and(
        eq(guests.id, plusOne),
        ne(guests.id, guest.id),
        eq(guests.isPrimary, false),
        isNull(guests.partnerOf),
      ),
    )
    .returning({ id: guests.id });
  if (linked.length === 0) {
    throw new RejectedEdit(
      `${guest.name}'s +1 is already linked to somebody else.`,
    );
  }
}

async function saveMeal(
  tx: Transaction,
  guestId: string,
  partnerName: string,
  changes: Changes,
) {
  const changed = MEAL_COLUMNS.filter((column) => column in changes);
  if (changed.length === 0) return;
  const meal = Object.fromEntries(
    changed.map((column) => [column, changes[column]]),
  );
  await tx
    .insert(placeSettings)
    .values({ guestId, partnerName, ...meal })
    .onConflictDoUpdate({
      target: [placeSettings.guestId, placeSettings.partnerName],
      set: { ...meal, updatedAt: new Date() },
    });
}
