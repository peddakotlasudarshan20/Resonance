/**
 * Chladni figures. Sand on a vibrating square plate gathers where the plate stands still:
 * f(x, y) = cos(nπx)·cos(mπy) − cos(mπx)·cos(nπy) = 0, with the plate spanning −1 to 1.
 */
export type Mode = { n: number; m: number };

export function displacement({ n, m }: Mode, x: number, y: number): number {
  const p = Math.PI;
  return Math.cos(n * p * x) * Math.cos(m * p * y) - Math.cos(m * p * x) * Math.cos(n * p * y);
}

/** Two modes driven together, added wave to wave. */
export function combined(modes: readonly Mode[], x: number, y: number): number {
  let sum = 0;
  for (const mode of modes) sum += displacement(mode, x, y);
  return sum;
}

/** Off the diagonals by a hair, because every mode is exactly zero there and marching squares needs a sign. */
const NUDGE = 1e-6;

/**
 * The figure as an SVG path in a 0–100 box. One quarter is traced and mirrored: every mode is even in x and y.
 */
export function figurePath(modes: readonly Mode[], resolution = 0): string {
  const top = Math.max(...modes.flatMap(({ n, m }) => [n, m]));
  const steps = resolution || 6 + top * 5;
  const at = (i: number, j: number) => combined(modes, i / steps + NUDGE, j / steps - NUDGE * 0.7);
  const cut = (a: number, b: number) => a / (a - b);
  type P = [number, number];
  const segments: [P, P][] = [];
  for (let i = 0; i < steps; i++) {
    for (let j = 0; j < steps; j++) {
      const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1);
      const hits: P[] = [];
      if (a * b < 0) hits.push([i + cut(a, b), j]);
      if (b * c < 0) hits.push([i + 1, j + cut(b, c)]);
      if (c * d < 0) hits.push([i + 1 - cut(c, d), j + 1]);
      if (d * a < 0) hits.push([i, j + 1 - cut(d, a)]);
      if (hits.length === 2) segments.push([hits[0]!, hits[1]!]);
      else if (hits.length === 4) {
        const centre = combined(modes, (i + 0.5) / steps, (j + 0.5) / steps + NUDGE);
        if (a * centre > 0) segments.push([hits[0]!, hits[1]!], [hits[2]!, hits[3]!]);
        else segments.push([hits[3]!, hits[0]!], [hits[1]!, hits[2]!]);
      }
    }
  }
  const key = (p: P) => `${p[0].toFixed(3)},${p[1].toFixed(3)}`;
  const ends = new Map<string, number[]>();
  segments.forEach((s, i) => s.forEach((p) => ends.set(key(p), [...(ends.get(key(p)) ?? []), i])));
  const used = new Set<number>();
  const extend = (line: P[]) => {
    for (;;) {
      const tail = line[line.length - 1]!;
      const next = ends.get(key(tail))?.find((i) => !used.has(i));
      if (next === undefined) return;
      used.add(next);
      const [p, q] = segments[next]!;
      line.push(key(p) === key(tail) ? q : p);
    }
  };
  const lines: P[][] = [];
  segments.forEach((s, i) => {
    if (used.has(i)) return;
    used.add(i);
    const line: P[] = [s[0], s[1]];
    extend(line);
    line.reverse();
    extend(line);
    lines.push(line);
  });
  const num = (v: number) => String(Math.round(v * 10) / 10);
  let out = "";
  for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]] as const) {
    for (const line of lines) {
      out += "M" + line.map(([i, j]) => `${num(50 + (sx * i * 50) / steps)} ${num(50 + (sy * j * 50) / steps)}`).join("L");
    }
  }
  return out;
}
