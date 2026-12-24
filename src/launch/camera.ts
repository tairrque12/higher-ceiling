/**
 * The camera the door scene was rendered with, redone in the browser. It lines still frames up while
 * the visitor walks, and it pins the signature to the door while the door swings. Units are metres.
 */
import shots from "./shots.json" with { type: "json" };

export type View = "wide" | "tall";
export type Shot = { x: number; d: number; shift: number };
export type Point = [number, number];
export const { eye, focal, keys, openFrames, openAngle } = shots;
export const size = (view: View) => shots[view];

const clamp = (n: number) => Math.min(1, Math.max(0, n));
export const smooth = (n: number) => { const x = clamp(n); return x * x * x * (x * (x * 6 - 15) + 10); };

function between(a: Shot, b: Shot, k: number): Shot {
  return { x: a.x + (b.x - a.x) * k, d: a.d * (b.d / a.d) ** k, shift: a.shift + (b.shift - a.shift) * k };
}
/** Walking up to the closed door, 0 to 1. */
export const walk = (view: View, u: number): Shot => between(shots[view].from, shots[view].to, clamp(u));
/** The door opening, 0 to 1. Must match scripts/door/scene.py. */
export const opening = (view: View, k: number): Shot & { angle: number } => ({
  ...between(shots[view].to, shots[view].end, smooth((k - 0.06) / 0.66)),
  angle: openAngle * smooth(k / 0.8),
});

/** Where a point lands in the picture, in picture widths from the top left. */
export function project(view: View | "poster", shot: Shot, [x, y, z]: [number, number, number]): Point {
  const depth = y + shot.d;
  const h = shots[view].height / shots[view].width;
  return [0.5 + (focal * (x - shot.x)) / depth, h / 2 - (focal * (z - eye)) / depth + shot.shift];
}

/** A still from `from`, moved to where the wall would sit seen from `to`. Returns scale and offset for picture coordinates. */
export function align(view: View, from: Shot, to: Shot) {
  const s = to.d / from.d;
  const mid = shots[view].height / shots[view].width / 2;
  return {
    s,
    x: 0.5 - s * (0.5 + (focal * (from.x - to.x)) / to.d),
    y: mid + from.shift - s * (mid + to.shift),
  };
}

/** CSS transform for words painted on the wall: laid out for how step `rest` looks, seen from `live` (both 0 to 1). */
export function onWall(view: View, width: number, height: number, rest: number, live: number): string {
  if (rest === live) return "none";
  const a = cover(view, width, height, rest), b = cover(view, width, height, live);
  const m = align(view, walk(view, rest), walk(view, live)), k = 1 / m.s;
  return `matrix(${k.toFixed(5)},0,0,${k.toFixed(5)},${(b.x - k * (a.x + b.scale * m.x)).toFixed(2)},${(b.y - k * (a.y + b.scale * m.y)).toFixed(2)})`;
}

/** How the picture covers the screen. The door side is favored when the sides are cropped. As the door opens, the view tips up to the ceiling. */
export function cover(view: View, width: number, height: number, u: number, opened = 0) {
  const pic = shots[view];
  const scale = Math.max(width, (height * pic.width) / pic.height);
  const tall = (scale * pic.height) / pic.width;
  const ax = view === "wide" ? 0.85 : 0.5;
  const ay = view === "wide" ? 0.62 - 0.5 * smooth((opened - 0.06) / 0.66) : 1 - 0.7 * u;
  return { scale, x: (width - scale) * ax, y: (height - tall) * ay };
}

/** The door's upper panel, where names go. */
const PANEL = { left: -0.814, right: -0.17, top: 1.9, bottom: 1.04, face: 0.017 };
export const PANEL_SIZE = { width: 644, height: 860 };

/** Corners of that panel in picture widths: top left, top right, bottom right, bottom left. */
export function panel(view: View | "poster", shot: Shot, angle: number): Point[] {
  const a = (-angle * Math.PI) / 180, cos = Math.cos(a), sin = Math.sin(a);
  const at = (lx: number, z: number) => project(view, shot, [0.494 + lx * cos - PANEL.face * sin, 0.03 + lx * sin + PANEL.face * cos, z]);
  return [at(PANEL.left, PANEL.top), at(PANEL.right, PANEL.top), at(PANEL.right, PANEL.bottom), at(PANEL.left, PANEL.bottom)];
}

/** CSS matrix3d that maps a w by h box onto four corners. */
export function matrix(w: number, h: number, [p0, p1, p2, p3]: Point[]): string {
  const [x0, y0] = p0!, [x1, y1] = p1!, [x2, y2] = p2!, [x3, y3] = p3!;
  const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3;
  const dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
  const det = dx1 * dy2 - dx2 * dy1;
  const g = (dx3 * dy2 - dx2 * dy3) / det, i = (dx1 * dy3 - dx3 * dy1) / det;
  const m = [(x1 - x0 + g * x1) / w, (y1 - y0 + g * y1) / w, 0, g / w, (x3 - x0 + i * x3) / h, (y3 - y0 + i * y3) / h, 0, i / h, 0, 0, 1, 0, x0, y0, 0, 1];
  return `matrix3d(${m.map((n) => +n.toFixed(9)).join(",")})`;
}

/** Where the visitor is on the walk, from the middles of the steps. Each step holds still while it is read. */
export function walked(middles: readonly number[], line: number): number {
  const last = middles.length - 1;
  if (last < 1 || line <= middles[0]!) return 0;
  for (let i = 1; i <= last; i++) {
    if (line < middles[i]!) return (i - 1 + smooth(((line - middles[i - 1]!) / (middles[i]! - middles[i - 1]!) - 0.12) / 0.76)) / last;
  }
  return 1;
}
