// Where each book's words go when the brain splits into spheres, and how the words lay out as a page.

export type Vec3 = [number, number, number];

/** Hand-composed constellation, index = book rank by highlight count (largest first). */
const CONST: Vec3[] = [
  [1.95, 0.05, 0], [0.72, 0.55, -0.3], [0.95, -0.62, 0.3], [3.05, 0.72, -0.2], [2.98, -0.72, 0.2],
  [0.1, 0.02, 0.2], [3.3, -0.08, 0], [1.6, -1.08, -0.2], [2.3, 0.98, 0.3], [0.3, -0.8, -0.3],
];

export const pivot = (stacked: boolean): Vec3 => (stacked ? [0, 0.86, 0] : [1.72, 0, 0]);

export function clusterCenter(rank: number, stacked: boolean): Vec3 {
  const c = CONST[rank % CONST.length];
  return stacked ? [(c[0] - 1.7) * 0.4, c[1] * 0.62 + 0.86, c[2] * 0.6] : [0.4 + c[0] * 0.78, c[1] * 0.86, c[2]];
}

/** Sphere radius grows with √highlights. */
export const clusterRadius = (highlights: number, stacked: boolean) =>
  (stacked ? 0.5 : 0.84) * Math.max(0.12, 0.05 * Math.sqrt(highlights));

export function seeded(seed: number): () => number {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/** A random point on a sphere shell around `center`. */
export function shellPoint(rand: () => number, center: Vec3, radius: number): Vec3 {
  const u = rand() * 2 - 1;
  const t = rand() * Math.PI * 2;
  const q = Math.sqrt(1 - u * u);
  return [center[0] + q * Math.cos(t) * radius, center[1] + u * radius, center[2] + q * Math.sin(t) * radius];
}

export const pageMetrics = (stacked: boolean) => (stacked ? { width: 2.3, h: 0.052, y0: 0.55 } : { width: 5.6, h: 0.068, y0: 0.32 });

/**
 * A page lying in space: line 1 nearest the reader, later lines recede up and away into the fog.
 * `aspects` is each word's glyph aspect (width / height); returns xyz per word in reading order.
 */
export function layoutPage(aspects: ArrayLike<number>, stacked: boolean): Float32Array {
  const { width, h, y0 } = pageMetrics(stacked);
  const lh = h * 1.7;
  const gap = h * 0.38;
  const out = new Float32Array(aspects.length * 3);
  let x = -width / 2;
  let row = 0;
  for (let i = 0; i < aspects.length; i++) {
    const w = aspects[i] * h;
    if (x + w > width / 2) {
      x = -width / 2;
      row++;
    }
    const s = row * lh;
    out[i * 3] = x + w / 2;
    out[i * 3 + 1] = y0 + s * 0.42;
    out[i * 3 + 2] = 0.2 - s * 1.55;
    x += w + gap;
  }
  return out;
}
