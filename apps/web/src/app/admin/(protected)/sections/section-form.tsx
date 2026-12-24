"use client";

import { type FormEvent, useState, useTransition } from "react";
import { saveSection } from "../actions";

export type Field = {
  name: string;
  label: string;
  value: string;
  type?: "date";
  /** Makes it a bigger box with this many lines. */
  rows?: number;
};

export function SectionForm({ fields }: { fields: readonly Field[] }) {
  const [saving, startSaving] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    startSaving(async () => {
      try {
        setMessage((await saveSection(values)).error ?? "Saved");
      } catch {
        setMessage("That didn't save. Please try again.");
      }
    });
  }

  return (
    <form
      onSubmit={save}
      onChange={() => setMessage(null)}
      className="grid content-start gap-4 text-sm font-medium"
    >
      {fields.map(({ name, label, value, type, rows }) => (
        <label key={name} className="grid gap-1">
          {label}
          {rows ? (
            <textarea
              name={name}
              rows={rows}
              maxLength={10_000}
              defaultValue={value}
              className="field"
            />
          ) : (
            <input
              name={name}
              type={type}
              maxLength={10_000}
              defaultValue={value}
              className="field"
            />
          )}
        </label>
      ))}
      <div className="flex items-center gap-4">
        <button disabled={saving} className="button">
          {saving ? "Saving" : "Save"}
        </button>
        <span role="status">{message}</span>
      </div>
    </form>
  );
}
