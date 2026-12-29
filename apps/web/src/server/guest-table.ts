import {
  and,
  type DietaryNeed,
  db,
  desc,
  eq,
  guestLinks,
  guests,
  inArray,
  ne,
  or,
  placeSettings,
  rsvps,
} from "@wedding/db";
import { normalizePhone } from "@wedding/sms";
import { z } from "zod";
import { DIETARY_NEEDS } from "@/dietary";
import { formatLinks, type GuestLinks, parseLinks } from "@/guest-links";
import { guestPhotoLinker } from "./guest-photos";

export const REPLIES = ["Coming", "Can't come"] as const;

/** One person: a guest, or a partner they're bringing who isn't on the guest list. */
export type GuestRow = {
  id: string;
  name: string;
  /** What the site calls them instead. */
  nickname: string | null;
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
  /** Who they're linked to, from `formatLinks`. Null for a +1 who isn't on the guest list. */
  linked: string | null;
  /** The name they gave for a +1 who isn't on the guest list. */
  unlistedName: string | null;
  /** The guest bringing them, for a +1 who isn't on the guest list. */
  broughtBy: { rowId: string; name: string } | null;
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
  const [replies, guestList, settings, links, linkPhoto] = await Promise.all([
    db.select().from(rsvps).orderBy(desc(rsvps.createdAt)),
    db.select().from(guests).orderBy(guests.name),
    db.select().from(placeSettings),
    db.select().from(guestLinks),
    guestPhotoLinker(),
  ]);
  const historyOf = Map.groupBy(replies, (rsvp) => rsvp.guestId);
  const nameOf = new Map(guestList.map((guest) => [guest.id, guest.name]));
  const linksOf = Map.groupBy(
    // Each link belongs to both people.
    links.flatMap(({ guestId, linkedId }) => [
      { guestId, linkedId },
      { guestId: linkedId, linkedId: guestId },
    ]),
    (link) => link.guestId,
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
    const partnerName = latest?.partnerName;
    const id = rowIdOf(guest.id);
    const row: GuestRow = {
      id,
      name: guest.name,
      nickname: guest.nickname,
      responded: latest !== undefined,
      reply: latest ? replyOf(latest.attending) : null,
      ...needColumns(latest?.dietaryNeeds ?? []),
      dietary: latest?.dietary ?? null,
      ...settingsFor(id),
      linked: formatLinks({
        guestIds: [
          ...new Set(linksOf.get(guest.id)?.map((link) => link.linkedId)),
        ],
        plusOne: guest.canBringPlusOne,
      }),
      unlistedName: partnerName ?? null,
      broughtBy: null,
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
      nickname: null,
      reply: "Coming",
      ...needColumns(latest.partnerDietaryNeeds),
      dietary: latest.partnerDietary,
      ...settingsFor(partnerId),
      linked: null,
      unlistedName: null,
      broughtBy: { rowId: id, name: guest.name },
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

const NAME_NEEDED = "Everyone needs a name";
export const nameInput = z
  .string(NAME_NEEDED)
  .trim()
  .min(1, NAME_NEEDED)
  .max(200, "Please keep names under 200 characters");

export const nicknameInput = optionalText;

/** Can be blank, for somebody whose number isn't known yet. */
export const phoneInput = z
  .string()
  .nullable()
  .transform((value, ctx) => {
    if (!value?.trim()) return null;
    const phone = normalizePhone(value);
    if (phone) return phone;
    ctx.addIssue({
      code: "custom",
      message: `${value.trim()} isn't a UK number. For other countries, start with the code, such as +61 412 345 678 for Australia.`,
    });
    return z.NEVER;
  });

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
          columnId: z.literal("linked"),
          value: z
            .string()
            .transform(parseLinks)
            .pipe(
              z.object({
                guestIds: z.array(z.uuid()).max(100),
                plusOne: z.boolean(),
              }),
            ),
        }),
        z.object({ columnId: z.literal("name"), value: nameInput }),
        z.object({ columnId: z.literal("nickname"), value: nicknameInput }),
        z.object({ columnId: z.literal("phone"), value: phoneInput }),
        z.object({
          columnId: z.enum([...DIETARY_NEEDS, "optedOut"]),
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
    | "name"
    | "nickname"
    | "phone"
    | "optedOut"
    | "reply"
    | "dietary"
    | DietaryNeed
    | (typeof MEAL_COLUMNS)[number]
  >
> & { linked?: GuestLinks };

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

  if ("nickname" in partners) {
    throw new RejectedEdit(
      `${before?.partnerName} isn't on the guest list, so they can't have a nickname. Add them as a guest first.`,
    );
  }
  await saveContact(tx, guest, own);

  // Somebody who no longer has an unlisted +1 isn't bringing the one they named.
  /** What an unlisted +1 is called after this save. */
  const partnersName = partners.name ?? before?.partnerName ?? "";
  const dropsPartner = own.linked && !own.linked.plusOne && before?.partnerName;
  const changesReply = [own, partners].some((edit) =>
    ["reply", "dietary", ...DIETARY_NEEDS].some((column) => column in edit),
  );
  if (
    changesReply ||
    dropsPartner ||
    "phone" in partners ||
    "name" in partners
  ) {
    const reply = own.reply ?? (before && replyOf(before.attending));
    if (!reply)
      throw new RejectedEdit(
        `Set ${guest.name}'s reply before their dietary needs.`,
      );
    const attending = reply === "Coming";
    const partnerComing =
      attending && !dropsPartner && partners.reply !== "Can't come";
    const partnerName = partnerComing ? partnersName || null : null;
    // A new row, like a guest changing their reply, so the history is kept.
    await tx.insert(rsvps).values({
      guestId,
      attending,
      dietaryNeeds: mergeNeeds(own, before?.dietaryNeeds),
      dietary: "dietary" in own ? own.dietary : before?.dietary,
      partnerName,
      partnerPhone:
        partnerName &&
        ("phone" in partners ? partners.phone : before?.partnerPhone),
      partnerDietaryNeeds: partnerName
        ? mergeNeeds(partners, before?.partnerDietaryNeeds)
        : [],
      partnerDietary:
        partnerName &&
        ("dietary" in partners ? partners.dietary : before?.partnerDietary),
    });
  }

  if (own.linked) await saveLinks(tx, guestId, own.linked);
  await saveMeal(tx, guestId, "", own);
  if (partners.name && before?.partnerName) {
    await renamePlaceSetting(tx, guestId, before.partnerName, partners.name);
  }
  await saveMeal(tx, guestId, partnersName, partners);
}

async function saveContact(
  tx: Transaction,
  guest: typeof guests.$inferSelect,
  {
    name = guest.name,
    nickname = guest.nickname,
    phone = guest.phone,
    optedOut = guest.smsOptedOutAt !== null,
  }: Changes,
) {
  const smsOptedOutAt = optedOut ? (guest.smsOptedOutAt ?? new Date()) : null;
  if (
    name === guest.name &&
    nickname === guest.nickname &&
    phone === guest.phone &&
    smsOptedOutAt === guest.smsOptedOutAt
  )
    return;
  if (phone && phone !== guest.phone) {
    const [owner] = await tx
      .select({ name: guests.name })
      .from(guests)
      .where(eq(guests.phone, phone));
    if (owner) throw new RejectedEdit(`${owner.name} already has ${phone}.`);
  }
  await tx
    .update(guests)
    .set({ name, nickname, phone, smsOptedOutAt, updatedAt: new Date() })
    .where(eq(guests.id, guest.id));
}

const mergeNeeds = (changes: Changes, before: DietaryNeed[] = []) =>
  DIETARY_NEEDS.filter((need) => changes[need] ?? before.includes(need));

async function saveLinks(
  tx: Transaction,
  guestId: string,
  { guestIds, plusOne }: GuestLinks,
) {
  await tx
    .update(guests)
    .set({ canBringPlusOne: plusOne })
    .where(eq(guests.id, guestId));
  await tx
    .delete(guestLinks)
    .where(
      or(eq(guestLinks.guestId, guestId), eq(guestLinks.linkedId, guestId)),
    );
  if (guestIds.length === 0) return;
  // Locked so that nobody can be removed before they're linked.
  const others = await tx
    .select({ id: guests.id })
    .from(guests)
    .where(and(inArray(guests.id, guestIds), ne(guests.id, guestId)))
    .for("share");
  if (others.length !== new Set(guestIds).size) {
    throw new RejectedEdit(
      "Somebody you linked has been removed from the guest list. Reload the page.",
    );
  }
  await tx
    .insert(guestLinks)
    .values(others.map(({ id }) => ({ guestId, linkedId: id })));
}

/** Meals and photos of unlisted +1s are filed under their name, so they move when it changes. */
async function renamePlaceSetting(
  tx: Transaction,
  guestId: string,
  from: string,
  to: string,
) {
  const settingOf = (partnerName: string) =>
    and(
      eq(placeSettings.guestId, guestId),
      eq(placeSettings.partnerName, partnerName),
    );
  // There may be details from when this guest was bringing somebody of that name before.
  const [taken] = await tx.select().from(placeSettings).where(settingOf(to));
  if (taken) return;
  await tx
    .update(placeSettings)
    .set({ partnerName: to })
    .where(settingOf(from));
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
