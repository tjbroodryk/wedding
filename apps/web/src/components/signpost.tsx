const SIGNS = [
  { href: "#rsvp", label: "RSVP", pointsLeft: false, tilt: -3 },
  { href: "#venue", label: "The venue", pointsLeft: true, tilt: 2 },
  { href: "#info", label: "Good to know", pointsLeft: false, tilt: -1.5 },
];

/** A wooden signpost by the roadside, with an arrow to each section of the page. */
export function Signpost() {
  return (
    <nav
      aria-label="Sections"
      className="@container absolute bottom-[10svh] right-[2vw] aspect-2/3 w-[min(31vw,30svh,13rem)] sm:right-[3vw]"
    >
      <svg aria-hidden viewBox="0 0 200 300" className="absolute inset-0 size-full overflow-visible">
        <defs>
          {/* Noise stretched along one axis makes streaks, which read as wood grain. */}
          <WoodGrain id="grain-along" frequency="0.012 0.28" />
          <WoodGrain id="grain-up" frequency="0.28 0.012" />
        </defs>
        <ellipse cx="104" cy="293" rx="46" ry="6" fill="#40242d" opacity="0.2" />
        <path d="M91 14 100 4 110 13 112 292H89Z" fill="#a27d57" filter="url(#grain-up)" />
        <g fill="none" stroke="#7f8f56" strokeWidth="2.500" strokeLinecap="round">
          <path d="M84 295Q82 282 74 274M89 295Q89 280 85 268M112 295Q113 280 119 270M117 295Q120 284 129 278M101 296Q101 286 97 279" />
        </g>
      </svg>
      <ul className="relative flex flex-col gap-[4cqw] pt-[14cqw]">
        {SIGNS.map(({ href, label, pointsLeft, tilt }) => (
          <li key={href} style={{ rotate: `${tilt}deg` }}>
            <a
              href={href}
              className="relative grid h-[27cqw] place-items-center transition-transform duration-300 hover:scale-108"
            >
              <svg
                aria-hidden
                viewBox="0 0 200 54"
                className={`absolute inset-0 size-full overflow-visible drop-shadow-[0_2px_2px_rgb(64_36_45/0.35)] ${pointsLeft ? "-scale-x-100" : ""}`}
              >
                <path
                  d="M6 5 90 3 176 5 197 27 175 50 88 51 5 49 9 34 4 22Z"
                  fill="#c29a6c"
                  stroke="#7a5638"
                  strokeWidth="1.500"
                  filter="url(#grain-along)"
                />
                <g fill="#5b4030">
                  <circle cx="97" cy="11" r="2.200" />
                  <circle cx="103" cy="44" r="2.200" />
                </g>
              </svg>
              <span
                className={`relative whitespace-nowrap font-display text-[13.5cqw] font-bold leading-none text-ink ${pointsLeft ? "pl-[6cqw]" : "pr-[6cqw]"}`}
              >
                {label}
              </span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function WoodGrain({ id, frequency }: { id: string; frequency: string }) {
  return (
    <filter id={id} x="-5%" y="-10%" width="110%" height="120%">
      <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="3" result="wobble" />
      <feDisplacementMap in="SourceGraphic" in2="wobble" scale="4" result="wood" />
      <feTurbulence type="fractalNoise" baseFrequency={frequency} numOctaves="4" seed="7" />
      <feColorMatrix values="0 0 0 0 0.34  0 0 0 0 0.21  0 0 0 0 0.13  2.2 0 0 0 -0.85" />
      <feComposite in2="wood" operator="in" result="streaks" />
      <feMerge>
        <feMergeNode in="wood" />
        <feMergeNode in="streaks" />
      </feMerge>
    </filter>
  );
}
