/** The signature's shape, shared by the live door and the poster so they always match. Units: door panel pixels (1px = 1mm). */
import { splitName } from "./content.ts";
import type { Point } from "./camera.ts";

export type Stroke = Point[];
export const HAND = { left: 34, tilt: -5, lead: 1.02, indent: 0.42, pen: 9 };
const LINE = 560;

let pen: CanvasRenderingContext2D | null | undefined;
function measure(text: string): number {
  pen ??= document.createElement("canvas").getContext("2d");
  if (!pen) return text.length * 60;
  pen.font = "100px Hand";
  return pen.measureText(text).width;
}

/** One hand wrote both lines, so they share a size unless one is far too long. Needs the Hand font loaded. */
export function fitName(name: string): { first: string; last: string; sizes: [number, number] } {
  const { first, last } = splitName(name.slice(0, 48));
  const fit = (text: string) => Math.min(190, (LINE / Math.max(1, measure(text))) * 100);
  const both = Math.min(fit(first || "a"), fit(last || "a"));
  return { first, last, sizes: [Math.max(both, Math.min(fit(first), 110)), Math.max(both, Math.min(fit(last), 110))] };
}

/** A smooth line through where the finger went. */
export function strokePath(points: Stroke): string {
  const [start, ...rest] = points;
  if (!start) return "";
  const n = (v: number) => v.toFixed(1);
  let d = `M${n(start[0])} ${n(start[1])}`;
  if (!rest.length) return `${d}h.1`;
  rest.forEach(([x, y], i) => {
    const next = rest[i + 1];
    d += next ? `Q${n(x)} ${n(y)} ${n((x + next[0]) / 2)} ${n((y + next[1]) / 2)}` : `L${n(x)} ${n(y)}`;
  });
  return d;
}
