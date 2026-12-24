/** Builds a URL on the site's public origin, which is what Twilio calls and signs. */
export function appUrl(path: string): string {
  const origin = process.env.APP_URL;
  if (!origin) throw new Error("APP_URL is not set");
  return new URL(path, origin).toString();
}
