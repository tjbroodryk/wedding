import { loadGuestRows } from "@/server/guest-table";
import { requireAdmin } from "@/server/require-admin";
import { AddGuestForm } from "./add-guest-form";
import { GuestGrid } from "./guest-grid";

export default async function GuestsPage() {
  await requireAdmin();
  const rows = await loadGuestRows();
  const count = (reply: string | null) =>
    rows.filter((row) => row.reply === reply).length;

  return (
    <>
      <h1 className="mb-2 text-3xl font-bold">Guests</h1>
      <p className="mb-6">
        {count("Coming")} coming, {count("Can't come")} declined, {count(null)}{" "}
        still to reply.
      </p>
      <AddGuestForm />
      {rows.length === 0 ? (
        <p>No guests yet. Add the first one above.</p>
      ) : (
        <>
          <p className="mb-3 text-ink/70">
            Double-click a cell to edit it, or move with the arrow keys and
            press Enter. The site calls guests by their nickname if they have
            one. They need a mobile number to open the site themselves, or
            somebody linked to them can RSVP for them.
          </p>
          <GuestGrid rows={rows} />
        </>
      )}
    </>
  );
}
