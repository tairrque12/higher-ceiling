// The sampling surface is swappable: anything that implements SamplingSurface can carry the brain.
// Today it is the sculpted CC0 mesh (meshSurface). Front of the brain is -x, top is +y,
// hemispheres split on z = 0, front-back half-length 1.25.
import type { BrainMesh } from "./rqb";

/** Mesh slots. Higher Ceiling: 0 College, 1 Skilled Trades, 2 Military, 3 Direct-to-Work / Builder. STRUCT is unlabeled cortex. */
export const REGION = { BOOKS: 0, PODCASTS: 1, YOUTUBE: 2, IDEAS: 3, STRUCT: 4 } as const;
export type RegionId = (typeof REGION)[keyof typeof REGION];

/** Struct-of-arrays samples, ready to become GPU attributes without copying. */
export type Samples = {
  count: number;
  positions: Float32Array;
  normals: Float32Array;
  regions: Float32Array;
  ao: Float32Array;
  rand: Float32Array;
};

/** "sulci": dots gather in the sulci like hatching. "crown": words sit on gyral crowns, legible. */
export type SampleBias = "none" | "sulci" | "crown";

export type SampleRequest = { count: number; seed: number; bias: SampleBias; only?: RegionId };

export interface SamplingSurface {
  readonly id: string;
  sample(request: SampleRequest, yieldEvery?: () => Promise<void>): Promise<Samples>;
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** Sulcal depth (mm) → engraving AO: gyral crowns 0, sulcal fundi 1. */
export const aoFromSulc = (sulc: number) => smooth(0.5, 7, sulc);

const BRAINSTEM_CUT = -0.74;
const SLICE = 12;

export function meshSurface(mesh: BrainMesh, id = "bold5000-sub-CSI1"): SamplingSurface {
  const nt = mesh.ni / 3;
  const cdf = new Float32Array(nt);
  let acc = 0;
  const P = mesh.pos;
  for (let t = 0; t < nt; t++) {
    const a = mesh.idx[t * 3] * 3, b = mesh.idx[t * 3 + 1] * 3, c = mesh.idx[t * 3 + 2] * 3;
    const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2];
    const vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    acc += 0.5 * Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx);
    cdf[t] = acc;
  }
  const pick = (r: number) => {
    let lo = 0, hi = nt - 1;
    const x = r * acc;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cdf[mid] < x) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  };

  return {
    id,
    async sample({ count, seed, bias, only }, yieldEvery) {
      let s = seed * 7919 + 13;
      const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
      const out: Samples = {
        count: 0,
        positions: new Float32Array(count * 3),
        normals: new Float32Array(count * 3),
        regions: new Float32Array(count),
        ao: new Float32Array(count),
        rand: new Float32Array(count),
      };
      let k = 0;
      let guard = 0;
      while (k < count && guard++ < count * 30) {
        if (yieldEvery && guard % SLICE === 0) await yieldEvery();
        const t = pick(r());
        let u = r(), v = r();
        if (u + v > 1) {
          u = 1 - u;
          v = 1 - v;
        }
        const w = 1 - u - v;
        const ia = mesh.idx[t * 3], ib = mesh.idx[t * 3 + 1], ic = mesh.idx[t * 3 + 2];
        const region = mesh.reg[w >= u && w >= v ? ia : u >= v ? ib : ic] as RegionId;
        if (only !== undefined && region !== only) continue;
        const sul = w * mesh.sulc[ia] + u * mesh.sulc[ib] + v * mesh.sulc[ic];
        const ao = region === REGION.STRUCT ? 0.25 : aoFromSulc(sul);
        if (bias === "sulci" && r() > 0.3 + 0.7 * ao) continue;
        if (bias === "crown" && ao > 0.35) continue;
        const py = w * P[ia * 3 + 1] + u * P[ib * 3 + 1] + v * P[ic * 3 + 1];
        if (region === REGION.STRUCT && py < BRAINSTEM_CUT) continue;
        const px = w * P[ia * 3] + u * P[ib * 3] + v * P[ic * 3];
        const pz = w * P[ia * 3 + 2] + u * P[ib * 3 + 2] + v * P[ic * 3 + 2];
        const N = mesh.nor;
        let nx = w * N[ia * 3] + u * N[ib * 3] + v * N[ic * 3];
        let ny = w * N[ia * 3 + 1] + u * N[ib * 3 + 1] + v * N[ic * 3 + 1];
        let nz = w * N[ia * 3 + 2] + u * N[ib * 3 + 2] + v * N[ic * 3 + 2];
        if (bias === "crown") {
          // calmer word orientation on folded cortex, so text never spins
          const lp = Math.hypot(px, py, pz) || 1;
          nx = nx * 0.45 + (px / lp) * 0.55;
          ny = ny * 0.45 + (py / lp) * 0.55;
          nz = nz * 0.45 + (pz / lp) * 0.55;
        }
        const ln = Math.hypot(nx, ny, nz) || 1;
        out.positions[k * 3] = px;
        out.positions[k * 3 + 1] = py;
        out.positions[k * 3 + 2] = pz;
        out.normals[k * 3] = nx / ln;
        out.normals[k * 3 + 1] = ny / ln;
        out.normals[k * 3 + 2] = nz / ln;
        out.regions[k] = region;
        out.ao[k] = ao;
        out.rand[k] = r();
        k++;
      }
      out.count = k;
      return out;
    },
  };
}

/**
 * Each region's label anchor: the camera-facing (+z hemisphere) surface point closest to the region's
 * centroid, nudged slightly outward, so a label never lands on the far side of the brain.
 */
export function regionAnchors(mesh: BrainMesh): [number, number, number][] {
  const acc = [0, 1, 2, 3].map(() => [0, 0, 0]);
  for (let k = 0; k < mesh.n; k++) {
    const g = mesh.reg[k];
    if (g > 3 || mesh.pos[k * 3 + 2] < 0.2) continue;
    acc[g][0] += mesh.pos[k * 3];
    acc[g][1] += mesh.pos[k * 3 + 1];
    acc[g][2]++;
  }
  const best = [0, 1, 2, 3].map(() => ({ d: Infinity, k: -1 }));
  for (let k = 0; k < mesh.n; k++) {
    const g = mesh.reg[k];
    if (g > 3 || mesh.pos[k * 3 + 2] < 0.2) continue;
    const dx = mesh.pos[k * 3] - acc[g][0] / acc[g][2];
    const dy = mesh.pos[k * 3 + 1] - acc[g][1] / acc[g][2];
    const d = dx * dx + dy * dy;
    if (d < best[g].d) best[g] = { d, k };
  }
  return best.map(({ k }) => (k < 0 ? [0, 0, 0] : [mesh.pos[k * 3], mesh.pos[k * 3 + 1], mesh.pos[k * 3 + 2] * 1.05]));
}

/** Occluder: the low LOD pushed 0.02 inward along its normals and scaled to 0.965. */
export function occluderPositions(mesh: BrainMesh): Float32Array {
  const p = new Float32Array(mesh.n * 3);
  for (let k = 0; k < mesh.n * 3; k++) p[k] = (mesh.pos[k] - mesh.nor[k] * 0.02) * 0.965;
  return p;
}
