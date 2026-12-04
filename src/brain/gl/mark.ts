// Closing pour: particle targets sampled from the Higher Ceiling motto.
// The mask is drawn once at boot into a 2400×640 canvas; placement is recomputed on resize.

const MASK_W = 2400;
const MASK_H = 640;
const LINES = ["Think Bigger", "Dream Bigger"] as const;

export type Mask = {
  /** Every inked pixel on a 2 px grid, normalised to the ink box (u, v in 0..1). */
  pts: Float32Array;
  /** Pixels whose ±14 px horizontal and ±7 px vertical neighbours are inked too (for words). */
  core: Float32Array;
  /** Half-resolution occupancy of the ink box, for checking that a whole word fits. */
  grid: Uint8Array;
  gw: number;
  gh: number;
  aspect: number;
};

export type MarkRect = { x: number; y: number; w: number; h: number };

export async function buildMask(fontFamily: string): Promise<Mask> {
  const font = `600 220px ${fontFamily}`;
  try {
    await document.fonts.load(font, LINES.join(" "));
  } catch {}
  const canvas = document.createElement("canvas");
  canvas.width = MASK_W;
  canvas.height = MASK_H;
  const g = canvas.getContext("2d", { willReadFrequently: true });
  let data: Uint8ClampedArray | null = null;
  if (g) {
    g.font = font;
    g.textBaseline = "alphabetic";
    g.fillStyle = "#fff";
    if ("letterSpacing" in g) (g as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = "-2px";
    const firstBaseline = 230;
    const lineGap = 260;
    for (let i = 0; i < LINES.length; i++) {
      const line = LINES[i];
      g.fillText(line, (MASK_W - g.measureText(line).width) / 2, firstBaseline + i * lineGap);
    }
    data = g.getImageData(0, 0, MASK_W, MASK_H).data;
  }
  const on = (x: number, y: number) => !!data && x >= 0 && y >= 0 && x < MASK_W && y < MASK_H && data[(y * MASK_W + x) * 4 + 3] > 140;

  let x0 = MASK_W;
  let x1 = 0;
  let y0 = MASK_H;
  let y1 = 0;
  const inside: number[] = [];
  const core: number[] = [];
  for (let y = 0; y < MASK_H; y += 2) {
    for (let x = 0; x < MASK_W; x += 2) {
      if (!on(x, y)) continue;
      inside.push(x, y);
      if (on(x - 14, y) && on(x + 14, y) && on(x, y - 7) && on(x, y + 7)) core.push(x, y);
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  if (inside.length === 0) {
    // No canvas text: fall back to a solid bar so the pour still lands somewhere sensible.
    x0 = 0;
    x1 = 2398;
    y0 = 0;
    y1 = 400;
    for (let y = 0; y <= y1; y += 2) {
      for (let x = 0; x <= x1; x += 2) {
        inside.push(x, y);
        core.push(x, y);
      }
    }
  }
  const norm = (arr: number[]) => {
    const out = new Float32Array(arr.length);
    for (let i = 0; i < arr.length; i += 2) {
      out[i] = (arr[i] - x0) / (x1 - x0);
      out[i + 1] = (arr[i + 1] - y0) / (y1 - y0);
    }
    return out;
  };
  const gw = Math.ceil((x1 - x0) / 2) + 1;
  const gh = Math.ceil((y1 - y0) / 2) + 1;
  const grid = new Uint8Array(gw * gh);
  for (let i = 0; i < inside.length; i += 2) grid[((inside[i + 1] - y0) >> 1) * gw + ((inside[i] - x0) >> 1)] = 1;
  canvas.width = canvas.height = 1;
  return { pts: norm(inside), core: norm(core), grid, gw, gh, aspect: (x1 - x0) / (y1 - y0) };
}

const inked = (m: Mask, u: number, v: number) => {
  const gx = Math.round(u * (m.gw - 1));
  const gy = Math.round(v * (m.gh - 1));
  return gx >= 0 && gy >= 0 && gx < m.gw && gy < m.gh && m.grid[gy * m.gw + gx] === 1;
};

export type MarkPlacement = { rect: MarkRect; wordH: number };

/**
 * Fills the per-word and per-point targets on the z=0 plane. The wordmark is 90vw wide with its top at
 * 17vh (20% when stacked). Words only land where both ends and the centre sit inside a glyph.
 */
export function placeMark(
  mask: Mask,
  viewport: { width: number; height: number },
  stacked: boolean,
  aspects: Float32Array,
  words: Float32Array,
  points: Float32Array,
  camZ: number,
  fov: number,
): MarkPlacement {
  const { width: W, height: H } = viewport;
  const visH = 2 * camZ * Math.tan((fov * Math.PI) / 360);
  const visW = visH * (W / H);
  const wW = visW * (stacked ? 0.92 : 0.7);
  const wH = wW / mask.aspect;
  const top = stacked ? 0.12 : 0.08;
  const cy = (0.5 - (H * top + (wH / visH) * H / 2) / H) * visH;
  const rect = { x: (W - (wW / visW) * W) / 2, y: H * top, w: (wW / visW) * W, h: (wH / visH) * H };

  let s = 4242;
  const rand = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const nCore = mask.core.length / 2;
  const nPts = mask.pts.length / 2;
  const wordH = wH * 0.046;

  for (let i = 0; i < aspects.length; i++) {
    const hw = (aspects[i] * wordH * 0.5) / wW;
    const hh = (wordH * 0.35) / wH;
    let u = 0;
    let v = 0;
    for (let t = 0; t < 24; t++) {
      const k = Math.floor(rand() * nCore);
      u = mask.core[k * 2];
      v = mask.core[k * 2 + 1];
      if (inked(mask, u - hw, v) && inked(mask, u + hw, v) && inked(mask, u, v - hh) && inked(mask, u, v + hh)) break;
    }
    words[i * 3] = (u - 0.5) * wW;
    words[i * 3 + 1] = cy + (0.5 - v) * wH;
    words[i * 3 + 2] = (rand() - 0.5) * 0.04;
  }
  for (let i = 0; i < points.length / 3; i++) {
    const k = Math.floor(rand() * nPts);
    const u = mask.pts[k * 2] + (rand() - 0.5) * 0.002;
    const v = mask.pts[k * 2 + 1] + (rand() - 0.5) * 0.004;
    points[i * 3] = (u - 0.5) * wW;
    points[i * 3 + 1] = cy + (0.5 - v) * wH;
    points[i * 3 + 2] = (rand() - 0.5) * 0.04;
  }
  return { rect, wordH };
}
