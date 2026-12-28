/** The signature's shape, shared by the live door and the poster so they always match. Units: door panel pixels (1px = 1mm). */
import type { Point } from "./camera.ts";

export type Stroke = Point[];
export type Room = { top: number; height: number };
export type Line = { text: string; size: number; x: number; y: number; width: number };
export const HAND = { left: 42, tilt: -5, pen: 9, stroke: 0.011 };
/** The clear part of the upper panel, above where the brass plate goes. */
export const ROOM: Room = { top: 250, height: 440 };
/** The handwriting's shape, in letter sizes: how far it rises, drops, and how far apart two lines sit. */
const LEAD = 0.86, INDENT = 0.5, WIDE = 560;

let pen: CanvasRenderingContext2D | null | undefined;
/** Width in letter sizes. Needs the Hand font loaded. */
export function measure(text: string): number {
  if (typeof document === "undefined") return text.length * 0.3;
  pen ??= document.createElement("canvas").getContext("2d");
  if (!pen) return text.length * 0.3;
  pen.font = "100px Hand";
  return pen.measureText(text).width / 100;
}

/** Signs on one line, or two when that lets the name be clearly larger. Each line comes with its size and where it starts. */
export function writeName(name: string, room: Room = ROOM, width: (text: string) => number = measure): Line[] {
  const words = name.slice(0, 48).trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  // Three words or more break where the two lines come out most even.
  let first = words[0]!, last = words.slice(1).join(" ");
  for (let i = 2; i < words.length; i++) {
    const head = words.slice(0, i).join(" "), tail = words.slice(i).join(" ");
    if (Math.max(width(head), width(tail) + INDENT) < Math.max(width(first), width(last) + INDENT)) { first = head; last = tail; }
  }
  const whole = words.join(" "), w = Math.max(0.1, width(whole)), a = width(first), b = width(last);
  // Other alphabets borrow a plainer, taller letter.
  const RISE = /[^\u0000-\u024f]/.test(whole) ? 1 : 0.78, DROP = 0.4;
  const tall = room.height;
  const one = Math.min(270, WIDE / w, tall / (RISE + DROP));
  const two = last ? Math.min(270, WIDE / Math.max(a, b + INDENT), tall / (RISE + LEAD + DROP)) : 0;
  // On a very short screen the fields leave no room on the door, so the name waits for the wall beyond it.
  if (!(tall / (RISE + DROP) >= 64)) return [];
  const middle = room.top + room.height / 2;
  if (two < one * 1.25) return [{ text: whole, size: one, x: HAND.left + (WIDE - w * one) / 2, y: middle + ((RISE - DROP) / 2) * one, width: w }];
  const start = HAND.left + (WIDE - Math.max(a, b + INDENT) * two) / 2, y = middle + ((RISE - LEAD - DROP) / 2) * two;
  return [{ text: first, size: two, x: start, y, width: a }, { text: last, size: two, x: start + INDENT * two, y: y + LEAD * two, width: b }];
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
