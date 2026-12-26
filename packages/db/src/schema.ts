import {
  type AnyPgColumn,
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

const timestamptz = (name: string) => timestamp(name, { withTimezone: true });

const createdAt = () => timestamptz("created_at").notNull().defaultNow();
const updatedAt = () =>
  timestamptz("updated_at")
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());

export const guests = pgTable("guests", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  /** What the site calls them. The admin portal uses their full name. */
  nickname: text("nickname"),
  /** E.164, e.g. +447700900123. Without one they can't open the site or be texted. */
  phone: text("phone").unique(),
  /** May bring somebody who isn't on this list, and names them in their reply. */
  canBringPlusOne: boolean("is_primary").notNull().default(false),
  /** Replaced by `guestLinks`. Only here for the version being replaced, so drop it in a later deploy. */
  partnerOf: uuid("partner_of")
    .unique()
    .references((): AnyPgColumn => guests.id, { onDelete: "set null" }),
  /** Set when the guest replies STOP. They must never be texted while this is set. */
  smsOptedOutAt: timestamptz("sms_opted_out_at"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

/** Lets one guest answer the RSVP for another. It only works one way unless there's a row for each. */
export const guestLinks = pgTable(
  "guest_links",
  {
    guestId: uuid("guest_id")
      .notNull()
      .references(() => guests.id, { onDelete: "cascade" }),
    /** Who they can answer for. */
    linkedId: uuid("linked_id")
      .notNull()
      .references(() => guests.id, { onDelete: "cascade" }),
  },
  (table) => [
    primaryKey({ columns: [table.guestId, table.linkedId] }),
    index("guest_links_linked_id_idx").on(table.linkedId),
  ],
);

export const smsBroadcasts = pgTable("sms_broadcasts", {
  id: uuid("id").primaryKey(),
  body: text("body").notNull(),
  createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
  createdAt: createdAt(),
});

export const smsStatus = pgEnum("sms_status", [
  /** Written to the outbox, not yet picked up. */
  "queued",
  /** Claimed by a sender. */
  "sending",
  /** Accepted by Twilio. */
  "sent",
  "delivered",
  "failed",
  /** The request to Twilio broke midway, so it may or may not have gone out. Never retried automatically. */
  "unconfirmed",
]);

/** Outbox: one row per recipient, written before anything is sent. */
export const smsMessages = pgTable(
  "sms_messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    broadcastId: uuid("broadcast_id")
      .notNull()
      .references(() => smsBroadcasts.id, { onDelete: "cascade" }),
    guestId: uuid("guest_id").references(() => guests.id, { onDelete: "set null" }),
    toPhone: text("to_phone").notNull(),
    status: smsStatus("status").notNull().default("queued"),
    twilioSid: text("twilio_sid").unique(),
    error: text("error"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [index("sms_messages_broadcast_status_idx").on(table.broadcastId, table.status)],
);

export const smsReplies = pgTable("sms_replies", {
  id: uuid("id").primaryKey().defaultRandom(),
  guestId: uuid("guest_id").references(() => guests.id, { onDelete: "set null" }),
  fromPhone: text("from_phone").notNull(),
  body: text("body").notNull(),
  twilioSid: text("twilio_sid").notNull().unique(),
  receivedAt: timestamptz("received_at").notNull().defaultNow(),
});

export const dietaryNeed = pgEnum("dietary_need", [
  "vegetarian",
  "vegan",
  "pescatarian",
  "gluten_free",
  "nut_allergy",
]);
export type DietaryNeed = (typeof dietaryNeed.enumValues)[number];

/** A guest's answer. They can answer again, and the newest row for each guest wins. */
export const rsvps = pgTable(
  "rsvps",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    guestId: uuid("guest_id")
      .notNull()
      .references(() => guests.id, { onDelete: "cascade" }),
    /** Who filled in the form: the guest, or somebody linked to them. */
    sentBy: uuid("sent_by").references(() => guests.id, { onDelete: "set null" }),
    attending: boolean("attending").notNull(),
    dietaryNeeds: dietaryNeed("dietary_needs").array().notNull().default([]),
    /** Allergies, and anything else that isn't one of the options. */
    dietary: text("dietary"),
    /** Set when they bring someone who isn't on the guest list. */
    partnerName: text("partner_name"),
    /** Their number, in the same form as a guest's. It doesn't let them into the site. */
    partnerPhone: text("partner_phone"),
    partnerDietaryNeeds: dietaryNeed("partner_dietary_needs").array().notNull().default([]),
    partnerDietary: text("partner_dietary"),
    createdAt: createdAt(),
  },
  (table) => [index("rsvps_guest_id_created_at_idx").on(table.guestId, table.createdAt)],
);

/**
 * What we've recorded about each person at /admin/guests: their meal and photo. It's separate from
 * the RSVP so that a guest who changes their reply keeps them.
 */
export const placeSettings = pgTable(
  "place_settings",
  {
    guestId: uuid("guest_id")
      .notNull()
      .references(() => guests.id, { onDelete: "cascade" }),
    /** Blank for the guest, or the name of the partner they're bringing who isn't on the list. */
    partnerName: text("partner_name").notNull().default(""),
    starter: text("starter"),
    main: text("main"),
    dessert: text("dessert"),
    notes: text("notes"),
    /** The name of a file in the photo bucket. */
    photo: text("photo"),
    updatedAt: updatedAt(),
  },
  (table) => [primaryKey({ columns: [table.guestId, table.partnerName] })],
);

/** The time is 24-hour, such as "14:00". */
export type Timing = { time: string; event: string };
export type Faq = { question: string; answer: string };

/** A single row, edited in the admin portal. Anything null shows as "to be confirmed". */
export const weddingDetails = pgTable("wedding_details", {
  id: integer("id").primaryKey().default(1),
  weddingDate: date("wedding_date", { mode: "string" }),
  venueName: text("venue_name"),
  venueAddress: text("venue_address"),
  venueEmail: text("venue_email"),
  venuePhone: text("venue_phone"),
  /** Three words with dots between them, e.g. "filled.count.soap". */
  venueWhat3words: text("venue_what3words"),
  venueMapUrl: text("venue_map_url"),
  /** When guests should get there, e.g. "13:30". */
  arrivalTime: text("arrival_time"),
  /** The running order, earliest first. */
  timings: jsonb("timings").$type<Timing[]>(),
  travel: text("travel"),
  stay: text("stay"),
  gifts: text("gifts"),
  /** In the order they show on the site. An empty answer keeps the question off it. */
  faqs: jsonb("faqs").$type<Faq[]>(),
  updatedAt: updatedAt(),
});

export const photoSection = pgEnum("photo_section", ["venue", "day", "stay", "transport", "gifts"]);

/** The photos beside each section of the site. The files themselves are in the photo bucket. */
export const photos = pgTable("photos", {
  id: uuid("id").primaryKey().defaultRandom(),
  section: photoSection("section").notNull(),
  file: text("file").notNull().unique(),
  /** Describes the photo for guests who can't see it. */
  alt: text("alt").notNull().default(""),
  /** A tiny copy as a data URL, which shows blurred while the photo loads. */
  blur: text("blur"),
  /** The point to keep in view when it's cropped, as percentages from the top left. */
  focusX: integer("focus_x").notNull().default(50),
  focusY: integer("focus_y").notNull().default(50),
  /** Lowest first. */
  position: integer("position").notNull(),
  createdAt: createdAt(),
});

// Admin accounts. The table and property names below are the ones better-auth expects.

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    token: text("token").notNull().unique(),
    expiresAt: timestamptz("expires_at").notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [index("session_user_id_idx").on(table.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamptz("access_token_expires_at"),
    refreshTokenExpiresAt: timestamptz("refresh_token_expires_at"),
    scope: text("scope"),
    password: text("password"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [index("account_user_id_idx").on(table.userId)],
);

export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamptz("expires_at").notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [index("verification_identifier_idx").on(table.identifier)],
);
