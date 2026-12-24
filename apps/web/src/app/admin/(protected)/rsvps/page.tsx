import { db, desc, guests, rsvps } from "@wedding/db";
import { requireAdmin } from "@/server/require-admin";

export default async function RsvpsPage() {
  await requireAdmin();
  const [latest, guestList] = await Promise.all([
    // People can reply more than once. Only the newest answer for each number counts.
    db.selectDistinctOn([rsvps.phone]).from(rsvps).orderBy(rsvps.phone, desc(rsvps.createdAt)),
    db.select({ name: guests.name, phone: guests.phone }).from(guests).orderBy(guests.name),
  ]);
  latest.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

  const invited = new Set(guestList.map((guest) => guest.phone));
  const replied = new Set(latest.map((rsvp) => rsvp.phone));
  const waitingOn = guestList.filter((guest) => !replied.has(guest.phone));
  const headcount = latest.reduce((total, rsvp) => total + rsvp.partySize, 0);
  const declined = latest.filter((rsvp) => !rsvp.attending).length;

  return (
    <>
      <h1 className="mb-2 text-3xl font-bold">RSVPs</h1>
      <p className="mb-6">
        {headcount} coming, {declined} declined, {waitingOn.length} on the guest list still to reply.
      </p>
      {latest.length === 0 && <p>No replies yet.</p>}
      <ul className="divide-y divide-ink/20">
        {latest.map((rsvp) => (
          <li key={rsvp.id} className="py-3">
            <div className="flex flex-wrap gap-x-4">
              <span className="font-medium">{rsvp.name}</span>
              <span className="tabular-nums text-ink/70">{rsvp.phone}</span>
              {!invited.has(rsvp.phone) && (
                <span className="text-sm text-burgundy">Not on the guest list</span>
              )}
              <span className="ml-auto">
                {rsvp.attending ? `Coming, party of ${rsvp.partySize}` : "Can't come"}
              </span>
            </div>
            {rsvp.partyNames && <p className="break-words">With: {rsvp.partyNames}</p>}
            {rsvp.dietary && <p className="break-words">Dietary: {rsvp.dietary}</p>}
          </li>
        ))}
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
