import twilio from "twilio";

/**
 * Reads a Twilio webhook, or returns null if the signature doesn't match.
 * `url` must be the exact public URL Twilio called, including the query string.
 */
export async function readTwilioWebhook(
  request: Request,
  url: string,
): Promise<Record<string, string> | null> {
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const signature = request.headers.get("x-twilio-signature");
  if (!authToken || !signature) return null;

  const params = Object.fromEntries(new URLSearchParams(await request.text()));
  return twilio.validateRequest(authToken, signature, url, params) ? params : null;
}
