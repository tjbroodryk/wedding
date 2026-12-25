"use client";

import { useEffect, useRef, useState } from "react";

export type PlusOneChoice = {
  guestId: string;
  name: string;
  phone: string | null;
  /** Why they can't be linked, such as already being somebody's +1. */
  unavailable: string | null;
};

type Props = {
  /** Whose +1 is being picked. */
  name: string;
  choices: PlusOneChoice[];
  onPick: (guestId: string) => void;
  onClose: () => void;
};

/** Searches the guest list for somebody to link as a +1. Open for as long as it's rendered. */
export function LinkPlusOne({ name, choices, onPick, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [search, setSearch] = useState("");
  useEffect(() => dialog.current?.showModal(), []);

  const matches = choices.filter((choice) => isMatch(choice, search));
  const available = matches.filter((choice) => !choice.unavailable);

  function pick(guestId: string) {
    onPick(guestId);
    dialog.current?.close();
  }

  return (
    <dialog
      ref={dialog}
      aria-label={`Link ${name}'s +1`}
      onClose={onClose}
      // A click on the dialog itself, not its contents, is on the space around it.
      onClick={({ target, currentTarget }) => target === currentTarget && currentTarget.close()}
      className="m-auto w-[min(28rem,calc(100vw-2rem))] bg-paper text-base text-ink backdrop:bg-ink/50"
    >
      <form
        className="grid gap-4 p-5"
        onSubmit={(event) => {
          event.preventDefault();
          // Enter only picks somebody when it's clear who.
          if (search.trim() && available.length === 1) pick(available[0]!.guestId);
        }}
      >
        <p className="text-xl font-bold">Link {name}&rsquo;s +1</p>
        <label className="grid gap-1 text-sm font-medium">
          Search by name or mobile
          <input
            // Not a search box, where the first Escape clears it instead of closing the dialog.
            type="text"
            autoFocus
            autoComplete="off"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="field w-full"
          />
        </label>
        <ul aria-label="Guests" className="h-72 overflow-y-auto border-2 border-ink">
          {matches.map((choice) => (
            <li key={choice.guestId} className="border-b border-ink/15">
              <button
                type="button"
                disabled={choice.unavailable !== null}
                onClick={() => pick(choice.guestId)}
                className="flex w-full items-baseline justify-between gap-4 px-3 py-2 text-left enabled:hover:bg-burgundy/10 disabled:text-ink/60"
              >
                <span className="min-w-0 break-words">{choice.name}</span>
                <span className="shrink-0 text-sm text-ink/70">
                  {choice.unavailable ?? choice.phone}
                </span>
              </button>
            </li>
          ))}
          {matches.length === 0 && (
            <li className="p-3">
              {search.trim()
                ? "Nobody on the guest list matches. Add them as a guest first."
                : "There's nobody else on the guest list yet."}
            </li>
          )}
        </ul>
        <button
          type="button"
          className="justify-self-end underline"
          onClick={() => dialog.current?.close()}
        >
          Cancel
        </button>
      </form>
    </dialog>
  );
}

function isMatch({ name, phone }: PlusOneChoice, search: string): boolean {
  const words = simplify(search).split(/\s+/).filter(Boolean);
  if (words.every((word) => simplify(name).includes(word))) return true;
  // Numbers are saved as +44, but people type them starting with 0.
  const digits = search.replace(/\D/g, "").replace(/^0+/, "");
  return digits.length >= 3 && !/\p{L}/u.test(search) && (phone ?? "").includes(digits);
}

/** Lets "Zoe" find "Zoë". */
const simplify = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
