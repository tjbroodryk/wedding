import { db, weddingDetails } from "@wedding/db";
import { requireAdmin } from "@/server/require-admin";
import { saveDetails } from "../actions";

const INFO_FIELDS = [
  { name: "schedule", label: "Order of the day" },
  { name: "travel", label: "Getting there" },
  { name: "stay", label: "Where to stay" },
  { name: "dressCode", label: "What to wear" },
  { name: "gifts", label: "Gifts" },
  { name: "questions", label: "Questions" },
] as const;

export default async function DetailsPage() {
  await requireAdmin();
  const [details] = await db.select().from(weddingDetails).limit(1);

  return (
    <>
      <h1 className="mb-2 text-3xl font-bold">Wedding details</h1>
      <p className="mb-6">
        Anyone who opens the website can read these. Leave a box empty until you know the answer.
      </p>
      <form action={saveDetails} className="grid gap-5 text-sm font-medium">
        <label className="grid justify-start gap-1">
          Date
          <input
            name="weddingDate"
            type="date"
            defaultValue={details?.weddingDate ?? ""}
            className="field"
          />
        </label>
        <label className="grid gap-1">
          Venue name
          <input
            name="venueName"
            maxLength={2000}
            defaultValue={details?.venueName ?? ""}
            className="field"
          />
        </label>
        <label className="grid gap-1">
          Venue address
          <textarea
            name="venueAddress"
            rows={3}
            maxLength={2000}
            defaultValue={details?.venueAddress ?? ""}
            className="field"
          />
        </label>
        {INFO_FIELDS.map(({ name, label }) => (
          <label key={name} className="grid gap-1">
            {label}
            <textarea
              name={name}
              rows={3}
              maxLength={2000}
              defaultValue={details?.[name] ?? ""}
              className="field"
            />
          </label>
        ))}
        <button className="button justify-self-start">Save details</button>
      </form>
    </>
  );
}
