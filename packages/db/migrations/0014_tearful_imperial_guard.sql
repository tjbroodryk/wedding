ALTER TABLE "wedding_details" ADD COLUMN "timings" jsonb;--> statement-breakpoint
UPDATE "wedding_details" SET "timings" = (
  SELECT jsonb_agg(
    jsonb_build_object(
      'time', coalesce(lpad(replace(parts[1], '.', ':'), 5, '0'), ''),
      'event', coalesce(parts[3], line)
    ) ORDER BY position
  )
  FROM (
    SELECT btrim(raw, E' \t\r') AS line, position
    FROM regexp_split_to_table("schedule", E'\n') WITH ORDINALITY AS lines(raw, position)
  ) AS trimmed
  CROSS JOIN LATERAL (
    SELECT regexp_match(line, '^(\d{1,2}[:.]\d{2})(\s*[-–]\s*|\s+)(.+)$') AS parts
  ) AS matched
  WHERE line <> ''
)
WHERE "schedule" IS NOT NULL;
