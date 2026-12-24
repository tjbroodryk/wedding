const WAX = {
  gold: { light: "#dcc48c", mid: "#b99a5c", dark: "#8f7340", face: "#b3945a", mark: "#5f4820", shine: "#f1dfb0" },
  burgundy: { light: "#b0687c", mid: "#8a4257", dark: "#5f2536", face: "#7e384c", mark: "#f4e3da", shine: "#e0a9b6" },
  sage: { light: "#dfe5cd", mid: "#aab68d", dark: "#7c8a62", face: "#a3b086", mark: "#40242d", shine: "#f3f6e8" },
};

type Props = { wax: keyof typeof WAX; className?: string; children: React.ReactNode };

/** A blob of stamped wax. The children are the mark in the middle, drawn on a 100 by 100 square. */
export function WaxSeal({ wax, className = "", children }: Props) {
  const { light, mid, dark, face, mark, shine } = WAX[wax];
  return (
    <svg
      aria-hidden
      viewBox="0 0 100 100"
      className={`overflow-visible drop-shadow-[0_3px_4px_rgb(58_26_36/0.35)] ${className}`}
    >
      <radialGradient id={`wax-${wax}`} cx="38%" cy="32%" r="75%">
        <stop offset="0" stopColor={light} />
        <stop offset="0.55" stopColor={mid} />
        <stop offset="1" stopColor={dark} />
      </radialGradient>
      {/* An uneven rim, the way wax spreads under a stamp. */}
      <path
        d="M50 3C62 1 70 8 79 13S95 27 96 40 100 60 94 71 83 91 69 94 49 100 37 96 13 88 8 75 0 56 4 43 9 22 21 14 38 5 50 3Z"
        fill={`url(#wax-${wax})`}
      />
      <circle cx="50" cy="50" r="35" fill={face} stroke={dark} strokeOpacity="0.55" strokeWidth="1.500" />
      <path d="M22 71A35 35 0 0 0 78 71" fill="none" stroke={shine} strokeOpacity="0.6" strokeWidth="1.500" />
      <g fill={mark}>{children}</g>
    </svg>
  );
}
