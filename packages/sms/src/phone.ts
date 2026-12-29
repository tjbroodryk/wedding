import { type CountryCode, getCountries, parsePhoneNumberFromString } from "libphonenumber-js";

/** Numbers typed without a country code are read as belonging to this country. */
const DEFAULT_COUNTRY: CountryCode = "GB";

/**
 * Returns the number in E.164 form, or null if it isn't a valid phone number. Without a country
 * code it's read as being from the same country as `near`, if that fits, and then the default one.
 */
export function normalizePhone(input: string, near?: string | null): string | null {
  const nearby = near ? parsePhoneNumberFromString(near)?.country : undefined;
  return (nearby && read(input, nearby)) ?? read(input, DEFAULT_COUNTRY);
}

/**
 * Every number that somebody could mean, in E.164 form, whichever country they're from. Only for
 * finding a number we already have, because most of these belong to strangers.
 */
export function possiblePhones(input: string): string[] {
  const readings = getCountries().map((country) => read(input, country));
  // A country code typed without its plus.
  readings.push(read(`+${input}`, DEFAULT_COUNTRY));
  return [...new Set(readings.filter((phone) => phone !== null))];
}

function read(input: string, country: CountryCode): string | null {
  const parsed = parsePhoneNumberFromString(input, country);
  return parsed?.isValid() ? parsed.number : null;
}
