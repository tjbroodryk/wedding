import { db, eq, guests, smsReplies } from "@wedding/db";
import { parseOptKeyword, readTwilioWebhook } from "@wedding/sms";
import { appUrl } from "@/server/app-url";

/** Twilio calls this when a guest texts back. */
export async function POST(request: Request) {
  const { pathname, search } = new URL(request.url);
  const params = await readTwilioWebhook(request, appUrl(pathname + search));
  if (!params) return new Response("Invalid signature", { status: 403 });

  const { From: from, Body: body = "", MessageSid: twilioSid } = params;
  if (!from || !twilioSid) return new Response("Missing fields", { status: 400 });

  const [guest] = await db.select({ id: guests.id }).from(guests).where(eq(guests.phone, from));
  await db
    .insert(smsReplies)
    .values({ guestId: guest?.id, fromPhone: from, body, twilioSid })
    .onConflictDoNothing();

  const keyword = parseOptKeyword(body);
  if (guest && keyword) {
    await db
      .update(guests)
      .set({ smsOptedOutAt: keyword === "opt-out" ? new Date() : null })
      .where(eq(guests.id, guest.id));
  }

  // An empty TwiML response means "don't auto-reply".
  return new Response("<Response/>", { headers: { "content-type": "text/xml" } });
}
