import { db, weddingDetails } from "@wedding/db";
import { requireAdmin } from "@/server/require-admin";
import { saveDetails } from "../actions";

const INFO_FIELDS = [
  { name: "arrivalTime", label: "Arrive by, such as 13:30", rows: 1 },
  {
    name: "schedule",
    label: "The day. One event per line with the time first, such as 14:00 Ceremony",
    rows: 6,
  },
  { name: "stay", label: "Where to stay", rows: 4 },
  { name: "travel", label: "Getting there", rows: 4 },
  { name: "dressCode", label: "What to wear", rows: 2 },
  { name: "gifts", label: "Gifts. Says no gifts if you leave it empty", rows: 2 },
  { name: "questions", label: "Anything else for the FAQs", rows: 3 },
] as const;

export default async function DetailsPage() {
  await requireAdmin();
  const [details] = await db.select().from(weddingDetails).limit(1);

  return (
    <>
      <h1 className="mb-2 text-3xl font-bold">Wedding details</h1>
      <p className="mb-6">
        Everyone on the guest list can read these. Leave a box empty until you know the answer.
      </p>
      <form action={saveDetails} className="grid max-w-3xl gap-5 text-sm font-medium">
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
        {INFO_FIELDS.map(({ name, label, rows }) => (
          <label key={name} className="grid gap-1">
            {label}
            <textarea
              name={name}
              rows={rows}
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
