# Wedding site

A Turborepo monorepo, run with Bun.

- `apps/web`: Next.js app. The public site is `/`, the admin portal is `/admin`.
- `packages/db`: Postgres schema, migrations and client (Drizzle on `Bun.sql`).
- `packages/sms`: Twilio sending, webhook checks and phone number parsing.

## Getting started

Needs Bun 1.5+ and Docker.

```bash
bun install
cp .env.example .env        # then fill it in
bun run dev                 # http://localhost:3000
```

`bun run dev` also starts Postgres (on localhost:5433) if it isn't running and applies new migrations.

Also: `bun run build`, `bun run typecheck`, `bun run test`, `bun run lint`.
After editing `packages/db/src/schema.ts`, run `bun run db:generate` and then `bun run db:migrate`.

The date, venue and guest information are edited at `/admin/details` and kept in the database.
Names and other fixed wording live in `apps/web/src/content.ts`.

## Signing in to the admin portal

`/admin` only accepts Google sign-in, and only from the address in `ADMIN_EMAIL`.

1. In [Google Cloud](https://console.cloud.google.com/auth/clients), create an OAuth client of type "Web application".
2. Add `<APP_URL>/api/auth/callback/google` as an authorised redirect URI, once for each `APP_URL` you use.
3. Put the client's ID and secret in `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`, then restart the server.

While the Google app is in testing mode, add `ADMIN_EMAIL` as a test user.

## Texting guests

With `SMS_DRIVER=console`, texts are only written to the server log. To send real ones:

1. In Twilio, create a Messaging Service and add a number to it.
2. Set the service's incoming message webhook to `https://<your-domain>/api/twilio/inbound` (POST).
3. Set `APP_URL` to the public origin, fill in the `TWILIO_*` variables and set `SMS_DRIVER=twilio`.

Delivery reports need no setup, because each text carries its own callback URL. Twilio can't
reach `localhost`, so use a tunnel and point `APP_URL` at it to try webhooks locally.

Each broadcast is saved with one row per guest before anything is sent. If the server stops
midway, open the broadcast in the admin portal and press **Resume sending**. Nobody gets it twice.
Guests who reply STOP are marked as opted out and left out of later messages.

Numbers without a country code are read as UK ones. Change that in `packages/sms/src/phone.ts`.

## Animation

- GSAP (ScrollTrigger, SplitText) for timelines and scroll effects. Import it from `@/components/gsap`.
- Motion for springs, hover and enter animations on components.
- Lenis for smooth scrolling, and canvas-confetti for the flower petals.

All of it is switched off or toned down for visitors who prefer reduced motion.

## Hosting

The server uses `Bun.sql`, so the host must run Next.js on the Bun runtime, not Node.
