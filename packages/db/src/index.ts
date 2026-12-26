import { SQL } from "bun";
import { drizzle } from "drizzle-orm/bun-sql";
import * as schema from "./schema";

function connect() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set. Copy .env.example to .env.");
  // Bun.sql connects on the first query, so this is safe to run at build time.
  return drizzle(new SQL(url), { schema });
}

// Hot reload re-runs this module, so keep one pool on globalThis.
const globalForDb = globalThis as typeof globalThis & { weddingDb?: ReturnType<typeof connect> };

export const db = (globalForDb.weddingDb ??= connect());

export * from "./schema";
export { and, asc, count, desc, eq, inArray, isNotNull, isNull, ne, or, sql } from "drizzle-orm";
