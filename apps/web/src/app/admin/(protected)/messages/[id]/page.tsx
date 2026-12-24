import { db, eq, guests, smsBroadcasts, smsMessages, type smsStatus } from "@wedding/db";
import { notFound } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/server/require-admin";
import { resumeBroadcast } from "../../actions";
import { AutoRefresh } from "./auto-refresh";

const STATUS_LABEL: Record<(typeof smsStatus.enumValues)[number], string> = {
  queued: "Waiting",
  sending: "Sending",
  sent: "Sent",
  delivered: "Delivered",
  failed: "Failed",
  unconfirmed: "Unclear, check Twilio before resending",
};

export default async function BroadcastPage({ params }: PageProps<"/admin/messages/[id]">) {
  await requireAdmin();
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) notFound();

  const [[broadcast], messages] = await Promise.all([
    db.select().from(smsBroadcasts).where(eq(smsBroadcasts.id, id.data)),
    db
      .select({
        id: smsMessages.id,
        status: smsMessages.status,
        error: smsMessages.error,
        toPhone: smsMessages.toPhone,
        guestName: guests.name,
      })
      .from(smsMessages)
      .leftJoin(guests, eq(guests.id, smsMessages.guestId))
      .where(eq(smsMessages.broadcastId, id.data))
      .orderBy(guests.name),
  ]);
  if (!broadcast) notFound();

  const hasQueued = messages.some((message) => message.status === "queued");
  const hasFailed = messages.some((message) => message.status === "failed");
  const inProgress = messages.some((message) => ["queued", "sending", "sent"].includes(message.status));

  return (
    <>
      {inProgress && <AutoRefresh />}
      <h1 className="mb-4 text-3xl font-bold">Message</h1>
      <p className="mb-6 whitespace-pre-wrap break-words bg-white px-4 py-3">{broadcast.body}</p>

      <div className="mb-4 flex gap-3">
        {hasQueued && (
          <form action={resumeBroadcast.bind(null, broadcast.id, false)}>
            <button className="button">Resume sending</button>
          </form>
        )}
        {hasFailed && (
          <form action={resumeBroadcast.bind(null, broadcast.id, true)}>
            <button className="button">Retry failed</button>
          </form>
        )}
      </div>

      <ul className="divide-y divide-ink/20">
        {messages.map((message) => (
          <li key={message.id} className="flex flex-wrap gap-x-4 py-3">
            <span className="font-medium">{message.guestName ?? message.toPhone}</span>
            <span className="ml-auto">{STATUS_LABEL[message.status]}</span>
            {message.error && <span className="w-full text-sm text-burgundy">{message.error}</span>}
          </li>
        ))}
      </ul>
    </>
  );
}
