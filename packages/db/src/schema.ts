import { boolean, index, pgEnum, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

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
  /** E.164, e.g. +447700900123. */
  phone: text("phone").notNull().unique(),
  /** Set when the guest replies STOP. They must never be texted while this is set. */
  smsOptedOutAt: timestamptz("sms_opted_out_at"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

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
