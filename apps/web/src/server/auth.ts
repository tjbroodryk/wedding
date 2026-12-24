import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { account, db, session, user, verification } from "@wedding/db";

/** Sign-up is only opened by scripts/create-admin.ts. Every account is an admin. */
export function createAuth({ allowSignUp }: { allowSignUp: boolean }) {
  return betterAuth({
    baseURL: process.env.APP_URL,
    secret: process.env.BETTER_AUTH_SECRET,
    database: drizzleAdapter(db, {
      provider: "pg",
      schema: { account, session, user, verification },
    }),
    emailAndPassword: { enabled: true, disableSignUp: !allowSignUp, minPasswordLength: 12 },
    plugins: [nextCookies()],
  });
}

export const auth = createAuth({ allowSignUp: false });
