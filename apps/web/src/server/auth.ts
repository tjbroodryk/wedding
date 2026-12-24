import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { account, db, session, user, verification } from "@wedding/db";

/** Only ADMIN_EMAIL is an admin. If it isn't set, nobody is. */
export function isAdmin(person: { email: string; emailVerified: boolean }): boolean {
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  return Boolean(adminEmail) && person.emailVerified && person.email.toLowerCase() === adminEmail;
}

export const auth = betterAuth({
  baseURL: process.env.APP_URL,
  secret: process.env.BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: { account, session, user, verification },
  }),
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID ?? "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
      prompt: "select_account",
    },
  },
  // Turns away any other Google account before anything about it is saved.
  databaseHooks: { user: { create: { before: async (person) => isAdmin(person) && undefined } } },
  plugins: [nextCookies()],
});
