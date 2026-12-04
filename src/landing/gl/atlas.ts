// Single-channel (R8) glyph atlas of the unique words, built in short slices so no task blocks
// the main thread for long. 4096 px wide, Source Serif 500 at 30 px: 8 MB of GPU memory at most.

export const ATLAS_WIDTH = 4096;
export const ATLAS_MAX_HEIGHT = 2048;
const FONT_PX = 30;
const LINE = 38;
const PAD = 10;
const STRIP_LINES = 6;

/** [u, v, width, height, aspect] in texture space (v measured from the bottom, flipY convention). */
export type AtlasCell = [number, number, number, number, number];

export type Atlas = { width: number; height: number; data: Uint8Array; cells: Map<string, AtlasCell> };

const nextSlice = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

/** `greek` draws each word as an ink bar of the same width (posters carry no legible text). */
export async function buildAtlas(words: Iterable<string>, fontFamily: string, greek = false): Promise<Atlas> {
  const quoted = fontFamily.includes(" ") ? `"${fontFamily}"` : fontFamily;
  const font = `500 ${FONT_PX}px ${quoted}`;
  await document.fonts.load(font).catch(() => undefined);

  const measure = document.createElement("canvas").getContext("2d");
  if (!measure) throw new Error("2D canvas unavailable");
  measure.font = font;

  type Placed = { word: string; x: number; line: number; w: number };
  const placed: Placed[] = [];
  let x = 0;
  let line = 0;
  const maxLines = Math.floor(ATLAS_MAX_HEIGHT / LINE);
  for (const word of new Set(words)) {
    const w = Math.ceil(measure.measureText(word).width) + PAD * 2;
    if (w > ATLAS_WIDTH) continue;
    if (x + w > ATLAS_WIDTH) {
      x = 0;
      line += 1;
    }
    if (line >= maxLines) break;
    placed.push({ word, x, line, w });
    x += w;
  }
  const lines = line + 1;
  const height = Math.min(ATLAS_MAX_HEIGHT, Math.ceil((lines * LINE) / 4) * 4);
  const data = new Uint8Array(ATLAS_WIDTH * height);
  const cells = new Map<string, AtlasCell>();
  for (const p of placed) {
    cells.set(p.word, [p.x / ATLAS_WIDTH, 1 - ((p.line + 1) * LINE) / height, p.w / ATLAS_WIDTH, LINE / height, p.w / LINE]);
  }

  const strip = document.createElement("canvas");
  strip.width = ATLAS_WIDTH;
  strip.height = STRIP_LINES * LINE;
  const ctx = strip.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("2D canvas unavailable");
  for (let first = 0; first < lines; first += STRIP_LINES) {
    await nextSlice();
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, strip.width, strip.height);
    ctx.font = font;
    ctx.fillStyle = "#fff";
    ctx.textBaseline = "middle";
    for (const p of placed) {
      if (p.line < first || p.line >= first + STRIP_LINES) continue;
      const y = (p.line - first) * LINE;
      if (greek) ctx.fillRect(p.x + PAD, y + LINE * 0.34, p.w - PAD * 2, LINE * 0.3);
      else ctx.fillText(p.word, p.x + PAD, y + LINE / 2 + 1);
    }
    const rows = Math.min(STRIP_LINES, lines - first) * LINE;
    const rgba = ctx.getImageData(0, 0, ATLAS_WIDTH, rows).data;
    // DataTexture rows run bottom-up, so canvas row y lands at height-1-y.
    for (let y = 0; y < rows; y++) {
      const dst = (height - 1 - (first * LINE + y)) * ATLAS_WIDTH;
      if (dst < 0) break;
      const src = y * ATLAS_WIDTH * 4;
      for (let i = 0; i < ATLAS_WIDTH; i++) data[dst + i] = rgba[src + i * 4];
    }
  }
  strip.width = strip.height = 1;
  return { width: ATLAS_WIDTH, height, data, cells };
}
