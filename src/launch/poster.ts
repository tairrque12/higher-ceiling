/** Draws the guide's poster on their own device: their signature on the opening door, their work across the bottom. Nothing is uploaded. */
import { panel, PANEL_SIZE } from "./camera.ts";
import { posterWords } from "./content.ts";
import { HAND, strokePath, writeName, type Room, type Stroke } from "./ink.ts";
import shots from "./shots.json" with { type: "json" };

export const POSTER = { width: 2160, height: 2700 };
const { width: W, height: H } = POSTER;
const EDGE = 118;
/** Higher on the panel than on the live door, clear of the large words below. */
const SIGNED: Room = { top: 120, height: 430 };

/** Every canvas goes in `made`, so a failed attempt can give its memory back before the next. */
function sheet(w: number, h: number, made: HTMLCanvasElement[]) {
  const canvas = document.createElement("canvas");
  made.push(canvas);
  canvas.width = w; canvas.height = h;
  const c = canvas.getContext("2d");
  if (!c) throw new Error("canvas");
  return { canvas, c };
}

/** Phones allow little canvas memory and are slow to take it back, so hand it back at once. */
const release = (canvas: HTMLCanvasElement) => { canvas.width = canvas.height = 0; };

function loadPhoto(): Promise<HTMLImageElement> {
  return new Promise((done, fail) => {
    const photo = new Image();
    photo.onload = () => done(photo);
    photo.onerror = () => fail(new Error("photo"));
    photo.src = "/door/v2/poster/p0.webp";
  });
}

/** Handwriting fills the clear part of the panel, wherever on the door it was drawn. */
export function centered(strokes: Stroke[]): [x: number, y: number, scale: number] {
  const xs = strokes.flat().map((p) => p[0]), ys = strokes.flat().map((p) => p[1]);
  const [l, r, t, b] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const k = Math.min(540 / Math.max(1, r - l), 420 / Math.max(1, b - t), 1.6);
  return [PANEL_SIZE.width / 2 - ((l + r) / 2) * k, 350 - ((t + b) / 2) * k, k];
}

/** The signature flat, at twice the panel's size, glowing. */
function signature(name: string, strokes: Stroke[], made: HTMLCanvasElement[]) {
  const { canvas, c } = sheet(PANEL_SIZE.width * 2, PANEL_SIZE.height * 2, made);
  const draw = () => {
    c.save();
    c.scale(2, 2);
    if (strokes.length) {
      c.lineWidth = HAND.pen; c.lineCap = c.lineJoin = "round";
      const [x, y, k] = centered(strokes);
      c.translate(x, y); c.scale(k, k);
      for (const s of strokes) c.stroke(new Path2D(strokePath(s)));
    } else {
      const middle = SIGNED.top + SIGNED.height / 2;
      c.translate(PANEL_SIZE.width / 2, middle); c.rotate((HAND.tilt * Math.PI) / 180); c.translate(-PANEL_SIZE.width / 2, -middle);
      for (const line of writeName(name, SIGNED)) {
        c.font = `${line.size}px Hand`; c.lineWidth = line.size * HAND.stroke * 1.4; c.lineJoin = "round";
        c.fillText(line.text, line.x, line.y); c.strokeText(line.text, line.x, line.y);
      }
    }
    c.restore();
  };
  c.fillStyle = c.strokeStyle = "#fff3d6";
  for (const [blur, color] of [[190, "#ff8c1a"], [90, "#ff9a2a"], [34, "#ffb64d"], [10, "#ffd48a"]] as const) { c.shadowBlur = blur; c.shadowColor = color; draw(); }
  c.shadowBlur = 0; draw();
  return canvas;
}

/** Work for the brass plate: one line if it fits, otherwise two even ones, with the letter size that keeps it inside. */
export function plateText(work: string): { lines: string[]; size: number } {
  let text = work.trim().replace(/\s+/g, " ");
  if (text.length > 64) text = `${text.slice(0, 64).replace(/\s+\S*$/, "")}…`;
  const lines = text.length <= 20 ? [text.toUpperCase()] : workLines(text);
  return { lines, size: Math.min(lines.length > 1 ? 38 : 60, 455 / (Math.max(...lines.map((l) => l.length)) * 0.46)) };
}
/** Break long work into two even lines. */
export function workLines(work: string): string[] {
  const words = work.trim().replace(/\s+/g, " ").toUpperCase().split(" ");
  const all = words.join(" ");
  if (all.length <= 13 || words.length < 2) return [all];
  let best = [all], score = Infinity;
  for (let i = 1; i < words.length; i++) {
    const pair = [words.slice(0, i).join(" "), words.slice(i).join(" ")], longest = Math.max(pair[0]!.length, pair[1]!.length);
    if (longest < score) { score = longest; best = pair; }
  }
  return best;
}

