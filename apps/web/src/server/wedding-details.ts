import { db, type Faq, type Timing, weddingDetails } from "@wedding/db";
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
    now: Date.now(),
    startsAt: details?.weddingDate
      ? ceremonyStart(details.weddingDate, details.timings ?? [])
      : null,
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
    timeline: details?.timings ?? [],
    stay: details?.stay ?? later,
    travel: details?.travel ?? later,
    gifts: details?.gifts ?? "No gifts, please. Having you there is all we want.",
    faqs: (details?.faqs ?? STARTING_FAQS).filter(({ answer }) => answer),
  };
}

/** When the ceremony starts, by the clocks in the UK, or the first timing if none says ceremony. */
function ceremonyStart(date: string, timings: readonly Timing[]): number {
  const { time } = timings.find(({ event }) => /ceremony/i.test(event)) ??
    timings[0] ?? { time: "12:00" };
  // Such as "GMT+01:00" in summer, and only "GMT" in winter.
  const offset = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/London",
    timeZoneName: "longOffset",
  })
    .formatToParts(new Date(`${date}T12:00Z`))
    .find(({ type }) => type === "timeZoneName")!
    .value.replace("GMT", "");
  return Date.parse(`${date}T${time}${offset || "Z"}`);
}
