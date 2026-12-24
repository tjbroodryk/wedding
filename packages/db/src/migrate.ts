import { migrate } from "drizzle-orm/bun-sql/migrator";
import { db } from "./index";

await migrate(db, { migrationsFolder: `${import.meta.dir}/../migrations` });
await db.$client.close();
console.log("Migrations applied.");
