/**
 * Loading icon: a 1-bit style pixel hourglass. The sand drains from the top half into the bottom half, then the glass
 * turns over and it starts again (animated in globals.css, `.hourglass`). Drawn on a 13 x 16 pixel grid.
 */

/** Each glass row: [y, left wall x, right wall x]. The sand fills the pixels between the walls. */
const ROWS: [number, number, number][] = [
  [2, 1, 11],
  [3, 1, 11],
  [4, 2, 10],
  [5, 3, 9],
  [6, 4, 8],
  [7, 5, 7], // the neck
  [8, 5, 7],
  [9, 4, 8],
  [10, 3, 9],
  [11, 2, 10],
  [12, 1, 11],
  [13, 1, 11],
];

/** Sand rows in the top half (they empty one by one) and the bottom half (they fill one by one), in that order. */
const TOP_SAND = [4, 5, 6];
const BOTTOM_SAND = [13, 12, 11];

function inside(y: number) {
  const [, left, right] = ROWS.find((r) => r[0] === y)!;
  return { x: left + 1, width: right - left - 1 };
}

export function Hourglass() {
  return (
    <svg viewBox="0 0 13 16" className="hourglass" aria-hidden shapeRendering="crispEdges">
      {/* caps */}
      <rect x={0} y={0} width={13} height={2} fill="#111" />
      <rect x={0} y={14} width={13} height={2} fill="#111" />
      {/* glass: walls, and the empty glass between them */}
      {ROWS.map(([y, left, right]) => (
        <g key={y}>
          <rect x={left} y={y} width={1} height={1} fill="#111" />
          <rect x={right} y={y} width={1} height={1} fill="#111" />
          <rect x={left + 1} y={y} width={right - left - 1} height={1} fill="var(--cream-light)" />
        </g>
      ))}
      {/* sand */}
      {TOP_SAND.map((y, i) => (
        <rect key={`t${y}`} className={`hg-top hg-${i + 1}`} {...inside(y)} y={y} height={1} fill="var(--red)" />
      ))}
      <rect className="hg-stream" x={6} y={7} width={1} height={4} fill="var(--red)" />
      {BOTTOM_SAND.map((y, i) => (
        <rect key={`b${y}`} className={`hg-bottom hg-${i + 1}`} {...inside(y)} y={y} height={1} fill="var(--red)" />
      ))}
    </svg>
  );
}
