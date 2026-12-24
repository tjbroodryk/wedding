"use client";

import type { Faq } from "@wedding/db";
import { type FormEvent, useRef, useState, useTransition } from "react";
import { saveSection } from "../actions";
import { TextButton } from "./text-button";

type Row = Faq & { id: number };

/** The list of questions and answers. Nothing changes on the site until it's saved. */
export function FaqEditor({ faqs }: { faqs: readonly Faq[] }) {
  const [rows, setRows] = useState<readonly Row[]>(() => faqs.map((faq, id) => ({ ...faq, id })));
  const nextId = useRef(faqs.length);
  const [saving, startSaving] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  function change(next: readonly Row[]) {
    setRows(next);
    setMessage("Not saved yet");
  }

  function edit(id: number, changes: Partial<Faq>) {
    change(rows.map((row) => (row.id === id ? { ...row, ...changes } : row)));
  }

  function move(from: number, to: number) {
    const next = [...rows];
    next.splice(to, 0, ...next.splice(from, 1));
    change(next);
  }

  function save(event: FormEvent) {
    event.preventDefault();
    const filled = rows.filter(({ question, answer }) => question.trim() || answer.trim());
    startSaving(async () => {
      try {
        const { error } = await saveSection({
          faqs: filled.map(({ question, answer }) => ({ question, answer })),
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
      <p className="font-normal">A question stays off the site until it has an answer.</p>
      {/* Locked while saving, so nothing typed in the meantime is lost. */}
      <fieldset disabled={saving} className="grid gap-6">
        <ol className="grid gap-8">
          {rows.map(({ id, question, answer }, index) => {
            const label = `question ${index + 1}`;
            return (
              <li key={id} className="grid gap-3">
                <label className="grid gap-1">
                  Question
                  <input
                    value={question}
                    maxLength={300}
                    // Only rows added here, not the ones that were there when the page loaded.
                    autoFocus={id >= faqs.length}
                    onChange={({ target }) => edit(id, { question: target.value })}
                    className="field"
                  />
                </label>
                <label className="grid gap-1">
                  Answer
                  <textarea
                    value={answer}
                    rows={2}
                    maxLength={10_000}
                    onChange={({ target }) => edit(id, { answer: target.value })}
                    className="field field-sizing-content min-h-18"
                  />
                </label>
                <div className="flex gap-5">
                  <TextButton
                    label={`Move ${label} up`}
                    disabled={saving || index === 0}
                    onClick={() => move(index, index - 1)}
                  >
                    Up
                  </TextButton>
                  <TextButton
                    label={`Move ${label} down`}
                    disabled={saving || index === rows.length - 1}
                    onClick={() => move(index, index + 1)}
                  >
                    Down
                  </TextButton>
                  <TextButton
                    label={`Delete ${label}`}
                    disabled={saving}
                    onClick={() => change(rows.filter((row) => row.id !== id))}
                  >
                    Delete
                  </TextButton>
                </div>
              </li>
            );
          })}
        </ol>
        <div>
          <TextButton
            label="Add a question"
            disabled={saving}
            onClick={() => change([...rows, { id: nextId.current++, question: "", answer: "" }])}
          >
            Add a question
          </TextButton>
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
