import land from "./land.json";
import { combined, type Mode } from "@/lib/figure";

/** Where every grain goes in each chapter of the front page. Worked out once; the graphics card does the moving. */
export type Shapes = { seed: Float32Array; at: Float32Array[]; side: Float32Array };

const TAU = Math.PI * 2;

/** From anywhere on the plate, walk down the slope of the wave until it is still: that is where real sand ends up. */
function settle(modes: readonly Mode[], x: number, y: number, spread: number): [number, number] {
  const h = 1e-3;
  for (let i = 0; i < 7; i++) {
    const w = combined(modes, x, y);
    const dx = (combined(modes, x + h, y) - w) / h, dy = (combined(modes, x, y + h) - w) / h;
    const g = dx * dx + dy * dy + 0.02;
    const sx = (-w * dx) / g, sy = (-w * dy) / g;
    const k = Math.min(1, 0.11 / (Math.hypot(sx, sy) + 1e-5));
    x += sx * k; y += sy * k;
    if (i === 6) { const n = Math.sqrt(g); x += (dx / n) * spread; y += (dy / n) * spread; }
  }
  return [Math.max(-0.99, Math.min(0.99, x)), Math.max(-0.99, Math.min(0.99, y))];
}

/** Lays a flat point on a plate that is tilted towards the reader. */
const tilt = (x: number, y: number, z: number, a: number): [number, number, number] => [x, z * Math.cos(a) - y * Math.sin(a), y * Math.cos(a) + z * Math.sin(a)];

export function shapes(count: number): Shapes {
  let s = 20270101;
  const random = () => ((s = (Math.imul(s, 1664525) + 1013904223) | 0) >>> 0) / 4294967296;
  const bell = () => (random() + random() + random() - 1.5) * 0.8;
  const seed = new Float32Array(count), side = new Float32Array(count);
  const at = Array.from({ length: 5 }, () => new Float32Array(count * 3));
  const put = (shape: number, i: number, p: readonly [number, number, number]) => at[shape]!.set(p, i * 3);

  // The people of the fourth chapter, spread evenly over a ball, each joined to its nearest few.
  const people = Array.from({ length: 46 }, (_, i) => {
    const y = 1 - ((i + 0.5) / 46) * 2, r = Math.sqrt(1 - y * y), a = i * 2.399963;
    const d = 1.45 + 0.3 * Math.sin(i * 7.3);
    return [Math.cos(a) * r * d, y * d, Math.sin(a) * r * d] as const;
  });
  const ties = people.flatMap((p, i) => people.map((q, j) => [i, j, Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])] as const).filter(([, j, d]) => j > i && d < 1.02).map(([a, b]) => [a, b] as const));
  // Long arcs of the last chapter: Hyderabad, Nairobi, São Paulo, Berlin, Tokyo, Boston, Sydney.
  const cities = [[78.4, 17.4], [36.8, -1.3], [-46.6, -23.5], [13.4, 52.5], [139.7, 35.7], [-71, 42.4], [151.2, -33.9]] as const;
  const globe = (lon: number, lat: number, r: number): [number, number, number] => {
    const a = ((lon - 60) * TAU) / 360, b = (lat * TAU) / 360;
    return [Math.sin(a) * Math.cos(b) * r, Math.sin(b) * r, Math.cos(a) * Math.cos(b) * r];
  };

  for (let i = 0; i < count; i++) {
    seed[i] = random();
    side[i] = i % 2;
    // Scattered: many ideas, none of them connected.
    const a = random() * TAU, far = 0.5 + Math.pow(random(), 0.6) * 3.6;
    put(0, i, [Math.cos(a) * far * 1.25, bell() * 2.4, Math.sin(a) * far * 0.8]);

    const x = random() * 2 - 1, y = random() * 2 - 1;
    const one = settle([{ n: 1, m: 5 }], x, y, bell() * 0.016);
    put(1, i, tilt(one[0] * 1.75, one[1] * 1.75, bell() * 0.02, 0.95));

    // Two fields, and the grains that travel between them.
    if (seed[i]! < 0.09) {
      const t = random(), up = Math.sin(t * Math.PI);
      put(2, i, [-1.1 + t * 2.2, 0.15 + up * (0.75 + 0.3 * random()), bell() * 0.22]);
      side[i] = t > 0.5 ? 1 : 0;
    } else {
      const right = side[i] === 1;
      const two = settle([right ? { n: 2, m: 3 } : { n: 1, m: 2 }], x, y, bell() * 0.018);
      const p = tilt(two[0] * 0.98, two[1] * 0.98, bell() * 0.02, 0.8);
      put(2, i, [p[0] + (right ? 1.18 : -1.18), p[1] - 0.25, p[2]]);
    }

    if (seed[i]! < 0.5) {
      const p = people[i % people.length]!, r = 0.09 * Math.cbrt(random()), u = random() * 2 - 1, v = random() * TAU, q = Math.sqrt(1 - u * u);
      put(3, i, [p[0] + r * q * Math.cos(v), p[1] + r * u, p[2] + r * q * Math.sin(v)]);
    } else {
      const [m, n] = ties[i % ties.length]!, t = random(), p = people[m]!, q = people[n]!;
      put(3, i, [p[0] + (q[0] - p[0]) * t + bell() * 0.012, p[1] + (q[1] - p[1]) * t + bell() * 0.012, p[2] + (q[2] - p[2]) * t + bell() * 0.012]);
    }

    if (seed[i]! < 0.1) {
      const k = i % cities.length, from = cities[k]!, to = cities[(k + 1 + (i % 2)) % cities.length]!, t = random();
      const p = globe(from[0], from[1], 1), q = globe(to[0], to[1], 1);
      const m = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t] as const, l = Math.hypot(...m) + 1e-4;
      const r = 1.72 * (1 + 0.26 * Math.sin(t * Math.PI));
      put(4, i, [(m[0] / l) * r, (m[1] / l) * r, (m[2] / l) * r]);
    } else {
      const k = (Math.floor(random() * (land.length / 2)) * 2) % land.length;
      put(4, i, globe(land[k]! / 10 + bell() * 0.9, land[k + 1]! / 10 + bell() * 0.9, 1.7 + bell() * 0.01));
    }
  }
  return { seed, at, side };
}
