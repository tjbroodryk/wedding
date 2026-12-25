"use client";

import type { Timing } from "@wedding/db";
import { type FormEvent, useRef, useState, useTransition } from "react";
import { saveSection } from "../actions";
import { TextButton } from "./text-button";

type Row = Timing & { id: number };
type Props = { arrivalTime: string; timings: readonly Timing[] };

/** When to arrive, and the running order. Nothing changes on the site until it's saved. */
export function TimingsEditor({ arrivalTime, timings }: Props) {
  const [arrival, setArrival] = useState(arrivalTime);
  const [rows, setRows] = useState<readonly Row[]>(() =>
    timings.map((timing, id) => ({ ...timing, id })),
  );
  const nextId = useRef(timings.length);
  const [saving, startSaving] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  function change(next: readonly Row[]) {
    setRows(next);
    setMessage("Not saved yet");
  }

  function edit(id: number, changes: Partial<Timing>) {
    change(rows.map((row) => (row.id === id ? { ...row, ...changes } : row)));
  }

  function save(event: FormEvent) {
    event.preventDefault();
    const filled = rows
      .filter((row) => row.time || row.event.trim())
      .sort((a, b) => sortKey(a.time).localeCompare(sortKey(b.time)));
    startSaving(async () => {
      try {
        const { error } = await saveSection({
          arrivalTime: arrival,
          timings: filled.map((row) => ({ time: row.time, event: row.event })),
        });
        if (!error) setRows(filled);
        setMessage(error ?? "Saved");
      } catch {
        setMessage("That didn't save. Please try again.");
      }
    });
  }

  return (
    <form onSubmit={save} className="grid content-start gap-6 text-sm font-medium">
      {/* Locked while saving, so nothing typed in the meantime is lost. */}
      <fieldset disabled={saving} className="grid min-w-0 grid-cols-1 gap-6">
        <label className="grid gap-1">
          Arrive by, such as 13:30. Leave it empty to hide it
          <input
            value={arrival}
            maxLength={100}
            onChange={({ target }) => {
              setArrival(target.value);
              setMessage("Not saved yet");
            }}
            className="field"
          />
        </label>
        <div className="grid grid-cols-1 gap-3">
          <p>Timings. They sort themselves by time when you save</p>
          <ol className="grid grid-cols-1 gap-3">
            {rows.map(({ id, time, event }, index) => (
              <li key={id} className="flex items-center gap-3">
                <input
                  type="time"
                  aria-label={`Time ${index + 1}`}
                  value={time}
                  // Only rows added here, not the ones that were there when the page loaded.
                  autoFocus={id >= timings.length}
                  onChange={({ target }) => edit(id, { time: target.value })}
                  className="field w-28 shrink-0 tabular-nums"
                />
                <input
                  aria-label={`What happens ${index + 1}`}
                  placeholder="What happens"
                  value={event}
                  maxLength={200}
                  onChange={({ target }) => edit(id, { event: target.value })}
                  className="field min-w-0 flex-1"
                />
                <TextButton
                  label={`Delete ${event || `timing ${index + 1}`}`}
                  disabled={saving}
                  onClick={() => change(rows.filter((row) => row.id !== id))}
                >
                  Delete
                </TextButton>
              </li>
            ))}
          </ol>
          <div>
            <TextButton
              label="Add a timing"
              disabled={saving}
              onClick={() => change([...rows, { id: nextId.current++, time: "", event: "" }])}
            >
              Add a timing
            </TextButton>
          </div>
        </div>
      </fieldset>
      <div className="flex items-center gap-4">
        <button disabled={saving} className="button">
          {saving ? "Saving" : "Save"}
        </button>
        <span role="status">{message}</span>
      </div>
    </form>
  );
}

/** Puts anything before 05:00 last, because it's the end of the night. */
function sortKey(time: string): string {
  return time < "05:00" ? `1 ${time}` : `0 ${time}`;
}
