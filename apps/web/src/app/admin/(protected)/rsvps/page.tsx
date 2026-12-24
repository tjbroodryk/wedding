import { db, desc, guests, rsvps } from "@wedding/db";
import { requireAdmin } from "@/server/require-admin";

export default async function RsvpsPage() {
  await requireAdmin();
  const [latest, guestList] = await Promise.all([
    // People can reply more than once. Only the newest answer for each guest counts.
    db.selectDistinctOn([rsvps.guestId]).from(rsvps).orderBy(rsvps.guestId, desc(rsvps.createdAt)),
    db.select().from(guests).orderBy(guests.name),
  ]);
  latest.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

  const guestById = new Map(guestList.map((guest) => [guest.id, guest]));
  const replied = new Set(latest.map((rsvp) => rsvp.guestId));
  const waitingOn = guestList.filter((guest) => !replied.has(guest.id));
  const coming = latest.filter((rsvp) => rsvp.attending);
  const headcount = coming.length + coming.filter((rsvp) => rsvp.partnerName).length;

  return (
    <>
      <h1 className="mb-2 text-3xl font-bold">RSVPs</h1>
      <p className="mb-6">
        {headcount} coming, {latest.length - coming.length} declined, {waitingOn.length} on the guest
        list still to reply.
      </p>
      {latest.length === 0 && <p>No replies yet.</p>}
      <ul className="divide-y divide-ink/20">
        {latest.map((rsvp) => {
          const guest = guestById.get(rsvp.guestId);
          const sender = rsvp.sentBy === rsvp.guestId ? null : guestById.get(rsvp.sentBy ?? "");
          return (
            <li key={rsvp.id} className="py-3">
              <div className="flex flex-wrap gap-x-4">
                <span className="font-medium">{guest?.name}</span>
                <span className="tabular-nums text-ink/70">{guest?.phone}</span>
                {sender && <span className="text-sm text-ink/70">Answered by {sender.name}</span>}
                <span className="ml-auto">{rsvp.attending ? "Coming" : "Can't come"}</span>
              </div>
              {rsvp.dietary && <p className="break-words">Dietary: {rsvp.dietary}</p>}
              {rsvp.partnerName && (
                <p className="break-words">
                  Bringing {rsvp.partnerName}
                  {rsvp.partnerDietary && `. Dietary: ${rsvp.partnerDietary}`}
                </p>
              )}
            </li>
          );
        })}
      </ul>
      {waitingOn.length > 0 && (
        <>
          <h2 className="mb-3 mt-12 text-xl font-bold">Still to reply</h2>
          <p>{waitingOn.map((guest) => guest.name).join(", ")}</p>
        </>
      )}
    </>
  );
}
