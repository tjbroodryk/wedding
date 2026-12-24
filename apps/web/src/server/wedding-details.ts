import { db, type Faq, weddingDetails } from "@wedding/db";
import { connection } from "next/server";

const DATE_FORMAT = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

/** Shown until the list is first saved in the admin portal, where they can be changed. */
export const STARTING_FAQS: readonly Faq[] = [
  {
    question: "Can we bring the kids?",
    answer: "We love your little ones, but this is a day for the grown-ups.",
  },
  {
    question: "Can I bring a plus one?",
    answer: "Only if your invitation includes one. Your RSVP will ask for their name if it does.",
  },
  { question: "What should I wear?", answer: "Something you can dance in" },
];

/** What the public site shows, with a stand-in for anything not decided yet. */
export async function getWeddingDetails() {
  // Read on every visit, so a change in the admin portal shows up straight away.
  await connection();
  const [details] = await db.select().from(weddingDetails).limit(1);
  const later = "Details to follow";

  return {
    date: details?.weddingDate
      ? DATE_FORMAT.format(new Date(details.weddingDate))
      : "Date to be confirmed",
    venue: {
      name: details?.venueName ?? "A barn in the Derbyshire countryside",
      address: details?.venueAddress ?? null,
      email: details?.venueEmail ?? null,
      phone: details?.venuePhone ?? null,
      what3words: details?.venueWhat3words ?? null,
      mapUrl: details?.venueMapUrl ?? null,
    },
    arrivalTime: details?.arrivalTime ?? null,
    timeline: parseTimeline(details?.schedule ?? ""),
    stay: details?.stay ?? later,
    travel: details?.travel ?? later,
    gifts: details?.gifts ?? "No gifts, please. Having you there is all we want.",
    faqs: (details?.faqs ?? STARTING_FAQS).filter(({ answer }) => answer),
  };
}

/** One event per line, with the time first: "14:00 Ceremony". */
function parseTimeline(schedule: string) {
  return schedule
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [, time, event] =
        /^(\d{1,2}(?:[:.]\d{2})?\s*(?:am|pm)?)(?:\s*[-–]\s*|\s+)(.+)$/i.exec(line) ?? [];
      return { time: time?.trim() ?? null, event: event ?? line };
    });
}
