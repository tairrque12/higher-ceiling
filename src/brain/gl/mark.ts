// Closing pour: particle targets sampled from the three-line Higher Ceiling lockup.
// One mask is drawn at boot. Placement is recomputed on resize.
// 800-weight Source Serif 4. Cap heights step down: wordmark, then THINK BIGGER
// at 62.5% of that, then DREAM BIGGER at 82.5% of THINK BIGGER. Lines are centered,
// not stretched to one width.

import { copy } from "@/copy";

const SAMPLE = 2;

export type Mask = {
  /** Inked pixels on a 2 px grid, normalised to the ink box (u, v in 0..1, v down). */
  pts: Float32Array;
  /** 0 = wordmark, 1 = THINK BIGGER, 2 = DREAM BIGGER. One value per point. */
  ptLine: Float32Array;
  /** Pixels whose horizontal and vertical neighbours are inked too (for words). */
  core: Float32Array;
  coreLine: Float32Array;
  /** Half-resolution occupancy of the ink box, for checking that a whole word fits. */
  grid: Uint8Array;
  gw: number;
  gh: number;
  aspect: number;
};

export type MarkRect = { x: number; y: number; w: number; h: number };
export type MarkBox = { x: number; y: number; w: number; h: number };

/** THINK BIGGER is 62.5% of the wordmark. DREAM BIGGER is 82.5% of THINK BIGGER. */
const TIERS = [
  { text: () => copy.footer.wordmark, scale: 1, id: 0 },
  { text: () => copy.footer.think, scale: 0.625, id: 1 },
  { text: () => copy.footer.dream, scale: 0.625 * 0.825, id: 2 },
] as const;

function widthAt(g: CanvasRenderingContext2D, text: string, size: number, family: string): number {
  g.font = `800 ${size}px ${family}`;
  if ("letterSpacing" in g) g.letterSpacing = `${-0.05 * size}px`;
  return g.measureText(text).width;
}

function fallbackMask(): Mask {
  const pts: number[] = [];
  const ptLine: number[] = [];
  for (let row = 0; row < 3; row++) {
    const width = 400 - row * 90;
    for (let y = 0; y < 70; y += 2) {
      for (let x = 0; x < width; x += 2) {
        pts.push((200 - width / 2 + x) / 400, (row * 100 + y) / 280);
        ptLine.push(row);
      }
    }
  }
  return {
    pts: new Float32Array(pts),
    ptLine: new Float32Array(ptLine),
    core: new Float32Array(pts),
    coreLine: new Float32Array(ptLine),
    grid: new Uint8Array(200 * 100).fill(1),
    gw: 200,
    gh: 100,
    aspect: 2,
  };
}

