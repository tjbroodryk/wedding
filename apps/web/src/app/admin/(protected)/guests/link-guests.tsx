"use client";

import { useEffect, useRef, useState } from "react";
import type { GuestLinks } from "@/guest-links";

export type LinkChoice = {
  guestId: string;
  name: string;
  nickname: string | null;
  phone: string | null;
};

type Props = {
  /** Who will be able to RSVP for the people picked. */
  name: string;
  links: GuestLinks;
  choices: LinkChoice[];
  onSave: (links: GuestLinks) => void;
  onClose: () => void;
};

/** Searches the guest list for people a guest can RSVP for. Open for as long as it's rendered. */
export function LinkGuests({ name, links, choices, onSave, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [search, setSearch] = useState("");
  const [linked, setLinked] = useState(() => new Set(links.guestIds));
  const [plusOne, setPlusOne] = useState(links.plusOne);
  useEffect(() => dialog.current?.showModal(), []);

  // Whoever was linked when it opened comes first, so rows don't move as they're ticked.
  const wasLinked = ({ guestId }: LinkChoice) => links.guestIds.includes(guestId);
  const matches = choices
    .filter((choice) => isMatch(choice, search))
    .toSorted((a, b) => Number(wasLinked(b)) - Number(wasLinked(a)));

  function toggle(guestId: string) {
    const next = new Set(linked);
    if (!next.delete(guestId)) next.add(guestId);
    setLinked(next);
  }

  return (
    <dialog
      ref={dialog}
      aria-label={`Link guests to ${name}`}
      onClose={onClose}
      // A click on the dialog itself, not its contents, is on the space around it.
      onClick={({ target, currentTarget }) => target === currentTarget && currentTarget.close()}
      className="m-auto w-[min(28rem,calc(100vw-2rem))] bg-paper text-base text-ink backdrop:bg-ink/50"
    >
      <form
        className="grid gap-4 p-5"
        onSubmit={(event) => {
          event.preventDefault();
          // Enter only ticks somebody when it's clear who.
          if (!search.trim() || matches.length !== 1) return;
          toggle(matches[0]!.guestId);
          setSearch("");
        }}
      >
        <div>
          <p className="text-xl font-bold">Link guests to {name}</p>
          <p>{name} can RSVP for everyone ticked here.</p>
        </div>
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
        <ul aria-label="Guests" className="h-64 overflow-y-auto border-2 border-ink">
          {matches.map(({ guestId, name, nickname, phone }) => (
            <li key={guestId} className="border-b border-ink/15">
              <label className="flex cursor-pointer items-center gap-3 px-3 py-2 hover:bg-burgundy/10">
                <input
                  type="checkbox"
                  checked={linked.has(guestId)}
                  onChange={() => toggle(guestId)}
                  className="size-4 shrink-0 accent-burgundy"
                />
                <span className="min-w-0 flex-1 break-words">
                  {name}
                  {nickname && ` (${nickname})`}
                </span>
                <span className="shrink-0 text-sm text-ink/70">{phone}</span>
              </label>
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
        <label className="flex cursor-pointer items-center gap-3">
          <input
            type="checkbox"
            checked={plusOne}
            onChange={(event) => setPlusOne(event.target.checked)}
            className="size-4 shrink-0 accent-burgundy"
          />
          Can bring a +1 who isn&rsquo;t on the guest list
        </label>
        <div className="flex items-center justify-between gap-5">
          <button
            type="button"
            className="button"
            onClick={() => {
              onSave({ guestIds: [...linked], plusOne });
              dialog.current?.close();
            }}
          >
            {linked.size === 0 ? "Done" : `Done, ${linked.size} linked`}
          </button>
          <button type="button" className="underline" onClick={() => dialog.current?.close()}>
            Cancel
          </button>
        </div>
      </form>
    </dialog>
  );
}

function isMatch({ name, nickname, phone }: LinkChoice, search: string): boolean {
  const words = simplify(search).split(/\s+/).filter(Boolean);
  const names = simplify(`${name} ${nickname ?? ""}`);
  if (words.every((word) => names.includes(word))) return true;
  // Numbers are saved as +44, but people type them starting with 0.
  const digits = search.replace(/\D/g, "").replace(/^0+/, "");
  return digits.length >= 3 && !/\p{L}/u.test(search) && (phone ?? "").includes(digits);
}

/** Lets "Zoe" find "Zoë". */
const simplify = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
