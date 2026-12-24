CREATE TYPE "public"."dietary_need" AS ENUM('vegetarian', 'vegan', 'pescatarian', 'gluten_free', 'coeliac');--> statement-breakpoint
ALTER TABLE "rsvps" ADD COLUMN "dietary_needs" "dietary_need"[] DEFAULT '{}' NOT NULL;--> statement-breakpoint
ALTER TABLE "rsvps" ADD COLUMN "partner_dietary_needs" "dietary_need"[] DEFAULT '{}' NOT NULL;