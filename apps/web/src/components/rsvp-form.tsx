"use client";

import { startTransition, useActionState, useState } from "react";
import { type RsvpState, sendRsvp } from "@/app/(site)/actions";
import { throwPetals } from "./petal-button";

const INITIAL: RsvpState = { status: "editing", error: null };

export function RsvpForm() {
  const [state, send, pending] = useActionState(async (previous: RsvpState, form: FormData) => {
    const next = await sendRsvp(previous, form);
    if (next.status === "sent" && next.attending) throwPetals();
    return next;
  }, INITIAL);
  const [attending, setAttending] = useState<boolean | null>(null);

  function submit(event: React.FormEvent<HTMLFormElement>) {
    // Sent by hand because React clears a form after its action, even when there's an error to fix.
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    startTransition(() => send(form));
  }

  if (state.status === "sent") {
    return (
      <div role="status" className="relative max-w-xl text-center font-display">
        <h2 className="mb-4 text-5xl font-medium text-burgundy">Thank you, {state.name}</h2>
        <p className="text-2xl">
          {state.attending
            ? "We can't wait to celebrate with you."
            : "We'll miss you, and we'll raise a glass to you on the day."}
        </p>
        <p className="mt-4 text-lg">Plans changed? Reload the page and reply again.</p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="relative w-full max-w-2xl font-display text-lg">
      <h2 className="text-center text-5xl font-medium uppercase tracking-[0.14em] text-burgundy">
        RSVP
      </h2>
      <p className="mb-5 mt-1 text-center font-script text-2xl text-burgundy">will you join us?</p>

      <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
        <Field label="Your name">
          <input name="name" autoComplete="name" required maxLength={200} className="reply-line" />
        </Field>
        <Field label="Mobile number">
          <input name="phone" type="tel" autoComplete="tel" required className="reply-line" />
        </Field>

        <fieldset className="flex flex-wrap justify-center gap-3 sm:col-span-2">
          <legend className="sr-only">Can you come?</legend>
          <Choice value="yes" label="Joyfully accepts" onChoose={() => setAttending(true)} />
          <Choice value="no" label="Regretfully declines" onChoose={() => setAttending(false)} />
        </fieldset>

        {attending && (
          <>
            <Field label="How many of you, in total?">
              <input
                name="partySize"
                type="number"
                min={1}
                max={10}
                defaultValue={1}
                required
                className="reply-line"
              />
            </Field>
            <Field label="Names of anyone with you">
              <input name="partyNames" maxLength={500} className="reply-line" />
            </Field>
            <div className="sm:col-span-2">
              <Field label="Any dietary needs?">
                <input name="dietary" maxLength={500} className="reply-line" />
              </Field>
            </div>
          </>
        )}
      </div>

      {/* A trap for spam bots. People never see it. */}
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />

      {state.error && (
        <p role="alert" className="mt-4 text-center font-semibold text-burgundy">
          {state.error}
        </p>
      )}
      <button
        disabled={pending}
        className="mx-auto mt-6 block bg-burgundy px-10 py-3 text-xl font-semibold uppercase tracking-[0.16em] text-paper outline outline-gold/70 -outline-offset-4 transition-colors hover:bg-ink disabled:opacity-60"
      >
        {pending ? "Sending" : "Send reply"}
      </button>
    </form>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="grid font-semibold">
      {label}
      {children}
    </label>
  );
}

function Choice({
  value,
  label,
  onChoose,
}: {
  value: "yes" | "no";
  label: string;
  onChoose: () => void;
}) {
  return (
    <label className="cursor-pointer border border-gold bg-paper px-5 py-2 text-xl font-semibold has-checked:border-burgundy has-checked:bg-sage has-focus-visible:outline-3 has-focus-visible:outline-sage-deep">
      <input
        type="radio"
        name="attending"
        value={value}
        required
        onChange={onChoose}
        className="mr-2 accent-burgundy"
      />
      {label}
    </label>
  );
}
