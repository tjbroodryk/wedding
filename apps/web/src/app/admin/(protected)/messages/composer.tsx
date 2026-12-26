"use client";

import { useActionState, useState } from "react";
import { sendBroadcast } from "../actions";

type Recipient = { id: string; name: string };

export function Composer({ broadcastId, recipients }: { broadcastId: string; recipients: Recipient[] }) {
  const [state, action, pending] = useActionState(sendBroadcast, { error: null });
  const [body, setBody] = useState("");
  const [selected, setSelected] = useState(() => new Set(recipients.map((guest) => guest.id)));

  if (recipients.length === 0) return <p>Add a guest with a mobile number before sending a message.</p>;

  function toggle(id: string) {
    const next = new Set(selected);
    if (!next.delete(id)) next.add(id);
    setSelected(next);
  }

  const allSelected = selected.size === recipients.length;
  return (
    <form action={action} className="grid max-w-3xl gap-5">
      <input type="hidden" name="id" value={broadcastId} />
      <label className="grid gap-1 text-sm font-medium">
        Message
        <textarea
          name="body"
          required
          rows={4}
          maxLength={1000}
          value={body}
          onChange={(event) => setBody(event.target.value)}
          className="field"
        />
        <span className="font-normal text-ink/70">
          {body.length} characters. Texts over 160 (or 70 with emoji) are charged as several.
        </span>
      </label>

      <fieldset>
        <legend className="mb-2 text-sm font-medium">Send to</legend>
        <button
          type="button"
          className="mb-2 text-sm underline"
          onClick={() => setSelected(new Set(allSelected ? [] : recipients.map((guest) => guest.id)))}
        >
          {allSelected ? "Clear all" : "Select all"}
        </button>
        <div className="grid max-h-64 gap-1 overflow-y-auto sm:grid-cols-3">
          {recipients.map((guest) => (
            <label key={guest.id} className="flex items-center gap-2">
              <input
                type="checkbox"
                name="guestIds"
                value={guest.id}
                checked={selected.has(guest.id)}
                onChange={() => toggle(guest.id)}
              />
              {guest.name}
            </label>
          ))}
        </div>
      </fieldset>

      {state.error && (
        <p role="alert" className="text-burgundy">
          {state.error}
        </p>
      )}
      <button disabled={pending || selected.size === 0} className="button justify-self-start">
        Text {selected.size} {selected.size === 1 ? "guest" : "guests"}
      </button>
    </form>
  );
}
