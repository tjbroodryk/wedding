import { listNames } from "./list-names";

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
  /** With everyone else who's coming. */
  togetherComing: (others: readonly string[]) => [
    `We're so excited to see ${listNames(["you", ...others])}`,
    `Hope ${listNames(["you", ...others])} are hyped`,
    `Dancing will be done... by ${listNames(["you", ...others])}`,
    `Fred's saving a spritz for ${listNames(["you", ...others])}`,
    `Tell ${listNames(others)} to start stretching`,
    `${listNames(["You", ...others])}? What a line-up`,
  ],
  onlyOthersComing: (others: readonly string[]) => [
    `We'll miss you, but can't wait to see ${listNames(others)}`,
    `We'll look after ${listNames(others)} for you`,
    ...(others.length === 1 ? [`${others[0]} will have to dance for two`] : []),
  ],
  notComing: [
    "We're sorry you can't make it",
    "We'll raise a spritz to you",
    "We'll save you a dance for another day",
  ],
};
