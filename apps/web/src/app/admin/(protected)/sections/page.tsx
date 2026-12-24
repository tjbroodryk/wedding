import { db, weddingDetails } from "@wedding/db";
import type { PhotoSection } from "@/photos";
import { loadEditablePhotos } from "@/server/photos";
import { requireAdmin } from "@/server/require-admin";
import { PhotoEditor } from "./photo-editor";
import { type Field, SectionForm } from "./section-form";

type DetailField = Exclude<keyof typeof weddingDetails.$inferSelect, "id" | "updatedAt">;
type Section = {
  title: string;
  photos?: PhotoSection;
  fields: readonly (Omit<Field, "name" | "value"> & { name: DetailField })[];
};

/** In the order they appear on the site. */
const SECTIONS: readonly Section[] = [
  {
    title: "The venue",
    photos: "venue",
    fields: [
      { name: "weddingDate", label: "Date", type: "date" },
      { name: "venueName", label: "Name" },
      { name: "venueAddress", label: "Address", rows: 3 },
    ],
  },
  {
    title: "The day",
    photos: "day",
    fields: [
      { name: "arrivalTime", label: "Arrive by, such as 13:30" },
      {
        name: "schedule",
        label: "Timings. One event per line with the time first, such as 14:00 Ceremony",
        rows: 6,
      },
    ],
  },
  {
    title: "Where to stay",
    photos: "stay",
    fields: [{ name: "stay", label: "Places to stay", rows: 6 }],
  },
  {
    title: "Getting there",
    photos: "transport",
    fields: [{ name: "travel", label: "Directions and transport", rows: 6 }],
  },
  {
    title: "FAQs",
    fields: [
      { name: "dressCode", label: "What to wear", rows: 2 },
      { name: "questions", label: "Anything else", rows: 4 },
    ],
  },
  {
    title: "Gifts",
    photos: "gifts",
    fields: [{ name: "gifts", label: "Says no gifts if you leave it empty", rows: 3 }],
  },
];

export default async function SectionsPage() {
  await requireAdmin();
  const [[details], photos] = await Promise.all([
    db.select().from(weddingDetails).limit(1),
    loadEditablePhotos(),
  ]);

  return (
    <>
      <h1 className="mb-2 text-3xl font-bold">Sections</h1>
      <p className="mb-8">
        Everyone on the guest list can see these. Leave a box empty until you know the answer.
      </p>
      <div className="grid gap-10">
        {SECTIONS.map((section) => (
          <section
            key={section.title}
            aria-label={section.title}
            className="grid content-start gap-x-10 gap-y-6 border-t-2 border-ink pt-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]"
          >
            <h2 className="text-xl font-bold lg:col-span-2">{section.title}</h2>
            <SectionForm
              fields={section.fields.map((field) => ({
                ...field,
                value: details?.[field.name] ?? "",
              }))}
            />
            {section.photos && (
              <PhotoEditor section={section.photos} photos={photos[section.photos]} />
            )}
          </section>
        ))}
      </div>
    </>
  );
}
