import { db } from "@wedding/db";
import { createAuth } from "../src/server/auth";

const [email, name] = process.argv.slice(2);
if (!email || !name) {
  console.error('Usage: bun run admin:create you@example.com "Your Name"');
  process.exit(1);
}

// Read from the environment or a prompt, so the password stays out of shell history.
const password = process.env.ADMIN_PASSWORD ?? prompt("Password (12+ characters, shown as you type):");
if (!password) {
  console.error("A password is required.");
  process.exit(1);
}

await createAuth({ allowSignUp: true }).api.signUpEmail({ body: { email, name, password } });
await db.$client.close();
console.log(`Created admin ${email}. Sign in at ${process.env.APP_URL}/admin`);
