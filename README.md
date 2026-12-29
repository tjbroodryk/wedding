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

The date, venue, guest information and photos are edited at `/admin/sections`.
Names and other fixed wording live in `apps/web/src/content.ts`.

## Signing in to the admin portal

`/admin` only accepts Google sign-in, and only from the address in `ADMIN_EMAIL`.

1. In [Google Cloud](https://console.cloud.google.com/auth/clients), create an OAuth client of type "Web application".
2. Add `<APP_URL>/api/auth/callback/google` as an authorised redirect URI, once for each `APP_URL` you use.
3. Put the client's ID and secret in `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`, then restart the server.

While the Google app is in testing mode, add `ADMIN_EMAIL` as a test user.

## Photos

The photos beside each section are added at `/admin/sections`. The files go in a private Google Cloud
Storage bucket, so photos never go in this repo, and guests get links that last a day. The painting
shows for any section without a photo.

1. Create a bucket, and keep "Enforce public access prevention" on.
2. Create a service account and give it the "Storage Object User" role on that bucket only.
3. Create a JSON key for the service account and save it outside this repo.
4. Set `GCS_BUCKET` to the bucket's name and `GCS_KEY` to the full path of the key, then restart the
   server. On a host without a disk, set `GCS_KEY` to the JSON itself.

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

Numbers from any country work. In the admin portal, one without a country code is read as a UK one. Change that in
`packages/sms/src/phone.ts`. Guests can open the site by typing theirs with or without the code.

## Animation

- GSAP (ScrollTrigger, SplitText) for timelines and scroll effects. Import it from `@/components/gsap`.
- Motion for springs, hover and enter animations on components.
- Lenis for smooth scrolling, and canvas-confetti for the flower petals.

All of it is switched off or toned down for visitors who prefer reduced motion.

## Hosting

The server uses `Bun.sql`, so the host must run Next.js on the Bun runtime, not Node.

### Deploying

The site runs on [Railway](https://railway.com) with its own private Postgres database, and is deployed with
[tracks](https://github.com/tjbroodryk/tracks). `infra.json` describes what it needs and names its secrets, but never holds
their values.

Once per machine:

1. Install [Railway's command line tool](https://docs.railway.com/cli) and run `railway login`.
2. Get tracks beside this repo, in `../sleeper`. If yours is somewhere else, change the path in the command below.
   ```bash
   git clone https://github.com/tjbroodryk/tracks.git ../sleeper
   bun install --cwd ../sleeper
   ```

To deploy, commit your changes and run this from the root of this repo:

```bash
bun --no-env-file ../sleeper/src/cli.ts deploy --env production
```

It shows what will change and asks before doing anything. Then Railway builds a new image, applies new migrations and
switches to the new version. If the build or a migration fails, the old version stays up.

- **Only the last commit is sent.** Uncommitted changes are left out, and `infra.json` must be committed.
- **The live database is separate from your local one.** Deploying never copies guests or content between them.
- **Avoid migrations that break the version already running,** because it keeps serving until the new one is ready.
- **`APP_URL` is set for you,** to the site's address on Railway.

To change a secret that is already set, use the `web` service's Variables tab in Railway. Deploying doesn't update it from
your `.env`. To add a new one, put `"NAME": { "secret": true }` under `env` in `infra.json` and commit it. The next deploy asks
for its value. The `TWILIO_*` variables need this before real texts can be sent, because `infra.json` has them as optional.

### Caching

To speed up photos for guests far from the server, put a CDN such as Cloudflare in front of the site and
let it cache `/_next/image` and `/_next/static`, with the query string as part of the cache key and
separate copies for each `Accept` header. Don't cache pages, since each guest sees their own.
