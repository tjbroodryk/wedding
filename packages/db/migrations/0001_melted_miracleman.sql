CREATE TABLE "rsvps" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"phone" text NOT NULL,
	"attending" boolean NOT NULL,
	"party_size" integer NOT NULL,
	"party_names" text,
	"dietary" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "wedding_details" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"wedding_date" date,
	"venue_name" text,
	"venue_address" text,
	"schedule" text,
	"travel" text,
	"stay" text,
	"dress_code" text,
	"gifts" text,
	"questions" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "rsvps_phone_created_at_idx" ON "rsvps" USING btree ("phone","created_at");