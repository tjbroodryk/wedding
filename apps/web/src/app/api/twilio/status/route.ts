import { and, db, eq, inArray, smsMessages } from "@wedding/db";
import { readTwilioWebhook } from "@wedding/sms";
import { z } from "zod";
import { appUrl } from "@/server/app-url";

/** Twilio calls this as each text moves from sent to delivered or failed. */
export async function POST(request: Request) {
  const { pathname, search, searchParams } = new URL(request.url);
  const params = await readTwilioWebhook(request, appUrl(pathname + search));
  if (!params) return new Response("Invalid signature", { status: 403 });

  const messageId = z.uuid().safeParse(searchParams.get("messageId"));
  if (!messageId.success) return new Response("Invalid messageId", { status: 400 });
  const thisMessage = eq(smsMessages.id, messageId.data);

  // Reports can arrive out of order, so "sent" must never replace a final status.
  switch (params.MessageStatus) {
    case "sent":
      await db
        .update(smsMessages)
        .set({ status: "sent", twilioSid: params.MessageSid, error: null })
        .where(and(thisMessage, inArray(smsMessages.status, ["sending", "unconfirmed"])));
      break;
    case "delivered":
      await db
        .update(smsMessages)
        .set({ status: "delivered", twilioSid: params.MessageSid, error: null })
        .where(thisMessage);
      break;
    case "failed":
    case "undelivered":
      await db
        .update(smsMessages)
        .set({
          status: "failed",
          twilioSid: params.MessageSid,
          error: `Twilio error ${params.ErrorCode ?? "unknown"}`,
        })
        .where(thisMessage);
      break;
  }
  return new Response(null, { status: 204 });
}
