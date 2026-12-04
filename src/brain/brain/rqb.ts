// Loader for the sculpted brain meshes (format RQB2, written by scripts/brain-mesh/build-brain-lod.mjs).
//   'RQB2' | u32 nVerts | u32 nIdx | f32 posScale | u32 vBytes | u32 iBytes
//   | meshopt-encoded vertex buffer (8-byte stride: i16×3 position, u8 sulc, u8 region) | meshopt-encoded u32 indices
// Source: CC0 MRI cortical surface, OpenNeuro ds001499 (BOLD5000, sub-CSI1). See public/brain/CREDITS.md.
import { MeshoptDecoder } from "meshoptimizer/decoder";

export type BrainMesh = {
  n: number;
  ni: number;
  pos: Float32Array;
  nor: Float32Array;
  /** FreeSurfer sulcal depth in mm (+ = deep). */
  sulc: Float32Array;
  reg: Uint8Array;
  idx: Uint32Array;
};

export const BRAIN_MESH_URL = { A: "/brain/brain-a.rqb", B: "/brain/brain-b.rqb", occluder: "/brain/brain-occ.rqb" } as const;

export function decodeRQB(buf: ArrayBuffer): BrainMesh {
  const dv = new DataView(buf);
  const magic = String.fromCharCode(...new Uint8Array(buf, 0, 4));
  if (magic !== "RQB2") throw new Error("not an RQB2 brain mesh");
  const n = dv.getUint32(4, true);
  const ni = dv.getUint32(8, true);
  const scale = dv.getFloat32(12, true);
  const vb = dv.getUint32(16, true);
  const ib = dv.getUint32(20, true);
  const V = new Uint8Array(n * 8);
  MeshoptDecoder.decodeVertexBuffer(V, n, 8, new Uint8Array(buf, 24, vb));
  const idx = new Uint32Array(ni);
  MeshoptDecoder.decodeIndexBuffer(new Uint8Array(idx.buffer), ni, 4, new Uint8Array(buf, 24 + vb, ib));
  const vd = new DataView(V.buffer);
  const pos = new Float32Array(n * 3);
  const sulc = new Float32Array(n);
  const reg = new Uint8Array(n);
  for (let k = 0; k < n; k++) {
    for (let j = 0; j < 3; j++) pos[k * 3 + j] = vd.getInt16(k * 8 + j * 2, true) * scale;
    sulc[k] = (V[k * 8 + 6] / 255) * 22 - 10;
    reg[k] = V[k * 8 + 7];
  }
  // Smooth vertex normals from faces (not shipped: the least compressible stream).
  const nor = new Float32Array(n * 3);
  for (let i = 0; i < ni; i += 3) {
    const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3;
    const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2];
    const vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    for (const o of [a, b, c]) {
      nor[o] += x;
      nor[o + 1] += y;
      nor[o + 2] += z;
    }
  }
  for (let k = 0; k < n; k++) {
    const l = Math.hypot(nor[k * 3], nor[k * 3 + 1], nor[k * 3 + 2]) || 1;
    nor[k * 3] /= l;
    nor[k * 3 + 1] /= l;
    nor[k * 3 + 2] /= l;
  }
  return { n, ni, pos, nor, sulc, reg, idx };
}

export async function loadRQB(url: string): Promise<BrainMesh> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} → ${res.status}`);
  const buf = await res.arrayBuffer();
  await MeshoptDecoder.ready;
  return decodeRQB(buf);
}
