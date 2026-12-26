import {
  and,
  db,
  eq,
  guests,
  inArray,
  isNotNull,
  isNull,
  smsBroadcasts,
  smsMessages,
  sql,
} from "@wedding/db";
import { createSmsSender, type SmsSender } from "@wedding/sms";
import { appUrl } from "./app-url";

const BATCH_SIZE = 10;

/**
 * Writes a broadcast and one outbox row per guest. Sends nothing.
 * The caller picks `id`, so submitting the same form twice creates one broadcast.
 * Returns how many guests it will go to.
 */
export async function createBroadcast(input: {
  id: string;
  body: string;
  guestIds: string[];
  createdBy: string;
}): Promise<number> {
  return db.transaction(async (tx) => {
    const recipients = await tx
      .select({ id: guests.id, phone: guests.phone })
      .from(guests)
      .where(
        and(
          inArray(guests.id, input.guestIds),
          isNotNull(guests.phone),
          isNull(guests.smsOptedOutAt),
        ),
      );
    if (recipients.length === 0) return 0;

    const inserted = await tx
      .insert(smsBroadcasts)
      .values({ id: input.id, body: input.body, createdBy: input.createdBy })
      .onConflictDoNothing()
      .returning({ id: smsBroadcasts.id });
    if (inserted.length > 0) {
      await tx.insert(smsMessages).values(
        recipients.map((guest) => ({
          broadcastId: input.id,
          guestId: guest.id,
          toPhone: guest.phone!,
        })),
      );
    }
    return recipients.length;
  });
}

/**
 * Sends everything still queued for a broadcast. Safe to run twice at once or to
 * re-run after a crash: each row is claimed before sending, so nobody gets two texts.
 */
export async function deliverBroadcast(broadcastId: string): Promise<void> {
  const send = createSmsSender();
  const [broadcast] = await db
    .select({ body: smsBroadcasts.body })
    .from(smsBroadcasts)
    .where(eq(smsBroadcasts.id, broadcastId));
  if (!broadcast) return;

  while (true) {
    const claimed = await claimBatch(broadcastId);
    if (claimed.length === 0) return;
    await Promise.all(claimed.map((message) => deliver(send, message, broadcast.body)));
  }
}

/** Puts rejected messages back in the queue. Skips guests who have opted out or been removed. */
export async function requeueFailed(broadcastId: string): Promise<void> {
  const reachable = db.select({ id: guests.id }).from(guests).where(isNull(guests.smsOptedOutAt));
  await db
    .update(smsMessages)
    .set({ status: "queued", error: null, twilioSid: null })
    .where(
      and(
        eq(smsMessages.broadcastId, broadcastId),
        eq(smsMessages.status, "failed"),
        inArray(smsMessages.guestId, reachable),
      ),
    );
}

type ClaimedMessage = { id: string; toPhone: string; guestId: string | null };

function claimBatch(broadcastId: string): Promise<ClaimedMessage[]> {
  const next = db
    .select({ id: smsMessages.id })
    .from(smsMessages)
    .where(and(eq(smsMessages.broadcastId, broadcastId), eq(smsMessages.status, "queued")))
    .limit(BATCH_SIZE)
    .for("update", { skipLocked: true });
  return db
    .update(smsMessages)
    .set({ status: "sending" })
    .where(inArray(smsMessages.id, next))
    .returning({ id: smsMessages.id, toPhone: smsMessages.toPhone, guestId: smsMessages.guestId });
}

async function deliver(send: SmsSender, message: ClaimedMessage, body: string): Promise<void> {
  const result = await send({
    to: message.toPhone,
    body,
    statusCallback: appUrl(`/api/twilio/status?messageId=${message.id}`),
  });
  const thisMessage = eq(smsMessages.id, message.id);

  switch (result.outcome) {
    case "accepted":
      await db
        .update(smsMessages)
        .set({
          twilioSid: result.sid,
          // A delivery report can arrive before this runs, so don't overwrite one.
          status: sql`case when ${smsMessages.status} = 'sending' then 'sent' else ${smsMessages.status} end`,
        })
        .where(thisMessage);
      return;
    case "rejected":
      await db
        .update(smsMessages)
        .set({ status: "failed", error: result.error })
        .where(thisMessage);
      if (result.optedOut && message.guestId) {
        await db
          .update(guests)
          .set({ smsOptedOutAt: new Date() })
          .where(eq(guests.id, message.guestId));
      }
      return;
    case "unknown":
      await db
        .update(smsMessages)
        .set({ status: "unconfirmed", error: result.error })
        .where(and(thisMessage, eq(smsMessages.status, "sending")));
      return;
  }
}
