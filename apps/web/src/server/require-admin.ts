import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { auth } from "./auth";

/**
 * Call this in every admin page and server action, not only the layout:
 * actions can be called directly, and layouts don't re-run on navigation.
 */
export const requireAdmin = cache(async () => {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/admin/login");
  return session.user;
});
