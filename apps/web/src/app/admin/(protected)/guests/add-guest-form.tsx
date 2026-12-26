"use client";

import { useActionState } from "react";
import { addGuest } from "../actions";

export function AddGuestForm() {
  const [state, action, pending] = useActionState(addGuest, { error: null });
  return (
    <form action={action} className="mb-8 flex flex-wrap items-end gap-3">
      <label className="grid gap-1 text-sm font-medium">
        Name
        <input name="name" required className="field" />
      </label>
      <label className="grid gap-1 text-sm font-medium">
        Nickname (optional)
        <input name="nickname" maxLength={200} className="field" />
      </label>
      <label className="grid gap-1 text-sm font-medium">
        Mobile (optional)
        <input name="phone" type="tel" className="field" />
      </label>
      <button disabled={pending} className="button">
        Add guest
      </button>
      {state.error && (
        <p role="alert" className="w-full text-burgundy">
          {state.error}
        </p>
      )}
    </form>
  );
}