function raster(family: string): Mask {
  const canvas = document.createElement("canvas");
  const g = canvas.getContext("2d", { willReadFrequently: true });
  if (!g) return fallbackMask();
  const size1 = 280;
  const sizes = TIERS.map((tier) => size1 * tier.scale);
  const lead = (size: number) => size * 0.9;
  const gap = size1 * 0.1;
  const pad = 36;
  const widest = widthAt(g, TIERS[0].text(), size1, family);
  canvas.width = Math.ceil(widest + pad * 2);
  canvas.height = Math.ceil(pad * 2 + sizes.reduce((sum, size) => sum + lead(size), 0) + gap * (TIERS.length - 1));
  g.fillStyle = "#fff";
  g.textBaseline = "alphabetic";
  const bands: { y0: number; y1: number; id: number }[] = [];
  let top = pad;
  TIERS.forEach((tier, i) => {
    const size = sizes[i] ?? size1;
    g.font = `800 ${size}px ${family}`;
    if ("letterSpacing" in g) g.letterSpacing = `${-0.05 * size}px`;
    const text = tier.text();
    const baseline = top + size * 0.76;
    g.fillText(text, (canvas.width - g.measureText(text).width) / 2, baseline);
    bands.push({ y0: top, y1: top + lead(size), id: tier.id });
    top += lead(size) + gap;
  });

  const { width, height } = canvas;
  const data = g.getImageData(0, 0, width, height).data;
  const on = (x: number, y: number) => x >= 0 && y >= 0 && x < width && y < height && data[(y * width + x) * 4 + 3] > 140;
  const smallest = sizes[sizes.length - 1] ?? size1;
  const rx = Math.max(6, Math.round(smallest * 0.045));
  const ry = Math.max(3, Math.round(rx * 0.5));
  const lineAt = (y: number) => {
    let best = 0;
    let dist = Infinity;
    for (const band of bands) {
      const mid = (band.y0 + band.y1) / 2;
      const d = Math.abs(y - mid);
      if (d < dist) {
        dist = d;
        best = band.id;
      }
    }
    return best;
  };

  let x0 = width;
  let x1 = 0;
  let y0 = height;
  let y1 = 0;
  const inside: number[] = [];
  const insideLine: number[] = [];
  const core: number[] = [];
  const coreLine: number[] = [];
  for (let y = 0; y < height; y += SAMPLE) {
    for (let x = 0; x < width; x += SAMPLE) {
      if (!on(x, y)) continue;
      const line = lineAt(y);
      inside.push(x, y);
      insideLine.push(line);
      if (on(x - rx, y) && on(x + rx, y) && on(x, y - ry) && on(x, y + ry)) {
        core.push(x, y);
        coreLine.push(line);
      }
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  canvas.width = canvas.height = 1;
  if (inside.length < 8 || x1 <= x0 || y1 <= y0) return fallbackMask();
  const norm = (coords: number[]) => {
    const out = new Float32Array(coords.length);
    for (let i = 0; i < coords.length; i += 2) {
      out[i] = (coords[i] - x0) / (x1 - x0);
      out[i + 1] = (coords[i + 1] - y0) / (y1 - y0);
    }
    return out;
  };
  const gw = Math.ceil((x1 - x0) / SAMPLE) + 1;
  const gh = Math.ceil((y1 - y0) / SAMPLE) + 1;
  const grid = new Uint8Array(gw * gh);
  for (let i = 0; i < inside.length; i += 2) {
    grid[((inside[i + 1] - y0) >> 1) * gw + ((inside[i] - x0) >> 1)] = 1;
  }
  const corePts = core.length > 0 ? core : inside;
  const coreIds = core.length > 0 ? coreLine : insideLine;
  return {
    pts: norm(inside),
    ptLine: new Float32Array(insideLine),
    core: norm(corePts),
    coreLine: new Float32Array(coreIds),
    grid,
    gw,
    gh,
    aspect: (x1 - x0) / (y1 - y0),
  };
}

export async function buildMasks(fontFamily: string): Promise<{ wide: Mask; stacked: Mask }> {
  const sample = `${copy.footer.wordmark} ${copy.footer.think} ${copy.footer.dream}`;
  try {
    await document.fonts.load(`800 120px ${fontFamily}`, sample);
  } catch {
    /* draw with whatever face is already available */
  }
  const mask = raster(fontFamily);
  return { wide: mask, stacked: mask };
}

const inked = (m: Mask, u: number, v: number) => {
  const gx = Math.round(u * (m.gw - 1));
  const gy = Math.round(v * (m.gh - 1));
  return gx >= 0 && gy >= 0 && gx < m.gw && gy < m.gh && m.grid[gy * m.gw + gx] === 1;
};

export type MarkPlacement = { rect: MarkRect; wordH: number };

/**
 * Lands per-word and per-point targets on the z=0 plane, inside the on-screen lockup box.
 * Line tags are 0, 1, and 2 so the pour can land HIGHER CEILING, then THINK BIGGER, then DREAM BIGGER.
 * The mask keeps each line's own width. It is contained in the on-screen lockup.
 */
export function placeMark(
  mask: Mask,
  viewport: { width: number; height: number },
  box: MarkBox | null,
  aspects: Float32Array,
  words: Float32Array,
  wordLine: Float32Array,
  points: Float32Array,
  pointLine: Float32Array,
  camZ: number,
  fov: number,
): MarkPlacement {
  const { width: W, height: H } = viewport;
  const visH = 2 * camZ * Math.tan((fov * Math.PI) / 360);
  const visW = visH * (W / Math.max(1, H));
  const frame = box && box.w > 8 && box.h > 8 ? box : { x: W * 0.05, y: H * 0.14, w: W * 0.9, h: H * 0.46 };
  let pw = frame.w;
  let ph = pw / Math.max(0.2, mask.aspect);
  if (ph > frame.h) {
    ph = frame.h;
    pw = ph * mask.aspect;
  }
  const px = frame.x + (frame.w - pw) / 2;
  const py = frame.y + (frame.h - ph) / 2;
  const wW = (pw / W) * visW;
  const wH = (ph / H) * visH;
  const cx = ((px + pw / 2) / W - 0.5) * visW;
  const cy = (0.5 - (py + ph / 2) / H) * visH;
  const rect = { x: px, y: py, w: pw, h: ph };

  let s = 4242;
  const rand = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const nCore = Math.max(1, mask.core.length / 2);
  const nPts = Math.max(1, mask.pts.length / 2);
  const wordH = wH * 0.046;

  for (let i = 0; i < aspects.length; i++) {
    const hw = (aspects[i] * wordH * 0.5) / Math.max(0.001, wW);
    const hh = (wordH * 0.35) / Math.max(0.001, wH);
    let u = 0.5;
    let v = 0.5;
    let line = 0;
    for (let t = 0; t < 24; t++) {
      const k = Math.floor(rand() * nCore) % nCore;
      u = mask.core[k * 2] ?? 0.5;
      v = mask.core[k * 2 + 1] ?? 0.5;
      line = mask.coreLine[k] ?? 0;
      if (inked(mask, u - hw, v) && inked(mask, u + hw, v) && inked(mask, u, v - hh) && inked(mask, u, v + hh)) break;
    }
    words[i * 3] = cx + (u - 0.5) * wW;
    words[i * 3 + 1] = cy + (0.5 - v) * wH;
    words[i * 3 + 2] = (rand() - 0.5) * 0.04;
    wordLine[i] = line;
  }
  for (let i = 0; i < points.length / 3; i++) {
    // Spread targets evenly over the entire mask before adding subtle jitter.
    const k = Math.floor(((i + 0.5) * nPts) / (points.length / 3)) % nPts;
    const u = (mask.pts[k * 2] ?? 0.5) + (rand() - 0.5) * 0.0006;
    const v = (mask.pts[k * 2 + 1] ?? 0.5) + (rand() - 0.5) * 0.001;
    points[i * 3] = cx + (u - 0.5) * wW;
    points[i * 3 + 1] = cy + (0.5 - v) * wH;
    points[i * 3 + 2] = (rand() - 0.5) * 0.04;
    pointLine[i] = mask.ptLine[k] ?? 0;
  }
  return { rect, wordH };
}
