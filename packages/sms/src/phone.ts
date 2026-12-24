import { parsePhoneNumberFromString, type CountryCode } from "libphonenumber-js";

/** Numbers typed without a country code are read as belonging to this country. */
const DEFAULT_COUNTRY: CountryCode = "GB";

/** Returns the number in E.164 form, or null if it isn't a valid phone number. */
export function normalizePhone(input: string): string | null {
  const parsed = parsePhoneNumberFromString(input, DEFAULT_COUNTRY);
  return parsed?.isValid() ? parsed.number : null;
}
