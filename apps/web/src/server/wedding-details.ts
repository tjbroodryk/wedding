import { db, weddingDetails } from "@wedding/db";
import { connection } from "next/server";

const DATE_FORMAT = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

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
    venueName: details?.venueName ?? "A barn in the Derbyshire countryside",
    venueAddress: details?.venueAddress ?? null,
    info: [
      { title: "Order of the day", body: details?.schedule ?? later },
      { title: "Getting there", body: details?.travel ?? later },
      { title: "Where to stay", body: details?.stay ?? later },
      { title: "What to wear", body: details?.dressCode ?? "Something you can dance in" },
      { title: "Gifts", body: details?.gifts ?? later },
      { title: "Questions", body: details?.questions ?? later },
    ],
  };
}
