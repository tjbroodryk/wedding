CREATE TABLE "place_settings" (
	"guest_id" uuid NOT NULL,
	"partner_name" text DEFAULT '' NOT NULL,
	"starter" text,
	"main" text,
	"dessert" text,
	"notes" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "place_settings_guest_id_partner_name_pk" PRIMARY KEY("guest_id","partner_name")
);
--> statement-breakpoint
ALTER TABLE "place_settings" ADD CONSTRAINT "place_settings_guest_id_guests_id_fk" FOREIGN KEY ("guest_id") REFERENCES "public"."guests"("id") ON DELETE cascade ON UPDATE no action;