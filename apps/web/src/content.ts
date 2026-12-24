/** Words that rarely change. The date, venue and guest information come from the database. */
export const content = {
  names: ["TJ", "Jo"],
  tagline: "are getting married",
} as const;

/** Lines for the letter once a guest has replied. They see a different one on each visit. */
export const replyNotes = {
  coming: [
    "We're so excited to see you",
    "Hope you're hyped",
    "Dancing will be done... by you",
    "Start stretching now",
    "Fred's saving you a spritz",
    "You again? We love it",
    "Practise your happy crying",
    "No backing out now",
  ],
  bothComing: (partner: string) => [
    `We're so excited to see you and ${partner}`,
    `Hope you and ${partner} are hyped`,
    `Dancing will be done... by you and ${partner}`,
    `Fred's saving a spritz for you and ${partner}`,
    `Tell ${partner} to start stretching`,
    `You and ${partner}? What a line-up`,
  ],
  onlyPartnerComing: (partner: string) => [
    `We'll miss you, but can't wait to see ${partner}`,
    `We'll look after ${partner} for you`,
    `${partner} will have to dance for two`,
  ],
  notComing: [
    "We're sorry you can't make it",
    "We'll raise a spritz to you",
    "We'll save you a dance for another day",
  ],
};
