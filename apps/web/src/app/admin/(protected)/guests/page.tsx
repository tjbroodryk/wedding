import { db, guests } from "@wedding/db";
import { requireAdmin } from "@/server/require-admin";
import { removeGuest } from "../actions";
import { AddGuestForm } from "./add-guest-form";

export default async function GuestsPage() {
  await requireAdmin();
  const allGuests = await db.select().from(guests).orderBy(guests.name);

  return (
    <>
      <h1 className="mb-6 text-3xl font-bold">Guests ({allGuests.length})</h1>
      <AddGuestForm />
      {allGuests.length === 0 ? (
        <p>No guests yet. Add the first one above.</p>
      ) : (
        <ul className="divide-y divide-ink/20">
          {allGuests.map((guest) => (
            <li key={guest.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
              <span className="font-medium">{guest.name}</span>
              <span className="tabular-nums text-ink/70">{guest.phone}</span>
              {guest.smsOptedOutAt && <span className="text-sm text-burgundy">Opted out of texts</span>}
              <form action={removeGuest.bind(null, guest.id)} className="ml-auto">
                <button className="text-sm underline" aria-label={`Remove ${guest.name}`}>
                  Remove
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
