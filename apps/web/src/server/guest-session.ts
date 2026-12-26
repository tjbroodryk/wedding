import { createHmac, timingSafeEqual } from "node:crypto";
import { db, eq, guests } from "@wedding/db";
import { cookies } from "next/headers";

const COOKIE = "guest";
const ONE_YEAR = 60 * 60 * 24 * 365;

export type Guest = typeof guests.$inferSelect;

/** What to call a guest on the site. */
export const displayName = (guest: Pick<Guest, "name" | "nickname">) =>
  guest.nickname ?? guest.name;

/** The guest this browser belongs to, or null if nobody has entered a number yet. */
export async function currentGuest(): Promise<Guest | null> {
  const [id, signature] = (await cookies()).get(COOKIE)?.value.split(".") ?? [];
  if (!id || !signature || !matches(signature, sign(id))) return null;
  const [guest] = await db.select().from(guests).where(eq(guests.id, id));
  return guest ?? null;
}

export async function rememberGuest(id: string): Promise<void> {
  (await cookies()).set(COOKIE, `${id}.${sign(id)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.APP_URL?.startsWith("https:"),
    maxAge: ONE_YEAR,
  });
}

export async function forgetGuest(): Promise<void> {
  (await cookies()).delete(COOKIE);
}

function sign(id: string): string {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret) throw new Error("BETTER_AUTH_SECRET is not set");
  return createHmac("sha256", secret).update(`guest:${id}`).digest("base64url");
}

function matches(given: string, expected: string): boolean {
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}
