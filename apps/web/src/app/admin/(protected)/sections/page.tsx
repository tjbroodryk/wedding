import { db, weddingDetails } from "@wedding/db";
import type { PhotoSection } from "@/photos";
import { loadEditablePhotos } from "@/server/photos";
import { requireAdmin } from "@/server/require-admin";
import { STARTING_FAQS } from "@/server/wedding-details";
import { FaqEditor } from "./faq-editor";
import { PhotoEditor } from "./photo-editor";
import { type Field, SectionForm } from "./section-form";
import { TimingsEditor } from "./timings-editor";

type Details = typeof weddingDetails.$inferSelect;
type DetailField = Exclude<keyof Details, "id" | "updatedAt" | "faqs" | "timings">;
type Section = {
  title: string;
  photos?: PhotoSection;
} & (
  | { fields: readonly (Omit<Field, "name" | "value"> & { name: DetailField })[] }
  /** These have their own list to edit. */
  | { list: "timings" | "faqs" }
);

/** In the order they appear on the site. */
const SECTIONS: readonly Section[] = [
  {
    title: "The venue",
    photos: "venue",
    fields: [
      { name: "weddingDate", label: "Date", type: "date" },
      { name: "venueName", label: "Name" },
      { name: "venueAddress", label: "Address", rows: 3 },
      { name: "venueEmail", label: "Email" },
      { name: "venuePhone", label: "Phone number" },
      { name: "venueWhat3words", label: "what3words" },
      {
        name: "venueMapUrl",
        label: "Google Maps link. Searches for the address if you leave it empty",
      },
    ],
  },
  {
    title: "The day",
    photos: "day",
    list: "timings",
  },
  {
    title: "Where to stay",
    photos: "stay",
    fields: [
      {
        name: "stay",
        label:
          "Places to stay. Start a line with # for a heading that opens and closes, then leave an empty line between places",
        rows: 16,
      },
    ],
  },
  {
    title: "Getting there",
    photos: "transport",
    fields: [{ name: "travel", label: "Directions and transport", rows: 6 }],
  },
  {
    title: "FAQs",
    list: "faqs",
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
            className="grid grid-cols-1 content-start gap-x-10 gap-y-6 border-t-2 border-ink pt-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]"
          >
            <h2 className="text-xl font-bold lg:col-span-2">{section.title}</h2>
            {"fields" in section ? (
              <SectionForm
                fields={section.fields.map((field) => ({
                  ...field,
                  value: details?.[field.name] ?? "",
                }))}
              />
            ) : section.list === "timings" ? (
              <TimingsEditor
                arrivalTime={details?.arrivalTime ?? ""}
                timings={details?.timings ?? []}
              />
            ) : (
              <FaqEditor faqs={details?.faqs ?? STARTING_FAQS} />
            )}
            {section.photos && (
              <PhotoEditor section={section.photos} photos={photos[section.photos]} />
            )}
          </section>
        ))}
      </div>
    </>
  );
}
