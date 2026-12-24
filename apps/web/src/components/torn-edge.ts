/** A clip path for the edge of a sheet of handmade paper. */
export const TORN_EDGE = tornEdge();

/** A slightly uneven outline, like handmade paper. Fixed, so the server and browser agree. */
function tornEdge() {
  const steps = 48;
  const points: string[] = [];
  for (let side = 0; side < 4; side++) {
    for (let step = 0; step < steps; step++) {
      const along = (step / steps) * 100;
      const nibble = ((side * 31 + step * step * 7 + step * 13) % 11) / 18;
      const corners: [number, number][] = [
        [along, nibble],
        [100 - nibble, along],
        [100 - along, 100 - nibble],
        [nibble, 100 - along],
      ];
      const [x, y] = corners[side]!;
      points.push(`${x.toFixed(2)}% ${y.toFixed(2)}%`);
    }
  }
  return `polygon(${points.join(",")})`;
}
