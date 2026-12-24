ALTER TABLE "rsvps" ADD COLUMN "guest_id" uuid;--> statement-breakpoint
ALTER TABLE "rsvps" ADD COLUMN "sent_by" uuid;--> statement-breakpoint
ALTER TABLE "rsvps" ADD COLUMN "partner_name" text;--> statement-breakpoint
ALTER TABLE "rsvps" ADD COLUMN "partner_dietary" text;--> statement-breakpoint
-- Replies used to come from anyone. Keep them by putting each sender on the guest list.
INSERT INTO "guests" ("name", "phone")
SELECT DISTINCT ON ("phone") "name", "phone" FROM "rsvps" ORDER BY "phone", "created_at" DESC
ON CONFLICT ("phone") DO NOTHING;--> statement-breakpoint
UPDATE "rsvps" SET "guest_id" = "guests"."id", "sent_by" = "guests"."id",
  "partner_name" = CASE WHEN "party_size" > 1 THEN coalesce("party_names", 'Name not given') END
FROM "guests" WHERE "guests"."phone" = "rsvps"."phone";--> statement-breakpoint
DROP INDEX "rsvps_phone_created_at_idx";--> statement-breakpoint
ALTER TABLE "rsvps" DROP COLUMN "name";--> statement-breakpoint
ALTER TABLE "rsvps" DROP COLUMN "phone";--> statement-breakpoint
ALTER TABLE "rsvps" DROP COLUMN "party_size";--> statement-breakpoint
ALTER TABLE "rsvps" DROP COLUMN "party_names";