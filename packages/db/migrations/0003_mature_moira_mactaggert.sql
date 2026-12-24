ALTER TABLE "rsvps" ALTER COLUMN "guest_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "guests" ADD COLUMN "is_primary" boolean DEFAULT false NOT NULL;--> statement-breakpoint
UPDATE "guests" SET "is_primary" = true WHERE "id" IN (SELECT "guest_id" FROM "rsvps" WHERE "partner_name" IS NOT NULL);--> statement-breakpoint
ALTER TABLE "guests" ADD COLUMN "partner_of" uuid;--> statement-breakpoint
ALTER TABLE "guests" ADD CONSTRAINT "guests_partner_of_guests_id_fk" FOREIGN KEY ("partner_of") REFERENCES "public"."guests"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rsvps" ADD CONSTRAINT "rsvps_guest_id_guests_id_fk" FOREIGN KEY ("guest_id") REFERENCES "public"."guests"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rsvps" ADD CONSTRAINT "rsvps_sent_by_guests_id_fk" FOREIGN KEY ("sent_by") REFERENCES "public"."guests"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "rsvps_guest_id_created_at_idx" ON "rsvps" USING btree ("guest_id","created_at");--> statement-breakpoint
ALTER TABLE "guests" ADD CONSTRAINT "guests_partner_of_unique" UNIQUE("partner_of");