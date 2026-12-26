CREATE TABLE "guest_links" (
	"guest_id" uuid NOT NULL,
	"linked_id" uuid NOT NULL,
	CONSTRAINT "guest_links_guest_id_linked_id_pk" PRIMARY KEY("guest_id","linked_id")
);
--> statement-breakpoint
-- Coeliac is no longer an option, so keep it as a note beside gluten free.
UPDATE "rsvps" SET
  "dietary" = concat_ws(', ', nullif("dietary", ''), 'Coeliac'),
  "dietary_needs" = CASE
    WHEN 'gluten_free' = ANY("dietary_needs") THEN array_remove("dietary_needs", 'coeliac')
    ELSE array_replace("dietary_needs", 'coeliac', 'gluten_free')
  END
WHERE 'coeliac' = ANY("dietary_needs");--> statement-breakpoint
UPDATE "rsvps" SET
  "partner_dietary" = concat_ws(', ', nullif("partner_dietary", ''), 'Coeliac'),
  "partner_dietary_needs" = CASE
    WHEN 'gluten_free' = ANY("partner_dietary_needs") THEN array_remove("partner_dietary_needs", 'coeliac')
    ELSE array_replace("partner_dietary_needs", 'coeliac', 'gluten_free')
  END
WHERE 'coeliac' = ANY("partner_dietary_needs");--> statement-breakpoint
ALTER TABLE "rsvps" ALTER COLUMN "dietary_needs" SET DATA TYPE text;--> statement-breakpoint
ALTER TABLE "rsvps" ALTER COLUMN "dietary_needs" SET DEFAULT '{}'::text;--> statement-breakpoint
ALTER TABLE "rsvps" ALTER COLUMN "partner_dietary_needs" SET DATA TYPE text;--> statement-breakpoint
ALTER TABLE "rsvps" ALTER COLUMN "partner_dietary_needs" SET DEFAULT '{}'::text;--> statement-breakpoint
DROP TYPE "public"."dietary_need";--> statement-breakpoint
CREATE TYPE "public"."dietary_need" AS ENUM('vegetarian', 'vegan', 'pescatarian', 'gluten_free', 'nut_allergy');--> statement-breakpoint
ALTER TABLE "rsvps" ALTER COLUMN "dietary_needs" SET DEFAULT '{}'::"public"."dietary_need"[];--> statement-breakpoint
ALTER TABLE "rsvps" ALTER COLUMN "dietary_needs" SET DATA TYPE "public"."dietary_need"[] USING "dietary_needs"::"public"."dietary_need"[];--> statement-breakpoint
ALTER TABLE "rsvps" ALTER COLUMN "partner_dietary_needs" SET DEFAULT '{}'::"public"."dietary_need"[];--> statement-breakpoint
ALTER TABLE "rsvps" ALTER COLUMN "partner_dietary_needs" SET DATA TYPE "public"."dietary_need"[] USING "partner_dietary_needs"::"public"."dietary_need"[];--> statement-breakpoint
ALTER TABLE "guests" ALTER COLUMN "phone" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "guests" ADD COLUMN "nickname" text;--> statement-breakpoint
ALTER TABLE "guest_links" ADD CONSTRAINT "guest_links_guest_id_guests_id_fk" FOREIGN KEY ("guest_id") REFERENCES "public"."guests"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guest_links" ADD CONSTRAINT "guest_links_linked_id_guests_id_fk" FOREIGN KEY ("linked_id") REFERENCES "public"."guests"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "guest_links_linked_id_idx" ON "guest_links" USING btree ("linked_id");--> statement-breakpoint
INSERT INTO "guest_links" ("guest_id", "linked_id")
SELECT "partner_of", "id" FROM "guests" WHERE "partner_of" IS NOT NULL;--> statement-breakpoint
-- This used to mean any +1. Now it's only for one who isn't on the guest list.
UPDATE "guests" SET "is_primary" = false WHERE "id" IN (SELECT "guest_id" FROM "guest_links");
