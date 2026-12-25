import { useId } from "react";

type Point = readonly [x: number, y: number];

/** The tops and dips of the wire, in turn. Uneven, so it looks hung by hand. */
const WIDE: readonly Point[] = [
  [0, 22],
  [185, 48],
  [370, 24],
  [560, 50],
  [740, 20],
  [925, 46],
  [1100, 24],
];
const NARROW: readonly Point[] = [
  [0, 20],
  [88, 38],
  [178, 22],
  [265, 40],
  [350, 20],
];
const BULB_SPACING = 34;

/** A string of lights across the whole width, for the space between two sections. */
export function LightsDivider({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden className={`pointer-events-none ${className}`}>
      <Lights wire={WIDE} width={1100} height={80} className="hidden w-full md:block" />
      <Lights wire={NARROW} width={350} height={70} className="w-full md:hidden" />
    </div>
  );
}

type LightsProps = {
  wire: readonly Point[];
  width: number;
  height: number;
  className: string;
};

function Lights({ wire, width, height, className }: LightsProps) {
  const glow = useId();
  const curves = wire.slice(1).map((to, index) => curveBetween(wire[index]!, to));
  const bulbs = curves.flatMap(bulbsAlong);
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className={`overflow-visible ${className}`}>
      <defs>
        <radialGradient id={glow}>
          <stop offset="0" stopColor="#ffc24d" stopOpacity="0.85" />
          <stop offset="0.35" stopColor="#ffc24d" stopOpacity="0.4" />
          <stop offset="1" stopColor="#ffc24d" stopOpacity="0" />
        </radialGradient>
      </defs>
      <path
        d={`M${wire[0]!.join(" ")}${curves.map(([, ...rest]) => `C${rest.flat().join(" ")}`).join("")}`}
        fill="none"
        stroke="#6a5a3c"
        strokeWidth="1.300"
        strokeLinecap="round"
      />
      {/* Three sets that brighten in turn, like real ones. */}
      {[0, 1, 2].map((set) => (
        <g key={set} className="fairy-glow" style={{ animationDelay: `${set * -1.3}s` }}>
          {bulbs.map(
            ([x, y], index) =>
              index % 3 === set && (
                <circle key={index} cx={x} cy={y + 6} r="17" fill={`url(#${glow})`} />
              ),
          )}
        </g>
      ))}
      {bulbs.map(([x, y], index) => (
        <g key={index} transform={`translate(${x} ${y}) rotate(${((index * 7) % 5) * 7 - 14})`}>
          <path d="M-1.600 -1H1.600V3H-1.600Z" fill="#6a5a3c" />
          <path
            d="M-1.800 3Q-4.200 6.500 -3 9.500 0 13.500 3 9.500 4.200 6.500 1.800 3Z"
            fill="#ffd674"
            stroke="#d99a2b"
            strokeWidth="0.700"
          />
          <ellipse cx="-0.900" cy="7" rx="0.900" ry="1.700" fill="#fffbe9" />
        </g>
      ))}
    </svg>
  );
}

type Curve = readonly [from: Point, control: Point, control: Point, to: Point];

/** Level at both ends, so the wire rolls over the tops and through the dips without a corner. */
function curveBetween(from: Point, to: Point): Curve {
  const reach = (to[0] - from[0]) * 0.4;
  return [from, [from[0] + reach, from[1]], [to[0] - reach, to[1]], to];
}

/** Evenly spaced, and clear of both ends. Rounded, so the server and browser agree. */
function bulbsAlong([from, first, second, to]: Curve): Point[] {
  const count = Math.round((to[0] - from[0]) / BULB_SPACING);
  return Array.from({ length: count }, (_, index) => {
    const t = (index + 0.5) / count;
    const at = (axis: 0 | 1) =>
      Math.round(
        ((1 - t) ** 3 * from[axis] +
          3 * (1 - t) ** 2 * t * first[axis] +
          3 * (1 - t) * t ** 2 * second[axis] +
          t ** 3 * to[axis]) *
          10,
      ) / 10;
    return [at(0), at(1)];
  });
}
