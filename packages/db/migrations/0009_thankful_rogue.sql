ALTER TABLE "wedding_details" ADD COLUMN "faqs" jsonb;--> statement-breakpoint
UPDATE "wedding_details" SET "faqs" = jsonb_build_array(
  jsonb_build_object('question', 'Can we bring the kids?', 'answer', 'We love your little ones, but this is a day for the grown-ups.'),
  jsonb_build_object('question', 'Can I bring a plus one?', 'answer', 'Only if your invitation includes one. Your RSVP will ask for their name if it does.'),
  jsonb_build_object('question', 'What should I wear?', 'answer', coalesce("dress_code", 'Something you can dance in'))
) || CASE WHEN "questions" IS NULL THEN '[]'::jsonb
  ELSE jsonb_build_array(jsonb_build_object('question', 'Anything else?', 'answer', "questions")) END
WHERE "dress_code" IS NOT NULL OR "questions" IS NOT NULL;
