/** Placeholder copy for the public site. Everything here is meant to be replaced. */
const date = "Date to be confirmed";
const venue = "A barn in the Derbyshire countryside";

export const content = {
  date,
  venue,
  names: ["TJ", "Jo"],
  tagline: "are getting married",
  marquee: ["Eat", "Drink", "Dance", "Cry a bit", "Dance again"],
  details: [
    { title: "When", body: date },
    { title: "Where", body: venue },
    { title: "Wear", body: "Something you can dance in" },
  ],
} as const;
