import {
  and,
  count,
  db,
  desc,
  eq,
  guests,
  isNotNull,
  isNull,
  smsBroadcasts,
  smsMessages,
  smsReplies,
} from "@wedding/db";
import Link from "next/link";
import { requireAdmin } from "@/server/require-admin";
import { Composer } from "./composer";

export default async function MessagesPage() {
  await requireAdmin();
  const [recipients, broadcasts, replies, withoutNumber] = await Promise.all([
    db
      .select({ id: guests.id, name: guests.name })
      .from(guests)
      .where(and(isNotNull(guests.phone), isNull(guests.smsOptedOutAt)))
      .orderBy(guests.name),
    db
      .select({
        id: smsBroadcasts.id,
        body: smsBroadcasts.body,
        createdAt: smsBroadcasts.createdAt,
        recipientCount: count(smsMessages.id),
      })
      .from(smsBroadcasts)
      .leftJoin(smsMessages, eq(smsMessages.broadcastId, smsBroadcasts.id))
      .groupBy(smsBroadcasts.id)
      .orderBy(desc(smsBroadcasts.createdAt)),
    db
      .select({
        id: smsReplies.id,
        body: smsReplies.body,
        fromPhone: smsReplies.fromPhone,
        guestName: guests.name,
      })
      .from(smsReplies)
      .leftJoin(guests, eq(guests.id, smsReplies.guestId))
      .orderBy(desc(smsReplies.receivedAt))
      .limit(50),
    db.$count(guests, isNull(guests.phone)),
  ]);

  return (
    <>
      <h1 className="mb-6 text-3xl font-bold">Messages</h1>
      {process.env.SMS_DRIVER === "console" && (
        <p className="mb-6 bg-sage px-4 py-3">
          Test mode: texts are written to the server log and not sent.
        </p>
      )}
      <Composer broadcastId={crypto.randomUUID()} recipients={recipients} />
      {withoutNumber > 0 && (
        <p className="mt-4 text-ink/70">
          {withoutNumber === 1 ? "1 guest has" : `${withoutNumber} guests have`} no mobile number,
          so they can't be texted.
        </p>
      )}

      <h2 className="mb-3 mt-12 text-xl font-bold">Sent</h2>
      {broadcasts.length === 0 && <p>Nothing sent yet.</p>}
      <ul className="divide-y divide-ink/20">
        {broadcasts.map((broadcast) => (
          <li key={broadcast.id}>
            <Link
              href={`/admin/messages/${broadcast.id}`}
              className="flex gap-4 py-3 hover:underline"
            >
              <span className="min-w-0 flex-1 truncate">{broadcast.body}</span>
              <span className="text-ink/70">
                {broadcast.recipientCount} {broadcast.recipientCount === 1 ? "guest" : "guests"}
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <h2 className="mb-3 mt-12 text-xl font-bold">Replies</h2>
      {replies.length === 0 && <p>No replies yet.</p>}
      <ul className="divide-y divide-ink/20">
        {replies.map((reply) => (
          <li key={reply.id} className="py-3">
            <span className="font-medium">{reply.guestName ?? reply.fromPhone}</span>
            <p className="whitespace-pre-wrap break-words">{reply.body}</p>
          </li>
        ))}
      </ul>
    </>
  );
}
