const SIGNS = [
  { href: "#rsvp", label: "RSVP", tilt: -3 },
  { href: "#venue", label: "The venue", tilt: 2 },
  { href: "#day", label: "The day", tilt: -1.5 },
  { href: "#stay", label: "Where to stay", tilt: 1.5 },
  { href: "#transport", label: "Getting there", tilt: -2 },
  { href: "#faqs", label: "FAQs", tilt: 2.5 },
  { href: "#gifts", label: "Gifts", tilt: -1 },
];

// Drawn 200 units wide, so one unit is half a cqw.
const FIRST_SIGN = 20;
const SIGN_HEIGHT = 44;
const GAP = 6;
const LEG = 60;
const HEIGHT = FIRST_SIGN + SIGNS.length * (SIGN_HEIGHT + GAP) + LEG;

/** A wooden signpost by the roadside, with an arrow to each section of the page. */
export function Signpost() {
  return (
    <nav
      aria-label="Sections"
      className="@container absolute z-60 bottom-[6svh] right-[2vw] w-[min(28vw,28svh,13rem)] sm:bottom-[9svh] sm:right-[3vw]"
      style={{ aspectRatio: `200 / ${HEIGHT}` }}
    >
      <svg
        aria-hidden
        viewBox={`0 0 200 ${HEIGHT}`}
        className="absolute inset-0 size-full overflow-visible"
      >
        <defs>
          {/* Noise stretched along one axis makes streaks, which read as wood grain. */}
          <WoodGrain id="grain-along" frequency="0.012 0.28" />
          <WoodGrain id="grain-up" frequency="0.28 0.012" />
        </defs>
        <g transform={`translate(0 ${HEIGHT})`}>
          <ellipse cx="104" cy="-7" rx="46" ry="6" fill="#40242d" opacity="0.2" />
          <path
            d={`M91 ${14 - HEIGHT} 100 ${4 - HEIGHT} 110 ${13 - HEIGHT} 112 -8H89Z`}
            fill="#a27d57"
            filter="url(#grain-up)"
          />
          <g fill="none" stroke="#7f8f56" strokeWidth="2.500" strokeLinecap="round">
            <path d="M84 -5Q82 -18 74 -26M89 -5Q89 -20 85 -32M112 -5Q113 -20 119 -30M117 -5Q120 -16 129 -22M101 -4Q101 -14 97 -21" />
          </g>
        </g>
      </svg>
      <ul className="relative flex flex-col gap-[3cqw] pt-[10cqw]">
        {SIGNS.map(({ href, label, tilt }, index) => {
          const pointsLeft = index % 2 === 1;
          return (
            <li key={href} style={{ rotate: `${tilt}deg` }}>
              <a
                href={href}
                className="relative grid h-[22cqw] place-items-center transition-transform duration-300 hover:scale-108"
              >
                <svg
                  aria-hidden
                  viewBox="0 0 200 54"
                  preserveAspectRatio="none"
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
                    <circle cx="97" cy="10" r="2" />
                    <circle cx="103" cy="45" r="2" />
                  </g>
                </svg>
                <span
                  className={`relative whitespace-nowrap font-display text-[12.5cqw] font-bold leading-none text-ink ${pointsLeft ? "pl-[6cqw]" : "pr-[6cqw]"}`}
                >
                  {label}
                </span>
              </a>
            </li>
          );
        })}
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