const pause = (ms: number) => new Promise<void>((done) => { setTimeout(done, ms); });

/** A phone can refuse once and then agree, so this asks three times, the last at half size. That is still full size for a post. */
export async function makePoster(words: Words): Promise<Blob> {
  for (const [wait, scale] of [[0, 1], [500, 1]] as const) {
    if (wait) await pause(wait);
    try { return await draw(words, scale); } catch { /* ask again */ }
  }
  await pause(1200);
  return draw(words, 0.5);
}

type Words = { name: string; work: string; strokes: Stroke[]; opener?: string };
async function draw(words: Words, scale: number): Promise<Blob> {
  const made: HTMLCanvasElement[] = [];
  try { return await paint(words, scale, made); } finally { made.forEach(release); }
}

async function paint({ name, work, strokes, opener = "" }: Words, scale: number, made: HTMLCanvasElement[]): Promise<Blob> {
  // The lettering is already on the page. If one is slow or missing, the poster still gets made.
  const letters = Promise.allSettled(["100px Hand", "100px Gothic", "600 40px Hanken"].map((f) => document.fonts.load(f)));
  const [photo] = await Promise.all([loadPhoto(), Promise.race([letters, pause(4000)])]);
  const { canvas, c } = sheet(W * scale, H * scale, made);
  c.scale(scale, scale);
  c.drawImage(photo, 0, 0, W, H);

  const shade = c.createLinearGradient(0, 1640, 0, H);
  shade.addColorStop(0, "rgb(24 21 19 / 0)"); shade.addColorStop(0.55, "rgb(24 21 19 / 0.82)"); shade.addColorStop(1, "rgb(24 21 19 / 0.97)");
  c.fillStyle = shade; c.fillRect(0, 1640, W, H - 1640);

  // Lay the signature on the turned door, one column at a time. The door turns about a vertical line, so columns stay straight.
  const flat = signature(name, strokes, made), shot = shots.poster;
  const [tl, tr, br, bl] = panel("poster", shot.from, shot.angle).map(([x, y]) => [x * W, y * W]) as [number[], number[], number[], number[]];
  const near = bl[1]! - tl[1]!, far = br[1]! - tr[1]!, wide = tr[0]! - tl[0]!;
  c.globalCompositeOperation = "screen";
  for (let x = Math.ceil(tl[0]!); x < tr[0]!; x++) {
    const t = (x - tl[0]!) / wide, s = (t * near) / (far - t * (far - near));
    const top = tl[1]! + (tr[1]! - tl[1]!) * t, tall = near + (far - near) * t;
    c.drawImage(flat, Math.min(flat.width - 2, s * flat.width), 0, 2, flat.height, x, top, 1, tall);
  }
  c.globalCompositeOperation = "source-over";
  release(flat);

  const fit = (text: string, max: number, room = W - EDGE * 2) => { c.font = "100px Gothic"; return Math.min(max, (room / c.measureText(text).width) * 100); };
  c.fillStyle = "#ffffff"; c.textBaseline = "alphabetic";
  c.font = `${fit(posterWords.line, 400)}px Gothic`; c.fillText(posterWords.line, EDGE, 322);

  const lines = workLines(work || "Guide"), size = Math.min(...lines.map((l) => fit(l, lines.length > 1 ? 400 : 720)));
  c.fillStyle = "#ffca75"; c.font = `${size}px Gothic`;
  lines.forEach((l, i) => c.fillText(l, EDGE - size * 0.02, 2462 - (lines.length - 1 - i) * size * 0.8));

  c.fillRect(EDGE, 2540, 14, 74);
  c.fillStyle = "#ffffff"; c.font = "98px Gothic"; c.fillText("HIGHER CEILING", EDGE + 40, 2612);
  c.textAlign = "right";
  // The person they thank takes the place of the question.
  const thanks = opener.trim() ? posterWords.thanks(opener.trim()) : posterWords.ask;
  c.font = "600 100px Hanken";
  c.font = `600 ${opener.trim() ? Math.min(60, (1180 / c.measureText(thanks).width) * 100) : 42}px Hanken`;
  c.fillText(thanks, W - EDGE, 2560); c.font = "600 42px Hanken"; c.fillStyle = "#ffca75"; c.fillText("higherceiling.org", W - EDGE, 2614);
  return new Promise((done, fail) => canvas.toBlob((b) => { if (b) done(b); else fail(new Error("file")); }, "image/jpeg", 0.92));
}
