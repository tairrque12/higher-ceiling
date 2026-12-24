import { ADVANCES } from "./advances.ts";

/** Anybody's width axis. Narrow letters set to a fixed measure come out tall; wide ones come out squat. */
export const TALL = 50;
export const SQUAT = 150;
/** Letter height above the baseline, as a share of the font size (measured on "H" and ascenders). */
export const CAP = 0.7;

/** Width of a line in em at a given point on the width axis. */
export function emWidth(text: string, wdth: number): number {
  const at = Math.min(4, Math.max(0, (wdth - 50) / 25));
  const lo = Math.min(3, Math.floor(at));
  const mix = at - lo;
  let sum = 0;
  for (const char of text) {
    const row = ADVANCES[char] ?? ADVANCES.n!;
    sum += row[lo]! * (1 - mix) + row[lo + 1]! * mix;
  }
  return sum / 1000;
}

/** Font size in px that makes the line exactly fill `width`. */
export function fitSize(text: string, wdth: number, width: number): number {
  return width / (emWidth(text, wdth) * 1.004);
}

/**
 * The narrowest setting (tallest letters) at which a stack of lines, each fitted to `width`,
 * is still no taller than `height`. This is the headline finding its headroom.
 */
export function fitStack(lines: readonly string[], width: number, height: number, leading: number): number {
  const tall = (wdth: number) => lines.reduce((sum, line) => sum + fitSize(line, wdth, width) * leading, 0);
  if (tall(TALL) <= height) return TALL;
  let lo = TALL;
  let hi = SQUAT;
  for (let i = 0; i < 18; i += 1) {
    const mid = (lo + hi) / 2;
    if (tall(mid) > height) lo = mid;
    else hi = mid;
  }
  return hi;
}
