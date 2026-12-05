/** CSS pixels, viewport space. */
export type WarmRidge = { x: number; y: number };

export type RidgePoint = { x: number; y: number; z: number };

export type RidgeAttr = {
  count: number;
  getX(index: number): number;
  getY(index: number): number;
  getZ(index: number): number;
};

const QUANTILES = [0.1, 0.36, 0.64, 0.9];

/**
 * Four local-space points along the superior ridge.
 * One CPU pass over the point cloud: the top 30% by y, then the centroid of a
 * 5% window around each x-quantile. No GPU readback.
 */
export function scanWarmRidge(attr: RidgeAttr): RidgePoint[] {
  const n = attr.count;
  if (n === 0) return [];
  let y0 = Infinity;
  let y1 = -Infinity;
  for (let i = 0; i < n; i++) {
    const y = attr.getY(i);
    if (y < y0) y0 = y;
    if (y > y1) y1 = y;
  }
  const cut = y0 + 0.7 * (y1 - y0);
  const kept: number[] = [];
  for (let i = 0; i < n; i++) if (attr.getY(i) >= cut) kept.push(i);
  if (kept.length === 0) return [];
  kept.sort((a, b) => attr.getX(a) - attr.getX(b) || a - b);
  return QUANTILES.map((q) => {
    const center = q * (kept.length - 1);
    const half = 0.025 * kept.length;
    const i0 = Math.max(0, Math.floor(center - half));
    const i1 = Math.max(i0, Math.min(kept.length - 1, Math.ceil(center + half)));
    let x = 0;
    let y = 0;
    let z = 0;
    let count = 0;
    for (let i = i0; i <= i1; i++) {
      const id = kept[i]!;
      x += attr.getX(id);
      y += attr.getY(id);
      z += attr.getZ(id);
      count += 1;
    }
    return { x: x / count, y: y / count, z: z / count };
  });
}
