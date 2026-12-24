"use client";

import { useId, useState } from "react";
import { WrittenText } from "./written-text";

/**
 * Places to stay, from text with an empty line between each one. A line starting with # begins a
 * group that opens and closes, and holds the places below it. Beside the photos only one group is
 * open at a time, and it scrolls if there isn't room, so the section around it never grows. On a
 * phone the groups open to their full height and the section grows with them.
 */
export function Places({ children }: { children: string }) {
  const [open, setOpen] = useState<readonly number[]>([]);
  const id = useId();

  function toggle(index: number) {
    const others = open.filter((other) => other !== index);
    if (others.length < open.length) return setOpen(others);
    // Closing a group above on a phone would pull this one off the screen.
    const isPhone = !matchMedia("(min-width: 48rem)").matches;
    setOpen(isPhone ? [...others, index] : [index]);
  }

  const [ungrouped, ...groups] = children.split(/^#+[ \t]*/m);
  return (
    <div className="flex min-h-0 flex-col text-lg leading-snug lg:text-xl lg:leading-snug">
      <PlaceList text={ungrouped!} />
      {groups.map((group, index) => {
        const [title, ...places] = group.split("\n");
        const isOpen = open.includes(index);
        return (
          <div
            key={index}
            className={`flex flex-col border-b border-gold first:border-t ${isOpen ? "md:min-h-52" : "shrink-0"}`}
          >
            <h3 className="shrink-0 text-2xl font-semibold">
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={`${id}-${index}`}
                onClick={() => toggle(index)}
                className="flex w-full cursor-pointer items-center justify-between gap-4 py-3 text-left hover:text-burgundy"
              >
                {title}
                <svg
                  aria-hidden
                  viewBox="0 0 24 24"
                  className={`size-6 shrink-0 fill-none stroke-burgundy stroke-2 transition-transform motion-reduce:transition-none ${isOpen ? "rotate-180" : ""}`}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M5 9l7 7 7-7" />
                </svg>
              </button>
            </h3>
            {/* A row can slide between no height and its natural height, which a plain box can't. */}
            <div
              id={`${id}-${index}`}
              inert={!isOpen}
              className={`grid min-h-0 transition-[grid-template-rows] duration-300 motion-reduce:transition-none ${isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
            >
              <div
                // Leaves scrolling over the list to the browser, not the page's smooth scrolling. Lenis
                // also stops it carrying on to the page at the end of the list, so that's undone.
                data-lenis-prevent={isOpen || undefined}
                className="min-h-0 overflow-hidden overscroll-auto! md:overflow-y-auto md:mask-b-from-[calc(100%-1.5rem)]"
              >
                <div className="pb-6 pt-2">
                  <PlaceList text={places.join("\n")} />
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function PlaceList({ text }: { text: string }) {
  if (!text.trim()) return null;
  return (
    <ul className="grid gap-4 text-left">
      {text
        .trim()
        .split(/\n\s*\n/)
        .map((place, index) => (
          <li key={index}>
            <Place lines={place.trim().split("\n")} />
          </li>
        ))}
    </ul>
  );
}

/** The name, then anything else in small print, with an icon for the website. */
function Place({ lines }: { lines: readonly string[] }) {
  const [heading = "", ...details] = lines.map((line) => line.trim());
  const [, name = heading, distance] = /^(.+?)\s*\((.+)\)$/.exec(heading) ?? [];
  const website = details.find((line) => URL.canParse(line));
  const facts = [distance, ...details.filter((line) => line !== website)].filter(Boolean);
  return (
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="font-bold">{name}</p>
        {facts.length > 0 && (
          <div className="flex flex-wrap gap-x-4 text-base lg:text-lg">
            {facts.map((fact, index) => (
              <WrittenText key={index}>{fact!}</WrittenText>
            ))}
          </div>
        )}
      </div>
      {website && (
        <a
          href={website}
          target="_blank"
          rel="noreferrer"
          aria-label={`${name} website`}
          title="Website"
          className="-mt-2 grid size-11 shrink-0 items-center justify-items-end text-burgundy hover:text-ink"
        >
          <svg
            aria-hidden
            viewBox="0 0 24 24"
            className="size-5 fill-none stroke-current stroke-2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
          </svg>
        </a>
      )}
    </div>
  );
}
