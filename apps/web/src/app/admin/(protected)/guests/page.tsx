import { db, guests } from "@wedding/db";
import { requireAdmin } from "@/server/require-admin";
import { removeGuest, setRepliesFor } from "../actions";
import { AddGuestForm } from "./add-guest-form";

export default async function GuestsPage() {
  await requireAdmin();
  const allGuests = await db.select().from(guests).orderBy(guests.name);
  const nameOf = new Map(allGuests.map((guest) => [guest.id, guest.name]));
  const free = allGuests.filter((guest) => !guest.isPrimary && !guest.partnerOf);

  return (
    <>
      <h1 className="mb-6 text-3xl font-bold">Guests ({allGuests.length})</h1>
      <AddGuestForm />
      <p className="mb-4 max-w-prose text-ink/70">
        Guests RSVP with their mobile number. A primary guest can also reply for their partner.
      </p>
      {allGuests.length === 0 ? (
        <p>No guests yet. Add the first one above.</p>
      ) : (
        <ul className="divide-y divide-ink/20">
          {allGuests.map((guest) => (
            <li key={guest.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
              <span className="font-medium">{guest.name}</span>
              <span className="tabular-nums text-ink/70">{guest.phone}</span>
              {guest.smsOptedOutAt && <span className="text-sm text-burgundy">Opted out of texts</span>}
              {guest.isPrimary && <span className="bg-sage px-2 text-sm">Primary</span>}
              {guest.partnerOf ? (
                <span className="text-sm">Partner of {nameOf.get(guest.partnerOf)}</span>
              ) : (
                <RepliesFor
                  guest={guest}
                  partner={allGuests.find((other) => other.partnerOf === guest.id)}
                  free={free.filter((other) => other.id !== guest.id)}
                />
              )}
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

type Guest = typeof guests.$inferSelect;

function RepliesFor({ guest, partner, free }: { guest: Guest; partner?: Guest; free: Guest[] }) {
  const current = partner?.id ?? (guest.isPrimary ? "unlisted" : "self");
  return (
    <form action={setRepliesFor.bind(null, guest.id)} className="flex items-center gap-2 text-sm">
      <label className="flex items-center gap-2">
        Replies for
        {/* The key resets the choice after saving, so it always shows what's stored. */}
        <select key={current} name="repliesFor" defaultValue={current} className="field py-1! text-sm!">
          <option value="self">Just themselves</option>
          <option value="unlisted">Themselves and a partner not on this list</option>
          {[...(partner ? [partner] : []), ...free].map((other) => (
            <option key={other.id} value={other.id}>
              Themselves and {other.name}
            </option>
          ))}
        </select>
      </label>
      <button className="underline" aria-label={`Save who ${guest.name} replies for`}>
        Save
      </button>
    </form>
  );
}
